import {Object3D,type Material,type Vector3} from 'three'
import type {World} from './world.ts'
import type {Art} from './paint.ts'
import type {Boundaries} from './walk.ts'
import type {makeVoices} from './voices.ts'
import type {Arrival} from './arrival-news.ts'
import {folkConversation} from './folk-encounter.ts'
import {withinEarshot} from './folk-action.ts'
export {withinEarshot} from './folk-action.ts'
import {folkLife} from './folk-life.ts'
import {entry} from './folk-plan.ts'
import {folkActors} from './folk-actors.ts'
import people from './haven-folk.json' with {type:'json'}

type Voices=ReturnType<typeof makeVoices>
type Options={
  w:World,art:Art,small:boolean,bounds:Boundaries,voices:Voices
  visitorPreview?:number
  prepared:Set<Material>
  active:()=>boolean
  introduced:(resident:number)=>boolean
  arrival?:(resident:number)=>Arrival
  tellArrival?:(resident:number)=>void
  warm:(body:Object3D)=>Promise<unknown>
}

export function folkCommunity({w,art,small,bounds,voices,active,introduced,arrival,tellArrival,warm,prepared,visitorPreview}:Options){
  const life=folkLife(bounds,entry,visitorPreview)
  // The stable slot below owns the interaction. Do not register a second
  // action each time an evicted portrait is installed again.
  const models=folkActors({...w,addAction:()=>{}},art,small,warm,prepared)
  const cast=people.map((_,i)=>models.actor(i))
  let current=-1,prior=''
  function activity(i:number){
    const role=i===current?prior:life.activity(i)
    switch(role){
      case 'walk':case 'rest':case 'watch':case 'tend':case 'gather':
      case 'work':case 'inspect':case 'chat':return role
    }
  }
  const seen=new Uint8Array(people.length)
  function release(){
    if(current<0)return
    const actor=cast[current]
    actor.converse(false)
    life.speak()
    current=-1
  }
  function meet(i:number){
    if(voices.active||!active()||!cast[i].awake)return
    prior=life.activity(i)??life.states[i].role
    current=i
    life.speak(i)
    const a=cast[i]
    a.converse(true)
    folkConversation(i,seen,life.inHall(i),prior,introduced,page=>{
      a.speakFor(Math.min(8,.28+page.text.length/18))
      voices.show(page)
    },arrival,tellArrival)
  }
  const anchors=people.map(({name},i)=>{
    const anchor=new Object3D()
    anchor.name='Talk to '+name
    const disc={x:1e4,z:1e4,r:.165,hall:false,pedestrian:true,walker:life.states[i]}
    bounds.outside.push(disc)
    w.addAction({conversation:true,anchor,radius:.305,reach:2.98,
      enabled:()=>life.states[i].visible&&active()&&withinEarshot(bounds,w.camera.position,anchor.position),
      focus:on=>models.focus(i,on),
      use:()=>meet(i)})
    return {anchor,disc}
  })
  function tick(time:number,dt:number,eye:Vector3,night:number,freeze:boolean){
    if(current>=0&&!voices.active)release()
    life.tick(time,dt,eye,night,freeze)
    for(let i=0;i<anchors.length;i++){
      const {x,y,z}=life.states[i],{anchor,disc}=anchors[i]
      anchor.position.set(x,y+1.32,z)
      life.publishDisc(i,disc,eye)
    }
    models.tick(life.states,eye,time,dt)
  }
  function restore(value?:unknown){
    release()
    const saved=value as {life?:unknown,seen?:unknown}
    life.restore(saved?.life)
    const visits=saved?.seen
    for(let i=0;i<people.length;i++)seen[i]=Array.isArray(visits)&&visits[i]===1?1:0
  }
  return {tick,cast,states:life.states,activity,restore,record:()=>({life:life.record(),seen:Array.from(seen)})}
}
