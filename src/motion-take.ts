import {Euler,Matrix4,Quaternion,Vector3} from 'three'
import type {Joint} from './people.ts'

type Socket={quaternion:Quaternion}
type Arm={s:number,shoulder:Joint,elbow:Joint,wrist:Joint}
export type MotionOptions={loop?:boolean,seam?:number,gap?:number,smoothing?:number}
export type MotionClip={format:'jima.motion.v1',duration:number,coverage:number,data:string}
export type MotionKey={t:number,q:Quaternion[],w:number[],root:Vector3}

const unit=(x:number)=>Number.isFinite(x)?Math.min(1,Math.max(0,x)):0
const ease=(x:number)=>x*x*(3-2*x)
const wrap=(x:number)=>Math.atan2(Math.sin(x),Math.cos(x))
const {PI}=Math
function blank(t:number):MotionKey{
  return {t,q:Array.from({length:6},()=>new Quaternion()),w:Array(7).fill(0),root:new Vector3()}
}

/** Scratch for one character. Call torso before carrying the neck,
 * look before binding it, arm after IK and before fingers and arm.deform().
 * All Jima joint matrices live in character space. The recording stores
 * rotations relative to the chest, then the upper arm. */
export class MotionLayer {
  readonly key=blank(0)
  weight=0
  readonly root={x:0,y:0,yaw:0,confidence:0}
  private target=new Quaternion()
  private bend=new Quaternion()
  private palm=new Quaternion()
  private reach=new Vector3()
  /** Optional cue for a greeting take. Read it into PersonPose.wave to
   * open the existing right hand, without inferring fingers from pixels. */
  get signal(){
    const {q,w}=this.key
    this.reach.set(0,-.469,0).applyQuaternion(q[5])
    this.reach.y-=.531
    this.reach.applyQuaternion(q[4])
    const rise=unit((this.reach.y+.852)/1.12)
    const lift=2*Math.asin(unit(Math.hypot(q[4].x,q[4].z)))
    // Let shoulder elevation lead as the forearm crosses the view axis.
    const cue=.77*unit((lift-.437)/.98)+.23*rise
    return cue*Math.min(w[4],w[5])*this.weight
  }
  torso(chest:Socket){
    chest.quaternion.slerp(this.key.q[0],this.weight*this.key.w[0])
  }
  look(head:Socket){
    head.quaternion.slerp(this.key.q[1],this.weight*this.key.w[1])
  }
  arm({s,shoulder,elbow,wrist}:Arm,chest:Socket,mask=1){
    // +X is anatomical left for a front-facing character, as on the
    // source. Keep the elbow-relative wrist orientation and finger rig.
    const i=s>0?2:4,k=this.weight*unit(mask)
    if(k*this.key.w[i]<=0)return
    this.palm.copy(elbow.quaternion).invert().multiply(wrist.quaternion)
    this.bend.copy(shoulder.quaternion).invert().multiply(elbow.quaternion)
    this.target.multiplyQuaternions(chest.quaternion,this.key.q[i])
    shoulder.quaternion.slerp(this.target,k*this.key.w[i])
    elbow.quaternion.copy(this.bend.slerp(this.key.q[i+1],k*this.key.w[i+1])).premultiply(shoulder.quaternion)
    wrist.quaternion.multiplyQuaternions(elbow.quaternion,this.palm)
    // The joined rig can be refitted at any time. Use its actual current
    // rest offsets, never the actor's estimated upper/lower arm lengths.
    elbow.position.subVectors(elbow.rest,shoulder.rest).applyQuaternion(shoulder.quaternion).add(shoulder.position)
    wrist.position.subVectors(wrist.rest,elbow.rest).applyQuaternion(elbow.quaternion).add(elbow.position)
  }
}

// Blend each angular track using only its observed support. A silent
// endpoint must lower influence without pulling the pose towards bind.
function interpolate(out:MotionKey,a:MotionKey,b:MotionKey,u:number){
  for(let i=0;i<7;i++){
    const x=a.w[i]*(1-u),y=b.w[i]*u,w=x+y,k=w>0?y/w:0
    out.w[i]=w
    if(i<6)out.q[i].copy(a.q[i]).slerp(b.q[i],k)
    else{
      const angle=a.root.z+k*wrap(b.root.z-a.root.z)
      out.root.lerpVectors(a.root,b.root,k)
      out.root.z=wrap(angle)
    }
  }
}

