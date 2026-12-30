import {Vector3,type PerspectiveCamera} from 'three'

export const species=['momo','reedling','turtle','pilot','lantern','carp','bear','wolf','king'] as const
export type Species=typeof species[number]
export type Sighting={id:Species,night:boolean,unread:boolean}
export type WildlifeLog=ReturnType<typeof wildlifeLog>
export type Swimmer='pilot'|'carp'|'king'|'lantern'
const range:Record<Swimmer,number>={pilot:27,carp:38,king:58,lantern:21}

// A short look at a live interaction is enough. Only the actor that won
// the usual reach and occlusion checks can be entered from the shore.
// Leaping fish may only be above a wave for a fraction of a second.
export function wildlifeLog(){
  const entries:Sighting[]=[]
  const clip=new Vector3()
  let looking:Species|undefined,elapsed=0
  let changed:((unread:boolean)=>void)|undefined
  function update(){changed?.(entries.some(e=>e.unread))}
  const known=new Set<Species>()
  function see(id:Species,night:boolean){
    if(known.has(id))return
    known.add(id)
    entries.push({id,night,unread:true})
    update()
  }
  function look(id:Species|undefined,dt:number,use:boolean,night:boolean){
    if(looking!==id){looking=id;elapsed=0}
    if(!id||known.has(id))return
    elapsed+=dt
    if(use||elapsed>=.32)see(id,night)
  }
  function offshore(id:Swimmer,p:Vector3,eye:PerspectiveCamera,night:boolean){
    if(known.has(id)||p.distanceToSquared(eye.position)>range[id]**2)return
    clip.copy(p).project(eye)
    if(Math.abs(clip.x)<.96&&Math.abs(clip.y)<.91&&Math.abs(clip.z)<1)see(id,night)
  }
  function restore(data?:unknown){
    entries.length=0
    known.clear()
    looking=undefined;elapsed=0
    if(Array.isArray(data))for(const item of data.slice(0,species.length)){
      if(item&&species.includes(item.id)&&!known.has(item.id)){
        known.add(item.id)
        entries.push({id:item.id,night:item.night===true,unread:item.unread===true})
      }
    }
    update()
  }
  return {see,look,offshore,restore,
    entries:()=>entries as readonly Sighting[],
    record:()=>entries.map(e=>({...e})),
    onChange(fn:(unread:boolean)=>void){changed=fn;update()},
    read(id:Species){
      const entry=entries.find(e=>e.id===id)
      if(entry?.unread){entry.unread=false;update()}
    }}
}
