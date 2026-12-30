import * as T from 'three'
import {Draw, V, at, col, material, tint, vec, type Hue, type Point} from './shape.ts'
import {seedKeeper} from './seed-keeper.ts'
import {Cambium,barkMaterial} from './cambium.ts'
import {oval,rosette} from './botany.ts'
import {TAU,clamp,mix,random,smooth} from './math.ts'
import {skyPhase} from './atmosphere.ts'
import {arborOrigin,canopyRooms,flights,galleryHalf,lowerSpine,lowDeck,platforms} from './arbor-path.ts'
import {tideFacades} from './tide-facades.ts'
import {tidePlan} from './tide-plan.ts'
import {tideRooms} from './tide-rooms.ts'
import {villagePaint} from './village-paint.ts'
import {groveHorizon} from './grove-horizon.ts'
import {distanceFade} from './visibility.ts'
import shadeUrl from '../assets/crown.webp'
import type {World,Update} from './world.ts'
import type {Boundaries} from './walk.ts'

// A strangler tree grown over generations of branching shellwork.
// Local +Z faces the harbour and local +X points down the coast.
// Keep the gallery on the rising bank north of the east rim road.
// Chime, planter ledges, collision discs and floor samples share this origin.
const {x:X,z:Z}=arborOrigin
const {PI,sin,cos,abs,min,max,pow,sqrt,floor}=Math
const up=V(0,1,0),face=V(0,0,1)
const crownLily=V(6.62,16.34,1.98),westLily=V(-6.815,16.561,3.776)
const indigo=0x3e3646,mulberry=0x703537,seal=0x913c2c,clay=0xc75a36,ochre=0xe9964e
const dark=0x4e3431,umber=0x724437,bark=0x8d6940,oak=0xb66e40,cedar=0xd99359
const gilt=0xc17c36,gold=0xf6b54d,honey=0xffd683,buff=0xe0ac69,sand=0xfbd596,ivory=0xffedbf
const scarlet=0xec553d,peach=0xff9b65,rose=0xee7191,coral=0xff8166,pearl=0xfffae4
const deep=0x194c59,lagoon=0x196f72,jade=0x319386,opal=0x86d3bf,blue=0x397ba1
const forest=0x174e44,pine=0x306446,reed=0x55863a,grass=0x869f38,lime=0xbacd41
type V3=T.Vector3
type Path=(u:number)=>V3
type Knot=[number,number,number,number]
type Animation=(time:number,dusk:number,spell:number,eye:V3)=>void
const add=(p:V3,x=0,y=0,z=0)=>V(p.x+x,p.y+y,p.z+z)
const radial=(p:V3,a:number,r:number,y=0)=>add(p,r*sin(a),y,r*cos(a))
const band=(p:V3,u:number,r:number,y=0)=>radial(p,TAU*u,r,y)
const arc=(n:number,curve:Path)=>Array.from({length:n+1},(_,j)=>curve(j/n))
const spline=(points:Point[])=>{
  const path=new T.CatmullRomCurve3(points.map(vec))
  return (t:number)=>path.getPoint(t)
}

// Tubes over sampled curves, with transported frames. The ornament and
// the wood it sits on share the same samples even on a rising walkway.
function tube(d:Draw,path:V3[],r:number|((t:number)=>number),color:Hue,n=6,caps=true,leaf=false){
  const start=d.count,end=path.length-1
  const u=V(),v=V(),q=V()
  let length=0
  for(let j=0;j<=end;j++){
    const t=j/end,p=path[j]
    const dir=path[min(end,j+1)].clone().sub(path[max(j-1,0)]).normalize()
    if(!j)u.crossVectors(dir,abs(dir.y)>.91?face:up).normalize()
    else{
      u.addScaledVector(dir,-u.dot(dir)).normalize()
      length+=p.distanceTo(path[j-1])
    }
    v.crossVectors(dir,u)
    const radius=typeof r==='function'?r(t):r
    for(let i=0;i<n;i++){
      const a=i*TAU/n
      q.copy(p).addScaledVector(u,radius*cos(a)).addScaledVector(v,radius*sin(a))
      // Petal veins need the same wind weight as the surface underneath.
      const k=d.add(q,color,.365*length,leaf?t:i/n)
      if(!j)continue
      const l=i===n-1?k-n+1:k+1
      d.quad(k-n,l-n,l,k)
    }
  }
  if(caps)for(let j=1;j<n-1;j++){
    const k=start+end*n
    d.indices.push(start,start+j+1,start+j,k,k+j,k+j+1)
  }
}

function collar(d:Draw,c:V3,r:number,h:number,color:Hue,n=9,r2=r){
  tube(d,[add(c,0,-h*.5),add(c,0,h*.5)],u=>mix(r,r2,u),color,n)
}
function pin(d:Draw,c:V3,r:number,h:number,color:Hue,n=9){
  d.egg(c,[r,h,r],color,n,max(4,floor(n*.62)))
}
function mote(d:Draw,p:V3,r:number,color:number){
  const bottom=d.add(add(p,0,-1.701*r),color)
  const top=d.add(add(p,0,1.701*r),pearl)
  for(let j=0;j<8;j++){
    const id=d.add(band(p,j/8,j%2?r:r*.417),j%2?color:ivory)
    const next=j===7?top+1:id+1
    d.indices.push(id,next,bottom,next,id,top)
  }
}

// Rolled petal tips, round finials and tapered bands often share a pole.
// Cull the empty half-quads before normal calculation and GPU upload.
function trimPoles(d:Draw){
  const p=d.pos,idx=d.indices
  let k=0
  for(let j=0;j<idx.length;j+=3){
    const a=3*idx[j],b=3*idx[j+1],c=3*idx[j+2]
    const ux=p[b]-p[a],uy=p[b+1]-p[a+1],uz=p[b+2]-p[a+2]
    const vx=p[c]-p[a],vy=p[c+1]-p[a+1],vz=p[c+2]-p[a+2]
    const x=uy*vz-uz*vy,y=uz*vx-ux*vz,z=ux*vy-uy*vx
    if(x*x+y*y+z*z<1e-17)continue
    idx[k++]=a/3
    idx[k++]=b/3
    idx[k++]=c/3
  }
  idx.length=k
}

class Tree {
  root:T.Group
  seed=random(6069)
  limbs=new Cambium()
  timber=new Draw()
  paint=new Draw()
  fine=new Draw()
  foliage=new Draw()
  shade=new Draw()
  lace=new Draw()
  glass=new Draw()
  lights=new Draw()
  flare=new Draw()
  animate:Animation[]=[]
  feet:{x:number,z:number,r:number}[]=[]
  seams:{p:V3,angle:number,r:number}[]=[]
  posts:V3[]=[]
  time=0
  last=-100
  readonly w:World
  readonly boundary:Boundaries
  constructor(w:World,boundary:Boundaries){
    this.w=w
    this.boundary=boundary
    this.root=at(w.root,[X,0,Z],-PI/2)
    this.root.name='House of the tide lily'
  }
  pick(palette:number[]){return palette[floor(this.seed()*palette.length)]}
  floor(x:number,z:number){return this.w.ground(X-z,Z+x)}
  block(p:V3,r:number){this.feet.push({x:X-p.z,z:Z+p.x,r})}
  glow(p:V3,r:number,tone:Hue,side=false){
    this.flare.sheet(10,3,(u,v)=>{
      const x=r*v*sin(TAU*u)
      return add(p,side?0:x,r*v*cos(TAU*u),side?x:0)
    },(_,v)=>tint(tone,(1-v)**2))
  }
  finish():Update{
    this.feet.sort((a,b)=>b.r-a.r)
    for(let i=0;i<this.feet.length;i++){
      const p=this.feet[i]
      if(!this.feet.some((q,j)=>j<i&&(q.x-p.x)**2+(q.z-p.z)**2<=(q.r-p.r)**2))
        this.boundary.block(p.x,p.z,p.r)
    }
    const batches=[this.limbs,this.timber,this.paint,this.fine,this.foliage,this.lace,
      this.shade,this.glass,this.lights,this.flare]
    for(const d of batches)trimPoles(d)
    const barkMat=barkMaterial()
    this.limbs.build(this.root,barkMat).name='Fluted roots and limbs'
    const fine=at(this.root)
    if(this.timber.count){
      const wood=this.timber.build(this.root,'wood')
      wood.name='Branch galleries'
      villagePaint(wood)
    }
    if(this.paint.count)this.paint.build(this.root,'paint').name='Enamel and shell'
    if(this.fine.count)this.fine.build(fine,'paint',false).name='Filigree'
    if(this.foliage.count)this.foliage.build(this.root,'leaves').name='Lily and canopy'
    // Haven owns a translated district. The living grove is its sibling
    // and already has a decoded copy of the painted crown.
    const forest=(this.w.root.parent??this.w.root).getObjectByName('Painted upper shade')
    const existing=forest instanceof T.Mesh&&forest.material instanceof T.MeshLambertMaterial?forest.material.map:null
    const texture=existing??(typeof document==='undefined'?null:new T.TextureLoader().load(shadeUrl))
    if(texture&&!existing){
      texture.colorSpace=T.SRGBColorSpace
      texture.offset.y=.5
      texture.anisotropy=1
    }
    for(let i=1;i<this.shade.uv.length;i+=2)this.shade.uv[i]-=.5
    const leaves=new T.MeshLambertMaterial({map:texture,vertexColors:true,alphaTest:.496,alphaToCoverage:true,side:T.DoubleSide})
    leaves.name='tuft'
    const shade=this.shade.build(this.root,leaves)
    shade.name='Tide lily shade'
    if(this.lace.count)this.lace.build(fine,'leaves',false).name='Garden sprays'
    const light=material('sun'),stained=material('sun'),glow=material('sun')
    if(this.glass.count)this.glass.build(this.root,stained,false,false).name='Inlaid opal glass'
    if(this.lights.count)this.lights.build(this.root,light,false,false).name='Amber seeds'
    if(this.flare.count){
      glow.transparent=glow.forceSinglePass=true
      glow.depthWrite=false
      glow.blending=T.AdditiveBlending
      const bloom=this.flare.build(this.root,glow,false,false)
      bloom.name='Flower light'
      bloom.renderOrder=3
    }
    // The vertex buffers own typed copies now. Don't keep a second copy
    // of the entire tree reachable from its frame callback.
    for(const d of batches)d.pos.length=d.colors.length=d.uv.length=d.indices.length=0
    this.seams.length=this.feet.length=0
    this.posts.length=0
    const center=V(X,10,Z)
    const lace=distanceFade(fine,24,38)
    const view=groveHorizon(this.root,42,57,m=>{
      if(m.name.startsWith('Tide homes · '))return .261
      if(m.name==='Fluted roots and limbs')return .372
      if(m.name==='Branch galleries'||m.name==='Enamel and shell')return .247
      if(m.name==='Lily and canopy'||m.name==='Inlaid opal glass')return .289
      return 0
    },shade)
    return (t,_dt,eye)=>{
      this.time=t
      const d=eye.distanceTo(center)
      if(!view(d))return
      lace(d)
      const dusk=smooth(.36,.86,skyPhase.value)
      const age=t-this.last
      const spell=age>0&&age<6?sin(PI*age/6)**2:0
      light.color.setScalar(.88+.14*dusk+.39*spell+.027*sin(t*1.54))
      stained.color.setScalar(.713+.144*dusk+.121*spell)
      glow.opacity=.163+.627*dusk+.33*spell
      for(const move of this.animate)move(t,dusk,spell,eye)
    }
  }
}

// The cambium profile and radius are interpolated knot by knot. Use the
// same parameter for the tangent or the rings on tight bends turn early.
class LimbAxis extends T.CatmullRomCurve3 {
  override getTangentAt(t:number,target?:V3){return this.getTangent(t,target)}
}

