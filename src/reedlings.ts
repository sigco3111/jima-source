import * as T from 'three'
import {distanceFade} from './visibility.ts'
import {at,col,Draw,lance,material,tint,V,type Hue,type Point} from './shape.ts'
import {clamp,mix,random,sample,smooth,TAU} from './math.ts'
import type {World,Update} from './world.ts'
import type {Boundaries} from './walk.ts'
import {skyPhase} from './atmosphere.ts'
import {cisternSite,nursery,plots,nurseryMid as mid} from './plaza.ts'

const {sin,cos,PI,abs,exp,pow,min,max,hypot,atan2}=Math
const ink=0x17284b, blue=0x247b92, foam=0xfff3ca, gold=0xffc24f, vermilion=0xe75541
const axis=V(0,1,0)
const shift=(p:T.Vector3,x:number,y:number,z:number)=>V(p.x+x,p.y+y,p.z+z)
const polar=(p:T.Vector3,a:number,r:number,h=0)=>shift(p,r*sin(a),h,r*cos(a))
const diff=(b:number,a:number)=>atan2(sin(b-a),cos(b-a))
const {rows,x:centre}=nursery
type Plot=typeof plots[number]

// A ribbon closes to a point along its first and last ring. Keep
// colour and deformation coordinates there, skipping collapsed faces.
function taper(d:Draw){
  const p=d.pos,ix=d.indices
  const same=(a:number,b:number)=>abs(p[a]-p[b])+abs(p[a+1]-p[b+1])+abs(p[a+2]-p[b+2])<1e-8
  let cursor=0
  for(let j=0;j<ix.length;j+=3){
    const a=ix[j],b=ix[j+1],c=ix[j+2]
    if(same(3*a,3*b)||same(3*b,3*c)||same(3*c,3*a))continue
    ix[cursor++]=a;ix[cursor++]=b;ix[cursor++]=c
  }
  ix.length=cursor
  return d
}

// Both drawings include the undersides. The bud's shadow follows its
// petals all the way out to the recurved tips.
function change(parent:T.Object3D,draw:(d:Draw,k:number)=>void){
  const state=(k:number)=>{const d=new Draw();draw(d,k);return taper(d).geometry()}
  const base=state(0),end=state(1)
  for(const key of ['position','color','normal'] as const)
    base.morphAttributes[key]=[end.getAttribute(key) as T.BufferAttribute]
  const mesh=new T.Mesh(base,material('leaves'))
  mesh.receiveShadow=mesh.castShadow=true
  parent.add(mesh)
  return (k:number)=>{mesh.morphTargetInfluences![0]=k}
}

// The outer banks are faced with smooth river stone and marked with
// sagging lengths of two-strand cord. The inner banks meet the footpath.
function beds(w:World,b:Boundaries,d:Draw){
  const seed=random(7741)
  for(const z of rows)for(const plot of plots){
    const side=z<mid?-1:1
    const n=plot.flowers
    const place=(u:number,v:number,h=0)=>{
      const x=plot.x+plot.half*(2*u-1), r=z+.073*sin(PI*u)*sin(6*u+z)+v*(.52+.024*cos(24*u))
      return V(x,w.ground(x,r)+h,r)
    }
    d.sheet(n*3,16,(u,v)=>{
      const slope=sin(PI*v),edge=smooth(0,.116,min(u,1-u))
      const furrow=.052*cos(4*PI*v+sin(12*u)*.33)
      return place(u,1-2*v,-.018+(.185+.042*slope+furrow+.018*seed())*
        smooth(0,.28,slope)*edge)
    },(u,v)=>tint(0x986048,.52+.42*seed()+.23*sin(PI*v)+.24*cos(4*PI*v)))
    for(let i=0;i<=n;i++){
      const p=place(.094+.812*i/n,0)
      b.block(p.x,p.z,.548)
    }
    for(let j=0;j<=2;j++){
      const u=.03+.47*j,g=place(u,side*.964),tip=shift(g,.028*side,.6+.073*seed(),.025*side)
      d.stroke([shift(g,0,-.038,0),tip],[.059,.041],0x805043,7,2)
      d.egg(tip,[.042,.012,.042],0xf1c379,7,3)
      for(let i=0;i<3;i++)d.ring(shift(g,.022,.473+.023*i,.025*side),axis,.05,.013,0xe6b979,8,4)
    }
    for(let j=0;j<2;j++){
      d.sheet(n*9,5,(u,v)=>{
        const a=TAU*n*u+PI*j
        return place(.03+.94*u,.964*side+.022*sin(a)+.031*cos(v*TAU),
          .493-.165*abs(sin(u*2*PI))+.012*cos(a)+.016*sin(v*TAU))
      },j?0xd79c61:0xf3cf91)
    }
    for(let i=0;i<=n+1;i++){
      const p=place(i/(n+1),side*(.86+.06*seed()),.071)
      const hue=[0xb0987d,0x9f978d,0xbab094,0x84777b][i%4]
      d.egg(p,[.17+.054*seed(),.103+.079*seed(),.126+.064*seed()],
        (u,v)=>tint(hue,.663+.27*seed()+.34*v),8,5,undefined,(p,u,v)=>{p.y+=.022*cos(13*u)*sin(PI*v)})
      for(let j=0;j<3;j++){
        const a=j*2.4+4.3*i
        lance(d,shift(p,0,-.078,0),polar(p,a,.087,.12+.15*seed()),.028,[0,.06,0],axis,0x285a4f,0xc4d342,3)
      }
    }
    for(let i=0;i<2*n;i++){
      const p=place(.052+.895*seed(),.23-seed(),.197)
      d.egg(p,[.023+.047*seed(),.019+.038*seed(),.036+.031*seed()],i%3===0?0xc18858:0x784936,5,3)
      const v=i%2?-.774:.592,q=place(.058+.875*seed(),v,.129)
      for(let j=0;j<2;j++)lance(d,q,shift(q,(j?.134:-.111),.086+.081*seed(),v*.259),.047,
        [0,.069,0],axis,0x2f6b3b,j?0xa7c947:0x68ae63,3)
    }
  }
}

