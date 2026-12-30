import * as T from 'three'
import {Draw, V, at, col} from './shape.ts'
import {TAU, clamp, mix, noise, random, smooth} from './math.ts'
import {POOL, inPool} from './map.ts'
import {atmosphere, lightDirection, skyPhase} from './atmosphere.ts'
import type {Boundaries} from './walk.ts'
import type {World, Update} from './world.ts'

const {PI,abs,sin,cos,pow,hypot,max,min}=Math
const up=V(0,1,0)
type Clock={value:number}
type RNG=()=>number
type Disc={x:number,z:number,r:number}

// One pigment pass for the tide garden. Each plant is drawn in world space.
// Its root and degree of flexibility travel with each stroke, so a drop of
// dew follows its leaf through the whole tide and a stem stays on the bed.
const stem=0, petal=1, blade=2, pad=3, nectar=4, dew=5, polyp=6, shell=7
class Garden extends Draw {
  private binding:number[]=[]
  lights:number[]=[]
  distant:number[]=[]
  // A second set of indices uses the same vertices, colour seams and tips
  // when seen from the cliffs. Only the interior of a surface gets coarser.
  override sheet(...args:Parameters<Draw['sheet']>){
    const base=super.sheet(...args)
    const [n,m,,,,flip]=args
    const nx=max(3,Math.round(n/2)),ny=max(2,Math.round(m/2))
    const at=(x:number,y:number)=>base+Math.round(y*m/ny)*(n+1)+Math.round(x*n/nx)
    for(let y=0;y<ny;y++)for(let x=0;x<nx;x++) {
      const a=at(x,y),b=at(x+1,y),c=at(x+1,y+1),d=at(x,y+1)
      if(flip)this.distant.push(a,d,b,d,c,b)
      else this.distant.push(a,b,d,b,c,d)
    }
    return base
  }
  override stroke(...args:Parameters<Draw['stroke']>){
    const start=this.indices.length
    super.stroke(...args)
    for(let i=start;i<this.indices.length;i++)this.distant.push(this.indices[i])
  }
  pin(p:T.Vector3,part:number,flex=1,floor=-.21) {
    const anchor=p.x+p.z*.73
    for(let i=this.binding.length/4;i<this.count;i++) {
      const y=this.pos[3*i+1]
      this.binding.push(anchor,part,flex*smooth(floor,max(.008,floor+.089),y),flex*smooth(floor,floor+.065,y))
    }
  }
  lamp(p:T.Vector3,root:T.Vector3,r:number,dust=false) {
    this.lights.push(p.x,p.y,p.z,root.x+root.z*.73,r,dust?1:0)
  }
  buds() {
    const g=this.geometry()
    g.setAttribute('binding',new T.Float32BufferAttribute(this.binding,4))
    return g
  }
}