function player(keys:MotionKey[],duration:number,coverage:number,options:MotionOptions){
  const repeat=!!options.loop
  const seam=repeat?Math.min(duration*.24,Math.max(.001,options.seam??.18)):0
  const first=keys[0]
  return {duration,coverage,keys,
    sample(seconds:number,weight=1,out=new MotionLayer()){
      let t=Number.isFinite(seconds)?seconds:0
      t=repeat?((t%duration)+duration)%duration:Math.max(0,Math.min(duration,t))
      // Match position and zero velocity at both edges of an arbitrary
      // take. A one-shot preserves the actual first and last poses.
      if(t<seam){const k=t/seam;t*=k*(2-k)}
      let a=0,b=keys.length-1
      while(b-a>1){const m=(a+b)>>>1;if(keys[m].t>t)b=m;else a=m}
      const left=keys[a],right=keys[b],key=out.key
      key.t=t
      interpolate(key,left,right,a===b?0:unit((t-left.t)/(right.t-left.t)))
      if(t>duration-seam)interpolate(key,key,first,ease((t-duration+seam)/seam))
      out.weight=unit(weight)
      out.root.x=key.root.x
      out.root.y=key.root.y
      out.root.yaw=key.root.z
      out.root.confidence=key.w[6]
      return out
    }}
}
export type MotionTake=ReturnType<typeof player>

/** Compact playback only. Six local rotation vectors plus the separate
 * normalized screen-space root per key. Each vector is 3 × 11 signed
 * bits and 7 confidence bits. The time code is relative to duration. */
export function motionClip({format,duration,coverage,data}:MotionClip,options:MotionOptions={}):MotionTake{
  if(format!=='jima.motion.v1'||typeof data!=='string'||!data.length||data.length>1_620_000||
     !Number.isFinite(duration)||duration<=0||unit(coverage)!==coverage)throw Error('Invalid motion clip')
  const bytes=atob(data)
  if(!bytes.length||bytes.length%37)throw Error('Incomplete motion clip')
  const keys:MotionKey[]=[],axis=new Vector3()
  let at=0
  const byte=()=>bytes.charCodeAt(at++)
  while(at<bytes.length){
    const key=blank((byte()*256+byte())*duration/65535)
    if(keys.length&&key.t<=keys[keys.length-1].t)throw Error('Non-increasing motion keys')
    for(let i=0;i<7;i++){
      let word=0
      for(let j=0;j<5;j++)word=word*256+byte()
      key.w[i]=(word%128)/127
      word=Math.floor(word/128)
      const component=()=>{
        const n=word%2048-1023
        word=Math.floor(word/2048)
        return n/1023
      }
      axis.set(component(),component(),component()*PI)
      if(i===6)key.root.copy(axis)
      else{
        axis.x*=PI;axis.y*=PI
        const theta=axis.length()
        if(theta>0)key.q[i].setFromAxisAngle(axis.multiplyScalar(1/theta),theta)
      }
    }
    keys.push(key)
  }
  return player(keys,duration,coverage,options)
}

