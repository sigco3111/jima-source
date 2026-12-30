import * as T from 'three'
import {houseRoof,roofPoint,attic,joist,eaveRaise} from './harbor-roof.ts'
import {upperLevel,upperWindows,rearLoft,rearLoftX,rearLoftBack} from './home-plan.ts'
import {harborEntry} from './harbor-entry.ts'
import {upperWalls} from './harbor-upper.ts'
import {CasementGlass} from './casement.ts'
import {washPane} from './harbor-glass.ts'
import {shelter,streetGlass} from './harbor-porch.ts'
import {villagePaint} from './village-paint.ts'
import {homeDistance} from './haven-distance.ts'
import {distanceFade} from './visibility.ts'
import {fitNormals} from './fit-normals.ts'
import {visibleSurface} from './visible-surface.ts'
import {Draw, V, at, col, material, tint, type Hue} from './shape.ts'
import {rosette, oval} from './botany.ts'
import {TAU, clamp, mix, smooth, random} from './math.ts'
import {skyPhase} from './atmosphere.ts'
import {dressOrchard} from './orchard.ts'
import {EXPANSE} from './map.ts'
import {doors,deckLevel} from './thresholds.ts'
import type {Boundaries} from './walk.ts'
import type {Update, World} from './world.ts'

const {sin,cos,PI,sqrt,abs,max,floor,pow}=Math
const up=V(0,1,0), front=V(0,0,1)
const amber=0xde9d4e, ivory=0xf7e6c4, dark=0x432e29, umber=0x573933
const cedar=0x8f5e39, copper=0x835032, cord=0xcda871, rust=0xac4934
const planks=[0x8c5333,0xae7546,0x8c5839,0xa8633b,0x855535,0xac7b4d,0x975133]
const embers=[0x865443,0x744337,0x935b42,0x89553a,0x86593f,0x91543e]
const iris=[0x435557,0x4b625b,0x576951,0x56695b,0x687262,0x456057]
type Yard = {name:string,x:number,z:number,angle:number,accent:number}
type Path = (u:number)=>T.Vector3
const curve=(n:number,f:Path)=>Array.from({length:n+1},(_,i)=>f(i/n))
const radial=(a:number,r:number,y:number,z=0)=>V(r*sin(a),y,r*cos(a)+z)
const plus=(p:T.Vector3,x=0,y=0,z=0)=>p.clone().add(V(x,y,z))

// A narrow seam or a spar. Following the points directly keeps timber on
// the shaped hull and lets the grain continue across all the little bends.
function trim(d:Draw, path:T.Vector3[],radius:number,colour:Hue,sides=6) {
  if(radius<.026)sides=Math.min(sides,3)
  else if(radius<.053)sides=Math.min(sides,4)
  else if(radius<.08)sides=Math.min(sides,5)
  const n=path.length-1
  let dist=0
  const normal=V(),cross=V()
  const start=d.count
  for(let j=0;j<=n;j++){
    const p=path[j]
    const dir=path[Math.min(j+1,n)].clone().sub(path[max(0,j-1)]).normalize()
    if(j===0) normal.crossVectors(dir,abs(dir.y)<.94?up:front).normalize()
    else {
      dist+=p.distanceTo(path[j-1])
      normal.addScaledVector(dir,-normal.dot(dir)).normalize()
    }
    cross.crossVectors(dir,normal)
    for(let i=0;i<sides;i++){
      const a=i*TAU/sides
      const q=p.clone().addScaledVector(normal,radius*cos(a)).addScaledVector(cross,radius*sin(a))
      const k=d.add(q,colour,dist*.41,i/sides)
      if(j){
        const adj=i===sides-1?k+1-sides:k+1
        d.quad(k-sides,adj-sides,adj,k)
      }
    }
  }
  for(let i=1;i<sides-1;i++){
    const end=start+n*sides
    d.indices.push(start,start+i+1,start+i,end,end+i,end+i+1)
  }
}

// Sheets that taper to a single point (petals, round glass, turned pots)
// only need a triangle at that edge. Discard the collapsed half-quad
// before the buffers are uploaded or their normals are accumulated.
function taperTips(d:Draw) {
  const pos=d.pos, index=d.indices
  const same=(i:number,j:number)=>abs(pos[i]-pos[j])+abs(pos[i+1]-pos[j+1])+abs(pos[i+2]-pos[j+2])<1e-8
  let n=0
  for(let i=0;i<index.length;i+=3){
    const a=index[i],b=index[i+1],c=index[i+2]
    if(same(3*a,3*b)||same(3*a,3*c)||same(3*b,3*c))continue
    index[n++]=a;index[n++]=b;index[n++]=c
  }
  index.length=n
}

class House {
  root:T.Group
  bounds:Boundaries
  yard:Yard
  device?:(time:number)=>void
  wood=new Draw()
  paint=new Draw()
  plants=new Draw()
  lamp=new Draw()
  windows=new Draw()
  shutters=new Draw()
  cloth=new Draw()
  halos=new Draw()
  seed:()=>number
  constructor(w:World,bounds:Boundaries,yard:Yard,floorY=w.ground(yard.x,yard.z)) {
    this.bounds=bounds
    this.yard=yard
    this.seed=random(1421+yard.x*91)
    this.root=at(w.root,[yard.x,floorY,yard.z],yard.angle)
    this.root.name=yard.name
  }
  colour(swatches=planks){return swatches[floor(this.seed()*swatches.length)]}
  block(x:number,z:number,r:number){
    const {x:cx,z:cz,angle:a}=this.yard
    this.bounds.block(cx+x*cos(a)+z*sin(a),cz+z*cos(a)-x*sin(a),r)
  }
  halo(p:T.Vector3,r:number,hue:Hue,axis=front){
    const tangent=V().crossVectors(up,axis).normalize()
    this.halos.sheet(10,3,(u,v)=>p.clone().addScaledVector(tangent,sin(u*TAU)*v*r)
      .addScaledVector(up,cos(u*TAU)*v*r),(_,v)=>tint(hue,(1-v)**2))
  }
  finish(id=-1){
    for(const d of [this.wood,this.paint,this.plants,this.lamp,this.halos,this.cloth])taperTips(d)
    if(this.wood.count)this.wood.build(this.root,'wood')
    this.paint.build(this.root,'paint')
    if(this.plants.count)this.plants.build(this.root,'leaves',false)
    const glow=material('sun')
    this.lamp.build(this.root,glow,false,false)
    const light=material('sun')
    light.blending=T.AdditiveBlending
    light.transparent=true
    light.depthWrite=false
    light.forceSinglePass=true
    const flare=this.halos.build(this.root,light,false,false)
    flare.renderOrder=3
    if(this.windows.count){
      const clear=new CasementGlass()
      const glazed=this.windows.build(this.root,clear,false,false)
      glazed.name='Clear upper sashes'
      glazed.renderOrder=1
    }
    if(id>=0){
      const shade=this.shutters.build(this.root,'paint',false,false)
      shade.name='haven-shutters-'+id
      villagePaint(this.root)
    }
    const cloth=this.cloth.build(this.root,'paint',false)
    const xyz=cloth.geometry.getAttribute('position') as T.BufferAttribute
    const positions=xyz.array.slice()
    const strength=cloth.geometry.getAttribute('uv')
    xyz.setUsage(T.DynamicDrawUsage)
    cloth.geometry.computeBoundingSphere()
    cloth.geometry.boundingSphere!.radius+=.2
    const {angle:a,x,z}=this.yard, device=this.device
    const c=cos(a), s=sin(a)
    // Cache the fixed phase at each stitch. The entire rig then needs
    // only two moving sine waves, independent of its number of panels.
    const weight=new Float32Array(xyz.count*5)
    for(let i=0;i<xyz.count;i++){
      const k=i*5, u=strength.getX(i), v=strength.getY(i)
      const first=u*6.7+positions[i*3+1]*2.2,second=u*11+z
      weight[k]=v
      weight[k+1]=v*sin(first);weight[k+2]=v*cos(first)
      weight[k+3]=.41*v*sin(second);weight[k+4]=.41*v*cos(second)
    }
    const sample=visibleSurface(cloth,time=>{
      const wind=1+.33*sin(time*1.43+.91*x)+.19*cos(time*3.61+z)
      const ca=cos(time*3.37),sa=sin(time*3.37),cb=cos(time*4.37),sb=sin(time*4.37)
      for(let i=0;i<xyz.count;i++){
        const p=i*3,k=i*5,v=weight[k]
        const billow=weight[k+1]*ca+weight[k+2]*sa+weight[k+3]*cb-weight[k+4]*sb
        const dx=-wind*v*.045+.017*billow, dz=.083*billow+.056*wind*v
        xyz.setXYZ(i,positions[p]+dx*c-dz*s,positions[p+1]+.06*billow,positions[p+2]+dx*s+dz*c)
      }
      xyz.needsUpdate=true
      fitNormals(cloth.geometry)
    })
    return function flutter(time:number,evening:number){
      device?.(time)
      const brightness=.86+.14*evening+.018*cos(time*3.72+z)+.009*sin(time*9.2+x)
      glow.color.setRGB(brightness,brightness*(.95-.17*evening),brightness*(1-.57*evening))
      light.opacity=(.082+.584*evening)*brightness
      sample(time)
    }
  }
}

