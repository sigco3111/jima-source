import {smooth} from './math.ts'

// The headland at the lily pool screens the village until the player
// comes around the bend. Fade roofs, decks and their occupants together,
// including the skyline drawing seen from the distant water.
export function bankExposure(x:number,z:number){
  if(x>=-5||z<=3||x<=-47||z>=45)return 1
  return 1-smooth(-5,-13,x)*smooth(3,10,z)*smooth(45,30,z)*smooth(-47,-32,x)
}

// The north bank, in world metres. Local +Z faces the shared lane. The
// first four sites are the long galleries and the last two are cottages.
export const folkSites=[
  {x:33.25,z:-30.54,y:3.96,angle:Math.PI},
  {x:33.48,z:-43.31,y:3.96,angle:.084},
  {x:48.6,z:-44.95,y:4.176,angle:-.04},
  {x:62.5,z:-40.4,y:4.176,angle:-.43},
  {x:44.18,z:-33.44,y:4.176,angle:-3.06},
  {x:52.74,z:-31.28,y:4.176,angle:3.06}
]

type Point=[number,number]
export const bankTurn:Point=[30.69,-36.33]
// Start at the elbow of the upper lane, then turn round the sea almond.
// The cottages face up the lane, across from the two middle galleries.
export const folkStreet:Point[]=[
  [68.69,-21.18],[67.72,-22.98],[66.65,-25.45],[66.4,-28.57],
  [66.28,-30.44],[64.58,-31.92],[63.13,-32.71],[60.67,-33.79],
  [56.39,-35.87],[53.41,-36.6],[50.62,-38.21],[46.15,-38.88],
  [42.48,-38.66],[40.22,-38.38],[38.23,-37.24],[34.83,-36.94],bankTurn,
  [27.24,-36.49],[26.12,-35.23],[25.68,-33.51]
]
// The shared walk includes both the bottom flight and the ground-floor
// entry so the family upstairs never needs to cut through another home.
export const folkWalks:Point[][]=folkSites.map(({x,z,angle},i)=>{
  const c=Math.cos(angle),s=Math.sin(angle)
  const at=(u:number,v:number):Point=>[x+c*u+s*v,z-s*u+c*v]
  return i<4
    ?[at(-3.78,4.65),at(-3.78,6.3),at(3.78,6.3),at(3.78,4.65)]
    :[at(0,3.85),at(0,5.3)]
})
