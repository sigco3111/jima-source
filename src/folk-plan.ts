import roster from './haven-folk.json' with {type:'json'}
import {folkSites} from './folk-sites.ts'
import {TRANSFORM,ground} from './map.ts'

// All dimensions are metres, measured to wall centre lines. Local +Z is
// the street. One household on each level, one rear window bay per person.
export const floorRise=3.05, doorHalf=.815, bedroomHalf=.63
export const flight={half:2.81,back:3.39,front:4.65,steps:18,landing:3.78}
export const folkAxes=folkSites.map(TRANSFORM)
export type FolkRoom={room:number,left:number,right:number,x:number,z:number,door:number}
export type FolkHome={
  home:number,site:number,level:number,height:number,roomCount:number,rooms:FolkRoom[],
  half:number,back:number,front:number,edge:number
}
export const folkHomes:FolkHome[]=Array.from({length:14},(_,home)=>{
  const small=home>=12,site=small?home-8:Math.floor(home/3),level=small?0:home%3
  const half=small?3.3:5.1,edge=small?3.85:flight.front,front=small?2.45:2.1,back=-edge
  const door=small?-.65:-1.18,roomCount=roster.filter(r=>r.home===home).length
  const rooms=Array.from({length:roomCount},(_,room)=>{
    const left=half*(room*2/roomCount-1),right=half*((room+1)*2/roomCount-1)
    return {room,left,right,x:(left+right)*.5,z:(back+door)*.5,door}
  })
  return {home,site,level,height:floorRise*level,half,back,front,edge,roomCount,rooms}
})
export const groundHomes=folkHomes.filter(h=>h.level===0)
type Point=[number,number,number]
export function folkPoint(home:number,x:number,z:number):Point{
  const h=folkHomes[home],[X,Z]=folkAxes[h.site].global(x,z)
  return [X,folkSites[h.site].y+h.height,Z]
}
export const entry=folkHomes.map(h=>{
  const [x,y,z]=folkPoint(h.home,0,h.front)
  return {x,y,z,angle:folkSites[h.site].angle}
})

// The flights are stacked, not mirrored. The common gallery behind them
// always connects the right-hand arrival to the next left-hand ascent.
export function folkRoute(home:number,room:number):Point[]{
  const h=folkHomes[home],r=h.rooms[room],small=h.site>=4
  const points:Point[]=[],base=home-h.level
  let level=0
  const add=(x:number,z:number)=>points.push(folkPoint(base+level,x,z))
  const street=small?0:h.level?-flight.landing:flight.landing
  add(street,h.edge+1.12)
  points[0][1]=ground(points[0][0],points[0][2])
  add(street,h.edge)
  if(!small){
    const line=(flight.front+flight.back)/2
    while(level<h.level){
      add(-flight.landing,line)
      add(-flight.half,line)
      level++
      add(flight.half,line)
      add(flight.landing,line)
      add(flight.landing,2.78)
      if(level<h.level)add(-flight.landing,2.78)
    }
    if(!level)add(flight.landing,2.78)
    add(0,2.78)
  }
  add(0,h.front)
  const passage=small?.39:-.06
  add(0,passage)
  if(Math.abs(r.x)>.001)add(r.x,passage)
  add(r.x,r.door)
  add(r.x,r.z)
  return points
}