// Overlapping fish scales, including the shadow cast by the curled ends.
// The two halves of each scale catch different amounts of the sky.
function scales(h:House,rows:number,n:number,scheme:number[],point:(a:number,f:number)=>T.Vector3){
  const {wood,paint,seed}=h
  wood.sheet(n,rows,(u,v)=>point(u*TAU,v),umber,(u,v)=>[u*4,v])
  const rim=curve(n*2,u=>point(u*TAU,1))
  trim(wood,rim,.092,copper,8)
  trim(paint,rim.map(p=>plus(p,0,-.081,0)),.031,cord,5)
  for(let band=0;band<rows;band++){
    const m=max(8,n-2*floor((rows-1-band)*.89))
    for(let j=0;j<m;j++){
      const hue=h.colour(scheme)
      const dip=.108+.169*seed(),rise=seed()*.016
      const tile=(u:number,v:number)=>{
        const a=TAU*(j+u+(band%2)*.5)/m
        const lip=sin(u*PI)
        const f=(band+v*(1.05+dip*lip))/rows
        return point(a,f).add(V(0,.044+rise+.054*v+.022*lip,0))
      }
      paint.sheet(4,2,tile,(u,v)=>tint(hue,.76+.27*sin(u*PI)+.12*v+.08*(band/rows)))
      paint.sheet(4,1,(u,v)=>tile(u,1).add(V(0,-.062*v,0)),(_,v)=>tint(hue,.52-.34*v))
      if(seed()<.62)paint.sheet(2,1,(u,v)=>tile(.26+.47*u,.943+.047*v).add(V(0,.005,0)),tint(hue,1.57))
    }
  }
}

// Turned plates, gallery drums and lantern caps have a sharp lip. Sharing
// the rim vertices with the discs lets their much larger triangles pull
// the normals of the flared sides through the surface at grazing angles.
function turned(d:Draw,a:T.Vector3,b:T.Vector3,r:number,s:number,hue:Hue,n:number){
  const first=d.count
  d.stroke([a,b],[r,s],hue,n,1,1,false)
  for(const end of [0,1]){
    const centre=d.add(end?b:a,hue,.5,.5)
    const start=first+end*(n+1)
    for(let i=0;i<=n;i++){
      const phi=i*TAU/n
      const v=d.add(V().fromArray(d.pos,3*(start+i)),hue,.5+.5*cos(phi),.5+.5*sin(phi))
      if(i)d.indices.push(centre,end?v-1:v,end?v:v-1)
    }
  }
}

// Every window has a bevel, an inner copper bead and a separate warm pane.
function eye(h:House,p:T.Vector3,n:T.Vector3,r:number,glass=0xffbe53) {
  const x=V().crossVectors(up,n).normalize()
  const at=(u:number,v:number,d:number)=>p.clone().addScaledVector(x,u*r).addScaledVector(up,v*r).addScaledVector(n,d*r)
  const steps=r>.4?36:24
  turned(h.wood,at(0,0,-.57),at(0,0,-.08),r*1.03,r*1.15,umber,steps)
  h.wood.ring(p,n,r,r*.157,cedar,steps,7)
  h.paint.ring(at(0,0,.087),n,r*.89,r*.068,amber,steps,6)
  h.lamp.sheet(steps,2,(u,v)=>at(sin(TAU*u)*v*.91,cos(TAU*u)*v*.91,.024+.035*(1-v)),
    (u,v)=>col(glass).lerp(col(0xfff3bc),clamp(.4+v*cos(u*TAU)*.39)).multiplyScalar(1-.26*v))
  h.wood.beam(at(-.87,.04,.14),at(.87,.04,.14),.102*r,.118*r,copper,n)
  h.wood.beam(at(0,-.91,.14),at(0,.91,.14),.111*r,.109*r,copper,n)
  for(let i=0;i<4;i++){
    const a=(i+.5)*PI*.5
    h.paint.egg(at(cos(a),sin(a),.153),[.021,.021,.021],amber,5,2)
  }
  h.halo(at(0,0,.22),r*1.67,glass,n)
}

function hangingLight(h:House,top:T.Vector3,len:number,r=.145) {
  const base=plus(top,0,-len,0)
  const at=(y:number)=>plus(base,0,y*r,0)
  trim(h.paint,[top,at(1.32)],.011,0x614334,5)
  const glass=(a:number,t:number)=>{
    const w=r*(.612+.32*sin(t*PI))*(1+.036*sin(a*8))
    return plus(base,w*cos(a),r*2.53*(t-.5),w*sin(a))
  }
  h.lamp.sheet(16,8,(u,v)=>glass(u*TAU,v),
    (u,v)=>col(0xc46d35).lerp(col(0xffefa6),sin(v*PI)**.73).multiplyScalar(.925+.075*cos(u*8*PI)))
  for(const s of [-1,1]){
    turned(h.wood,at(1.37*s),at(1.21*s),r*.57,r*.82,umber,10)
    h.paint.ring(at(1.204*s),up,r*.72,.011,amber,12,4)
    h.paint.ring(at(1.384*s),up,r*.554,.009,0xa9703d,12,4)
  }
  for(let i=0;i<8;i++)trim(h.paint,curve(8,t=>glass(i*PI*.25+.16,t)),.007,copper,4)
  h.paint.stroke([at(-1.378),at(-1.754)],[.037,.026,.011],copper,8,2)
  h.paint.ring(at(-1.735),front,.031,.009,amber,9,4)
  h.paint.stroke([at(-1.937),at(-2.273)],[.014,.024,.011],0x398574,8,2)
  h.halo(plus(base,0,0,r*.99),r*2.83,0xff902b)
}

function planter(h:House,p:T.Vector3,r:number,petals:number) {
  const {paint,plants,seed}=h
  const finish=h.colour([0x477873,0xa5543a,0xc78b48,0x746252])
  const facets=r>.28?24:16,phase=p.x*7.49
  const width=(v:number)=>r*(.58+.39*sin(v*PI*.93)+.13*v)
  const pot=(u:number,v:number,slip=0)=>{
    const w=width(v)+r*slip
    return plus(p,sin(u*TAU)*w,v*r*1.71,cos(u*TAU)*w)
  }
  paint.sheet(facets,9,pot,(u,v)=>tint(finish,(.48+.72*v)
    *(.974+.054*cos(TAU*u*5+phase)+.036*sin(TAU*u*7+14*v))))
  const scallop=finish===0xc78b48 || finish===0x477873
  paint.sheet(facets,2,(u,v)=>pot(u,.596+.039*v+(scallop?.034*cos(u*TAU*4):.008),.009),
    (u,v)=>tint(0xedd4aa,.872+.137*v+.062*cos(u*TAU*5+phase)))
  for(const t of [.128,.835])
    paint.sheet(facets,1,(u,v)=>pot(u,t+.017*(v-.5),.012),0xb79259)
  const crown=plus(p,0,1.66*r,0)
  paint.ring(crown,up,r*.795,.095*r,cord,facets,5)
  const soil=paint.add(plus(crown,0,.017),dark)
  for(let i=0;i<facets;i++){
    paint.add(crown.clone().add(radial(i*TAU/facets,r*.78,0)),dark)
    paint.indices.push(soil,soil+1+i,soil+1+(i+1)%facets)
  }
  rosette(plants,seed,crown,r*1.42,10,0xa5bd4f,0x165144,.021,5)
  for(let i=0;i<3;i++){
    const a=i*2.4+.46*sin(phase)
    const tip=plus(crown,cos(a)*r*.87,r*(1.02+.86*seed()),sin(a)*r*.84)
    const stem=curve(4,t=>plus(crown.clone().lerp(tip,t),r*.15*sin(PI*t)*cos(a),0,-r*.21*sin(PI*t)))
    trim(paint,stem,r*.027,0x2d6440,3)
    const branch=stem[2]
    oval(plants,branch,plus(branch,cos(a)*r*.58,r*.29,sin(a)*r*.38),r*.19,front,.034,0x337243,0xb9ce5e,5)

    // The bell faces the garden path. Five scallops flare out of a narrow
    // throat and roll back at the tips, leaving the pollen in the light.
    const n=V(.64*cos(a),.49+.24*sin(a),.81).normalize()
    const side=V().crossVectors(up,n).normalize(),rise=V().crossVectors(n,side)
    const size=r*(.42+.065*sin(phase+i)),flame=col(petals),edge=flame.clone().lerp(col(0xffdfad),.49)
    plants.sheet(20,4,(u,v)=>{
      const turn=u*TAU,fold=.5-.5*cos(turn*5),yaw=turn+a
      const w=size*(.102+.898*v)*mix(1,.76+.24*fold,v*v)
      return tip.clone().addScaledVector(side,w*sin(yaw)).addScaledVector(rise,w*cos(yaw))
        .addScaledVector(n,size*(.78*sin(2.16*v)-.21*v*v*fold))
    },(u,v)=>col(0xbf4c29).lerp(flame,smooth(.04,.61,v)).lerp(edge,smooth(.62,1,v))
      .multiplyScalar(1-.19*cos(u*TAU*5)))
    const center=tip.clone().addScaledVector(n,size*.415)
    paint.egg(center,[.235*size,.225*size,.23*size],(_,v)=>tint(0xffb334,.62+v),7,4)
  }
}

function trail(h:House,p:T.Vector3,length:number,weight:number) {
  const shape=(t:number)=>plus(p,.094*sin(6.5*t+weight),-length*t,.096*sin(PI*t)+.06*cos(t*7.1))
  h.plants.sheet(3,7,(u,v)=>plus(shape(v),.018*sin(u*TAU),0,.018*cos(u*TAU)),0x356242,(u,v)=>[u,.21*v])
  for(let i=0;i<10;i++){
    const at=shape(i/10),dir=i%2?1:-1,r=(.241-.116*i/10)*weight
    oval(h.plants,at,plus(at,r*dir,-.78*r,.08),.44*r,front,.062,0x337243,i%3?0xa0c841:0xd9d94d,3)
  }
}

// A low, curved midrib between two unequal leaf margins. Seven triangles
// give the little shaded leaves a curled tip without a rigid diamond edge.
const margins=[
  [0,0,0,0],[-.716,.137,.086,.104],[-.909,.396,.282,.32],[-.586,.694,.126,.533],
  [.124,1,-.023,.883],[.817,.583,.173,.771],[.914,.231,.016,.386]
]
function ivy(d:Draw,a:T.Vector3,b:T.Vector3,w:number,n:T.Vector3,hue:number){
  const dir=b.clone().sub(a),left=V().crossVectors(dir,n).normalize()
  const normal=V().crossVectors(left,dir).normalize()
  const tone=col(0x17442e),bright=col(hue)
  const point=(u:number,v:number,y:number)=>a.clone().addScaledVector(dir,v)
    .addScaledVector(left,w*u).addScaledVector(normal,y*w)
  const mid=d.add(point(.05,.411,.657),tone.clone().lerp(bright,.58),.512,.345)
  for(let i=0;i<margins.length;i++){
    const [u,v,y,light]=margins[i]
    const j=d.add(point(u,v,y),tone.clone().lerp(bright,light),u*.469+.5,v*.346)
    d.indices.push(mid,j,mid+1+(i+1)%margins.length)
  }
}

