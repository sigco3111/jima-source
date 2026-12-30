import {Court} from './settlement-craft.ts'
import {nameTree} from './settlement-well.ts'
import {longTable} from './settlement-hall.ts'
import {sailLoft} from './settlement-loft.ts'
import {repair} from './settlement-repair.ts'
import {skyline} from './haven-distance.ts'
import type {World,Update} from './world.ts'
import type {Boundaries} from './walk.ts'

// On the upper terrace the water gate faces the climb. The sail shed
// and long table face each other across the lane to the orchard.
export function settlement(w:World,b:Boundaries,reduce:()=>boolean){
  const well=new Court(w,b,'Court of names',36.5,-28.05,-Math.PI/2)
  const hall=new Court(w,b,'The long table',48.5,-39.35,0)
  const yard=new Court(w,b,'Mending loft',49,-27.95,Math.PI)
  nameTree(well)
  longTable(hall)
  sailLoft(yard)
  repair(yard)
  const courts=[well,hall,yard]
  const updates=courts.map((h,i)=>{
    const update=h.finish(reduce)
    // Separate the three fades along the road into the upper terrace.
    const start=[61,67,64][i]
    const show=skyline([h.root],h.distant,start,start+16)
    return {update,show}
  })
  const tick:Update=(time,dt,eye)=>{
    for(const {update,show} of updates)if(show(eye))update(time,dt,eye)
  }
  // Use stable names, independent of drawing order and prompt text.
  // A finished sail still needs its start time to show the woven patch.
  const timers=courts.flatMap(h=>h.timers)
  const record=()=>Object.fromEntries(timers.filter(a=>Number.isFinite(a.start)).map(a=>[a.id,a.start]))
  function restore(data?:unknown,time=0){
    const saved=data as Record<string,unknown>|undefined
    for(const action of timers){
      const start=saved?.[action.id]
      action.start=typeof start==='number'&&start>=0&&start<=time?start:-Infinity
    }
  }
  return {tick,record,restore}
}
