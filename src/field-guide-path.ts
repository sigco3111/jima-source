import {EXPANSE} from './map.ts'
import {CINDERBACK} from './cinderback.ts'
import {glassDoor} from './glass-path.ts'
import type {ChartPoint} from './luma-chart.ts'

type Spot={x:number,z:number}
type Target=Spot&{label:string,note:string}
export type Reading=Spot&{yaw:number,goal:Target,bear:Spot,momo:Spot}
export type Stop='trail'|'bear'|'kiln'|'archive'|'tree'|'moth'|'momo'
export type Visit=Target&{id:Stop}

// Signal the straight-line bearing from the visitor. The chart shows the
// paths to follow, including the turns around Haven and the northern climb.
export function bearing(from:Reading,to:Spot){
  const x=to.x-from.x,z=to.z-from.z
  const distance=Math.round(Math.hypot(x,z))
  const angle=Math.atan2(x,-z)
  const sector=(a:number)=>(Math.round(a*4/Math.PI)%8+8)%8
  const compass=['N','NE','E','SE','S','SW','W','NW'][sector(angle)]
  const turn=['Ahead','Ahead right','Right','Behind right','Behind you','Behind left','Left','Ahead left'][sector(angle+from.yaw)]
  return {distance,compass,turn,angle}
}

export function visits(read:Reading):Visit[]{
  return [
    {id:'trail',...read.goal},
    {id:'bear',x:read.bear.x,z:read.bear.z,label:'Latchback',
      note:'Look for the latch on the bear’s side. Bring two salt reeds to press a braid.'},
    {id:'kiln',x:CINDERBACK.x,z:CINDERBACK.z,label:'Cinderback',
      note:'Find the kiln court just north of Luma’s main street. The brass tray faces the road.'},
    {id:'archive',...glassDoor,label:'Glass Archive',
      note:'From the centre of Luma, follow the road north past the high pass to the glass dial.'},
    {id:'tree',x:178,z:35.5,label:'Crownleaf',
      note:'Take the orchard path south of Luma. Wake the first leaf and follow the spiral up the trunk.'},
    {id:'moth',x:EXPANSE+32.65,z:-46.45+1.613,label:'Spindle moth',
      note:'At the top of Haven’s hill, turn north at the well. The path between the fibre beds leads to the loom.'},
    {id:'momo',x:read.momo.x,z:read.momo.z,label:'Momo',
      note:'Look for the red pennant above the shell. The cabin steps are on the far side.'}
  ]
}

// The compass gives a bearing, not a safe shortcut across the bay.
export function wayfinding(from:Reading,to:Spot){
  if(Math.hypot(to.x-from.x,to.z-from.z)<5)return 'Face your target and tap or press E.'
  if(from.x<63&&to.x>=75)return 'Follow the sandy trail east to Haven.'
  if(from.x<111&&to.x>120&&from.z> -22)return 'Take the hill path north of Haven’s market.'
  if(from.x<161&&to.z>23&&to.x>157&&Math.abs(from.z+34.5)<8)return 'At the orchard fork, turn south.'
  if(from.x<160&&to.x>=165&&Math.abs(from.z+34.5)<8)return 'Follow the high road east into Luma.'
  if(from.x>162&&to.x<110&&from.z<12&&from.z> -80)return 'Take Luma’s main street west to Haven.'
  return 'Move close, then tap or press E.'
}

/** Selecting a stop changes the guide only. Keep pins for the nearby
 * workshops and the moving chest unless the new star already marks one. */
export function guidePins(list:Visit[],id:Stop):ChartPoint[]{
  const focus=list.find(v=>v.id===id)!
  return list.filter(v=>v===focus||v.id!=='trail'&&v.id!=='momo'&&v.id!=='moth'&&v.label!==focus.label&&
    Math.hypot(v.x-focus.x,v.z-focus.z)>.8).map(v=>({
    x:v.x,z:v.z,label:v.label,kind:v===focus?'goal':v.id==='bear'?'bear':'place'
  }))
}
