import {pierFloor,pierOpen} from './turtle-route.ts'
import type { Pilot } from './drive.ts'
import { walkLength, type Gait } from './gait.ts'
import { EXPANSE, GUARD, HOME, TRANSFORM, ground, inPool, isHavenCoast, roosts, shellPose, yardDistance } from './map.ts'
import { smooth } from './math.ts'
import { cabinLevel, type Boundaries, type Footing } from './walk.ts'
import { ford, riverAxis, riverRadius } from './stream-bed.ts'
import { eastGrid, upperGround, upperHeight } from './uplands.ts'
import { nursery, shrine } from './plaza.ts'
import {springFloor} from './hall-stairs.ts'
import {galleryFloor} from './arbor-path.ts'
import {folkAprons,folkFloor,folkOpen} from './folk-floor.ts'
import {reberth} from './ride-return.ts'

export interface Walker {
  x:number
  y:number
  z:number
  yaw:number
  pitch:number
  driving:number
  lookX:number
  lookY:number
}

// Capture and decode use the same field list. Never copy keys from storage
// onto a live instance, including the callbacks owned by the renderer.
type Reader<T> = (input:unknown, strict:boolean)=>T
function invalid():never { throw new Error('Invalid island save') }
function fields<S extends Record<string,Reader<unknown>>>(shape:S) {
  const keys=Object.keys(shape)
  return (input:unknown,strict:boolean)=>{
    if(!input||typeof input!=='object'||Array.isArray(input))invalid()
    if(strict&&Object.keys(input).length!==keys.length)invalid()
    const source=input as Record<string,unknown>, out:Record<string,unknown>={}
    for(const key of keys){
      if(!Object.hasOwn(source,key))invalid()
      out[key]=shape[key](source[key],strict)
    }
    return out as {[K in keyof S]:ReturnType<S[K]>}
  }
}
function list<T>(read:Reader<T>,limit:number) {
  return (input:unknown,strict:boolean)=>{
    if(!Array.isArray(input)||input.length>limit)invalid()
    const out:T[]=[]
    for(let i=0;i<input.length;i++)out.push(read(input[i],strict))
    return out
  }
}
function numberBetween(lo:number,hi:number,integer=false){
  return (n:unknown)=>{
    if(typeof n!=='number'||!Number.isFinite(n)||n<lo||n>hi||(integer&&!Number.isSafeInteger(n)))invalid()
    return n
  }
}
const flag=(v:unknown)=>typeof v==='boolean'?v:invalid()
const unit=numberBetween(0,1),axis=numberBetween(-1,1)
// The guardian keeps to the bay. The walker can climb the new ridge
// and still return to the same helm with its original pad limits.
const east=numberBetween(-64,122),depth=numberBetween(-64,64),angle=numberBetween(-1e6,1e6)
const look=numberBetween(-Math.PI/2,Math.PI/2)
const index=numberBetween(0,roosts.length-1,true)
const timer=numberBetween(-walkLength,300)
const pose={x:east,y:numberBetween(0,6),z:depth,angle}
const mooring=fields({...pose,safe:flag})
const pad=fields({
  x:east,z:depth,ax:east,az:depth,bx:east,bz:depth,
  time:unit,lift:unit,group:numberBetween(-1,2e9,true)
})
const modes:(Pilot['mode']|'return')[]=['idle','drive','lower','back','doze','return']
const pathLimit=2048
const read=fields({
  version:(v:unknown)=>v===1?1 as const:invalid(),
  walker:fields({x:numberBetween(-64,420),y:numberBetween(0,50),z:numberBetween(-214,140),yaw:angle,pitch:look,driving:unit,lookX:look,lookY:look}),
  guardian:fields({...pose,safe:(v:unknown)=>v===null?null:flag(v)}),
  feet:fields({y:numberBetween(-1,50),vy:numberBetween(-24,7),onGround:flag,buffer:numberBetween(0,.14),grace:numberBetween(0,.082)}),
  gait:fields({
    index,resting:flag,rest:timer,elapsed:numberBetween(0,walkLength),
    lift:unit,progress:unit,roll:axis,previousStep:numberBetween(-1,10,true),
    queued:flag,moved:flag,settled:flag
  }),
  pilot:fields({
    mode:(v:unknown)=>modes.find(mode=>mode===v)??invalid(),
    active:flag,desired:fields({forward:axis,right:axis,sprint:flag}),
    motor:numberBetween(-2.35,2.35),rudder:numberBetween(-.43,.43),
    bump:unit,rise:unit,tread:numberBetween(0,1e9),leaning:axis,speed:unit,
    rest:timer,settle:numberBetween(0,300),group:numberBetween(0,2e9,true),
    stepTime:numberBetween(0,300),origin:index,at:mooring,from:mooring,
    path:list(mooring,pathLimit),pads:list(pad,10)
  })
})
export type Berth=ReturnType<typeof read>

