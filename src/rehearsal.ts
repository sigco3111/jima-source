import {clamp,smooth} from './math.ts'
import {motionClip,MotionLayer} from './motion-take.ts'
import {pilotWave} from './pilot-wave.ts'
import {replyTake} from './reply-take.ts'
import {stretchDuration,stretchTake} from './stretch-take.ts'

const greeting=motionClip(pilotWave)
export function greetingTake(age:number,layer:MotionLayer,weight=1){
  if(age<0||age>=greeting.duration||weight<=0)return
  return greeting.sample(age,weight*smooth(0,.43,age)*smooth(greeting.duration,greeting.duration-.5,age),layer)
}

export type Gesture='wave'|'step'|'look'|'stretch'|'idle'

// The free greeting enters the same controller as the motion reel. Lead
// the release slightly to account for Resident's two damped arm stages.
// A numeric cue leaves the palm and elbow free for the actor's ARDY take.
export const callDuration=3.2
export function freeCall(age:number){
  return smooth(0,.5,age)*smooth(.65,1.46,callDuration-age)
}

// Only one take owns the wrist targets at once. Keep the last request
// while the outgoing take lowers its arms through its own IK guide. A
// second interruption reverses that same envelope, even halfway through.
export function rehearsal(mode:boolean|'free'=false){
  const free=mode==='free'
  const layer=mode===true?new MotionLayer():undefined
  const waveDuration=free?callDuration:layer?greeting.duration:2.2
  let requested:Gesture='idle'
  let arms:'wave'|'stretch'|undefined
  let age=0,release=0,velocity=0,remaining=0,step=0
  function reset(){
    requested='idle'
    arms=undefined
    age=release=velocity=remaining=step=0
  }
  function select(choice:Gesture){
    requested=choice
    remaining=choice==='step'?6:choice==='look'?3.8:0
  }
  function advance(dt:number){
    if(dt<=0)return
    if(remaining>0){
      remaining=Math.max(0,remaining-dt)
      if(!remaining)requested='idle'
    }
    // easeBeat still handles the planted feet and the final settle.
    if(requested==='step'||step)step=clamp(step+(requested==='step'?dt:-dt)/.46)
    if(arms&&(release||requested!==arms)){
      // Brake before reversing a half-lowered arm. The integral of this
      // exponential velocity stays stable at both high and low cadence.
      const direction=requested===arms?-1:1
      if(!release)velocity=direction
      const change=(direction-velocity)*(1-Math.exp(-dt/.045))
      const travel=dt*direction-.045*change
      velocity+=change
      // Near either end the hands are already low. A brief tap should
      // cost only the time needed to undo that small movement.
      const span=arms==='stretch'?Math.min(.72,age,Math.max(0,5.18-age)):Math.min(.56,age,waveDuration-age)
      if(direction<0){
        release=clamp(release+travel/.55)
      }else{
        const left=(1-release)*span
        if(left>0&&travel<left){
          release=clamp(release+travel/span)
          return
        }
        dt=Math.max(0,travel-left)
        arms=undefined
        age=release=0
      }
    }
    if(requested!=='stretch'&&requested!=='wave')return
    arms=requested
    age+=dt*(1-release)
    if(age>=(arms==='stretch'?stretchDuration:waveDuration)){
      arms=undefined
      requested='idle'
      age=release=0
    }
  }
  // Sampling is separate from simulation so a skipped draw never stalls
  // the action clock and an idle cast allocates no gesture objects.
  return {reset,select,advance,
    get dancing(){return step},
    get looking(){return requested==='look'},
    get waving(){return arms==='wave'},
    call(reduced:boolean){
      if(arms==='wave'&&free)return freeCall(age)*smooth(1,0,release)*(reduced?.76:1)
    },
    reply(reduced:boolean){
      if(arms!=='wave'||layer||free)return
      const pose=replyTake(age,waveDuration,reduced)
      if(pose)pose.lift*=smooth(1,0,release)
      return pose
    },
    signal(){
      if(arms==='wave'&&layer)return greetingTake(age,layer,smooth(1,0,release))
    },
    stretch(reduced:boolean){
      if(arms==='stretch')return stretchTake(age,reduced,smooth(1,0,release))
    }
  }
}
