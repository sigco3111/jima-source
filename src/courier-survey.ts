import {pierLane} from './plaza.ts'

// Keep the beetle in the market court, just east of the path to the
// wharf. The rounded turn includes the articulating axle and both wheels.
// Leave room for a visitor on either side of the centre of the pier lane.
export const courierRadius=1.12
const turnRadius=1.91
const west=pierLane+turnRadius+.83
export const courierBends=[
  {x:west,z:5.6,r:turnRadius},
  {x:west+1.08,z:5.6,r:turnRadius}
] as const
