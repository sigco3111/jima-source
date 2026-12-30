import {Quaternion,Vector3,type Skeleton} from 'three'
import {clamp,mix,smooth} from './math.ts'
import type {Joint} from './people.ts'

/** Angles and individual visibility weights only. Source clocks are
 * measured in seconds from the first displayed frame of the take. */
export type HandClip={
  format:'jima.hands.v1',duration:number,fps:number,frames:number,
  left:string,right:string
  /** Optional projection pass, fitted offline against a matching arm take. */
  fit?:{left:string,right:string}
}

type Arm={s:number,shoulder:Joint,elbow:Joint,wrist:Joint}
export interface PerformanceHands {
  readonly duration:number
  sample(seconds:number,weight?:number):PerformanceHands
  /** Call after the fallback FK hand and before deforming the arm. */
  apply(skeleton:Skeleton,arm:Arm,mask?:number):void
}
const digits=['Index','Middle','Ring','Little','Thumb']
const stride=16
const {abs,atan2,PI,tan}=Math
const down=new Vector3(0,-1,0),axisY=new Vector3(0,1,0),axisX=new Vector3(1,0,0)
const wrap=(a:number)=>atan2(Math.sin(a),Math.cos(a))
const safe=(n:number)=>Number.isFinite(n)?clamp(n):0
const malformed=()=>new Error('Invalid performance hand clip')
// A zero correction must always leave the authored hand untouched, even
// when another gesture is already beyond the capture envelope.
const limited=(a:number,d:number,lo:number,hi:number)=>clamp(a+d,Math.min(lo,a),Math.max(hi,a))

function track(text:string,frames:number,size=stride){
  if(typeof text!=='string'||text.length!==4*Math.ceil(frames*size/3))throw malformed()
  let raw:string
  try{raw=atob(text)}catch{throw malformed()}
  if(raw.length!==frames*size)throw malformed()
  return Uint8Array.from(raw,c=>c.charCodeAt(0))
}

// Local radians per signed byte. Wrist deviation, flexion and turn,
// then base bend, fan and hinge on each of the five rays.
export const handSteps=[.006,.008,.013,.006,.002,.008] as const
// Uniform cubic basis in supported spans. Pin an absent sample and both
// adjacent handles to zero, so a hidden hand cannot bleed through a gap.
function cubic(prev:number,a:number,b:number,next:number,t:number,liveA:number,liveB:number){
  const u=1-t
  return (liveA?u*u*(u*(prev+4*a+b)/6+t*(2*a+b)):0)+
         (liveB?t*t*(t*(a+4*b+next)/6+u*(a+2*b)):0)
}
// A visibility gap pins the next tangent to rest. Soften the first
// two supported keys on either side too, leaving the measured angles
// and steady, fast movements alone. Work once on private decoded bytes.
// At 30 Hz the two gains are .64 and .87. Limit the fade to 100 ms
// on slower tracks. Clip boundaries alone are not evidence of a gap.
function easeGaps(data:Uint8Array,size:number,start:number,fps:number){
  const width=Math.min(3,.1*fps)
  if(width<=1)return
  const gain=(d:number)=>1-(2/3)*Math.max(0,1-d/width)**1.5
  const first=gain(1),second=gain(2)
  for(let i=0;i<data.length;i+=size){
    for(let k=i+start;k<i+size;k++){
      if(!data[k])continue
      const near=data[k-size]===0||data[k+size]===0
      if(near||data[k-2*size]===0||data[k+2*size]===0)
        data[k]=Math.max(1,Math.round(data[k]*(near?first:second)))
    }
  }
}
function correction(text:string,frames:number,fps:number){
  const data=track(text,frames,24),signed=new Int8Array(data.buffer)
  easeGaps(data,24,18,fps)
  const offset=new Float64Array(18)
  function sample(frame:number,weight:number){
    const i=Math.floor(frame),t=frame-i,a=i*24,b=Math.min(i+1,frames-1)*24
    const prev=Math.max(0,i-1)*24,next=Math.min(i+2,frames-1)*24
    for(let j=0;j<18;j++){
      const c=18+Math.floor(j/3)
      const x=signed[a+j]*data[a+c],y=signed[b+j]*data[b+c]
      // Tip corrections have an independent visibility gate offline.
      // A visible knuckle alone cannot reopen a hidden hinge at a key.
      const hinge=j>=5&&j%3===2
      const d=cubic(signed[prev+j]*data[prev+c],x,y,signed[next+j]*data[next+c],t,
        hinge?x:data[a+c],hinge?y:data[b+c])
      offset[j]=d*handSteps[j<3?j:j%3+3]*(weight/255)
    }
  }
  return {offset,sample}
}

