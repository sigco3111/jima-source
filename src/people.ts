import type {Pattern} from './cast-buffer.ts'
import {fitNormals} from './fit-normals.ts'
import {workReach} from './work-take.ts'
import {armPerformance,type ArmTrace} from './arm-performance.ts'
import {strideTake} from './stride-take.ts'
import {plantBareFoot} from './footcage.ts'
import {foldedContact,installKnees} from './legplanes.ts'
import {limbSurface} from './limb-surface.ts'
import {foldLength,shoulderArc,supportShoulder} from './armplanes.ts'
import * as T from 'three'
import {motionBeats,type MotionBeat} from './motion-beats.ts'
import {restMotion} from './rest-motion.ts'
import {walkTake} from './walk-take.ts'
import {walkBalance} from './walk-balance.ts'
import {speechTake} from './speech-take.ts'
import { Draw, V, col, tint, lance, material, type Point, type Hue } from './shape.ts'
import { clamp, mix, smooth, TAU } from './math.ts'
import {modelPose} from './modelposes.ts'
import {balance} from './balance.ts'
import {bodySculpt} from './sculpt.ts'
import {Cage,skinArm,trunk,prepareBody} from './form.ts'
import {bodyShapes,type Look} from './recipe.ts'
import type {FieldPose,Jacket,Sleeve} from './expedition.ts'
import {chapterLeg,chapterMotion} from './chapterlegs.ts'
import {pullover,pulloverSleeve} from './pullover.ts'
import {squallCoat,squallSleeve} from './squallcoat.ts'
import {naoLeg,naoSleeve,naoCloth} from './naocloth.ts'
import {fieldLeg} from './fieldlegs.ts'
import {fieldHand,fieldPose} from './fieldhands.ts'
import {fingerCurl,handRelease,replyHand} from './hand-motion.ts'
import {freeWrist,fieldWrist,carpalSpan} from './wristflow.ts'
import {bendFrame} from './bendframe.ts'
import {estuary,estuarySleeve} from './estuary.ts'
import {pilotCoat,pilotSleeve} from './pilotcoat.ts'
import {fabricMotion,type FabricSite} from './fabric-motion.ts'

/** Stride is accumulated walking distance in metres. Yaw turns towards +X,
 * pitch looks up. yL/yR are offsets for -X and +X respectively. The optional
 * helm weight raises Nao's hands from rest (0) to the tide pearl (1). */
export interface PersonPose {
  /** A/B inspection of the original linear blend against the bend sweep. */
  limbMode?:'legacy'|'transfer'
  /** Fade only the sub-pixel corrective displacement on distant field outfits. */
  surfaceDetail?:number
  /** Resolve both supports together before rolling ankles over heels and toes. */
  plant?:(left:ReturnType<typeof footSample>,right:ReturnType<typeof footSample>)=>void
  /** Local terrain offset under each fitted foot, sampled after roll and stride. */
  ground?:(x:number,z:number,side:-1|1)=>number
  transition?:import('./pose-transition.ts').PoseTransition
  /** A captured chain already supplies knee position and axial roll. */
  legFK?:(s:number,thigh:Joint,knee:Joint,foot:Joint)=>void
  beat?:MotionBeat
  motion?:import('./motion-take.ts').MotionLayer
  farewell?:import('./watch-bow.ts').WatchBow
  hands?:import('./performance-hands.ts').PerformanceHands
  performance?:import('./performance-legs.ts').PerformanceLegs
  temple?:import('./temple-take.ts').TempleGesture
  attention?:import('./attention-take.ts').AttentionGesture|import('./turn-take.ts').TurnGesture
  reply?:import('./reply-take.ts').ReplyGesture
  stretch?:import('./stretch-take.ts').StretchGesture
  speed:number, stride:number, yL:number, yR:number,
  /** Body weight transfer independent of stride and arm swing. */
  supportWalk?:number
  /** Upper-body transitions only. Stride and support stay on the foot clock. */
  armWalk?:number, armWork?:number
  /** Residents use the hybrid arm controller. Inspection can opt in or compare. */
  armPlayback?:'original'|'source'
  /** Let the free arms settle when sampling a standalone idle. */
  relaxedIdle?:boolean
  armTrace?:ArmTrace
  intent?:import('./motion-intent.ts').MotionBlend
  yaw:number, pitch:number, speaking:number, wave:number, work:number, smile:number,
  helm?:number
  fit?:number
  /** Static orthogonal inspection. Preserve the authored A-pose. */
  tPose?:boolean
  study?:number
  /** A small additive performance on the inspection rig, in local space. */
  headGesture?:T.Quaternion
}

const {sin,cos,abs,sqrt,min,max,PI} = Math
const down = V(0,-1,0)
const rotate = (x=0,y=0,z=0)=>new T.Quaternion().setFromEuler(new T.Euler(x,y,z,'YXZ'))
const brass=0xeeb250, linen=0xffedbc, sole=0x38293a, leather=0x743d2d

// Measurements are in metres. Head is the socket beneath the jaw, *not* the
// crown. The hands, footfalls and costume all use these same proportions.
const cast = [
  {name:'Nao', head:1.39, chest:.177, waist:.149, hip:.83, leg:.093, arm:.567, scale:1,
    coat:0xc7492a, fold:0x85322a, lining:0xff9951, sash:0x18545b, scarf:0x127b80,
    trouser:0x40394a, sock:0xefe1b5, hide:0xc48b52, skin:0xffcfaa, cycle:1.12},
  {name:'Isao', head:1.47, chest:.209, waist:.21, hip:.87, leg:.106, arm:.618, scale:1.13,
    coat:0x305e94, fold:0x1f3357, lining:0x739bb0, sash:0x683432, scarf:0xe2a23f,
    trouser:0x89502f, sock:0x8a9ca0, hide:0x604239, skin:0xbe7858, cycle:1.08},
  {name:'Rin', head:1.35, chest:.16, waist:.137, hip:.81, leg:.087, arm:.545, scale:.954,
    coat:0xffda77, fold:0xcc8236, lining:0xfff2bc, sash:0xaf6032, scarf:0x427969,
    trouser:0xf2dbac, sock:0x3b554b, hide:0x89482e, skin:0xf4c3a4, cycle:1.03},
]
export type Fit = typeof cast[number] & {rise?:number,build?:number,fullness?:number,muscle?:number,upperArm?:number,forearm?:number,thigh?:number}

// Body dimensions never come from the selected clothes. The same armature
// drives every pattern, including the high-neck athletic base layer.
function fit(body:number,style:number,look?:Look):Fit {
  const form=cast[body]
  if(!look)return form
  const original=cast[style]??form
  const {cloth,trim,skin}=look
  // The leg-to-torso ratio stays with the fitted body across every costume.
  // Start each fitted body at its authored proportions. A fresh build
  // then follows the same deformation as an in-progress ruler change.
  const rise=style===5?(body===0?.84:0):clamp(look.rise??0)
  const shaded=(base:number,other:number,amount:number)=>col(base).lerp(col(other),amount).getHex()
  const vintage=style<3 && cloth===original.coat && trim===original.scarf
  return {
    ...form,skin,coat:cloth,scarf:trim,rise,
    // Put the relaxed wrist just above the inseam. The rig and
    // independently fitted field clothes share the adult measurements.
    arm:style>=5?[.509,.55,.492][body]:form.arm,
    chest:style===5?(body===1?.184:body===2?.134:.1295):form.chest,
    hip:form.hip+.102*rise,head:form.head+.024*rise,
    lining:vintage?original.lining:shaded(cloth,linen,.32),
    fold:vintage?original.fold:shaded(cloth,0x191d38,.628),
    sash:style<2&&!vintage?shaded(trim,0x372336,.59):original.sash,
    trouser:style===5?trim:style===3?shaded(cloth,0x172239,.912):
      style===4?shaded(trim,0x172239,.56):original.trouser,
    sock:style>=3?0xfff2d9:original.sock,
    hide:style>=3?shaded(cloth,0x172039,.85):original.hide,
  }
}

// One draw per body. All major joints are expressed in character coordinates,
// so the IK palm and ankle targets are independent of spine and belt motion.
export class Joint extends T.Bone {
  readonly slot:number
  readonly rest:T.Vector3
  constructor(slot:number, name:string, rest:T.Vector3) {
    super()
    this.slot=slot
    this.rest=rest
    this.name=name
    this.position.copy(rest)
  }
  put(p:T.Vector3,q:T.Quaternion) { this.position.copy(p); this.quaternion.copy(q) }
  at(p:T.Vector3) { return p.clone().applyQuaternion(this.quaternion).add(this.position) }
  carry(j:Joint) { return this.at(j.rest.clone().sub(this.rest)) }
}
export type Influence = (x:number,y:number,z:number)=>[Joint,Joint,number,Joint?,number?,Joint?,number?]
const surfaces=['cloth','skin','metal','rubber','webbing','knit','glass','leather'] as const
export type Surface=typeof surfaces[number]
function sew(geo:T.BufferGeometry,map:number[]){
  const a=geo.getAttribute('normal')
  const n:Record<number,T.Vector3>={}
  for(let i=0;i<map.length;i++){
    const normal=n[map[i]]??=V()
    normal.x+=a.getX(i);normal.y+=a.getY(i);normal.z+=a.getZ(i)
  }
  for(let i=0;i<map.length;i++){
    const v=n[map[i]].normalize()
    a.setXYZ(i,v.x,v.y,v.z)
  }
  a.needsUpdate=true
}

type Outerwear={sleeve:(arm:Sleeve)=>void,jacket:(body:Jacket)=>void,finish:(mesh:T.SkinnedMesh,legs:number)=>void}
export class Tailor {
  outerwear?:Outerwear
  readonly fitted?:Pattern
  constructor(fitted?:Pattern){this.fitted=fitted}
  source?:Cage
  seam?:number[]
  /** Register a single subdivision body, keeping separated render vertices
   * for its printed bands but the same normals and topology down the seam. */
  base(f:Fit){
    const {c,idsToCage:map,surface,faces,palette}=prepareBody(this.source!,f)
    this.seam=map
    for(let i=0;i<map.length;i++){
      const p=c.positions[map[i]],influences=c.weights[map[i]]
      const name=surface[i],skin=name==='skin'||name==='nail'
      this.product.push(name==='training'?8:skin?1:name==='sock'||name==='cuff'?5:0)
      const soft=1-.17*smooth(f.head-.019,f.head+.045,p.y)
      const warmth=skin?soft-.041*(1-smooth(.004,.052,abs(p.y-.458))):.975
      this.draw.add(p,tint(palette[name],warmth),p.x/f.scale,(f.head-p.y)/f.scale)
      for(let k=0;k<4;k++){
        this.indices.push(influences[k]?.[0].slot??0)
        this.weights.push(influences[k]?.[1]??0)
      }
    }
    for(const face of faces)this.draw.quad(...face)
    this.stock('cloth')
  }

  private product:number[]=[]
  private weave=0
  stock(kind:Surface){this.weave=surfaces.indexOf(kind);return this}
  joints:Joint[]=[]
  // Animation controls keep their transported basis. A paired deformer
  // may rotate in the same location without changing keys or IK targets.
  private drivers=new Map<number,number>()
  drive(control:Joint,skin:Joint){this.drivers.set(control.slot,skin.slot)}
  private indices:number[]=[]
  private weights:number[]=[]
  private draw=new Draw()
  joint(name:string, p:T.Vector3) {
    const j=new Joint(this.joints.length,name,p)
    this.joints.push(j)
    return j
  }
  piece(origin:Joint, make:(d:Draw)=>void, blend?:Influence) {
    if(this.fitted)return
    const d=this.draw,start=d.count
    make(d)
    for(let i=start;i<d.count;i++){
      this.product.push(this.weave)
      const k=i*3
      if(blend){
        const [a,b,w,c,r=0,tip,t=0]=blend(d.pos[k],d.pos[k+1],d.pos[k+2])
        this.indices.push(a.slot,b.slot,c?.slot??0,tip?.slot??0)
        this.weights.push(max(0,1-w-r-t),w,r,t)
      } else {
        this.indices.push(origin.slot,0,0,0)
        this.weights.push(1,0,0,0)
      }
      d.pos[k]+=origin.rest.x
      d.pos[k+1]+=origin.rest.y
      d.pos[k+2]+=origin.rest.z
    }
  }
  get count(){return this.draw.count}
  get indexCount(){return this.draw.indices.length}
  private stitch(){
    const geo=this.draw.geometry()
    if(this.seam)sew(geo,this.seam)
    for(let i=0;i<this.indices.length;i++){
      const driven=this.drivers.get(this.indices[i])
      if(driven!==undefined)this.indices[i]=driven
    }
    geo.setAttribute('surface',new T.Uint8BufferAttribute(this.product,1))
    geo.setAttribute('skinIndex',new T.Uint16BufferAttribute(this.indices,4))
    geo.setAttribute('skinWeight',new T.Float32BufferAttribute(this.weights,4))
    // GPU attributes have their own typed buffers. The controller retains
    // the skeleton and, for a fitted body, the source cage.
    this.draw=new Draw()
    this.indices=[]
    this.weights=[]
    this.product=[]
    return geo
  }
  finish(group:T.Group){
    const geo=this.fitted?.geometry??this.stitch()
    const skin=new T.SkinnedMesh(geo,material('paint'))
    skin.name='Tailored figure'
    skin.material.name='tailoring'
    skin.add(...this.joints)
    skin.bind(new T.Skeleton(this.joints))
    // The fitting room swaps complete meshes. Release the private bone
    // texture along with this figure's geometry when a look is discarded.
    geo.addEventListener('dispose',()=>skin.skeleton.dispose())
    skin.castShadow=skin.receiveShadow=true
    skin.boundingSphere=new T.Sphere(V(0,.92,0),1.38)
    group.add(skin)
    return skin
  }
}

// Dressmaking sections from hem to neckline. The optional offset tilts the
// centre of a ring forward. Closed seams share vertices for continuous light.
type Section=[y:number,rx:number,rz:number,offset?:number,shade?:number]
export function loft(d:Draw,rows:Section[],c:Hue|((row:number)=>Hue),n=16,wrinkle=0,
  cut?:(p:T.Vector3,angle:number,row:number)=>void) {
  const first=d.count
  for(let j=0;j<rows.length;j++){
    const rgb=col(typeof c==='function'?c(j):c)
    const [y,x,z,bias=0,shade=1]=rows[j]
    for(let i=0;i<n;i++){
      const a=i*TAU/n
      const pleat=wrinkle*(sin(5*a+y*1.84)+.52*sin(8*a-y*5.24)+.26*sin(11*a+.36))
      const p=V(x*sin(a)*(1+pleat),y,z*cos(a)*(1+pleat)+bias)
      cut?.(p,a,j)
      d.add(p,rgb.clone().multiplyScalar(shade*max(.61,1+2*pleat)),i/n,j/rows.length)
      if(j){
        const k=first+(j-1)*n+i,l=first+(j-1)*n+(i+1)%n
        d.quad(k,l,l+n,k+n)
      }
    }
  }
}
export function band(d:Draw,y:number,r:number,h:number,c:Hue,rz=r,n=16,z=0) {
  loft(d,[[y-h*.5,r*.925,rz*.925,z,.6],[y-h*.37,r,rz,z,.87],
    [y+h*.34,r,rz,z,1.12],[y+h*.5,r*.94,rz*.94,z]],c,n)
}
function button(d:Draw,p:Point,r:number,c:Hue=brass) {
  d.egg(p,[r,r,r*.58],c,9,5)
}
function pearl(d:Draw,p:T.Vector3,r:number){
  // A dome of nacre and a cool lower rim in a turned brass setting.
  button(d,p,r)
  d.egg(p.clone().add(V(0,0,.49*r)),[r*.765,r*.78,r*.364],
    (u,v)=>col(0x92cfbf).lerp(col(0xffedd7),smooth(.042,.64,v+.12*sin(u*TAU))),9,5)
}
function braid(d:Draw,p:Point[],r:number,c:Hue,steps=5) {
  d.stroke(p,r,c,5,steps)
}
function knot(d:Draw,p:T.Vector3,size:number,twine:Hue,turn=0){
  const at=(x:number,y:number,z:number)=>V(x,y,z).multiplyScalar(size)
    .applyAxisAngle(V(0,1,0),turn).add(p)
  for(const s of [-1,1]){
    d.stroke([p,at(.78*s,.46,.2),at(s,.18,0),at(.78*s,-.07,.19),p],
      .112*size,twine,4,9)
    d.stroke([p,at(.307*s,-.564,.12),at(.583*s,-.998+.154*s,.24)],
      .109*size,twine,4,5)
  }
  d.egg(p,[.24*size,.23*size,.24*size],tint(twine,.887),7,4)
}
function strip(d:Draw,path:(u:number,v:number)=>T.Vector3,c:Hue,n=10,width=2) {
  d.sheet(width,n,path,(u)=>tint(c,u===.5?1.13:.83))
}
// Sample the actual shell after the silhouette and gathers are sculpted.
// The seam at angle zero is shared, so patches can wrap across it.
function stitch(d:Draw,start:number,n:number,row:number,angle:number,lift=.002){
  const j=Math.floor(row),a=((angle/TAU)%1+1)%1*n,i=Math.floor(a)
  const read=(c:number,r:number)=>{
    const k=3*(start+r*n+c%n)
    return V(d.pos[k],d.pos[k+1],d.pos[k+2])
  }
  return read(i,j).lerp(read(i+1,j),a-i)
    .lerp(read(i,j+1).lerp(read(i+1,j+1),a-i),row-j)
    .add(V(lift*sin(angle),0,lift*cos(angle)))
}
// Copy two narrow strips from the actual outer meridian of a sleeve or
// trouser leg. Their bends stay in register with the underlying skin weights.
function piping(d:Draw,start:number,n:number,from:number,to:number,side:number,
  mirrored:boolean,accent:Hue,lining:Hue) {
  const centre=(mirrored||side>0?1:3)*n/4
  const read=(i:number,j:number)=>{
    const k=3*(start+j*n+i)
    return V(d.pos[k]+side*.0017,d.pos[k+1],d.pos[k+2])
  }
  for(const ribbon of [-1,1])strip(d,(u,v)=>{
    const j=Math.round(mix(from,to,v))
    return read(centre,j).lerp(read(centre+ribbon,j),.164+.784*u)
  },ribbon===1?accent:lining,to-from,1)
}

