import type {ArmAction} from './arm-cycle.ts'
import {leadSide,type MotionBlend} from './motion-intent-blend.ts'
export type {MotionBlend}
export {reserved,armShare} from './motion-intent-blend.ts'

// Shared by the live controller, film inspector and offline Core export.
// Deliberately closed vocabulary. Never copy dialogue, save titles or
// query parameters into an order, a file path or a model prompt.
export const motionValues={
  actor:['Nao','Isao','Rin','Kei','Orin','Suzu','Nagi','Teo','Aya','Mio','visitor','none'],
  task:['idle','walk','talk','wave','reach','read','write','inspect','watch','carry','drink','steer','dance'],
  emotion:['calm','joy','wonder','concern','tired'],
  gaze:['ahead','visitor','partner','work','sky'],
  weather:['clear','wind','rain','night'],
  hands:['free','left','right','both'],
  interaction:['alone','watching','listening','speaking','greeting','busy']
} as const
type Values={ [K in keyof typeof motionValues]:typeof motionValues[K][number] }
type State=Values & {partner:Values['actor']}
export type MotionState=Partial<Omit<State,'actor'|'partner'>> & {actor?:string,partner?:string}
export type MotionCue=State & {version:1,action:ArmAction,prompt:string}

function read<K extends keyof Values>(key:K,item:unknown,fallback:Values[K]):Values[K]{
  return typeof item==='string'&&(motionValues[key] as readonly string[]).includes(item)?item as Values[K]:fallback
}
function state(input:MotionState):State{
  const actor=read('actor',input?.actor,'visitor'),partner=read('actor',input?.partner,'none')
  return {
    actor,partner:partner===actor?'none':partner,
    task:read('task',input?.task,'idle'),
    emotion:read('emotion',input?.emotion,'calm'),
    gaze:read('gaze',input?.gaze,'ahead'),
    weather:read('weather',input?.weather,'clear'),
    hands:read('hands',input?.hands,'free'),
    interaction:read('interaction',input?.interaction,'alone')
  }
}
const protectedTask=(s:State)=>s.task==='steer'||s.task==='drink'||s.task==='dance'
function select(s:State):ArmAction{
  if(s.task==='walk')return 'walk'
  if(s.hands==='both'||protectedTask(s))return 'idle'
  if(s.task==='wave'||s.interaction==='greeting')return 'wave'
  if(s.task==='reach'||s.task==='write'||s.task==='read'||s.task==='inspect')return 'reach'
  if(s.task==='talk'||s.interaction==='speaking')return 'talk'
  return 'idle'
}
const tone={
  calm:'Breath and shoulders settle evenly.',
  joy:'Lift the sternum with a buoyant rebound.',
  wonder:'Raise the chin and pause in surprise.',
  concern:'Lean in slightly, elbows close to the ribs.',
  tired:'Let the shoulders sink on a long exhale.'
}
const look={ahead:'Look ahead.',visitor:'Look toward the visitor.',partner:'Follow a companion with the eyes.',work:'Look down at the work surface.',sky:'Glance up toward the sky.'}
const weather={clear:'Stand easy in still air.',wind:'Brace gently against a crosswind.',rain:'Tuck the chin against the rain.',night:'Move quietly in dim light.'}
const actionText={
  idle:'Rest with a slight shift of weight.',
  talk:'Turn one palm up in a small conversational gesture.',
  wave:'Raise one hand to shoulder height and wave twice.',
  reach:'Extend one forearm toward the work surface and slow before contact.',
  walk:'Walk forward at an even pace with relaxed counter-swing.'
}
const taskText={
  idle:'',walk:'',wave:'',talk:'',reach:'',read:'Study an open book.',write:'Trace a short line of writing.',
  inspect:'Examine a small object.',watch:'Scan the distance.',carry:'Steady the load.',
  drink:'Maintain the cup grip.',steer:'Keep both palms on the helm.',dance:'Keep the established dance pose.'
}
const relation={
  alone:'',watching:'Watching',listening:'Listening to',speaking:'Speaking to',greeting:'Greeting',busy:'Working beside'
}
export function motionCue(input:MotionState):MotionCue{
  const s=state(input),action=select(s)
  const side=leadSide(s,action)===1?'left':'right'
  const using=action==='wave'||action==='talk'||action==='reach'?'Lead with the '+side+' hand.':''
  const held=s.hands==='free'?'':s.hands==='both'?'Preserve both grips.':'Keep the '+s.hands+' hand fixed on its prop.'
  const other=s.partner==='visitor'?'the visitor':s.partner==='none'?'a companion':s.partner
  const interaction=s.interaction==='alone'?'':s.interaction==='busy'&&s.partner==='none'?'Focused on a task.':relation[s.interaction]+' '+other+'.'
  const prompt=['One adult islander.',interaction,taskText[s.task],actionText[action],using,held,tone[s.emotion],look[s.gaze],
    s.weather==='clear'&&action==='walk'?'Still air.':weather[s.weather],action==='walk'?'Keep each planted foot steady.':'Keep both feet planted.'].filter(Boolean).join(' ')
  return {version:1,...s,action,prompt}
}

