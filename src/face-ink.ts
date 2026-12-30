import {atmosphere} from './atmosphere.ts'
import {airlight} from './airlight.ts'
import {eyeStage} from './face-eye.ts'
import {illustrate} from './face-opal.ts'

// Keep the exposure of a face and its clothing together across the door
// and through sea spray. Printed model sheets move the house out of range.
export const portraitLight=`
${atmosphere}
${airlight}
varying vec3 portraitWorld;
uniform vec4 uHouse;
vec3 finishPortrait(vec3 pigment,vec3 key) {
  vec3 indoors=portraitWorld-uHouse.xyz;
  float cabin=(1.-smoothstep(2.27,3.14,length(indoors.xz)))
    *smoothstep(-.19,.13,indoors.y)*(1.-smoothstep(2.,3.52,indoors.y));
  float night=nightAmount();
  vec3 late=mix(pigment,pigment*vec3(1.04,.736,.55),sunsetAmount());
  vec3 paint=mix(late,late*vec3(.199,.324,.554)+vec3(.005,.011,.029),night);
  paint+=pigment*vec3(.219,.132,.063)*cabin*(1.+1.23*night);
  return islandAir(paint,portraitWorld,key);
}
`

// Rest coordinates are in millimetres. The eye aperture, freckles and
// jaw lines live on the face mesh, so they survive a turn or a reaction.
export const faceVertex = `
varying vec3 portraitWorld;
varying vec3 pFace, nFace, faceLight, faceView;
varying vec3 penNormal,localNormal;
varying float earFold;
uniform vec3 uDaySun;
uniform vec4 uMouth, uEyes;
uniform float uPerson;
uniform vec2 uMood;
${eyeStage}
`
export const deform = `
pFace=position*1000.;
earFold=step(1.5,uv.x);
vec3 cheek=normalize((pFace-vec3(0.,151.,-12.))*vec3(.996,.72,1.));
float guide=(.38+.572*smoothstep(24.,97.,pFace.z))*(1.-earFold);
vec3 drawnNormal=normalize(mix(normal,cheek,guide));
nFace=transformNormalByInverseViewMatrix(normalMatrix*drawnNormal,viewMatrix);
// Each basis direction is normalized separately. Changing height or
// shoulder width in the studio must not displace the nose stroke.
mat3 head=mat3(normalize(modelMatrix[0].xyz),normalize(modelMatrix[1].xyz),normalize(modelMatrix[2].xyz));
mat3 cameraHead=mat3(normalize(modelViewMatrix[0].xyz),normalize(modelViewMatrix[1].xyz),normalize(modelViewMatrix[2].xyz));
faceLight=uDaySun*head;
vec3 eyeVector=isOrthographic?vec3(0.,0.,1.):-normalize(modelViewMatrix[3].xyz+.133*modelViewMatrix[1].xyz);
// Measure yaw once at the head pivot. Per-pixel view vectors pull the
// corners of a drawn line together when the camera comes close.
faceView=eyeVector*cameraHead;
penNormal=normalize(normalMatrix*normal);
localNormal=normal;
float jaw=(1.-smoothstep(48.,97.,pFace.y))*smoothstep(-22.,75.,pFace.z);
transformed.y-=jaw*.008*uMouth.x;
transformed.z-=jaw*.002*uMouth.x;
float lips=smoothstep(59.,97.,pFace.z)*(1.-smoothstep(7.,38.,abs(pFace.x)));
float mouthY=74.+3.2*(1.-step(.25,abs(uPerson-4.)))-3.*(1.-step(.25,abs(uPerson-6.)))+2.*step(6.5,uPerson);
float openSmile=1.-smoothstep(1.7,12.5,abs(pFace.y-mouthY));
transformed.z+=lips*uMouth.x*(.0011-.008*openSmile);
vec2 pad=vec2((abs(pFace.x)-53.)*.96,pFace.y-125.);
float rise=(1.-smoothstep(7.,56.,length(pad)))*smoothstep(41.,84.,pFace.z);
float lift=rise*(uEyes.w+.29*uEyes.z+.11*uMouth.x);
transformed.y+=.00285*lift;
transformed.z+=.00154*lift;
float eyeLid=length(vec2((abs(pFace.x)-44.)*.64,pFace.y-158.));
transformed.z+=(1.-smoothstep(1.,21.,eyeLid))*.00177*uEyes.z*step(60.,pFace.z);
if((uPerson>3.5 || uPerson<.5)&&earFold<.5&&pFace.z>57.&&pFace.y>106.&&pFace.y<215.){
  float side=sign(pFace.x);
  vec2 a=socket(side,faceView.x);
  float u=(abs(pFace.x)-a.x)/a.y;
  vec2 bounds=eyeBounds(u,side);
  transformed.z+=.001*eyelidLift(u,pFace.y,bounds);
}
portraitWorld=(modelMatrix*vec4(transformed,1.)).xyz;
`