// Clumps of salt roses grow through the eaves. Dark tendrils hang
// behind the flowers. The turned-back edges let sunlight through.
function roses(h:House,p:T.Vector3,n:T.Vector3,w:number,drop:number,dye:number,count=9) {
  const {plants,seed}=h
  const axis=V().crossVectors(up,n).normalize()
  const path=(t:number)=>p.clone().addScaledVector(axis,w*(t-.5))
    .addScaledVector(n,.031+.092*sin(PI*t)).addScaledVector(up,.031+.083*sin(7.4*t))
  plants.sheet(14,3,(u,v)=>path(u).addScaledVector(n,.092*sin(v*PI)-.065)
    .addScaledVector(up,(v-.57)*(.296+.095*sin(19*u)+.058*sin(31*u))),
    (u,v)=>col(0x174635).lerp(col(0x548438),v).multiplyScalar(.899+.153*cos(39*u)),(u,v)=>[u,v*.18])
  for(let j=0;j<3;j++){
    const v=(j+.58)/3,len=drop*(.61+.33*seed())
    const branch=(t:number)=>path(v).addScaledVector(up,-len*t).addScaledVector(axis,.061*sin(8*t+j))
      .addScaledVector(n,.162*smooth(0,.23,t)-.036*t)
    h.plants.sheet(3,5,(u,v)=>plus(branch(v),.014*cos(TAU*u),0,.014*sin(TAU*u)),0x305b3a,
      (u,v)=>[u,.32*v])
    for(let i=0;i<5;i++){
      const q=branch(i/5)
      ivy(plants,q,plus(q,0,-.132).addScaledVector(n,.065).addScaledVector(axis,i%2?.151:-.146),
        .079,n,i%2?0x94b952:0xabbd50)
    }
  }
  const flowers=Math.ceil(count*1.42)
  for(let i=0;i<flowers;i++){
    const u=(i+.434)/flowers,r=.047+seed()*.049
    const q=path(u).addScaledVector(up,.263*seed()-.08-(i%3===0?.226*drop:0)).addScaledVector(n,.087)
    const leaf=plus(q,0,.08+.121*seed()).addScaledVector(axis,.337*(seed()-.5))
    const stem=q.clone().addScaledVector(n,-.116).addScaledVector(up,-.082)
    ivy(plants,stem,leaf,.062,n,i%2?0x83a344:0xb3bf57)
    oval(plants,stem,plus(q,0,-.115).addScaledVector(axis,i%2?.16:-.16),.049,n,.057,0x19422e,0x709a3c,2)
    const mid=plants.add(q,0xffb446,u,.21),spin=seed()*TAU
    const tone=i%4===0?0xffe8cb:i%3===0?0xf47468:dye
    const petals=20
    for(let k=0;k<petals;k++){
      const a=spin+k*TAU/petals,size=r*[.69,.907,1.012,.934][k%4]
      plants.add(q.clone().addScaledVector(axis,sin(a)*size).addScaledVector(up,cos(a)*size)
        .addScaledVector(n,k%4?.016:-.017),tint(tone,k%4?1.26:.673),u,.29)
      plants.indices.push(mid,mid+1+(k+1)%petals,mid+k+1)
    }
  }
}

// Each vine starts at one wet corner of the building. Older wood bends
// around the post. New stems cling to the sill and put their flowers
// in the light, leaving the doors and the glass free.
function climber(h:House,id:number,s:number){
  const seed=random(1337+id*931+s*51)
  const top=id===3?5.428:id===2?3.945:3.72
  const x=s*3.902, z=4.501
  const turn=(t:number)=>{
    const a=.84+1.08*sin(t*8.34+id)+.21*sin(t*14.5)
    const r=.139+.115*smooth(.36,.68,t)
    return V(x+s*r*cos(a),mix(-.107,top,t),z+r*sin(a))
  }
  const trunk=curve(17,turn)
  h.wood.stroke(trunk,[.131,.086,.053,.017],0x644226,6,19)
  for(let j=0;j<8;j++){
    const low=j<3,side=(low||id!==3)&&(j+id*2)%3!==1
    const point=turn(low?.095+j*.196:.688+.071*(j-3))
    const n=side?front:V(s,0,0),axis=side?V(-s,0,0):V(0,0,-1)
    const run=low?.27+.127*seed():.653+1.078*seed()
    const dir=low?.37:.05+.167*seed()
    const vine=(t:number)=>point.clone()
      .addScaledVector(axis,run*t+.127*sin(6.2*t))
      .addScaledVector(n,(side?z-point.z:s*(x-point.x)+.057)*smooth(0,.35,t)+(.251+.144*sin(PI*t))*smooth(0,.26,t))
      .addScaledVector(up,dir*t+.129*sin(7.3*t+j)*t)
    const branch=curve(9,vine)
    h.wood.stroke(branch,[.044,.022,.009],0x706231,4,9)
    for(let k=0;k<(low?5:11);k++){
      const t=(k+.37)/(low?5:11)
      const b=vine(t)
      for(let m=0;m<3;m++){
        const len=.123+.143*seed()
        const end=b.clone().addScaledVector(axis,len*(m===0?-1:1)*seed())
          .addScaledVector(up,len*(m===2?-1:.7)).addScaledVector(n,.042+.117*seed())
        ivy(h.plants,b,end,len*.309,n,m===2?0x62953c:k%2?0xbcc85b:0x9cc449)
      }
      if(!low&&k%4===1){
        const head=b.clone().addScaledVector(n,.173).addScaledVector(up,.057)
        const color=id===2?0xff8294:k===1?0xff6852:0xffebb1
        for(let m=0;m<5;m++){
          const a=m*TAU/5+t,r=.064+.047*seed()
          const tip=head.clone().addScaledVector(n,.034).addScaledVector(axis,r*sin(a)).addScaledVector(up,r*cos(a))
          oval(h.plants,head,tip,.036,n,.018,0xc14537,color,2)
        }
      }
    }
  }
}

// Above the nursery beds, a single climber winds up the centre stile.
// Train it along the lintel, with the heaviest racemes below the two
// forks and the lightest shoots trailing out under the tiles.
function nurseryVine(h:House){
  const {plants,wood}=h,seed=random(487)
  const normal=V(1,0,0)
  const stem=(t:number)=>V(4.043+.054*sin(11*t),3.254*t-.175,.142*cos(t*12.61))
  wood.stroke(curve(16,stem),[.103,.076,.041],0x65512d,6,16)
  for(let i=0;i<12;i++){
    const p=stem(.119+i*.073+seed()*.041)
    const reach=.131+.149*seed()
    oval(plants,p,plus(p,.081,.286*seed()-.107,i%2?reach:-reach),reach*.417,normal,.063,0x184939,0x8fb544,3)
  }
  for(const s of [-1,1]){
    const reach=s>0?3.372:4.296
    const base=stem(.862)
    const branch=(t:number)=>V(mix(base.x,4.136+.083*cos(t*13+s),smooth(0,.26,t)),
      base.y+(.961+.114*sin(13*t+s))*smooth(0,.29,t)-.197*t,base.z+s*reach*t**1.37)
    wood.stroke(curve(20,branch),[.063,.039,.021,.012],0x6f5627,5,20)
    for(let i=0;i<45;i++){
      const t=(i+seed()*.8)/45,b=branch(t)
      const r=.139+(.166+.068*cos(7*t))*seed()
      for(let j=0;j<3;j++){
        const a=j*2.1+1.564*seed()
        const tip=plus(b,.149*seed(),r*sin(a),1.149*r*cos(a)*s)
        oval(plants,b,tip,r*.376,normal,.061,0x194733,j===0?0xcdce51:i%2?0xaabe38:0x65883a,3)
      }
    }
    for(let j=0;j<10;j++){
      const t=.193+.08*j+.039*seed(),start=branch(t)
      const drop=.294+.681*seed()*(1-t*.49)
      const rope=(v:number)=>plus(start,.19*smooth(0,.33,v),-v*drop,.053*sin(5*v+j)*v)
      trim(wood,curve(6,rope),.009,0x71893e)
      for(let i=0;i<9;i++){
        const v=(i+.9)/9,p=rope(v),a=i*2.4+j
        const r=.189*(1-.651*v)
        const tip=plus(p,r*(.11+.44*cos(a)),-r*.868,r*sin(a))
        const dye=j%3?0xff86a0:0xffdfab
        oval(plants,p,tip,r*.551,normal,.027,0xc54568,dye,3)
      }
    }
  }
}

function net(h:House,path:(u:number,v:number)=>T.Vector3,n:number,m:number) {
  for(const s of [-1,1]) {
    for(let i=-m;i<=n+m;i+=2){
      const pts:T.Vector3[]=[]
      for(let j=0;j<=m;j++){
        const k=i+s*j
        if(k>=0&&k<=n)pts.push(path(k/n,j/m))
      }
      if(pts.length>1)trim(h.paint,pts,.011,cord,4)
    }
  }
  for(const v of [0,1])trim(h.paint,curve(n,t=>path(t,v)),.025,v===0?umber:cord,5)
  for(const u of [0,1])trim(h.paint,curve(m,t=>path(u,t)),.02,cord,5)
  for(let i=0;i<=n;i+=2){
    const p=path(i/n,0)
    h.paint.egg(p,[.066,.084,.067],i%4?ivory:rust,7,4)
  }
}

function pennant(h:House,top:T.Vector3,direction:number,width:number,drop:number,colour:number){
  h.cloth.sheet(14,6,(u,v)=>plus(top,direction*u*width,
    drop*(.5-v)*(1-.6*u)-u*.16+.058*sin(u*8.1),.088*sin(u*6.7)),
    (u,v)=>v===0||v===1||u<.09?cord:tint(colour,.85+.123*sin(u*10)+v*.135),
    (u,v)=>[u+v*.04,u])
}

