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
  const turn=['Ahead','오른쪽 앞','Right','오른쪽 뒤','뒤','왼쪽 뒤','Left','왼쪽 앞'][sector(angle+from.yaw)]
  return {distance,compass,turn,angle}
}

export function visits(read:Reading):Visit[]{
  return [
    {id:'trail',...read.goal},
    {id:'bear',x:read.bear.x,z:read.bear.z,label:'Latchback',
      note:'곰 옆면의 걸쇠를 찾아. 소금 갈대 두 개를 가져가면 땋은 머리를 누를 수 있어.'},
    {id:'kiln',x:CINDERBACK.x,z:CINDERBACK.z,label:'Cinderback',
      note:'루마 큰길 북쪽의 가마 마당을 찾아. 놋쇠 쟁반이 길을 향해 있어.'},
    {id:'archive',...glassDoor,label:'유리 기록관',
      note:'루마 중심에서 북쪽 길로 높은 고개를 넘어 유리 눈금판까지 가.'},
    {id:'tree',x:178,z:35.5,label:'Crownleaf',
      note:'루마 남쪽 과수원 길로 가. 첫 잎을 깨우고 나선을 따라 줄기를 올라가.'},
    {id:'moth',x:EXPANSE+32.65,z:-46.45+1.613,label:'방추나방',
      note:'헤이븐 언덕 위에서 우물에서 북쪽으로 돌아. 섬유밭 사이 길이 베틀로 이어져.'},
    {id:'momo',x:read.momo.x,z:read.momo.z,label:'Momo',
      note:'등껍질 위 붉은 깃발을 찾아. 선실 계단은 반대쪽에 있어.'}
  ]
}

// The compass gives a bearing, not a safe shortcut across the bay.
export function wayfinding(from:Reading,to:Spot){
  if(Math.hypot(to.x-from.x,to.z-from.z)<5)return '대상을 바라보고 누르거나 E를 눌러.'
  if(from.x<63&&to.x>=75)return '모래길을 따라 동쪽으로 가면 헤이븐이야.'
  if(from.x<111&&to.x>120&&from.z> -22)return '헤이븐 시장 북쪽의 언덕길로 가.'
  if(from.x<161&&to.z>23&&to.x>157&&Math.abs(from.z+34.5)<8)return '과수원 갈림길에서 남쪽으로 돌아.'
  if(from.x<160&&to.x>=165&&Math.abs(from.z+34.5)<8)return '높은 길을 따라 동쪽으로 가면 루마야.'
  if(from.x>162&&to.x<110&&from.z<12&&from.z> -80)return '루마 큰길을 서쪽으로 가면 헤이븐이야.'
  return '가까이 간 다음 누르거나 E를 눌러.'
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
