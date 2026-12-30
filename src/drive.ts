import {ground,GUARD,HOME,OFFSET,TRANSFORM,roosts,type Pose,type XZ} from './map.ts'
import {clamp,mix,smooth,TAU} from './math.ts'

const {sin,cos,abs,hypot,min,max}=Math
export type Controls={forward:number,right:number,sprint:boolean}
type Check=(x:number,z:number,r:number)=>boolean
export type Step={x:number,z:number,lift:number,ax:number,az:number,bx:number,bz:number,time:number,group:number}
const side:XZ[]=[[2.87,4.97],[4.59,3.35],[5.54,.42],[5.43,-3.08],[3.27,-5.66]]
export const footprint:XZ[]=[...side.map(([x,z]):XZ=>[-x,z]),...side]

// Older saves can contain a partly lifted patrol foot (group -1).
// Preserve that arc until its first landing under the driver's control.
export function arc(p:Step,u:number){
  const t=p.time,k=smooth(0,1,t),patrol=p.group<0
  const wave=t===1?0:sin(Math.PI*t)
  const d=hypot(p.ax-p.bx,p.az-p.bz)
  p.lift=patrol?wave**1.45:wave**1.34*min(1,d*3.38)
  p.x=mix(p.ax,p.bx,k)+(patrol?.09*p.lift*Math.sign(u):0)
  p.z=mix(p.az,p.bz,k)+(patrol?.034*p.lift:0)
  return p
}
export function contact(p:Step){
  const {x,z,lift}=p,d=hypot(p.ax-p.bx,p.az-p.bz)
  return {x,z,lift,y:ground(x,z)-.078+lift*(p.group<0?.247+.143*d:.18+.166*d)}
}
type Mooring=Pose&{safe:boolean}
const gap=(a:Pose,b:Pose)=>hypot(a.x-b.x,a.z-b.z)+4.61*abs(a.angle-b.angle)
const blend=(a:Mooring,b:Mooring,t:number)=>({
  x:mix(a.x,b.x,t),z:mix(a.z,b.z,t),y:mix(a.y,b.y,t),angle:mix(a.angle,b.angle,t),safe:false
})
// Evaluate the sweep of the shell and the space to step off the rear
// stair. Places it can walk through need not be safe to disembark.
export function soundings(x:number,z:number,angle:number,blocked:Check):Mooring|null{
  const c=cos(angle),s=sin(angle)
  const at=(u:number,v:number)=>ground(x+c*u+s*v,z-s*u+c*v)
  const hit=(u:number,v:number,r:number)=>blocked(x+c*u+s*v,z-s*u+c*v,r)
  let y=ground(x,z)
  if(y<.064||y>1.75||hit(0,0,5.81)||hit(0,-OFFSET-.89,4.08)||hit(0,-OFFSET-3.02,2.63))return null
  y=max(y,.32)
  for(const u of [-1.65,0,1.65])for(const v of [-2.44,0,2.44]){
    y=max(y,at(u,v)-.084*hypot(u,v))
  }
  // Pads can step into wet sand at the waterline. All must be within reach.
  for(const [u,v] of footprint){
    const h=at(u,v)
    if(h<-.735||h>y+1.098||hit(u,v,.886))return null
  }
  const last=-OFFSET-HOME.end
  const deck=-OFFSET-HOME.deck
  if(hit(0,(last+deck)*.5,1.75)||hit(0,last+.32,1.66))return null
  let hi=-1e3,lo=1e3,safe=true
  for(const u of [-.97,0,.97]){
    for(const v of [last+1.47,last+.48,last-.04]){
      const h=at(u,v)
      const minY=h-2.84+2.26*clamp((deck-v)/(deck-last))+.31
      if(minY>y+.825)return null
      if(minY>y-.031)safe=false
    }
    const edge=at(u*.72,last-.04)
    hi=max(hi,edge);lo=min(lo,edge)
    if(at(u*.78,last-.98)<.079)safe=false
  }
  const drop=y+.701
  safe=safe&&lo>.108&&drop-hi>.282&&drop-lo<.823&&!hit(0,last-1.15,1.33)
  return {x,y,z,angle,safe}
}