// Spiral valves grow logarithmically. Two raised seams face the sea and
// the square, so the maker's mark is also visible from the old trail.
function shell(h:House,p:T.Vector3,size:number) {
  const point=(a:number,t:number,lift=0)=>{
    const b=4.014-TAU*1.45*(1-t), reach=.044*Math.exp(3.38*t)
    const w=(.074+.83*reach)*(1+.031*sin(91*t)+.012*sin(t*183))
    const span=reach+cos(a)*w
    const depth=.307+.54*sqrt(reach)
    return plus(p,size*span*cos(b),size*span*sin(b),size*(sin(a)*depth+lift))
  }
  h.paint.sheet(12,48,(u,v)=>point(TAU*u,v),(u,v)=>{
    const c=col(0xf9ac72).lerp(col(0xffedc7),.24+.76*sin(u*TAU)**2)
    c.lerp(col(0xbb3a2c),smooth(.56,1,cos(91*v+sin(u*TAU)*.4))*.71)
    return c.multiplyScalar(.89+.16*cos(u*TAU)+.28*v)
  })
  for(const s of [-1,1]){
    const a=s*PI/2
    const line=curve(34,t=>point(a,t,s*.008))
    trim(h.paint,line,.066*size,0x983b31)
    trim(h.paint,line.map(q=>plus(q,0,0,.04*s*size)),.043*size,0xffbb64)
    trim(h.paint,curve(28,t=>point(a+.49*s,t,.026*s)),.014*size,ivory,4)
    for(let i=7;i<=14;i++){
      const t=i/14
      trim(h.paint,curve(5,k=>point(a+s*(k*1.48+.1),t+k*.011,.016*s)),.014*size,cord,4)
    }
  }
  for(let i=9;i<=14;i++){
    const t=i*TAU/91
    trim(h.paint,curve(9,u=>point((u-.5)*PI,t+.031+.012*cos(u*PI*2))),.022*size,0xf6b570,4)
  }
  h.paint.sheet(12,1,(u,v)=>point(u*TAU,1).lerp(point(0,1),v),0xbc593d)
}

// A small trace of each home's own dye survives along the shutters
// and skirt. Sun-bleached plaster above keeps the lanes bright.
const rail=[0x516354,0x33475b,0x426251,0x774831]
const silk=[0xe9cf9f,0xe4dcc9,0xe2e1bc,0xd9bc96]

// Two windows per flank and the broad rear bay align to the illustrated
// screens inside. Their outer storm glazing sits just beyond the paper.
function lights(h:House,id:number,p:T.Vector3,n:T.Vector3,w:number){
  const {paint,wood}=h
  const t=V().crossVectors(up,n)
  const wall=(x:number,y:number,d:number)=>p.clone().addScaledVector(t,x).addScaledVector(n,d).setY(y)
  // The hothouse has a bowed lower sash directly beneath the curved
  // conservatory. The watch's outer two panes cant out from the wall.
  const bow=(x:number)=>id===2?.153*(1-(x/w)**2):id===1?.125*Math.min(1,2*(1-abs(x)/w)):0
  const at=(x:number,y:number,d:number)=>wall(x,y,d+max(0,bow(x)))
  const rear=n.z<0,sill=rear?1.08:1.13
  const mould=(x:number)=>(rear?3.163:3.055)-[.154,.032,.366,.061][id]*(x/w)**2
  const panels=w>1.4?6:id===2?7:id===3?5:4
  const framing=[umber,0x3d4346,0x405443,umber][id]
  for(let i=0;i<panels;i++){
    const fixed=h.seed()
    const bay=(u:number,v:number,d:number)=>{
      const x=w*(2*(i+u)/panels-1)
      return at(x,mix(sill,mould(x),v),d)
    }
    washPane(h,id,(u,v,d)=>bay(u,v,d+.011),i,panels,fixed,fixed>.23)
    if(i)joist(wood,bay(0,0,.046),bay(0,1,.046),id===2?.034:.053,.077,framing,n)
  }
  for(const s of [-1,1])joist(wood,at(w*s,1.07,.035),at(w*s,mould(w)+.028,.035),.126,.173,framing,n)
  const cuts=id===1?[.318,.498,.833,1]:id===2?[.313,1]:[.331,.828,1]
  for(const v of cuts){
    const path=curve(id===2?10:id===1?4:6,u=>{
      const x=w*(2*u-1)
      return at(x,mix(sill,mould(x),v),.058)
    })
    trim(wood,path,v===1?.086:.038,framing,6)
    if(v===1)trim(paint,path.map(q=>q.clone().addScaledVector(n,.082)),.012,0xb08d5c)
  }
  wood.beam(at(-w-.192,1.098,.087),at(w+.192,1.098,.087),.141,.314,id===2?framing:cedar,n)
  if(id===1||id===2){
    // The upper lip returns into the wall. A narrow drip edge shades the
    // surround and gives the lintel thickness when viewed down the lane.
    const cap=(u:number,v:number)=>{
      const x=w*(u*2-1)
      return wall(x,mould(x)+.141-.104*v,mix(-.01,.183+bow(x),v))
    }
    paint.sheet(8,1,cap,(_,v)=>tint(framing,.6+.8*v))
    paint.sheet(8,1,(u,v)=>plus(cap(u,1),0,-.054*v),(_,v)=>v?framing:0x986a43)
  }
  if(id===2){
    // Paired leaf ribs and small reveal panes, continuing the greenhouse
    // down over the paper screens. The planted sill remains walkable.
    for(const s of [-1,1]){
      const rib=curve(9,u=>{
        const x=s*w*(1-u)
        return at(x,2.009+.745*sin(PI*u*.5),.113)
      })
      trim(wood,rib,.033,framing)
      trim(paint,rib.map(q=>q.clone().addScaledVector(n,.036)),.009,amber)
      const narrow=(u:number,v:number,d:number)=>wall((w+.053+u*.437)*s,1.173+v*(1.556-.386*u),d+.013)
      washPane(h,id,narrow,s>0?1:0,2,h.seed(),false)
      for(const edge of [0,.58,1])joist(wood,narrow(0,edge,.065),narrow(1,edge,.065),.07,.095,framing,n)
      joist(wood,narrow(1,0,.056),narrow(1,1,.056),.088,.108,framing,n)
      wood.beam(narrow(-.031,0,.087),narrow(1.03,0,.087),.079,.218,framing,n)
    }
    roses(h,at(0,1.188,.125),n,1.57*w,.371,0xe98076,9)
    return
  }
  if(id===0){
    // Simple split-shake weather hood. Its exposed hooked rafter tails
    // distinguish the side of the kiln room from the tall drying loft.
    const hood=(u:number,v:number)=>wall((u*2-1)*(w+.402),3.321-.359*v-.102*(u*2-1)**2,.029+.578*v)
    for(let j=0;j<14;j++)paint.sheet(1,2,(u,v)=>hood((j+.989*u)/14,v),
      (u,v)=>tint(j%3===1?0x855339:0x704333,.613+.561*v+.075*u))
    trim(wood,curve(12,u=>hood(u,1)),.067,umber)
    for(const u of [.124,.876]){
      joist(wood,plus(hood(u,0),0,-.064),plus(hood(u,1),0,-.064),.076,.085,cedar)
    }
  }
  // Divided shutters lean into the glass. At night only the lower
  // lantern band shows through the thin wash of dyed linen.
  for(const s of [-1,1]){
    const edge=w+.148,width=id===1?.412:.379
    const panel=(u:number,v:number,d=0)=>at((edge+u*width)*s,1.224+(id===1?1.783:1.452)*v,.039+.094*u+d)
    for(let j=0;j<5;j++){
      const c=tint(rail[id],.872+.196*h.seed())
      wood.sheet(2,2,(u,v)=>panel((j+u)/5,v,.016*sin(PI*u)),
        (u,v)=>tint(c,(.76+.244*sin(PI*u))*(.714+.431*v)),(u,v)=>[v*.69+.51*j,.081*u+.318*j])
    }
    if(id===1)for(let j=0;j<9;j++){
      const y=.191+j*.071
      wood.sheet(1,1,(u,v)=>panel(.109+.782*u,y+.068*v,.061-.041*v),
        (_,v)=>tint(rail[id],v?.53:1.51))
    }
    if(id===3)joist(wood,panel(0,.162,.019),panel(1,.862,.019),.059,.053,copper,n)
    for(const v of [.124,.867]){
      joist(wood,panel(0,v,.019),panel(1,v,.019),.061,.048,copper,n)
      trim(wood,[panel(0,v,-.043),panel(.203,v,.014)],.041,umber)
      paint.sheet(1,1,(u,t)=>panel(.168+.103*u,v+.025*(t-.5),.046),(_,t)=>t?amber:umber)
    }
  }
  if(w>1.4||id===0&&p.z>0||id===3&&p.z<0)roses(h,at(0,1.202,.18),n,1.57*w,.426,0xff6949,11)
}