// Cylindrical ribs are grown in parallel along each root, with quiet
// furrows on the underside and brighter moss on the light-facing ridges.
function limb(a:Tree,path:Knot[],n=18,m=18,grounded=false,veins=3){
  const core=new LimbAxis(path.map(([x,y,z])=>V(x,y,z)))
  const frames=core.computeFrenetFrames(n,false)
  const phase=a.seed()*TAU,twist=(a.seed()-.5)*2.7
  const base=col(0x44343a),ridge=col(0xc39857),moss=col(0x9ba142)
  const d=a.limbs,first=d.count
  const grooves=Array.from({length:veins},()=>[] as V3[])
  const c=V(),q=V(),normal=V(),dye=new T.Color()
  let prev:V3|undefined
  let length=0
  for(let j=0;j<=n;j++){
    const t=j/n,u=path.length-1,k=t*u,s=min(u-1,floor(k))
    const r=mix(path[s][3],path[s+1][3],k-s)
    core.getPoint(t,c)
    if(j)length+=c.distanceTo(core.getPoint((j-1)/n))
    const root=grounded&&c.y<a.floor(c.x,c.z)+3.231
    if(root&&(!prev||Math.hypot(c.x-prev.x,c.z-prev.z)>.377)){
      a.block(c,1.03*r)
      prev=c.clone()
    }
    const point=(angle:number)=>{
      const alpha=angle+twist*t+.205*sin(7*t+phase)
      const flute=.116*cos(5*angle+phase)+.044*sin(9*angle+phase+.58*cos(t*8))
      const grain=.028*sin(14*angle+phase*7+t*12)
      normal.copy(frames.normals[j]).multiplyScalar(sin(alpha)).addScaledVector(frames.binormals[j],cos(alpha))
      q.copy(c).addScaledVector(normal,r*(1+flute+grain))
      if(grounded&&j===0)q.y=min(q.y,a.floor(q.x,q.z)-.114)
      const bright=clamp(.403+flute*1.78+grain+.119*sin(3*angle+t*5)+.157*normal.y)
      const green=smooth(-.31,.91,normal.y+.27*sin(3*angle+phase+t*10)+.33*flute)
      return dye.copy(base).lerp(ridge,bright).lerp(moss,green*.881)
    }
    // Seed epiphytes at sampled creases on the bark. The original surface
    // position remains valid even where a root bends back on itself.
    const exposed=grounded&&n>16&&j%6===4&&c.y>2.054&&c.y<9.18&&abs(c.x)>1.485
    const facing=(c.z<0?PI:0)+.68*sin(j+phase)
    let placed=false
    for(let i=0;i<=m;i++){
      const color=point(TAU*i/m)
      const d0=d.add(q,color,length*.282)
      if(exposed&&!placed&&normal.x*sin(facing)+normal.z*cos(facing)>.887&&abs(q.x)<6.923&&q.z<4.587){
        const size=min(.653,.245+r*.293)
        a.seams.push({p:q.clone().lerp(c,.026),angle:Math.atan2(normal.x,normal.z),r:size})
        placed=true
      }
      if(!j||!i)continue
      d.quad(d0-m-2,d0-1,d0,d0-m-1)
    }
    for(let g=0;g<veins;g++){
      point(g*TAU/veins-phase*.2+.027*sin(9*t+g))
      grooves[g].push(q.clone().lerp(c,.028))
    }
  }
  d.wrapRings(first,m,n,phase/TAU,grounded?2:1)
  for(const [g,groove] of grooves.entries()){
    const dye=g%3===0?0x8a823c:g%3===1?0x70432d:0x957341
    tube(a.limbs,groove,t=>min(.09,path[0][3]*.069)*(.04+.96*sin(PI*t)**.69),dye,5,false)
  }
  const tip=path[path.length-1]
  pin(d,V(tip[0],tip[1],tip[2]),tip[3]*.984,tip[3],bark,8)
}

function roots(a:Tree){
  // Two arches off the main buttress, two crossing roots, two shoreward
  // supports. The undersides are open for walking between the galleries.
  const root=(x:number,z:number,r:number,...path:Knot[])=>{
    const y=a.floor(x,z)
    limb(a,[[x,y-.18,z,r],[x+.03,y+.63,z+.021,r*.83],...path],23,24,true,4)
    const count=r>1.23?6:4
    for(let j=0;j<count;j++){
      const angle=TAU*j/count+x
      const reach=r*(1.11+.437*a.seed())
      const endX=clamp(x+reach*sin(angle),-5.017,4.82)
      const endZ=clamp(z+reach*cos(angle),-4.645,4.313)
      const dx=endX-x,dz=endZ-z,foot=a.floor(endX,endZ)
      if(Math.hypot(dx,dz)<.82*r)continue
      limb(a,[
        [endX,foot-.176,endZ,.164*r],
        [x+dx*.84,mix(y,foot,.84)+.177,z+dz*.84,.221*r],
        [x+dx*.51,y+.551*r,z+dz*.51,.293*r],
        [x+dx*.287,y+1.35*r,z+dz*.287,.227*r]],8,9,true,0)
    }
  }
  root(-.616,-2.286,1.878,[-.147,4.473,-2.201,1.3],[-.539,6.66,-2.337,1.554],
    [-.718,9.712,-3.149,1.81],[.545,12.438,-3.832,1.437],[.917,15.08,-3.566,1.306],
    [-.531,17.958,-2.521,1.291],[-.142,20.114,-1.147,.894],[.492,21.74,-.773,.307])
  root(-3.346,2.552,1.098,[-3.218,3.855,2.034,.768],[-4.52,5.267,1.784,.581],
    [-4.486,6.823,.646,.517],[-4.294,8.413,-1.11,.639],[-1.665,10.329,-2.713,.92])
  root(3.829,2.607,1.123,[3.769,3.364,2.392,.727],[3.194,5.119,1.475,.754],
    [1.23,6.743,.735,.955],[2.108,9.041,-.833,.954],[.13,11.636,-3.268,.981])
  root(-4.13,.312,.898,[-4.36,3.581,-.111,.614],[-4.793,5.176,-.159,.609],
    [-3.701,7.447,-1.543,.805],[-1.921,9.33,-2.319,1.044],[-.174,11.615,-3.018,.898])
  root(3.977,-.59,.897,[4.229,3.516,-.425,.622],[5.078,5.173,.258,.525],
    [3.141,7.401,.138,.721],[2.814,10.319,-1.76,.854],[.696,12.997,-3.33,.887])
  root(-3.797,-2.867,1.066,[-3.752,3.844,-3.187,.761],[-2.691,5.44,-2.943,.661],
    [-1.628,6.442,-1.663,.752],[-.458,8.382,-1.187,.64])
  root(2.827,-2.936,1.274,[3.118,3.176,-2.577,.955],[2.868,4.559,-2.097,.734],
    [1.615,6.475,-1.638,.968],[.04,7.68,-1.614,.885])
  // Younger roots bend around the promenade before returning to ground.
  root(-4.221,3.697,.663,[-4.765,2.774,4.165,.431],[-5.497,4.255,4.624,.397],
    [-4.846,6.284,5.05,.418],[-3.604,7.98,5.01,.342],[-2.13,8.937,3.907,.32])
  root(4.29,3.567,.658,[4.946,3.671,3.366,.329],[5.92,5.411,2.793,.388],
    [6.572,7.719,1.636,.392],[6.049,9.159,.747,.451],[5.142,9.775,.008,.464])
  // The boughs cradle the three inhabited ledges before opening skyward.
  limb(a,[[-.714,6.817,-2.172,.984],[-1.954,8.234,-2.347,.683],[-3.657,9.795,-2.81,.629],
    [-4.039,11.739,-3.213,.691],[-3.668,13.384,-3.18,.608],[-2.295,15.134,-3.299,.961],
    [-.591,16.736,-2.606,1.067]],18,18)
  limb(a,[[1.65,8.112,-.853,.93],[2.196,9.109,.188,.713],[4.138,9.429,.229,.57],
    [5.57,9.89,-.179,.423],[5.976,11.266,-.116,.206]],15,16)
  limb(a,[[.485,11.807,-3.545,1.084],[3.776,14.38,-3.195,.589],[4.02,15.351,.762,.459],
    [5.331,15.662,1.479,.801],[6.62,16.394,1.97,.65]],16,19)
  limb(a,[[-.292,11.382,-3.124,.836],[-2.475,12.319,-3.273,.646],[-4.869,12.888,-2.864,.533],
    [-6.517,14.433,-.617,.566],[-6.848,16.373,-.489,.322]],18,17)
  limb(a,[[.451,12.416,-3.337,.829],[1.623,13.74,-3.318,.632],[5.162,15.392,-1.98,.515],
    [7.329,15.184,-.77,.401],[8.661,16.967,-.082,.211]],18,16)
}

// The calyx, blush petals and curved veins share the same pleated surface.
// Front petals turn down towards the street, exposing the anthers even
// from the foot of the tree.
function lily(a:Tree,c:V3,scale:number){
  const grand=scale>.6,seed=a.seed
  const leaf=(angle:number,length:number,layer:number)=>{
    const green=!layer
    const span=length*scale
    const spread=PI/(green?14:layer===1?8:6)
    const phase=seed()*TAU
    const start=col(green?0x16422e:0xe29b37)
    const throat=col(green?0x538623:0xffde72)
    const end=col(green?a.pick([0x94bd30,0xc1d839,0x6ca733]):a.pick([0xfff5e5,0xffe1da,0xfff7e9]))
    const blush=col(green?0xe3ed61:0xf68276)
    const edge=grand?16:10,steps=grand?13:8
    const surface=(u:number,t:number)=>{
      const f=2*u-1
      // Each petal occupies its own polar sector. Inner petals grow higher
      // and curl inward so the two layers can open without cutting through.
      const rim=pow(1-smooth(.548,1,t),.438)
      const theta=angle+.086*t+f*spread*rim*(.924+.047*sin(PI*t))
      const startRadius=green?.152:layer===1?.303:.241
      const r=scale*startRadius+span*t**1.257
      const cup=green?.283*sin(t*PI)-.152*t-.144*t*cos(theta):
        (.82-.553*cos(theta)+.141*(layer-1))*sin(PI*.542*t)**.838-.196*smooth(.714,1,t)*(layer===1?1:.31)
      const vein=.142*f*f+.043*cos(PI*f*3)+.071*sin(phase+5*t)*f
      const fold=span*spread*rim*t*vein
      const rise=(green?span:4.42*scale)*cup
      const y=(green?0:scale*(.233+.131*(layer-1)))+rise+fold+span*.066*sin(5*t+phase)*t*t
      return radial(c,theta,r,y)
    }
    a.foliage.sheet(edge,steps,surface,(u,v)=>{
      const f=abs(2*u-1)
      const base=start.clone().lerp(throat,smooth(.015,.343,v)).lerp(end,smooth(.21,.691,v))
      const stripe=f<.02||f>.474&&f<.532
      const freckle=v>.25&&v<.774&&!green&&seed()>.916
      base.lerp(blush,f>.971?.47:freckle?.73:stripe?.26:.057*f*f)
      return base.multiplyScalar(.987+.137*cos(6*PI*u)+(green?.124:.269)*v)
    })
    if(grand){
      const mid=arc(steps,t=>surface(.5,t))
      tube(a.lace,mid,t=>.004+.026*sin(PI*t)**.57,green?0xc9e252:0xffbd5a,4,false,true)
      if(!green)for(const side of [0,1]){
        tube(a.lace,arc(steps,t=>surface(side,t)),t=>.003+.02*sin(PI*t),ivory,4,false,true)
      }
    }
  }
  for(let j=0;j<14;j++)leaf(j*TAU/14+.29,3.357+seed()*1.217,0)
  for(let j=0;j<8;j++)leaf(j*TAU/8+.305,4.365+seed()*.497,1)
  for(let j=0;j<6;j++)leaf(j*TAU/6-.209,3.387+seed()*.291,2)
  pin(a.paint,c,.546*scale,.576*scale,grass,12)
  for(let j=0;j<9;j++){
    const angle=j*TAU/8+.219,r=j===8?.026:1.511+.254*sin(5.3*j)
    const h=j===8?5.445:4.187+.72*seed()-.629*cos(angle)
    const stem=(t:number)=>radial(c,angle+.173*t,scale*r*(.131+.869*t**1.83),scale*(h*t+.211))
    const tip=stem(1)
    const size=scale*(j===8?.462:.319+seed()*.142)
    tube(a.paint,arc(grand?12:7,stem),t=>scale*(.125-.074*t),j%3?0xe0b52e:0xeda43a,7)
    const n=grand?12:8
    a.paint.sheet(n,n,(u,v)=>{
      const rr=size*(.67+.64*v)*max(0,sin(PI*v))**.607
      return radial(add(tip,sin(angle)*(v-.5)*size*.872,0,cos(angle)*(v-.5)*size*.872),u*TAU,rr,3.319*size*(v-.419))
    },(u,v)=>tint(v<.09||v>.96?0xb14d25:0xf79b18,.838+.481*cos(TAU*u+angle)))
    const gleam=radial(tip,angle,.131*size,.228*size)
    pin(a.lights,add(gleam,-.197*size,0,.87*size),.294*size,1.076*size,0xffcf37,8)
    pin(a.lights,add(gleam,-.271*size,.407*size,.951*size),.154*size,.366*size,pearl,7)
    if(grand&&j!==8){
      const wire=arc(8,t=>radial(tip,angle,size*(.355+1.493*t),size*(1.157+1.207*sin(PI*t*.867))))
      tube(a.paint,wire,t=>.026-.012*t,ochre,5)
      pin(a.lights,wire[8],.059,.107,0xffc531,7)
    }
    a.glow(tip,size*3.431,0xffb62d)
  }
  if(grand){
    const pollen=new Draw()
    for(let j=0;j<53;j++){
      const p=radial(V(),seed()*TAU,1.621+2.156*seed(),1.633+3.758*seed())
      const r=.013+.036*seed()**2
      mote(pollen,p,r,j%4?0xffec75:pearl)
    }
    trimPoles(pollen)
    const dance=pollen.build(a.root,'sun',false,false)
    dance.name='Sun pollen'
    dance.position.copy(c)
    a.animate.push((t,_d,k)=>{
      dance.position.copy(c)
      dance.position.y+=.18*sin(1.53*t)+1.419*k
      dance.rotation.y=.196*t+.227*k
      dance.rotation.z=.119*sin(t*.724)
    })
  }
}