type Seed={p:T.Vector3,angle:number,size:number,hue:Hue,open:number}
function cup({p,angle,size}:Seed,open:number,out=V()){
  return out.set(p.x+.068*sin(angle),p.y+size*(.393+.093*open),p.z+.068*cos(angle))
}
function lantern(d:Draw,plant:Seed,open:number){
  const {p,angle:a,size:k,hue}=plant
  const first=d.count,end=cup(plant,open)
  d.stroke([p,polar(p,a+2,.05,.18),end],[.026,.019,.032],0x45734a,6,4)
  for(let i=0;i<6;i++){
    const angle=a+2.4*i,root=shift(p,0,.048+i*.015,0)
    const tip=polar(root,angle,k*(.421-i*.024),(.07+.052*i)*k+.047*cos(i+angle))
    const bow=.136+.057*cos(i*.73+a)
    const firstHue=col(0x166458),tipHue=col(i%2?0xabc74a:0x8bc856)
    d.sheet(4,6,(u,q)=>{
      const v=.5-.5*cos(PI*q)
      const w=(u*2-1)*pow(max(0,sin(PI*pow(v,.934))),.62)
      const leaf=root.clone().lerp(tip,v)
      leaf.y+=sin(PI*v)*(bow+.028*abs(w))+.034*w*sin(angle+6*v)
      return polar(leaf,angle+PI/2,w*.142*k)
    },(u,v)=>firstHue.clone().lerp(tipHue,v).multiplyScalar(u===.5?1.31:.734+.21*sin(v*PI)))
    if(i===4){
      const r=k*(.017+open*.011),dew=shift(tip,0,-.92*r,0)
      d.egg(dew,[r,r*1.51,r],(_u,v)=>tint(0x92f6e8,.61+v),9,6,undefined,
        (q,_u,v)=>{q.x*=1.33-.81*v;q.z*=1.33-.81*v})
      d.egg(shift(dew,-r*.5,r*.37,r*.59),[r*.286,r*.43,r*.29],0xfffee0,5,3)
    }
  }
  const shade=col(0xc1354a),rim=col(0xfff5cd),salmon=col(hue)
  for(let i=0;i<6;i++){
    const angle=a+i*TAU/6
    d.sheet(6,8,(u,t)=>{
      const v=.5-.5*cos(PI*t)
      const q=2*u-1, f=sin(PI*pow(v,.97)), tier=(i%2?1:.81)
      const y=.313*v+f*.06-open*(.278*pow(v,2.69)-.129*v)+.056*cos(2*angle)*v+.021*q*q*f
      const radius=.018+.066*f+.04*v+open*tier*(.224*pow(v,1.43)+.078*v)-.014*q*q*f
      const center=polar(end,angle+.141*v,k*radius,k*y)
      return polar(center,angle+.171*v+PI/2,.092*k*q*pow(max(0,f),.76)*(1+.19*open))
    },(u,v)=>shade.clone().lerp(salmon,.51+.49*v).lerp(rim,u===0||u===1?.8:
      (u===.5?.102:.013)+.64*smooth(.74,1,v)))
  }
  for(let j=0;j<3;j++){
    const angle=a+TAU*j/3,r=.025+.043*open
    const tip=polar(end,angle,r*k,(.23+.063*open+.032*sin(angle))*k)
    d.stroke([end,polar(end,angle,r*.24,.164*k),tip],.006,0xffdd77,4,3)
    d.egg(tip,[.019,.033,.018],(_u,v)=>tint(0xffba22,.72+.636*v),6,4)
  }
  for(let i=first;i<d.count;i++){
    d.uv[2*i]=0
    d.uv[2*i+1]=clamp((d.pos[3*i+1]-p.y)*1.06)
  }
}

// Collect water in a scooped husk beneath the lip of a living leaf.
function cistern(w:World,b:Boundaries,d:Draw){
  const {x,z}=cisternSite,p=V(x,w.ground(x,z),z)
  b.block(x,z,.603)
  const shell=(a:number,v:number)=>polar(p,a,.264+.293*sin(v*1.74)+.024*cos(a*12),
    -.032+v*.668+.047*sin(a*4)*v*v)
  d.sheet(60,9,(u,v)=>shell(TAU*u,v),(u,v)=>tint(v<.39?0x9f5145:v>.88?0xffc561:0xde8147,
    .72+.31*cos(u*TAU*12)+.107*sin(v*PI)))
  d.stroke(Array.from({length:37},(_,i)=>shell(TAU*i/36,1)),.035,0xffcb6f,6,62)
  // Match the waterline to the flutes on the inner wall. Keep a little
  // warm ceramic exposed on the rim, including inside the low scallops.
  const waterline=(a:number)=>.544+.023*cos(a*12)
  d.sheet(60,3,(u,v)=>{
    const a=TAU*u
    return shell(a,1).lerp(polar(p,a,waterline(a)-.039,.494),v)
  },(_u,v)=>tint(0xffc061,1-.52*v))
  d.sheet(60,3,(u,v)=>polar(p,TAU*u,waterline(TAU*u)*(1-v),.562),
    (u,v)=>tint(0x52d8d0,.57+v*.68))
  const base=shift(p,.361,0,.266),stem=shift(p,.377,1.79,.177)
  const blade=(u:number,v:number)=>{
    const q=2*u-1, width=.395*pow(max(0,sin(PI*v)),.61)
    return shift(stem,-.811*v+.087,.164-.512*v+.149*cos(PI*v)+.202*q*q*sin(PI*v),q*width-.133*v)
  }
  // Carry the stem into the blade's midrib, even when viewed from below.
  const join=blade(.5,.111)
  d.stroke([base,shift(base,.17,.905,0),stem,join],[.084,.063,.04,.023],0x347e52,9,16)
  d.egg(shift(join,0,-.025,0),[.052,.061,.048],0x639e47,8,5)
  d.sheet(16,14,blade,(u,v)=>tint(v>.9?0xd8dd5e:0x62ae5d,.7+u*.34+.37*v))
  for(let i=0;i<=6;i++){
    const edge=i===0?.5:i%2===1?0:1
    d.stroke(Array.from({length:9},(_,k)=>blade(.5+(edge-.5)*k/8,i===0?k/8:.6-.08*i+.333*k/8)),
      i?.008:.017,0xb7da61,5,8)
  }
  const lip=blade(.5,1)
  const ripple=lip.clone().setY(p.y+.568)
  for(let i=0;i<3;i++)d.ring(ripple,axis,.054+.055*i,.006,0xb1f6eb,26,4)
  d.egg(shift(lip,0,-.047,0),[.037,.07,.037],0xb6fff3,9,7)
  for(let j=0;j<8;j++)lance(d,base,polar(base,j*2.4,.303,.582+.37*sin(j*2.45)),
    .084,[0,.116,0],axis,0x1d6654,0x9fca48,6)
  return p
}

