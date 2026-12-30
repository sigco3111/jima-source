import type {XZ} from './map.ts'
import {rearLoft,rearLoftBack,rearLoftWidth,rearLoftX} from './home-plan.ts'
import {mix,smooth} from './math.ts'

// Haven coordinates at the centre of each entrance. Set the homes back
// from the crossing, leaving a garden between the two northern eaves and
// keeping the wharf path clear to the east of the shell workshop.
export const workshopSill={x:23.42,z:10.45}
export const beaconSill={x:30,z:-9.45}
export const glasshouseSill={x:48.46,z:11.3}
export const sailSill={x:18.6,z:-7.82}
// The arch reaches across Momo's approach from the west verge of the
// hill road. The hull and the footpath both need room past its roots.
export const gateTree={x:9.9,z:-5.64,r:.865}
export const homeSites=[
  {name:'Nao’s workshop',...workshopSill,angle:Math.PI},
  {name:'Isao’s beacon',...beaconSill,angle:0},
  {name:'Rin’s glasshouse',...glasshouseSill,angle:Math.PI},
  {name:'the sail loft',...sailSill,angle:0}
]
export const homePlots:XZ[]=homeSites.map(({x,z,angle})=>[x-4.4*Math.sin(angle),z-4.4*Math.cos(angle)])

const loftDecks=homePlots.filter((_,i)=>rearLoft(i))
// Shoulder of the hill, measured north from the harbour. Finish the
// climb under the bottom plank, leaving the passing lanes at full width.
export function rearPorchSummit(u:number,north:number){
  for(const [x,z] of loftDecks){
    const side=Math.abs(u-x-rearLoftX)-rearLoftWidth/2
    if(side<.78)return mix(-z-rearLoftBack-.15,north,smooth(.08,.78,side))
  }
  return north
}

// Keep the first step and its approach visible among the grass.
export function rearPorchMargin(u:number,z:number){
  if(z> -15||z< -24||u<13||u>30)return 99
  let d=99
  for(const [x,y] of loftDecks)
    d=Math.min(d,Math.max(Math.abs(u-x-rearLoftX)-rearLoftWidth/2,y+rearLoftBack-.59-z,z-y+4.4))
  return d
}

export function yardDistance(u:number,z:number){
  let d=99
  for(const [x,y] of homePlots)d=Math.min(d,Math.max(Math.abs(u-x)-3.95,Math.abs(z-y)-4.73))
  return d
}

// Approach the last three metres square to the entrance. The turns below
// those landings open to the bridge, the bells and the old shore road.
const foot=({x,z}:{x:number,z:number}):XZ=>[x,z]
export const shellWalk:XZ[]=[foot(workshopSill),[23.42,7.44],[23.67,6.35],
  [24.41,4.91],[24.71,3.37],[24.34,2.13]]
export const loftWalk:XZ[]=[foot(sailSill),[18.6,-4.63],[18.79,-3.16],
  [19.57,-1.69],[20.15,-.38],[20.22,1.06],[20.39,2.13]]
export const beaconWalk:XZ[]=[foot(beaconSill),[30,-6.24],[29.82,-4.52],[29.27,-2.56],[29.1,.48]]
export const glassWalk:XZ[]=[[44.61,1.87],[45.89,2.57],[46.91,3.57],
  [47.56,4.88],[48.14,6.44],[48.46,8.01],foot(glasshouseSill)]
