import {Euler,Quaternion,Vector3} from 'three'
import type {Fit,Joint,footSample} from './people.ts'

/** A fixed-camera, front-facing study. Positions are in fractions of a
 * fitted hip–ankle span. The two sides follow people.ts (-X, +X). */
type Step={x:number,y:number,z:number,yaw:number,knee:number,pitch:number}
type Root={x:number,y:number,z:number,yaw:number,roll:number}
type Key=Root&{t:number,feet:[Step,Step]}
type Options={loop?:boolean,seam?:number}
type Counts=[number,number]
export type PerformanceLegClip={format:'jima.performance-legs.v1',duration:number,coverage:number,ankles:Counts,viewYaw:number,data:string,poles?:'angle'}
const rootFields=['x','y','z','yaw','roll'] as const
const stepFields=['x','y','z','yaw','knee','pitch'] as const
const clamp=(x:number,min:number,max:number)=>Math.max(min,Math.min(max,x))
const unit=(x:number)=>Number.isFinite(x)?clamp(x,0,1):0
const smooth=(t:number)=>t*t*(3-2*t)
const mix=(a:number,b:number,u:number)=>a+(b-a)*u
const step=(s:number):Step=>({x:s*.022,y:0,z:0,yaw:s*.126,knee:s*.138,pitch:0})
const blank=(t:number):Key=>({t,x:0,y:0,z:0,yaw:0,roll:0,feet:[step(-1),step(1)]})
const interpolate=(out:Key,a:Key,b:Key,u:number)=>{
  for(const field of rootFields)out[field]=mix(a[field],b[field],u)
  for(let i=0;i<2;i++)for(const field of stepFields)out.feet[i][field]=mix(a.feet[i][field],b.feet[i][field],u)
}

/** One reusable sample per actor. Feed support positions through the same
 * terrain probe, pelvis ceiling and two-link reach as the authored gait. */
export class PerformanceLegs{
  readonly key=blank(0)
  weight=0
  /** Legacy keys stored a slope with the knee forced into the front half-plane. */
  angular=false
  // Per-fit knee opening. Cleared on each sample, set by plant().
  clearance=0
  private turn=new Quaternion()
  private angles=new Euler(0,0,0,'YXZ')
  plant(minus:ReturnType<typeof footSample>,plus:ReturnType<typeof footSample>,f:Fit){
    const w=this.weight
    if(!w)return
    const ankle=.087*f.scale,L=f.hip-ankle
    // A fuller leg can need extra room when the stance closes. Open
    // the bend planes only, leaving both anchors and the take intact.
    const bulk=.6*(f.fullness??0)+.4*(f.build??0)
    this.clearance=0
    if(this.angular&&bulk>.25){
      const [a,b]=this.key.feet
      const narrow=smooth(unit((.42-Math.abs(a.x-b.x))/.185))
      const close=smooth(unit((.56-Math.abs(a.z-b.z))/.35))
      const level=smooth(unit((.203-Math.abs(a.y-b.y))/.136))
      const room=.195*smooth(unit((.68+a.knee-b.knee)/.61))
      this.clearance=room*smooth(unit((bulk-.25)/.75))*narrow*close*level
    }
    // Contact centres are separated offline. This per-fit margin must
    // remain constant even as the opposite foot leaves the ground.
    const margin=Math.max(.068*f.scale-.075*L,(f.leg-.12*L)*.46)
    for(let i=0;i<2;i++){
      const s=i?1:-1,q=i?plus:minus,p=this.key.feet[i]
      const x=L*p.x+s*margin
      q.x=mix(q.x,x,w)
      q.z=mix(q.z,L*p.z,w)
      q.lift=mix(q.lift,ankle*Math.cos(p.pitch)+.161*f.scale*Math.sin(p.pitch)+L*p.y,w)
      q.yaw=mix(q.yaw,p.yaw,w)
      q.pitch=mix(q.pitch,p.pitch,w)
      q.roll*=1-w
    }
  }
  root(hip:Pick<Joint,'position'|'quaternion'>,f:Fit,yL:number,yR:number){
    const w=this.weight
    if(!w)return
    const a=this.key,L=f.hip-.087*f.scale,p=hip.position
    p.x=mix(p.x,L*a.x,w)
    p.y=mix(p.y,f.hip-.005*f.scale+.5*(yL+yR)+L*a.y,w)
    p.z=mix(p.z,L*a.z,w)
    hip.quaternion.slerp(this.turn.setFromEuler(this.angles.set(.026,a.yaw,a.roll)),w)
  }
  /** Captured flexion already supplies the bend. Retain the shared reach
   * ceiling, removing the extra walking cushion near full extension. */
  settle(hip:Pick<Joint,'position'>,requested:number,ceiling:number){
    if(!this.angular||!this.weight)return
    // The IK angle gains rapidly near full extension. Soften the
    // support limit during the first part of a lift, keeping both
    // steady standing and the full tuck close to the measured pose.
    const [a,b]=this.key.feet
    const rise=Math.max(a.y+tip(a.pitch),b.y+tip(b.pitch))
    const roll=unit(rise/.268)
    const width=.006+.14*roll*(1-roll)
    const limit=Math.min(requested,ceiling)-.25*width*unit(1-Math.abs(requested-ceiling)/width)**2
    hip.position.y=mix(hip.position.y,limit,this.weight)
  }
  pole(s:number){
    // reach() projects and mutates its input.
    const pole=this.key.feet[s<0?0:1].knee
    if(!this.angular)return new Vector3(mix(s*.138,pole,this.weight),.014,1)
    const angle=mix(Math.atan(s*.138),pole+s*this.clearance,this.weight)
    return new Vector3(Math.sin(angle),0,Math.cos(angle))
  }
}

