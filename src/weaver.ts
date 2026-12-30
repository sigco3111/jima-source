import * as T from 'three'
import {at,col,Draw,tint,V,type Hue} from './shape.ts'
import {mix,smooth,TAU,random} from './math.ts'
import {airlight} from './airlight.ts'
import {atmosphere,lightDirection,skyPhase} from './atmosphere.ts'
import {silkSurface,vane} from './silk-wing.ts'

const {sin,cos,PI}=Math
const ink=0x442538,ochre=0xa7532b,flax=0xf9b956,cream=0xffebbc,pearl=0xfff7e4
const add=(p:T.Vector3,x:number,y:number,z:number)=>p.clone().add(V(x,y,z))
const tilt=(x:number,y:number,z:number)=>new T.Quaternion().setFromEuler(new T.Euler(x,y,z,'YXZ'))
const grad=(a:Hue,b:Hue,t:number)=>col(a).lerp(col(b),t)


// A second set of pigments for the animal itself. Keep brush marks in the
// fibre's own parameter space, narrowing to its tip. At a distance only
// the broad tone remains. Varying the specular arc brings the amber
// compound eyes to life without eyelids or a painted pupil tracking us.
const Coat={Down:1,Amber:2,Gold:3,Silk:4,Light:5,Thread:6} as const
type Coat=typeof Coat[keyof typeof Coat]
function tag(d:Draw,first:number,kind:Coat){
  // Each four-unit page of U selects a different brush. All of
  // the affected surfaces own their UV seams.
  for(let i=first;i<d.count;i++)d.uv[2*i]+=kind*4
}
function velour(wind:T.Vector3){
  return new T.ShaderMaterial({
    name:'Spindle moth · lamellar down',side:T.DoubleSide,vertexColors:true,
    uniforms:{uSun:{value:lightDirection},uHour:skyPhase,wind:{value:wind}},
    vertexShader:`
      uniform vec3 wind;
      varying vec3 P,N,dye;
      varying vec2 grain;
      varying float coat;
      void main(){
        coat=floor(uv.x*.25);
        grain=uv-vec2(4.*coat,0.);
        dye=color;
        N=mat3(modelMatrix)*normal;
        vec3 p=position;
        if(coat>5.5){
          // The loose span lifts first. The banked turns take the pull
          // later. Both the spinneret and the last turn remain pinned.
          float gain=wind.y*sin(3.141593*grain.x);
          float wave=sin(wind.x-13.*grain.x);
          p.x+=.043*wave*gain;
          p.y+=gain*(.049+.034*wave);
          p.z+=.018*cos(wind.x+grain.x*18.)*gain;
        }
        P=(modelMatrix*vec4(p,1.)).xyz;
        gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);
      }`,
    fragmentShader:`
      ${atmosphere}
      ${airlight}
      uniform vec3 uSun;
      varying vec3 P,N,dye;
      varying vec2 grain;
      varying float coat;
      void main(){
        vec3 eye=normalize(cameraPosition-P);
        vec3 n=normalize(N);
        if(dot(n,eye)<0.)n=-n;
        float light=dot(n,uSun),rim=1.-max(0.,dot(eye,n));
        float glint=max(0.,dot(normalize(uSun+eye),n));
        float bright=smoothstep(-.31,.47,light);
        float shadow=.658+.212*bright+.189*smoothstep(.32,.62,light);
        float u=grain.x,v=grain.y;
        float fade=1.-smoothstep(.011,.051,fwidth(u));
        float line=39.*u+v+1.6*sin(5.*v+u);
        float hair=.59*sin(line)+.25*cos(line*2.+v)+.16*sin(line*3.62-v);
        float blue=nightAmount(),warm=sunsetAmount();
        vec3 col=dye;
        vec3 gleam=vec3(.98,.51,.147);
        float gold=0.;
        if(coat>.5&&coat<1.5){
          float edge=smoothstep(.015,.257,min(u,1.-u));
          float strand=hair*fade;
          col*=vec3(1.,.92,.819)*(.728+.238*edge+.139*strand+.062*sin(13.*u-v));
          col+=vec3(.19,.147,.121)*max(0.,strand)*smoothstep(.12,.67,v);
          col+=vec3(.069,.044,.019)*bright;
          gold=.12+.23*rim;
        }else if(coat>1.5&&coat<2.5){
          float sheen=pow(glint,45.)+.56*pow(glint,178.);
          col+=vec3(.69,.57,.33)*sheen+gleam*rim*rim*.293;
          gold=.12*rim+.24*sheen;
        }else if(coat>2.5&&coat<4.5){
          float yarn=step(3.5,coat);
          float twist=13.*cos(6.283*u+v*7.);
          float pattern=twist+177.*v;
          float luster=1.-smoothstep(.92,3.8,fwidth(pattern));
          float thread=luster*(.18+.32*cos(pattern)+.119*sin(pattern*2.45));
          col*=1.+thread*yarn;
          col+=vec3(.59,.386,.131)*(pow(glint,9.)*.49+.13*rim+.054);
          gold=.19+.23*rim;
        }else if(coat>4.5){gold=.91;}
        col*=mix(vec3(1.,.862,.823),vec3(1.024,1.,1.),bright)*shadow;
        col+=vec3(.14,.084,.031)*rim*rim;
        col*=mix(vec3(1.),vec3(1.119,.707,.554),warm);
        col=mix(col,col*vec3(.124,.242,.451)+gold*gleam*.517,blue);
        gl_FragColor=vec4(islandAir(col,P,uSun),1.);
        #include <colorspace_fragment>
      }`
  })
}

