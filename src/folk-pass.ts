import {smooth} from './math.ts'

type Position={x:number,y:number,z:number}
export type Walker=Position&{yaw:number,pace:number,visible?:boolean}

// Predict the closest approach of two moving centres. Both see the same
// signed miss when meeting head on, so both keep to their own right.
// A walker crossing ahead can clear our line without either person stopping.
export function passHeading(actor:Position,heading:number,speed:number,walkers:readonly Walker[]){
  if(speed<.05)return 0
  const dx=Math.sin(heading),dz=Math.cos(heading)
  let turn=0
  for(const peer of walkers){
    if(peer===actor||peer.visible===false||Math.abs(actor.y-peer.y)>1.24)continue
    const x=peer.x-actor.x,z=peer.z-actor.z
    if(x*x+z*z>3.2**2||x*dx+z*dz<.03)continue
    const vx=dx*speed-Math.sin(peer.yaw)*peer.pace
    const vz=dz*speed-Math.cos(peer.yaw)*peer.pace
    const v2=vx*vx+vz*vz
    if(v2<.012)continue
    const time=(x*vx+z*vz)/v2
    if(time<0||time>1.56)continue
    const miss=(x*vz-z*vx)/Math.sqrt(v2)
    if(Math.abs(miss)>.96)continue
    const side=miss<-.08?1:-1
    const pressure=(.96-Math.abs(miss))*smooth(1.56,.62,time)
    const steer=side*Math.min(.83,pressure/Math.max(.54,speed*time))
    if(Math.abs(steer)>Math.abs(turn))turn=steer
  }
  return turn
}
