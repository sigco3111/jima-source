import {lumaBeds,lumaHalls} from './luma-plan.ts'
import {random,smooth} from './math.ts'
import {shelfBiome} from './shelf.ts'

type Point={x:number,z:number}
export type Hearth=Point & {firing:()=>boolean}
type Colour='cup'|'paper'|'glass'|'wood'|'reeds'|'water'|'wind'|'embers'|'stoke'
type Place=Point & {colour:Colour,level:number}
type Voice=Place & {volume:GainNode,pan:StereoPannerNode,sources:AudioBufferSourceNode[],end:number}
const trades=['cup','paper','glass','water'] as const
const distance=(a:Point,b:Point)=>(a.x-b.x)**2+(a.z-b.z)**2

// The four halls have a public passage at both ends. Use the floor plan,
// including its orientation, rather than testing against rendered meshes.
export function hallAt(p:Point){
  for(let i=0;i<lumaHalls.length;i++){
    const a=lumaHalls[i]
    if(Math.abs(p.x-a.x)<a.w/2&&Math.abs(p.z-a.z)<a.d/2)return i
  }
  return -1
}

function street(p:Point,hall:number,night:number,roll:number):Place|undefined{
  const quiet=roll<.14+.86*night
  if(hall!==-1){
    const a=lumaHalls[hall]
    return {x:a.x+a.face*(quiet?3.9:-3.03),z:a.z+a.face*1.74,
      colour:quiet?'wood':trades[hall],level:.73}
  }
  // An open passage throws a little of a room's sound onto the street.
  // No direct sound through the solid flanks or from behind a door jamb.
  let near=115,source:Place|undefined
  for(let i=0;i<lumaHalls.length;i++){
    const a=lumaHalls[i],dx=p.x-a.x,dz=Math.abs(p.z-a.z)-a.d/2
    if(dz<0||Math.abs(dx)>1.5+dz)continue
    const d=dx*dx+dz*dz
    if(d<near){
      near=d
      source={x:a.x,z:a.z+Math.sign(p.z-a.z)*a.d/2,colour:quiet?'wood':trades[i],level:.53}
    }
  }
  // In a courtyard the local tree can be closer than any door.
  for(const [x,z] of lumaBeds){
    const d=(p.x-x)**2+(p.z-z)**2
    if(d<near*.78){near=d;source={x,z,colour:'reeds',level:.81}}
  }
  return source
}

// A single short sound at a time, with long silences. Only the white
// excitation is shared with the existing wash. No looping district nodes.
export class DistrictSound{
  private readonly dice=random(0x51ed4701)
  private active?:Voice
  private due=0
  private last=-Infinity
  private hot=false

  private readonly c:BaseAudioContext
  private readonly bus:AudioNode
  private readonly tile:AudioBuffer
  constructor(c:BaseAudioContext,bus:AudioNode,tile:AudioBuffer){
    this.c=c
    this.bus=bus
    this.tile=tile
  }

  // Calls at pause, mute, hide and film cuts must also retire any grains
  // scheduled ahead of the playhead, even on a quick pause and resume.
  hush(cut=false){
    const v=this.active,now=this.c.currentTime
    if(v&&now<v.end){
      if(cut)v.pan.disconnect()
      else{
        v.volume.gain.cancelScheduledValues(now)
        v.volume.gain.setTargetAtTime(0,now,.006)
      }
      for(const s of v.sources)s.stop(now+(cut?0:.04))
    }
    this.active=undefined
    this.last=-Infinity
  }

  private place(v:Voice,p:Point,right:Point,start=false){
    const d=Math.sqrt(distance(v,p))
    const bearing=((v.x-p.x)*right.x+(v.z-p.z)*right.z)/Math.max(1.25,d)
    const pan=.71*bearing,level=v.level*smooth(15,8,d)/(1+.019*d*d)
    if(start){
      v.volume.gain.value=level
      v.pan.pan.value=pan
    }else{
      v.volume.gain.setTargetAtTime(level,this.c.currentTime,.065)
      v.pan.pan.setTargetAtTime(pan,this.c.currentTime,.062)
    }
  }

