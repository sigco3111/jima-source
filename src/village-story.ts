import {EXPANSE} from './map.ts'
import {shrine} from './plaza.ts'
import {smooth} from './math.ts'
import {at,V} from './shape.ts'
import {makeBoat,sailNote,watchLantern} from './village-story-boat.ts'
import type {Destination} from './trail-state.ts'
import type {Boundaries} from './walk.ts'
import type {Action,Update,World} from './world.ts'

// A late visitor at the fibre beds can see the mast above the leaves.
// Both stops use world coordinates. The model faces south across the lane.
const bells={x:EXPANSE+shrine.x,z:shrine.z}
export const keepsake={x:EXPANSE+40.25,z:-36.85}
const chart='꽃을 따라 다리를 건너 헤이븐으로 가. 종 세 개가 왼쪽에 있어. 모모 선실의 도표에 순서가 적혀 있어.'
const unlit='진주가 어두워. 아래 광장에서 종 세 개를 울려 밝혀.'
const socket='보랏빛 잎 왼쪽에 빈 놋쇠 홈이 있어. 안을 들여다봐.'
const trail='폭포 서쪽 길을 올라가. 나방과 저녁상 사이에 작은 배가 있어.'
const empty='잎 하나가 없다. 해살골의 말리는 창고 옆에서 래치백을 찾아.'
const carry='옥잎을 왼쪽 빈 놋쇠 홈에 끼워.'
const thread='잎 두 개를 돌려 놋쇠 실이 진주에서 등잔까지 이어지게 해.'
const memory='붉은 손자국 옆에 파란 실 두 코. 가장 작은 손 밑에 쪽지가 있다. “'+sailNote.join(' ')+'”'
const stops=[1,2] as const
const turn=.34,fit=.42,unfurl=.72

