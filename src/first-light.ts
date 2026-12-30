import {SceneScore,type SceneCue} from './scene-score.ts'
import {levels} from './score-levels.ts'

declare const __PUBLIC__:boolean

export type ScoreZone='first-light'|'village'|'houses'|'ocean'|'storm'
type Load=(zone:ScoreZone,signal:AbortSignal)=>Promise<AudioBuffer>
type Loop={
  buffer:AudioBuffer,volume:GainNode,source?:AudioBufferSourceNode,
  start:number,offset:number,from:number,to:number,at:number,end:number,
  ride?:{node:GainNode,until:number}
}
const fall=2.4,rest=.15,rise=2.4

// Retain the active ramp through the cut sample. Cancelling its endpoint
// alone can expose the previous automation value for a single frame.
function retarget(gain:AudioParam,value:number,now:number){
  if(gain.cancelAndHoldAtTime)gain.cancelAndHoldAtTime(now)
  else gain.cancelScheduledValues(now)
  gain.setValueAtTime(value,now)
}

function level(loop:Loop,t:number){
  if(t>=loop.end)return loop.to
  if(t<=loop.at)return loop.from
  const u=(t-loop.at)/(loop.end-loop.at)
  return loop.from+(loop.to-loop.from)*u*u*(3-2*u)
}

// A queued recording keeps its first sample and a silent recording keeps
// its last heard playhead, even if the cleanup timer runs late.
function position(loop:Loop,t:number){
  const end=loop.to===0?Math.min(t,loop.end):t
  return (loop.offset+Math.max(0,end-loop.start))%loop.buffer.duration
}

// The private recordings have different dynamics. Keep their measured
// envelopes independent of the spatial fade, and bypass on another edit.
function scheduleRide(zone:ScoreZone,loop:Loop,start:number,offset:number,append=false){
  const ride=loop.ride
  if(!ride)return
  const {cut}=levels[zone],duration=loop.buffer.duration,param=ride.node.gain
  const scale=(i:number)=>10**(-cut[i%cut.length]/2000)
  const second=Math.floor(offset)
  const fraction=(offset-second)/(Math.min(second+1,duration)-second)
  if(!append){
    param.cancelScheduledValues(start)
    param.setValueAtTime(scale(second)*(1-fraction)+scale(second+1)*fraction,start)
  }
  const origin=start-offset
  for(let i=second+1;i<cut.length;i++)param.linearRampToValueAtTime(scale(i),origin+i)
  ride.until=origin+duration
  param.linearRampToValueAtTime(scale(0),ride.until)
}

// The score clock runs only while ashore and unpaused. Both loop positions
// and sequential fades use this clock, even when the device keeps rendering.
export class FirstLight {
  private readonly scenes?:SceneScore
  private readonly c:AudioContext
  private readonly bus:GainNode
  private readonly load:Load
  private readonly loops=new Map<ScoreZone,Loop>()
  private readonly offsets=new Map<ScoreZone,number>()
  private wanted:ScoreZone
  private target?:ScoreZone
  private pending?:{request:AbortController,finish:()=>void}
  private waiting:Promise<void>
  private since?:number
  private elapsed=0
  private notBefore=0
  private opening=0
  private cleanup?:number
  private recent?:{zone:ScoreZone,buffer:AudioBuffer,expiry:number}
  private paused=false
  private hidden=false
  private ashore=false
  private disposed=false

  constructor(c:AudioContext,master:GainNode,load:Load,initial:ScoreZone='first-light',scenes?:SceneScore){
    this.c=c
    this.bus=c.createGain()
    this.scenes=scenes
    this.bus.connect(scenes?.bed??master)
    this.load=load
    this.wanted=initial
    this.waiting=this.prepare()
  }

  get ready(){return this.waiting}

  region(zone:ScoreZone){
    if(this.disposed||this.wanted===zone)return
    this.wanted=zone
    this.pending?.request.abort()
    this.retire()
    const buffer=this.loops.get(zone)?.buffer??(this.recent?.zone===zone?this.recent.buffer:undefined)
    this.forgetRecent()
    // Cancel an unplayed destination immediately. During a slow decode
    // only the song the listener actually heard should return to level.
    const t=this.time(this.c.currentTime)
    if(this.target&&this.loops.get(this.target)!.start>t&&this.loops.size===2){
      for(const [id,loop] of this.loops)if(id!==this.target){
        this.select(id,loop.buffer)
        break
      }
    }
    if(buffer)this.select(zone,buffer)
    else if(!this.pending)this.waiting=this.prepare()
  }