export const walkWeight=(speed:number)=>smooth(.011,.36,speed)

// The planted portion traverses the exact distance walked by the root. The
// swing interpolates world-space step endpoints, including heel and toe roll.
export function footSample(id:number,side:number,speed:number,stride:number,work=0,wave=0,body=id,balance=0) {
  if(!cast[id])id=0
  const f=cast[body]??cast[0], walk=walkWeight(speed), crouch=work*(1-walk)*(1-wave)
  const p=stride/f.cycle+(side>0?.5:0), phase=p-Math.floor(p)
  const support=.548, flight=clamp((phase-support)/(1-support))
  const swing=strideTake(flight)
  const step=f.cycle*(support*.5-phase+swing.progress)
  // A boot fits lower than the source ankle marker. Let the rear heel
  // release later and reduce the last airborne rise before heel strike.
  // The original measured horizontal travel still owns every footprint.
  const landing=balance*smooth(.76,.895,phase)*smooth(.975,.9,phase)
  const spring=swing.lift*walk*(1-.51*landing)
  const reach=side*(body===1?.144:body===2?.088:.113)
  const x=mix(reach,side*(f.leg*.88+.011*spring),walk)+side*.056*crouch*(id===0?1:.19)
  const z=mix(side*(id===1?-.048:.042),step,walk)+side*crouch*(id===0?.13:.024)
  const toe=.059*f.scale, heel=-.072*f.scale
  const pitch=walk*(-.137*(1-smooth(0,.14,phase))+.282*smooth(.4+.052*balance,.57+.019*balance,phase)*(1-smooth(.63,.84,phase))-.137*smooth(.78,1,phase))
  const yaw=side*(.126-.085*walk+.19*crouch*(id===0?1:.12))
  const pivot=pitch>0?toe+.102*f.scale:heel
  const ankle=.087*f.scale
  const lift=.11*spring+ankle*cos(pitch)+pivot*sin(pitch)
  const roll=pivot*(1-cos(pitch))+ankle*sin(pitch)
  return {x,z,lift,pitch,yaw,roll,restX:reach,restZ:side*(id===1?-.048:.042)}
}

// Analytical two-link chain. Parallel-transport the lower bone around the
// elbow or knee. A raised forearm can pass through vertical without flipping.
export function reach(a:Joint,b:Joint,end:Joint,base:T.Vector3,target:T.Vector3,pole:T.Vector3,soft=0) {
  const l=a.rest.y-b.rest.y,r=b.rest.y-end.rest.y
  const axis=target.clone().sub(base)
  // Ease the last few centimetres of a free arm to avoid a snap when
  // changing gesture near full extension. Foot and prop contacts stay exact.
  const distance=axis.length(),limit=l+r-.0006
  const length=soft>0&&distance>limit-soft?limit-soft*Math.exp((limit-soft-distance)/soft):
    clamp(distance,abs(l-r)+.02,limit)
  axis.normalize()
  const plane=pole.addScaledVector(axis,-pole.dot(axis)).normalize()
  const along=(l*l-r*r+length*length)/(2*length)
  const bend=base.clone().addScaledVector(axis,along).addScaledVector(plane,sqrt(max(0,l*l-along*along)))
  const tip=base.clone().addScaledVector(axis,length)
  const first=bend.clone().sub(base).normalize(),last=tip.clone().sub(bend).normalize()
  a.position.copy(base)
  a.quaternion.setFromUnitVectors(down,first)
  b.position.copy(bend)
  b.quaternion.setFromUnitVectors(first,last).multiply(a.quaternion)
  end.position.copy(tip)
}

// The three active cuts share a sewn seat and a common lower-leg surface.
// Inside leg seams narrow into the central crotch seam and end below the
// waistband. No hidden leg geometry is emitted under opaque full trousers.
function sportsLeg(g:Tailor,f:Fit,style:number,s:number,hip:Joint,thigh:Joint,knee:Joint,foot:Joint){
  const k=f.scale,r=f.leg,kneeY=knee.rest.y-f.hip,ankleY=foot.rest.y-f.hip
  const hem=style===3?ankleY+.043:style===4?kneeY+.086:-.204*k
  const detail=style===3?0x222c44:style===4?f.scarf:f.trouser
  const upperTuck=min(.147*k,f.waist*.822)
  type Rise=[number,number,number,number,number,number]
  const lower:Rise[]=style===3?[
    [hem,.059*k,.056*k,0,.74,0],[hem+.013,.06*k,.062*k,0,1,0],
    [hem+.041,.06*k,.062*k,0,.89,0],[hem+.051,.065*k,.069*k,0,1.11,0],
    [hem+.092,.056*k,.058*k,0,.91,0],[kneeY-.138,.069*k,.073*k,-.012,.94,0],
    [kneeY-.036,.071*k,.073*k,-.002,.8,0],[kneeY+.002,.074*k,.079*k,.004,1.07,0],
    [kneeY+.029,.075*k,.081*k,.006,1,0],[kneeY+.081,.084*k,.087*k,.005,.977,0],
    [-.193*k,.088*k,.097*k,.002,1,0],
  ]:[
    [hem,r*.821,r*.875,0,.77,0],[hem+.006,r*.984,r*1.036,0,.91,0],
    [hem+.029,r*.993,r*1.026,0,1,0],[hem+.037,r*.966,r*.987,.003,.881,0],
  ]
  const rows:Rise[]=[...lower,
    [-.148*k,r*.944,r*1.04,0,.959,0],[-.094*k,r*.987,r*1.109,0,1.03,.22],
    [-.069*k,r*.991,r*1.11,0,.986,.582],[-.046*k,r,r*1.082,0,1,1],
    [.003*k,r,r*1.069,0,.876,1],[.04*k,r,r,0,.93,1],
    [.052*k,r,r,0,.798,1],[.082*k,r,r,0,.94,1],
  ]
  g.piece(hip,d=>{
    const n=32,first=d.count
    rows.forEach(([y,x,z,bias,light,merge],j)=>{
      const waist=mix(1.956*r,upperTuck,smooth(-.01,.073,y/k))
      for(let i=0;i<n;i++){
        const a=TAU*i/n,fold=.017*sin(a*6+y*5)*(1-merge)
        const side=mix(r+x*sin(a),waist*max(0,sin(a)),merge)
        const front=mix(z,.116*k-.037*k*smooth(.002,.073,y/k),merge)*cos(a)
        const crease=style===3?sin(2*a+.86*j)*.009*(1-merge):.003*cos(4*a)
        const p=V(s*side*(1+fold),y+crease,front*(1+fold)+bias)
        const pigment=j<3||j>=rows.length-2?detail:f.trouser
        d.add(p,tint(pigment,light*(1+1.52*fold)),i/n,j/rows.length)
        if(!j||rows[j-1][5]===1&&i>=n/2)continue
        const a0=first+(j-1)*n+i,b0=first+(j-1)*n+(i+1)%n
        if(s===1)d.quad(a0,b0,b0+n,a0+n)
        else d.quad(a0,a0+n,b0+n,b0)
      }
    })
    if(style===3)piping(d,first,n,1,rows.length-3,s,true,f.scarf,f.lining)
  },(_x,y)=> y<-.159 ? [knee,thigh,smooth(kneeY-.061,kneeY+.092,y)] :
    [thigh,hip,smooth(-.152*k,-.046*k,y)])
  if(style>=4){
    const bare=style===5
    const high=hem-kneeY+.06
    const base=ankleY-kneeY
    g.piece(knee,d=>{
      // Calf fullness sits slightly behind the shin. The patella moves
      // with both segments, so the silhouette survives deep bends.
      const shin:Section[]=[
        [base+(bare?-.039:.079),.036,.038,0,.86],
        [base+(bare?.005:.089),.036,.043,-.002],
        [base+.103,.033,.037,-.004],[base+.143,.038,.042,-.005],
        [base+.179,.044,.05,-.009],[-.143,.051,.059,-.011],[-.106,.052,.057,-.009],
        [-.069,.049,.054,-.006],[-.045,.048,.052,-.002],
        [-.018,.052,.055,.006],[.007,.055,.057,.009],[.027,.056,.06,.008],
        [.053,.059,.062,.004],[.105,.066,.07,0,.94],
        [high,.073,.077,0,.817],
      ]
      loft(d,shin,f.skin,20,0,p=>{p.x=p.x*k+s*.004*sin(p.y*8);p.z*=k})
      if(!bare){
        loft(d,[[base-.01,.039,.046],[base+.044,.04,.044],[base+.081,.04,.042],
          [base+.103,.041,.043]],f.sock,18,.011,p=>{p.x*=k;p.z*=k})
        band(d,base+.087,.043*k,.009,f.scarf,.046*k)
      }
    },(_x,y)=>y<base+.069?[foot,knee,smooth(base-.011,base+.069,y)]:
      [knee,thigh,smooth(-.052,.074,y)])
    if(bare)g.piece(foot,d=>{
      loft(d,[[-.087,.004,.005,.03],[-.087,.042,.096,.037],
        [-.077,.049,.107,.037],[-.055,.05,.106,.034],[-.043,.048,.092,.021],[-.024,.046,.077,.012],
        [.007,.037,.047,-.003],[.032,.034,.039,-.003]],f.skin,22,0,p=>{
          p.x*=.859+.194*cos((p.z-.099)*16)
          p.multiplyScalar(k)
        })
      for(let j=0;j<5;j++){
        const width=.0148-.0018*j
        d.egg([s*(.039-(4-j)**1.16*.0153)*k,-.072*k,(.139-.0057*j)*k],
          [width*k,.014*k,(.028-.002*j)*k],f.skin,9,6)
      }
    })
  }
}

function leg(g:Tailor,f:Fit,id:number,s:number,hip:Joint) {
  const k=f.scale,x=s*f.leg
  // Scale both segments about a stable knee landmark even on resuming a save.
  const rise=.087*k, h=(f.hip-rise)*.522
  const thigh=g.joint('Hip '+s,V(x,f.hip,0))
  const knee=g.joint('Knee '+s,V(x,f.hip-h,0))
  const foot=g.joint((id===5?'Foot ':'Boot ')+s,V(x,rise,0))
  if(g.source)return {s,thigh,knee,foot}
  if(id===0){
    naoLeg({g,f,s,hip,thigh,knee,foot})
    return {s,thigh,knee,foot}
  }
  const r=f.leg*1.06
  if(id===6||id===7||id===8||id===9){
    g.stock('cloth')
    const makeLeg=id<8?fieldLeg:chapterLeg
    makeLeg({g,f,style:id,s,hip,thigh,knee,foot})
    return {s,thigh,knee,foot}
  }
  if(id>=3)sportsLeg(g,f,id,s,hip,thigh,knee,foot)
  else g.piece(knee,d=>{
    // Gathers settle over a narrow knee band. The leg underneath is only
    // present where the stockings or cuffs leave a visible gap.
    if(id!==1){
      loft(d,[[-.33,.036,.037],[-.227,.041,.041],[-.143,.05,.055,-.009],
        [-.082,.05,.055,-.006],[-.037,.046,.046]],
        id===2?f.sock:f.skin,16,0,p=>{p.x*=k;p.z*=k})
      if(id===2){
        band(d,-.131,.054*k,.014,brass,.059*k,16,-.008)
        knot(d,V(.053*s*k,-.136,.009),.038,brass,s*1.31)
      }
    }
    const hem=id===1?-.164:id===2?-.101:-.094
    const tuck=h-[.118,.066,.127][id]
    const start=d.count
    loft(d,[
      [hem-.015,r*.53,r*.6,0,.62],[hem,r*.636,r*.692],
      [hem+.035,r*1.006,r*1.09,-.009,1.1],[hem+.049,r*.963,r*.992,-.008,.72],
      [hem+.067,r*1.039,r*1.106,-.006,1.08],[-.01,r*1.071,r*1.154,.007,.9],
      [.028,r*1.092,r*1.177,.004],[.066,r*1.029,r*1.116,.003],[.121,r*.981,r*1.05],
      [tuck-.051,r*.894,r,.001,.89],[tuck-.022,r*.812,r*.911,0,.69],
      [tuck,.057,.067,0,.52],[tuck+.012,.001,.001],
    ],f.trouser,20,.04,(p,a,j)=>{
      if(j>=2&&j<=4)p.y+=(id===1?.013:.009)*sin(a-.81*j)
      if(j===6||j===7)p.y+=.018*sin(a+.61*j)
      p.x+=s*r*.118*smooth(0,3,j)*(1-smooth(6,10,j))
    })
    // A few tapered shadows pick out the pleats over the knees.
    for(const [a0,a1,end,bias] of [[-.089,-.211,4.63,.903],[.058,.656,5.99,.762],
      [.844,1.371,4.786,.878],[3.343,2.77,5.21,.807]]){
      d.sheet(2,12,(u,v)=>{
        const a=s*(mix(a0,a1,v)+(u-.5)*.167*sin(v*PI)-.057*sin(v*PI))
        return stitch(d,start,20,mix(2.124,end,v),a,.0027)
      },u=>tint(f.trouser,u===.5?bias:.973))
    }
    band(d,hem+.006,r*.727,.038,tint(f.trouser,.804),r*.755)
    if(id===1&&s>0){
      const patch=(u:number,v:number,off=.006)=>{
        const a=.461+u*.991
        return V(.005+(r+off)*sin(a),.094+.109*v,.004+(r*1.069+off)*cos(a))
      }
      strip(d,(u,v)=>patch(u,v),0x6e402c,5,8)
      strip(d,(u,v)=>patch(u,.79+.237*v,.011),0xc2884d,3,8)
      for(const j of [0,.952])strip(d,(u,v)=>patch(j+.048*u,.029+.764*v,.009),brass,6,1)
      button(d,patch(.51,.863,.015),.009)
    }
  },(_x,y)=>[knee,thigh,smooth(-.063,.09,y)])

  if(id===5)return {s,thigh,knee,foot}
  const calf=foot.rest.y-knee.rest.y
  if(id<3)g.piece(foot,d=>{
    const top=id===1?.207:id===2?.128:.142
    loft(d,[[-.051,.058*k,.071*k],[-.006,.053*k,.059*k],
      [.041,.055*k,.059*k,0,.7],[.063,.049*k,.052*k,.002,.89],[.105,.056*k,.058*k,-.003],
      [top,.067*k,.066*k,-.005],[top+.011,.046*k,.047*k,-.005,.5]],f.hide,16,.016)
    band(d,top-.012,.071*k,.04,id===1?0x795135:tint(f.hide,.889),.071*k,16,-.005)
    band(d,top+.004,.069*k,.008,id===1?brass:f.hide,.069*k,16,-.005)
    if(id!==1)band(d,top+.021,.053*k,.035,f.sock,.053*k,14,-.004)
    const cord=brass
    for(const slope of [-1,1]){
      strip(d,(u,v)=>{
        const a=TAU*v
        return V(.065*k*sin(a),.084+.014*slope*sin(a)+.012*u,.064*k*cos(a))
      },cord,18)
    }
    knot(d,V(s*.065*k,.092,.008),.044,cord,s*1.23)
  },(_x,y)=>[foot,knee,smooth(.003,-calf*.3,y)])

  g.piece(foot,d=>{
    const sport=id>=3
    if(sport){
      loft(d,[[-.02,.052,.072],[.011,.057,.069],[.026,.055,.059],
        [.047,.051,.054],[.055,.039,.047,0,.63]],f.hide,18,0,p=>{p.x*=k;p.z*=k})
      band(d,.037*k,.06*k,.013,f.scarf,.071*k,20,.002)
    }
    // The welt, toe box and high instep use different lasts. Avoid a box
    // silhouette even at the very low angles of a downhill path.
    const shoe=(rows:Section[],c:Hue)=>loft(d,rows,c,20,0,(p,a)=>{
      p.x*=k*(.937+.142*cos(a))
      p.z*=k
      p.y=k*(p.y+.015*max(0,cos(a))**5+.004*max(0,-cos(a))**5)
    })
    shoe([[-.087,.003,.002,.047],[-.087,.062,.12,.046],[-.082,.066,.124,.046],
      [-.064,.068,.125,.046],[-.059,.066,.122,.046,1.25],[-.057,.056,.116,.046]],sport?0xe8e1d8:sole)
    shoe([[-.062,.068,.124,.046],[-.057,.068,.124,.046],[-.053,.066,.121,.046]],sport?f.scarf:0xba7340)
    const last:Section[]=[[-.055,.067,.122,.046],[-.024,.067,.119,.046],[.002,.061,.101,.034],
      [.031,.057,.073,.005],[.049,.052,.058,.002],[.066,.031,.036,0,.82]]
    shoe(last,f.hide)
    const instep=(a:number,row:number,lift=.002)=>{
      const j=Math.floor(row),t=row-j
      const value=(i:number)=>mix(last[j][i]!,last[j+1][i]!,t)
      return V(value(1)*sin(a)*(.937+.142*cos(a)),value(0)+.015*cos(a)**5+lift,
        value(3)+value(2)*cos(a)+lift*.66).multiplyScalar(k)
    }
    strip(d,(u,v)=>instep((u-.5)*.956,1.29+v*2.37),sport?f.trouser:id===1?0x273844:leather,11,5)
    const holes=[1.41,2.08,2.79,3.46]
    for(const side of [-1,1]){
      for(let i=0;i<holes.length;i++){
        const a=.54*side
        button(d,instep(a,holes[i],.0036),.0059,sport?f.scarf:brass)
        if(i===holes.length-1)break
        const lace=Array.from({length:7},(_,j)=>{
          const u=j/6
          return instep(a*(1-2*u),mix(holes[i],holes[i+1],u),.004+.003*(1+side*.54)*sin(PI*u))
        })
        braid(d,lace,.003,linen,8)
      }
    }
    strip(d,(u,v)=>instep((v-.5)*2.401,.93+.178*u,.0018),sport?f.scarf:id===1?0x21323c:leather,17,1)
  })
  return {s,thigh,knee,foot}
}

