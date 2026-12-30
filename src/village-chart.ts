import {EXPANSE,POOL,START,capeWalk,coast,dockWalk,glassWalk,inletTrail,millRoad,pierWalk,rimLane,springGate,springWalk,upperLane,way,type XZ} from './map.ts'
import {beaconWalk,loftWalk,shellWalk} from './home-sites.ts'
import {wharf} from './turtle-route.ts'
import {keyWater,nearKey} from './tide-key.ts'
import {landingTrail,berthPath} from './caravan.ts'
import {stairRoutes} from './heights-ground.ts'
import {bankTurn,folkStreet,folkWalks} from './folk-sites.ts'
import {ford} from './stream-bed.ts'
import {sunfoldBear} from './fields-plan.ts'
import {sunfoldTrail} from './sunfold-trail.ts'
import {exposureVisitor} from './moon-site.ts'
import {clamp,TAU} from './math.ts'

type Spot={x:number,z:number}
type Note=Spot&{label:string,note:string}
export type JournalReading=Spot&{yaw:number,momo:Spot,bear?:Spot,goal:Note,
  exposed?:boolean,goldAwake?:boolean,turtle?:Spot&{angle:number,returning?:boolean}}
export type Mark='story'|'momo'|'beach'|'bridge'|'hall'|'terrace'|'cape'|'fields'|'reading'|'bear'|'wharf'|'bank'|'home'|'memory'
export type Place=Note&{id:Mark}
export const springHall={x:EXPANSE+springGate[0],z:springGate[1]}
export const havenBounds={west:-34,east:136,north:-63,south:48}
const onPage=({x,z}:Spot)=>x>=havenBounds.west&&x<=havenBounds.east&&z>=havenBounds.north&&z<=havenBounds.south

// The pilot and the camera have independent headings. Keep a still record
// of the rider's position and bow, even while looking sideways at the sea.
export function chartReading(read:JournalReading):JournalReading{
  const shell=read.turtle
  if(!shell)return read
  return {...read,turtle:{...shell},x:shell.x,z:shell.z,yaw:shell.angle-Math.PI}
}
export const guidedCourse=({goal}:JournalReading)=>goal.x===keyWater.x&&goal.z===keyWater.z

function storyNote(read:JournalReading){
  if(!read.turtle||!guidedCourse(read)||!read.goldAwake)return read.goal.note
  // A return can cross the gold lights, but only a piloted turtle dives.
  if(read.turtle.returning)return nearKey(read)?
    'She’s heading home through the gold lights. Choose “Resume sailing” now to let her dive for the key.':
    'She’s heading back to the wharf. Choose “Resume sailing” to take the helm and steer towards the gold lights.'
  return nearKey(read)?'Gold lights gather beneath the shell. Let her dive for the acorn key.':
    'Follow the gold dashes out from the wharf. The turtle will dive for the key among the lights.'
}

// The footpaths are surveyed in world metres. Only the routes sketched
// on the village plan use a local east-west origin.
const local=(points:XZ[]):XZ[]=>points.map(([u,z])=>[u+EXPANSE,z])
const track:XZ[]=Array.from({length:71},(_,i)=>[i+2,way(i+2)])
export const villageRoutes:[points:XZ[],width:number][]=[
  [[[POOL.x,POOL.z],...inletTrail,[START.x,START.z]],1.11],
  [[[0,15],[.8,10.82],[4.17,7.11],[8.45,4.31],[10.27,2.83],[11.22,.12],[10.94,-4.7],[10,-10.3]],1.17],
  [[...track,[75,ford.z],[82,ford.z],[87,1.12],...local(springWalk)],2.04],
  [local(glassWalk),1.12],[local(beaconWalk),1.04],[local(shellWalk),1.04],[local(loftWalk),1.04],
  // The planked pier continues this shore path out over the water.
  [[...pierWalk.slice(0,-1),[wharf.x,wharf.start]],1.48],
  [[[85.1,.88],[84.04,5],[84.04,11],...dockWalk.slice(0,-1),[wharf.x,wharf.start]],1.05],
  [landingTrail,.87],[berthPath,.87],[sunfoldTrail,1.3],
  [local(millRoad),.81],[local(upperLane),1.34],[local(rimLane),1.12],[capeWalk,1.05],
  [[[81.5,-34.44],[86.5,-34.5],[91,-34.74],[98,-34.35],[112,-34.5]],1.76],
  [[[88.65,-34.5],[88.65,-44.9]],.82],
  [[[104.5,-28],[104.5,-38.36]],.82],
  [[[86.5,-27.4],[92.5,-27.4]],.82]
]
for(const stairs of stairRoutes)villageRoutes.push([local(stairs.map(([x,z])=>[x,z])),1.05])
villageRoutes.push([folkStreet,1.45])
for(const walk of folkWalks)villageRoutes.push([walk,1.02])