function player(keys:Key[],duration:number,coverage:number,ankles:Counts,options:Options,viewYaw:number,angular=false){
  const repeat=!!options.loop
  const seam=repeat?clamp(options.seam??.18,.001,duration*.24):0
  const supported=coverage>.12&&Math.max(...ankles)>.12
  return {duration,coverage,ankles,viewYaw,keys,
    sample(seconds:number,weight=1,out=new PerformanceLegs()){
      let t=Number.isFinite(seconds)?seconds:0
      t=repeat?((t%duration)+duration)%duration:clamp(t,0,duration)
      // Keep upper and lower observations on motionTake's time curve.
      if(t<seam){const k=t/seam;t*=k*(2-k)}
      let a=0,b=keys.length-1
      while(b-a>1){const m=(a+b)>>>1;if(keys[m].t>t)b=m;else a=m}
      const first=keys[a],last=keys[b]
      out.key.t=t
      interpolate(out.key,first,last,a===b?0:unit((t-first.t)/(last.t-first.t)))
      if(t>duration-seam)interpolate(out.key,out.key,keys[0],smooth((t-duration+seam)/seam))
      out.angular=angular
      out.clearance=0
      out.weight=supported?unit(weight):0
      return out
    },
    // 36 bytes per frame, including the timestamp. No source frames,
    // identifiers or subject measurements travel with a playback clip.
    pack():PerformanceLegClip{
      let data='',previous=-1
      const put=(x:number)=>{data+=String.fromCharCode(x>>>8,x&255)}
      const number=(v:number)=>put(Math.round(v*16384)+32768)
      for(const key of keys){
        const t=Math.round(65535*unit(key.t/duration))
        if(t<=previous)throw Error('Leg clip time resolution exceeded')
        previous=t
        put(t)
        for(const field of rootFields)number(key[field])
        for(const foot of key.feet)for(const field of stepFields)number(foot[field]*(angular&&field==='knee'?.5:1))
      }
      return {format:'jima.performance-legs.v1',duration,coverage,ankles,viewYaw,data:btoa(data),...(angular?{poles:'angle' as const}:{})}
    }
  }
}

export type PerformanceLegTake=ReturnType<typeof player>

export function performanceLegClip(clip:PerformanceLegClip,options:Options={}):PerformanceLegTake{
  if(clip?.format!=='jima.performance-legs.v1'||typeof clip.data!=='string'||clip.data.length>1_572_864||
     clip.poles!==undefined&&clip.poles!=='angle'||!Number.isFinite(clip.viewYaw)||Math.abs(clip.viewYaw)>Math.PI||
     !Number.isFinite(clip.duration)||clip.duration<=0||unit(clip.coverage)!==clip.coverage||
     !Array.isArray(clip.ankles)||clip.ankles.length!==2||!clip.ankles.every(v=>unit(v)===v))
    throw Error('Invalid leg clip')
  const bytes=atob(clip.data),keys:Key[]=[]
  if(!bytes.length||bytes.length%36||bytes.length>32768*36)throw Error('Incomplete leg clip')
  let i=0
  const word=()=>bytes.charCodeAt(i++)*256+bytes.charCodeAt(i++)
  const number=()=>(word()-32768)/16384
  while(i<bytes.length){
    const k=blank(word()/65535*clip.duration)
    if(keys.length&&k.t<=keys[keys.length-1].t)throw Error('Non-increasing leg clip keys')
    for(const field of rootFields)k[field]=number()
    for(const p of k.feet)for(const field of stepFields)p[field]=number()*(clip.poles&&field==='knee'?2:1)
    keys.push(k)
  }
  return player(keys,clip.duration,clip.coverage,clip.ankles,options,clip.viewYaw,clip.poles==='angle')
}

// Offline observations. The two detectors use different anatomical
// indices, confidence scales and origin conventions. Only the image
// provides placement; hip-relative world points constrain orientation.
type Frame={t:number,poses?:number,image?:number[][]|null,world?:number[][]|null,root?:number[]}
type Take={format:string,width:number,height:number,fps:number,duration:number,frames:Frame[],landmarks?:string[]}
type Point={x:number,y:number,z:number,w:number}
type Maybe=Point|undefined
function read(raw:unknown,format:string){
  const a=raw as Take
  if(a?.format!==format||!(a.fps>0&&a.fps<=480&&a.width>0&&a.height>0&&a.duration>0)||
    !Number.isFinite(a.width+a.height+a.duration)||!Array.isArray(a.frames)||!a.frames.length||a.frames.length>32768)
    throw Error('Invalid '+format+' take')
  let previous=-1
  for(const f of a.frames){
    if(!Number.isFinite(f?.t)||f.t<0||f.t<=previous||f.t>a.duration+1e-6)throw Error('Invalid leg timestamps')
    previous=f.t
  }
  return a
}
function point(p:number[]|undefined,aspect=0,whole=false):Maybe{
  if(!Array.isArray(p)||p.length!==(whole?3:5)||!p.every(Number.isFinite))return
  const [x,y,z]=p
  if(aspect&&(x<0||x>1||y<0||y>1))return
  const w=whole?unit((z-.22)/.49):unit((Math.min(p[3],p[4])-.38)/.49)
  if(w>.12)return {x:x*(aspect||1),y:-y,z:aspect?0:-z,w}
}
function pair(a:Maybe,b:Maybe,k=.5):Maybe{
  if(a&&b)return {x:mix(a.x,b.x,k),y:mix(a.y,b.y,k),z:mix(a.z,b.z,k),w:Math.min(a.w,b.w)}
}
function observations(main:Take,aux?:Take){
  const aspect=main.width/main.height
  if(aux&&(Math.abs(aux.duration-main.duration)>.15||Math.abs(aux.width/aux.height/aspect-1)>.015))
    throw Error('Expected the same recording for both leg passes')
  const metric=main.frames.some(f=>f.root!=null)
  const mp=[11,12,23,24,25,26,27,28,29,30,31,32],rt=[5,6,11,12,13,14,15,16,19,22,17,20]
  let j=0
  return main.frames.map(f=>{
    let g:Frame|undefined
    if(aux){
      const d=(i:number)=>Math.abs(aux.frames[i].t-f.t)
      while(j+1<aux.frames.length&&d(j+1)<d(j))j++
      if(d(j)<=.55/aux.fps+1e-5)g=aux.frames[j]
    }
    // Never mix detections from an ambiguous auxiliary pass into an
    // otherwise valid primary track.
    if(g&&(g.poses??1)!==1)g=undefined
    const single=(f.poses??1)<=1
    const image:Maybe[]=[],world:Maybe[]=[]
    if(single)for(const [i,id] of mp.entries()){
      // On a waist-up take a keypoint head can place the ankle on a
      // sleeve with a high score. Respect the source's crop projection.
      const raw=f.poses!==0&&f.image?.length===33?f.image[id]:undefined
      const clipped=raw&&(raw[0]<-.04||raw[0]>1.04||raw[1]<-.04||raw[1]>1.04)
      const a=point(raw,aspect)
      const r=(n:number)=>!clipped&&g?.image?.length===133?point(g.image[n],aspect,true):undefined
      const b=r(rt[i]),c=id>=31?pair(b,r(rt[i]+1))??b:b
      image[id]=a&&c?pair(a,c,c.w/(a.w+c.w)):a??c
      if(f.poses!==0&&f.world?.length===33)world[id]=point(f.world[id])
      // Triangulated captures may also carry a floor-aligned hip origin
      // in metres. Stay entirely in that space, including through holes.
      if(metric){
        const p=world[id],r=f.root
        image[id]=p&&Array.isArray(r)&&r.length===3&&r.every(Number.isFinite)?
          {x:r[0]+p.x,y:-r[1]+p.y,z:-r[2]+p.z,w:p.w}:undefined
      }
    }
    return {t:f.t,image,world,hip:pair(image[23],image[24]),metric,inferred:false,screen:[NaN,NaN]}
  })
}

