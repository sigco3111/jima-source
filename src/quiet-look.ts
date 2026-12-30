import {attentionDuration,attentionTake} from './attention-take.ts'
import {smooth} from './math.ts'
import type {neighbors} from './neighbors.ts'
import type {PersonPose} from './people.ts'

type Day=ReturnType<ReturnType<typeof neighbors>['state']>
type Pose=Partial<PersonPose>&{grip?:boolean|number,hands?:unknown,performance?:unknown,temple?:unknown}

/** Undefined leaves the stop. Zero pauses it for a visitor. A positive
 * value is the planner's remaining time, not an independent route clock.
 * Even apparently idle shore jobs have directed turns or a hand cue. */
export function quietWindow(id:number,s:Day,free=true){
  if(!id||s.room!==id||!s.arrived||s.walking||s.crossing||s.trip||s.run||s.crouch||s.work||s.stretch>=0)return
  if(s.task!=='visit'&&!(s.task==='home'&&s.resting))return
  return free?s.wait:0
}

/** One per resident. Sample once before the ground probes. No timers,
 * random draws, or phase changes on paused frames. A night watch can
 * renew the same hold every three seconds without replaying the take. */
export function quietLook(id:number){
  const delay=1.45+2.4*(id-1),direction=id%2?-1:1
  let still=0,age=-1,release=0,spent=false
  function reset(){
    still=release=0
    age=-1
    spent=false
  }
  function step(dt:number,remaining:number|undefined,p:Pose,focused=false){
    if(!id||remaining===undefined||!Number.isFinite(remaining)){
      reset()
      return
    }
    const beat=p.beat
    // Work and physical contacts have exclusive control. Arm weights can
    // take a little longer to return to rest than the planner's request.
    if(Math.abs(p.speed??0)>.011||p.grip||p.hands||p.performance||p.temple||p.stretch||p.headGesture||
      p.fit||p.study||p.tPose||beat?.grounded||
      Math.max(p.armWalk??0,p.armWork??0,p.work??0,p.helm??0,beat?.crouch??0,
        beat?.dance??0,beat?.run??0)>.005){
      age=-1
      still=0
      return
    }
    const d=Number.isFinite(dt)?Math.min(.15,Math.max(0,dt)):0
    const called=focused||!remaining||p.motion||p.reply||(p.wave??0)>.005||
      (p.speaking??0)>.005||Math.abs(p.yaw??0)>.025||Math.abs(p.pitch??0)>.025
    if(age<0){
      if(!d||spent)return
      still=called?0:still+d
      if(still<delay||remaining<=Math.max(3,attentionDuration+.25))return
      spent=true
      age=still-delay
    }else{
      // Coast briefly, then finish yielding even if the visitor leaves.
      if(called||release>0){
        age+=.07*Math.exp(-release/.07)*(1-Math.exp(-d/.07))
        release+=d
      }else age+=d
    }
    if(age>=attentionDuration||release>=.32){
      age=-1
      return
    }
    const weight=1-smooth(0,.32,release)
    const cue=attentionTake(age,direction,false,weight)
    // The rig adds this turn on top of its absolute visitor gaze. During
    // the handoff crossfade the two head directions instead of stacking
    // them. A positive pose pitch looks up, the sampled pitch looks down.
    if(cue&&release>0){
      cue.yaw-=weight*(p.yaw??0)
      cue.pitch+=weight*(p.pitch??0)
    }
    return cue
  }
  return {step,reset}
}
