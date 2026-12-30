import * as T from 'three'
import {Draw,V,col,tint} from './shape.ts'
import {TAU,clamp,smooth} from './math.ts'
import type {Planting} from './garden-plan.ts'
import {groveTree} from './garden-tree.ts'

const {sin,cos,PI}=Math
type Point=T.Vector3
const ray=(p:Point,a:number,r:number,h:number)=>V(p.x+cos(a)*r,p.y+h,p.z+sin(a)*r)
const amber=0xffb949,ivory=0xffedbd,opal=0x8de9d6
const stone=(u:number,v:number)=>col(0x393249).lerp(col(0xaba3a4),v).multiplyScalar(.94+.16*sin(u*TAU*3))
type Hang=(pivot:Point,tip:Point,draw:()=>void)=>void

function lantern(d:Draw,glow:Draw,p:Point,r:number){
  const body=(u:number,v:number)=>col(0xd64940).lerp(col(amber),.84*v+.14*cos(5*TAU*u))
  d.egg(p,[r,1.47*r,r],body,12,7,undefined,(v,u)=>v.multiplyScalar(1+.076*cos(u*TAU*6)))
  glow.egg(ray(p,0,0,-r*1.24),[.56*r,.61*r,.56*r],ivory,8,5)
  d.ring(ray(p,0,0,-r),[0,1,0],r*.78,r*.104,0xe9a43f,14,4)
}

function orchard(d:Draw,light:Draw,hang:Hang){
  const boughs=groveTree('orchard',true)
  for(let i=0;i<boughs.count;i++){
    const j=i*3
    d.pos.push(boughs.pos[j]*2.36,boughs.pos[j+1]*1.95,boughs.pos[j+2]*2.36)
    d.colors.push(boughs.colors[j],boughs.colors[j+1],boughs.colors[j+2])
    d.uv.push(boughs.uv[i*2],boughs.uv[i*2+1])
  }
  d.indices.push(...boughs.indices)
  const tendrils=d.count
  // A second trunk spirals up inside the split branches, following the
  // same helix as the low fringe of amber seed vessels.
  for(const s of [-1,1]){
    const points=Array.from({length:14},(_,i)=>ray(V(),s*PI*.5+i*.38,.7+i*.04,i*.562-.37))
    d.stroke(points,t=>.357-.241*t,(u,v)=>tint(0xb95a3e,.82+.21*cos(u*TAU*4)+.21*v),9,26)
  }
  for(let i=0;i<15;i++){
    const a=i*TAU/15,p=ray(V(),a,2.76+.42*sin(4*a),3.26+.71*cos(3*a))
    const b=ray(V(),a,2.32,7.52+.53*cos(a*2))
    d.stroke([V(0,6.47,0),b,ray(b,a,.83,-.42)],[.11,.081,.019],0x863946,6,8)
    hang(b,p,()=>{
      d.stroke([b,ray(p,a,.184,1.42),p],[.036,.019,.012],0x893442,4,8)
      lantern(d,light,p,.163+.05*sin(4*a))
    })
  }
  for(let i=tendrils;i<d.count;i++)d.uv[i*2+1]=0
}

function ridge(d:Draw,light:Draw,hang:Hang){
  // Wind-cut slabs fork around a suspended resonator. The leading
  // slab is shorter to open a window from the approach up the ridge.
  for(const s of [-1,1]){
    const height=s<0?12.3:9.6
    const points=[V(s*.77,-1.4,0),V(s*.99,1.84,0),V(s*2.68,5.76,-.22),
      V(s*2.35,height*.85,-.1),V(s*1.058,height,.21)]
    d.stroke(points,[1.31,1.12,.749,.432,.018],stone,7,13,.86)
    d.stroke(points.map(p=>p.clone().add(V(0,0,.4))),[.26,.28,.2,.137,.002],0xd2b079,5,13)
    for(let i=0;i<5;i++){
      const p=V(s*(1.39+.69*cos(i)),0,.74*sin(i)),u=3.8-.45*i
      d.stroke([ray(p,0,0,-1.34),ray(p,0,s*.37,u*.72),ray(p,0,s*.88,u)],[.553,.345,.016],
        (x,v)=>col(0x364057).lerp(col(0x83b296),v),5,5)
    }
  }
  const hub=V(0,6.08,.08)
  d.ring(hub,[0,0,1],2.23,.159,0xbb6e45,54,6)
  light.ring(hub,[0,0,1],2.045,.034,opal,54,4)
  for(let i=-3;i<=3;i++){
    const x=i*.43,top=6.08+Math.sqrt(2.23**2-x*x)
    const start=7.09+.37*cos(i),end=5.45-.79*cos(i*1.18)
    hang(V(x,top,.08),V(x,end,.08),()=>{
      d.stroke([[x,top,.08],[x,start,.08]],.018,0x49233e,4,2)
      d.stroke([[x,start,.08],[x,end,.08]],[.11,.067],(u,v)=>col(amber).lerp(col(0x448c85),v),7,3)
      light.egg([x,end,.08],[.097,.142,.097],ivory,7,4)
    })
  }
}

