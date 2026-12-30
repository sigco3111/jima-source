import {offshore} from './offshore.ts'
import * as T from 'three'
import {time,type Art} from './paint.ts'
import {sun,skyPhase,atmosphere} from './atmosphere.ts'

const shader=`
varying vec3 vRay;
uniform vec3 uSun;
uniform float uOffshore;
uniform sampler2D uSky;
uniform sampler2D uBrush;
uniform float uClock;
const float pi=3.14159265;
${atmosphere}
float h21(vec2 p){
  vec3 q=fract(vec3(p.xyx)*vec3(.1031,.0932,.1173));
  q+=dot(q,q.yxz+33.33);
  return fract((q.x+q.y)*q.z);
}
float field(vec2 p){
  vec2 b=floor(p),r=fract(p);
  r=r*r*(3.-2.*r);
  return mix(mix(h21(b),h21(b+vec2(1.,0.)),r.x),mix(h21(b+vec2(0.,1.)),h21(b+vec2(1.,1.)),r.x),r.y);
}
float airNoise(vec2 p){
  mat2 m=mat2(.83,.55,-.55,.83);
  return field(p)*.56+field(m*p*2.04)*.267+field(p*4.11)*.12+field(m*p*8.2)*.053;
}
vec2 turn(vec2 v,float angle){
  float c=cos(angle),s=sin(angle);
  return vec2(c*v.x-s*v.y,s*v.x+c*v.y);
}
// Local slopes of the sightline in azimuth and elevation. Evaluate
// derivatives before the per-bank rejection branches.
vec2 angularStep(vec3 ray,vec3 delta){
  float r2=max(.001,dot(ray.xz,ray.xz));
  return vec2(dot(vec2(-ray.z,ray.x),delta.xz)/r2,delta.y*inversesqrt(r2));
}
// Each cloud bank has its own local coordinate frame. It fades to clear
// atmosphere before reaching a boundary. No longitude cut or stretched poles.
vec4 cloudBank(vec3 d, float angle, float span, float tall, float offset, int coast, vec3 spill, mat2 footprint){
  vec2 local=turn(d.xz,-angle+uClock*.00264);
  if(-local.y<.02||d.y>tall)return vec4(0.);
  float az=atan(local.x,-local.y);
  float u=.5+az/span;
  if(u<-.01||u>1.01)return vec4(0.);
  float v=asin(clamp(d.y,-1.,1.))/tall;
  float flow=.5*sin(az*7.+uClock*.105+offset)+.5*cos(v*11.+uClock*.137);
  float x=u+.0032*flow+.0047*sin(v*5.+uClock*.12);
  float y=v+.012+.0042*flow+.0048*sin(az*10.+uClock*.093+offset);
  float border=smoothstep(0.,.117,min(x,1.-x));
  // The northern tower is the one behind the skyray. Select different
  // cloud formations along the eastern, western and southern coasts.
  // Track how x and y change with azimuth and elevation. Ignoring the
  // tiny oscillation above keeps the mip footprint stable as it drifts.
  vec2 dx=vec2(1./span,0.),dy=vec2(0.,1./tall);
  if(coast==1){
    x=.478+.518*x-.028*y;
    float scale=1.145+.131*sin(11.*x);
    dx=.518*dx-.028*dy;
    dy=scale*dy+y*(.131*11.)*cos(11.*x)*dx;
    y*=scale;
  }else if(coast==2){
    float scale=1.19+.169*sin(8.*x-.78);
    dy=scale*dy+y*(.169*8.)*cos(8.*x-.78)*dx;
    dx=-.874*dx+.016*dy;
    y*=scale;
    x=.94-.874*x+.016*y;
  }else if(coast==3){
    float scale=1.259+.219*cos(9.5*x-2.245);
    dy=scale*dy-y*(.219*9.5)*sin(9.5*x-2.245)*dx;
    y*=scale;
    dx=-.673*dx+(.031+.011*8.2*cos(y*8.2))*dy;
    x=.674-.673*x+.031*y+.011*sin(y*8.2);
  }
  border*=smoothstep(0.,.061,min(x,1.-x))*(1.-smoothstep(.786,.987,y));
  if(border<.0001)return vec4(0.);
  mat2 uv=transpose(mat2(dx,dy))*footprint;
  vec3 art=textureGrad(uSky,vec2(x,max(.003,y)),uv[0],uv[1]).rgb;
  float low=1.-smoothstep(-.014,.195,y);
  float blue=art.r-low*low*.254;
  float opacity=smoothstep(.011,.143,blue);
  float wisp=clamp(blue*4.7,0.,.82)*smoothstep(.49,.66,v);
  opacity=max(opacity,wisp);
  float sunlit=smoothstep(.175,.918,art.r);
  vec2 threads=vec2(8.28,2.76);
  float gauze=textureGrad(uBrush,vec2(x,y)*threads+.03*offset,uv[0]*threads,uv[1]*threads).g-.75;
  vec3 white=art*vec3(1.052,1.017,.96)+vec3(.024,.007,.0);
  float facing=smoothstep(-.73,.988,dot(d,uSun));
  vec3 under=mix(vec3(.176,.157,.364),vec3(.387,.152,.222),facing);
  vec3 crown=mix(vec3(.794,.357,.401),vec3(1.,.582,.243),facing);
  vec3 gold=mix(under,crown,sunlit);
  gold+=vec3(.43,.37,.19)*smoothstep(.82,.99,art.r)*(.47+.53*facing);
  // Warm the backlit folds when the setting disc is behind a cloud.
  gold+=vec3(.288,.125,.044)*smoothstep(.882,.998,dot(d,uSun))*(.49+.51*sunlit);
  float rim=smoothstep(.64,.956,art.r);
  vec3 lavender=mix(vec3(.045,.053,.158),vec3(.238,.211,.493),sunlit);
  lavender+=vec3(.173,.158,.151)*rim;
  lavender+=spill*(.043+.264*rim)*smoothstep(.24,.63,v);
  lavender+=vec3(.216,.061,.014)*(1.-smoothstep(.03,.42,v));
  vec3 c=mix(white,gold,sunsetAmount());
  // Let the low sun soften nearby shadow edges.
  c+=vec3(.887,.391,.161)*pow(clamp(dot(d,uSun),0.,1.),154.)*sunsetAmount()*(1.-.51*sunlit);
  c=mix(c,lavender,nightAmount());
  c*=1.+.294*gauze;
  return vec4(c,opacity*border*(1.-.033*nightAmount()));
}
vec3 stars(vec3 d){
  // Stereographic coordinates are continuous across the entire upper hemisphere.
  vec2 p=d.xz/(1.+max(d.y,0.));
  vec2 dx=dFdx(p),dy=dFdy(p);
  float pixel2=.5*(dot(dx,dx)+dot(dy,dy));
  vec3 glow=vec3(0.);
  for(int j=0;j<2;j++){
    float layer=float(j);
    float count=62.+94.*layer;
    vec2 q=p*count;
    vec2 cell=floor(q);
    float key=h21(cell);
    vec2 c=fract(q)-.2-.6*vec2(h21(cell+3.75),h21(cell+7.13));
    float r2=dot(c,c);
    float wink=.68+.32*sin(key*335.+uClock*(.88+2.*h21(cell+13.)));
    float size=.034+.065*pow(key,17.);
    // Keep the integrated light as the stellar disc gets smaller than
    // a pixel. The same calculation works for the lower resolution sea.
    float disc=.15*size*size;
    float variance=disc+.187*pixel2*count*count;
    float s=exp(-.5*r2/variance)*disc/variance*wink;
    if(key>.973&&j==0){
      float rad=sqrt(r2);
      float rays=exp(-37.*min(abs(c.x),abs(c.y))-9.*rad);
      vec2 margin=.5-abs(fract(q)-.5);
      float edge=smoothstep(0.,.116,min(margin.x,margin.y));
      s+=(rays*1.2+exp(-rad*9.)*.52)*wink*edge;
    }
    glow+=s*smoothstep(.788,.921,key)*mix(vec3(.479,.792,1.),vec3(1.,.814,.543),h21(cell+8.28));
  }
  float dust=airNoise(p*21.7+.3)*exp(-8.*abs(d.z+.3*d.x-.25));
  return glow+vec3(.054,.055,.179)*dust;
}
// The lower edge of a curtain is an undulating ring in direction space.
// Sample nested parallel folds over depth. Their colour, fine ray structure,
// and drift are independent of both screen position and the panorama.
vec3 curtains(vec3 d,out vec3 spill){
  spill=vec3(0.);
  // Keep all angular harmonics integral so opposite turns meet.
  vec2 n=normalize(d.xz+vec2(.00001));
  float spacing=max(length(dFdx(n)),length(dFdy(n)));
  if(d.y>.999||d.y<.03)return vec3(0.);
  float a=atan(n.x,-n.y);
  float alt=asin(clamp(d.y,-1.,1.));
  float t=uClock*.12;
  vec3 result=vec3(0.);
  for(int i=0;i<3;i++){
    float j=float(i);
    float swirl=a+.119*sin(4.*a+.803*t+1.77*j)+.064*sin(7.*a-t*.53+j);
    float width=.218+.121*cos(swirl*3.-.4*t+j);
    float bend=.146*sin(swirl*2.+.516*t-.67+j*2.)+.117*cos(swirl*4.-.37*t+j);
    float y=alt-(.343+.215*j)+bend;
    float motion=.50+.50*sin(7.*a+.52*t+2.*j);
    vec2 track=n*(22.+10.*j)+vec2(1.52*t+4.*motion,.62*t+j*1.12);
    // The shorter rays merge when a pixel sees several folds at once.
    float blur=smoothstep(.36,1.42,spacing*(147.+58.*j));
    float slit=mix(field(track*5.74),.5,blur);
    float folds=.18+.49*field(track)+.33*slit;
    y+=.021*sin(a*14.+t+.91*j)+.038*(field(track*.57)-.5);
    float top=max(0.,y)/width;
    float band=smoothstep(-.04,.011,y)*exp(-top*1.87);
    float flank=.45*exp(-32.*abs(y));
    float pulse=.52+.463*cos(3.*a-j+.47*t);
    pulse*=.83+.17*sin(5.*a+.472*t+j*2.3);
    vec3 mint=mix(vec3(.012,.984,.557),vec3(.05,.486,1.),j*.38+.12*motion);
    vec3 beam=mix(mint,vec3(.733,.081,.76),smoothstep(.04,1.03,top));
    float veil=band*(folds*.88+.212)*(.73+.27*slit)+flank*(.47+.24*motion);
    // A narrow bright hem follows the active folds. The clouds below
    // catch a softer, wider pool of their light.
    float hem=exp(-119.*abs(y-.005))*folds*(.18+.52*motion);
    result+=(beam*veil+hem*vec3(.653,.984,.529))*pulse;
    spill+=mint*pulse*exp(-5.*abs(y));
  }
  float crown=1.-smoothstep(.842,.999,d.y);
  return result*crown*smoothstep(.038,.133,alt);
}
// The high veils lie on a shallow dome. Wind follows the long axis of
// each streak. The island's brush wash carries the fine fibres. Fade
// the veils before the horizon, where the projection stretches.
vec3 plumes(vec3 d,float s,float n,float sunlight){
  vec2 plane=turn(d.xz/(.31+max(0.,d.y)),.48);
  vec2 p=plane+vec2(.0033*uClock,.0006*uClock);
  float drift=.103*sin(3.1*p.x-.4*p.y+.012*uClock);
  p.y+=drift+.036*cos(7.93*p.x+.81*p.y-.011*uClock);
  // Keep the steering field coarser than any wisps steered by it.
  vec2 large=textureLod(uBrush,p*vec2(.21,.61)+vec2(.718,.465),3.5).gb;
  float bend=.235*(large.g-.44);
  p.y+=bend;
  float root=field(p*vec2(2.8,6.91));
  float plume=texture2D(uBrush,p*vec2(.495,2.07)+vec2(.199,.097),.68).g-.753;
  float bristle=texture2D(uBrush,p*vec2(1.213,6.69)+vec2(.107,.913),.93).g-.753;
  float density=.705*root+1.41*(large.r-.752)+1.445*plume+.74*bristle;
  float lace=smoothstep(.517,.767,density);
  float gossamer=.17*smoothstep(.34,.689,density)+.27*lace;
  vec3 tint=mix(vec3(.533,.67,.84),vec3(1.,.575,.376),s);
  tint=mix(tint,vec3(.234,.17,.464),n);
  return tint*gossamer*(.701+.33*sunlight)*smoothstep(.164,.627,d.y)*(1.-.897*n);
}
void main(){
  vec3 d=normalize(vRay);
  float n=nightAmount(),s=sunsetAmount();
  float altitude=max(0.,d.y);
  vec3 day=mix(vec3(.004,.103,.575),vec3(.004,.414,.862),exp(-4.8*altitude));
  day+=vec3(.326,.331,.134)*exp(-15.*altitude);
  day=mix(day,vec3(.019,.071,.39),smoothstep(.36,.994,altitude));
  float backlit=smoothstep(-.91,.989,dot(d,uSun));
  vec3 blush=mix(vec3(.553,.288,.481),vec3(.893,.337,.282),backlit);
  vec3 eve=mix(vec3(.075,.104,.339),blush,exp(-4.27*altitude));
  eve+=vec3(.582,.341,.177)*exp(-17.*altitude);
  vec3 blue=mix(vec3(.006,.007,.069),vec3(.026,.113,.306),exp(-3.65*altitude));
  blue+=vec3(.329,.099,.131)*exp(-16.*altitude);
  vec3 sky=mix(mix(day,eve,s),blue,n);
  float g=clamp(dot(d,uSun),0.,1.);
  // Keep some colour around the white core in the daylight wash.
  vec3 aureole=mix(vec3(.259,.235,.102),vec3(.38,.29,.16),s)*pow(g,12.);
  vec3 halo=mix(vec3(.619,.466,.253),vec3(.82,.7,.42),s)*pow(g,172.);
  sky+=(aureole+halo)*(1.-n);
  // A white disc against a warm, brush-thin perimeter.
  float radius=sqrt(max(0.,2.-2.*g));
  float aa=clamp(.66*max(length(dFdx(d)),length(dFdy(d))),.00054,.006);
  float corona=1.-smoothstep(.043-aa,.046+aa,radius);
  sky+=vec3(.23,.046,.006)*corona*(1.-n)*s;
  float disc=1.-smoothstep(.037-aa,.037+aa,radius);
  sky=mix(sky,vec3(1.37,1.26,1.034),disc*(1.-n));
  vec3 spill=vec3(0.);
  if(n>.001){
    sky+=n*(curtains(d,spill)+stars(d)*smoothstep(.019,.186,altitude));
  }
  sky+=plumes(d,s,n,g);
  vec3 ray=normalize(d+vec3(cameraPosition.x,0.,cameraPosition.z)*(1.-uOffshore)/1450.);
  mat2 footprint=mat2(angularStep(ray,dFdx(ray)),angularStep(ray,dFdy(ray)));
  vec4 bank=cloudBank(ray,.224,2.405,.602,.83,0,spill,footprint);
  vec4 east=cloudBank(ray,1.887,2.131,.907,3.,1,spill,footprint);
  vec4 west=cloudBank(ray,-1.481,2.223,.395,2.,2,spill,footprint);
  vec4 south=cloudBank(ray,-3.073,2.106,.795,7.,3,spill,footprint);
  sky=mix(sky,east.rgb,east.a);
  sky=mix(sky,south.rgb,south.a);
  sky=mix(sky,west.rgb,west.a);
  sky=mix(sky,bank.rgb,bank.a);
  float haze=1.-smoothstep(-.041,.061,d.y);
  sky=mix(sky,mix(vec3(.65,.903,1.),airColor(),clamp(s+n,0.,1.)),.69*haze);
  gl_FragColor=vec4(sky,1.);
  #include <colorspace_fragment>
}
`

export function addSky(root:T.Object3D,art:Art){
  const mat=new T.ShaderMaterial({
    side:T.BackSide,depthWrite:false,
    uniforms:{uOffshore:offshore,uSky:{value:art.sky},uBrush:{value:art.wash},uSun:{value:sun},uClock:time,uHour:skyPhase},
    vertexShader:`
      varying vec3 vRay;
      void main(){
        vRay=position;
        vec4 clip=projectionMatrix * vec4(mat3(viewMatrix)*position,1.);
        gl_Position=clip.xyww;
      }`,
    fragmentShader:shader
  })
  const dome=new T.Mesh(new T.SphereGeometry(1,32,16),mat)
  dome.name='The silk aurora'
  dome.frustumCulled=false
  dome.renderOrder=40
  root.add(dome)
}