// The following conversion path is offline. Importing only motionClip in
// the game leaves out the landmark reader, calibration and temporal pass.
type Frame={t:number,world:number[][]|null,image?:number[][]|null,poses?:number}
type Input={format:string,fps:number,width:number,height:number,duration:number,landmarks?:string[],frames:Frame[]}
type Row=number[]|undefined
function confidence(p:Row){
  if(!Array.isArray(p)||p.length!==5||!p.every(Number.isFinite))return 0
  return ease(unit((Math.min(p[3],p[4])-.3)/.56))
}
const limit=(n:number,m:number)=>Math.max(-m,Math.min(m,n))
const vec=(row:number[])=>new Vector3(row[0],-row[1],-row[2])
const midpoint=(a:Vector3,b:Vector3)=>a.clone().lerp(b,.5)
function basis(x:Vector3,y:Vector3){
  x.normalize()
  const z=new Vector3().crossVectors(x,y).normalize()
  if(z.lengthSq()<.5)return new Quaternion()
  y.crossVectors(z,x)
  return new Quaternion().setFromRotationMatrix(new Matrix4().makeBasis(x,y,z))
}
function aim(direction:Vector3,angle:number){
  const q=new Quaternion().setFromUnitVectors(new Vector3(0,-1,0),direction)
  const extent=2*Math.acos(unit(q.w))
  if(extent>angle)q.slerp(new Quaternion(),1-angle/extent)
  return q
}
const armTracks=[[11,13,15],[12,14,16]]
function project(f:Frame,i:number,j:number,aspect:number){
  const a=f.image?.[i],b=f.image?.[j]
  if(!a||!b||Math.min(confidence(a),confidence(b))<.5)return
  return new Vector3((b[0]-a[0])*aspect,a[1]-b[1],0)
}
function quantile(x:number[],p:number){
  return x.sort((a,b)=>a-b)[Math.floor((x.length-1)*p)]??0
}
function calibrate(frames:Frame[],aspect:number){
  // A fixed camera can produce a persistent forward depth bias, especially
  // on orthographic footage. Estimate it from the measured torso, keeping
  // changes of pitch and independently measuring each projected segment.
  const pitch:number[]=[],lengths:number[][]=[[],[],[],[]]
  for(const f of frames){
    if(!Array.isArray(f.world)||(f.poses??1)!==1)continue
    const w=f.world
    if([11,12,23,24].every(i=>confidence(w[i])>.65)){
      const v=midpoint(vec(w[11]),vec(w[12])).sub(midpoint(vec(w[23]),vec(w[24])))
      const hips=vec(w[23]).sub(vec(w[24]))
      v.applyAxisAngle(new Vector3(0,1,0),Math.atan2(hips.z,hips.x))
      if(v.y>.1)pitch.push(Math.atan2(v.z,v.y))
    }
    for(const [side,chain] of armTracks.entries())for(let k=0;k<2;k++){
      const length=project(f,chain[k],chain[k+1],aspect)?.length()
      if(length&&length>.02)lengths[2*side+k].push(length)
    }
  }
  const neutral=quantile(pitch,.5)
  return {bias:limit(neutral-limit(neutral,.058),.488),
    span:lengths.map(a=>a.length>=8?quantile(a,.93):0)}
}

// At the instant the forearm points down the camera axis a tracker may
// briefly choose the other depth solution. Vote over nearby *visible*
// samples. A sustained reach behind the body still passes through.
function depthSign(frames:Frame[],index:number,from:number,to:number,dt:number){
  const bounds=Math.min(15,Math.floor(.182/dt))
  const depth:number[]=[]
  for(let i=Math.max(0,index-bounds);i<=Math.min(index+bounds,frames.length-1);i++){
    const f=frames[i]
    if(!f.world||(f.poses??1)!==1||Math.abs(f.t-frames[index].t)>.183||
      Math.min(confidence(f.world[from]),confidence(f.world[to]))<.35)continue
    depth.push(f.world[from][2]-f.world[to][2])
  }
  const median=quantile(depth,.5)
  return Math.abs(median)>.021?Math.sign(median):0
}