// The wave terms match the low swells on the sea mesh. Finer ripples lift
// the leaf margins and wind takes over at the tops of the long filaments.
const motion=`
uniform float clock;
uniform vec3 visitor;
vec3 bend(vec3 p,float anchor,float floatWeight,float flex) {
  float wave=.015*sin(clock*.92)+.017*sin(.87*p.x-.43*p.z-.78*clock)
            +.009*sin(2.2*p.x+.9*p.z+1.83*clock);
  float h=max(0.,p.y+.035);
  float gust=.71*sin(1.29*clock+anchor)+.29*sin(2.82*clock+p.x*1.41);
  vec2 d=p.xz-visitor.xz;
  float near=1.-smoothstep(.28,1.45,length(d));
  p.xz+=h*flex*(vec2(-.091,.028)*gust+near*.165*d);
  p.y+=floatWeight*(wave-.026*near+.006*sin(anchor*3.5+clock*2.11));
  return p;
}
`
const plantVertex=`
#include <common>
${motion}
attribute vec4 binding;
varying vec3 paint, n, local, paper;
varying vec2 st;
void main(){
  vec3 p=bend(position,binding.x,binding.z,binding.w);
  local=vec3(binding.y,binding.x,p.y);
  n=transformNormalByInverseViewMatrix(normalMatrix*normal,viewMatrix);
  paper=position;
  st=uv;
  paint=color;
  gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
}`
const plantFragment=`
${atmosphere}
uniform float clock;
uniform vec3 visitor,light;
varying vec3 paint, n, local, paper;
varying vec2 st;
float edge(float t,float size,float aa) {
  return 1.-smoothstep(size-aa,size+aa,abs(t));
}
void main(){
  vec3 N=normalize(n);
  if(!gl_FrontFacing)N=-N;
  vec3 V=normalize(cameraPosition-paper);
  float k=local.x, u=st.x, v=st.y, s=u*2.-1.;
  float aa=clamp(.57*fwidth(s),.007,.49), av=clamp(.66*fwidth(v),.006,.48);
  float daylight=dot(N,light);
  float band=.65*smoothstep(-.135,.038,daylight)+.35*smoothstep(-.45,.82,daylight);
  float rim=1.-max(0.,dot(N,V));
  float night=nightAmount();
  float grain=sin(paper.x*123.+paper.y*48.+sin(paper.z*76.))*.013;
  float pulse=.84+.16*sin(clock*2.5+local.y*3.6-paper.y*5.);
  float spark=1.-smoothstep(.9,3.7,length(paper.xz-visitor.xz));
  vec3 c=paint*(1.+grain);
  vec3 emission=vec3(0.);
  if(k>.5&&k<1.5) {
    // Ribbons of gold converge through each petal, breaking into a few
    // freckles where the throat gives way to translucent outer silk.
    float grain=s+.058*sin(4.*v+local.y)*sin(3.14159*v);
    float mid=edge(grain,.029,aa);
    float slope=abs(grain)-.168*v;
    float side=edge(slope-.29,.011,aa)+edge(slope-.55,.008,aa);
    float strength=sin(3.14159*v)*(1.-smoothstep(.054,.19,aa));
    float wire=edge(1.-abs(s),.036,aa)+edge(1.-v,.029,av);
    float line=.58*mid+.35*side;
    float edgeWash=edge(abs(grain)-.84,.073,aa+.036)*strength;
    c=mix(c,vec3(1.,.61,.25),strength*line);
    c=mix(c,vec3(.73,.15,.17),.18*edgeWash);
    c=mix(c,vec3(1.,.884,.67),.64*min(1.,wire)*smoothstep(.27,.68,v));
    vec2 freckles=vec2(3.46*grain+.3*sin(v*28.),v*7.3+.68*abs(s));
    float spots=edge(length(fract(freckles)-.5),.136,max(.029,aa*3.));
    spots*=smoothstep(.08,.38,abs(s))*(1.-smoothstep(.38,.61,v))*strength;
    c=mix(c,vec3(.609,.061,.093),.93*spots);
    band=.52+.48*band;
    emission=mix(vec3(.046,.72,.89),vec3(1.,.38,.17),1.-smoothstep(.12,.88,v))
      *(.122+line*1.08+wire*.39+spots*.86)*pulse*(.77+.52*spark);
  }else if(k>1.5&&k<2.5){
    float rib=edge(s,.033,aa);
    float veins=abs(fract(v*8.7-.68*abs(s)+.16*s*s)-.5);
    float strand=edge(veins,.031,max(.016,av*7.))*(1.-smoothstep(.05,.12,av));
    float ink=min(1.,.67*rib+.27*strand+.39*edge(1.-abs(s),.026,aa));
    c=mix(c,vec3(.701,.842,.189),ink*(1.-smoothstep(.7,1.,v))*.68);
    band=.15+.85*band;
  }else if(k>2.5&&k<3.5){
    float drift=.058*sin(5.*v);
    float rays=abs(fract(11.*u+drift)-.5);
    float seam=edge(rays,.042,max(.014,aa*5.))*(1.-smoothstep(.045,.122,aa));
    float fins=edge(abs(fract(v*5.-.74*rays)-.5),.03,max(.03,5.*av));
    float margin=edge(1.-v,.049,av);
    float vein=.39*seam+.094*fins*(1.-smoothstep(.05,.11,av));
    c=mix(c,vec3(.53,.754,.226),vein+.27*margin);
    c+=vec3(.13,.14,.082)*edge(1.-v,.013,av);
    c*=.95+.05*sin(12.*v+39.*u);
    emission=vec3(.026,.29,.34)*pulse*(margin+.71*vein);
  }else if(k>3.5&&k<4.5){
    float pearl=pow(max(0.,dot(N,normalize(V+light))),15.);
    c+=vec3(1.,.92,.54)*smoothstep(.31,.63,pearl);
    band=.46+.54*band;
    emission=vec3(1.23,.635,.139)*pulse*(1.+.34*spark);
  }else if(k>4.5&&k<5.5){
    float glint=pow(max(0.,dot(N,normalize(V+light))),11.);
    c=mix(c,vec3(.48,.927,.909),.38+.55*rim);
    c+=vec3(1.1,1.,.92)*smoothstep(.35,.65,glint);
    band=.62+.38*band;
    emission=vec3(.16,.44,.62)*rim;
  }else if(k>5.5&&k<6.5){
    float flecks=edge(fract(u*4.-.82*v)-.5,.12,max(.05,4.*aa));
    float rings=edge(fract(v*5.7+.064*cos(u*12.56))-.5,.071,max(.048,av*5.7));
    c*=.85+.15*flecks;
    c=mix(c,vec3(1.,.45,.35),.41*rings*smoothstep(.36,.87,v));
    emission=vec3(.103,.267,.448)*smoothstep(.28,.99,v)*pulse*(.63+flecks);
  }else if(k>6.5){
    float line=fract(v*11.+.13*cos(6.2832*u));
    float rib=edge(line-.46,.115,av*8.+.026)*(1.-smoothstep(.036,.103,av));
    c=mix(c,vec3(.39,.119,.121),rib*.61*(1.-smoothstep(.865,.917,v)));
    c+=vec3(.133,.116,.071)*edge(line-.68,.048,av*8.+.02);
    emission=c*.28;
  }
  vec3 lit=mix(vec3(.405,.458,.559),vec3(1.039,1.015,.908),band);
  c*=lit;
  c+=.075*rim*rim*smoothstep(.21,.85,daylight)*vec3(.94,.81,.58);
  c*=mix(vec3(1.),mix(vec3(.66,.406,.59),vec3(1.13,.65,.35),band),sunsetAmount());
  c=mix(c,c*vec3(.134,.26,.503)+vec3(.007,.016,.039),night);
  c+=emission*(.047+.91*night);
  gl_FragColor=vec4(c,1.);
  #include <colorspace_fragment>
}`

