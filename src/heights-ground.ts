import {clamp,mix,noise,smooth} from './math.ts'

// Haven metres, as for upperWalk. The worn mosaic already on its western
// end becomes a fork. The two veranda floors and the walk all use the same
// ground sampler so visitors can enter without a cut or a second floor.
type Station=[x:number,z:number,y:number]
// The two end posts frame the top tread. The tea steps enter from +X
// and the reading steps from +Z, with the opening along the other axis.
export const teaDeck={x:16.32,z:-28.29,halfX:2.92,halfZ:2.41,y:13.32,opening:[-.223,1.87]}
export const bookDeck={x:20.16,z:-46.55,halfX:2.56,halfZ:2.36,y:7.76,opening:[-.45,1.68]}
// The long edges of the landing are level between the two bridge posts.
// The stone begins in the timber rebate and extends to the far guardrail.
export const bellSill={x:20.42,y:6.16,z:-40.23,half:.96,back:.187,eye:.122,tie:.79,
  east:22.856,foot:-37.49,head:-43.86}
export function bookSection(z:number){
  const s=bellSill
  const down=clamp((z-s.z-s.half)/(s.foot-s.z-s.half))
  const up=clamp((s.z-s.half-z)/(s.z-s.half-s.head))
  const turn=smooth(.22,1,up)
  const west=mix(s.x+s.back,19.36,down)
  return {
    left:mix(west,bookDeck.x+bookDeck.opening[0],turn),
    right:mix(mix(s.east,21.32,down),bookDeck.x+bookDeck.opening[1],turn),
    level:s.y+(5.05-s.y)*down+(bookDeck.y-s.y)*up
  }
}
export const verandaRail={x:.116,z:.11,y:.889}
export const plankTop=.013
const fork:Station=[20.18,-36.74,5.05]
export const stairRoutes:Station[][]=[
  [[25.5,-34.44,3.84],[24.17,-34.44,3.92],[22.4,-34.71,4.48],[21.18,-35.56,4.97],fork],
  [fork,[19.41,-36.75,5.05],[17.75,-36.15,5.77],[17.67,-34.67,6.61],[18.87,-33.6,7.52],
    [21.15,-32.91,8.83],[22.55,-31.58,9.98],[22.5,-29.59,11.15],[21.52,-28.21,12.17],
    [19.69,-27.52,13.14],[19.27,-27.5,13.32]],
  [fork,[20.35,-37.77,5.05],[21.65,-39.73,6.01],[21.89,-41.52,6.84],
    [21.45,-42.84,7.43],[20.79,-43.69,7.76],[20.79,-44.21,7.76]]
]
const courses=stairRoutes.flatMap(row=>row.slice(1).map(([x,z,y],i)=>{
  const [a,b,h]=row[i],u=x-a,v=z-b
  return {a,b,h,u,v,d:y-h,k:1/(u*u+v*v)}
}))
function porch(x:number,z:number,p:typeof teaDeck){
  return Math.max(Math.abs(x-p.x)-p.halfX,Math.abs(z-p.z)-p.halfZ)
}
function outside(x:number,z:number){
  return x<11.6||x>26.1||z< -51.5||z> -23.5
}

// Test the grade across a shoe instead of relying on terrain triangles
// or where a random rock was scattered. The steepest turn on the steps
// is below 1.02 rise/run at the curb. Bare scarps can exceed 10.
export function onFooting(x:number,z:number,ground:(x:number,z:number)=>number){
  if(outside(x,z))return true
  const r=.112
  const dx=ground(x+r,z)-ground(x-r,z)
  const dz=ground(x,z+r)-ground(x,z-r)
  return dx*dx+dz*dz<=(2*r*1.2)**2
}

// Only the inside edge of each shelf was cut into the spur. Preserve
// the original wave line, the approaches to upperLane and the silk beds.
export function heightsGrade(x:number,z:number,base:number,bellWalk=false){
  if(outside(x,z))return base
  const tea=porch(x,z,teaDeck),book=porch(x,z,bookDeck)
  if(tea<=.09)return teaDeck.y
  if(book<=.09)return bookDeck.y
  const face=.17*noise(.87*x,1.24*z)+.09*noise(.44*x,.38*z)
  const bank=smooth(11.65,13.2,x)*smooth(26.07,24.46,x)*smooth(-23.56,-25.68,z)*smooth(-51.5,-49,z)*smooth(.12,1,base)
  let high=mix(base,teaDeck.y-.39,bank*smooth(6.75,0,tea+face))
  high=mix(high,bookDeck.y-.18,bank*smooth(3.4,0,book+face))
  let nearest=1000,sum=0,weight=0
  for(const {a,b,h,u,v,k,d} of courses){
    const r=x-a,s=z-b,t=clamp((r*u+s*v)*k)
    const sq=(r-u*t)**2+(s-v*t)**2
    nearest=Math.min(nearest,sq)
    if(sq>5)continue
    // Blend adjacent runs over a short landing, staying on the nearer
    // flight where the route doubles back above the mosaic.
    const w=(5-sq)**2/(.12+sq)**3
    weight+=w
    sum+=(h+d*t)*w
  }
  if(weight) high=mix(high,sum/weight,bank*smooth(2.2+face,.75,Math.sqrt(nearest)))
  high=mix(high,teaDeck.y,smooth(.52,.09,tea))
  high=mix(high,bookDeck.y,smooth(.85,.09,book))
  if(bellWalk&&x>18&&x<24.2&&z< -37&&z> -44.19){
    const {left,right,level}=bookSection(z)
    // Leave a little earth under the first board, then the full flat
    // turning space. Blend only beyond the two strings of the staircase.
    const lip=.083*smooth(bellSill.x+.16,bellSill.x-.09,x)*smooth(1.65,.98,Math.abs(z-bellSill.z))
    const apron=Math.max(left-x,x-right)
    high=mix(high,level-lip,smooth(1.32,.29,apron)*smooth(-37,bellSill.foot,z))
  }
  return high
}

export function heightsPath(x:number,z:number,prior:number,bellWalk=false){
  if(outside(x,z))return prior
  let nearest=16
  for(const {a,b,u,v,k} of courses){
    const r=x-a,s=z-b,t=clamp((r*u+s*v)*k)
    nearest=Math.min(nearest,(r-u*t)**2+(s-v*t)**2)
  }
  const paving=Math.sqrt(nearest)
  if(bellWalk&&x>18&&x<24.2&&z< -37&&z> -44.19){
    const {left,right}=bookSection(z)
    prior=Math.min(prior,Math.max(left-x-.15,x-right,z-bellSill.foot))
  }
  return Math.min(prior,paving-.054,porch(x,z,teaDeck)-.063,porch(x,z,bookDeck)-.063)
}
