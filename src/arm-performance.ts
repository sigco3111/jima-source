import {Matrix4,Quaternion,Vector3} from 'three'
import {armShare,gestureSide,reserved} from './motion-intent-blend.ts'
import {armVariation} from './arm-variation.ts'
import {idleArms} from './idle-arms.ts'
import {readCurve} from './arm-curve.ts'
import {clamp,smooth} from './math.ts'
import {cutArmCycle,directions,type ArmAction,type ArmCycle,type ArmTakes,type ArmTrace} from './arm-cycle.ts'
import type {Fit,Joint,PersonPose} from './people.ts'

export type {ArmTakes,ArmTrace}
const actions:ArmAction[]=['idle','walk','talk','wave','reach']
let loops:Partial<Record<ArmAction,ArmCycle>>={}
export function installArmTakes(bank:ArmTakes){
  loops={}
  for(const name of actions){
    const track=bank[name]
    if(track)loops[name]=cutArmCycle(name,track)
  }
  return armTakeInfo()
}
export function armTakeInfo(){
  const info:Partial<Record<ArmAction,{fps:number,frames:number,period:number}>>={}
  for(const name of actions){
    const clip=loops[name]
    if(clip)info[name]={fps:clip.fps,frames:clip.frames,period:clip.period}
  }
  return info
}

const {exp,min,max,sin,cos,atan2}=Math
const down=new Vector3(0,-1,0)
type Arm={s:number,shoulder:Joint,elbow:Joint,wrist:Joint}

// Shortest rotation vector in the same actor frame as the previous velocity.
// Only free arms use history. Scrubbing and playback of a held frame are exact.
function difference(out:Vector3,next:Quaternion,prev:Quaternion,q:Quaternion){
  q.copy(prev).invert().premultiply(next)
  const r=Math.hypot(q.x,q.y,q.z)
  return out.set(q.x,q.y,q.z).multiplyScalar(r<1e-9?0:2*atan2(q.w<0?-r:r,Math.abs(q.w))/r)
}
class Follow {
  private shown=new Quaternion()
  private target=new Quaternion()
  private speed=new Vector3()
  private err=new Vector3()
  private raw=new Vector3()
  private step=new Vector3()
  private q=new Quaternion()
  // A coupled swing may travel only part of this tick. Advance history
  // by the same fraction without changing the observed target.
  align(q:Quaternion,portion:number){
    this.shown.copy(q)
    this.speed.multiplyScalar(portion)
  }
  solve(q:Quaternion,dt:number,limit:number,share:number,rate=32){
    if(dt>=0&&dt<1e-6)return q.slerp(this.shown,share)
    if(dt<0||share<=0){
      this.shown.copy(q);this.target.copy(q);this.speed.setScalar(0)
      return q
    }
    // Exact critically damped response to a linearly moving target in
    // the tangent plane. A new task inherits the *displayed* velocity.
    // Keep the last observation separate, so a turn during a release
    // doesn't restart another crossfade or need the old clip to run.
    const start=difference(this.err,this.target,this.shown,this.q)
    const delta=difference(this.raw,q,this.shown,this.q).sub(start)
    const x=rate*dt,d=exp(-x),g=1-(1+x)*d,h=1-(2-(2+x)*d)/x
    const step=this.step.copy(start).multiplyScalar(g).addScaledVector(delta,h)
      .addScaledVector(this.speed,d*dt).clampLength(0,limit*dt)
    this.speed.multiplyScalar((1-x)*d).addScaledVector(start,rate*x*d)
      .addScaledVector(delta,g/dt).clampLength(0,limit)
    const len=step.length(),k=len<1e-9?.5:sin(.5*len)/len
    this.q.set(step.x*k,step.y*k,step.z*k,cos(.5*len))
    this.target.copy(q)
    this.shown.premultiply(this.q).normalize()
    return q.slerp(this.shown,share)
  }
}

class ArmPath {
  private style:number
  constructor(style:number){this.style=style}
  private time=-Infinity
  private upper=new Follow()
  private lower=new Follow()
  private hand=new Follow()
  private sample=directions()
  private mixed=directions()
  private prior=directions()
  private axis=new Vector3()
  private basis=new Matrix4()
  private attitude=new Quaternion()
  private bend=new Quaternion()
  private lastShoulder=new Quaternion()
  private lastElbow=new Quaternion()
  private playback:'off'|'still'|'live'='off'
  private bank=loops