function frame(h:House,id:number){
  const {wood,paint}=h
  const deck=houseRoof(h,id)
  const coat=rail[id],gold=silk[id]
  // A low timber plinth carries the sill over wet ground. Two returns
  // behind the outer jambs meet the door pockets at ±2.080 exactly.
  function bay(n:T.Vector3,p:T.Vector3,l:number,r:number,low=0){
    const t=V().crossVectors(up,n)
    const point=(x:number,y:number,d=0)=>p.clone().addScaledVector(t,x).addScaledVector(n,d).setY(y)
    // The upper walls are separately cut to match the inside casings.
    const count=2*Math.ceil((r-l)/.77)
    const segment=(x:number,y:number,d=0)=>point(mix(l,r,x),y,d)
    if(!low){
      wood.sheet(count,2,(u,v)=>segment(u,mix(-1.62,.38,v),.019),
        (_,v)=>tint(umber,.62+.42*v),(u,v)=>[u*3,.637*v])
      for(let i=0;i<count;i++){
        const tone=tint(coat,.819+.27*h.seed())
        // Straight vertical grain and a linear wash need only one span
        // along the board. Keep the three cuts across its bowed width.
        wood.sheet(3,1,(u,v)=>segment((i+u)/count,.163+.862*v,.027*sin(PI*u)),
          (u,v)=>tint(tone,(.641+.412*sin(PI*u))*(.497+.412*v)),
          (u,v)=>[v*.397+i*.177,u*.216+i*.469])
      }
      // Stagger the stone plinth and the narrower vertical boards. The
      // cut edge sits just inside the jamb, clear of the moving pockets.
      for(let j=0;j<count/2;j++){
        const gap=.008/(r-l),a=j*2/count+gap,b=(j+1)*2/count-gap
        const base=tint(0x76665a,.783+.327*h.seed())
        const point=(u:number,y:number,d:number)=>segment(mix(a,b,u),y,d)
        paint.sheet(2,2,(u,v)=>point(u,mix(-.132,.298,v),.134+.014*sin(u*PI)),
          (u,v)=>tint(base,(.58+.51*v)*(.891+.24*sin(PI*u))))
        paint.sheet(2,1,(u,v)=>point(u,.298+.029*v,.134-.032*v+.014*sin(u*PI)*(1-v)),tint(base,1.256))
        for(const end of [0,1])paint.sheet(1,1,(u,v)=>point(end,mix(-.132,.298,v),.134-.081*u),tint(base,.63))
      }
      for(const [y,a,b,dye] of [[.182,.284,.143,umber],[.347,.078,.174,cedar],[.976,.144,.146,copper],[1.051,.041,.123,amber]]){
        const inset=y>1?.017:0
        wood.beam(point(l+inset,y,.032),point(r-inset,y,.032),a,b,dye,n)
      }
    }
    paint.sheet(count,6,(u,v)=>{
      const q=segment(u,0)
      q.y=mix(low||.96,upperLevel,v)
      return q
    },(u,v,q)=>{
      // Splash at the sill and a rain stain below the overhang. Keep the
      // centre of the lime wash sunlit, with cooler grey in shaded joints.
      const patch=.904+.063*cos(3*q.x+5.6*v)+.047*cos(19*u+q.z)+.026*sin(57*u)
      const upper=smooth(.651,.988,v),lower=smooth(.24,.021,v)
      const seam=smooth(.164,0,Math.min(u,1-u))*.236
      return col(gold).lerp(col(0x849396),.54*upper+.38*lower+seam).multiplyScalar(patch*(1-.39*upper-.193*lower))
    })
    wood.beam(point(l,3.401,.048),point(r,3.401,.048),.164,.174,umber,n)
    paint.beam(point(l,3.325,.107),point(r,3.325,.107),.031,.057,cedar,n)
  }
  for(const s of [-1,1]){
    const left=s<0?-3.90:2.08
    bay(front,V(0,0,4.51),left,left+1.82)
    const n=V(s,0,0)
    bay(n,V(3.9*s,0,0),s<0?-4.7:-4.51,s<0?4.51:4.7)
    for(const z of [-2.22,2.22])lights(h,id,V(3.9*s,0,z),n,1.21)
    for(const z of [-4.643,-.029,4.454]){
      const p=V(s*3.87,0,z)
      const q=plus(deck(p.x,z),0,id===2?-.302:-.135)
      wood.beam(plus(p,0,-.56),q,.246,.236,umber)
      wood.beam(plus(p,0,-.18),plus(p,0,.364),.293,.284,dark)
      wood.beam(plus(p,0,3.193),plus(p,0,3.473),.323,.318,cedar)
      const apex=plus(deck(4.378*s,z),0,-.138)
      wood.beam(plus(q,.026*s,-.798),apex,.127,.161,umber)
    }
    for(const z of [-4.699,4.59]){
      const f=Math.sign(z)
      const tip=plus(deck(s*3.597,5.205*f),0,-.141)
      wood.beam(plus(tip,.083*s,-.738,-.633*f),tip,.142,.162,cedar)
    }
    const x=s*2.161
    wood.beam([x,-.133,4.569],[x,3.469,4.569],.178,.311,umber,front)
    trim(paint,[V(x,.091,4.732),V(x,3.387,4.732)],.012,0xa2703d)
    // Squared foot and gently curving wind brace.
    wood.stroke([[s*3.893,2.32,4.548],[s*3.778,2.869,4.574],[s*3.424,3.287,4.574],[s*3.172,3.399,4.574]],
      [.119,.088,.052],cedar,7,11)
  }
  bay(V(0,0,-1),V(0,0,-4.70),-3.90,3.90)
  lights(h,id,V(0,0,-4.70),V(0,0,-1),id===3?2.27:upperWindows[id].rear)
  bay(front,V(0,0,4.51),-2.08,2.08,2.65)
  wood.beam([-2.237,2.759,4.556],[2.237,2.759,4.556],.218,.31,umber,front)
  wood.beam([-2.302,2.753,4.707],[2.302,2.753,4.707],.092,.039,cedar,front)
  shelter(h,id,hook=>hangingLight(h,hook,.561,id===0?.145:.128))
  for(const s of [-1,1]){
    const x=2.963*s
    if(id===2){
      streetGlass(h,id,x,1.044,1.781,1.371)
      for(let j=-1;j<=1;j++){
        const q=V(x+.433*j,-.046,4.913+.27*(1-abs(j))),r=j===0?.319:.246
        planter(h,q,r,j?0xffb74d:0xff5481)
        h.block(q.x,q.z,r+.026)
      }
    }else if(id===1){
      if(s<0){
        // This brass rim is the last porthole of the old survey launch.
        eye(h,V(x,1.986,4.674),front,.425,0xf6be72)
        wood.beam(V(x-.621,1.275,4.712),V(x+.621,1.275,4.712),.131,.412,umber,front)
        roses(h,V(x,1.382,4.898),front,1.169,.415,0xe57c54,7)
        planter(h,V(x,-.046,4.913),.344,0xff8751)
        h.block(x,4.913,.349)
      }else streetGlass(h,id,x,1.293,1.264,1.109)
    }else if(id===0)streetGlass(h,id,x,1.087,s>0?1.173:1.601,1.21)
    if(id===2||id===0&&s<0||id===1&&s>0){
      const q=V(3.21*s,3.642,4.712)
      wood.beam(plus(q,-.571),plus(q,.571),.19,.274,umber,front)
      roses(h,plus(q,0,.192,.089),front,1.24,id===2?.716:.427,id===2?0xed7b83:0xe06b43,8)
      trail(h,plus(q,.393*s,.107,.145),.742,.852)
    }
  }
  upperWalls(h,id,gold)
  attic(h,id)
  climber(h,id,id===0||id===1?1:-1)
  if(id===2){
    climber(h,id,1)
    nurseryVine(h)
  }
}

function soundings(h:House){
  const {wood,paint}=h
  // The whorl is a real shell tucked under the workshop rafters,
  // small enough for the family to have carried it up from the shore.
  shell(h,V(.026,6.162,4.853),.179)
  wood.beam([-.696,5.887,4.796],[.696,5.887,4.796],.115,.592,cedar,front)
  const staff=V(1.313,7.864+eaveRaise[0],1.56)
  trim(wood,[V(1.316,5.322+eaveRaise[0],1.56),staff],.056,umber)
  paint.egg(staff,[.078,.103,.078],amber,8,4)
  pennant(h,plus(staff,0,-.269),1,1.435,.344,h.yard.accent)
  for(const x of [2.176,3.658])trim(wood,[V(x,2.941,4.556),V(x,2.971,4.773)],.061,cedar)
  net(h,(u,v)=>V(2.176+u*1.482,2.971-.538*v-.156*sin(u*PI),4.742+.115*sin(v*PI)),10,5)
  for(const s of [-1,1]){
    const x=2.892*s,y=.731
    const p=V(x,y,4.913)
    for(const off of [-.268,.268])h.block(x+off,p.z,.296)
    for(let j=-1;j<=1;j++){
      wood.beam([x-.526,y,p.z+j*.148],[x+.526,y,p.z+j*.148],.145,.082,h.colour())
    }
    for(const sign of [-1,1])for(const side of [-1,1]){
      const a=x+sign*.413,b=p.z+side*.148
      wood.beam([a,-.053,b],[a,y,b],.104,.102,copper)
      wood.beam([a,.456,b],[a-.2*sign,.706,b],.067,.061,umber)
    }
    wood.beam(plus(p,-.454,-.606),plus(p,.454,-.606),.354,.051,copper)
    if(s<0) {
      planter(h,plus(p,-.197,.042),.179,0xffb556)
      planter(h,plus(p,.213,.042),.119,0xff7657)
    } else {
      for(let i=0;i<4;i++){
        const size=.079+.018*i
        const q=plus(p,-.346+.224*i,.047+size,(i%2)*.046)
        paint.egg(q,[.092,size,.091],[0xbb643e,0x68b1a2,0xbc774c,0x376276][i],10,6)
        paint.ring(plus(q,0,size*.916),up,.061,.013,cord,10,4)
        wood.stroke([plus(q,0,size),plus(q,0,size+.046)],[.052,.061],cedar,8,1)
        paint.sheet(2,1,(u,v)=>plus(q,.098*(u-.5),size*(v-.5)*.54,.095-.012*abs(u-.5)),ivory)
        paint.egg(plus(q,0,0,.096),[.018,.018,.006],h.yard.accent,6,3)
      }
    }
    const basket=plus(p,.17*s,-.573,-.018)
    paint.sheet(13,7,(u,v)=>plus(basket,(.114+.082*v)*sin(u*TAU),.32*v,(.108+.081*v)*cos(u*TAU)),
      (u,v)=>tint(0xd19659,.69+.15*cos(v*PI*7)+.17*sin(u*TAU*6)))
    paint.ring(plus(basket,0,.32),up,.19,.023,cord,13,5)
    paint.egg(plus(basket,0,.286),[.166,.033,.166],umber,10,3)
    for(let i=0;i<3;i++)paint.egg(plus(basket,.095*cos(i*2.11),.323,.087*sin(i*2.11)),
      [.077,.067,.073],i%2?0xc9d478:0xf99a5c,8,4)
  }
}

