// Haven metres. A visitor leaving the stone bridge sees the bell court
// on the left. The road goes straight on under the meeting room, with
// the loom and produce stalls on the south edge beyond the cart lane.
export const shrine={x:32.85,y:2.44,z:-3.34,angle:2.053}
const c=Math.cos(shrine.angle),s=Math.sin(shrine.angle)
export function atShrine(x:number,z:number):[number,number]{
  return [shrine.x+c*x+s*z,shrine.z-s*x+c*z]
}
export const chimes=[[-.8,0],[0,.22],[.8,0]] as const
export const bellPoints=chimes.map(([u,v])=>{
  const [x,z]=atShrine(u,v)
  return {x,y:shrine.y,z}
})
export const bellLaunch=bellPoints[1]
// Keep the west side of the bell court clear for the Sun and Wave
// sightlines. Both opening views travel with the keeper's mark.
export const keeperStand={x:30.58,z:-3.51}
export const keeperView={x:keeperStand.x-1.3,z:keeperStand.z+1.8}
export const marketSites=[
  {x:39.82,z:8.96,angle:-2.88},
  {x:36.32,z:9.13,angle:-2.84},
  {x:31.15,z:9.05,angle:2.76}
] as const

// The stalls face into the common. A pair of shorter gardens frame the
// straight walk to the pier, each with its own bird's watering circuit.
export const pierLane=33.7
export const nursery={x:34.39,rows:[11.34,15.85]} as const
export const plots=[
  {x:36.52,half:1.36,rx:.694,flowers:8},
  {x:31.34,half:.998,rx:.546,flowers:6}
] as const
export const nurseryMid=(nursery.rows[0]+nursery.rows[1])/2
export const cisternSite={x:38.86,z:nurseryMid+.035}
export const wateringStop={x:cisternSite.x+.18,z:cisternSite.z-1.12}

export function plazaPath(x:number,z:number){
  if(x<24||x>42||z< -6||z>16.9)return 99
  // Traffic from the bridge fans out across an open common, turning
  // around the grass banks of the two cottages. The bells sit alone on
  // the north apron and three awnings trace the other side of the bend.
  const bellCourt=Math.hypot((x-31.44)*.92,z+2.52)-2.06
  const lane=Math.hypot((x-32.21)*.617,z-2.13-.12*(x-32.21))-3.97
  const market=Math.hypot((x-34.32)*.544,z-5.92)-2.97
  const nurseryLane=Math.max(Math.abs(z-nurseryMid)-.62,30.33-x,x-39.02)
  const turn=Math.max(0,Math.min(1,(z-9.3)*.62))
  const well=Math.max(Math.abs(x-38.05-1.26*turn)-.18,4-z,z-nurseryMid)
  const beds=Math.max(Math.abs(x-28.95)-.21,5.54-z,z-nurseryMid)
  return Math.min(bellCourt,lane,market,nurseryLane,well,beds)
}
