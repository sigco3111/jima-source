import * as T from 'three'
import {visibleSurface} from './visible-surface.ts'
import { atmosphere, lightDirection, skyPhase } from './atmosphere.ts'
import { Draw, V } from './shape.ts'
import { TAU, clamp, random, smooth } from './math.ts'
import type { Update, World } from './world.ts'

const { sin, cos, PI, abs, pow, sqrt } = Math
const period = 46.8, flight = 16, crest = 6.52, drop = 13.28
const riseAt = flight * .5 * (1 - sqrt(crest / drop)), diveAt = flight - riseAt

// Longitudinal stations of the upturned bill, cheek, shoulder and caudal peduncle.
// Each gives distance forward, centre height and the two cross-section radii.
const sections = [
  [4.46, .352, .002, .003], [4.55, .556, .109, .076],
  [4.21, .655, .302, .112], [3.73, .476, .551, .214],
  [3.12, .313, .871, .428], [2.41, .237, 1.2, .745],
  [1.73, .154, 1.43, .99], [1.03, .069, 1.555, 1.169],
  [.32, -.013, 1.55, 1.232], [-.382, -.07, 1.445, 1.213],
  [-1.09, -.126, 1.267, 1.097], [-1.73, -.156, 1.012, .931],
  [-2.29, -.148, .772, .701], [-2.91, -.119, .511, .475],
  [-3.46, -.083, .354, .291], [-3.88, -.02, .294, .161],
  [-4.13, 0, .016, .011]
]

function station(t: number, k: number) {
  const u = t * (sections.length - 1), n = Math.floor(u), f = u - n
  const value = (i: number) => sections[clamp(n + i, 0, sections.length - 1)][k]
  const a = value(-1), b = value(0), c = value(1), d = value(2)
  return b + .5 * f * (c - a + f * (2*a - 5*b + 4*c - d + f * (-a + 3*b - 3*c + d)))
}

function sculpture() {
  const skin = new Draw()
  const parts: number[] = []
  function tag(piece: number) {
    while (parts.length < skin.count) parts.push(piece)
  }
  skin.sheet(56, 80, (u, t) => {
    const a = TAU * (u - .5)
    const folds = smooth(1.6, 2.14, abs(a)) * smooth(.16, .34, t) * smooth(.86, .5, t)
    const r = 1 + .011 * folds * cos(17 * a + 1.31 * sin(7 * t))
    return V(station(t, 2) * sin(a) * r,
      station(t, 1) + station(t, 3) * cos(a) * r, station(t, 0))
  }, 0xffffff, (u, t) => [t, TAU * (u - .5)])
  tag(0)

  for (const side of [-1, 1]) {
    // Chord sections are closed. Thick shoulders grade into thin translucent edges.
    skin.sheet(30, 42, (u, s) => {
      const a = TAU * u, q = .5 - .5 * cos(a)
      const lead = 1.344 - 1.84 * s ** .67 - 2.039 * s ** 2.88
      const chord = 3.41 * (1 - s ** 1.37) ** .667 * (1 - .161 * sin(PI * s))
      const camber = .34 * sin(PI * q) * sin(PI * s) + (.112 - .436 * q) * (1 - s)
      const thickness = (.047 * sqrt(1 - s) + .413 * (1 - s) ** 2.1) * (1 - q * .66)
      return V(side * (1.047 + s * 4.625), camber + sin(a) * thickness, lead - chord * q)
    }, 0xffffff, (u, s) => [s, TAU * u], side > 0)
    tag(1)

    skin.sheet(16, 19, (u, s) => {
      const a = TAU * u, q = .5 - .5 * cos(a)
      const tip = -3.375 - 1.643 * s ** 1.83
      const chord = (1.097 + .3 * sin(PI * s)) * (1 - s ** 1.24) ** .81
      return V(side * (.023 + 1.687 * s), .231 * s + (.152 * sin(a) - .21 * q) * (1 - s), tip - chord * q)
    }, 0xffffff, (u, s) => [s, TAU * u], side > 0)
    tag(2)
  }
  const g = skin.geometry()
  g.setAttribute('piece', new T.Float32BufferAttribute(parts, 1))
  g.boundingSphere = new T.Sphere(V(), 7.2)
  return g
}