// The first settlers used the ship's bronze survey ring for the lantern
// gallery. Its mirrored paddles still turn around the lens after sundown.
function beacon(h:House,device:T.Group){
  const {lamp,wood,paint,cloth}=h
  const z=-.19
  const cone=(a:number,q:number)=>{
    const r=1.472-q*.528+.021*cos(a*14)
    return radial(a,r,mix(2.37,5.324,q),z)
  }
  const sail=[0xffe6b8,0xfbe1b4,0xf9d7a8,0xf0d29f]
  const zone=[0xbd4d34,0xe45534,0xce5231]
  for(let i=0;i<32;i++){
    const tone=h.colour(sail),band=h.colour(zone)
    const at=(u:number,q:number)=>cone(TAU*(i+u)/32,q)
    for(let k=0;k<3;k++){
      const lines=[0,.316,.492,1]
      paint.sheet(2,3,(u,v)=>at(u,mix(lines[k],lines[k+1],v)),
        (u,v)=>tint(k===1?band:tone,(.84+.15*sin(PI*u))*(.9+.1*cos(v*PI))))
    }
    trim(paint,[at(0,0),at(0,1)],.011,0x9d765b,4)
  }
  for(const v of [.288,.526,.907,.958]){
    trim(wood,curve(34,u=>cone(TAU*u,v)),.048,copper)
    trim(paint,curve(34,u=>cone(TAU*u,v).add(V(0,.052,0))),.016,cord,4)
  }
  const compass=V(0,3.688,1.156)
  wood.stroke([plus(compass,0,0,-.131),compass],.176,umber,20,1)
  paint.ring(compass,front,.163,.021,amber,20,5)
  for(let i=0;i<8;i++){
    const a=i*PI/4
    const len=i%2?.128:.161
    paint.sheet(2,2,(u,v)=>plus(compass,
      sin(a)*len*v+cos(a)*.052*(1-v)*(u*2-1),
      cos(a)*len*v-sin(a)*.052*(1-v)*(u*2-1),
      .024+.031*sin(u*PI)*(1-v)),u=>u<.5?cord:amber)
  }
  paint.egg(plus(compass,0,0,.067),[.047,.047,.021],ivory,8,4)
  for(const s of [-1,1]){
    const a=s===1?.12:PI+.12
    const p=cone(a,.676)
    eye(h,p.add(radial(a,.099,0)),radial(a,1,0),.339)
  }

  const skirt=(a:number,v:number)=>radial(a,1.161+1.165*v,
    2.674+.931*max(0,1-v)**1.29+.129*cos(2*a-.3)+.083*v**6+.051*v*sin(3*a+.91),z)
  scales(h,4,28,embers,skirt)
  for(let i=0;i<10;i++){
    const a=TAU*(i+.5)/10
    const p=radial(a,1.07,4.636,z),deck=radial(a,1.538,5.281,z)
    trim(wood,[p,radial(a,1.18,4.987,z),deck],.074,umber)
  }
  turned(wood,V(0,5.182,z),V(0,5.384,z),1.367,1.602,copper,32)
  paint.ring([0,5.352,z],up,1.594,.048,cord,38,6)
  for(let i=0;i<16;i++){
    const a=TAU*i/16
    const p=radial(a,1.488,5.344,z)
    trim(wood,[p,plus(p,0,.531,0)],.044,umber)
    paint.egg(plus(p,0,.54,0),[.067,.065,.067],amber,7,4)
    trim(paint,curve(6,v=>radial(a+v*TAU/16,1.49,5.706-.113*sin(v*PI),z)),.023,cord,5)
  }
  paint.ring([0,5.878,z],up,1.495,.031,copper,36,5)
  const lampY=6.196
  for(let i=0;i<8;i++){
    const a=TAU*(i+.5)/8
    trim(wood,[radial(a,.901,5.368,z),radial(a,.957,6.18,z),radial(a,1.156,6.849,z)],.074,umber)
    trim(paint,[radial(a,.952,5.396,z),radial(a,1.007,6.162,z),radial(a,1.2,6.849,z)],.031,amber)
    h.halo(radial(a,.766,lampY,z),1.798,0xff9138,radial(a,1,0))
  }
  // The steps in the amber chimney act as a Fresnel lens.
  lamp.sheet(28,24,(u,v)=>radial(TAU*u,.51+.178*sin(PI*v)+.027*cos(v*24*PI),lampY+1.34*(v-.5),z),
    (u,v)=>col(0xff7330).lerp(col(0xfff4b5),sin(PI*v)).multiplyScalar(.938+.126*sin(u*TAU*6)))
  for(const s of [-1,1]){
    const p=V(0,lampY+.641*s,z)
    turned(wood,p,plus(p,0,.18*s),.596,.852,copper,24)
    paint.ring(p,up,.604,.09,amber,24,6)
  }
  const machine=at(device,[0,lampY,z])
  machine.name='Isao’s silvered vanes'
  const vanes=new Draw()
  for(const angle of [PI/2,1.5*PI]){
    const louver=(a:number,v:number)=>radial(angle+a,.742+.07*sin(v*PI),1.201*(v-.5))
    vanes.sheet(12,6,(u,v)=>louver((u-.5)*(1.287+.212*sin(v*PI)),v),
      (u,v)=>tint(0x385466,.86+.23*cos(u*14+.74*v)))
    for(const s of [-1,1]){
      trim(vanes,curve(8,v=>louver(s*(1.287+.212*sin(v*PI))*.5,v)),.041,amber)
    }
    for(let i=-2;i<=2;i++){
      trim(vanes,curve(6,v=>louver(i*.258,v).addScaledVector(radial(angle+i*.258,1,0),.021)),.026,copper)
    }
  }
  vanes.build(machine,'paint',false)
  h.device=t=>{machine.rotation.y=t*.61+.1}
  const cap=(a:number,v:number)=>radial(a,.078+1.438*v,6.765+1.308*max(0,1-v)**1.7+.068*v*sin(3*a)+.136*v**5,z)
  scales(h,5,24,embers,cap)
  wood.stroke([[0,7.716,z],[0,8.834,z]],.046,umber,7,1)
  paint.egg([0,8.013,z],[.171,.213,.171],amber,12,6)
  paint.egg([0,8.846,z],[.082,.096,.082],amber,10,5)
  // A brass arrow and the split tail from a torn little paper fish.
  const cross=(x:number,y=0)=>V(x,9.036+y,z+.249*x)
  trim(wood,[cross(0,-.221),cross(0,.219)],.029,umber)
  trim(paint,[cross(-.451),cross(.533)],.026,amber)
  paint.egg(cross(0,.224),[.057,.078,.057],cord,7,4)
  for(const s of [-1,1]){
    paint.sheet(2,2,(u,v)=>cross(.421+.197*u,s*.103*v*(1-u)),u=>u<.5?amber:ivory)
    paint.sheet(3,2,(u,v)=>cross(-.553+.206*u+.067*v,s*(.014+.094*v)),(_,v)=>v?cord:amber)
    trim(paint,[cross(-.481),cross(-.555,.139*s)],.017,amber)
  }
  pennant(h,V(0,8.539,z),-1,2.328,.423,h.yard.accent)
  pennant(h,V(0,8.25,z),-1,1.247,.177,rust)
  {
    const foot=skirt(PI/2,.931)
    const line=(t:number)=>foot.clone().lerp(V(1.492,5.307,z),t).addScaledVector(front,.164*sin(t*PI))
    trim(paint,curve(10,line),.023,cord,5)
    for(let j=0;j<4;j++){
      const t=.148+.174*j
      const hue=[ivory,0xd34d2b,0x385b79,0xfecc57][j]
      cloth.sheet(5,4,(u,v)=>plus(line(t+.061*u),-.399*v,-.173*v,.121*v),
        hue,(u,v)=>[j+v*.43+.06*u,v*.88])
    }
  }
  for(const a of [.882,2.014,3.199]){
    const p=skirt(a,.873)
    rosette(h.plants,h.seed,plus(p,0,.186),.435,11,0xadd242)
    trail(h,plus(skirt(a,1.024),0,.166),.78,1)
  }
}

function skyOrchid(h:House,base:T.Vector3,r:number,light:number,tips:number){
  const a=h.seed()*TAU
  const n=V(.17*sin(a),.794,.441*cos(a)).normalize()
  for(let i=0;i<9;i++){
    const f=i/9*TAU+a
    const q=plus(base,r*.91*sin(f),r*(.26+.31*sin(f+a)),r*.89*cos(f))
    const inner=plus(base,r*.621*sin(f-.37),r*(.714+.137*cos(f)),r*.637*cos(f-.37))
    oval(h.plants,base,q,r*.341,n,r*.131,light,tips,5)
    oval(h.plants,base,inner,r*.215,n,r*.152,light,0xffdda0,4)
  }
  const pearl=plus(base,0,.344*r)
  h.lamp.egg(pearl,[r*.28,r*.482,r*.28],(_,v)=>col(light).lerp(col(0xfff0b2),v),11,6)
  h.halo(plus(pearl,0,0,.213*r),r*.816,light)
}

