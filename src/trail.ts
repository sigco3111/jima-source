import {sunfoldView} from './fields-plan.ts'
import {EXPANSE,POOL} from './map.ts'
import {wolfVisitor} from './moon-glade.ts'
import {exposureVisitor} from './double-exposure.ts'
import {watchVisitor} from './watch-glass.ts'
import {keeperView} from './plaza.ts'
import type {Art} from './paint.ts'
import {glaze} from './paint.ts'
import {crownMarket,marketClear} from './crown-market.ts'
import {luma} from './luma.ts'
import {lumaClear,resetLumaScreens} from './luma-plan.ts'
import {windGardens} from './wind-gardens.ts'
import {cityLife} from './city-life.ts'
import {trailState,type TrailOptions} from './trail-state.ts'
export type {Destination} from './trail-state.ts'

// Save-isolated walking starts for playtests. All use the same simulation,
// terrain and actors as a normal arrival and never change the main journal.
export const visits:Record<string,[number,number,number,number]>={
  wolf:[wolfVisitor.x,wolfVisitor.z,wolfVisitor.yaw,wolfVisitor.pitch],
  exposure:[exposureVisitor.x,exposureVisitor.z,exposureVisitor.yaw,exposureVisitor.pitch],
  lastlight:[watchVisitor.x,watchVisitor.z,watchVisitor.yaw,watchVisitor.pitch],
  storm:[POOL.x,POOL.z,-.066,.076],
  springhall:[89,-.76,-1.82,.33],
  bellwalk:[77.88,-40.65,1.991,-.118],
  highpath:[85.91,-23.84,2.26,.082],
  loft:[43.5,-20.25,-.094,-.089],
  neighbors:[64.58,-31.92,1.12,.174],
  reedlings:[89.32,13.43,-1.22,-.115],
  northbank:[35,-31.43,Math.PI,-.03],
  wharf:[89.7,6.44,Math.PI,-.137],
  kinu:[89.54,10.89,1.352,-.137],
  village:[71.05,2.15,-Math.PI/2,.09],
  keepsake:[96.25,-34,0,-.025],
  veranda:[71.16,-26.492,-2.734,-.314],
  heights:[76.18,-36.74,-.09,.344],
  fields:sunfoldView,
  bear:sunfoldView,
  turtle:[89.88,24.6,2.38,-.305],
  shoal:[89.88,24.6,2.38,-.305],
  talk:[EXPANSE+keeperView.x,keeperView.z,-.6465,-.15],
  signal:[EXPANSE+keeperView.x,keeperView.z,-.6465,-.15],
  trail:[130.44,-33.166,-2.92,-.314],
  luma:[156,-34.5,-Math.PI/2,.015],
  tea:[181.95,-35.68,-.35,-.168],
  market:[225.55,-31.42,-2.84,-.17],
  kiln:[208.23,-45.91,-.24,-.2],
  archive:[220,-123.58,0,.006],
  orchard:[158,-2.3,-3.08,-.14],
  salt:[351.16,-50.4,-1.36,-.29],
  marsh:[255.3,81.8,-1.62,-.23],
  moth:[87.2,-41.26,-.24,.105],
  crownleaf:[178.18,31.24,-2.883,-.28]
}

type Life=Parameters<typeof cityLife>
interface Options extends TrailOptions{
  art:Art
  small:boolean
  voices:Life[2]
  cast:Life[5]
  wardrobe?:Life[6]
  warm?:Life[4]
}
export function islandTrail(options:Options){
  const {w,bounds,art,small,voices,cast,calm,tell,ticks}=options
  const gardens=windGardens(w,small,calm,art.crown)
  bounds.extend(gardens.clear)
  bounds.extend(lumaClear)
  ticks.push(gardens.tick,luma(w,calm,tell,art))
  // Glaze the whole scene together on the first build. A very late guest
  // entering an existing stage can prepare just its own geometry.
  const life=cityLife(w,bounds,voices,calm,group=>{
    glaze(group,art)
    options.warm?.(group)
  },cast,options.wardrobe)
  ticks.push(life.tick)
  const route=trailState(options)
  bounds.extend(marketClear)
  ticks.push(crownMarket(w,route.bag,calm,tell))
  function record(){
    return {...route.record(),city:life.record()}
  }
  function restore(raw?:unknown){
    resetLumaScreens()
    route.restore(raw)
    life.restore((raw as {city?:unknown}|undefined)?.city)
  }
  return {...route,life,grass:gardens.grass,record,restore,get met(){return route.met}}
}

export type IslandTrail=ReturnType<typeof islandTrail>
