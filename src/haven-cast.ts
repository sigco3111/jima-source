import {islandNames} from './recipe.ts'
import people from './haven-folk.json' with {type:'json'}

// Cast indices are shared by the game mixer, facial performance, memory
// and turn-taking. Survey visitors can be voiced but have no Haven slot.
export const firstNeighbor=islandNames.length
export const havenNames:readonly string[]=[...islandNames,...people.map(p=>p.name)]
export const speakingNames=new Set([...havenNames,'Mio','Orin','Suzu','Nagi','Teo','Aya'])


// The journal only needs introductions in encounter order. Names are
// stable across a roster edit. No typed question or generated reply is saved.
export function introductions(){
  const people:number[]=[]
  function meet(name:string){
    const id=havenNames.indexOf(name)
    if(id>=0&&!people.includes(id))people.push(id)
  }
  function restore(data?:unknown){
    people.length=0
    if(Array.isArray(data))for(const name of data.slice(0,havenNames.length))
      if(typeof name==='string')meet(name)
  }
  return {meet,restore,met:()=>people.slice(),record:()=>people.map(i=>havenNames[i])}
}
