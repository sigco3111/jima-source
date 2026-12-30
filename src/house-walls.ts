import {doors} from './thresholds.ts'
import {wallDiscs} from './home-walk.ts'
import type {Boundaries} from './walk.ts'

export function houseWalls(bounds:Boundaries){
  const walls=wallDiscs()
  for(const door of doors)for(const {x,z,r} of walls){
    const [u,v]=door.global(x,z)
    bounds.block(u,v,r)
  }
}
