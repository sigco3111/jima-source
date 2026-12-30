import {clamp} from './math.ts'

type Point={x:number,z:number}

/** The horizon folds at a circle, not at four edges. Every straight chord
 * that starts on Jima therefore reaches Jima again, including oblique ones.
 * Preserve the along-shore offset, heading, and the remainder of this step. */
export const outerSea=300
const outer2=outerSea**2

export function crossHorizon(start:Point,end:Point){
  if(end.x*end.x+end.z*end.z<=outer2)return
  const dx=end.x-start.x,dz=end.z-start.z
  const distance=Math.hypot(dx,dz)
  if(distance<1e-10)return
  const ux=dx/distance,uz=dz/distance
  // Signed normal offset of the chord. At a grazing crossing (a last
  // second helm turn) keep a small lead so there is no zero-length wrap.
  const offset=clamp(start.z*ux-start.x*uz,-outerSea,outerSea)
  const half=Math.sqrt(Math.max(0,outer2-offset*offset))
  const advance=start.x*ux+start.z*uz+distance-half
  const along=-Math.max(half,2)+Math.max(0,advance)
  const lateral=half>=2?offset:Math.sign(offset)*Math.sqrt(outer2-4)
  return {x:along*ux-lateral*uz,z:along*uz+lateral*ux}
}