const skinVertex = `
uniform float poseAge;
attribute float piece;
varying vec3 vN,vWorld,vSkin;
varying vec2 page;
varying float part;
mat2 turn(float a){return mat2(cos(a),sin(a),-sin(a),cos(a));}
void main(){
  page=uv;
  part=piece;
  vSkin=position;
  vec3 p=position;
  vec3 n=normal;
  if(piece==1.){
    // Integrate the changing tangent along the fin. Phase moves outwards and
    // aft, so a descending shoulder can still have an upward-turning tip.
    float side=sign(p.x), q=.5-.5*cos(uv.y)*(1.-uv.x*uv.x);
    float w=poseAge*1.43+4.14+.23*side;
    float stroke=.736+.253*cos(1.1*poseAge);
    float bank=cos((poseAge-3.26)*.535);
    float tilt=side*.45*bank-.198*max(0.,-side*bank);
    vec2 span=vec2(0.);
    float a=0.;
    for(int j=0;j<6;j++){
      float s=uv.x*(float(j)+.5)/6.;
      a=tilt+.018+.67*stroke*sin(w-1.86*s-.93*q)
        +.15*sin(2.74*s-1.1)-.587*smoothstep(.72,1.,s)
        +.13*sin(2.19*w-3.83*s-1.73*q)*s;
      span+=vec2(cos(a),sin(a));
    }
    span*=uv.x*4.625/6.;
    p.xy=vec2(side*(1.047+span.x),p.y+span.y);
    p.z-=tilt*uv.x*(1.+uv.x)*.794;
    p.y+=uv.x*(1.-uv.x)*.52*sin(3.7*w-5.*q-4.*uv.x);
    n.xy=turn(side*a)*n.xy;
  }else{
    // The same travelling wave runs through the spine and both flukes.
    float back=smoothstep(.1,4.66,-p.z);
    float phi=1.94*poseAge+.803*p.z;
    float kick=sin(phi);
    float yaw=.24*back*sin(1.04*poseAge+.63*p.z);
    p.y+=back*(.72*kick+.123*sin(2.*phi));
    p.x+=yaw;
    n.yz=turn(.56*back*cos(phi)-.17*kick*back)*n.yz;
    if(piece==2.){
      p.y+=.182*sin(phi-uv.x*2.)*uv.x;
      p.x+=.066*uv.x*sin(phi);
    }
  }
  vWorld=(modelMatrix*vec4(p,1.)).xyz;
  vN=mat3(modelMatrix)*n;
  gl_Position=projectionMatrix*viewMatrix*vec4(vWorld,1.);
}
`

const pigments = `
${atmosphere}
uniform float age;
float hash(vec2 p){
  vec3 q=fract(vec3(p.xyx)*vec3(.1031,.0932,.1173));
  q+=dot(q,q.yzx+33.33);
  return fract((q.x+q.y)*q.z);
}
float grain(vec2 p){
  vec2 k=floor(p),f=fract(p);
  f=f*f*(3.-2.*f);
  return mix(mix(hash(k),hash(k+vec2(1.,0.)),f.x),
             mix(hash(k+vec2(0.,1.)),hash(k+1.),f.x),f.y);
}
float dab(vec2 p){
  return .55*grain(p)+.29*grain(2.18*p+.3)+.16*grain(5.4*p);
}
float feather(float edge,float d){
  float width=max(.00015,.63*fwidth(d));
  return 1.-smoothstep(edge-width,edge+width,d);
}
`