// Wrist radial, flexion, roll, four PIP bends and thumb IP bend, followed
// by their weights. Missing data must not pull a visible pose toward zero.
function cue(text:string,frames:number,fps:number,fit?:string){
  const data=track(text,frames),angle=new Float64Array(8),support=new Float64Array(8)
  const extra=fit===undefined?undefined:correction(fit,frames,fps)
  // A patched track may skip the extractor's roll discontinuity checks.
  // Retire both neighbouring keys and keep the gap continuous on seek.
  if(extra){
    const signed=new Int8Array(data.buffer)
    let last=data[10]
    for(let i=1;i<frames;i++){
      const a=i*stride,w=data[a+10]
      const d=signed[a+2]-signed[a-stride+2]
      if(last&&w&&abs(d)>127)data[a-stride+10]=data[a+10]=0
      last=w
    }
    easeGaps(data,stride,8,fps)
  }
  function read(offset:number,i:number){
    let v=data[offset+i]
    if(i<3&&v>=128)v-=256
    const a=v*(i===2?PI/127:PI/360)
    // Clamp observed angles at the source keys. Clipping a weighted sum
    // partway through a frame can produce a step in angular velocity.
    if(!extra||i===2)return a
    return i===0?clamp(a,-.41,.32):i===1?clamp(a,-.42,.55):clamp(a,.036,i===7?.73:1.51)
  }
  function sample(frame:number,weight:number){
    extra?.sample(frame,weight)
    const i=Math.floor(frame),t=frame-i
    const a=i*stride,b=Math.min(i+1,frames-1)*stride
    const prev=Math.max(0,i-1)*stride,next=Math.min(i+2,frames-1)*stride
    for(let j=0;j<8;j++){
      if(extra){
        const wa=data[a+8+j],wb=data[b+8+j]
        const wp=data[prev+8+j],wn=data[next+8+j]
        const x=read(a,j),y=read(b,j),p=read(prev,j),n=read(next,j)
        const mass=cubic(wp,wa,wb,wn,t,wa,wb)
        support[j]=weight*mass/255
        if(mass)angle[j]=cubic(p*wp,x*wa,y*wb,n*wn,t,wa,wb)/mass
        continue
      }
      const u=data[a+8+j]*(1-t),v=data[b+8+j]*t,mass=u+v
      support[j]=weight*mass/255
      if(!mass)continue
      const x=read(a,j),y=read(b,j)
      if(j===2&&u&&v&&abs(x-y)>PI){
        // A discontinuous roll must fade to the authored wrist, never
        // interpolate across the cut or reverse the skin winding.
        support[j]=0
      }
      angle[j]=(u*x+v*y)/mass
    }
  }
  return {angle,support,sample,offset:extra?.offset}
}

type Fingers={joints:Joint[],axis:Vector3}[]
function bind(skeleton:Skeleton,s:number){
  const palm=new Vector3(-s,0,0)
  const fingers:Fingers=[]
  for(const name of digits){
    const joints=[0,1,2].map(i=>skeleton.getBoneByName(name+' '+s+' '+i) as Joint)
    if(joints.some(j=>!j?.rest))return
    const axis=joints[2].rest.clone().sub(joints[1].rest).cross(palm).normalize()
    fingers.push({joints,axis})
  }
  return fingers
}

/** One scratch player per actor. No frame history, so scrubbing, seeking
 * and skipped draws all produce the same offsets. Anatomical left is +X. */
