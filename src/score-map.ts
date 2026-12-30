import type {ScoreZone} from './first-light.ts'
import {wharf} from './turtle-route.ts'
import {EXPANSE} from './map.ts'
import {beaconSill} from './home-sites.ts'
import {turningCourt} from './caravan.ts'

// Listen from the walker, not a direction-dependent camera ray. Leaving a
// district takes a few more steps than entering it, even around a corner.
export function scoreZone(x:number,z:number,sailing:boolean,previous?:ScoreZone):ScoreZone{
  const pier=previous==='ocean'
  if(sailing||Math.abs(x-wharf.x)<wharf.half+(pier?1.4:.3)&&
    z>=wharf.start+(pier?-.65:1.35)&&z<=wharf.end+1)return 'ocean'
  const margin=previous==='houses'?2.6:0
  // The citrus saddle belongs to the residential terraces. Its far side
  // leads out to the market and the bell court. Keep the same music
  // from the upper path through both homes until the street balconies.
  const east=EXPANSE+beaconSill.x+4.1
  const ridge=-13.9+3.8*Math.max(0,Math.min(1,(x-65)/6))
  if(x>=23-margin&&x<=east+margin&&z<ridge+margin)
    return 'houses'
  if(x>=turningCourt.x-(previous==='village'?10:6))return 'village'
  return 'first-light'
}

// Briefly stepping into a side street shouldn't start a decode or reset
// a running fade. Count only active play time. Boarding is deliberate.
export class ScoreTravel {
  current?:ScoreZone
  private candidate?:ScoreZone
  private elapsed=0
  visit(x:number,z:number,sailing:boolean,dt:number,storm=false){
    const zone=storm?'storm':scoreZone(x,z,sailing,this.current)
    if(this.candidate!==zone){
      this.candidate=zone
      this.elapsed=0
    }
    this.elapsed+=dt
    if(!this.current||storm||this.current==='storm'||sailing||this.elapsed>=.85)this.current=zone
    return this.current
  }
}