  reset(){this.playback='off'}

  private arrival?:{shoulder:Quaternion,elbow:Quaternion,wrist:Quaternion}

  // Isao's watch signal runs after IK, on the recording's own clock.
  // Start the curl before the upper arm lifts and let the shoulder
  // settle first. In between, keep the pilot's lateral sweep.
  signal(arm:Arm,p:PersonPose){
    if(this.style!==7||p.armWalk===undefined||p.transition||p.reply||p.stretch||p.temple?.lift||!p.motion)return
    if(p.intent&&p.intent.actor!=='Isao')return
    const {s,shoulder,elbow,wrist}=arm
    const {key,weight}=p.motion,t=key.t
    // Capture the last conversational gesture on the zero-weight frame.
    // Otherwise it can spring back up as the speaking layer fades.
    if(t===0){
      this.arrival={shoulder:shoulder.quaternion.clone(),elbow:elbow.quaternion.clone(),wrist:wrist.quaternion.clone()}
    }else if(t>=.43)this.arrival=undefined
    if(!weight)return
    const [u,v]=this.prior
    const [upper,lower]=this.mixed
    u.subVectors(elbow.position,shoulder.position).normalize()
    v.subVectors(wrist.position,elbow.position).normalize()
    const lift=smooth(.83,1.78,t)*smooth(3.94,2.78,t)
    const sweep=smooth(.66,1.72,t)*smooth(4.00,2.84,t)
    if(s<0){
      // As the forearm crosses horizontal, send the hand out past
      // the elbow so the two segments stay distinct from the front.
      const through=smooth(.08,.36,sweep)*smooth(.91,.62,sweep)
      const raised=.322+.726*lift+.08*(u.y+.05)*lift
      const forward=-.19+lift*(.78+.5*(u.z-.2)+.8*v.x)-.34*through
      upper.set(-sin(raised)*cos(forward),-cos(raised),sin(raised)*sin(forward))
      // Share the take's sideways travel with the shoulder. As the
      // hand sweeps inward, the elbow follows forward instead of folding.
      const angle=.386+2.526*sweep
      const side=(.34*v.x-.149*sweep)*(1-through)-.36*through
      const radius=Math.sqrt(1-side*side)
      lower.set(side,-cos(angle)*radius,sin(angle)*radius)
    }else{
      // Let the free arm hang at the side, absorbing the lift.
      upper.set(.252+.38*(u.x-.38),-.963,-.072+.38*u.z-.052*sweep)
      lower.set(.036+.47*(v.x-.09),-.947,.302+.46*(v.z-.425))
    }
    upper.lerp(u,1-weight).normalize()
    lower.lerp(v,1-weight).normalize()
    // Transport the wrist with the forearm to preserve hand articulation.
    shoulder.quaternion.premultiply(this.attitude.setFromUnitVectors(u,upper))
    elbow.quaternion.premultiply(this.attitude.setFromUnitVectors(v,lower))
    wrist.quaternion.premultiply(this.attitude)
    if(this.arrival){
      const past=smooth(.43,0,t)
      shoulder.quaternion.slerp(this.arrival.shoulder,past)
      elbow.quaternion.slerp(this.arrival.elbow,past)
      wrist.quaternion.slerp(this.arrival.wrist,past)
    }
    elbow.position.subVectors(elbow.rest,shoulder.rest).applyQuaternion(shoulder.quaternion).add(shoulder.position)
    wrist.position.subVectors(wrist.rest,elbow.rest).applyQuaternion(elbow.quaternion).add(elbow.position)
  }

