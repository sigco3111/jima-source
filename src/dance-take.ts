/** One improvised weight transfer and return. See THIRD_PARTY.md. */
export const danceCredit = {
  author:'Benedikte Wallace, Kristian Nymoen, Charles P. Martin and Jim Tørresen',
  title:'DeepDance: Motion capture data of improvised dance (2019), version 2.0',
  source:'https://doi.org/10.5281/zenodo.7950401',
  license:'https://creativecommons.org/licenses/by/4.0/',
  changes:'JIMA fitted one cycle of hip, trunk and wrist motion, scaled the reach for each costume and adapted the steps to planted boots.'
} as const

// 540 optical samples at 240 Hz. The coefficients are signed thousandths
// of each fitted half-range. Each hand keeps its own lift and release.
export const dancePeriod=540/240
const side = [21,-267,940,38,-22,13,-17]
const drop = [75,-99,16,-889,-219,-66,-3]
const lean = [58,-47,889,57,10,68,-94]
const liftL = [41,-174,967,-16,122,16,25]
const spanL = [150,-174,-259,756,185,252,98]
const liftR = [39,301,-892,18,63,7,79]
const spanR = [142,-28,380,720,314,-97,-22]

/** Phase in radians. Positive local X is the performer's left. */
export function danceTake(phase:number,style:number){
  const c=Math.cos(phase),s=Math.sin(phase),cc=c*c-s*s,ss=2*c*s
  const c3=cc*c-ss*s,s3=ss*c+cc*s
  const read=(v:number[])=>(v[0]+v[1]*c+v[2]*s+v[3]*cc+v[4]*ss+v[5]*c3+v[6]*s3)*.001
  const pilot=style===7,keeper=style===6,weaver=style===8
  return {
    rock:read(side),drop:read(drop),lean:read(lean),credit:danceCredit,
    // Shoulder-relative targets in arm lengths. Round the reach forward
    // as each arm folds, keeping the elbow outside its sleeve.
    arm(sign:number){
      const spread=read(sign>0?spanL:spanR),up=read(sign>0?liftL:liftR)
      const x=(pilot?.44:keeper?.441:weaver?.53:.49)+.165*spread
      const y=(pilot?-.025:keeper?.116:.153)+(pilot?.459:weaver?.57:.531)*up
      const z=(keeper?.49:.44)-.091*spread
      return [x,y,z] as const
    }
  }
}
