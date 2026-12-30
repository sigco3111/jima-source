import type {ResidentVoice,VoiceOptions} from './resident-voice.ts'
import {havenNames,speakingNames} from './haven-cast.ts'
import {voiceModel} from './edge-options.ts'
import {awaitLipSync,startLipSync,stopLipSync} from './voice-lips.ts'
import {ready,renderLine} from './edge-kokoro.ts'

// Captions remain visible if the local cast cannot be loaded or a line is skipped.
export function phrases(text:string){
  // First thought starts playing while the worker renders the next. Group
  // short fragments so an interjection retains its natural intonation.
  const parts:string[]=[]
  for(const s of text.split(/(?<=[.!?…])\s+/)){
    const last=parts.at(-1)
    if(last&&(last.length<17||(parts.length>1&&last.length+s.length<42)))parts[parts.length-1]=last+' '+s
    else parts.push(s)
  }
  return parts
}

export function edgeVoice({output,quiet,volume,enabled=false,onChange,onPlayback}:VoiceOptions):ResidentVoice{
  type Line={started:boolean,finish:(reason:'end'|'skip'|'unavailable')=>void}
  let active:Line|undefined
  const stop=()=>active?.finish('skip')
  function setEnabled(value:boolean){
    if(enabled===value)return
    enabled=value
    if(!enabled)stop()
    onChange?.(enabled)
  }
  function audible(){
    return enabled&&!quiet()&&!document.hidden&&volume()>0&&output()?.context.state==='running'
  }
  function tick(){if(active&&!audible())stop()}

  async function say(actor:string,text:string,abort?:AbortSignal){
    if(abort?.aborted)return 0
    stop()
    if(!speakingNames.has(actor)||!text.trim()||text.length>240||!audible())return 0
    const out=output()
    if(!out)return 0
    const controller=new AbortController(),{signal}=controller
    let source:AudioBufferSourceNode|undefined
    const id=havenNames.indexOf(actor)
    const line:Line={started:false,finish(reason){
      if(active!==line)return
      active=undefined
      controller.abort()
      if(source){
        source.onended=null
        if(line.started&&reason!=='end')source.stop()
        source.disconnect()
      }
      if(line.started)onPlayback?.(false)
      stopLipSync(reason!=='unavailable')
    }}
    active=line
    awaitLipSync(id)
    abort?.addEventListener('abort',stop,{signal})
    document.addEventListener('visibilitychange',tick,{signal})
    window.addEventListener('pagehide',stop,{signal})
    out.context.addEventListener('statechange',tick,{signal})
    const parts=phrases(text)
    function play(audio:Float32Array,part:number):number{
      if(signal.aborted||!audible())return 0
      let energy=0,count=0,peak=0
      for(const sample of audio){
        const a=Math.abs(sample)
        peak=Math.max(peak,a)
        if(a>.01){energy+=a*a;count++}
      }
      if(!count||!Number.isFinite(peak))return 0
      const scale=Math.min(1.16,.62/peak,.093*Math.sqrt(count/energy))
      const ctx=out!.context,buffer=ctx.createBuffer(1,audio.length,24000)
      const pcm=buffer.getChannelData(0)
      for(let i=0;i<audio.length;i++)pcm[i]=audio[i]*scale
      const clip=source=ctx.createBufferSource()
      clip.buffer=buffer
      clip.connect(out!)
      const start=ctx.currentTime
      clip.start(start)
      if(!line.started)onPlayback?.(true)
      line.started=true
      startLipSync(id,buffer,ctx,start)
      const next=parts[part+1]
      const pending=next?renderLine(actor,next,signal).catch(()=>undefined):undefined
      clip.onended=async()=>{
        if(signal.aborted)return
        if(!pending){line.finish('end');return}
        clip.disconnect()
        source=undefined
        awaitLipSync(id)
        const audio=await pending
        if(signal.aborted)return
        try{if(audio&&play(audio,part+1))return}catch{}
        line.finish('end')
      }
      return buffer.duration
    }
    try{
      if(!ready()&&!await voiceModel.wait(signal,12000))return 0
      const first=await renderLine(actor,parts[0],signal)
      const duration=first?play(first,0):0
      if(duration)return duration+parts.slice(1).join(' ').length/15
    }catch{ /* Keep the caption on screen. */ }
    finally{if(!line.started)line.finish('unavailable')}
    return 0
  }

  return {say,stop,tick,setEnabled,get enabled(){return enabled},get muted(){return quiet()},
    get pending(){return !!active&&!active.started},get speaking(){return !!active?.started},
    get busy(){return !!active}}
}
