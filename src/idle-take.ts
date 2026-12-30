/** Neutral_ID from the original XSens BVH. See THIRD_PARTY.md. */
export const idleCredit = {
  title: 'The 100STYLE Dataset – Neutral_ID',
  author: 'Ian Mason, Sebastian Starke and Taku Komura',
  source: 'https://zenodo.org/records/8127870',
  project: 'https://www.ianxmason.com/100style/',
  license: 'https://creativecommons.org/licenses/by/4.0/',
  changes: 'JIMA measured pelvis and torso motion, centered and smoothed the cues, fitted an eight-second loop and adapted its sway to each stance.'
} as const

// One row per quarter second. Periodic cubic B-spline coefficients, not
// poses. Eight independent channels keep the lag between hips and chest.
const controls = new Int8Array([
  -9,-21,-25,-30,-4,39,-44,22,
  -7,-35,-36,-33,-29,45,-63,39,
  5,-22,-34,-42,33,-6,-55,36,
  17,-2,-4,-1,87,-47,-16,24,
  28,3,7,17,19,-2,6,14,
  41,8,22,-6,44,34,-26,33,
  37,-1,17,7,45,59,-27,54,
  31,-5,38,-19,16,82,-60,66,
  26,4,32,-12,10,90,-68,71,
  20,33,-7,4,10,61,-36,79,
  10,50,-17,9,4,-2,34,60,
  4,39,-7,47,40,-39,46,44,
  -9,31,2,37,35,-70,56,-7,
  -16,21,17,47,1,-78,52,-6,
  -14,14,23,35,-29,-82,37,-5,
  -13,-1,19,25,17,-47,57,-41,
  -16,-13,7,17,-33,3,59,-70,
  -12,-17,1,10,-63,24,30,-67,
  -8,-27,-2,13,-47,54,10,-59,
  -9,-19,-4,8,-64,64,-4,-62,
  -2,-21,0,3,-46,75,-32,-42,
  5,-14,-1,-10,-20,50,-26,1,
  2,-6,-4,-20,30,12,7,8,
  -6,-1,-1,-4,44,-26,12,5,
  -17,8,-5,3,0,-62,12,-16,
  -19,0,6,-6,11,-61,15,-30,
  -15,-1,8,-22,9,-61,12,-29,
  -12,1,13,-4,-30,-64,9,-25,
  -10,3,-5,-13,-20,-47,12,-40,
  -13,9,-26,-16,-35,-30,17,-49,
  -11,-3,-20,-17,-29,1,-5,-17,
  -9,-16,-17,-26,-6,30,-23,11,
])

/** Offsets in metres and radians. +X is the character's left, +Z forward.
 * Sample absolute time so a scrub, an IK probe and an onscreen frame agree. */
export function idleTake(seconds:number) {
  const time=Number.isFinite(seconds)?seconds%8:0
  const x=4*(time<0?time+8:time),k=Math.floor(x),u=x-k,v=1-u
  const a=v*v*v,b=4-6*u*u+3*u*u*u,c=4-6*v*v+3*v*v*v,d=u*u*u
  const l=((k+31)&31)*8,m=(k&31)*8,n=((k+1)&31)*8,r=((k+2)&31)*8
  const read=(i:number)=>(a*controls[l+i]+b*controls[m+i]+c*controls[n+i]+d*controls[r+i])/6
  return {
    side:read(0)*.0001,forward:read(1)*.0001,
    pelvisPitch:read(2)*.0002,pelvisYaw:read(3)*.0002,pelvisRoll:read(4)*.000025,
    pitch:read(5)*.0004,turn:read(6)*.0002,lean:read(7)*.0001,
    credit:idleCredit
  }
}
