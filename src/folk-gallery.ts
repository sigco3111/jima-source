import type {Update,World} from './world.ts'
import type {Boundaries} from './walk.ts'
import {at} from './shape.ts'
import {bankExposure,folkSites} from './folk-sites.ts'
import {clearFolkRooms} from './folk-floor.ts'
import {folkInteriors} from './folk-interiors.ts'
import {folkHouse} from './folk-house.ts'
import {folkBridges} from './folk-bridges.ts'
import {folkDeck} from './folk-deck.ts'

/** World placement, glazing, joinery and furniture share the same six
 * frames. Register only on the full island, not miniature planning scenes. */
export function folkGallery(w:World,bounds:Boundaries):Update{
  clearFolkRooms()
  const interiors=folkInteriors(w)
  const houses=folkSites.map((p,i)=>{
    const root=at(w.root,[p.x,p.y,p.z],p.angle)
    root.name='North bank '+i
    return {p,wide:i<4,c:Math.cos(p.angle),s:Math.sin(p.angle),walls:folkHouse(root,i),deck:folkDeck(root,i)}
  })
  const bridges=folkBridges(w.root)
  bounds.enableFolk()
  return (time,dt,eye)=>{
    interiors(time,dt,eye)
    const exposure=bankExposure(eye.x,eye.z)
    bridges(eye.x,eye.z,exposure)
    for(const h of houses){
      const dx=eye.x-h.p.x,dz=eye.z-h.p.z,distance=Math.max(0,Math.hypot(dx,dz)-(h.wide?5:3.65))
      h.walls(distance,exposure)
      h.deck(distance,dt,dx*h.c-dz*h.s,eye.y-h.p.y,dx*h.s+dz*h.c,exposure)
    }
  }
}