// A single curved fibre bundle, with a dark root, pale shoulder and a
// directional ridge for the light to follow. The tips wrap back in depth.
function plume(d:Draw,p:T.Vector3,b:T.Vector3,q:T.Vector3,w:number,base:Hue,tip:Hue,
  far:boolean,N=V(0,0,1)){
  const first=d.count
  const axis=q.clone().sub(p).normalize()
  const side=V().crossVectors(axis,N).normalize()
  const normal=V().crossVectors(side,axis).normalize()
  d.sheet(far?3:7,far?4:8,(u,v)=>{
    const x=u*2-1,s=Math.sin(PI*v**.761)**.71
    return p.clone().multiplyScalar((1-v)**2)
      .addScaledVector(b,2*v*(1-v)).addScaledVector(q,v*v)
      .addScaledVector(side,x*w*s)
      .addScaledVector(normal,w*s*(.478-.369*x*x-.055*Math.abs(x)))
  },(u,v)=>{
    const stripe=.794+.183*sin(u*PI)+.127*cos(12*u+v*1.22)
    return tint(grad(base,tip,smooth(.04,.72,v)),stripe)
  })
  tag(d,first,Coat.Down)
}

function thorax(far:boolean){
  const fur=new Draw(),seed=random(7223)
  fur.egg([0,2.395,-.028],[.69,.698,.657],(u,v)=>grad(0x6d3932,0xffdf9a,.54*v+.11*sin(u*49)),
    far?14:26,far?8:18)
  // The great collar turns over the roots of the wings and wraps around
  // the pronotum. Two offset courses break up its upper and lower margin.
  for(let j=0;j<3;j++){
    const n=far?8:14
    for(let i=0;i<n;i++){
      const a=TAU*(i+.47*j)/n,dx=sin(a),dz=cos(a)
      const lower=1-Math.abs(dx)
      const h=2.973-.161*j+.029*seed()
      const l=.958-.049*j-.21*lower+.089*seed(),s=dx>=0?1:-1
      const c=V(.102*dx,h,.118*dz)
      const b=V(.648*dx+.077*s,h-.039+.083*seed(),.619*dz+.039)
      const p=V(dx*l,h-.364-.123*lower-.079*seed(),dz*(l-.041)+.051)
      plume(fur,c,b,p,.194-.0195*j,j===2?0x9c5b36:0xd39b64,j===0?pearl:cream,far,
        V(dx,.79,dz).normalize())
    }
  }
  // Comb the visible fringe down and out in long, pointed locks, keeping
  // the central throat exposed. Each secondary wisp tapers separately.
  for(const s of [-1,1])for(let j=0;j<3;j++){
    const layers=far?4:7
    for(let i=0;i<layers;i++){
      const v=i/(layers-1),x=.126-.043*j
      const p=V(s*x,2.947-.069*j-.43*v,.321+.071*j+.069*v)
      const b=V(s*(.585-.193*v-.092*j),3.102-.132*j-.718*v,.534+.101*j-.043*v)
      const t=V(s*(1.057-.522*v-.172*j+.052*sin(10*v+j)),2.692-.12*j-.403*v+.079*sin(v*6+j),.267+.128*j+.166*v)
      plume(fur,p,b,t,(.106+.037*sin(v*PI))*(1-.185*j),0xb87444,j===0?0xffe2a9:pearl,far)
      if(!far){
        // Smaller locks share the parent root and its sweep.
        const f=add(t,s*(.032+.087*seed()),.114*seed(),.031)
        plume(fur,p,add(b,.058*s,-.019,.051),f,.039,0xb97845,cream,true)
      }
    }
  }
  for(const s of [-1,1])for(let j=0;j<3;j++){
    const x=.175-.058*j
    plume(fur,V(.041*s,2.808,.617),V(.158*s,2.594,.921),V(s*x,2.419-.062*j,.789),.095-.014*j,
      0xb5743d,pearl,far)
  }
  // A generous under-ruff cushions the neck joint, even at full turn.
  fur.egg([0,2.696,.513],[.351,.279,.209],(u,v)=>grad(0xa36745,cream,v),far?12:22,far?7:13)
  for(const s of [-1,1])for(let i=0;i<(far?3:6);i++){
    const v=i/(far?2:5)
    const root=V(s*.135,2.939-.291*v,.541)
    const bow=V(s*(.439-.143*v),3.013-.448*v,.851+.072*v)
    const end=V(s*(.715-.538*v),2.735-.283*v,.621+.173*v)
    plume(fur,root,bow,end,.089-.029*v,0xd39662,pearl,far)
    if(!far)plume(fur,root,add(bow,s*.112,.048,-.033),add(end,s*.116,.011,-.102),.056,0xcb8353,cream,true)
  }
  return fur
}