// Only very long journeys need compression. Keep the origin, the latest
// safe disembarkation, and the last 128 waypoints at their original spacing.
function route(path:Pilot['path']){
  if(path.length<=pathLimit)return path
  const end=path.length-129,slots=pathLimit-130
  let last=path.length-1
  while(last>0&&!path[last].safe)last--
  const keep=new Set([0,last])
  for(let i=1;i<=slots;i++)keep.add(Math.floor(i*end/slots))
  for(let i=end+1;i<path.length;i++)keep.add(i)
  return Array.from(keep).sort((a,b)=>a-b).map(i=>path[i])
}

export function berth(gait:Gait,feet:Footing,walker:Walker):Berth{
  const guardian={...GUARD,safe:'safe' in GUARD?GUARD.safe:null}
  // Keep the exact v1 shape on disk. No wake timer or queued departure
  // survives in the live controls.
  const pilot={...gait.pilot,path:route(gait.pilot.path),rest:0}
  const motion={...gait,rest:0,elapsed:0,previousStep:0,queued:false}
  return read({version:1,gait:motion,pilot,guardian,feet,walker},false)
}

type HavenLanding={bounds:Pick<Boundaries,'open'|'clear'|'fixedAt'|'rock'>&{usesFolk?:boolean},eyeLevel:number}
function rebuiltStreet(x:number,z:number){
  const u=x-EXPANSE
  return u>=28&&u<=43&&z>=shrine.z-2.6&&z<=nursery.rows[1]+1.68||yardDistance(u,z)<=1.6
}

// Keep the western headland and every cabin pose intact. Dwellings handle
// old outdoor positions within a house separately, including closed gates.
function displaced({walker:{x,z},pilot,guardian,feet}:Berth,haven?:HavenLanding){
  if(pilot.active||cabinLevel(...TRANSFORM(shellPose(guardian)).local(x,z)))return false
  if(x>108&&isHavenCoast()){
    const y=ground(x,z)
    if(y>.044){
      // Moon Cape overlaps the old shelf at a different elevation. Airborne
      // feet may be above the new slope, but can never be under its surface.
      const rise=feet.y-y
      if(rise< -1e-5||feet.onGround&&rise>1e-5)return true
      // Match the walker's clearance without counting a roaming wolf.
      return !!haven&&(haven.bounds.fixedAt(x,z,.222)||haven.bounds.rock(x,z,.211))
    }
    // The old road blended into the outer grid before its first vertex.
    return (x>=eastGrid.x?upperGround(x,z):upperHeight(x,z))>0
  }
  if(!haven)return false
  const {bounds}=haven
  if(bounds.usesFolk&&folkOpen(x,z,feet.y)!==undefined){
    const support=folkFloor(x,z,feet.y)
    return support===undefined||Math.abs(feet.y-support)>(feet.onGround?.065:1.02)
  }
  // A fixed post in the market can be directly beneath a valid balcony
  // save. Keep the same level when the foot height matches that surface.
  const spring=galleryFloor(x,z,feet.y)??springFloor(x,z,feet.y)
  if(spring!==undefined&&Math.abs(feet.y-spring)<(feet.onGround?.02:1.02))return false
  if(rebuiltStreet(x,z)&&ground(x,z)>.044&&bounds.fixedAt(x,z,.222))return true
  const u=x-EXPANSE
  if(u<11.5||u>27.5||z< -4.42||z>20.64)return false
  const bridge=Math.abs(u-ford.x)<ford.span+.35&&Math.abs(z-ford.z)<ford.half+.35
  if(!bridge&&Math.abs(u-riverAxis(z))>riverRadius(z)+.85)return false
  // A resident in the current scene may be standing on the bridge when
  // the player restores a different day. Only the rebuilt channel and
  // its fixed banks or rails can invalidate the saved crossing.
  return ground(x,z)<=.044||bounds.fixedAt(x,z,.222)
}

