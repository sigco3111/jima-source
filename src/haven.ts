import * as T from 'three'
import {EXPANSE,ground,path} from './map.ts'
import {Boundaries} from './walk.ts'
import type {World,Update} from './world.ts'

// Haven was surveyed relative to the sheltered cape. Draw that whole
// neighbourhood in one translated frame. Use global coordinates for action
// anchors and the listener, and local coordinates for work and walking.
export function haven(w:World,all:Boundaries){
  const bounds=new Boundaries()
  all.extend((x,z,r)=>bounds.districtClear(x-EXPANSE,z,r))
  const root=new T.Group(),eye=new T.Vector3(),p=new T.Vector3()
  root.position.x=EXPANSE
  root.name='Haven'
  w.root.add(root)
  const outside=all.outside.filter(d=>d.x+d.r>EXPANSE+18)
  for(const d of outside)bounds.block(d.x-EXPANSE,d.z,d.r)
  const inherited=bounds.outside.length
  for(const d of all.rocks)if(d.x+d.r>EXPANSE+17)bounds.rocks.push({x:d.x-EXPANSE,z:d.z,r:d.r})
  const local:World={
    ...w,root,ground:(x,z)=>ground(x+EXPANSE,z),path:(x,z)=>path(x+EXPANSE,z),
    clear:(x,z,r)=>all.clear(x+EXPANSE,z,r),rock:bounds.rock,
    sound:(cue,at)=>w.sound(cue,at&&at.x<EXPANSE?p.copy(at).setX(EXPANSE+at.x):at)
  }
  function commit(...items:Update[]):Update{
    for(const d of bounds.reefs)all.reefs.push({...d,x:d.x+EXPANSE})
    const targets=bounds.outside.slice(inherited)
    const blocks=targets.map(d=>({...d,x:d.x+EXPANSE}))
    all.outside.push(...blocks)
    return (t,dt,view)=>{
      eye.set(view.x-EXPANSE,view.y,view.z)
      // The westward road and the open sea have a view of the same roofs.
      // Each landmark chooses its detail in this shared local eye frame.
      for(const item of items)item(t,dt,eye)
      for(let j=0;j<blocks.length;j++){
        const a=blocks[j],b=targets[j]
        a.x=b.x+EXPANSE;a.z=b.z;a.r=b.r
      }
    }
  }
  return {local,bounds,commit}
}