function visage(far:boolean){
  const d=new Draw()
  d.egg([0,0,.015],[.241,.218,.234],(u,v)=>grad(0xb47643,cream,smooth(.07,.91,v)),
    far?15:33,far?10:18,undefined,(p,u,v)=>{p.x*=.423+.621*smooth(.023,.587,v);p.z+=.037*(1-v)})
  for(const s of [-1,1]){
    const rot=tilt(.05,s*.529,-s*.254)
    const eye=V(s*.132,-.007,.203)
    const first=d.count
    d.egg(add(eye,-.006*s,0,-.026),[.086,.113,.057],0x814029,far?10:24,far?6:14,rot)
    d.egg(eye,[.065,.095,.051],(u,v)=>grad(0xf4a536,0x46202c,smooth(.06,.645,v)),
      far?11:21,far?7:13,rot)
    d.egg(add(eye,s*.012,.011,.023),[.048,.074,.041],(u,v)=>grad(0x613029,0x14162a,smooth(.01,.39,v)),
      far?9:18,far?6:11,rot)
    tag(d,first,Coat.Amber)
    const glint=d.count
    d.egg(add(eye,s*.019,.044,.056),[.013,.018,.008],0xfffae1,8,5,rot)
    if(!far)d.egg(add(eye,s*.032,.022,.061),[.005,.007,.005],0xffdfa3,6,4)
    tag(d,glint,Coat.Light)
    // Short labial palps. The paired silk combs below them remain free
    // to work independently of this head when a hank is passed forward.
    d.stroke([V(s*.032,-.106,.173),V(s*.033,-.161,.219),
      V(s*.006,-.183,.202)],[.021,.012,.002],0x6c3426,7,7)
    for(let j=0;j<6;j++){
      const u=j/5
      plume(d,V(s*.041,.148-.195*u,.116),V(s*.216,.269-.264*u,.216),
        V(s*(.398-.122*u),.162-.267*u,.093),.077-.031*u,0xd59859,pearl,far)
    }
    // Sweep the crown over the frons in a V. The edges remain attached
    // above the eye rather than cutting through the front of the lens.
    for(let j=0;j<4;j++){
      const u=j/3
      const a=V(s*(.09+.048*u),.126+.013*u,.09)
      const b=V(s*(.058+.063*u),.165+.043*u,.283-.037*u)
      const q=V(s*(.004+.045*u),.039+.093*u,.261-.042*u)
      plume(d,a,b,q,.053-.016*u,0xe5a44e,pearl,far)
    }
    plume(d,V(s*.062,.138,.159),V(s*.031,.063,.329),V(s*.018,-.165,.239),.051,0xebbd7b,cream,far)
  }
  plume(d,V(0,.154,.14),V(0,.068,.337),V(0,-.16,.236),.042,0xecbd7a,0xffe6aa,far)
  return d
}