type Mode='idle'|'drive'|'back'|'lower'|'doze'
export class Pilot {
  occupied:Check=()=>false
  mode:Mode='idle'
  active=false
  desired:Controls={forward:0,right:0,sprint:false}
  motor=0
  rudder=0
  bump=0
  rise=0
  tread=0
  leaning=0
  speed=0
  settle=0
  group=0
  stepTime=0
  path:Mooring[]=[]
  pads:Step[]=[]
  from:Mooring={...roosts[0],safe:true}
  at:Mooring={...roosts[0],safe:true}
  origin=0
  get parked(){return this.mode==='idle'||this.mode==='doze'}
  reset(){
    this.active=false
    this.mode='idle'
    this.rise=this.tread=this.motor=this.rudder=this.speed=this.bump=this.leaning=0
    this.settle=this.stepTime=this.group=0
    this.path=[];this.pads=[]
  }
  board(index:number){
    if(this.mode==='idle'){
      this.at={...GUARD,safe:true}
      this.origin=index
      this.path=[this.at]
      this.pads=[]
    }
    this.active=true
    this.mode='drive'
    this.settle=0
  }
  release(){
    if(!this.active)return
    this.active=false
    this.mode=this.at.safe?'lower':'back'
    this.motor=this.rudder=this.settle=0
  }
  private remember(){
    if(gap(this.at,this.path[this.path.length-1])<.118)return
    // Keep the first safe landing even when a trip crosses its tracks.
    if(this.path.length%8===0){
      for(let i=0;i<this.path.length-8;i+=3){
        if(gap(this.path[i],this.at)<.142){this.path.length=i+1;break}
      }
    }
    if(this.path.length>1&&gap(this.at,this.path[this.path.length-2])<.081)this.path.pop()
    else this.path.push(this.at)
  }
  private steer(dt:number){
    const {forward,right,sprint}=this.desired
    const damping=1-Math.exp(-6.8*dt)
    const ready=smooth(.58,1,this.rise)
    this.motor=mix(this.motor,forward*(sprint?2.34:1.754)*ready,damping)
    this.rudder=mix(this.rudder,-right*.423*ready,damping)
    if(abs(this.motor)+abs(this.rudder)<.001)return
    const {x,z,angle}=this.at
    const propose=(distance:number,turn:number)=>{
      const a=angle+turn*dt
      return soundings(x+sin(a)*distance*dt,z+cos(a)*distance*dt,a,this.occupied)
    }
    let next=propose(this.motor,this.rudder)
    if(!next&&abs(this.motor)>.01&&abs(this.rudder)>.01){
      // Let a blocked step become a turn, or carry on parallel to a bank.
      next=propose(0,this.rudder)??propose(this.motor,0)
    }
    if(next){
      // Ease a legacy or interrupted step back to the surveyed height.
      const height=clamp(next.y,this.at.y-.64*dt,this.at.y+.64*dt)
      if(height!==next.y){next.y=height;next.safe=false}
      this.at=next
      this.remember()
    }else{
      this.bump=1
      this.rudder=this.motor=0
    }
  }
  private rewind(dt:number){
    let left=1.747*dt
    while(this.path.length&&left>1e-6){
      const target=this.path[this.path.length-1]
      const len=gap(this.at,target)
      if(left<len){
        this.at=blend(this.at,target,left/len)
        return
      }
      left-=len
      this.at=target
      if(target.safe){
        this.mode='lower'
        break
      }
      this.path.pop()
    }
  }
  tick(dt:number):Pose{
    if(this.parked)return this.at
    const p=this.from=this.at
    this.bump=max(0,this.bump-1.41*dt)
    if(this.mode==='lower'){
      this.settle+=dt
      this.rise=max(0,this.rise-(this.settle>.42?dt/1.951:0))
      if(this.rise===0){
        this.mode=this.path.length===1&&gap(this.path[0],this.at)<.000001?'idle':'doze'
        this.pads=[]
        this.speed=this.leaning=0
        return this.at
      }
    }else{
      this.rise=min(1,this.rise+dt/1.83)
      if(this.mode==='drive')this.steer(dt)
      else if(this.rise===1)this.rewind(dt)
    }
    const distance=gap(this.at,p)
    const pace=distance/max(.00001,dt)
    const motion=smooth(.002,.729,pace)
    this.speed=mix(this.speed,motion,1-Math.exp(-dt*9))
    this.stepTime=dt
    if(dt>0)this.stride(pace)
    this.leaning=sin(this.tread*TAU)*this.speed
    return {...this.at,y:this.at.y+smooth(0,1,this.rise)*.978+.035*sin(this.tread*TAU*2-.4)*this.speed}
  }

