import * as T from 'three'
import {Draw,V,col,material,type Point} from './shape.ts'
import {Cambium,barkMaterial} from './cambium.ts'
import {oval,rosette} from './botany.ts'
import {TAU,random,clamp,smooth,mix,noise,sample} from './math.ts'
import {ground as elevation,EXPANSE} from './map.ts'
import {gateTree} from './home-sites.ts'
import {distanceFade} from './visibility.ts'
import type {World,Update} from './world.ts'
import type {Boundaries} from './walk.ts'
import type {Art} from './paint.ts'

const {sin,cos,abs}=Math
type Spine=T.Vector3[]

// Use the axis of the actual rings, not the control polygon of the spline.
// The latter can be several twig diameters away at a tight bend.
function nearest(wood:Spine[],p:T.Vector3){
  let best=Infinity
  const foot=V(),span=V(),q=V()
  for(const axis of wood)for(let j=1;j<axis.length;j++){
    const a=axis[j-1]
    span.subVectors(axis[j],a)
    const u=clamp(q.subVectors(p,a).dot(span)/Math.max(1e-10,span.lengthSq()))
    q.copy(a).addScaledVector(span,u)
    const d=q.distanceToSquared(p)
    if(d<best){ best=d; foot.copy(q) }
  }
  return foot
}

// Both edges of a folded leaf meet at the petiole and again at the tip.
// Skip the collapsed triangles that the regular sheet grid introduces.
function trimLeaves(d:Draw){
  const ix=d.indices,p=d.pos
  const same=(a:number,b:number)=>abs(p[a]-p[b])+abs(p[a+1]-p[b+1])+abs(p[a+2]-p[b+2])<1e-8
  let n=0
  for(let j=0;j<ix.length;j+=3){
    const a=ix[j],b=ix[j+1],c=ix[j+2]
    if(same(3*a,3*b)||same(3*b,3*c)||same(3*c,3*a))continue
    ix[n++]=a; ix[n++]=b; ix[n++]=c
  }
  ix.length=n
}

