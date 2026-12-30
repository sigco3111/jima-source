import type {Vector3} from 'three'
import {smooth} from './math.ts'
import type {Fit,PersonPose} from './people.ts'

const {max,sqrt}=Math

// Widths in the unscaled fitted body. The fleece needs room at the
// elbow. Rin's pleats and Nao's folded trousers need it at the fingers.
const cuts=[
  {fall:.49,right:.019,left:.031,forward:.016},
  {fall:.50,right:.026,left:.014,forward:.018},
  {fall:.41,right:.014,left:.024,forward:.025},
  {fall:.20,right:.027,left:.014,forward:.022}
]

/** Relax a low, unoccupied arm before the angular followers run. The
 * two rays retain their length and the palm keeps its measured attitude. */
export function idleArms(style:number,s:number,f:Fit,p:PersonPose,walk:number,
  upper:Vector3,lower:Vector3,l:number,r:number){
  const cut=cuts[style-6],intent=p.intent
  if(!cut||!p.ground||p.reply||p.stretch||p.motion||p.transition||p.temple?.lift)return
  if(p.armPlayback?!p.relaxedIdle:!intent)return
  if(intent&&(!intent.guided||intent.hands!=='free'||intent.protected||
      intent.action!=='idle'&&intent.action!=='walk'))return
  // Start opening the hand path as soon as the support foot moves.
  // Keep the clothing allowance through the slower change of arm swing.
  const bulk=smooth(.1,.95,max(f.build??0,f.fullness??0))
  // Leave space for the flared pleats beside the fingers through a full stride.
  const pleats=style===8?.47*bulk:0
  const free=(pleats+(1-pleats)*smooth(.93,.15,walk))*smooth(.76,.88,-upper.y)*smooth(.68,.84,-lower.y)*
    smooth(.28,.01,max(p.wave,p.work,p.speaking,p.helm??0,p.beat?.run??0,p.beat?.dance??0,p.beat?.crouch??0))
  if(!free)return
  const quiet=free*smooth(.26,0,p.speed)*smooth(.35,.9,intent?.weights.idle??1)
  const close=(s<0?cut.right:cut.left)*(1-bulk)
  // A short sleeve ends beside the widest part of the fleece pocket.
  const pocket=style===9?.013*smooth(.50,.43,f.arm/f.scale):0
  const slack=free*f.scale*max(pocket,bulk*(style===8?.034:style===9?.021:.006))
  const fall=style===9&&s>0?0:cut.fall
  const elbow=l*quiet*max(0,s*upper.x-.034)*fall*(1-bulk)-slack*.6
  const wrist=f.scale*quiet*close-slack
  const front=f.scale*quiet*cut.forward
  // Fold the forearm just far enough forward to clear the hand.
  // Share each displacement once across the two links.
  upper.x-=s*elbow/l
  lower.x-=s*(wrist-elbow)/r
  upper.z+=.4*front/l
  lower.z+=.6*front/r
  upper.y=-sqrt(max(0,1-upper.x**2-upper.z**2))
  lower.y=-sqrt(max(0,1-lower.x**2-lower.z**2))
}
