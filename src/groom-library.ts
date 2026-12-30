/** Generated styles live beside the journal. A slot is one atomic browser
 * write so a failed replacement cannot evict another character's hair. */
import type {GroomData,GroomGuide,GroomChain,GroomPoint,GroomZone} from './groom/types.ts'
export type {GroomData,GroomGroup,GroomGuide,GroomChain,GroomPoint,GroomZone} from './groom/types.ts'

export type StoredGroom={slot:number,name:string,data:GroomData,seed:number}

const first=15,last=22,maxGuides=128,maxStations=32
// Springs are source polylines. Their resolution is independent of the
// selected card budget and can reach the importer's 128-joint ceiling.
const maxChains=128,maxJoints=128
const zones:GroomZone[]=['fringe','left','right','back','crown']
const storageKey=(slot:number)=>'jima.groom.1.'+slot
const maxChars=1024*1024
const damaged='This hairstyle is incomplete or damaged. Try another variation.'

function requireValue(ok:unknown,message=damaged):asserts ok{
  if(!ok)throw new Error(message)
}
function record(raw:unknown){
  requireValue(raw!==null&&typeof raw==='object'&&!Array.isArray(raw))
  return raw as Record<string,unknown>
}
function list(raw:unknown,min:number,max=min):unknown[]{
  requireValue(Array.isArray(raw)&&raw.length>=min&&raw.length<=max)
  for(let i=0;i<raw.length;i++)requireValue(Object.hasOwn(raw,i))
  return raw
}
function scalar(v:unknown,min:number,max:number){
  requireValue(typeof v==='number'&&Number.isFinite(v)&&v>=min&&v<=max)
  return v===0?0:v // match JSON's treatment of negative zero
}
function integer(v:unknown,min:number,max:number){
  const value=scalar(v,min,max)
  requireValue(Number.isSafeInteger(value))
  return value
}
const pigment=(v:unknown)=>integer(v,0,0xffffff)
function vector(raw:unknown):GroomPoint{
  const p=list(raw,3)
  return [scalar(p[0],-3500,3500),scalar(p[1],-3500,3500),scalar(p[2],-3500,3500)]
}
function path(raw:unknown,min:number,max:number){
  const points=list(raw,min,max).map(vector)
  const [x,y,z]=points[0]
  // Match the runtime fit envelope, which is smaller than the importer's.
  requireValue(points.some(p=>Math.hypot(p[0]-x,p[1]-y,p[2]-z)>.05))
  for(let i=1;i<points.length;i++){
    const a=points[i-1],b=points[i]
    requireValue(a[0]!==b[0]||a[1]!==b[1]||a[2]!==b[2])
  }
  return points
}
function chain(raw:unknown):GroomChain{
  const c=record(raw)
  return {points:path(c.points,2,maxJoints),stiffness:scalar(c.stiffness,0,1),
    drag:scalar(c.drag,0,1),gravity:scalar(c.gravity,0,10)}
}
function guide(raw:unknown,count:number):GroomGuide{
  const g=record(raw)
  const points=path(g.points,3,maxStations),n=points.length
  const face=vector(g.face)
  requireValue(Math.abs(Math.hypot(...face)-1)<.001)
  const widths=list(g.widths,n).map(v=>scalar(v,0,500))
  const rolls=list(g.rolls,n).map(v=>scalar(v,-Math.PI*n,Math.PI*n))
  const colors=list(g.colors,n).map(pigment)
  const width=Math.max(...widths),twist=rolls[n-1]
  requireValue(width>=.001&&g.width===width&&rolls[0]===0&&g.twist===twist)
  for(let i=1;i<n;i++)requireValue(Math.abs(rolls[i]-rolls[i-1])<=Math.PI+.001)
  const thickness=scalar(g.thickness,.001,500)
  return {points,width,thickness,face,twist,bias:scalar(g.bias,0,1),color:pigment(g.color),
    chain:integer(g.chain,-1,count-1),widths,rolls,colors}
}

/** Validate before tailoring or persisting. Return only supported fields,
 * detached from the caller and from any unrelated generation metadata. */
export function validateGroom(data:unknown):GroomData{
  const raw=record(data)
  requireValue(raw.version===1,'This hairstyle uses an unsupported format. Try a new variation.')
  const chains=list(raw.chains,0,maxChains).map(chain)
  const used=new Set<GroomZone>()
  let remaining=maxGuides
  const groups=list(raw.groups,1,zones.length).map(value=>{
    const group=record(value),zone=group.zone as GroomZone
    requireValue(zones.includes(zone)&&!used.has(zone))
    used.add(zone)
    const entries=list(group.guides,1,remaining)
    remaining-=entries.length
    return {zone,guides:entries.map(g=>guide(g,chains.length))}
  })
  return {version:1,groups,chains}
}

