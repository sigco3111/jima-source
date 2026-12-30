import {spanFloor,loftOpen} from './folk-spans.ts'
import {folkSites} from './folk-sites.ts'
import {bedroomHalf,doorHalf,flight,floorRise,folkAxes,folkHomes,groundHomes,type FolkHome} from './folk-plan.ts'

type Rect={left:number,right:number,back:number,front:number}
const furniture=folkHomes.map(():Rect[]=>[])
const visitors=new Uint8Array(folkHomes.length)
const {abs,max,min,round}=Math
const radius=.222
export function folkBlock(home:number,left:number,right:number,back:number,front:number){
  furniture[home].push({left,right,back,front})
}
export function clearFolkRooms(){
  for(const row of furniture)row.length=0
  visitors.fill(0)
}

// Only an approaching resident on this storey may draw its screens open.
// A slow simulation tick is covered by the door's short hold timer.
export function folkApproach(home:number,x:number,y:number,z:number){
  const h=folkHomes[home],p=folkSites[h.site]
  if(abs(y-p.y-h.height)>1.1||abs(p.x-x)>4||abs(p.z-z)>4)return
  const [u,v]=folkAxes[h.site].local(x,z)
  if(abs(u)<1.3&&abs(v-h.front)<1.24)visitors[home]=1
}
export function folkVisitor(home:number){
  const active=visitors[home]===1
  visitors[home]=0
  return active
}

const sites=folkSites.map((p,i)=>{
  const h=groundHomes[i],s=Math.sin(p.angle),c=Math.cos(p.angle)
  // Oriented footprint plus its outer rail and a player-width margin.
  const w=abs(c)*h.half+abs(s)*h.edge,d=abs(c)*h.edge+abs(s)*h.half
  return {p,h,s,c,w,d}
})
const west=min(...sites.map(({p,w})=>p.x-w)),east=max(...sites.map(({p,w})=>p.x+w))
const north=min(...sites.map(({p,d})=>p.z-d)),south=max(...sites.map(({p,d})=>p.z+d))
function near(x:number,z:number,r:number){
  return z>north-r&&z<south+r&&x>west-r&&x<east+r
}

// Street planners avoid the envelope and hand off to the authored path on
// the apron. The player can walk the gallery and all rooms continuously.
export function folkClear(x:number,z:number,r:number){
  const reach=r+.095
  if(!near(x,z,reach))return true
  for(const {p,h,c,s,w,d} of sites){
    const a=x-p.x,b=z-p.z
    if(abs(a)>w+reach||abs(b)>d+reach)continue
    const u=max(0,abs(a*c-b*s)-h.half),v=max(0,abs(a*s+b*c)-h.edge)
    if(u*u+v*v<reach*reach)return false
  }
  return true
}

function siteAt(x:number,z:number){
  const margin=.318
  if(!near(x,z,margin))return
  for(let i=0;i<sites.length;i++){
    const {p,h,c,s,w,d}=sites[i],a=x-p.x,b=z-p.z
    if(abs(a)>w+margin||abs(b)>d+margin)continue
    const u=a*c-b*s,v=a*s+b*c
    if(abs(u)<h.half+margin&&abs(v)<h.edge+margin)return {u,v,h,p}
  }
}

function interior(h:FolkHome,u:number,v:number){
  if(abs(v-h.front)<radius+.125&&abs(u)>doorHalf-radius)return false
  const rooms=h.rooms,door=rooms[0].door
  if(v<door+radius+.066){
    const room=rooms[Math.floor((u+h.half)*rooms.length/(2*h.half))]
    if(v>door-radius-.066&&abs(u-room.x)>bedroomHalf-radius)return false
    if(u<room.left+radius+.055||u>room.right-radius-.055)return false
  }
  for(const b of furniture[h.home]){
    const dx=max(0,b.left-u,u-b.right),dz=max(0,b.back-v,v-b.front)
    if(dx*dx+dz*dz<radius*radius)return false
  }
  return true
}

// Both stair runs share X/Z with each other, never with flat flooring.
// Choose the nearest run by foot height. A jump cannot step into the next
// storey and a descending player cannot walk out through a side stringer.
function support(h:FolkHome,u:number,v:number,y:number){
  const a=abs(u),small=h.site>=4
  if(small&&y>floorRise*.5){
    const level=round(y/floorRise)
    if(loftOpen(h.site,level,u,v))return level*floorRise
    return
  }
  if(a>h.half-radius-.1||v<h.back+radius+.09)return
  const level=small?0:min(2,max(0,round(y/floorRise)))
  if(v>h.front&&a>h.half-radius-.172)return
  // Deep projecting sills and the pots on the porch window leave the
  // through lane behind the stair free, including its two turns.
  if(v>h.front&&v<h.front+.586&&abs(a-.585*h.half)<(small?.79:1.14))return
  if(v>h.edge-radius-.12){
    if(level!==0||y>1.25)return
    if(small?a>1.15-radius-.1:a<flight.half+radius+.1||a>h.half-radius-.21)return
    return 0
  }
  if(v<h.front+.36){
    if(!interior(folkHomes[h.home+level],u,v))return
  }else if(!small&&a<flight.half+radius+.071){
    if(abs(v-flight.back)<radius+.121)return
    if(v>=flight.back){
      if(u<=-flight.half&&level===2||u>=flight.half&&level===0)return
      const delta=floorRise*min(1,max(0,(u+flight.half)/(flight.half*2)))
      const run=min(1,max(0,round((y-delta)/floorRise)))
      const top=delta+run*floorRise
      if(top-y>.53||y-top>1.24)return
      return top
    }
  }
  return level*floorRise
}
export function folkOpen(x:number,z:number,foot:number){
  const bridge=spanFloor(x,z,foot)
  if(bridge!==undefined)return bridge!==null
  const pt=siteAt(x,z)
  if(!pt)return
  const {u,v,p,h}=pt
  return support(h,u,v,foot>0?foot-p.y:0)!==undefined
}
export function folkFloor(x:number,z:number,foot:number){
  const bridge=spanFloor(x,z,foot)
  if(bridge!==undefined)return bridge??undefined
  const pt=siteAt(x,z)
  if(!pt)return
  const {u,v,p,h}=pt,y=support(h,u,v,foot>0?foot-p.y:0)
  if(y!==undefined)return y+p.y
}
export function folkAngle(x:number,z:number){return siteAt(x,z)?.p.angle}

// Turn a shoulder to pass a waiting resident between the two handrails.
// Walls and rails always keep their full radius. Landings and rooms do too.
export function passingRoom(x:number,z:number){
  const pt=siteAt(x,z)
  return pt&&pt.h.site<4&&abs(pt.u)<flight.half+.39&&pt.v>pt.h.front+.32?.045:radius
}

/** A legacy street save may fall under a new wall. Prefer its own porch,
 * then the other stair foot. Never snap a valid upper save to the ground. */
export function folkAprons(x:number,z:number){
  const pt=siteAt(x,z)
  if(!pt)return []
  const {u,h}=pt,sign=u<0?-1:1
  const offsets=h.site<4?[sign*flight.landing,-sign*flight.landing]:[0]
  return offsets.map(a=>folkAxes[h.site].global(a,h.edge+1.12))
}
