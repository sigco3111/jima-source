import {clamp,mix,smooth} from './math.ts'

export type Viseme={open:number,round:number,spread:number}
type Track={frames:Float32Array,phrases:Float32Array,step:number,seconds:number}
const closed:Viseme={open:0,round:0,spread:0}

// Estimate vowel aperture and lip shape, without a phoneme service. Low
// energy voiced sounds tend to be round, bright vowels wide, and unvoiced
// fricatives have plenty of treble but very little jaw travel. The speaker's
// own 94th percentile sets the level, keeping a plosive from dimming a line.
export function speechTrack(samples:Float32Array,rate:number):Track{
  const hop=Math.max(1,Math.round(rate*.01))
  const n=Math.ceil(samples.length/hop)
  const a=1-Math.exp(-2*Math.PI*640/rate),b=1-Math.exp(-2*Math.PI*2250/rate)
  // The one-pole residual shrinks more per sample at 24 kHz than at
  // the mixer rate. Normalize its slope below the crossover so Web
  // Audio resampling keeps the same vowel and consonant shapes.
  const trebleGain=.62*(b/(1-b)*rate/(2*Math.PI*2250))**2
  const levels=new Float32Array(n),keys=new Float32Array(3*n)
  let low=0,mid=0
  for(let i=0;i<n;i++){
    const end=Math.min(samples.length,(i+1)*hop)
    let total=0,base=0,high=0
    for(let j=i*hop;j<end;j++){
      const x=samples[j]
      low+=a*(x-low)
      mid+=b*(x-mid)
      total+=x*x
      base+=low*low
      high+=(x-mid)*(x-mid)
    }
    levels[i]=Math.sqrt(total/hop)
    const bass=base/(total+1e-9),treble=trebleGain*high/(total+1e-9)
    keys[i*3]=1-.88*smooth(.09,.34,treble)
    keys[i*3+1]=smooth(.48,.93,bass)*(1-smooth(.01,.13,treble))
    keys[i*3+2]=smooth(.018,.14,treble)*(1-.38*smooth(.24,.45,treble))
  }
  const peak=Math.max(.002,levels.slice().sort()[Math.floor(.94*n)]||0)
  const frames=new Float32Array(keys.length),phrases=new Float32Array(n)
  for(let i=0;i<n;i++){
    const power=levels[i]/peak
    const voiced=smooth(.028,.18,power)*smooth(.00065,.0018,levels[i])
    const round=keys[i*3+1]*voiced
    // A quiet hum should gather the corners without opening the jaw
    // as far as a full vowel. Leave room for the actor's own smile.
    const emphasis=smooth(.1,1.04,Math.sqrt(power))
    keys[i*3]*=voiced*(.14+.67*emphasis)*(1-(.49-.22*emphasis)*round)
    keys[i*3+1]=.85*round
    keys[i*3+2]*=.21*voiced
    levels[i]=voiced
  }
  // Keep short closures on the jaw while the corners anticipate the
  // next syllable. A separate phrase envelope carries the gesture over
  // a closed consonant, then eases into listening on a longer breath.
  for(let i=0;i<n;i++){
    let jaw=0,round=0,spread=0,phrase=0
    for(let j=Math.max(0,i-9);j<=Math.min(n-1,i+9);j++){
      const d=Math.abs(i-j)
      if(d<4)jaw+=(4-d)*keys[j*3]
      if(d<7){
        round+=(7-d)*keys[j*3+1]
        spread+=(7-d)*keys[j*3+2]
      }
      phrase+=(10-d)*levels[j]
    }
    frames[i*3]=jaw/16
    frames[i*3+1]=round/49
    frames[i*3+2]=spread/49
    phrases[i]=smooth(.04,.71,phrase/100)
  }
  return {frames,phrases,step:hop/rate,seconds:samples.length/rate}
}

export function speechShape(track:Track,t:number):Viseme{
  if(t<0||t>=track.seconds)return closed
  const {frames,step}=track
  const at=(t+.012)/step,i=Math.floor(at),f=at-i
  const end=smooth(track.seconds,track.seconds-.06,t)*smooth(0,.048,t)
  function key(k:number){
    const j=3*i+k
    return end*mix(frames[j]??0,frames[j+3]??0,f)
  }
  return {open:key(0),round:key(1),spread:key(2)}
}

type Voice={id:number,track:Track,start:number,ctx:BaseAudioContext}
let voice:Voice|undefined,pending=-1
// Each speaker owns the tail of their previous caption. A new speaker
// must never re-enable a stale reading timer on the previous speaker.
const tails=new Map<number,number>()
const silence={speaking:0,shape:closed}
export function waitingForVoice(id:number){return id>=0&&pending===id}
export function hasRecording(id:number){return voice?.id===id}
export const closedLips:Readonly<Viseme>=closed

export function awaitLipSync(id:number){
  stopLipSync()
  pending=id
  tails.delete(id)
}
export function startLipSync(id:number,audio:AudioBuffer,ctx:BaseAudioContext,start:number){
  awaitLipSync(id)
  if(id<0)return
  voice={id,track:speechTrack(audio.getChannelData(0),audio.sampleRate),ctx,start}
  pending=-1
}
export function stopLipSync(cancelPending=false){
  if(voice)tails.set(voice.id,8.28)
  else if(cancelPending&&pending>=0)tails.set(pending,8.28)
  voice=undefined
  pending=-1
}

// Undefined preserves caption-only and incidental speech. A closed pose
// suppresses procedural syllables during loading or a pause in a voiced line.
export function sampleLipSync(id:number,dt:number,caption=0){
  if(id<0)return
  if(id===pending)return silence
  if(voice?.id===id){
    const t=voice.ctx.currentTime-voice.start
    if(voice.ctx.state!=='running'||t<0||t>=voice.track.seconds)return silence
    const shape=speechShape(voice.track,t)
    // Sample both performances against the mixer. A held world frame,
    // slow render or seek must not accumulate any release lag.
    const {phrases,step,seconds}=voice.track
    const at=t/step,i=Math.floor(at)
    const speaking=mix(phrases[i]??0,phrases[i+1]??0,at-i)*smooth(0,.075,t)*smooth(seconds,seconds-.085,t)
    return {speaking,shape}
  }
  let left=tails.get(id)
  if(left!==undefined){
    // An authored line may have time left on its eight-second reading
    // estimate after the actual recording stops. Never restart that line.
    // As soon as it clears, allow only the body gesture to settle.
    if(!caption)left=Math.min(.28,left)
    left-=clamp(dt)
    if(left<=0)tails.delete(id)
    else tails.set(id,left)
    return silence
  }
}