// Broad sprays sit on different planes so the crown casts an open,
// dappled shadow. Every fan grows from a twig rather than facing the eye.
function crown(a:Tree,c:V3,r:number,warm:number){
  const seed=a.seed,phase=seed()*TAU
  const count=r<1.2?4:r>2.83?11:8
  for(let j=0;j<count;j++){
    const shade=a.shade.pos,lace=a.lace.pos
    const coverStart=shade.length,leafStart=lace.length
    const nodes:V3[]=[]
    const f=(j+.3)/count,h=1.182*f-.345
    const angle=phase+j*2.394
    const p=radial(c,angle,r*(.514+.261*seed())*cos(h),r*.681*sin(h))
    const spread=r*(.488+.233*seed())
    const light=smooth(-.393,.691,h+warm*.209)
    const tip=col(0x39814c).lerp(col(0xc6d337),light)
    const base=col(0x154849).lerp(col(0x48862e),light)
    const fill=(u:number,v:number)=>{
      const t=TAU*u,b=PI*(v-.5)
      const l=1+.126*sin(4*t+phase)+.077*cos(9*t-phase+v*11)
      const wave=sin(b)*.532+.17*cos(t-angle)+.14*sin(t*6+phase)*cos(b)
      return radial(p,t,l*spread*cos(b),spread*wave)
    }
    for(let k=0;k<3;k++){
      const t=angle+k*TAU/3,lean=-.891+seed()*.947
      const dir=V(sin(t),0,cos(t)),side=V(cos(t),0,-sin(t))
      const h=V(-sin(t)*sin(lean),cos(lean),-cos(t)*sin(lean))
      const dye=col(0x96c7d7).lerp(col(0xffedb1),light).multiplyScalar(.786+.412*light+.221*seed())
      const accent=col(0xffc761).multiplyScalar(1.74)
      a.shade.sheet(5,3,(u,v)=>{
        const x=2*u-1,y=2*v-1
        return p.clone().addScaledVector(side,spread*1.36*x)
          .addScaledVector(h,spread*.94*(y+.134*x*cos(angle+phase)))
          .addScaledVector(dir,spread*(.562-.461*x*x-.214*y*y+.131*x*y*cos(t)))
      },(u,v)=>tint(dye,.789+v*.392).lerp(accent,light*.62*smooth(.48,.88,v+.2*(u-.5)*sin(t))))
    }
    for(let k=0;k<4;k++){
      const theta=phase+k*2.401+j
      const rise=.336+.429*seed()
      const leaf=fill(theta/TAU,rise).lerp(p,.14)
      nodes.push(leaf)
      const size=spread*(.396+.27*seed())
      for(let n=0;n<3;n++){
        const a0=theta+.734*n-.719
        const end=radial(leaf,a0,size*(.78+.255*seed()),size*(rise+.438*seed()-.687))
        oval(a.lace,leaf,end,size*(.176+.102*seed()),V(.257*sin(theta),1,.411*cos(theta)),
          size*(.2+.14*seed()),base,tint(tip,.79+.462*seed()),3)
      }
    }
    // Give both lilies space to open, including when a gust bends the
    // leaf tips. Shift an entire spray with its twig to preserve volume.
    let retreat=0
    function room(buffer:number[],start:number,center:V3,radius:number){
      for(let i=start;i<buffer.length;i+=3){
        const dx=buffer[i]-center.x,dy=buffer[i+1]-center.y
        if(abs(dx)>=radius||dy<-.31*radius||dy>1.213*radius)continue
        retreat=max(retreat,buffer[i+2]-center.z+sqrt(radius*radius-dx*dx))
      }
    }
    for(const [buffer,start] of [[shade,coverStart],[lace,leafStart]] as const){
      room(buffer,start,crownLily,5.267)
      room(buffer,start,westLily,2.426)
      for(let i=start;i<buffer.length;i+=3)if(buffer[i]>-5.14&&buffer[i]<2.66&&buffer[i+1]<18.962)
        retreat=max(retreat,buffer[i+2]+2.391)
    }
    if(retreat>0){
      for(let i=coverStart+2;i<shade.length;i+=3)shade[i]-=retreat
      for(let i=leafStart+2;i<lace.length;i+=3)lace[i]-=retreat
      p.z-=retreat
    }
    const mid=c.clone().lerp(p,.537)
    mid.y-=.239*r
    tube(a.limbs,[c,mid,p],x=>r*(.066-.047*x),0x5b5031,5)
    // The fine sprays can extend beyond the painted silhouette. Continue
    // the supporting twig all the way out to their common petiole.
    for(const bud of nodes){
      bud.z-=max(0,retreat)
      tube(a.limbs,[p,add(p.clone().lerp(bud,.55),0,.086*spread),bud],
        u=>spread*(.032-.021*u),0x5f7034,3,false)
    }
  }
}

function canopy(a:Tree){
  const knots:Knot[][]=[
    [[-.43,15.508,-2.926,.941],[-1.63,17.382,-2.426,.742],[-4.178,18.321,.283,.652],
      [-6.568,18.832,.15,.461],[-8.324,20.138,.053,.236]],
    [[-.381,17.392,-2.53,.786],[1.266,18.682,-1.668,.678],[4.393,18.754,-1.713,.611],
      [6.125,19.694,-1.296,.472],[7.619,20.475,-.216,.297]],
    [[-.571,17.886,-2.449,.659],[-1.273,19.763,.823,.579],[-2.437,21.341,1.621,.464],
      [-3.157,22.393,1.979,.242]],
    [[.461,16.09,-2.739,.803],[-.745,17.543,-2.128,.637],[-3.303,18.486,-3.224,.529],
      [-4.859,20.473,-3.49,.279]],
    [[-.081,19.468,-1.084,.648],[1.757,20.321,-1.921,.484],[3.146,21.44,-1.19,.366],
      [3.936,22.217,-.657,.207]],
    [[-2.974,12.496,-3.22,.542],[-4.555,14.112,-2.919,.423],[-5.098,15.797,-1.875,.259]],
    [[-5.913,13.713,-.962,.427],[-7.614,14.382,-.973,.304],[-9.499,15.723,-.574,.191]],
    [[5.027,14.972,-1.781,.422],[6.878,15.624,-2.728,.318],[7.563,17.395,-2.781,.214]]
  ]
  for(const path of knots)limb(a,path,15,14,false,2)
  const clusters:[number,number,number,number,number][]=[
    [-8.386,20.165,.145,2.394,.632],[-5.853,19.179,.106,2.57,.477],
    [-4.877,20.577,-3.541,3.283,.851],[-3.046,22.21,1.919,2.957,1],
    [.117,21.774,-.86,3.951,1],[1.473,20.483,-1.759,3.146,.46],
    [4.061,22.138,-.65,3.292,.91],[7.629,20.437,-.198,2.676,.994],
    [6.108,19.647,-1.304,2.403,.631],[8.684,17.065,-.107,2.113,.52],
    [7.619,17.419,-2.737,2.737,.607],[-9.512,15.781,-.617,1.965,.873],
    [-5.103,15.777,-1.965,2.353,.811]
  ]
  // The canopy leans inland behind the crown lily. This keeps its upper
  // leaves out of the calyx and allows the gold filaments to catch sunlight.
  const lean=(x:number,y:number)=>3.18*smooth(-3.51,.682,x)*(1-smooth(5.77,8.945,x))*smooth(16.433,19.316,y)
  const p=a.limbs.pos
  for(let j=0;j<p.length;j+=3){
    const x=p[j],y=p[j+1]
    if(y<16.433)continue
    p[j+2]-=lean(x,y)
    p[j+1]-=.239*max(0,y-20.179)
  }
  for(const [x,y,z,r,warm] of clusters){
    const h=y-.239*max(0,y-20.179)
    crown(a,V(x,h,z-lean(x,y)),r*(1-.148*smooth(20,22,y)),warm)
  }
  // New growth at exposed tips has smaller sprays than the canopy.
  const mainSeed=a.seed
  a.seed=random(593)
  for(const [x,y,z] of [[-3.157,22.393,1.979],[7.619,20.475,-.216],[8.661,16.967,-.082]]){
    const tip=V(x,y-.239*max(0,y-20.179),z-lean(x,y))
    crown(a,tip,1.024,.891)
    for(const turn of [-.518,.37])mound(a,tip,.928,turn,true)
  }
  a.seed=mainSeed
  lily(a,crownLily,.694)
  limb(a,[[-6.584,14.789,-.679,.347],[-6.936,15.111,.818,.284],[-7.07,15.362,2.636,.231],
    [-6.815,16.584,3.781,.206]],13,9)
  lily(a,westLily,.443)
}

// Carved coral-wood spindles. Wider roots at the foot of each column
// divide into two nested arches where the handrails begin.
function pier(a:Tree,p:V3,base:number,r=.146){
  const n=p.y-base
  const at=(t:number)=>V(p.x,base+t*n,p.z)
  const u=arc(9,at)
  tube(a.timber,u,t=>r*(.711+.283*(2*t-1)**4+.133*cos(TAU*t)),ivory,9)
  for(const [t,size,h,tone] of [[.043,1.47,.235,cedar],[.1,1.126,.09,gold],[.893,1.167,.08,buff],
    [.943,1.459,.093,gilt],[.978,1.922,.156,sand]]){
    collar(a.paint,at(t),size*r,min(h,n*.073),tone,8)
  }
  if(base<=a.floor(p.x,p.z)+.15)a.block(at(0),r*1.452)
}
function arch(a:Tree,path:Path,rise:number,width:number){
  const depth=rise*.716
  for(const s of [1,-1]){
    const sweep=(u:number)=>{
      const turn=PI*u
      const p=path(.5-.5*cos(turn))
      const y=rise*(1-sin(turn))
      return add(p,0,-y-.225,s*width*.5)
    }
    const rib=arc(14,sweep)
    tube(a.timber,rib,u=>.079+.041*cos(PI*u)**4,sand,7)
    if(s===-1)continue
    tube(a.fine,rib.map(p=>add(p,0,.011,.082)),.018,gilt,5)
    for(const sign of [-1,1]){
      const start=sign<0?0:1
      const leg=(t:number)=>add(path(start-sign*t*t*.263),0,-depth*(1-t)**1.341-.224,width*.5+.007)
      tube(a.paint,arc(7,leg),u=>.041+.022*(1-u),ivory,6)
      const cap=add(path(start-sign*.113),0,-.392,width*.5)
      pin(a.fine,cap,.074,.129,gold,6)
    }
    const boss=sweep(.5)
    pin(a.fine,add(boss,0,0,.069),.109,.157,gold,7)
  }
}

