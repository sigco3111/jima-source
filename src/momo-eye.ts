import * as T from 'three'
import {V} from './shape.ts'
import {clamp,TAU} from './math.ts'
import {atmosphere,skyPhase,lightDirection} from './atmosphere.ts'
import {airlight} from './airlight.ts'

type Cheek = (a:number,b:number,depth:number)=>T.Vector3
const {sin,cos,PI}=Math

// The inlaid glass and the little crescent when Momo blinks are the
// same disc. The middle sample keeps a closing lid against the brow.
const vertex = /* glsl */`
attribute vec3 shut;
attribute vec3 arc;
uniform float closeAmount;
uniform vec3 centre;
uniform float lensScale;
varying vec2 disc;
varying vec2 pane;
varying vec3 world;
void main(){
  float t=closeAmount;
  vec3 p=mix(position,shut,t)+arc*(4.*t*(1.-t));
  disc=uv;
  world=(modelMatrix*vec4(p,1.)).xyz;
  vec3 c=(modelViewMatrix*vec4(centre,1.)).xyz;
  vec3 cam=(viewMatrix*vec4(world,1.)).xyz;
  pane=(cam.xy-c.xy*(cam.z/min(-.12,c.z)))/(vec2(.355,.385)*lensScale);
  gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
}`

const fragment = atmosphere+airlight+/* glsl */`
uniform float closeAmount;
uniform vec2 gaze;
uniform vec2 glint;
uniform float returnLook;
uniform vec3 key;
varying vec2 disc;
varying vec2 pane;
varying vec3 world;

float glaze(float r,float d,float w){
  return 1.-smoothstep(r-w,r+w,d);
}
void main(){
  vec2 p=disc;
  float r=length(p);
  float aa=clamp(fwidth(r)*.59,.004,.08);
  float night=nightAmount(), amber=sunsetAmount();
  vec3 ink=mix(vec3(.033,.011,.023),vec3(.007,.005,.013),night);
  vec3 lid=ink*(1.+.36*p.y);
  // Iris sits behind the glass. The sky reflection crosses it in the
  // opposite direction and the inner rim stays fixed to the lid.
  vec2 eye=mix(p,pane,.32)-gaze;
  eye.y*=1.-.48*closeAmount;
  float rim=length(eye), lower=smoothstep(-.43,.69,-eye.y);
  float a=atan(eye.y,eye.x+.00001);
  float flare=sin(16.*a+1.2*sin(a*5.))*.5+.5;
  flare=flare*flare*(.68+.32*sin(32.*a+.3));
  float rimLight=glaze(.196,abs(rim-.705),aa+.043);
  vec3 sky=mix(vec3(.065,.216,.245),vec3(.049,.198,.346),night);
  vec3 honey=mix(vec3(.747,.286,.059),vec3(.196,.357,.394),night);
  vec3 edge=mix(sky,honey,smoothstep(.05,.59,-eye.y-.34*abs(eye.x)));
  vec3 iris=mix(vec3(.021,.012,.031),vec3(.014,.056,.089),lower);
  float rays=mix(.69,1.,flare*(1.-smoothstep(.02,.052,aa)));
  iris=mix(iris,edge,(.04+.57*lower*lower)*rimLight*rays);
  float crescent=glaze(.033,abs(rim-.762+.017*sin(4.*a)),aa)
                *smoothstep(.55,.75,-eye.y+.194*eye.x);
  iris+=honey*.34*crescent;
  // A round plum pupil, clear of the dark outer rim at the bottom.
  vec2 aperture=eye-vec2(-.003,.082);
  float pupil=length(aperture*vec2(.983,.925));
  vec3 deep=mix(vec3(.005,.004,.016),vec3(.022,.012,.033),smoothstep(.28,.83,-eye.y));
  iris=mix(iris,deep,glaze(.651+.026*night+.039*returnLook,pupil,aa+.008));

  // A dark horizon in the reflection of sky and water. Shapes are drawn
  // in lens space so lit facets cannot chatter with screen pixels.
  vec2 q=mix(p,pane,.78)-glint;
  float height=q.y+.165*q.x*q.x+.054*q.x;
  float surf=height-.044*sin(q.x*5.+1.16)-.018*cos(q.x*11.);
  vec3 bank=mix(vec3(.049,.095,.17),vec3(.193,.073,.026),amber);
  bank=mix(bank,vec3(.019,.047,.122),night);
  float top=smoothstep(.182-aa,.26+aa,surf);
  iris+=bank*top*(.32+.3*smoothstep(.2,.76,height));
  iris+=bank*.5*glaze(.014,abs(surf-.218),aa)*smoothstep(.21,.65,abs(p.x));
  float outer=glaze(.915-.047*p.y,r,aa+.004);
  float lowerLip=smoothstep(.36,.93,-p.y);
  vec3 socket=mix(ink*vec3(1.5,1.12,1.06),vec3(.286,.069,.039),lowerLip);
  socket=mix(socket,ink*.52,night*.63);
  vec3 colour=mix(socket,iris,outer);
  // Two different brush shapes. The companion fleck catches warmer
  // light off the sand than the bright reflection in the upper corner.
  vec2 h=q-vec2(-.292,.343);
  h.x+=.249*h.y;
  float d=length(h*vec2(.967,.954))+.006*sin(h.y*31.+.27);
  float shine=glaze(.206+.027*returnLook,d,aa);
  vec3 day=mix(vec3(1.21,1.146,.974),vec3(1.11,.875,.601),amber);
  day=mix(day,vec3(.635,.867,1.19),night*.86);
  colour+=day*glaze(.222,d,.087)*.122*outer;
  float satellite=glaze(.05,length(q-vec2(.007,.506)),aa);
  float foot=glaze(.076,length((q-vec2(.337,-.31))*vec2(.92,1.09)),aa);
  float seed=glaze(.033,length(q-vec2(.209,-.463)),aa);
  colour=mix(colour,day,max(shine,satellite*.93)*outer);
  colour=mix(colour,mix(vec3(1.08,.796,.364),vec3(.489,.911,.973),night),max(foot,seed*.87)*outer);
  // Warm wood on the side of the socket, visible in sharp profile.
  vec3 bevel=mix(vec3(.276,.062,.021),vec3(.594,.171,.043),smoothstep(.99,1.12,r));
  bevel=mix(bevel,vec3(.061,.041,.044),night*.92);
  colour=mix(colour,bevel,smoothstep(.981,1.059,r));
  colour=mix(colour,lid,smoothstep(.41,.811,closeAmount));
  float dist=distance(cameraPosition,world);
  colour=mix(colour,islandAir(colour,world,key),smoothstep(16.,33.,dist));
  gl_FragColor=vec4(colour,1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`

