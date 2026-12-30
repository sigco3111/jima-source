import {Vector3,DynamicDrawUsage,type SkinnedMesh,type BufferAttribute} from 'three'
import type {Cage,Weight} from './form.ts'
import type {Fit,Joint,Tailor} from './people.ts'
import {smooth} from './math.ts'
import {wristFlow} from './wristflow.ts'

const {abs,exp,sqrt,max}=Math
const bell=(n:number)=>exp(-n*n)
const muscle=(u:number,v:number)=>exp(-u*u-v*v)
const armBone=/^(Shoulder|Clavicle|Elbow|Upper roll|Lower roll|Radius|Carpus|Wrist|Thumb|Index|Middle|Ring|Little) /

// Share the existing humeral influence with a radial support under the
// deltoid. Its independent expansion leaves the reach chain untouched.
const pads=new WeakMap<Joint,Joint>()
export function supportShoulder(g:Tailor,s:number,shoulder:Joint){
  const pad=g.joint('Shoulder pad '+s,shoulder.rest.clone())
  pads.set(shoulder,pad)
  return pad
}
function padWeight(weights:Weight[],d:number,x:number,broad:boolean){
  if(weights.length>=4)return
  // The broad arm closes onto a strip where the rib or clavicle
  // outweighs the humerus. Carry the same support across that strip.
  const arm=broad?weights.find(([j])=>pads.has(j)):weights[0]
  if(!arm)return
  const pad=pads.get(arm[0])
  if(!pad)return
  // The underarm bridges the ribs and the arm at nearly the same
  // height. Follow the arm's share across it, leaving the ribs fixed.
  const inward=smooth(4,-23,x)
  const share=broad?smooth(.04,.62,arm[1])*smooth(36,64,d):smooth(.46,.89,arm[1])
  const medial=inward*share*smooth(138,78,d)
  // On the wider arm carry the outer curve over the biceps as well.
  const lateral=broad?(1-inward)*smooth(36,86,d)*smooth(128,94,d):0
  const w=.35*arm[1]*(medial+lateral)
  if(w>0){
    arm[1]-=w
    weights.push([pad,w])
  }
}