// Each lamp has a small soft pool of light. The rare flecks at the ends of
// the stamens lift free and float downwind before the next pulse.
function motes(d:Garden,uniforms:Record<string,T.IUniform>) {
  const g=new T.BufferGeometry()
  const points=new T.InterleavedBuffer(new Float32Array(d.lights),6)
  g.setAttribute('position',new T.InterleavedBufferAttribute(points,3,0))
  g.setAttribute('seed',new T.InterleavedBufferAttribute(points,3,3))
  const particles=new T.Points(g,new T.ShaderMaterial({
    transparent:true,depthWrite:false,blending:T.AdditiveBlending,uniforms,
    vertexShader:`
      ${motion}
      ${atmosphere}
      attribute vec3 seed;
      varying vec3 tint;
      void main(){
        float dust=seed.z;
        vec3 p=bend(position,seed.x,1.,1.);
        float age=fract(clock*.217+seed.x*1.87+position.x*6.2);
        vec3 drift=vec3(-.44*age+.056*sin(7.*age),.28*age+.08*sin(3.14*age),.19*age);
        p+=dust*drift;
        vec4 mv=modelViewMatrix*vec4(p,1.);
        float k=(.76+.24*sin(2.5*clock+seed.x*3.6));
        float light=.11+.72*nightAmount();
        tint=mix(vec3(1.,.54,.122)*light,vec3(.88,.96,.52)*sin(3.14159*age),dust)*k;
        gl_Position=projectionMatrix*mv;
        gl_PointSize=clamp(seed.y*projectionMatrix[1][1]*420./max(.35,-mv.z),1.,68.);
      }`,
    fragmentShader:`
      varying vec3 tint;
      void main(){
        vec2 p=gl_PointCoord*2.-1.;
        float intensity=pow(max(0.,1.-length(p)),2.35);
        gl_FragColor=vec4(tint,intensity);
        #include <colorspace_fragment>
      }`
  }))
  particles.name='Pollen lights'
  particles.renderOrder=3
  return particles
}

function sunward(p:T.Vector3,a:number,length:number,height:number,width=0) {
  return V(p.x+cos(a)*length-sin(a)*width,p.y+height,p.z+sin(a)*length+cos(a)*width)
}
function bead(d:Garden,p:T.Vector3,root:T.Vector3,size:number) {
  d.egg(p,[size,.74*size,size],(_u,v)=>col(0x4dbdba).lerp(col(0xe4fff2),v),7,5)
  d.pin(root,dew)
}

function shield(d:Garden,root:T.Vector3,phase:number,r:number,rise:number,detail:boolean) {
  const main=col(r>.27?0x266f58:0x609f57)
  const y=.032+rise
  const surface=(u:number,v:number)=>{
    const a=phase+.11+u*(TAU-.22)+.033*sin(4*v)
    const lobe=1+.048*sin(11*(a-phase))+.061*cos(3*a+phase)
    const gap=.32*(1-smooth(0,.096,min(u,1-u)))
    const length=v*r*(lobe-gap)
    const cup=.087*pow(v,5)+.047*sin(3*a)*v+.032*cos(11*a)*v*v
    const h=y+r*(cup-.034+.042*sin(a+phase)*v)
    return V(root.x+cos(a)*length,h,root.z+sin(a)*length*.916)
  }
  d.sheet(detail?32:20,detail?6:4,surface,(u,v)=>{
    const edge=smooth(.6,1,v),side=sin(8*u*TAU+phase)
    return col(0x105355).lerp(main,.42+.53*v)
      .lerp(col(0xaac343),edge*(.32+.21*side)).multiplyScalar(.9+.125*side)
  })
  d.pin(root,pad)
  if(detail) {
    const p=surface(.32,.69)
    bead(d,p,root,r*.049)
    bead(d,surface(.341,.6),root,r*.024)
  }
}

// A lance-shaped leaf unrolls along a rib. Twist only its free end and
// raise both margins to keep a clear folded silhouette at grazing angles.
function leaf(d:Garden,p:T.Vector3,root:T.Vector3,a:number,reach:number,h:number,
  wide:number,tilt:number,pale:boolean,n=6) {
  const dark=col(pale?0x126e5a:0x143946)
  const rim=col(pale?0xc1da49:0x81bd62)
  d.sheet(4,n,(u,v)=>{
    const s=u*2-1,span=wide*pow(max(0,sin(PI*pow(v,.89))),.77)
    const angle=a+tilt*.83*v*v
    const curl=s*s*.39+tilt*s*v+.14*(1-abs(s))
    return sunward(p,angle,reach*pow(v,1.32),h*(v+.58*sin(PI*v))+curl*span,span*s)
  },(u,v)=>dark.clone().lerp(rim,clamp((.096+.6*v+.19*abs(2*u-1)+.13*u)*(.88+.12*cos(a)))))
  d.pin(root,blade,1,root===p?p.y:-.21)
}