function title(value:unknown){
  requireValue(typeof value==='string'&&value.length<=256,'Choose a shorter hairstyle name.')
  const name=value.trim().replace(/\s+/gu,' ')
  requireValue(name&&[...name].length<=64&&!/[\u0000-\u001f\u007f-\u009f\u202a-\u202e\u2066-\u2069]/u.test(name),
    'Give the hairstyle a name of 1 to 64 characters.')
  return name
}

// Compact tuples omit repeated field names, the peak width and final roll.
// Pack exact decimals as integers, preserving unusual authored precision
// by keeping that channel at scale one. No compression worker or network.
function pack(values:number[],scale:number){
  const ints=values.map(v=>Math.round(v*scale))
  return ints.every((x,i)=>x/scale===values[i])?[scale,...ints]:[1,...values]
}
function unpack(raw:unknown,max:number,scale:number){
  const [unit,...values]=list(raw,2,max+1)
  requireValue(unit===1||unit===scale)
  return values.map(v=>scalar(v,-1e7,1e7)/unit)
}
function pointsOf(raw:unknown,max:number){
  const flat=unpack(raw,max*3,100)
  requireValue(flat.length%3===0)
  const points:GroomPoint[]=[]
  for(let i=0;i<flat.length;i+=3)points.push([flat[i],flat[i+1],flat[i+2]])
  return points
}
function encode({slot,name,seed,data}:StoredGroom){
  const groups=data.groups.map(group=>[group.zone,group.guides.map(g=>[
    g.face,g.bias,g.color,g.chain,g.thickness,pack(g.points.flat(),100),pack(g.widths,100),pack(g.rolls,10000),g.colors
  ])])
  const chains=data.chains.map(c=>[c.stiffness,c.drag,c.gravity,pack(c.points.flat(),100)])
  return JSON.stringify([1,slot,name,seed,groups,chains])
}
function decode(text:string,slot:number):StoredGroom{
  requireValue(text.length<=maxChars)
  const [version,id,name,seed,rawGroups,rawChains]=list(JSON.parse(text),6)
  requireValue(version===1&&id===slot)
  let remaining=maxGuides
  const groups=list(rawGroups,1,zones.length).map(group=>{
    const [zone,rows]=list(group,2)
    const entries=list(rows,1,remaining)
    remaining-=entries.length
    const guides=entries.map(entry=>{
      const [face,bias,color,chain,thickness,p,w,r,colors]=list(entry,9)
      const points=pointsOf(p,maxStations),widths=unpack(w,maxStations,100),rolls=unpack(r,maxStations,10000)
      return {points,face,bias,color,chain,thickness,widths,width:Math.max(...widths),rolls,twist:rolls.at(-1),colors}
    })
    return {zone,guides}
  })
  const chains=list(rawChains,0,maxChains).map(entry=>{
    const [stiffness,drag,gravity,points]=list(entry,4)
    return {stiffness,drag,gravity,points:pointsOf(points,maxJoints)}
  })
  return {slot,name:title(name),seed:integer(seed,0,Number.MAX_SAFE_INTEGER),data:validateGroom({version,groups,chains})}
}

export function loadLibrary():StoredGroom[]{
  const items:StoredGroom[]=[]
  for(let slot=first;slot<=last;slot++){
    try{
      const text=localStorage.getItem(storageKey(slot))
      if(text)items.push(decode(text,slot))
    }catch{
      // Storage may be unavailable or a single old slot unreadable.
      // Opening the creator must never modify stored data.
    }
  }
  return items
}

export function storeGroom(slot:number,name:string,data:GroomData,seed:number):StoredGroom{
  requireValue(Number.isInteger(slot)&&slot>=first&&slot<=last,'Choose a hairstyle slot from 15 to 22.')
  requireValue(Number.isSafeInteger(seed)&&seed>=0,'This hairstyle needs a valid generation seed.')
  const item={slot,name:title(name),data:validateGroom(data),seed:seed===0?0:seed}
  const text=encode(item)
  requireValue(text.length<=maxChars,'This hairstyle is too large to save. Try fewer guides.')
  try{
    localStorage.setItem(storageKey(slot),text)
  }catch(error){
    const code=(error as {name?:string}|null)?.name
    if(code==='QuotaExceededError'||code==='NS_ERROR_DOM_QUOTA_REACHED')
      throw new Error('Browser storage is full. Your saved hairstyles are unchanged.')
    throw new Error('This browser could not save the hairstyle. Check local storage permissions.')
  }
  return item
}