type Observation=ReturnType<typeof observations>[number]
type Signal=(a:Observation)=>number|undefined
function quantile(series:(number|undefined)[],p=.5,base=0){
  const a=(series.filter(Number.isFinite) as number[]).sort((x,y)=>x-y)
  return a[Math.floor((a.length-1)*p)]??base
}
function distance(a:Maybe,b:Maybe){
  if(a&&b)return Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z)
}

/** A three-sample median removes single-frame tracker flips. Filter on
 * timestamps, bridge very short occlusions and otherwise hold support.
 * All decisions are offline so seeking and reverse scrubbing agree. */
function channel(frames:Observation[],read:(a:Observation,i:number)=>number|undefined,base:number,seconds=.13){
  const raw=frames.map(read)
  const values=raw.map((v,i)=>{
    const a=raw[i-1],b=raw[i+1]
    if(v!=null&&a!=null&&b!=null&&frames[i+1].t-frames[i-1].t<.106)
      return clamp(v,Math.min(a,b),Math.max(a,b))
    return v
  })
  let prev=-1
  for(let i=0;i<=values.length;i++){
    const value=values[i]
    if(i<values.length&&value==null)continue
    const left=values[prev]??value??base
    for(let j=prev+1;j<i;j++){
      const u=prev<0||value==null?0:unit(1-(frames[i].t-frames[j].t)/Math.min(.23,frames[i].t-frames[prev].t))
      values[j]=mix(left,value??left,smooth(u))
    }
    prev=i
  }
  const v=values as number[]
  return frames.map(({t},i)=>{
    let sum=0,mass=0
    for(let j=Math.max(0,i-120);j<=Math.min(v.length-1,i+120);j++){
      const u=(frames[j].t-t)/seconds
      if(u>1)break
      if(u<=-1)continue
      const w=(1-u*u)**3
      sum+=v[j]*w;mass+=w
    }
    return sum/mass
  })
}

// Keep a stable, oblique single-camera take in a frontal rig frame.
// Absolute 3D translation is unknowable. Leave travel in the image plane,
// and use the tracker's depth cue only relative to each measured pelvis.
function oblique(frames:Observation[],main:Take){
  const angles=frames.flatMap(({world:p})=>{
    const l=p[23],r=p[24]
    return l&&r?[Math.atan2(r.z-l.z,l.x-r.x)]:[]
  })
  const heading=quantile(angles)
  if(angles.length<frames.length*.72||Math.abs(heading)<.41||Math.abs(heading)>1.34||
    quantile(angles.map(a=>Math.abs(a-heading)))>.28)return
  const {L,depth,cx,cy}=calibration(frames)
  const pitch=clamp(quantile(frames.map(({world:p})=>{
    const a=pair(p[27],p[28]),h=pair(p[23],p[24])
    if(a&&h&&a.y<h.y-.7*depth)return (a.z-h.z)/(a.y-h.y)
  })),-.42,.42)
  for(const [i,a] of frames.entries()){
    const hip=a.hip,raw=main.frames[i].world
    a.screen=[28,27].map(id=>a.image[id]?(a.image[id]!.x-cx)/L:NaN)
    a.metric=true;a.inferred=true
    if(!hip||!Array.isArray(raw)||raw.length!==33){
      a.image=[];a.world=[];a.hip=undefined
      continue
    }
    for(const [id,point] of a.image.entries())if(point){
      const w=raw[id]
      const z=Array.isArray(w)&&w.length===5&&w.every(Number.isFinite)?clamp((-w[2]+pitch*w[1])/depth,-1.02,1.02):0
      a.world[id]={x:(point.x-hip.x)/L,y:(point.y-hip.y)/L,z,w:point.w}
      a.image[id]={x:(point.x-cx)/L,y:(point.y-cy)/L,z,w:point.w}
    }
    a.hip=pair(a.image[23],a.image[24])
  }
  return heading
}

