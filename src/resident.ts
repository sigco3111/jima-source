import * as T from 'three'
import {at} from './shape.ts'
import {clamp,mix,smooth} from './math.ts'
import {ground} from './map.ts'
import {turnTake} from './turn-take.ts'
import {quietLook} from './quiet-look.ts'
import {residentAttention} from './resident-attention.ts'
import type {ActorMotion} from './folk-types.ts'
import {person,walkWeight,type PersonPose} from './people.ts'
import {portrait} from './portraits.ts'
import {actorPortrait} from './performer.ts'
import {sampleLipSync,closedLips,waitingForVoice,hasRecording} from './voice-lips.ts'
import {bodyScale,islanders,islandNames,type Look} from './recipe.ts'
import {easeBeat,type MotionBeat} from './motion-beats.ts'
import {MotionLayer} from './motion-take.ts'
import {MotionIntent,type MotionState} from './motion-intent.ts'
import {liveIntent,type MotionContext} from './motion-intent-live.ts'
import {fieldBreeze} from './fabric-motion.ts'
import {skyPhase} from './atmosphere.ts'
import {greetingTake} from './rehearsal.ts'
import {templeWatch} from './temple-take.ts'
import {pilotWave} from './pilot-wave.ts'
import type {ReplyGesture} from './reply-take.ts'
import type {StretchGesture} from './stretch-take.ts'
import {foldDetail,residentLOD} from './resident-lod.ts'
import {bootContact} from './boot-contact.ts'
import type {World} from './world.ts'
import {apart,type Place,type Circle} from './lanes.ts'
import {shortest} from './crossing.ts'

