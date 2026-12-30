import {Vector3} from 'three'

// Five individually cut Core shots. Frame numbers refer to the 20 Hz source
// keys. See ardyCredit for generation details and the animation pipeline for provenance.
// For the walk, actual right heel contact follows the guide by one key.
// In the wave, keep two distinct sweeps between nearly matching palms.
// The approach is a one-way curve. Its contact is owned by the game.
const cuts={
  idle:  {frames:80, start:4, end:76, overlap:4},
  walk:  {frames:72, start:25,end:49, overlap:3},
  talk:  {frames:64, start:3, end:61, overlap:3},
  wave:  {frames:64, start:22,end:42, overlap:3},
  reach: {frames:48, start:7, end:20, overlap:0},
}
export type ArmAction=keyof typeof cuts
// Weights actually sampled on this frame. Left/right identify the actor's
// anatomical sides using a variation. A regular action contributes to
// its named weight only, even when a matching intent was requested.
export type ArmTrace=Partial<Record<ArmAction|'variant'|'left'|'right',number>>
type Triplet=readonly [number,number,number]
type Side={shoulder:Triplet,elbow:Triplet,wrist:Triplet,forward:Triplet,palm:Triplet}
type Track={fps:number,frames:number,sample(seconds:number):{left:Side,right:Side}}
export type ArmTakes=Partial<Record<ArmAction,Track>>
export type ArmCycle={fps:number,frames:number,period:number,
  read:(s:number,phase:number,out:ArmDirections)=>void}
export type ArmDirections=readonly [Vector3,Vector3,Vector3,Vector3]
export const directions=():ArmDirections=>[new Vector3(),new Vector3(),new Vector3(),new Vector3()]

const {floor,max,min}=Math
function extract(a:Side):ArmDirections|undefined {
  const out=directions()
  const [upper,lower,forward,palm]=out
  const origin=new Vector3(...a.shoulder)
  upper.fromArray(a.elbow).sub(origin)
  lower.fromArray(a.wrist).sub(origin).sub(upper)
  forward.fromArray(a.forward)
  palm.fromArray(a.palm)
  for(const v of out){
    const m=v.length()
    if(!(m>.08&&m<1.1))return
    v.multiplyScalar(1/m)
  }
  if(Math.abs(forward.dot(palm))>.05||lower.dot(upper)<-.95)return
  return out
}

// Read FK once at load time. A resident evaluates just four small splines per
// arm, irrespective of how many joints are in the source recording.
export function cutArmCycle(name:ArmAction,track:Track):ArmCycle|undefined {
  const {frames,start,end,overlap}=cuts[name], n=end-start
  if(track.fps!==20||track.frames!==frames)return
  const raw:ArmDirections[][]=[[],[]]
  for(let i=0;i<frames;i++){
    const {right,left}=track.sample(i/track.fps)
    const a=extract(right), b=extract(left)
    if(!a||!b)return
    raw[0].push(a);raw[1].push(b)
  }
  // Reject a different shot with the same frame count. A weak performance
  // keeps the captured gesture rather than making a bad take more visible.
  const right=raw[0], left=raw[1]
  const height=(i:number)=>right[i][0].y*.531+right[i][1].y*.469
  const z=(i:number)=>right[i][0].z*.531+right[i][1].z*.469
  if(name==='walk'&&(z(37)-z(25)<.35||left[25][0].z<left[37][0].z))return
  if(name==='wave'&&right.slice(start,end).some((key,i)=>height(i+start)<.09||key[3].z<.58))return
  if(name==='idle'&&raw.some(arm=>arm.some(key=>key[0].y>-.71||key[1].y>-.6)))return
  if(name==='reach'&&z(end)-z(start)<.38)return
  if(name==='talk'&&(height(20)-height(3)<.25||height(20)>-.04||z(20)<.26||right[20][3].y<.35))return

  // Crossfade the outgoing and incoming *directions* in a short symmetric
  // overlap, never truncating either tangent. Periodic uniform cubic B-splines
  // give continuous position, velocity and acceleration at the wrap.
  const keys=raw.map(arm=>{
    const cut=arm.slice(start,overlap?end:end+1)
    for(let j=-overlap;j<overlap;j++){
      const entry=directions(), u=(j+overlap)/(2*overlap)
      for(let k=0;k<entry.length;k++)entry[k].lerpVectors(
        arm[end+j][k],arm[start+j][k],u*u*(3-2*u)).normalize()
      cut[(j+n)%n]=entry
    }
    return cut
  })
  function read(s:number,phase:number,out:ArmDirections){
    const seq=keys[s<0?0:1]
    const frame=(overlap?phase-floor(phase):min(1,max(0,phase)))*n
    const i=floor(frame),t=frame-i,u=1-t
    // A tiny negative seek can round to exactly 1 after wrapping.
    const a=seq[overlap?(i+n-1)%n:max(0,i-1)], b=seq[overlap?i%n:i]
    const c=seq[overlap?(i+1)%n:min(n,i+1)], d=seq[overlap?(i+2)%n:min(n,i+2)]
    const w0=u**3/6,w1=(4-6*t*t+3*t**3)/6,w2=(4-6*u*u+3*u**3)/6,w3=t**3/6
    for(let j=0;j<out.length;j++){
      out[j].copy(a[j]).multiplyScalar(w0).addScaledVector(b[j],w1)
        .addScaledVector(c[j],w2).addScaledVector(d[j],w3).normalize()
    }
  }
  return {fps:track.fps,frames,period:n/track.fps,read}
}
