import {EXPANSE,ground,TRANSFORM} from './map.ts'
import {homeSites} from './home-sites.ts'
import {smooth} from './math.ts'

// Street-facing centre of each opening, in Haven metres. The shell is
// built about its own origin, with the front wall at local Z = 4.4.
export const deckLevel=.98
export const doors=homeSites.map(({name,x,z,angle})=>{
  const doorX=EXPANSE+x,doorZ=z
  const c=Math.cos(angle),s=Math.sin(angle)
  const frame=TRANSFORM({x:doorX-4.4*s,z:doorZ-4.4*c,angle})
  return {name,x:doorX+1.4*s,z:doorZ+1.4*c,yaw:angle,doorX,doorZ,angle,...frame}
})

export function porchFloor(x:number,z:number){
  for(const door of doors){
    if(Math.abs(x-door.doorX)>4.5||Math.abs(z-door.doorZ)>9.6)continue
    const [u,v]=door.local(x,z)
    if(Math.abs(u)>3.97||v< -4.74||v>5.24)continue
    if(v<=4.4)return deckLevel
    const k=smooth(4.4,5.24,v)
    return deckLevel+k*(ground(x,z)-deckLevel)
  }
  return ground(x,z)
}
