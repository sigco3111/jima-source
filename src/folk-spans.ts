import {floorRise,folkAxes,groundHomes} from './folk-plan.ts'
import {folkSites} from './folk-sites.ts'
import {mix} from './math.ts'
import {EXPANSE} from './map.ts'
import {bellSill} from './heights-ground.ts'

// Each landing follows its own building rather than forcing six different
// wall angles into one street grid. Tangents point along the sill.
type End={site:number,level:number,face:'street'|'side'|'yard',sign:number,
  x:number,y:number,z:number,dx:number,dz:number}
export function sideDoor(site:number){return site===4?-1.12:1.05}
function gate(site:number,level:number,side=0,rear=false):End{
  const h=groundHomes[site],p=folkSites[site]
  const lateral=site<4&&Math.abs(side)===2||site>=4&&!!side
  const u=lateral?Math.sign(side)*h.half:side*3.9
  const v=lateral?(site<4?3.38:sideDoor(site)):rear?h.back:h.edge
  const [x,z]=folkAxes[site].global(u,v)
  const [tx,tz]=folkAxes[site].global(u+(lateral?0:1),v+(lateral?1:0))
  return {x,y:p.y+floorRise*level,z,dx:tx-x,dz:tz-z,site,level,
    face:lateral?'side':'street',sign:Math.sign(side)}
}
const orchard:End={site:-1,level:2,face:'yard',sign:0,x:43.50,y:10.276,z:-23.25,dx:1,dz:0}

// The eastern crossing joins a level landing between the two flights.
export const bookSteps:End={site:-1,level:1,face:'yard',sign:0,x:EXPANSE+bellSill.x,y:bellSill.y,z:bellSill.z,dx:0,dz:1}

function span(a:End,b:End,width:number,arrival=width){
  const dx=b.x-a.x,dz=b.z-a.z,length=Math.hypot(dx,dz)
  function edge(g:End){
    const r=(dx*g.dz-dz*g.dx>0?1:-1)*(g===a?width:arrival)/2
    return {x:g.dx*r,z:g.dz*r}
  }
  const l=edge(a),r=edge(b)
  function point(t:number,side=0){
    return {x:mix(a.x+l.x*side,b.x+r.x*side,t),y:mix(a.y,b.y,t),z:mix(a.z+l.z*side,b.z+r.z*side,t)}
  }
  // Signed distances to the four planes of the trapezoid. Tests and
  // rendering use exactly the same sill corners, even at the angled turn.
  function line(u:number,v:number,s:number,t:number){
    const p=point(u,v),q=point(s,t)
    const n=Math.hypot(q.x-p.x,q.z-p.z)
    const nx=(p.z-q.z)/n,nz=(q.x-p.x)/n
    return (x:number,z:number)=>(x-p.x)*nx+(z-p.z)*nz
  }
  const left=line(0,-1,1,-1),right=line(1,1,0,1),start=line(0,1,0,-1),end=line(1,-1,1,1)
  // Invert the same ruled surface the plank mesh uses. A ratio of
  // perpendicular distances only works when the two sills are parallel.
  function level(x:number,z:number){
    const X=x-a.x,Z=z-a.z,tx=r.x-l.x,tz=r.z-l.z
    const A=dz*tx-dx*tz,B=X*tz-Z*tx+dz*l.x-dx*l.z,C=X*l.z-Z*l.x
    const t=2*C/(-B+Math.sqrt(Math.max(0,B*B-4*A*C)))
    return mix(a.y,b.y,Math.max(0,Math.min(1,t)))
  }
  const minY=Math.min(a.y,b.y)-.42,maxY=Math.max(a.y,b.y)+1.05
  return {a,b,length,point,left,right,start,end,level,minY,maxY}
}
export const spans=[
  span(orchard,gate(4,2,0,true),1.92),
  span(gate(4,2),gate(2,2,-1),1.895),
  span(gate(4,1),gate(2,1,-1),1.895),
  span(gate(4,1,-1),gate(5,1,1),1.91),
  span(gate(5,1),gate(2,1,1),1.89),
  span(gate(0,1,-1),gate(1,1,1),1.91),
  span(gate(1,1,2),gate(2,1,-2),1.92),
  span(gate(2,1,2),gate(3,1,-2),1.92),
  // The gallery meets this span obliquely. Flare the landing to leave
  // enough room to back out of the turn between the two corner posts.
  span(bookSteps,gate(3,1,2),bellSill.half*2,2.15)
]
export function joined(site:number,level:number,face:'street'|'side',sign:number){
  return spans.some(s=>[s.a,s.b].some(e=>e.site===site&&e.level===level&&e.face===face&&e.sign===sign))
}

// undefined passes to rooms/terrain, null is a solid rail. Leave both the
// ground lane and the stair beneath a high crossing in their own layer.
export function spanFloor(x:number,z:number,foot:number){
  if(foot<5.62||x<35||x>77||z< -44||z> -23.24)return
  let rail=false
  for(const s of spans){
    if(foot<s.minY||foot>s.maxY)continue
    const start=s.start(x,z),end=s.end(x,z)
    // Continue across the oak sill to the inset stone. The rail ends
    // at the post, so a diagonal turn beyond it stays on the terrace.
    if(s.a===bookSteps&&start<0&&start>=-bellSill.back&&Math.abs(z-s.a.z)<bellSill.half)return s.a.y
    if(start<(s.a.face==='yard'?0:-.48)||end<-.48)continue
    const side=Math.min(s.left(x,z),s.right(x,z))
    if(side<-.28)continue
    const height=s.level(x,z)
    if(foot<height-.42||foot>height+1.05)continue
    if(side<.30){
      if(start>=0&&end>=0)rail=true
      continue
    }
    return height
  }
  return rail?null:undefined
}

export function loftOpen(site:number,level:number,u:number,v:number){
  if(level>2||level>1&&site===5)return false
  const back=level===1
  const door=Math.abs(u)<.788
  if(v>3.48||v< -3.48)return door&&(v>0||!back)
  const side=site===4?-u:u
  if(Math.abs(u)>2.93)return back&&side>0&&Math.abs(v-sideDoor(site))<.788
  if(Math.abs(v)<1.71&&(side< -2.39||!back&&side>2.39))return false
  if(back&&v< -2.94&&Math.abs(u)<1.71)return false
  return true
}