const paints=[
  [0xe06b3d,0xffe3c1,0xfffbf5,0xf395a1],
  [0xfbb735,0xec3949,0xff9380,0xffeee0],
  [0xf58076,0xb06ddd,0xffbacb,0xffeae9],
]
function blossom(d:Garden,root:T.Vector3,scale:number,style:number,hero:boolean,seed:number) {
  const [gold,middle,tip,margin]=paints[style].map(col)
  const k=scale
  const center=sunward(root,seed,.097*k,.352*k-root.y)
  const foot=root.clone()
  const bend=sunward(root,seed+.93,.134*k,(center.y-root.y)*.53)
  const spine=[foot,bend,center]
  d.stroke(spine,[.034*k,.014*k,.028*k],(_u,v)=>col(0x1d6951).lerp(col(0xb9c73b),v),
    hero?9:6,hero?9:5,1,false)
  d.pin(root,stem)
  const rosette=new T.CatmullRomCurve3(spine).getPoint((.031-root.y)/(center.y-root.y))
  for(let i=0;i<(hero?9:6);i++) {
    const a=seed+i*2.399
    const alt=i%3===1
    leaf(d,rosette,root,a,(.47+.095*sin(a*4)+.066*cos(a*2))*k,(alt?.24:.115)*k,
      (alt?.083:.121)*k,.26*sin(a*7),i%2===0,hero?8:5)
  }
  for(let i=0;i<3;i++)leaf(d,center.clone().addScaledVector(up,-.081*k),root,seed+i*TAU/3,
    .243*k,.091*k,.041*k,.41*cos(i+seed),false,5)
  const outer=hero?5:4, count=outer+(hero?4:3)
  for(let i=0;i<count;i++) {
    const inner=i>=outer
    const a=seed+(inner?(i-outer+.55)*TAU/(count-outer):i*TAU/outer)
    const size=k*(.914+.119*cos(4.51*i+seed))
    const hook=inner?.055:.104
    const shape=(u:number,v:number)=>{
      const s=u*2-1, turn=a+.16*v*sin(seed*2+i)
      const span=(inner?.118:.151)*pow(max(0,sin(PI*pow(v,1.19))),.625)
      const radius=.017+v*.098+(inner?.205:.323)*(.5-.5*cos(PI*v))
      const arch=(inner?.297:.21)*sin((inner?2.12:2.4)*v)
      const fold=span*(.38*s*s+.13*cos(s*5.4)+.19*s*sin(2*seed+v*2.7))
      const frill=.014*s*s*sin(v*12.+seed+i)*v
      const height=arch+fold+frill-hook*pow(v,5)-.23*radius*sin(turn)
      return sunward(center,turn,radius*size,height*size,span*s*size)
    }
    d.sheet(hero?10:5,hero?14:7,shape,(u,v)=>{
      const s=abs(u*2-1)
      const color=gold.clone().lerp(middle,smooth(0,.57,v+.19*s))
        .lerp(tip,smooth(.48,1,v)).lerp(margin,smooth(.57,1,s)*(.28+.19*sin(i*4.)))
      return color.multiplyScalar((.72+.28*smooth(.02,.37,v))*(.935+.065*cos(u*TAU*3.+.45*v)))
    })
    d.pin(root,petal)
    if(hero&&i%3===0) {
      const point=shape(.38,.73)
      point.y+=.007*k
      bead(d,point,root,.016*k)
      const small=shape(.66,.74)
      small.y+=.005*k
      bead(d,small,root,.009*k)
    }
  }

  // Anther stalks circle a taller central filament. Each little lantern has
  // a warm seam and a recurved tip, like the amber lamps in the village.
  for(let i=0;i<(hero?7:4);i++){
    const a=seed+2.4*i,r=i?(.075+.051*sin(i*4.1)**2)*k:.012*k
    const h=(i?.312+.076*sin(i*1.73+seed):.447)*k
    const start=sunward(center,a,.014*k,0)
    const top=sunward(center,a,r,h)
    const elbow=sunward(center,a-.33,.56*r,.74*h)
    d.stroke([start,elbow,top],[k*.0085,k*.005,k*.0046],0xffcb37,hero?5:4,hero?6:3,1,false)
    d.pin(root,stem)
    const w=(i?.025:.036)*k
    const q=new T.Quaternion().setFromUnitVectors(up,top.clone().sub(elbow).normalize())
    d.egg(top,[w,1.71*w,w],(_u,v)=>col(0xd85b22).lerp(col(0xffdb36),v*.95+.04),
      hero?9:6,hero?7:4,q,(p,u,v)=>{
        const width=1.19-.51*v+.064*sin(5*TAU*u)
        p.x*=width;p.z*=width
      })
    d.pin(root,nectar)
    if(!i||hero&&i%2===0) {
      d.lamp(top,root,w*8)
      d.lamp(top,root,.027*k,true)
    }
  }
}

function closedBud(d:Garden,root:T.Vector3,k:number,style:number,dir:number) {
  const top=sunward(root,dir,.124*k,.49*k-root.y)
  const arc=sunward(root,dir+.14,.057*k,(top.y-root.y)*.78)
  d.stroke([root,arc,top],[.031*k,.013*k,.025*k],0x7aa636,6,6,1,false)
  d.pin(root,stem)
  const q=new T.Quaternion().setFromUnitVectors(up,top.clone().sub(arc).normalize())
  const tip=col(paints[style][2])
  d.egg(top,[.082*k,.158*k,.082*k],(u,v)=>col(0x67993b).lerp(tip,smooth(.1,.74,v+.17*cos(5*u*TAU))),13,8,q,
    (p,u,v)=>{
      const f=1.33-.86*v+.087*cos(5*u*TAU)
      p.x*=f;p.z*=f
    })
  d.pin(root,petal)
  const start=top.clone().addScaledVector(up,-.121*k)
  for(let i=0;i<4;i++) leaf(d,start,root,dir+i*TAU/4,.11*k,.111*k,.035*k,.24,true,4)
  d.lamp(top,root,.15*k)
}