// The page is a snapshot. Watching Momo leave or revisiting a clue never
// writes a waypoint into the save or draws a beacon above the landscape.
export function places(read:JournalReading):Place[]{
  // Old expedition coordinates can fall in the water east of Moon Cape.
  const bear=read.bear&&onPage(read.bear)&&coast(read.bear.x,read.bear.z)>0?read.bear:sunfoldBear
  // Walkers need the pathhead until they have a reason to board. Point
  // a traveller on the pier forward to the open boarding rail, then use
  // the actual berth as the return position during the voyage.
  const pier=read.turtle?wharf.mooring:guidedCourse(read)?wharf.boarding:{x:wharf.x,z:wharf.start}
  const [approachX,approachZ]=sunfoldTrail.at(-1)!
  return [
    {...read.goal,id:'story',note:storyNote(read)},
    {id:'momo',x:read.momo.x,z:read.momo.z,label:'Momo',
      note:'Look for the little red pennant above the cabin. The steps are at the back of the shell.'},
    {id:'beach',x:POOL.x,z:POOL.z,label:'Tide pool',
      note:'I woke in the shallows among the lilies. Follow the sand west from Shell Beach to the pool between the rocks.'},
    {id:'bridge',x:EXPANSE+ford.x,z:ford.z,label:'Stone bridge',
      note:'The spring runs between the workshops and out to sea. Cross the stone arch to reach the market.'},
    {id:'hall',...springHall,label:'Spring Hall',
      note:'Follow the market lane east. The road runs under the arch. The stairs on the left climb to the homes in the branches.'},
    {id:'wharf',x:pier.x,z:pier.z,label:'Turtle wharf',
      note:read.turtle?.returning?'The turtle is taking you back to the wharf. Choose “Resume sailing” to take the helm again.':
        read.turtle?'Ask the turtle to return to the wharf. It knows the way back through the shallows.':
        'Past the stone bridge, take the lane between the workshop and the stalls down to the sea. The turtle’s berth is on the right as you walk out on the pier.'},
    {id:'terrace',x:EXPANSE+30.5,z:-34.5,label:'Upper terrace',
      note:'Take the uphill lane west of the falls. The well is just below the path to the Long Table.'},
    {id:'cape',x:exposureVisitor.x,z:exposureVisitor.z,label:'Moon Cape',
      note:read.exposed?
        'Walk east along the Long Table. Follow the path beside the Supper Bell past the brass camera to the silver wolf.':
        'Walk east along the Long Table. Take the path beside the Supper Bell and look through the brass camera towards the white lilies.'},
    {id:'reading',x:EXPANSE+20.18,z:-36.74,label:'West hillside',
      note:'Turn west at the top of the climb. At the mosaic, take the north path to the reading room or the south path to the tea veranda.'},
    {id:'bank',x:bankTurn[0],z:bankTurn[1],label:'North bank',
      note:'Pass the sea almond below the tea veranda. Look for wooden stairs on the houses.'},
    {id:'fields',x:approachX,z:approachZ,label:'Sunfold fields',
      note:'Where Momo’s trail bends north in Windwood, take the uphill fork. Walk beneath the stone arch to the drying porch.'},
    {id:'bear',x:bear.x,z:bear.z,label:'Latchback',
      note:'Find Latchback beside the drying porch at Sunfold. His round belly door has a brass lock.'}
  ]
}

export function direction(from:JournalReading,to:Spot){
  const dx=to.x-from.x,dz=to.z-from.z
  const distance=Math.round(Math.hypot(dx,dz)),angle=Math.atan2(dx,-dz)
  const octant=(a:number)=>(Math.round(a*8/TAU)%8+8)%8
  const compass=['N','NE','E','SE','S','SW','W','NW'][octant(angle)]
  const relative=['Ahead','Ahead right','On your right','Behind right','Behind you','Behind left','On your left','Ahead left'][octant(angle+from.yaw)]
  const turn=Math.round(Math.atan2(Math.sin(angle+from.yaw),Math.cos(angle+from.yaw))*360/TAU)
  return {distance,compass,relative,angle,turn}
}

