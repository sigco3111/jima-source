import type {Destination} from './trail-state.ts'
import {sunfoldBear} from './fields-plan.ts'
import {hour} from './atmosphere.ts'

// Aligned with the channel out of Haven. One uninterrupted heading from
// the end of the pier takes the player into the gold school.
export const keyWater={x:113.22,z:130} as const
export const nearKey=(p:{x:number,z:number})=>(p.x-keyWater.x)**2+(p.z-keyWater.z)**2<=8.7**2
// Match moonlight on the glass. Insects and turtle read the actual
// sky, even partway through a change.
export const goldAwake=(time=hour().current)=>time>=.82

const phases=['unknown','seeking','charted','key','unlocked','leaf'] as const
type Phase=(typeof phases)[number]
const chart='자물쇠 옆에 거북이가 새겨져 있다. “밤에 헤이븐 부두에서 똑바로 나가라. 금빛 불이 춤추는 곳에서 그녀가 내 열쇠를 찾을 것이다.”'
const carry='해살골의 말리는 창고 옆에서 래치백을 찾아. 도토리 열쇠가 배의 자물쇠에 맞는다.'
const unlock='열쇠가 부드러운 소리로 돌아간다. 안으로 손을 넣어 고리에 걸린 옥잎을 꺼내라.'
const reopen='문이 열린다. 옥잎이 아직 고리에 걸려 있고, 손이 닿는다.'
const keyFound='도토리 열쇠를 찾았다! 부두로 돌아간 다음 해살골의 래치백에게 가져가라.'
export type KeyTrail=ReturnType<typeof keyTrail>

// Only story interactions advance the chain. Seeing the lights, opening
// the map or crossing the dive site on an earlier voyage do not count.
export function keyTrail(tell:(text:string)=>void,chimed:()=>boolean=()=>false){
  let phase:Phase='unknown'
  const nightComing=()=>goldAwake(hour().next)
  const nightClue=()=>nightComing()?'하늘이 바뀌고 있다. 밤이 오기를 기다려라.':chimed()?
    '달곶의 놋쇠 사진기 옆에서 달을 부를 방법을 찾아라.':
    '낙엽 사당에서 종 세 개를 차례로 울려 달을 불러라.'
  function shoalHint(){
    if(phase==='charted'&&!goldAwake())
      tell(nightComing()?'밤이 올 때까지 여기서 기다려라. 금빛 벌레를 살펴라.':
        '금빛 벌레는 밤에만 난다. 부두로 돌아가라. '+nightClue())
    else if((phase==='unknown'||phase==='seeking')&&goldAwake())
      tell('거북이가 금빛 벌레를 본다. 해살골 래치백의 자물쇠에 새겨진 거북이를 찾아라.')
  }
  function seek(){if(phase==='unknown')phase='seeking'}
  function discover(){
    if(phase==='unknown'||phase==='seeking')phase='charted'
    if(phase==='charted')tell(goldAwake()?chart:chart+' '+nightClue())
  }
  function recover(){
    if(phase!=='charted')return false
    phase='key'
    tell(keyFound)
    return true
  }
  function latch(lookingInside:boolean){
    if(phase==='key'){
      phase='unlocked'
      tell(unlock)
    }else if(phase==='unlocked'){
      if(lookingInside){
        phase='leaf'
        tell('옥잎을 놋쇠 실이 지나간다. 오래된 지도에는 그 잎이 테라스 위 작은 배에 맞춰져 있다.')
      }else tell(reopen)
    }else if(phase==='leaf')tell('연필 선이 작은 배에서 조개 해변의 물웅덩이까지 이어진다. 누군가 백합 위에 폭풍을 그려 두었다.')
    else discover()
  }
  function destination():Destination|undefined{
    if(phase==='charted')return {...keyWater,label:'금빛 떼',
      note:goldAwake()?
        '헤이븐 부두에서 거북이에 올라라. 금빛 벌레 쪽으로 똑바로 나가면 거북이가 도토리 열쇠를 찾아 잠수한다.':
        nightClue()+' 헤이븐 부두에서 거북이를 타고 똑바로 나가라. 금빛 벌레를 찾아라.'}
    if(phase==='seeking'||phase==='key'||phase==='unlocked')return {
      x:sunfoldBear.x,z:sunfoldBear.z,label:'Latchback',
      note:phase==='key'?carry:phase==='unlocked'?'장이 열려 있다. 문이 닫혀 있으면 열고, 안으로 손을 넣어 옥잎을 꺼내라.':
        '해살골의 말리는 창고 옆 큰 나무 곰을 찾아라. 배에 있는 자물쇠를 살펴라.'}
  }
  function restore(raw:unknown,installed=false){
    phase=installed?'leaf':phases.find(item=>item===raw)??'unknown'
  }
  return {seek,discover,recover,latch,shoalHint,destination,restore,record:()=>phase,
    locked:()=>phase==='unknown'||phase==='seeking'||phase==='charted',
    hasKey:()=>phase==='key',showLeaf:()=>phase!=='leaf',hasLeaf:()=>phase==='leaf',
    get charted(){return phase==='charted'}}
}