function clump(d:Garden,root:T.Vector3,k:number,style:number,hero:boolean,rng:RNG) {
  const seed=rng()*TAU
  blossom(d,root,k,style,hero,seed)
  const count=hero?6:3
  for(let i=0;i<count;i++) {
    const a=seed+i*TAU/count+.31*rng()
    const reach=k*(.31+.18*rng())
    const p=sunward(root,a,reach,0)
    const r=k*(.196+rng()*.155)
    const rise=.028*rng()
    shield(d,p,a+PI,r,rise,hero&&i<3)
    // The buoyant pads share a common root. Their tethers curve in the
    // current before turning upwards to meet the heart of each float.
    const crook=sunward(root,a+.31,.76*reach,-root.y*.62)
    p.y=.032+rise-.034*r
    d.stroke([root,crook,p],[.013*k,.004*k,.007*k],0x437b50,4,4,1,false)
    d.pin(p,stem)
  }
}

// A shell grows around a logarithmic spiral. The final turn pitches up
// toward the sun, the wall rolls back and a shaded recess closes the mouth.
function horn(d:Garden,p:T.Vector3,r:number,flip:number,seed:number) {
  const face=V(POOL.x-p.x,1.72,POOL.z-p.z).normalize()
  const right=V(face.z,0,-face.x).normalize().multiplyScalar(flip)
  const vertical=V().crossVectors(face,right).multiplyScalar(flip)
  const point=(t:number)=>{
    const a=t*11.41-12.32+.31*sin(seed)
    const radius=.037*Math.exp(2.85*t)
    return p.clone().addScaledVector(right,r*radius*cos(a))
      .addScaledVector(vertical,r*radius*sin(a)).addScaledVector(face,r*(.097*t+.33*pow(t,7)))
  }
  const rightAxis=V(),axis=V(),forward=V(),center=V()
  const n=r>.17?12:7, m=r>.17?45:27
  d.sheet(n,m,(u,v)=>{
    const row=Math.round(v*m), rim=m-3
    const t=min(1,row/rim)
    if(!u) {
      forward.copy(point(t+.002)).sub(point(t-.002)).normalize()
      rightAxis.crossVectors(forward,face).normalize()
      axis.crossVectors(rightAxis,forward)
      center.copy(point(t))
    }
    const a=TAU*u
    const flare=.225+.067*sin(8*a+.4*t)+.053*cos(4*a-.7*t)
    const rib=1+.055*sin(22*TAU*t)+.066*cos(a*6.1+t)
    const roll=row===rim+1?.88:row===rim+2?.45:row>rim+2?.006:1
    const size=r*roll*(.023+.372*Math.exp(2.73*(t-1)))*rib*(1+flare*smooth(.896,1,t))
    const inset=row===rim+1?.034:row===rim+2?-.26:row>rim+2?-.37:0
    return center.clone().addScaledVector(rightAxis,size*cos(a))
      .addScaledVector(axis,size*sin(a)).addScaledVector(forward,r*inset)
  },(u,v)=>{
    const row=Math.round(v*m), rim=m-3
    if(row>rim+1) return row===m?0x302743:0xab5263
    if(row>=rim)return 0xffe7b4
    const stripe=.5+.45*sin(TAU*(u*3-v*.47)+seed)
    const salt=col(0x285974).lerp(col(sin(seed)>.2?0x95955f:0x98678b),stripe)
    return salt.lerp(col(0xf6c388),.64*smooth(.28,1,v)+.12*stripe)
  })
  d.pin(p,shell,0)
}

function crag(stones:Draw,p:T.Vector3,r:number,h:number,seed:number) {
  const green=col(0x759344), moss=col(0x385b43)
  const shade=col(0x293b51),rim=col(0x956c6b)
  const n=r>.4?19:r>.19?13:8,m=r>.4?10:r>.19?7:4
  stones.sheet(n,m,(u,v)=>{
    const a=u*TAU
    const notch=.081*sin(seed+a*5+v*2.51)+.063*sin(3*a+seed-1.64*v)+.051*cos(a*7+v)
    const q=r*pow(max(0,sin(.236+v*(PI-.236))),.544)*(.9+.23*(1-v)+notch)
    const x=q*cos(a),z=q*sin(a)*.842
    return V(p.x+x+.127*r*v,p.y+h*(-.21+1.19*sin(v*PI*.5))+x*.11+z*.062+q*notch,p.z+z)
  },(u,v,q)=>{
    const vein=noise(q.x*7.27,q.z*7.27)
    const base=shade.clone().lerp(rim,v*.58+.13*sin(u*12+seed)+.13*vein)
    const crown=moss.clone().lerp(green,.48+.31*vein+.214*v)
    return base.lerp(crown,smooth(.41,.62,v+.14*vein)*smooth(.01,.14,q.y))
  },undefined,true)
}