function hand(g:Tailor,wrist:Joint,s:number,f:Fit) {
  const k=f.scale, c=f.skin
  const fingers=[.066,.074,.071,.056,.052].map((size,i)=>{
    const thumb=i===4, l=size*k
    const base=wrist.rest.clone().addScaledVector(
      thumb?V(-s*.012,-.035,.027):V(0,-.073+.002*abs(i-1),.028-.0186*i),k)
    const knuckle=g.joint('Knuckle '+s+' '+i,base)
    const proximal=l*.533
    const tip=g.joint('Phalanx '+s+' '+i,base.clone().addScaledVector(down,proximal))
    const r=[.00985,.0101,.00955,.0086,.0128][i]*k
    g.piece(knuckle,d=>{
      const start=d.count, n=14
      // The thumb widens at the saddle. The four fingers narrow behind
      // the last pad and widen gently at each interphalangeal joint.
      const rows:Section[]=[
        [-l+.0003*k,.19*r,.21*r],[-l+.0016*k,.48*r,.51*r],
        [-l+.0037*k,.714*r,.719*r],[-l+.0064*k,.821*r,.83*r],
        [-l*.82,.897*r,.879*r],[-l*.746,.838*r,.851*r],
        [-l*.662,.887*r,.911*r],[-l*.593,.917*r,.921*r],
        [-l*.531,.994*r,.971*r],[-l*.459,.983*r,.94*r],
        [-l*.379,.939*r,.906*r],[-l*.288,.914*r,.917*r],
        [-l*.096,1.027*r,.964*r],[.003*k,1.074*r,r,.0004],
        [.012*k,.777*r,.746*r],
      ]
      loft(d,rows,c,n,0,(p,a,j)=>{
        const pad=smooth(0,3,j)*(1-smooth(3,6,j))
        p.x-=s*k*pad*(.00107+.0008*s*sin(a))
        p.y+=s*k*sin(a)*.0015*smooth(10,12,j)
        if(thumb){
          const root=smooth(6,13,j)
          p.x=p.x*(1+.19*root)-s*.003*k*root
          p.z=p.z*(1+.25*root)-.0029*k*root
        }
      })
      // Seal both poles. The distal fan centre is the exact contact
      // supplied by fingertip(), fully weighted to the last joint.
      const pole=d.add(V(0,-l,0),c)
      const top=d.add(V(thumb?-s*.003*k:0,.014*k,thumb?-.0029*k:0),c)
      const base=start+n*(rows.length-1)
      for(let j=0;j<n;j++){
        const next=(j+1)%n
        d.indices.push(pole,start+next,start+j,top,base+j,base+next)
      }
      warmth(d,start,(_x,y)=>.29+.57*smooth(.42,.96,-y/l))
      // Lay the nail and short free edge on the same rings as the distal
      // finger. The wider thumb bed turns inwards as it meets the palm.
      const nail=(u:number,v:number)=>{
        const side=2*u-1
        const arc=(thumb?1.19:1.46)+side*(thumb?.686:.599)*(.774+.226*sin(v*PI))
        const row=mix(1.87+.54*side*side,5.17-.61*side*side,v)
        return stitch(d,start,n,row,s*arc,(.00038+.00043*(1-side*side))*k)
      }
      d.sheet(6,5,nail,(u,v)=>col(c).lerp(col(linen),.241+.154*sin(PI*u)*sin(PI*v)))
      d.sheet(6,1,(u,v)=>nail(u,.13*v).add(V(.00018*s,0,0)),col(c).lerp(col(linen),.64))
      // A narrow, tapered crease folds across each joint on the palm side.
      for(const row of [5.5,8.44]){
        d.sheet(6,1,(u,v)=>stitch(d,start,n,row+(.22*v+.19)*sin(u*PI),
          -s*(1.04+u*.99),.00029*k),col(c).multiply(new T.Color(.87,.63,.61)))
      }
    },(_x,y)=>y>-.012*k?[wrist,knuckle,smooth(-.008,.012,-y/k)]:
      [knuckle,tip,smooth(.352,.739,-y/l)])
    return {knuckle,tip,i,thumb,distal:l-proximal}
  })
  const pose=(curl:number,fan:number,point:number,pinch:number,_display=0,digits?:readonly number[],weight=0)=>{
    for(const {knuckle,tip,i,thumb} of fingers){
      const arc=thumb ? .454-pinch*.144 : (fingerCurl(curl,i,digits,weight)*(.78+i*.118))*(i===0?1-.857*point:1)
      const spread=thumb ? -.66+.5*pinch : (i-1.32)*(.031+.125*fan)
      const base=rotate(spread,thumb?s*.43:0,-s*arc)
      const bend=thumb?.334+pinch*.091:arc*1.289
      knuckle.put(wrist.carry(knuckle),base.premultiply(wrist.quaternion))
      tip.put(knuckle.carry(tip),rotate(thumb?.32:0,0,-s*bend).premultiply(knuckle.quaternion))
    }
  }
  // Tip of the index finger, fully weighted to the distal joint.
  // The fitted hand and this socket use the same fingertip, even in a curl.
  const index=fingers[0]
  const fingertip=(out:T.Vector3)=>out.set(0,-index.distal,0)
    .applyQuaternion(index.tip.quaternion).add(index.tip.position)
  return {fingers:pose,fingertip}
}

// Local blush keeps joints warm in the blue reflected light of the sea.
function warmth(d:Draw,start:number,amount:(x:number,y:number,z:number)=>number){
  for(let i=3*start;i<d.pos.length;i+=3){
    const v=amount(d.pos[i],d.pos[i+1],d.pos[i+2])
    d.colors[i]*=1+.031*v
    d.colors[i+1]*=1-.16*v
    d.colors[i+2]*=1-.117*v
  }
}

// Auxiliary frames deform the skin only. They never own IK contacts.
// Unroll the palm along the forearm, distributing twist over the radius.
// A separate bisector supports the point of the elbow during deep flexion.
function armature(g:Tailor,f:Fit,s:number,chest:Joint,shoulder:Joint,elbow:Joint,wrist:Joint,cut:number){
  const k=f.scale
  const support=(name:string,j:Joint)=>g.joint(name+' '+s,j.rest.clone())
  const cap=support('Clavicle',shoulder),hinge=support('Elbow fold',elbow)
  const pad=g.source?supportShoulder(g,s,shoulder):undefined
  const arc=shoulderArc(f.name==='Isao')
  const base=support('Carpus',wrist),roll=support('Radius',wrist)
  const inner=support('Lower roll',wrist),outer=support('Upper roll',wrist)
  const ulna=support('Elbow plane',elbow)
  const knit=cut===8,pilot=cut===7
  const dart=!g.source&&cut>=6&&cut<=9?support('Elbow dart',elbow):undefined
  g.drive(elbow,ulna)
  const align=bendFrame()
  const a=V(),b=V(),axis=V(),q=new T.Quaternion()
  function deform(transfer=true){
    cap.position.copy(shoulder.position).lerp(chest.carry(shoulder),.24)
    a.subVectors(shoulder.position,elbow.position).normalize()
    b.subVectors(elbow.position,wrist.position).normalize()
    const fold=1-a.dot(b)
    // Lift the acromion as the arm leaves the side of the rib cage.
    // The sleeve's support frame follows some of the outward turn while
    // its lower pole gathers into the deltoid. The actual IK chain stays
    // in place, including the extended hand in a horizontal fitting pose.
    let raise=0,overhead=0,protract=0
    if(pad){
      axis.copy(a).applyQuaternion(q.copy(chest.quaternion).invert())
      const broad=f.name==='Isao'
      // Blend through horizontal, then let the deltoid lengthen as
      // the arm reaches up. Sideways travel alone vanishes overhead.
      const spread=Math.hypot(max(0,-s*axis.x),max(0,-axis.y))
      overhead=smooth(.08,.93,-axis.y)
      raise=smooth(.48,.86,spread)*smooth(.75,.035,axis.y)*(1-(broad?.44:.7)*overhead)
      // The raised, bent arm rounds the deltoid. Overhead, the cap
      // needs to follow the arm further to keep the two rotations
      // from flattening the upper arm into the side of the chest.
      const flex=smooth(.2,.86,fold)
      const brace=raise*flex
      // A straight forward reach has little lateral spread or elbow
      // flexion. Follow the humerus relative to the chest, then blend
      // into the support for a bent, abducted arm as it opens sideways.
      if(transfer)protract=smooth(.7,.9,-axis.z)*smooth(.7,.23,axis.y)*(1-raise)
      const forward=(1-protract)*flex*smooth(.3,.675,-axis.z)*smooth(.3,.61,spread)*smooth(.83,.42,axis.y)
      const lift=(.019*overhead+.009*brace+.023*forward)*k
      pad.put(shoulder.position,shoulder.quaternion)
      // As the broad arm settles against the ribs, narrow the pad
      // about its outer edge to keep the hidden inner folds apart.
      const tuck=broad?smooth(.967,.999,axis.y):0
      // At the narrow end of the shoulder slider the rib-side fold
      // carries almost no pad weight. Ease it out with the clavicle.
      const ease=broad?smooth(.94,.972,axis.y)*smooth(.175,.16,abs(shoulder.rest.x)/k)*max(0,f.build??0):0
      pad.scale.set(1+arc.pad*raise-.46*tuck,1,1+(broad?.31:0)*raise+.4*protract)
      if(lift)cap.position.addScaledVector(
        axis.set(s*axis.y,-s*axis.x,.27*forward).applyQuaternion(chest.quaternion),lift)
      if(protract){
        // Ease the shared armhole clear of the ribs. On broad builds
        // the pad also spans the outer deltoid and carries at most 35%.
        cap.position.addScaledVector(axis.set(.002*s,.013,0).applyQuaternion(chest.quaternion),k*protract)
        if(broad)pad.position.addScaledVector(axis.set(s,0,0).applyQuaternion(chest.quaternion),.028*k*protract)
      }
      if(ease)cap.position.addScaledVector(axis.set(s,0,0).applyQuaternion(chest.quaternion),.0026*k*ease)
      if(tuck)pad.position.addScaledVector(axis.set(s,0,0).applyQuaternion(shoulder.quaternion),.015*k*tuck)
      cap.scale.set(1+arc.spread*raise+.19*brace+.35*forward-.12*protract,
        1-arc.gather*raise-.12*overhead-.31*protract,1+.16*brace+.11*overhead+.08*forward+.09*protract)
      if(raise>0)cap.position.addScaledVector(
        axis.set(-arc.inset*s,arc.lift,0).applyQuaternion(chest.quaternion),k*raise)
    }
    cap.quaternion.copy(chest.quaternion).slerp(shoulder.quaternion,arc.rest+arc.turn*raise+.094*overhead+.2*protract)
    hinge.position.copy(elbow.position)
    if(pad){
      // The elbow point extends past the forearm, outside the bend.
      // Both unit vectors point up the chain. Their difference points
      // into the crease, so bias the support toward the ulna instead.
      // Ease out at deep flexion and keep the reach chain untouched.
      const reach=k*fold/(1+fold)
      hinge.position.addScaledVector(a,-.004*reach).addScaledVector(b,.011*reach)
    }else if(dart){
      hinge.position.addScaledVector(a,-.0009*k*fold).addScaledVector(b,.0061*k*fold)
    }else hinge.position.addScaledVector(axis.subVectors(a,b),.0043*k*fold)
    // Carry the forearm's transverse frame halfway through the *bend*.
    // Slerping two controls also blends their unrelated axial rolls.
    // A nearly folded back arm no longer has a reliable bisector.
    axis.addVectors(a,b)
    if(axis.lengthSq()>1e-8)hinge.quaternion.setFromUnitVectors(b,axis.normalize()).multiply(elbow.quaternion)
    else hinge.quaternion.copy(elbow.quaternion).slerp(shoulder.quaternion,.5)
    const widen=1+.083*fold
    if(!dart)hinge.scale.set(widen,pad?foldLength(f,fold):1,widen)
    // First undo flexion. The residue is a rotation about local +Y.
    a.copy(down).applyQuaternion(wrist.quaternion).negate()
    roll.position.copy(wrist.position)
    roll.quaternion.setFromUnitVectors(a,b).multiply(wrist.quaternion)
    base.position.copy(wrist.position)
    base.quaternion.copy(wrist.quaternion).slerp(roll.quaternion,.456)
    q.copy(elbow.quaternion).invert().multiply(roll.quaternion)
    let twist=Math.atan2(2*q.y*q.w,1-2*q.y*q.y)
    // Leave the winding seam beyond the travel of the upturned left
    // hand, including when Isao turns the compass over in his palm.
    if(twist< -2.43)twist+=TAU
    axis.subVectors(shoulder.position,elbow.position).normalize()
    ulna.put(elbow.position,elbow.quaternion)
    twist=align(axis,ulna.quaternion,hinge.quaternion,fold,twist)
    if(dart){
      // Narrow the outer support along the bisector as the arm bends.
      // Local Z points into the crook, so the point of the elbow lies
      // behind it. Keep the two cloth banks separate inside the joint.
      const load=smooth(.26,1.28,fold)
      axis.set(0,0,1).applyQuaternion(hinge.quaternion)
      // Keep the pilot's tailored elbow close to the pivot. Leave more
      // length across the point so the rear edge rolls into the forearm.
      hinge.position.addScaledVector(axis,-(knit?.012:pilot?.004:.011)*k*load)
      hinge.scale.set(widen,1-(knit?.4:pilot?.16:.345)*load,1+(knit?.062:.038)*fold)
      // Keep the pullover's knitted rows spread along the fold. Its
      // shorter blend into the shoulder pinches if tucked like the coats.
      dart.quaternion.copy(hinge.quaternion)
      dart.position.copy(elbow.position).addScaledVector(axis,(knit?.012:.002)*k*fold)
      if(!knit)dart.position.addScaledVector(axis.set(0,1,0).applyQuaternion(dart.quaternion),.017*k*load)
      dart.scale.set(1+(knit?.062:.2)*fold,1+(knit?.28:-.34)*load,1+(knit?.47:.22)*fold)
    }
    const shape=1+.052*(1-cos(twist))
    axis.set(0,1,0)
    for(const bone of [inner,outer]){
      bone.position.copy(wrist.position)
      bone.quaternion.setFromAxisAngle(axis,twist*(bone===inner?2:1)/3).premultiply(ulna.quaternion)
      bone.scale.set(shape,1,shape)
    }
  }
  const sleeve:Influence=(x,y)=>[shoulder,cap,
    smooth(-.119,.058,y/k)*(.79+.21*smooth(-.055,.033,-s*x))]
  const fore=elbow.rest.y-wrist.rest.y
  const full=shoulder.rest.y-wrist.rest.y
  const bend:Influence=(x,y,z)=>{
    if(y<fore)return [elbow,hinge,smooth(fore-.071*k,fore,y)]
    if(y<fore+.074*k)return [hinge,shoulder,smooth(fore,fore+.074*k,y)]
    return sleeve(x,y-full,z)
  }
  const skin:Influence=(x,y,z)=>{
    if(y>=.177*k)return bend(x,y,z)
    const t=y/k
    if(!g.source){
      if(t<carpalSpan)return fieldWrist(wrist,base,roll,t)
      if(t<.079)return [roll,inner,smooth(carpalSpan,.079,t)]
    }
    if(t<0)return [wrist,base,smooth(-.029,0,t)]
    if(t<.033)return [base,roll,smooth(0,.033,t)]
    if(t<.079)return [roll,inner,smooth(.033,.079,t)]
    if(t<.129)return [inner,outer,smooth(.079,.129,t)]
    return [outer,elbow,smooth(.129,.177,t)]
  }
  const jacket:Influence=(x,y,z)=>y<.127*k?
    [outer,elbow,smooth(.043,.127,y/k)]:bend(x,y,z)
  return {cap,hinge,dart,deform,sleeve,skin,jacket}
}

