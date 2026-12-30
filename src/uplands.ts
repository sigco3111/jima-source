import {clamp,mix,noise,smooth,softMax} from './math.ts'
import {shelfClearance,shelfPads} from './shelf.ts'

// Outer profile. The triangular coves meet the wash at different angles,
// so neither the wide view nor a walk along the tide reads as one oval.
const oval=(x:number,z:number,w:number,h:number)=>Math.min(w,h)*(1-Math.sqrt(x*x/(w*w)+z*z/(h*h)))
export function upperCoast(x:number,z:number){
  let d=oval(x-261,z+37,142,150)
  d=softMax(d,oval(x-264,z+156,76,44),13)
  d=softMax(d,oval(x-178,z+123,51,56),8)
  d=softMax(d,oval(x-243,z-83,56,39),9)
  d=softMax(d,oval(x-161,z-34,36,59),7)
  d=softMax(d,oval(x-335,z-45,58,54),8)
  d=softMax(d,oval(x-352,z+112,49,42),7)
  // The lee passage from Haven runs between two sheltered bowls.
  d=-softMax(-d,123-x+13*mound(z+36,0,71,1),6)
  d=softMax(d,oval(x-132,z+34,43,14),7)
  d=-softMax(-d,oval(x-391,z+80,32,14),6)
  d=-softMax(-d,oval(x-297,z-105,12,36),5)
  d=-softMax(-d,oval(x-194,z-88,15,31),7)
  d=-softMax(-d,oval(x-220,z+200,18,17),6)
  const sea=3.95*noise(.046*x,.042*z)+1.9*noise(.095*x,.12*z)+.65*noise(.244*x,.283*z)+.28*noise(.57*x,.48*z)
  return d+sea*(.31+.69*smooth(121,152,x))
}

function mound(x:number,z:number,w:number,h:number){
  const k=Math.max(0,1-x*x/(w*w)-z*z/(h*h))
  return k*k
}
// The grade and the crests are separate fields. Widening an aisle or
// adding another lane can cut a saddle without moving the coastline.
export function upperHeight(x:number,z:number,d=upperCoast(x,z)){
  if(d<=0)return d*.285
  const town=Math.sqrt(Math.max(166-x,x-276,0)**2+Math.max(-80-z,z-10,0)**2)
  if(town<3.7)return 6
  const archive=Math.sqrt(Math.max(207-x,x-233,0)**2+Math.max(-142-z,z+113,0)**2)
  if(archive<.92)return 13.5
  const road=shelfClearance(x,z)
  const ridges=smooth(-83.7,-112.08,z)
  const delta=smooth(13.7,70,z)
  const dunes=smooth(282,365,x)
  const climb=smooth(112,162,x)
  const grade=3.84+2.16*climb+7.5*ridges-5.18*delta-4*dunes*(1-delta)
  const grain=.84*noise(.062*x,.055*z)+.22*noise(.138*x,.17*z)+.076*noise(.477*x,.43*z)
  const relief=14.4*mound(x-179,z+129,42,32)+11.8*mound(x-252,z+155,26,47)
    +21.2*mound(x-304,z+129,33,48)+10.6*mound(x-357,z+105,43,32)
    +9.7*mound(x-302,z+69,24,38)+8.4*mound(x-332,z+14,29,35)
    +6.3*mound(x-147,z+61,22,28)+4.91*mound(x-137,z+6,18,34)
    +4.3*mound(x-174,z-44,25,21)+6.1*mound(x-283,z-29,34,24)
  const rise=relief*(1+.068*grain)+grain*(1+.43*ridges-.46*delta)
  const levee=smooth(0,12,road)*smooth(3.7,15,town)*smooth(.92,13,archive)
  let y=grade+rise*levee+.034*grain*smooth(.94,3,archive)*smooth(3.7,8,town)*smooth(0,2,road)
  for(const p of shelfPads){
    const q=(x-p.x)**2+(z-p.z)**2
    if(q<(p.r+4.6)**2)y=mix(p.y,y,smooth(p.r+.78,p.r+4.6,Math.sqrt(q)))
  }
  const beach=.49*smooth(-.27,3.7,d)
  return mix(beach,Math.max(.46,y),smooth(.42,4.3+4.7*smooth(125,152,x)+10*ridges+3*delta,d))
}

// The eastern shelf has a 60 cm lattice, three tide pixels per cell.
// The same diagonal is used by the mesh, the foam chart and walking.
// Store raw depths until the painter rolls the submerged faces.
export const westGrid={x:-43,z:-69.2,width:818,depth:591,step:.2}
export const eastGrid={x:120.6,z:-207.8,width:484,depth:566,step:.6}
export function heightSampler(grid:typeof eastGrid,profile:(x:number,z:number)=>number){
  const {x:left,z:top,width,depth,step}=grid,stride=width+1
  const heights=new Float32Array(stride*(depth+1)).fill(NaN)
  function vertex(i:number,j:number){
    const k=j*stride+i,y=heights[k]
    if(!Number.isNaN(y))return y
    return heights[k]=profile(left+i*step,top+j*step)
  }
  function sample(x:number,z:number){
    const a=(x-left)/step,b=(z-top)/step
    if(a>width||b<0||b>depth)return -5
    const i=clamp(Math.floor(a),0,width-1),j=clamp(Math.floor(b),0,depth-1)
    const u=a-i,v=b-j,h=vertex(i+1,j),k=vertex(i,j+1)
    const y=u+v<=1?vertex(i,j):vertex(i+1,j+1)
    if(u+v<=1)return y+u*(h-y)+v*(k-y)
    return y+(1-v)*(h-y)+(1-u)*(k-y)
  }
  return {vertex,sample}
}
export const {vertex:upperVertex,sample:upperGround}=heightSampler(eastGrid,upperHeight)