const railJoin=.19
function railing(a:Tree,path:Path,n:number,h:number,wallStart=false){
  const posts=arc(n*2,path)
  // The round rail meets a square stair slightly outside its natural
  // chord. Carry the final half-bay into the existing corner newel.
  for(const j of [0,n*2]){
    const joint=a.posts.find(q=>q.distanceToSquared(posts[j])<railJoin*railJoin)
    if(!joint)continue
    if(n>1&&joint.distanceToSquared(posts[j])>.1*.1){
      const step=j===0?1:-1
      posts[j+step].lerpVectors(joint,posts[j+step*2],.5)
    }
    posts[j]=joint
  }
  const flight=abs(posts[0].y-posts[2*n].y)>.2
  const top=posts.map(p=>add(p,0,h))
  tube(a.timber,top,.051,oak,7,false)
  tube(a.paint,top.map(p=>add(p,0,.039)),.017,gold,5,false)
  tube(a.timber,posts.map(p=>add(p,0,h*.252)),.029,buff,5,false)
  for(let i=0;i<=n;i++){
    const p=posts[2*i]
    const post=i===0?!wallStart:i%3===0||i===n
    if(!a.posts.some(q=>q.distanceToSquared(p)<.15*.15)){
      a.posts.push(p)
      // Mortise into the sloping stringer or through the landing boards.
      // A post ending at the nominal floor floats above downhill treads.
      tube(a.timber,[add(p,0,flight?-.169:-.054),add(p,0,post?h+.077:h)],post?.055:.039,post?umber:cedar,6)
      if(post){
        if(i===0||i===n){
          collar(a.paint,add(p,0,.028),.079,.133,deep,8,.068)
          collar(a.fine,add(p,0,.093),.073,.022,gold,8)
        }
        // Each change of direction shares a single glazed newel.
        // A dark enamel collar rims a small light like a cut seed.
        const q=add(p,0,h)
        collar(a.paint,add(q,0,.073),.053,.056,deep,6,.083)
        collar(a.fine,add(q,0,.11),.084,.023,gold,6)
        a.lights.sheet(6,2,(s,t)=>band(q,s,t===0?.053:t===1?.014:.064,.119+t*.096),
          (s,t)=>tint(t===1?ivory:honey,.8+.2*cos(s*TAU)))
        collar(a.paint,add(q,0,.196),.06,.063,gilt,6,.012)
      }
    }
    if(i===n)continue
    for(const s of [-1,1]){
      const motif=arc(3,t=>{
        // Follow each half-bay around the curve and seat the lower
        // ends of the brass sweeps in the wood.
        const q=posts[2*i+1+s].clone().lerp(posts[2*i+1],t)
        return add(q,0,h*(.782-.508*sin(t*PI*.5)))
      })
      tube(a.fine,motif,.017,gilt,4,false)
    }
  }
}

// The original three street arches still grow from their rooted feet.
// The promenade widens above them and leaves a gate for the hall stair.
function lowerGallery(a:Tree){
  const rear=-2.14,front=.85,n=36
  const p=(t:number,d=0,h=0)=>{
    const {u,v}=lowerSpine(t)
    return V(u,lowDeck+h,v+d)
  }
  for(let i=0;i<n;i++){
    const t=(i+.5)/n
    const width=p((i+1)/n).x-p(i/n).x
    const hue=[cedar,0xd79055,0xcc814b,0xe5a069,0xd2864a][i%5]
    a.timber.beam(p(t,rear,-.061),p(t,front,-.061),width+.001,.122,hue)
  }
  a.timber.sheet(n,1,(u,v)=>p(u,mix(rear,front,v),-.24),umber)
  for(const [d,s] of [[rear,-1],[front,1]]){
    a.timber.sheet(n,1,(u,v)=>p(u,d,-.26*v),buff)
    for(const [y,r,tone] of [[-.046,.061,sand],[-.125,.024,seal],[-.249,.041,ochre]])
      tube(a.paint,arc(n,t=>p(t,d+s*.008,y)),r,tone,6,false)
  }
  for(const t of [0,1]){
    const end=(s:number)=>p(t,mix(rear,front,s))
    a.timber.sheet(1,1,(u,v)=>add(end(u),0,-.248*v),cedar)
    tube(a.paint,[add(end(0),0,-.051),add(end(1),0,-.051)],.053,sand,7)
    const limit=t?end(1).z:2.66
    railing(a,s=>V(end(0).x,lowDeck,mix(end(0).z,limit,s)),t?4:2,.89)
  }
  for(let j=0;j<=3;j++){
    for(const s of [-1,1]){
      const top=p(j/3,s*.595,-.153)
      pier(a,top,a.floor(top.x,top.z)-.113,.145)
      if(s===-1){
        const brace=arc(9,u=>add(top,0,-.104-1.351*(1-u)**2,-1.55*u*u))
        tube(a.timber,brace,u=>.082+.034*cos(PI*u)**4,cedar,7)
        tube(a.fine,brace.map(q=>add(q,.069)),.019,gold,5)
      }
    }
    if(j<3)arch(a,u=>p((j+u)/3),3.006,1.19)
  }
  const [start,end]=platforms[0]
  const left=(start+5.6)/10.955,right=(end+5.6)/10.955
  railing(a,t=>p(t*left,.8),6,.89)
  railing(a,t=>p(mix(right,1,t),.8),6,.89)
  railing(a,t=>p(.536+.464*t,rear+.043),6,.82)
  railing(a,t=>V(mix(-5.6,tidePlan[0].u1,t),lowDeck,2.65),2,.88)
  railing(a,t=>V(mix(tidePlan[0].u2,1.994,t),lowDeck,2.65-.536*smooth(.1,1,t)),3,.88)
  for(const t of [1/6,.5,5/6])lantern(a,p(t,.72,-.211),t===.5?.641:.812,.169)
}

// Slip straight boards beneath the round verge. Its radial wood seams
// and brass inlay then stop at the balcony's actual edge.
const landingThickness=.186
const landingTop=(i:number)=>platforms[i][4]+(i>=2&&i<=6?-.009:.006)

// Planked elbows, open only to the adjoining stairs or the threshold
// chords. The underside of each landing ties both pairs of stringers.
function landings(a:Tree){
  const [north,clock,south]=canopyRooms
  const edge=(r:number,d:number)=>sqrt((r*.973)**2-d*d)
  const gateDepth=lowerSpine(5.5/10.955).v+.75
  for(let i=0;i<platforms.length;i++){
    const [x1,x2,z1,z2,level]=platforms[i]
    const y=landingTop(i),centre=y-landingThickness/2
    const start=i===0?gateDepth:z1
    const n=Math.ceil((z2-start)/.275),width=(z2-start)/n
    for(let j=0;j<n;j++){
      const z=start+(j+.5)*width
      a.timber.beam(V(x1-.002,centre,z),V(x2+.002,centre,z),width+.001,landingThickness,j%3===1?cedar:0xc88450)
    }
    for(const z of [start+.076,z2-.076]){
      a.timber.beam(V(x1,y-.235,z),V(x2,y-.235,z),.151,.169,oak)
      a.timber.beam(V(x1-.014,y-.173,z),V(x2+.014,y-.173,z),.191,.034,honey)
    }
    const fence=(x:number,z:number,u:number,v:number)=>{
      const len=Math.hypot(x-u,z-v)
      if(len<railJoin)return // short turn shared with the curved handrail
      railing(a,t=>V(mix(x,u,t),level,mix(z,v,t)),Math.ceil(len/.85),.889)
    }
    if(i>=7){
      if(i===9){
        fence(x1,z1,x1,z2)
        fence(x1,z2,x2,z2)
        fence(x2,z1,x2,z2)
      }else{
        const x=i===7?x1:x2
        fence(x,z1,x,z2)
        fence(x1,z1,x2,z1)
        if(i===8)fence(x1,z2,x2-galleryHalf*2,z2)
      }
    }else if(i===4||i===5){
      const s=i===4?-1:1
      for(const z of [z1,z2]){
        if(i===4&&z===z1)continue
        fence(s<0?x1:x2,z,clock.u+s*edge(clock.edge,z-clock.v),z)
      }
    }else{
      const end=i===6?x2:x1
      const stop=i===3||i===6
        ?(i===3?north:south).v+edge((i===3?north:south).edge,galleryHalf)
        :i===0?lowerSpine((x1+5.6)/10.955).v+.8:z1
      fence(end,stop,end,z2)
      if(i===2){
        const reach=north.u-edge(north.edge,galleryHalf)
        fence(x1,z1,reach,z1)
        fence(-9.92,z2,reach,z2)
      }else{
        fence(x1,z2,x2,z2)
        if(i===3||i===6)fence(i===3?x2:x1,stop,i===3?x2:x1,z2-2*galleryHalf)
        if(i===0)fence(x2,lowerSpine((x2+5.6)/10.955).v+.8,x2,flights[0].v-.7)
      }
    }
  }
}

function stairs(a:Tree){
  for(const [i,f] of flights.entries()){
    const length=Math.hypot(f.endU-f.u,f.endV-f.v)
    const du=(f.endU-f.u)/length,dv=(f.endV-f.v)/length
    const stride=length/f.steps,rise=(f.top-f.y)/f.steps
    const p=(t:number,w:number,y=0)=>V(mix(f.u,f.endU,t)-w*dv,mix(f.y,f.top,t)+y,mix(f.v,f.endV,t)+w*du)
    for(let j=0;j<f.steps;j++){
      const lap=i===0&&j===0?.061:0
      const t=(j+.5)/f.steps-lap*.5/length
      // The first flight meets a curved apron. Carry the last tread
      // up to the landing finish so its corner clears the boards below.
      const top=mix(f.y,f.top,(j+1)/f.steps)+(i===0&&j===f.steps-1?.012:0)
      const cross=(t:number,extra:number,width:number,h:number,tone:number)=>{
        const l=p(t,-galleryHalf-.037),r=p(t,galleryHalf+.037)
        l.y=r.y=top+extra
        a.timber.beam(l,r,width,h,tone)
      }
      const thickness=abs(rise)+.065
      cross(t,-thickness*.5,stride+.004+lap,thickness,j%3===1?cedar:0xc77f46)
      const lip=(rise>0?j:(j+1))/f.steps-lap/length
      cross(lip,-.03,.048,.059,j%4===0?honey:buff)
    }
    for(const s of [-1,1]){
      const side=s*galleryHalf
      a.timber.beam(p(0,side,-.173),p(1,side,-.173),.133,.27,oak)
      a.timber.beam(p(0,side,-.101),p(1,side,-.101),.148,.038,gold)
      railing(a,t=>p(t,side),Math.ceil(length/.78),.889)
    }
  }
  landings(a)
}

