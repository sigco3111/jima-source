import {smooth,clamp} from './math.ts'
import {armature} from './lunar-wolf-sculpt.ts'
import {coat} from './lunar-wolf-coat.ts'
import {portrait} from './lunar-wolf-portrait.ts'
import {moonDust} from './moon-dust.ts'

const {sin,cos,max}=Math
const beat=(t:number,a:number,b:number,c:number,d:number)=>smooth(a,b,t)*smooth(d,c,t)

export function lunarWolf(){
  const dust=moonDust(),rig=armature(dust.material)
  const hips=rig.joint('Sacrum',[0,.786,-.47])
  const chest=rig.joint('Withers',[0,.797,.293],hips)
  const neck=rig.joint('Ruff',[0,.921,.372],chest)
  const head=rig.joint('Atlas',[0,1.139,.64],neck)
  const {tail,draw,feet}=coat(rig,hips,chest,neck,head)
  const {eyes,ears,jaw,mouth}=portrait(rig,head,draw)
  const root=rig.finish()
  const coatMesh=root.getObjectByName('Moondust')!
  const line=root.getObjectByName('Kohl and horn')!,light=root.getObjectByName('Amber light')!
  let notice=0
  function tick(time:number,dt:number,howl:number,night:number,still:boolean,attention=0,step=0,walk=0,arrival=1){
    const target=still?0:clamp(attention,-.54,.54)
    notice=dt>0&&!still?notice+(target-notice)*(1-Math.exp(-4.8*dt)):target
    const h=clamp(howl),t=still?0:time
    const inhale=beat(h,.019,.176,.217,.69),lean=beat(h,0,.093,.112,.234)
    const lift=beat(h,.105,.318,.697,.942),voice=beat(h,.194,.304,.728,.848)
    const note=voice*(.917+.045*cos(h*60)+.038*sin(h*31))
    const after=beat(h,.794,.93,.94,1)
    const air=sin(1.91*t+.23*sin(.65*t))*(1-.97*voice)
    // Turn the head in two stages while leaving the paws under the
    // shoulders. A full call brings the muzzle back to the midline.
    const turn=notice*(1-lift)
    const listen=beat((t+1.6)%9,.2,1.3,2.8,4.6)*(1-lift)*(1-Math.abs(notice))
    hips.position.y=.786+.004*air-.011*lean-.005*after
    hips.rotation.z=.007*sin(t*.79)
    chest.position.y=.011+.006*air+.026*inhale-.007*after
    chest.rotation.x=-.026*inhale+.007*air
    chest.rotation.z=-.008*sin(t*.67)
    neck.rotation.set(.013*air+.113*lean-.606*lift+.015*after,
      .28*turn+.023*sin(t*.831)-.067*listen,.011*cos(t*.695),'YXZ')
    // Raise the atlas with the deep inhale. The snout pitches as the
    // vertebrae extend, keeping space under the locks along the nape.
    head.position.set(0,.218+.064*lift,.268-.042*lift)
    head.rotation.set(.012*sin(t*1.671)+.084*lean-.563*lift+.041*after+.018*note*sin(h*32),
      .72*turn-.114*listen+.035*sin(t*.72),.012*sin(t*1.3)+.041*listen-.027*lift,'YXZ')
    // Weight passes from haunch to opposite shoulder. The nose leads
    // the curve and drops into the flowers as the near forepaw rises.
    const phase=step*Math.PI*2
    hips.position.x=.022*walk*sin(phase)
    hips.position.y-=walk*(.015+.012*cos(2*phase))
    hips.rotation.y=-.105*walk
    chest.rotation.y=walk*(.185-.031*sin(phase))
    chest.rotation.z+=.033*walk*sin(phase+.53)
    chest.position.y+=.016*walk*cos(2*phase-.61)
    neck.rotation.x+=walk*(.107+.054*sin(2*phase-.69))
    neck.rotation.y+=.16*walk
    head.rotation.x-=.036*walk*sin(2*phase-1.16)
    jaw.rotation.x=.365*note+.036*inhale+.005*max(0,air)
    mouth.position.y=1.032-1.139-.034*note
    const blink=max(beat(t%6.31,2.46,2.538,2.571,2.706),beat(t%8.41,4.519,4.61,4.652,4.781))
    const close=max(blink,beat(h,.158,.336,.737,.887),smooth(.78,.51,arrival))
    for(let j=0;j<2;j++){
      const s=2*j-1,b=eyes[j],turn=beat((t+j*.26)%5.847,.17,.32,.39,.841)
      b.blink(close)
      ears[j].rotation.set(-.091-.31*lift-.176*turn+.039*sin(t*1.347+j*2),
        s*(.116+.283*turn+.19*listen),-s*(.024+.203*lift+.044*turn))
    }
    tail.forEach((bone,j)=>{
      const a=t*.96-.34*j
      bone.rotation.set(.028*sin(a)+.037*lift-.017*lean+.018*walk,
        .046*cos(a*.866)+.017*sin(a*1.47)+walk*(.036*sin(phase-.47*j)-.059),.012*cos(a))
    })
    coatMesh.castShadow=arrival>.35
    line.visible=light.visible=arrival>.48
    dust.tick(t,voice,night,arrival)
  }
  tick(0,0,0,0,false)
  return {root,tick,feet}
}