function faceCamera(frames:Observation[],heading?:number){
  // Rotate both metric point sets into a common frontal frame, retaining
  // relative travel for an oblique triangulated capture.
  const yaw=heading??quantile(frames.map(({world:p})=>{
    const l=p[23],r=p[24]
    if(l&&r)return Math.atan2(r.z-l.z,l.x-r.x)
  }))
  const c=Math.cos(yaw),s=Math.sin(yaw)
  for(const a of frames){
    for(const p of [...a.image,...a.world])if(p){
      const {x,z}=p
      p.x=c*x-s*z;p.z=s*x+c*z
    }
    a.hip=pair(a.image[23],a.image[24])
  }
  return yaw
}

// Calibrate screen distances once, in image-height units. A shortened
// thigh in a deep bend must not change the scale of the next frame.
function calibration(frames:Observation[]){
  const q=(read:Signal,p=.5,base=0)=>quantile(frames.map(read),p,base)
  const span=(a:Maybe[])=>{
    const thigh=distance(a[23],a[25]),calf=distance(a[25],a[27])
    const b=distance(a[24],a[26]),c=distance(a[26],a[28])
    return Math.max((thigh&&calf?thigh+calf:distance(a[23],a[27]))??0,
      (b&&c?b+c:distance(a[24],a[28]))??0)||undefined
  }
  const shoulder=q(a=>distance(a.hip,pair(a.image[11],a.image[12])),.8,.25)
  const metric=frames[0].metric
  const L=clamp(q(a=>span(a.image),metric?.52:.86,shoulder*1.61),.08,1.6)
  const depth=clamp(q(a=>span(a.world),.5,.8),.45,1.35)
  const width=q(({image:p})=>p[23]&&p[24]?p[23].x-p[24].x:undefined,.5,L*.25)
  const sign=width<0?-1:1
  const hip=clamp(Math.abs(width)*.5/L,.086,.164)
  const cx=q(a=>a.hip?.x)
  const cy=q(a=>a.hip?.y,.75)
  const cz=metric?q(a=>a.hip?.z):q(({world:p})=>pair(p[27],p[28])?.z)
  return {L,depth,sign,hip,cx,cy,cz,q,metric}
}
type Calibration=ReturnType<typeof calibration>

function pelvis(frames:Observation[],keys:Key[],cal:Calibration){
  const {L,sign,cx,cy,cz,depth,metric}=cal
  const x=channel(frames,a=>a.hip?.x,cx)
  const y=channel(frames,a=>a.hip?.y,cy)
  const z=channel(frames,a=>metric?a.hip?.z:pair(a.world[27],a.world[28])?.z,cz,metric?.12:.22)
  const yaw=channel(frames,({world:p})=>{
    const l=p[23],r=p[24]
    if(l&&r)return metric?clamp(Math.atan2(r.z-l.z,l.x-r.x),-.965,.965):
      clamp(Math.atan2(r.z-l.z,Math.max(.08,(l.x-r.x)*sign)),-.76,.76)
  },0,.18)
  const roll=channel(frames,({image:p})=>{
    const l=p[23],r=p[24]
    if(l&&r)return clamp(Math.atan2(l.y-r.y,metric?Math.hypot(l.x-r.x,l.z-r.z):Math.max(.12*L,(l.x-r.x)*sign)),-.25,.25)
  },0,.17)
  const bias=quantile(yaw)
  for(const [i,k] of keys.entries()){
    k.x=clamp(sign*(x[i]-cx)/L,-.89,.89)
    const vertical=clamp((y[i]-cy)/L,-.47,.62)
    k.y=vertical*mix(.36,1,smooth(unit(Math.abs(vertical)/.108)))
    // Without measured depth, use a low-gain hip-relative cue and
    // a posterior shift in flexion to keep the knee over its toes.
    k.z=metric?clamp((z[i]-cz)/L,-.89,.89):
      clamp((cz-z[i])*.32/depth,-.083,.083)+Math.min(0,k.y)*.35
    k.yaw=yaw[i]-bias
    k.roll=roll[i]*.82
  }
}

// Repeated jumps have much shorter contacts than ordinary steps.
// Find opposing ankle motion first. Accept a flight only if the pair
// actually leaves its local floor, measured between two stationary
// extrema. Recalculate the floor after each landing to reject drift.
function jumps(frames:Observation[],cal:Calibration){
  const {L,sign}=cal
  const width=channel(frames,({image:p})=>{
    const l=p[27],r=p[28]
    if(l&&r)return (l.x-r.x)*sign/(2*L)
  },0,.081)
  const mean=(i:number)=>channel(frames,({image:p})=>pair(p[i],p[i+1])?.y,0,.076)
  const ankle=mean(27),toe=mean(31)
  const height=channel(frames,a=>{
    const foot=pair(a.image[27],a.image[28])
    if(a.hip&&foot)return clamp((a.hip.y-foot.y)/L-1,-.52,0)
  },0,.097)
  const velocity=width.map((_,i)=>{
    const a=Math.max(0,i-1),b=Math.min(width.length-1,i+1)
    return (width[b]-width[a])/Math.max(.008,frames[b].t-frames[a].t)
  })
  const air=width.map(()=>0),pitch=width.map(()=>0)
  let count=0,together=0
  const legs=[27,28].map(id=>channel(frames,({image:p})=>p[id]?.y,0,.076))
  for(let i=1;i<width.length-1;){
    if(Math.abs(velocity[i])<.56){i++;continue}
    const d=Math.sign(velocity[i]),a=i-1
    while(i<width.length-1&&velocity[i]*d>.43)i++
    const b=i,dt=frames[b].t-frames[a].t
    if(dt<.10||dt>.65||Math.abs(width[b]-width[a])<.118)continue
    if(frames.slice(a,b+1).some(f=>!f.image[27]||!f.image[28]))continue
    const phase=(j:number)=>(frames[j].t-frames[a].t)/dt
    const apex=(signal:number[])=>{
      const lo=quantile(signal.slice(Math.max(0,a-2),a+1)),hi=quantile(signal.slice(b,b+3))
      const heights=[]
      for(let j=a+1;j<b;j++){
        const u=phase(j)
        if(u>.22&&u<.78)heights.push((signal[j]-mix(lo,hi,u))/(L*4*u*(1-u)))
      }
      return quantile(heights)
    }
    const h=clamp(apex(ankle),0,.42)
    if(h<.026)continue
    // A split step changes the apparent leg span too. Require both
    // ankles to rise over their own local floor on most excursions.
    const heights=legs.map(a=>apex(a))
    if(Math.min(...heights)>.27*h)together++
    const sole=clamp(apex(toe),h*.48,h)
    count++
    for(let j=a+1;j<b;j++){
      const u=phase(j),arc=4*u*(1-u)
      air[j]=sole*arc
      pitch[j]=Math.min(.32,(h-sole)*5)*arc
    }
  }
  if(count>=2&&together*2>=count)return {air,pitch,height}
}

