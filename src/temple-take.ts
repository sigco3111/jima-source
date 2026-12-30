import {Vector3,type Quaternion} from 'three'
import {smooth} from './math.ts'

export const templeCredit={
  title:'VIDIMU v1.1.0 – Multimodal video and IMU kinematic dataset on daily life activities using affordable devices',
  author:'Mario Martínez-Zarzuela, Javier González-Alonso, Míriam Antón-Rodríguez, Francisco Javier Díaz-Pernas, Henning Müller and Cristina Simón-Martínez',
  source:'https://doi.org/10.5281/zenodo.8210563',
  paper:'https://doi.org/10.1038/s41597-023-02554-9',
  license:'https://creativecommons.org/licenses/by/4.0/',
  changes:'Measured and smoothed a left arm lift and head tilt, fitted depth, reach and palm orientation for JIMA.'
} as const

// At 10 Hz, wrist rise, lateral offset from the held position, elbow
// distance from shoulder, eye-line tilt (hundredths, tilt in radians).
const keys = new Int8Array([
  1,35,18,5,
  3,36,18,5,
  8,38,20,4,
  18,40,22,5,
  33,39,25,8,
  54,37,35,12,
  78,27,47,16,
  94,12,48,16,
  100,4,46,16,
  100,1,44,16,
  100,0,43,16,
  100,-1,43,16,
  100,-1,44,16,
  100,-1,44,16,
  100,0,44,16,
  100,1,44,15,
  100,2,44,16,
  100,2,43,16,
  99,3,43,15,
  97,11,44,15,
  90,26,47,15,
  71,42,45,12,
  41,49,34,7,
  17,46,23,4,
  4,38,16,2,
  0,31,13,1,
  0,28,13,0,
  0,28,13,-1,
  0,28,13,-1,
])
export const templeDuration=2.8
type Joint={position:Vector3,quaternion:Quaternion}
type Palm=(side:number,fingers:Vector3,normal:Vector3)=>Quaternion

/** A small pause to brush the left temple. Only the resting hand is free. */
export function templeTake(age:number,weight=1){
  if(!(age>0&&age<templeDuration&&weight>0&&weight<=1))return
  const tick=age*10,i=Math.floor(tick),t=tick-i,v=1-t
  function sample(k:number){
    const at=(j:number)=>keys[4*Math.max(0,Math.min(28,i+j))+k]
    return (at(-1)*v*v*v+at(0)*(4-6*t*t+3*t*t*t)+at(1)*(4-6*v*v+3*v*v*v)+at(2)*t*t*t)/600
  }
  const lift=weight*sample(0)*smooth(0,.21,age)*smooth(2.6,2.35,age)
  const arc=sample(1),elbow=sample(2)
  const roll=-weight*sample(3)*smooth(0,.35,age)*smooth(2.8,2.31,age)
  return {
    credit:templeCredit,roll,lift,
    guide(head:Joint,base:Vector3,target:Vector3,pole:Vector3,length:number){
      const point=new Vector3(.184,.05,.208).applyQuaternion(head.quaternion).add(head.position)
      point.x+=length*.42*arc
      base.y+=length*.018*lift
      target.lerp(point,lift)
      target.z+=length*.419*Math.sin(Math.PI*lift)
      pole.lerp(new Vector3(.25+.76*elbow,-.93,.54),smooth(0,.98,lift))
    },
    hand(head:Joint,wrist:Joint,palm:Palm){
      // Carry the fingers forwards, then up. Interpolating directly from
      // down to up collapses the aim as the hand passes the elbow.
      const turn=Math.PI*lift
      const fingers=new Vector3(-.17,-.97,.21).lerp(
        new Vector3(-.61,.76,-.28).applyQuaternion(head.quaternion),.5-.5*Math.cos(turn))
      fingers.z+=Math.sin(turn)
      fingers.y+=.12*Math.sin(turn)
      const normal=new Vector3(-1,0,0).lerp(
        new Vector3(-.34,-.08,-1).applyQuaternion(head.quaternion),smooth(.22,.976,lift))
      wrist.quaternion.slerp(palm(1,fingers,normal),smooth(.015,.38,lift))
    },
  }
}
export type TempleGesture=NonNullable<ReturnType<typeof templeTake>>

// Begin once as the keeper turns to look across the water. Entering
// visibility or loading a save half way through a stop must not pop
// a raised hand into view. An interruption commits to a soft release.
export function templeWatch(){
  let armed=false,age=-1,release=0
  function reset(){
    armed=false
    age=-1
    release=0
  }
  function step(dt:number,wait?:number){
    const elapsed=4.8-(wait??0)
    if(age<0){
      if(armed&&wait!==undefined&&elapsed>=0&&elapsed<=.15)age=elapsed
      armed=elapsed<0
    }else if(wait===undefined||release>0){
      // Coast briefly before returning to the resting hand.
      age+=.07*Math.exp(-release/.07)*(1-Math.exp(-dt/.07))
      release+=dt
    }else age=elapsed
    if(age>=templeDuration||release>=.61)reset()
    return templeTake(age,smooth(.61,0,release))
  }
  return {reset,step}
}