  private play(site:Place,p:Point,right:Point){
    const c=this.c,now=c.currentTime,volume=c.createGain(),pan=c.createStereoPanner()
    const v:Voice={...site,volume,pan,sources:[],end:now}
    this.active=v
    this.place(v,p,right,true)
    volume.connect(pan).connect(this.bus)
    const rate=.88+.25*this.dice(),stretch=.84+.32*this.dice()
    // Brief bands of noise, independently offset so even the cup settling
    // against its saucer has no sustained pitch. Slow attacks for wind.
    const brush=(at:number,len:number,hz:number,amp:number,attack:number,q=1,sweep=1)=>{
      const s=c.createBufferSource(),b=c.createBiquadFilter(),g=c.createGain()
      s.buffer=this.tile
      b.type='bandpass'
      b.frequency.value=hz*rate
      b.Q.value=q
      const t=now+.004+at*stretch,end=t+len*stretch
      if(sweep!==1){
        b.frequency.setValueAtTime(hz*rate,t)
        b.frequency.exponentialRampToValueAtTime(hz*rate*sweep,end)
      }
      if(attack<.025){
        g.gain.setValueAtTime(0,t)
        g.gain.linearRampToValueAtTime(amp,t+attack*stretch)
        g.gain.exponentialRampToValueAtTime(.00001,end)
      }else{
        // Irregular air pressure and cloth contact. Round off both edges
        // instead of building every breeze to the same sharp transient.
        const shape=new Float32Array(48)
        for(let i=1;i<47;i++){
          const u=i/47
          shape[i]=amp*(.44+.54*this.dice())*smooth(0,attack/len,u)*smooth(1,attack/len,u)
        }
        g.gain.setValueCurveAtTime(shape,t,end-t)
      }
      s.connect(b).connect(g).connect(volume)
      s.start(t,this.dice()*(this.tile.duration-len*stretch))
      s.stop(end)
      v.sources.push(s)
      v.end=Math.max(end,v.end)
    }
    switch(site.colour){
      case 'wood':
        brush(0,.31,302,.073,.067,4.8,.85)
        brush(.059,.16,706,.078,.006,5.8)
        brush(.132,.13,599,.054,.006,4)
        brush(.263,.25,195,.083,.004,1.7)
        break
      case 'cup':
        brush(0,.089,1226,.026,.033)
        brush(.062,.154,3964,.138,.001,14)
        brush(.063,.19,544,.092,.004,2.4)
        brush(.109,.102,2745,.067,.002,10)
        break
      case 'glass':
        brush(0,.24,1597,.027,.065,2.4,.62)
        brush(.036,.224,2564,.012,.078)
        brush(.264,.349,1095,.024,.095,1.9,1.49)
        break
      case 'paper':
        brush(0,.253,2267,.019,.121)
        brush(.087,.107,3446,.019,.008,1.5)
        brush(.216,.194,794,.043,.035)
        brush(.361,.084,1297,.029,.005)
        break
      case 'water':
        brush(0,.53,461,.028,.129)
        brush(.006,.072,2085,.053,.001,2)
        brush(.032,.15,905,.098,.005,4,1.52)
        brush(.152,.073,2840,.032,.002,1.5)
        brush(.317,.116,1560,.054,.005,4,1.36)
        break
      case 'reeds':
        brush(0,1.23,1160,.022,.33,1.26,.79)
        brush(.092,.86,2921,.01,.46)
        brush(.807,.52,1863,.011,.18)
        break
      case 'wind':
        brush(0,2.18,245,.039,.87,.72,1.19)
        brush(.104,1.67,1002,.013,.72,1.1,.67)
        break
      case 'stoke':
        brush(0,2.84,208,.054,.89,.61,1.13)
        brush(.28,2.43,592,.024,1.28,1.15,1.32)
        brush(.635,.047,2343,.059,.002)
        brush(.736,.062,1652,.039,.002)
        brush(1.57,.051,2594,.046,.001)
        break
      case 'embers':
        brush(0,.97,548,.021,.314)
        brush(.094,.043,1703,.055,.002)
        brush(.127+.075*this.dice(),.036,3519,.025,.001)
        brush(.55+.13*this.dice(),.056,927,.043,.003)
    }
  }

  listen(t:number,p:Point,right:Point,phase:number,hall:number,fire?:Hearth){
    const hot=!!fire&&fire.firing()
    const nearby=fire&&hall===-1&&distance(p,fire)<64
    if(t<this.last||t>this.last+1){
      this.hush()
      this.due=t+1.3+this.dice()*2.4
      this.hot=hot // No replay of a firing on save restore.
    }
    this.last=t
    const stoke=nearby&&hot&&!this.hot
    this.hot=hot
    if(this.active&&this.c.currentTime<this.active.end){
      if(!stoke){this.place(this.active,p,right);return}
      this.hush()
      this.last=t
    }
    this.active=undefined
    if(t<this.due&&!stoke)return
    const night=smooth(.53,.96,phase)
    this.due=t+(5.3+this.dice()*8.6)*(1+.74*night)
    const region=shelfBiome(p.x,p.z)
    let site:Place|undefined
    if(nearby){
      site={x:fire.x,z:fire.z,colour:stoke?'stoke':'embers',level:.88}
    }else if(region==='city'){
      site=street(p,hall,night,this.dice())
    }else if(region!=='salt'){
      const angle=this.dice()*Math.PI*2
      const colour=region==='ridge'?'wind':region==='marsh'&&this.dice()<.54?'water':'reeds'
      site={x:p.x+Math.cos(angle)*4.7,z:p.z+Math.sin(angle)*4.7,colour,level:1.09-night*.29}
    }
    if(site)this.play(site,p,right)
  }
}
