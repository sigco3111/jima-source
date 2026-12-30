import {smooth} from './math.ts'
import type {PersonPose} from './people.ts'

/** 01F_LL, step out of a frontal stance. See THIRD_PARTY.md. */
export const turnCredit={
  title:'A standardized dataset of full-body audio-visual stimuli of Central European women and men',
  author:'Vít Třebický, Jitka Třebická Fialová, David Stella, R. Thora Bjornsdottir, Natálie Folbergerová, Agáta Kolingerová and Jan Havlíček',
  source:'https://doi.org/10.5281/zenodo.22195794',
  license:'https://creativecommons.org/licenses/by/4.0/',
  changes:'JIMA measured a quarter turn from video, fitted head and shoulder offsets by pelvic progress, mirrored and softened the result for residents.'
} as const

// Interior controls of a degree-six Bézier. Absolute head yaw, absolute
// chest yaw and upper body roll relative to the planner, in 0.0001 rad.
// The two endpoints are zero. Feet and hips stay with the walk solver.
const keys=new Int16Array([
  6871,1340,3075,
  -4201,-2012,-1467,
  8867,83,2350,
  8620,3586,-786,
  -146,3721,-417,
])

function sample(u:number,j:number){
  const v=1-u,a=u*u,b=v*v
  return u*v*(6*b*b*keys[j]+15*u*v*b*keys[j+3]+20*a*b*keys[j+6]+
    15*a*u*v*keys[j+9]+6*a*a*keys[j+12])*.0001
}

export type TurnGesture={
  yaw:number,chestYaw:number,chestRoll:number,credit:typeof turnCredit
  pitch:0,roll:0,chestPitch:0,side:0,forward:0,pelvisYaw:0
}

type Pose=Partial<PersonPose>&{attention?:unknown,temple?:unknown,hands?:unknown,performance?:unknown,grip?:unknown}
const {abs,atan2,cos,exp,PI,sin}=Math
const wrap=(x:number)=>atan2(sin(x),cos(x))

/** One per resident. aim() records intent only. The pose clock measures
 * the signed arc actually travelled, even when several plans precede it. */
export function turnTake(){
  let target=NaN,last=NaN,arc=0,yaw=0,chestYaw=0,chestRoll=0
  function reset(){
    target=last=NaN
    arc=yaw=chestYaw=chestRoll=0
  }
  function step(angle:number,dt:number,p:Pose,focused=false):TurnGesture|undefined{
    const d=wrap(angle-last),beat=p.beat
    const busy=Math.max(p.work??0,p.armWork??0,p.wave??0,p.speaking??0,
      beat?.dance??0,beat?.crouch??0,beat?.run??0)
    if(!Number.isFinite(d+dt+target)||dt<0||dt>.25||abs(d)>5*dt+.001||
      p.attention||p.temple||p.motion||p.reply||p.stretch||p.hands||p.performance||
      p.headGesture||p.tPose||p.fit||p.study||p.grip||p.helm||beat?.grounded||busy>=.95){
      last=angle
      arc=yaw=chestYaw=chestRoll=0
      return
    }
    if(dt>0){
      // Never use the sign of the remaining angle. At the antipode it
      // can jump between +pi and -pi while the resident keeps turning.
      const speed=abs(d)/dt
      if(arc*d<0||speed<.05)arc=0
      // A job can start as much as 18 degrees before arrival. Coast
      // into its rising weight instead of dropping the entire head lead.
      const strength=focused||busy>.005?0:smooth(.05,.75,speed)*Math.sign(d)*.6
      if(!strength&&!yaw&&!chestYaw&&!chestRoll){
        last=angle
        arc=0
        return
      }
      const n=Math.ceil(dt*120),blend=1-exp(-18*dt/n)
      for(let i=0;i<n;i++){
        const part=(i+.5)*d/n
        const covered=abs(arc+part),span=covered+abs(wrap(target-last-part))
        const u=span>0?covered/span:0,gain=strength*Math.min(1,span/(PI/2))
        yaw+=blend*(gain*sample(u,0)-yaw)
        chestYaw+=blend*(gain*sample(u,1)-chestYaw)
        chestRoll+=blend*(gain*sample(u,2)-chestRoll)
      }
      last=angle
      arc+=d
    }
    if(Math.max(abs(yaw),abs(chestYaw),abs(chestRoll))<.0001){
      yaw=chestYaw=chestRoll=0
      return
    }
    return {yaw,chestYaw,chestRoll,pitch:0,roll:0,chestPitch:0,side:0,forward:0,pelvisYaw:0,credit:turnCredit}
  }
  return {reset,step,aim(yaw:number){target=yaw}}
}
