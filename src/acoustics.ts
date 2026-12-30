import {Vector3,type PerspectiveCamera} from 'three'
import {mix,smooth} from './math.ts'
import {wharf} from './turtle-route.ts'
import {GUARD,guardian} from './map.ts'
import news from '../assets/news.mp3'
import storm from '../assets/storm.mp3'
import canopy from '../assets/canopy.mp3'
import lagoon from '../assets/lagoon.mp3'
import momo from '../assets/momo.mp3'

const clips={news,storm,canopy,lagoon,momo,report:typeof __DUB__==='string'?__DUB__:''}
type Name=keyof typeof clips
type Voice={src:AudioBufferSourceNode,volume:GainNode,where:PannerNode}
const vec=(x=0,y=0,z=0)=>new Vector3(x,y,z)

function follow(param:AudioParam,to:number,t:number,decay=.026){
  param.setTargetAtTime(to,t,decay)
}
function place(p:PannerNode|AudioListener,v:Vector3,t:number,first=false){
  for(const k of ['X','Y','Z'] as const){
    const a=p[`position${k}`],val=k==='X'?v.x:k==='Y'?v.y:v.z
    if(first)a.setValueAtTime(val,t)
    else follow(a,val,t)
  }
}

/** News and weather are locked to film time. Island calls stay attached
 * to sources, even when the listener turns during a sound. */