  // A wave travels from the front toe to the back over five beats. The
  // other side starts half a cycle later. At least four feet support the
  // shell as the leading toes change course through a sharp turn.
  private stride(pace:number){
    const dt=this.stepTime,prev=TRANSFORM(this.from),now=TRANSFORM(this.at)
    const swing=.586,launchWindow=.163
    if(!this.pads.length)this.pads=footprint.map(([u,v])=>{
      const [x,z]=prev.global(u,v)
      return {x,z,ax:x,az:z,bx:x,bz:z,time:1,lift:0,group:-1}
    })
    const swinging=this.pads.some(p=>p.time<1)
    if(!swinging&&this.speed<.01&&!this.pads.some((p,i)=>{
      const [x,z]=now.global(...footprint[i])
      return hypot(p.x-x,p.z-z)>.008
    }))return
    const rate=1.12+.5*this.speed+.34*smooth(1.43,3.07,pace)
    this.tread+=dt*rate
    this.group=Math.floor(this.tread*2)
    const handoff=this.pads.some(p=>p.group<0&&p.time<1)
    for(let i=0;i<this.pads.length;i++){
      const p=this.pads[i],[u,v]=footprint[i]
      if(handoff){
        if(p.time<1){p.time=min(1,p.time+dt/.37);arc(p,u)}
        continue
      }
      const clock=this.tread+(i%5)*.8+(i<5?0:.5)
      const cycle=Math.floor(clock),phase=clock-cycle
      const launch=p.time===1&&p.group!==cycle&&phase<launchWindow
      if(launch||p.time<.92){
        const [x,z]=now.global(u,v)
        if(launch){
          if(hypot(p.x-x,p.z-z)<=.008)continue
          p.ax=p.x;p.az=p.z;p.time=0;p.group=cycle
        }
        const [ox,oz]=prev.global(u,v),dx=x-ox,dz=z-oz
        // Aim just beyond touchdown, shortening the reach at a bank.
        // While airborne, respond to steering and then lock the landing.
        let lead=this.mode==='lower'?0:min((swing+.132-phase)/(dt*rate),.99/max(.0001,hypot(dx,dz)))
        while(lead>0){
          const tx=x+dx*lead,tz=z+dz*lead,h=ground(tx,tz)
          if(h>=-.735&&h<=this.at.y+1.098&&!this.occupied(tx,tz,.886))break
          lead=lead>1?lead*.5:0
        }
        const q=launch?1:(1-Math.exp(-25*dt))*smooth(.92,.59,p.time)
        p.bx=mix(p.bx,x+dx*lead,q)
        p.bz=mix(p.bz,z+dz*lead,q)
      }
      if(p.time<1){
        // A delayed first step eases into the wave instead of starting
        // halfway up the arc when the controls leave neutral.
        p.time=cycle===p.group?min(1,phase/swing,p.time+dt*rate/(swing-launchWindow)):1
        arc(p,u)
      }
    }
  }
  foot(u:number,v:number,i:number){
    if(this.pads[i])return contact(this.pads[i])
    const [x,z]=TRANSFORM(this.at).global(u,v)
    return {x,z,lift:0,y:ground(x,z)-.078}
  }
}