export function performanceHands(clip:HandClip):PerformanceHands {
  if(!clip||clip.format!=='jima.hands.v1'||!Number.isFinite(clip.duration)||
     clip.duration<.1||clip.duration>180||!Number.isInteger(clip.fps)||clip.fps<8||clip.fps>60||
     !Number.isInteger(clip.frames)||Math.abs(clip.frames-clip.duration*clip.fps)>.001)throw malformed()
  const {duration,fps,frames}=clip
  if(clip.fit!==undefined&&(!clip.fit?.left||!clip.fit?.right))throw malformed()
  const left=cue(clip.left,frames,fps,clip.fit?.left),right=cue(clip.right,frames,fps,clip.fit?.right)
  const cache=new WeakMap<Joint,Fingers>()
  const fore=new Vector3(),plane=new Vector3(),rest=new Vector3()
  const step=new Vector3(),oldPosition=new Vector3(),direction=new Vector3()
  const local=new Quaternion(),turn=new Quaternion(),last=new Quaternion()
  const oldWrist=new Quaternion()
  let active=false

  function palm({s,elbow,wrist,shoulder}:Arm,angle:Float64Array,w:Float64Array,gain:number,offset?:Float64Array){
    // Remove the existing turn before measuring flexion. The recording
    // is relative to the arm, independent of camera or body yaw.
    local.copy(elbow.quaternion).invert().multiply(wrist.quaternion)
    const twist=wrap(2*atan2(local.y,local.w))
    local.premultiply(turn.setFromAxisAngle(axisY,-twist))
    direction.copy(down).applyQuaternion(local)
    if(direction.y>-.45)return
    let radial=mix(atan2(direction.z,-direction.y),clamp(angle[0],-.41,.32),gain*w[0])
    let flex=mix(atan2(-s*direction.x,-direction.y),clamp(angle[1],-.42,.55),gain*w[1])
    let roll=twist
    if(w[2]){
      fore.subVectors(wrist.position,elbow.position).normalize()
      plane.subVectors(elbow.position,shoulder.position).normalize().cross(fore).multiplyScalar(s)
      const bend=plane.length()
      if(bend>.19){
        plane.multiplyScalar(1/bend)
        rest.set(-s,0,0).applyQuaternion(elbow.quaternion)
        const zero=atan2(-fore.dot(direction.crossVectors(rest,plane)),rest.dot(plane))
        const goal=wrap(zero+angle[2])
        // A straight arm has no reliable bend plane. Also retire the
        // cue near a half-turn rather than jumping between twist arcs.
        const quality=smooth(.19,.58,bend)*smooth(2.8,1.94,abs(goal))*
          smooth(2.55,1.8,abs(twist))*smooth(2.94,1.97,abs(goal-twist))
        // Keep the centre of the turn responsive. Compress large turns
        // progressively as the two monocular depth estimates diverge.
        const delta=clamp(goal,-1.56,1.64)-twist
        roll=twist+1.33*Math.tanh(delta/1.33)*gain*w[2]*quality
      }
    }
    if(offset){
      radial=limited(radial,gain*offset[0],-.41,.32)
      flex=limited(flex,gain*offset[1],-.42,.55)
      roll=limited(roll,gain*offset[2],-1.56,1.64)
    }
    direction.set(-s*tan(flex),-1,tan(radial)).normalize()
    wrist.quaternion.copy(elbow.quaternion).multiply(turn.setFromAxisAngle(axisY,roll))
      .multiply(local.setFromUnitVectors(down,direction))
  }

  return {
    duration,
    sample(seconds,weight=1){
      active=Number.isFinite(seconds)&&seconds>=0&&seconds<duration&&safe(weight)>0
      if(active){
        const frame=Math.min(frames-1,seconds*fps)
        left.sample(frame,safe(weight))
        right.sample(frame,safe(weight))
      }
      return this
    },
    apply(skeleton,arm,mask=1){
      const gain=safe(mask)
      if(!active||!gain)return
      const {s,wrist}=arm
      const {angle,support:w,offset}=s>0?left:right
      const orient=w[0]+w[1]+w[2]>0||!!(offset&&(offset[0]||offset[1]||offset[2]))
      if(!orient&&!offset&&w[3]+w[4]+w[5]+w[6]+w[7]===0)return
      let hand=cache.get(wrist)
      if(!hand){
        hand=bind(skeleton,s)
        if(!hand)return
        cache.set(wrist,hand)
      }
      oldWrist.copy(wrist.quaternion)
      if(orient)palm(arm,angle,w,gain,offset)
      // Carry each original segment along the newly oriented wrist.
      // Unobserved joints keep the rig's local pose and opposition.
      for(let i=0;i<5;i++){
        const amount=w[i+3]*gain
        const k=3+3*i
        const projected=offset&&(offset[k]||offset[k+1]||offset[k+2])
        if(!orient&&!amount&&!projected)continue
        const {joints,axis}=hand[i]
        const thumb=i===4
        const bend=clamp(angle[i+3],.036,thumb?.73:1.51)
        let parent=wrist
        oldPosition.copy(wrist.position)
        last.copy(oldWrist).invert()
        for(let j=0;j<3;j++){
          const bone=joints[j]
          step.subVectors(bone.position,oldPosition).applyQuaternion(last)
          local.multiplyQuaternions(last,bone.quaternion)
          oldPosition.copy(bone.position)
          last.copy(bone.quaternion).invert()
          if(amount&&(!thumb||j===2)){
            const existing=wrap(2*atan2(axis.x*local.x+axis.y*local.y+axis.z*local.z,local.w))
            // Middle joints and the thumb tip are observed. The small
            // following motion at root and tip is authored for this rig.
            const goal=thumb?bend:j===1?bend:j===0?.072+.46*bend:.44*bend
            const blend=amount*(thumb?.57:j===1?.92:.68)
            const delta=clamp(goal-existing,thumb?-.34:-1.32,thumb?.34:1.32)
            local.premultiply(turn.setFromAxisAngle(axis,delta*blend))
          }
          if(offset&&projected){
            const d=j===0?offset[k]:offset[k+2]*(j===1?(thumb?0:1):thumb?1:.44)
            const bound=thumb?.145:j===0?.7:.9
            if(d){
              const base=wrap(2*atan2(axis.x*local.x+axis.y*local.y+axis.z*local.z,local.w))
              const shift=gain*clamp(d,-bound,bound)
              const next=thumb?base+shift:limited(base,shift,j===0?-.043:0,j===0?1.14:j===1?1.51:.83)
              local.premultiply(turn.setFromAxisAngle(axis,next-base))
            }
            if(j===0&&offset[k+1])local.premultiply(turn.setFromAxisAngle(axisX,gain*clamp(offset[k+1],-.18,.18)))
          }
          bone.position.copy(parent.position).add(step.applyQuaternion(parent.quaternion))
          bone.quaternion.multiplyQuaternions(parent.quaternion,local)
          parent=bone
        }
      }
    }
  }
}