export const features = `
varying vec3 pFace, nFace, faceLight, faceView;
varying vec3 penNormal,localNormal;
varying float earFold;
uniform vec2 uMood;
uniform vec4 uMouth, uEyes;
uniform vec3 uDaySun, uIris, uBrow, uCrease;
uniform float uPerson, uHairline, uCustom, uPrint;
${portraitLight}
float paintIn(float d,float a) {return 1.-smoothstep(-a,a,d);}
// Finite slope at the end of an arc avoids a bright isolated corner
// when the aperture closes or the mouth narrows in speech.
float apertureArc(float q,float ease){
  float t=max(0.,1.-q*q);
  return t*pow(.063+(.937*t),ease-1.);
}
float radial(vec2 q,vec2 radii,float a){
  return paintIn((length(q/radii)-1.)*min(radii.x,radii.y),a);
}
float shortLine(vec2 p,vec2 a,vec2 b,float size,float aa){
  vec2 d=b-a;
  float q=clamp(dot(p-a,d)/max(dot(d,d),.001),0.,1.);
  return paintIn(length(p-a-d*q)-size*(1.-q*.84),aa);
}
// Shade the bridge from the sculpt's local slope. A small broken stroke
// sits on the far plane and gives way to the silhouette near profile.
vec3 nosePlane(vec3 skin,float aa,vec3 crease,vec3 ink,float height,float breadth){
  vec3 n=normalize(localNormal), l=normalize(faceLight);
  vec2 tip=vec2(pFace.x/breadth,pFace.y-height);
  float yaw=faceView.x;
  float angle=abs(yaw);
  float turn=smoothstep(.093,.546,angle);
  float profile=1.-smoothstep(.612,.953,angle);
  float side=sign(yaw);
  float facing=clamp(dot(n,faceView),0.,1.);
  float steep=smoothstep(.03,.57,-side*n.x);
  float outer=.58+.44*steep-.24*facing;
  // A broad half-tone ties the bridge to the nose even on axis.
  float keySide=mix(-1.,1.,smoothstep(-.164,.164,l.x));
  float retreat=smoothstep(.014,.62,-keySide*n.x);
  vec2 plane=vec2(tip.x+keySide*(4.92-.19*tip.y),tip.y-6.21);
  float lengthwise=exp(-.053*plane.x*plane.x-.0028*plane.y*plane.y);
  skin=mix(skin,crease,lengthwise*(.058+.269*retreat));
  float slope=exp(-.121*tip.x*tip.x-.0097*(tip.y-4.17)*(tip.y-4.17));
  skin+=slope*facing*vec3(.079,.061,.047);
  float root=tip.y-.8;
  float roll=exp(-.016*root*root);
  float ridge=(.83-5.37*roll-1.13*smoothstep(.34,7.84,tip.y))*side;
  float extent=smoothstep(-8.42,-4.73,tip.y)*(1.-smoothstep(3.74,11.27,tip.y));
  float pressure=.721+.363*steep;
  float stroke=paintIn(abs(tip.x-ridge)-pressure,aa+.24);
  float halo=paintIn(abs(tip.x-ridge)-1.93,aa+2.81);
  float strength=profile*turn*extent*outer;
  skin=mix(skin,crease,halo*strength*.39);
  skin=mix(skin,ink,stroke*strength*(.74+.26*steep));
  // Warm return underneath the septum, vanishing into the cheeks.
  vec2 cup=tip+vec2(2.51*l.x,5.83);
  float shade=exp(-.014*cup.x*cup.x-.076*cup.y*cup.y);
  float underside=smoothstep(.018,.57,-n.y);
  skin=mix(skin,crease,shade*(.114+.193*underside));
  vec2 wing=vec2(abs(tip.x),tip.y);
  float arch=wing.y+5.35+.089*(wing.x-7.4)*(wing.x-7.4)-.318*(wing.x-7.4);
  float mask=radial(vec2(wing.x-8.04,arch),vec2(2.1,.931),aa+.04);
  float notch=shortLine(wing,vec2(6.41,-5.59),vec2(9.97,-5.02),.979,aa+.12);
  float nostril=max(mask,notch);
  float wingShade=radial(wing-vec2(10.63,-3.13),vec2(3.64,2.83),aa+2.21);
  float ridgeLight=radial(wing-vec2(10.21,-1.83),vec2(3.2,1.04),aa+.93);
  skin=mix(skin,crease,wingShade*.129);
  skin+=vec3(.104,.057,.034)*ridgeLight*(.57+.43*facing);
  float nearWing=smoothstep(-.49,.128,yaw*sign(tip.x));
  float dissolve=(1.-.42*angle)*(.11+.89*nearWing);
  skin=mix(skin,ink,nostril*dissolve*(.454+.171*underside));
  vec3 h=normalize(faceView+l+vec3(.001));
  vec2 crown=tip-vec2(h.x*3.26,1.85+h.y*4.34);
  float point=radial(crown,vec2(2.57,1.63),aa+.81);
  float glint=pow(max(0.,dot(n,h)),18.);
  float warm=.56+.44*skin.r;
  skin+=vec3(.174,.127,.098)*point*warm*(.42+.58*glint);
  return skin;
}
// A fine variation in paint density, anchored to the cheeks. Bilinear
// interpolation and a footprint fade keep it quiet in a wide shot.
float speck(vec2 p) {
  vec3 v=fract(p.xyx*vec3(.1031,.103,.0973));
  v+=dot(v,v.yzx+33.33);
  return fract((v.x+v.y)*v.z);
}
float tintPaper(vec2 p) {
  vec2 k=floor(p), d=fract(p);
  d=d*d*(3.-2.*d);
  float a=mix(speck(k),speck(k+vec2(1,0)),d.x);
  float b=mix(speck(k+vec2(0,1)),speck(k+vec2(1)),d.x);
  return mix(a,b,d.y)-.5;
}
// The island has a broad moving map. On the portrait stage the same
// map covers only a few metres, with enough texels to resolve the fringe.
// Keep the disk fixed in light space when the camera pans across a face.
float shadeFromHair(){
  float cover=0.;
#if defined(USE_SHADOWMAP) && NUM_DIR_LIGHT_SHADOWS > 0 && defined(SHADOWMAP_TYPE_PCF)
  if(uPrint>.25) {
    vec3 q=vDirectionalShadowCoord[0].xyz/vDirectionalShadowCoord[0].w;
    vec3 a=dFdx(q);
    vec3 b=dFdy(q);
    float det=a.x*b.y-b.x*a.y;
    // Adjust each comparison to the tangent plane of the receiver.
    vec2 slope=vec2(a.z*b.y-b.z*a.y,a.x*b.z-b.x*a.z)*sign(det)/max(1.e-12,abs(det));
    slope*=min(1.,.64/max(1.e-6,length(slope)));
    float fall=smoothstep(143.,227.,pFace.y);
    vec2 texels=mix(11.8,6.4,fall)/directionalLightShadows[0].shadowMapSize;
    vec2 spoke=vec2(.851,.525);
    float seen=0., count=0.;
    for(int i=0;i<24;i++){
      float r=(float(i)+.32)/24.;
      vec2 offset=spoke*texels*sqrt(r);
      float z=q.z+dot(offset,slope)+directionalLightShadows[0].shadowBias-.00016;
      float weight=(1.-.83*r)*(1.-.51*r);
      seen+=weight*texture(directionalShadowMap[0],vec3(q.xy+offset,z));
      count+=weight;
      spoke=mat2(-.7373689,.6754903,-.6754903,-.7373689)*spoke;
    }
    cover=1.-seen/count;
  } else cover=.41*(1.-islandShadow());
#endif
  return cover;
}
// Paint the form beneath the ink. The cheek keeps a broad cel-like
// value, with a narrow lobe of cool sky light on the upward turn.
vec3 skinPlanes(vec3 colour,vec3 base,float cover){
  float x=abs(pFace.x),y=pFace.y;
  vec3 n=normalize(localNormal);
  vec3 l=normalize(faceLight);
  vec3 h=normalize(faceView+l+vec3(.0001));
  vec3 bound=normalize((pFace-vec3(0.,157.,7.))*vec3(1.,.64,1.));
  vec3 dome=normalize(mix(bound,n,.28));
  float face=(1.-earFold)*smoothstep(36.,109.,pFace.z);
  float warmth=smoothstep(0.,1.,base.r);
  float camera=clamp(dot(dome,h),0.,1.);
  float lid=radial(vec2(x-46.,y-173.),vec2(34.,14.),13.);
  float blush=radial(vec2(x-58.,y-119.),vec2(29.,17.),24.);
  float chin=radial(vec2(x,y-49.),vec2(19.,11.),13.);
  float plane=dot(dome,l);
  float cheek=smoothstep(-.146,.84,plane);
  float form=smoothstep(-.332,.599,dot(n,l));
  float shade=1.-smoothstep(-.27,.51,plane);
  float mask=face*(.62+.38*uPrint);
  colour*=mix(vec3(1.),vec3(.817,.767,.822),mask*shade);
  // A broad roll between cheek and chin, a shorter warm return at
  // the jaw and an opposing cool fill where it meets the open sky.
  float barrel=smoothstep(-.372,.872,dot(dome,normalize(l+vec3(.0001,.16,.121))));
  float softShadow=(1.-barrel)*mask;
  float hollow=radial(vec2(x-55.,y-93.),vec2(33.,19.),26.);
  float blushPad=radial(vec2(x-55.,y-117.),vec2(28.,17.),22.);
  colour*=mix(vec3(1.),vec3(.861,.721,.742),softShadow*(.78+.22*hollow));
  colour*=mix(vec3(1.),vec3(1.067,1.027,.959),barrel*mask);
  float returnLight=(.52+.48*shade)*mask*smoothstep(.036,.654,-dome.y);
  colour+=blushPad*mask*barrel*(.44+.56*warmth)*vec3(.038,.025,.027);
  colour+=returnLight*vec3(.009,.015,.031)*(.5+.5*warmth);
  float rim=pow(max(0.,1.-abs(dot(dome,faceView))),2.7);
  vec3 key=vec3(.047,.042,.037)*pow(camera,11.);
  vec3 sheen=vec3(.066,.064,.077)*pow(camera,31.);
  colour+=mask*(1.-cover)*(.58+.42*warmth)
    *(key*(.86*blush+.49*lid+.45*chin)+sheen*(.61*blush+.32*chin));
  float nose=radial(vec2(x,y-116.),vec2(14.,24.),9.);
  float bridge=nose*mask;
  float lower=smoothstep(-.4,.12,n.y);
  float highlight=pow(max(dot(n,h),0.),31.)*smoothstep(.51,.93,n.z);
  colour*=mix(vec3(1.),vec3(.889,.774,.752),bridge*(1.-form*lower));
  colour+=bridge*(1.-cover)*vec3(.084,.071,.063)*highlight;
  // Warm reflected light in the lobe and a soft penumbra behind the coil.
  float pinna=smoothstep(-.58,.32,dot(n,l));
  colour*=mix(vec3(1.),vec3(.819,.594,.481),earFold*(1.-pinna));
  colour+=vec3(.053,.027,.021)*earFold*pinna*warmth;
  float turn=smoothstep(49.,110.,x)*smoothstep(64.,153.,y);
  float roots=(1.-step(398.,uHairline));
  float wrap=(1.-cheek)*turn*(.24+.44*roots)*smoothstep(-29.,78.,pFace.z);
  colour*=mix(vec3(1.),vec3(.72,.51,.487),wrap*(1.-earFold));
  colour+=uPrint*vec3(.055,.063,.093)*rim*warmth*(1.-cover)*(.34+.66*face);
  return colour;
}
// A continuous, peach-coloured wrap sets off the painted eyes and ink.
// Let the true normals turn the ear rim and the underside of the jaw,
// and use a broad cheek plane beneath the eyes. Keep the shadow of the
// small nose independent from this boundary as the head turns.
vec3 complexion(vec3 base, float aa){
  vec3 n=normalize(nFace), plane=normalize(penNormal);
  vec3 l=normalize(faceLight);
  float sun=dot(n,normalize(uDaySun));
  float wrap=smoothstep(-.74,.96,.85*sun+.15*plane.y);
  float bend=clamp(l.x*.79,-.88,.88);
  float mask=smoothstep(.38,1.,abs(pFace.x*.0089-bend*.41));
  float temple=mask*smoothstep(68.,133.,pFace.y);
  float front=(1.-earFold)*smoothstep(32.,111.,pFace.z);
  // A warm terminator follows the underside of the jaw in world light.
  float under=(1.-smoothstep(-.82,-.41,n.y))*(1.-smoothstep(42.,112.,pFace.y));
  float jaw=(1.-smoothstep(-.76,-.61,n.y+.103*sun))*(1.-smoothstep(18.,51.,pFace.y));
  float cap=1.-smoothstep(76.,124.,pFace.y);
  float rim=1.-smoothstep(.07,.56,abs(plane.z));
  float edgeLight=smoothstep(-.65,.91,sun+.28*plane.y);
  vec3 lit=mix(vec3(.496,.247,.193),vec3(1.037,1.004,.975),.21+.79*wrap);
  lit=mix(lit,vec3(.971,.935,.88),front*.192);
  lit*=mix(vec3(1.),vec3(.697,.471,.377),under);
  lit*=mix(vec3(1.),vec3(.703,.533,.439),jaw);
  lit*=mix(vec3(1.),vec3(.798,.546,.475),.63*cap*(1.-smoothstep(-.72,-.23,plane.y)));
  lit*=mix(vec3(1.),vec3(.688,.478,.388),temple*.774);
  float sky=rim*rim*(.039+.184*edgeLight);
  float line=1.-smoothstep(.063,.166,abs(plane.z));
  vec3 fill=base*lit + sky*vec3(1.,.458,.254)*smoothstep(.012,.69,base.r);
  if((uPerson>3.5&&uPerson<5.5) || uPerson<.5){
    vec3 pinna=pFace-vec3(sign(pFace.x)*98.,130.,3.);
    float hollow=(1.-earFold)*exp(-dot(pinna*vec3(.0018,.00062,.00071),pinna));
    float turn=smoothstep(.16,.96,dot(normalize(nFace),uDaySun));
    float contour=(.71*temple*(1.-.41*turn)+.47*hollow)*(1.-earFold);
    fill*=mix(vec3(1.),vec3(.65,.378,.297),contour);
    float warm=(1.-earFold)*(.78+.22*turn);
    if(uPerson<.5) fill*=vec3(.991,.88,.764);
    else fill+=base*warm*vec3(.026,.049,.042);
  }
  fill*=1.-.12*line*(1.-smoothstep(.73,2.5,aa));
  return fill;
}

${eyeStage}
${illustrate}
vec3 drawFeatures(vec3 pigment){
  vec2 p=pFace.xy;
  float aa=clamp(.54*length(fwidth(p)),.191,6.);
  float lipAA=clamp(.54*length(vec2(fwidth(pFace.z),fwidth(p.y))),.19,5.);
  float cover=shadeFromHair();
  vec3 paint=skinPlanes(complexion(pigment,aa),pigment,cover);
  float keeper=1.-step(.2,abs(uPerson-1.));
  float pilot=1.-step(.2,abs(uPerson-3.));
  float jade=1.-step(.2,abs(uPerson-4.));
  float sable=1.-step(.2,abs(uPerson-5.));
  float rin=1.-step(.2,abs(uPerson-2.));
  float nao=1.-step(.2,abs(uPerson));
  float tough=sable+pilot, softened=nao+jade+sable;
  float smile=uEyes.w, blink=uEyes.z, wonder=uMood.x, worry=uMood.y;
  float x=abs(p.x), y=p.y, side=sign(p.x);
  float yaw=faceView.x;
  vec3 line=mix(vec3(.028,.009,.015),vec3(.019,.013,.024),jade+rin);
  vec3 crease=mix(mix(vec3(.338,.115,.079),vec3(.173,.056,.04),keeper),uCrease,uCustom);
  if(earFold<.5 && pFace.z>30.){
    float stipple=1.-smoothstep(.47,1.65,max(aa,lipAA));
    if(stipple>.001) {
      float arc=p.x+side*(111.-pFace.z)*.72*smoothstep(41.,94.,x);
      vec2 sheet=vec2(arc+y*.217,y-arc*.217);
      float paper=tintPaper(sheet*.631)+.529*tintPaper(sheet*1.12);
      float pool=tintPaper(sheet*.129+2.94);
      float sunMark=1.-smoothstep(-.443,-.321,paper+.15*pool);
      float where=radial(vec2(x-61.,y-122.),vec2(32.,19.),14.);
      float stain=(.087+.123*smile+.067*pool+.046*paper)*where;
      float hue=stipple*smoothstep(30.,71.,pFace.z);
      paint*=1.+hue*((.062+.047*sable)*paper-.103*where*sunMark*(.66+.34*sable));
      paint*=mix(vec3(1.),vec3(1.063,.589,.549),stain*hue);
    }
    float hairline=uHairline+4.*sin(.083*p.x+.2)+6.*sin(.044*p.x+uPerson*1.43);
    float fringe=smoothstep(hairline-21.-aa,hairline+9.+aa,y);
    float canopy=smoothstep(30.,69.,pFace.z)*(.76-.42*uPrint);
    paint*=mix(vec3(1.),vec3(.73,.491,.418),canopy*fringe);
    if(uPerson>5.5) paint=drawOpal(paint,aa,lipAA);
    if(uPerson<5.5 && y>111. && y<234. && x<103.){
      vec2 xy=vec2(x,y);
      float eyeCentre=44.2+2.4*keeper-1.1*rin+1.42*pilot+1.8*jade+1.4*sable;
      // The far eye gets a little extra width to compensate for perspective.
      float farEye=smoothstep(.23,.87,-side*yaw);
      float nearEye=smoothstep(.613,.98,side*yaw);
      eyeCentre+=4.32*nearEye;
      float width=(21.44+1.56*rin-.92*keeper+.43*jade-1.1*sable)*(1.+.16*farEye+.092*nearEye);
      if(softened>.5) {
        vec2 orbit=socket(side,yaw);
        eyeCentre=orbit.x;
        width=orbit.y;
      }
      float q=(x-eyeCentre)/(30.2+3.9*sable);
      float glance=side*uEyes.x, lift=uEyes.y*(1.-blink);
      float browBase=190.7+5.6*keeper-3.8*pilot-9.31*sable-3.25*jade-1.36*nao;
      float slant=4.62-4.47*jade-2.84*sable-2.12*nao+3.1*pilot-2.2*keeper+1.34*rin;
      float arch=slant*q-(7.94-2.21*jade-2.06*sable)*q*q-3.2*max(q,0.)*max(q,0.)+smile*(1.21-3.7*q);
      arch+=jade*(2.41*side-.81*side*q+.66*sin(q*3.64))-1.33*nao*side+.771*sable*side;
      float eyebrow=browBase+arch+uMouth.w*(3.4+1.2*side)
        +(7.7-4.1*q-1.6*q*q+.93*side)*wonder
        +(5.3-13.9*q-2.9*q*q+side*1.96)*worry
        +.84*side+2.43*lift+1.15*glance-1.22*blink;
      float browWeight=2.12+1.04*nao+3.6*keeper+1.39*pilot+1.51*sable+.36*jade;
      float pressure=1.-.163*q-.16*q*q;
      float terminal=mix(-1.04,-.88,tough);
      float root=smoothstep(terminal-aa*.031,terminal+.173+aa*.026,q);
      float tail=1.-smoothstep(.098+.17*keeper,1.099+aa*.029,q);
      float taper=root*tail;
      float brow=paintIn(abs(y-eyebrow)-browWeight*pressure*taper,aa)*smoothstep(.012,.22,taper);
      brow*=1.-pilot*paintIn(abs(p.x+59.+.38*(y-eyebrow))-1.44,aa);
      vec3 browColour=mix(mix(vec3(.104,.032,.014),line,rin),vec3(.119,.095,.083),keeper);
      browColour=mix(browColour,mix(line,uBrow,.62),uCustom);
      if(softened>.5){
        vec3 warm=mix(vec3(.123,.036,.017),vec3(.071,.019,.014),sable);
        browColour=mix(browColour,warm,.54-.27*sable);
        float root=y-eyebrow+3.74;
        paint=mix(paint,crease,.217*exp(-.037*root*root)*taper);
        float flicks=sin(54.*q-.71*(y-eyebrow)+1.8*sin(5.19*q));
        browColour*=1.+.091*flicks*(1.-smoothstep(.61,1.36,aa));
        float grain=paintIn(abs(y-eyebrow-1.09+.61*sin(4.13*q))- .64,aa);
        browColour+=vec3(.047,.019,.008)*grain;
        float nick=paintIn(abs(p.x-61.63-.55*(y-eyebrow))-.91,aa);
        brow*=1.-.95*sable*nick;
      }
      paint=mix(paint,browColour,brow);
      if(pilot>.5){
        float tense=shortLine(xy,vec2(18.,184.+wonder*8.),vec2(13.,189.+wonder*8.),.96,aa);
        paint=mix(paint,crease,tense*(.73-.41*smile));
      }
      if(keeper>.5){
        float silver=paintIn(abs(y-eyebrow-2.7+1.5*sin(q*6.))-.92,aa)*smoothstep(-.74,-.4,q);
        float tuft=paintIn(abs(y-eyebrow+1.6-1.7*sin(q*5.-1.))-.6,aa)*(1.-smoothstep(.14,.72,q));
        paint=mix(paint,mix(vec3(.472,.406,.326),uBrow+vec3(.12,.11,.097),uCustom),brow*max(silver,.68*tuft)*.57);
        paint=mix(paint,crease,.45*shortLine(xy,vec2(34.,217.),vec2(79.,214.),.95,aa));
        paint=mix(paint,crease,.32*shortLine(xy,vec2(25.,222.),vec2(59.,223.),.72,aa));
      }

      // One aperture clips the sclera, iris and gleam. The lower contour
      // is described by the colour change alone except at the outer corner.
      float u=(x-eyeCentre)/width;
      float shape=apertureArc(u,.537+.122*tough+.066*keeper-.027*wonder);
      float slope=.96+1.48*rin-2.56*keeper+1.39*tough-1.8*worry;
      float axis=156.2+slope*u+lift*(2.11+.4*glance)+1.28*wonder;
      float up=16.14+2.31*jade+1.92*rin-4.42*keeper-3.63*tough;
      float down=11.93+4.14*jade+1.23*rin-4.91*keeper-3.58*tough;
      float hi=axis+shape*(up+(1.42+.62*rin)*u-1.69*smile+1.73*lift
        +4.31*wonder+(.863-4.1*u)*worry);
      float lo=axis-shape*(down-5.3*smile+.35*u-.64*lift+1.87*wonder-.93*worry);
      float shut=axis+shape*(-2.4+9.7*smile);
      hi=mix(hi,shut,blink);
      lo=mix(lo,shut,blink);
      if(softened>.5) {
        vec2 lids=eyeBounds(u,side);
        hi=lids.x;
        lo=lids.y;
      }
      float edge=abs(u)*width-width;
      float pressureAA=aa*(1.+.62*smoothstep(.73,1.,abs(u)));
      float aperture=paintIn(max(max(y-hi,lo-y),edge),pressureAA)*(1.-smoothstep(.817,.998,blink));
      vec3 sclera=mix(vec3(.971,.904,.803),vec3(.866,.816,.811),jade);
      float shade=paintIn(hi-y-3.3,aa+1.06);
      sclera=mix(sclera,sclera*vec3(.752,.689,.716),shade);
      sclera=mix(sclera,crease,.074*smoothstep(.66,1.,abs(u)));
      if(softened>.5) {
        float occluded=smoothstep(-12.1,-.67,y-hi);
        float sideFalloff=smoothstep(.56,1.,abs(u));
        vec3 ivory=mix(vec3(.836,.782,.729),vec3(.562,.338,.313),sideFalloff*.58);
        sclera=mix(ivory,vec3(.406,.405,.488),.84*occluded);
        sclera*=1.-.114*smoothstep(.2,.98,abs(u));
      }
      float rx=(9.68+.49*nao+.33*rin+2.11*jade-2.54*keeper-1.63*tough+2.74*sable-.39*wonder)*(1.-.12*abs(glance));
      float ry=13.04-.38*nao+1.43*jade+1.39*rin-3.67*keeper-1.65*tough+1.34*sable+.44*wonder;
      // A small optical shift simulates the front of a convex eye.
      // Keep all four layers in this same coordinate system.
      float drift=softened*(1.-smoothstep(.064,.41,length(uEyes.xy)))*(1.-smoothstep(.47,.84,abs(yaw)));
      vec2 eye=vec2(p.x-side*(eyeCentre-1.31-.61*sable)-(9.8-keeper)*uEyes.x+(4.59-6.82*drift-10.69*softened*nearEye)*yaw,
                    y-159.4+3.97*jade+1.74*nao+3.72*sable-3.66*drift*faceView.y-(6.89-keeper)*lift-glance*slope*.44-1.37*wonder);
      eye/=vec2(rx*(1.+.15*farEye),ry);
      float d=length(eye);
      float footprint=aa/rx;
      vec3 colour=mix(vec3(.344,.112,.031),vec3(.105,.058,.085),rin);
      colour=mix(mix(colour,vec3(.31,.155,.064),keeper),uIris,uCustom);
      colour=mix(colour,uIris,jade+sable);
      vec3 pupil=mix(vec3(.021,.008,.012),vec3(.013,.028,.032),jade);
      float lower=1.-smoothstep(-.67,.99,eye.y);
      vec3 iris=mix(pupil,colour,.31+.89*lower);
      iris=mix(iris,pupil,.79*smoothstep(.82-footprint,.96+footprint,d));
      float irisCore=radial(eye-vec2(.01,.131),vec2(.433,.516-.082*jade-.041*sable),footprint);
      iris=mix(iris,pupil,irisCore);
      float bounce=paintIn(abs(d-.721)-.087,footprint)*smoothstep(.096,.586,-eye.y);
      iris+=bounce*(.17+.083*jade)*colour;
      if(softened>.5) {
        // Radial pigment is fixed to the iris. The two reflections have
        // independent parallax on the front and back of the cornea.
        vec3 hue=colour/max(.053,max(colour.r,max(colour.g,colour.b)));
        vec3 honey=mix(vec3(.481,.192,.053),vec3(.311,.264,.131),jade);
        honey=mix(honey,hue*.53,.437);
        vec3 light=mix(hue,vec3(.988,.943,.782),.51);
        float field=smoothstep(.07,.74,-eye.y)*(1.-smoothstep(.709,.958,d));
        float ring=paintIn(abs(d-.562)-.034,footprint);
        float theta=atan(eye.y,eye.x+.00001);
        float rods=sin(24.*theta+4.12*d+1.42*sin(7.*theta))*.72+.28*sin(43.*theta-8.61*d);
        float fading=1.-smoothstep(.069,.172,footprint);
        float fibres=fading*smoothstep(.461,.56,d)*(1.-smoothstep(.757,.948,d));
        iris+=light*(.023+.049*rods)*fibres*(.43+.49*field);
        iris+=ring*light*(.052+.097*field)*fading;
        vec2 horizon=eye-vec2(-.116*yaw-.177*faceLight.x,-.631+.097*lift);
        float water=radial(horizon,vec2(.553,.248),footprint+.217);
        float caustic=paintIn(abs(d-.711)-.057,footprint);
        iris+=field*(honey*(.31+.418*caustic+.443*water)+colour*.263);
        float shade=smoothstep(-8.4,-.67,y-hi);
        iris*=mix(vec3(1.),vec3(.683,.666,.821),shade);
        vec2 fleck=eye-vec2(-.401*side,-.359);
        float glimmer=radial(fleck,vec2(.064,.104),footprint);
        iris+=vec3(.493,.369,.214)*glimmer*(1.-smoothstep(.094,.218,footprint));
      }
      vec2 glint=vec2(.203-.125*uEyes.x+(.187*faceLight.x+.199*yaw)*softened,.413-.102*lift+.082*faceLight.y);
      float beam=radial(eye-glint,vec2(.187-.04*softened,.164-.022*softened),footprint);
      if(softened>.5){
        float sparkle=radial(eye-glint+vec2(.184,.142),vec2(.055,.058),footprint);
        vec2 deep=eye-glint+vec2(.52,.023);
        float crest=radial(deep,vec2(.121,.091),footprint)*.164;
        vec2 bloom=eye-glint;
        iris+=vec3(.082,.113,.164)*exp(-10.8*dot(bloom,bloom));
        iris+=vec3(.702,.837,.963)*crest;
        beam=max(beam,.79*sparkle*(1.-smoothstep(.071,.184,footprint)));
      }
      iris=mix(iris,vec3(1.17,1.16,1.194),beam*(1.-.81*smoothstep(1.63,4.19,aa)));
      paint=mix(paint,mix(sclera,iris,paintIn(d-1.,footprint)),aperture);

      if(softened>.5) {
        float span=1.-smoothstep(.71,1.029,abs(u));
        float offset=y-hi-5.08-.91*u;
        float upperFold=paintIn(abs(offset-1.56)-.64,aa+.17);
        float rolling=exp(-.071*offset*offset);
        float exposed=paintIn(hi-y,pressureAA);
        paint=mix(paint,crease,(.26*rolling+(.31+.14*nao)*upperFold)*span*exposed*(1.-.62*blink));
        paint+=vec3(.064,.047,.021)*span*exp(-.19*(offset-3.62)*(offset-3.62));
        float lower=paintIn(abs(y-lo+.18)-.45,aa);
        paint=mix(paint,crease,lower*.581*span*(1.-blink));
        float wet=paintIn(abs(y-lo+1.23)-.494,aa)*span;
        float spark=radial(vec2((u+.12-.42*side*faceLight.x)*width,y-lo+1.21),vec2(6.67,1.71),aa);
        paint+=vec3(.214,.164,.131)*wet*(.41+1.04*spark)*(1.-blink);
        float corner=radial(vec2((u+1.)*width,y-hi+.79),vec2(1.72,1.13),aa);
        paint=mix(paint,crease,.381*corner*(1.-blink));
        float lipSkin=y-lo+3.77+u;
        float inner=1.-smoothstep(.28,.86,abs(u-.15));
        paint=mix(paint,crease,.248*inner*paintIn(abs(lipSkin)-.682,aa));
        paint+=vec3(.067,.041,.028)*inner*paintIn(abs(lipSkin+1.37)-.756,aa);
        if(nao>.5) {
          float laugh=shortLine(xy,vec2(68.7,153.78),vec2(76.19,152.13-1.04*smile),.731,aa);
          laugh+=shortLine(xy,vec2(65.19,150.11),vec2(72.54,146.87),.842,aa);
          float hollow=paintIn(abs(lipSkin+3.13)-.642,aa)*inner;
          paint=mix(paint,crease,(.26+.19*smile)*laugh+.237*hollow);
        }
      }
      float weight=(1.56+.18*jade+.24*nao+.41*sable-.24*keeper+.18*rin)
        *(.46+.54*smoothstep(-1.,-.29,u))*(1.-.36*smoothstep(.66,1.,u));
      float upper=paintIn(abs(y-hi-.66)-weight,pressureAA)*paintIn(edge-.11,aa);
      float corner=paintIn(abs(y-lo)-.486,aa)*paintIn(edge,aa)
        *smoothstep(.62,.98,u);
      float reach=eyeCentre+width;
      float tip=axis+(.34+.64*smile)*blink;
      vec2 base=vec2(reach-1.2,tip+(.335*up+1.6*wonder)*(1.-blink));
      float lash=shortLine(xy,base,base+vec2(4.76,2.22),1.16,aa);
      lash=max(lash,shortLine(xy,base-vec2(-.73,3.57),base+vec2(4.41,-2.27),.89,aa));
      float upperInk=max(max(upper,corner*.42),lash*(1.-blink)*(nao+rin));
      paint=mix(paint,line,upperInk);
      float fold=paintIn(abs(y-hi-5.74+1.28*u)-.73,aa)*smoothstep(-.96,-.71,u)*(1.-smoothstep(-.57,.22,u));
      paint=mix(paint,crease,fold*(.37+.32*tough)*(1.-blink*.67)*(1.-softened));
      if(keeper>.5) {
        float creaseA=paintIn(abs(y-lo+6.3)-.81,aa)*smoothstep(-.8,-.3,u)*(1.-smoothstep(.4,1.,u));
        float creaseB=shortLine(vec2(x,y),vec2(72.,155.),vec2(87.,148.),1.25,aa);
        paint=mix(paint,crease,.65*max(creaseA,creaseB));
        float creaseC=shortLine(vec2(x,y),vec2(72.,152.),vec2(83.,140.),1.04,aa);
        float creaseD=paintIn(abs(y-lo+9.7)-.67,aa)*smoothstep(-.7,-.2,u)*(1.-smoothstep(.55,.97,u));
        paint=mix(paint,crease,.64*max(creaseC,creaseD));
      }
    }
    if(uPerson<5.5 && y<153.) {
      float flush=radial(vec2(x-58.,y-125.),vec2(29.,16.),aa+11.);
      paint=mix(paint,crease,.091*smile*flush);
      if(keeper>.5) {
        float j=clamp((98.-y)/35.,0.,1.);
        float draw=paintIn(abs(x-45.-12.*sin(j*1.71))-.93,aa);
        paint=mix(paint,crease,.51*draw*smoothstep(63.,70.,y)*(1.-smoothstep(95.,99.,y)));
        float sunspot=radial(vec2(x,y)-vec2(79.+3.*side,122.-4.*side),vec2(2.4,2.9),aa);
        sunspot=max(sunspot,radial(vec2(x,y)-vec2(69.+side,126.+side),vec2(1.7,1.2),aa));
        sunspot=max(sunspot,radial(vec2(x,y)-vec2(84.-side,117.+2.*side),vec2(1.1,1.7),aa));
        float cheekFold=shortLine(vec2(x,y),vec2(86.,142.),vec2(95.,117.),1.,aa);
        cheekFold=max(cheekFold,shortLine(vec2(x,y),vec2(67.,91.),vec2(76.,66.),.84,aa));
        paint=mix(paint,crease,max(.58*sunspot,.36*cheekFold));
      }
      if(x<31. && y>83.){
        float height=114.+nao-3.*keeper+4.*rin-4.*jade-2.*sable;
        float width=1.+.49*keeper+.17*sable+.07*pilot-.084*jade;
        paint=nosePlane(paint,aa,crease,line,height,width);
      }
      if(jade>.5) {
        float high=-.083*p.x+.00183*p.x*p.x;
        vec2 arc=vec2(p.x,y-high);
        float scar=radial(arc-vec2(-68.21,115.74),vec2(1.24,1.44),aa);
        scar=max(scar,radial(arc-vec2(-58.45,117.26),vec2(1.76,1.41),aa));
        scar=max(scar,radial(arc-vec2(-52.26,113.),vec2(.931,1.12),aa));
        scar=max(scar,radial(arc-vec2(-36.6,116.73),vec2(1.04),aa));
        scar=max(scar,radial(arc-vec2(28.37,119.66),vec2(.922,1.171),aa));
        scar=max(scar,radial(arc-vec2(49.24,120.21),vec2(1.31,1.01),aa));
        scar=max(scar,radial(arc-vec2(58.81,122.17),vec2(.956),aa));
        paint=mix(paint,mix(crease,line,.41),.727*scar);
      } else if(nao>.5) {
        float spots=radial(vec2(x,y)-vec2(65.+2.*side,128.+side),vec2(1.7,1.5),aa);
        spots=max(spots,radial(vec2(x,y)-vec2(53.,125.-1.8*side),vec2(1.32),aa));
        spots=max(spots,radial(vec2(x,y)-vec2(43.,130.+side),vec2(1.06),aa));
        spots=max(spots,radial(vec2(x,y)-vec2(59.,132.-side),vec2(1.09),aa));
        spots=max(spots,radial(vec2(x,y)-vec2(35.-2.*side,127.+2.*side),vec2(.82),aa));
        spots=max(spots,radial(vec2(x,y)-vec2(48.+2.*side,119.+side),vec2(.93),aa));
        spots=max(spots,radial(vec2(x,y)-vec2(73.+4.*side,133.-side),vec2(1.21),aa));
        spots=max(spots,radial(vec2(x,y)-vec2(15.+6.*side,124.+2.3*side),vec2(1.),aa));
        spots=max(spots,radial(vec2(x,y)-vec2(23.+6.*side,130.-1.1*side),vec2(1.03),aa));
        spots=max(spots,radial(vec2(x,y)-vec2(54.+3.*side,137.+side),vec2(.71),aa));
        spots=max(spots,radial(vec2(x,y)-vec2(69.+5.*side,120.-side),vec2(.92),aa));
        paint=mix(paint,mix(crease,line,.24),.78*spots);
      } else if(rin>.5) {
        paint=mix(paint,line,.79*radial(p-vec2(71.,139.),vec2(1.53),aa));
      } else if(pilot>.5) {
        float marks=shortLine(p,vec2(68.,134.),vec2(59.,123.),1.65,aa);
        marks=max(marks,shortLine(p,vec2(74.,133.),vec2(68.,126.),1.36,aa));
        paint=mix(paint,vec3(.96,.726,.488),.64*marks);
        // Short chin shadow and a handful of sun marks on the pilot.
        float stubble=1.44*sin(.59*p.x)+1.06*sin(1.32*p.x+.37)+.65*sin(2.32*p.x);
        float beard=paintIn(y-27.4+stubble-.007*x*x,aa)
          *paintIn(x-27.3+.24*stubble,aa+.94)*smoothstep(52.,91.,pFace.z);
        if(uHairline<400.)paint=mix(paint,mix(line,uBrow,.47),.87*beard);
        float spots=radial(vec2(x,y)-vec2(35.+5.*side,128.+side),vec2(1.32),aa);
        spots=max(spots,radial(vec2(x,y)-vec2(61.+side,129.-1.7*side),vec2(1.13,1.34),aa));
        spots=max(spots,radial(vec2(x,y)-vec2(48.,125.-side),vec2(.95),aa));
        spots=max(spots,radial(vec2(x,y)-vec2(21.-5.*side,125.+side),vec2(.97),aa));
        paint=mix(paint,mix(crease,line,.31),.73*spots);
      }
      // A fine corner-to-corner mouth in repose. Opening it exposes
      // the upper teeth first and then the darker lower plane and tongue.
      float speak=uMouth.x, rounded=uMouth.y;
      float mw=19.7+13.5*smile+keeper*7.-rin*1.2+pilot*5.8+nao*5.2
        +jade*1.8+sable*(6.68+2.23*speak)-speak*(1.3+rounded*6.9)+wonder*(sable*2.-2.6)-1.8*worry;
      // Slide the drawn mouth towards the near cheek in a turn. The
      // compressed far corner never crosses the nose or silhouette.
      float turnLip=smoothstep(.625,.987,abs(yaw));
      float shift=(36.9+3.7*sable)*turnLip;
      float lineAA=mix(aa,lipAA,turnLip);
      float m=(p.x-shift*sign(yaw))/mw;
      float edge=abs(m);
      float support=apertureArc(m,.67-.17*sable);
      float mouth=75.3+(.11+smile-worry*.685+jade*.186+sable*.109+.126*nao)*(-1.8+8.6*m*m)
        +m*(.37+1.46*jade+1.02*nao-.94*sable-1.94*worry)+keeper*(-4.)
        +.86*nao*sin(3.71*m)+.47*rin*cos(4.7*m)-pilot*(2.3+1.34*m)+1.63*jade-1.66*sable+.279*sable*sin(4.69*m)*support;
      mouth+=jade*(.67*sin(3.44*m)*support+.79*smoothstep(.73,1.,m));
      float hi=mouth+(5.32+rounded*1.1+1.7*smile+2.6*sable)*speak*support;
      float lo=mouth-(10.7+.85*sable+4.3*rounded)*speak*support;
      float inner=max(max(y-hi,lo-y),(edge-1.)*mw);
      float fill=paintIn(inner+.34,lineAA);
      float pressure=1.-.57*smoothstep(.63,1.03,edge)*(1.-speak*.62);
      float lineWidth=max(.751+.13*sable+.45*speak+.078*support,.89*lineAA);
      float outer=paintIn(inner-lineWidth*pressure,lineAA);
      vec3 lips=mix(vec3(.071,.011,.022),vec3(.504,.094,.091),paintIn(y-lo-4.2+6.*m*m,aa+.33));
      float teeth=paintIn(hi-y-(4.96+1.99*smile+1.4*sable)*speak,aa)
        *(1.-smoothstep(.583,.94,edge));
      lips=mix(lips,vec3(.974,.872,.747),teeth);
      if(softened>.5){
        // The upper lip splits gently at the philtrum. The lower
        // plane catches the sky along the centre of the mouth.
        float bow=1.-smoothstep(.09,.79,edge);
        float cupid=1.36*exp(-28.*(edge-.192)*(edge-.192));
        float lipY=y-hi-1.46-cupid;
        float tint=exp(-.113*lipY*lipY)*(.204-.091*sable)*bow;
        paint=mix(paint,vec3(.418,.063,.047),tint);
        float bloom=radial(vec2(m*mw,y-lo+2.4),vec2(.825*mw,4.67),aa+4.13);
        float glint=radial(vec2(m*mw+.811,y-lo+3.51),vec2(5.77,.782),lineAA+1.12);
        paint=mix(paint,vec3(.479,.117,.089),(.132-.034*sable)*bloom);
        paint+=glint*vec3(.142,.102,.091)*(.74-.21*sable);
        float touch=radial(vec2(m*mw,y-lo+2.61),vec2(11.27,3.12),lineAA+1.75)*support;
        float corner=radial(vec2((edge-1.)*mw,y-mouth),vec2(1.81,1.56),lineAA);
        paint=mix(paint,vec3(.549,.097,.054),(.31-.14*sable)*touch);
        paint=mix(paint,crease,corner*(.49+.32*smile));
      }
      vec3 seam=mix(line,vec3(.073,.016,.024),softened*.61);
      paint=mix(paint,seam,outer);
      paint=mix(paint,mix(seam,lips,smoothstep(.078,.287,speak)),fill);
      paint=mix(paint,crease,(.28-.078*sable-.091*nao)*(1.-.57*jade)*radial(vec2(m*mw,y)-vec2(0.,lo-7.4),
        vec2(6.36+1.12*sable,1.11+.56*sable),aa+1.574));
    }
  }
  float facing=smoothstep(-.219,.383,dot(normalize(localNormal),faceLight));
  float strength=(.41+.59*facing)*(.48+.44*smoothstep(91.,213.,y));
  paint*=mix(vec3(1.),vec3(.643,.514,.554),strength*cover);
  return finishPortrait(paint,uDaySun);
}
`