function anemone(d:Garden,p:T.Vector3,r:number,seed:number,small=false) {
  const arms=small?5:9
  const tint=sin(seed)>.1?0xff776f:0xb270cb
  const light=cos(seed)>.4?0xffe09b:0xffbea0
  for(let j=0;j<arms;j++){
    const a=seed+j*2.4
    const k=r*(.61+.46*cos(4.27*j+seed)**2)
    const curve=.56+.34*sin(j*4+seed)
    const path=(t:number)=>sunward(p,a+.67*t,k*curve*(.16+.69*t-.19*sin(TAU*t)),
      k*(.94*t+.24*sin(t*PI*.68)),.13*k*sin(j+4*t))
    const bud=path(1), q=V(), b=V(), n=V()
    const facing=V(cos(a),0,sin(a))
    d.sheet(small?4:5,small?5:9,(u,v)=>{
      if(!u){
        const tangent=path(v+.007).sub(path(v-.007)).normalize()
        b.crossVectors(tangent,facing).normalize()
        n.crossVectors(b,tangent)
        q.copy(path(v))
      }
      const width=r*(.039+.081*(1-v)**2)
      return q.clone().addScaledVector(b,width*sin(u*TAU)).addScaledVector(n,width*cos(u*TAU))
    },(_u,v)=>col(0x353462).lerp(col(tint),smooth(.02,.84,v)))
    d.pin(p,polyp,1.3,p.y)
    d.egg(bud,[.057*r,.086*r,.057*r],light,small?5:6,small?3:4)
    d.pin(p,nectar,1.3,p.y)
  }
  if(!small)d.lamp(p.clone().addScaledVector(up,r),p,.24)
}

function bed(w:World,bounds:Boundaries,d:Garden,stones:Draw,rng:RNG) {
  const rocks:Disc[]=[]
  const free=(x:number,z:number,r:number)=>hypot(x-POOL.x,z-POOL.z)>2.467+r&&
    w.path(x,z)>1.05+r&&!bounds.swimBlock(x,z,r)&&
    !bounds.outside.some(o=>hypot(o.x-x,o.z-z)<o.r+r)
  const place=(x:number,z:number,r:number,top:number)=>{
    const y=w.ground(x,z)-.045
    if(!free(x,z,r)||top<y+.02)return
    const root=V(x,y,z)
    crag(stones,root,r,top-y,rng()*TAU)
    if(r>.149)rocks.push({x,z,r:r*.96})
    return V(x,top,z)
  }
  // Repeated crests and half-buried shells lead from the close flowers to
  // the fingers of the bay. The free water between them is a swimming lane.
  const ledges=[
    [-24.67,15.1,.48,.135,.201],[-25.27,14.76,.29,.057,.146],
    [-23.59,16.37,.29,.047,.147],[-19.36,15.62,.428,.191,.213],
    [-19.79,15.17,.263,.062,.134],[-18.63,14.41,.52,.153,.231],
    [-26.69,12.55,.71,.268,.226],[-27.24,12.04,.414,.165,.158],
    [-26.93,16.72,.52,.267,.238],[-25.14,17.64,.374,.156,.164],
    [-27.91,10.91,.568,.247,.166],[-18.9,11.79,.433,.105,.161],
    [-24.96,18.49,.32,.204,.183],
  ]
  for(const [x,z,r,y,h] of ledges) {
    const crest=place(x,z,r,y)
    if(!crest)continue
    const a=TAU*rng()
    const center=sunward(crest,a,r*.19,h*.29)
    horn(d,center,h,x<POOL.x?1:-1,a)
    // Small, calcified cups on the seaward face share the colour of the
    // spiral's lip, with a darker centre instead of an extra cap mesh.
    for(let j=0;j<(r>.37?5:2);j++) {
      const angle=a+1.52+.5*sin(j*2.4)
      const start=sunward(crest,angle,r*(.22+j*.07),-.019-.012*sin(j+.7))
      const size=r*(.033+.031*cos(j*1.41)**2)
      d.sheet(6,3,(u,v)=>sunward(start,u*TAU,size*(v===1?.041:1.24-.67*v),size*(v===1?.57:2.48*v)-.018),
        (_u,v)=>v===1?0x623e42:v>.41?0xffedc5:0xbba577)
      d.pin(start,shell,0)
    }
    for(let i=0;i<6;i++) {
      const theta=a+2.39*i,dist=r*(.75+.76*rng()),k=r*(.21+.36*rng())
      const u=x+dist*cos(theta),v=z+dist*sin(theta)
      const ground=w.ground(u,v)
      const rock=place(u,v,k,min(y-.02,ground+k*(1.16+.44*rng())))
      if(!rock)continue
      if(i===2||i===3) {
        const town=rock.clone().addScaledVector(up,-.023)
        anemone(d,town,min(.2,k),theta,true)
      }else if(i===1&&k>.12) horn(d,rock,k*.55,-1,a+2.1)
      else if(ground<0) {
        for(let j=0;j<5;j++)leaf(d,rock,rock,theta+2.4*j,k*.94,k*(.48+rng()*.71),.25*k,.57*sin(j),false,4)
      }
    }
  }
  // Register only solid, walkable outcrops. The lip of the shallow pool
  // and the footpath stay navigable even at the player's collision radius.
  for(const b of rocks) {
    if(w.ground(b.x,b.z)>-.19)bounds.rocks.push(b)
    else bounds.reefs.push(b)
  }
  // Fine stones break up the exposed sand without raising the walking plane.
  for(let i=0;i<530;i++) {
    const x=mix(-28.57,-18.13,rng()), z=mix(11.46,19.64,rng())
    if(inPool(x,z)||w.path(x,z)<.93||w.rock(x,z,.03))continue
    const y=w.ground(x,z)
    if(y<-.43||y>.27||noise(x*1.8,z*1.8)<-.11)continue
    const r=.013+.056*pow(rng(),2)
    const tone=rng()<.18?0x70828a:rng()<.34?0xffefbd:0xbe8c79
    stones.egg([x,y,z],[r,r*.386,r*(.42+.55*rng())],tone,6,3)
  }
}

