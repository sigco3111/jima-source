import {EXPANSE} from './map.ts'
import {springLanding} from './hall-stairs.ts'
import {clamp,mix} from './math.ts'
import {tideDoor,tidePlan} from './tide-plan.ts'
import {roomFurniture} from './tide-placements.ts'

// Gallery coordinates run south (u) and west (v). At the ground layer the
// original buttresses and arches retain their own collision discs.
export const arborOrigin={x:47.9,z:-5.55}
const X=EXPANSE+arborOrigin.x,Z=arborOrigin.z
const {abs,hypot,sin,cos,PI}=Math
export const galleryHalf=.7
const margin=.27,walkHalf=galleryHalf-margin
const first=springLanding.z-Z,axis=X-springLanding.x
export const canopyRooms=[
  {u:-7.45,v:.1,y:10.325,wall:1.007,edge:2.47,h:2.31,style:1,lane:1.738},
  {u:-1.061,v:2.294,y:9.312,wall:1.647,edge:3.65,h:2.913,style:0,lane:2.947},
  {u:6.25,v:.234,y:10.5,wall:1.074,edge:2.535,h:2.33,style:2,lane:1.8}
] as const
const [north,clock,south]=canopyRooms
const [seed,workshop,lodge,loft]=tidePlan
export const lowDeck=seed.y
const left=lodge.u1-galleryHalf,right=loft.u2+galleryHalf+.10
const landing=lodge.door+galleryHalf
// Set the north bridge a little farther out than the south one. This
// gives the stair between the two islands of glass a full tread depth.
const upperTurn=4.112
const mid=mix(lowDeck,north.y,16/24)
export interface GalleryRun{
  u:number,v:number,endU:number,endV:number,y:number,top:number,steps:number
}
export const flights:GalleryRun[]=[
  {u:first,v:axis,endU:.6,endV:axis,y:springLanding.y,top:lowDeck,steps:7},
  {u:-5.6,v:3.36,endU:-9.92,endV:3.36,y:lowDeck,top:mid,steps:16},
  {u:-10.62,v:2.66,endU:-10.62,endV:.8,y:mid,top:north.y,steps:8},
  {u:-6.75,v:upperTurn,endU:left-galleryHalf,endV:upperTurn,y:north.y,top:clock.y,steps:6},
  {u:2.93,v:3.45,endU:5.55,endV:3.45,y:clock.y,top:south.y,steps:7},
  {u:left,v:upperTurn-galleryHalf,endU:left,endV:landing,y:clock.y,top:lodge.y,steps:16},
  {u:right,v:landing,endU:right,endV:loft.v2,y:lodge.y,top:loft.y,steps:16}
]
// Each flat is an entire turn or approach, including the square elbow.
// The short ends enter the round decks so there is no invisible gap.
export const platforms=[
  [-.8,.6,4.02,axis+.7,lowDeck],
  [-11.32,-9.92,2.66,4.06,mid],
  [-11.32,-9.62,-.6,.8,north.y],
  [-8.15,-6.75,2.21,upperTurn+galleryHalf,north.y],
  [left-galleryHalf,lodge.u1,upperTurn-galleryHalf,upperTurn+galleryHalf,clock.y],
  [1.59,2.93,2.75,4.15,clock.y],
  [5.55,6.95,2.41,4.15,south.y],
  [left-galleryHalf,lodge.u1,lodge.door-galleryHalf,landing,lodge.y],
  [lodge.u2,right+galleryHalf,lodge.door-galleryHalf,landing,lodge.y],
  [loft.u1,right+galleryHalf,loft.v2,loft.v2+1.61,loft.y]
] as const
export function galleryPoint(u:number,v:number,y:number):[number,number,number]{
  return [X-v,y,Z+u]
}
export function lowerSpine(t:number){
  const q=clamp(t*3-2)
  return {u:-5.6+10.955*t-1.022*q*q*(3-2*q),v:3.296+.428*sin(PI*t)}
}
function runAt(p:GalleryRun,u:number,v:number,eye:boolean){
  const along=p.u!==p.endU
  if(abs(along?v-p.v:u-p.u)>walkHalf+1e-6)return
  const t=along?(u-p.u)/(p.endU-p.u):(v-p.v)/(p.endV-p.v)
  if(t<0||t>1)return
  const n=p.steps*t
  return mix(p.y,p.top,clamp((eye?n+Math.min(n*.5,.5):Math.floor(n)+1)/p.steps))
}
function within(x:number,z:number,foot:number){
  if(foot<springLanding.y-.245||x<X-6.35||x>X+3||z<Z-11.7||z>Z+9.1)return false
  if(foot<5.76&&(z>=springLanding.z||abs(x-springLanding.x)>1.04))return false
  return true
}
function level(u:number,v:number,foot:number,eye:boolean){
  for(const p of flights){
    const y=runAt(p,u,v,eye)
    if(y!==undefined&&foot>=y-.244&&foot<=y+1.24)return y
  }
  for(const r of tidePlan){
    if(foot<r.y-.244||foot>r.y+1.24)continue
    const threshold=r===seed ? .39 : margin
    if(u<r.u1-margin||u>r.u2+margin||v<r.v1-margin||v>r.v2+threshold)continue
    if(r===workshop&&v>r.v2&&hypot(Math.max(0,r.u1-u,u-r.u2),v-r.v2)>margin)continue
    // Wall thickness on the inside of the timber frame is 115 mm.
    const passage=Math.abs((r.sides?v:u)-r.door)<=tideDoor.width*.5-.284
    if(r.sides){
      if(!passage&&(u<r.u1+.35||u>r.u2-.35))return
      if(v<r.v1+.35||v>r.v2-.35)return
    }else{
      if(!passage&&v>r.v2-.35)return
      if(u<r.u1+.35||u>r.u2-.35||v<r.v1+.35)return
    }
    if(!roomFurniture(u,v,r.y))return r.y
    return
  }
  for(let i=0;i<platforms.length;i++){
    const [a,b,c,d,y]=platforms[i]
    if(foot<y-.244||foot>y+1.24)continue
    if(u<a-1e-6||u>b+1e-6||v<c-1e-6||v>d+1e-6)continue
    // Both stair treads and the narrow connectors have continuous rails.
    if(i===0||i===1||i===3){
      if(u<a+margin||v>d-margin||u>b-margin&&v<c+margin)continue
      if(i===0&&u>b-margin&&v<axis-walkHalf)continue
      if(i===3&&u>b-margin&&v<upperTurn-walkHalf)continue
    }else if(i===2){
      if(u<a+margin||v<c+margin||u>a+1.13&&v>d-margin)continue
    }else if(i===4){
      if(v>d-margin||v<c+margin&&Math.abs(u-left)>walkHalf)continue
    }else if(i===6){
      if(u>b-margin||v>d-margin||u<a+margin&&v<3.45-walkHalf)continue
    }else if(i===7||i===8){
      if(u<a+margin||u>b-margin||v<c+margin)continue
      if(i===8&&v>d-margin&&u<right-walkHalf)continue
    }else if(i===9){
      if(u<a+margin||u>b-margin||v>d-margin||v<c+margin&&Math.abs(u-right)>walkHalf)continue
    }else if(v<c+margin||v>d-margin)continue
    return y
  }
  if(foot>=lowDeck-.244&&foot<=lowDeck+1.24){
    if(u< -5.6||u>1.47)return
    const v0=lowerSpine((u+5.6)/10.955).v
    if(v>v0+.523&&!(abs(u+.1)<walkHalf&&v<axis))return
    if(v<2.92)return
    return lowDeck
  }
  for(const p of canopyRooms){
    if(foot<p.y-.244||foot>p.y+1.24)continue
    const du=u-p.u,dv=v-p.v,r=hypot(du,dv)
    // The feet of the carved posts project beyond the glazed drum.
    if(r>p.edge||p.style!==0&&r<p.wall+.356)continue
    if(p.style===0&&v<(du<0?upperTurn-walkHalf:2.246))continue
    if(r<=p.edge-.316)return p.y
    if(p.style===0?abs(v-(du<0?upperTurn:3.45))<=walkHalf:abs(du)<=walkHalf&&dv>0)return p.y
    if(p===north&&abs(dv)<=walkHalf&&du<0)return p.y
  }
}
export function galleryFloor(x:number,z:number,foot:number){
  if(within(x,z,foot))return level(z-Z,X-x,foot,false)
}
export function galleryOpen(x:number,z:number,foot:number){
  if(within(x,z,foot))return level(z-Z,X-x,foot,false)!==undefined
}
export function galleryEye(x:number,z:number,foot:number){
  if(within(x,z,foot))return level(z-Z,X-x,foot,true)
}

