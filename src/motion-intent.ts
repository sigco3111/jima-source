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
  calm:'숨과 어깨가 고르게 가라앉는다.',
  joy:'가슴뼈를 가볍게 띄우며 반동을 준다.',
  wonder:'턱을 들고 놀란 듯 잠시 멈춘다.',
  concern:'몸을 살짝 숙이고 팔꿈치를 갈비뼈 가까이 둔다.',
  tired:'길게 내쉬며 어깨를 내린다.'
}
const look={ahead:'앞을 본다.',visitor:'손님 쪽을 본다.',partner:'시선으로 동행을 따라간다.',work:'작업대를 내려다본다.',sky:'하늘을 올려다본다.'}
const weather={clear:'바람 없는 곳에서 편히 선다.',wind:'맞바람에 가볍게 버틴다.',rain:'비를 피해 턱을 당긴다.',night:'어둑한 빛 속에서 조용히 움직인다.'}
const actionText={
  idle:'무게를 살짝 옮기며 쉰다.',
  talk:'대화하듯 손바닥 하나를 살짝 들어 보인다.',
  wave:'한 손을 어깨 높이로 들어 두 번 흔든다.',
  reach:'한쪽 팔뚝을 작업대 쪽으로 뻗고 닿기 전에 늦춘다.',
  walk:'편안한 반동으로 일정한 속도로 앞으로 걷는다.'
}
const taskText={
  idle:'',walk:'',wave:'',talk:'',reach:'',read:'펼친 책을 살핀다.',write:'짧은 글줄을 따라간다.',
  inspect:'작은 물건을 살펴본다.',watch:'먼 곳을 훑어본다.',carry:'짐을 고정한다.',
  drink:'컵 쥔 자세를 유지한다.',steer:'두 손바닥을 키에 둔다.',dance:'정해진 춤 자세를 유지한다.'
}
const relation={
  alone:'',watching:'Watching',listening:'듣는 중: ',speaking:'말하는 중: ',greeting:'Greeting',busy:'옆에서 일하는 중: '
}
export function motionCue(input:MotionState):MotionCue{
  const s=state(input),action=select(s)
  const side=leadSide(s,action)===1?'left':'right'
  const using=action==='wave'||action==='talk'||action==='reach'?'앞장서는 사람: '+side+' hand.':''
  const held=s.hands==='free'?'':s.hands==='both'?'두 손의 쥠을 모두 유지한다.':'유지: '+s.hands+' 손을 소품에 고정한다.'
  const other=s.partner==='visitor'?'손님':s.partner==='none'?'a companion':s.partner
  const interaction=s.interaction==='alone'?'':s.interaction==='busy'&&s.partner==='none'?'일에 집중하고 있다.':relation[s.interaction]+' '+other+'.'
  const prompt=['어른 섬 주민 한 명.',interaction,taskText[s.task],actionText[action],using,held,tone[s.emotion],look[s.gaze],
    s.weather==='clear'&&action==='walk'?'바람 없는 공기.':weather[s.weather],action==='walk'?'디딘 발을 각각 고정한다.':'두 발을 모두 디딘 채 유지한다.'].filter(Boolean).join(' ')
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