// Keep the whole course on the chart. Both the places list and the
// selected bearing measure the leg the visitor can actually travel.
export function placeBearing(read:JournalReading,place:Place){
  const course=place.id==='story'&&guidedCourse(read)
  const toPier=course&&!read.turtle
  const atShoal=course&&!!read.turtle&&nearKey(read)
  return {...direction(read,toPier?wharf.boarding:place),toPier,atShoal}
}

// Keep north up and the scale constant as Momo and the visitor move.
// An old expedition position must not shrink the first island to a speck.
export function chartFrame(w:number,h:number,read:JournalReading,focus?:Spot,sea=false){
  let {west,east,north,south}=havenBounds
  if(sea){
    // Extend the plate only while it is being read as a pilot's chart.
    // Never point to the shoal before the story discloses it.
    const port=wharf.mooring,goal=guidedCourse(read)?read.goal:port
    west=Math.min(port.x-41,read.x-6,goal.x-6)
    east=Math.max(port.x+39,read.x+6,goal.x+6)
    north=Math.min(port.z-30,read.z-6)
    south=Math.max(port.z+38,read.z+6,goal.z+6)
  }
  const zoom=focus&&(sea||onPage(focus))?focus:undefined
  const pad=sea?clamp(Math.min(w,h)*.136,24,48):clamp(Math.min(w,h)*.102,16,24)
  // Leave the compass and scale legible when the helm has swung far west.
  const margin=sea?Math.min(w*.34,120):pad
  const m=zoom?Math.min(w/72,h/52):Math.max(.01,Math.min((w-pad-margin)/(east-west),(h-2*pad)/(south-north)))
  // The village has more captions than the western cove. Share some
  // of the surplus water with the east margin on a broad page.
  const slack=Math.max(0,w-(east-west)*m-2*pad)
  const mid=zoom?w/2:sea?Math.max(w/2,margin+(east-west)*m/2):w/2-Math.min(slack*.23,32)
  const x0=mid-(zoom?.x??(west+east)/2)*m,z0=h/2-(zoom?.z??(north+south)/2)*m
  const at=(x:number,z:number):XZ=>[x0+x*m,z0+z*m]
  return {w,h,m,x0,z0,at,sea}
}
export type ChartFrame=ReturnType<typeof chartFrame>

// One point can be both the current goal and Momo's live position. Offset
// the emblems, then run a short leader back to the surveyed location.
export function pins(frame:ChartFrame,read:JournalReading,list:Place[],selected:Place){
  const {at,w,h}=frame
  const scale=clamp(Math.min(w/580,h/310),.81,1.1)
  const marks:{id:Mark|'you',label:string,x:number,y:number,u:number,v:number,r:number}[]=[]
  function add(id:Mark|'you',label:string,p:Spot,size:number){
    const [u,v]=at(p.x,p.z)
    if((!frame.sea&&!onPage(p))||u<0||v<0||u>w||v>h)return
    const r=size*scale
    let x=u,y=v
    for(let i=0;i<128;i++){
      const d=i===0?0:(1+Math.floor((i-1)/16))*8*scale,a=(i-1)*TAU/16
      x=clamp(u+d*Math.sin(a),r+9,w-r-9)
      y=clamp(v-d*Math.cos(a),r+9,h-r-9)
      if(marks.every(b=>Math.hypot(b.x-x,b.y-y)>1.2*(r+b.r)+1))break
    }
    marks.push({id,label,x,y,u,v,r})
  }
  add('you',read.turtle?'Turtle':'You',read,13)
  add(selected.id,selected.label,selected,13.5)
  if(frame.sea){
    for(const p of list)if(p.id!==selected.id&&(p.id==='wharf'||p.id==='story'&&guidedCourse(read)))
      add(p.id,p.label,p,8)
    return marks
  }
  for(const p of list)if((p.id==='momo'||p.id==='bear')&&p.id!==selected.id)
    add(p.id,p.label,p,p.id==='momo'?12.5:10.5)
  for(const p of list)if(p.id!=='story'&&p.id!=='momo'&&p.id!=='bear'&&p.id!==selected.id&&Math.hypot(p.x-selected.x,p.z-selected.z)>1){
    add(p.id,p.label,p,5)
  }
  return marks
}