function arm(g:Tailor,f:Fit,id:number,s:number,chest:Joint) {
  const k=f.scale
  const shoulder=g.joint('Shoulder '+s,V((f.chest+(g.source?(f.name==='Isao'?.016:.008)*k:0))*s,f.head-(g.source?.083:.105)*k,0))
  const elbow=g.joint('Elbow '+s,shoulder.rest.clone().addScaledVector(down,f.arm*.531))
  const wrist=g.joint('Wrist '+s,shoulder.rest.clone().addScaledVector(down,f.arm))
  const rig=armature(g,f,s,chest,shoulder,elbow,wrist,id)
  if(g.source)return {s,shoulder,elbow,wrist,cap:rig.cap,deform:rig.deform,
    ...skinArm(g.source,g,f,s,shoulder,elbow,wrist,rig.skin)}
  if(id===6||id===7||id===8||id===9){
    g.stock('cloth')
    const sleeve=g.outerwear?.sleeve??(id===8?pulloverSleeve:id===9?squallSleeve:id===6?estuarySleeve:pilotSleeve)
    if(!g.fitted)sleeve({g,f,style:id,s,chest,shoulder,elbow,wrist,rig})
    g.stock('skin')
    return {s,shoulder,elbow,wrist,cap:rig.cap,deform:rig.deform,...fieldHand(g,wrist,s,f,rig.skin)}
  }
  if(id===0){
    naoSleeve({g,f,s,chest,shoulder,elbow,wrist,rig})
    return {s,shoulder,elbow,wrist,cap:rig.cap,deform:rig.deform,...fieldHand(g,wrist,s,f,rig.skin)}
  }
  const cuff=(id===1?-.239:id===4?-.169:-.201)*k
  if(id===4)g.piece(shoulder,d=>{
    loft(d,[[cuff+.008,.052,.054,0,.54],[cuff,.085,.087,0,.72],
      [cuff+.006,.088,.089],[cuff+.039,.084,.086],[-.081*k,.089,.092],
      [-.045*k,.085,.089],[-.006*k,.085,.085],[.026*k,.078,.08],
      [.047*k,.061,.063],[.058*k,.034,.039],[.061*k,.009,.009]],f.coat,22,.019,(p,a,j)=>{
      p.x=(p.x-s*.018*smooth(-.041,.068,p.y))*k
      p.z*=k
      if(j===4)p.y+=.019*cos(a-.98)
    })
    band(d,cuff+.016,.09*k,.02,f.scarf,.091*k,20)
  },rig.sleeve)
  if(id<3)g.piece(shoulder,d=>{
    const r=(id===1?.089:.091)*k
    const cloth=id===1?tint(f.coat,.745):f.coat
    const start=d.count
    loft(d,[
      [cuff-.012,r*.69,r*.65,0,.69],[cuff+.028,r*.804,r*.807],
      [cuff+.068,r*.973,r*.982,0,.94],[cuff+.084,r*.89,.95*r,-.008,.846],
      [-.091*k,r*.969,r],[-.043*k,r,r*.995],[.016*k,r*.956,r*.92],
      [.043*k,r*.819,r*.77],[.062*k,r*.54,r*.57],[.068*k,.003,.003],
    ],cloth,22,.045,(p,a,j)=>{
      p.x-=s*.029*smooth(-.055,.078,p.y)
      if(j===2||j===3)p.y+=.009*cos(a-1.44*j)
    })
    const r0=(id===2?.088:id===1?.087:.075)*k
    loft(d,[[cuff-.013,.016,.016],[cuff-.014,r0*.79,r0*.82],[cuff-.007,r0*.946,r0*.979]],
      tint(f.fold,.42),18)
    if(id===2){
      // A puffed sleeve gathered into lace points.
      const q=k*.974
      loft(d,[[cuff-.021,.065,.068],[cuff-.033,.084,.086],[cuff-.024,.089,.09],
        [cuff+.017,.089,.09],[cuff+.035,.078,.08]],linen,40,.029,
        (p,a,j)=>{p.y+=.009*(1-j*.2)*sin(10*a);p.x*=q;p.z*=q})
      band(d,cuff+.011,.095*q,.014,f.scarf,.096*q,26)
      d.egg([s*.094*q,cuff+.011,0],[.006,.012,.012],brass,9,5)
      // A split leaf on the outside of each gathered sleeve.
      for(const dir of [-1,1]){
        const leaf=(u:number,v:number)=>{
          const a=s*(1.32+.381*dir*v+.873*(u-.5)*sin(PI*v))
          return stitch(d,start,22,5.027-2.451*v,a,.0025)
        }
        strip(d,leaf,dir<0?f.scarf:tint(f.scarf,1.42),10,4)
        strip(d,(u,v)=>leaf(.468+.061*u,v).add(V(.002*s,0,0)),brass,10,1)
      }
    }else{
      for(const [first,last] of [[-.317,.419],[.629,1.23]]){
        d.sheet(2,12,(u,v)=>{
          const a=s*(mix(first,last,v)+(u-.5)*.181*sin(PI*v))
          return stitch(d,start,22,2.036+2.314*v,a,.0021)
        },u=>tint(cloth,u===.5?.752:.917))
      }
      loft(d,[[cuff-.022,r0*.707,r0*.82,0,.64],[cuff-.021,r0*.991,r0*1.019],
        [cuff-.013,r0*1.018,r0*1.054],[cuff+.018,r0*.993,r0*1.01,0,.843],
        [cuff+.023,r0*1.018,r0*1.076],[cuff+.04,r0*1.045,r0*1.044],[cuff+.045,r0*.79,r0*.79]],
        id===1?0xf6d49e:linen,23,.015,(p,a,j)=>{p.y+=.007*sin(a+.27*j)+.003*cos(a*4)})
    }
  },rig.sleeve)
  // Keep a single skin surface from the webbing of the fingers into the
  // sleeve. The heel of the hand and the thumb pad are sculpted into it.
  const fore=f.arm*.469, upper=f.arm
  const palm:Section[]=[
    [-.087*k,.003,.031,-.001,.76],[-.084*k,.009,.035,-.001,.82],
    [-.076*k,.015,.039,-.001],[-.062*k,.018,.04],
    [-.05*k,.019,.04,.001],[-.039*k,.02,.038,.002],
    [-.029*k,.021,.035,.002],[-.02*k,.021,.031,.001],
    [-.009*k,.021,.027],[0,.021,.025],[.009*k,.022,.025],
    [.022*k,.023,.025],[.033*k,.024,.026],[.046*k,.025,.027],
  ]
  if(id!==3)palm.push([.063*k,.026,.029],[.079*k,.028,.031,-.001],
    [.104*k,.031,.034,-.002],[.129*k,.035,.038,-.003],[.151*k,.039,.041,-.004],
    [.177*k,.042,.044,-.004],[fore-.067*k,.043,.046,-.005],
    [fore-.048*k,.043,.046,-.005],[fore-.032*k,.041,.045,-.004],
    [fore-.017*k,.039,.042,-.003],[fore-.008*k,.038,.041,-.003],
    [fore,.038,.041,-.003],[fore+.011*k,.039,.042,-.002],
    [fore+.024*k,.04,.043],[fore+.045*k,.041,.044],
    [fore+.067*k,.043,.046],[fore+.092*k,.046,.049],[fore+.124*k,.049,.052])
  if(id===4||id===5)palm.push([upper-.103,.051,.057])
  if(id===5)palm.push([upper-.052,.054,.06],[upper-.014,.061,.066],
    [upper+.018,.057,.06],[upper+.046,.044,.047],[upper+.06,.003,.004])
  const cap=(p:T.Vector3)=>{
    p.x=(p.x-s*.023*smooth(upper-.06,upper+.06,p.y))*k
    p.z*=k
  }
  g.piece(wrist,d=>{
    const first=d.count
    loft(d,palm,f.skin,20,0,(p,a,j)=>{
      if(p.y<0){
        const pad=sin(PI*smooth(-.085,-.006,p.y/k))
        const inward=max(0,-sin(a)*s)
        p.x-=s*.008*pad*inward**.71*smooth(-.006,.018,p.z)
        p.x+=s*.0029*pad*smooth(-.004,.014,s*p.x)
        if(j<4)p.y+=k*(1-j*.25)*(.005*cos(a*6)+.003*max(0,-cos(a)))
      }else if(p.y<fore){
        p.x+=s*.0029*sin(PI*p.y/fore)
        p.z+=.0021*cos(a)**2*sin(PI*p.y/fore)
      }
      cap(p)
    })
    warmth(d,first,(x,y,z)=>.56*smooth(.022,.08,-y/k)+
      .35*smooth(.002,.02,-s*x)*smooth(.005,.024,z)*smooth(-.005,.035,-y)+
      .67*(1-smooth(0,.066*k,abs(y-fore))))
  },rig.skin)
  g.piece(wrist,d=>{
    if(id===3){
      const rows:Section[]=[
        [.013,.029,.031,0,.67],[.02,.037,.038],[.056,.038,.039],
        [.066,.061,.061],[.084,.068,.069],[.103,.057,.063,0,.82],
        [.119,.063,.066],[fore-.068,.07,.072,-.004],
        [fore-.041,.066,.074,-.006],[fore-.018,.067,.072,-.006],
        [fore,.064,.069,-.009,.9],[fore+.017,.066,.071],[fore+.039,.069,.073],
        [fore+.083,.077,.078], [upper-.099,.079,.082],
        [upper-.023,.084,.088],[upper+.011,.085,.087],
        [upper+.039,.076,.078],[upper+.054,.057,.059],[upper+.064,.001,.001],
      ]
      const start=d.count
      loft(d,rows,f.coat,24,.023,(p,a,j)=>{
        cap(p)
        if(j===4||j===5||j===10)p.y+=.012*cos(a-j*.97)
      })
      band(d,.035,.046*k,.048,f.scarf,.046*k)
      band(d,.026,.047*k,.007,linen,.047*k)
      piping(d,start,24,3,18,s,false,f.scarf,linen)
      band(d,upper-.101,.085*k,.064,f.scarf,.089*k,22)
      band(d,upper-.142,.084*k,.008,linen,.088*k,22)
    }
    if(s<0&&id===2){
      band(d,.048,.031*k,.039,f.scarf,.032*k)
      band(d,.037,.032*k,.007,brass,.033*k)
      d.egg([s*.03*k,.051,.002],[.006,.012,.012],brass,8,5)
    }
  },id===3?rig.jacket:()=>rig.skin(0,.048,0))
  return {s,shoulder,elbow,wrist,cap:rig.cap,deform:rig.deform,...hand(g,wrist,s,f)}
}

// The palm faces inward at rest, with the thumb towards +Z.
export function palm(s:number,fingers:T.Vector3,normal:T.Vector3) {
  const y=fingers.normalize().negate()
  const z=normal.multiplyScalar(-s).cross(y).normalize()
  const x=V().crossVectors(y,z)
  return new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(x,y,z))
}

type Leg = ReturnType<typeof leg>

// A coast survey crew and a visitor tee. The patches, piping and printed ink
// are sewn into the same moving pattern as the shell, including its folds.
function activewear(g:Tailor,f:Fit,id:number,hip:Joint,skirt:number,high:number,
  cut:(y:number,a:number,out?:number)=>T.Vector3,bind:Influence){
  const k=f.scale, jkt=id===3, neck=high-.022*k
  const color=col(f.coat), dark=0x20344a, chalk=0xfff6db
  const thread=color.g*.68+color.r*.26+color.b*.06>.48?dark:chalk
  g.piece(hip,d=>{
    const hem=(u:number,v:number)=>cut(skirt+.002+(jkt?.038:.015)*u,v*TAU,.003)
    strip(d,hem,jkt?f.fold:id===5?f.coat:f.scarf,54)
    if(jkt)strip(d,(u,v)=>cut(skirt+.012+.006*u,v*TAU,.004),f.scarf,54,1)
    // Collar and bottom ribbing both double back towards the inside layer.
    const trim=id===5?f.coat:f.scarf
    strip(d,(u,v)=>{
      const a=TAU*v
      return cut(neck-.019*k+.018*k*u,a,.003)
    },trim,54,4)
    if(id===5)return
    if(jkt){
      loft(d,[[neck-.036,.101,.095,0,.77],[neck-.009,.08,.078,0,.94],
        [high-.003,.076,.074],[high+.001,.071,.069],[neck-.009,.059,.057]],
        f.fold,32,.01)
      band(d,high-.008,.078,.009,f.scarf,.077,30)
      // A folded storm hood drops behind the collar. Its outer edge is
      // a pair of rolled arcs with a darker lining visible at the neck.
      const hood=(u:number,v:number)=>{
        const a=.689+(TAU-1.378)*v
        const span=sin(v*PI), drop=span*span
        const turn=sin(PI*u)
        const r=(.057+.057*turn+.017*u+.035*span)*k
        const depth=(.061+.061*turn+.022*u+.032*span)*k
        const y=high+k*(-.076+.095*turn-.053*u*drop+(.019*sin(4*a+.91*u)-.019*(1-span))*turn)
        const p=V((r+.012*sin(3*a)*turn)*sin(a),y,(depth+.009*sin(4*a+.88))*cos(a)-.012)
        const seam=cut(high-.077-.046*drop,a,.001)
        return p.lerp(seam,smooth(.798,1,u))
      }
      d.sheet(14,49,hood,(u,v)=>tint(u<.426?f.fold:f.coat,.88+.16*sin(7*v+2*u)))
      strip(d,(u,v)=>hood(.461+.056*u,v).add(V(0,.0017,0)),f.lining,49,3)
      strip(d,(u,v)=>hood(.506+.492*v,.495+.01*u).add(V(0,.001,-.002)),tint(f.coat,.796),15,2)
      for(const s of [-1,1]){
        // The shoulder pads are quilted fabric with a broad reflective
        // strip, a stitched webbing tab and a pocket flap on the front.
        const pad=(u:number,v:number,out=0)=>{
          const span=.769+.189*sin(v*PI)
          const a=.146+.258*v*v+span*u
          const y=mix(.126,high-.061,v)-.008*cos(u*TAU)
          const lift=.0012+(.011+.026*sin(u*PI)*sin(v*PI)+.009*sin(u*PI))*smooth(0,.074,min(u,1-u,v,1-v))
          return cut(y,s*a,lift+out)
        }
        d.sheet(14,19,(u,v)=>pad(u,v),(u,v)=>tint(f.scarf,
          .77+.284*sin(u*PI)-.086*sin(v*12.3+u*1.83)))
        for(const e of [0,.964])strip(d,(u,v)=>pad(e+.036*u,v,.0015),f.fold,18,1)
        strip(d,(u,v)=>pad(u,.035+.048*v,.0014),dark,3,12)
        strip(d,(u,v)=>pad(.18+.64*u,.636+.136*v,.002),chalk,6,10)
        strip(d,(u,v)=>pad(.161+.668*u,.268+.193*v,.002+.007*sin(u*PI)),tint(f.scarf,.685),7,10)
        strip(d,(u,v)=>pad(.162+.669*u,.397+.087*v,.003+.009*sin(u*PI)),f.scarf,4,10)
        strip(d,(u,v)=>pad(.433+.137*u,.348+.108*v,.015),dark,4,3)
        strip(d,(u,v)=>pad(.433+.137*u,.791+.178*v,.003),dark,7,3)
      }
      for(const s of [-1,1]){
        const welt=(u:number,v:number)=>cut(.017+.121*v,
          s*(.58+.351*v+.125*(u-.5)),.006)
        strip(d,welt,f.fold,11,3)
        strip(d,(u,v)=>welt(.333+.301*u,v).add(V(.001*s,0,.001)),f.lining,11,1)
        pearl(d,cut(.122,s*.88,.009),.009)
      }
      // Centre zip, wind flap and a shell pull.
      const zip=(u:number,v:number)=>cut(mix(skirt+.006,neck,v),.124*(2*u-1),.005)
      strip(d,zip,f.fold,42,4)
      strip(d,(u,v)=>zip(.456+.139*u,v).add(V(0,0,.0018)),chalk,42,1)
      for(let i=0;i<22;i++){
        const y=.012+.019*i
        strip(d,(u,v)=>cut(y+.004*u,-.043+.086*v,.007),chalk,1,1)
      }
      const pull=cut(high-.087,0,.014)
      d.ring(pull,[0,0,1],.014,.0036,brass,13,4)
      pearl(d,pull.clone().add(V(0,-.021,0)),.012)
      // Two short buckled straps connect the flotation panels.
      for(const y of [.196,.315]){
        const latch=(u:number,v:number,out=0)=>cut(y+.026*(u-.5),mix(-.346,.346,v),.013+.006*(2*v-1)**2+out)
        strip(d,latch,dark,12,3)
        for(const edge of [.1,.86])
          strip(d,(u,v)=>latch(edge+.035*u,v,.0007),0x658389,12,1)
        // A rolled brass catch hooks into a navy socket.
        const front=V(0,0,1)
        d.beam(latch(.5,.356,.003),latch(.5,.644,.003),.031,.009,0x455562,front,.31)
        d.beam(latch(.5,.41,.007),latch(.5,.59,.007),.021,.005,0x122236,front,.28)
        for(const end of [.37,.63])
          d.beam(latch(.16,end,.006),latch(.84,end,.006),.004,.005,brass,front,.38)
        d.beam(latch(.5,.49,.01),latch(.5,.592,.01),.005,.004,brass,front,.34)
        if(y===.196)continue
        // Two stitches by the upper buckle, as in the jacket watercolour.
        for(const start of [.69,.775]){
          const cord=(t:number,lift=0)=>latch(.95-.9*t,start+.063*t-.007*sin(t*PI),
            -.001+.0041*sin(t*PI)+lift)
          d.stroke([cord(0),cord(.45),cord(1)],[.0022,.003,.0023],0x1474cc,7,6)
          d.stroke([cord(.06,.0021),cord(.47,.0029),cord(.89,.0022)],.00096,0x65d3ff,5,5)
          for(const t of [.22,.45,.68])
            d.stroke([cord(t,.002).add(V(.002,0,0)),cord(t+.053,.003),cord(t+.1,.002).add(V(-.002,0,0))],
              .00058,0xb6f3ff,4,2)
        }
        for(const tip of [.02,.27])
          d.stroke([latch(.11,.827,.002),latch(.13,.856,.003),latch(tip,.884,.003)],
            [.0017,.0012,.00038],0x47b8ef,5,3)
      }
    }

    // The pilot sets out before anyone at home knows the island's name.
    // An unlettered sunrise over the sea also carries onto the shore tee.
    const scale=(jkt?1:.833)*k, mid=high-(jkt?.268:.206)*k
    const print=(x:number,y:number,out=.006)=>
      cut(mid+y*scale,(jkt?PI:0)+x*scale/f.chest,out*.537)
    strip(d,(u,v)=>print(.043*u*cos(TAU*v)+.029,.043*u*sin(TAU*v)+.027,.004),
      jkt?0xff9864:f.scarf,30,4)
    for(let j=0;j<3;j++){
      const w=[.117,.094,.057][j]
      strip(d,(u,v)=>print(mix(-w,w,v),
        -.018-.016*j+.007*sin(v*TAU*1.86+j*.73)+.007*u,.009),
        j===1?f.scarf:thread,27,1)
    }
    const line=(x:number,y:number,x1:number,y1:number,w:number,c:Hue,out=.008)=>{
      const a=Math.atan2(y1-y,x1-x)
      strip(d,(u,v)=>print(mix(x,x1,v)-w*(u-.5)*sin(a),mix(y,y1,v)+w*(u-.5)*cos(a),out),c,7,1)
    }
    line(-.105,-.007,-.043,.048,.01,thread)
    line(-.048,.048,-.005,.012,.01,thread)
    line(-.012,.012,.016,.038,.01,thread)
    line(.01,.038,.073,-.004,.01,thread)
    if(jkt){
      for(const s of [-1,1]){
        strip(d,(u,v)=>cut(mix(.135,neck-.086,v),PI+s*(.809+.096*u),.005),f.scarf,23,3)
        strip(d,(u,v)=>cut(mix(.164,neck-.137,v),PI+s*(.84+.034*u),.006),chalk,20,1)
      }
      strip(d,(u,v)=>cut(.146+.033*u,PI+(v-.5)*2.088,.006),f.fold,34,4)
    }
  },bind)
}

