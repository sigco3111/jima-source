import {EXPANSE, upperLane, way, type XZ} from './map.ts'

// Chart strokes in world metres. The beach dogleg skirts the host tree, the
// climb follows the same bends as the worn footpath past Haven's market.
export const shoreTrail:XZ[]=[
  [0,15],[.75,11.75],[4.9,12.15],[8.41,11.51],[10.64,8.53],[12.45,6.3],[14.54,5.9],[17.06,3.86],
  ...[19,23,28,32,36,40,44,49,53,58,62,65,68,71].map((x):XZ=>[x,way(x)]),[72.8,1]
]
export const havenTrail:XZ[]=[
  [72.8,1],...upperLane.slice(1).map(([x,z]):XZ=>[x+EXPANSE,z]),[97.67,-34.35],[111,-34.5]
]
