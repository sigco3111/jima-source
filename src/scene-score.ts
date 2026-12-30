// Both films are timed from the animation clock. A late decode or a resumed
// dive enters inside its phrase, never with a second pickup over the glint.
export type SceneCue='key'|'ray'
type ReadCue=(name:SceneCue,signal:AbortSignal)=>Promise<AudioBuffer>
const cuts={
  key:{lead:.52,tail:6.56,release:.87},
  ray:{lead:.76,tail:11.75,release:2.25}
}

export class SceneScore {
  readonly bed:GainNode
  private readonly c:AudioContext
  private readonly output:GainNode
  private readonly read:ReadCue
  private readonly stop=new AbortController()
  private readonly takes=new Map<SceneCue,AudioBuffer|null>()
  private shot?:{name:SceneCue,age:number,source:AudioBufferSourceNode,volume:GainNode}

  constructor(c:AudioContext,output:GainNode,read:ReadCue){
    this.c=c
    this.output=output
    this.read=read
    this.bed=c.createGain()
    this.bed.connect(output)
  }

  warm(name:SceneCue){
    if(this.stop.signal.aborted||this.takes.has(name))return
    this.takes.set(name,null)
    void this.read(name,this.stop.signal).then(buffer=>{
      if(!this.stop.signal.aborted&&Math.abs(buffer.duration-cuts[name].tail)<.02)
        this.takes.set(name,buffer)
    }).catch(()=>{ /* An absent private take leaves the island music alone. */ })
  }

  frame(ray:number,key:number,notBefore=0){
    const name=key>0?'key':'ray',age=key>0?key:ray
    const {lead,tail,release}=cuts[name]
    const now=this.c.currentTime
    if(this.shot){
      if(this.shot.name===name&&age>=this.shot.age-.002&&age<lead+tail+release+.15){
        this.shot.age=age
        return
      }
      this.clear()
    }
    if(age<0||age>=lead+tail-.15||this.stop.signal.aborted)return
    this.warm(name)
    const buffer=this.takes.get(name)
    if(!buffer)return
    // Headroom for a clean cut when loading a save halfway into a shot.
    const wait=Math.max(.1,lead-age,notBefore-now),offset=Math.max(0,age+wait-lead)
    if(offset>=buffer.duration-.12)return
    const at=now+wait,until=at+buffer.duration-offset
    const bed=this.bed.gain
    this.pin(now)
    bed.linearRampToValueAtTime(0,at-.045)
    bed.setValueAtTime(0,until+.075)
    bed.linearRampToValueAtTime(1,until+.075+release)
    const c=this.c,source=c.createBufferSource(),volume=c.createGain()
    volume.gain.setValueAtTime(0,at)
    volume.gain.linearRampToValueAtTime(.54,at+.055)
    volume.connect(this.output)
    source.buffer=buffer
    source.connect(volume)
    this.shot={name,age,source,volume}
    source.start(at,offset)
  }

  private pin(now:number){
    const p=this.bed.gain,value=p.value
    if(p.cancelAndHoldAtTime)p.cancelAndHoldAtTime(now)
    else p.cancelScheduledValues(now)
    p.setValueAtTime(value,now)
  }

  clear(){
    if(!this.shot)return
    const {source,volume}=this.shot
    source.stop()
    source.disconnect()
    volume.disconnect()
    this.shot=undefined
    const now=this.c.currentTime
    this.pin(now)
    this.bed.gain.linearRampToValueAtTime(1,now+.24)
  }

  // Once the player takes the current, leave only the water and wake.
  // The rescue prepares a fresh player under the white veil.
  depart(){
    this.clear()
    const now=this.c.currentTime
    this.pin(now)
    this.bed.gain.linearRampToValueAtTime(0,now+2.65)
  }

  dispose(){
    this.stop.abort()
    this.clear()
    this.bed.disconnect()
    this.takes.clear()
  }
}