// Glass minnows have a broad pearly brow, paired gliding fins and a split
// tail. One instanced surface carries every fish and each phase of its beat.
function minnows(parent:T.Group,clock:Clock) {
  const d=new Draw()
  const jade=col(0x08294b), gold=col(0xffb12b), orange=col(0xf23f19)
  d.sheet(11,12,(u,v)=>{
    const a=TAU*u
    const r=pow(max(0,sin(PI*pow(v,1.28))),.62)
    return V(.042*r*sin(a),.035*r*cos(a)+.003*sin(4*v),mix(-.087,.092,v))
  },(u,v)=>{
    const spine=cos(TAU*u),stripe=sin(v*PI*6)
    const base=orange.clone().lerp(gold,smooth(.25,.71,spine+stripe*.19))
    base.lerp(jade,smooth(.56,.86,stripe)*smooth(.01,.27,v))
    return base.lerp(col(0xffeed3),smooth(-.32,-.94,spine))
  },undefined,true)
  for(const s of [-1,1]){
    d.egg([s*.027,.015,.048],[.013,.013,.012],0x132743,7,5)
    d.egg([s*.031,.026,.051],[.005,.005,.005],0xffefcb,5,3)
    d.sheet(4,7,(u,v)=>{
      const span=sin(PI*v)
      return V(s*(.027+.056*v),-.009-.012*span+.017*v*u,.024-v*.082+(u-.5)*.052*span)
    },(u,v)=>jade.clone().lerp(gold,.21+.79*v).multiplyScalar(u===.5?1:.81))
    d.sheet(5,7,(u,v)=>{
      const wing=.028*v+.029*sin(v*2.9)
      return V(s*wing*(.23+u*.83),.022*s*v+.014*sin(v*5+u),-.07-v*(.047+.08*u))
    },(u,v)=>orange.clone().lerp(col(0xffef9b),v*.92+.05*cos(TAU*u*2)))
  }
  d.sheet(3,6,(u,v)=>V(.007*sin(3*v),.021+.029*u*sin(PI*v),.034-.089*v-.028*u),
    (u,v)=>orange.clone().lerp(gold,.89*u+.11*v))
  const g=d.geometry(), count=11
  const pigment:number[]=[]
  for(let i=0;i<count;i++)pigment.push(1.43*i,(i===2||i===5||i===8)?1:0)
  g.setAttribute('phase',new T.InstancedBufferAttribute(new Float32Array(pigment),2))
  const school=new T.InstancedMesh(g,new T.ShaderMaterial({
    uniforms:{clock,uHour:skyPhase},vertexColors:true,side:T.DoubleSide,
    vertexShader:`
      ${atmosphere}
      uniform float clock;
      attribute vec2 phase;
      varying vec3 tint;
      void main(){
        vec3 p=position;
        float sweep=sin(12.3*clock+phase.x+22.*p.z);
        p.x+=.034*smoothstep(.036,.184,-p.z)*sweep;
        p.y+=.013*smoothstep(.032,.077,abs(position.x))*sin(clock*9.1+phase.x);
        vec3 pearl=color.r*vec3(.21,.636,.842)+color.g*vec3(1.,.452,.12)+color.b*vec3(.04,.12,.51);
        vec3 hue=mix(color,pearl,phase.y);
        tint=mix(hue,hue*vec3(.38,.49,.71)+vec3(.012,.052,.094),nightAmount());
        tint*=.89+.15*max(normal.y,0.)+.075*sin(clock*6.+phase.x+p.z*47.);
        gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(p,1.);
      }`,
    fragmentShader:`
      varying vec3 tint;
      void main(){
        gl_FragColor=vec4(tint,1.);
        #include <colorspace_fragment>
      }`
  }),count)
  school.name='Glass minnows'
  school.instanceMatrix.setUsage(T.DynamicDrawUsage)
  school.boundingSphere=new T.Sphere(V(POOL.x,-.235,14.96),4.18)
  parent.add(school)
  const pose=new T.Object3D()
  const visits=new Float32Array(count)
  function schoolTick(t:number,dt:number,eye:T.Vector3) {
    for(let i=0;i<count;i++){
      const close=i<3, deep=i>7
      const phase=i*2.91
      const centerZ=close?16.98:deep?12.72:14.95
      const u=close?.62:deep?1.78:1.065
      const v=close?.84:deep?.59:.78
      const age=(close?.71:deep?.39:.54)*t
      const a=age+.084*sin(age*1.86+phase)+(close?i*.774:deep?(i-8)*.654:(i-3)*.611)
      const x=POOL.x+u*sin(a)+.058*sin(2.4*t+phase)
      const z=centerZ+v*cos(a)+.047*sin(t*1.72+phase)
      const dx=x-eye.x,dz=z-eye.z
      const startled=1-smooth(.25,2.03,hypot(dx,dz))
      const energy=visits[i]=mix(visits[i],startled,dt>0?1-Math.exp(-dt*6.3):1)
      const fleeX=.21*energy*clamp(dx,-1,1)
      const fleeZ=energy*(.37+.15*cos(phase))
      const y=close?-.092+.009*sin(2*t+phase):-.147+.036*sin(t*1.64+phase)-.05*energy
      pose.position.set(x+fleeX,y,z-fleeZ)
      const tangentX=u*cos(a)+.194*cos(2.4*t+phase)+fleeX
      const tangentZ=-v*sin(a)+.113*cos(t*1.72+phase)-fleeZ
      pose.rotation.set(.052*sin(phase+t),Math.atan2(tangentX,tangentZ),.17*sin(a+phase),'YXZ')
      pose.scale.setScalar((close?.69:deep?1.21:1.04)*(.97+.13*cos(phase)))
      pose.updateMatrix()
      school.setMatrixAt(i,pose.matrix)
    }
    school.instanceMatrix.needsUpdate=true
  }
  return schoolTick
}

