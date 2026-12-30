import {smooth,clamp} from './math.ts'
import type {FolkStair} from './folk-types.ts'
import {folkOpen} from './folk-floor.ts'
import {springOpen} from './hall-stairs.ts'
import type {Boundaries} from './walk.ts'

type Point={x:number,y:number,z:number}

// A ramp through the tread centres gives each ankle its own support
// without making the pelvis jump from one step to the next. In the flats
// the first tread shares half a riser with the landing. The Hall starts
// with a full riser, so ease that extra half in over the first half-step.
export function stairSurfaces(route:Point[],hallSteps=0){
  const flights:(FolkStair|undefined)[]=[]
  for(let i=1;i<route.length;i++){
    const {x,y,z}=route[i-1],p=route[i],rise=p.y-y
    if(rise<2)continue
    const dx=p.x-x,dz=p.z-z,square=dx*dx+dz*dz
    if(!square)continue
    flights[i]={x,y,z,dx:dx/square,dz:dz/square,rise,lead:hallSteps?.5/hallSteps:0}
  }
  return flights
}

export function stairHeight(s:FolkStair,x:number,z:number){
  const t=(x-s.x)*s.dx+(z-s.z)*s.dz
  return s.y+s.rise*clamp(t+Math.min(s.lead,Math.max(0,t)))
}

// A glance and a conversation share the same line test. The initial
// height is the visitor's eye, the destination is the resident's chest.
export function withinEarshot(bounds:Boundaries,eye:Point,at:Point,lift=0){
  const dx=at.x-eye.x,dz=at.z-eye.z,dy=at.y+lift-eye.y
  if(Math.abs(dy)>1.22||dx*dx+dy*dy+dz*dz>2.98**2)return false
  const n=Math.ceil(Math.sqrt(dx*dx+dz*dz)/.19)
  for(let i=1;i<n;i++){
    const s=i/n,x=eye.x+s*dx,z=eye.z+s*dz
    const foot=eye.y-1.485+s*(dy+.165)
    const room=springOpen(x,z,foot)??folkOpen(x,z,foot)
    if(room===false||room===undefined&&(!bounds.districtClear(x,z,.025)||bounds.rock(x,z,.025)||bounds.fixedAt(x,z,.025)))return false
  }
  return true
}

// A pair shares a clock. Leave room to turn first and for a breath
// between the two lines. In the quiet part both go back to work.
export function conversationBeat(clock:number,id:number,other:number){
  const first=Math.min(id,other),second=Math.max(id,other)
  const seed=first*13+second*7
  const t=(clock+seed*.79)%(10+seed%5)
  if(t>6.4)return
  const opens=seed%2?first:second
  return id===opens?t>1.12&&t<3.12:t>3.52&&t<5.98
}

// A check of the work and a shorter finishing pass, followed by a rest.
// The reach filter in Resident smooths interruption by walking or speech.
export function effort(task:string,t:number,id:number,reduced:boolean){
  const peak=task==='gather'?.77:task==='tend'?.66:task==='work'?.6:task==='inspect'?.39:0
  if(!peak)return 0
  if(reduced)return peak*.64
  const span=(task==='work'?4.9:task==='inspect'?7.3:6.2)+.19*(id%5)
  const u=t/span%1
  const first=smooth(.04,.22,u)*smooth(.54,.34,u)
  const finish=smooth(.46,.61,u)*smooth(.86,.71,u)
  return peak*(.16+.84*first+.53*finish)
}