// A reedling has neither forelegs nor wings. The overlapping blue
// vanes on its back channel rain into the same crop it uses to irrigate.
function mantle(root:T.Group,young:boolean){
  const d=new Draw(), teal=col(young?0x66c3c7:0x26a8b2), dark=col(0x164c71), ivory=col(foam)
  const body=(a:number,t:number,r=1)=>{
    const q=cos(t)*r
    return V(.457*sin(a)*q*(1+.091*cos(a)),.981+.438*sin(t)*r+.067*cos(a)*q,
      -.114+.664*cos(a)*q)
  }
  d.sheet(36,20,(u,v)=>body(TAU*u,PI*(v-.5)),(u,v,p)=>
    ivory.clone().multiplyScalar(.79+.21*sin(v*PI)).lerp(teal,
      smooth(.867,1.088,p.y-.127*cos(3*u*TAU)-.184*p.z)))
  // Each scallop rises just above its neighbour. Their tips lie further
  // aft at the nape and hang down like a skirt around the tail.
  for(let j=0;j<5;j++){
    const n=16-j*2,top=.411+.244*j,span=2.2+j*.12
    for(let i=0;i<n;i++){
      const sign=i<n/2?1:-1,a=PI+span*(2*(i+.5)/n-1)
      const length=.625+.049*sin(i*37+j)
      const w=span/n*1.21
      const hue=teal.clone().lerp(col(0x7cdad0),.085*j+.116*cos(i*17+j))
      d.sheet(4,8,(u,q)=>{
        const v=sin(q*PI*.5),f=pow(max(0,sin(PI*pow(v,.938))),.577)
        const t=top-length*v+.069*cos(a)*v-.051*v*sin(i*5+j)
        const angle=a+sign*(.28*v+.051*sin(PI*v))+(2*u-1)*w*f+.122*sin(2*j)
        const p=body(angle,t,1.016+.027*j+.048*v+.039*f*(1-abs(2*u-1)))
        p.z-=.051*v
        return p
      },(u,v)=>dark.clone().lerp(hue,.53+.513*sin(2.93*v)+.18*(u===.5?1:0))
        .lerp(col(0x8bf1d6),i%5===0&&u===.5&&v>.48&&v<.76?.6:0)
        .multiplyScalar(.764+.61*u+.28*v))
    }
  }
  for(let i=-4;i<=4;i++){
    const q=i/4
    lance(d,[q*.219,1.15-.12*q*q,-.523],[q*.382,.617-.091*cos(i*7),-.997+.21*q*q],
      .119,[q*.065,.163,-.048],[0,.8,-.66],i%2?blue:0x55c7c6,0x17617d,6)
  }
  // Pale, overlapping down around the thighs.
  for(const s of [-1,1])for(let i=0;i<9;i++){
    const a=s*(.5+i*.23)
    lance(d,body(a,-.19,1.02),body(a+s*.11,-.818+.07*cos(i*3),1.078),.078,
      [.023*s,0,.02*cos(a)],[s,0,cos(a)],0xf9ecba,i%2?0xe1cba1:0xfff7d5,4)
  }
  taper(d).build(root).name='Rain vanes'
}

