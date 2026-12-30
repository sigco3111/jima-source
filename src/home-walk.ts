import type {Circle,Place} from './lanes.ts'
import {clamp} from './math.ts'
import type {Partition} from './home-plan.ts'
import {blocked,clipScreens,floorMove,insideX,insideZ,radius,wall} from './room-floor.ts'

const width=3.95,rear=-4.73,front=4.60,jamb=.982
const side=width+radius,back=rear-radius,face=front+radius
const throat=jamb-radius,panel=4.49,leaf=.05+radius

function shell(p:Place,x:number,z:number,gap:number){
  if(Math.abs(p.x)>=side||p.z<=back||p.z>=face)return
  wall(p,x,z,-side,side,back,-insideZ)
  wall(p,x,z,-side,-insideX,back,face)
  wall(p,x,z,insideX,side,back,face)
  wall(p,x,z,-side,-throat,insideZ,face)
  wall(p,x,z,throat,side,insideZ,face)
  // The two expanded leaves become a single barrier until there is
  // shoulder clearance. Resolving them separately could squeeze through.
  if(gap<0)wall(p,x,z,-side,side,panel-leaf,panel+leaf)
  else {
    wall(p,x,z,-side,-gap,panel-leaf,panel+leaf)
    wall(p,x,z,gap,side,panel-leaf,panel+leaf)
  }
}

export function homeWalk(x:number,z:number,dx:number,dz:number,open:number,blocks:Circle[],owner?:Circle,screens?:readonly Partition[]){
  return floorMove(x,z,dx,dz,blocks,owner,shell,jamb*clamp(open)-radius,screens)
}

// A moved wardrobe can leave an old save inside wood or in a tiny pocket
// trapped behind it. Ordinary collision response assumes a clear starting
// point. On load only, find the nearest walkable point linked to the aisle.
// Residents can temporarily occupy that floor without dividing the room.
export function homeLanding(x:number,z:number,open:number,blocks:Circle[],people:Circle[],screens:readonly Partition[]){
  const [u,v]=homeWalk(x,z,0,0,open,[],undefined,screens)
  // Ignore rounding errors when a point on a wall is converted back from
  // island coordinates. Such a save should keep its original pose.
  const valid=Math.abs(u-x)+Math.abs(v-z)<1e-9&&!blocked(x,z,blocks)&&!blocked(x,z,people)
  if(valid&&Math.abs(x)<=.85)return [x,z] as const

  const size=.1,cols=Math.floor(insideX/size),rows=Math.floor(insideZ/size)
  const width=2*cols+1,seen=new Uint8Array(width*(2*rows+1))
  const queue=[rows*width+cols],probe={x:0,z:0}
  seen[queue[0]]=1
  let best=Infinity,hit:[number,number]|undefined
  const steps=[-1,1,-width,width]
  for(let i=0;i<queue.length;i++){
    const k=queue[i],a=(k%width-cols)*size,b=(Math.floor(k/width)-rows)*size
    if(blocked(a,b,blocks))continue
    probe.x=a;probe.z=b
    clipScreens(probe,a,b,screens)
    if(a!==probe.x||b!==probe.z)continue
    const d=(a-x)**2+(b-z)**2
    if(valid&&d<.18**2)return [x,z] as const
    if(d<best&&!blocked(a,b,people)){hit=[a,b];best=d}
    for(const delta of steps){
      const j=k+delta
      if(seen[j]!==0||Math.abs(k%width-j%width)>1)continue
      seen[j]=1
      queue.push(j)
    }
  }
  return hit
}

// Only the neighbours' circle-based route planner uses this approximation.
// Overlap the discs across the wall depth but stop at the two door posts.
export function wallDiscs():Circle[]{
  const r=.336,side=width-.18,back=rear+.18,face=front-.15
  const discs:Circle[]=[]
  function row(x:number,z:number,u:number,v:number,skipEnds=false){
    const n=Math.ceil(Math.hypot(u-x,v-z)/.52)
    for(let i=skipEnds?1:0;i<=(skipEnds?n-1:n);i++){
      discs.push({x:x+(u-x)*i/n,z:z+(v-z)*i/n,r})
    }
  }
  row(-side,back,side,back)
  for(const s of [-1,1]){
    row(s*(jamb+r),face,s*side,face)
    row(s*side,back,s*side,face,true)
  }
  return discs
}