function solve(frame:Frame,aspect:number,cal:ReturnType<typeof calibrate>,frames:Frame[],index:number,dt:number){
  const key=blank(frame.t),w=frame.world
  if(!Array.isArray(w)||w.length!==33||(frame.poses??1)!==1)return key
  const strength=(...ids:number[])=>Math.min(...ids.map(i=>confidence(w[i])))
  const v=(i:number)=>vec(w[i])
  const pair=(i:number)=>midpoint(v(i),v(i+1))
  const across=strength(11,12)
  if(!across)return key
  const x=v(11).sub(v(12))
  if(x.length()<.075||x.length()>1.3)return key
  const pinned=strength(23,24)
  const hips=pinned?v(23).sub(v(24)):x
  const yaw=-Math.atan2(hips.z,hips.x)
  const left=frame.image?.[23],right=frame.image?.[24]
  if(left&&right&&(key.w[6]=Math.min(pinned,confidence(left),confidence(right)))>0)
    key.root.set((left[0]+right[0])*.5,-(left[1]+right[1])*.5,yaw)
  const unturn=new Quaternion().setFromAxisAngle(new Vector3(0,1,0),-yaw)
  const vertical=pinned?pair(11).sub(pair(23)):new Vector3(0,1,0)
  const frameQ=basis(x,vertical).premultiply(unturn)
  const a=new Euler().setFromQuaternion(frameQ,'YXZ')
  a.set(limit(a.x-(pinned?cal.bias:0),.51),limit(a.y,.69),limit(a.z,.39),'YXZ')
  key.q[0].setFromEuler(a)
  key.w[0]=across*(.46+.54*pinned)
  const local=key.q[0].clone().invert().multiply(unturn)
  // Face axes use the wider ear baseline with the forward nose ray.
  // Offset its tip to eye height before constructing the facial up axis.
  const face=strength(0,7,8)
  if(face){
    const ears=v(7).sub(v(8)),front=v(0).sub(pair(7))
    front.y+=.128*ears.length()
    const up=front.cross(ears)
    if(ears.length()>.04&&up.length()>.003){
      const q=basis(ears,up).premultiply(local)
      const h=new Euler().setFromQuaternion(q,'YXZ')
      h.set(limit(h.x,.39),limit(h.y,.9),limit(h.z,.32),'YXZ')
      key.q[1].setFromEuler(h).premultiply(key.q[0])
      key.w[1]=Math.min(face,across)
    }
  }
  for(const [side,chain]of armTracks.entries()){
    const s=side?-1:1
    const over=new Vector3()
    for(let k=0;k<2;k++){
      const i=2+2*side+k,from=chain[k],to=chain[k+1]
      const weight=Math.min(across,strength(from,to))
      if(!weight)break
      const d=v(to).sub(v(from))
      if(d.length()<.044||d.length()>.9)break
      d.normalize()
      const screen=project(frame,from,to,aspect)
      const span=cal.span[i-2]
      if(screen&&span&&screen.lengthSq()>.00001){
        // A limb spanning its visible length cannot also point at
        // the camera. Preserve sign and let foreshortening release depth.
        if(k)screen.sub(over)
        const ratio=unit(screen.length()/span)
        const extension=Math.sqrt(1-(k?.874:.983)*ratio*ratio)
        const sign=k?depthSign(frames,index,from,to,dt)||Math.sign(d.z):Math.sign(d.z)
        let z:number
        if(!k){
          z=limit(.68*d.z,.92*extension)
          const fore=project(frame,chain[1],chain[2],aspect)
          if(fore&&cal.span[i-1]){
            const line=unit((1.1-Math.max(0,screen.angleTo(fore)))/.86)
            const slack=unit((.88-ratio)/.177)*unit((.89-fore.length()/cal.span[i-1])/.231)
            const distance=span*.964-screen.length()
            over.copy(screen).setLength(Math.max(0,distance)*slack*line)
            z*=1.-.666*slack*line
          }
        }else{
          const blend=.856+.129*unit((.914-ratio)/.24)
          z=sign*(extension*blend+(1-blend)*Math.abs(d.z))
        }
        screen.setLength(Math.sqrt(Math.max(0,1-z*z))).z=z
        d.lerp(screen,k?.934:.85).normalize()
      }
      d.applyQuaternion(local)
      if(k===0){
        // Keep the low elbow clear of the side seam.
        const low=ease(unit((-d.y-.29)/.59))
        const outside=.126*low*unit(1-1.91*Math.abs(d.z))
        if(s*d.x<outside&&low>0)d.x+=s*low*(outside-s*d.x)
        if(d.y>.86&&d.x*s<.145)d.x=s*.145
        d.normalize()
      }else d.applyQuaternion(key.q[i-1].clone().invert())
      key.q[i]=aim(d,k?2.53:2.72)
      key.w[i]=k?Math.min(weight,key.w[i-1]):weight
    }
  }
  return key
}

