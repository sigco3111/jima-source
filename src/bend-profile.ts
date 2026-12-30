import {leg} from './rebuild/surface.ts'
import {smooth} from './math.ts'

interface Spot {z:number,d:number,adjust:number,bank:number}
const {min,max,abs}=Math

/** Fit the prototype meridian to the actual character at the knee, thigh
 * and calf. Sample extrema only once, in the undistorted fitted mesh.
 * Using the local radius as sliding distance dragged the broad part of
 * the calf down with the fold, pinching it just above the Achilles. */
export function fitLeg(rows:Spot[],origin:number,upper:number,lower:number){
  if(!rows.length)return 0
  const knots=leg.filter(([d])=>d>=-373&&d<=345).map(([d,,h,,z])=>({
    u:d/(d<0?445:410),h,z,lo:Infinity,hi:-Infinity,mid:0,r:0,shift:0,scale:1
  }))
  for(const p of rows){
    const u=p.d/(p.d<0?upper:lower),z=p.z-origin
    for(const k of knots){
      if(abs(k.u-u)>.029)continue
      k.lo=min(z,k.lo);k.hi=max(z,k.hi)
    }
  }
  for(const k of knots){
    if(k.hi<=k.lo){
      const nearest=knots.reduce((a,b)=>b.hi>b.lo&&abs(b.u-k.u)<abs(a.u-k.u)?b:a,knots.find(n=>n.hi>n.lo)!)
      if(!nearest)return 0
      k.hi=nearest.hi;k.lo=nearest.lo
    }
    k.mid=(k.hi+k.lo)*.5
    k.r=(k.hi-k.lo)*.5
  }
  const hinge=knots.find(k=>!k.u)!
  const thigh=knots.find(k=>k.u===-191/445)!
  const calf=knots.find(k=>k.u===141/410)!
  const base=hinge.r/hinge.h
  const rear=base*(hinge.h-hinge.z)
  for(const k of knots){
    const ref=k.u<0?thigh:calf
    const radius=k.h*(base+(ref.r/ref.h-base)*smooth(0,abs(ref.u),abs(k.u)))
    k.shift=k.z*radius/k.h-k.mid
    k.scale=radius/k.r-1
  }
  for(const p of rows){
    const u=p.d/(p.d<0?upper:lower)
    let i=1
    while(i<knots.length-1&&knots[i].u<u)i++
    const a=knots[i-1],b=knots[i],t=min(1,max(0,(u-a.u)/(b.u-a.u)))
    const mid=a.mid+t*(b.mid-a.mid),r=a.r+t*(b.r-a.r)
    const shift=a.shift+t*(b.shift-a.shift),scale=a.scale+t*(b.scale-a.scale)
    const w=smooth(u<0?.74:.91,u<0?.37:.59,abs(u))
    p.adjust=w*(shift+.8*scale*(p.z-origin-mid))
    p.bank*=min(1.16,max(.32,rear/max(.005,r-mid-w*(shift-.8*scale*r))))
  }
  return hinge.r
}