function dress(g:Tailor,f:Fit,id:number,hip:Joint,chest:Joint,neck:Joint,legs:Leg[],
  sleeves:ReturnType<typeof arm>[]){
  const k=f.scale, h=chest.rest.y-hip.rest.y, high=f.head-f.hip
  const width=f.chest, waist=f.waist
  const ribs=g.joint('Rib cage',chest.rest.clone())
  function breathe(t:number,breath:number,talk:number){
    const rise=.63*breath+.239*sin(2.82*t+.274)+talk*.18*sin(t*6.7)
    ribs.position.copy(chest.position)
    ribs.quaternion.copy(chest.quaternion)
    ribs.scale.set(1+.009*rise,1+.0058*rise,1+.026*rise)
  }
  const skirt=[-.157,-.128,-.185,-.067,-.048,.021,.17,-.11][id]
  const broad=(id===1?.224:.274)*k
  const panels=legs.map(({s})=>g.joint('Coat tail '+s,V(s*f.leg,f.hip,0)))
  // Waist, lower ribs, sternum, shoulder line and the neck seat define the
  // base. Dress each section once and omit its covered skin surface.
  const natural:Section[]=[
    [h-.048,waist*.923,.099*k],[h,waist*.894,.094*k],
    [h+.039,waist*.927,.095*k],[h+.068,waist*.992,.101*k,.003],
    [high*.623,width*.931,.108*k,.007],[high*.717,width*.976,.109*k,.009],
    [high-.106*k,width,.102*k,.006],[high-.078*k,width*.987,.093*k,.004],
    [high-.046*k,width*.731,.072*k],[high-.022*k,.062,.061],
  ]
  const ease=id===3?.037*k:id===4?.024*k:.009*k
  const activeHem=f.leg*1.898+ease
  const rows:Section[]=id<3?[
    [skirt+.044,broad-.016,.145*k,0,.46],[skirt+.009,broad-.014,.149*k,0,.52],
    [skirt,broad,.164*k,0,.77],[skirt+.022,broad-.001,.165*k,0,1.08],
    [skirt+.092,broad-.013,.152*k,0,.99],[.024,id===2?.195*k:broad*.92,.14*k],
    [h-.046,waist+.02,.116*k],[h-.014,waist+.004,.109*k,0,.65],
    [h+.021,waist+.007,.111*k],[h+.062,waist+.024,.124*k,.006,.927],
    [high*.627,width*1.035,.13*k,.011],[high*.71,width*1.059,.133*k,.012],
    [high-.099*k,width*1.071,.116*k,.004],[high-.071*k,width*1.067,.105*k,.003],
    [high-.036*k,width*.74,.076*k],[high-.018,.061,.059,0,.79],[high-.028,.039,.034,0,.66],
  ]:[
    [skirt+.049,0,0,0,.52],[skirt+.004,0,0,0,.72],
    [skirt,activeHem,.112*k+ease,0,.79],[skirt+.022,activeHem+.001,.114*k+ease],
    [skirt+.04,activeHem-(id===5?.009:.004),.113*k+ease,0,.9],
    [skirt+.057,mix(activeHem,waist*.923+ease,id===5?.49:.14),.109*k+ease],
    ...natural.map(([y,x,z,off],i):Section=>{
      const gap=ease*(1-smooth(6,9,i))
      return [y,x+gap,z+gap,off]
    }),
    [high-.05*k,.052,.049,0,.51],
  ]
  // Use a shared cutting pattern for belts, lapels, straps and stitching.
  const cut=(y:number,a:number,out=0)=>{
    let j=2
    while(j<rows.length-3 && y>rows[j+1][0])j++
    const [t0,x0,z0,b0=0]=rows[j], [t1,x1,z1,b1=0]=rows[j+1]
    const b=clamp((y-t0)/(t1-t0)), x=mix(x0,x1,b),z=mix(z0,z1,b)
    const flare=1-smooth(skirt,h,y)
    const amount=id===5?.186:id>=3?.578:1
    const fold=1+amount*(.011+.023*flare)*(sin(a*7+y*4.2)+.44*cos(11*a-7.5*y))
    const seam=id>=3?.006*sin(a)**2*smooth(high-.119,high-.059,y)*(1-smooth(high-.051,high-.03,y)):0
    return V((x*fold+out)*sin(a),y+seam+amount*flare*flare*(.011*sin(4*a+.3)+.019*cos(a)),(z*fold+out)*cos(a)+mix(b0,b1,b))
  }
  const bind:Influence=(x,y,z)=>{
    if(y>=.027||id===5){
      const bind=smooth(high-.211*k,high-.087*k,y)*smooth(.529,1.041,abs(x)/width)
      if(bind>0)return [ribs,sleeves[x>0?1:0].cap,.61*bind]
      return [hip,ribs,smooth(h-.124,h+.123,y)]
    }
    // The high point of the gathered trousers sits 10.6 cm below
    // the waist. Hand off to the leg before this point, while leaving
    // the two halves of the skirt joined through a narrow centre fold.
    const side=smooth(-.09,.09,x)
    const cloth=(1-smooth(skirt+.019,.027,y))*(.74+.25*smooth(-.112,.05,z))
    return [hip,panels[0],cloth*(1-side),panels[1],cloth*side]
  }
  if(g.source){
    const arms=sleeves.map(a=>{
      if(!('root' in a))throw Error('Missing sleeve join')
      return {...a,root:a.root as number[]}
    })
    trunk(g.source,f,hip,ribs,neck,legs,arms)
    const bendKnees=installKnees(g,legs)
    g.base(f)
    return {panels,cut,bind,high,h,breathe,bendKnees}
  }
  if(id===6||id===7||id===8||id===9){
    g.stock('cloth')
    const pattern={g,f,style:id,hip,chest,neck,ribs,panels,legs,sleeves} as const
    if(g.outerwear){
      if(!g.fitted)g.outerwear.jacket(pattern)
      return {panels,cut,bind,high,h,breathe}
    }
    if(id===7)return {panels,cut,bind,high,h,breathe,settle:pilotCoat(pattern)}
    const top=id===8?pullover:id===9?squallCoat:estuary
    if(!g.fitted)top(pattern)
    return {panels,cut,bind,high,h,breathe}
  }
  if(id===0){
    const drape=naoCloth({g,f,hip,chest,neck,ribs,panels,legs,sleeves})
    return {panels,cut,bind,high,h,breathe,drape}
  }
  g.piece(hip,d=>{
    const fine:Section[]=[]
    rows.forEach((row,i)=>{
      if(i>3&&i<15){
        const prev=rows[i-1]
        fine.push([(row[0]+prev[0])*.5,0,0,0,((row[4]??1)+(prev[4]??1))*.5])
      }
      fine.push(row)
    })
    const dye=id===1?tint(f.coat,.745):f.coat
    loft(d,fine,dye,54,id===5?.002:.02,(p,a,j)=>{
      if(j>=2&&j<fine.length-1)p.copy(cut(fine[j][0],a))
      else if(j<2)p.copy(cut(skirt,a,j===1?-.012:-.025)).add(V(0,j===1?.003:.042,0))
    })
    if(id>=3)return
    // Underside of the coat, closed above the binding.
    strip(d,(u,v)=>cut(skirt,TAU*v,-.019).add(V(0,.022,0)).lerp(V(0,.015,0),u),f.fold,54,4)
    const edging=id===2?linen:f.fold
    strip(d,(u,v)=>cut(skirt+.004+.026*u,TAU*v,.003),edging,54)
    strip(d,(u,v)=>cut(skirt+.032+.005*u,TAU*v,.004),id===2?f.fold:f.lining,54,1)
    if(id===1){
      const end=high-.042
      const lapel=(y:number)=>.257-.807*clamp((y-h)/(end-h))
      const join=high-.138, a=lapel(join)
      strip(d,(u,v)=>{
        const y=mix(join,end,v)
        return cut(y,mix(lapel(y),mix(a,.565,v),u),.002)
      },f.scarf,12,8)
      // Continue the inner tunic into the standing collar at the neck.
      strip(d,(u,v)=>{
        const theta=mix(lapel(end),.565,u)
        return cut(end,theta,.004).lerp(V(.087*sin(theta),high-.013,.071*cos(theta)),v)
      },f.scarf,4,12)
      strip(d,(u,v)=>cut(mix(join,end,v),mix(a,.552,v)+(u-.5)*.266,.009),f.fold,15,4)
      strip(d,(u,v)=>{
        const q=.133+.867*v
        return cut(mix(join,end,q),mix(a,.552,q)-.078+u*.032,.011)
      },linen,15,1)
      for(const [y0,y1] of [[skirt+.004,h-.037],[h+.034,end]]){
        const path=(u:number,v:number)=>{
          const y=mix(y0,y1,v)
          return cut(y,lapel(y)+(u-.5)*.27,.004+.007*smooth(h+.068,h+.157,y))
        }
        strip(d,path,f.fold,22,4)
        strip(d,(u,v)=>path(.718+.124*u,v).add(V(0,0,.002)),f.lining,22,1)
      }
      for(const s of [-1,1]){
        for(const y of [h+.094,h+.167,high-.162]){
          button(d,cut(y,.389*s,.009),.016,brass)
          button(d,cut(y,.389*s,.016),.009,0xffd271)
        }
      }
    }else{
      const end=high-.076
      strip(d,(u,v)=>cut(mix(skirt+.006,end,v),-.048+(u-.5)*.137,.004),id===2?f.lining:f.fold,32)
      strip(d,(u,v)=>cut(mix(skirt+.007,end,v),.007+u*.026,.005),id===2?f.fold:f.lining,32,1)

    }
    const h0=id===1?.084:.051
    strip(d,(u,v)=>cut(h+(u-.5)*h0-.018*sin(TAU*v),v*TAU,.007),f.sash,54,4)
    for(const b of [-1,1]){
      strip(d,(u,v)=>cut(h+(b*.402+u*.042)*h0-.018*sin(TAU*v),v*TAU,.009),
        id===1?f.lining:0xc17c41,54,1)
    }
    const buckle=cut(h,0,.014)
    if(id===1){
      // Two sash ends drop at different angles from a wrapped knot.
      const knot=cut(h,-.403,.022)
      for(const s of [-1,1]){
        const path=(u:number,v:number)=>knot.clone().add(V(.052*(u-.5)+s*v*.074,
          -v*(s>0?.112:.088)-.008*cos(PI*u),.004+.055*v+.009*sin(u*TAU+2*v)))
        strip(d,path,f.sash,8,8)
        strip(d,(u,v)=>path(u,.821+v*.058).add(V(0,0,.002)),0xc48554,1,8)
      }
      d.egg(knot,[.053,.039,.034],f.sash,14,8)
      d.stroke([knot.clone().add(V(-.021,-.028,-.004)),knot.clone().add(V(0,0,.025)),
        knot.clone().add(V(.024,.03,-.002))],.021,0x85453d,10,8)
    }else if(id===2){
      d.ring(buckle,[0,0,1],.024,.0056,brass,16,6)
      braid(d,[buckle.clone().add(V(-.027,0,0)),buckle.clone().add(V(.005,0,.005))],.0035,brass,2)
    }
  },bind)
  if(id<3)g.piece(hip,d=>{
    // Work marks woven into the same moving panels. The guardian's keeper
    // wears a wheel of seeds. A sun on the water marks the lighthouse coat.
    const thread=(x:number,y:number,z=.005)=>cut(high-.208+y,PI+x/width,z)
    const arc=(radius:number,thickness:number,dy:number,start:number,end:number,c:Hue,out=.005)=>{
      strip(d,(u,v)=>{
        const r=radius+u*thickness, a=mix(start,end,v)
        return thread(r*sin(a),dy+r*cos(a),out)
      },c,30)
    }
    if(id===1){
      arc(.087,.007,.008,-2.42,2.42,linen)
      arc(.015,.029,.004,-1.895,1.895,brass)
      arc(0,.016,.004,-2.31,2.31,brass)
      for(let i=0;i<3;i++){
        const length=[.103,.084,.052][i]
        strip(d,(u,v)=>thread(mix(-length,length,v),
          -.026-.023*i+.008*sin(v*TAU*2.16+i*.97)+u*.009,.007),i%2?0xaad1d0:linen,30)
      }
      for(let i=0;i<7;i++){
        const a=mix(-1.48,1.48,i/6)
        strip(d,(u,v)=>{
          const r=.055+.019*v,angle=a+.087*(u-.5)
          return thread(r*sin(angle),r*cos(angle)+.001)
        },linen,3,1)
      }
      // A row of foaming crests, inspired by the edge of the tidal shallows.
      for(let j=0;j<2;j++){
        strip(d,(u,v)=>{
          const a=.507+v*(TAU-.533)
          const y=skirt+.051+j*.015+u*.006+.014*sin(a*13+.42*j)
          return cut(y,a,.006)
        },j===0?0x96c2c4:0x5789ac,208,1)
      }
      for(let i=0;i<12;i++){
        const a=(i+.25)*TAU/13
        if(a<.51)continue
        strip(d,(u,v)=>cut(skirt+.098+.006*cos(v*TAU)*u,a+u*.03*sin(v*TAU),.005),0xf2dfb0,7,1)
      }
    }else{
      // Reinforced edges and folds make the front pockets read in profile.
      for(const s of [-1,1]){
        const pocket=(u:number,v:number)=>cut(mix(.038,skirt+.049,v)+(.011*cos(2*PI*u)-.006)*v,
          s*(.515+u*.41+.086*v),.004+.007*sin(PI*u)*sin(PI*v))
        strip(d,pocket,tint(f.coat,.832),12,7)
        for(const side of [0,.951]){
          strip(d,(u,v)=>pocket(side+.049*u,v).add(V(0,0,.002)),f.fold,10,1)
        }
        strip(d,(u,v)=>pocket(u,.943+.057*v).add(V(0,0,.002)),f.fold,1,8)
        strip(d,(u,v)=>cut(.029+.034*v-.011*sin(u*PI),s*(.481+u*.47),.011-.009*v**4),id===2?linen:f.lining,5,8)
        pearl(d,cut(.039,s*.706,.012),.0094)
      }
      // Small curved belt keepers.
      for(const a of [1.59,2.341,3.84,4.79]){
        strip(d,(u,v)=>cut(h+(v-.5)*.086-.018*sin(a),a+(u-.5)*.136,
          -.004+.016*(1-(2*v-1)**4)),f.fold,10)
      }
      if(id===2){
        for(const s of [-1,1]){
          const angle=s*.341
          for(let j=0;j<5;j++){
            strip(d,(u,v)=>{
              const a=(j+.69*(u-.5)*sin(PI*v))*TAU/5
              return cut(skirt+.078+.021*v*cos(a),angle+.092*v*sin(a),.004)
            },linen,5,2)
          }
          button(d,cut(skirt+.078,angle,.007),.0056,f.fold)
        }
        strip(d,(u,v)=>cut(skirt+.047+.009*cos(24*v*TAU)+u*.005,TAU*v,.003),linen,216,1)
      }
    }
  },bind)
  if(id>=3)activewear(g,f,id,hip,skirt,high,cut,bind)
  else islandTrade(g,f,id,hip,skirt,h,high,cut,bind)
  g.piece(neck,d=>{
    const start=d.count
    loft(d,[[-.069,.077,.067,-.006,.75],[-.048,.068,.061,-.004,.83],
      [-.033,.061,.056,-.004,.92],[-.018,.056,.052,-.004,.92],
      [-.004,.054,.051,-.005,.91],[.007,.053,.051,-.006,.844],
      [.022,.054,.053,-.005,.747],[.035,.055,.053,-.004,.706],
      [.054,.052,.051,-.003,.732],[.077,.041,.046,0,.71]],f.skin,24,0,(p,a)=>{
        p.z+=.002*smooth(-.036,.004,p.y)*cos(a*2)
        p.x*=1+.21*(k-1)
      })
    warmth(d,start,(_x,y,z)=>.194+.667*smooth(-.016,.029,y)*smooth(-.03,.048,z))
  },(_x,y)=>[chest,neck,smooth(-.044,.022,y)])
  return {panels,cut,bind,high,h,breathe}
}