function shell(d:Draw,light:Draw){
  // Each chamber is tangent to the one inside it. The aperture faces
  // the road, with a second smaller whorl visible in the shadow within.
  const radius=(t:number)=>.306*Math.exp(2.1*t)
  const point=(t:number)=>{
    const a=(t-1)*TAU*1.65-.53,r=radius(t)-.306
    return V(r*cos(a),5.27+r*sin(a),.29*t)
  }
  d.stroke([[0,-.87,0],[0,1,.08],[-.23,2.15,.15],[.46,3.27,.21]],
    [1.78,1.28,.92,.73],(u,v)=>col(0x63374c).lerp(col(0xd1834b),v),10,12)
  const shellColor=(u:number,v:number)=>col(0xffd196).lerp(col(0xb23549),
    .38+.32*sin(44*PI*v+.86*sin(6*PI*u))+.12*sin(24*PI*u))
  const spine=Array.from({length:68},(_,i)=>point(i/67))
  d.stroke(spine,t=>.572*radius(t),shellColor,22,168,1,false)
  for(let i=3;i<=22;i++){
    const t=i/22,p=point(t),normal=point(t+.002).sub(point(t-.002)).normalize()
    d.ring(p,normal,.57*radius(t),.012+t*.037,i%3?ivory:amber,22,4)
    if(i===22){
      d.ring(p,normal,.549*radius(t),.126,ivory,42,7)
      const lip=p.clone().addScaledVector(normal,-.023)
      d.stroke([lip,lip.clone().addScaledVector(normal,-.19),lip.clone().addScaledVector(normal,-.74)],
        [1.34,1.13,.52],(u,v)=>col(0xf38a59).lerp(col(0x372455),v),32,12,1,false)
      light.egg(lip.clone().addScaledVector(normal,-.65),[.56,.56,.56],opal,18,9)
    }
  }
  for(let i=0;i<18;i++){
    const a=i*TAU/18,p=ray(V(),a,1.12,-.71),h=2.94+1.24*sin(a*5)
    const tip=ray(p,a,.48+.17*h,h)
    d.stroke([p,ray(p,a,.31,h*.64),tip],[.379,.236,.013],
      (u,v)=>col(0x21465e).lerp(col(0x68ceb9),v),5,5)
  }
  light.egg([0,5.27,.22],[.16,.16,.16],opal,14,8)
}

function lilies(d:Draw,light:Draw,hang:Hang){
  for(let i=0;i<5;i++){
    const a=i*2.4,p=ray(V(),a,i?2.97:0,i?4.69+.73*cos(a):8.05)
    const joint=ray(V(),a,.51,2.27)
    d.stroke([ray(V(),a,.32,-.52),joint,ray(p,a,-.45,-1.33),p],
      [.426,.276,.146,.129],(u,v)=>col(0x205757).lerp(col(0xb6cc69),v),8,11)
    const r=i?1.76:3.39
    for(let j=0;j<11;j++){
      const angle=j*TAU/11+a
      d.sheet(4,7,(u,v)=>{
        const s=u-.5,l=v*r
        const height=r*(.21*sin(v*PI)+.217*v*v-.22*s*s*v+.063*cos(j*3)*v)
        return ray(p,angle+s*.86,l*(1-.66*s*s*v*v),height)
      },(u,v)=>col(0x1a7672).lerp(col(0xcbe467),v*(.82+.17*cos(u*TAU))))
    }
    for(let j=0;j<6;j++){
      // Exactly the fifth cross-section on every other petal's midrib.
      const q=a+TAU*j*2/11,v=5/7
      const start=ray(p,q,r*v,r*(.21*sin(v*PI)+.217*v*v))
      const tip=ray(p,q,r*.81,-.89-.49*sin(j*3.3))
      hang(start,tip,()=>{
        d.stroke([start,tip],.028,0x348060,4,2)
        lantern(d,light,tip,.237)
      })
    }
  }
}