export function villageStory(w:World,bounds:Pick<Boundaries,'block'>,calm:()=>boolean,
    tell:(s:string)=>void,chimed:()=>boolean,gift?:{hasLeaf:()=>boolean,seek:()=>void,destination?:()=>Destination|undefined},reread?:()=>boolean){
  const {x,z}=keepsake
  const root=at(w.root,[x,w.ground(x,z),z])
  root.name='첫 배'
  const boat=makeBoat(root,!!gift)
  for(let i=-2;i<=2;i++)bounds.block(x+i*.335,z,.425)
  // The two lamps sit forward of the keel.
  for(const side of [-1,1])bounds.block(x+side*1.075,z+.09,.411)
  const leaves=boat.lenses.map((lens,i)=>({
    ...lens,slot:Number(stops[i]),start:-Infinity,lit:false
  }))
  const jade=leaves[0],seat=jade.pivot.position.clone()
  let now=0,opened=-Infinity,seated=-Infinity,installed=!gift,litSocket=false,unread=false
  const solved=()=>chimed()&&installed&&leaves.every(l=>l.slot===0)
  const revealed=()=>solved()&&now-opened>=turn+unfurl
  const turning=()=>chimed()&&installed&&now-seated>=fit&&!solved()
  // Every accepted input advances exactly one mechanical stop. Save
  // the stop, never the partial turn or the time left before opening.
  function pose(){
    const ready=chimed(),still=calm()
    // Changing the motion preference must not wind a leaf or sail back.
    if(still){
      for(const leaf of leaves)leaf.start=-Infinity
      seated=opened=-Infinity
    }
    const settled=(start:number)=>now-start>=turn
    const first=ready&&installed&&jade.slot===0&&settled(jade.start)
    const last=first&&leaves[1].slot===0&&settled(leaves[1].start)
    boat.illuminate()
    boat.pearl.visible=ready
    boat.bridge.visible=first
    boat.lantern.visible=last
    for(const [i,l] of leaves.entries()){
      l.pivot.rotation.z=(l.slot+(settled(l.start)?0:1-smooth(l.start,l.start+turn,now)))*Math.PI/2
      l.highlight.visible=l.lit&&turning()
      l.shine.visible=(i===0?first:last)
    }
    if(boat.socket){
      const fitting=installed&&now-seated<fit
      boat.socket.bowl.visible=!installed||now-seated<fit*.54
      jade.dial.visible=jade.gold.visible=installed
      jade.pivot.position.copy(seat)
      if(!installed)jade.highlight.visible=litSocket&&ready
      if(fitting){
        // Slide the keyed centre onto the pin, then seat the brass lip
        // with one small rebound. The keyed stop is unchanged.
        const t=(now-seated)/fit,lift=1-smooth(0,.76,t)
        jade.pivot.position.y-=.073*lift
        jade.pivot.position.z+=.227*lift+.012*Math.sin(Math.PI*smooth(.76,1,t))
        jade.pivot.rotation.z-=.225*lift
        jade.highlight.visible=true
      }
    }
    const open=opened===-Infinity?1:smooth(opened+turn,opened+turn+unfurl,now)
    boat.sail.visible=last&&open>0
    boat.sail.scale.y=.045+.955*open
    if(boat.sail.visible&&root.visible)boat.unroll()
    if(unread&&revealed()){
      unread=false
      tell(memory)
    }
  }
  const front=()=>w.camera.position.z>z+.43
  const install=(label:string,anchor:Action['anchor'],enabled:()=>boolean,use:()=>void,focus?:Action['focus'])=>{
    anchor.name=label
    const live=()=>front()&&enabled()
    w.addAction({label,anchor,radius:.32,reach:2.85,enabled:live,focus,use(){if(live())use()}})
  }
  for(const [i,l] of leaves.entries()){
    install(i?'보랏빛 잎 돌리기':'옥잎 돌리기',l.pivot,turning,()=>{
      if(!calm()&&now-l.start<turn)return
      l.slot=(l.slot+3)%4
      l.start=now
      if(solved()){opened=now;unread=true}
      w.sound(solved()?'chime':'hatch',l.pivot.getWorldPosition(V()))
      if(!solved())tell(leaves[0].slot===0?'실이 보랏빛 잎까지 빛난다.':
        leaves[1].slot===0?'보랏빛 잎이 등잔과 만난다. 반대쪽 끝을 진주까지 따라가 봐.':thread)
      pose()
    },lit=>{l.lit=lit})
  }
  install('돛 읽기',at(root,[0,1.96,.13]),revealed,()=>{if(!reread?.())tell(memory)})
  if(gift&&boat.socket){
    // The pearl sits opposite the lantern. Early visitors can learn why
    // the mechanism is still asleep without starting the cabinet quest.
    const pearl=at(root,[-watchLantern.x,watchLantern.y,watchLantern.z])
    install('어두운 진주 살펴보기',pearl,()=>!chimed(),()=>tell(unlit))
    const {anchor}=boat.socket
    const vacant=()=>chimed()&&!installed
    const focus=(lit:boolean)=>{litSocket=lit}
    install('홈 살펴보기',at(anchor),()=>vacant()&&!gift.hasLeaf(),()=>{
      gift.seek()
      tell(gift.destination?.()?.note??empty)
    },focus)
    install('옥잎 끼우기',at(anchor),()=>vacant()&&gift.hasLeaf(),()=>{
      installed=true
      seated=now
      litSocket=false
      w.sound('hatch',anchor.getWorldPosition(V()))
      tell('옥잎이 딸깍 소리를 내며 자리를 잡는다. '+thread)
      pose()
    },focus)
  }

  function goal():Destination{
    const eye=w.camera.position
    const here=(eye.x-x)**2+(eye.z-z)**2<5.5**2
    if(!chimed())return {...bells,label:'낙엽 사당',note:here&&gift?unlit:chart}
    if(solved())return {...keepsake,label:'밤 관측',note:revealed()?memory:'등잔이 밝혀졌다. 돛을 올려다봐.'}
    // Keep the lock, key or cabinet clue when someone returns early.
    // Until they inspect the socket there is no reason to know the bear.
    const pending=!installed&&gift?.destination?.()
    if(pending)return pending
    const note=!here?trail:installed?thread:gift?.hasLeaf()?carry:socket
    return {...keepsake,label:'첫 배',note}
  }
  function record(){
    const state={leaves:leaves.map(l=>l.slot)}
    return gift?{...state,installed}:state
  }
  function restore(data?:unknown){
    const saved=data as {leaves?:unknown,installed?:unknown}|undefined
    const raw=saved?.leaves
    const valid=chimed()&&Array.isArray(raw)&&raw.length===2&&stops.every((_,i)=>[0,1,2,3].includes(raw[i]))
    // Old saves have only the two stops. A moved dial proves this
    // visitor already had both pieces, even before Latchback's gift.
    installed=!gift||valid&&(saved?.installed===true||
      (saved?.installed===undefined&&stops.some((slot,i)=>raw[i]!==slot)))
    leaves.forEach((l,i)=>{
      l.slot=valid&&installed?raw[i]:stops[i]
      l.start=-Infinity
      l.lit=false
    })
    seated=opened=-Infinity
    unread=litSocket=false
    pose()
  }
  const tick:Update=(t,_dt,eye)=>{
    now=t
    root.visible=(eye.x-x)**2+(eye.z-z)**2<54**2
    if(root.visible)pose()
  }
  restore()
  return {tick,record,restore,goal,get installed(){return installed},get solved(){return solved()},get revealed(){return revealed()}}
}
