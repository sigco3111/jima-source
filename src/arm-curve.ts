import type {ArmDirections} from './arm-cycle.ts'

// Four directions per exposure. Each signed byte spans one Cartesian
// coordinate. Normalize after cubic interpolation, just as for the Core
// spline. The approach is clamped, all other curves include the seam.
export function readCurve(bytes:Int8Array,phase:number,loop:boolean,out:ArmDirections){
  const n=bytes.length/12
  const x=loop?(phase-Math.floor(phase))*n:Math.min(1,Math.max(0,phase))*(n-1)
  const i=Math.floor(x),t=x-i,u=t*t,v=u*t
  const a=12*(loop?(i+n-1)%n:Math.max(0,i-1))
  const b=12*(loop?i%n:i)
  const c=12*(loop?(i+1)%n:Math.min(n-1,i+1))
  const d=12*(loop?(i+2)%n:Math.min(n-1,i+2))
  const w0=u-(t+v)*.5,w1=1-2.5*u+1.5*v,w2=.5*t+2*u-1.5*v,w3=(v-u)*.5
  for(let j=0,k=0;j<4;j++,k+=3){
    out[j].set(
      w0*bytes[a+k]+w1*bytes[b+k]+w2*bytes[c+k]+w3*bytes[d+k],
      w0*bytes[a+k+1]+w1*bytes[b+k+1]+w2*bytes[c+k+1]+w3*bytes[d+k+1],
      w0*bytes[a+k+2]+w1*bytes[b+k+2]+w2*bytes[c+k+2]+w3*bytes[d+k+2]
    ).normalize()
  }
}
