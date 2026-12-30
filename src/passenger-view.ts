import {mix,smooth} from './math.ts'
import {turningCourt} from './caravan.ts'

// Cabin-local coordinates. Beside Nao and behind the pearl, with both
// antennae below the treeline and the road visible between them.
export const windowSeat={x:.23,z:-.995,pitch:-.138,lift:.18} as const
export const boardingSpot={x:.417,z:-.156} as const
export const landingSpot={x:0,z:1.08,pitch:-.169} as const

// For migrating legacy seated rides in ride-return.ts only. Current
// passengers keep their own position and bearing through the turn.
export function arrivalLook(x:number,z:number,heading:number){
  const near=smooth(6.4,.4,Math.hypot(x-turningCourt.x,z-turningCourt.z))
  const azimuth=Math.PI/2-heading
  return near*Math.atan2(Math.sin(azimuth),Math.cos(azimuth))
}
export function stepBack(look:number){
  return smooth(.78,2.92,Math.abs(look))
}

// Turning to the pilot eases us back from the window. Use the actual
// camera turn rather than the mouse delta so a quick flick cannot snap.
export function windowLean(yaw:number,heading:number){
  return 1-smooth(.34,.84,Math.sin(yaw-heading))
}

// Open the horizontal view a little on narrow phones. Limit vertical
// coverage so the pearl stays below the sill when looking straight ahead.
export function travelFov(base:number,aspect:number,zoom:number,driving:number,passenger:number){
  const seated=mix(62,54,smooth(.54,1.64,aspect))
  const view=mix(base,seated,passenger)
  return mix(view,view*.56,zoom)+(driving-passenger)*14.25
}