  apply(arm:Arm,hip:Joint,f:Fit,p:PersonPose,time:number,dt:number,
    walk:number,work:number,talk:number,wave:number,overlay:number,helm:number){
    const {s,shoulder,elbow,wrist}=arm
    // The intent may steer free arms only. Never layer it onto a
    // recorded reply, performance transition, support prop or helm.
    const intent=p.reply||p.motion||p.stretch||p.temple?.lift||p.transition||overlay||helm?undefined:p.intent
    if(intent&&(intent.protected||reserved(intent,s))){this.reset();return}
    const speech=(intent?s===gestureSide(intent,'talk'):s<0)?talk:0
    const capture=max(p.motion?.weight??0,p.stretch?.weight??0,s>0?p.temple?.lift??0:0)
    const contact=max(capture,helm)
    // The stretch already owns its long approach. Let it leave the idle
    // pose early, instead of hiding the lift then racing to catch up.
    const release=p.stretch ? .085 : .55
    const clear=(1-smooth(0,release,contact))*(1-smooth(0,.86,overlay))
    // The two clips have nearly opposite forearm directions. Let the
    // live reach carry through the forward arc between them.
    const call=p.reply||p.motion||p.stretch||p.transition?0:wave
    const lift=clear*smooth(.01,.19,call)
    const rest=(call?1-smooth(0,.38,call):1-wave)*(1-work)*(1-speech)
    const trace=p.armTrace
    const [upper,lower,forward,normal]=this.mixed
    const [u,v,a,b]=this.prior
    u.subVectors(elbow.position,shoulder.position).normalize()
    v.subVectors(wrist.position,elbow.position).normalize()
    a.copy(down).applyQuaternion(wrist.quaternion)
    b.set(-s,0,0).applyQuaternion(wrist.quaternion)
    for(const d of this.mixed)d.setScalar(0)
    let sum=0,handShare=0,walking=0
    for(const name of actions){
      const take=loops[name]
      if(!take||clear<=0)continue
      let amount=0,phase=time/take.period
      switch(name){
        case 'idle':amount=.8*rest*(1-walk); break
        case 'walk':{
          // Leave room for the measured shoulder-wrist pendulum underneath
          // Core on an ordinary street walk. Keep prompted takes untouched.
          const street=p.supportWalk!==undefined&&!p.armPlayback&&!p.reply&&!p.motion&&!p.stretch&&!p.temple?.lift&&
            !p.transition&&!p.farewell&&p.intent?.hands==='free'&&p.intent.guided&&!p.intent.protected
          if(street)walking=clear*rest*walk
          amount=(street?.36:.84)*rest*walk
          phase=p.stride/f.cycle
          break
        }
        // Keep the compact reply's measured finger closures and the
        // pilot's own motion. The sustained call has a repeatable sweep.
        case 'wave':amount=.89*smooth(.58,.99,call);break
        case 'talk':amount=.84*speech*(1-work)*(1-wave);break
        case 'reach':{
          const lead=intent?s===gestureSide(intent,'reach'):f.name==='Isao'?s>0:s<0
          if(lead){
            amount=.71*work*(1-smooth(.73,1,work))
            phase=work
          }
          break
        }
      }
      if(intent){
        amount=armShare(intent,s,name,amount,walk,work,wave)
        if(name==='reach'&&!work)phase=intent.reachPhase
        if(name!=='walk'&&name!=='reach')phase+=intent.offset/take.period
      }
      const w=min(1-sum,clear*amount)
      if(w<=.00001)continue
      const mirror=s>0&&(name==='reach'||intent&&(name==='wave'||name==='talk')&&s===gestureSide(intent,name))
      const cut=intent?.action===name?armVariation(intent,s):undefined
      if(cut)readCurve(cut,phase,name!=='reach',this.sample)
      else take.read(mirror?-s:s,phase,this.sample)
      // The Core hand is almost straight at rest. Preserve some of the
      // actor's own flexion and the thumb-side distinction under the cuff.
      const wristWeight=w*(name==='idle'?.66:name==='walk'?.82:1)
      for(let j=0;j<4;j++){
        const v=this.sample[j]
        if(mirror)v.x*=-1
        this.mixed[j].addScaledVector(v,j<2?w:wristWeight)
      }
      if(trace){
        trace[name]=max(trace[name]??0,w)
        if(cut){
          trace.variant=max(trace.variant??0,w)
          if(s<0)trace.right=w
          else trace.left=w
        }
      }
      sum+=w
      handShare+=wristWeight
    }
    if(sum||lift){
      for(let j=0;j<4;j++)this.mixed[j].addScaledVector(this.prior[j],1-(j<2?sum:handShare)).normalize()
      // The fitted shoulder-to-wrist path is centred about four degrees
      // behind the level-trial median. Rotate both links and the hand
      // together, keeping elbow flexion and cuff clearance intact.
      if(walking){
        this.attitude.setFromAxisAngle(this.axis.set(1,0,0),-.068*walking)
        for(const ray of this.mixed)ray.applyQuaternion(this.attitude)
      }
      if(lift){
        // A greeting is an elbow curl followed by a shoulder lift. Avoid
        // blending between a hanging forearm and an upright one in XYZ:
        // the midpoint of those rays points straight into the camera.
        // Open the arm in its outward plane, leaving the palm free to
        // finish the turn. The measured take carries the two high sweeps.
        const g=clamp(call),through=sin(Math.PI*g),weight=lift
        const high=smooth(.59,.988,g)
        const raise=.227+.814*smooth(.195,.892,g)
        const out=-.19+.737*smooth(.02,.87,g)
        const arc=.25+2.605*g+(.36+.245*smooth(.375,.72,g))*through
        const fan=.19+.57*smooth(.012,.75,g)
        const sx=s*sin(raise)*cos(out),sz=sin(raise)*sin(out)
        const ux=s*sin(fan)*sin(arc),uz=cos(fan)*sin(arc)
        const R=this.axis
        // Read the residual shoulder roll and wrist arc from the captured
        // directions. Retain the bend, including on the mirrored hand.
        const drift=high*clamp(lower.x*s+.081,-.17,.17)
        const push=high*clamp(upper.z-.52,-.15,.15)
        const rise=high*clamp(upper.y+.32,-.106,.106)
        upper.lerp(R.set(sx,-cos(raise)+.32*rise,sz+.47*push).normalize(),weight).normalize()
        lower.lerp(R.set(ux+s*.59*drift,-cos(arc),uz+.26*push).normalize(),weight).normalize()
        // Lead with the forearm, allow a softer late turn of the palm,
        // then follow the fingers in the independent measured sweep.
        const flick=high*clamp(s*forward.x,-.29,.29)
        forward.lerp(R.set(lower.x+s*(.41*flick-.075*high),lower.y-.054*through,lower.z-.081*high)
          .normalize(),weight).normalize()
        const turn=-.14+1.636*smooth(.074,.895,g)
        normal.lerp(R.set(-s*cos(turn),-sin(turn)*sin(arc),-sin(turn)*cos(arc)).normalize(),weight).normalize()
      }
      const l=shoulder.rest.y-elbow.rest.y,r=elbow.rest.y-wrist.rest.y
      // Keep shoulder sockets and both segment lengths on the live rig.
      // Correct low cuffs near a wide hip in pelvis space. Reserve the
      // last centimetres for the weaver's knuckles and the fleece's
      // gathered hem, measured against the posed skin on the level walk.
      const origin=s*(shoulder.position.x-hip.position.x)
      const room=f.leg+f.scale*(f.name==='Isao'?.099:.111)
      const mid=min(s*(elbow.position.x-hip.position.x),room-.011*f.scale)
      const end=this.style===8?room+(s<0?.053:.048)*f.scale:min(s*(wrist.position.x-hip.position.x),room+.012*f.scale)
      const drop=smooth(.18,.72,-upper.y)*smooth(.01,.49,-lower.y)*smooth(0,.36,sum)
      function outside(d:Vector3,amount:number){
        if(amount<=0)return
        const x=clamp(s*d.x+amount,-.89,.89)
        const yz=Math.sqrt((1-x*x)/max(.00001,1-d.x*d.x))
        d.set(s*x,d.y*yz,d.z*yz)
      }
      outside(upper,drop*(max((mid-origin)/l-s*upper.x,0)+(this.style===9?.054:0)))
      outside(lower,drop*((end-origin-l*s*upper.x)/r-s*lower.x))
      idleArms(this.style,s,f,p,walk,upper,lower,l,r)
      shoulder.quaternion.setFromUnitVectors(down,upper)
      elbow.quaternion.setFromUnitVectors(upper,lower).multiply(shoulder.quaternion)
      // Fingers and palm are independent measured rays. Project out the
      // longitudinal component after mixing so the basis stays orthogonal.
      forward.negate()
      const z=this.axis.crossVectors(normal,forward).multiplyScalar(-s)
      if(z.lengthSq()>.04){
        z.normalize()
        normal.crossVectors(forward,z)
        wrist.quaternion.setFromRotationMatrix(this.basis.makeBasis(normal,forward,z))
      }
    }

    // Only live playback has a filtered pose to hold on pause. Repeated
    // stills at one time can compare different inputs, e.g. the work lift.
    const delta=time-this.time
    const step=this.playback==='off'||this.bank!==loops||dt<0||dt>.14||delta<0||delta>.2||
      dt===0&&(this.playback!=='live'||delta!==0||p.armPlayback==='source')||p.transition?-1:dt
    this.time=time
    this.bank=loops
    this.playback=dt>0||step===0?'live':'still'
    // Follow the lift through the fast part of the turn, surrendering
    // the last few degrees to the exact authored palm or helm contact.
    const handover=p.stretch?smooth(.45,.99,capture):smooth(.04,.54,capture)
    const influence=(1-smooth(.78,.977,helm))*(1-handover)
    const local=this.attitude.copy(elbow.quaternion).invert().multiply(wrist.quaternion)
    // Smooth the bend in the upper arm's frame. Equal response times
    // let a held forearm counter-rotate when only its parent turns.
    const bend=this.bend.copy(shoulder.quaternion).invert().multiply(elbow.quaternion)
    const swing=5.9,reach=8.4
    // During a reply, let the palm finish turning a beat after the arm.
    // Never add lag to a held pose, foot-driven swing or recorded wave.
    const answer=intent?.guided?(1-walk)*(1-wave)*smooth(0,.54,intent.weights.talk):0
    const response=34-11*answer
    this.upper.solve(shoulder.quaternion,step,swing+reach,influence,response)
    this.lower.solve(bend,step,swing+reach,influence,response)
    if(step>=0&&influence>0){
      elbow.quaternion.multiplyQuaternions(shoulder.quaternion,bend)
      // Project both rotations to one instant. Clipping them separately
      // can change the bend of an otherwise rigidly lifted arm.
      if(step>0&&influence===1){
        const duration=max(this.lastShoulder.angleTo(shoulder.quaternion)/swing,
          this.lastElbow.angleTo(elbow.quaternion)/reach)
        if(duration>step){
          const portion=step/duration
          shoulder.quaternion.slerp(this.lastShoulder,1-portion)
          elbow.quaternion.slerp(this.lastElbow,1-portion)
          this.upper.align(shoulder.quaternion,portion)
          this.lower.align(bend.copy(shoulder.quaternion).invert().multiply(elbow.quaternion),portion)
        }
      }
    }
    this.lastShoulder.copy(shoulder.quaternion)
    this.lastElbow.copy(elbow.quaternion)
    this.hand.solve(local,step,6.1,influence,32-17*answer)
    if(!influence&&!sum&&!lift)return
    wrist.quaternion.multiplyQuaternions(elbow.quaternion,local)
    if(step>=0||sum||lift){
      elbow.position.subVectors(elbow.rest,shoulder.rest).applyQuaternion(shoulder.quaternion).add(shoulder.position)
      wrist.position.subVectors(wrist.rest,elbow.rest).applyQuaternion(elbow.quaternion).add(elbow.position)
    }
  }
}

export function armPerformance(style:number){
  const right=new ArmPath(style),left=new ArmPath(style)
  return {
    frame(p:PersonPose){
      const trace=p.armTrace
      if(trace){
        for(const name of actions)trace[name]=0
        trace.variant=trace.left=trace.right=0
      }
      if(p.armPlayback==='original'||p.performance||p.hands||p.fit||p.study||p.tPose||
        (p.armPlayback!=='source'&&p.armWalk===undefined&&!p.intent)){
        right.reset();left.reset()
        return false
      }
      return true
    },
    path(s:number){return s<0?right:left}
  }
}