function clean(keys:MotionKey[],dt:number,options:MotionOptions){
  const gap=Math.max(0,options.gap??.125),sigma=Math.max(0,options.smoothing??.048)
  const origin=keys.find(k=>k.w[6])?.root.clone()
  if(origin)for(const k of keys)if(k.w[6]){
    k.root.sub(origin)
    k.root.z=wrap(k.root.z)
  }
  for(let j=0;j<7;j++){
    let last=-1
    for(let i=0;i<keys.length;i++){
      if(!keys[i].w[j])continue
      if(last>=0&&i-last>1){
        const a=keys[last],b=keys[i]
        const span=b.t-a.t
        if(span<=gap+dt+1e-7)for(let k=last+1;k<i;k++){
          const out=keys[k],u=(out.t-a.t)/span
          out.w[j]=.93*Math.min(a.w[j],b.w[j])
          if(j===6){
            out.root.lerpVectors(a.root,b.root,u)
            out.root.z=wrap(a.root.z+u*wrap(b.root.z-a.root.z))
          }else out.q[j].copy(a.q[j]).slerp(b.q[j],u)
        }
      }
      last=i
    }
  }
  if(!sigma)return keys
  // Centred angular filter. Taper confidence beside an occlusion.
  const size=Math.min(16,Math.ceil(sigma*2.25/dt))
  return keys.map((k,i)=>{
    const out=blank(k.t)
    for(let j=0;j<7;j++){
      if(!k.w[j])continue
      let mass=0,sum=0
      for(let p=Math.max(0,i-size);p<=Math.min(keys.length-1,i+size);p++){
        const tap=keys[p],a=Math.exp(-.5*((tap.t-k.t)/sigma)**2)
        sum+=a
        const u=tap.w[j]*a
        if(u<=0)continue
        mass+=u
        if(j===6){
          out.root.x+=tap.root.x*u
          out.root.y+=tap.root.y*u
          out.root.z+=wrap(tap.root.z-k.root.z)*u
        }else out.q[j].slerp(tap.q[j],u/mass)
      }
      if(j===6){out.root.multiplyScalar(1/mass);out.root.z=wrap(k.root.z+out.root.z)}
      out.w[j]=unit(mass/sum)
    }
    return out
  })
}

/** Parse the local MediaPipe exchange. The anatomy uses metres at the
 * hip origin, +X image right, +Y down, +Z away. Image root displacement
 * stays normalized and separate. A monocular clip gives no world travel. */
export function motionTake(raw:unknown,options:MotionOptions={}):MotionTake{
  const data=raw as Input
  if(data?.format!=='jima.mocap.v1'||!Array.isArray(data.frames)||!data.frames.length||
      data.frames.length>32768||!Number.isFinite(data.duration)||data.duration<=0||
      !(data.fps>0&&data.fps<=480)||!(data.width>0&&data.height>0)||
      !Number.isFinite(data.width/data.height))throw Error('Expected a finite jima.mocap.v1 take')
  if(data.landmarks&&(data.landmarks[11]!=='left_shoulder'||data.landmarks[16]!=='right_wrist'||
     data.landmarks[23]!=='left_hip'))throw Error('Expected MediaPipe anatomy order')
  const {frames,duration}=data
  let previous=-1
  for(const f of frames){
    if(!Number.isFinite(f?.t)||f.t<0||f.t<=previous||f.t>duration+1e-6)
      throw Error('Invalid take timestamps')
    previous=f.t
  }
  const aspect=data.width/data.height,cal=calibrate(frames,aspect),dt=1/data.fps
  const keys:MotionKey[]=[]
  let count=0
  const maxGap=dt+Math.max(0,options.gap??.125)+1e-6
  for(const [i,f]of frames.entries()){
    const key=solve(f,aspect,cal,frames,i,dt)
    const last=i?frames[i-1].t:-dt
    // Some decoders omit dropped frames entirely. Do not interpolate
    // motion through a long timestamp jump with no explicit null rows.
    if(!i&&f.t>maxGap)keys.push(blank(0))
    else if(i&&f.t-last>maxGap){
      const edge=Math.min(dt,(f.t-last)*.4)
      keys.push(blank(Math.max(0,last+edge)),blank(f.t-edge))
    }
    keys.push(key)
    if(key.w[2]||key.w[4])count++
  }
  if(duration-previous>maxGap)keys.push(blank(previous+dt))
  return player(clean(keys,dt,options),duration,count/frames.length,options)
}
