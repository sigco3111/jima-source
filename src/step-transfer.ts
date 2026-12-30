import type {Group} from 'three'
import type {Fit,footSample} from './people.ts'
import {bootPlant} from './boot-plant.ts'
import {mix,smooth} from './math.ts'

type Step=ReturnType<typeof footSample>
const {sin,cos,hypot,abs}=Math
const duration=.145
const shoe=()=>({x:0,z:0,air:0,yaw:0,pitch:0,age:duration})
const pivot=(pitch:number)=>pitch>0?.161:-.072
const height=(pitch:number)=>.087*cos(pitch)+pivot(pitch)*sin(pitch)

// Running and crouching solve contact themselves. Give both solvers the
// same stride origin when they exchange a planted foot.
export function stepTransfer(body:Group,fit:Fit){
  const plant=bootPlant(body,fit),feet=[shoe(),shoe()]
  let carry=0,active=false,prior=false,moving=false
  let last=NaN,x=0,z=0,yaw=NaN,frame:Group['parent']|undefined
  function reset(){
    plant.reset()
    active=prior=moving=false
    carry=0
    last=yaw=NaN
    feet[0].age=feet[1].age=duration
  }
  return {
    reset,
    resume(distance:number,speed:number,accent:boolean){
      if(distance<last-.0001||distance-last>=.42)reset()
      const stride=active?distance+carry:plant.resume(distance+carry,speed)
      // Keep the phase adjustment chosen at rest, including the first
      // step straight into a run. Never write it to the route distance.
      if(accent&&!active){carry=stride-distance;plant.reset()}
      active=accent
      last=distance
      return stride
    },
    apply(left:Step,right:Step,dt:number,distance:number,speed:number){
      const root=body.position,h=body.scale.y,k=fit.scale
      const turn=body.rotation.y,c=cos(turn),s=sin(turn)
      const delta=hypot(root.x-x,root.z-z)
      const valid=frame===body.parent&&dt>=0&&dt<=.16&&delta<.36&&abs(turn-yaw)<.84
      const start=valid&&active&&!moving&&speed>.011
      // If the accent finishes after a stop, seed the walking solver
      // with the outgoing shoes rather than a fresh phase sample.
      const stop=valid&&prior&&!active&&delta<.0001
      for(let i=0;i<2;i++){
        const a=feet[i],q=i?right:left
        if(!valid||!active)a.age=duration
        if(start)a.age=0
        if(!stop&&a.age>=duration)continue
        const u=(a.x-root.x)/h,v=(a.z-root.z)/h
        const air=Math.max(0,q.lift-k*height(q.pitch))
        // Release each shoe on its own takeoff. Bound the reach if a
        // turn interrupts the transfer while the foot is still planted.
        const prev=smooth(0,duration,a.age)
        if(air>.0025||a.age>0||hypot(u,v)>.35*k)a.age+=dt
        // Consume only the remaining fraction of the smoothstep curve.
        const t=stop||!dt?0:a.age>=duration||prev>=1?1:(smooth(0,duration,a.age)-prev)/(1-prev)
        q.x=mix(c*u-s*v,q.x,t)
        q.z=mix(s*u+c*v,q.z,t)
        q.yaw=mix(a.yaw-turn,q.yaw,t)
        q.pitch=mix(a.pitch,q.pitch,t)
        q.lift=mix(a.air,air,t)+k*height(q.pitch)
        q.roll=k*(pivot(q.pitch)*(1-cos(q.pitch))+.087*sin(q.pitch))
      }
      const dirty=active?false:plant.apply(left,right,dt,distance,speed)
      for(let i=0;i<2;i++){
        const a=feet[i],q=i?right:left
        a.x=root.x+h*(c*q.x+s*q.z)
        a.z=root.z+h*(c*q.z-s*q.x)
        a.yaw=turn+q.yaw
        a.pitch=q.pitch
        a.air=Math.max(0,q.lift-k*height(q.pitch))
      }
      x=root.x;z=root.z;yaw=turn;frame=body.parent
      moving=speed>.011;prior=active
      return dirty
    }
  }
}