function supports(frames:Observation[],keys:Key[],cal:Calibration,side:number,jump:ReturnType<typeof jumps>,mild:number){
  const {L,sign,hip,cx,depth,q,metric,cz}=cal
  const s=side?1:-1,id=side?23:24,ankle=id+4,heel=id+6,toe=id+8
  const measured=frames.filter(a=>a.image[ankle]).length
  if(measured<frames.length*.12){
    for(const k of keys)k.feet[side].x+=s*hip
    return measured/frames.length
  }
  const floor=(id:number)=>q(a=>a.image[id]?.y,.16)
  const floorA=floor(ankle),floorH=floor(heel),floorT=floor(toe)
  const X=channel(frames,({image:p})=>p[ankle]?.x,cx,.108)
  const A=channel(frames,({image:p})=>{
    const a=p[ankle],b=p[heel],c=p[toe]
    if(!a)return
    const foot=(b&&c)?((b.y-floorH)+(c.y-floorT))*.5:a.y-floorA
    return clamp(mix(a.y-floorA,foot,.38)/L,-.09,1.14)
  },0,.105)
  // Perspective changes the ankle's floor height as the performer
  // travels. Follow a slow, low envelope locally, capped so that a
  // sustained one-leg balance still counts as a lift.
  let lo=0,hi=0
  const H=metric&&!frames[0].inferred?A:A.map((h,i)=>{
    const t=frames[i].t
    while(lo<i&&frames[lo].t<t-.64)lo++
    while(hi<frames.length&&frames[hi].t<=t+.64)hi++
    return h-clamp(quantile(A.slice(lo,hi),.24),-.047,.124)
  })
  const Z=channel(frames,({world:p,image})=>{
    const foot=image[ankle]
    if(metric)return foot?clamp((foot.z-cz)/L,-1.32,1.32):undefined
    const a=p[ankle],b=p[side?28:27]
    if(a&&b)return clamp((a.z-b.z)*.39/depth,-.29,.29)
  },0,metric?.21:.145)
  const yaw=channel(frames,({image:p})=>{
    const h=p[heel],t=p[toe]
    if(t&&h)return s*clamp(s*sign*(t.x-h.x)/(.27*L),-.14,.61)
  },.126*s,.16)
  const bias=quantile(yaw)-.11*s
  const pitch=channel(frames,({image:p})=>{
    const t=p[toe],h=p[heel]
    if(t&&h)return metric?clamp(Math.atan2(h.y-t.y,Math.hypot(t.x-h.x,t.z-h.z)),0,1.24):
      clamp((h.y-floorH-t.y+floorT)/(.25*L),-.29,.59)
  },0,.15)
  const knee=channel(frames,({image:p,world:w})=>{
    const a=pair(p[id],p[ankle],.522),b=pair(w[id],w[ankle],.522),k=p[id+2],v=w[id+2]
    if(!a||!k)return
    if(metric){
      const h=p[id]!,f=p[ankle]!
      const dx=f.x-h.x,dy=f.y-h.y,dz=f.z-h.z
      const x=(dx*(k.y-h.y)-dy*(k.x-h.x))/(L*L)
      const z=(dz*(k.y-h.y)-dy*(k.z-h.z))/(L*L)
      const strength=smooth(unit((Math.hypot(x,z)-.019)/.079))
      return mix(s*.11,clamp(Math.atan2(x,z),-2.46,2.46),strength)
    }
    const dz=b&&v?Math.max(.144,(v.z-b.z)/depth):.2
    const pole=sign*(k.x-a.x)/L/dz
    return s*clamp(s*pole+.052,mild?-.87:-.23,1.12)
  },.138*s,.144)

  const inferred=frames[0].inferred
  const travel=inferred?channel(frames,a=>Number.isFinite(a.screen[side])?a.screen[side]*L:undefined,0,.108):X
  // A depth change from a wobbling tracker cannot unlock a foot. Look
  // for a visible lift or sustained image-plane travel across the foot.
  const moving=H.map((h,i)=>{
    if(jump)return jump.air[i]>0
    const t=frames[i].t
    let a=i,b=i
    while(a>0&&t-frames[a-1].t<=.112)a--
    while(b+1<frames.length&&frames[b+1].t-t<=.112)b++
    return h>.053||Math.abs(travel[b]-travel[a])>.071*L||metric&&!inferred&&Math.abs(Z[b]-Z[a])>.102
  })
  // Join short breaks within a single swing and discard isolated blips.
  const runs=(visit:(a:number,b:number,v:boolean)=>void)=>{
    for(let a=0,b=0;a<moving.length;a=b){
      while(b<moving.length&&moving[b]===moving[a])b++
      visit(a,b,moving[a])
    }
  }
  if(!jump)runs((a,b,v)=>{
    if(!v&&a&&b<moving.length&&frames[b].t-frames[a].t<.16)moving.fill(true,a,b)
    if(!v)return
    const last=b-1,elapsed=frames[last].t-frames[a].t
    const shift=Math.hypot((travel[last]-travel[a])/L,inferred?0:Z[last]-Z[a])
    if(elapsed<.10||elapsed<.32&&shift<.114&&H.slice(a,b).every(h=>h<.088))moving.fill(false,a,b)
  })
  const feet=keys.map(k=>k.feet[side])
  for(const [i,p] of feet.entries()){
    p.x=clamp(sign*(X[i]-cx)/L,-1.32,1.32)
    const lift=clamp(H[i]-.013,0,1.09)*smooth(unit((H[i]-.043)/.051))
    p.pitch=jump?jump.pitch[i]:Math.max(0,pitch[i])*smooth(unit(lift/.20))
    p.y=jump?jump.air[i]:Math.max(0,lift-(metric?tip(p.pitch):.194*Math.sin(p.pitch)))
    p.z=Z[i]
    p.yaw=yaw[i]-bias*.81
    p.knee=knee[i]
  }
  // One median anchor per contact. The knee remains free while the sole
  // is held. Only move between anchors inside the detected swing.
  runs((a,b,v)=>{
    if(v)return
    const contact=feet.slice(a,b)
    const x=quantile(contact.map(p=>p.x)),z=quantile(contact.map(p=>p.z)),yaw=quantile(contact.map(p=>p.yaw))
    for(const p of contact){p.x=x;p.y=0;p.z=z;p.yaw=yaw;p.pitch=0}
  })
  runs((a,b,v)=>{
    if(!v)return
    for(let i=a;i<b;i++)for(const j of [a-1,b])if(feet[j]){
      const u=smooth(unit(Math.abs(keys[i].t-keys[j].t)/(jump?.065:.107)))
      for(const field of ['x','z','yaw'] as const)feet[i][field]=mix(feet[j][field],feet[i][field],u)
    }
  })
  return measured/frames.length
}