// Workwear made from the island's own materials. Coiled reed on the
// lighthouse coat, a pattern of overlapping leaves on the collector.
function islandTrade(g:Tailor,f:Fit,id:number,hip:Joint,skirt:number,h:number,high:number,
  cut:(y:number,a:number,out?:number)=>T.Vector3,bind:Influence){
  const straw=0xe1aa5e, thread=0xffdd93
  g.piece(hip,d=>{
    if(id===1){
      // An irregular rope with a lighter spiral carries the belt gear.
      for(const s of [-1,1]){
        strip(d,(u,v)=>{
          const a=v*TAU
          const y=h-.018*sin(a)+.003*sin(a*17)+s*.017+.012*(u-.5)
          return cut(y,a,.014+.002*cos(a*17))
        },straw,90,2)
      }
      for(let j=0;j<32;j++){
        const a=(j+.5)*TAU/32
        strip(d,(u,v)=>cut(h-.018*sin(a)+.012*(v+.915)+.002*sin(a*17),
          a+.051*v+.016*u,.017),thread,2,1)
      }
      const gear=cut(h-.008,.532,.027)
      knot(d,gear,.043,straw,.4)
      for(const s of [-1,1]){
        const p=gear.clone().add(V(s*.032,-.102-.026*s,.023))
        braid(d,[gear,gear.clone().add(V(s*.014,-.031,.009)),p],.004,straw,6)
        d.egg(p,[.013,.025,.011],brass,9,5)
        for(const y of [-.006,.005])button(d,p.clone().add(V(0,y,.009)),.0035,leather)
      }
      for(const s of [-1,1]){
        const patch=(u:number,v:number)=>
          cut(skirt+.046+.151*v,s*(.543+.622*u),.006+.011*sin(PI*u)*sin(PI*v))
        strip(d,patch,f.fold,9,8)
        for(const [a,b] of [[0,0],[1,0],[0,1],[1,1]]){
          strip(d,(u,v)=>{
            const q=a===1?1-.055*u:.055*u
            return (b?patch(q,v):patch(v,q)).add(V(.001*s,0,.002))
          },straw,10,1)
        }
        for(let i=0;i<3;i++){
          for(const slope of [-1,1]){
            strip(d,(u,v)=>patch(.213+i*.284+.199*(v-.5)*slope+.039*u,
              .262+.279*v).add(V(s*.002,0,.002)),thread,4,1)
          }
        }
      }
      // Reed signal case and braided shoulder sling.
      const sling=(u:number,v:number)=>cut(high-.164+.126*v,.705-.053*v+.081*u,.017)
      strip(d,sling,straw,13)
      for(let i=0;i<7;i++){
        strip(d,(u,v)=>sling(v,(i+1+.267*u+.387*v)/8).add(V(.001,0,.001)),thread,3,1)
      }
      const caseAt=(u:number,v:number)=>cut(high-.249+.107*v,.556+.443*u,
        .007+.027*sin(u*PI)**.44)
      strip(d,caseAt,0xb4733d,9,8)
      for(let i=0;i<5;i++){
        strip(d,(u,v)=>caseAt(.062+.189*i+.067*u,v).add(V(.002,0,.002)),straw,9,1)
      }
      strip(d,(u,v)=>caseAt(u,.568+.43*v).add(V(.006,0,.003)),straw,4,8)
      pearl(d,caseAt(.547,.697).add(V(.008,0,.007)),.009)
    }else{
      const edge=col(f.scarf).lerp(col(thread),.586)
      for(let row=0;row<2;row++)for(let j=0;j<8;j++){
        const centre=.687+j*(TAU-1.374)/7
        const droop=.021*cos(centre*2)+.011*sin(centre*3)
        const leaf=(u:number,v:number,over=0)=>{
          const y=mix(row?h-.011:.036,(row?-.026:skirt+.031)+droop,v)
          const arc=(u-.5)*.936*sqrt(1-v)*(.74+.65*sin(PI*v))
          const a=centre+arc+sin(centre)*(.225*v-.159*row)
          const lift=.011+row*.011+.017*sin(PI*u)*sin(PI*v)+over
          return cut(y,a,lift)
        }
        strip(d,(u,v)=>leaf(u,v),tint(f.scarf,.764+.183*row+.153*(j%3)),9,6)
        strip(d,(u,v)=>leaf(.481+.037*u,v,.002),edge,9,1)
        for(const s of [-1,1])for(const w of [.164,.436]){
          strip(d,(u,v)=>leaf(.49+.027*u+s*.392*v,w+.258*v,.002),edge,4,1)
        }
      }
      // Frog closures fasten round a small, polished horn.
      for(const y of [skirt+.088,.042,h+.088,h+.174]){
        const p=cut(y,0,.01)
        for(const s of [-1,1]){
          d.stroke([p,cut(y+.012,.152*s,.009),cut(y,.233*s,.004),
            cut(y-.01,.135*s,.008),p],.0038,straw,4,7)
        }
        d.egg(p,[.014,.01,.009],brass,8,4)
      }
    }
  },bind)
}

type Outfit=ReturnType<typeof dress>
function finery(g:Tailor,f:Fit,id:number,hip:Joint,chest:Joint,neck:Joint,coat:Outfit){
  const {cut,bind,high,h}=coat
  if(coat.drape)return coat.drape
  if(id>=3)return ()=>{}
  const fringe:{pin:Joint,end:Joint}[]=[]
  g.piece(neck,d=>{
    if(id===1){
      loft(d,[[-.073,.108,.083,0,.85],[-.051,.095,.083],
        [-.018,.102,.084],[-.004,.098,.082,0,1.12],[-.002,.069,.067],
        [-.034,.057,.055,0,.71]],f.scarf,24,.021,(p,a,j)=>{p.y-=.03*cos(a)*(1-j/6)})
      // A brick-red neckerchief, tucked behind the jacket at the throat.
      loft(d,[[-.068,.128,.102],[-.04,.143,.134],[-.029,.128,.128,0,.72],
        [-.021,.144,.124],[-.006,.129,.11],[.003,.095,.082],[.003,.071,.066]],
        0xa84529,34,.025,(p,a,j)=>{
          p.y+=.017*sin(a+j*.57)-.021*cos(a)
          if(j>4)p.y-=.007
        })
    }else{
      loft(d,[[-.108,.151,.141],[-.092,.147,.137],[-.046,.114,.119],[-.021,.082,.077],
        [-.008,.064,.064],[-.018,.055,.054]],linen,30,.036,(p,a,j)=>{
          p.y+=max(0,.72-j*.26)*(.014*cos(7*a)+.022*cos(a))
          p.z+=.02*(1-j/6)*cos(a)
        })
      for(const s of [-1,1]){
        lance(d,[0,-.076,.145],[.089*s,-.069,.11],.032,[.004*s,.038,.025],[0,.1,1],f.scarf,0x649467)
        lance(d,[0,-.071,.144],[s*.055,-.164,.148],.024,[.016*s,0,.024],[0,.14,1],f.scarf,0x649467)
      }
      button(d,[0,-.081,.156],.019,brass)
    }
  },(_x,y)=>[chest,neck,smooth(-.05,.02,y)*.25])
  if(id===1){
    for(let j=0;j<2;j++){
      const pin=g.joint('Streaming end '+j,neck.rest.clone().add(V(.092,-.04,-.094)))
      const end=g.joint('Scarf tip '+j,pin.rest.clone().add(V(.061,-.088,-.161+j*.031)))
      fringe.push({pin,end})
      g.piece(pin,d=>{
        const path=(u:number,v:number)=>{
          const bend=.045*sin(v*5.4+j)*v
          return V(.067*v+.11*v*v+(u-.5)*(.082-.015*j),
            -.067*v-.18*v*v+.04*j*v+.013*cos(u*TAU)*v+.031*sin(v*PI*1.4),
            -.32*v+.061*v*j+bend+.036*(u-.5)*sin(v*6))
        }
        const fabric=0xa84529
        for(const [start,end,tone] of [[0,.804,fabric],[.804,.84,0xd27042],[.84,.891,fabric],[.891,.934,linen],[.934,1,fabric]]){
          strip(d,(u,v)=>path(u,mix(start,end,v)).multiplyScalar(.716),tone,start===0?17:2,6)
        }
      },(_x,_y,z)=>z>-.132?[chest,pin,smooth(.009,.132,-z)]:[pin,end,smooth(.132,.244,-z)])
    }
  }
  const clothEnd=g.count
  let bag:Joint|undefined
  if(id===2){
    // Crossing shoulder strap runs under the collar on both sides.
    g.piece(hip,d=>{
      for(const back of [false,true]){
        const path=(u:number,v:number)=>{
          const a=-.864+2.279*v+(u-.5)*.202
          const y=mix(high-.039,.081,v)
          return cut(y,back?PI-a:a,.007+.01*(1-smooth(h,h+.089,y))-.031*(1-smooth(.063,.161,v)))
        }
        strip(d,path,leather,26,4)
        strip(d,(u,v)=>path(.21+.063*u,v).add(V(0,0,back?-.002:.002)),0xe19d58,26,1)
        if(!back)d.ring(path(.5,.51),[.31,0,1],.021,.004,brass,14,5)
      }
    },bind)
    bag=g.joint('Herbarium',hip.rest.clone().add(V(.219*f.scale,.043,-.122*f.scale)))
    g.piece(bag,d=>{
      loft(d,[[-.124,.004,.003],[-.113,.057,.107],[-.094,.073,.139],
        [.04,.079,.143],[.089,.064,.134],[.091,.042,.129,0,.64],[.083,.036,.117,0,.31],
        [.036,.023,.01,0,.24]],0x2a6555,20,.019)
      const flap=(u:number,v:number)=>V(.034+.06*sin(v*2.04)-.021*(u-.5)**2,
        .107-.145*v+.062*(u-.5)**2,(u-.5)*.251)
      strip(d,flap,0x518467,7,8)
      strip(d,(u,v)=>flap(v,.919+.079*u).add(V(.002,0,0)),0xe0ac59,12,1)
      for(let i=0;i<18;i++){
        strip(d,(u,v)=>flap((i+.64*v)/18,.842+.028*u).add(V(.002,0,0)),linen,1,1)
      }
      d.beam([.089,.051,0],[.092,-.082,0],.022,.008,leather,[1,0,0])
      d.ring([.097,-.03,0],[1,0,0],.016,.0041,brass,14,5)
      for(let j=0;j<6;j++){
        lance(d,[.006,.063,-.053],[.027+.043*sin(j),.169+.042*sin(2*j),-.143+.073*cos(j)],.024,
          [.011,.024,0],[1,.38,.16],0x42815e,j%2?0xb4c660:0x71b466)
      }
      d.stroke([[0,.06,.046],[.014,.151,.064]],.036,linen,12,3)
      d.ring([.014,.152,.064],[.13,1,.18],.021,.004,0xd99952,13,4)
    })
  }
  const tick=(t:number,walk:number,sway:number,bend:number)=>{
    fringe.forEach(({pin,end},j)=>{
      const ripple=.176*sin(t*3.6+j*1.4)+.08*cos(t*5+j)
      const gravity=chest.quaternion.clone().slerp(hip.quaternion,.614*bend)
      pin.put(chest.carry(pin),rotate(.078+walk*.287+ripple*.6,-.29+j*.59+ripple,-.24+.3*sin(t*2.45+j)).premultiply(gravity))
      const wake=sin(3.6*t+j*1.4-1.03)+.42*cos(6.1*t+j)
      end.put(pin.carry(end),rotate(-.142+.183*wake,.133*wake,.151*sin(t*4+j)).premultiply(pin.quaternion))
    })
    if(bag)bag.put(hip.carry(bag),rotate(.125*walk*sway+.04*cos(t*1.63),.16,-.19).premultiply(hip.quaternion))
  }
  return Object.assign(tick,{clothEnd})
}


function implementsOfWork(g:Tailor,id:number){
  if(id===0)return
  const prop=g.joint(id===2?'Field journal':'Bearing dial',V())
  const stylus=id===2?g.joint('Reed pen',V()):undefined
  if(id===1){
    g.piece(prop,d=>{
      loft(d,[[-.021,.005,.005],[-.017,.061,.061],[-.011,.071,.071],[.009,.071,.071],
        [.019,.066,.066],[.019,.057,.057],[.011,.053,.053],[.009,.001,.001]],brass,22)
      d.ring([0,.011,0],[0,1,0],.058,.005,leather,20,5)
      d.egg([0,.012,0],[.054,.004,.054],0xffe0ac,18,5)
      for(let i=0;i<4;i++){
        const a=TAU*.25*i
        lance(d,[0,.017,0],[.05*sin(a),.018,.05*cos(a)],.01,[0,.004,0],[0,1,0],0x322e47,i===0?0xe04e23:0x244775,3)
      }
      d.ring([0,.003,.079],[0,1,0],.013,.004,brass,12,4)
    })
  }else if(stylus){
    g.piece(prop,d=>{
      for(const s of [-1,1]){
        d.beam([.006*s,-.009,0],[.134*s,-.009,0],.192,.012,leather,[0,1,0],.04)
        d.beam([.004*s,.003,0],[.128*s,.003,0],.178,.017,0xd5a066,[0,1,0],.02)
        strip(d,(u,v)=>V(s*(.001+.126*u),.011+.007*sin(PI*u),.176*(v-.5)),linen,8,8)
        for(let j=0;j<6;j++){
          if(s>0 && j>1)continue
          braid(d,[[s*.014,.016,.069-j*.019],[s*.058,.019,.069-j*.019],[s*(.103+.014*cos(j)),.015,.069-j*.019]],.0015,0x845039,4)
        }
      }
      d.stroke([[0,-.002,-.097],[0,-.002,.097]],.012,leather,8,2)
      braid(d,[[.026,.019,-.074],[.046,.021,-.028],[.103,.018,.027]],.002,0x457353)
      for(let i=0;i<5;i++){
        const x=.047+i*.01,y=-.044+.014*i,s=i%2?1:-1
        lance(d,[x,.022,y],[x+s*.03,.022,y+.024],.009,[0,.004,0],[0,1,0],0x276258,0x819644,5)
      }
    })
    g.piece(stylus,d=>{
      d.stroke([[0,0,0],[0,.018,0],[0,.168,0]],[.0006,.004,.0058,.0055],0x743721,7,6)
      band(d,.117,.007,.014,brass,.007,8)
      lance(d,[0,.146,0],[.025,.223,-.014],.018,[0,.018,.008],[0,0,1],0x286464,0x64b59c)
    })
  }
  return {prop,stylus}
}

// Build a corrective shape in the crouched pose, then undo each vertex's
// weighted joint transform. At runtime a single morph weight restores the
// lap of the apron above the knees. This also carries its piping, stitching,
// pocket and sash tips together, without moving contacts or the reed tools.
function fitKneelingApron(mesh:T.SkinnedMesh,hip:Joint,start:number,end:number) {
  const geo=mesh.geometry
  const {position,normal,skinIndex,skinWeight}=geo.attributes
  const delta=new Float32Array(position.count*3)
  const rest=V(), target=V()
  const blend=new T.Matrix4()
  const spine=mesh.skeleton.bones.find(b=>b.name==='Spine') as Joint
  const unit=(spine.rest.y-hip.rest.y)/.165
  const broad=smooth(1,1.132,unit)
  const bind=mesh.skeleton.bones.map((bone,i)=>{
    bone.updateMatrix()
    return bone.matrix.clone().multiply(mesh.skeleton.boneInverses[i])
  })
  for(let i=start;i<end;i++) {
    rest.fromBufferAttribute(position,i)
    const x=rest.x/unit,y=(rest.y-hip.rest.y)/unit,z=rest.z/unit
    const reach=smooth(-.071,.046,z)*(1-smooth(.069,.133,y))
    if(reach<.001)continue
    // Roll the warp from the waist over the raised knee. Preserve the
    // thickness of every pocket, roll and tie along the changing normal.
    const side=smooth(-.142,.143,x)
    const across=1-smooth(-.134,.147,y)
    const u=.118-y,h=z-.15+.063*smooth(.071,.218,abs(x))
    const swing=(.301+.092*(1-side)*broad)*across+.056*smooth(.062,.167,x)*smooth(.152,-.034,y)
    target.set(x*(1+swing),
      .048+.012*broad*smooth(.074,.164,x)-(.437-.332*side)*u+h*(.307+.353*side),
      .163+(.47-.148*side)*u+h*(.79-.192*side))
      .multiplyScalar(unit).add(hip.position)
    blend.elements.fill(0)
    for(let j=0;j<4;j++){
      const w=skinWeight.getComponent(i,j)
      if(!w)continue
      const m=bind[skinIndex.getComponent(i,j)].elements
      for(let k=0;k<16;k++)blend.elements[k]+=w*m[k]
    }
    if(abs(blend.determinant())<.12) continue
    target.applyMatrix4(blend.invert()).sub(rest).multiplyScalar(reach)
    target.toArray(delta,i*3)
  }
  // Relative normals keep the rolled hem from taking on the lighting of
  // an upright skirt when it turns over the bent thigh.
  const folded=position.clone()
  for(let i=3*start;i<3*end;i++) folded.array[i]+=delta[i]
  const surface=new T.BufferGeometry()
  surface.setIndex(geo.index)
  surface.setAttribute('position',folded)
  fitNormals(surface)
  const bent=surface.attributes.normal
  for(let i=0;i<bent.array.length;i++) bent.array[i]-=normal.array[i]
  geo.morphTargetsRelative=true
  geo.morphAttributes.position=[new T.BufferAttribute(delta,3)]
  geo.morphAttributes.normal=[bent]
  mesh.updateMorphTargets()
}

/** id selects the character's gestures and occupation. A recipe can fit any
 * of the six cuts to any skeleton. Scale the outer frame for height/width. */
