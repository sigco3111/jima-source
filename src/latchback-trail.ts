import {clamp} from './math.ts'
import type {Boundaries} from './walk.ts'
import type {Circle,Place} from './lanes.ts'
import {apart} from './lanes.ts'
import {doors} from './thresholds.ts'
import {crownleaf,leafWalk} from './leaf-stair-path.ts'

const {cos,sin,abs,floor}=Math
const half=14,width=2*half+1,count=width*width,cell=.62
const radius=1.205
const steps=[1,-1,width,-width,width-1,width+1,1-width,-width-1]

// A rolling patch of trail, including moving neighbours. A player can
// squeeze between two trunks where an animal carrying a box cannot.
export function trail(bounds:Boundaries,ground:(x:number,z:number)=>number,disc:Circle,parts:readonly Circle[]=[]){
  const obstacles:Circle[]=[]
  const queue=new Int16Array(count),parent=new Int16Array(count)
  const point=(i:number)=>({x:disc.x+(i%width-half)*cell,z:disc.z+(floor(i/width)-half)*cell})
  function gather(x:number,z:number){
    obstacles.length=0
    for(const list of [bounds.outside,bounds.rocks,bounds.legs])for(const d of list)
      if(d!==disc&&abs(d.x-x)<12+d.r&&abs(d.z-z)<12+d.r&&!parts.includes(d))obstacles.push(d)
  }
  // Endpoints alone can miss a tangent to a rounded footing. If the
  // closest contact is inside a leg, its normal is perpendicular to the
  // leg. A midpoint disc with this hypotenuse therefore covers every
  // possible contact. Subdivide only when it just grazes an obstacle.
  function sweep(x:number,z:number,dx:number,dz:number,r:number,length2:number):boolean{
    if(length2<.024**2)return true
    dx*=.5;dz*=.5
    const u=x+dx,v=z+dz,half2=length2*.25
    if(bounds.districtClear(u,v,Math.sqrt(r*r+half2)))return true
    return bounds.districtClear(u,v,r)&&sweep(x,z,dx,dz,r,half2)&&sweep(u,v,dx,dz,r,half2)
  }
  function clear(a:Place,b:Place,r=radius,terrain=true){
    // A call near a workshop must leave the animal on the street.
    for(const door of doors)if(abs(b.x-door.doorX)<5&&abs(b.z-door.doorZ)<10){
      const [u,v]=door.local(b.x,b.z)
      if(abs(u)<3.93&&v> -4.7&&v<4.77)return false
    }
    const x=b.x-a.x,z=b.z-a.z,inv=1/(x*x+z*z||1)
    // The leaf steps carry the visitor alone. Keep the chest outside the
    // whole root bed, including a leg that cuts across it between endpoints.
    // A visitor at the seed can still call the bear to the verge.
    if(terrain){
      const t=clamp(((crownleaf.x-a.x)*x+(crownleaf.z-a.z)*z)*inv)
      if(!leafWalk.clear(a.x+x*t,a.z+z*t,r))return false
    }
    for(const p of obstacles){
      const u=p.x-a.x,v=p.z-a.z,t=clamp(inv*(u*x+v*z))
      if((u-t*x)**2+(v-t*z)**2<(p.r+r)**2){
        // A neighbour may have walked up since the previous step.
        if(t===0&&(x||z)&&u*x+v*z<0)continue
        return false
      }
    }
    const length2=x*x+z*z
    if(!bounds.districtClear(b.x,b.z,r)||!sweep(a.x,a.z,x,z,r,length2))return false
    if(!terrain)return true
    const length=Math.sqrt(length2),n=Math.max(1,Math.ceil(length/.48))
    const heel=n>1?.54/length:0
    let y=ground(a.x,a.z)
    for(let i=1;i<=n;i++){
      const u=a.x+x*i/n,v=a.z+z*i/n,h=ground(u,v)
      // A shortcut can run level across a steep face. On planned legs,
      // include the cross-slope between the paw tracks. Leave short
      // steering corrections free to carry a foot off the edge.
      if(n>1&&(i===n||i%2===0)){
        const tilt=ground(u+z*heel,v-x*heel)-ground(u-z*heel,v+x*heel)
        if((tilt/1.08)**2+((h-y)*n/length)**2>.54**2)return false
      }
      if(!(h>.18&&abs(h-y)<.31))return false
      y=h
    }
    return true
  }
  function nearest(x:number,z:number,angle:number,from=0,limit=4){
    gather(x,z)
    // A call at the edge of a bed must not move an already visible
    // companion farther away just to snap it to the next search ring.
    if(from){
      const here={x,z},distance=apart(disc,here)
      if(distance<limit&&clear(disc,disc)&&clear(disc,here,.02,false))limit=distance
    }
    for(let r=from;r<limit;r+=.395)for(let j=0;j<(r?16:1);j++){
      const a=angle+j*Math.PI*.125*(j%2?-1:1)
      const p={x:x+r*sin(a),z:z+r*cos(a)}
      if(!clear(p,p)||from&&!clear(p,{x,z},.08,false))continue
      const y=ground(p.x,p.z)
      if(![0,1,2,3].every(k=>Math.abs(ground(p.x+.56*sin(k*1.571),p.z+.56*cos(k*1.571))-y)<.23))continue
      return p
    }
  }
  function sight(eye:Place){
    gather(disc.x,disc.z)
    return clear(eye,disc,.02,false)
  }
  function plan(goal:Place){
    gather(disc.x,disc.z)
    const distance=apart(disc,goal)
    if(!distance)return
    const step=Math.min(8,Math.max(.05,distance-1.92))/distance
    const near={x:disc.x+step*(goal.x-disc.x),z:disc.z+step*(goal.z-disc.z)}
    if(clear(disc,near))return near
    // Flood to the nearest reachable shoulder of the path. Check
    // diagonals as segments so thin gates are never cut at corners.
    const start=half*(width+1)
    parent.fill(-1);parent[start]=start;queue[0]=start
    let best=start,score=distance,end=1
    for(let front=0;front<end;front++){
      const i=queue[front],a=point(i)
      for(const delta of steps){
        const j=i+delta
        if(j<0||j>=count||parent[j]!==-1||abs(i%width-j%width)>1)continue
        const b=point(j),d=apart(b,goal)
        if(d<1.55||!clear(a,b))continue
        queue[end++]=j;parent[j]=i
        if(d<score){score=d;best=j}
      }
      if(score<1.93)break
    }
    if(best===start)return
    while(best!==start){
      const b=point(best)
      if(clear(disc,b))return b
      best=parent[best]
    }
  }
  return {plan,clear,nearest,sight,gather}
}