// Fitted toe pivot relative to the neutral ankle, in leg spans.
const tip=(pitch:number)=>.207*Math.sin(pitch)-.112*(1-Math.cos(pitch))

// Rebuild each ray from unit directions and the existing rig's .522/.478
// ratio. The tracker may lengthen a calf during a turn. Anchored ankles
// constrain the pelvis first, then the measured axes aim the free leg.
function directions(frames:Observation[],keys:Key[]){
  const inferred=frames[0].inferred
  const legs=[24,23].map((id,side)=>{
    const rows=frames.map(({world:p})=>{
      const h=p[id],k=p[id+2],a=p[id+4]
      if(!h||!k||!a)return
      const u=new Vector3(k.x-h.x,k.y-h.y,k.z-h.z)
      const v=new Vector3(a.x-k.x,a.y-k.y,a.z-k.z)
      if(Math.min(u.length(),v.length())<.21||Math.max(u.length(),v.length())>.76)return
      const d=u.normalize().clone().multiplyScalar(.522).addScaledVector(v.normalize(),.478)
      return {u,d}
    })
    const present=rows.some(Boolean)
    const sample=(name:'u'|'d',axis:'x'|'y'|'z')=>channel(frames,(_,i)=>rows[i]?.[name][axis],axis==='y'?-1:0,.119)
    const x=sample('d','x'),y=sample('d','y'),z=sample('d','z')
    const ux=sample('u','x'),uy=sample('u','y'),uz=sample('u','z')
    return keys.map((k,i)=>{
      const p=k.feet[side],a=(side?1:-1)*.124
      const rx=a*Math.cos(k.yaw)*Math.cos(k.roll),ry=a*Math.sin(k.roll),rz=-a*Math.sin(k.yaw)*Math.cos(k.roll)
      const d=new Vector3(x[i],y[i],z[i]),u=new Vector3(ux[i],uy[i],uz[i]).normalize()
      const lift=p.y+tip(p.pitch)
      const w=present?1-smooth(unit(lift/.10)):0
      return {p,rx,ry,rz,u,d,w,lift,present}
    })
  })
  const desired=keys.map((k,i)=>{
    const a=legs[0][i],b=legs[1][i],total=Math.max(1,a.w+b.w)
    let x=0,y=0,z=0,roll=0
    for(const {p,w,d,rx,rz} of [a,b]){
      x+=w*clamp(p.x-rx-d.x-k.x,-.08,.08)
      z+=w*clamp(p.z-rz-d.z-k.z,-.10,.10)
    }
    x=x*.75/total+k.x
    z=z*.75/total+k.z
    for(const {p,w,d,rx,ry,rz} of [a,b]){
      const horizontal=(p.x-rx-x)**2+(p.z-rz-z)**2
      const height=Math.sqrt(Math.max(0,d.lengthSq()-horizontal))-1-ry+.006
      y+=w*clamp(height-k.y,-.118,.118)
      roll+=Math.sign(rx)*height/.248
    }
    return {x,y:k.y+y*.92/total,z,roll:k.roll+.61*a.w*b.w*clamp(roll,-.18,.18)}
  })
  const project=(axis:'x'|'y'|'z'|'roll')=>channel(frames,(_,i)=>desired[i][axis],0,.089)
  const x=project('x'),y=project('y'),z=project('z'),roll=project('roll')
  for(const [i,k] of keys.entries()){
    k.x=x[i];k.y=y[i];k.z=z[i];k.roll=roll[i]
    // A leg crossing behind its partner needs a free pole. When both
    // ankles are level instead, keep the knees apart through a turn.
    const gap=Math.abs(legs[0][i].lift-legs[1][i].lift)
    const level=smooth(unit((.144-gap)/.106))
    const turn=.36*smooth(unit((Math.abs(k.yaw)-.46)/.27))*smooth(unit((.31-gap)/.226))
    for(const [side,limb] of legs.entries()){
      if(!limb[i].present)continue
      const {p,rx,ry,rz,u,d,lift}=limb[i]
      const swing=smooth(unit((lift-.025)/.145))*.91
      p.x=mix(p.x,k.x+rx+d.x,swing)
      p.z=mix(p.z,k.z+rz+d.z,swing)
      p.y=mix(p.y,Math.max(0,1+k.y+ry+d.y-tip(p.pitch)),swing)
      // A high ankle may cross behind the support knee. Leave space
      // for the toe cap against the fitted shin as it passes through.
      const partner=legs[1-side][i]
      let angle=0
      if(swing&&partner.w){
        const foot=partner.p,reach=.155*Math.cos(p.pitch)-.044*Math.sin(p.pitch)
        const t=unit((p.y-.028)/.44)
        const sx=mix(foot.x,k.x+partner.rx+.522*partner.u.x,t)
        const sz=mix(foot.z,k.z+partner.rz+.522*partner.u.z,t)
        const dx=p.x+Math.sin(p.yaw)*reach-sx
        const dz=sz-p.z-Math.cos(p.yaw)*reach
        const overlap=Math.max(0,.237-Math.hypot(dx,dz))
        p.z-=overlap*swing*partner.w*smooth(unit((sz-p.z)/.064))
        const inside=(side?1:-1)*(foot.x-p.x)
        const pass=smooth(unit((inside+.27)/.24))*smooth(unit((.52-Math.abs(dx))/.24))
        const crossing=pass*swing*partner.w*(inferred?1:smooth(unit((.175-d.z)/.096)))*smooth(unit((p.y-.07)/.056))
        // Once the toe has cleared the far side, give back the
        // measured depth as the boot starts to flatten.
        const across=smooth(unit(inside/.315))
        const clear=across*smooth(unit((1.03-p.pitch)/.36))
        const room=(inferred?.207:.285-.054*across-.124*clear)+.71*Math.max(0,reach)
        angle=(inferred?.27:.242-.095*clear)*crossing
        p.z-=crossing*Math.max(0,p.z-foot.z+room)
      }
      const dx=p.x-k.x-rx,dy=p.y+tip(p.pitch)-1-k.y-ry,dz=p.z-k.z-rz
      // Subtract the hip–ankle component from the thigh ray so the
      // horizontal azimuth recovers the observed bend plane under IK.
      const vx=dx*u.y-u.x*dy,vz=dz*u.y-u.z*dy
      const strength=smooth(unit((Math.hypot(vx,vz)-.043)/.142))
      p.knee=mix(p.knee,clamp(Math.atan2(vx,vz),-2.47,2.47),strength)+(side?1:-1)*(angle+turn)
    }
    {
      const [a,b]=k.feet
      const convergence=.5*Math.max(0,a.knee-b.knee+.07)*level*smooth(unit((.56-Math.abs(a.x-b.x))/.24))
      a.knee-=convergence
      b.knee+=convergence
    }
  }
}

