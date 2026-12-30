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
    '거북이가 금빛 불빛 사이로 집으로 가고 있어요. 지금 “항해 계속하기”를 골라 열쇠를 향해 잠수하게 해 주세요.':
    '거북이가 부두로 돌아가고 있어요. “항해 계속하기”를 골라 키를 잡고 금빛 불빛 쪽으로 몰아 주세요.'
  return nearKey(read)?'조개 아래로 금빛 불빛이 모여요. 도토리 열쇠를 향해 잠수하게 해 주세요.':
    '부두에서 나가는 금빛 점선을 따라가세요. 거북이가 불빛 사이에서 열쇠를 향해 잠수할 거예요.'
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
      note:'선실 위의 작은 붉은 깃발을 찾아보세요. 계단은 등껍질 뒤쪽에 있어요.'},
    {id:'beach',x:POOL.x,z:POOL.z,label:'물웅덩이',
      note:'백합 사이 얕은 물에서 깨어났어요. 조개 해변에서 서쪽 모래를 따라 바위 사이 물웅덩이로 가세요.'},
    {id:'bridge',x:EXPANSE+ford.x,z:ford.z,label:'돌다리',
      note:'샘이 작업실 사이를 지나 바다로 흘러요. 돌아치를 건너면 시장이에요.'},
    {id:'hall',...springHall,label:'Spring Hall',
      note:'시장 길을 따라 동쪽으로 가세요. 길은 아치 아래로 이어져요. 왼쪽 계단을 오르면 나뭇가지 위 집들이 있어요.'},
    {id:'wharf',x:pier.x,z:pier.z,label:'거북 부두',
      note:read.turtle?.returning?'거북이가 당신을 부두로 데려다주고 있어요. “항해 계속하기”를 골라 다시 키를 잡으세요.':
        read.turtle?'거북이에게 부두로 돌아가 달라고 하세요. 얕은 물길을 되돌아가는 길을 알아요.':
        '돌다리를 지나 작업실과 좌판 사이 길로 바다까지 내려가세요. 부두로 걸어 나가면 오른쪽에 거북이 자리가 있어요.'},
    {id:'terrace',x:EXPANSE+30.5,z:-34.5,label:'위쪽 테라스',
      note:'폭포 서쪽 오르막길로 가세요. 우물은 긴 식탁으로 가는 길 바로 아래에 있어요.'},
    {id:'cape',x:exposureVisitor.x,z:exposureVisitor.z,label:'달곶',
      note:read.exposed?
        '긴 식탁을 따라 동쪽으로 걸으세요. 저녁 종 옆 길로 놋쇠 사진기를 지나 은빛 늑대까지 가세요.':
        '긴 식탁을 따라 동쪽으로 걸으세요. 저녁 종 옆 길에서 놋쇠 사진기로 흰 백합 쪽을 보세요.'},
    {id:'reading',x:EXPANSE+20.18,z:-36.74,label:'서쪽 언덕',
      note:'오르막 끝에서 서쪽으로 도세요. 모자이크 앞에서 북쪽 길은 독서실, 남쪽 길은 차 테라스로 이어져요.'},
    {id:'bank',x:bankTurn[0],z:bankTurn[1],label:'북쪽 기슭',
      note:'차 테라스 아래 바다 아몬드 나무를 지나세요. 집들의 나무 계단을 찾아보세요.'},
    {id:'fields',x:approachX,z:approachZ,label:'해살골 밭',
      note:'바람숲에서 모모의 길이 북쪽으로 휘는 곳, 오르막 갈림길로 가세요. 돌아치 아래로 걸어 말리는 마루로 가세요.'},
    {id:'bear',x:bear.x,z:bear.z,label:'Latchback',
      note:'해살골의 말리는 마루 옆에서 래치백을 찾으세요. 동그란 배 문에 놋쇠 자물쇠가 있어요.'}
  ]
}

export function direction(from:JournalReading,to:Spot){
  const dx=to.x-from.x,dz=to.z-from.z
  const distance=Math.round(Math.hypot(dx,dz)),angle=Math.atan2(dx,-dz)
  const octant=(a:number)=>(Math.round(a*8/TAU)%8+8)%8
  const compass=['N','NE','E','SE','S','SW','W','NW'][octant(angle)]
  const relative=['앞','오른쪽 앞','오른쪽','오른쪽 뒤','뒤','왼쪽 뒤','왼쪽','왼쪽 앞'][octant(angle+from.yaw)]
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