// Sculpt on the welded, subdivided rest surface. X runs across the arm
// towards the back of the hand, Z towards the thumb. Offsets in mm here
// inherit stature before any live build, proportion or gesture changes.
export function armPlanes(c:Cage,f:Fit){
  const keeper=f.name==='Nao'
  const pilot=+(f.name==='Isao')
  const mm=.001*f.scale,axis=f.chest/mm+(pilot?16:8)
  const span=f.arm/mm,low=.469*span,high=span-low
  const joint=83+high
  const slots=new Map<number,boolean>()
  const pivots=new Map<string,Joint>()
  // Follow the centre of the upper section as the deltoid widens.
  let edge=0,inside=Infinity
  for(let i=0;i<c.positions.length;i++){
    const p=c.positions[i],h=(f.head-p.y)/mm
    if(h<173||h>joint+86)continue
    const w=c.weights[i]
    if(h<211&&w[0][0].name.startsWith('Shoulder ')&&w.every(([j])=>armBone.test(j.name))){
      const x=abs(p.x)/mm-axis
      if(x>edge)edge=x
      if(x<inside)inside=x
    }
    if(abs(h-joint)<86&&pivots.size<6){
      for(const [j] of w)if(/^(Elbow(?: fold)?|Shoulder) /.test(j.name))pivots.set(j.name,j)
    }
  }
  const sweep=edge>0?(edge+inside)*.5:0
  const extent=136+11*pilot
  for(let i=0;i<c.positions.length;i++){
    const p=c.positions[i],h=(f.head-p.y)/mm,b=h-joint
    const drop=h-83
    if(drop>36&&drop<138)padWeight(c.weights[i],drop,abs(p.x)/mm-axis,!!pilot)
    if(h<=148||b>low+114)continue
    const bone=c.weights[i][0][0]
    let limb=slots.get(bone.slot)
    if(limb===undefined)slots.set(bone.slot,limb=armBone.test(bone.name))
    // The shared underarm bridge belongs to the thorax sculpt.
    if(!limb||(h<222&&c.weights[i].some(([j])=>!armBone.test(j.name))))continue
    const s=p.x<0?-1:1,x=s*p.x/mm-axis,z=p.z/mm
    const reach=smooth(148,203,h)
    // A local, continuous polar chart for both sides of the hinge.
    // Keep the sections oval. These lobes describe planes of the outer
    // surface and deliberately leave the gliding line between them flat.
    const xx=x-sweep*bell((h-167)/85)+(2.25*pilot+.82)*smooth(-156,-53,b)*smooth(low,low*.56,b)
    const zz=(z+5.1*bell(b/44))*(.65+.22*smooth(low,low*.39,b))
    const inv=1/sqrt(xx*xx+zz*zz+.16),u=xx*inv,v=zz*inv
    // Map humerus and forearm independently to the same design lengths.
    const t=b*270/high,r=b*240/low
    const lat=max(0,u),med=max(0,-u),front=max(0,v),rear=max(0,-v)
    let dx=0,dz=0,relief=0

    if(t<114){
      // The long head sweeps high behind the arm. The biceps sits
      // lower and turns in to its tendon towards the inside of the elbow.
      const bulk=bell((t+114)/95),peak=bell((t+91-18*med)/58)
      dx+=pilot*(1.41*bulk+1.48*bell(t/79))+(3.58*pilot-.94)*u*bulk
      dz+=(2.63*pilot-1.54)*v*bulk
      const belly=front*muscle((t+104-13*med)/67,(u-.017-.0019*t)/.564)
      const groove=lat*muscle((t+112)/76,(v-.49-.0028*(t+111))/.22)
      const tendon=front*muscle((t+32)/39,(u+.245)/.203)
      const brachialis=lat*muscle((t+68)/49,(v-.14+.003*(t+68))/.428)
      const outerHead=rear*muscle((t+142)/79,(u-.62-.0017*(t+142))/.521)
      const innerHead=rear*muscle((t+103)/62,(u+.43)/.603)
      const cut=rear*muscle((t+62)/49,(u-.12)/.378)
      relief+=(1.41+2.01*pilot)*belly-(1.58+1.72*pilot)*groove
        +(.74+1.22*pilot)*tendon+(.87+1.11*pilot)*brachialis
        +(1.88+2.54*pilot)*outerHead+(.87+1.43*pilot)*innerHead-(.88+1.06*pilot)*cut
      // Flatten the inside of the upper arm above the medial epicondyle.
      dx+=med*peak*(1.63-1.27*pilot)
    }
    if(abs(b)<86){
      // The elbow is a triangle, wide on the inner side and rounded
      // behind. The tip is lower than either of the two bony side planes.
      // The olecranon projects along -Z below the hollow of the triceps.
      // Opposite it, the inner fold slopes under the end of the biceps.
      const point=bell((b+1.8)/19)
      const cusp=rear*muscle((b-2.7)/14,u/.57)
      const dimples=rear*muscle((b+1.5-.91*u)/16,(abs(u)-.47)/.267)
      const lateral=lat*muscle((b+4.5)/17,(v+.26)/.486)
      const medial=med*muscle((b+6.2)/21,(v+.35)/.541)
      const pocket=front*muscle((b+1+13*u)/10.5,(u+.06)/.99)
      const lip=front*muscle((b+30+9*u)/21,(u-.26)/.91)
      const hollow=rear*muscle((b+25)/20,u/.83)
      dz+=rear*(1.52*point-.81*cusp)-2.14*pocket
      // Preserve the front of the joint where the flexors compress.
      // Keep the hollow and its slant visible on a straight arm.
      dz+=(3.85+.89*pilot)*smooth(73,14,abs(b-8))*front
      relief+=1.62*lip-1.35*hollow-1.06*pocket
      relief+=(1.59+1.5*pilot)*medial+(1.18+.93*pilot)*lateral-(.81+.85*pilot)*dimples
    }
    if(r>-140){
      // Extensor mass originates above the crease, travels at an oblique
      // across the outside and thins into a cord beside the thumb.
      const mound=bell((r-75)/84),valley=bell((r-145)/57)
      const across=smooth(-32,194,r)
      const radial=front*muscle((r-64)/70,(u-.89+.53*across)/.382)
      const ridge=lat*muscle((r-59)/71,(v-.26-.68*across)/.47)
      const separator=lat*muscle((r-72)/73,(v+.11-.69*across)/.198)
      const extensor=lat*muscle((r-83)/66,(v+.423-.489*across)/.378)
      const ulnar=rear*muscle((r-95)/82,(u+.44-.24*across)/.466)
      const ulnaEdge=rear*muscle((r-98)/94,(u-.12-.39*across)/.315)
      const flexor=med*muscle((r-45)/64,(v+.41-.65*across)/.714)
      const pronator=front*muscle((r-47)/56,(u+.74-.68*across)/.47)
      const hollow=front*muscle((r-32)/48,(u+.16-.65*across)/.373)
      dx+=(3.69*pilot-.73)*mound*u+(.85+1.11*pilot)*mound+(1.49*pilot-.44)*valley*u
      dz+=(3.07*pilot-.53)*mound*v-1.33*valley+1.06*bell((r-39)/49)
      relief+=(1.78+1.89*pilot)*radial+(1.99+1.22*pilot)*ridge
        -(1.14+1.02*pilot)*separator+(1.34+1.58*pilot)*extensor
        +(.56+.98*pilot)*ulnar-(1.15+1.28*pilot)*ulnaEdge
        +(1.24+1.21*pilot)*flexor+(1.64+1.59*pilot)*pronator-(1.08+1.5*pilot)*hollow
    }
    if(r>7&&r<235){
      // The ulnar border runs nearly straight from the elbow to the
      // wrist. Press the fleshy side in along one oblique plane, then
      // taper the thumb side below the brachioradialis. Both ends stay
      // on their original joint loops as the hand rolls over.
      const shaft=smooth(7,48,r)*smooth(235,197,r)
      const border=smooth(-.1,.98,-.67*u-.74*v)*bell((r-70+29*med)/49)
      const ridge=front*muscle((r-59)/32,(u-.68)/.61)
      const taper=bell((r-146)/64)
      // The pronator rounds the inside below the crease, opposite
      // a flatter edge of the ulna. Fade out before mid-forearm.
      const turn=front*muscle((r-54)/33,(u+.31)/.56)
      const edge=rear*muscle((r-52)/39,(u-.39)/.57)
      relief+=smooth(7,35,r)*smooth(110,78,r)*(2.49*turn-1.07*edge)
      relief+=shaft*(1.8+.36*pilot)*ridge
      dz+=shaft*((4.7+.68*pilot)*border-3.25*taper*(1.13+v))
      dx+=shaft*((3.45+.81*pilot)*border-taper*(1.97+.73*pilot)*u)
    }
    if(r>28){
      // Flatten the wrist and overlap the ulnar and radial landmarks.
      // Retain the heel and thenar contact surface used for hand support.
      const w=low-b
      const cuff=bell((w-35)/78)
      const styloid=rear*muscle((w-18.6)/14.4,(u-.45)/.427)
      const radius=front*muscle((w-11.8)/21.8,(u-.125)/.569)
      const dorsal=lat*muscle((w-58)/61,(v-.37+.002*w)/.234)
      const flexors=med*muscle((w-43)/52,(v+.093-.002*w)/.213)
      dx+=(.64+1.41*pilot)*u*cuff*smooth(-23,-1,w)
      dz+=(.7+2.41*pilot)*v*cuff*smooth(-31,-2,w)
      // Ease the wide cuff over the two styloids before the hand begins.
      if(pilot&&w>5)dz-=smooth(5,14,w)*(1.55-.28*v)*v*bell((w-19)/18)
      relief+=(1.38+1.18*pilot)*styloid+(.68+.81*pilot)*radius
        +(.41+.67*pilot)*dorsal+(.63+.59*pilot)*flexors
      dx+=pilot*smooth(0,13,x)*bell((w+19)/44)*(2.05+.86*smooth(-12,30,z))
    }
    // Add depth over the pilotâ€™s metacarpals, clear of the crease.
    if(pilot&&b>low-32){
      const depth=b-low
      const dorsal=smooth(-1,10,x)
      const metacarpals=1.33+.48*bell((z-13)/21)
      dx+=dorsal*metacarpals*bell((depth-67)/28)
    }
    // Leave the seated contact plane and the mobile fingertip pads alone.
    const plant=smooth(-.13,-.76,u)*smooth(23,-11,low-b)
    const gain=reach*smooth(low+114,low+74,b)*(1-plant)*mm
    p.x+=s*gain*(dx+u*relief)
    p.z+=gain*(dz+v*relief)

    // Narrow radial and ulnar edges towards the carpus, then ease that
    // line around the heel of the hand. Keep the pads and the dorsal
    // thickness separate from the width across the palm.
    if(keeper&&r>22){
      const h=low-b,distal=smooth(22,65,r)*smooth(-114,-89,h)
      const taper=.133*bell((h+1)/69)+.088*bell((h+31)/23)+.031*bell((h-14)/12)
      const heel=smooth(-100,-52,h)*smooth(76,26,abs(z))
      p.z+=distal*(mm*2.98*smooth(-10,-30,z)*bell((h+54)/32)-p.z*heel*taper)
      p.x+=s*mm*distal*smooth(1,39,h)*bell((h-67)/57)*(1.99*u+.84)
      p.y-=mm*distal*2.7*bell((h+50)/14)*smooth(23,38,z)*smooth(53,42,z)
    }

    // Redistribute the same hinge across the refined skin. In a deep
    // wave the inner edge otherwise pinches into a square notch on each
    // side of the elbow. A rounded taper shares the centre with both
    // neighbouring bones and fades into the existing forearm twist.
    if(abs(b)<extent){
      const suffix=' '+s
      const hinge=pivots.get('Elbow fold'+suffix)
      const toward=pivots.get((b<0?'Shoulder':'Elbow')+suffix)
      const away=pivots.get((b<0?'Elbow':'Shoulder')+suffix)
      if(!hinge||!toward||!away)continue
      const d=abs(b)
      const crease=smooth(-.66,.65,v)
      // Hold a narrow point over the ulna while spreading compression
      // over the softer inner elbow. Keep one falloff length around the
      // arm to limit shear between the two sides during deep bends.
      // The opposite bone fades before wristFlow needs three roll slots.
      const softness=(10+25*crease+2*pilot)*smooth(74,0,d)
      const sigma=70+7*pilot
      const radius=sqrt(d*d+softness*softness)
      // The hinge carries the point. Return control to the forearm
      // sooner so a deep bend does not pull the ulna into an arc.
      const settle=(.57-.19*crease)*smooth(0,63,b)+.085*smooth(0,-64,b)
      const fold=exp(-radius/sigma)*smooth(extent,0,d)*(1-settle)
      const other=(1-fold)*.5*(1-d/radius)
      const ws:Weight[]=[[hinge,fold]]
      if(other>0)ws.push([away,other])
      let sum=0
      for(const [j,a] of c.weights[i])if(j!==hinge)sum+=a
      if(sum<=.0001)ws.push([toward,1-fold-other])
      else for(const [j,a] of c.weights[i])if(j!==hinge)ws.push([j,(1-fold-other)*a/sum])
      c.weights[i]=ws.sort((a,b)=>b[1]-a[1])
    }
  }
  wristFlow(c,f)
}

