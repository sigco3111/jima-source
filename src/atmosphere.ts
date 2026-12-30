import {V} from './shape.ts'
import {clamp,smooth} from './math.ts'

export const skyPhase={value:0}
export const sun=V(-.64,.76,.42).normalize()
export const lightDirection=sun.clone()
const noon=sun.clone(), setting=V(-.61,.073,-.785).normalize()
const blueHour=V(-.52,-.18,-.815).normalize()
export const moon=V(-.159,.312,-1).normalize()
const noonLength=Math.hypot(noon.x,noon.z)/noon.y
const twilightLength=Math.tan(Math.PI*69.948/180)
let next=0
let current=0
export const hour=()=>({current,next})
export function wish(value?:number){ next=value??(next===1?0:1) }
export function daylight(dt:number,snap?:number){
  if(snap!==undefined)current=next=clamp(snap)
  current+=clamp(next-current,-dt/8.4,dt/8.4)
  const f=skyPhase.value=smooth(0,1,current)
  const day=smooth(0,.57,f),night=smooth(.55,.98,f)
  sun.copy(noon).lerp(setting,day).lerp(blueHour,night).normalize()
  // Interpolate the shadow length, not the height of the light.
  // This keeps moving cloud shadows continuous even through twilight.
  const d=(1-night)/Math.hypot(sun.x,sun.z)
  const m=night/Math.hypot(moon.x,moon.z)
  const x=d*sun.x+m*moon.x,z=d*sun.z+m*moon.z
  const slope=(noonLength+(twilightLength-noonLength)*day)/Math.hypot(x,z)
  lightDirection.set(x*slope,1,z*slope).normalize()
}

export const atmosphere=`
uniform float uHour;
float nightAmount(){return smoothstep(.55,.98,uHour);}
float sunsetAmount(){return smoothstep(.075,.543,uHour)*(1.-nightAmount());}
vec3 airColor(){
  vec3 horizon=mix(vec3(.255,.585,.958),vec3(.816,.397,.337),sunsetAmount());
  return mix(horizon,vec3(.058,.154,.311),nightAmount());
}`
