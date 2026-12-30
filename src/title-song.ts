// The master bus owns mute, page visibility and the listener's volume.
// Decode the submitted 40-second stereo take once. The audio render thread
// loops from the first sample to the exclusive end without a timer or a seek.
export class TitleSong {
  private requested=false
  private buffer?:Promise<AudioBuffer>
  private playing?:{source:AudioBufferSourceNode,envelope:GainNode,start:number}
  private readonly context:AudioContext
  private readonly mix:GainNode
  private readonly encoded:string
  private released=0
  constructor(context:AudioContext,mix:GainNode,encoded:string){
    this.context=context
    this.mix=mix
    this.encoded=encoded
  }
  get quietAt(){return this.released}
  set(active:boolean){
    if(!this.encoded||active===this.requested)return
    this.requested=active
    const c=this.context
    if(!active){
      const song=this.playing
      if(song){
        this.playing=undefined
        const g=song.envelope.gain,now=c.currentTime
        if(now<=song.start){
          song.source.stop(now)
          return
        }
        const level=.78*Math.min(1,Math.max(0,now-song.start)/.32)
        if(g.cancelAndHoldAtTime)g.cancelAndHoldAtTime(now)
        else g.cancelScheduledValues(now)
        g.setValueAtTime(level,now)
        g.linearRampToValueAtTime(0,now+.384)
        song.source.stop(now+.384)
        this.released=now+.424
      }
      return
    }
    this.buffer??=this.decode()
    this.buffer.then(buffer=>{
      if(!this.requested||this.playing||c.state==='closed')return
      const source=c.createBufferSource(),envelope=c.createGain()
      source.buffer=buffer
      source.loop=true;source.loopStart=0;source.loopEnd=buffer.duration
      source.connect(envelope).connect(this.mix)
      source.onended=()=>{source.disconnect();envelope.disconnect()}
      const now=Math.max(c.currentTime,this.released)
      envelope.gain.value=0
      envelope.gain.setValueAtTime(0,now)
      envelope.gain.linearRampToValueAtTime(.78,now+.32)
      source.start(now)
      this.playing={source,envelope,start:now}
    }).catch(()=>{ /* A device without FLAC decoding can still play the island. */ })
  }
  private async decode(){
    const data=atob(this.encoded)
    const file=new Uint8Array(data.length)
    for(let i=0;i<file.length;i++)file[i]=data.charCodeAt(i)
    // Keep the native loop boundaries at 1,920,000 frames. Let the source
    // node resample continuously even when the device runs at 44.1 or 96 kHz.
    const decoder=this.context.sampleRate===48000||typeof OfflineAudioContext==='undefined'
      ?this.context:new OfflineAudioContext(2,1,48000)
    return decoder.decodeAudioData(file.buffer)
  }
}