const nozzle=V(0,.463,.866)
function crown(head:T.Group,young:boolean){
  const d=new Draw(),crest=col(young?0x77cec2:0x33b7ba),sky=col(blue)
  const neck=(u:number,v:number)=>{
    const a=TAU*u,r=sample([.201,.217,.17,.142,.164,.17],v)
    const bend=.243*smooth(.041,.872,v)-.072*smooth(.31,0,v)
    return V(sin(a)*r,.627*v-.09,bend+cos(a)*r)
  }
  d.sheet(26,12,neck,(u,v)=>sky.clone().lerp(crest,.62*v).lerp(col(foam),smooth(.36,.59,cos(u*TAU))))
  const braid=(u:number,v:number,lift=0)=>{
    const a=TAU*u
    return neck(u,.347+.133*v+.022*cos(a)).add(V(sin(a),0,cos(a)).multiplyScalar(lift+.011))
  }
  d.sheet(32,5,braid,(u,v)=>tint(young?0x117675:0xc94735,.882+.188*sin(PI*v)+.153*sin(TAU*16*u)))
  for(const v of [.125,.876])d.stroke(Array.from({length:29},(_,i)=>braid(i/28,v,.002)),
    .006,0xffcc65,4,34)
  for(const side of [-1,1]){
    const p=braid(side*.211,.47,.018)
    d.egg(p,[.015,.036,.035],gold,10,6)
    d.egg(shift(p,side*.013,0,0),[.008,.023,.017],0x55c9ca,8,5)
  }
  const headPos=V(0,.527,.245)
  d.egg(headPos,[.249,.227,.269],(u,v,p)=>crest.clone().lerp(sky,.23+.38*v)
    .lerp(col(foam),smooth(.55,.413,p.y-.1*abs(sin(u*TAU))-.047*cos(u*TAU))),32,18)
  const vanes=d.count
  for(const s of [-1,1]){
    // Teardrop ear tufts and two fine, curved whiskers.
    for(let j=0;j<3;j++){
      const a=[s*.151,.569-.032*j,.198] as Point
      const tip=[s*(.25+.031*j),.737-.121*j,-.102+j*.047] as Point
      lance(d,a,tip,.06,[.046*s,.034,0],[s,0,.1],j===2?0x207b96:0x2d8e9f,j===0?0x91e2da:0x6acdc3,6)
    }
    for(let j=0;j<2;j++)d.stroke([[s*.205,.484-.032*j,.273],[s*.252,.438-.028*j,.215],
      [s*(.314+.034*j),.488-j*.087,.053]],[.008,.01,.001],foam,5,6)
  }
  for(let i=0;i<4;i++){
    const s=i%2?1:-1
    lance(d,[0,.688,.305],[s*(.073+i*.033),.79+.043*cos(6*i),-.065+.069*i],
      .045,[0,.079,.018],[0,1,0],blue,i===3?gold:0x86dbd2,7)
  }
  const beak=d.count
  // The bill is hollow at the tip. Its dark lip is visible from below.
  d.sheet(24,13,(u,v)=>{
    const a=TAU*u,f=.99-.731*v
    return V(sin(a)*.123*f,.489+.012*sin(PI*v)-.026*v+cos(a)*.078*f,.385+.48*v)
  },(u,v)=>tint(cos(u*TAU) < -.24?0xb45738:0xffbc34,.84+.29*v+.18*cos(u*TAU)),undefined,true)
  d.egg(nozzle,[.031,.020,.003],ink,16,5)
  d.sheet(20,5,(u,v)=>{
    const r=.03+.005*cos(TAU*v)
    return shift(nozzle,r*sin(TAU*u),r*.653*cos(TAU*u),.005*sin(TAU*v))
  },0xf18d22)
  for(const s of [-1,1]){
    d.stroke([[.084*s,.534,.494],[.075*s,.54,.54],[.062*s,.531,.598]],
      [.003,.01,.002],0x7d4033,5,5)
    d.stroke([[.09*s,.466,.47],[.083*s,.47,.604],[.035*s,.453,.851]],
      [.004,.006,.002],0x98412c,5,8)
  }
  const geometry=taper(d).geometry(),flex=new Float32Array(d.pos.length)
  for(let j=vanes;j<beak;j++){
    const z=d.pos[3*j+2],x=d.pos[3*j]
    const weight=smooth(.175,-.08,z)
    flex[3*j]=.028*weight
    flex[3*j+1]=.058*weight*(x>0?1:.51)
    flex[3*j+2]=-.028*weight
  }
  geometry.morphTargetsRelative=true
  geometry.morphAttributes.position=[new T.BufferAttribute(flex,3)]
  const cap=new T.Mesh(geometry,material())
  cap.name='Honey bill'
  cap.castShadow=cap.receiveShadow=true
  head.add(cap)
  const expression=face(head,headPos)
  return (lid:number,look:number,flick:number)=>{
    expression(lid,look)
    cap.morphTargetInfluences![0]=flick
  }
}

