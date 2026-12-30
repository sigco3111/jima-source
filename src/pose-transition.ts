import {Euler,Quaternion,Vector3,type Skeleton} from 'three'
import type {Joint,Fit} from './people.ts'
import {barePivot} from './footcage.ts'

export function transitionTime(locomotion:boolean):[number,number]{
  return locomotion?[.285,0]:[.38,.14]
}

const {min,max,sqrt,atan2,sin,cos}=Math
type Frame={position:Vector3,quaternion:Quaternion}
type Arm={s:number,shoulder:Joint,elbow:Joint,wrist:Joint}

/** A finite inertial offset. Retain value and velocity on interruption,
 * disappear with zero speed and acceleration. No second animation runs.
 * All angular differences are rotation vectors in the destination frame. */
class Channel {
  valid=false
  generation=-1
  readonly last=new Vector3()
  readonly rotation=new Quaternion()
  readonly velocity=new Vector3()
  readonly offset=new Vector3()
  readonly outgoing=new Vector3()
  readonly entry=new Vector3()
  readonly first=new Quaternion()
}
function ease(x:number){
  const u=max(0,min(1,x))
  return u*u*(3-2*u)
}
function delta(out:Vector3,a:Quaternion,b:Quaternion,tmp:Quaternion){
  tmp.copy(b).invert().premultiply(a)
  const r=sqrt(tmp.x**2+tmp.y**2+tmp.z**2)
  if(r<1e-10)return out.setScalar(0)
  const angle=2*atan2(tmp.w<0?-r:r,Math.abs(tmp.w))
  return out.set(tmp.x,tmp.y,tmp.z).multiplyScalar(angle/r)
}
function rotate(out:Quaternion,d:Vector3){
  const n=d.length(),k=n>1e-10?sin(.5*n)/n:.5
  return out.set(d.x*k,d.y*k,d.z*k,cos(.5*n))
}
export class PoseTransition {
  private channels=new Map<string,Channel>()
  private index=0
  private dt=0
  private upon=false
  private measure=false
  private elapsed=0
  private duration=0
  private extend=0
  private gain=0
  private decay=0
  private work=new Vector3()
  private temp=new Quaternion()
  private parent=new Quaternion()
  private child=new Quaternion()
  private bend=new Quaternion()
  private palm=new Quaternion()
  private anchor=new Vector3()
  private poleValue=new Vector3()
  private digits=new WeakMap<Skeleton,Joint[][][]>()
  get active(){return this.upon||this.elapsed<this.duration}
  start(duration=.38,extend=0){
    if(!Number.isFinite(duration)||duration<=0){this.reset();return}
    this.duration=min(1.2,max(.08,duration))
    this.extend=Number.isFinite(extend)?min(.22,max(0,extend)):0
    this.elapsed=0
    this.upon=true
    this.index++
  }
  /** Deliberate time jumps, a new fitting and diagnostic poses are exact. */
  reset(){
    this.elapsed=this.duration=0
    this.measure=this.upon=false
    this.channels.clear()
  }
  frame(dt:number){
    this.dt=Number.isFinite(dt)?max(0,min(dt,.125)):0
    this.measure=this.elapsed===0&&this.dt>0&&!this.upon
    if(!this.upon)this.elapsed+=this.dt
    this.upon=false
    const t=this.duration?min(1,this.elapsed/this.duration):1
    const tail=(1-t)**3
    this.gain=tail*(1+3*t+6*t*t)
    this.decay=tail*t*(1+3*t)*this.duration
  }
  private track(key:string){
    let c=this.channels.get(key)
    if(!c)this.channels.set(key,c=new Channel())
    return c
  }
  private smooth(c:Channel,position?:Vector3,rotation?:Quaternion){
    const dt=this.dt,w=this.work,q=this.temp,angular=!!rotation
    const same=c.generation===this.index
    if(c.valid&&this.gain>0){
      if(!same){
        if(rotation){
          delta(c.offset,c.rotation,rotation,q)
          c.first.copy(rotation)
        }else{
          c.offset.subVectors(c.last,position!)
          c.entry.copy(position!)
        }
        c.outgoing.copy(c.velocity)
      }else if(this.measure){
        if(rotation)delta(w,rotation,c.first,q)
        else w.subVectors(position!,c.entry)
        // Cancel only the first velocity difference. Preserve later
        // changes of direction, especially a push-off or a wrist flick.
        c.outgoing.addScaledVector(w,-1/dt)
      }
      const cap=angular?9:2.7
      c.outgoing.clampLength(0,min(cap,(c.offset.length()*1.7+(angular?.33:.067))/this.duration))
      w.copy(c.offset).multiplyScalar(this.gain).addScaledVector(c.outgoing,this.decay)
      if(rotation)rotation.premultiply(rotate(q,w)).normalize()
      else position!.add(w)
    }
    if(c.valid&&same&&dt>.0001){
      if(rotation)delta(c.velocity,rotation,c.rotation,q)
      else c.velocity.subVectors(position!,c.last)
      c.velocity.multiplyScalar(1/dt)
    }
    if(rotation)c.rotation.copy(rotation)
    else c.last.copy(position!)
    c.valid=true
    c.generation=this.index
  }
  position(id:string,p:Vector3){this.smooth(this.track(id),p)}
  turn(id:string,q:Quaternion){this.smooth(this.track(id),undefined,q)}
  transform(id:string,f:Frame){
    if(id==='root'&&this.extend&&this.active){
      const c=this.channels.get(id)
      if(c?.valid&&c.generation!==this.index){
        const t=min(1,max(0,(Math.abs(c.last.y-f.position.y)-.12)/.18))
        this.duration+=this.extend*t*t*(3-2*t)
      }
    }
    if(id==='root')this.arrive(id,f.position)
    else this.position(id,f.position)
    this.turn(id+' angle',f.quaternion)
  }
  // Floor and crouch both constrain pelvis height after the horizontal
  // placement. Remember the correction, never lift a planted leg past reach.
  support(hip:Frame,requested:number,ceiling:number){
    const p=this.workOffset.set(0,hip.position.y-requested,0)
    this.position('floor',p)
    if(this.active)hip.position.y=Math.min(ceiling,requested+p.y)
  }
  private workOffset=new Vector3()
  private stepAngles=new Euler(0,0,0,'YXZ')
  private air=new Vector3()

