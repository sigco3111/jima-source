import {type Pilot,type Controls} from './drive.ts'
import {turningCourt,way} from './caravan.ts'
import {clamp,smooth} from './math.ts'

export const halt={forward:0,right:0,sprint:false}
export const terminus=turningCourt.x
export const berthHeading=-Math.PI/2
export const travelLimit=104
// "Moored" also covers manual stops and returns to the last safe pose.
export const atHaven=(x:number,z=turningCourt.z)=>x>64||Math.hypot(x-terminus,z-turningCourt.z)<.95
export const shortest=(a:number)=>Math.atan2(Math.sin(a),Math.cos(a))
const remaining=(p:Pilot)=>Math.hypot(p.at.x-terminus,p.at.z-turningCourt.z)
export function berthed(p:Pilot){
  return p.at.safe&&remaining(p)<.1&&Math.abs(shortest(p.at.angle-berthHeading))<.009&&
    Math.abs(p.rudder)<.022&&Math.abs(p.motor)<.05
}

// Nao has the same controls and clearance requirements as a player. Aim
// for a point ahead, slow down through hairpins, ease onto the last shelf.
export function guide(pilot:Pilot,hurry=false):Controls{
  const {x,z,angle}=pilot.at
  const left=remaining(pilot)
  // At the court Momo plants her feet, then walks around her own centre
  // until the back steps face Haven. Use the same sweep and gait as hand
  // steering. Pose alone tells us how far through the turn a save was.
  if(left<.096){
    const error=shortest(berthHeading-angle)
    return {forward:0,sprint:false,right:-clamp(error*3.83,-.8,.8)}
  }
  // Look an equal distance down each grade, even along the steep sides
  // of the coastal crescent. The rear stairs need a little extra room at
  // the tip, so ease the pace before coming back through the other bank.
  const slope=(way(x+1)-way(x-1))*.5
  const tx=Math.min(terminus,x+3.37/Math.hypot(1,slope))
  const tz=tx===terminus?turningCourt.z:way(tx)+(turningCourt.z-way(terminus))*smooth(56,terminus,tx)
  const error=shortest(Math.atan2(tx-x,tz-z)-angle)
  // Let each view open as the shell rounds the bend. Measure the beats
  // along the route so a restored trip picks up at exactly the same pace.
  // Holding forward removes this pause in the stride, never the safe stop.
  const plum=smooth(22,30,x)*smooth(38,32,x)
  const pass=smooth(44,49,x)*smooth(57,52,x)
  const coast=smooth(34,39,x)*smooth(50,45,x)
  const pace=Math.min(hurry?1:1-.29*plum-.27*pass,.99-.28*coast)
  return {
    forward:Math.min(pace,clamp(left*.58))*clamp((.88-Math.abs(error))*2.07),
    sprint:true,
    right:-clamp(error*4.06,-1,1)
  }
}
