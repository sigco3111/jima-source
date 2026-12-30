import type {ArmAction} from './arm-cycle.ts'
import type {MotionCue} from './motion-intent.ts'

export type MotionBlend={
  actor:MotionCue['actor'],emotion:MotionCue['emotion'],
  action:ArmAction,weights:Record<ArmAction,number>,hands:'free'|'left'|'right'|'both',
  lead:1|-1,strength:number,rate:number,offset:number,reachPhase:number,protected:boolean,guided:boolean
}

export const reserved=(i:MotionBlend,s:number)=>i.hands==='both'||i.hands===(s<0?'right':'left')

// Isao and Kei reach with the left hand but answer with the right. Each
// gesture keeps its own side through the overlap, including a short pause
// before the controller has committed to the next task.
export const leadSide=(i:Pick<MotionBlend,'actor'|'hands'>,action:ArmAction):1|-1=>
  i.hands==='right'||i.hands==='free'&&(i.actor==='Isao'||i.actor==='Kei')&&action==='reach'?1:-1
// The director can specify a lead independently of the actor in a study.
export const gestureSide=(i:MotionBlend,action:ArmAction)=>i.guided?leadSide(i,action):i.lead

// All amounts are shares of a *free* arm. Preserve guide contacts and
// the actor's full gait. A named hand reservation takes effect even in
// the middle of a blend and never interpolates through an occupied palm.
export function armShare(i:MotionBlend,s:number,name:ArmAction,base:number,walk:number,work:number,wave:number){
  if(reserved(i,s)||i.protected)return 0
  if(name==='walk'||walk>=1)return base
  const activity=i.weights
  const lead=s===gestureSide(i,name)
  // The game knows exactly when the palm turns forward and when the
  // fingertip arrives. Do not anticipate either end of these curves.
  if(name==='wave'&&(i.guided||wave>0))return base*i.strength
  if(name==='reach'&&(i.guided||work>0))return base*i.strength
  const soft=1-Math.min(1,Math.max(work/.62,wave/.39,walk))
  if(i.guided){
    // Let the work pose carry the elbow during a handover. Replacing it
    // on the first frame of speech can flip an extended forearm.
    const social=activity.idle+activity.talk
    const support=1+(activity.wave+activity.reach)*(i.strength-1)
    const goal=name==='idle'?.79*(lead?activity.idle:social):lead?.84*activity.talk:0
    return base*support*(1-soft*social)+goal*i.strength*soft
  }
  const live=soft*(1-activity.walk)
  let goal=0
  if(name==='idle')goal=lead?.79*activity.idle:.79*(1-activity.walk)
  if(lead){
    if(name==='talk')goal=.84*activity.talk
    if(name==='wave')goal=.86*activity.wave
    if(name==='reach')goal=.65*activity.reach
  }
  return base*(1-live)+goal*i.strength*live
}
