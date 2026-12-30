import * as T from 'three'
import type {person} from './people.ts'
import {masterHead} from './fresco.ts'
import {portraitID} from './headshape.ts'
import {placeSkull,unite} from './union.ts'
import {estuaryHair} from './estuary-hair.ts'
import {fitCollar} from './collarfit.ts'
import {furnish,seatFringe} from './furnish.ts'
import type {Look} from './recipe.ts'
import type {HairShape} from './stormhair.ts'
import {clamp,mix,smooth} from './math.ts'
import type {Viseme} from './voice-lips.ts'
import type {ListeningCue} from './listening.ts'

type Figure=ReturnType<typeof person>
const {abs,sin,cos,exp,max}=Math
export function actorPortrait(parent:T.Object3D&{shoulderFrame?:T.Quaternion},id:number,look:Look,figure?:Figure,makeMask?:()=>T.BufferGeometry,ready?:Record<string,T.BufferGeometry>,detail:'hero'|'world'='hero'){
  const subject=masterHead(false,portraitID(look),look.skin,look.eyes,makeMask,ready)
  const group=subject.root
  group.name='Traveller'
  if(figure?.cage)unite(figure,subject,look)
  else if(figure&&look.outfit!==5)fitCollar(figure,subject,look)
  else placeSkull(group,look)
  parent.add(group)
  const bald=look.hair===7
  const cuts=[10,6,12,8,11]
  const cut=cuts[look.hair]??look.hair
  const hair=bald?undefined:estuaryHair(group,cut,new T.Color(look.hairColor),look.face,look,subject.study,detail,ready?.['Haven hair'])
  if(look.accessory)furnish(group,look,subject.study)
  subject.canopy.value=+!!hair
  let started=false
  function tick(t:number,dt:number,gazeX:number,gazeY:number,speech:number,smile:number,wind:number,wonder=0,concern=0,torso=parent.shoulderFrame,voice?:Viseme,answer?:ListeningCue){
    const moving=started&&dt>0
    const clock=t+id*2.91
    const track=moving?1-exp(-dt*25):1,aim=moving?1-exp(-dt*15):1
    const gaze=subject.gaze,p=subject.pose
    const settle=(1-smooth(.05,.47,Math.hypot(gazeX,gazeY)))*(1-(answer?.weight??0))
    const glance=.108*sin(clock*1.5)*smooth(.34,.82,cos(clock*3.7))*settle
    const drift=.041*sin(clock*1.821)*smooth(.147,.79,cos(clock*2.17))*settle
    gaze.x=mix(gaze.x,clamp(gazeX+glance,-1,1),track)
    gaze.y=mix(gaze.y,clamp(gazeY+drift,-1,1),track)
    const weight=max(1,clamp(wonder)+clamp(concern))
    const lift=mix(p.lift,clamp(wonder)/weight,aim)
    const worry=mix(p.worry,clamp(concern)/weight,aim)
    const corners=voice?smile*(1-.76*voice.round)+voice.spread:smile
    const expression=mix(p.smile,clamp(corners)*(1-worry-.76*lift),aim)
    const syllable=clamp(.387+.442*sin(clock*17+.74*sin(clock*6))+.125*sin(clock*41))
    const word=clamp(speech)*(.19+.81*syllable)
    const blink=(c:number,lid=0)=>{
      const a=(c+.66*sin(c*.42))%4.11
      const idle=1-smooth(.016,a<2.68?.087:.132,abs(a-2.68))
      return mix(.14*expression,1,mix(idle,lid,answer?.weight??0))
    }
    // Leave enough room for a syllable without overdriving the round lip key.
    subject.express({left:blink(clock,answer?.left),right:blink(clock+.008,answer?.right),smile:expression,
      lift,worry,round:voice?.round??(.98*lift+word*(1-lift)*(.333+.32*sin(clock*9))),
      speech:voice?.open??mix(.96*lift+.026*worry+.248*smooth(.576,.983,expression),.92,word)})
    hair?.tick(t,dt,clamp(wind),parent.rotation.y+group.rotation.y,parent.rotation.x+group.rotation.x,torso)
    started=true
  }
  return {group,tick,preview:(shape:HairShape)=>{hair?.preview(shape);seatFringe(group,look)},subject}
}
