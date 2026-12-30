import * as T from 'three'
import {POOL} from './map.ts'
import {clamp} from './math.ts'
import {returnEye} from './return-site.ts'
import type {World} from './world.ts'

// Follow the line from the beach to the pool. The eye is part of the
// weather far out to sea. A step on the shore changes its apparent
// elevation, as does the sea's reflected camera.
const heading=new T.Vector3(returnEye.x-POOL.x,0,returnEye.z-POOL.z).normalize()
const centre=heading.clone().multiplyScalar(106).add(new T.Vector3(POOL.x,30.3,POOL.z))

const vertex=`
varying vec3 vRay;
void main(){
  vRay=position;
  vec4 clip=projectionMatrix*vec4(mat3(viewMatrix)*position,1.);
  gl_Position=clip.xyww;
}`

const fragment=`
varying vec3 vRay;
uniform float uClock,uGather,uLeave,uStill;
uniform vec3 uCentre;
#ifdef PAINTED
uniform sampler2D uSky,uBrush;
#endif
float seed(vec2 p){
  vec3 f=fract(p.xyx*vec3(.1031,.0932,.1173));
  f+=dot(f,f.yzx+33.33);
  return fract((f.x+f.y)*f.z);
}
float wash(vec2 p){
  vec2 g=floor(p),q=fract(p);
  q=q*q*(3.-2.*q);
  return mix(mix(seed(g),seed(g+vec2(1.,0.)),q.x),
             mix(seed(g+vec2(0.,1.)),seed(g+1.),q.x),q.y);
}
mat2 spin(float a){
  float c=cos(a),s=sin(a);
  return mat2(c,s,-s,c);
}
float billows(vec2 p){
  mat2 m=mat2(1.56,1.31,-1.31,1.56);
  float d=.51*wash(p);
  p=m*p+5.13; d+=.268*wash(p);
  p=m*p-9.84; d+=.131*wash(p);
  #ifndef LIGHT
    p=m*p+4.62; d+=.061*wash(p)+.03*wash(m*p);
  #else
    d+=.0455;
  #endif
  return d-.5;
}
// Use the island's painted cloud plate as a relief map. Where two
// clouds meet, keep the ragged strokes around their silver linings.
float relief(vec2 at) {
  #ifdef PAINTED
    return texture2D(uSky,at).r;
  #else
    return clamp(.31+.9*billows(at*14.)-.5*at.y,0.,1.);
  #endif
}
float pigment(vec2 p){
  #ifdef PAINTED
    return texture2D(uBrush,p).g-.752;
  #else
    return 0.;
  #endif
}
float fracture(float k){
  float i=floor(k);
  return mix(seed(vec2(i,-13.)),seed(vec2(i+1.,-13.)),fract(k))-.5;
}
// A branch inherits the kink at its root. Both paths narrow toward
// the horizon. Filter against their angular width in each camera.
float fractureLine(float where,float drift){
  return .024*fracture(7.6*where+drift)+.009*fracture(23.6*where+1.2*drift)
    +.006*fracture(49.*where+.6*drift)+.0019*fracture(119.*where);
}
float trace(float gap,float aa,float radius){
  return .79*min(radius/aa,1.)*(1.-smoothstep(0.,radius+aa,abs(gap)))+
    .125*exp(-abs(gap)*264.)+.028*exp(-abs(gap)*63.);
}
vec3 fork(vec2 p,float aa,float t){
  if(abs(p.x)>.24||p.y<-.03||p.y>1.)return vec3(0.);
  float drift=2.12+.17*sin(.73*t);
  float u=p.y;
  float spine=fractureLine(u,drift)*smoothstep(0.,.087,u)-u*(.047+.017*cos(.89*t))+
     .011*(sin(u*14.+t*.62)-sin(t*.62));
  float glow=trace(p.x-spine,aa,.00143-.00103*u);
  float reach=u-.373;
  if(reach>0.){
    float branch=spine+.209*reach+.005*sin(reach*13.);
    branch+=(fractureLine(u,9.-drift)-fractureLine(.373,9.-drift))*.654;
    glow+=trace(p.x-branch,aa,.00065-.0006*reach)*.615;
  }
  #ifndef LIGHT
  float limb=u-.184;
  if(limb>0.&&limb<.28){
    float twig=spine-limb*.247+.003*sin(58.*limb)+.013*fracture(limb*51.)*smoothstep(0.,.08,limb);
    glow+=trace(p.x-twig,aa,.00047)*(.54-1.91*limb);
  }
  #endif
  vec3 tint=mix(vec3(.876,.495,.976),vec3(1.26,.907,.415),.5+.5*cos(11.*u-.7*t));
  float pulse=.662+.326*sin(1.07*t+.65-u*1.1);
  return tint*glow*pulse*smoothstep(-.03,.06,u)*(1.-smoothstep(.95,1.,u));
}
void main(){
  vec3 d=normalize(vRay);
  vec3 f=normalize(uCentre-cameraPosition);
  vec3 side=normalize(vec3(-f.z,0.,f.x));
  vec3 up=cross(side,f);
  float face=dot(f,d),x=dot(side,d),y=dot(up,d);
  float t=uClock;
  float h=max(0.,d.y);
  float waking=smoothstep(.08,.98,uGather);
  float pull=smoothstep(.03,.94,uLeave);
  float drift=1.-uStill;

  // A strip of clear horizon survives under the low bank, warm where
  // the western sun is trapped, blue on the far side of the island.
  vec3 sun=normalize(-.589*side+.81*vec3(f.x,0.,f.z)+vec3(0.,.075,0.));
  float g=max(0.,dot(d,sun));
  float blush=pow(g,7.);
  float gold=pow(g,35.);
  vec3 day=mix(vec3(.22,.191,.344),vec3(.881,.283,.127),blush);
  vec3 shade=mix(vec3(.008,.017,.063),vec3(.244,.053,.083),blush);
  vec3 sky=mix(shade,day,exp(-h*6.7));
  sky+=vec3(.448,.193,.031)*gold;
  vec2 low=d.xz/(.38+h)+.003*(cameraPosition.xz-uCentre.xz);
  float soft=billows(low*4.15+vec2(.017*t,.61));
  float lofty=billows(spin(.74)*low*10.71+vec2(.023*t,.51));
  float high=soft+lofty*.47+pigment(low*1.263+vec2(.431,.222));
  vec3 deck=mix(vec3(.018,.019,.067),vec3(.105,.087,.188),smoothstep(-.16,.18,high));
  deck+=mix(vec3(.126,.069,.16),vec3(.497,.161,.085),blush)*smoothstep(.154,.3,high);
  sky=mix(sky,deck,smoothstep(.015,.26,h));

  // The high ceiling follows a tilted plane. Two slightly different
  // angular speeds pull its fibres around the same eye. The polar
  // angle only appears in full turns, with no longitude seam.
  float aspect=mix(.382,.795,pull*drift);
  vec2 p=vec2(x,y/aspect)/max(.46,face+.28*y);
  p/=1.+.325*pull*drift;
  float clean=length(p);
  vec2 billow=spin(.035*t)*vec2(p.x,p.y*.63);
  float mass=billows(billow*12.+vec2(11.,.012*t));
  float tuft=billows(billow*37.+vec2(.076*t,3.889));
  p+=min(.114,.5*clean)*vec2(.51*mass+tuft,1.33*mass+tuft);
  float r=length(p);
  float angle=atan(p.y,p.x+.000001);
  // Bound the differential rotation. A long pause at the pool must
  // not wind the edge into ever finer flickering bands.
  float phase=3.93*log(r+.064)+.125*t+.614*sin(.149*t-1.84*r)*exp(-1.65*r)+1.31*pull*drift;
  vec2 bent=spin(phase*.78)*p;
  float a=billows(bent*6.2+vec2(4.29,-6.71));
  vec2 q=spin(phase+.58*a)*p;
  float b=billows(q*17.8+vec2(8.21,.034*t));
  float grain=pigment(q*1.36+vec2(-.003*t,.104));
  float helix=2.*(angle+phase)+.9*a+.76*b;
  float wind=.724*sin(helix)+.25*sin(helix*2.+.27)+.97*a+.68*b+1.07*grain+.79*mass+.5*tuft;
  float hill=relief(vec2(.195+.137*sin(q.x*11.+.68*q.y),
                           .383-.25*wind+.22*a+.056*sin(q.y*19.)));
  float broken=relief(vec2(.214+.177*sin(.024*t+4.38*billow.x+mass),
                            .396-.109*wind+billow.y*.32+.17*tuft));
  float wave=wind+.455*(hill-.264)+.614*(broken-.481);
  float edge=smoothstep(.137,.937,wave);
  float rim=smoothstep(.886,1.21,wave);
  float fibre=smoothstep(.77,1.12,broken+.425*b+.378*grain+.44*tuft);
  vec3 soot=mix(vec3(.004,.008,.031),vec3(.064,.074,.152),clamp(.401+a+.163*wave+.363*mass,0.,1.));
  vec3 light=mix(vec3(.257,.118,.258),vec3(.788,.202,.141),blush);
  vec3 cloud=mix(soot,light,.314*edge+.402*rim+.204*fibre);
  cloud+=vec3(.34,.172,.113)*(rim+.73*fibre)*blush;
  cloud*=1.+.67*b+1.16*grain+.69*tuft;
  // Pearl in the eye, mint on the returning current. The coloured
  // streams reach the outside of the spiral only during the pull.
  float flare=exp(-r*mix(11.,4.33,pull));
  float thread=smoothstep(.06,.98,.5+.5*cos(angle+phase-.68));
  vec3 spectral=mix(vec3(1.,.239,.39),vec3(.075,.923,.764),thread);
  vec3 pearl=mix(vec3(1.,.624,.437),vec3(.367,1.,.725),thread);
  float inner=1.-smoothstep(.025,.281+pull*.824,r);
  cloud+=spectral*(.073+.413*edge+.258*fibre)*inner*waking;
  cloud+=pearl*(.42*rim+.38*fibre)*inner*waking;
  float litRib=sin(3.*(angle+phase)+.71*mass+.519*tuft)+.27*hill+.241*b;
  float mist=smoothstep(.43,1.26,litRib)*(.21+.79*smoothstep(-.16,.18,b+.3*a));
  float twist=1.-smoothstep(.094,.23+pull*.53,r);
  cloud+=waking*flare*(.32*spectral+.104*pearl);
  cloud+=waking*twist*mist*mix(pearl,vec3(.365,.915,.681),pull)*(.43+.31*pull);
  cloud+=mix(vec3(.98,.63,.367),vec3(.56,1.,.695),pull)*exp(-clean*29.)*waking;
  cloud+=vec3(.92,.786,.521)*exp(-clean*132.)*waking;
  float cap=(1.-smoothstep(.855,1.69,r))*smoothstep(.14,.63,face);
  sky=mix(sky,cloud,cap*smoothstep(.01,.146,d.y));

  // Lower anvils. A second current moves left over the sea, raising
  // moving gaps between the banks and the higher spiral.
  float height=h+.083*soft-.174*x*x;
  float tower=relief(vec2(.537+.436*sin(2.39*x+.013*t+.089*soft),height*1.63+.03));
  float sweep=relief(vec2(.571+.397*sin(3.12*x-.87+.039*t+.104*soft),height*2.04+.096));
  float front=clamp(max(tower,sweep*.736)+.136*soft+.081*lofty,0.,1.);
  vec3 lower=mix(vec3(.01,.018,.049),vec3(.08,.068,.162),.43+soft);
  vec3 lit=mix(vec3(.331,.118,.281),vec3(1.16,.398,.122),blush);
  lower=mix(lower,lit,.214*front+.496*smoothstep(.734,.99,front));
  lower+=front*(.126+.31*front)*gold*vec3(.962,.492,.22);
  lower*=1.+1.31*pigment(low*.526)+.558*soft;
  float opacity=smoothstep(.02,.153,front)*smoothstep(.003,.073,h);
  float windward=smoothstep(.29,.79,abs(x)+.34*soft+.211*lofty);
  sky=mix(sky,lower,opacity*(1.-cap*(1.-windward)*smoothstep(.019,.161,d.y)));
  sky+=vec3(1.13,.628,.281)*(.263*pow(g,346.)+.904*smoothstep(.99959,.99988,g));
  sky=mix(day,sky,smoothstep(-.019,.033,d.y));
  sky+=vec3(.173,.125,.206)*exp(-67.*x*x-18.*h)*smoothstep(.54,.924,face)*waking;
  vec2 path=vec2(x,-y/max(.105,f.y));
  float aa=max(.00039,fwidth(path.x)*.829);
  sky+=fork(path,aa,t)*smoothstep(.77,.98,face)*waking*(1.-pull)*drift;
  gl_FragColor=vec4(max(sky,vec3(0.)),smoothstep(0.,.984,uGather));
  #include <colorspace_fragment>
}`

