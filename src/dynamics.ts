import {HOME} from './map.ts'
import {clamp} from './math.ts'

/** Apparent acceleration in the traveller's frame. Rigid pieces use the
 * shell transform directly. Loose fittings feel the change of velocity.
 * Track the actual angle continuously, not a wrapped Euler readback. */
export const inertia={x:0,y:0,z:0,yaw:0}
let px=HOME.x,py=HOME.y,pz=HOME.z,heading=HOME.angle
let vx=0,vy=0,vz=0,omega=0
export function resetInertia(){
  px=HOME.x;py=HOME.y;pz=HOME.z;heading=HOME.angle
  vx=vy=vz=omega=0
  inertia.x=inertia.y=inertia.z=inertia.yaw=0
}
export function senseMotion(dt:number){
  if(dt<.00001||dt>.15||Math.hypot(HOME.x-px,HOME.z-pz)>.62){resetInertia();return}
  const dx=(HOME.x-px)/dt,dy=(HOME.y-py)/dt,dz=(HOME.z-pz)/dt,da=(HOME.angle-heading)/dt
  const c=Math.cos(HOME.angle),s=Math.sin(HOME.angle)
  const blend=1-Math.exp(-22*dt)
  const blendAccel=(v:number,d:number,limit:number)=>v+blend*(clamp(d/dt,-limit,limit)-v)
  inertia.x=blendAccel(inertia.x,c*(vx-dx)-s*(vz-dz),6)
  inertia.y=blendAccel(inertia.y,vy-dy,5)
  inertia.z=blendAccel(inertia.z,s*(vx-dx)+c*(vz-dz),6)
  inertia.yaw=blendAccel(inertia.yaw,omega-da,1.8)
  vx=dx;vy=dy;vz=dz;omega=da
  px=HOME.x;py=HOME.y;pz=HOME.z;heading=HOME.angle
}

// Gravity at a point of attachment, with Euler and centripetal terms.
export function localForce(x:number,z:number){
  return {
    x:inertia.x+z*inertia.yaw+x*omega*omega,
    y:inertia.y-9.81,
    z:inertia.z-x*inertia.yaw+z*omega*omega
  }
}
