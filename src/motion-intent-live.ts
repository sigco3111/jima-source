import {MotionIntent,type MotionState} from './motion-intent.ts'
import type {PersonPose} from './people.ts'

export type MotionContext={
  partner?:string,activity?:string,indoor?:boolean,focused?:boolean,watching?:boolean,
  resting?:boolean,wonder?:number,concern?:number,held?:MotionState['hands'],emotion?:MotionState['emotion']
}
type Frame=Pick<PersonPose,'speed'|'work'|'wave'|'speaking'|'smile'|'pitch'|'helm'|'reply'|'beat'|'temple'>

/** Interpret simulation facts, not what happened to be on screen last.
 * Dwell work in Luma is chosen in city-life. The main cast can have a
 * conversation with each other as well as with the visitor. */
export function liveIntent(model:MotionIntent,actor:string,p:Frame,dt:number,breeze:number,night:number,
  ctx:MotionContext={},director?:MotionState){
  const activity=ctx.activity
  const meeting=ctx.partner!=null||ctx.watching||ctx.focused
  const working=p.work>.09
  const moving=p.speed>.12||activity==='walk'
  const reply=(p.reply?.lift??0)>.04||p.wave>.09||activity==='greet'||activity==='answer'
  const talking=p.speaking>.09||activity==='talk'
  const task:MotionState['task']=(p.helm??0)>.01?'steer':(p.beat?.dance??0)>.05?'dance':
    moving?'walk':reply?'wave':talking?'talk':
    activity==='read'||activity==='write'?activity:
    activity==='inspect'||activity==='tend lantern'||(p.beat?.crouch??0)>.1?'inspect':
    activity==='test wind'||activity==='watch'||(p.temple?.lift??0)>.1?'watch':
    working?'reach':meeting?'watch':'idle'
  const partner=ctx.partner??(meeting||reply||talking?'visitor':'none')
  const social=partner!=='none'
  const interaction:MotionState['interaction']=reply?'greeting':talking?'speaking':
    ctx.partner&&ctx.partner!=='visitor'?'listening':meeting?'watching':working?'busy':'alone'
  const gaze:MotionState['gaze']=social?partner==='visitor'?'visitor':'partner':
    p.pitch>.17||activity==='test wind'?'sky':working||task==='inspect'||p.pitch<-.2?'work':'ahead'
  const emotion:MotionState['emotion']=ctx.emotion??((ctx.concern??0)>.14?'concern':
    (ctx.wonder??0)>.12?'wonder':ctx.resting?'tired':p.smile>.4||reply?'joy':'calm')
  const hands:MotionState['hands']=task==='steer'?'both':ctx.held??'free'
  const weather=model.weather(ctx.indoor?0:breeze,night,dt)
  return model.step({actor,task,emotion,gaze,weather,hands,interaction,partner,...director},dt,!director)
}
