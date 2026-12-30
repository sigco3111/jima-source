import {EXPANSE,TRANSFORM,springGate,ground} from './map.ts'
import {clamp,mix} from './math.ts'

// In the same frame as the real piers. The bridge faces local +Z.
// A traveller can stand on the gallery directly above another traveller
// on the road. Foot height, never just x/z, selects the walking surface.
const angle=-1.64
export const hallFrame=TRANSFORM({x:EXPANSE+springGate[0],z:springGate[1],angle})
export const hallPlan={
  angle,deck:3.802,front:1.294,back:-3.592,west:-.018,east:-2.299,
  flight:-3.594,top:-.532,end:4.688,width:1.36,steps:20,turn:-1.282
}
const {deck,front,back,west,east,flight,top,end,width,steps,turn}=hallPlan
export const springLanding={x:EXPANSE+42.675,z:-2.78,y:.945+deck}
export const hallRun=(end-top)/steps
export const hallStart=()=>ground(...hallFrame.global(flight,end))
const {abs}=Math
export function hallTread(n:number){
  return mix(hallStart(),springLanding.y,clamp(n/steps))
}

function gallery(x:number,z:number){
  return z<springLanding.z&&abs(x-springLanding.x)<1.04
}
function nearby(x:number,z:number){
  return x>EXPANSE+35.6&&x<EXPANSE+45.4&&z> -3.54&&z<4.7&&!gallery(x,z)
}
function landing(u:number,v:number,x:number,z:number){
  // A straight joint on the north side meets the clock landing, which
  // uses the island axes. This side keeps the handrail through the turn.
  if(z<springLanding.z+.398&&abs(x-springLanding.x)<1.04)return abs(x-springLanding.x)<=.43
  if(u<flight-width*.5+.24||u> -2.52+.29||v<turn-.46||v>turn+.46)return false
  return true
}
function room(u:number,v:number){
  const a=abs(u)
  if(a>2.376||v>front-.307||v<back+.307)return false
  const door=abs(v-west)<.36||abs(v-east)<.36
  if(door&&a>.269)return false
  // The writing bench occupies the end bay between the two windows.
  if(v>east&&v<west&&u>1.421)return false
  // Allow the player to look over either balcony without walking into
  // the two flower troughs or the outer corner braces.
  if(v>.827||v<back+.461)return a<.711
  return true
}
function flightAt(u:number,v:number){
  return abs(u-flight)<=width*.5-.262&&v<=end&&v>=turn
}
const climb=(v:number)=>(end-v)/hallRun
function supported(x:number,z:number,foot:number,smooth:boolean){
  if(!nearby(x,z))return
  const [u,v]=hallFrame.local(x,z)
  if(foot>=springLanding.y-.232&&(landing(u,v,x,z)||room(u,v)))return springLanding.y
  if(!flightAt(u,v))return
  const n=climb(v),tread=hallTread(Math.floor(n)+1)
  if(tread-foot>.243)return
  return smooth?hallTread(n+.5):tread
}
export function springFloor(x:number,z:number,foot:number){
  return supported(x,z,foot,false)
}
export function springEye(x:number,z:number,foot:number){
  return supported(x,z,foot,true)
}
export function springAngle(x:number,z:number,foot:number){
  if(springFloor(x,z,foot)!==undefined)return angle
}
export function springOpen(x:number,z:number,foot:number):boolean|undefined{
  if(!nearby(x,z))return
  if(springFloor(x,z,foot)!==undefined)return true
  const [u,v]=hallFrame.local(x,z)
  if(abs(u-flight)<width*.5+.203&&v>turn-.998&&v<=end)return false
  // Keep an elevated player inside the balcony and landing. The player
  // below the span continues to use the original street collisions.
  if(foot>springLanding.y-1.31&&u> -4.52&&u<2.95&&v>back-.26&&v<end+.1)return false
}