  // Abort stale fetches. Decoding cannot be interrupted, so coalesce visits
  // during a decode into a single latest request. Keep the old mix until ready.
  private async prepare(){
    while(!this.disposed&&this.wanted!==this.target){
      const zone=this.wanted,request=new AbortController()
      let timer=0,buffer:AudioBuffer|undefined
      const timeout=new Promise<undefined>(resolve=>{
        this.pending={request,finish:()=>resolve(undefined)}
        timer=setTimeout(this.pending.finish,12000)
      })
      try{
        buffer=await Promise.race([this.load(zone,request.signal),timeout])
      }catch{ /* Local songs are optional. Retry on a later visit. */ }
      clearTimeout(timer)
      this.pending=undefined
      if(request.signal.aborted)continue
      if(!buffer||this.c.state==='closed'){
        request.abort()
        if(this.c.state!=='closed')this.sync()
        return
      }
      this.select(zone,buffer)
    }
  }

  arrive(notBefore=0,ray=-1,key=0){
    if(!this.ashore)this.notBefore=notBefore
    this.ashore=true
    this.sync()
    if(this.since===undefined)return
    if(this.scenes){
      if(this.wanted==='village')this.scenes.warm('ray')
      if(this.wanted==='ocean')this.scenes.warm('key')
      if(this.wanted==='storm')this.scenes.clear()
      else this.scenes.frame(ray,key,this.notBefore)
    }
    // Append one more pass before the loop seam. No per-frame gain writes.
    const now=this.c.currentTime
    for(const [zone,loop] of this.loops){
      if(!loop.ride||loop.ride.until>now+4)continue
      if(loop.ride.until<=now)scheduleRide(zone,loop,now,position(loop,this.time(now)))
      else scheduleRide(zone,loop,loop.ride.until,0,true)
    }
  }
  depart(){this.scenes?.depart()}
  hold(paused:boolean){this.paused=paused;this.sync()}
  visibility(hidden:boolean){this.hidden=hidden;this.sync()}

  private time(now:number){
    return this.elapsed+(this.since===undefined?0:Math.max(0,now-this.since))
  }

  private select(zone:ScoreZone,buffer:AudioBuffer){
    if(this.target===zone)return
    this.retire()
    const now=Math.max(this.c.currentTime,this.notBefore),t=this.time(now)
    let start=t
    for(const [id,loop] of this.loops){
      if(id===zone)continue
      const from=level(loop,t)
      if(!from){
        start=Math.max(start,loop.start)
        this.stop(loop)
        this.disconnect(loop)
        this.loops.delete(id)
        continue
      }
      loop.from=from
      loop.to=0
      loop.at=t
      loop.end=t+fall*from
      start=loop.end+rest
    }
    const previous=this.loops.get(zone)
    if(previous){
      // A reversal before the handoff keeps the outgoing source alive.
      // When already silent restart from its frozen playhead.
      const from=level(previous,t)
      if(!from){
        this.stop(previous)
        previous.offset=position(previous,t)
        previous.start=start
      }
      previous.from=from
      previous.to=1
      previous.at=from?t:start
      previous.end=previous.at+rise*(1-from)
    }else{
      const volume=this.c.createGain()
      const ride=Math.abs(buffer.duration-levels[zone].duration)<.002
        ?{node:this.c.createGain(),until:0}:undefined
      volume.connect(ride?.node??this.bus)
      ride?.node.connect(this.bus)
      const offset=this.offsets.get(zone)??0
      this.loops.set(zone,{buffer,volume,start,offset,from:0,to:1,at:start,end:start+(t?rise:.6),ride})
    }
    if(!t)this.opening=zone==='first-light'?8:0
    this.target=zone
    if(this.since===undefined)this.sync()
    else this.play(now,t)
  }

  private sync(){
    if(this.paused||this.hidden)this.scenes?.clear()
    // While restoring a different starting location, don't start the
    // preloaded beach recording just to interrupt it on decode.
    if(this.since===undefined&&!this.elapsed&&this.pending&&this.wanted!==this.target)return
    const run=this.ashore&&!this.paused&&!this.hidden&&!this.disposed&&!!this.target
    if(run===(this.since!==undefined))return
    const now=this.c.currentTime
    if(run){
      this.since=Math.max(now,this.notBefore)
      this.play(this.since,this.elapsed)
    }else{
      this.retire()
      this.elapsed=this.time(now)
      this.since=undefined
      clearTimeout(this.cleanup)
      this.forgetRecent()
      for(const loop of this.loops.values())this.stop(loop)
    }
  }