function comb(side:number,far:boolean){
  const d=new Draw()
  const path=[V(),V(side*.185,.211,.061),V(side*.613,.462,.077),
    V(side*.978,.563,.091),V(side*1.202,.506,.116),V(side*1.277,.369,.137)]
  const spine=new T.CatmullRomCurve3(path)
  d.stroke(path,[.022,.016,.012,.009,.001],(u,v)=>grad(0x8d4228,0xffbe54,.46+.41*sin(TAU*u)+.11*v),
    far?5:8,far?17:36)
  const n=far?12:21
  for(let j=0;j<n;j++){
    const a=j/(n-1),v=.106+.652*a,w=.071+.194*sin(PI*a**.83)
    for(const i of [-1,1]){
      if(i===1&&a>.88)continue
      const start=spine.getPoint(v+.011*i)
      const sweep=i>0?-.069:.098
      const b=add(start,side*.031,1.01*w*i,.012*i)
      const q=add(start,side*(sweep*(.6+.8*a)+.076),w*i*.863-.043*a,.032*i+.008*cos(11*a))
      if(i<0){b.x+=side*.168;b.y+=.115;q.y-=.069}
      else {b.x+=side*.016;b.y-=.093;q.x-=side*.042}
      // Recurved, flattened teeth. Their narrow feet flow along the stem.
      const pts=Array.from({length:5},(_,k)=>{
        const t=k/4
        return start.clone().multiplyScalar((1-t)**2).addScaledVector(b,2*(1-t)*t).addScaledVector(q,t*t)
      })
      d.stroke(pts,t=>(.007+.0086*sin(PI*t))*(1-.89*t*t*t),
        (u,t)=>grad(0x974822,0xffc152,.497+.39*sin(u*TAU)+.084*t),far?3:5,far?4:10)
    }
  }
  tag(d,0,Coat.Gold)
  return d
}