function makeDome(w:World,small:boolean){
  const clear=w.root.getObjectByName('The silk aurora')
  const sky=clear instanceof T.Mesh&&clear.material instanceof T.ShaderMaterial?clear.material.uniforms:undefined
  const painted=!!(sky?.uSky&&sky.uBrush)
  const uniforms={
    uGather:{value:0},uLeave:{value:0},uStill:{value:0},uClock:{value:0},uCentre:{value:centre},
    uSky:{value:sky?.uSky?.value},uBrush:{value:sky?.uBrush?.value}
  }
  const material=new T.ShaderMaterial({
    name:'The second crossing',uniforms,side:T.BackSide,depthWrite:false,transparent:true,
    defines:{PAINTED:painted,LIGHT:small},vertexShader:vertex,fragmentShader:fragment
  })
  const dome=new T.Mesh(clear instanceof T.Mesh?clear.geometry:new T.SphereGeometry(1,24,16),material)
  dome.name='Storm above the return pool'
  dome.frustumCulled=false
  // The opaque sky and world have already established their depth.
  // Draw at the far plane, before sea spray and translucent foreground.
  dome.renderOrder=-5000
  w.root.add(dome)
  return {dome,uniforms}
}

export function stormSky(w:World,reduce:()=>boolean,small:boolean){
  let effect:ReturnType<typeof makeDome>|undefined
  return (time:number,strength:number,exit:number)=>{
    if(!(strength>0)){
      if(effect)effect.dome.visible=false
      return
    }
    const {dome,uniforms}=effect??=makeDome(w,small)
    const still=reduce()
    dome.visible=true
    uniforms.uClock.value=still?0:time
    uniforms.uGather.value=clamp(strength)
    uniforms.uLeave.value=clamp(exit)
    uniforms.uStill.value=+still
  }
}
