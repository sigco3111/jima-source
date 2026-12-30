import {swingCredit, swingScale} from './swing-take.ts'

/** Relative motion from six silent, side-on walks. See THIRD_PARTY.md. */
export const walkCredit = {
  author: 'Edward Guillen Pinto, Leonardo Ramirez Lopez, Carlos Ramos Linares',
  title: 'GaHu-Video: Parametrization system for human gait recognition, v2 (2020)',
  source: 'https://doi.org/10.17632/gprg4s73v4.2',
  license: 'https://creativecommons.org/licenses/by/4.0/',
  changes: 'JIMA tracked the near arm, registered the stride, averaged four performers and fitted a looping gesture.'
} as const

// fit.py outputs radians × 10,000 in DC, cos, sin, cos(2p), sin(2p) order.
export const walkDuration = 1.079
const upper = [-452,-933,106,40,-13]
const flex = [2569,-2091,260,318,-61]

type Point = { x:number, y:number, z:number }
const clamp = (x:number) => Math.max(0, Math.min(1, x))

/** Same stride clock as footSample. +Z is ahead, +Y is up.
 * Apply before resting, reaching and conversational gestures. */
export function walkTake(cycles:number, weight=1) {
  if (!(weight>0) || !Number.isFinite(cycles) || !Number.isFinite(weight)) return
  const w = clamp(weight), phase = (cycles % 1)*2*Math.PI
  const c = Math.cos(phase), s = Math.sin(phase), c2 = c*c-s*s, s2 = 2*s*c
  // The other side is half a stride later. Keep the even harmonics.
  const sample = (k:number[],side:number) =>
    (k[0]+(side>0?-1:1)*(k[1]*c+k[2]*s)+k[3]*c2+k[4]*s2)*.0001

  return {
    credit:walkCredit,
    swingCredit,
    // A side view with one occluded eye cannot support binocular aim.
    gazeWeight:0 as const,
    /** Return the fraction applied so the solver can also blend its reach softness. */
    arm(side:number, base:Point, target:Point, pole:Point, length:number, mask=1) {
      if (!(mask>0) || !Number.isFinite(mask) || !(length>0) ||
          !Number.isFinite(length) || (side!==-1 && side!==1)) return 0
      const mix = w*clamp(mask)
      // Preserve wardrobe clearance. Project the two bones onto the sagittal
      // plane after reserving reach for the character's lateral offset.
      const dx = target.x-base.x
      if (!(Math.abs(dx)<length)) return 0
      const bend = sample(flex,side), sign = side>0?-1:1
      const reach = Math.sqrt(length*length-dx*dx)*swingScale(bend,sign*c,sign*s,c2,s2)
      const a = sample(upper,side), b = a+bend
      const y = base.y-reach*(.531*Math.cos(a)+.469*Math.cos(b))
      const z = base.z+reach*(.531*Math.sin(a)+.469*Math.sin(b))
      target.y += mix*(y-target.y)
      target.z += mix*(z-target.z)
      // Keep the elbow slightly outside the wrist through the backswing.
      pole.x += mix*(side*.32-pole.x)
      pole.y += mix*(-.1-pole.y)
      pole.z += mix*(-1-pole.z)
      return mix
    }
  }
}