const skinFragment = `
${pigments}
uniform vec3 key;
uniform vec2 gaze;
uniform float lid;
varying vec3 vN,vWorld,vSkin;
varying vec2 page;
varying float part;

// Irregular gilt pinpricks are locked to the skin, with an occasional
// elongated glint as a patch of skin turns through the light.
float dust(vec2 p,float density){
  vec2 cell=floor(p);
  float seed=hash(cell);
  vec2 q=fract(p)-.24-.52*vec2(hash(cell+14.),hash(cell+8.1));
  float sparkle=.52+.48*sin(age*2.67+seed*488.);
  float size=.052+.134*pow(hash(cell+4.),2.2)+.052*sparkle;
  float dotMark=feather(size,length(q));
  vec2 d=abs(q);
  float glint=exp(-44.*min(d.x,d.y)-7.*length(q));
  return step(1.-density,seed)*(dotMark*(.56+.44*sparkle)
    +glint*2.2*pow(sparkle,7.)*step(.883,seed));
}

float lights(vec2 p){
  vec2 prev=vec2(0.);
  float sheen=0.;
  for(int i=0;i<7;i++){
    float k=float(i);
    vec2 s=vec2(3.53+k*.49+.18*cos(k*2.64),.846+.236*sin(k*2.19+.23)+.038*k);
    vec2 q=p-s;
    float spark=pow(.5+.5*sin(age*3.28-k*1.87),4.);
    float flare=exp(-41.*min(abs(q.x),abs(q.y))-11.*length(q));
    sheen+=.91*feather(.054+.017*cos(k*2.),length(q))+1.36*flare*spark;
    if(i>0) {
      vec2 span=prev-s;
      float d=length(q-span*clamp(dot(q,span)/dot(span,span),0.,1.));
      sheen+=.36*feather(.011,d);
    }
    prev=s;
  }
  return sheen;
}

vec3 watch(vec3 coat,vec2 p) {
  // Sweep the upper lid into a continuous brow like a single ink stroke.
  float x=p.x,y=p.y;
  float brow=.059+.083*cos(x*4.41)-.087*x;
  float end=1.-smoothstep(.251,.718,abs(x));
  float line=feather(.017+.019*end,abs(y-brow*lid))*end;
  coat=mix(coat,vec3(.009,.013,.041),line);
  vec2 q=vec2(x,(y-.008)/max(.046,lid));
  float d=length(q*vec2(.89,1.13));
  float shape=feather(.157,d);
  vec2 iris=q-gaze;
  float gazeD=length(iris);
  vec3 eye=mix(vec3(.006,.01,.042),vec3(.149,.293,.424),smoothstep(.041,.153,-q.y));
  eye=mix(eye,vec3(.025,.008,.026),feather(.098,gazeD));
  eye=mix(eye,vec3(.024,.023,.052),smoothstep(.123,.155,d));
  eye+=vec3(1.1,1.23,1.29)*feather(.047,length(iris-vec2(-.049,.042)));
  eye+=vec3(.549,.915,1.)*feather(.023,length(iris-vec2(.061,-.026)));
  return mix(coat,eye,shape*smoothstep(.01,.16,lid));
}
void main(){
  float s=page.x, a=abs(page.y);
  vec3 n=normalize(vN),v=normalize(cameraPosition-vWorld);
  if(dot(n,v)<0.)n=-n;
  float lit=dot(n,key);
  float rim=1.-max(0.,dot(n,v));
  float night=nightAmount(), dusk=sunsetAmount();
  vec2 p=part<.5?vec2(9.*s,1.14*a):vec2(5.*s,-vSkin.z)*vec2(1.,1.16);
  vec2 stroke=p*vec2(2.67,6.33)+.62*sin(3.98*p.yx+1.5*p.xy);
  float paint=dab(stroke)-.52;
  float fleck=dab(stroke*2.74+3.12)-.5;
  float brush=paint+.423*fleck;
  float sun=smoothstep(-.17,.07,lit+.56*brush);
  float light=.53*sun+.47*smoothstep(-.71,.92,lit);
  vec3 blue=mix(vec3(.009,.021,.091),vec3(.057,.156,.474),.17+.73*light+.4*brush);
  blue+=vec3(.036,.069,.131)*smoothstep(.102,.293,brush);
  vec3 profile=mix(vec3(.402,.487,.617),vec3(1.,.858,.592),.54+.36*light+.19*brush);
  float stars=0., eyeMask=0.;
  vec2 eyes=vec2(0.);
  vec3 c;
  if(part<.5){
    float jaw=1.826+.118*sin(17.38*s+.22)+.193*smoothstep(.4,.68,s);
    jaw+=.194*smoothstep(.337,.48,s)+.46*(1.-smoothstep(.08,.24,s));
    float belly=smoothstep(jaw-.021,jaw+.061,a+.073*brush);
    // Corrugated baleen follows the silhouette, opening into a warm throat.
    float rib=(3.14159265-a)/max(.71,3.14159265-jaw);
    float flutes=7.7*rib+.228*sin(19.*s-2.2*rib);
    float strength=smoothstep(.145,.36,s)*(1.-smoothstep(.63,.93,s));
    float fold=feather(.078,abs(fract(flutes+.5)-.5));
    profile*=1.+strength*(.072*sin(6.283*flutes)-.438*fold);
    profile*=mix(vec3(.53,.73,.86),vec3(1.),smoothstep(.024,.29,rib));
    profile=mix(profile,vec3(.278,.427,.593),.481*smoothstep(.83,.997,rib)*strength);
    c=mix(blue,profile,belly);
    float smile=feather(.019,abs(a-jaw))*(1.-smoothstep(.325,.52,s));
    c=mix(c,vec3(.016,.022,.071),smile*.74);
    eyes=vec2((s-.346)*13.78,(1.452-a)*1.121);
    eyeMask=1.-smoothstep(.42,.68,length(eyes));
    float bits=smoothstep(-.26,.31,dab(p*1.43)-.586+.21*brush);
    stars=dust(p*4.57,.177+.63*bits)+.91*dust(p*9.61+6.47,.127+.336*bits);
    stars*=smoothstep(.076,.238,s)*(1.-smoothstep(.63,.97,s))
      *(1.-smoothstep(1.075,1.768,a))*(1.-eyeMask);
    stars+=lights(p);
  }else{
    float chord=.5-.5*cos(a);
    float under=1.-smoothstep(-.38,.08,sin(a)+.165*brush);
    float edge=.231+.434*smoothstep(.33,1.,s);
    float stripe=abs(sin(11.*chord-1.34*s+.61*brush));
    float ridge=smoothstep(.67,.87,s+.39*chord+.35*brush);
    vec3 reef=mix(vec3(.057,.325,.457),vec3(.394,.816,.748),edge+.68*brush+.114*stripe);
    reef=mix(reef,vec3(1.,.923,.673),ridge*.78);
    float shoulder=smoothstep(.101,.36,s+.087*brush-.058*cos(5.*chord));
    float border=smoothstep(.011,.047,chord+.014*brush);
    c=mix(blue,reef,(under+.26*edge*(1.-under))*shoulder*border);
    c=mix(c,vec3(.917,.947,.793),.822*smoothstep(.963,.997,chord));
    c=mix(c,vec3(.461,.813,.897),.71*smoothstep(.944,.997,s));
    stars=dust(p*5.81,.621)*(1.-smoothstep(.041,.46,chord))*smoothstep(.034,.148,s);
    stars+=.53*dust(p*9.63,.37)*(1.-smoothstep(.056,.193,chord));
  }
  c*=1.+.508*brush;
  c+=vec3(.427,.347,.205)*pow(rim,4.)*(.52+.48*lit);
  c=mix(c,c*vec3(1.09,.762,.723)+vec3(.055,.019,.052),dusk);
  c=mix(c,c*vec3(.237,.485,.724)+vec3(.013,.027,.079),night);
  if(eyeMask>0.)c=watch(c,eyes);
  c=mix(c,vec3(1.46,.795,.187),clamp(stars,0.,1.));
  c+=max(0.,stars-.68)*vec3(.49,.446,.243);
  float haze=1.-exp(-.00257*max(0.,length(cameraPosition-vWorld)-17.));
  c=mix(c,airColor(),haze);
  gl_FragColor=vec4(c,1.);
  #include <colorspace_fragment>
}
`

