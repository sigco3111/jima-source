export const TAU = Math.PI*2
export const clamp = (a:number,l=0,h=1)=>Math.max(l,Math.min(h,a))
export const mix = (a:number,b:number,t:number)=>a+(b-a)*t
export function smooth(a:number,b:number,x:number) {
  const t = clamp((x-a)/(b-a))
  return t*t*(3-2*t)
}
export function random(seed=42){
  return ()=>{
    seed=(Math.imul(seed,1664525)+1013904223)>>>0
    return seed/4294967296
  }
}
function hash(i:number,j:number) {
  let n=(Math.imul(i,187621063)+Math.imul(j,85715339))|0
  n=Math.imul(n^(n>>>15),0x45d9f3b)
  return ((n^(n>>>16))>>>0)/2147483648-1
}
export function noise(x:number,z:number) {
  const i=Math.floor(x),j=Math.floor(z), tx=x-i,tz=z-j
  const u=tx*tx*(3-2*tx), v=tz*tz*(3-2*tz)
  return mix(mix(hash(i,j),hash(i+1,j),u), mix(hash(i,j+1),hash(i+1,j+1),u),v)
}
export function softMax(a:number,b:number,k:number) {
  const h=clamp(.5+.5*(b-a)/k)
  return mix(a,b,h)+k*h*(1-h)
}
export function sample(keys:number[],t:number){
  const f=clamp(t)*(keys.length-1),i=Math.floor(f)
  return mix(keys[i],keys[i+1]??keys[i],f-i)
}
