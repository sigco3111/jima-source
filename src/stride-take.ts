/** A level swing from 396 pairs of foot-off and strike events. See THIRD_PARTY.md. */
export const strideCredit = {
  author: 'Lucas Schreff, Johanna Vielemeyer, Roy Müller and Lisa Tronicke',
  title: 'Dataset ramp walking, v1 (2025)',
  source: 'https://doi.org/10.6084/m9.figshare.29300888.v1',
  license: 'https://creativecommons.org/licenses/by/4.0/',
  changes: 'JIMA foot swing adapted from level trials. Aligned 3D ankle, toe and heel markers for 11 walkers, pooled and smoothed for planted boots.'
} as const

// Uniform cubic B-spline controls × 10,000 from fit.py. Three equal end
// controls bring velocity and acceleration to zero against each plant.
const travel = [0,0,0,330,1063,2069,3261,4579,5969,7354,8618,9580,10000,10000,10000]
const rise = [0,0,0,4453,5426,9891,10363,7114,3865,3924,5186,4292,0,0,0]

/** Sample one foot's airborne interval from 0 to 1. The controller owns
 * contact timing, stride length, clearance in metres and heel/toe roll. */
export function strideTake(flight:number) {
  if (!(flight>0)) return {progress:0, lift:0, credit:strideCredit}
  if (flight>=1) return {progress:1, lift:0, credit:strideCredit}
  const u=flight*(travel.length-3), i=Math.floor(u), t=u-i, s=1-t
  const a=s*s*s, b=4-3*t*t*(2-t), c=4-3*s*s*(2-s), d=t*t*t
  const sample=(k:number[]) => (a*k[i]+b*k[i+1]+c*k[i+2]+d*k[i+3])/60000
  return {progress:Math.min(1,sample(travel)), lift:sample(rise), credit:strideCredit}
}