export function growForest(w:World,bounds:Boundaries,art:Pick<Art,'crown'>,small:boolean):Update{
  let village=0
  const banks:((eye:T.Vector3)=>void)[]=[]
  const ground=(x:number,z:number)=>elevation(x+village,z)
  const seed=random(20570),detailSeed=random(8814)
  let g=new Cambium(),sprays=new Draw(),tufts=new Draw()
  const shades=[0x784831,0x51403a,0x805336,0x9c6b40]
  const up=V(0,1,0)
  const stem=barkMaterial(),leaves=material('leaves')
  const leaders=new WeakMap<Spine,{start:number,sides:number}>()
  const canopy=art.crown?.clone()??null
  if(canopy){
    canopy.offset.y=.5
    canopy.anisotropy=1
  }
  const leafMaterial=new T.MeshLambertMaterial({map:canopy,alphaTest:.466,vertexColors:true,side:T.DoubleSide,alphaToCoverage:true})
  leafMaterial.name='tuft'
  // A single island-wide bounding sphere always intersects both cameras.
  // Keep the same three materials and give each bank its own bounds.
  function bank(name:string){
    trimLeaves(sprays)
    const grove=new T.Group()
    grove.name=name
    grove.position.x=village
    g.build(grove,stem).name='Windward heartwood'
    // The broad wash pivots about its central twig. Its signed UV is also
    // the wind weight. The map transform restores the painted coordinates.
    for(let i=1;i<tufts.uv.length;i+=2)tufts.uv[i]-=.5
    tufts.build(grove,leafMaterial,true).name='Painted upper shade'
    const tips=sprays.build(grove,leaves,false)
    tips.name='Leaf rosettes'
    // The painted crown has the full silhouette. Retire only the small
    // solid leaves, relative to the closest point of their own tree bank.
    tips.geometry.computeBoundingBox()
    const box=tips.geometry.boundingBox!.clone().translate(grove.position)
    const fade=distanceFade(tips,small?22:32,small?34:46)
    banks.push(eye=>{fade(box.distanceToPoint(eye))})
    w.root.add(grove)
    g=new Cambium(); sprays=new Draw(); tufts=new Draw()
  }
  // Trunks have cambium ridges, a twisted cross section and forks that
  // narrow into the crown. Let the roots follow the real slope.
  function limb(points:Point[],width:number[],steps=12,sides=11){
    if(width[0]>.48)sides=Math.max(sides,small?20:28)
    const start=g.count
    const axis:Spine=[]
    const phase=seed()*TAU
    const reserve=(t:number)=>sample(width,t)
    const radius=(t:number)=>reserve(t)*(1+.043*sin(27*t+phase)+.033*cos(14*t+.2*phase))
    const tone=col(shades[Math.floor(4*seed())])
    const dark=col(0x45353a),lichen=col(0x7f933e)
    g.stroke(points,radius,(u,v,p)=>{
      const n=sin(u*6*TAU+v*4.267+phase)+.611*cos(u*9*TAU-v*6.844+.7)
      const green=smooth(.47,1.37,sin(TAU*u+4*v+phase)+.418*sin(p.x*3.9-p.y*2.4+p.z))*.37
      return dark.clone().lerp(tone,smooth(-1.09,.84,n)).lerp(lichen,green).multiplyScalar(.824+.213*cos(u*TAU)+.26*v)
    },sides,steps,.887)
    g.wrapRings(start,sides,steps,phase/TAU)
    for(let j=0;j<=steps;j++){
      const at=(j*(sides+1)+start)*3
      const p=V()
      for(let i=0;i<sides;i++)p.add(V().fromArray(g.pos,at+3*i))
      p.multiplyScalar(1/sides)
      axis.push(p)
      for(let i=0;i<=sides;i++){
        const k=at+3*i,angle=i*TAU/sides,t=j/steps
        const wobble=.078*sin(angle*6+4*t+phase)+.051*cos(3*angle+7.17*t)
        g.pos[k]+=(g.pos[k]-p.x)*wobble
        g.pos[k+1]+=(g.pos[k+1]-p.y)*wobble
        g.pos[k+2]+=(g.pos[k+2]-p.z)*wobble
      }
    }
    if(width[0]>.48)leaders.set(axis,{start,sides})
    return axis
  }

  // Sea ears drink the morning mist on the saltward side of a fork. The
  // underside folds like gills, then rolls into the pale rim of a shallow
  // amber cup. Sample an actual point of cambium for each buried heel.
  function shelf(axis:Spine,level:number,yaw:number,length:number){
    const {start,sides}=leaders.get(axis)!
    const j=Math.round(level*(axis.length-1)),row=start+j*(sides+1)
    const facing=V(cos(yaw),0,sin(yaw))
    const q=V(),out=V()
    let best=-2
    for(let i=0;i<sides;i++){
      q.fromArray(g.pos,3*(row+i)).sub(axis[j])
      const score=q.dot(facing)/q.length()
      if(score>best){out.copy(q);best=score}
    }
    const p=axis[j].clone().add(out)
    // The bracket roots into a tilted rib but its new growth seeks level.
    out.y*=.14
    out.normalize()
    const side=V().crossVectors(out,up).normalize()
    const lift=V().crossVectors(side,out).normalize()
    // The back of the disc penetrates the bark even at a tight bend.
    const point=(x:number,y:number,z:number)=>p.clone().addScaledVector(out,x*length)
      .addScaledVector(lift,y*length).addScaledVector(side,z*length)
    const rings=[
      [.317,-.149,0x602847],[.609,-.097,0xc7504e],[.874,-.021,0xfb935d],
      [.956,.047,0xffcb6d],[1,.104,0xffe99b],[.995,.149,0xfff7d9],
      [.944,.152,0xffc346],[.865,.109,0xd86629],[.681,.063,0xffae44],
      [.614,.054,0xffce73],[.551,.046,0xc75d35],[.331,.032,0x884046]
    ]
    const n=small?18:length>.235?44:26
    const bottom=g.add(point(.31,-.19,0),0x69384a,.04,.01)
    const top=g.add(point(.31,.051,0),0x753853,.04,.01)
    for(let k=0;k<rings.length;k++){
      const [r,h,tone]=rings[k],dye=col(tone)
      const row=g.count
      for(let i=0;i<n;i++){
        const a=TAU*i/n
        const rim=r*(1+.045*sin(4*a+yaw)+.076*sin(3*a-yaw)+.021*cos(8*a+yaw))
        const x=.31+.695*rim*cos(a)
        const z=.836*rim*sin(a)*(1+.32*cos(a))
        const fold=k<3&&i%2
        const y=h+.03*rim*cos(a)+r*r*(.046*sin(5*a+yaw)+.055*sin(3*a)+.039*sin(a))+(fold?.028:0)
        const value=(fold?.395:1)*(1.196+.217*cos(a-.54))
        const next=row+(i+1)%n,id=g.add(point(x,y,z),dye.clone().multiplyScalar(value),.04+.045*x,.01+.023*z)
        if(!k)g.indices.push(bottom,id,next)
        else g.quad(id-n,id,next,next-n)
        if(k===rings.length-1)g.indices.push(top,next,id)
      }
    }
    if(length>.224){
      // Only mature cups unfold a crest. Stiff teal vanes curl toward
      // the air with a pale, pollen-coated tip and a sheltered foot.
      const base=col(0x143748),jade=col(0x369d81),pollen=col(0xffd85a)
      for(let i=0;i<5;i++){
        const k=(i-2)*.5,f=.513+.114*cos(2.17*i+yaw)-.091*k*k
        sprays.sheet(2,small?4:6,(u,v)=>{
          const s=u*2-1
          const width=.091*Math.pow(Math.max(0,sin(Math.PI*v)),.65)
          const z=.138*sin(3*yaw)+k*(.064+.54*v)
          return point(.32+.216*v*v+.111*cos(i*2.4)*v+width*s,
            .003+f*v+.086*sin(Math.PI*v)+width*.427*s,z+.29*width*(1-s*s))
        },(u,v)=>base.clone().lerp(jade,smooth(.03,.76,v))
          .lerp(pollen,smooth(.681,.962,v)).multiplyScalar(u===.5?1.37:.85),(u,v)=>[u,.26*v])
      }
    }
  }

  // A tapered, crooked two-segment spur is enough for a leaf stem. The
  // terminal vertex is shared in space with every leaf base in the spray.
  const young=col(0x805437),bud=col(0x716536),shade=col(0x483339)
  function spur(a:T.Vector3,b:T.Vector3,width:number,bow=.14,terminal=0){
    const dir=b.clone().sub(a),len=dir.length()
    if(len<.0001)return [a,b]
    dir.divideScalar(len)
    const n=V().crossVectors(dir,abs(dir.y)>.87?V(1,0,0):up).normalize()
    const m=V().crossVectors(n,dir)
    const bend=sin(b.x*5.27+b.z*4.82-b.y*1.83)
    const knee=a.clone().lerp(b,.538).addScaledVector(m,bow*len).addScaledVector(n,bend*.157*len)
    const base=g.count
    for(let j=0;j<3;j++){
      const ang=TAU*j/3+bend
      const axis=n.clone().multiplyScalar(cos(ang)).addScaledVector(m,sin(ang))
      g.add(a.clone().addScaledVector(axis,width),j===1?young:shade,0,j/3)
      g.add(knee.clone().addScaledVector(axis,width*.64),j===0?shade:young,len*.28,j/3)
      if(terminal)g.add(b.clone().addScaledVector(axis,terminal),bud,len*.48,j/3)
    }
    const tip=g.add(b,bud,len*.48,.5)
    const stride=terminal?3:2
    for(let j=0;j<3;j++){
      const i=base+stride*j,k=base+stride*((j+1)%3)
      g.quad(i,k,k+1,i+1)
      if(terminal)g.quad(i+1,k+1,k+2,i+2)
      g.indices.push(i+stride-1,k+stride-1,tip)
    }
    return [a,knee,b]
  }

  function graft(wood:Spine[],p:T.Vector3,r:number,bow=.14){
    return spur(nearest(wood,p),p,r,bow)
  }
  // Reconnect the opening tree's fine twigs after the lift. The lift is
  // nonlinear, so a point halfway along a spur must be projected anew.
  let windward=true
  const finishCrowns:(()=>void)[]=[]
  // Curved, painted boughs sit on different planes, with a second layer
  // of individual folded leaves growing from the branch tips.
  function crown(center:T.Vector3,r:number,sun=.5,detail=false){
    const offset=seed()*TAU,h=r*(.521+.148*seed())
    const count=small?6:9
    const knots:Spine=[],buds:Spine=[]
    const patch=noise(center.x*.261+center.y*.19,center.z*.267)
    const warm=clamp(.513+.524*patch+.14*(sun-.5))
    const deep=col(0x67afbc).lerp(col(0x9ece83),warm)
    const sky=col(0xedf7ce).lerp(col(0xffe197),warm)
    const tips=col(0x91d460).lerp(col(0xffcd52),warm)
    const gold=col(0xffca61).multiplyScalar(1.52)
    for(let j=0;j<count;j++){
      const a=j*2.4+offset,w=r*(1.03+seed()*.281)
      const phase=seed()*TAU
      const k=j/(count-1)
      const tilt=mix(-.672,1.38,k)
      const d=V(cos(a)*cos(tilt),sin(tilt),sin(a)*cos(tilt))
      const tangent=V(-sin(a),0,cos(a)),normal=V().crossVectors(tangent,d).normalize()
      const pos=center.clone().addScaledVector(d,r*.369)
      const hue=deep.clone().lerp(sky,clamp(.57*sin(tilt)+.65*sun)).multiplyScalar(.612+.602*k+.258*seed())
      const rake=sin(a-.57*center.x+phase)
      const light=smooth(-.21,1.26,.73*k+.4*sun+.58*rake)
      // Take a finger to the centre of every leaf mass, then grow the
      // individual rosettes from those fingers, including on the underside.
      knots.push(pos.clone().addScaledVector(d,r*.496))
      tufts.sheet(4,windward||detail?4:2,(u,v)=>{
        const x=2*u-1,y=2*v-1
        return pos.clone().addScaledVector(tangent,w*x)
          .addScaledVector(normal,h*(y+.29*x*sin(phase)+.12*sin(4*x)*rake))
          .addScaledVector(d,r*(.496-.351*x*x-.18*y*y+.164*x*y*cos(phase)))
      },(u,v)=>{
        const edge=smooth(.39,.93,v+.165*rake*(2*u-1))
        return hue.clone().multiplyScalar(.835+.294*v).lerp(gold,edge*light*.62)
      })
    }
    // Looking up through a crown, see the cool core behind the bright
    // outer leaves. The centre of the folded layer sits on the branch end.
    const shadow=deep.clone().multiplyScalar(.672)
    tufts.sheet(4,2,(u,v)=>{
      const a=(2*u-1)*r*.846,b=(2*v-1)*r*.631
      return center.clone().add(V(a*cos(offset)+b*sin(offset),
        .18*b+.194*a*a/r,b*cos(offset)-a*sin(offset)))
    },shadow)
    const n=detail?19:small?4:8
    for(let j=0;j<n;j++){
      const fringe=windward&&(j===1||j===4||j===8||j===15)
      const a=j*2.391+offset,rise=fringe?-.94+.47*seed():-.71+seed()*1.476
      // At the edge of a crown, individual leaves turn down into the
      // visitor's sight line. Break up the continuous arc of the wash.
      const edge=j===0||detail&&j%4===0
      const radius=r*(edge?.988:.757)*cos(rise)
      const p=center.clone().add(V(radius*cos(a),h*(sin(rise)-(fringe?.677:edge?.214:0)),radius*sin(a)))
      const tone=col(0x26695a).lerp(tips,smooth(-.74,.61,rise+.34*sun+.333*seed()))
      if(fringe)tone.lerp(col(j===4?0xb4ce5e:0x6aad6d),.74)
      if(edge)tone.lerp(col(rise>.14?0xffcd4b:0x8bc76b),.436)
      buds.push(p)
      rosette(sprays,seed,p,r*((fringe?.231:.181)+.172*seed()),detail?8:6,tone.getHex(),0x225544,fringe?.316:edge?.347:.211,fringe?5:detail?4:3)
    }
    function attach(){
      const fingers:Spine[]=[]
      for(let j=count-1;j>=0;j--){
        // Alternate the nodes up the leader instead of radiating a wheel
        // of sticks from one point. Side shoots fork below the outer leaf.
        const parent=fingers[j+3]??fingers[j+1]
        const joint=parent?parent[0].clone().lerp(parent[1],j+3<count?.827:.48):center
        fingers[j]=spur(joint,knots[j],r*(detail?.025:.017),.127)
      }
      for(const p of buds)graft(fingers,p,r*(detail?.017:.012))
    }
    if(windward)finishCrowns.push(()=>{
      for(const p of [center,...knots,...buds])p.y=lifted(p.x,p.y)
      attach()
    })
    else attach()
  }
  function roots(x:number,z:number,r:number,ferns=false){
    const y=ground(x,z)
    const pos=V(x,y,z)
    bounds.block(x+village,z,r*.858)
    for(let j=0;j<8;j++){
      const a=j*TAU/8+seed()*.343
      const dx=cos(a)*r,dz=sin(a)*r
      const reach=1.48+.977*seed()
      const xyz=(t:number)=>V(x+dx*t,ground(x+dx*t,z+dz*t),z+dz*t)
      const end=xyz(reach)
      // Bury the upper cut inside the trunk. Let the root swell only
      // where it breaks the surface, even on the leaning windward tree.
      const buttress=limb([pos.clone().add(V(dx*.151,.715*r,dz*.173)),xyz(.734).add(V(0,.305*r,0)),
        xyz(reach*.769).add(V(0,.034,-.043)),end.add(V(0,-.122,0))],[.208*r,.341*r,.129*r,.008],10,windward?14:9)
      if(windward&&(j===2||j===3)){
        const joint=buttress[4]
        const bud=joint.clone().addScaledVector(up,.279*r)
        spur(joint,bud,.042*r)
        rosette(sprays,random(12681+j),bud,r*(j===2?.374:.439),9,0x94bd54,0x194943,-.094,5)
      }
      if(j%2===0){
        const bud=xyz(reach*.79).addScaledVector(up,.064*r)
        graft([buttress],bud,.042*r)
        rosette(sprays,seed,bud,r*.613,10,0x8cba52,0x104e48,.005)
      }
      if(ferns)for(let i=0;i<3;i++){
        const q=xyz(reach*(.452+.44*detailSeed()))
        q.x+=.494*r*(detailSeed()-.5); q.z+=.494*r*(detailSeed()-.5)
        q.y=ground(q.x,q.z)+.036
        graft([buttress],q,.043*r)
        rosette(sprays,detailSeed,q,r*(.66+.596*detailSeed()),9,i===0?0x78bc5c:0x4a9770,0x104536,.049,5)
      }
      if(j%3===1)bounds.block(x+village+dx*.776,z+dz*.78,r*.408)
    }
  }
  function tree(x:number,z:number,size:number,dir:number,number:number,raise=0,ferns=false,ears?:number){
    const base=V(x,ground(x,z),z)
    const here=(a:number,b:number,c:number)=>base.clone().add(V(a*size,b*size,c*size))
    const pole=V(sin(dir),0,cos(dir))
    const trunk=(y:number,r:number,o=0)=>here(pole.x*r+pole.z*o,y+raise/size*smooth(.7,2.42,y),pole.z*r-pole.x*o)
    const feet=size<.7?.516:.719
    roots(x,z,size*feet,ferns)
    const leader=limb([trunk(-.26,0),trunk(.827,.083),trunk(2.151,.465),trunk(3.48,1.124,-.26),trunk(4.529,.936,-.061),trunk(5.226,1.121,.376),trunk(5.92,1.121,.42)],
      [feet,.571,.414,.416,.221,.133,.019].map(p=>p*size),21,18)
    if(ears!==undefined){
      shelf(leader,.237,ears,(size<.76?.296:.359)*size)
      shelf(leader,.289,ears-.397,.232*size)
      shelf(leader,.19,ears+.514,.166*size)
    }
    for(let j=0;j<number;j++){
      const k=(j+.27)/number,a=dir+j*TAU*.3883
      const start=trunk(2.334+2.893*k,.619+.462*k)
      const reach=(3.68-1.51*k)*size
      const rise=(1.519+.66*seed())*size
      const d=V(cos(a),0,sin(a)),tangent=V(sin(a),0,-cos(a))
      const at=(u:number,v:number,twist:number)=>start.clone().addScaledVector(d,u*reach).addScaledVector(up,v*rise).addScaledVector(tangent,twist*reach)
      const mid=at(.427,.733,.063),end=at(1,1,.123)
      const scaffold=limb([nearest([leader],start),at(.29,.354,-.024),mid,at(.767,.836,.203),end],[.253,.214,.146,.082,.026].map(t=>t*size*(1-.36*k)),14,10)
      crown(end,(1.26+.43*seed())*size,k)
      const twig=at(.79,1.237,-.29)
      const fork=limb([nearest([scaffold],mid),at(.591,.832,-.016),at(.721,1.15,-.131),twig],[.106*size,.075*size,.012*size],7,7)
      crown(twig,(1.41+.359*seed())*size,k+.2)
      if(j%2===0){
        const tip=at(.43,.85,.077)
        graft([scaffold,fork],tip,.07*size)
        crown(tip,1.477*size,k)
      }
    }
    const apex=trunk(6.39,.994,.351)
    graft([leader],apex,.047*size)
    crown(apex,2.37*size,1)
  }

  function flower(p:T.Vector3,n:T.Vector3,r:number,hue:number){
    const u=V().crossVectors(n,abs(n.y)<.88?up:V(0,0,1)).normalize()
    const v=V().crossVectors(n,u)
    for(let i=0;i<6;i++){
      const a=i*TAU/6+.27
      const dir=u.clone().multiplyScalar(cos(a)).addScaledVector(v,sin(a))
      const cross=V().crossVectors(n,dir)
      const blush=col(0xff8968),white=col(hue)
      sprays.sheet(4,6,(s,t)=>{
        const q=2*s-1,w=.375*sin(Math.PI*t**1.18)**.484
        return p.clone().addScaledVector(dir,t*r*(1+.094*sin(3*a)))
          .addScaledVector(cross,r*w*(q+.22*cos(t*Math.PI)))
          .addScaledVector(n,r*(.19*t+w*(.48-.234*q*q)+.023*t*sin(6*a)))
      },(s,t)=>blush.clone().lerp(white,smooth(.04,.49,t)).multiplyScalar(.91+.26*s),
      (s,t)=>[s,t*.36])
      const bead=p.clone().addScaledVector(dir,r*.203).addScaledVector(n,r*.354)
      spur(p,bead,r*.031,0,.013*r)
      sprays.sheet(5,3,(u,v)=>{
        const w=.072*r*sin(Math.PI*v)
        return bead.clone().addScaledVector(dir,w*cos(u*TAU))
          .addScaledVector(n,.12*v*r).addScaledVector(cross,w*sin(u*TAU))
      },0xffb527,(u,v)=>[u,v*.06])
    }
  }

  // A clump of epiphytes in a bark crevice. Each frond grows at an
  // actual joint of its runner, including on the three hanging stems.
  function garden(axis:Spine,p:T.Vector3){
    const stem=graft([axis],p,.113)
    const green=0x22574a
    for(let i=0;i<12;i++){
      const a=TAU*seed(),s=Math.sqrt(seed())
      const r=(.135+.23*seed())*1.419
      const q=p.clone().add(V(.491*s*cos(a),.199*(1-s),.477*s*sin(a)))
      const tip=q.clone().add(V(r*.5*cos(a),r*.758,r*.487*sin(a)))
      graft([stem],q,.034)
      rosette(sprays,seed,q,r,6,i%3===0?0x96bf3b:0xccd94f,green,.107,3)
      if(i%2){
        spur(q,tip,.019)
        flower(tip,V(.45*sin(a),.685,.47*cos(a)).normalize(),r*.454,i%5?0xffdf83:0xff932f)
      }
    }
    for(let i=0;i<3;i++){
      const a=TAU*seed(),len=.768*(.49+.54*seed()),r=.162+.113*seed()
      let prev=p
      for(let j=0;j<=8;j++){
        const k=j/8
        const q=p.clone().add(V(r*cos(a)+.109*sin(a+6*k),-len*k,r*sin(a)+.124*k))
        spur(prev,q,.021-.01*k,0)
        const v=V(.17*(j%2?1:-1),-.086,.083*sin(j*3.56))
        oval(sprays,q,q.clone().addScaledVector(v,1.06-j*.072),.085-j*.005,up,.034,green,0xaec841)
        prev=q
      }
    }
  }

  // The windward survivor is laid out from the first eye line. Open
  // fingers arch over the trail, separating the upper sky from the sea.
  const fx=6.717,fz=8.61
  roots(fx,fz,.933)
  const heart=limb([[fx,.88,fz],[6.61,1.81,8.68],[6.15,2.584,8.477],[5.22,3.47,8.18],[5.046,4.118,7.867],[5.364,5.16,7.664],[5.24,5.93,7.263],[4.718,7.42,7.24]],
    [1.021,.713,.521,.547,.44,.38,.267,.067],35,28)
  shelf(heart,.2,1.907,.33)
  shelf(heart,.23,1.537,.191)
  shelf(heart,.17,2.116,.13)
  const arch=limb([nearest([heart],V(5.258,3.886,8.007)),[4.716,4.59,7.878],[3.982,4.948,7.616],[3.35,5.294,7.784],[2.67,5.426,7.52],[1.353,5.671,7.913],[.588,5.799,8.18]],
    [.421,.354,.285,.243,.203,.137,.031],29,19)
  const scaffold=[heart,arch]
  for(const [x,y,z,s] of [[4.334,4.813,7.65,1.25],[3.69,5.129,7.74,1.063],[3.08,5.296,7.68,.827],[2.68,5.426,7.52,1.2],[1.362,5.651,7.92,1.184],[.761,5.775,8.02,.762]]){
    const a=V(x,y,z),tip=a.clone().add(V(-s*.931,.382+.435*seed(),(seed()-.36)*s))
    const fork=limb([nearest([arch],a),a.clone().add(V(-.214,.311,.198)),a.clone().lerp(tip,.723),tip],[.122,.097,.047,.016],10,8)
    scaffold.push(fork)
    crown(tip,s*.806,.78,true)
    const node=a.clone().add(V(-.121,-.082,.086))
    graft([arch,fork],node,.034)
    rosette(sprays,seed,node,s*.39,9,0xffde5d,0x317347,.236,5)
  }
  for(let i=0;i<8;i++){
    const a=i*2.4
    const start=V(5.251,4.08+i*.371,7.747)
    const end=start.clone().add(V(2.648*cos(a),.923+.694*seed(),1.918*sin(a)))
    limb([nearest([heart],start),start.clone().lerp(end,.472).add(V(.1,.361,0)),end],[.187,.146,.043],9,9)
    crown(end,i<4?1.183:1.739,.737,i%2===0)
  }
  garden(heart,V(5.367,4.036,8.391))
  // Prune the bough over the trail. There should be a clean negative
  // space between the warm dormer and the cooler overhanging leaves.
  function lifted(x:number,y:number){
    const lift=(1-smooth(3.12,6.29,x))*smooth(3.52,5.111,y)
    return y+1.091*lift+.661*smooth(3.05,4.24,y)*(1-smooth(5.09,6.072,x))
  }
  for(const group of [tufts,g,sprays]){
    for(let j=0;j<group.count;j++){
      group.pos[j*3+1]=lifted(group.pos[j*3],group.pos[j*3+1])
    }
  }
  // These golden sprays were placed by eye after the lift. Move the
  // matching axes too before projecting their attachment points.
  for(const axis of scaffold)for(const p of axis)p.y=lifted(p.x,p.y)
  windward=false
  for(const finish of finishCrowns)finish()
  finishCrowns.length=0
  const visible=[[4.761,5.348,7.81],[4.548,5.412,7.86],[4.141,5.873,7.797],[3.32,6.329,7.624],[2.243,6.512,7.687],[1.392,6.375,7.85],[.476,6.284,7.94],[-.49,6.243,7.627]]
  for(const [x,y,z] of visible){
    const a=V(x,y,z)
    const joint=nearest(scaffold,a)
    const offshoot=joint.clone().lerp(a,.42).add(V(-.164,.058,-.107))
    const elbow=joint.clone().lerp(a,.72).add(V(-.131,-.039,.052))
    const fork=limb([joint,offshoot,elbow,a],[.079,.059,.043,.016],9,7)
    if(joint.distanceTo(a)>.69){
      const shoulder=fork[5].clone().add(V(-.108,-.063,.125))
      graft([fork],shoulder,.026)
      rosette(sprays,detailSeed,shoulder,.383,9,0x92c14d,0x295842,.217,4)
    }
    for(let i=0;i<3;i++){
      const tip=a.clone().add(V(.338*cos(i*2.1),.137*sin(i*2.1),.231*sin(i*2.1)))
      graft([fork],tip,.021)
      const hue=col(i===1?0xc2de45:0xffdc49).lerp(col(0x51a750),.17+.159*sin(2.44*x+i))
      rosette(sprays,seed,tip,.553,9,hue.getHex(),0x437945,.228,6)
    }
  }
  bank('Windward survivor')
  function stand(name:string,sites:number[][]){
    for(const [x,z,r,a,n,raise,ears] of sites)tree(x,z,r,a,n,raise,false,ears)
    bank(name)
  }
  stand('Inlet trail',[[-12.24,17.82,.81,1.1,7,0,-1.981],[-7.37,19.82,.583,.138,6],[-3.302,20.471,1.14,-.53,9,0,-2.41]])
  stand('Southern headland',[[1.139,22.206,.544,-1.936,6],[5.823,21.132,.639,1.17,7],[11.588,16.787,.747,.81,7,0,2.631]])
  stand('The ridge',[[16.516,13.92,.596,-1.27,5],[18.108,15.9,.779,.774,8,.57],
    [18.262,-9.456,.604,1.43,6,1.556],[15.987,-9.731,.773,1.226,7,1.274]])

  function fan(axis:Spine,x:number,y:number,z:number,r:number){
    const tip=V(x,y,z)
    const joint=nearest([axis],tip.clone().addScaledVector(up,-.597*r))
    const elbow=joint.clone().lerp(tip,.46).add(V(.17*sin(z),.217*r,.186*cos(x)))
    const fork=limb([joint,elbow,tip],[.161*r,.109*r,.027*r],9,8)
    crown(tip,r,clamp(.55+(y-4.9)*.194),r<1.1)
    return fork
  }
  function garland(axis:Spine,p:T.Vector3,r:number,bloom:boolean){
    const base=nearest([axis],p)
    const crook=base.clone().lerp(p,.52).add(V(.118,.076,-.203))
    const twig=limb([base,crook,p],[.069,.046,.016],7,6)
    rosette(sprays,detailSeed,p,r,11,0x94c368,0x195a45,.14,6)
    const n=V(-.77,-.46,.42).normalize()
    for(let i=0;i<4;i++){
      const tip=p.clone().add(V(-.19-.131*detailSeed(),-.176*detailSeed(),(i-1.6)*.33).multiplyScalar(r))
      graft([twig],tip,.028)
      rosette(sprays,detailSeed,tip,r*.618,7,i%2?0x4c9768:0x7db853,0x1a4b44,.11,5)
      if(i===1&&bloom){
        const face=tip.clone().addScaledVector(n,.356*r)
        spur(tip,face,.023)
        flower(face,n,.39*r,0xfff6dc)
      }else if(i===2||i===3){
        const stem=tip.clone().add(V(.08*(i-2),-.149-.219*detailSeed(),.086))
        spur(tip,stem,.017,.07,.008)
        const length=.146+.102*detailSeed()
        sprays.sheet(9,8,(u,v)=>{
          const a=u*TAU
          const w=length*(.177+.123*v)*(1+.13*cos(3*a))*sin(v*Math.PI)**.721
          return stem.clone().add(V(w*cos(a)-.081*v,-v*length,w*sin(a)))
        },(u,v)=>col(0xd22b24).lerp(col(0xffbc32),v*v)
          .lerp(col(0xfff5bd),.67*smooth(.893,.986,cos(TAU*u-3.86))*sin(Math.PI*v))
          .multiplyScalar(.88+.21*cos(TAU*u)),(u,v)=>[u,.47*v])
      }
    }
  }

  // The village tree leans off the bank, then turns across the path.
  // Its high fork clears the view to the clock from the raised cabin
  // as well as from the pearl once the house has settled.
  village=EXPANSE+gateTree.x-18.98
  roots(18.98,gateTree.z,gateTree.r,true)
  const gate=limb([[18.98,ground(18.98,gateTree.z)-.36,gateTree.z],[18.856,2.91,-5.793],
    [18.721,3.721,-5.461],[18.976,4.763,-5.59],[19.248,5.817,-5.904],
    [18.917,7.217,-6.228],[19.216,8.586,-5.713],[19.467,9.663,-5.907]],
    [.944,.713,.624,.549,.427,.328,.198,.031],31,18)
  const span=limb([nearest([gate],V(19.072,5.166,-5.72)),[18.928,6.497,-4.937],
    [19.153,7.996,-4.221],[19.765,9.043,-2.871],[20.061,9.414,-1.356],
    [20.596,9.845,1.031],[21.09,9.744,2.899],[20.849,9.356,5.162]],
    [.421,.369,.321,.296,.244,.201,.131,.021],31,15)
  crown(gate[gate.length-1],2.128,1)
  crown(span[span.length-1],1.764,.78)
  for(const [x,y,z,r] of [[17.412,5.758,-6.143,1.373],[17.855,7.817,-5.364,1.709],
    [19.189,8.964,-7.446,1.505],[20.191,5.839,-7.826,1.46],[20.837,7.826,-7.43,1.338],
    [20.34,9.416,-4.365,1.129],[18.513,9.073,-3.463,1.584]])fan(gate,x,y,z,r)
  for(const [x,y,z,r] of [[19.433,9.19,-2.026,.919],[20.802,10.413,.908,1.076],
    [20.951,9.728,3.367,1.586]])fan(span,x,y,z,r)
  const hanging=fan(span,20.863,7.978,5.765,1.078)
  garland(span,V(19.272,8.252,-3.349),.542,true)
  garland(span,V(19.966,9.106,-2.134),.643,true)
  garland(span,V(21.344,9.155,3.74),.52,false)
  garland(hanging,V(20.77,6.76,5.106),.545,true)
  garland(gate,V(18.624,5.824,-4.379),.445,true)
  bank('The village arch')
  village=0

  // The outer lip of the lagoon falls below water at x=-28. Bring the
  // roots onto the bank, with the crown shaped by the breeze off the sea.
  tree(-23.17,22.47,.826,-.667,7,0,true)
  const wx=-29.392,wz=12.754,bed=ground(wx,wz)
  roots(wx,wz,.733,true)
  const salt=limb([[wx,bed-.19,wz],[-29.142,bed+.8,12.932],[-28.69,bed+1.48,12.835],
    [-28.721,bed+2.326,12.614],[-28.118,bed+2.912,12.471],[-27.524,bed+3.874,12.78],
    [-27.892,bed+4.426,12.132],[-27.682,bed+5.122,11.749]],
    [.823,.596,.47,.421,.352,.294,.173,.041],29,19)
  const reach=limb([nearest([salt],V(-28.77,bed+2.421,12.58)),[-28.074,3.421,11.756],
    [-26.94,3.496,11.467],[-26.067,3.932,10.641],[-25.232,4.013,10.329],
    [-24.501,4.38,10.617],[-23.715,4.785,10.535]],[.319,.281,.244,.178,.143,.101,.024],24,13)
  crown(salt[salt.length-1],1.826,.931)
  crown(reach[reach.length-1],1.126,.819)
  for(const [x,y,z,r] of [[-30.038,4.58,14.113,1.497],[-29.831,5.91,11.341,1.674],
    [-28.225,5.76,9.63,1.611],[-26.892,5.12,13.662,1.216],[-27.567,4.34,14.62,1.416],
    [-26.464,6.424,12.576,1.597]])fan(salt,x,y,z,r)
  for(const [x,y,z,r] of [[-26.331,4.353,12.3,1.083],[-26.487,4.711,10.352,1.243],
    [-24.42,5.171,10.095,1.367],[-25.739,4.883,9.055,1.129]])fan(reach,x,y,z,r)
  for(const [x,y,z,r] of [[-28.11,3.28,12.86,.41],[-27.324,3.14,11.41,.37],
    [-26.93,3.224,11.71,.529],[-25.78,3.675,11.23,.479],[-24.97,3.837,10.45,.393],
    [-24.55,4.007,10.346,.354],[-23.565,4.304,10.897,.41]]){
    const p=V(x,y,z)
    const twig=graft([reach,salt],p,.056,-.17)
    rosette(sprays,detailSeed,p,r,9,0x99c468,0x164e49,.19,5)
    const bud=p.clone().add(V(-.223,-.121,.096))
    graft([twig],bud,.02)
    rosette(sprays,detailSeed,bud,r*.724,6,0xc2da69,0x287650,.21,4)
  }
  bank('Salt wind grove')

  // A salt-bent crown frames the water above the eastern curve, clear
  // of the turning court. Keep its low bough over the outer grass bank.
  const x=59.78,z=28.65
  roots(x,z,.71)
  const bend=limb([[x,ground(x,z)-.38,z],[59.467,5.849,28.208],[59.124,6.615,27.532],
    [58.578,7.187,26.177],[58.054,8.453,25.586],[57.934,9.637,24.626]],
    [.823,.635,.49,.385,.235,.028],21,13)
  const low=limb([nearest([bend],V(59.16,6.423,27.821)),[58.911,6.916,26.408],
    [58.221,6.585,25.357],[57.918,6.668,24.607],[57.232,7.211,23.798]],
    [.354,.262,.224,.135,.016],17,11)
  crown(bend[bend.length-1],2.237,.936)
  crown(low[low.length-1],1.64,.697)
  for(const [tx,ty,tz,r] of [[56.145,8.756,23.82,1.64],[59.411,8.614,25.57,1.962],
    [56.237,7.894,25.06,1.671],[60.726,9.18,26.951,2.026],[57.16,9.277,27.616,1.918]])fan(bend,tx,ty,tz,r)
  for(const [tx,ty,tz,r] of [[58.416,5.274,23.868,1.419],[59.467,6.348,25.217,1.675],
    [56.377,5.988,23.446,1.388],[57.473,5.129,24.962,1.251]])fan(low,tx,ty,tz,r)
  bank('The valley bend')
  const sx=33.57,sz=-.771
  roots(sx,sz,.594)
  const shoulder=limb([[sx,ground(sx,sz)-.38,sz],[33.46,7.136,-.223],[33.05,7.379,.604],
    [32.74,7.254,1.744],[32.941,7.842,2.953],[33.472,8.844,3.47]],
    [.637,.575,.459,.353,.165,.023],22,13)
  const trail=limb([nearest([shoulder],V(33.28,7.14,.298)),[33.741,6.733,1.424],
    [34.09,6.013,2.564],[34.447,5.748,3.856],[34.267,5.929,4.024]],
    [.321,.246,.188,.131,.016],17,10)
  crown(shoulder[shoulder.length-1],1.684,.96)
  crown(trail[trail.length-1],1.32,.508)
  for(const [tx,ty,tz,r] of [[31.246,7.266,2.938,1.704],[32.192,8.141,3.78,1.427],
    [33.481,6.912,4.153,1.227],[34.91,8.263,2.431,1.731],[31.684,9.456,1.152,1.673]])fan(shoulder,tx,ty,tz,r)
  for(const [tx,ty,tz,r] of [[33.49,5.853,2.413,1.478],[35.54,6.952,3.536,1.428],
    [32.412,5.194,4.16,1.112],[35.193,4.456,3.211,1.122]])fan(trail,tx,ty,tz,r)
  garland(trail,V(32.184,5.834,5.344),.464,true)
  garland(trail,V(33.695,5.319,5.114),.388,false)
  bank('The high shoulder')
  // The windward branches frame the shell on the ridge below the
  // loom-house. Plant last so no earlier tree changes its silhouette.
  tree(16.625,-19.51,1.063,-.96,9,1.22)
  tree(15.01,-14.57,.764,-.91,8,.87)
  for(const [x,y,z,r] of [[15.63,4.65,-18.55,1.75],[16.38,6.24,-19.33,1.72],
    [16.55,7.89,-18.78,1.51],[15.38,6.33,-17.52,1.35],[14.82,3.42,-16.87,1.5],
    [17.65,6.07,-18.51,1.365],[15.31,4.56,-16.16,1.11]])
    crown(V(x,y,z),r,.44+.43*seed())
  bank('North saddle')
  return (_,__,eye)=>{for(const update of banks)update(eye)}
}