function balcony(a:Tree,c:V3,r:number,n:number,style:number){
  const profile=[
    [.29,-.977,umber],[.488,-.693,oak],[.746,-.503,cedar],
    [.932,-.386,deep],[.984,-.292,ochre],[1,-.227,sand],[1,-.08,cedar],[.983,0,ivory],[0,0,oak]]
  const d=a.timber
  // Where a room bears directly on the lower level there is a shallow
  // boarded ceiling. The side bays still have a deep, fluted corbel.
  const depth=style===0?.169:1
  for(let j=1;j<profile.length;j++){
    const [ra,ya]=profile[j-1],[rb,yb,color]=profile[j]
    d.sheet(n*2,1,(u,v)=>band(c,u,r*mix(ra,rb,v),mix(ya,yb,v)*depth),
      (u,v)=>tint(color,.917+.165*v+.031*cos(TAU*n*u)))
  }
  for(const [s,y,z,tone] of [[.99,-.054,.046,sand],[1,-.207,.039,gold],[.965,-.306,.06,lagoon]])
    tube(a.paint,arc(n*2,u=>band(c,u,r*s,y*depth)),z*sqrt(depth),tone,6,false)
  if(style!==0)for(let j=0;j<n;j++){
    const brace=arc(5,t=>band(c,j/n,r*(.314+.637*t),-.971+.674*sin(PI*t*.5)))
    tube(a.timber,brace,t=>.087-.048*t,buff,6)
  }
  d.sheet(24,1,(u,v)=>band(c,u,r*.291*(1-v),(-.976-.163*v)*depth),cedar)
  // Wedge-shaped boards converge on the walls. Openings are cut at
  // the chords where the actual straight approach rails meet the rim.
  const rail=r*.973
  const ring=(start:number,end:number)=>railing(a,t=>radial(c,mix(start,end,t),rail),
    Math.ceil(rail*(end-start)/.78),.889)
  for(let i=0;i<2*n;i++){
    const theta=i*PI/n
    tube(a.fine,[radial(c,theta,r*.432,.003),radial(c,theta,r*.978,.003)],.009,umber,4,false)
  }
  for(const d of [.63,.916])tube(a.paint,arc(2*n,t=>band(c,t,r*d,.004)),.012,d===.63?gilt:buff,5,false)
  if(style===0){
    const front=Math.acos((3.45+galleryHalf-c.z)/rail)
    const back=Math.acos((3.45-galleryHalf-c.z)/rail)
    ring(-Math.acos((flights[3].v+galleryHalf-c.z)/rail),front)
    ring(back,1.71)
    // A plain stile fits below the clock window without a lamp passing
    // through its sill. Seat it just outside the plaster face.
    const jamb=(tidePlan[1].u2+.051-c.x)/sin(1.71)
    railing(a,t=>radial(c,1.71,mix(jamb,rail,t)),2,.889,true)
    railing(a,t=>V(mix(-3.5,-2.97,t),c.y,flights[5].v),1,.889)
  }else{
    const half=Math.asin(galleryHalf/rail)
    if(style===1){
      ring(half,1.5*PI-half)
      ring(1.5*PI+half,TAU-half)
    }else ring(half,TAU-half)
  }
}

// Splayed knee braces carry the loft porch past the dining room awning.
function loftBraces(a:Tree){
  const [,clock,lodge,loft]=tidePlan
  const [left,right,,front]=platforms[9]
  const high=loft.y-.282
  a.timber.beam(V(left+.021,high,front-.157),V(right-.021,high,front-.157),.225,.216,umber)
  for(const [base,tip] of [[lodge.u1+.109,left+.117],[lodge.u2-.109,loft.u2-.055]]){
    const support=(t:number)=>V(mix(base,tip,t),high-1.262*(1-t**1.67),mix(lodge.v2,front-.143,t))
    const spine=arc(8,support)
    a.timber.beam(V(base,high-1.353,lodge.v2+.066),V(base,high-.12,lodge.v2+.066),.155,.153,umber)
    tube(a.timber,spine,t=>.093+.052*(1-t),oak,8)
    tube(a.paint,spine.map(q=>add(q,0,-.073,.057)),.031,gilt,5)
    const foot=support(.06),cap=support(1)
    for(const p of [foot,cap]){
      a.timber.beam(add(p,-.16),add(p,.16),.268,.247,seal)
      pin(a.paint,add(p,0,0,.137),.063,.071,gold,6)
    }
    a.paint.beam(add(foot,0,-.082),add(foot,0,-.082,.132),.361,.039,sand)
  }
  // Both connector landings are tied to the sheltered rear fork.
  for(const [x,z,u] of [[-3.917,-2.823,lodge.u1-1.136],[1.68,-2.935,lodge.u2+1.796]]){
    const c=V(u,lodge.y-.239,lodge.door+.496)
    const p=V(x,clock.y+1.372,z)
    a.timber.beam(p,c,.235,.205,umber)
    a.timber.beam(add(c,0,0,-1.29),add(c,0,0,.165),.22,.206,oak)
    tube(a.paint,[add(p,0,-.086,.091),add(c,0,-.086,.091)],.023,gold,5)
  }
}

function spire(a:Tree,p:V3,h:number){
  tube(a.timber,[p,add(p,0,h*.597),add(p,.082*h,h)],u=>.126*(1.02-.81*u),gilt,9)
  pin(a.paint,add(p,0,.263*h),.176*h,.213*h,gold,9)
  pin(a.lights,add(p,.082*h,h),.073,.138,ivory,8)
  a.glow(add(p,.082*h,h),.543,gold)
  for(const s of [-1,1]){
    const line=arc(9,u=>add(p,s*.336*h*sin(u*PI),h*(.081+u*.551),.042*sin(u*TAU)))
    tube(a.fine,line,.022,gold,5)
  }
}

function roof(a:Tree,c:V3,r:number,h:number,n:number,scheme:number){
  const palette=scheme===0?[clay,ochre,scarlet,seal]:scheme===1?[honey,cedar,sand,ochre]:[deep,lagoon,jade,blue]
  const edge=(u:number,v:number,raise=0)=>{
    const t=u*TAU
    const ridges=(.5+.5*cos(t*n))*(1-v)
    const radius=r*((1-v)**1.337+.031+.023*ridges)
    const lift=.169*cos(t*n/3)*pow(1-v,4)+.053*cos(t*n)*(1-v)
    const y=h*(v**1.573-.094*sin(v*PI))+.16*ridges+lift
    return band(c,u,radius,y+raise)
  }
  for(let j=0;j<n;j++){
    const color=palette[j%palette.length]
    a.paint.sheet(5,8,(u,v)=>edge((j+u)/n,v),
      (u,v)=>tint(color,.907+.156*cos(TAU*u)+.137*v))
    tube(a.paint,arc(9,t=>edge(j/n,t,.021)),.041,scheme===0?buff:gold,6)
    const p=edge(j/n,0)
    if(j%3===0){
      const tail=add(p,.168*sin(TAU*j/n),.18,.168*cos(TAU*j/n))
      tube(a.timber,[p,tail],.067,sand,6)
      pin(a.paint,tail,.078,.106,gold,7)
    }
  }
  a.timber.sheet(n*5,1,(u,v)=>edge(u,0,-.22*v),umber)
  a.timber.sheet(n*5,1,(u,v)=>edge(u,0,-.22).lerp(c,v),cedar)
  for(const [height,size,color] of [[.011,.048,honey],[-.107,.049,lagoon],[-.192,.053,sand]]){
    tube(a.paint,arc(n*5,t=>edge(t,0,height)),size,color,6,false)
  }
  for(const v of [.497,.792]){
    tube(a.fine,arc(n*4,u=>edge(u,v,.024)),.021,gold,5,false)
  }
  spire(a,add(c,0,h-.031),.953)
}

function pavilion(a:Tree,c:V3,r:number,h:number,style:number,edge:number){
  const n=12
  balcony(a,c,edge,n,style)
  const wood=a.timber,paint=a.paint
  const pole=(u:number,t:number,k=1)=>band(c,u,r*k,h*t)
  const wall=[.0,.107,.202,.241,.814,.921,1]
  for(let j=1;j<wall.length;j++){
    const y1=wall[j-1],y2=wall[j]
    const tone=[umber,oak,lagoon,sand,indigo,clay,cedar][j]
    wood.sheet(2*n,1,(u,v)=>pole(u,mix(y1,y2,v),.884),tone)
    tube(paint,arc(n*2,u=>pole(u,y2,.913)),j%2?.057:.033,j%2?buff:gilt,6,false)
  }
  const sectors=8
  for(let j=0;j<sectors;j++){
    const angle=(j+.5)/sectors,span=1/sectors
    const v=(u:number,y:number,k=.917)=>pole(angle+u*span,y,k)
    const p=pole(angle,0,1.018)
    pier(a,add(p,0,h),p.y,.093)
    const archTop=(u:number)=>.619+.236*sin(PI*u)**.57
    for(let k=0;k<3;k++){
      const tintMain=style===2?[0x80d3c5,0x8db6e7,0x88e6d1]:[0xff9554,0xffd084,0xffbf5c]
      const shade=tintMain[(k+j)%3]
      a.glass.sheet(3,3,(u,t)=>{
        const x=.073+.854*(u+k)/3
        return v(x,mix(.265,archTop(x),t))
      },(u,y)=>tint(y>0.81?0xffe6aa:shade,.957+.186*y-.146*u))
      if(k)tube(a.fine,[v(k/3,.253,.923),v(k/3,archTop(k/3),.922)],.019,umber,5)
    }
    tube(a.fine,arc(6,u=>v(u,.582,.931)),.027,gilt,5)
    tube(paint,arc(10,t=>v(t,archTop(t),.931)),.037,sand,5)
    const arch=arc(10,u=>v(u,.674+.262*sin(PI*u)**.53,1.019))
    tube(wood,arch,.058,ivory,5)
    pin(paint,arch[5],.081,.124,gold,6)
  }
  roof(a,add(c,0,h+.117),edge*.924,style===2?1.803:1.418,9,style)
}

function galleries(a:Tree){
  lowerGallery(a)
  stairs(a)
  loftBraces(a)
  for(const room of canopyRooms){
    const c=V(room.u,room.y,room.v)
    if(room.style===0)balcony(a,c,room.edge,16,0)
    else pavilion(a,c,room.wall,room.h,room.style,room.edge)
  }
  tideFacades(a.root)
  for(const r of tidePlan){
    const n=Math.ceil((r.u2-r.u1)/.266),width=(r.u2-r.u1)/n
    for(let j=0;j<n;j++){
      const u=r.u1+width*(j+.5)
      const color=[cedar,0xba7549,0xd8925e,0xd18552][j%4]
      a.timber.beam(V(u,r.y-.084,r.v1-.005),V(u,r.y-.084,r.v2+.005),width+.001,.184,color)
    }
    for(const z of [r.v1+.165,r.v2-.165]){
      a.timber.beam(V(r.u1,r.y-.195,z),V(r.u2,r.y-.195,z),.219,.142,umber)
    }
  }
  // A fork of the western root cradles both stair turns. Each upper
  // gallery springs from a bough instead of posts planted in the road.
  // Include the rounded end cap and seat its crown halfway into the boards.
  const bearing=(i:number,u:number,v:number,r:number):Knot=>[u,landingTop(i)-landingThickness/2-r,v,r]
  limb(a,[[-4.24,3.633,-.125,.508],[-6.323,5.32,.487,.412],[-8.5,6.64,1.649,.316],
    [-9.91,7.573,2.843,.29],bearing(1,-10.608,3.365,.261)],16,12,false,2)
  limb(a,[[-8.23,6.45,1.59,.283],[-9.11,7.621,.458,.352],[-10.4,9.108,.14,.285],
    bearing(2,-10.61,.169,.21)],11,10,false,2)
  limb(a,[[-6.237,5.25,.533,.352],[-6.758,7,.872,.394],[-7.149,8.749,.645,.485],
    [-7.428,9.874,.17,.529]],12,12,false,2)
  limb(a,[[3.165,4.21,1.966,.413],[2.944,6.299,1.736,.467],
    [1.009,7.574,1.695,.431],[.512,8.881,2.162,.379]],12,14,false,2)
  for(const i of [3,4]){
    const f=flights[i]
    const bridge=(t:number)=>V(mix(f.u,f.endU,t),mix(f.y,f.top,t),f.v)
    arch(a,bridge,.685,1.25)
    for(const end of [0,1]){
      const q=bridge(end)
      const anchor=q.x< -5?-7.1:q.x>5?5.97:q.x<0?-4.41:1.089
      const path=arc(9,t=>V(mix(anchor,q.x,t),q.y-1.082+.892*t*t,mix(1.956,q.z,t)))
      tube(a.timber,path,t=>.168-.038*t,oak,8)
      tube(a.paint,path.map(p=>add(p,.123)),.026,gold,5)
    }
    lantern(a,add(bridge(.5),0,-.268,.661),.513,.124)
  }
}

