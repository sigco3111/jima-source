/** Eleven walkers on level ground. See THIRD_PARTY.md. */
export const swingCredit = {
  author: 'Lucas Schreff, Johanna Vielemeyer, Roy Müller and Lisa Tronicke',
  title: 'Dataset ramp walking, v1 (2025)',
  source: 'https://doi.org/10.6084/m9.figshare.29300888.v1',
  license: 'https://creativecommons.org/licenses/by/4.0/',
  changes: 'JIMA projected arm markers, aligned them to heel strikes and fitted a correction to the free elbow.'
} as const

// Radians × 10,000 in the same basis as walkTake. The correction shifts
// the bend toward the measured lag while retaining the original wrist arc.
const correction = [855,757,-322,18,31]

/** Signed first harmonics refer to the same-side heel strike. Changing
 * the chord length of the arm keeps wrist pitch and lateral reach intact. */
export function swingScale(flex:number, cos:number, sin:number, cos2:number, sin2:number) {
  const k=correction
  const bend=flex+.0001*(k[0]+k[1]*cos+k[2]*sin+k[3]*cos2+k[4]*sin2)
  const ratio=2*.531*.469
  return Math.sqrt((1-ratio*(1-Math.cos(bend)))/(1-ratio*(1-Math.cos(flex))))
}
