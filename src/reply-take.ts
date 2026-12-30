import { fingerCues } from './finger-cues.ts'

/** The answering wave uses relative measurements from PopSign ASL v1.0.
 * Only the right arm is guided. The wearer keeps its own proportions. */
export const replyCredit = {
  title:'PopSign ASL v1.0, Bye',
  author:'Georgia Institute of Technology and Deaf Professional Arts Network',
  source:'https://signdata.cc.gatech.edu/view/datasets/popsign_v1_0/index.html',
  license:'https://creativecommons.org/licenses/by/4.0/',
  changes:'Measured arm timing and individual finger bends, mirrored, smoothed and retargeted for JIMA.'
} as const

// Wrist lift, outward wrist and elbow, palm tilt, finger spread and bend.
// Each field is in hundredths.
const keys = [
  0,21,16,-1,107,0,
  9,23,17,-1,106,0,
  19,24,19,-1,106,0,
  30,24,20,0,105,0,
  41,23,22,0,103,0,
  51,21,23,1,100,0,
  60,20,24,3,96,1,
  69,19,26,5,91,1,
  77,20,27,8,85,5,
  83,20,29,10,78,32,
  86,21,31,12,72,85,
  89,22,32,12,69,100,
  92,22,33,11,70,69,
  95,22,33,11,73,21,
  97,21,33,12,75,2,
  98,20,33,13,72,4,
  99,19,32,14,66,33,
  98,18,32,13,61,86,
  99,17,31,13,61,89,
  100,16,31,12,66,38,
  100,16,30,12,70,9,
  99,16,30,12,67,23,
  96,17,30,10,60,69,
  92,17,29,7,53,89,
  87,16,27,2,51,87,
  81,14,26,-3,52,67,
  75,14,24,-9,56,45,
  68,16,24,-13,63,33,
  59,19,24,-17,70,28,
  49,22,24,-19,76,27,
  38,23,23,-20,79,27,
  26,24,22,-21,82,26,
  15,23,21,-21,83,26,
  5,23,20,-21,84,26,
  0,22,20,-21,85,26
]

type Point={x:number,y:number,z:number}
const width=6, last=keys.length/width-1
const clamp=(x:number)=>Math.max(0,Math.min(1,x))
const tangent=(a:number,b:number)=>a*b>0?2*a*b/(a+b):0

/** One short response, sampled on the existing conversation clock. */
export function replyTake(age:number,duration=1.75,reduced=false){
  if(!Number.isFinite(age)||!Number.isFinite(duration)||duration<=0||age<0||age>duration)return
  // Ease the source clock in and out instead of starting the first
  // measured interval at full speed. The central 80% retains the exact
  // timing of the three closures. Both joins match value and velocity.
  const x=age/duration
  const clock=x<.08?x*x/.16:x>.88?.9-(1-x)*(1-x)/.24:x-.04
  const u=clamp(clock/.9), p=last*u, i=Math.min(last-1,Math.floor(p))
  const t=p-i,a=t*t*(3-2*t),b=t*(1-t)
  function sample(channel:number){
    const j=i*width+channel
    const x=keys[j],y=keys[j+width]
    const l=i?tangent(x-keys[j-width],y-x):0
    const r=i<last-1?tangent(y-x,keys[j+2*width]-y):0
    return (x+(y-x)*a+b*((1-t)*l-t*r))*.01
  }
  // A requested wave still reads under reduced motion. Give one quiet
  // lift, holding the palm open, without the three quick finger closures.
  const lift=reduced?.38*(1-Math.cos(2*Math.PI*u)):sample(0)
  const outward=reduced?.17:sample(1), elbow=reduced?.26:sample(2)
  // Ease the rig from its resting hand into the reply pose before frame
  // six. Return after frame 28, when the last measured deviation ends.
  const held=clamp(Math.min(p-2,32-p)/4)
  return {
    credit:replyCredit,
    lift,
    sweep:reduced?.034:Math.tan(sample(3)),
    fan:reduced?.39:.12+.66*clamp((sample(4)-.48)/.56),
    curl:reduced?.135:.088+.68*sample(5),
    hand:reduced?0:held*held*(3-2*held),
    digits:reduced?undefined:fingerCues(p),
    guide(base:Point,target:Point,pole:Point,length:number,raised:number){
      const w=clamp(raised)
      // Keep the elbow below the shoulder. The phone records a frontal
      // view, so the depth arc and elbow pole are authored in arm lengths.
      // Centre the lateral trace on the held position, carrying part of
      // the sweep in the forearm before the wrist and fingers follow.
      const m=1.47*(outward-.19)
      target.x+=w*(base.x-length*(.365+m)-target.x)
      target.y+=w*(base.y+length*.264-target.y)
      target.z+=w*(base.z+length*(.508-.22*m)-target.z)+length*.175*Math.sin(Math.PI*w)
      pole.x+=w*(-.57-.74*(elbow-.3)-pole.x)
      pole.y+=w*(-1-pole.y)
      pole.z+=w*(.445-pole.z)
    },
  }
}
export type ReplyGesture=NonNullable<ReturnType<typeof replyTake>>