// Five small cupped petals sharing a throat. These appear by the hundred
// along trailing stems so the throat and the petal rim are a single fan.
function floret(d:Draw,p:V3,r:number,hue:number,angle:number,roll:number){
  const base=d.add(p,gold)
  const x=V(cos(angle),0,-sin(angle)),z=V(sin(angle),.296,cos(angle))
  const count=r>.075?15:10
  for(let i=0;i<count;i++){
    const rim=i%(count/5)!==0
    const f=i*TAU/count+roll,s=(rim?1:.596)*r*(.974+.062*sin(roll+f*3))
    const q=p.clone().addScaledVector(x,s*cos(f)).addScaledVector(z,s*(rim?.31:.16))
    q.y+=s*.946*sin(f)
    const id=d.add(q,tint(hue,rim?.93+.157*sin(f):.592),i/count,.127)
    if(i)d.indices.push(base,id-1,id)
  }
  d.indices.push(base,base+count,base+1)
}

function mound(a:Tree,p:V3,r:number,angle:number,high=false){
  const normal=V(sin(angle),0,cos(angle)),side=V(cos(angle),0,-sin(angle))
  const seed=a.seed
  const dye=high?0xf6ffb6:0xb4dfaa
  a.shade.sheet(4,3,(u,v)=>{
    const x=2*u-1,y=2*v-1
    return p.clone().addScaledVector(side,r*x)
      .addScaledVector(up,r*(.73*y+.117*sin(x*7)))
      .addScaledVector(normal,r*(.376-.411*x*x-.189*y*y))
  },(_,v)=>tint(dye,.879+.247*v))
  for(let j=0;j<6;j++){
    const tip=p.clone().addScaledVector(side,r*(seed()*1.22-.61))
      .addScaledVector(normal,r*(.31+.275*seed()))
    tip.y+=r*(.596*seed()-.323)
    oval(a.lace,p,tip,r*(.086+.144*seed()),V(.217*seed(),1,.13),r*(.173+.233*seed()),forest,
      a.pick([0x92b83c,0x709d2d,lime,0xd1d750]),3)
  }
}

function garden(a:Tree,p:V3,r:number,angle:number,length:number,flowers:number){
  const seed=a.seed
  const place=(x:number,y:number,z:number)=>add(p,r*(cos(angle)*x+sin(angle)*z),r*y,r*(-sin(angle)*x+cos(angle)*z))
  mound(a,p,r,angle,true)
  for(let j=0;j<10;j++){
    const x=seed()*1.327-.665
    const pt=place(x,.085+.443*seed(),.452-.337*x*x)
    floret(a.lace,pt,r*(.147+.098*seed()),j===2?pearl:flowers,angle,j)
  }
  if(length<=0)return
  for(const s of [-1,1]){
    const height=length*(s<0?.746:1.007),drift=.236*seed()-.118
    const trail=(t:number)=>place(s*(.078+.211*t+.094*sin(9*t+s)+drift*t),-t*height/r,.511-.307*t+.168*sin(PI*t))
    tube(a.fine,[p,...arc(7,trail)],t=>.028*(1.018-t*.793),reed,4,false)
    for(let k=0;k<10;k++){
      const t=k/10,root=trail(t),size=(1-.521*t)*r
      const dir=angle+(k%2?.971:-.946)+.413*seed()
      const tip=radial(root,dir,.284*size,-.475*size)
      oval(a.lace,root,tip,size*.171,V(.783*sin(dir),.379,.83*cos(dir)),size*.104,pine,
        a.pick([lime,grass,reed]),2)
      if((k<6&&s>0)||k%3===2){
        floret(a.lace,radial(root,angle,.072*r),(.185+.113*seed())*size,flowers,angle+.17*sin(k),k+.5)
      }
    }
  }
}

function orchards(a:Tree){
  const seed=a.seed
  const palette=[rose,pearl,coral,pearl,peach,scarlet,pearl]
  // Stationary planters mounted over the carved rails. Loose sprays
  // catch the wind while their stems remain attached to the ledge.
  for(let j=0;j<19;j++){
    const t=(j+.5)/19
    const {u,v}=lowerSpine(t)
    if(t<.111||abs(u+.1)<1.3||u>0&&u<3.48)continue
    const p=V(u,lowDeck+.041,v+.923)
    garden(a,p,.475+.123*seed(),0,j%4===0?0:.485+.795*seed(),palette[j%7])
  }
  for(const {u:x,y,v:z,edge:r,style} of canopyRooms){
    const n=style===0?22:14
    for(let j=0;j<n;j++){
      const t=j/n,angle=t*TAU
      const c=radial(V(x,y+.036,z),angle,r+.095)
      if(!style?abs(c.z-(c.x<x?flights[3].v:3.45))<1.23:abs(c.x-x)<1.25&&c.z>z)continue
      if(style===1&&c.x<x&&abs(c.z-z)<1.25)continue
      if(cos(angle)<-.23&&j%2>0)continue
      const droop=cos(angle)<-.23?.428:.447+.694*seed()
      garden(a,c,.433+.136*seed(),angle,droop,palette[j%7])
    }
  }
  for(const [x,y,z,angle,r,trail] of [
    [-6.078,4.1,4.507,-.287,.488,.78],[-5.312,5.858,5.05,-.77,.478,.871],
    [-3.575,7.921,5.35,.13,.529,1.142],[4.551,10.033,4.221,0,.44,1.54],
    [2.731,9.303,4.204,0,.45,.826],[-5.144,9.415,4.936,0,.44,.78],
    [-4.109,12.031,-2.342,0,.624,1.288],[-3.904,13.06,-2.641,-.114,.494,.762],
    [-2.605,14.579,-3.376,-.203,.684,1.387],[3.953,15.436,1.156,0,.81,1.827],
    [4.364,15.183,-1.357,0,.562,.795],[3.695,9.662,.773,.014,.844,1.204],
    [-4.167,18.434,.812,0,1.468,2.271],[-5.899,18.751,.855,-.138,.913,2.47],
    [1.383,13.209,-3.862,PI,.926,1.51],[-2.339,12.291,-3.959,PI,1.25,2.007],
    [-2.691,5.878,-3.401,PI,.738,1.056],[2.423,5.374,-2.622,PI,.769,1.002],
    [5.462,5.004,.363,1.261,.693,1.136],[4.948,3.731,3.627,-.233,.488,.653]
  ]){
    garden(a,V(x,y,z),r,angle,trail,a.pick(palette))
  }
  // Ferns spring from the actual root seams rather than the flat deck.
  for(const [x,z,r] of [
    [-4.312,1.035,.629],[-4.213,-.532,.716],[-4.529,3.953,.642],
    [-4.057,3.093,.673],[-3.536,3.674,.731],[-2.691,3.238,.739],[-2.358,2.512,.659],
    [3.099,3.461,.723],[3.771,3.724,.691],[4.517,2.997,.562],[4.702,3.754,.641],
    [4.642,2.279,.82],[4.36,.207,.831],[4.31,-1.887,.787],[3.991,-2.892,.836],
    [1.872,-3.721,.975],[.671,-3.817,.929],[-.624,-4.378,.982],[-2.193,-3.683,.798],
    [-4.627,-3.347,.716],[-1.418,-.796,.614],[.802,-1.079,.677]
  ]){
    const p=V(x,a.floor(x,z)-.054,z)
    rosette(a.foliage,seed,p,r,10,a.pick([lime,grass,0xdbcc47]),forest,-.192,3)
    for(let j=0;j<4;j++){
      const stem=radial(p,2.4*j,.311*r,r*(.419+.581*seed()))
      a.foliage.sheet(4,1,(u,v)=>band(v?stem:p,u,.012),reed,()=>[0,0])
      floret(a.foliage,stem,r*.144,a.pick(palette),j,2*j)
    }
  }
}

// Small shelf gardens take root on exposed creases between the low
// arches. Keep the central passage and windows clear of their fronds.
function creases(a:Tree){
  garden(a,V(-5.652,6.424,2.129),.539,-PI*.5,.954,pearl)
  garden(a,V(5.402,6.409,1.881),.57,PI*.5,.826,coral)
  garden(a,V(-7.115,15.337,2.643),.512,-PI*.6,.872,pearl)
  for(const {p,angle,r} of a.seams){
    if(p.y>5.2&&p.z>1.2)continue
    mound(a,p,r,angle)
    for(let j=0;j<3;j++){
      const turn=angle+(j-1)*.745
      const tip=radial(p,turn,r*.47,r*(.373+.252*a.seed()))
      const mid=radial(p,turn,r*.227,r*.152)
      tube(a.fine,[p,mid,tip],.013,reed,4,false)
      const size=r*(.081+.042*a.seed())
      pin(a.fine,tip,size,size*1.793,j===1?ochre:honey,6)
    }
  }
}

// A flower bed marks the waterfall overlook. The two higher baskets
// hang over the edge of the loft, leaving the view over the square clear.
function baskets(a:Tree){
  const [left,right,,front,y]=platforms[9]
  for(const [x1,x2] of [[left+.082,left+1.264],[right-1.626,right-.081]]){
    const p=(t:number,h=0,z=0)=>V(mix(x1,x2,t),y+.181+h,front+.095+z)
    a.timber.beam(p(0),p(1),.272,.216,seal)
    a.paint.beam(p(-.012,.095),p(1.012,.095),.295,.054,buff)
    for(const t of [.073,.916]){
      a.timber.beam(p(t,-.249,-.164),p(t,-.065,.12),.09,.08,umber)
      pin(a.fine,p(t,0,.141),.031,.033,honey,6)
    }
    for(const [t,r,color,drape] of [[.146,.347,coral,.97],[.502,.397,pearl,.463],[.868,.353,peach,.72]])
      garden(a,p(t,.143),r,0,drape,color)
  }
  const [u1,u2,,v,deck]=platforms[3]
  const bed=(t:number,h=0,d=0)=>V(mix(u1,u2,t),deck+h,v+d)
  a.timber.beam(bed(.077,.26,.117),bed(.923,.26,.117),.292,.264,seal)
  a.paint.beam(bed(.061,.38,.117),bed(.939,.38,.117),.316,.062,cedar)
  for(let j=0;j<3;j++){
    const root=bed(.202+j*.296,.375,.095)
    garden(a,root,.312,PI,.364,j===1?coral:pearl)
    const stem=arc(9,s=>add(root,.112*sin(s*4+j*3.7),(.642-.207*j)*sin(s*1.63),.176*sin(s*3.13)-.157*s*s))
    tube(a.fine,stem,s=>.016-.009*s,reed,5)
    for(let k=0;k<4;k++){
      const h=stem[k+1],q=add(h,.16*(k%2?1:-1),.187,.053)
      oval(a.foliage,h,q,.081,face,.067,forest,lime,4)
    }
    const bud=stem[9]
    for(let k=0;k<8;k++){
      const f=k*PI/4+j
      const tip=add(bud,.104*cos(f),.095*sin(f),-.031-.038*sin(3*f))
      oval(a.fine,bud,tip,.034,face,.021,ochre,j===0?peach:ivory,4)
    }
    pin(a.fine,add(bud,0,0,-.019),.03,.027,gold,7)
  }
}

function lantern(a:Tree,hook:V3,drop:number,r:number){
  const c=add(hook,0,-drop)
  tube(a.timber,[hook,add(c,0,r)],.018,umber,5)
  pin(a.lights,c,r,r*1.467,honey,10)
  for(const s of [-1,1])collar(a.paint,add(c,0,s*r*1.291),r*.667,r*.307,gilt,8)
  for(let j=0;j<4;j++){
    tube(a.fine,arc(7,u=>radial(c,j*PI*.5+.33,r*(.643+.417*sin(PI*u)),r*2.59*(u-.5))),.013,seal,4)
  }
  pin(a.paint,add(c,0,-r*1.71),r*.295,r*.5,scarlet,7)
  a.glow(c,r*4.231,0xffac43)
}

type StallPoint=(x:number,y:number,z?:number)=>V3