// Resolve close landings across the entire contact rather than nudging
// the support foot every time the other ankle passes it. Longer contacts
// carry more weight. Both endpoints feed corrections into the free step.
function separate(keys:Key[],metric:boolean,spacing=metric?.236:.15){
  type Pin={count:number,offset:number}
  const pins=[0,1].map(side=>{
    const track=keys.map(k=>k.feet[side]),pins:(Pin|undefined)[]=[]
    for(let a=0;a<track.length;){
      let b=a+1
      const p=track[a]
      if(!p.y)while(b<track.length&&!track[b].y&&track[b].x===p.x&&track[b].z===p.z)b++
      if(b-a>1){
        const pin={count:b-a,offset:0}
        for(let j=a;j<b;j++)pins[j]=pin
      }
      a=b
    }
    return pins
  })
  for(const [i,{feet:[l,r]}] of keys.entries()){
    const a=pins[0][i],b=pins[1][i]
    if(!a||!b)continue
    const gap=Math.max(0,spacing+l.x+a.offset-r.x-b.offset)
    a.offset-=gap*b.count/(a.count+b.count)
    b.offset+=gap*a.count/(a.count+b.count)
  }
  for(const [side,track] of pins.entries()){
    let a=-1,b=0
    for(const [i,k] of keys.entries()){
      const pin=track[i],p=k.feet[side]
      if(pin){p.x+=pin.offset;a=i;continue}
      b=Math.max(b,i)
      while(b<keys.length&&!track[b])b++
      const span=a>=0&&b<keys.length?Math.min(.14,.5*(keys[b].t-keys[a].t)):.14
      for(const j of [a,b])if(track[j])p.x+=track[j]!.offset*smooth(unit(1-Math.abs(keys[j].t-k.t)/span))
    }
  }
  for(const [i,{feet:[l,r]}] of keys.entries()){
    const free=metric?smooth(unit((Math.abs(l.y-r.y)-.095)/.083)):0
    const gap=Math.max(0,spacing+l.x-r.x)*(1-free)
    const share=pins[0][i]?0:pins[1][i]?1:.5
    l.x-=gap*share
    r.x+=gap*(1-share)
  }
}

// A travelling ankle can remain at its estimated floor when the
// projection loses a shallow lift. Allow a small clearance only under
// a sustained displacement, with the other foot pinned throughout.
// Keep both horizontal tracks and every fixed anchor in place.
function clearTransfer(keys:Key[]){
  for(const side of [0,1]){
    let a=0,b=0
    transfer:for(const [i,k] of keys.entries()){
      while(a<i&&k.t-keys[a].t>.122)a++
      while(b+1<keys.length&&keys[b+1].t-k.t<=.122)b++
      if(a===i||b===i||keys[b].t-keys[a].t<.14)continue
      const start=keys[a].feet[side],end=keys[b].feet[side]
      const travel=Math.hypot(start.x-end.x,start.z-end.z)
      if(travel<=.05)continue
      const planted=k.feet[1-side]
      for(let j=a;j<=b;j++){
        const other=keys[j].feet[1-side]
        if(other.y||other.pitch||other.x!==planted.x||other.z!==planted.z)continue transfer
      }
      const p=k.feet[side]
      if((p.x===start.x&&p.z===start.z)||(p.x===end.x&&p.z===end.z))continue
      p.y=Math.max(p.y,.018*smooth(unit((travel-.05)/.126)))
    }
  }
}