// A short, thick arm runs out of space on the inside of a deep bend.
// Slide the two banks of tissue apart along the bisector's local Y.
// The corrective tapers with the fold weights before the forearm rolls.
// The lengths of both IK segments and the hand transform stay fixed.
const added=(n=0)=>max(0,n)
export function foldLength(f:Fit,fold:number){
  if(fold<=1.15)return 1
  const compact=smooth(.534,.43,f.arm/f.scale)
  const size=.32*added(f.build)+.095*added(f.fullness)+.19*added(f.muscle)
    +.295*added(f.upperArm)+.21*added(f.forearm)
  const pressure=max(0,size+.24*compact+(f.name==='Rin'?.34:0)-.48)
  return 1+1.2*pressure*smooth(1.15,1.59,fold)
}

// The pose and its corrective use the same limits. No new skin slots
// are available along the top seam, where four bones already meet.
export function shoulderArc(broad:boolean){
  return {rest:.356,turn:.077,spread:.05,gather:broad?.4:.32,inset:.003,lift:broad?.026:.019,pad:broad?.62:.93}
}

// Bridge the clavicle to the deltoid in the fitted horizontal section.
// Work in millimetres about each socket, with X pointing outwards.
// Share the dynamic position buffer with the elbow compression shapes.
export function armCorrectives(mesh:SkinnedMesh,f:Fit,chest:Joint,shoulders:boolean){
  const g=mesh.geometry,{uv,skinIndex,skinWeight}=g.attributes
  const p=g.attributes.position as BufferAttribute,bones=mesh.skeleton.bones
  const mm=.001*f.scale,broad=f.name==='Isao',arc=shoulderArc(broad)
  const angle=(arc.rest+arc.turn)*Math.PI/2,sin=Math.sin(angle),cos=Math.cos(angle)
  const up=new Vector3(),across=new Vector3(),arm=new Vector3()
  const ranges:{start:number,end:number}[]=[]
  let uploaded=false,epoch=0,capEpoch=-1
  p.setUsage(DynamicDrawUsage)
  p.onUpload(()=>{uploaded=true;epoch++})

  function side(s:number){
    const shoulder=mesh.skeleton.getBoneByName('Shoulder '+s) as Joint
    const cap=mesh.skeleton.getBoneByName('Clavicle '+s)
    const pad=pads.get(shoulder)
    const rows:{
      i:number,a:number,b:number,c:number,d:number,share:number
      rx:number,ry:number,x:number,y:number,z:number,dx:number,dy:number
    }[]=[]
    function collect(){
      for(let i=0;i<g.userData.offset;i++){
        if(s*uv.getX(i)<.062||uv.getY(i)>.123||uv.getY(i)<.014)continue
        let share=0,upper=0,radial=0
        for(let j=0;j<4;j++){
          const joint=bones[skinIndex.getComponent(i,j)],w=skinWeight.getComponent(i,j)
          if(joint===cap)share=w
          if(joint===shoulder||joint===pad)upper+=w
          if(joint===pad)radial=w
        }
        if(!share)continue
        // Top left 2x2 of the blended T-pose skin matrix. The arm
        // turns 90 degrees, the clavicle less, and the torso stays put.
        const rest=1-share-upper,ax=(1+arc.spread)*share,ay=(1-arc.gather)*share
        const a=rest+ax*cos,b=-upper-ay*sin,c=upper+radial*arc.pad+ax*sin,d=rest+ay*cos
        rows.push({i,a,b,c,d,share,rx:0,ry:0,x:0,y:0,z:0,dx:0,dy:0})
        const prev=ranges.at(-1)
        if(prev&&i>prev.end&&i-prev.end<=48)prev.end=i
        else ranges.push({start:i,end:i})
      }
    }
    function measure(){
      if(!rows.length)collect()
      // Take the upper envelope at the collar and arm. Narrow shoulders
      // have less room before the collar sample would run into the neck.
      const inside=Math.min(42,.339*abs(shoulder.rest.x)/mm)
      let medial=-Infinity,lateral=-Infinity
      for(const r of rows){
        r.rx=p.getX(r.i);r.ry=p.getY(r.i)
        r.dx=r.dy=0
        const x=s*(r.rx-shoulder.rest.x)/mm,y=(r.ry-shoulder.rest.y)/mm
        r.z=p.getZ(r.i)/mm
        r.x=r.a*x+r.b*y-1000*arc.inset*r.share
        r.y=r.c*x+r.d*y+1000*arc.lift*r.share
        if(abs(r.z)>34)continue
        if(abs(r.x+inside)<8)medial=max(medial,r.y-.035*(r.x+inside)**2)
        if(abs(r.x-45)<8)lateral=max(lateral,r.y-.035*(r.x-45)**2)
      }
      if(!Number.isFinite(medial+lateral))return
      for(const r of rows){
        const {x,y,z,a,b,c,d}=r
        // A shallow rounded cap. Taper into the front and back panels
        // and leave the underside and the narrow edge of the neck alone.
        const t=smooth(-inside-5,54,x),depth=z+(broad?13:7)*(1-t)
        const target=medial+(lateral-medial)*t+6.6*t*(1-t)-.010*depth*depth
        const w=smooth(-inside-22,-inside*.44,x)*smooth(60,21,x)*smooth(42,14,abs(depth))*smooth(-1,16,y)
        // Invert the local skin matrix so the lift adds no lateral reach.
        const lift=mm*.94*w*Math.min(17,max(-6*smooth(-inside,-10,x),target-y))/(a*d-b*c)
        r.dx=-s*b*lift;r.dy=a*lift
      }
    }
    let last=0,fitted=false
    return (reset:boolean)=>{
      const outward=s*arm.set(0,-1,0).applyQuaternion(shoulder.quaternion).dot(across)
      const weight=reset?0:smooth(.66,.975,outward)*smooth(.72,.085,abs(arm.dot(up)))
      if(reset)fitted=false
      if(weight===last)return false
      if(!fitted&&!reset){measure();fitted=true}
      for(const r of rows)if(r.dx||r.dy)p.setXY(r.i,r.rx+weight*r.dx,r.ry+weight*r.dy)
      last=weight
      return true
    }
  }
  // The two bones rotate away from one another. Linear skinning pulls
  // the inside of the arm through their chord. Restore the flexor mass
  // in bind space before skinning, leaving the bony outer point alone.
  function crease(s:number){
    const joint=(name:string)=>mesh.skeleton.getBoneByName(name+' '+s) as Joint
    const shoulder=joint('Shoulder'),elbow=joint('Elbow'),wrist=joint('Wrist'),hinge=joint('Elbow fold')
    const fore=new Vector3()
    if(!pads.has(shoulder))return ()=>false
    const rows:{i:number,z:number,dz:number}[]=[]
    const spans:{start:number,end:number}[]=[]
    let last=0,queued=-1
    function fit(){
      const limit=Math.min(96,.36*(shoulder.rest.y-elbow.rest.y)/mm)
      for(let i=0;i<g.userData.offset;i++){
        const d=(p.getY(i)-elbow.rest.y)/mm
        const z=p.getZ(i),depth=(z-elbow.rest.z)/mm
        if(abs(d)>=limit||depth<=0||s*p.getX(i)<0)continue
        let j=0
        while(j<4&&skinIndex.getComponent(i,j)!==hinge.slot)j++
        if(j===4||!skinWeight.getComponent(i,j))continue
        // The long biceps bank and shorter forearm bank meet just
        // above the pivot. Fade before the radial twist weights.
        const dz=mm*35*smooth(.29,.96,depth/Math.hypot(depth,(p.getX(i)-elbow.rest.x)/mm,1))
          *bell((d-7)/(d<7?46:65))*smooth(limit,limit*.65,abs(d))
        if(!dz)continue
        rows.push({i,z,dz})
        const prev=spans.at(-1)
        if(prev&&i-prev.end<=64)prev.end=i
        else spans.push({start:i,end:i})
      }
    }
    return (reset:boolean,study:boolean)=>{
      const bend=1+arm.subVectors(shoulder.position,elbow.position).normalize()
        .dot(fore.subVectors(wrist.position,elbow.position).normalize())
      const weight=reset||study?0:smooth(.70,1.47,bend)
      if(weight!==last){
        if(!rows.length)fit()
        for(const r of rows)p.setZ(r.i,r.z+r.dz*weight)
      }
      // Culled characters may tick several times before the next upload.
      if(reset){rows.length=0;spans.length=0;queued=-1}
      else if(uploaded&&weight!==last&&queued!==epoch){
        for(const {start,end} of spans)p.addUpdateRange(start*3,(end-start+1)*3)
        queued=epoch
      }
      const changed=weight!==last
      last=weight
      return changed
    }
  }
  const left=side(-1),right=side(1)
  const lFold=crease(-1),rFold=crease(1)
  return (reset=false,study=false)=>{
    up.set(0,1,0).applyQuaternion(chest.quaternion)
    across.set(1,0,0).applyQuaternion(chest.quaternion)
    if(reset){uploaded=false;p.clearUpdateRanges()}
    const a=shoulders&&left(reset),b=shoulders&&right(reset)
    const c=lFold(reset,study),d=rFold(reset,study)
    if(!a&&!b&&!c&&!d)return
    if(uploaded&&(a||b)&&capEpoch!==epoch){
      for(const {start,end} of ranges)p.addUpdateRange(start*3,(end-start+1)*3)
      capEpoch=epoch
    }
    p.needsUpdate=true
  }
}