  // A destination in motion may already have lifted off. Ease into that
  // trajectory from the last visible position and outgoing velocity.
  private arrive(id:string,p:Vector3,cap=2.7){
    const c=this.track(id)
    if(this.active&&c.valid){
      if(c.generation!==this.index){
        c.entry.copy(c.last)
        c.outgoing.copy(c.velocity).clampLength(0,cap)
      }
      p.lerp(c.entry,this.gain).addScaledVector(c.outgoing,this.decay)
    }
    if(c.generation===this.index&&this.dt>.0001)c.velocity.subVectors(p,c.last).multiplyScalar(1/this.dt)
    c.last.copy(p)
    c.valid=true
    c.generation=this.index
  }
  // Carry elevation above the sole, independently of pitch. An ankle
  // moving around a planted toe has vertical speed even at zero lift.
  // Extrapolating that speed into a different stance drives it underground.
  foot(foot:Joint,f:Fit,ground:number,pitch:number,yaw:number,bare:boolean){
    const height=(a:number)=>f.scale*(.087*cos(a)+(bare?barePivot(a,f):a>0?.161:-.072)*sin(a))
    const p=foot.position,incoming=p.y-ground-height(pitch)
    const angles=this.air.set(pitch,0,yaw)
    this.arrive(foot.name+' roll',angles,5.5)
    // Ease into the actual incoming clearance, retaining only the
    // outgoing downward velocity that the available gap can support.
    const c=this.track(foot.name+' clearance')
    let y=incoming
    if(this.active&&c.valid){
      if(c.generation!==this.index){
        c.entry.y=c.last.y
        // The gain to velocity basis ratio bottoms out at 10/4.
        c.outgoing.y=max(-2.45*max(0,c.entry.y)/this.duration,min(c.velocity.y,2))
      }
      y=c.entry.y*this.gain+incoming*(1-this.gain)+c.outgoing.y*this.decay
    }
    if(c.generation===this.index&&this.dt>.0001)c.velocity.y=(y-c.last.y)/this.dt
    c.last.y=y
    c.valid=true
    c.generation=this.index
    const before=p.y
    p.y=0
    this.arrive(foot.name,p)
    if(this.active){
      p.y=ground+height(angles.x)+y
      foot.quaternion.setFromEuler(this.stepAngles.set(angles.x,angles.z,0))
    }else p.y=before
  }
  pole(s:number,v:Vector3){
    // Keep the solver's bend plane continuous as a leg straightens.
    const p=this.poleValue.copy(v)
    this.position('pole '+s,p)
    return this.active?v.copy(p):v
  }
  private chains(skeleton:Skeleton,s:number){
    let links=this.digits.get(skeleton)
    if(!links){
      links=[-1,1].map(side=>['Index','Middle','Ring','Little','Thumb'].map(d=>{
        const chain:Joint[]=[]
        for(let i=0;i<3;i++){
          const bone=skeleton.getBoneByName(d+' '+side+' '+i) as Joint|undefined
          if(!bone?.rest)break
          chain.push(bone)
        }
        return chain
      }))
      this.digits.set(skeleton,links)
    }
    return links[s<0?0:1]
  }
  private swivel=new Quaternion()
  private sweep=new Vector3()
  private previous=new Quaternion()
  // The shortest quaternion arc can fold a raised forearm straight
  // through the upper arm. Interpolate swing in its tangent plane and
  // carry the independent roll around the limb's local Y axis.
  private flex(id:string,bend:Quaternion){
    const spin=this.swivel.set(0,bend.y,0,bend.w).normalize()
    const sweep=this.sweep
    delta(sweep,bend,spin,this.temp)
    this.position(id+' sweep',sweep)
    this.turn(id,spin)
    if(this.active)rotate(bend,sweep).multiply(spin)
  }
  /** Rebuild from relative rotations. Linear interpolation of hand or
   * elbow positions shortens the bone exactly when it needs to hold up. */
  arm(arm:Arm,chest:Joint,skeleton:Skeleton){
    const {s,shoulder,elbow,wrist}=arm
    this.bend.copy(shoulder.quaternion).invert().multiply(elbow.quaternion)
    this.palm.copy(elbow.quaternion).invert().multiply(wrist.quaternion)
    const base=this.anchor.subVectors(shoulder.rest,chest.rest).applyQuaternion(chest.quaternion).add(chest.position)
    base.subVectors(shoulder.position,base)
    this.position('socket '+s,base)
    const incoming=this.parent.copy(wrist.quaternion)
    const rotation=this.track(shoulder.name)
    const measure=rotation.valid&&rotation.generation===this.index&&this.dt>.0001
    this.previous.copy(rotation.rotation)
    this.smooth(rotation,undefined,shoulder.quaternion)
    this.flex(elbow.name,this.bend)
    this.turn(wrist.name,this.palm)
    if(this.active){
      shoulder.position.subVectors(shoulder.rest,chest.rest).applyQuaternion(chest.quaternion).add(chest.position).add(base)
      // Predict the elbow and wrist in chest space at a common humerus
      // length. When a low swing passes the ribs, arc the whole arm out
      // about the socket. Keep small changes and both endpoints exact.
      const inv=this.swivel.copy(chest.quaternion).invert()
      const upper=this.work.subVectors(elbow.rest,shoulder.rest)
      const scale=max(.001,upper.length())/.268
      upper.applyQuaternion(shoulder.quaternion).applyQuaternion(inv).multiplyScalar(1/scale)
      const lower=this.sweep.subVectors(wrist.rest,elbow.rest).applyQuaternion(this.bend)
        .applyQuaternion(shoulder.quaternion).applyQuaternion(inv).multiplyScalar(1/scale)
      const start=this.poleValue.subVectors(shoulder.position,chest.position).applyQuaternion(inv).multiplyScalar(1/scale)
      const e=s*(start.x+upper.x),w=e+s*lower.x,travel=-upper.y-lower.y
      const pulse=4*this.gain*(1-this.gain)
      const range=rotation.offset.length()+this.track(elbow.name+' sweep').offset.length()
      const reach=ease((range-.19)/.77)
      const lane=.267*ease((.277-w)/.15)*ease((travel-.085)/.246)*ease((.38-Math.abs(upper.z+lower.z))/.195)
      const pivot=.214*ease((.235-e)/.096)*ease((-upper.y-.141)/.095)*ease((.255-Math.abs(upper.z))/.11)
      const angle=s*pulse*reach*max(lane,pivot)
      this.poleValue.set(0,0,1).applyQuaternion(chest.quaternion)
      shoulder.quaternion.premultiply(this.temp.setFromAxisAngle(this.poleValue,angle))
      // An interrupted transition starts from the shoulder that was drawn.
      if(measure){
        delta(rotation.velocity,shoulder.quaternion,this.previous,this.temp)
        rotation.velocity.multiplyScalar(1/this.dt)
      }
      rotation.rotation.copy(shoulder.quaternion)
      elbow.quaternion.multiplyQuaternions(shoulder.quaternion,this.bend)
      wrist.quaternion.multiplyQuaternions(elbow.quaternion,this.palm)
      elbow.position.subVectors(elbow.rest,shoulder.rest).applyQuaternion(shoulder.quaternion).add(shoulder.position)
      wrist.position.subVectors(wrist.rest,elbow.rest).applyQuaternion(elbow.quaternion).add(elbow.position)
    }
    const local=this.child
    for(const chain of this.chains(skeleton,s)){
      let parent=wrist
      const before=this.bend.copy(incoming)
      for(const bone of chain){
        local.copy(before).invert().multiply(bone.quaternion)
        before.copy(bone.quaternion)
        this.turn(bone.name,local)
        if(this.active){
          bone.quaternion.multiplyQuaternions(parent.quaternion,local)
          bone.position.subVectors(bone.rest,parent.rest).applyQuaternion(parent.quaternion).add(parent.position)
        }
        parent=bone
      }
    }
  }
}
