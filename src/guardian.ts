import {toes} from './shade.ts'
import {eyeRig} from './momo-eye.ts'
import {shoreDetail} from './shore-detail.ts'
import * as T from 'three'
import {at,V,Draw,col,tint,type Point,type Hue} from './shape.ts'
import {GUARD,HOME,guardian,home,ground} from './map.ts'
import {footprint} from './drive.ts'
import {clamp,smooth,mix,random,TAU} from './math.ts'
import type {Gait} from './gait.ts'
import type {World,Update} from './world.ts'
import type {Boundaries} from './walk.ts'

const {sin,cos,abs,pow,PI}=Math
const spow=(x:number,n:number)=>Math.sign(x)*pow(abs(x),n)
const ink=0x462432

// Longitude zero runs down the bridge of the nose. The body's broad mantle
// flattens at the back where it meets the cradle of the house.
function skin(a:number,b:number){
  const r=spow(cos(b),.94)
  const cushion=1+.058*cos(14*a)*smooth(-.04,-.94,b)+.04*cos(2*a+.1)
  const x=3.25*r*spow(sin(a),.96)*(1-.129*sin(b))*cushion
  let z=.2+4.52*r*spow(cos(a),.87)*cushion
  if(abs(a)<1.1&&b>-.81&&b<1.01){
    // The cheek pad swells under a shallow socket. Give the smile an
    // actual dimple, including the corner on the high side of the grin.
    const cheek=(abs(a)-.446)/.226,eye=(abs(a)-.351)/.121
    z+=.113*Math.exp(-cheek*cheek-((b-.162)/.157)**2)
    z-=.047*Math.exp(-eye*eye-((b-.38)/.157)**2)
    z-=.036*Math.exp(-(((b-.022-.071*(a/.132)**2)/.046)**2)-(a/.173)**6)
  }
  let y=1.54+2.06*spow(sin(b),.97)+.14*cos(a)*cos(b)+.325*smooth(.31,.76,b)*smooth(1.1,.8,b)*Math.max(0,cos(a))
  const [u,v]=home.local(...guardian.global(x,z))
  const weight=smooth(3.42,2.58,abs(u))*smooth(-3.16,-2.36,v)*smooth(3.45,2.52,v)
  y=mix(y,Math.min(y,2.39+(y-2.39)*.073),weight)
  return V(x,y,z)
}
function normal(a:number,b:number){
  return skin(a+.001,b).sub(skin(a-.001,b)).cross(skin(a,b+.001).sub(skin(a,b-.001))).normalize()
}
function spot(a:number,b:number,lift=.013){return skin(a,b).addScaledVector(normal(a,b),lift)}
// UVs split the first and last vertex of each row. Keep one shading normal
// at that cut, even when the light skims the shell.
function seam(mesh:T.Mesh,n:number,m:number){
  const normals=mesh.geometry.getAttribute('normal')
  const a=V(),b=V()
  for(let i=0;i<=m*(n+1);i+=n+1){
    a.fromBufferAttribute(normals,i).add(b.fromBufferAttribute(normals,i+n)).normalize()
    normals.setXYZ(i,a.x,a.y,a.z)
    normals.setXYZ(i+n,a.x,a.y,a.z)
  }
}
// Monotone Hermite interpolation keeps a taper smooth at its widest point.
function profile(keys:number[],t:number){
  const f=clamp(t)*(keys.length-1),i=Math.min(Math.floor(f),keys.length-2)
  const a=keys[i],b=keys[i+1],v=f-i
  const slope=(x:number,y:number)=>x*y>0?2*x*y/(x+y):0
  const d0=i?slope(a-keys[i-1],b-a):b-a
  const d1=i+2<keys.length?slope(b-a,keys[i+2]-b):b-a
  return mix(a,b,v*v*(3-2*v))+v*(1-v)*mix(d0,-d1,v)
}
// A small flush mark, with its rim following the underlying curved surface.
function fleck(d:Draw,steps:number,point:(x:number,y:number)=>T.Vector3,color:Hue){
  const k=d.add(point(0,0),color,.5,.5)
  for(let j=0;j<steps;j++){
    const a=TAU*j/steps,x=cos(a),y=sin(a)
    d.add(point(x,y),color,.5+.036*x,.5+.036*y)
    d.indices.push(k,k+j+1,k+(j+1)%steps+1)
  }
}
// A little lens of amber sap on the cool side of a cut. Its foot is
// sampled on the caller's curved surface. Light and reflected sand use
// the same ink pass as the bark, without a transparent layer to sort.
function bead(d:Draw,r:number,sample:(x:number,y:number,h:number)=>T.Vector3){
  const p=(x:number,y:number,z:number)=>sample(r*x*(1-.12*y),r*y*1.114,-.001+.613*r*z)
  d.sheet(14,4,(u,v)=>{
    const t=v*PI*.5,f=sin(t)
    return p(f*cos(TAU*u),-f*sin(TAU*u),cos(t))
  },(u,v)=>{
    const down=sin(TAU*u)*sin(v*PI*.5)
    return col(0xbd592e).lerp(col(0xffca61),smooth(-.26,.677,down))
      .lerp(col(0xffebae),.61*smooth(.61,.94,down)).multiplyScalar(1-.44*smooth(.69,1,v))
  },(u,v)=>[u*.035,v*.032])
  fleck(d,10,(s,t)=>{
    const x=.292*s-.242,y=.193*t+.432+.112*s
    return p(x,y,Math.sqrt(1-x*x-y*y)+.08)
  },0xfffae1)
}
// Sample an indexed patch in grid coordinates. Following each triangle
// (including its diagonal) keeps the painted spots against the surface.
function patch(d:Draw,n:number,x:number,y:number,lift:number){
  const k=Math.floor(y)*(n+1)+Math.floor(x),s=x%1,t=y%1
  const point=(i:number)=>V().fromArray(d.pos,i*3)
  const a=point(k),b=point(k+1),c=point(k+n+1),e=point(k+n+2)
  const normal=!lift?undefined:(s+t<=1?
    b.clone().sub(a).cross(c.clone().sub(a)):
    c.clone().sub(e).cross(b.clone().sub(e))).normalize()
  const p=s+t<=1?a.multiplyScalar(1-s-t).addScaledVector(b,s).addScaledVector(c,t):
    e.multiplyScalar(s+t-1).addScaledVector(b,1-t).addScaledVector(c,1-s)
  return normal?p.addScaledVector(normal,lift):p
}
function faceDetails(head:T.Group){
  const body=new Draw(),dots=new Draw()
  const start=-PI,step=PI/2
  const n=196,m=96
  body.sheet(n,m,(u,v)=>skin(start+TAU*u,-step+PI*v),0xffffff,(u,v)=>[start+TAU*u,-step+PI*v])
  const surface=body.build(head,'face')
  seam(surface,n,m)
  surface.name='Momo • sun freckles'
  const normals=surface.geometry.getAttribute('normal')
  function cheek(a:number,b:number,lift:number){
    const x=(a-start)*n/TAU,y=(b+step)*m/PI
    const k=Math.floor(y)*(n+1)+Math.floor(x),s=x%1,t=y%1
    const sample=(i:number)=>V().fromBufferAttribute(normals,i)
    const dir=s+t<=1?sample(k).multiplyScalar(1-s-t).addScaledVector(sample(k+1),s).addScaledVector(sample(k+n+1),t):
      sample(k+n+2).multiplyScalar(s+t-1).addScaledVector(sample(k+1),1-t).addScaledVector(sample(k+n+1),1-s)
    return patch(body,n,x,y,0).addScaledVector(dir.normalize(),lift)
  }
  function mark(a:number,b:number,size:number,aspect:number,color:Hue){
    const du=.002*size/skin(a+.001,b).distanceTo(skin(a-.001,b))
    const dv=.002*size*aspect/Math.max(.001,skin(a,b+.001).distanceTo(skin(a,b-.001)))
    const lift=.003+.002*(color===0xffd994||color===0xffcd81?1:.5+.5*sin(37*a))
    fleck(dots,14,(x,y)=>cheek(a+du*(x*(1+.09*y)+.12*y),b+dv*y,lift),color)
  }
  // A narrow shadow on the lower edge and a sliver of exposed sapwood.
  // Both sides of the cut follow the cheek triangles, including the belly.
  function cut(steps:number,from:number,to:number,sweep:(t:number,x:number)=>[number,number]){
    dots.sheet(3,steps,(u,t)=>{
      const f=sin(PI*t),[a,b]=sweep(t,(2*u-1)*f)
      return cheek(a,b,.0022+.004*f*sin(PI*u))
    },u=>u<.47?from:to,(u,v)=>[v*.523,u*.016])
  }
  const rng=random(4008)
  for(const sign of [-1,1]){
    const painted:[number,number,number][]=[]
    for(let i=0;i<54;i++){
      const theta=rng()*TAU,amp=Math.sqrt(rng())
      const a=.468+cos(theta)*amp*.267
      const b=.173+.133*sin(theta)*amp+.022*cos(theta*2)
      const size=.012+.051*(1-amp)*rng()+.022*rng()
      const color=i%8===0?0xffd994:i%5===0?0xb84429:0xe36032
      if(Math.hypot((a-.351)/.122,(b-.363)/.173)<1.04)continue
      if(painted.some(([u,v,r])=>Math.hypot((u-a)*3.64,(v-b)*2.42)<(size+r)*1.18))continue
      mark(a*sign,b,size,.83+.17*sin(theta),color)
      painted.push([a,b,size])
    }
    for(let i=0;i<104;i++){
      const a=(.78+rng()*2.17)*sign,b=.12+rng()*.77
      const size=.024+.12*rng()**2
      if(skin(a,b).y>=2.85)continue
      mark(a,b,size,.73,rng()<.34?0xffcd81:0xe96844)
    }
    // Fine growth lines run around the cheek, leaving the eye and the
    // cream of the muzzle as uninterrupted patches of light.
    for(let i=0;i<3;i++){
      const offset=.017*sin(3.2*i+.4*sign)
      cut(18,0xf59857,0xffc46c,(t,x)=>[
        sign*(.493+.036*i+t*(.39-i*.061)),
        .481-.06*i+.021*sin(t*7.3)+offset-.115*t+x*.004
      ])
    }
    cut(21,0xffc77b,0xffecae,(t,x)=>[
      sign*(.486+t*.249),.036-.021*sin(PI*t)+.034*t+.0035*x
    ])
    const dew=sign<0?.029:.041
    bead(dots,dew,(x,y,h)=>cheek(.597*sign+x*.281,.536+y*.375,h))
    if(sign>0)bead(dots,.017,(x,y,h)=>cheek(.616+x*.281,.516+y*.375,h))
    for(let j=0;j<5;j++){
      const a=.154+j*.45
      cut(25,0x905136,0xffdb92,(t,x)=>[
        sign*(a+.039*sin(2.59*t)+.0123*x),-.273-.821*t+.014*sin(j*2.7)
      ])
      cut(14,0xebae73,0xffde9d,(t,x)=>[
        sign*(a+.111-.068*t+.0048*x),-.373-.19*t-.019*sin(t*PI)
      ])
    }
  }
  // The mouth and brows have a second fitted drawing for the greeting.
  // Their short arcs use the same vertex order, so no extra layer has to
  // hover over the face when the expression changes.
  function drawing(joy:number){
    const pencil=new Draw()
    for(const sign of [-1,1]){
      const eyebrow:Point[]=[]
      for(let j=0;j<12;j++){
        const x=j/11
        eyebrow.push(cheek(sign*(.26+.202*x),.625+.043*sin(PI*x)-.024*x+.046*joy,.009))
      }
      pencil.stroke(eyebrow,[.002,.014,.021,.017,.001],0x913d2c,8,21)
    }
    const mouth:Point[]=[]
    for(let j=0;j<=22;j++){
      const u=(j-11)/11
      mouth.push(cheek((.132+.017*joy)*u,.019+.075*u*u+.012*u+joy*(.057*u*u-.017),.009))
    }
    const grin=[.012,.021,.027+.005*joy,.02,.017]
    pencil.stroke(mouth,t=>profile(grin,t),ink,10,42)
    pencil.egg(mouth[0],[.014,.014,.014],ink,12,8)
    pencil.egg(mouth[22],[.037,.037,.032],ink,18,10)
    return pencil
  }
  dots.build(head,'skin',false)
  const smile=drawing(0).build(head,'ink',false)
  smile.geometry.morphAttributes.position=[new T.Float32BufferAttribute(drawing(1).pos,3)]
  smile.updateMorphTargets()
  smile.name='Momo • greeting'
  return {cheek,smile}
}
// A folded blade with a raised, pale midrib. The wide fronds share a
// curved fan at the root and separate gradually towards their tips.
function blade(d:Draw,from:T.Vector3,to:T.Vector3,bow:T.Vector3,across:T.Vector3,width:number,phase:number,tuft=false){
  const dir=to.clone().sub(from).normalize()
  const side=across.normalize()
  const up=V().crossVectors(dir,side).normalize()
  if(up.z<0)up.negate()
  const heel=col(tuft?0x7da438:0x4b893a).lerp(col(0x99ae35),.42+.37*cos(phase))
  const point=col(0xd7df52).lerp(col(0xffed7d),.54+.42*sin(phase))
  const size=tuft?12:20
  d.sheet(tuft?10:12,size,(u,v)=>{
    const x=spow(2*u-1,1.28),f=pow(Math.max(0,sin(PI*pow(v,tuft?.814:1.14))),.83)
    const rib=.159*(1-x*x)+.076*smooth(.34,0,abs(x))+.32*x*sin(phase+2.31*v)
    return from.clone().lerp(to,v).addScaledVector(bow,4*v*(1-v))
      .addScaledVector(side,width*x*f)
      .addScaledVector(up,width*f*rib)
  },(u,v)=>{
    const x=spow(2*u-1,1.28)
    const vein=pow(Math.max(0,cos(26*v-4.6*abs(x)+phase)),4)
    const tone=heel.clone().lerp(point,smooth(.01,.91,v))
    const spine=smooth(.108,0,abs(x)),rim=smooth(.77,.998,abs(x))
    return tone.multiplyScalar(1-.19*x+.078*sin(phase+x*3.7)-.24*smooth(.13,0,abs(x-.107)))
      .lerp(col(0xffef88),(.71*spine+.19*rim+.16*vein)*sin(PI*v))
  })
}
function plumage(head:T.Group,sign:number){
  const base=spot(.113*sign,.754,-.087)
  const pivot=at(head,base)
  const g=new Draw(),green=new Draw()
  const par=sign>0?.105:0
  const tip=V(sign*.819,1.544+par,1.161)
  const spine:Point[]=[[0,0,0],[sign*.067,.711,.403],[sign*.312,1.281+par,.83],tip]
  const stalk=[.139,.105,.093,.081,.073,.066,.059,.055,.046]
  g.stroke(spine,v=>profile(stalk,v)+.063*pow(1-v,26),(u,v)=>{
    const line=smooth(.92,1,cos(u*TAU*3-.73*v+sign))
    return col(0xd46937).lerp(col(0xffb456),v).lerp(col(0xffce71),.53*line)
      .lerp(col(0x818a3c),smooth(.886,1,v))
  },28,33)
  seam(g.build(pivot,'skin'),28,33)
  const sway=at(pivot,tip)
  green.stroke([[-.067*sign,-.031,-.043],[0,0,0],[.09*sign,.045,.016],[.207*sign,.096,.029]],
    [.032,.046,.027,.002],(u,v)=>col(0x878d38).lerp(col(0xc5d35e),v),16,12)
  for(let i=0;i<7;i++){
    const t=(i-3)/3
    const r=(1.441-.51*t*t)
    const end=V(sign*r*(1-.24*t),-.48+.53*t-.54*t*t,.46*t+.23)
    const bow=V(.28*sign,.39-.09*t,.033)
    const across=V(sign*(-1.02*t*(1-.24*t)-.24*r),.53-1.08*t-.14,.46)
    const width=Math.min(.176,.177*across.length())
    blade(green,V(),end,bow,across,width,i*2.7+.46*sign)
  }
  green.build(sway,'paint')
  const brow=new Draw()
  const p=spot(sign*.64,.658,-.041)
  for(let i=0;i<4;i++){
    const end=p.clone().add(V(sign*(.55+i*.139),.14+.22*sin(i*1.34),-.12*i))
    const across=end.clone().sub(p).cross(V(0,.48,.91))
    blade(brow,p,end,V(.02,.176,0),across,.108,i*1.87+sign,true)
  }
  brow.build(head,'paint')
  return (t:number,attention:number,joy:number)=>{
    pivot.rotation.z=sign*(.06*sin(1.89*t+sign)+.132*attention+.159*joy)
    pivot.rotation.x=.032*sin(2.15*t+.46*sign)+.047-.17*joy
    sway.rotation.z=sign*(.05*sin(t*2.6+sign)-.082*attention+.214*joy)
    sway.rotation.x=.12*sin(t*2.1+.6*sign)
  }
}
// The bend carries one continuous shell from the shoulder down into its
// flexible socket. A circular elbow keeps the inside from folding back
// through itself. The lip rolls over at the end of the arc.
function knee(d:Draw,stem:T.Vector3[],i:number,sign:number,scale:number,phase:number){
  const [a,b,c]=stem
  const first=b.clone().sub(a),last=c.clone().sub(b)
  const run=first.length(),span=last.length()
  first.normalize()
  last.normalize()
  const axis=V().crossVectors(first,last).normalize()
  const up=V().crossVectors(last,axis)
  const turn=first.angleTo(last),cut=.68*span,r=cut/Math.tan(.5*turn)
  const arc=(r+.65*scale)*turn,full=run-cut+arc,depth=span-cut
  const hub=b.clone().addScaledVector(last,cut).addScaledVector(up,-r)
  const outer=V(sign,.31,i===0?.67:i===4?-.76:.13).normalize()
  const bearing=-Math.asin(.92*axis.dot(outer)),height=.258+.022*sin(phase)
  const shape=[.572,.653,.716,.744,.724,.652,.524]
  // Position along the skin is measured up from the rim. The grain and
  // the raised curl below use this same map, including the uneven edge.
  function shell(angle:number,s:number,rim:number){
    const phi=angle-bearing
    const x=.64*phi,y=s/scale-height
    const knot=Math.hypot(x,y*1.24)
    const w=.038*cos(3*angle+phase)+.024*sin(5*angle-phase)+.042*smooth(.43,.07,abs(x))
    const ahead=smooth(.52,0,s)*smooth(-depth-.21,-.06,s)
    const h=clamp(s/arc)*turn
    const n=up.clone().multiplyScalar(cos(h)).addScaledVector(last,-sin(h))
    const radial=n.clone().multiplyScalar(cos(angle)).addScaledVector(axis,-sin(angle))
    const wave=.009*sin(5*angle+.96*s+phase)+.005*cos(7*angle-s+phase)
    const ridge=(.034*smooth(.37,.16,knot)-.012*smooth(.088,.0,abs(knot-.311)))*smooth(-.12,0,s)
    const dome=.064*sin(h*PI/turn)**2*smooth(-.3,.8,cos(angle))
    let radius=(rim||profile(shape,s/full))*(1+wave)+ridge+dome+.019*smooth(.073,0,abs(s))
    radius=mix(radius,Math.min(radius,.82*r/scale),smooth(.16,-.79,cos(angle)))
    const p=hub.clone().addScaledVector(n,r)
      .addScaledVector(first,-Math.max(0,s-arc))
      .addScaledVector(last,w*ahead*scale+Math.max(0,-s))
      .addScaledVector(radial,radius*scale)
    return {p,knot,y}
  }
  // Distance past the lip, radius and tint. The narrow dark fold opens
  // into a round, closed cushion under the moving lower segment.
  const fold=[
    [.025,.575,0xffba69],[.043,.559,0xf29045],[.059,.526,0xbf582e],
    [.066,.501,0x883224],[.079,.471,0x622828],[.097,.457,0x763128],
    [depth*.72,.472,0x994429],[depth*.91,.489,0xaa4529],[depth,.488,0x8f3426],
    [depth+.084,.458,0x732527],[depth+.164,.372,0x72242a],
    [depth+.226,.245,0x6f2727],[depth+.26,.119,0x712421],[depth+.266,.001,0x772821],
  ]
  const rows=Array.from({length:24},(_,j)=>[mix(full,.071,j/23),0,0])
  for(const s of [.043,.027,.019,0])rows.push([s,0,0])
  for(const [s,r,c] of fold)rows.push([-s,r,c])
  const n=40
  for(const [s,rim,tone] of rows)for(let j=0;j<=n;j++){
    const angle=TAU*(j/n-.5)
    const {p,knot,y}=shell(angle,s,rim)
    const sky=smooth(-.54,.56,p.y-b.y)
    const color=tone?col(tone):col(0xffd895).lerp(col(0xc26631),smooth(.226,.52,sky))
      .lerp(col(0xd49043),.37*smooth(.107,.019,abs(knot-.398)))
      .lerp(col(0x963722),smooth(.346,.221,knot))
      .lerp(col(0x8f3621),smooth(.077,.022,s))
      .lerp(col(0xffbf68),smooth(.023,.006,s))
    // Mirrored grain repeats every two units. Meet the seam on the
    // underside with identical texels without squashing the carved bud.
    const t=j/n,inside=.5*(smooth(.689,1,t)-smooth(.311,0,t))
    const u=s*.34+phase,v=t+inside+.048*sin(4*s+phase+angle)+.19*y*Math.exp(-13*knot*knot)
    const socket=smooth(.067,-.012,s)*smooth(-depth-.193,-depth,s)
    const rib=cos(12*angle+phase)
    const id=d.add(p,color.multiplyScalar((.69+.33*sky)*(1+socket*.136*rib)),u,v)
    if(j&&id>n)d.quad(id-n-2,id-n-1,id,id-1)
  }
  for(const end of [0,1]){
    const start=end*(rows.length-1)*(n+1)
    const center=V()
    for(let j=0;j<n;j++)center.add(V().fromArray(d.pos,(start+j)*3))
    const id=d.add(center.multiplyScalar(1/n),0x742c24)
    for(let j=start;j<start+n;j++)d.indices.push(id,j+1-end,j+end)
  }
  function relief(angle:number,s:number,lift:number){
    let j=0
    while(rows[j+1][0]>s)j++
    const v=j+(rows[j][0]-s)/(rows[j][0]-rows[j+1][0])
    return patch(d,n,((1.5+angle/TAU)%1)*n,v,lift)
  }
  // The edge of the cambium rolls inward and sinks into the bark at each end.
  const curl=3.54*PI+.126*sin(phase)
  d.sheet(6,76,(u,t)=>{
    const theta=t*curl-.04
    const width=(.015+.024*t)*smooth(0,.076,t)*smooth(1,.892,t)
    const radius=.029+.239*t+width*(2*u-1)
    const x=radius*cos(theta),y=.86*radius*sin(theta)-.011*t*t
    return relief(bearing-sign*x/.64,(height+y)*scale,scale*(width*.58*sin(PI*u)+.001))
  },u=>u===0||u===1?0xb14924:u<.4?0xffde8d:0xf9b356,(u,t)=>[t*.57,u*.117])
  // A shallow double bevel follows the last growth ring. The ten
  // sockets share a spiral but each loses a little bark in a different
  // place, especially around the leading pair.
  const scar=.31+.013*sin(phase)
  const drop=bearing-sign*(.89+.07*sin(phase)),level=.147+.04*cos(phase)
  d.sheet(3,33,(u,v)=>{
    const theta=PI*(.162+v*1.162)+.089*cos(phase)
    const r=scar+(.021*u-.0105)*sin(PI*v)
    const x=r*cos(theta),y=r*sin(theta)*.751
    return relief(bearing+sign*x/.64,(height+y)*scale,.002+.004*sin(PI*v)*sin(PI*u))
  },u=>u<.5?0xffbf69:0x893523,(u,v)=>[v*.44,u*.022])
  // Young wood runs out from each side of the bud scar. Shorter strokes
  // and lenticels break the symmetry from one limb to the next.
  for(const side of [-1,1]){
    const k=phase+side*1.81
    d.sheet(3,26,(u,t)=>{
      const x=side*(.44+.71*t+.03*sin(phase))
      const y=.13+.73*t+.095*sin(PI*t+k*.36)
      const angle=bearing+x+(.099-.026*cos(k))*sin(PI*t)+(u-.5)*.073*sin(PI*t)
      return relief(angle,y*scale,.003)
    },u=>u<.5?0xcd642e:0xffba62,(u,t)=>[t*.37,u*.05])
    for(let j=0;j<5;j++){
      const s=k+2.43*j
      const angle=bearing+side*(.755+.136*j+.063*sin(s)),h=.179+.107*cos(s)+.049*j
      const size=.028+.011*sin(s*2.83)
      if(i<2&&Math.hypot((angle-drop)*.64,h-level)<.136)continue
      fleck(d,14,(x,y)=>relief(angle+x*size*1.39,(h+y*size)*scale,.003),cos(s)>.11?0xffca78:0xaa4627)
    }
    for(let j=0;j<4;j++){
      const angle=bearing+side*(.4+.137*j)
      const tall=.057+.021*cos(phase+j*1.74)
      d.sheet(2,5,(u,v)=>{
        const w=(2*u-1)*.039*sin(v*PI)
        return relief(angle+side*v*.063+w,.021+v*tall,.0026+.0031*sin(v*PI)*sin(u*PI))
      },u=>u<.5?0x8a3524:0xffce74,(u,v)=>[v*.053,u*.024])
    }
  }
  if(i<2){
    bead(d,.048,(x,y,z)=>relief(drop+x*1.55,(level+y)*scale,z))
    bead(d,.022,(x,y,z)=>relief(drop+x*1.55+.132*sign,(level-.038+y)*scale,z))
  }
  return (mesh:T.Mesh)=>seam(mesh,n,rows.length-1)
}
function legs(group:T.Group,bounds:Boundaries,gait:Gait){
  const links:(()=>void)[]=[]
  const rng=random(72880)
  for(const sign of [-1,1]){
    const legs=[
      [1.91,1.55,2.756, 3.09,1.93,3.691, 3.218,1.52,4.142],
      [2.69,1.32,1.097, 4.013,1.879,1.745, 4.39,1.391,2.19],
      [2.804,1.37,-.376, 4.038,1.853,-.265, 4.676,1.397,-.174],
      [2.5,1.49,-1.826, 3.85,2.02,-2.182, 4.55,1.52,-2.52],
      [1.89,1.239,-2.927, 3.014,1.632,-3.85, 3.38,1.162,-4.45],
    ]
    for(let i=0;i<legs.length;i++){
      const joints=new Draw(),tips=new Draw(),plates=new Draw()
      const legIndex=sign<0?i:i+5
      const [ax,ay,az,bx,by,bz,cx,cy,cz]=legs[i]
      const [fx,fz]=footprint[legIndex]
      const a=V(ax*sign,ay,az),b=V(bx*sign,by,bz),c=V(cx*sign,cy,cz)
      const [x,z]=guardian.global(fx,fz)
      const h=ground(x,z)-GUARD.y
      const f=V(fx,h-.105,fz)
      const scale=i===0?1.039:i===1?.984:.909
      const khome=home.local(...guardian.global(c.x,c.z))
      if(sign>0&&khome[1]>3.48&&Math.abs(khome[0])<1.25){
        c.y=Math.min(c.y,1.21)
        b.y=Math.min(b.y,1.41)
      }
      const reach=f.clone().sub(c)
      const stem=[a,b,c]
      const phase=legIndex*2.63+.73
      const finish=knee(joints,stem,i,sign,scale,phase)
      const elbow=c.clone().addScaledVector(reach,-.092)
      const bend=c.clone().lerp(f,.37).add(V(.187*sign,.19,.13))
      const tip=f.clone().lerp(c,.22).add(V(sign*.171,.08,.13))
      const spline=[elbow,bend,tip,f]
      const shape=[.335,.515,.559,.535,.47,.366,.245,.123,.002]
      const size=(t:number)=>scale*Math.sqrt(profile(shape,t)**2+.021*(1-t)*smooth(.66,.938,t))
      const n=40,m=36
      tips.stroke(spline,size,(u,v,p)=>{
        const wear=smooth(.68,.882,v+.046*cos(u*TAU*3+phase))
        // The heel darkens into the socket. The other end is stained
        // by the rising tide and burnished by the sand.
        const pigment=col(i%2?0xd76c3a:0xe77e43).lerp(col(0x72342e),wear*.948)
        const shade=(.72+.32*smooth(c.y-1,c.y+.5,p.y))*(.56+.44*smooth(.074,.209,v))
        return pigment.multiplyScalar(shade)
      },n,m,.94)
      // The marks are laid onto the actual triangles to stay flush when
      // the leg is raised or stretched. Follow the outside of the ankle.
      const outer=V(sign,.19,i===0?.77:i===4?-.83:.08).normalize()
      const row=Math.floor(.29*m)*(n+1)
      const outward=(j:number)=>outer.dot(V().fromArray(tips.pos,(row+j)*3))
      let high=0
      for(let j=1;j<n;j++)if(outward(j)>outward(high))high=j
      for(let j=0;j<(n+1)*(m+1);j++){
        const u=(j%(n+1))/n,v=Math.floor(j/(n+1))/m
        const grain=.034*sin(TAU*u+phase)+.021*cos(3*TAU*u+.62*phase)+.018*sin(8.1*v+phase)
        tips.uv[j*2]=u+.018*sin(u*TAU)*cos(phase+3.1*v)
        tips.uv[j*2+1]=v+grain*sin(v*PI)*(1-.53*smooth(.42,.79,v))-.31*smooth(.54,1.18,v)
      }
      const line=(u:number,v:number,h:number)=>patch(tips,n,((u+1)%1)*n,v*m,h)
      const front=high/n
      // The glassy wear line at high tide and the parallel strokes
      // polished into the claw by opening the same bed of shells.
      const tide=(u:number)=>.839+.019*sin(TAU*u*2+phase)+.014*cos(TAU*u*3-phase)
      plates.sheet(3,40,(u,v)=>line(v,tide(v)+(u-.5)*(.011+.009*cos(v*TAU*6+phase)),.003),
        u=>u<.5?0xa4532a:0xe79858,(u,v)=>[v*.216,u*.037])
      for(let k=0;k<(i===0?4:2);k++){
        const p=phase+k*3.14+.3
        plates.sheet(2,16,(u,v)=>{
          const center=front+(k-1.5)*.031+.053*sin(1.674*v+p*.114)
          const t=mix(.541+.059*sin(p*1.23),.801-.037*k,v)
          return line(center+(u-.5)*(.005+.005*t)*sin(PI*v),t,.0039)
        },u=>u<.5?0xa84d33:0xf5b668,(u,v)=>[v*.208,u*.03])
      }
      for(let j=0;j<9;j++){
        const u=high/n+rng()*.256-.128,v=rng()*.152+.179
        const r=.009+.022*rng()
        fleck(plates,14,(x,y)=>line(u+r*x/3.2,v+r*y*.49,.003),rng()>.58?0xad4527:0xffd68b)
      }
      if(i<2){
        const u=front+.086*cos(phase)
        bead(plates,.032,(x,y,h)=>line(u+x*.381,.365-y*.454,h))
        for(let j=0;j<15;j++){
          const t=j+phase,h=.787+.126*Math.pow(.5+.5*cos(t*4.1),2)
          const u=front+j*.618034
          fleck(plates,8,(x,y)=>line(u+.011*x,h+.0047*y,.0034),j%3===0?0x904328:0xffda93)
        }
      }
      const shank=joints.build(group,'skin')
      finish(shank)
      const lower=at(group)
      seam(tips.build(lower,'limb'),n,m)
      plates.build(lower,'skin',false)
      const solveUpper=link(shank,a,c),solveLower=link(lower,c,f)
      const lenA=a.distanceTo(c),lenB=c.distanceTo(f)
      // Bind the collision discs to the bowed links, including the shoulder
      // and the broad collar. A straight chord leaves gaps at camera height.
      const contact=V()
      const pad=(link:T.Object3D,point:T.Vector3,r:number)=>{
        const disc={x,z,r:r*scale}
        bounds.legs.push(disc)
        return {link,point,disc}
      }
      const pads=[
        pad(shank,a.clone().lerp(b,.38),.708),pad(shank,b,.726),pad(shank,c,.59),
        pad(lower,bend,.553),pad(lower,tip,.356),pad(lower,f,.233)
      ]
      // A two-link IK solve, projected into the original bend plane.
      // At maximum reach only length is allowed to stretch.
      const pole=c.clone().sub(a),end=V(),dir=V(),kneePlane=V(),joint=V()
      links.push(()=>{
        const step=gait.foot(f.x,f.z,legIndex)
        toes[legIndex].set(step.x,step.z,1-smooth(.053,.856,step.lift))
        const [px,pz]=guardian.local(step.x,step.z)
        end.set(px,step.y-GUARD.y,pz)
        const dist=dir.copy(end).sub(a).length()
        dir.normalize()
        kneePlane.copy(pole)
        kneePlane.y+=.27*gait.lift
        kneePlane.addScaledVector(dir,-kneePlane.dot(dir)).normalize()
        const distance=Math.min(dist,(lenA+lenB)*.989)
        const along=(lenA*lenA-lenB*lenB+distance*distance)/(2*distance)
        joint.copy(a).addScaledVector(dir,along*dist/distance)
          .addScaledVector(kneePlane,Math.sqrt(Math.max(.001,lenA*lenA-along*along)))
        solveUpper(a,joint)
        solveLower(joint,end)
        for(const {link,point,disc} of pads){
          contact.copy(point).applyMatrix4(link.matrix)
          ;[disc.x,disc.z]=guardian.global(contact.x,contact.z)
        }
      })
    }
  }
  for(const solve of links)solve()
  return ()=>{if(gait.moved) for(const solve of links)solve()}
}
export function createGuardian(w:World,bounds:Boundaries,gait:Gait,onGreet?:()=>void):Update {
  const base=at(w.root,[GUARD.x,GUARD.y,GUARD.z],GUARD.angle)
  base.name='Momo, the shorekeeper'
  const head=at(base)
  const {cheek,smile}=faceDetails(head)
  const eyes=[eyeRig(head,-1,cheek),eyeRig(head,1,cheek)]
  const fans=[plumage(head,-1),plumage(head,1)]
  gait.solveLegs=legs(base,bounds,gait)
  const profile=shoreDetail(base,'guardian')
  const nose=at(head,spot(0,.044))
  nose.name='Greet Momo'
  const world=V()
  let touched=-100,now=0,attend=0,looking=false,work=0,nap=0
  w.addAction({species:'momo',anchor:nose,radius:1.18,reach:4.35,focus:on=>looking=on,use(){
    if(now-touched<1.37)return
    touched=now
    onGreet?.()
    w.sound('pet',nose.getWorldPosition(world))
  }})
  const gaze=V()
  return(t,dt,eye,poseTime=t)=>{
    now=t
    base.position.set(GUARD.x,GUARD.y,GUARD.z)
    base.rotation.y=GUARD.angle
    profile(base.position.distanceTo(eye))
    const distance=nose.getWorldPosition(world).distanceTo(eye)
    const target=looking?1:smooth(12,3,distance)*.88
    attend=mix(attend,target,1-Math.exp(-4*dt))
    const age=t-touched, happy=smooth(0,.24,age)*smooth(2.04,1.54,age)
    const wave=sin(age*7.1)*happy
    const blink=poseTime+.66*sin(.41*poseTime)
    work=mix(work,+gait.pilot.active,1-Math.exp(-dt*4.6))
    const nod=(t+3.7*sin(.037*t))%35.7
    const doze=gait.resting&&!looking&&age>4?smooth(16,17,nod)*smooth(25,24,nod):0
    if(nap<.55&&doze>.55&&nap+(doze-nap)*(1-Math.exp(-dt*7))>=.55&&distance<13)w.sound('yawn',world)
    nap=mix(nap,doze,1-Math.exp(-dt*(age<1?26:7)))
    head.scale.y=1+.016*sin(1.69*t)+.022*attend+.042*wave-.084*work-.027*nap
    head.rotation.z=.007*sin(.971*t)+.017*wave+.016*gait.roll
    head.rotation.x=.005*sin(1.64*t)-.024*attend+.016*happy+.047*work+.018*nap
    gaze.copy(eye)
    head.worldToLocal(gaze)
    smile.morphTargetInfluences![0]=happy*(.93+.067*wave)
    const returnLook=smooth(1.56,1.952,age)*smooth(2.91,2.15,age)
    for(let i=0;i<eyes.length;i++){
      const beat=(blink-i*.019)%5.184
      const shut=smooth(.04,.105,beat)*smooth(.256,.16,beat)
      // One lid trails the other by a drawing at 24 fps. The gaze
      // comes back to the visitor as the smile relaxes.
      const delay=poseTime-touched-i/24
      const squint=smooth(.009,.214,delay)*smooth(2.016,1.554,delay)
      eyes[i](gaze,Math.max(shut,squint,nap),dt,returnLook)
    }
    for(const f of fans)f(poseTime,attend-1.6*work,1.4*happy+.4*wave-.867*nap)
  }
}
function link(target:T.Object3D,from:T.Vector3,to:T.Vector3){
  target.matrixAutoUpdate=false
  const length=from.distanceTo(to)
  const bind=new T.Quaternion().setFromUnitVectors(V(0,1,0),to.clone().sub(from).normalize())
  const inverse=new T.Matrix4().compose(from,bind,V(1,1,1)).invert()
  const rotation=new T.Quaternion(),unit=to.clone().sub(from).normalize(),scale=V(1,1,1),axis=V()
  return (a:T.Vector3,b:T.Vector3)=>{
    axis.copy(b).sub(a)
    scale.y=axis.length()/length
    rotation.setFromUnitVectors(unit,axis.normalize()).multiply(bind)
    target.matrix.compose(a,rotation,scale).multiply(inverse)
    target.matrixWorldNeedsUpdate=true
  }
}
