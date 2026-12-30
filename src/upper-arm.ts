import type {BufferGeometry} from 'three'
import type {Fit} from './people.ts'
import {smooth} from './math.ts'

const bell=(x:number)=>Math.exp(-x*x)

// Sculpt in the finished socket frame. The triceps fills the back of
// the arm higher than the biceps on the front. Below it a long flat
// tendon turns toward the point of the elbow.
export function upperArmPlanes(g:BufferGeometry,f:Fit,axis:number,reuse?:Uint8Array){
  const {position,atlas,uv}=g.attributes
  const mm=.001*f.scale
  // The rest UV chart follows the original rings through edits to
  // length and shoulder slope. Keep the entire elbow loop untouched.
  const span=uv.getY(g.userData.loops['Elbow -1'][0])-.083
  const mass=1+.12*(f.build??0)+.09*(f.muscle??0)+.12*(f.upperArm??0)
  const broad=f.name==='Isao'
  const pressure=broad?smooth(.32,.95,f.build??0)*smooth(183,161,axis):0
  for(let i=0;i<g.userData.offset;i++){
    if(reuse?.[i])continue
    const t=(uv.getY(i)-.083)/span
    if(t<=(broad?.14:.28)||t>=.95)continue
    const arm=-2-atlas.getX(i)
    if(pressure&&t<.6&&arm>.15&&arm<.98&&position.getZ(i)<0){
      // Leave room behind the armpit when a full rib cage meets
      // narrow sockets. Ease only the strip shared by ribs and arm.
      const x=position.getX(i),back=smooth(0,-54,position.getZ(i)/mm)
      const fold=smooth(.15,.58,arm)*smooth(.98,.58,arm)
      const ease=pressure*fold*back*smooth(.14,.28,t)*smooth(.6,.4,t)
      position.setX(i,x+Math.sign(x)*mm*.76*ease)
    }
    if(arm<.64)continue
    const x=position.getX(i),z=position.getZ(i),side=Math.sign(x)
    const across=Math.abs(x)/mm-axis,front=z/mm
    const r=Math.hypot(across,front)
    if(!r)continue
    const u=across/r,v=front/r
    const flexor=.54*u+.84*v
    const biceps=smooth(-.346,1.2,flexor)
    const triceps=smooth(-.346,1.2,-flexor)
    // Let the biceps taper into its tendon over a longer, oblique
    // plane. The long head behind it crests closer to the shoulder.
    const belly=bell((t-.6-.063*v)/.164)
    const outer=bell((t-.493+.024*u)/.192)
    const tendon=bell((t-.783)/.157)
    const longHead=smooth(.18,.94,-v)*bell((t-.578)/.14)
    const sleeve=smooth(.64,1,arm)
    const weight=mm*mass*smooth(.28,.541,t)*smooth(.95,.804,t)*sleeve
    let relief=weight*(biceps*((broad?6.48:5.56)*belly-.55*tendon)
      +triceps*((broad?6.1:3.1)*outer-4.7*tendon+1.74*longHead))
    if(broad&&t<.82){
      // Carry the lateral deltoid down over the humerus, shifting a
      // little of the biceps peak up the arm as the profile rolls.
      const insertion=bell((t-.352+.008*v)/.149)*smooth(.14,.25,t)
      const lateral=smooth(.1,.91,u+.44*v)
      const groove=smooth(.54,.97,v)*bell((t-.474)/.074)
      relief+=mm*mass*sleeve*(lateral*(4.58*insertion-1.95*belly)-1.34*groove)*smooth(.82,.68,t)
    }
    position.setX(i,x+side*u*relief)
    position.setZ(i,z+v*relief)
  }
}