  private play(now:number,t:number){
    // Let the opening breathe once, then settle under voices and surf.
    const remaining=Math.max(0,this.opening-t),bus=this.bus.gain
    retarget(bus,.50+.24*remaining/8,now)
    if(remaining)bus.linearRampToValueAtTime(.50,now+remaining)
    for(const [zone,loop] of this.loops){
      const gain=loop.volume.gain
      retarget(gain,level(loop,t),now)
      // Pin the entire rest to zero. Otherwise Web Audio interpolates from
      // the request time to the first positive value of the incoming cue.
      if(loop.at>t)gain.setValueAtTime(0,now+(loop.at-t))
      for(let i=1;i<=48;i++){
        const at=i===48?loop.end:loop.at+(loop.end-loop.at)*i/48
        if(at>t)gain.linearRampToValueAtTime(level(loop,at),now+(at-t))
      }
      if(loop.source||loop.to===0&&t>=loop.end)continue
      const source=loop.source=this.c.createBufferSource()
      source.buffer=loop.buffer
      source.loop=true
      source.connect(loop.volume)
      const offset=position(loop,t),begin=now+Math.max(0,loop.start-t)
      scheduleRide(zone,loop,begin,offset)
      source.start(begin,offset)
    }
    this.retire()
  }

  // Only storage reclamation uses wall time. Native audio automation reaches
  // silence at the exact end of the fade even when the main thread is busy.
  private retire(){
    clearTimeout(this.cleanup)
    if(this.since===undefined||this.loops.size<2)return
    const remaining=this.loops.get(this.target!)!.start-this.time(this.c.currentTime)
    if(remaining>0){
      this.cleanup=setTimeout(()=>this.retire(),remaining*1000+20)
      return
    }
    for(const [zone,loop] of this.loops){
      if(zone===this.target)continue
      this.offsets.set(zone,position(loop,loop.end))
      this.stop(loop)
      this.disconnect(loop)
      this.loops.delete(zone)
      // A short walk back from the pier or a house often returns to the
      // square. Reuse one recording without keeping another player alive.
      // A different request, hiding the game or 20s of inactivity evicts it.
      if(this.loops.size===1&&!this.pending&&!this.disposed){
        this.forgetRecent()
        this.recent={zone,buffer:loop.buffer,expiry:setTimeout(()=>this.forgetRecent(),20000)}
      }
    }
  }

  private forgetRecent(){
    clearTimeout(this.recent?.expiry)
    this.recent=undefined
  }

  private disconnect(loop:Loop){
    loop.volume.disconnect()
    loop.ride?.node.disconnect()
  }

  private stop(loop:Loop){
    loop.source?.stop()
    loop.source?.disconnect()
    loop.source=undefined
  }

  dispose(){
    this.disposed=true
    this.forgetRecent()
    this.pending?.request.abort()
    this.pending?.finish()
    this.sync()
    for(const loop of this.loops.values())this.disconnect(loop)
    this.loops.clear()
    this.bus.disconnect()
    this.scenes?.dispose()
  }
}

export function prepareFirstLight(c:AudioContext,master:GainNode,initialZone:ScoreZone='first-light'){
  const pages=typeof __PAGES__!=='undefined'&&__PAGES__
  if((typeof __PAGES__==='undefined'||!__PAGES__)&&typeof __PUBLIC__!=='undefined'&&__PUBLIC__)return
  if((!pages&&location.protocol!=='http:')||!document.querySelector('meta[name="jima-score"][content="first-light"]'))return
  const load=async(zone:ScoreZone|SceneCue,signal:AbortSignal)=>{
    const audio=await fetch((pages?'./':'/')+zone+'.flac',{mode:'same-origin',credentials:'omit',signal})
    if(!audio.ok)throw Error('Score unavailable')
    const bytes=await audio.arrayBuffer()
    signal.throwIfAborted()
    return c.decodeAudioData(bytes)
  }
  return new FirstLight(c,master,load,initialZone,new SceneScore(c,master,load))
}
