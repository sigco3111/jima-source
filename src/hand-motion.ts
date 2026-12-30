import {clamp,mix,smooth} from './math.ts'

// Signed phase offsets for the relaxed fingers. Use the derivative of
// the breathing curve so a seek or a skipped frame needs no history.
const lead=[.093,.031,-.037,-.118]
export function fingerCurl(curl:number,index:number,digits:readonly number[]|undefined,weight:number,travel=0){
  if(travel&&index<4)curl+=lead[index]*travel
  if(!digits||index>=4||weight<=0)return curl
  return clamp(curl+weight*(digits[index]??0))
}

// The wrist and idle are already eased. Keep a little more of the
// measured fold at high lift without sharpening the middle of the blend.
export function replyHand(weight:number){
  const t=clamp(weight)
  return t*(1.625-.625*t)
}

// Both steering inputs ramp in from rest. Start releasing immediately,
// then reach zero with a flat tangent before the helm owns the hand.
export function handRelease(helm:number){
  const free=clamp(1-helm/.26)
  return free*free*(1.5-.5*free)
}
// The thumb remains an authored counterpose. Follow the whole hand's
// spread and closure without trying to resolve a hidden thumb joint.
export const thumbCounterpose=(curl:number,fan:number)=>.66*(.42-curl)+.58*(fan-.33)
// Keep the middle pair together in silhouette. Fan is measured as a
// group. The individual spacing and the curve of the open hand are
// authored on the rig, fading as the measured closure takes over.
const fanBias=[-.069,-.006,-.046,.008]
const cupBias=[.013,.037,.093,.177]
export function replySpread(rest:number,index:number,weight:number,fan:number,curl:number){
  if(!weight)return rest
  return mix(rest,fanBias[index]*(.56+.86*fan)*(1-.53*curl),weight)
}
export function replyCup(index:number,weight:number,curl:number){
  return weight?weight*cupBias[index]*smooth(.46,.09,curl):0
}
export function replyArc(rest:number,curl:number,joint:number,weight:number,fan:number){
  if(!weight)return rest
  // Rig limits and joint ratios are authored. Keep a common response
  // across digits so the observed release order survives the retarget.
  // As the last spread narrows the fingers also fold at their roots.
  // A small response keeps the base of the little finger clear of the palm.
  const target=joint===0?1.05*curl+.23*smooth(.35,.15,fan):
    joint===1?Math.max(0,2.2*curl-.06):.56*curl
  return mix(rest,target,weight)
}

export type HandFlex=(curl:number,fan:number,point:number,pinch:number,
  display?:number,digits?:readonly number[],weight?:number,travel?:number)=>void