// Gather the silk between the two bent spars. The last row and the
// scallop share their samples, including where one dye meets the next.
function nurseryShade(a:Tree,p:StallPoint){
  const cloth=new Draw(),width=2.536
  const hem=(x:number)=>1.846+.059*x*x-.014*sin(PI*x*4)**2
  const silk=(u:number,v:number)=>{
    const x=(u-.5)*width
    return p(x,mix(2.164+.048*x*x,hem(x),v)-.113*sin(v*PI)
      -.041*sin(PI*7*u)**2*sin(PI*v),mix(-.573,.593,v))
  }
  for(const v of [.077,.873]){
    tube(a.timber,arc(42,t=>add(silk(t,v),0,-.068)),.049,oak,8)
    for(const s of [-1,1])pin(a.paint,add(silk(s<0?0:1,v),0,-.068),.058,.068,gilt,8)
  }
  for(const s of [-1,1]){
    const x=1.073*s
    for(const v of [.077,.873]){
      const end=add(silk(.5+x/width,v),0,-.069)
      tube(a.timber,[p(x,-.038,v<.5?-.483:.448),end],.051,oak,8)
      for(const dy of [.123,.161])collar(a.paint,add(end,0,-dy),.059,.028,dy<.14?gold:seal,8)
    }
    tube(a.timber,[p(x,1.029,.44),p(x,1.517,.316),p(x,1.809,-.474)],.036,cedar,7)
  }
  for(let j=0;j<7;j++){
    const dye=[0xce4332,0xffdc8b,0xf17438,0xb9382c,0xf17438,0xffdc8b,0xce4332][j]
    const fold=(u:number)=>.8+.169*sin(u*PI)+.046*cos(u*4*PI)
    cloth.sheet(8,9,(u,v)=>silk((j+u)/7,v),(u,v)=>tint(dye,fold(u)*(.82+.28*v)))
    const flap=(u:number,v:number,d=0)=>{
      const q=silk((j+u)/7,1),s=sin(PI*u)
      const fringe=.118+.093*pow(max(0,s),.63)+(j===3?.044:j%2?.011:0)
      return add(q,-d-v*(.046+.029*s+.015*sin(PI*2*u)), -fringe*v,.017*v*sin(PI*u))
    }
    cloth.sheet(8,3,(u,v)=>flap(u,v),(u,v)=>tint(dye,fold(u)*(.86+.33*v)))
    // Dyed binding, a narrow line of resist, and a woven seed on each flap.
    for(const [k,h,tone] of [[.81,.19,deep],[.797,.045,gold],[.679,.039,ivory]]){
      cloth.sheet(8,1,(u,v)=>flap(u,k+v*h,k===.81?.004:.008),tone)
    }
    const count=j===3?7:5
    for(let i=0;i<count;i++)cloth.sheet(4,1,(u,v)=>{
      const angle=i*TAU/count+.51*u,r=.024+.133*u,w=(v-.5)*(.008+.104*sin(PI*u))
      return flap(.5+r*cos(angle)-w*sin(angle),.36+1.48*(r*sin(angle)+w*cos(angle)),.014)
    },j===1||j===5?seal:ivory)
    cloth.sheet(8,1,(u,v)=>flap(.5+.031*cos(TAU*u)*v,.36+.047*sin(TAU*u)*v,.016),gold)
  }
  for(let j=0;j<=7;j++){
    tube(cloth,arc(9,v=>silk(j/7,v)),.012,honey,5)
  }
  tube(cloth,arc(56,u=>silk(u,1)),.016,gold,6)

  // Wind is strongest at the free hem. Bake phase and stiffness once,
  // then update the embroidery and the silk as a single small buffer.
  trimPoles(cloth)
  const shade=cloth.build(a.root,'paint')
  shade.name='Tide lily silk'
  const vertices=shade.geometry.getAttribute('position')
  const rest=vertices.array.slice(),wave=new Float32Array(vertices.count*2)
  const centre=p(0,0,0)
  for(let i=0;i<vertices.count;i++){
    const x=vertices.getZ(i)-centre.z,z=centre.x-vertices.getX(i)
    const weight=smooth(.45,.65,z)*.027+.014*max(0,hem(x)+centre.y-vertices.getY(i))
    wave[i*2]=weight*cos(x*3.54)
    wave[i*2+1]=weight*sin(x*3.54)
  }
  a.animate.push((time,_,spell,eye)=>{
    if(Math.hypot(eye.x-X+centre.z,eye.z-Z-centre.x)>20)return
    const breeze=.76+.21*sin(.849*time)+spell*.28
    const c=breeze*cos(2.391*time),s=breeze*sin(2.391*time)
    for(let i=0;i<vertices.count;i++){
      const u=wave[2*i],v=wave[2*i+1]
      if(!u&&!v)continue
      vertices.setX(i,rest[3*i]+u*c+v*s)
      vertices.setY(i,rest[3*i+1]+.51*(u*s-v*c))
    }
    vertices.needsUpdate=true
  })
}

// Lacquer caps clamp a pleated paper body. The wire ribs and printed
// bands use the same swell as the lit paper, down to each tucked end.
function nurseryLamp(a:Tree,p:StallPoint,s:number){
  const c=p(s*.847,1.433,.421)
  const r=(v:number)=>.064+.052*pow(max(0,sin(v*PI)),.7)
  const surface=(u:number,v:number,d=0)=>band(c,u,r(v)+d,(v-.5)*.316)
  tube(a.timber,[add(c,0,.153),add(c,0,.393)],.012,umber,5)
  a.lights.sheet(16,14,(u,v)=>surface(u,v),(u,v)=>
    tint(v<.2||v>.8?0xff8834:0xffda77,.77+.19*sin(v*PI)+.063*cos(14*PI*v)+.023*cos(6*TAU*u)))
  for(const sign of [-1,1]){
    collar(a.paint,add(c,0,.159*sign),.073,.044,deep,10)
    collar(a.fine,add(c,0,.143*sign),.083,.015,gold,10)
    const t=sign<0?.128:.836
    a.fine.sheet(16,1,(u,v)=>surface(u,t+.036*v,.003),seal)
  }
  for(let i=0;i<6;i++)tube(a.fine,arc(8,v=>surface(i/6,v,.001)),.006,seal,4,false)
  // A red resist print is wrapped onto the unbroken front panel.
  for(let i=0;i<5;i++)a.fine.sheet(3,1,(u,v)=>{
    const angle=TAU*i/5+.53*u,r=.01+.044*u,w=(v-.5)*.038*sin(PI*u)
    return surface(.75+r*sin(angle)+w*cos(angle),.5+2.26*(r*cos(angle)-w*sin(angle)),.004)
  },clay)
  pin(a.paint,add(c,0,-.207),.028,.042,gilt,7)
  collar(a.paint,add(c,0,-.272),.038,.104,scarlet,9,.018)
  collar(a.fine,add(c,0,-.24),.023,.019,honey,8)
  a.glow(c,.4,0xffa65e)
}

// A silk shade and a counter full of sprouting pearls. The shell keeper
// is tiny enough for the table to double as its sleeping platform.
function nursery(a:Tree){
  const wood=a.timber,d=a.paint
  const c=V(2.4,lowDeck+.02,3.187)
  const p=(x:number,y:number,z=0)=>add(c,-z,y,x)
  nurseryShade(a,p)
  for(const s of [-1,1])nurseryLamp(a,p,s)

  // Pegged cedar case, with a shallow drawer beneath each group of pots.
  const board=(x:number,y:number,z:number,w:number,h:number,depth:number,tone:number)=>
    wood.beam(p(x-w/2,y,z),p(x+w/2,y,z),depth,h,tone)
  for(const z of [-.419,.241]){
    const y=z>0?.619:.692
    board(0,y,z,2.186,.061,.273,cedar)
    board(0,y-.06,z,2.105,.079,.241,umber)
    for(const x of [-.815,.815]){
      tube(wood,[p(x,-.038,z),p(x,y-.028,z)],.068,umber,8)
      collar(d,p(x,.038,z),.081,.139,deep,8,.074)
      collar(a.fine,p(x,.107,z),.08,.022,gold,8)
    }
  }
  board(0,.343,.211,1.971,.405,.229,umber)
  board(0,.181,.218,2.041,.063,.268,oak)
  for(const s of [-1,1]){
    const x=s*.704
    board(x,.37,.33,.484,.277,.052,cedar)
    board(x,.368,.364,.424,.209,.028,oak)
    tube(d,[p(x-.064,.385,.39),p(x+.064,.385,.39)],.018,gilt,6)
    for(const k of [-1,1])pin(d,p(x+k*.063,.385,.384),.023,.024,honey,7)
  }
  // A split indigo runner hangs between the drawers. The two curved
  // hems and the folded cloth share the gold sprouting-pearl device.
  tube(wood,[p(-.466,.586,.393),p(.466,.586,.393)],.023,umber,7)
  for(const s of [-1,1]){
    pin(d,p(s*.452,.586,.394),.032,.031,gold,7)
    const cloth=(u:number,v:number,d=0)=>{
      const x=s*(.006+.437*u)
      return p(x,.588-v*(.254+.114*cos(PI*u/2)),.393+.015*cos(PI*4*u+.3*v)+d)
    }
    a.paint.sheet(12,5,(u,v)=>cloth(u,v),(u,v)=>tint(0x127671,.71+.184*cos(PI*4*u+.3*v)+.19*v))
    for(const t of [.815,.89])a.fine.sheet(12,1,(u,v)=>cloth(u,t+.027*v,.004),t===.89?gold:opal)
    a.fine.sheet(12,1,(u,v)=>cloth(.087+.772*u,.639-.304*u*u+.026*v,.006),sand)
    for(let i=0;i<3;i++){
      const k=.19+.218*i
      for(const side of [-1,1])a.fine.sheet(5,1,(u,v)=>cloth(.087+.772*k+side*.117*u,
        .65-.304*k*k+(side<0?-.231:.097)*sin(.59*PI*u)+.11*(v-.5)*sin(PI*u),.012),side<0?ivory:gold)
    }
    a.fine.sheet(9,1,(u,v)=>cloth(.878+.059*cos(TAU*u)*v,.293+.083*sin(TAU*u)*v,.01),honey)
  }
  for(let j=0;j<8;j++){
    const x=[-.865,-.553,.589,.875][j%4],z=j>3?.241:-.419
    const pc=p(x,z>0?.65:.723,z)
    const color=a.pick([deep,lagoon,opal,seal])
    // Keep the foot planted on the worktop. A darker band under the lip
    // and a little warm slip along the heel frame the kiln glaze.
    a.fine.sheet(14,1,(u,v)=>band(pc,u,.089*v,.001),(_,v)=>v?umber:dark)
    const profile=[
      [.073,0,dark],[.084,.013,oak],[.087,.027,color],[.107,.058,color],
      [.125,.116,tint(color,1.61)],[.114,.146,tint(color,.56)],[.124,.15,gilt],
      [.125,.168,ivory],[.109,.18,sand],[.099,.158,umber],[0,.165,dark]
    ] as const
    const steps=profile.length-1
    d.sheet(16,steps,(u,v)=>{
      const [r,h]=profile[Math.round(v*steps)]
      return band(pc,u,r,h)
    },(u,v)=>tint(profile[Math.round(v*steps)][2],.97+.095*cos(6*TAU*u+j)+.043*sin(3*TAU*u)))
    // Curve the keeper’s sprout mark around the belly on the same two
    // rings as the glaze. A thin line of slip runs around each side.
    const stamp=(angle:number,y:number)=>radial(pc,1.5*PI+angle,.109+.018*(y-.058)/.058,y)
    a.fine.sheet(10,1,(u,v)=>stamp(.137*v*sin(TAU*u),.09+.016*v*cos(TAU*u)),honey)
    for(const s of [-1,1]){
      a.fine.sheet(6,1,(u,v)=>stamp(s*(.158+.444*u),.08+.027*u+.03*(v-.5)*sin(PI*u)),ivory)
      a.fine.sheet(5,1,(u,v)=>stamp(s*(.233+.904*u),.065+.017*u*u+.005*v),gold)
    }
    // A few flakes of light bark sit on the dark soil, just inside
    // the rim. Fold each one so a raised edge picks up the lantern.
    for(let i=0;i<3;i++){
      const a0=i*2.4+j,chip=radial(pc,a0,.072,.16)
      a.fine.sheet(5,1,(u,v)=>radial(chip,a0+TAU*u,.009*v,.005-.006*v),(_,v)=>v?umber:buff)
    }
    // Two whorls grow above the rim and below the blossom. Draw the
    // same four variations per leaf as the other rosettes on this tree.
    const spin=a.seed()*TAU
    for(let i=0;i<6;i++){
      const angle=spin+i*TAU/6+.21*a.seed()
      const length=(i%2?.079:.121)+.021*a.seed()
      const tip=radial(pc,angle,length,.184+.014*a.seed())
      oval(a.lace,add(pc,0,.184),tip,length*.315,up,.027,forest,tint(0xc6df4e,.66+.42*a.seed()),5)
    }
    // Each cup opens at a different angle. Overlapping petals curl
    // away from a single luminous grain, with a warm fold along the rim.
    const bud=add(pc,.008*cos(j*3.6),.321+.019*sin(j*2.886),.017*sin(j*4.12))
    const hue=[0xff3548,0xff4f78,0xdb468b,0xff6728][j%4]
    tube(d,[add(pc,0,.151),add(bud,0,-.056)],.016,reed,6,false)
    a.lights.egg(bud,[.055,.066,.055],(u,v)=>col(0xff952f).lerp(col(pearl),
      smooth(.39,.86,v)+.085*cos(5*TAU*u)*sin(PI*v)),12,6,undefined,(p,u,v)=>{
      const k=1+.034*cos(TAU*5*u)-.29*max(v-.5,0)
      p.x*=k;p.z*=k
    })
    for(let i=0;i<5;i++){
      const a0=i*TAU/5+j*1.5,flare=.024+.014*sin(2.86*j+2.4*i)
      d.sheet(6,5,(u,v)=>{
        const tip=sin(PI*u)**.77
        const angle=a0+(2*u-1)*(.643+.114*sin(PI*v))+.31*v
        const r=.018+.05*sin(.67*PI*v)+flare*v*v+.011*(u-.5)*v+.011*tip*v**3
        return radial(bud,angle,r,-.078+v*(.064+.048*tip+.014*cos(a0)))
      },(u,v)=>col(hue).lerp(col(v===1?0xffdf79:coral),v**2)
        .multiplyScalar((.53+1.02*v)*(.71+.41*sin(PI*u)+.093*cos(4*PI*u))))
    }
  }
  // A low footstool between the two rows keeps the keeper clear of
  // the seedlings and puts the little hands level with the front shelf.
  collar(wood,p(-.017,.227,-.092),.173,.558,umber,10,.113)
  collar(d,p(-.017,.479,-.092),.182,.092,scarlet,10)
  a.animate.push(seedKeeper(a.root,p(-.017,0,-.083),X,Z,trimPoles))
}