// Select a clear point in the east court, facing the bells. Bounds still
// contain the current scene until restoration succeeds, so allow for the
// incoming guardian's feet and stair as well. Never edit the user's record.
function landInHaven(state:Berth,{bounds,eyeLevel}:HavenLanding){
  const {guardian}=state,z=ford.z
  const {x:oldX,z:oldZ}=state.walker
  if(bounds.usesFolk)for(const [x,z] of folkAprons(oldX,oldZ)){
    const y=ground(x,z)
    if(!bounds.clear(x,z,.36)||!bounds.open(x,z,false,y))continue
    Object.assign(state.walker,{x,y:y+eyeLevel,z})
    state.feet={y,vy:0,onGround:true,buffer:0,grace:0}
    return true
  }
  // Stay within the same court when a new stall, post or planter occupies
  // an old street save. Prefer the open side toward the main thoroughfare.
  if(rebuiltStreet(oldX,oldZ)){
    for(let r=.38;r<3.2;r+=.25)for(let i=0;i<16;i++){
      const a=Math.PI/8*i
      const x=oldX+r*Math.sin(a),z=oldZ+r*Math.cos(a)*(oldZ>ford.z?-1:1)
      if(yardDistance(x-EXPANSE,z)<.5||!bounds.clear(x,z,.42))continue
      const y=ground(x,z)
      if(!bounds.open(x,z,false,y))continue
      Object.assign(state.walker,{x,y:y+eyeLevel,z})
      state.feet={y,vy:0,onGround:true,buffer:0,grace:0}
      return true
    }
  }
  for(const offset of [1.15,2.65,4.15,-ford.span,8.85,11.35]){
    const x=EXPANSE+ford.x+ford.span+offset
    if(Math.hypot(x-guardian.x,z-guardian.z)<9||!bounds.clear(x,z,.42))continue
    const y=ground(x,z)
    if(!bounds.open(x,z,false,y))continue
    state.walker={x,y:y+eyeLevel,z,yaw:-Math.PI/2,pitch:-.06,driving:0,lookX:0,lookY:0}
    state.feet={y,vy:0,onGround:true,buffer:0,grace:0}
    return true
  }
  return false
}

