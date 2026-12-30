import type {Vector3} from 'three'
import type {Circle,Place} from './lanes.ts'
import type {Resident} from './resident.ts'
import {clamp,mix,smooth} from './math.ts'
import {homePlans} from './home-plan.ts'

// The survey and its compass are anchored to the worktop. The visitor
// can still enter while Nao steps in front of the desk and reads it.
export const surveyStart={x:1.02,z:1.23,yaw:1.14} as const
const desk=homePlans[0].desk
const chart={x:desk.x-1.05,z:desk.z-.142}
const bearing=Math.atan2(desk.x+.012-chart.x,desk.z-chart.z)
type Reader=Pick<Resident,'x'|'z'|'angle'|'disc'|'turn'|'move'>
type Phase='idle'|'approach'|'survey'|'return'

// Reserve the whole short walk before turning. The guest might enter the
// lane mid-step. Allow movement away from a guest already touching her.
function clear(a:Reader,b:Place,others:Circle[]){
  const x=b.x-a.x,z=b.z-a.z,d=x*x+z*z
  for(const p of others){
    const u=p.x-a.x,v=p.z-a.z
    const t=clamp((u*x+v*z)/d)
    if(t>0&&(u-x*t)**2+(v-z*t)**2<(a.disc.r+p.r+.05)**2)return false
  }
  return true
}

/** Nao studies the inked course and steps aside for the visitor.
 * This is a visit-only activity. It never toggles the guest's compass. */
export function reefSurvey(){
  let phase:Phase='idle',wait=1.2,age=0
  let walking=false,reading=false,work=0
  function reset(){
    phase='idle';wait=1.2;age=0
    walking=reading=false;work=0
  }
  function step(a:Reader,dt:number,others:Circle[],inside:boolean,free:boolean){
    if(!(dt>0))return
    walking=reading=false;work=0
    if(!free)return
    wait=Math.max(0,wait-dt)
    if(phase==='idle'){
      if(!inside||wait>0){a.turn(surveyStart.yaw,dt,2.1);return}
      phase='approach'
      wait=24
    }
    if(phase==='survey'){
      a.turn(bearing,dt,2.7)
      if(Math.cos(a.angle-bearing)<.985)return
      age+=dt
      if(age<4.4){
        reading=true
        // Lower the arm before turning away from the table.
        work=.56*smooth(.22,1.24,age)*smooth(3.87,2.82,age)
        return
      }
      phase='return'
    }
    const target=phase==='approach'?chart:surveyStart
    const distance=Math.hypot(target.x-a.x,target.z-a.z)
    if(distance<.006){
      phase=phase==='approach'?'survey':'idle'
      age=0
      return
    }
    if(!clear(a,target,others))return
    const speed=.26+.61*smooth(0,.38,distance)
    const x=a.x,z=a.z
    walking=a.move(target,dt,speed,others)&&(a.x!==x||a.z!==z)
  }
  function focus(out:Vector3){
    // Follow the printed reef route on home-props' survey, pause at
    // the far shore, then read the raised brass needle.
    const u=mix(.21,.82,smooth(.34,2.68,age))
    const v=.48+.183*Math.sin(2*Math.PI*(u-.46))+.078*Math.sin(4*Math.PI*u)
    const dial=smooth(3.03,3.75,age)
    return out.set(mix(desk.x+.782*(v-.5),desk.x+.012,dial),mix(.867,.978,dial),
      mix(desk.z+1.366*(u-.5),desk.z,dial))
  }
  return {reset,step,focus,get walking(){return walking},get reading(){return reading},get work(){return work}}
}
