import {dancePeriod} from './dance-take.ts'
import {smooth,TAU} from './math.ts'
import {easeBeat,type MotionBeat} from './motion-beats.ts'
import {replyTake} from './reply-take.ts'
import {WatchBow} from './watch-bow.ts'
import type {ActorMotion} from './folk-types.ts'
import type {ConversationFacts,Reply} from './village-memory.ts'

const dances={
  gentle:{pace:.77,power:.7,lead:0},
  festival:{pace:1.15,power:1,lead:0},
  sailor:{pace:.98,power:.88,lead:Math.PI},
  turn:{pace:.9,power:.96,lead:Math.PI}
}
const emotions={quiet:'tired',thoughtful:'wonder',playful:'joy',warm:'calm'} as const
type Cue=Pick<Reply,'action'|'style'|'mood'>

/** Only the resident's own clock advances these gestures. A speech phrase
 * shares the live arm and mouth tracks. A requested step uses the game's
 * normal boot contacts and stays inside the resident's navigation mark. */
export function conversationMotion(cue:Cue,activity:ConversationFacts['activity'],speechSeconds?:number):ActorMotion{
  const action=speechSeconds===undefined?cue.action:'talk'
  const bow=action==='bow'?new WatchBow():undefined
  const dance=action==='dance'?dances[cue.style]:undefined
  const beat:MotionBeat={}
  const duration=speechSeconds??bow?.duration??(dance?2*dancePeriod/dance.pace:
    action==='wave'?1.86:1.23)
  let age=0,end=duration,interrupted=false
  const release=action==='talk'?.27:action==='nod'?.32:.57
  const work=activity==='inspect'||activity==='tend'||activity==='work'||activity==='gather'
  const quiet=cue.mood==='quiet'||activity==='rest'
  const pulse=(start:number,peak:number,finish:number)=>
    smooth(start,peak,age)*smooth(finish,peak,age)
  return {
    duration,emotion:emotions[cue.mood],speech:action==='talk',
    prepare(p,time){
      const fade=smooth(0,release,end-age)
      if(dance){
        // Keep the same musical count on every resident, including those
        // whose idle clocks are offset to prevent synchronised blinking.
        beat.phase=dance.lead+TAU*(age*dance.pace-time)/dancePeriod
        p.beat=beat
        const phase=TAU*age*dance.pace/dancePeriod
        if(cue.style==='turn')p.yaw+=.43*Math.sin(phase)*fade*(beat.dance??0)
        if(cue.style==='sailor')p.pitch-=.085*Math.sin(phase*2)*fade*(beat.dance??0)
      }else if(bow)p.farewell=bow
      else if(action==='wave'){
        const wave=replyTake(age,duration)
        if(wave){
          wave.lift*=fade
          wave.hand*=fade
          p.reply=wave
          p.wave=wave.lift
        }
      }else if(action==='nod'){
        p.pitch-=fade*(.237*pulse(.03,.35,.79)+.095*pulse(.61,.86,1.19))
      }else{
        // A worker looks up from the task. A watcher glances towards the
        // horizon, and a reflective reply takes longer to meet the eye.
        const glance=pulse(0,.36,cue.mood==='thoughtful'?1.67:1.04)
        const emphasis=pulse(.23,.57,.98)+.64*pulse(1.67,2,2.39)
        p.pitch-=fade*((work?.122:activity==='watch'?-.085:0)*glance+(quiet?.038:.084)*emphasis)
        p.yaw+=fade*(cue.mood==='thoughtful'?-.128:cue.mood==='playful'?.105:.047)*glance
      }
    },
    step(dt,interrupt=false){
      if(interrupt){
        interrupted=true
        end=Math.min(end,age+release)
      }
      if(dt>0)age+=dt
      if(bow)return bow.step(dt,interrupted)>0
      if(dance)easeBeat(beat,{dance:end-age>release?dance.power:0},dt)
      return age+1e-9<end
    }
  }
}