export class WildSound{
  private streams:Partial<Record<Name,AudioBuffer>>={}
  private playing=new Set<Voice>()
  private shore?:Voice
  private print:GainNode
  private dialog:GainNode
  private weather:GainNode
  private open:BiquadFilterNode
  private synced=Infinity
  private take:AudioBufferSourceNode[]=[]
  private nextChirp=0
  private phase=0
  private age=-10
  private hush=0
  private throat=vec()
  private watch=vec()
  private up=vec()
  private nearest=vec()
  private answer=0
  private roosts=[vec(-12.8,4,17.71),vec(6.81,4.6,8.81),vec(-4.4,4,15),vec(14,6,-7),vec(14.84,5,6.6),vec(29,4.5,-5),vec(37,3,3)]
  readonly c:AudioContext
  constructor(c:AudioContext,destination:AudioNode,world:AudioNode=destination){
    this.c=c
    this.open=c.createBiquadFilter()
    this.open.type='lowpass'
    this.open.Q.value=-5
    this.open.frequency.value=17000
    this.open.connect(world)
    this.print=c.createGain()
    this.print.gain.value=.9
    this.print.connect(destination)
    this.dialog=c.createGain()
    this.dialog.gain.value=.89
    const tv=c.createBiquadFilter()
    tv.type='peaking'
    tv.frequency.value=2240
    tv.gain.value=1.6
    this.dialog.connect(tv).connect(destination)
    this.weather=c.createGain()
    this.weather.gain.value=.56
    this.weather.connect(destination)
    for(const name of Object.keys(clips) as Name[]){
      if(!clips[name])continue
      const bytes=Uint8Array.from(atob(clips[name].slice(clips[name].indexOf(',')+1)),ch=>ch.charCodeAt(0))
      c.decodeAudioData(bytes.buffer).then(b=>{this.streams[name]=b}).catch(()=>{})
    }
  }
  private source(b:AudioBuffer){
    const s=this.c.createBufferSource()
    s.buffer=b
    return s
  }
  film(t:number|null,print=false){
    const now=this.c.currentTime
    if(t===null||document.hidden||this.c.state!=='running'){
      if(this.take.length){
        for(const s of this.take)s.stop(now+.09)
        follow(this.print.gain,0,now,.014)
        follow(this.weather.gain,0,now,.014)
        follow(this.dialog.gain,0,now,.014)
        this.take=[]
      }
      this.synced=Infinity
      return
    }
    const {news,storm,report}=this.streams
    const tracks=print?(report?[[report,this.print,0]] as const:null):
      (news&&storm?[[news,this.dialog,.09],[storm,this.weather,10.78]] as const:null)
    if(!tracks)return
    const drift=now-this.synced-t
    if(Math.abs(drift)<(print?.092:.29))return
    this.synced=now-t
    for(const s of this.take)s.stop()
    this.take=[]
    this.print.gain.setValueAtTime(.90,now)
    this.dialog.gain.setValueAtTime(.81,now)
    this.weather.gain.setValueAtTime(.57,now)
    for(const [b,dest,begin] of tracks){
      if(t>=begin+b.duration)continue
      const s=this.source(b)
      s.connect(dest)
      s.start(now+Math.max(0,begin-t),Math.max(0,t-begin))
      this.take.push(s)
    }
  }
  private voice(name:Name,position:Vector3,gain:number,offset=0,duration=0,rate=1):Voice|undefined{
    const sound=this.streams[name],c=this.c
    if(!sound||this.playing.size>7)return
    const src=this.source(sound),where=c.createPanner(),volume=c.createGain(),now=c.currentTime
    where.panningModel='HRTF'
    where.distanceModel='inverse'
    where.refDistance=name==='lagoon'?3.1:name==='canopy'?4.9:3.36
    where.rolloffFactor=1.04
    place(where,position,now,true)
    src.playbackRate.value=rate
    src.loop=name==='lagoon'
    src.connect(volume).connect(where).connect(this.open)
    const v={src,volume,where}
    volume.gain.setValueAtTime(0,now)
    volume.gain.linearRampToValueAtTime(gain,now+(src.loop?.69:.024))
    if(duration){
      const end=now+duration/rate
      volume.gain.setValueAtTime(gain,end-.091)
      volume.gain.linearRampToValueAtTime(0,end)
      src.start(now,offset,duration)
    }else src.start(now,offset)
    src.onended=()=>{
      this.playing.delete(v)
      src.disconnect();volume.disconnect();where.disconnect()
    }
    this.playing.add(v)
    return v
  }
  greet(nose:Vector3){
    if(this.c.currentTime<this.answer)return
    this.answer=this.c.currentTime+1.7
    this.voice('momo',nose,.425,3.84,2.6,1.046)
  }
  burble(p:Vector3){this.voice('momo',p,.32,6.87,2.05,.83)}
listen(t:number,camera:PerspectiveCamera,land:number,toSea:Vector3,indoors:boolean,phase:number){
    const c=this.c,now=c.currentTime,l=c.listener,p=camera.position
    if(!l.positionX)return
    place(l,p,now,this.age<0)
    for(const [k,d] of [['forward',camera.getWorldDirection(this.watch)],['up',this.up.setFromMatrixColumn(camera.matrixWorld,1)]] as const){
      follow(l[`${k}X`],d.x,now)
      follow(l[`${k}Y`],d.y,now)
      follow(l[`${k}Z`],d.z,now)
    }
    this.hush=mix(this.hush,+indoors,.26)
    follow(this.open.frequency,mix(15100,1170,this.hush),now,.125)
    this.nearest.set(p.x,.06,p.z).addScaledVector(toSea,1.66+land*.57)
    if(!this.shore)this.shore=this.voice('lagoon',this.nearest,.01)
    if(this.shore){
      place(this.shore.where,this.nearest,now)
      // The deck shelters the listener from close splashes. Keep the
      // broad surf and wind continuous all the way out onto the water.
      const offDeck=Math.max(0,wharf.start-p.z,p.z-wharf.end)
      const shelter=smooth(10,3,Math.hypot(p.x-wharf.x,offDeck))
      const ripple=smooth(8.8,0,land)*(.39-.28*this.hush)*(1-.46*shelter)
      follow(this.shore.volume.gain,ripple,now,.21)
    }
    if(t<this.age)this.nextChirp=this.answer=0
    if(t>=this.nextChirp&&this.streams.canopy){
      let best=Infinity
      let tree=this.roosts[0]
      for(const r of this.roosts){
        const d=p.distanceToSquared(r)+84*Math.sin(r.x*2.4+this.phase)
        if(d<best){best=d;tree=r}
      }
      const i=this.phase++
      const [at,length]=[[0,1.58],[2.44,2.5],[7.28,2.04],[12.91,1.65],[14.41,2.37],[5.1,2.17]][(i*5+2)%6]
      const amp=(.21+.061*Math.sin(1.629*i))*(1-this.hush*.63)*(1-.42*phase)
      this.voice('canopy',tree,amp,at,length,.815+.23*(.5+.5*Math.sin(i*17.65)))
      this.nextChirp=t+4.3+2.8*(1+Math.sin(i*9.457+.3))
    }
    const [x,z]=guardian.global(0,4.6)
    this.throat.set(x,GUARD.y+1.51,z)
    this.age=t
  }
  yawn(){
    const now=this.c.currentTime
    if(now<this.answer||this.age<0)return
    this.answer=now+3.7
    this.voice('momo',this.throat,.32,0,3.72,.859)
  }
}
