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
const chart='A turtle is carved beside the lock. “Sail straight out from Haven wharf at night. Where the gold lights dance, she’ll find my key.”'
const carry='Find Latchback by the drying shelter in Sunfold. The acorn key fits the lock on his belly.'
const unlock='The key turns with a soft click. Reach inside and take the jade leaf from its hook.'
const reopen='The door swings open. The jade leaf is still on its hook, just within reach.'
const keyFound='She found the acorn key! Return to the wharf, then take it to Latchback in Sunfold.'
export type KeyTrail=ReturnType<typeof keyTrail>

// Only story interactions advance the chain. Seeing the lights, opening
// the map or crossing the dive site on an earlier voyage do not count.
export function keyTrail(tell:(text:string)=>void,chimed:()=>boolean=()=>false){
  let phase:Phase='unknown'
  const nightComing=()=>goldAwake(hour().next)
  const nightClue=()=>nightComing()?'The sky is turning. Wait for nightfall.':chimed()?
    'Look for a way to call the moon by the brass camera on Moon Cape.':
    'Ring the three bells in order at Windfall shrine to call the moon.'
  function shoalHint(){
    if(phase==='charted'&&!goldAwake())
      tell(nightComing()?'Hold here until nightfall. Watch for the gold insects.':
        'The gold insects fly only at night. Return to the wharf. '+nightClue())
    else if((phase==='unknown'||phase==='seeking')&&goldAwake())
      tell('The turtle watches the gold insects. Look for her carving on Latchback’s lock in Sunfold.')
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
        tell('A fine brass thread runs through the jade leaf. An old map shows it fitted to the little boat on the terrace.')
      }else tell(reopen)
    }else if(phase==='leaf')tell('A pencil line runs from the little boat to the pool on Shell Beach. Someone drew a storm over the lilies.')
    else discover()
  }
  function destination():Destination|undefined{
    if(phase==='charted')return {...keyWater,label:'The golden shoal',
      note:goldAwake()?
        'Board the turtle at Haven wharf. Sail straight out to the gold insects. She’ll dive for the acorn key.':
        nightClue()+' Sail straight out from Haven wharf on the turtle. Look for gold insects.'}
    if(phase==='seeking'||phase==='key'||phase==='unlocked')return {
      x:sunfoldBear.x,z:sunfoldBear.z,label:'Latchback',
      note:phase==='key'?carry:phase==='unlocked'?'The cabinet is unlocked. Open the door if it’s closed, then reach inside and take the jade leaf.':
        'Look for the great wooden bear beside the drying shelter in Sunfold. Examine the lock on his belly.'}
  }
  function restore(raw:unknown,installed=false){
    phase=installed?'leaf':phases.find(item=>item===raw)??'unknown'
  }
  return {seek,discover,recover,latch,shoalHint,destination,restore,record:()=>phase,
    locked:()=>phase==='unknown'||phase==='seeking'||phase==='charted',
    hasKey:()=>phase==='key',showLeaf:()=>phase!=='leaf',hasLeaf:()=>phase==='leaf',
    get charted(){return phase==='charted'}}
}