const actions:ArmAction[]=['idle','walk','talk','wave','reach']
const speed={calm:.95,joy:1.12,wonder:.9,concern:.86,tired:.73}
const emphasis={calm:.97,joy:1.1,wonder:1.05,concern:.82,tired:.7}
const fresh=():MotionBlend=>({
  actor:'visitor',emotion:'calm',
  action:'idle',weights:{idle:1,walk:0,talk:0,wave:0,reach:0},hands:'free',lead:-1,
  strength:1,rate:1,offset:0,reachPhase:0,protected:false,guided:false
})

/** One instance per actor. The frame result is reused for both arms.
 * Ask for cue at export time only, to keep strings out of the solve. */
export class MotionIntent{
  private pose=fresh()
  private leadWeights=fresh().weights
  private last?:State
  private pending:ArmAction='idle'
  private held=0
  private gust=false
  private windyFor=0

  get cue(){return motionCue(this.last??{})}
  get current():MotionBlend{return this.pose}
  reset(){
    this.last=undefined
    this.pose=fresh()
    this.held=this.windyFor=0
    this.gust=false
  }
  weather(breeze:number,night:number,dt:number):State['weather']{
    const change=this.gust?breeze<.32:breeze>.50
    this.windyFor=change?this.windyFor+(dt>0&&dt<1?dt:0):0
    if(this.windyFor>=.26){
      this.gust=!this.gust
      this.windyFor=0
    }
    return this.gust?'wind':night>.64?'night':'clear'
  }
  step(input:MotionState,dt:number,guided=false):MotionBlend{
    const s=state(input),p=this.pose
    const first=!this.last||this.last.actor!==s.actor||!Number.isFinite(dt)||dt<0||dt>.45
    if(!first&&dt===0)return p
    const action=select(s),delta=first?0:dt
    if(first||action!==this.pending){this.pending=action;this.held=0}
    this.held+=delta
    // Distinguish the silence between words from the end of a turn.
    // Safety reservations bypass the wait. Arriving at a table never
    // exposes a frame of old animation through the new contact.
    const hold=action==='idle'?.24:action==='walk'?.065:.105
    p.protected=protectedTask(s)
    p.guided=guided
    p.actor=s.actor
    p.emotion=s.emotion
    p.hands=s.hands
    if(first||this.held>=hold||p.protected||s.hands==='both')p.action=action
    p.lead=leadSide(s,p.action)
    const k=first?1:1-Math.exp(-delta*9.5)
    const attention=s.gaze==='partner'||s.gaze==='visitor'||s.gaze==='work'
    const occupied=s.hands!=='free'
    const response=s.interaction==='listening'&&attention?.13:s.interaction==='watching'&&s.emotion==='wonder'?.09:0
    // Integrate two equal stages together. The shown gesture inherits its
    // current velocity when interrupted, even partway through a release.
    const t=delta*15,decay=first?0:Math.exp(-t)
    for(const key of actions){
      const answer=p.action==='idle'?(key==='talk'?response:key==='idle'?1-response:0):+(p.action===key)
      const ahead=this.leadWeights[key]-answer
      p.weights[key]=answer+(p.weights[key]-answer+t*ahead)*decay
      this.leadWeights[key]=answer+ahead*decay
    }
    // Integrate speed changes rather than retiming the whole timeline.
    // Multiplying a large world clock by rate would jump between poses.
    const weather=s.weather==='wind'?.88:s.weather==='rain'?.79:s.weather==='night'?.93:1
    const tempo=speed[s.emotion]*weather*(s.interaction==='listening'?.88:1)
    const strength=emphasis[s.emotion]*weather*(occupied?.94:1)*(attention?1:.94)
    p.strength+=k*(strength-p.strength)
    p.rate+=k*(tempo-p.rate)
    p.offset=first?0:p.offset+delta*(p.rate-1)
    const reach=s.task==='write'?.48:s.task==='read'?.32:s.task==='inspect'?.69:.84
    p.reachPhase+=k*(reach-p.reachPhase)
    this.last=s
    return p
  }
}
