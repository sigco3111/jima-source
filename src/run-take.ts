/** See THIRD_PARTY.md. */
export const runCredit = {
  author: 'Nesnad',
  title: 'Jogging near Arakawa river, Tokyo (3 May 2022)',
  source: 'https://commons.wikimedia.org/wiki/File:Jogging_-_near_arakawa_river_-_tokyo_japan_-_2022_may_3.webm',
  license: 'https://creativecommons.org/licenses/by/4.0/',
  changes: 'JIMA sampled four strides, projected the visible arm and trunk, fitted periodic angles and mirrored them for a two-arm jog.'
} as const

// Signed pitch from the downward vertical in the camera plane. Positive
// pitches reach forwards. Controls from fit.py are in 0.0001 radians.
const upper = [-2907,-2934,2807,-90,909]
const lower = [14220,-2565,2670,61,-430]
const trunk = [941,18,-180,-143,16]

/** Distance phase in radians. The first leg lands at zero. Mirroring the
 * near arm shifts only odd harmonics. Average the two sides for the trunk. */
export function runTake(angle:number) {
  const c=Math.cos(angle),s=Math.sin(angle),cc=c*c-s*s,ss=2*c*s
  const mean=(v:number[])=>(v[0]+v[3]*cc+v[4]*ss)*.0001
  const swing=(v:number[])=>(v[1]*c+v[2]*s)*.0001
  return {
    upper:mean(upper),lower:mean(lower),lift:swing(upper),pump:swing(lower),
    lean:mean(trunk),credit:runCredit
  }
}