export function person(parent:T.Object3D,id:number,look?:Look,weather?:FabricSite,
  stage?:{body?:Pattern,collect?:(p:Pattern)=>void,outerwear?:Outerwear}){
  const role=cast[id]?id:0
  const body=look?.body??role, style=look?.outfit??role
  const canSteer=id===0
  const f=fit(body,style,look), k=f.scale
  const group=new T.Group(),head=new T.Group()
  group.name=cast[id]?.name??'Visitor'
  id=role
  head.name='Portrait socket'
  // Only the four immutable field outfits are staged. Joint and motion
  // callbacks are always live. The fitting studio owns its own topology.
  const ready=style>=6&&style<=9?stage?.body:undefined
  const g=new Tailor(ready),hip=g.joint('Pelvis',V(0,f.hip,0))
  g.outerwear=stage?.outerwear
  const chest=g.joint('Spine',V(0,f.hip+.165*k,0))
  const neck=g.joint('Neck',V(0,f.head,0))
  // A portrait mounted directly on this socket can follow the wearer's
  // shoulders. A separate fitting-room socket receives the same frame in tick.
  Object.assign(head,{shoulderFrame:chest.quaternion})
  if(style===5)g.source=new Cage()
  const legs=[-1,1].map(s=>leg(g,f,style,s,hip))
  const legEnd=g.count
  const arms=[-1,1].map(s=>arm(g,f,style,s,chest))
  const acting=armPerformance(style)
  const clothStart=ready?.clothStart??g.count
  const coat=dress(g,f,style,hip,chest,neck,legs,arms)
  const drape=finery(g,f,style,hip,chest,neck,coat)
  const garmentIndices=ready?.garmentIndices??g.indexCount
  const kit=style<5?implementsOfWork(g,id):undefined
  g.stock('metal')
  if(ready&&(ready.slots.length!==g.joints.length||g.joints.some((j,i)=>ready.slots[i]!==j.name)))
    return person(parent,id,look,weather,{outerwear:g.outerwear})
  const mesh=g.finish(group)
  if(!ready)g.outerwear?.finish(mesh,legEnd)
  let seatSurface:ReturnType<typeof limbSurface>|undefined
  const seated=g.source?{heights:[NaN,NaN],contact:(knee:Joint)=>foldedContact(mesh,knee,seatSurface)}:undefined
  if(g.source)mesh.material.userData.training={skin:col(f.skin),broad:+(body===1)}
  let preview:ReturnType<typeof bodySculpt>|undefined
  let bends:ReturnType<typeof limbSurface>|undefined
  function refit(next:Look){
    if(!look)return
    bends?.reset()
    preview??=bodySculpt(mesh,f,arms,g.joints,g.source)
    preview(next)
    seated?.heights.fill(NaN)
  }
  if(ready){
    Object.assign(f,ready.fit)
    g.joints.forEach((j,i)=>{
      j.rest.fromArray(ready.rest[i])
      mesh.skeleton.boneInverses[i].makeTranslation(-j.rest.x,-j.rest.y,-j.rest.z)
    })
    mesh.skeleton.update()
  }else if(look&&(g.source||style>=6||look.width!==1||bodyShapes.some(key=>look[key]))){
    refit(look)
    // Per-drag coefficients are disposable. Retain them only in a live editor
    // whose dimensions will change again before that preview is released.
    if(g.source){
      mesh.geometry.computeVertexNormals()
      if(g.seam)sew(mesh.geometry,g.seam)
    }
  }
  stage?.collect?.({clothStart,garmentIndices,fit:f,geometry:mesh.geometry,
    rest:g.joints.map(j=>j.rest.toArray()),slots:g.joints.map(j=>j.name)})
  const fabric=weather&&fabricMotion(mesh,clothStart,style,f,hip,chest,coat.panels,parent,weather)
  group.add(head)
  parent.add(group)
  const guideWrist=freeWrist()
  let expression=0,helm=0
  function pattern(horizontal=false){
    for(const j of g.joints){
      j.position.copy(j.rest)
      j.quaternion.identity()
      j.scale.setScalar(1)
    }
    head.position.copy(neck.rest)
    head.quaternion.identity()
    for(const {s,shoulder,elbow,wrist,fingers,deform} of arms){
      // Leave room to inspect the hem when a wider body has short arms.
      const room=(style===6?.453:style===7?.27:0)*max(0,f.build??0)
      const a=s*(horizontal?PI/2:(style===7?.404:style===5?.704:.514)+room)
      shoulder.quaternion.setFromAxisAngle(V(0,0,1),a)
      elbow.put(shoulder.carry(elbow),shoulder.quaternion)
      wrist.put(elbow.carry(wrist),elbow.quaternion)
      if(horizontal){
        wrist.quaternion.copy(palm(s,V(s,0,0),V(0,-1,0)))
        fingers(0,.21,0,0,1)
      }else{
        if(style===5)wrist.quaternion.multiply(rotate(.034,s*.863,-s*.098))
        fingers(style===5?.139:.046,style===5?.548:.1,0,0,style===5?1:0)
      }
      deform()
    }
    for(const {s,foot,thigh,knee} of legs){
      // A little air between the soles lets the inner seam be checked.
      const a=horizontal?0:s*(style===7?.046:style===5?.015:.064)
      thigh.quaternion.setFromAxisAngle(V(0,0,1),a)
      knee.put(thigh.carry(knee),thigh.quaternion)
      foot.position.copy(knee.carry(foot))
      foot.position.y=foot.rest.y
    }
    if(mesh.morphTargetInfluences)mesh.morphTargetInfluences.fill(0)
    mesh.geometry.setDrawRange(0,mesh.geometry.userData.unified?Infinity:garmentIndices)
  }
  function tick(t:number,dt:number,p:PersonPose) {
    p.transition?.frame(dt)
    solve(t,dt,p)
    coat.settle?.()
    if(p.headGesture){
      head.quaternion.multiply(p.headGesture)
      neck.put(head.position,head.quaternion)
    }
    coat.bendKnees?.()
    fabric?.(t,dt,p)
    bends?.update(p.limbMode!=='legacy',p.surfaceDetail)
  }
  function solve(t:number,dt:number,p:PersonPose) {
    const perform=acting.frame(p)&&style>=5
    if(p.tPose||(p.fit??0)>.5){pattern(p.tPose);return}
    if(g.source&&p.study){
      mesh.geometry.setDrawRange(0,Infinity)
      if(seated&&p.study===2){
        const surface=p.limbMode==='legacy'?undefined:bends
        if(surface!==seatSurface){
          seated.heights.fill(NaN)
          seatSurface=surface
        }
        if(!seatSurface)bends?.reset()
      }
      const pose={f,hip,chest,neck,head,legs,arms,seated,panels:coat.panels,breathe:coat.breathe,reach,palm}
      if(p.study===3)return balance(pose,t)
      modelPose(pose,t,p.study===2,p.study===4)
      return
    }
    mesh.geometry.setDrawRange(0,Infinity)
    // The shoulder takes the weight before the wrist turns. A short
    // follow-through softens the pilot's quick transitions in and out.
    const wish=canSteer?clamp(p.helm??0):0
    if(helm<.0001&&wish<.0001)helm=0
    else helm=dt>0&&p.helm!==undefined?mix(helm,wish,1-Math.exp(-11*dt)):wish
    const stepWeight=p.supportWalk??walkWeight(p.speed),walk=p.armWalk??stepWeight,wave=p.wave*(1-helm)
    const load=p.work*(1-helm)*(1-stepWeight)*(1-wave)
    const work=(p.armWork??p.work)*(1-helm)*(1-walk)*(1-wave)
    expression=mix(expression,p.speaking,dt>0?1-Math.exp(-dt*7):1)
    const talk=expression*(1-wave)*(1-load)
    const time=t+id*2.81, rhythm=id===1?1.692:id===2?2.37:2.13
    const breath=sin(time*rhythm)+.22*sin(time*4.13)
    const step=TAU*p.stride/f.cycle
    const weight=sin(step-.13), counter=cos(step-.114)
    const bend=load*(style===5?.431:id===0&&style<6?1:0)
    if(!mesh.geometry.userData.unified&&mesh.morphTargetInfluences)mesh.morphTargetInfluences[0]=smooth(.28,.98,bend)
    const glance=clamp(p.yaw,-1.19,1.19)*(1-work)
    const tilt=clamp(-p.pitch,-.64,.692)*(1-work)
    // Near the end of a downward glance the jaw has to clear the
    // clavicle. Ease flexion as the skull turns towards the shoulder.
    const clearance=style===5?
      (body===2?.236:.288)*smooth(.24,.61,tilt)*smooth(body===2?.47:.19,1.15,abs(glance)):
      (style===6||style===7)?.404*smooth(.17,.60,tilt)*smooth(-.07,.952,abs(glance)):0
    const speech=speechTake(time,talk*(1-helm))
    const bounce=id===1?.011:id===2?.024:.018
    // The resident's supporting leg and counter-swing share heel phase,
    // but keep independent envelopes when a walker slows to a stop.
    const gaitMix=p.ground&&style>=5&&p.supportWalk!==undefined&&!p.performance&&!p.transition&&!p.legFK&&!p.motion?
      1-max(helm,p.beat?.run??0,p.beat?.dance??0,p.beat?.crouch??0):0
    const shift=walkBalance(step),supportMix=gaitMix*stepWeight,carryMix=gaitMix*walk
    const bob=.0036*breath*(1-.7*supportMix)+
      stepWeight*mix(bounce*sin(step*2-1.37)-.022,k*(.81*shift.rise-.006),gaitMix)
    const pilot=helm?sin(time*1.317)+.231*sin(2.706*time+.6):0
    const rest=restMotion(time,p,f,style,stepWeight,helm,talk)
    const walking=p.ground&&style>=5?walk*(1-helm)*(1-talk)*(1-work):0
    const gait=walkTake(p.stride/f.cycle,walking)
    const accent=motionBeats(t,p,f,style)
    const plant=(s:number)=>{
      const footRole=style===5&&body===1&&p.ground?1:id
      const q=footSample(footRole,s,p.speed,p.stride,style===5?bend:style<6?p.work*(1-helm):0,wave,body,gaitMix)
      accent?.step(q,s)
      if(style===5)plantBareFoot(q,f)
      const offset=s*(f.leg-cast[body].leg)
      q.x+=offset
      q.restX+=offset
      return q
    }
    const left=plant(-1),right=plant(1)
    p.plant?.(left,right)
    p.performance?.plant(left,right,f)
    left.x+=left.roll*sin(left.yaw);left.z+=left.roll*cos(left.yaw)
    right.x+=right.roll*sin(right.yaw);right.z+=right.roll*cos(right.yaw)
    const yL=p.ground?.(left.x,left.z,-1)??p.yL,yR=p.ground?.(right.x,right.z,1)??p.yR
    const side=mix(-(id===1?.036:.028)*weight,k*shift.side,gaitMix)
    hip.position.set(mix(.019*cos(time*.93),side,stepWeight)+.027*bend,
      f.hip-.009+.5*(yL+yR)+bob-.251*bend-.018*helm,mix(-.011,k*(.012+.24*shift.forward),supportMix)-.117*bend+.036*helm)
    hip.quaternion.copy(rotate(.044+.15*bend,mix(.112*counter,shift.hipYaw,gaitMix)*stepWeight+.096*bend+.053*helm,
      mix(.043*weight,shift.hipRoll,gaitMix)*stepWeight+.019*sin(time*.836)*(1-supportMix)))
    rest?.root(hip,yL,yR)
    const glanceCue=p.attention
    if(glanceCue){
      hip.position.x+=glanceCue.side*k
      hip.position.z+=glanceCue.forward*k
      hip.quaternion.premultiply(rotate(0,glanceCue.pelvisYaw))
    }
    accent?.root(hip,yL,yR)
    p.performance?.root(hip,f,yL,yR)
    p.farewell?.root(hip,k)
    p.transition?.transform('root',hip)
    // Both legs constrain the same pelvis. In a standing pose, approach
    // the lower of their two reach ceilings once. Applying a full walking
    // cushion per foot on level ground leaves both knees half bent.
    const rootY=hip.position.y
    let support=Infinity
    for(const {s,foot,thigh} of legs){
      const q=s<0?left:right
      foot.position.set(q.x,(s<0?yL:yR)+q.lift,q.z)
      foot.quaternion.copy(rotate(q.pitch,q.yaw))
      p.transition?.foot(foot,f,s<0?yL:yR,q.pitch,q.yaw,style===5)
      const base=hip.carry(thigh)
      const legLength=thigh.rest.y-foot.rest.y-.002
      const dx=foot.position.x-base.x,dz=foot.position.z-base.z
      const allowed=foot.position.y+sqrt(max(0,legLength*legLength-dx*dx-dz*dz))
      const clearance=allowed-base.y
      support=min(support,hip.position.y+clearance)
      hip.position.y+=min(0,clearance)-.01*max(0,1-abs(clearance)/.04)**2
    }
    if(supportMix){
      const walkingY=min(rootY,support)-.0055*k*max(0,1-abs(support-rootY)/(.022*k))**2
      hip.position.y=mix(hip.position.y,walkingY,supportMix)
    }
    if(rest){
      const rise=rootY+.011*k
      const standing=min(support,rise)-.0012*k*max(0,1-abs(support-rise)/(.0048*k))**2
      hip.position.y=mix(hip.position.y,standing,rest.quiet)
    }
    p.performance?.settle(hip,rootY,support)
    p.transition?.support(hip,rootY,support)
    legs.forEach(({s,thigh,knee,foot},i)=>{
      const pole=p.performance?.pole(s)??V(s*(.138+.271*bend),.014,1)
      if(p.legFK)p.legFK(s,thigh,knee,foot)
      else reach(thigh,knee,foot,hip.carry(thigh),foot.position,p.transition?.pole(s,pole)??pole)
      const panel=coat.panels[i]
      panel.put(hip.carry(panel),hip.quaternion.clone().slerp(thigh.quaternion,.821+.165*bend))
    })
    if(style===8)chapterMotion(hip,time)
    const sway=(1-(rest?.recorded??0))*(1-.8*carryMix)
    const stoop=(id===1&&style<5?.097:.016)+.066*walk-.013*breath*sway+(speech?.lean??0)
    const observe=work*smooth(.58,1,cos(time*(id===1?.976:1.303)+.39))
    const lean=stoop+work*(style===5?.405:style>=6?.098:[.93,.165,.134][id])-.032*wave-.043*observe+.11*helm
    const torsoTurn=.236*glance+mix(-.129*counter,shift.chestYaw,gaitMix)*walk+.044*sway*sin(time*.95)+.075*wave+(speech?.turn??0)
      +helm*(-.101+.051*pilot)
    chest.put(hip.carry(chest),rotate(lean,torsoTurn,.014*sway*sin(time*1.41)+.045*wave+.116*bend+mix(-.031*weight,shift.chestRoll,gaitMix)*walk))
    rest?.torso(chest)
    if(glanceCue)chest.quaternion.premultiply(rotate(glanceCue.chestPitch,glanceCue.chestYaw,glanceCue.chestRoll))
    if(p.stretch)chest.quaternion.multiply(rotate(-.058*p.stretch.rise))
    accent?.torso(chest)
    p.motion?.torso(chest)
    p.farewell?.bend(chest,2)
    p.transition?.turn('chest',chest.quaternion)
    // Rin compares a sketch with a nearby leaf. Isao checks the horizon
    // between readings. Nao follows the flower cupped in her left hand.
    const nod=tilt*(1-clearance)+work*(style===5?.494:style>=6?.186:[1.017,.728,.664][id])+.012*sin(time*2.46)+(speech?.nod??0)+
      .052*sin(time*4.1)*wave-observe*[.097,.517,.373][id]+.031*helm
    const turn=glance+work*([-.278,.12,.045][id]+.068*cos(time*2.2))+
      .031*sin(time*1.32)+observe*[-.098,.221,-.317][id]+.038*helm*pilot+shift.headYaw*carryMix
    head.position.copy(chest.carry(neck))
    head.quaternion.copy(rotate(nod,turn,-.036*sin(time*.96)*(1-.8*carryMix)+.102*wave+.045*p.smile+
      mix(-.03*weight,shift.headRoll,gaitMix)*walk+(speech?.roll??0)))
    if(p.temple)head.quaternion.multiply(rotate(0,0,p.temple.roll))
    if(p.stretch)head.quaternion.multiply(rotate(-.142*p.stretch.rise))
    accent?.look(head)
    p.motion?.look(head)
    p.farewell?.bend(head,3)
    if(glanceCue)head.quaternion.premultiply(rotate(glanceCue.pitch,glanceCue.yaw,glanceCue.roll))
    p.transition?.turn('head',head.quaternion)
    // The lower cervical vertebrae follow only part of the skull turn.
    // Share the tilt with the back before rolling the jaw over the collar.
    neck.put(head.position,style===5&&body!==2?
      chest.quaternion.clone().slerp(head.quaternion,body===1?.731:.676):head.quaternion)
    coat.breathe(time,breath,talk)
    drape(time,walk,weight,bend)
    const prop=kit?.prop, pen=kit?.stylus
    if(prop){
      const resting=id===2?V(.091,-.035,.235):V(.217,-.105,.209)
      const reading=id===2?V(.015,-.002,.31):V(.035,.013,.26)
      const loc=resting.lerp(reading,work)
      loc.y+=.008*breath+.024*walk*weight+.034*talk+.014*sin(time*2.1)
      const bearing=id===1?.212*work*sin(time*1.731):0
      prop.put(chest.at(loc),rotate(-.26-.17*work-.037*breath,
        torsoTurn+.168*work+bearing,.073*cos(time*.98)))
      if(pen){
        const write=smooth(.14,.74,work)
        const tip=V(-.06+.032*sin(time*2.6),.019+.007*abs(sin(time*12))+.062*observe,
          -.011+.016*cos(time*3.44))
        const stowed=V(.125,.015,-.084)
        pen.put(prop.at(stowed.lerp(tip,write)),rotate(mix(PI/2,.18,write),0,.49*write).premultiply(prop.quaternion))
      }
    }


    const reply=p.motion?undefined:p.reply
    const actingHands=p.reply||p.motion||p.stretch||prop||helm||p.transition?undefined:p.intent
    const workEnvelope=work
    const waveEnvelope=actingHands&&!actingHands.guided&&actingHands.action==='wave'?
      max(wave,actingHands.weights.wave):wave
    const amplitude=id===1?.73:id===2?1.094:1
    const salute=wave>0&&!reply?sin(time*(id===1?5.4:id===2?8.32:7.13))+.133*cos(time*11):0
    for(const arm of arms){
      const {s,shoulder,elbow,wrist}=arm
      const base=chest.carry(shoulder)
      const hand=actingHands?.hands
      const occupied=hand==='both'||hand===(s<0?'right':'left')
      const work=occupied?0:workEnvelope
      const raised=!occupied&&s===(hand==='right'?1:-1)?waveEnvelope:0
      const calling=raised>0&&style>=5&&!prop&&!p.motion&&!p.reply&&!p.stretch
      base.y+=.018*raised+.0055*breath
      const swing=s*counter*walk
      const target=V(s*(f.chest+.094*k)+hip.position.x,
        base.y-f.arm*(.94-.076*abs(swing))+.015*cos(time*1.41+s),
        base.z+.068+(id===1?.149:.198)*swing+.013*sin(time*1.57+s))
      if(style===5){
        // Keep the side-view motion capture in the sagittal plane.
        // Follow the fitted shoulder, clearing the actual hip in swing.
        const tissue=.014*max(0,f.build??0)+.017*max(0,f.fullness??0)+.008*max(0,f.muscle??0)
        const hipEdge=f.leg+k*((body===1?.114:.126)+tissue)
        const follow=max(s*(base.x-hip.position.x)+.022*k,hipEdge)
        const border=max(s*(target.x-hip.position.x),f.leg*2.37+.052*k)
        target.x=hip.position.x+s*mix(border,follow,walking)
      }else if(style===8||style===9){
        const border=(f.leg*2+.144*k+.021*k*walk)*(1+.036*sin(time*1.28+s))
        target.x=hip.position.x+s*max(s*(target.x-hip.position.x),border)
      }
      if(s===-1&&style===0)target.x-=.043*max(0,-swing)
      if(s===1&&style===2)target.x+=.046*max(0,-swing)
      const pole=V(s*.56,-.21,-1)
      let curl=.238+.083*sin(time*1.65+s),fan=.086,point=0,pinch=0
      let orient:T.Quaternion|undefined,aim=0,wristSweep=0
      if(prop && s>0){
        // The palm supports the book or compass from underneath throughout
        // the transition between walking, reading and looking up at a visitor.
        target.copy(prop.at(id===2?V(.143,-.039,-.065):V(.082,-.047,-.046)))
        orient=palm(s,V(-.807,id===2?.045:.089,.67),V(0,1,0)).premultiply(prop.quaternion)
        pole.set(.93,-.848,-.599)
        aim=1;curl=id===2?.069:.136;pinch=.118
      }else{
        orient=palm(s,V(-s*.35,.233+.32*sin(time*4.2),1),V(-s*.52,.94,.057))
        if(s<0&&speech&&!occupied){
          speech.guide(base,target,pole,f.arm)
          const {weight:w,lift,open}=speech
          orient.slerp(palm(s,V(.46,.08+.68*lift,1),V(.84,.57+.36*open,-.14)),w)
          aim=w
          curl=mix(curl,.331-.219*open,w)
          fan=mix(fan,.128+.419*open,w)
          pinch=.187*(1-open)*w
        }
        if(s>0&&!look){
          const propUp=(1-walk)*(1-talk)
          target.lerp(chest.at(V(.194,-.039,.047)),.94*propUp)
          pole.lerp(V(1,-.338,-.62),propUp)
          orient.slerp(palm(s,V(.069,-.536,.813),V(-1,.03,0)),propUp)
          aim=max(aim,.966*propUp)
          curl=mix(curl,.118,propUp)
        }
        if(work>0){
          if(id===0){
            if(s<0){
              target.lerp(V(-.13+.051*sin(time*2.1),.353+.037*sin(time*3.11),.587+.055*cos(time*2.38)),work)
              orient.slerp(palm(s,V(.346,-.9,.3),V(.66,.05,-.55)),work)
              curl=mix(curl,.36+.24*sin(time*3.5),work)
              pinch=work
            }else{
              const support=V(.056,.136,.016).multiplyScalar(k*(style===5?1.075:style<3?1:.69))
              target.lerp(legs[1].knee.position.clone().add(support),work)
              orient.slerp(palm(s,V(-.296,-.431,1),V(-.19,-1,0)),work)
              curl=mix(curl,.186,work);fan=mix(fan,.24,work)
            }
          }else if(prop){
            if(pen){
              const q=palm(s,V(.6,-.25,.82),V(.548,-.613,-.35)).premultiply(prop.quaternion)
              const nib=pen.at(V(0,.058,0)).sub(V(.029,-.092,.025).applyQuaternion(q))
              target.lerp(nib,smooth(0,.74,work))
              orient.slerp(q,work)
              curl=mix(curl,.856,work);pinch=work;point=mix(point,.467,work)
            }else{
              target.lerp(prop.at(V(-.103,.086,-.07+.023*sin(time*2.42))),work)
              orient.slerp(palm(s,V(.71,-.378,.688),V(.22,-.98,.12)).premultiply(prop.quaternion),work)
              curl=mix(curl,.566,work);point=mix(point,1,work)
            }
            pole.lerp(V(-1,-.8,-.29),work)
          }
          aim=max(aim,work)
        }
        if(raised>0&&!reply&&!calling){
          target.lerp(V(-f.chest-.296+.074*salute*amplitude,
            base.y+.197*amplitude+.032*sin(time*3.9),.195+.04*cos(time*5.8)),raised)
          target.z+=.113*sin(PI*raised)
          pole.lerp(V(-.81,-1,-.36),raised)
          wristSweep=(.67*salute+.06)*amplitude
          const signal=p.motion&&style>=5&&!prop
          fan=mix(fan,signal?.398:.925,raised);curl=mix(curl,signal?.138:.074,raised);point*=1-raised
        }
      }
      if(helm){
        // She draws the thread with her left index finger. The open right
        // palm cups the motion from below, following a fraction later.
        const lead=s>0
        const follow=sin(time*1.317-.39)
        const lift=sin(1.921*time+.13)
        const flow=sin(2.4*time+(lead?.52:-.35))
        const guide=lead?
          V(.086+(style===5?.115-.019*Math.max(0,f.build??0):0)+.047*pilot,1.168+.034*lift+.009*flow,.55+.029*flow):
          V(-.143-(style===5?.024*Math.max(0,f.build??0):0)+.041*follow,.992+.024*flow-.013*lift,.369-.035*lift)
        target.lerp(guide,helm)
        // Clear the coat on the way out. The hand turns only after it
        // has moved beyond the elbow, leaving a rounded, untensed wrist.
        target.z+=.078*sin(helm*PI)
        target.x+=s*.031*sin(helm*PI)
        pole.lerp(lead?V(style===5?1.011:.561,-.974,-.32):V(-.709,-.89,-.411),helm)
        const tip=lead?V(-.298+.104*pilot,.079+.114*flow,1):V(.261+.121*follow,.237-.064*lift,1)
        const normal=lead?V(-.679+.145*lift,-.753,-.026):V(.504+.148*flow,.898,.113)
        const turn=smooth(.104,.947,helm)
        orient?.slerp(palm(s,tip,normal),turn)
        aim=mix(aim,1,turn)
        fan=mix(fan,lead?.579+.105*lift:.686+.094*flow,helm)
        curl=mix(curl,lead?.367+.073*flow:.243+.058*follow,helm)
        point=mix(point,lead?.848-.091*lift:.307+.114*flow,helm)
        pinch=mix(pinch,lead?.213+.131*flow:.153-.094*lift,helm)
      }
      if(style===5){
        // An unburdened model shows a two-handed reaching motion.
        // Let the hands pass outside the ribs before the elbows turn.
        target.x+=s*.094*k*sin(raised*PI)
        // A wide or long arm needs room to clear the biceps mid-wave.
        if(raised){
          const axis=target.clone().sub(base)
          const dist=axis.length()
          const margin=f.arm*(.509+.124*Math.max(f.build??0,0))
          if(dist>1e-6&&dist<margin)target.copy(base).addScaledVector(axis,margin/dist)
        }
        if(work){
          const reach=chest.at(V(s*(.266+.008*s),-.136+s*.041,.397-.041*s).multiplyScalar(k))
          target.lerp(reach,work)
          pole.lerp(V(s*1.14,-.337,-.49),work)
          orient?.slerp(palm(s,V(-.14*s,-.526,.896),V(-s*.631,-.752,-.421)),work)
        }
      }
      if(style===8||style===9){
        const slack=(1-raised)*(1-work)*(1-talk)*(1-helm)
        target.x+=s*.037*k*slack
        pole.x+=s*.296*slack
        if(work){
          const spread=V(s*(.247+.032*s),.007+.036*s,.385+.028*s).multiplyScalar(k)
          target.lerp(chest.at(spread),work)
          pole.lerp(V(s*.956,-.846,-.52),work)
        }
      }
      let grip=0
      if(style===6||style===7){
        const ctx:FieldPose={style,s,f,hip,chest,shoulder,elbow,wrist,base,target,pole,
          prop:undefined,orient,aim,curl,point,fan,pinch,t:time,walk,wave,work,talk:s<0?(speech?.weight??0):0,grip}
        // The pointing arm is already easing out of its task. Give walk
        // a quadratic onset here so the first step doesn't pull it down
        // twice. The existing work weight already includes (1 - walk).
        if(style===7&&s>0&&p.armWalk!==undefined)ctx.work*=1+walk
        fieldPose(ctx)
        ;({orient,aim,curl,point,fan,pinch,grip}=ctx)
      }
      if(s<0&&!prop&&!grip&&p.armWork!==undefined&&((id===0&&style===6)||(id===2&&style===8)))
        workReach(target,time,f.arm,work*(1-talk))
      const free=prop&&s>0?0:(1-grip)*(1-raised)
      if(gait&&free){
        // The side-on take leaves lateral room for each costume's sleeves.
        const allowance=style===8?.064:style===7?.024:style===6?-.012:style===9?.026:0
        target.x-=s*allowance*walking*free
      }
      const gaitMix=gait?.arm(s,base,target,pole,f.arm,free)??0
      if(rest&&!grip)aim=rest.arm(s,hip,base,target,pole,orient,aim)
      const stretch=!(prop&&s>0)&&!grip&&!helm&&!p.motion?p.stretch:undefined
      if(stretch){
        stretch.guide(s,base,target,pole,f.arm)
        aim*=1-smooth(0,.36,stretch.weight)
        fan=mix(fan,stretch.fan,stretch.weight)
        curl=mix(curl,.065,stretch.weight)
      }
      // Guide one wrist out of its own resting pose. The other sleeve
      // and the planted stance keep their weight throughout the reply.
      if(raised>0&&(reply||calling)&&!grip){
        // The collar draws slightly back as the upper arm opens. Apply
        // the glide in rib-cage space before computing the hand's reach.
        base.addScaledVector(V(-s*.002,0,-.006).applyQuaternion(chest.quaternion),k*smooth(.19,.93,raised))
        if(reply){
          // Rest extends its IK target beyond the wrist to soften a
          // straight elbow. Shed that extra distance late in the lift
          // so a partial wave clears the ribs even with long arms.
          const span=target.distanceTo(base)
          if(rest&&span>f.arm)target.lerp(base,raised**4*(1-f.arm/span))
          reply.guide(base,target,pole,f.arm,raised)
          wristSweep=reply.sweep
          fan=mix(fan,reply.fan,raised)
          curl=mix(curl,reply.curl,raised)
        }else{
          // Nao's longer shore call has no recorded wrist or fingers.
          // Carry most of the side-to-side gesture on the forearm and
          // let the wrist finish the arc with a softly cupped hand.
          const sweep=salute*amplitude
          target.x+=raised*(base.x+s*f.arm*(.365-.074*sweep)-target.x)
          target.y+=raised*(base.y+f.arm*(.264+.022*sin(time*3.9))-target.y)
          target.z+=raised*(base.z+f.arm*(.508+.016*sweep)-target.z)+f.arm*.175*sin(PI*raised)
          pole.lerp(V(s*(.57-.046*sweep),-1,.445),raised)
          wristSweep=-s*(.303*sweep+.065)
          fan=mix(fan,.39+.049*sweep,raised)
          curl=mix(curl,.124-.014*sweep,raised)
        }
        point*=1-raised
      }
      const temple=s>0&&!prop&&!grip?p.temple:undefined
      if(temple){
        temple.guide(head,base,target,pole,f.arm)
        aim*=1-smooth(.015,.38,temple.lift)
      }
      const overlay=accent&&!(prop&&s>0)&&!grip?accent.arm(s,base,target,pole):0
      const jogging=overlay*(accent?.runShare??0)
      if(jogging){curl=mix(curl,.647,jogging);fan=mix(fan,.018,jogging)}
      aim*=1-overlay
      const ease=mix(.061,.004,gaitMix*(1-overlay))
      reach(shoulder,elbow,wrist,base,target,pole,s>0&&prop||grip>.5?0:ease*(1-work**3))
      wrist.quaternion.copy(elbow.quaternion)
      // The dance can turn the forearm a half turn from the resting palm.
      // Release that aim by mid-blend, before slerp changes its shortest arc.
      if(overlay&&p.beat?.dance&&!grip&&!prop&&!helm)
        aim*=smooth(.5,0,min(overlay,p.beat.dance))
      if(orient)wrist.quaternion.slerp(orient,aim)
      if(stretch)wrist.quaternion.multiply(rotate(-.064*stretch.weight,s*stretch.roll))
      // The reduced greeting has no recorded finger bends. Its slower
      // arm path still needs the same forearm support through the turn.
      const greeting=raised&&!grip&&!stretch&&(reply||style>=5&&!prop)?raised:0
      const freeHand=greeting*handRelease(helm)
      const fingerWeight=freeHand*(reply?.hand??1)
      if(raised>0){
        // Follow the elbow through the first half of a greeting, then roll the
        // palm towards the visitor. Interpolating straight from palm-down to
        // palm-up can switch arcs when the wrist crosses half a turn.
        const line=wrist.position.clone().sub(elbow.position).normalize()
        // The recording gives the sweep in projection. Keep depth from
        // the solved forearm so the palm carries through the lift.
        const take=replyHand(reply?freeHand:greeting)
        const fingers=line.lerp(V(wristSweep,1,.02),smooth(.46,.986,raised)*(1-.51*take))
        const normal=V(-s,0,.08).lerp(V(-s*(.224-.126*take),.021,1),smooth(.29,.946,raised))
        normal.y-=.557*sin(PI*smooth(.205,.951,raised))
        // At half lift the forearm points at the visitor. During this
        // foreshortening, carry the palm on the elbow's turning frame
        // instead of trying to face an almost parallel view direction.
        if(take){
          const carry=.9*take*smooth(.33,.54,raised)*smooth(.96,.61,raised)
          normal.lerp(V(-s,0,0).applyQuaternion(elbow.quaternion),carry)
        }
        wrist.quaternion.slerp(palm(s,fingers,normal),smooth(0,.35,raised)*(1-grip))
        if(p.motion&&greeting){
          // Isao's take records shoulder and elbow only. Read forward in
          // that forearm frame, damping roll when it points at the viewer.
          // Author the hand before arm() transports it with the elbow.
          const q=p.motion.key.q
          const forward=V(0,0,1).applyQuaternion(chest.quaternion.clone().multiply(q[4]).multiply(q[5]).invert())
          const turn=-.129-.627*Math.atan2(forward.z,max(.58,forward.x))
          const guide=rotate(.052,turn,-.242).premultiply(elbow.quaternion)
          wrist.quaternion.slerp(guide,smooth(.115,.635,raised))
        }
      }
      temple?.hand(head,wrist,palm)
      if(perform){
        const path=acting.path(s)
        if(grip||prop)path.reset()
        else path.apply(arm,hip,f,p,p.armPlayback==='source'?t:time,dt,
          walk,work,talk,raised,overlay,helm)
      }
      // Keep both hands on the helm and authored grips on their props.
      if(style>=5&&!prop)guideWrist(elbow.quaternion,wrist.quaternion,max(helm,grip))
      p.motion?.arm(arm,chest,(1-helm)*(1-grip)*(prop&&s>0?0:1))
      if(perform&&p.motion&&!grip&&!prop&&!helm)acting.path(s).signal(arm,p)
      if(p.farewell&&!grip&&!prop&&!helm&&!occupied)p.farewell.arm(s,shoulder,elbow,wrist)
      const digits=fingerWeight?reply?.digits:undefined
      if(rest&&!grip)rest.fingers(arm,curl,fan,point,pinch,digits,fingerWeight)
      else arm.fingers(curl,fan,point,pinch,0,digits,fingerWeight)
      if(p.hands&&!grip&&!(prop&&s>0)){
        const observed=p.motion?.key.w[s>0?3:5]??1
        p.hands.apply(mesh.skeleton,arm,observed*handRelease(helm)*(prop?1-smooth(0,.74,work):1))
      }
      if(grip>0&&'grip' in arm&&(style===6||style===7))arm.grip(grip,style)
      if(p.transition&&!grip&&!helm&&!(prop&&s>0))p.transition.arm(arm,chest,mesh.skeleton)
      arm.deform(p.limbMode!=='legacy')
    }
  }
  const initial={speed:0,stride:0,yL:0,yR:0,yaw:0,pitch:0,speaking:0,wave:0,work:0,smile:0}
  if(id===0&&style===0&&'clothEnd' in drape) {
    tick(0,0,{...initial,work:1})
    fitKneelingApron(mesh,hip,clothStart,drape.clothEnd)
  }
  tick(0,0,initial)
  // Keep the worker's staged pattern and the sculptor's initial snapshot in bind space.
  if(style>=5&&style<=9&&!stage?.collect)bends=limbSurface(mesh,f,style)
  return {group,head,tick,chest,mesh,refit,bends,cage:g.source,seam:g.seam,fit:f,arms,fingertip:arms[1].fingertip}
}