// Paint both expressions directly on a curved patch of the cranium.
// A single lid aperture clips the pupil, reflected sky and catchlights.
function face(head:T.Group,c:T.Vector3){
  const d=new Draw(),blink={value:0},gaze={value:0}
  for(const s of [-1,1]){
    d.sheet(14,14,(u,v)=>{
      const a=.712+1.13*(u-.5),b=.248+1.398*(v-.5)
      return shift(c,s*.252*sin(a)*cos(b),.23*sin(b),.272*cos(a)*cos(b))
    },foam,(u,v)=>[s*(1+u),v])
  }
  const patch=new T.Mesh(d.geometry(),new T.ShaderMaterial({
    uniforms:{blink,gaze,hour:skyPhase},side:T.DoubleSide,alphaToCoverage:true,
    vertexShader:`
      varying vec2 page;
      void main(){
        page=uv;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader:`
      varying vec2 page;
      uniform float blink,gaze,hour;
      float fill(float d,float w){return 1.-smoothstep(-w,w,d);}
      void main(){
        float side=sign(page.x);
        vec2 p=vec2((abs(page.x)-1.5)*4.65,(page.y-.5)*4.79);
        float aa=max(.012,.51*length(fwidth(p)));
        float x=p.x,y=p.y;
        float roundness=sqrt(max(0.,1.-x*x));
        float arc=.14-.31*x*x+.04*x;
        float hi=mix(.136+roundness*.946,arc,blink);
        float lo=mix(.124-roundness*.964,arc,blink);
        float lid=max(abs(x)-1.,max(lo-y,y-hi));
        float brow=abs(y-(1.515-.436*x*x+.087*x))-.082+.046*x;
        float lash=abs(y-hi)-.034-.036*max(0.,x);
        float end=max(-.785-x,x-.997);
        float outer=max(x-1.321,abs(y-(.176+1.09*(x-.945)-.239*blink))+.312*(x-1.321));
        vec3 ink=vec3(.027,.011,.037);
        vec3 color=ink;
        float cover=max(fill(lid-.046,aa),max(fill(max(lash,end),aa),fill(max(.964-x,outer),aa)));
        float white=fill(max(brow+.116*x*x,abs(x)-.742),aa);
        color=mix(color,vec3(.934,.878,.68),white);
        cover=max(cover,white);
        vec2 eye=vec2((x+.146-.149*side*gaze)*1.28,(y-.089)*1.065);
        float r=length(eye);
        vec3 iris=mix(vec3(.78,.298,.047),vec3(.115,.024,.028),smoothstep(-.908,.23,eye.y));
        iris=mix(iris,ink,smoothstep(.77,.911,r));
        iris=mix(iris,vec3(.009,.006,.016),fill(length(eye-vec2(-.027,.12))-.56,aa));
        iris=mix(iris,vec3(.118,.108,.207),.67*smoothstep(.09,.71,eye.y));
        iris=mix(vec3(.99,.866,.568),iris,fill(r-1.,aa));
        iris=mix(iris,vec3(1.),fill(length(eye-vec2(-side*.305,.411))-.186,aa));
        iris=mix(iris,vec3(1.,.885,.527),fill(length(eye-vec2(.371,-.529))-.088,aa));
        color=mix(color,iris,fill(lid+.064,aa));
        float blush=fill(length((p-vec2(.333,-1.268))*vec2(1.,1.738))-.481,.162);
        color=mix(color,vec3(.949,.262,.143),blush);
        cover=max(cover,blush);
        for(int i=0;i<3;i++){
          float f=float(i);
          float spot=fill(length(p-vec2(1.089+.257*f,-.794-.116*f))-(.088-.016*f),aa);
          color=mix(color,vec3(1.,.921,.633),spot);
          cover=max(cover,spot);
        }
        if(cover<.24)discard;
        vec3 dye=mix(vec3(1.),vec3(.221,.31,.516),smoothstep(.48,1.,hour));
        gl_FragColor=vec4(color*dye,cover);
        #include <colorspace_fragment>
      }`
  }))
  patch.name='Reedling · eyes'
  head.add(patch)
  return (k:number,look:number)=>{blink.value=k;gaze.value=look}
}

// The throat is thin enough to see the warm, sloshing meniscus through
// it. Pressure changes the shape of the pouch at its fixed upper seam.
function dewlap(head:T.Group,clock:{value:number}){
  const seam=at(head,[0,.468,.528]),d=new Draw()
  d.egg([0,-.261,0],[.234,.287,.279],foam,32,21,undefined,(p,u,v)=>{
    const f=1.16-.511*v+.08*cos(13*u)*sin(PI*v)
    p.x*=f;p.z=p.z*f+.197*(1-v)
  })
  const level={value:1}
  const pouch=new T.Mesh(d.geometry(),new T.ShaderMaterial({
    transparent:true,depthWrite:false,uniforms:{clock,level,hour:skyPhase},
    vertexShader:`
      varying vec3 look,n,p;
      void main(){
        vec4 v=modelViewMatrix*vec4(position,1.);
        look=-v.xyz;n=normalMatrix*normal;p=position;
        gl_Position=projectionMatrix*v;
      }`,
    fragmentShader:`
      uniform float clock,level,hour;
      varying vec3 look,n,p;
      void main(){
        vec3 N=normalize(n);
        float rim=1.-max(0.,dot(N,normalize(look)));
        float wave=p.y+.49-.388*level+.016*sin(clock*5.13+p.z*10.)+.056*p.x*sin(clock*4.6);
        float seam=1.-smoothstep(.003,.011,abs(wave));
        float water=1.-smoothstep(-.018,.015,wave);
        vec3 c=mix(vec3(.22,.62,.69),vec3(1.,.83,.28),water*.89);
        c=mix(c,vec3(.41,.95,.87),smoothstep(.28,.66,rim));
        float shine=max(0.,dot(normalize(vec3(-.52,.51,.68)),N));
        c+=vec3(.72,.59,.41)*smoothstep(.74,1.,rim);
        c+=.49*seam+.37*smoothstep(.94,.959,shine)+.47*smoothstep(.989,.997,shine);
        for(int i=0;i<6;i++){
          float a=float(i)*6.87;
          vec2 b=vec2(sin(a+clock*.357)*.162,-.473+fract(clock*.183+a)*.31);
          float r=length(p.xy-b)-(.011+.006*sin(a));
          c+=water*(1.-smoothstep(.001,.004,abs(r)))*.593;
        }
        c*=mix(vec3(1.),vec3(.36,.42,.55),smoothstep(.55,.98,hour));
        gl_FragColor=vec4(c,clamp(.417+.49*rim+.141*seam+.14*water,.42,.966));
        #include <colorspace_fragment>
      }`
  }))
  pouch.name='Tide pouch'
  seam.add(pouch)
  return (t:number,k:number,step:number)=>{
    level.value=k
    seam.scale.set(.65+.44*k,.681+.37*k,.694+.339*k)
    seam.rotation.x=.021*sin(t*3.7)+.126*step
    seam.rotation.z=.021*cos(t*2.41)+.072*step
  }
}

// Six rigid bones share one draw. Each ankle stays in world space
// during support. At lift-off predict where the hip will pass over it.
const rz=.868,rate=.51
const route=({x,rx}:Plot,a:number)=>({x:x+rx*cos(a),z:mid+rz*sin(a),yaw:atan2(-rx*sin(a),rz*cos(a))})
// Pale, packed earth at the stride centres, with a few of the last
// harvest's dropped petals caught in the softer margins.
function wornTrack(root:T.Group,d:Draw,ground:World['ground']){
  const seed=random(439),path=new Draw()
  const track=(plot:Plot)=>(u:number,v:number)=>{
    const a=TAU*u,{x,z,yaw}=route(plot,a)
    const side=(v-.5)*(.632+.056*cos(17*a)+.056*sin(7*a))
    const px=x+cos(yaw)*side,pz=z-sin(yaw)*side
    return V(px,ground(px,pz)+.009,pz)
  }
  for(const plot of plots)path.sheet(42,8,track(plot),(u,v)=>tint(0xe9b970,.751+.27*seed()+.109*sin(TAU*19*u+v)))
  const attr:number[]=[]
  for(let i=0;i<path.count;i++)attr.push(path.colors[i*3],path.colors[i*3+1],path.colors[i*3+2],
    sin(PI*path.uv[2*i+1])*(.467+.422*seed()))
  const trackMesh=path.build(root,'earth',false)
  trackMesh.geometry.setAttribute('color',new T.Float32BufferAttribute(attr,4))
  const m=trackMesh.material
  m.transparent=true;m.depthWrite=false;m.side=T.FrontSide
  trackMesh.name='The watering circuit'
  for(let i=0;i<57;i++){
    const a=TAU*seed(),p=track(plots[i%2])(seed(),i%2?1.02:-.032)
    const tip=polar(p,a,.046+.057*seed(),.01)
    if(i%3===0)lance(d,p,tip,.026,[0,.016,0],axis,0xffb580,0xff6259,3)
    else d.egg(p,[.013+.024*seed(),.009+.012*seed(),.018+.011*seed()],i%4?0xb9a46c:0x9c8864,5,3)
  }
}

function gait(root:T.Group,ground:World['ground'],size:number,plot:Plot){
  const d=new Draw(),joints:T.Bone[]=[],indices:number[]=[],weights:number[]=[]
  const joint=(make:()=>void)=>{
    const first=d.count,id=joints.length,j=new T.Bone()
    make()
    for(let i=first;i<d.count;i++){indices.push(id,0,0,0);weights.push(1,0,0,0)}
    joints.push(j)
    return j
  }
  const legs=[-1,1].map(side=>{
    const upper=joint(()=>{
      d.stroke([[0,0,0],[0,.15,0],[0,.363,0]],[.087,.044,.027],0x674b4b,9,6)
      d.egg([0,.353,0],[.035,.04,.041],0x523f46,9,5)
    })
    const lower=joint(()=>{
      d.stroke([[0,0,0],[0,.35,0]],[.029,.022,.029],(_u,v)=>tint(0xab6543,.535+.876*v),9,8)
      for(let j=0;j<3;j++)d.ring([0,.29+.017*j,0],axis,.028,.005,0x814635,8,4)
      if(side===1){
        d.stroke([[0,.135,0],[0,.192,0]],.032,vermilion,10,3)
        for(const y of [.138,.174,.186])d.ring([0,y,0],axis,.032,.004,gold,9,4)
      }
    })
    const paw=joint(()=>{
      d.egg([0,-.021,.017],[.052,.036,.068],0xd78037,9,5)
      d.sheet(6,3,(u,v)=>[(u-.5)*(.07+.192*v),-.054+.034*(1-v),v*(.174+.016*cos(4*u*PI))],
        (u,v)=>tint(0xe39a43,.726+.296*v))
      for(let i=-1;i<=1;i++)d.stroke([[0,0,0],[i*.063,-.032,.088],[i*.138,-.059,.218-.02*abs(i)]],
        [.032,.021,.004],0xe99a46,7,5)
      d.stroke([[0,-.014,0],[0,-.055,-.079]],[.02,.006],0xb97540,6,3)
    })
    return {side,upper,lower,paw,foot:V(),from:V(),to:V(),yaw:0,yaw0:0,yaw1:0,lifting:false,placed:false}
  })
  const geo=d.geometry()
  geo.setAttribute('skinIndex',new T.Uint16BufferAttribute(indices,4))
  geo.setAttribute('skinWeight',new T.Float32BufferAttribute(weights,4))
  const mesh=new T.SkinnedMesh(geo,material())
  mesh.add(...joints);mesh.bind(new T.Skeleton(joints))
  mesh.castShadow=mesh.receiveShadow=true
  mesh.boundingSphere=new T.Sphere(V(0,.38,0),.922)
  mesh.name='Planted feet'
  root.add(mesh)
  const delta=V(),bend=V(),end=V(),knee=V()
  const pose=(j:T.Bone,start:T.Vector3,finish:T.Vector3,length:number)=>{
    delta.subVectors(finish,start)
    j.scale.y=delta.length()/length
    j.position.copy(start)
    j.quaternion.setFromUnitVectors(axis,delta.normalize())
  }
  return (step:number,a:number,moving:number,bob:number)=>{
    const {yaw,x,z}=route(plot,a)
    for(const leg of legs){
      const {side,foot,from,to,upper,lower,paw}=leg
      const u=(step+(side<0?.5:0))%1
      const target=(theta:number)=>{
        const {x,z,yaw}=route(plot,theta)
        const fx=x+side*.172*size*cos(yaw),fz=z-side*.172*size*sin(yaw)
        to.set(fx,ground(fx,fz)+.06*size,fz)
        leg.yaw1=yaw
      }
      if(!leg.placed){
        target(a);foot.copy(to);leg.yaw=yaw;leg.placed=true
      }
      if(u>.561){
        if(!leg.lifting){from.copy(foot);leg.yaw0=leg.yaw}
        leg.lifting=true
        target(a+rate*(1.253-u)*moving*.903)
        const f=(u-.561)/.439,q=smooth(0,1,f)
        foot.lerpVectors(from,to,q)
        foot.y+=.127*size*sin(PI*f)*min(1,moving+5*from.distanceTo(to))
        leg.yaw=leg.yaw0+q*diff(leg.yaw1,leg.yaw0)
      }else if(leg.lifting){
        foot.copy(to);leg.yaw=leg.yaw1;leg.lifting=false
      }
      end.set(foot.x-x,foot.y-root.position.y,foot.z-z).applyAxisAngle(axis,-yaw).divideScalar(size)
      paw.position.copy(end);paw.rotation.y=diff(leg.yaw,yaw)
      const hip=upper.position.set(side*.172,.672+bob,-.056)
      delta.subVectors(end,hip)
      const l=delta.length()
      delta.normalize()
      bend.set(side*.065,0,-1).addScaledVector(delta,-bend.dot(delta)).normalize()
      knee.lerpVectors(hip,end,.507).addScaledVector(bend,Math.sqrt(max(.001,.357**2-l*l*.25)))
      pose(upper,hip,knee,.363);pose(lower,knee,end,.35)
    }
  }
}

// Filaments leave the open bill at slightly different angles. The
// centre line reaches the seed while fine drops break off at its edges.
function jet(root:T.Group,clock:{value:number}){
  const d=new Draw()
  const start=.777,stop=2.27,speed=2.37
  for(let i=0;i<8;i++)d.sheet(i?4:8,20,(u,v)=>[u,v,i],foam)
  for(let i=0;i<42;i++)d.egg([0,0,i+9],[1,1,.36],foam,8,5)
  const origin={value:V()},target={value:V()},age={value:0}
  const water=new T.Mesh(d.geometry(),new T.ShaderMaterial({
    uniforms:{origin,target,clock,age,hour:skyPhase},side:T.DoubleSide,transparent:true,depthWrite:false,
    vertexShader:`
      uniform vec3 origin,target;
      uniform float age,clock;
      varying vec4 shade;
      void main(){
        float id=floor(position.z+.5);
        float lead=clamp((age-${start})*${speed},0.,1.);
        float trail=clamp((age-${stop})*${speed},0.,1.);
        float q=id>8.?fract(${speed}*age+id*7.39):mix(trail,lead,position.y);
        vec3 span=target-origin;
        vec3 X=normalize(vec3(span.z,0.,-span.x));
        float h=max(0.,-span.y+.193*length(span.xz));
        vec3 tangent=normalize(span+vec3(0.,h*(1.-2.*q),0.));
        vec3 Y=cross(tangent,X);
        float a=id*2.4;
        float f=sin(a)*.5+.5;
        vec3 drop=vec3(0.);
        vec3 grain=vec3(position.xy,(position.z-id)*2.7);
        if(id>8.){
          float on=step(q,lead)*step(trail,q);
          on*=smoothstep(0.,.12,q)*(1.-smoothstep(.84,1.,q));
          drop=on*(.008+.009*f)*(grain+.68*tangent*dot(grain,tangent));
          shade=vec4(mix(vec3(.12,.56,.97),vec3(.97,1.,.96),smoothstep(-.47,.58,grain.y)),.81*on);
        }else{
          float stripe=.5+.5*cos(6.283*position.x+q*9.-clock*4.);
          float r=(id<.5?.032:.009)*(1.+.47*f+q*.33);
          r*=.7+.27*sin(29.*q-clock*19.+id)+.13*cos(12.*q+clock*8.);
          // A narrow throat inside the bill opens into a rippled sheet.
          r=mix(id<.5?.015:0.,r,smoothstep(0.,.25,q));
          drop=(X*sin(6.283*position.x)+Y*cos(6.283*position.x))*r;
          shade=vec4(mix(vec3(.115,.544,.98),vec3(1.),stripe*stripe),.45+.43*stripe);
        }
        float spread=id<.5?0.:(id>8.?.25:.091);
        vec3 fan=(X*sin(a+clock*.75)+Y*cos(a+clock*.75))*q*spread;
        vec3 p=mix(origin,target,q)+drop+fan+vec3(0.,h*q*(1.-q),0.);
        if(id>38.){
          // Secondary spray lifts off from the folded cup of the bloom.
          float elapsed=(age-${start+1/speed})*(1.76+.48*f);
          float phase=fract(elapsed+a);
          float on=step(phase,elapsed)*(1.-smoothstep(.4,1.,trail));
          p=target+vec3(.248*sin(a)*phase,(.98+.44*f)*phase*(1.-phase),
            .213*cos(a)*phase)+.017*grain*on;
          shade.a=.91*on*(1.-phase*phase);
        }
        gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
      }`,
    fragmentShader:`
      uniform float hour;
      varying vec4 shade;
      void main(){
        gl_FragColor=vec4(shade.rgb*mix(1.,.623,hour),shade.a);
        #include <colorspace_fragment>
      }`
  }))
  root.add(water)
  water.name='A drink for the reeds'
  water.geometry.boundingSphere=new T.Sphere(V(centre,1.5,mid),6)
  return (t:number,head:T.Group,goal:T.Vector3)=>{
    water.visible=t>start&&t<stop+1/speed
    if(!water.visible)return
    age.value=t
    // Both endpoints are in the nursery frame. modelViewMatrix already
    // includes Haven's translation, so a world-space bill gets it twice.
    root.worldToLocal(head.localToWorld(origin.value.copy(nozzle)))
    target.value.copy(goal)
  }
}

function reedling(w:World,root:T.Group,b:Boundaries,clock:{value:number},young:boolean,
  plants:Seed[],water:()=>void,enabled:()=>boolean){
  const size=young?.788:1,base=at(root),torso=at(base),head=at(torso,[0,1.152,.322])
  base.scale.setScalar(size)
  base.name=young?'Reedling · apprentice':'Reedling · keeper'
  const disc={x:0,z:0,r:1.006*size}
  b.outside.push(disc)
  mantle(torso,young)
  const plot=plots[+young]
  const legs=gait(base,w.ground,size,plot),blink=crown(head,young)
  const pouch=dewlap(head,clock),spray=jet(root,clock)
  let focus=false,yaw=0,pitch=0
  const sensor=at(torso,[0,1.083,.15])
  sensor.name=base.name
  w.addAction({species:'reedling',anchor:sensor,radius:.455*size,reach:3.36,enabled,focus:value=>focus=value,
    use:()=>{w.sound('pet',sensor.getWorldPosition(V()));water()}})
  const aim=V()
  let goal:Seed|undefined
  return (dt:number,eye:T.Vector3,angle:number,pace:number,age:number)=>{
    const t=clock.value+(young?3.41:0),{x,z,yaw:heading}=route(plot,angle)
    disc.x=x;disc.z=z
    base.position.set(x,w.ground(x,z),z)
    base.rotation.y=heading
    const phase=young?.5:0,step=t/.903+phase
    const stride=sin(step*TAU)*pace
    const action=smooth(0,.684,age)*smooth(3.286,2.624,age)
    const pump=smooth(.615,.863,age)*smooth(2.683,2.305,age)
    const bow=smooth(0,.329,age)*smooth(.717,.411,age)
    const bob=.012*sin(t*2.86)+.028*pace*cos(step*TAU*2)-.066*bow+.036*pump
    torso.position.y=bob
    torso.rotation.z=stride*.054
    legs(step,angle,pace,bob)
    if(!action)goal=undefined
    if(action&&!goal){
      const sign=cos(angle)
      const ideal=x+sin(heading)*1.55
      let best=Infinity
      for(const plant of plants){
        if((plant.p.z-mid)*sign<0||abs(plant.p.x-plot.x)>plot.half)continue
        const delta=abs(ideal-plant.p.x)
        if(delta<best){goal=plant;best=delta}
      }
    }
    const distance=hypot(eye.x-x,eye.z-z)
    const bearing=diff(atan2(eye.x-x,eye.z-z),heading)
    const attention=(focus?1:smooth(4.45,1.16,distance))*smooth(2.932,1.768,abs(bearing))
    const view=clamp(bearing,-1.08,1.08)
    let desired=mix(.126*sin(t*1.937),view,attention)
    if(goal){
      cup(goal,goal.open,aim)
      aim.y+=goal.size*.129 // catch the stream inside the petals, above the stem
      const target=atan2(aim.x-x-size*.322*sin(heading),aim.z-z-size*.322*cos(heading))
      desired=mix(desired,diff(target,heading),action)
    }
    const a=dt>0?1-exp(-dt*9):1
    yaw=mix(yaw,desired,a)
    pitch=mix(pitch,mix(.071+.067*sin(2.78*t)+.039*stride,
      clamp(atan2(base.position.y+1.65*size-eye.y,max(.5,distance-.76)),-.31,.35),attention)
      *(1-action)+.27*bow-.152*pump,a)
    head.rotation.set(pitch,yaw,-.065*stride+.084*attention*sin(t*2.61),'YXZ')
    const lid=abs((t+.423*sin(.49*t))%4.71-2.95)
    blink(max(smooth(.115,.024,lid),.8*bow,.107*pump),clamp((desired-yaw)*2.5,-1,1),
      .19*sin(4.63*t)+.164*stride+.32*attention+.32*bow-.285*pump)
    pouch(t,1-.78*smooth(1.003,2.72,age)*smooth(12.72,2.884,age),stride)
    spray(age,head,aim)
  }
}

export function makeReedlings(w:World,bounds:Boundaries):{tick:Update,water:()=>void,ripe:()=>boolean}{
  const root=at(w.root),clock={value:0},seed=random(3920),bank=new Draw()
  root.name='The rain nursery'
  beds(w,bounds,bank)
  wornTrack(root,bank,w.ground)
  const well=cistern(w,bounds,bank)
  taper(bank).build(root).name='Tilled earth and the catch leaf'
  const drop=new Draw()
  drop.egg([0,0,0],[.029,.057,.029],0xa0ffec,8,5)
  const drip=drop.build(root,'sun',false,false)
  let elapsed=61,wait=13,picked=5,walk=1,angle=PI+.146,prior=false,nearby=false
  const enabled=()=>nearby
  const ripe=()=>elapsed>=3&&elapsed<38
  const splashAt=(y:number)=>{
    const {x,z}=route(plots[0],angle)
    return V(x,y,z)
  }
  const water=()=>{
    if(elapsed<3.251)return
    elapsed=0
    wait=46
    if(nearby)w.sound('burble',splashAt(2.12))
  }
  const jug=at(root,shift(well,0,.63,0))
  jug.name='Catch leaf'
  w.addAction({anchor:jug,radius:.47,reach:2.85,enabled,use:water})
  const plants:Seed[]=[],blooms:((dt:number)=>void)[]=[]
  const seeds=new T.InstancedMesh(new T.SphereGeometry(.018,6,4),new T.MeshBasicMaterial({color:0xffdf6c}),19)
  const release=V(),matrix=new T.Matrix4()
  root.add(seeds)
  seeds.frustumCulled=false
  const harvest=(p:T.Vector3)=>{
    if(!ripe()){water();return}
    elapsed=58;wait=12;picked=0
    release.copy(p)
    w.sound('seed',p)
  }
  for(const z of rows)for(const [section,plot] of plots.entries()){
    const batch:Seed[]=[]
    let openness=.201
    for(let n=0;n<plot.flowers;n++){
      const u=(n+.72)/(plot.flowers+.44)
      const x=plot.x+plot.half*(2*u-1)
      const z0=z+.073*sin(PI*u)*sin(6*u+z)+(n%2?-.218:.218)
      const p=V(x,w.ground(x,z0)+.154,z0)
      const plant={p,size:.729+.415*seed(),angle:seed()*TAU,hue:[0xff5a59,0xff7956,0xf44c51,0xff8071][n%4],
        get open(){return openness}}
      batch.push(plant);plants.push(plant)
    }
    const raise=change(root,(d,k)=>{for(const plant of batch)lantern(d,plant,k)})
    blooms.push(dt=>{
      const delay=.676+abs(section-1)*.236+.162*sin(z)
      const growth=smooth(delay,delay+.831,elapsed)*smooth(40,36.4,elapsed)
      const target=mix(.402+.134*cos(3*z+section),1,growth)
      openness=mix(openness,target,dt>0?1-exp(-dt*6.68):1)
      raise(openness)
    })
    for(let i=0;i<batch.length;i+=2){
      const point=batch[i].p.clone().lerp(batch[i+1].p,.5)
      point.y+=.458
      const anchor=at(root,point)
      anchor.name='Coral reed'
      w.addAction({anchor,radius:.321,reach:2.628,enabled,use:()=>harvest(point)})
    }
  }
  const birds=[false,true].map(young=>reedling(w,root,bounds,clock,young,plants,water,enabled))
  const nurseryFade=distanceFade(root,45,61)
  const tick:Update=(time,dt,eye)=>{
    clock.value=time;elapsed+=dt;picked+=dt
    const d=(eye.x-centre)**2+(eye.z-mid)**2
    nurseryFade(Math.sqrt(d))
    nearby=d<16*16
    if(nearby&&(wait-=dt)<0)water()
    if(elapsed>.831&&elapsed<2.6&&!prior){
      prior=true
      if(nearby)w.sound('splash',splashAt(2.2))
    }
    if(elapsed>2.7)prior=false
    let advance=smooth(2.762,3.47,elapsed)
    for(let i=0;i<2;i++){
      const p=route(plots[i],angle+i*PI)
      const gap=hypot(eye.x-p.x,eye.z-p.z)/(i?.788:1)
      advance=min(advance,smooth(1.49,2.03,gap))
    }
    walk=mix(walk,advance,1-exp(-dt*11))
    angle+=dt*walk*rate
    for(const step of blooms)step(dt)
    for(let i=0;i<2;i++)birds[i](dt,eye,angle+i*PI,walk,elapsed)
    const fall=(time*.65)%1
    drip.position.set(well.x-.347,well.y+1.213-.648*fall*fall,well.z+.044)
    drip.scale.setScalar(smooth(0,.12,fall)*smooth(1,.952,fall))
    seeds.visible=picked<1.6
    if(seeds.visible)for(let j=0;j<seeds.count;j++){
      const t=clamp((picked-.019*j)/1.195),s=sin(PI*t),a=j*2.4+t,r=s*(.26+.12*sin(j*7))
      matrix.makeScale(s,s*1.52,s)
      matrix.setPosition(release.x+r*sin(a),release.y+.74*t+(cos(j*3.7)*.16+.33)*s,release.z+r*cos(a))
      seeds.setMatrixAt(j,matrix)
    }
    if(seeds.visible)seeds.instanceMatrix.needsUpdate=true
  }
  tick(0,0,w.camera.position)
  return {tick,water,ripe}
}