// Independent walking probes use these interior waypoints, never the
// collision result itself, to check the stairs, bridgeheads and round bays.
function turn(p:typeof canopyRooms[number],a:number,b:number,n:number){
  return Array.from({length:n+1},(_,i)=>{
    const t=mix(a,b,i/n)
    return galleryPoint(p.u+p.lane*sin(t),p.v+p.lane*cos(t),p.y)
  })
}
export const galleryWalk=[
  galleryPoint(first,axis,springLanding.y),galleryPoint(-.1,axis,lowDeck),
  galleryPoint(-.1,3.36,lowDeck),galleryPoint(-5.6,3.36,lowDeck),
  galleryPoint(-10.62,3.36,mid),galleryPoint(-10.62,.1,north.y),
  ...turn(north,-PI/2,0,6),galleryPoint(north.u,upperTurn,north.y),
  ...turn(clock,-Math.acos((upperTurn-clock.v)/clock.lane),0,5),
  ...turn(clock,0,1.168,5).slice(1),galleryPoint(south.u,3.45,south.y),
  ...turn(south,0,2*PI,20)
]
export const seedVisit=[galleryPoint(seed.door,3.36,seed.y),galleryPoint(seed.door,1.857,seed.y)]
export const clockVisit=[galleryPoint(workshop.door,clock.v+clock.lane,workshop.y),galleryPoint(workshop.door,1.857,workshop.y)]
export const loftVisit=[
  galleryPoint(left,upperTurn,workshop.y),galleryPoint(left,lodge.door,lodge.y),
  galleryPoint(-1.3,lodge.door,lodge.y),galleryPoint(-1.3,1.508,lodge.y),
  galleryPoint(-1.3,lodge.door,lodge.y),galleryPoint(right,lodge.door,lodge.y),
  galleryPoint(right,loft.v2+.8,loft.y),galleryPoint(loft.door,loft.v2+.8,loft.y),
  galleryPoint(loft.door,1.912,loft.y)
]
