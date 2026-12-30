import type {Look} from './recipe.ts'
import {clamp,smooth} from './math.ts'

// Skull and throat multipliers, plus the added cheek and jaw radii in
// metres. A broad frame carries more neck and jaw muscle. Softer mass
// rounds the lower cheek and underside of the chin instead. Keep the
// neutral and light end of each artist's original drawing intact.
export function portraitMass(look:Pick<Look,'body'|'fullness'|'build'|'muscle'|'shoulders'>){
  const dial=(v=0)=>Number.isFinite(v)?clamp(v,-1,1):0
  const build=dial(look.build),full=dial(look.fullness),strength=dial(look.muscle)
  const bulk=smooth(.185,.92,full+.4*build)
  const frame=smooth(.125,.92,build+.27*strength+.23*dial(look.shoulders))
  const breadth=bulk+(1-.62*bulk)*frame
  const broad=look.body===1
  const width=1+(broad?.082:.067)*breadth+.018*frame
  const height=1+(broad?.028:.022)*breadth
  const depth=1+.044*breadth+.008*frame
  const neck=1+.213*bulk+.132*frame
  const cheek=.0057*bulk+.0012*frame
  const jaw=.0063*bulk+.0023*frame
  return {width,height,depth,neck,cheek,jaw,bulk}
}

export function fitSkull(body:number){
  return body===1?{scale:.847,y:.004,z:.023}:
    body===2?{scale:.795,y:.003,z:.021}:{scale:.816,y:.003,z:.022}
}

// One anchor for the skull, eyes, accessories, expression keys and hair
// roots. Higher collars seat the jaw lower over the shoulder line.
export function portraitFit(look:Look){
  const f=fitSkull(look.body)
  if(look.outfit>=6){
    f.y-=look.outfit===6?.0185:look.outfit===7?.027:look.outfit===8?.015:.027
    f.z+=look.body===1?.0031:.0021
  }
  if(look.outfit===5){
    f.y-=look.body===1?.0085:.0102
    f.z+=.00185
  }
  return {...f,...portraitMass(look)}
}
