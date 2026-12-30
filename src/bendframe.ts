import {Quaternion, Vector3} from 'three'
import {smooth} from './math.ts'

// The hand solve knows where to point, but a shortest swing from one
// segment to the next has no knowledge of the crook of the elbow. Use
// the shoulder projected into the forearm's transverse plane to define
// its anatomical zero. +Z is the inside crease on BOTH arms at bind.
// All operations are local to the limb, including when the torso leans.
export function bendFrame(){
  const local=new Vector3(),inv=new Quaternion(),roll=new Quaternion()
  const axis=new Vector3(0,1,0)
  return (upper:Vector3,fore:Quaternion,fold:Quaternion,bend:number,turn:number)=>{
    local.copy(upper).applyQuaternion(inv.copy(fore).invert())
    const size=Math.hypot(local.x,local.z)
    if(size<1e-5)return turn
    // Rest, straight-arm contacts and a reversed pole have no reliable
    // plane. Ease into the projected basis, independent of playback order.
    const u=bend>=1?1:size, t=Math.max(0,(u-.12)/.88)
    const confidence=t*(2-t)*smooth(.12,.27,u)*smooth(-.68,.34,local.z/size)
    const aim=Math.atan2(local.x,local.z)
    const angle=confidence*aim
    roll.setFromAxisAngle(axis,angle)
    fore.multiply(roll)
    fold.multiply(roll)
    // Keep the original wrist winding. Only the remaining rotation has
    // to travel from the elbow through the two radius supports to the hand.
    return turn-angle
  }
}