function glasshouse(h:House,device:T.Group){
  const {wood,paint,plants,lamp}=h,z=-.18
  const skirt=(a:number,v:number)=>{
    const r=1.139+1.067*v+.13*cos(4*a)*v
    return radial(a,r,2.457+.523*(1-v)**2+.095*cos(4*a)*v+.179*v**4,z)
  }
  scales(h,4,29,iris,skirt)
  for(let i=0;i<12;i++){
    const a=i/12*TAU
    const p=curve(7,t=>skirt(a,t).add(V(0,.162,0)))
    trim(paint,p,.042,0xedab5d,5)
  }
  // The dome is made in two courses. A narrowing barrel of spun glass
  // supports a second, much steeper cupola above the old brass leaf band.
  const dome=(a:number,v:number,w=0)=>{
    const t=a+.276*v+.041*sin(v*TAU)
    const cap=max(0,(v-.625)/.375)
    const r=v<.625?1.866-.814*pow(v/.625,2.624):.09+.962*pow(max(0,1-cap**2.17),.71)
    return radial(t,r+w,2.71+v*3.047,z).add(V(.139*v*v,.012*cos(a*5)*v,.086*v*v))
  }
  paint.egg([0,2.693,z],[1.842,.112,1.849],0x2c585b,24,5)
  paint.ring([0,2.723,z],up,1.863,.118,0x346e5a,30,5)
  const glass=new Draw()
  for(let i=0;i<12;i++){
    const a=i/12*TAU
    const clear=h.colour([0x4bd6c5,0x93e9e3,0x74bcec,0x67d1e7])
    const pane=(u:number,v:number,r=0)=>dome(a+TAU*u/12,v,r)
    glass.sheet(4,16,pane,(u,v)=>{
      const light=.659*smooth(.158,.532,v)+.294*sin(PI*u)
      return col(clear).lerp(col(0xcaeeff),light).multiplyScalar(.881+.119*sin(7*v))
    })
    trim(paint,curve(16,t=>dome(a,t)),.054,0x996136)
    trim(paint,curve(16,t=>dome(a,t,.053)),.023,0xffcd5d)
    const arch=(u:number)=>pane(u,.136+.191*pow(max(0,sin(PI*u)),.675),.028)
    trim(paint,curve(12,arch),.039,0xffcc6c)
    // Amber and sea-glass flowers set into the pointed bays.
    const jewel=i%3===0?0xf36554:i%3===1?0x36c9be:0xf4af48
    for(const side of [-1,1]){
      const vine=(u:number,v:number)=>{
        const angle=-.764+u*TAU*1.126,scale=(1-.872*u)*.292
        const drift=.264+cos(angle)*scale
        return pane(.5+side*drift,.586+.059*sin(angle)*(1.042-.79*u)+v*.012,.022)
      }
      paint.sheet(12,1,vine,(_,v)=>v?0xfdd56d:0xb97828)
      glass.sheet(3,5,(u,v)=>pane(.5+side*(.272*v+.133*sin(v*PI)*(2*u-1)),.121+.134*v,.021),
        (u,v)=>col(jewel).lerp(col(ivory),v*.276+.128*sin(PI*u)),undefined,side<0)
    }
    lamp.sheet(2,4,(u,v)=>pane(.5+.074*(2*u-1)*sin(PI*v),.196+.086*v,.036),
      (u,v)=>col(jewel).lerp(col(ivory),sin(PI*u)*sin(PI*v)*.76))
    paint.egg(pane(.5,.325,.041),[.047,.06,.047],0xffc958,6,3)
    // Flecks of sky follow each curved pane and stop at the brass band.
    if(i%3!==0)for(let j=0;j<2;j++){
      const start=.283+.071*h.seed()+.072*j,span=j===0?.188:.086
      paint.sheet(1,6,(u,v)=>dome(a+.11+.062*j+(.021+.022*j)*sin(PI*v)*u+.017*v,start+v*span,.016),
        (_,v)=>col(0x83d8da).lerp(col(0xe9ffff),sin(PI*v)))
    }
  }
  for(const v of [.076,.406,.542,.639,.918])trim(paint,curve(36,u=>dome(u*TAU,v,.028)),.033,0xffc965)
  const glaze=material('paint')
  glaze.transparent=true
  glaze.depthWrite=false
  glaze.opacity=.418
  glaze.side=T.FrontSide
  taperTips(glass)
  const panes=glass.build(device,glaze,false,false)
  panes.renderOrder=1
  const cusp=dome(0,1)
  paint.egg(cusp,[.235,.195,.234],0xeaa744,12,6)
  trim(wood,[cusp,plus(cusp,.051,.258),plus(cusp,.161,.391)],.059,copper)
  for(const s of [-1,1]) {
    const p=plus(cusp,.067,.232)
    oval(plants,p,plus(p,s*.745,.47+.14*s,-.071),.219,V(0,.57,1),.167,0x377545,0xe8dd68,6)
  }
  // A coil of tall dew-catching orchids can be seen through the glass.
  const center=V(0,2.74,z)
  rosette(plants,h.seed,center,1.27,17,0x9ec248,0x26634b,.04,4)
  for(let i=0;i<7;i++){
    const a=i*2.4
    const r=i===0?.077:.96
    const rise=i===0?2.105:.62+h.seed()*.62
    const stem=(t:number)=>plus(center,(sin(a+.34*t)*r+.117)*t,rise*t,r*cos(a)*t)
    trim(paint,curve(7,stem),.044,0x4e7732)
    rosette(plants,h.seed,stem(.54),.467,7,0x9ebf39)
    skyOrchid(h,stem(1),i===0?.581:.422,h.colour([0xff6249,0xffb74d,0xff8045]),h.colour([0xf96f99,0xf5505c,0xb17ee5]))
  }
  const pollen=new Draw()
  for(let i=0;i<21;i++){
    const rise=h.seed()
    const p=radial(i*2.401,.681+.469*h.seed()-.493*rise**4,1.386*rise-.629)
    pollen.egg(p,[.017,.027,.017],i%3?0xffe988:0xffb690,5,3)
  }
  taperTips(pollen)
  const breeze=pollen.build(device,'sun',false,false)
  breeze.position.set(.127,3.641,z)
  h.device=t=>{
    breeze.position.y=3.641+.113*sin(t*.729)
    breeze.rotation.y=.387*t
  }
  for(const a of [-1.716,-.79,.453,1.079,1.306,2.194,3.04,4.044]){
    const p=skirt(a,.942)
    rosette(plants,h.seed,plus(p,0,.189),.393,10,0xa2cf4e,0x236550,.112,3)
    trail(h,plus(skirt(a,1.021),0,.158),.29+.066*h.seed(),.97)
  }
  for(const a of [-1.676,-.583,.649,1.622,3.063]){
    roses(h,plus(skirt(a,1.017),0,.176),radial(a,1,0),.989,.267,0xf33d50,14)
  }
}

function lensCrate(h:House){
  const {wood,paint}=h
  const crate=V(2.714,.014,4.977)
  h.block(crate.x,crate.z,.456)
  for(const offset of [-.26,0,.26]){
    const p=plus(crate,0,0,offset)
    wood.beam(plus(p,-.321,0),plus(p,.321,0),.247,.14,copper)
    for(const side of [-1,1]){
      const q=plus(p,side*.307,0)
      wood.beam(q,plus(q,0,.603),.241,.061,h.colour(),[1,0,0])
    }
  }
  for(const sign of [-1,1]){
    const p=plus(crate,0,0,.372*sign)
    for(const v of [.151,.335,.529])wood.beam(plus(p,-.331,v),plus(p,.331,v),.179,.046,h.colour(),front)
    wood.beam(plus(p,-.297,.092,.046*sign),plus(p,.297,.592,.046*sign),.084,.039,copper,front)
  }
  for(let i=0;i<9;i++){
    paint.ring(plus(crate,.018*sin(i),.29+i*.053,0),up,.267,.035,cord,14,4)
  }
}

