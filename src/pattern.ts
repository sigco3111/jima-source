import type * as T from 'three'
import type {Fit} from './people.ts'
import {smooth,clamp} from './math.ts'

const {min,abs,exp}=Math
const bell=(t:number)=>exp(-t*t)

/** Opaque colour on the adult rig, measured on the neutral body in metres.
 * The same field is used by the fitting room and texture exporters. No
 * displacement or garment triangles. Positive distances are inside. */
export function fittingCut(frame:number,x:number,y:number,z:number,level:number,arm:number):[number,number]{
  if(arm>=.78||y<.077||level<-.146)return [-.04,-.04]
  const broad=frame===1,front=smooth(-.014,.045,z)
  const back=smooth(.009,-.052,z)
  // Wrap around the rib cage, below the armhole. The upper edge slopes
  // away from the deltoid toward the side and the back is narrower.
  let band=-.04
  if(!broad&&y<.293){
    const lateral=smooth(.063,.121,x)
    const offset=frame===2?.009:0
    const upper=.157-.025*front+.019*lateral+.007*front*bell(x/.031)+offset+.04*arm
    const hem=.225+.009*front+.006*lateral+offset
    band=min(y-upper,hem-y,(.21-arm)*.153)
  }
  // A low curved waist with two distinct leg openings. Follow the front
  // of each hip upward, leaving a wider, lower curve across the seat.
  const waist=.062+.004*back-.015*front*bell(x/.098)
  const bridge=broad?.074:.096
  const line=-bridge+(bridge+.021)*smooth(.012,broad?.143:.154,x)
  const seat=-bridge-.004+(bridge+.022)*smooth(.049,broad?.158:.176,x)
  const leg=line+(seat-line)*back
  return [band,min(waist-level,level-leg,(.25-arm)*.16)]
}

/** Save two signed fields in the existing material atlas. Sampling them in
 * rest space keeps the ink on the same skin across poses and body edits. */
export function pattern(geo:T.BufferGeometry,body:Record<string,T.BufferAttribute>,use:number[],fit:Fit){
  const {atlas}=geo.attributes,frame=fit.name==='Isao'?1:fit.name==='Rin'?2:0
  const rise=(fit.head-fit.hip)/fit.scale
  for(let i=0;i<use.length;i++){
    const j=use[i],arm=clamp(-atlas.getX(i)-2)
    const x=abs(body.uv.getX(j)),y=body.uv.getY(j),z=body.position.getZ(j)/fit.scale
    const [wrap,brief]=fittingCut(frame,x,y,z,rise-y,arm)
    atlas.setY(i,clamp(.5+wrap/.08))
    atlas.setZ(i,clamp(.5+brief/.08))
  }
}
