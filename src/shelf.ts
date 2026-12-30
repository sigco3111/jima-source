import {clamp} from './math.ts'

// Metres in the same coordinates as Haven. Widths describe the entire
// worn tread. Neighbours reserve their own verge outside that tread.
type Route={name:string,width:number,points:[number,number][]}
export const shelfRoutes:Route[]=[
  {name:'Haven road',width:4,points:[[111,-34.5],[132,-34.5],[150,-34.5],[166,-34.5]]},
  {name:'Crossing',width:6,points:[[166,-34.5],[220,-34.5],[276,-34.5]]},
  {name:'Glass Archive',width:5,points:[[220,-126],[220,-113],[220,-80],[220,-34.5],[220,10]]},
  {name:'West lane',width:4,points:[[189,-80],[189,10]]},
  {name:'East lane',width:4,points:[[251,-80],[251,10]]},
  {name:'North lane',width:4,points:[[166,-60],[276,-60]]},
  {name:'South lane',width:4,points:[[166,-9],[276,-9]]},
  {name:'Salt road',width:3.2,points:[[276,-34.5],[293,-34.5],[311,-44],[330,-40],[354,-46],[377,-37]]},
  {name:'Orchard',width:2.8,points:[[146,-34.5],[149,-15],[157,0],[174,25],[193,32],[218,28]]},
  {name:'Reed beds',width:2.8,points:[[220,10],[218,28],[233,45],[256,56],[253,82],[235,96]]},
  {name:'North pass',width:2.8,points:[[152,-34.5],[151,-71],[163,-88],[180,-98],[194,-99],[220,-95],[245,-101],[258,-122],[277,-142],[291,-172]]}
]
export const shelfPads=[
  {x:131,z:-31.4,r:3,y:4.55},
  {x:140,z:-37.8,r:1.5,y:5.07},
  {x:152,z:-31.1,r:1.5,y:5.78},
  {x:157,z:5,r:1.5,y:5.38},
  {x:178,z:35.5,r:6.25,y:5.27},
  {x:258,z:82,r:1.5,y:.84},
  {x:354,z:-51,r:1.5,y:2.27}
]
export function shelfBiome(x:number,z:number){
  if(x>=163&&x<=279&&z>=-83&&z<=13)return 'city'
  if(z< -82)return 'ridge'
  if(x>319)return 'salt'
  if(z>38)return 'marsh'
  return 'orchard'
}
const segments=shelfRoutes.flatMap(({width,points})=>points.slice(1).map(([u,v],i)=>{
  const [x,z]=points[i],dx=u-x,dz=v-z
  return {x,z,dx,dz,r:width/2,inverse:1/(dx*dx+dz*dz)}
}))
function distance(p:typeof segments[number],x:number,z:number){
  const u=x-p.x,v=z-p.z,t=clamp((u*p.dx+v*p.dz)*p.inverse)
  const a=u-t*p.dx,b=v-t*p.dz
  return Math.sqrt(a*a+b*b)-p.r
}
// Keep exact road distance inexpensive for the field sampler. At one
// tile's centre a segment farther away by more than its full diagonal
// cannot become the nearest segment anywhere inside it.
const step=16,cols=20,rows=22
const bins=Array.from({length:cols*rows},(_,i)=>{
  const x=104+(i%cols+.5)*step,z=-208+(Math.floor(i/cols)+.5)*step
  const lengths=segments.map(p=>distance(p,x,z))
  const limit=Math.min(...lengths)+Math.SQRT2*step
  return segments.filter((_,j)=>lengths[j]<=limit)
})
// Signed distance to the nearest edge, negative within a road.
export function shelfClearance(x:number,z:number){
  const i=Math.floor((x-104)/step),j=Math.floor((z+208)/step)
  const nearby=i>=0&&i<cols&&j>=0&&j<rows?bins[j*cols+i]:segments
  let d=Infinity
  for(const p of nearby)d=Math.min(d,distance(p,x,z))
  return d
}