// The cradle has the same paraboloidal surface as the wicker in the loom.
const onCradle=(x:number,z:number,lift:number)=>V(x,.191-.112*((x/1.68)**2+(z/1.787)**2)+lift,z)
function saddle(far:boolean){
  const d=new Draw()
  // A tapering abdomen held obliquely between the back legs. Each fan of
  // nacre plates has a harder leading edge above the fine winding.
  const at=(a:number,v:number,r:number)=>V(r*sin(a),2.395-1.969*v,.235-.775*v+r*cos(a))
  const roll=(v:number)=>.491+.054*cos(10.67*(v-.24))+.014*sin(34*v)
  d.sheet(far?19:52,far?13:49,(u,v)=>{
    const t=mix(.18,.77,v)
    return at(u*TAU,t,roll(t))
  },(u,v)=>tint(grad(0xb45d2c,0xffcb69,.22+.63*sin(v*PI)),.96+.112*cos(v*121+u*18)))
  tag(d,0,Coat.Silk)
  const gold=d.count
  const strands=far?3:21
  for(let i=0;i<strands;i++){
    const n=far?14:39
    const points=Array.from({length:n+1},(_,j)=>{
      const a=TAU*j/n,v=.241+.428*i/(strands-1)+.042*cos(a*2+i*1.63)
      return at(a,v,roll(v)+.009)
    })
    d.stroke(points,i%4?.011:.015,(u,v)=>grad(0xe6923f,0xffeb95,.57+.374*sin(TAU*(u+v))),far?3:5,n,1,false)
  }
  tag(d,gold,Coat.Gold)
  for(const side of [-1,1]){
    const plate=(u:number,v:number)=>{
      const f=TAU*u*14,rib=Math.pow(.5+.5*cos(f),.51)
      const r=mix(side<0?.312:.087,.614,v)+.069*sin(PI*v)+.062*rib*v
      const t=(side<0?.025:.978)-side*(.206*v+.027*v*rib)
      return at(u*TAU,t,r)
    }
    d.sheet(far?28:84,far?5:9,plate,(u,v)=>{
      const l=.5+.5*cos(TAU*u*14)
      const gold=grad(0xbb6034,0xffde7b,l)
      const feldspar=grad(0xce7c53,pearl,.29+.61*l)
      return gold.lerp(feldspar,smooth(.28,.74,v)*(1-smooth(.84,1,v)))
    })
    for(const t of [.55,1]){
      const n=far?28:84
      d.stroke(Array.from({length:n+1},(_,i)=>plate(i/n,t)),t===1?.018:.013,
        (u,v)=>grad(ochre,flax,.56+.37*sin(TAU*u)),far?4:6,n,1,false)
    }
  }
  const tip=at(0,1,0)
  d.stroke([at(0,.899,0),at(0,.981,0),tip],[.165,.076,.028],(u,v)=>grad(ochre,flax,.52+.43*cos(44*u)),16,7)
  // The unfinished end descends from the spinneret, curling across the
  // inside of the basket rather than being printed on the lower plate.
  const thread=[tip,V(.038,.327,-.539),onCradle(.41,-.431,.021),onCradle(.636,-.63,.017),
    onCradle(.423,-.821,.017),onCradle(-.331,-.634,.021),onCradle(-.567,-.079,.016),
    onCradle(.093,.373,.019),onCradle(.346,.723,.023),onCradle(.101,1.011,.017),
    onCradle(-.301,.921,.023),onCradle(-.192,.713,.015)]
  const spool=d.count
  d.stroke(thread,.013,(u,v)=>grad(0xcc6222,0xffdb67,.41+.49*u),far?4:6,far?27:71,1,false)
  const last=d.uv[d.uv.length-2]
  for(let j=spool;j<d.count;j++)d.uv[j*2]/=last
  tag(d,spool,Coat.Thread)

  for(const s of [-1,1])for(let i=0;i<3;i++){
    // Leave a channel between the rear and middle coxae for the lower
    // vane, including the down projecting from the knees at full stroke.
    const h=V((i===0?.299:.413)*s,2.087+.075*i,[-.475,.092,.416][i])
    const knee=V(s*(.918+.125*i),1.431+.013*i,[-1.118,-.084,.64][i])
    const heel=V(s*(1.047+.092*i),.281,-1.005+.814*i)
    const toe=onCradle(heel.x-s*.152,heel.z+.234,.019)
    const elbow=add(knee,.118*s,-.613,-.029)
    const side=far?6:10
    const femur=[h,add(h,.306*s,-.196,[-.479,-.102,.029][i]),knee]
    const axis=new T.CatmullRomCurve3(femur)
    d.stroke(femur,
      [.113,.116,.095,.065],(u,v)=>grad(0x8f4b37,cream,.28+.36*v+.19*sin(u*TAU)),side,far?4:10)
    d.stroke([knee,elbow,heel],[.060,.066,.039,.028,.034],
      (u,v)=>grad(0x80412d,flax,.36+.29*sin(6*u)+.19*cos(19*v)),side,far?5:10)
    d.stroke([heel,add(heel,-.031*s,-.086,.085),toe,add(toe,-.025*s,.011,.084)],[.039,.044,.019,.006],
      (u,v)=>grad(ink,ochre,smooth(.011,.92,v)),side,far?4:8)
    d.egg(toe,[.035,.021,.062],ink,side,5)
    d.egg(knee,[.077,.086,.079],0xc27b3d,side,6)
    for(let j=0;j<(far?2:5);j++){
      const f=.12+j*.143,p=axis.getPoint(f),out=V(.65*s,.18,i===0?-.21:.73).normalize()
      const b=axis.getPoint(f+.144).addScaledVector(out,.203)
      const q=axis.getPoint(f+.274).addScaledVector(out,.122)
      q.y-=.067
      plume(d,p,b,q,.092-.029*f,0xa25a39,cream,far,out)
    }
    const start=d.count
    const shell=side===10?11:6
    d.egg(heel,[.047,.067,.053],(u,v)=>grad(0xb64f27,0xffc060,.61+.35*sin(3*TAU*v)),shell,6)
    d.egg(add(knee,.019*s,.027,.021),[.076,.08,.069],
      (u,v)=>grad(0x913e25,flax,.47+.369*cos(3*TAU*v)),shell,6)
    tag(d,start,Coat.Gold)
    if(i===2){
      // Articulating sockets for the working palps in orchards.ts.
      const anchor=V(s*.586,1.218,.431)
      d.stroke([V(s*.389,2.054,.416),V(s*.647,1.692,.431),anchor],[.106,.079,.049],
        (u,v)=>grad(0xaa582f,cream,.58+.34*cos(u*TAU)),side,8)
      d.egg(anchor,[.073,.081,.078],0xaa5b37,12,6)
    }
  }
  return d
}

