import {strideCredit} from './stride-take.ts'

export const walkBalanceCredit={
  ...strideCredit,
  changes:'JIMA fitted pelvis, shoulder and head motion from 264 level walking strides, aligned to heel strike and mirrored for alternating steps.'
} as const

// One stride starts at right heel strike. Odd harmonics change sign with
// the supporting side; the rise and forward surge repeat twice per stride.
// Coefficients in 0.1 mm or 0.0001 rad, fitted in the animation pipeline.
export function walkBalance(phase:number){
  const c=Math.cos(phase),s=Math.sin(phase),cc=c*c-s*s,ss=2*s*c
  const c3=cc*c-ss*s,s3=cc*s+ss*c,c4=cc*cc-ss*ss,s4=2*cc*ss
  return {
    side:(72*c-186*s+3*c3-s3)*.0001,
    rise:(-165*cc-105*ss-10*c4+3*s4)*.0001,
    forward:(-56*cc+133*ss-15*c4+10*s4)*.0001,
    hipRoll:(-139*c-324*s+243*c3-46*s3)*.0001,
    hipYaw:(571*c+501*s-7*c3-97*s3)*.0001,
    chestRoll:(210*c+181*s-34*c3-6*s3)*.0001,
    chestYaw:(-642*c+319*s+22*c3-57*s3)*.0001,
    headRoll:(100*c+115*s-15*c3-70*s3)*.0001,
    headYaw:(-354*c+120*s-9*c3+11*s3)*.0001
  }
}
