import type {Berth} from './berth.ts'
import {clamp} from './math.ts'
import {photoPlace} from './photo-place.ts'

export interface Page {
  created:number
  seconds:number
  berth:Berth
  day:{current:number,next:number}
  first:boolean
  wake:number
  village?:unknown
}
/** The optical settings survive a reload. A focus lock belongs to the current view alone. */
export const cameraDefaults={
  aperture:4,exposure:0,sharpness:.5,autofocus:true,focusDistance:0
}
export type CameraSettings=typeof cameraDefaults
export interface Preferences extends CameraSettings {
  volume:number
  music:number
  voiceLevel:number
  sensitivity:number
  reduced:boolean
  quality:number
  frameRate:30|60
}
export const standard=(reduced=false):Preferences=>({...cameraDefaults,volume:.8,music:.8,voiceLevel:.8,sensitivity:1,reduced,quality:1,frameRate:30})
function limited(n:unknown,def:number,min:number,max:number){
  return typeof n==='number'&&Number.isFinite(n)?clamp(n,min,max):def
}
export function preferences(value:unknown,calm=false):Preferences{
  const p=value as Partial<Preferences>|null
  return {
    ...cameraDefaults,
    aperture:limited(p?.aperture,cameraDefaults.aperture,1.4,16),
    exposure:limited(p?.exposure,cameraDefaults.exposure,-1,1),
    sharpness:limited(p?.sharpness,cameraDefaults.sharpness,0,1),
    volume:limited(p?.volume,.8,0,1),
    voiceLevel:limited(p?.voiceLevel,.8,0,1),
    music:limited(p?.music,.8,0,1),
    sensitivity:limited(p?.sensitivity,1,.4,2),
    reduced:typeof p?.reduced==='boolean'?p.reduced:calm,
    quality:limited(p?.quality,1,.65,1.2),
    frameRate:p?.frameRate===60?60:30
  }
}
const finite=(value:unknown)=>typeof value==='number'&&isFinite(value)
export function readPage(raw:unknown):Page|null{
  const s=raw as Page
  if(!s||!finite(s.created)||s.created<0||s.created>9e15||!finite(s.seconds)||s.seconds<0||s.seconds>5e8||!s.day||
    !finite(s.day.current)||!finite(s.day.next)||s.day.current<0||s.day.current>1||s.day.next<0||s.day.next>1||
    s.berth?.version!==1||!finite(s.berth.walker?.x)||!finite(s.berth.walker?.z)||typeof s.first!=='boolean')return null
  return {...s,wake:limited(s.wake,0,0,45)}
}
export function place({berth:{walker:{x,z},pilot},village}:Page,survey=false){
  const sea=(village as {turtle?:{stage?:string}}|undefined)?.turtle
  if(sea?.stage)return 'Tide turtle'
  if(pilot?.active)return 'Pearl helm'
  // The old eastern survey overlaps the far edge of Haven. Only that
  // expedition has an inland road beyond the village.
  if(survey&&x>111){
    if(Math.hypot(x-220,z+128)<19)return 'Glass Archive'
    if(z< -82)return 'North pass'
    if(x>279)return 'Salt shore'
    if(x>=163&&z<=13)return 'Eastern hills'
    if(z>13&&x>208)return 'Reed beds'
    return z> -23?'Sunplum orchard':'Haven road'
  }
  return photoPlace(x,z,false)
}
/** Device-local storage, including a session fallback on private file:// views.
 * Each slot is independent, so a torn write can never erase another save. */
export class Journal {
  private temporary:boolean
  private memory=new Map<string,string>()
  private sessionSlots=new Set<string>()
  local=true
  private get(key:string):unknown {
    try{return JSON.parse(this.memory.get(key)??(this.temporary?null:localStorage.getItem('jima.1.'+key))??'null')}
    catch{return null}
  }
  private put(key:string,value:unknown){
    const data=JSON.stringify(value)
    this.memory.set(key,data)
    if(this.temporary)return
    try{
      localStorage.setItem('jima.1.'+key,data)
      this.sessionSlots.delete(key)
      this.local=true
    }catch{
      // A quota failure can affect just one slot. A later autosave or
      // settings write must not pass that slot off as a durable save.
      if(key.startsWith('slot'))this.sessionSlots.add(key)
      this.local=false
    }
  }
  constructor(temporary=false){
    this.temporary=temporary
    if(temporary){this.local=false;return}
    try {
      void localStorage.length
      if(typeof window!=='undefined')window.addEventListener('storage',event=>{
        if(event.storageArea!==localStorage)return
        if(event.key===null){
          this.memory.clear()
          this.sessionSlots.clear()
        }else if(event.key.startsWith('jima.1.')){
          const key=event.key.slice(7)
          this.memory.delete(key)
          this.sessionSlots.delete(key)
        }
      })
    } catch { this.local=false }
  }
  getSettings(calm:boolean){return preferences(this.get('preferences'),calm)}
  // A device choice shared by the live chat and story, independent of save slots.
  getVoices(fallback=true){const value=this.get('voices');return typeof value==='boolean'?value:fallback}
  useVoices(value:boolean){this.put('voices',value)}
  useSettings(p:Preferences){
    const {autofocus,focusDistance,...persistent}=p
    this.put('preferences',persistent)
  }
  load(index=0){return readPage(this.get('slot'+index))}
  sessionOnly(index:number){return this.temporary||this.sessionSlots.has('slot'+index)}
  save(value:Page,index=0){this.put('slot'+index,value)}
  latest(){
    return [0,1,2,3].map(i=>this.load(i)).filter(s=>!!s).sort((a,b)=>b.created-a.created)[0]
  }
  character(){return this.get('character')}
  dress(value:unknown){this.put('character',value)}
}
