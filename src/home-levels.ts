import {balconies,balconyDoor,homeStairsPlan,partitions,upperLevel,type Partition,
  rearLoft,rearLoftHalf,rearLoftWidth,rearLoftX,rearLoftBack} from './home-plan.ts'
import {homeLanding,homeWalk} from './home-walk.ts'
import {blocked,floorMove,insideX,insideZ,radius,wall} from './room-floor.ts'
import type {Circle,Place} from './lanes.ts'
import {clamp} from './math.ts'

// Store the route through the house, never an arbitrary height from storage.
// An address with no level is a street-level address from any earlier build.
export type HomeLevel='stairs'|'upper'
type Fixtures={blocks:Circle[],upperBlocks:Circle[]}
const post=.071,edge=.084,margin=radius+edge
const routes=homeStairsPlan.map(({bottomX,topX,z,width},i)=>{
  const sign=Math.sign(topX-bottomX),lo=Math.min(bottomX,topX),hi=Math.max(bottomX,topX)
  const rail=width/2-.072,guard=z+width/2+.066
  const across=(depth:number):Partition=>({x0:lo,x1:hi,z:depth,depth:post})
  const end=(x:number):Partition=>({x0:x,x1:x,z,depth:width/2})
  const bars=[across(z-rail),across(z+rail)]
  const ground=[...partitions[i],...bars,end(topX)]
  const loft=[...bars,across(guard),end(bottomX-sign*.068)]
  // A save from before the stairs were built could be halfway underneath
  // a tread. Close off the run for those saves, keeping both landings open.
  const run={x0:lo+margin,x1:hi-margin,z,depth:rail+post}
  const upstairs=(p:Place,x:number,z:number,open:number)=>balcony(p,x,z,i,open)
  return {ground,loft,lowerSave:[...ground,run],upperSave:[...loft,run],lane:rail-radius-post,upstairs}
})

// Keep the inside face of the rails aligned to the street-side post
// clearance. The narrower cap is above the standing visitor's waist.
export const rearLane=rearLoftWidth/2-radius-.127
function balcony(p:Place,x:number,z:number,id:number,open:number){
  if(rearLoft(id)&&p.z< -insideZ){
    // Keep both shoulders inside the rails. The screen slides towards
    // +X, into its pocket to the right of the head of the stairs.
    const left=rearLoftX-rearLoftHalf+radius+.071
    const right=homeStairsPlan[id].topX-margin
    const edge=rearLoftX+rearLoftHalf*(2*clamp(open)-1)-radius
    if(edge<=left)wall(p,x,z,-4,4,-4.73-radius,-insideZ)
    else {
      wall(p,x,z,-4,left,-4.73-radius,-insideZ)
      wall(p,x,z,Math.min(right,edge),4,-4.73-radius,-insideZ)
    }
    if(p.z< -insideZ){
      p.x=clamp(p.x,rearLoftX-rearLane,rearLoftX+rearLane)
      return
    }
  }
  const {half,front}=balconies[id],gap=balconyDoor-radius
  // Travel through the opening between the parked leaves, then turn along
  // the outer rail. Clip jambs before narrowing to the balcony footprint.
  wall(p,x,z,-4,-gap,insideZ,4.6+radius)
  wall(p,x,z,gap,4,insideZ,4.6+radius)
  const limit=p.z>insideZ?half-radius-.055:insideX
  p.x=clamp(p.x,-limit,limit)
  p.z=clamp(p.z,-insideZ,front-radius-.055)
}

function slope(id:number,x:number,z:number){
  const f=homeStairsPlan[id]
  if(Math.abs(z-f.z)>routes[id].lane+1e-8)return
  const t=(x-f.bottomX)/(f.topX-f.bottomX)
  if(t>=-1e-8&&t<=1+1e-8)return upperLevel*clamp(t)
}

// The camera follows the pitch line and the feet land on the horizontal
// treads. Riser faces are half a going either side of each tread centre.
export function stairFoot(id:number,rise:number){
  const {steps}=homeStairsPlan[id]
  return Math.round(rise*steps/upperLevel)*upperLevel/steps
}
export function homeLevel(rise:number):HomeLevel|undefined{
  return rise===upperLevel?'upper':rise>0?'stairs':undefined
}

export function homeStep(id:number,x:number,z:number,dx:number,dz:number,rise:number,
    open:number,fixtures:Fixtures,people:Circle[],rearOpen=0){
  const route=routes[id]
  // The two end guards belong to opposite floors. Even a long swept move
  // switches sets while inside the run, safely away from both end guards.
  const n=Math.max(1,Math.ceil(Math.hypot(dx,dz)/1.4))
  for(let j=0;j<n;j++){
    const above=rise>=upperLevel*.5
    const [u,v]=above?
      floorMove(x,z,dx/n,dz/n,fixtures.upperBlocks,undefined,route.upstairs,rearOpen,route.loft):
      homeWalk(x,z,dx/n,dz/n,open,people.length?fixtures.blocks.concat(people):fixtures.blocks,undefined,route.ground)
    x=u;z=v
    rise=slope(id,x,z)??(above?upperLevel:0)
  }
  return {x,z,rise}
}

export function homeResume(id:number,x:number,z:number,level:unknown,open:number,fixtures:Fixtures,people:Circle[]){
  if(!Number.isFinite(x)||!Number.isFinite(z))return
  const route=routes[id]
  if(level==='stairs'){
    const rise=slope(id,x,z)
    if(rise===undefined)return
    return {x,z,rise}
  }
  if(level==='upper'){
    if(Math.abs(x)>3.6||z<(rearLoft(id)?rearLoftBack:-4.4)||z>balconies[id].front)return
    const [a,b]=floorMove(x,z,0,0,[],undefined,route.upstairs,1,route.upperSave)
    if(Math.abs(a-x)+Math.abs(b-z)<1e-8&&!blocked(x,z,fixtures.upperBlocks))
      return {x,z,rise:upperLevel}
    if(z< -4.4)return
    const place=homeLanding(x,z,1,fixtures.upperBlocks,[],route.upperSave)
    if(place)return {x:place[0],z:place[1],rise:upperLevel}
    return
  }
  if(level!==undefined||Math.abs(x)>3.36||Math.abs(z)>4.4)return
  const place=homeLanding(x,z,open,fixtures.blocks,people,route.lowerSave)
  if(place)return {x:place[0],z:place[1],rise:0}
}