// A hard release can rotate a knee sharply as the ankle falls from the
// reach ceiling. Ease through the contact edges in capture time. Summing
// deltas preserves identical anchors exactly throughout each steady hold.
function release(keys:Key[]){
  const smoothTrack=(get:(k:Key)=>number,put:(k:Key,n:number)=>void,radius:number)=>{
    const v=keys.map(get)
    let start=0
    for(const [i,k] of keys.entries()){
      let change=0,mass=0
      while(start<i&&k.t-keys[start].t>=radius)start++
      for(let j=Math.max(start,i-120);j<Math.min(keys.length,i+121);j++){
        const u=(keys[j].t-k.t)/radius
        if(u>=1)break
        const w=(1-u*u)**3
        change+=(v[j]-v[i])*w;mass+=w
      }
      put(k,v[i]+change/mass)
    }
  }
  // Both anchors stable throughout a stationary take give the pelvis a
  // slightly wider filter. A moving or lifting foot keeps the shorter one.
  const planted=keys.every(k=>k.feet.every((p,i)=>!p.y&&!p.pitch&&
    p.x===keys[0].feet[i].x&&p.z===keys[0].feet[i].z))
  for(const a of rootFields)smoothTrack(k=>k[a],(k,n)=>k[a]=n,planted?.155:.121)
  for(const i of [0,1])for(const a of stepFields)
    smoothTrack(k=>k.feet[i][a],(k,n)=>k.feet[i][a]=n,.153)
}

// With a mild camera angle the image can constrain a stationary foot
// better than noisy single-camera depth. A torso twist alone should not
// rotate the feet. Require stable agreement across both pairs of joints.
function mildHeading(frames:Observation[]){
  const direction=(id:number)=>{
    const angles=frames.flatMap(({world:p})=>{
      const a=p[id],b=p[id+1]
      return a&&b?[Math.atan2(b.z-a.z,a.x-b.x)]:[]
    })
    const angle=quantile(angles)
    if(angles.length>=frames.length*.72&&quantile(angles.map(v=>Math.abs(v-angle)))<.21)return angle
    return 0
  }
  const hips=direction(23),shoulders=direction(11)
  const angle=(hips+shoulders)*.5
  if(frames.filter(f=>f.image[27]&&f.image[28]).length<frames.length*.72)return 0
  if(hips*shoulders>.085&&Math.abs(hips-shoulders)<.52&&Math.abs(angle)>.32&&Math.abs(angle)<.69)return angle
  return 0
}

// Apply a fixed change of basis after solving and locking the feet. Split
// the camera foreshortening between the measured and fitted hip spacing.
function squareStance(keys:Key[],angle:number,hip:number){
  const c=Math.cos(angle),s=Math.sin(angle)
  for(const k of keys){
    const x=k.x,z=k.z
    k.x=c*x-s*z
    k.z=s*x+c*z
    for(const [i,p] of k.feet.entries()){
      const d=(i?.5:-.5)*hip,ax=p.x-d,az=p.z
      p.x=d+c*ax-s*az
      p.z=s*ax+c*az
      p.knee=Math.tan(clamp(Math.atan(p.knee)-angle,-1,1))
    }
  }
  // Closely spaced screen contacts can overlap after turning them
  // into the rest frame. Maintain room for boots and bent knees.
  separate(keys,true,.204)
  for(const {feet:[a,b]} of keys){
    const near=smooth(unit((.338-Math.abs(a.x-b.x))/.096))
    const right=Math.atan(a.knee),left=Math.atan(b.knee)
    const spread=.5*near*Math.max(0,.58+right-left)
    a.knee=Math.tan(Math.max(-1,right-spread))
    b.knee=Math.tan(Math.min(1,left+spread))
  }
}

/** Convert matching local captures once. A hidden foot retains the fitted
 * idle support, and paired-hip coverage is reported independently. */
export function performanceLegs(mocap:unknown,wholebody?:unknown,options:Options={}):PerformanceLegTake{
  const main=read(mocap,'jima.mocap.v1')
  if(main.landmarks&&(main.landmarks[23]!=='left_hip'||main.landmarks[27]!=='left_ankle'))
    throw Error('Expected MediaPipe leg order')
  const frames=observations(main,wholebody==null?undefined:read(wholebody,'jima.wholebody.v1'))
  const heading=frames[0].metric?undefined:oblique(frames,main)
  const viewYaw=frames[0].metric?faceCamera(frames,heading):0
  const keys=frames.map(a=>blank(a.t)),cal=calibration(frames)
  pelvis(frames,keys,cal)
  const jump=jumps(frames,cal)
  if(jump)for(const [i,k] of keys.entries()){
    k.y=jump.height[i]*.84+jump.air[i]+jump.pitch[i]*.195
    k.z=jump.height[i]*.21
  }
  const mild=!cal.metric&&!jump?mildHeading(frames):0
  const ankles:Counts=[supports(frames,keys,cal,0,jump,mild),supports(frames,keys,cal,1,jump,mild)]
  // Solve from fixed contacts and resolve toe space once more after
  // the high ankle has moved across the supporting shin.
  separate(keys,cal.metric)
  if(cal.metric){directions(frames,keys);separate(keys,true)}
  if(mild)squareStance(keys,mild,cal.hip)
  if(!jump){clearTransfer(keys);release(keys)}
  return player(keys,main.duration,frames.filter(a=>a.hip).length/frames.length,ankles,options,mild||viewYaw,cal.metric)
}
