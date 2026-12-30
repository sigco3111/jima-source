import {clamp,mix,smooth} from './math.ts'
import type {XZ} from './map.ts'

// A single survey drives the walking track, meadow edges, chart and Momo's
// helm. Rounded knots at the southernmost reach let Momo turn into the
// valley while the rider looks out to sea between the two flower banks.
export const caravan:XZ[]=[
  // Preserve both neighbours of the last cove span. The slope at 19
  // also depends on the next knot, even for a point back at the beach.
  [2.08,-1.53],[7,-1.27],[13,1.11],[19,4.57],[25,8.31],
  [29,13.4],[34,24.8],[38,32],[42,34],[46,32],[51,23],
  [56,11],[60,5.8],[63,4],[67,2.05],[70,1.471],[74,1.88],[78,.63]
]

// Momo turns back towards the coast. The foot of the stair now points
// into Haven, with a short walk to the bridge on its own centreline.
export const turningCourt={x:62,z:4.9,radius:8.5}
export const landingTrail:XZ[]=[
  [69.88,4.9],[70.94,4.85],[72.29,4.41],[73.62,3.51],
  [74.73,2.56],[75.69,2.17],[76.8,2.13]
]

// Nonuniform Hermite interpolation avoids abrupt bends at the inflections.
function interpolate(dots:XZ[],x:number){
  if(x<=dots[0][0])return dots[0][1]
  let i=0
  while(i<dots.length-2&&x>dots[i+1][0])i++
  const a=dots[i],b=dots[i+1],prev=dots[Math.max(i-1,0)],next=dots[Math.min(i+2,dots.length-1)]
  const span=b[0]-a[0],t=clamp((x-a[0])/span)
  // Keep the original tangent at the last beach knot. The first new
  // bend comes sooner than the old lookout at x=32, z=10.45.
  const m0=a[0]===25?span*(10.45-prev[1])/(32-prev[0]):span*(b[1]-prev[1])/(b[0]-prev[0])
  const m1=b[0]===25?span*(10.45-a[1])/(32-a[0]):span*(next[1]-a[1])/(next[0]-a[0])
  return mix(a[1],b[1],t*t*(3-2*t))+t*(1-t)*((1-t)*m0-t*m1)
}

export function way(x:number){return interpolate(caravan,x)}

// The last section of the wide track is also Momo’s berth. This narrower
// footpath around her seaward legs stays open while she sleeps at the landing.
export const berthPath:XZ[]=[landingTrail[1],[69.6,8.35],[67.8,10.36],[64.95,11.61],
  [61.62,12.03],[58.4,11.77],[56,way(56)]]

// Preserve the original windward profile of the high crags behind the
// orchard. Only this contour supplies the northern wall's falloff.
const ridge:XZ[]=[...caravan.slice(0,5),[29,12.27],[34,13.34],[39,11.88],[44,7.22],
  [48,1.96],[53,-2.72],[57,-3.62],[61,-1.94],[64,-.15],...caravan.slice(-3)]
export function ridgeCut(x:number,z:number){
  const offset=z-interpolate(ridge,x)
  const bank=.36*smooth(35,43,x)*smooth(56,49,x)
  const inside=offset<0?.45*smooth(23,27.5,x)*smooth(44,34,x):0
  return Math.abs(offset)/(1+bank+inside)
}

// Span the diagonal with a swept disc. Taking the vertical difference
// from way(x) alone would narrow the lane by 2.6× on the coastal bend.
// Sample the curve once. Reject segments outside the current best radius.
const bends=Array.from({length:61},(_,i)=>{
  const x=17+i,z=way(x),dz=way(x+1)-z
  return {x,z,dz,inv:1/(1+dz*dz)}
})
export function roadBed(x:number,z:number){
  const dz=Math.abs(z-way(x))
  if(x<=22||x>=72)return dz
  let d=dz*dz
  const lo=Math.max(0,Math.floor(x-17-dz)),hi=Math.min(bends.length,Math.ceil(x-17+dz))
  for(let i=lo;i<hi;i++){
    const p=bends[i],a=x-p.x,b=z-p.z
    if(a<0&&a*a>=d)break
    const t=clamp((a+b*p.dz)*p.inv)
    d=Math.min(d,(a-t)**2+(b-t*p.dz)**2)
  }
  return mix(dz,Math.sqrt(d),smooth(22,26,x)*smooth(72,68,x))
}
