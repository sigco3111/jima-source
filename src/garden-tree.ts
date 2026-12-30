import {Draw,V,col,tint} from './shape.ts'
import {random,TAU} from './math.ts'

const {cos,sin}=Math
type Point=ReturnType<typeof V>
export type Grove='orchard'|'ridge'|'marsh'|'salt'

// Each branch ends inside a cluster. The hanging sprays and notches break
// the silhouette into small marks without a transparent, camera-facing card.
const dye={
  orchard:[0x873b48,0xd68457,0xb53859,0xff867d,0xffdcab],
  ridge:  [0x503851,0xaa6b55,0x144558,0x268478,0x96c78b],
  marsh:  [0x473755,0xb07a54,0x17555a,0x54aa73,0xcfe66a],
  salt:   [0x934348,0xe3a65f,0x913d52,0xeb6e3c,0xffca48]
}

function grow(d:Draw,root:Point,kind:Grove,seed:number,near:boolean,painted=false){
  const [bark,sap,low,mid,high]=dye[kind],rand=random(seed)
  const ridge=kind==='ridge',marsh=kind==='marsh',salt=kind==='salt'
  const angle=TAU*rand(),lean=angle+.4*rand()
  const point=(at:Point,a:number,r:number,h:number)=>V(at.x+r*cos(a),at.y+h,at.z+r*sin(a))
  const wood=(u:number,v:number)=>col(bark).lerp(col(sap),(.18+.57*v)*(.74+.24*sin(TAU*u*3)))
  const leaf=(u:number,v:number)=>v<.63?col(low).lerp(col(mid),v/.63):col(mid).lerp(col(high),(v-.63)/.37)
  const start=d.count
  const fork=point(root,lean,.081,2.61)
  const rise=ridge?4.17:marsh?2.71:salt?1.65:2.17
  const peak=point(fork,lean,.29,rise)
  d.stroke([point(root,lean,0,-.32),point(root,lean,0,.27),point(root,lean,-.082,1.65),fork,
    point(fork,lean,.43,.62*rise),peak],[.44,.305,.22,.207,.126,.047],wood,near?8:5,near?7:5,1,false)
  if(near)for(let i=0;i<5;i++){
    const a=i*TAU/5+lean
    // Keep the old profile across level soil, then turn the tip down.
    // On a ridge the downhill side can drop another 30 cm under a root.
    d.stroke([point(root,a,.178,.49),point(root,a,.34,.099),point(root,a,.62,-.142),
      point(root,a,.651,-.49)],[.108,.127,.029,.014],wood,4,3,1,false)
  }
  function crown(p:Point,size:number,a:number,layer:number){
    const h=size*(ridge?.67:marsh?.51:salt?.37:.76)
    if(painted){
      // A shaded heart and overlapping curved sprays. The first two turn
      // up and down so a walker also sees leaves overhead and from above.
      d.egg(p,[size*.72,h*.69,size*.73],leaf,6,3)
      const count=near?7:5
      for(let j=0;j<count;j++){
        const q=j*2.4+a
        const pitch=j===0?-.97:j===1?1.11:.37*sin(4*q)
        const radial=V(cos(q)*cos(pitch),sin(pitch),sin(q)*cos(pitch))
        const side=V(-sin(q),0,cos(q)),up=V().crossVectors(side,radial)
        const reach=size*(ridge?1.27:1.1)
        d.sheet(near?3:2,near?2:1,(u,v)=>{
          const x=u*2-1,y=v*2-1
          return p.clone().addScaledVector(side,reach*x)
            .addScaledVector(up,h*(.89*y+.17*x*cos(q)))
            .addScaledVector(radial,size*(.93-.29*x*x-(near?.21:0)*y*y))
        },(u,v)=>leaf(u,.24+.64*v+.093*sin(q)+.04*pitch),(u,v)=>[4+u,v])
      }
      if(!near)return
      for(let j=0;j<21;j++){
        const q=a+j*2.399
        const b=point(p,q,.54*size,-h*.26)
        const c=point(b,q,.49*size,size*(marsh?-.89-.44*cos(q*4):ridge?-.32:-.14+.17*cos(q*5)))
        const middle=b.clone().lerp(c,.61)
        const width=size*(.048+.035*sin(q*2+.34*j))
        const k=d.add(b,low)
        d.add(point(middle,q+1.57,width,h*.12),mid)
        d.add(c,tint(high,.66))
        d.add(point(middle,q-1.57,width,h*.098),mid)
        d.quad(k,k+1,k+2,k+3)
      }
      return
    }
    // Planter trees share the city's opaque masonry draw.
    d.egg(p,[size,h,size*.93],leaf,8,4,undefined,(v,u,t)=>{
      const q=u*TAU+a
      v.multiplyScalar(.99+.089*sin(q*4+layer)*sin(t*Math.PI))
      v.y+=h*.18*cos(3*q+layer)*sin(t*Math.PI)
      v.x+=size*(t-.52)*.28
    })
    for(let j=0;j<4;j++){
      const q=a+j*2.399
      const b=point(p,q,size*.68,h*(.18+.34*sin(j*2.1+a)))
      d.egg(b,[.47*size,.59*h,.47*size],leaf,5,2)
    }
    // Near the lip, split a longer stroke into a dark and a bright facet.
    for(let j=0;j<15;j++){
      const q=a+j*2.399
      const b=point(p,q,.73*size,h*(.46+.29*sin(j*3.19+a)))
      const c=point(b,q,.39*size,size*(.13+.24*cos(q*5)))
      const h1=point(b,q+.6,.31*size,.043),h2=point(b,q-.63,.27*size,.106)
      const i=d.add(b,mid)
      d.add(h1,mid);d.add(c,high);d.add(h2,tint(high,.84))
      d.quad(i,i+1,i+2,i+3)
    }
  }
  const count=ridge?8:6
  for(let i=0;i<count;i++){
    const f=i/count,a=angle+i*2.399+.17*rand()
    const length=(ridge?1.26:1.45)-f*(ridge?.83:.44)+.16*rand()
    const foot=f<.36?fork:point(fork,lean,.42*f,rise*(f-.27))
    const end=point(fork,a,length,.87+f*(rise-.72)+.12*rand())
    const elbow=point(foot,a,length*.51,.31)
    d.stroke([foot,elbow,end],[.14-.049*f,.093,.042],wood,near?5:3,near?4:2,1,false)
    crown(end,(ridge?.94-.33*f:marsh?1.07:1)+.14*rand(),a,i)
  }
  crown(peak,ridge?.79:1.09,lean,count)
  // Wind flex starts above the fork. Keep the stem and all roots still.
  for(let i=start;i<d.count;i++){
    if(painted&&d.uv[i*2]>=4)continue
    const y=d.pos[i*3+1]-root.y
    d.uv[i*2+1]=Math.max(0,(y-2.43)/rise)
  }
}

/** A flowering orchard standard for a city planter. 3 m crown clearance. */
export function orchardTree(d:Draw,x:number,y:number,z:number,seed:number){
  grow(d,V(x,y,z),'orchard',seed,true)
}

export function groveTree(kind:Grove,near:boolean){
  const d=new Draw()
  grow(d,V(),kind,229125,near,true)
  return d
}