function consistent({gait:g,pilot:p,guardian,feet,walker}:Berth,displacedWalker=false){
  // Only the new uplands exceed Haven’s original save envelope. A damaged
  // western save must not be restored tens of metres above the beach.
  if(walker.x<=108&&(walker.y>20||feet.y>20||Math.abs(walker.z)>64))return false
  if(p.active!==(p.mode==='drive')||p.group!==Math.floor(2*p.tread))return false
  if(g.resting&&(g.lift!==0||g.elapsed!==0))return false
  if(feet.onGround&&feet.vy!==0)return false
  const shell=shellPose(guardian)
  const inside=cabinLevel(...TRANSFORM(shell).local(walker.x,walker.z))
  const dock=pierFloor(walker.x,walker.z)
  const onPier=dock!==undefined&&pierOpen(walker.x,walker.z)&&Math.abs(feet.y-dock)<(feet.onGround?.08:2)
  if(!inside&&(p.active||(!displacedWalker&&!onPier&&!inPool(walker.x,walker.z)&&ground(walker.x,walker.z)<0)))return false
  if(p.mode==='idle'){
    const a=roosts[g.index],b=roosts[(g.index+1)%roosts.length]
    const t=g.resting?0:smooth(0,1,g.progress)
    return Math.hypot(guardian.x-a.x-(b.x-a.x)*t,guardian.z-a.z-(b.z-a.z)*t)<.1
      && Math.abs(guardian.angle-a.angle-(b.angle-a.angle)*t)<.02
      && Math.abs(guardian.y-a.y-(b.y-a.y)*t-.978*g.lift)<.1
  }
  if(!p.path.length||!p.path[0].safe||p.origin!==g.index)return false
  if(g.resting!==(p.mode==='doze'))return false
  if((p.mode==='lower'||p.mode==='doze')&&!p.at.safe)return false
  if(p.mode==='back'&&p.at.safe)return false
  if(ground(guardian.x,guardian.z)<0||p.path.some(point=>ground(point.x,point.z)<0))return false
  if(p.pads.some(pad=>Math.hypot(pad.x-guardian.x,pad.z-guardian.z)>10))return false
  const first=p.path[0],origin=roosts[p.origin]
  return Math.hypot(first.x-origin.x,first.z-origin.z,first.y-origin.y,first.angle-origin.angle)<.1
    && p.at.x===guardian.x && p.at.z===guardian.z && p.at.angle===guardian.angle
    && Math.abs(guardian.y-p.at.y-.978*smooth(0,1,p.rise))<.04
}

// An old beach patrol or timed return had no driver. Moor it before the
// first frame, at its starting roost or the last recorded safe landing.
function parkLegacy(state:Berth){
  const {gait:g,pilot:p,guardian}=state
  if(p.mode==='idle'&&!g.resting){
    const pose=roosts[g.index]
    reberth(guardian,pose,state)
    state.guardian={...pose,safe:null}
  }else if(p.mode==='return'||p.mode==='back'&&!cabinLevel(...TRANSFORM(shellPose(guardian)).local(state.walker.x,state.walker.z))){
    if(!p.at.safe){
      p.path.length=p.path.findLastIndex(point=>point.safe)+1
      p.at=p.path[p.path.length-1]
    }
    reberth(guardian,p.at,state)
    state.guardian={...p.at}
    p.mode='doze'
    p.from={...p.at}
    p.pads=[]
    p.rise=p.settle=p.speed=p.leaning=p.motor=p.rudder=p.bump=0
  }else return
  g.resting=true
  g.moved=g.settled=false
  g.progress=g.lift=g.roll=0
}

/** Validate the entire save before touching the existing house, legs or player. */
export function returnTo(gait:Gait,feet:Footing,raw:unknown,haven?:HavenLanding):Walker|null{
  let state:Berth
  try{
    state=read(raw,true)
    const relocate=displaced(state,haven)
    if(!consistent(state,relocate))return null
    if(relocate&&(!haven||!landInHaven(state,haven)))return null
    parkLegacy(state)
  }catch{return null}
  const {safe,...pose}=state.guardian
  Object.assign(GUARD,pose)
  if(safe!==null)Object.assign(GUARD,{safe})
  else if('safe' in GUARD)delete GUARD.safe
  Object.assign(HOME,shellPose(pose))
  const {rest,elapsed,previousStep,queued,...motion}=state.gait
  const {rest:timer,...pilot}=state.pilot
  Object.assign(gait,motion)
  Object.assign(feet,state.feet)
  Object.assign(gait.pilot,pilot)
  // Rebuild IK and the collision discs even for a sleeping guardian.
  // Only Pilot.tick advances a stride, so posing the rig is read-only.
  gait.moved=true
  try{gait.solveLegs()}
  finally{gait.moved=state.gait.moved}
  return state.walker
}