function loft(h:House){
  const {wood,paint,lamp,cloth}=h
  // Above the stream, sweep a second strip of weatherproofed sail over
  // the open shutters. Plant all three brackets on the original posts.
  const shade=(u:number,v:number)=>V(-4.044-1.122*v,3.557-.619*v-.072*sin(PI*v)
    -.116*sin(u*PI)**2+.024*cos(30*PI*u),(u-.5)*(8.036+.312*v))
  for(const u of [0,.5,1]){
    const foot=V(-3.955,2.629,u===.5?-.029:u===0?-4.643:4.454)
    const spar=plus(shade(u,1),0,-.047)
    wood.beam(foot,spar,.094,.103,umber)
    wood.beam(plus(foot,0,.31),plus(spar,.33,-.046),.072,.073,cedar)
    const head=plus(foot,0,.86)
    wood.beam(plus(shade(u,0),0,-.073),head,.088,.121,umber)
  }
  trim(wood,curve(30,u=>plus(shade(u,0),.058,-.041)),.069,umber)
  trim(wood,curve(30,u=>plus(shade(u,1),0,-.035)),.049,umber)
  for(let j=0;j<15;j++){
    const dye=j%2?0xd7ba86:j===2?0x91412c:0xb35637
    cloth.sheet(4,4,(u,v)=>shade((j+u)/15,v),
      (u,v)=>tint(dye,.894+.153*sin(PI*u)+.067*v),(u,v)=>[(j+u)/6,v*(1-v)*.69])
    cloth.sheet(4,4,(u,v)=>plus(shade((j+u)/15,1),-.021*v,-v*(.147+.051*sin(PI*u))),
      (_,v)=>v===.75?ivory:tint(dye,.871+.117*v),(u,v)=>[(j+u)/6,v*.36])
  }
  const face=1.411,south=front
  const at=(x:number,y:number,z:number)=>V(-3.94+.392*x,y*1.14,4.554+1.46*(z-face))
  // Paired shutters lock at the centre. The top panes still glow above
  // the deep ochre sail awning after the sailmakers have gone to sleep.
  function shutters(x:number,z:number,side:number,shade:number){
    const n=south.clone().multiplyScalar(side)
    const q=(u:number,y:number,d:number)=>at(x+u,y,z+side*d)
    for(let i=0;i<6;i++){
      const tone=tint(shade,.816+.228*h.seed())
      paint.sheet(2,4,(u,v)=>q((i+u-3)*.161,mix(.717,1.373,v),.043+.015*sin(PI*u)),
        u=>tone.clone().multiplyScalar(u===0?.58:1))
    }
    for(const y of [.786,1.278]){
      wood.beam(q(-.472,y,.081),q(.472,y,.081),.071,.069,copper,n)
    }
    lamp.sheet(6,3,(u,v)=>q((u-.5)*.963,mix(1.347,1.962,v),.066),
      (u,v)=>col(0xe47d3b).lerp(col(ivory),.312+.475*v+.13*sin(PI*u)))
    for(const off of [-.481,0,.481]){
      wood.beam(q(off,.721,.081),q(off,2.014,.081),.074,.081,umber,n)
    }
    for(const y of [.724,1.359,1.982])wood.beam(q(-.525,y,.078),q(.525,y,.078),.083,.081,cedar,n)
    h.halo(q(0,1.63,.106),.708,0xffae4a,n)
  }
  for(const x of [0.966,2.123,3.335])shutters(x,face,1,0x447f6f)
  const awning=(u:number,v:number)=>at(0.477+3.456*u,2.434-.314*v-.075*sin(PI*v)
    -.073*sin(PI*u)+.008*cos(8*PI*u),face+.385*v+.024)
  for(const x of [.477,1.521,2.725,3.933]){
    trim(wood,[at(x,1.794,face+.051),awning((x-.477)/3.456,1)],.041,umber)
  }
  trim(wood,curve(16,u=>plus(awning(u,1),0,-.034,-.024)),.028,cedar)
  for(let i=0;i<4;i++){
    const dye=i%2?0xa36f3e:0xc29b68
    // Pin the canvas to the spar. The edge and its seam flutter together.
    const panel=(u:number)=>(i+u)/4
    cloth.sheet(6,4,(u,v)=>awning(panel(u),v),(u,v)=>tint(dye,.821+.118*v+.154*sin(PI*u)),
      (u,v)=>[panel(u),.48*v*(1-v)])
    const flap=(u:number,v:number)=>plus(awning(panel(u),1),0,-v*(.119+.018*sin(PI*u)),.026*v)
    const hem=(v:number)=>.821+.094*v
    cloth.sheet(6,4,flap,(_,v)=>tint(dye,.68+.32*v),(u,v)=>[panel(u),v*.17])
    cloth.sheet(6,1,(u,v)=>plus(flap(u,hem(v)),0,0,.004),0xe9c990,(u,v)=>[panel(u),hem(v)*.17])
  }
  wood.beam(at(0.454,.649,1.58),at(3.937,.649,1.58),.332,.092,cedar)
  for(const x of [0.618,1.642,2.709,3.792])wood.beam(at(x,-.058,1.591),at(x,.639,1.591),.104,.106,umber)
  // Sailmakers' leftovers. The ends of the cloth rolls are exposed under
  // a pair of lashings and the loose spools sit together in the dry.
  for(let i=0;i<3;i++){
    // The shelf coordinates compress X to .392 metres per unit, but
    // the bobbin diameters are already in metres.
    const x=.862+.182*i/.392
    const r=.058+.018*(i%2)
    paint.stroke([at(x,.701,1.59),at(x,.91+.051*i,1.59)],r,[0xe15c39,0x496683,0x5a9691][i],8,1)
    for(const y of [.705,.915+.051*i])wood.stroke([at(x,y,1.59),at(x,y+.025,1.59)],r+.019,copper,8,1)
    trim(paint,[at(x,.737,1.59+r),at(x+.015,.858,1.59+r)],.011,ivory)
  }
  for(let i=0;i<3;i++){
    const x=2.849-.062*i,y=.754+.117*i
    const a=at(x,y,1.563),b=at(x+.679,y,1.563)
    const dye=[0x437a80,0xde6c44,0xeac674][i]
    paint.beam(a,b,.246,.116,dye,up,.41)
    for(const t of [.167,.77])paint.beam(at(x+t*.679-.018,y,1.563),at(x+t*.679+.018,y,1.563),.256,.128,ivory,up,.44)
  }
  for(const x of [0.963,2.117,3.328]){
    paint.beam(at(x-.093,1.026,1.535),at(x+.093,1.026,1.535),.057,.041,amber,south)
    paint.ring(at(x,.998,1.562),south,.042,.012,cord,9,3)
  }
  for(const x of [-3.304,-2.674])h.block(x,4.831,.356)
  // A bolt of sailcloth and its windlass sit across the shaded sill.
  streetGlass(h,3,2.979,1.428,1.072,1.154)
  wood.beam([2.314,1.152,4.707],[3.644,1.152,4.707],.122,.313,cedar,front)
  for(const x of [2.419,3.51])wood.beam([x,1.175,4.758],[x,1.504,4.758],.102,.102,umber)
  wood.stroke([[2.255,1.339,4.769],[3.664,1.339,4.769]],.044,copper,10,1)
  paint.stroke([[2.522,1.339,4.769],[3.347,1.339,4.769]],.126,
    (u,v)=>tint(0xdbb876,.926+.074*cos(PI*v*19)),12,19)
  for(const x of [2.586,3.275])paint.ring([x,1.339,4.769],[1,0,0],.126,.011,umber,10,4)
  wood.beam([3.645,1.339,4.769],[3.645,1.145,4.819],.047,.048,cedar)
  paint.stroke([[3.622,1.145,4.819],[3.765,1.145,4.819]],.028,amber,7,1)
  planter(h,V(2.91,-.046,4.912),.362,0xffad4e)
  h.block(2.91,4.912,.371)
  // The loft's lofted drying sail folds around the pin of an old spar.
  // Three reef points and a thin border separate its panels against sky.
  const foot=V(-.288,9.146,1.359)
  const head=plus(foot,.107,1.149,-.411)
  trim(wood,[plus(foot,0,-1.857),head],.098,umber,9)
  for(const t of [.224,.552,.89,1]){
    const p=foot.clone().lerp(head,t)
    paint.ring(p,up,.105,.033,amber,14,5)
  }
  pennant(h,plus(head,0,-.277),1,2.014,.286,0x257e81)
  for(const s of [-1,1]){
    const toe=plus(roofPoint(3,s*2.37,1.738),0,.419)
    const corner=foot.clone().lerp(head,s===1?.911:.682)
    const tack=foot.clone().lerp(head,.088)
    const make=(u:number,v:number)=>{
      const p=tack.clone().lerp(corner,v).lerp(toe,u)
      return plus(p,.051*s*sin(v*PI)*(1-u),-.185*sin(PI*u),
        .636*sin(PI*u)*(.624+.376*sin(PI*v)))
    }
    trim(wood,[foot,toe],.082,copper,7)
    trim(wood,[plus(toe,0,-.642),plus(toe,0,.223)],.097,cedar,8)
    trim(paint,[head,toe],.026,cord)
    for(let j=0;j<7;j++){
      const hue=j===0||j===4?(s>0?0x258483:0xcf5534):ivory
      h.cloth.sheet(7,6,(u,v)=>make((j+u)/7,v),
        (u,v)=>tint(hue,.788+.184*sin(PI*u)+.095*v),
        (u,v)=>[(j+u)/7,.883*sin(PI*(j+u)/7)*sin(PI*v)])
    }
    for(const v of [0,1])trim(paint,curve(17,t=>make(t,v)),.039,amber)
    for(const u of [.149,.429,.709]){
      const p=make(u,0)
      paint.ring(p,front,.081,.019,copper,9,4)
      trim(paint,[p,plus(p,0,-.219)],.015,cord)
      paint.egg(plus(p,0,-.214),[.038,.057,.038],ivory,6,4)
    }
  }
}

// The lantern and greenhouse each keep their moving mechanisms relative to
// a single raised plinth. Bake the static parts into the six house batches.
function crown(h:House,id:number,raise:number,run:number,build:(h:House,p:T.Group)=>void){
  const layers=[h.wood,h.paint,h.lamp,h.halos,h.plants,h.cloth]
  const starts=layers.map(d=>d.pos.length)
  const floor=at(h.root,[0,raise,run])
  build(h,floor)
  layers.forEach((d,i)=>{
    for(let j=starts[i];j<d.pos.length;j+=3){
      d.pos[j+1]+=raise
      d.pos[j+2]+=run
    }
  })
  const z=run-(id===1?.19:.18)
  const r=id===1?1.543:1.772
  h.wood.sheet(36,4,(u,v)=>{
    const a=TAU*u,p=radial(a,r+.172*(1-v),0,z)
    p.y=mix(roofPoint(id,p.x,p.z).y-.164,raise+(id===1?3.037:2.715),v)
    return p
  },(u,v)=>tint(rail[id],(.67+.284*cos(TAU*12*u))*(1-.367*v)),(u,v)=>[u*4,.317*v])
}

export function makeHarbor(w:World,b:Boundaries):Update {
  const shops=doors.map(({name,doorX,doorZ,angle},id)=>{
    const x=doorX-EXPANSE-4.4*sin(angle),z=doorZ-4.4*cos(angle)
    const accent=[0xdc4f33,0x344e7e,0x237962,0xdc7432][id]
    const house=new House(w,b,{name,x,z,angle,accent},deckLevel)
    frame(house,id)
    if(id===0)soundings(house)
    if(id===1){
      lensCrate(house)
      crown(house,id,3.952+eaveRaise[id],2.205,beacon)
    }
    if(id===2)crown(house,id,3.643+eaveRaise[id],2.446,glasshouse)
    if(id===3)loft(house)
    const entry=rearLoft(id)?harborEntry(house,id):undefined
    if(entry)for(const s of [-1,1])for(let j=0;j<=10;j++)
      house.block(rearLoftX+s*.988,mix(rearLoftBack,-4.84,j/10),.14)
    return {root:house.root,update:house.finish(id),entry}
  })

  const orchard=new House(w,b,{name:'The mast orchard',x:32,z:1,angle:0,accent:0xb74834})
  dressOrchard(w,orchard,shops.map(s=>s.root),trim)
  shops.push({root:orchard.root,update:orchard.finish(),entry:undefined})
  const show=shops.map(({root},i)=>{
    if(root!==orchard.root)return homeDistance(root,i)
    const fade=distanceFade(root,55,75)
    return (eye:T.Vector3)=>fade(eye.distanceTo(root.position))
  })
  return (time,dt,eye)=>{
    const evening=smooth(.38,.88,skyPhase.value)
    for(let i=0;i<shops.length;i++)if(show[i](eye)){
      shops[i].entry?.(dt,eye)
      shops[i].update(time,evening)
    }
  }
}