export function nursery(w:World,bounds:Boundaries):Update {
  const root=at(w.root)
  root.name='Tidal nursery'
  const rng=random(31647)
  const d=new Garden(),stones=new Draw()
  bed(w,bounds,d,stones,rng)
  stones.build(root,'stone').name='Fluted basalt'
  // Plan the negative space first. The low pads drift either side of a
  // clear ribbon of visible sand and the skyline stays free for the ray.
  const flowers=[
    [-23.66,15.52,1.03,0,1],[-24.83,14.52,.65,1,0],[-23.53,14.32,.48,1,0],
    [-20.13,15.78,.95,1,1],[-20.68,14.91,.59,0,0],[-19.78,14.39,.54,1,0],
    [-20.55,16.56,.46,2,0],[-26.03,12.47,.68,1,0],[-26.84,11.63,.48,0,0],
    [-25.79,17.19,.76,0,0],[-26.28,16.81,.47,2,0],[-18.45,13.11,.72,0,0],
    [-18.91,12.71,.42,1,0],[-24.47,17.54,.39,2,0],[-25.45,10.44,.52,0,0],
  ]
  for(const [x,z,k,style,hero] of flowers) {
    const y=w.ground(x,z)
    if(y>-.017||inPool(x,z)||w.path(x,z)<.91||w.rock(x,z,.04))continue
    clump(d,V(x,y-.028,z),k,style,!!hero,rng)
  }
  for(const [x,z,k,style,a] of [
    [-24.43,15.03,.92,0,2.34],[-23.27,15.42,.68,1,.16],[-19.56,15.08,1.01,1,1.36],
    [-20.54,15.57,.58,1,2.31],[-26.35,12.07,.69,0,3.54],[-25.63,16.42,.57,2,1.23],
    [-18.71,13.59,.61,0,1.52],
  ]) {
    if(w.rock(x,z,.03)||inPool(x,z))continue
    closedBud(d,V(x,w.ground(x,z)-.039,z),k,style,a)
  }
  for(const [x,z,k] of [
    [-23.64,16.29,.306],[-23.28,16.27,.194],[-24.49,16.14,.352],
    [-19.75,16.05,.264],[-20.14,16.31,.241],[-20.65,16.17,.166],
    [-24.72,17.02,.207],[-26.05,17.83,.157],[-19.01,15.72,.224],
    [-25.73,14.08,.38],[-27.28,13.95,.216],[-27.61,11.12,.197],[-18.85,14.01,.247]
  ]){
    if(w.rock(x,z,.04)||inPool(x,z))continue
    const p=V(x,w.ground(x,z)-.024,z)
    anemone(d,p,k,rng()*TAU)
    for(let j=0;j<7;j++)leaf(d,p,p,j*2.4,k*.9,k*(.22+.58*rng()),k*.167,.38,true,4)
  }
  const clock={value:0}
  const uniforms={clock,visitor:{value:w.camera.position},uHour:skyPhase,light:{value:lightDirection}}
  const living=new T.Mesh(d.buds(),new T.ShaderMaterial({
    vertexColors:true,side:T.DoubleSide,uniforms,vertexShader:plantVertex,fragmentShader:plantFragment,
  }))
  living.name='Tide lilies'
  living.castShadow=true
  const near=living.geometry.index!
  const far=new T.BufferAttribute(new (near.array instanceof Uint16Array?Uint16Array:Uint32Array)(d.distant),1)
  const light=motes(d,uniforms)
  root.add(living,light)
  const fish=minnows(root,clock)
  let detailed=true
  return (t,dt,eye)=>{
    const distance=hypot(eye.x-POOL.x,eye.y,eye.z-POOL.z)
    root.visible=distance<49
    if(!root.visible)return
    const close=distance<(detailed?18:16)
    if(close!==detailed) {
      detailed=close
      living.geometry.setIndex(close?near:far)
      living.castShadow=light.visible=close
    }
    clock.value=t
    uniforms.visitor.value=eye
    fish(t,dt,eye)
  }
}