// A warm little opening cut into the shaded main root, visible through
// the big central arch. Its spiral echoes the window in the high hall.
function windowSeat(a:Tree){
  const p=V(-.368,3.114,-.432),r=.856
  const opening=(u:number,k:number,z:number)=>add(p,r*k*cos(TAU*u),r*k*sin(TAU*u),z)
  a.timber.sheet(32,1,(u,v)=>opening(u,1.062,-.919*v),umber)
  for(const [k,z,size,tone] of [[1.028,0,.129,oak],[.931,.096,.055,honey],[.843,.064,.056,seal]]){
    a.paint.ring(add(p,0,0,z),face,r*k,size,tone,32,7)
  }
  for(let j=0;j<10;j++){
    const fan=(t:number)=>(j+t)/10
    a.glass.sheet(4,4,(u,v)=>opening(fan(u),.847*v,.041),
      (_,v)=>v>.71?(j%2?0xffc561:0xff9954):v<.31?0xfff1aa:honey)
    tube(a.timber,arc(8,v=>opening(fan(.429*sin(PI*v)),.838*v,.069)),.027,mulberry,6)
  }
  a.paint.ring(add(p,0,0,.092),face,.361,.043,gilt,19,5)
  pin(a.paint,add(p,0,0,.082),.129,.129,gold,8)
  tube(a.fine,arc(29,t=>opening(1.497*t,.046+.324*t,.173+.055*(1-t))),.021,lagoon,6)
  a.glow(add(p,0,0,.189),1.173,0xffb95d)
  a.timber.beam(add(p,-1.109,-.948,-.163),add(p,1.109,-.948,-.163),.857,.115,oak)
  for(const s of [-1,1]){
    tube(a.timber,[add(p,s*.572,-1.519,-.644),add(p,s*.796,-.971,.123)],.092,umber,7)
    garden(a,add(p,.683*s,-.905,.174),.319,s*.517,.312,s>0?pearl:coral)
    a.block(add(p,s*.688,0,-.112),.412)
  }
  a.block(add(p,0,0,-.115),.535)
  for(let j=-1;j<=1;j++) {
    const q=add(p,.238*j,-.888,.173)
    collar(a.paint,add(q,0,.09),.099,.187,j===0?lagoon:seal,9,.12)
    collar(a.paint,add(q,0,.173),.13,.049,sand,9)
    rosette(a.lace,a.seed,add(q,0,.178),.211,7,lime,pine,-.417,4)
  }
}

// The shell swings from a single point. Its chime wakes the flower's
// pollen and sends a warm ripple into the panes above.
function chime(a:Tree){
  const base=V(1.703,3.585,4.261)
  const mount=add(base,-.793,.198,.048)
  for(const y of [-.204,.085]){
    collar(a.paint,add(base,0,y),.191,.089,lagoon,10)
    for(const s of [-1,1])pin(a.paint,add(base,s*.083,y,.169),.026,.026,gold,7)
  }
  tube(a.timber,arc(12,spline([add(base,0,-.209),add(base,-.167,.016),add(base,-.497,.251),
    add(mount,-.094,.045),mount])),.053,oak,8)
  tube(a.paint,arc(11,t=>add(base,-.504*t,-.082+.31*t-.06*sin(t*PI),.036)),.026,gilt,6)
  a.paint.ring(mount,face,.094,.021,gold,14,5)
  const pivot=at(a.root,mount)
  const body=new Draw(),lamp=new Draw()
  tube(body,[V(0,-.071,0),V(0,-.52,0)],.019,seal,6)
  pin(body,V(0,-.323,0),.064,.098,opal,8)
  pin(body,V(0,-.469,0),.105,.115,gold,9)
  const shell=(u:number,v:number)=>{
    const r=.069+.169*sqrt(v)+.067*pow(v,5)+.016*sin(7*u*TAU)*v
    return V(r*sin(u*TAU),-.504-.583*v+.052*cos(7*u*TAU)*v*v,r*cos(u*TAU))
  }
  body.sheet(42,12,shell,(u,v)=>v>.951?gold:tint(v<.191?gold:v>.79?lagoon:0x308080,.835+.206*cos(7*u*TAU)))
  for(let j=0;j<7;j++){
    tube(body,arc(7,t=>shell(j/7,t)),.011,sand,5)
    const p=shell((j+.5)/7,.668)
    pin(body,p,.027,.068,ivory,6)
  }
  tube(body,arc(42,u=>shell(u,1)),.026,gold,6,false)
  // A second joint, inside the crown, gives the clapper a shorter
  // period than the shell. The glass is narrow enough to clear the lip.
  tube(lamp,[V(),V(0,-.782,0)],.013,indigo,6)
  lamp.egg([0,-.661,0],[.128,.199,.128],(u,v)=>tint(0xffc951,.519+.265*cos(u*TAU)+.384*v),16,9)
  lamp.egg([-.046,-.622,.115],[.018,.061,.014],ivory,9,5)
  pin(lamp,V(0,-.873,0),.079,.061,scarlet,9)
  trimPoles(body)
  trimPoles(lamp)
  body.build(pivot,'paint').name='The flower bell'
  const clapper=lamp.build(pivot,'sun',false,false)
  clapper.name='Bell heart'
  clapper.position.y=-.542
  const anchor=at(pivot,[0,-1.056,0])
  anchor.name='Ring the flower bell'
  a.block(mount,.467)
  a.block(base.clone().lerp(mount,.52),.121)
  let focused=false,struck=-100
  // Re-striking a moving bell changes its angular velocity without
  // teleporting it back to rest or allowing repeated input to build energy.
  function oscillator(frequency:number,limit:number){
    let x=0,kick=0
    const angle=(age:number)=>age<0||age>=7?0:
      Math.exp(-.914*age)*(x*cos(frequency*age)+kick*sin(frequency*age))
    return {angle,hit:(age:number)=>{
      x=angle(age)
      kick=sqrt(max(0,limit*limit-x*x))
    }}
  }
  const swing=oscillator(8.87,.245),ring=oscillator(13.19,.154)
  a.w.addAction({anchor,reach:3.06,radius:.374,focus:f=>{focused=f},use:()=>{
    const age=a.time-struck
    if(age<.758)return
    swing.hit(age)
    ring.hit(age)
    struck=a.time
    if(a.time-a.last>=5.165)a.last=a.time
    a.w.sound('chime',anchor.getWorldPosition(V()))
  }})
  a.animate.push(t=>{
    const age=t-struck,arc=swing.angle(age),echo=ring.angle(age)
    pivot.rotation.set(.023*sin(3.37*t)+arc*.81,.093*sin(t),.031*cos(t*2.28)-arc)
    clapper.rotation.set(-echo*.636-.014*sin(t*3.37),0,echo-.026*cos(2.28*t))
    const k=focused?.057+.034*sin(t*6):0
    pivot.scale.set(1+k,1,1+k)
  })
  // A strand of rising pollen traces the path from the hand bell up to
  // the lily. Write directly into a single, unlit buffer only while active.
  const trail=new T.CatmullRomCurve3([
    add(mount,0,-1.199),V(.369,3.969,4.819),V(-.245,6.497,5.042),
    V(-.629,9.463,5.502),V(-1.016,11.061,4.779),V(.213,13.147,4.926),
    V(2.56,15.158,5.381),V(3.79,17.784,6.591),V(3.672,20.481,4.163)])
  const beads=new Draw(),count=39
  for(let j=0;j<count;j++){
    const r=.027+.037*(.49+.51*sin(2.383*j))**2
    mote(beads,V(),r,j%3?0xffed74:pearl)
  }
  trimPoles(beads)
  const mist=beads.build(a.root,'sun',false,false)
  mist.name='Chime pollen'
  mist.visible=false
  mist.geometry.boundingSphere=new T.Sphere(V(1.31,11.5,4.613),11.92)
  const v=mist.geometry.getAttribute('position'),step=beads.count/count
  const point=V()
  a.animate.push(t=>{
    const age=t-a.last
    mist.visible=age>0&&age<5.165
    if(!mist.visible)return
    for(let j=0;j<count;j++){
      const u=clamp((age-j*.036)/3.787),angle=31*u+j*.715
      trail.getPoint(u,point)
      const size=smooth(.001,.085,u)*(1-smooth(.896,1,u))
      const spread=size*(.135+.458*u)
      point.x+=sin(angle)*spread
      point.z+=cos(angle)*spread*.691
      point.z=min(point.z,5.212+smooth(8.113,9.314,point.y)*2)
      for(let k=j*step;k<(j+1)*step;k++){
        v.setXYZ(k,point.x+beads.pos[3*k]*size,point.y+beads.pos[3*k+1]*size,point.z+beads.pos[3*k+2]*size)
      }
    }
    v.needsUpdate=true
  })
}

export function arbor(w:World,bounds:Boundaries):Update {
  const a=new Tree(w,bounds)
  roots(a)
  canopy(a)
  galleries(a)
  const rooms=tideRooms(a.root,w)
  a.seed=random(29832)
  orchards(a)
  nursery(a)
  windowSeat(a)
  creases(a)
  baskets(a)
  chime(a)
  const update=a.finish()
  return (time,dt,eye)=>{
    update(time,dt,eye)
    rooms(time,dt,eye)
  }
}