const {sin,cos,atan2,exp,abs,hypot}=Math
// Two equal exponential stages, integrated together. A change of task
// starts with the current velocity, even if the old reach is interrupted.
// The fixed target response is independent of the number of drawn poses.
function armBlend(rate:number){
  let lead=0,value=0
  return {
    reset(to=0){lead=value=to},
    step(target:number,dt:number){
      if(dt<=0)return value
      const t=rate*dt,decay=exp(-t)
      value=target+(value-target+t*(lead-target))*decay
      lead=target+(lead-target)*decay
      if(abs(target-value)<.0001&&abs(target-lead)<.0001)lead=value=target
      return value
    }
  }
}
export const names=islandNames
export class Resident implements Place{
  x=0;z=0;y=0;angle=0
  pace=0;stride=0
  busy=0;wave=0;talk=0;smile=.31;helm=0
  eyes=0;chin=0;wonder=0;concern=0
  awake=false
  attention=false
  body:T.Group
  figure:ReturnType<typeof person>
  face:ReturnType<typeof portrait>
  disc:Circle={x:-200,z:0,r:.327}
  id:number
  look:Look
  wish:MotionBeat={}
  private beat:MotionBeat={}
  readonly intent=new MotionIntent()
  intentContext:MotionContext={}
  intentOverride?:MotionState
  private readonly quiet:ReturnType<typeof quietLook>
  private readonly presence:ReturnType<typeof residentAttention>
  private readonly reduced?:()=>boolean
  private readonly pivot=turnTake()
  private watch=templeWatch()
  private greetingTime=-1
  farewell?:import('./watch-bow.ts').WatchBow
  private layer=new MotionLayer()
  // Recover most of the arm swing within a step. Allow more time to
  // lower a fully extended pointing arm from a stationary work pose.
  private swing=armBlend(12)
  // The navigation speed can cross the entire walking threshold in one
  // tick. Transfer the load between hips without delaying the planted boot.
  private support=armBlend(15)
  private reach=armBlend(6.7)
  private call=armBlend(6.6)
  private iris:number
  private boots:ReturnType<typeof bootContact>
  private conversation=false
  private speechRemaining=0
  private surfaceDetail=1
  // Distances are in the same chart as the actor, independent of any
  // prop or conversation partner chosen as their gaze target.
  frameDetail(distance:number,camera:T.PerspectiveCamera,height?:number){
    this.surfaceDetail=foldDetail(distance,this.body.scale.y,camera.projectionMatrix.elements[5],height)
  }
  private take?:ActorMotion
  get performing(){return !!this.take}
  converse(active:boolean){
    this.conversation=active
    if(active)this.greetingTime=-1
    this.speechRemaining=0
  }
  speakFor(seconds:number){
    this.speechRemaining=Number.isFinite(seconds)?Math.max(0,seconds):0
  }
  perform(take:ActorMotion){
    if(!Number.isFinite(take?.duration)||take.duration<=0||
        typeof take.prepare!=='function'||typeof take.step!=='function')throw Error('Invalid actor motion')
    this.take=take
    if(!take.speech)this.presence.endExchange()
    this.greetingTime=-1
    return take.duration
  }
  interrupt(){this.take?.step(0,true)}
  get signalling(){return this.greetingTime>=0}
  greet(){if(!this.signalling&&!this.conversation&&!this.performing)this.greetingTime=0}
  resetMotion(){
    this.surfaceDetail=1
    this.take=undefined
    this.converse(false)
    this.intent.reset()
    this.intentContext={}
    this.pivot.reset()
    this.quiet.reset()
    this.presence.reset()
    this.watch.reset()
    this.greetingTime=-1
    this.farewell=undefined
    this.swing.reset();this.support.reset();this.reach.reset();this.call.reset()
    this.eyes=this.chin=this.wonder=this.concern=this.busy=this.wave=this.talk=this.helm=0
    this.wish={};this.beat={}
  }
  private readonly lod:ReturnType<typeof residentLOD>
  private readonly voiceId:number
  constructor(w:World,id:number,onTalk:()=>void,look:Look=islanders[id],visitorId?:number){
    this.voiceId=visitorId??id
    this.quiet=quietLook(id)
    this.presence=residentAttention(id,this.voiceId)
    this.reduced=w.reduced
    this.id=id
    this.look=look
    const body=this.body=at(w.root)
    body.name=names[id]+' • traveller'
    body.visible=false
    body.scale.copy(bodyScale(look))
    this.disc.r*=body.scale.x
    const stage=w.fitting?.(look)
    const figure=this.figure=person(body,id,look,{eye:w.camera.position,reduced:w.reduced,outside:w.root},stage)
    this.face=visitorId===undefined?portrait(figure.head,id,look,figure,w.portraitMask,stage?.head):
      actorPortrait(figure.head,id,look,figure,w.portraitMask,stage?.head,'world')
    const skull=this.face.group,eye=skull.getObjectByName('Cornea.L')
    this.iris=skull.position.y+skull.scale.y*(eye instanceof T.Mesh?eye.geometry.getAttribute('position').getY(0):.143)
    body.traverse(child=>{
      if(child instanceof T.Mesh){
        const material=child.material
        for(const m of Array.isArray(material)?material:[material])m.userData.islander=true
      }
    })
    this.lod=residentLOD(body,look.outfit>=6&&look.outfit<=9?figure.mesh:undefined)
    this.boots=bootContact(w,body,figure,id,look)
    if(visitorId!==undefined)return
    const anchor=at(body,[0,figure.fit.head-.125,0])
    anchor.name='Talk to '+names[id]
    w.addAction({conversation:true,anchor,radius:.346*body.scale.y,reach:3.48,focus:v=>this.attention=v,enabled:()=>this.awake,use:onTalk})
  }
  releaseDetail(){this.lod.dispose()}
  place(x:number,z:number,yaw:number,y=ground(x,z)){
    this.intent.reset()
    this.presence.reset()
    this.pivot.reset()
    this.x=x;this.z=z;this.y=y;this.angle=yaw
    this.pace=this.stride=0
  }
  hide(){
    this.take=undefined
    this.converse(false)
    this.talk=0
    this.pivot.reset()
    this.presence.reset()
    this.watch.reset()
    this.awake=false
    this.body.visible=false
    this.disc.x=-200
  }
  turn(yaw:number,dt:number,speed=4.88){
    this.pivot.aim(yaw)
    const d=shortest(yaw-this.angle)
    this.angle+=clamp(d*(1-exp(-10*dt)),-speed*dt,speed*dt)
  }
  toward(p:Place,dt:number,rate=4.88){
    this.turn(atan2(p.x-this.x,p.z-this.z),dt,rate)
  }
  move(p:Place,dt:number,speed:number,obstacles:Circle[]){
    const d=apart(this,p),theta=atan2(p.x-this.x,p.z-this.z)
    this.turn(theta,dt)
    const step=Math.min(d,speed*dt*smooth(1.38,.46,abs(shortest(theta-this.angle))))
    const v={x:this.x+sin(theta)*step,z:this.z+cos(theta)*step}
    for(const a of obstacles){
      const next=apart(v,a)
      if(next<this.disc.r+a.r+.043&&next<apart(a,this))return false
    }
    this.stride+=step;this.x=v.x;this.z=v.z
    this.y=ground(v.x,v.z)
    this.pace=mix(this.pace,step/Math.max(dt,.001),1-exp(-14*dt))
    return true
  }
  pose(t:number,dt:number,focus:T.Vector3|undefined,speaking=0,wave:number|ReplyGesture=0,work=0,helm=0,height=ground,stretch?:StretchGesture,signal?:MotionLayer,watchWait?:number,quietFor?:number){
    // Let the live gaze and facial animator continue through the take.
    // Release ambient jobs through the existing reach and call filters.
    const occupied=this.conversation||this.performing
    if(occupied){
      wave=work=0
      stretch=signal=watchWait=quietFor=undefined
    }
    if(this.conversation)speaking=0
    if(hasRecording(this.voiceId))this.speechRemaining=0
    if(this.speechRemaining>0&&!waitingForVoice(this.voiceId)){
      speaking=1
      this.speechRemaining=Math.max(0,this.speechRemaining-dt)
    }
    const speed=this.pace/this.body.scale.x,walk=walkWeight(speed)
    if(!this.awake){this.swing.reset(walk);this.support.reset(walk)}
    this.body.visible=this.awake=true
    this.body.position.set(this.x,this.y,this.z)
    this.body.rotation.y=this.angle
    this.disc.x=this.x;this.disc.z=this.z
    const settle=1-exp(-8.3*dt)
    const dx=(focus?.x??this.x)-this.x,dz=(focus?.z??this.z)-this.z
    const dist=hypot(dx,dz)
    const yaw=shortest(atan2(dx,dz)-this.angle)
    const engaged=focus?smooth(2.37,1.4,abs(yaw)):0
    const h=this.body.scale.y,w=this.body.scale.x
    const eye=this.y+(this.figure.fit.head+this.iris)*h
    const reduced=!!this.reduced?.()
    const gaze=this.presence.look(dt,clamp(yaw,-1,1)*engaged,
      Math.atan2((focus?.y??eye)-eye,Math.max(.25,dist))*engaged,engaged,reduced,this.angle)
    this.eyes=gaze.yaw
    this.chin=gaze.pitch
    // A line of dialogue can interrupt Nao's long shore call at any
    // point. Continue from its current velocity through that handoff.
    // A recorded reply already has its own clock and finger timing.
    if(typeof wave==='number'){
      // A steering request already rolls the wave out in the arm rig.
      // Briefly ease the call's release so both fades don't add their
      // peak speed. Leave the helm and its contact timing alone.
      const handoff=helm>0&&wave<this.wave?helm*smooth(.92,.45,this.helm):0
      this.wave=this.call.step(wave,dt*(1-.76*handoff))
    }else{
      this.wave=wave.lift
      this.call.reset(this.wave)
    }
    const voice=sampleLipSync(this.voiceId,dt,speaking)
    const speakingNow=voice?.speaking??speaking
    const listening=!speakingNow&&(this.conversation||this.intentContext.activity==='talk')
    const lips=voice?.shape??(listening?closedLips:undefined)
    this.talk=mix(this.talk,speakingNow,settle)
    this.busy=mix(this.busy,work,settle)
    this.helm=mix(this.helm,helm,settle)
    const mood=this.take?.emotion
    const warmth=mood==='joy'?.14:mood==='tired'?-.12:mood==='wonder'?-.07:0
    const smile=(.18+engaged*(.184+(.33+warmth)*this.talk)+.41*this.wave)*(1-.87*this.concern-.68*this.wonder)
    this.smile=mix(this.smile,clamp(smile),settle)
    const age=this.greetingTime
    const temple=this.watch.step(dt,age<0&&this.id===1&&this.look.outfit===7?watchWait:undefined)
    const glance=temple?1-smooth(.02,.97,temple.lift):1
    // A fast pair of dialogue choices can request a signal before the
    // ambient wave has come down. Let the free hand finish its release.
    const lowering=age===0&&(typeof wave!=='number'||this.wave>.025||!!this.farewell)
    const motion=signal??(lowering?undefined:greetingTake(age,this.layer,1-this.helm))
    if(age>=0&&!lowering&&(!temple||temple.lift<.62))this.greetingTime=age+dt>=pilotWave.duration?-1:age+dt
    const pose:PersonPose={speed,stride:this.stride/w,work:this.busy,wave:Math.max(this.wave,motion?.signal??0),yaw:this.eyes*glance,
      surfaceDetail:this.surfaceDetail,
      supportWalk:this.support.step(walk,dt),armWalk:this.swing.step(walk,dt),armWork:this.reach.step(work,dt),
      pitch:this.chin*glance,speaking:this.talk,smile:this.smile,helm:this.helm,yL:0,yR:0,
      beat:easeBeat(this.beat,this.wish,dt),motion,temple,reply:typeof wave==='number'?undefined:wave,stretch}
    pose.attention=this.quiet.step(dt,this.look.outfit>=6?quietFor:undefined,pose,!!focus||this.attention)
    const pivot=this.pivot.step(this.angle,dt,pose,!!focus||this.attention)
    pose.attention??=pivot
    this.take?.prepare(pose,t)
    pose.intent=liveIntent(this.intent,names[this.id],pose,dt,fieldBreeze(t,this.x,this.z),skyPhase.value,
      {focused:this.attention,watching:!!focus,wonder:this.wonder,concern:this.concern,...this.intentContext,emotion:mood,activity:listening?'watch':this.intentContext.activity},
      this.intentOverride)
    if(!occupied&&this.farewell&&!motion&&!pose.reply&&!stretch&&!pose.intent.protected&&pose.intent.hands==='free')
      pose.farewell=this.farewell
    const peer=this.intentContext.partner
    const exchange=this.conversation||this.intentContext.activity==='talk'||peer&&peer!=='visitor'
    const response=this.presence.layer(t,dt,pose,reduced,exchange&&(!this.take||this.take.speech)?speakingNow:undefined)
    this.boots(t,dt,pose,height)
    // The body settles out of the last word. Don't synthesize extra
    // mouth movements from that residual gesture after closing a caption.
    this.face.tick(t,dt,gaze.eyeX+gaze.scan+(response?.x??0),gaze.eyeY+(response?.y??0),
      speakingNow?this.talk:0,this.smile,.403+.237*sin(.673*t),this.wonder,this.concern,undefined,lips,response)
    if(this.take&&!this.take.step(dt))this.take=undefined
  }
}
