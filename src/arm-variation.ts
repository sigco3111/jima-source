import {armVariants} from './ardy-variants.ts'
import type {ArmAction} from './arm-cycle.ts'
import type {MotionBlend} from './motion-intent-blend.ts'

// The lead arm is stored in the same canonical frame as the default
// cut. Gait has two distinct arm tracks, both tied to the foot clock.
type Cut={actor:string,emotion:string,hands:string,side:number,bytes:Int8Array}
const byAction:Partial<Record<ArmAction,Cut[]>>={}
for(const [actor,action,emotion,hands,side,data] of armVariants){
  const bytes=Int8Array.from(atob(data),letter=>letter.charCodeAt(0))
  const cuts=byAction[action]??=[]
  cuts.push({actor,emotion,hands,side,bytes})
}

export function armVariation(i:MotionBlend,side:number){
  if(i.protected||i.action!=='walk'&&side!==i.lead)return
  const cuts=byAction[i.action]
  if(!cuts)return
  for(const cut of cuts){
    if(cut.side===side&&cut.actor===i.actor&&cut.emotion===i.emotion&&cut.hands===i.hands)return cut.bytes
  }
}