// The pose is a function of time so the streamers can sample the animal's
// earlier path and the falling beads can keep their launch velocities.
type Track = (t: number, obj: T.Object3D) => void

function course(begin: T.Vector3, end: T.Vector3) {
  const dx = end.x - begin.x, dz = end.z - begin.z
  const yaw = Math.atan2(dx, dz), speed = Math.hypot(dx, dz) / flight
  const forward = V(sin(yaw), 0, cos(yaw)), side = V(cos(yaw), 0, -sin(yaw))
  const track: Track = (t, obj) => {
    const u = t / flight, q = 2*u - 1
    const pitch = .679 * Math.atan2(-4 * drop * q / flight, Math.max(3.91, speed))
    const bank = .113 * cos((t - 3.9) * .537) + .078 * sin(1.48*t)
    const turn = .35 * sin((t + .2) * .387)
    obj.position.set(begin.x + dx * u, crest - drop * q*q, begin.z + dz * u)
    obj.rotation.set(-pitch - .036*sin(t*1.86), yaw + turn, bank, 'YXZ')
    obj.updateMatrix()
  }
  return { track, speed, forward, side, yaw }
}

type Course = ReturnType<typeof course>
type Clock = { value: number }

function veils({ track, speed, forward, side }: Course, age: Clock) {
  const sheets = new Draw(), rows = 78, columns = 4
  for (let i = 0; i < 2; ++i) sheets.sheet(columns, rows, () => V(), 0xffffff)
  const g = sheets.geometry(), pos = g.getAttribute('position') as T.BufferAttribute
  pos.setUsage(T.DynamicDrawUsage)
  const bounds = g.boundingSphere = new T.Sphere(V(), 8.9)
  const mesh = new T.Mesh(g, new T.ShaderMaterial({
    uniforms: { age, uHour: skyPhase },
    transparent: true, forceSinglePass: true, side: T.DoubleSide, depthWrite: false,
    vertexShader: `
      varying vec2 sail;
      void main(){
        sail=uv;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader: `
      ${pigments}
      varying vec2 sail;
      void main(){
        float t=sail.y;
        float u=2.*sail.x-1.;
        float wave=sin(19.*t-2.48*age);
        float stroke=dab(vec2(sail.x*11.,t*6.-age*.6));
        float ribbon=feather(.045,abs(u-.47*wave));
        float seam=feather(.078,1.-abs(u));
        float glint=pow(.5+.5*cos(39.*t+u*1.8-3.6*age),8.);
        float glow=.54+.39*stroke+.16*wave;
        vec3 silk=mix(vec3(.29,.477,.903),vec3(.851,.849,1.),stroke);
        silk=mix(silk,vec3(1.,.839,.688),sunsetAmount()*.33);
        silk=mix(silk,vec3(1.34,1.193,.925),clamp(seam+.23*ribbon+glint*.38,0.,1.));
        float alpha=(.23+.17*stroke+.48*seam+.13*ribbon+.25*glint)*glow;
        gl_FragColor=vec4(silk,alpha*(1.-smoothstep(.945,1.,t)));
        #include <colorspace_fragment>
      }`
  }))
  mesh.name = 'Dorsal veils'
  mesh.renderOrder = 1
  const pose = new T.Object3D(), p = V()
  const lag = Math.min(1.39, 6.8 / Math.max(.01, speed))
  const widths=Array.from({length:rows+1},(_,i)=>pow(sin(PI * (i/rows)**.869), .58))
  const sample=visibleSurface(mesh,t=>{
    for (let i = 0; i <= rows; ++i) {
      const s = i / rows
      track(t - lag*s, pose)
      for (let k = 0; k < 2; ++k) {
        const hand = 2*k-1
        const phi = 1.737*t - 10.43*s + 1.77*hand
        const drift = hand * (.83*s + .52*sin(phi+1.317)*s)
        const up = 1.89 + 1.82*k + .926*sin(phi) + .35*sin(1.67*phi - k)
        const width = (.301+.18*k) * widths[i] * (.83 + .17*cos(phi))
        const twist = phi*.687 - .74*s + hand, across = cos(twist), vertical = sin(twist)
        p.set(.26*hand, 1.161, .664).applyMatrix4(pose.matrix)
        p.addScaledVector(forward, (-9.1 - 2.42*k + lag*speed) * s)
        p.addScaledVector(side, drift)
        p.y += (up + .67*clamp((8-t)*.38))*s + .625*sin(PI*s)
        for (let j = 0; j <= columns; ++j) {
          const u = 2*j/columns - 1
          const x = width * u * across
          const y = width * (u * vertical + .31 * (1-u*u))
          const n = (k * (rows+1) + i) * (columns+1) + j
          pos.setXYZ(n, p.x + side.x*x, p.y+y, p.z + side.z*x)
        }
      }
    }
    pos.needsUpdate = true
  })
  function wave(t:number,head:T.Vector3){
    // Follow the midpoint between the skull and the two trailing tips.
    // On the dive their delayed arc is several metres above the skull.
    const tip=crest-drop*(2*(t-lag)/flight-1)**2+3.1
    bounds.center.copy(head).addScaledVector(forward,-5.3)
    bounds.center.y=(head.y+tip)*.5
    sample(t)
  }
  return { mesh, wave }
}

// Two curls of water travelling at different velocities. A third, low sheet
// carries broken concentric lines of foam after the spray has fallen away.
const foamVertex = `
uniform float pulse;
varying vec4 field;
varying float layer,weight;
void main(){
  float a=6.2831853*uv.x, v=uv.y;
  layer=position.z;
  vec2 polar=vec2(cos(a),sin(a));
  float b=a+layer*.636;
  float rough=.21*sin(7.*b)+.113*sin(18.*b+.361)+.045*cos(47.*b);
  float peak=pow(max(0.,cos(13.*b+.4+sin(7.*b))),2.83);
  float delay=.14*sin(7.*b+1.7)+.092*sin(4.*b)+.264*layer;
  float u=clamp((pulse+.851-delay)/(2.47-.441*layer+.29*rough),0.,1.);
  float jet=4.*u*(1.-u);
  float lobe=(.89+rough+.51*peak-.175*layer)*(.85-.257*polar.y+.197*abs(polar.x));
  float radius=1.061+u*1.93+.32*rough-layer*.473;
  radius+=jet*(.18+v*.45+v*v*(1.67+rough+.794*peak));
  float h=-.125+jet*(v*(.142+2.16*lobe)-5.95*pow(max(0.,v-.68),2.));
  weight=smoothstep(0.,.467,jet)*(1.-smoothstep(.621,1.,u));
  if(layer>1.5){
    float run=clamp((pulse+.82)/6.76,0.,1.);
    radius=1.106+6.68*pow(run,.78)+.635*rough+(v-.52)*2.814;
    h=.062+.028*cos(17.*a+v*7.-pulse);
    weight=smoothstep(0.,.138,run)*(1.-smoothstep(.283,1.,run));
  }
  vec3 p=vec3(polar.x*radius,h,polar.y*radius*1.16);
  if(layer<1.5) p.z-=jet*v*(.936-.44*layer);
  field=vec4(p.xz,v,p.y);
  gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
}
`
const foamFragment = `
${pigments}
uniform float pulse;
varying vec4 field;
varying float layer,weight;
void main(){
  if(weight<.01)discard;
  float v=field.z;
  vec2 flow=vec2(field.x+field.y*.29,field.y-field.x*.31+field.w);
  float mark=dab(flow*3.1+v*2.2-pulse*.54);
  float spray=dab(flow*10.1+v*5.-pulse);
  float lace=.83*mark+.58*spray;
  vec3 foam=mix(vec3(.931,1.031,1.143),vec3(1.22,.941,.771),sunsetAmount());
  foam=mix(foam,vec3(.544,.918,1.318),nightAmount());
  vec3 water=mix(vec3(.041,.386,.512),airColor(),.253+.532*nightAmount());
  float amount,alpha;
  if(layer>1.5){
    float ripple=sin(5.*v+6.*mark+2.28*pulse);
    float curl=v+.217*mark+.089*spray+.057*ripple;
    float cap=feather(.056,abs(curl-.937))+.87*feather(.04,abs(curl-.558));
    amount=smoothstep(.54,.92,lace+.247*cap);
    alpha=smoothstep(.641,.917,lace+.18*cap)*smoothstep(.018,.26,v)*(1.-smoothstep(.76,1.,v));
  }else{
    float lip=v+.364*(spray-.55)+.284*(mark-.452);
    float plume=smoothstep(.538,.804,lip);
    amount=clamp(plume+.744*smoothstep(.635,.941,lace)+.08*spray,0.,1.);
    alpha=(.393+.617*amount)*smoothstep(.042,.225,lace-.771*v);
    alpha*=1.-smoothstep(.801,1.,v);
  }
  gl_FragColor=vec4(mix(water,foam,amount),alpha*weight);
  #include <colorspace_fragment>
}
`

function crown(yaw: number, age: Clock) {
  const sheets = new Draw()
  for (let k = 0; k < 3; ++k) sheets.sheet(164, k === 2 ? 2 : 7, (u,v) => [u,v,k], 0xffffff)
  const g = sheets.geometry(), pulse = { value: 0 }
  g.boundingSphere = new T.Sphere(V(), 11.24)
  const mesh = new T.Mesh(g, new T.ShaderMaterial({
    uniforms: { age, pulse, uHour: skyPhase },
    transparent: true, depthWrite: false, side: T.DoubleSide, forceSinglePass: true,
    vertexShader: foamVertex, fragmentShader: foamFragment
  }))
  mesh.name = 'Breach foam'
  mesh.rotation.y = yaw
  mesh.renderOrder = 2
  return { mesh, pulse }
}

function droplets({ track, speed, forward, side }: Course, age: Clock, foam: ReturnType<typeof crown>) {
  const draw = new T.InstancedBufferGeometry()
  const seeds: number[] = [], motions: number[] = [], cuts: number[] = []
  const rng = random(37712)
  function drop(p: T.Vector3, v: T.Vector3, birth: number, seconds: number, width: number, type = 0) {
    seeds.push(p.x,p.y,p.z,birth)
    motions.push(v.x,v.y,v.z,seconds)
    cuts.push(width, type, rng())
  }
  const pose = new T.Object3D()
  for (let i = 0; i < 154; ++i) {
    const t = riseAt + .71 + rng()*9.27
    track(t,pose)
    const p = V((rng()-.5)*1.81, 1.085, .66-rng()*2.23).applyMatrix4(pose.matrix)
    const v = forward.clone().multiplyScalar(-.14*speed).addScaledVector(side, (rng()-.5)*2.1)
    v.y = .49 + rng()*1.86
    drop(p,v,t,1.26+rng()*1.58,.014+.054*rng()**2.41,1)
  }
  const stars = cuts.length / 3
  for (let i = 0; i < 317; ++i) {
    // Gravity combs the water from the trailing edges after takeoff.
    const s = rng(), t = riseAt + .26 + 4.36*s*s
    track(t,pose)
    const p = V((rng()-.5)*2.19, -.57 - rng()*.31, .61-rng()*3.76).applyMatrix4(pose.matrix)
    const v = forward.clone().multiplyScalar(speed*(.16+.64*rng()))
    v.addScaledVector(side, (rng()-.5)*3.1)
    v.y = .56 + 1.33*rng() - 1.57*s
    drop(p,v,t,1.77,(.018+.043*rng()**2)*(1-.51*s))
  }
  const rain = cuts.length / 3
  // Several drops share each launch direction, like flicks from one brush.
  // Both sprays use the same ballistic paths, anchored to different impacts.
  for (let i = 0; i < 204; ++i) {
    const a = TAU*rng(), r = 1.18 + rng()*1.68
    const direction = side.clone().multiplyScalar(cos(a)).addScaledVector(forward, sin(a))
    const origin = direction.clone().multiplyScalar(r)
    const birth = -.91 + 1.85*rng()
    const impact = 2.67 + 5.91*rng()**.78
    const out = 1.88 + 2.52*rng()
    for (let j = 0; j < 8; ++j) {
      const p = origin.clone().addScaledVector(side, .36*(rng()-.5))
      p.y = .012
      const v = direction.clone().multiplyScalar(out * (.83+.341*rng()))
      v.addScaledVector(forward, .43 - 1.75*rng())
      v.y = impact * (.84+.29*rng())
      drop(p,v,birth+rng()*.216,v.y*.206,.011+.052*rng()**2.38,2)
    }
  }
  draw.setAttribute('position', new T.Float32BufferAttribute([-1,-1,0,1,-1,0,1,1,0,-1,1,0],3))
  draw.setIndex([0,1,2,0,2,3])
  draw.setAttribute('originBorn', new T.InstancedBufferAttribute(new Float32Array(seeds),4))
  draw.setAttribute('speedLife', new T.InstancedBufferAttribute(new Float32Array(motions),4))
  draw.setAttribute('shape', new T.InstancedBufferAttribute(new Float32Array(cuts),3))
  const all = cuts.length / 3
  const bounds = draw.boundingSphere = new T.Sphere(V(),16)
  const mesh = new T.Mesh(draw, new T.ShaderMaterial({
    uniforms: { age, uHour: skyPhase, pulse: foam.pulse, origin: { value: foam.mesh.position } },
    transparent: true, depthWrite: false,
    vertexShader: `
      uniform float age,pulse;
      uniform vec3 origin;
      attribute vec4 originBorn,speedLife;
      attribute vec3 shape;
      varying vec2 disk;
      varying vec3 ink;
      void main(){
        bool splash=shape.y>1.5;
        float gold=shape.y==1.?1.:0.;
        float t=(splash?pulse:age)-originBorn.w;
        float u=t/speedLife.w;
        if(u<=0.||u>=1.){
          gl_Position=vec4(3.,3.,3.,1.);
          return;
        }
        float g=mix(9.81,.512,gold);
        vec3 v=speedLife.xyz;
        vec3 p=originBorn.xyz+t*(v-vec3(0.,.5*g*t,0.));
        if(splash)p+=origin;
        vec4 mv=modelViewMatrix*vec4(p,1.);
        vec2 path=(mat3(viewMatrix)*(v-vec3(0.,g*t,0.))).xy;
        vec2 dir=normalize(mix(path,vec2(0.,1.),gold)+vec2(.00001));
        float shine=.5+.5*cos(13.*t+shape.z*17.);
        float ratio=mix(1.+length(path)*.187,1.423,gold);
        float size=shape.x*(1.+gold*(.24+shine*.89));
        mv.xy+=size*(vec2(dir.y,-dir.x)*position.x+ratio*dir*position.y);
        gl_Position=projectionMatrix*mv;
        disk=position.xy;
        ink=vec3(gold,shine,smoothstep(0.,.091,u)*(1.-smoothstep(.684,1.,u)));
      }`,
    fragmentShader: `
      ${atmosphere}
      varying vec2 disk;
      varying vec3 ink;
      void main(){
        float d=length(disk);
        float bead=1.-smoothstep(.525,.972,d);
        float crossLight=exp(-13.*min(abs(disk.x),abs(disk.y))-1.57*d);
        float mask=mix(bead,2.89*crossLight+.24*bead,ink.x);
        vec3 white=mix(vec3(1.061,1.242,1.31),vec3(1.44,1.03,.763),sunsetAmount());
        white=mix(white,vec3(.532,.971,1.52),nightAmount());
        vec3 tint=mix(white,vec3(1.84,1.16,.327),ink.x);
        gl_FragColor=vec4(tint,clamp(mask*ink.z*(.68+.32*ink.y),0.,1.));
        #include <colorspace_fragment>
      }`
  }))
  mesh.name = 'Airborne rain'
  mesh.renderOrder = 3
  function fire(t: number, head: T.Vector3) {
    const pulse = foam.pulse.value
    const impact = pulse > -.92 && pulse < 3.23
    mesh.visible = impact || t > riseAt && t < diveAt
    draw.instanceCount = impact ? all : t < 8.9 ? rain : stars
    bounds.center.copy(impact ? foam.mesh.position : head)
    bounds.radius = 14 + 3.3 * speed
  }
  return { mesh, fire }
}

/** The mouth of the dive and the tail of the splash use a single clock. */
export function skyRay(w: World, begin: T.Vector3, end: T.Vector3, delay = 0,
  sing?: (position:T.Vector3, age:number)=>void): Update {
  const path = course(begin, end)
  const age = { value: 0 }, gaze = { value: new T.Vector2() }, lid = { value: 1 }
  const poseAge = { value: 0 }
  const body = new T.Mesh(sculpture(), new T.ShaderMaterial({
    uniforms: { age, poseAge, gaze, lid, key: { value: lightDirection }, uHour: skyPhase },
    side: T.DoubleSide, vertexShader: skinVertex, fragmentShader: skinFragment
  }))
  body.name = 'Skyray'
  const sail = veils(path,age), foam = crown(path.yaw,age)
  const spray = droplets(path,age,foam)
  const points = [riseAt,diveAt].map(t => {
    path.track(t,body)
    return body.position.clone().setY(0)
  })
  const local = V(), inverse = new T.Matrix4()
  const group = new T.Group()
  group.name = 'A passing skyray'
  group.add(body,sail.mesh,foam.mesh,spray.mesh)
  group.visible = false
  w.root.add(group)
  return (time,dt,eye,poseTime=time) => {
    const t = age.value = ((time + delay) % period + period) % period
    group.visible = t < diveAt + 6
    if (!group.visible) {
      sing?.(body.position,-1)
      return
    }
    // The last fin clears the sea 1.11 s after the centre. Allow for
    // swells and the held frame on the dive. Fix the blend per drawing
    // so a growing hold cannot pull the fin backwards during takeoff.
    const drawing=t-(time-poseTime)
    const air=smooth(1.5,2.2,Math.min(drawing-riseAt,diveAt-drawing))
    poseAge.value=t-(time-poseTime)*air
    path.track(t,body)
    sing?.(body.position,11.4*t/diveAt)
    body.visible = t < flight
    sail.mesh.visible = t < flight + 2
    if (sail.mesh.visible) sail.wave(t,body.position)
    local.copy(eye).applyMatrix4(inverse.copy(body.matrix).invert()).normalize()
    gaze.value.set(-local.z*.056, local.y*.049)
    lid.value = smooth(.01,.163,abs(t-5.16)) * smooth(.01,.129,abs(t-10.38))
      * smooth(diveAt-.04,diveAt-.96,t)
    const index = t < flight*.5 ? 0 : 1
    const pulse = foam.pulse.value = t - (index === 0 ? riseAt : diveAt)
    foam.mesh.visible = pulse > -1.11 && pulse < 5.94
    foam.mesh.position.copy(points[index])
    spray.fire(t,body.position)
    if (pulse >= 0 && pulse < dt) w.sound('splash', points[index])
  }
}
