import {smooth} from './math.ts'

export type ListeningCue={
  weight:number,x:number,y:number,pitch:number,roll:number,left:number,right:number
}

// An exchange has its own clock. A break between syllables shouldn't
// look like the resident has handed the conversation back to the visitor.
export function listeningCue(id:number){
  const seed=Math.sin(id*2.4+.8),side=id%2?1:-1
  const cue:ListeningCue={weight:0,x:0,y:0,pitch:0,roll:0,left:0,right:0}
  let time=0,voiced=0,quiet=0,answer=-10,blink=-10,next=0,release=0,listen=0
  function reset(){
    time=voiced=quiet=release=listen=0
    answer=blink=-10
    next=3.11+.82*seed
    return undefined
  }
  reset()
  function step(dt:number,speech?:number){
    if(speech===undefined&&!time)return
    if(!(dt>0))return time?cue:undefined
    time+=dt
    if(speech===undefined){
      // Closing a caption mid-nod should let the neck settle.
      release+=dt
      if(release>=.21)return reset()
      voiced=quiet=0
    }else if(speech>.08){
      voiced+=dt
      quiet=0
    }else{
      quiet+=dt
      if(quiet>=.12){
        if(voiced>=.23&&time-answer>1.1){
          answer=time-quiet+.12
          if(answer-blink>1.15)next=answer+.09
        }
        voiced=0
      }
    }
    if(speech!==undefined)release=Math.max(0,release-dt)
    if(time>=next&&speech!==undefined){
      blink=next
      next=blink+3.93+.78*Math.sin(1.3*blink+id)
    }
    const age=(time-answer)*(1+.085*seed)
    // Glance down towards the mouth, blink on the way into the nod,
    // then counter-rotate the eyes to meet the partner's gaze again.
    const down=smooth(0,.07,age)*smooth(.24,.11,age)
    const dip=smooth(.076,.32,age)*smooth(.66,.32,age)
    const rise=smooth(.44,.66,age)*smooth(.96,.66,age)
    const incline=smooth(.14,.42,age)*smooth(.95,.42,age)
    const glance=2.28*time+id+.53*Math.sin(1.6*time+id)
    const shift=smooth(.94,1.03,age)*smooth(.53,.65,Math.sin(glance))
    // Hold a slight listening tilt through a longer pause. Let it ease
    // out as the next line starts, even if that arrives mid-tilt.
    listen+=(smooth(.8,1.46,quiet)-listen)*(1-Math.exp(-7*dt))
    cue.weight=smooth(0,.18,time)*smooth(.21,0,release)
    cue.x=cue.weight*side*(.085*down-.074*shift)
    cue.y=cue.weight*(.15*dip-.18*down-.022*rise)
    cue.pitch=cue.weight*((.074+.009*seed)*dip-.013*rise)
    cue.roll=cue.weight*side*(.026*incline+.02*listen)
    cue.left=lid(time-blink)
    cue.right=lid(time-blink+.008)
    return cue
  }
  return {step,reset}
}

function lid(age:number){
  return smooth(0,.073,age)*smooth(.221,.106,age)
}
