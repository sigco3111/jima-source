import type {Circle,Place} from './lanes.ts'
import {clamp} from './math.ts'
import {partitions,type Partition} from './home-plan.ts'

export const radius=.257
export const insideX=3.6-radius-.11,insideZ=4.4-radius-.118

// Door posts project beyond the paper. Clip the whole sight segment to
// the depth of each panel so even a grazing look catches its return.
export function acrossScreen(a:Place,b:Place,screens:readonly Partition[]=partitions[1]){
  const dz=b.z-a.z,dx=b.x-a.x
  for(const s of screens){
    const depth=s.depth??.198
    if(Math.max(a.z,b.z)<s.z-depth||Math.min(a.z,b.z)>s.z+depth)continue
    const x=dz?a.x+dx*clamp((s.z-depth-a.z)/dz):a.x
    const u=dz?a.x+dx*clamp((s.z+depth-a.z)/dz):b.x
    if(Math.max(x,u)>s.x0-.147&&Math.min(x,u)<s.x1+.147)return true
  }
  return false
}

// Each rectangle already includes the player's radius. At a corner the
// last slab entered is the one hit. Preserve travel along the other axis.
export function wall(p:Place,x:number,z:number,left:number,right:number,near:number,far:number){
  if(p.x<=left||p.x>=right||p.z<=near||p.z>=far)return
  const edge=x<=left?left:x>=right?right:undefined
  const end=z<=near?near:z>=far?far:undefined
  if(edge!==undefined&&(end===undefined||(edge-x)/(p.x-x)>(end-z)/(p.z-z)))p.x=edge
  else if(end!==undefined)p.z=end
  else {
    // A moving leaf can touch a stationary player. Resolve to the nearest
    // clear edge, staying on the side of the panel they approached from.
    const X=x-left<right-x?left:right,Z=z-near<far-z?near:far
    if(Math.abs(x-X)<Math.abs(z-Z))p.x=X
    else p.z=Z
  }
}

export function clipScreens(p:Place,x:number,z:number,screens:readonly Partition[]){
  for(const s of screens){
    const depth=(s.depth??.198)+radius,edge=.084+radius
    wall(p,x,z,s.x0-edge,s.x1+edge,s.z-depth,s.z+depth)
  }
}

type Walls=(p:Place,oldX:number,oldZ:number,gap:number)=>void
function resolve(p:Place,d:Circle){
  const u=p.x-d.x,v=p.z-d.z,limit=radius+d.r
  if(u*u+v*v>=limit*limit-1e-12)return false
  const n=Math.hypot(u,v)
  if(n<.00001)p.x=d.x-Math.sign(d.x||1)*limit
  else {p.x=d.x+u*limit/n;p.z=d.z+v*limit/n}
  return true
}

export function blocked(x:number,z:number,blocks:Circle[],owner?:Circle){
  if(owner&&(x-owner.x)**2+(z-owner.z)**2 < (radius+owner.r)**2-1e-10)return true
  for(const d of blocks)if((x-d.x)**2+(z-d.z)**2 < (radius+d.r)**2-1e-10)return true
  return false
}

export function floorMove(x:number,z:number,dx:number,dz:number,blocks:Circle[],owner:Circle|undefined,walls:Walls,gap=0,screens:readonly Partition[]=partitions[1]){
  const steps=Math.max(1,Math.ceil(Math.hypot(dx,dz)/.05)),p={x,z}
  function limit(oldX:number,oldZ:number){
    walls(p,oldX,oldZ,gap)
    clipScreens(p,oldX,oldZ,screens)
  }
  limit(x,z)
  for(let k=0;k<steps;k++){
    const oldX=p.x,oldZ=p.z
    p.x+=dx/steps;p.z+=dz/steps
    limit(oldX,oldZ)
    for(let pass=0;pass<8;pass++){
      let pushed=false
      for(const d of blocks)if(resolve(p,d))pushed=true
      if(owner&&resolve(p,owner))pushed=true
      if(!pushed)break
      limit(oldX,oldZ)
      // In a narrowing slot the wall and a resident can project the
      // player back into each other. Don't ratchet through by a few
      // millimetres each tick if this substep has no clear endpoint.
      if(pass===7&&blocked(p.x,p.z,blocks,owner)&&!blocked(oldX,oldZ,blocks,owner)){
        p.x=oldX;p.z=oldZ
      }
    }
  }
  return [p.x,p.z] as const
}

function closedRoom(p:Place){
  p.x=clamp(p.x,-insideX,insideX)
  p.z=clamp(p.z,-insideZ,insideZ)
}
export function roomMove(x:number,z:number,dx:number,dz:number,blocks:Circle[],owner?:Circle,screens?:readonly Partition[]){
  return floorMove(x,z,dx,dz,blocks,owner,closedRoom,0,screens)
}