export function weaver(heart:T.Group,wingRoot=heart){
  const draw=V(),silk=velour(draw)
  const levels:{mesh:T.Mesh,near:T.BufferGeometry,far:T.BufferGeometry}[]=[]
  const attach=(root:T.Group,name:string,make:(far:boolean)=>Draw,m?:T.Material,cast=true)=>{
    const mesh=make(false).build(root,m??silk,cast)
    mesh.name=name
    levels.push({mesh,near:mesh.geometry,far:make(true).geometry()})
    return mesh
  }
  attach(heart,'Spindle moth · cradle feet',saddle)
  const breast=attach(heart,'Spindle moth · mantle',thorax)
  const head=at(heart,[0,2.834,.758])
  head.name='Moth face'
  attach(head,'Spindle moth · frons',visage)
  const {stroke,mat}=silkSurface()
  const pair=[-1,1].map(s=>{
    const feather=at(head,[s*.091,.121,.147])
    attach(feather,'Silk antenna',far=>comb(s,far),undefined,false)
    const hinge=at(wingRoot,[s*.355,2.76,-.129])
    const name=s<0?'Spindle moth · west vane':'Spindle moth · east vane'
    attach(hinge,name,far=>vane(s,far?1:0),mat)
    return {s,hinge,feather}
  })
  let wide=false
  return (t:number,cue:number,pulse:number,focus:number,yaw:number,quiet:boolean,distance:number)=>{
    if(wide?distance<14:distance>16){
      wide=!wide
      for(const {mesh,near,far} of levels)mesh.geometry=wide?far:near
    }
    const slow=quiet?0:sin(t*1.62+.17*cos(t*1.27))
    const breath=.019*slow+.012*pulse
    // Follow an approaching visitor, then check the reel; only antennae
    // keep sampling the wind while the bundle passes across the basket.
    const glance=quiet?0:smooth(.677,.999,cos(t*.846))*(1-focus)*(1-cue)
    draw.set(t*5.86,quiet?0:cue,0)
    breast.position.y=breath
    head.position.y=2.834+breath-.054*cue
    head.rotation.set(.125+.038*slow+.204*cue+.104*focus+.125*glance,.326*yaw+.136*glance,.028*slow+.048*focus)
    stroke.set(quiet?0:t*1.79,quiet?0:.58+cue,.5+.24*pulse+.23*slow)
    for(const {s,hinge,feather} of pair){
      const sniff=quiet?0:sin(3.61*t+s*1.38+.72*cos(2.17*t))+.63*glance*sin(13.4*t+s)
      feather.rotation.set(.09+.054*sniff-.17*cue,s*(.066+.091*sniff+.117*focus),
        s*(.048*sniff+.074*cue-.049*slow))
      hinge.rotation.set(-.016,s*(.237+.048*slow-.11*cue-.124*pulse-.049*focus),
        s*(.075+.018*slow+.073*cue+.071*pulse),'YXZ')
    }
  }
}