const shapes={orchard,ridge,marsh:lilies,salt:shell}
export function gardenLandmark(parent:T.Group,p:Planting,canopy:T.ShaderMaterial,shadow:T.MeshDepthMaterial){
  const root=new T.Group(),d=new Draw(),light=new Draw()
  root.name=({orchard:'Seed tree',ridge:'Wind chimes',marsh:'Hanging lilies',salt:'Sunset shell'})[p.grove]
  root.position.set(p.x,p.y,p.z)
  root.rotation.y=p.turn
  const drops:{pivot:Point,tip:Point,from:number,to:number,first:number,last:number}[]=[]
  shapes[p.grove](d,light,(pivot,tip,draw)=>{
    const from=d.count,first=light.count
    draw()
    drops.push({pivot,tip,from,to:d.count,first,last:light.count})
  })
  const mesh=d.build(root,p.grove==='orchard'?canopy:'paint')
  if(p.grove==='orchard')mesh.customDepthMaterial=shadow
  const hearts=light.build(root,'sun',false,false)
  const stems=mesh.geometry.getAttribute('position') as T.BufferAttribute
  const bulbs=hearts.geometry.getAttribute('position') as T.BufferAttribute
  const spark=new Draw()
  const sources=drops.length?drops.map(v=>v.tip):[V(.02,5.23,.27)]
  for(const s of sources)for(let i=0;i<(drops.length?3:19);i++){
    const k=spark.count
    const a=(i*2.4+s.x),r=.026+.014*sin(a*1.73)
    spark.add(ray(s,a,r,0),ivory);spark.add(ray(s,a,0,r*2),amber)
    spark.add(ray(s,a,-r,0),ivory);spark.add(ray(s,a,0,-r*2),ivory)
    spark.quad(k,k+1,k+2,k+3)
  }
  const motes=spark.build(root,'sun',false,false)
  motes.frustumCulled=false
  const drifting=motes.geometry.getAttribute('position') as T.BufferAttribute
  const c=cos(p.turn),s=sin(p.turn)
  let moving=false
  parent.add(root)
  return (time:number,strength:number,eye:Point)=>{
    const range=root.position.distanceToSquared(eye)
    root.visible=range<220*220
    if(!root.visible)return
    ;(hearts.material as T.MeshBasicMaterial).color.setScalar(1.19+strength*.24*sin(1.76*time+p.turn))
    const drift=strength*smooth(42*42,24*24,range)
    motes.visible=drift>.18
    if(!moving&&!drift)return
    moving=drift>0
    // Carry each lamp with its own stem. Rebuild from rest coordinates,
    // including after a camera cut or a paused-clock terrain preview.
    for(const {pivot,tip,from,to,first,last} of drops){
      const x=p.x+c*pivot.x+s*pivot.z,z=p.z+c*pivot.z-s*pivot.x
      const gust=sin(.74*x-.24*z+time*2.07+sin(.86*z-time*.49))
      const dx=-.106*drift*(gust+.36*sin(time*3.12+x)),dz=.038*drift*gust
      const du=c*dx-s*dz,dv=s*dx+c*dz
      for(let j=from;j<to;j++){
        const k=j*3,t=clamp((pivot.y-d.pos[k+1])/(pivot.y-tip.y))
        stems.setX(j,d.pos[k]+t*du);stems.setZ(j,d.pos[k+2]+t*dv)
      }
      for(let j=first;j<last;j++){
        bulbs.setX(j,light.pos[3*j]+du);bulbs.setZ(j,light.pos[3*j+2]+dv)
      }
    }
    if(drops.length)stems.needsUpdate=bulbs.needsUpdate=true
    if(!motes.visible)return
    for(let i=0;i<spark.count;i+=4){
      const phase=i*.6283,life=(time*.231+.413*i)%1
      const spread=sin(PI*life)*drift
      const fall=life*(p.grove==='ridge'?3.6:1.89)
      const wind=life*(.49*sin(phase)-.83),cross=life*.72*cos(phase)
      const origin=sources[Math.floor(i/12)]??sources[0]
      for(let j=i;j<i+4;j++)drifting.setXYZ(j,
        origin.x+(spark.pos[j*3]-origin.x)*spread+c*wind-s*cross,
        origin.y+(spark.pos[j*3+1]-origin.y)*spread-fall,
        origin.z+(spark.pos[j*3+2]-origin.z)*spread+s*wind+c*cross)
    }
    drifting.needsUpdate=true
  }
}