export function eyeRig(head:T.Group,sign:number,cheek:Cheek,name='Momo',lensScale=1){
  const a=.351*sign,b=.363
  const base=cheek(a,b,0)
  const bulge=cheek(a,b,1).sub(base).lerp(V(0,.015,1),.542).normalize()
  const centre=base.clone().addScaledVector(bulge,.062)
  const right=V(0,1,0).cross(bulge).normalize()
  const up=bulge.clone().cross(right)
  const spoke=lensScale<.25?32:72,levels=lensScale<.25?7:17
  const pos:number[]=[],arc:number[]=[],shut:number[]=[],uv:number[]=[],faces:number[]=[]
  function add(x:number,y:number,z:number,back=0){
    const u=a+.107*x
    const crease=.019+.055*(1.-x*x)
    const high=b+.151*y-.004*sign*x
    const low=b+crease-.042+.012*y
    const anchor=cheek(u,high,0)
    const p0=centre.clone().addScaledVector(right,x*.355).addScaledVector(up,y*.391).addScaledVector(bulge,.165*z)
    const depth=p0.clone().sub(anchor).dot(bulge)-.008
    const extra=(Math.sqrt(depth*depth+.0005)-depth)*.5
    // The last three rings roll back underneath the skin, even halfway
    // through a blink. The join is hidden from low and side views.
    p0.addScaledVector(bulge,extra).lerp(cheek(u,high,-.012),back)
    const p1=cheek(a+.092*x,low,.009+.013*z-.021*back)
    const mid=cheek(a+.0995*x,(high+low)*.5,0).addScaledVector(anchor,-.5).addScaledVector(cheek(a+.092*x,low,0),-.5)
    pos.push(p0.x,p0.y,p0.z)
    shut.push(p1.x,p1.y,p1.z)
    arc.push(mid.x,mid.y,mid.z)
    uv.push(x*(1.+.13*back),y*(1.+.13*back))
  }
  add(0,0,1)
  for(let j=1;j<=levels+3;j++){
    const t=PI*.5*Math.min(1,j/levels), radius=sin(t)
    for(let i=0;i<spoke;i++){
      const angle=i/spoke*TAU
      add(radius*cos(angle),radius*sin(angle),cos(t),clamp((j-levels)/3))
      const p=(j-1)*spoke+1+i,q=(j-1)*spoke+1+(i+1)%spoke
      if(j===1)faces.push(0,p,q)
      else faces.push(p-spoke,p,q,q,q-spoke,p-spoke)
    }
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  geo.setAttribute('shut',new T.Float32BufferAttribute(shut,3))
  geo.setAttribute('arc',new T.Float32BufferAttribute(arc,3))
  geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  geo.setIndex(faces)
  const gaze=new T.Vector2(),glint=new T.Vector2()
  const closeAmount={value:0},returnLook={value:0}
  const glass=new T.ShaderMaterial({
    name:name+' • tide glass',
    uniforms:{gaze:{value:gaze},glint:{value:glint},centre:{value:centre},lensScale:{value:lensScale},closeAmount,returnLook,uHour:skyPhase,key:{value:lightDirection}},
    vertexShader:vertex,fragmentShader:fragment
  })
  const lens=new T.Mesh(geo,glass)
  lens.name=name+(sign>0?' • left eye':' • right eye')
  head.add(lens)
  const view=V()
  return (target:T.Vector3,blink:number,dt:number,joy:number)=>{
    view.copy(target).sub(base).normalize()
    const x=clamp(view.dot(right),-.82,.82)
    const y=clamp(view.dot(up),-.82,.82)
    const follow=dt>0?1-Math.exp(-dt*(14+15*blink)):1
    gaze.x+=(.225*x-gaze.x)*follow
    gaze.y+=(.17*y-gaze.y)*follow
    glint.set(.151*x,.102*y)
    closeAmount.value=blink
    returnLook.value=joy
  }
}
