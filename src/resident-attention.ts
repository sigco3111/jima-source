import {attentionTake,type AttentionGesture} from './attention-take.ts'
import {clamp,smooth} from './math.ts'
import {listeningCue} from './listening.ts'
import type {PersonPose} from './people.ts'

/** Two equal response stages integrated analytically for a held goal.
 * A new target changes acceleration without resetting turn velocity. */
function follower(){
  let lead=0,position=0
  return {
    reset(){lead=position=0},
    step(goal:number,rate:number,dt:number,transport=0){
      const t=rate*dt,decay=Math.exp(-t)
      position-=transport
      lead-=transport
      position=goal+(position-goal+t*(lead-goal))*decay
      lead=goal+(lead-goal)*decay
      return position
    }
  }
}

/** Live attention for one resident. Keep the quick eye target separate
 * from skull rotation. The portrait already filters the iris at 26/s. */
export function residentAttention(id:number,voiceId=id){
  const turn=follower(),tilt=follower(),spine=follower(),settle=follower(),release=follower()
  const seed=2.81*id
  const cue:AttentionGesture=attentionTake(.74,1)!
  const exchange=listeningCue(voiceId)
  let weight=0,available=0,sharing=0,focus=0,lastHeading=NaN
  const gaze={yaw:0,pitch:0,eyeX:0,eyeY:0,scan:0}
  function reset(){
    turn.reset();tilt.reset();spine.reset();settle.reset();release.reset()
    exchange.reset()
    weight=available=sharing=focus=0
    lastHeading=NaN
    gaze.yaw=gaze.pitch=gaze.eyeX=gaze.eyeY=gaze.scan=0
  }
  function look(dt:number,yaw:number,pitch:number,engaged:number,reduced:boolean,heading:number){
    if(!(dt>0))return gaze
    const rate=reduced?10:14
    // Transport the held gaze into the new body frame during a pivot.
    // Otherwise the skull catches the visitor and then turns past them
    // a second time as the feet finish turning. Ignore teleports.
    const d=heading-lastHeading,arc=Math.atan2(Math.sin(d),Math.cos(d))
    lastHeading=heading
    const travel=Math.abs(arc)<5*dt+.001?arc*engaged*smooth(.012,.08,Math.abs(gaze.yaw)):0
    gaze.yaw=turn.step(yaw*.81,rate,dt,.81*travel)
    gaze.pitch=tilt.step(pitch*.84,rate*.9,dt)
    sharing=spine.step(gaze.yaw,11,dt,.45*travel)
    focus=engaged
    // As the head catches up, return the irises toward the middle.
    const lead=reduced?.45:.94
    gaze.eyeX=clamp(.32*yaw+lead*(yaw-gaze.yaw),-.74,.74)
    gaze.eyeY=clamp(.41*pitch+lead*(pitch-gaze.pitch),-.72,.72)
    return gaze
  }
  function layer(t:number,dt:number,p:PersonPose,reduced:boolean,speech?:number){
    const b=p.beat
    const moving=Math.max(p.work,p.armWork??0,p.wave,p.supportWalk??0,p.helm??0,
      b?.crouch??0,b?.dance??0,b?.run??0)
    const busy=Math.max(moving,p.speaking)
    const reserved=p.reply||p.motion||p.stretch||p.temple?.lift||p.farewell||b?.grounded||
      p.intent?.protected||p.intent&&p.intent.hands!=='free'
    if(dt>0){
      weight=settle.step(reserved||reduced?0:1-smooth(.01,.46,busy),14,dt)
      available=release.step(p.attention?0:1-focus,10,dt)
    }
    gaze.scan=0
    const response=!reserved&&!reduced&&moving<.035&&!p.attention
      ?exchange.step(dt,focus>.7?speech:undefined):exchange.reset()
    if(weight<.0001&&!response)return
    // The measured idle already lifts the pelvis on each breath.
    // Follow that phase through the rib cage and let the head settle
    // after the load moves. Never drive ankle transforms or travel.
    const time=t+seed
    const phase=time*(id===1?1.692:id===2?2.37:2.13)
    const load=Math.sin(.71*time+.5*Math.sin(.59*t+seed))
    const inhale=Math.sin(phase-.36)
    // Occasional small glances from the existing recorded attention
    // take. Offset and stretch their intervals so neighbours don't sync.
    const clock=.113*time+.116*Math.sin(.37*time)+.44*id
    const cycle=Math.floor(clock),age=(clock-cycle)*7
    const direction=cycle%2?1:-1
    const glance=available>.001&&age<2?attentionTake(age,direction,false,.14*available):undefined
    gaze.scan=weight*available*direction*.19*smooth(0,.13,age)*smooth(1.31,.46,age)
    const live=p.attention??cue
    if(!p.attention){
      cue.side=cue.forward=cue.pelvisYaw=cue.chestYaw=cue.chestPitch=cue.chestRoll=0
      cue.pitch=cue.roll=cue.yaw=0
    }
    live.side+=weight*(.006*load+(glance?.side??0))
    live.forward+=weight*(.002*inhale+(glance?.forward??0))
    live.pelvisYaw+=weight*(.009*load+(glance?.pelvisYaw??0))
    // The base solver already contributes .236 of the live head turn.
    live.chestYaw+=weight*(.236*(sharing-gaze.yaw)+(glance?.chestYaw??0))
    live.chestPitch+=weight*(-.012*inhale+(glance?.chestPitch??0))
    live.chestRoll+=weight*(-.009*load+(glance?.chestRoll??0))
    live.pitch+=weight*(.009*Math.sin(phase-.8)+(glance?.pitch??0))+(response?.pitch??0)
    live.roll+=weight*(.011*load+(glance?.roll??0))+(response?.roll??0)
    live.yaw+=weight*(glance?.yaw??0)
    p.attention=live
    return response
  }
  return {look,layer,reset,endExchange:exchange.reset}
}
