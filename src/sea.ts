import {tideOrigin} from './offshore.ts'
import * as T from 'three'
import {half,cells,chartX,chartZ} from './land.ts'
import {time,tide} from './paint.ts'
import {V} from './shape.ts'
import {skyPhase,sun,moon,atmosphere} from './atmosphere.ts'
import {EXPANSE,POOL} from './map.ts'
import {random} from './math.ts'
import {returnEye} from './return-site.ts'

// Four most recent pressure fronts remain fixed at their point of
// origin. Surface color and reflected image use the same displacement.
export const returnWake={value:0}
// Set by the return scene. The everyday tide and wrapped open sea keep
// their original surface, including the little whorl when first waking.
export const returnStorm={value:0,still:false}
const prints=Array.from({length:4},()=>new T.Vector4(0,0,-100,0))
let mark=0
export function disturb(x:number,z:number,power=1){
  prints[mark++%prints.length].set(x,z,time.value,power)
}
export function clearTide(){
  for(const p of prints)p.w=0
}

// Regular half-grid plus sixteen rows of stretching horizon on each side.
// Keep these sizes tied to both the shader and PlaneGeometry.
const shoreX=110,shoreZ=94,skirt=16
const gridX=shoreX+skirt,gridZ=shoreZ+skirt
const unitsPerCell=16
// Above the highest ordinary surface. The return swell only grows in
// deep water, beyond the intertidal strip used to bake the foam chart.
const highWater=.045
const returnCurrent=`
#ifdef RETURN_STORM
uniform float uStorm;
uniform float uStormTime;
vec2 eyeOffset(vec2 p){
  return (p-vec2(${returnEye.x},${returnEye.z}))/vec2(${returnEye.rx},${returnEye.rz});
}
// Two cross seas and a shorter wind wave. Height and its two partial
// derivatives travel together. Lifting the top of each wave gathers a
// narrow, bright back over a broader shadow without folding the grid.
vec3 stormSea(vec2 p,float t){
  vec3 kx=vec3(-.284,.311,-.817),kz=vec3(.611,.798,.776);
  vec3 a=p.x*kx+p.y*kz-t*vec3(1.74,1.98,2.35);
  // A slow transverse swell bends the ridges. Carry its derivative
  // through too, so the sun catches the windward side of the bend.
  float crossSea=dot(p,vec2(.186,.094))+.469*t;
  vec3 bend=vec3(.62,-.47,.77);
  a+=bend*sin(crossSea);
  kx+=.186*bend*cos(crossSea);
  kz+=.094*bend*cos(crossSea);
  vec3 amp=vec3(.344,.168,.102),s=sin(a);
  vec3 g=amp*cos(a)*(1.+.58*s);
  return vec3(dot(amp,s+.29*(s*s-.5)),dot(kx,g),dot(kz,g));
}
float seaReach(float bed,float beach,float radius){
  return smoothstep(.073,1.03,-bed)*smoothstep(.09,.52,beach)*smoothstep(3.51,5.73,radius);
}
#endif
`
const vertex=`
uniform vec2 uOrigin;
varying vec3 sea;
varying vec4 reflected;
uniform float uTime;
uniform float uTide;
uniform mat4 mirror;
#ifdef RETURN_STORM
uniform sampler2D heights;
uniform vec4 chartFrame;
#endif
${returnCurrent}
void main(){
  // The regular patch follows the eye in whole cells. The wave phases
  // and diagonals are locked to the original coast lattice. The outer
  // sixteen rings run out to the horizon at sea level.
  // Reverse the Z lattice so each quad's diagonal runs along short
  // crests. Its phase step drops from 1.795 to .625 radians.
  vec2 a=position.xy*vec2(${gridX}.,-${gridZ}.);
  vec2 beyond=abs(a)-vec2(${shoreX}.,${shoreZ}.);
  vec2 skirt=max(vec2(0.),beyond);
  vec2 stepSize=vec2(.55,.65),origin=vec2(40.,0.);
  vec2 center=floor((cameraPosition.xz+uOrigin-origin)/stepSize+.5);
  vec2 swell=origin+(center+a)*stepSize+sign(a)*.1*skirt*skirt*skirt;
  vec2 xz=swell-uOrigin;
  vec2 viewGap=abs(xz-cameraPosition.xz);
  float detail=1.-smoothstep(43.,59.,max(viewGap.x,viewGap.y));
  reflected=mirror*vec4(xz.x,uTide,xz.y,1.);
  float s=sin(.87*swell.x-.43*swell.y-.78*uTime);
  float w=sin(2.2*swell.x+.9*swell.y+1.83*uTime);
  float y=uTide+detail*(.017*s+.009*w);
  #ifdef RETURN_STORM
  if(detail>0.){
    vec4 bank=textureLod(heights,xz*chartFrame.xy+chartFrame.zw,0.);
    float reach=seaReach(bank.x*4.-3.+(bank.b-.5)*(4./255.),bank.y,length(eyeOffset(xz)));
    y+=clamp(uStorm,0.,1.)*detail*reach*stormSea(swell,uStormTime).x;
  }
  #endif
  sea=vec3(xz.x,y,xz.y);
  gl_Position=projectionMatrix*viewMatrix*vec4(sea,1.);
}
`

const fragment=`
uniform vec2 uOrigin;
${atmosphere}
${returnCurrent}
uniform vec3 uSun,uMoon;
varying vec3 sea;
varying vec4 reflected;
uniform sampler2D reflection;
uniform sampler2D heights;
uniform vec4 chartFrame;
uniform float arrival;
uniform float uTide;
uniform vec4 drops[4];
uniform sampler2D pattern;
uniform sampler2D wind;
uniform mat4 mirror;
uniform float uTime;
float tea(vec2 p) {
  return texture2D(pattern,p/256.).r;
}
float brush(vec2 p) {
  return .54*tea(p)+.3*tea(p*1.91+13.)+.16*tea(p*4.12+3.);
}
float aa(float a,float b){
  float k=max(.011,fwidth(b-a)*.72);
  return smoothstep(a-k,a+k,b);
}
// Integrate both sides of the ribbon. Differentiating abs(distance)
// mistakes a straddling pair of samples for a perfectly flat surface.
float foamLine(float halfWidth,float phase){
  float k=max(.011,.68*fwidth(phase));
  return smoothstep(-k,k,phase+halfWidth)-smoothstep(-k,k,phase-halfWidth);
}
// Each brush direction stays on the sea as the camera turns. A group of
// small dabs sits above a longer line on the crest, at a second scale.
vec3 swash(vec2 p,float t,vec2 bend,vec2 along){
  vec2 q=vec2(dot(p,along),dot(p,vec2(-along.y,along.x)));
  q.y+=.061*sin(q.x*1.69+t)+.178*bend.x;
  // The same physical width follows a crest through its bend. The
  // tapered ends occupy slightly less than a full atlas texel.
  vec2 span=vec2(dot(sea.xz,along),dot(sea.xz,vec2(-along.y,along.x)));
  vec2 dx=.936*dFdx(span),dy=.936*dFdy(span);
  vec2 nearScale=vec2(23.1,35.4)/256.,wideScale=vec2(8.19,12.1)/256.;
  vec4 nearMark=textureGrad(pattern,q*nearScale+vec2(.88*t,1.31*bend.y)/256.,dx*nearScale,dy*nearScale);
  vec4 longMark=textureGrad(pattern,q*wideScale+(vec2(.45*t,.531*t)+94.)/256.,dx*wideScale,dy*wideScale);
  return vec3(nearMark.g*(.751+.43*longMark.r),longMark.g*(.635+.638*nearMark.r),nearMark.a);
}
void main(){
  vec2 p=sea.xz+uOrigin;
  vec4 chart=texture2D(heights,sea.xz*chartFrame.xy+chartFrame.zw);
  float bed=chart.x*4.-3.+(chart.b-.5)*(4./255.);
  float stone=smoothstep(.28,.78,chart.a);
  float h=max(0.,sea.y-bed);
  vec3 ray=cameraPosition-sea;
  float dist=length(ray);
  vec3 v=ray/dist;
  float a=uTime*.72;
  float glancing=clamp(1.-v.y,0.,1.);
  float r=brush(p*1.28+vec2(a,-.31*a));
  float k=brush(p*1.86+vec2(-a*.79,.17*a));
  vec2 driftField=vec2(r,k)-.5;
  vec2 wobble=driftField;
  vec2 rc=reflected.xy/reflected.w*.5+.5;
  float wake=0.,haloGlow=0.,gleam=0.,ink=0.,pearl=0.,calm=0.;
  vec3 tint=vec3(0.);
  // Resolve the two rims before they narrow to a pixel. Keep the
  // disturbance anchored to the footfall even while its maker turns.
  float footprint=max(fwidth(p.x),fwidth(p.y));
  if(dist<24.){
    float feather=max(.034,.58*footprint);
    float visible=(1.-smoothstep(16.,24.,dist))*.034/feather;
    for(int i=0;i<4;i++){
      vec4 tap=drops[i];
      float age=uTime-tap.z;
      if(tap.w>0. && age>=0. && age<2.28){
        vec2 d=sea.xz-tap.xy;
        float len=length(d);
        float x=len-.09-1.28*age+.091*wobble.x+.043*wobble.y;
        float fade=tap.w*(1.-smoothstep(.15,2.28,age))*visible;
        float band=min(abs(x),abs(x+.17+.052*wobble.y)*1.64);
        float wave=fade*(1.-smoothstep(.007,.017+feather,band));
        wave*=mix(.22+.71*r,1.,smoothstep(-.132,-.029,x));
        wobble+=.16*d/(len+.045)*sin(36.*x)*fade*(1.-smoothstep(.018,.218,abs(x)));
        wake=max(wake,wave*(.32+.78*smoothstep(.236,.652,k)));
        haloGlow=max(haloGlow,fade*(1.-smoothstep(.012,.208,band)));
      }
    }
  }
  vec2 pool=sea.xz-vec2(${POOL.x},${POOL.z-.87});
  if(arrival>.001&&dot(pool,pool)<5.5625){
    // The whorl unwinds as light drains from the portal. Rotate a unit
    // vector in the complex plane, never unwrap the angle through a seam.
    float rad=length(pool);
    float swirl=rad*4.7+uTime*.59+.134*r+.169*k+.072*sin(9.26*rad-.62*a);
    vec2 ph=mat2(cos(swirl),sin(swirl),-sin(swirl),cos(swirl))*pool/(rad+.0013);
    vec2 twice=vec2(ph.x*ph.x-ph.y*ph.y,2.*ph.x*ph.y);
    float phase=dot(twice,vec2(ph.x,-ph.y));
    float crossPhase=dot(twice,ph.yx);
    float vein=pow(max(0.,.5+.5*phase),16.);
    float halo=.5+.5*cos(14.11*rad+.88*uTime+phase*.53+.6*r);
    float edge=smoothstep(0.,8.,arrival)*(1.-smoothstep(.69,1.991,rad));
    calm=edge;
    tint=.54+.46*cos(vec3(.14,2.23,4.32)+rad*3.8+uTime*.44+ph.y*.73);
    wobble+=vec2(ph.y,-ph.x)*edge*(.067+.132*vein);
    gleam=edge*(.078+.52*vein+.092*pow(halo,7.))*(.42+.62*r);
    gleam+=.42*(1.-smoothstep(.004,.22,rad))*edge;
    // Pinpricks of light travel outward along the curve, sheltering
    // under a second line. Attenuate the fine marks in distant views.
    float detail=edge*(1.-smoothstep(.009,.038,footprint));
    float ribbon=smoothstep(.13,.67,phase);
    float shell=.5+.5*cos(9.326*pool.x+4.268*pool.y+uTime*.82);
    float thread=abs(crossPhase-.527+.196*wobble.y+.115*shell);
    float point=.5+.5*cos(22.74*rad-1.52*uTime+ph.x*2.73);
    ink=edge*.51*ribbon*(.51+.49*crossPhase);
    ink+=detail*.36*ribbon*(1.-smoothstep(.032,.191,thread));
    pearl=detail*(.64*pow(point,19.)*ribbon*(1.-smoothstep(.02,.326,thread))
           +.342*(1.-smoothstep(.018,.067,thread))*ribbon*smoothstep(.424,.656,.56*r+.44*shell));
  }
  // The leading waves are the exact derivatives of the two swells in
  // the vertex stage. Layer two travelling fields of shorter wind waves
  // over them. Both heights and slopes lose detail at the same mip level.
  float w=smoothstep(.02,.35,h);
  mat2 across=mat2(.8,.6,-.6,.8);
  vec2 current=p+.165*wobble;
  // Follow the current for position, but use the projected sea surface
  // for mip choice. The small eddies should not sharpen and blur a
  // reflected cloud each time a derivative quad crosses their crests.
  vec2 px=dFdx(p),py=dFdy(p);
  vec3 roll=textureGrad(wind,(current+vec2(.239,-.083)*uTime)/5.77,px/5.77,py/5.77).rgb*2.-1.;
  vec3 chop=textureGrad(wind,(across*current+vec2(-.127,.044)*uTime)/2.78,across*px/2.78,across*py/2.78).rgb*2.-1.;
  vec2 swell=.017*vec2(.87,-.43)*cos(.87*p.x-.43*p.y-.78*uTime)
            +.009*vec2(2.2,.9)*cos(2.2*p.x+.9*p.y+1.83*uTime);
  // Ease away before a pixel spans half the shorter wave.
  swell*=1.-smoothstep(.456,1.31,footprint);
  float rough=(.56+.49*w)*(.81+.46*k);
  vec2 slope=swell+rough*(.14*roll.xy+.084*chop.xy*across+.023*wobble);
  slope+=.216*(wobble-driftField);
  #ifdef RETURN_STORM
  float strength=seaReach(bed,chart.y,length(eyeOffset(sea.xz)));
  float filterWave=1.-smoothstep(.223,1.22,footprint);
  vec3 stormWave=stormSea(p,uStormTime)*(strength*filterWave);
  slope+=clamp(uStorm,0.,1.)*stormWave.yz;
  #endif
  vec3 normal=normalize(vec3(-slope.x,1.,-slope.y));
  float crest=rough*(.74*roll.z+.44*chop.z);
  float bevel=dot(slope,v.xz);
  // Project the change of reflected ray through the actual mirror.
  // This follows camera roll and keeps the feet of rocks pinned when
  // looking across them. Short rays at the edge hardly move at all.
  vec3 bounced=reflect(-v,normal);
  vec4 offset=mirror*vec4(bounced-vec3(-v.x,v.y,-v.z),0.);
  vec2 jitter=(offset.xy-(rc*2.-1.)*offset.w)*dist/max(.001,reflected.w);
  float mirrorFade=1.-smoothstep(16.,68.,dist);
  jitter*=(.059+.052*smoothstep(.057,.93,h))*mirrorFade;
  vec2 margin=smoothstep(vec2(0.),vec2(.097),min(rc,1.-rc));
  // A bent ray can cross its neighbour in the trough of a small wave.
  // Limit the resulting jump in mip choice using the projected extent
  // of a wind ripple, keeping the mirror sharp on resolved facets.
  vec2 reflectedUV=clamp(rc+clamp(jitter,-.046,.046)*margin,.001,.999);
  vec2 extent=vec2(textureSize(reflection,0));
  vec2 rx=dFdx(reflectedUV)*extent,ry=dFdy(reflectedUV)*extent;
  float support=max(dot(rx,rx),dot(ry,ry));
  float metres=min(.066,sqrt(max(dot(px,px),dot(py,py))));
  float nominal=rough*metres*extent.y*(.085+.062*w)*mirrorFade;
  float lod=.5*log2(mix(support,.46+nominal*nominal,.784));
  vec3 refl=textureLod(reflection,reflectedUV,lod).rgb;
  float cloud=brush(p*.084+a*.036);
  float dr=dist+12.*(cloud-.52);
  vec3 shallow=vec3(.013,.892,.643);
  vec3 c=mix(shallow,vec3(.002,.44,.493),smoothstep(.18,1.51,h-.4*r+.19));
  c=mix(c,vec3(.005,.176,.502),smoothstep(1.08,3.4,h+.19*r));
  c=mix(c,vec3(.004,.128,.433),smoothstep(18.,65.,dr));
  c=mix(c,vec3(.227,.466,.749),smoothstep(48.,250.,dr));
  c*=.93+.31*(r-.4)+.36*(cloud-.47)+.38*crest-.68*bevel;
  // Bend the optical path towards vertical on entry to the shoal.
  // Only the bed sees water absorption. Reflected light does not pass
  // through that layer, even over a finger's depth of clear water.
  float pathLength=h*inversesqrt(.4375+.5625*v.y*v.y);
  float op=mix(.079,.914,1.-exp2(-(.408+.49*smoothstep(.23,1.42,h))*pathLength));
  op=mix(op,.982,smoothstep(1.1,2.81,h));
  op=max(op,smoothstep(9.5,23.,dist)*.975);
  float grazing=clamp(1.-dot(normal,v),0.,1.);
  float fresnel=.021+.446*grazing*grazing*grazing;
  float contact=smoothstep(.234,.704,grazing);
  fresnel+=contact*(.281*(1.-smoothstep(.256,.836,h))+.069*stone);
  fresnel*=mix(1.,.26,smoothstep(25.,93.,dist));
  fresnel*=1.-.429*smoothstep(.476,1.037,dot(refl,vec3(.24,.67,.09)));
  op+=fresnel*(1.-op);
  c=mix(c,refl,fresnel/op);
  vec2 side=vec2(v.z,-v.x)/max(.001,length(v.xz));
  vec2 drift=p+vec2(.17*a,-.09*a)+vec2(.181*k,.093*r);
  vec4 wt=abs(vec4(side.x,side.y,dot(side,vec2(.7071)),dot(side,vec2(-.7071,.7071))));
  wt*=wt;wt*=wt;wt*=wt;
  // Blend the four families by orientation, never select a winning axis.
  wt=mix(vec4(.25),wt,smoothstep(.007,.25,glancing));
  wt/=max(.01,dot(wt,vec4(1.)));
  vec3 ridge=swash(drift,a,wobble,vec2(1.,0.))*wt.x
            +swash(drift,a,wobble,vec2(0.,1.))*wt.y
            +swash(drift,a,wobble,vec2(.7071,.7071))*wt.z
            +swash(drift,a,wobble,vec2(-.7071,.7071))*wt.w;
  float path=max(0.,dot(v.xz/max(.001,length(v.xz)),-normalize(uSun.xz)));
  float strip=path*path;strip*=strip;
  float band=sin(1.12*p.y+.18*p.x+uTime*1.15+r*2.6)*.5+.5;
  float broken=.26+.74*smoothstep(.28,.605,r+.118*k);
  float longRoll=smoothstep(3.5,13.,dist)*(1.-smoothstep(44.,103.,dist));
  float flicker=1.-smoothstep(33.,112.,dist);
  float glints=max(ridge.x*flicker,ridge.y*longRoll);
  float glass=smoothstep(.064,.28,h)*(.24+.76*smoothstep(.144,.898,h));
  glass*=.31+.69*smoothstep(.12,.643,glancing);
  float spark=smoothstep(.259,.55,glints)*smoothstep(.64,.875,band+.133*k)*glass;
  glints=smoothstep(.094,.59,glints)*broken*(.74+.387*strip)*glass;
  float streak=ridge.y*(.5+.5*band)*(1.-smoothstep(44.,103.,dist));
  c*=1.-.28*ridge.z*w;
  c+=vec3(.074,.191,.186)*streak*w;
  c+=(glints*(.227+.456*strip)+.748*spark)*vec3(1.,.99,.88);
  // Short flashes live on the same slopes that bend the real image.
  // An angular lobe under the sun sits inside a wider train of glints.
  float close=1.-smoothstep(.052,.195,footprint);
  float rake=smoothstep(.012,.104,bevel+.067*crest);
  float edgeLight=rake*close*smoothstep(.066,.31,h)*(.112+.221*strip);
  // At the sun, a few centimetres of wind capillaries break that
  // reflection up further. Mip filtering integrates them in the distance.
  vec3 fine=textureGrad(wind,(p+.038*wobble+vec2(.071,.021)*uTime)/1.36,px/1.36,py/1.36).rgb*2.-1.;
  vec2 cap=slope+.103*fine.xy;
  float incidence=length(reflect(-v,normalize(vec3(-cap.x,1.,-cap.y)))-uSun);
  // The derivative of unsigned incidence vanishes across a glint's
  // centre. Use the wind spectrum's angular spread over a surface
  // pixel instead, with a constant radius on fully resolved wavelets.
  float arc=sqrt(.081*.081+17.*metres*metres);
  float solar=(1.-smoothstep(.009,arc,incidence))*.081/arc;
  solar*=smoothstep(.021,.115,uSun.y)*close*smoothstep(.043,.265,h);
  float facets=smoothstep(.074,.127,bevel+.098*crest)*close*w;
  facets*=smoothstep(.29,.611,roll.z+.56*chop.z)*(.37+.94*strip);
  float dust=smoothstep(.118,.203,dot(cap,v.xz)+.11*fine.z+.05*crest);
  dust*=close*smoothstep(.044,.238,h)*(.22+.93*strip);
  c+=vec3(.39,.92,.86)*edgeLight+vec3(2.7,2.21,1.48)*solar+vec3(.521,.68,.674)*facets;
  c+=vec3(1.12,1.33,1.14)*dust;
  op=mix(op,1.,min(1.,.53*solar+.38*edgeLight+.32*dust));
  // A swell reaches the shore in scallops. Thin returning ribbons follow
  // the same coast half a beat behind. Depth keeps a hint of wet sand at
  // the lip, even when the tide is below the precomputed waterline.
  // Measure to high water and take the fraction still under the wave.
  // The distance field saturates in open water, so suppress isolated
  // foam there even if a submerged shelf almost reaches the surface.
  float radius=chart.y*${(255*2*half/(cells*unitsPerCell)).toFixed(7)};
  // Lather follows the tide and rides partway up each short crest.
  float depth=mix(h,uTide-bed,.36);
  float wet=clamp(depth/max(.006,${highWater}-bed),0.,1.);
  float beach=radius*mix(wet,1.,smoothstep(.871,.998,chart.y));
  float flow=sin(1.49*uTime+.38*p.x+.54*p.y+cloud+.72*r);
  float lace=tea(p*7.46+vec2(-.52*a,.31*a)+.79*wobble);
  float d=beach+.214*(r-.5)+.146*(k-.5)+.066*(lace-.5)+.054*crest;
  d+=.046*sin(.4*a+.87*p.x+1.26*p.y+3.44*(r-k));
  float ebb=.386+.214*flow;
  float brk=abs(d-ebb);
  float wash=1.-smoothstep(.035,.225,brk);
  float fringe=foamLine(.012+.036*k+.011*crest,d-ebb)*smoothstep(.23,.553,k+.081*crest);
  float froth=wash*aa(.621+.086*r,lace+.039*crest);
  float beads=textureGrad(pattern,(p*96.+3.3*wobble+vec2(a,-a))/256.,px*.375,py*.375).b;
  float lip=(1.-aa(.031+.131*lace+.072*(k-.5)+.037*crest,beach))*
            (.28+.39*aa(.491,.4*k+.6*lace)+.362*beads);
  float second=d-ebb-.878-.26*sin(a*1.12+cloud*6.);
  float back=foamLine(.014+.049*lace,second)*smoothstep(.443,.651,k);
  float foam=max(max(max(fringe,froth*.72),lip*.83),back*.71);
  foam=max(foam,beads*(1.-smoothstep(.091,.279,brk))*.782);
  float thread=d-ebb-.074-.058*lace+.035*crest;
  foam=max(foam,foamLine(.008+.009*k,thread)*smoothstep(.36,.66,lace)*.86);
  // Pockets of air stretch and break up just behind the leading ribbon.
  vec2 frothUV=(p+.171*wobble+.023*roll.xy+.019*chop.xy+vec2(-.032,.017)*a)/2.12;
  float pockets=textureGrad(wind,frothUV,px/2.12,py/2.12).a;
  float bubbles=(1.-aa(.121+.127*lace,pockets))*smoothstep(.27,.65,r+.18*crest);
  foam=max(foam,bubbles*wash*.656);
  float collar=stone*(1.-smoothstep(.056,.281,beach+.096*crest));
  foam=max(foam,collar*(.28+.365*beads+.55*bubbles));
  // Leave the centre clear until the arrival whorl ebbs away.
  foam*=(1.-smoothstep(.398,.685,h))*(1.-.89*calm);
  float under=wash*(1.-smoothstep(.003,.082,abs(d-ebb+.047)));
  c=mix(c,vec3(.006,.302,.356),.54*under);
  c=mix(c,vec3(.027,.673,.623),.21*wash);
  op=max(op,.29*wash+.28*under);
  float flakes=glints+streak*.211*w+.42*spark;
  float white=clamp(max(foam,flakes),0.,1.);
  c=mix(c,vec3(.935,.993,1.),white);
  op=mix(op,1.,white);
  float n=nightAmount(),s=sunsetAmount();
  path=pow(path,59.);
  float flare=path*smoothstep(0.22,.87,glancing);
  vec3 gold=c*vec3(.973,.51,.493)+vec3(.077,.003,.028);
  gold=mix(gold,refl,.22+.19*glancing);
  gold+=vec3(1.,.561,.211)*flare*(.32+streak+glints);
  vec3 blue=c*vec3(.091,.189,.368);
  blue=mix(blue,refl,.16+.565*pow(glancing,2.));
  blue+=vec3(.074,.51,.655)*white+.302*spark*vec3(.302,.844,1.);
  float silver=max(0.,dot(v.xz/max(.001,length(v.xz)),-normalize(uMoon.xz)));
  float curl=.009*broken+.146*spark+streak*.618+glints*.337;
  blue+=vec3(.572,.883,1.13)*pow(silver,72.)*smoothstep(.29,.962,glancing)*curl;
  c=mix(mix(c,gold,s),blue,n);
  // Keep foam and the narrow flecks of sunset bright over a cool,
  // deeper slate underpainting. Leave clear shallows and midnight alone.
  float indigo=smoothstep(-.02,.11,v.y)*smoothstep(.52,1.86,h)
      *smoothstep(.12,.94,s)*(1.-.36*white)*(1.-.85*flare)*(1.-n);
  c=mix(c,vec3(.009,.012,.020)+c*vec3(.04,.049,.055),indigo);
  #ifdef RETURN_STORM
  {
    float blend=smoothstep(0.,.65,uStorm);
    vec2 eye=eyeOffset(sea.xz);
    float range=length(eye),farSea=smoothstep(3.14,5.98,range);
    float exposed=smoothstep(.14,.89,h);
    vec2 gaze=-v.xz/max(.001,length(v.xz));
    // The aperture above the offshore eye and the low sun to its left
    // break up on different faces of the same rolling water.
    float cold=pow(max(0.,dot(gaze,vec2(.066,-.99782))),24.);
    float ember=pow(max(0.,dot(gaze,vec2(-.54,-.84166))),29.);
    vec3 shine=mix(vec3(.59,.46,.73),vec3(1.15,.57,.23),ember);
    float teeth=stormWave.x+.091*crest+.142*(r-.51)+.112*(k-.5);
    float lit=smoothstep(-.16,.264,bevel+.17*crest+.07*(k-.5));
    vec3 trough=mix(vec3(.007,.146,.182),vec3(.009,.024,.074),exposed);
    vec3 lipBlue=mix(vec3(.024,.311,.313),vec3(.021,.135,.217),exposed);
    vec3 gale=mix(trough,lipBlue,.137+.69*lit+.17*cloud);
    gale*=.655+.414*smoothstep(-.25,.253,teeth)+.256*lace;
    float mirrorBand=smoothstep(.092,.574,glancing)*(.129+.449*lit);
    gale=mix(gale,mix(refl*.72,shine,.125+.171*cold),mirrorBand);
    float pathLight=(.083+.691*cold+.646*ember)*smoothstep(.061,.41,glancing);
    float crack=smoothstep(.047,.21,bevel+.071*crest+.107*(r-.5));
    gale+=shine*pathLight*(.039+.527*crack+.211*streak+.197*glints);
    // A high ridge gathers spume in broken crescents, then trails
    // fine strokes on its lee side. Filter the edges in screen space.
    float breaking=smoothstep(.17,.372,teeth)*(.44+.56*smoothstep(.34,.7,k));
    float brushEdge=foamLine(.019+.031*r,teeth-.273+.051*(lace-.5));
    float capWhite=breaking*(.522+.55*aa(.391,lace+.273*roll.z)+.243*beads);
    capWhite=max(capWhite,brushEdge*smoothstep(.314,.64,lace+.186*chop.z));
    capWhite*=farSea*exposed*(1.-smoothstep(.145,.694,footprint));
    vec3 spume=mix(vec3(.512,.701,.813),vec3(1.08,.96,.915),lit);
    gale=mix(gale,spume,clamp(max(foam,capWhite),0.,1.));
    gale+=spume*(.12*glints+.053*streak)*(.43+.56*lit);
    // Luminous threads fold into the tide pool's outside lip. Work in
    // the shared elliptical frame to avoid a seam behind the vortex.
    vec2 b=eye/(range+.001);
    vec2 twin=vec2(b.x*b.x-b.y*b.y,2.*b.x*b.y);
    float bend=3.71*range+.73*uStormTime+.638*(r-k)+.177*roll.z;
    float coil=dot(twin,vec2(cos(bend),sin(bend)));
    float gather=smoothstep(2.62,3.19,range)*(1.-smoothstep(3.55,6.41,range))*smoothstep(.046,.261,h);
    float filament=foamLine(.067+.157*lace,coil-.628)*smoothstep(.374,.637,k+.22*r);
    float strand=smoothstep(.51,.966,coil)*(.191+.44*r+.325*beads);
    vec3 ribbon=mix(vec3(.071,1.01,.789),vec3(.901,.345,.832),
      smoothstep(-.186,.981,b.x*cos(.319*uStormTime)+b.y*sin(.319*uStormTime)));
    float pieces=.19+.81*smoothstep(.28,.695,r+.235*roll.z-.082*k+.111*lace);
    gale+=gather*(ribbon*(.053+pieces*(.386*strand+.379*filament))+vec3(.038,.079,.097)*lit);
    // Glints of the current travel under a few of the breakers too.
    // Place them in streaks just below the crest, out of the white.
    float prism=foamLine(.013+.022*lace,teeth-.188+.023*roll.z);
    prism*=smoothstep(.31,.63,k+.12*chop.z)*pieces*(1.-smoothstep(.12,.43,footprint));
    gale+=ribbon*prism*farSea*exposed*.42;
    gale+=vec3(.073,.491,.426)*cold*(1.-farSea)*.193;
    // The last distant folds dissolve into the actual storm painting.
    // Looking down from a height still sees an opaque water surface.
    float mist=1.-smoothstep(.004,.054,v.y+.007*(cloud-.5));
    vec3 horizon=mix(vec3(.163,.123,.272),refl,.69);
    gale=mix(gale,horizon,smoothstep(44.,159.,dist)*(.43+.57*mist));
    c=mix(c,gale,blend);
    op=max(op,blend*max(.81*smoothstep(.019,.21,h),clamp(capWhite+.36*gather,0.,1.)));
    op*=1.-blend*mist*smoothstep(63.,212.,dist);
  }
  #endif
  wake=max(wake,.77*beads*haloGlow);
  c=mix(c,vec3(.69,1.,.995),min(wake,.85));
  c+=n*(wake+.39*haloGlow)*vec3(.013,.531,.472);
  c=mix(c,vec3(.055,.157,.423),ink);
  c+=gleam*(vec3(.409,.763,.93)+tint*1.45);
  c+=pearl*vec3(1.54,1.33,.831);
  op=max(op,min(.95,gleam*1.34+.91*wake+ink+pearl));
  op*=.16+.84*smoothstep(.0,.014,h);
  gl_FragColor=vec4(c,op);
  #include <colorspace_fragment>
}
`

function tideTexture(data:Uint8Array,size:number){
  const map=new T.DataTexture(data,size,size,T.RGBAFormat)
  map.wrapS=map.wrapT=T.RepeatWrapping
  map.generateMipmaps=true
  map.minFilter=T.LinearMipmapLinearFilter
  map.magFilter=T.LinearFilter
  map.needsUpdate=true
  return map
}

// A periodic directional wave spectrum. Use integer wave counts and
// precompute one turn so that every coefficient joins across both seams.
// RG store signed slopes, B the elevation of the same surface. The
// spectra of the two moving layers are decorrelated by a rotation.
function windAtlas(){
  const side=256,n=side*side,rng=random(7801)
  const height=new Float32Array(n),x=new Float32Array(n),z=new Float32Array(n)
  const turn=Float32Array.from({length:side},(_,i)=>Math.sin(i*Math.PI/128))
  for(let i=0;i<29;i++){
    const phase=Math.floor(rng()*side)
    const azimuth=(rng()+rng()-1)*1.42-.24
    const k=4+24*rng()**1.8
    const a=Math.round(k*Math.cos(azimuth)),b=Math.round(k*Math.sin(azimuth))
    const intensity=.083*(.81+.39*rng())/Math.hypot(a,b)
    for(let j=0;j<n;j++){
      const t=a*(j&255)+b*(j>>8)+phase
      const rise=intensity*turn[(t+64)&255]
      x[j]+=a*rise
      z[j]+=b*rise
      height[j]+=intensity*turn[t&255]
    }
  }
  const data=new Uint8Array(n*4)
  const pack=(u:number)=>Math.round(Math.max(0,Math.min(255,127.5+127.5*u)))
  // A 16 by 16 torus of uneven air pockets. Alpha records the gap
  // between the nearest two sites to control the width of each bubble.
  const jitter=Float32Array.from({length:512},()=>.066+.868*rng())
  for(let i=0;i<n;i++){
    data[i*4]=pack(x[i])
    data[i*4+1]=pack(z[i])
    data[i*4+2]=pack(height[i]*7)
    const u=(i&255)/16,v=(i>>8)/16
    let first=3,second=3
    for(let j=Math.floor(v)-1;j<=Math.floor(v)+1;j++)for(let k=Math.floor(u)-1;k<=Math.floor(u)+1;k++){
      const id=2*((j&15)*16+(k&15))
      const du=u-k-jitter[id],dv=v-j-jitter[id+1]
      const d=du*du+dv*dv
      if(d<first){second=first;first=d}
      else if(d<second)second=d
    }
    const bubble=Math.sqrt(second)-Math.sqrt(first)+.65*(.436-Math.sqrt(first))
    data[i*4+3]=Math.max(0,Math.min(255,Math.round(bubble*459)))
  }
  return tideTexture(data,side)
}

// A 256² atlas of brush marks. Red keeps the soft colour noise,
// green holds tapering light strokes and alpha their shaded undersides.
// Blue stores clusters of foam beads. Mip levels preserve coverage
// as the marks converge below a pixel.
function brushAtlas(){
  const rng=random(3901),size=256
  const arr=new Uint8Array(size*size*4),mask=size-1
  for(let i=0;i<128*128;i++){
    const x=i%128,y=i>>7
    const n=rng()*256
    for(let k=0;k<4;k++)
      arr[((x+128*(k%2))+(y+128*(k>>1))*size)*4]=n
  }
  function stroke(x:number,y:number,length:number,width:number,curve:number,channel:number,amount:number){
    const lim=Math.ceil(width+Math.abs(curve)+2)
    for(let i=-Math.floor(length);i<=length;i++){
      const t=i/length
      const u=1-t*t
      const radius=width*u*(1+.26*t+.17*Math.sin(7*t-curve)+.1*Math.sin(16*t+width))
      const mid=curve*u+Math.sin(t*3.7)*width*.242
      for(let j=-lim;j<=lim;j++){
        const k=(((x+i)&mask)+((y+j)&mask)*size)*4+channel
        const coverage=Math.min(1,Math.max(0,radius+.5-Math.abs(j-mid)))
        arr[k]=Math.max(arr[k],Math.round(255*amount*coverage*Math.min(1,radius*2)))
      }
    }
  }
  for(let i=0;i<156;i++){
    const x=rng()*size|0,y=rng()*size|0
    const length=3.41+rng()**2*11.4,width=.81+1.34*rng()
    const bow=(rng()-.5)*3.82,alpha=.64+.36*rng()
    stroke(x,y,length,width,bow,1,alpha)
    stroke(x+1,y+3,length*1.23,width*.9,bow,3,alpha)
    if(i%3===0){
      const d=2+Math.round(length)
      stroke(x+d,y-1,.31*length,1.07,-bow*.46,1,.83)
      stroke(x-2,y+6,.44*length,.79,bow*.22,1,.88)
    }
  }
  for(let i=0;i<318;i++){
    const x=rng()*size|0,y=rng()*size|0
    for(let j=0;j<3;j++){
      const radius=j===0?1.71+2.1*rng():.98+1.17*rng()
      const cx=x+(j?Math.round((rng()-.5)*19):0),cy=y+(j?Math.round((rng()-.5)*15):0)
      const ring=j===0&&i%3===0
      for(let u=-4;u<=4;u++)for(let v=-4;v<=4;v++){
        const r=Math.sqrt(u*u+v*v)
        const fall=ring?1.28-Math.abs(radius-r-.5):radius+.5-r
        if(fall<=0)continue
        const k=(((cx+u)&mask)+((cy+v)&mask)*size)*4+2
        arr[k]=Math.max(arr[k],Math.round(255*Math.min(1,fall)))
      }
    }
  }
  return tideTexture(arr,size)
}

// The old chart quantised the entire tidal range to two levels. Recover
// the last few millimetres from the shared cape mesh unless a stone or
// the outer shelf replaced that sample. Pack the residual into blue to
// keep ordinary linear filtering. Cropping pays for both new channels.
function shoreAtlas(chart:T.DataTexture,scene:T.Scene){
  const {width:stride,height:rows,data}=chart.image
  const h=data as Uint8Array,scale=cells/(2*half)
  let left=stride,top=rows,right=0,bottom=0
  for(let i=0;i<h.length;i++)if(h[i]){
    const x=i%stride,y=Math.floor(i/stride)
    left=Math.min(left,x);right=Math.max(right,x)
    top=Math.min(top,y);bottom=Math.max(bottom,y)
  }
  if(left>right)left=top=0 // bare open sea
  const width=right-left+3,height=bottom-top+3,n=width*height
  const field=new Uint8Array(4*n),bed=new Float32Array(n).fill(-3)
  const frame=new T.Vector4(scale/width,scale/height,(chartX*scale-left+1.5)/width,(chartZ*scale-top+1.5)/height)
  for(let y=1;y<height-1;y++)for(let x=1;x<width-1;x++){
    const i=y*width+x,v=h[(y+top-1)*stride+x+left-1]
    field[i*4]=v
    bed[i]=4*v/255-3
  }
  const terrain=scene.getObjectByName('Cape and shallows') as T.Mesh
  const points=terrain?.geometry.attributes.position
  if(points)for(let i=0;i<points.count;i++){
    const y=points.getY(i)
    if(Math.abs(y)>.91)continue
    const x=Math.round((points.getX(i)+chartX)*scale)-left+1
    const z=Math.round((points.getZ(i)+chartZ)*scale)-top+1
    if(x>0&&x<width-1&&z>0&&z<height-1){
      const k=z*width+x
      if(Math.abs(y-bed[k])<2/255)bed[k]=y
    }
  }
  // Green measures distance to high water in sixteenths of a cell.
  // Alpha tags abrupt banks, where the wash tightens into a collar.
  const rowBytes=width*4
  // The 16/21 chamfer pair kept the ribbon closer to its intended
  // position across the tested shore angles than a rounded √2 step.
  const diagonal=21
  for(let i=0;i<n;i++){
    const j=4*i,v=bed[i]
    field[j+1]=255
    field[j+2]=Math.round(127.5+255*((v+3)*255/4-field[j]))
    if(!field[j])continue
    if(i<width||i>=n-width||i%width===0||i%width===width-1)continue
    const high=Math.max(bed[i-1],bed[i+1],bed[i-width],bed[i+width])
    const low=Math.min(bed[i-1],bed[i+1],bed[i-width],bed[i+width])
    field[j+3]=Math.min(255,Math.round(817*(high-low)))
    if(v>highWater)field[j+1]=0
    else if(high>highWater)
      field[j+1]=Math.round(unitsPerCell*(highWater-v)/(high-v))
  }
  // The outer row and column are a deep-water guard. Do not wrap a
  // short route between the east and west ends of a chart row.
  for(const sign of [1,-1]){
    const dy=sign*rowBytes,dx=sign*4
    for(let row=1;row<height-1;row++){
      const base=(sign>0?row:height-1-row)*rowBytes+1
      const end=base+(sign>0?rowBytes-4:0)
      for(let i=base+(sign>0?4:rowBytes-8);i!==end;i+=dx){
        if(!field[i]||!field[i-1])continue
        field[i]=Math.min(field[i],field[i-dx]+unitsPerCell,field[i-dy]+unitsPerCell,
                           field[i-dy-dx]+diagonal,field[i-dy+dx]+diagonal)
      }
    }
  }
  const tex=new T.DataTexture(field,width,height,T.RGBAFormat)
  tex.minFilter=tex.magFilter=T.LinearFilter
  tex.needsUpdate=true
  return {tex,frame}
}

export function addSea(scene:T.Scene,heights:T.DataTexture,small:boolean,hdr=false){
  const w=small?384:736,h=small?252:460
  const target=new T.WebGLRenderTarget(w,h,hdr?{type:T.HalfFloatType,colorSpace:T.LinearSRGBColorSpace}:{colorSpace:T.SRGBColorSpace})
  // A tilted facet can squeeze dozens of reflection texels into a
  // pixel. Filter that footprint to keep the moving silhouette calm.
  target.texture.generateMipmaps=true
  target.texture.minFilter=T.LinearMipmapLinearFilter
  const mirrorCam=new T.PerspectiveCamera()
  const mirror=new T.Matrix4()
  const shore=shoreAtlas(heights,scene)
  const stormTime={value:0}
  const surface={
    uniforms:{
      uOrigin:tideOrigin,arrival:returnWake,uStorm:returnStorm,uStormTime:stormTime,drops:{value:prints},
      uHour:skyPhase,uSun:{value:sun},uMoon:{value:moon},uTime:time,uTide:tide,
      heights:{value:shore.tex},chartFrame:{value:shore.frame},pattern:{value:brushAtlas()},wind:{value:windAtlas()},
      reflection:{value:target.texture},mirror:{value:mirror}
    },
    vertexShader:vertex,fragmentShader:fragment,side:T.DoubleSide,forceSinglePass:true,transparent:true,depthWrite:true
  } as const
  // Keep the ordinary water program free of storm arithmetic and the
  // vertex height lookup. Both variants use the same textures and grid.
  const calm=new T.ShaderMaterial(surface)
  const surge=new T.ShaderMaterial({...surface,defines:{RETURN_STORM:1}})
  const ocean=new T.Mesh(new T.PlaneGeometry(2,2,gridX*2,gridZ*2),calm)
  ocean.name='Glasswater'
  ocean.frustumCulled=false
  ocean.renderOrder=-2
  scene.add(ocean)
  const look=V(),up=V()
  const clip=new T.Plane(),plane=new T.Vector4(),q=new T.Vector4()
  let last=-99,phase=-1,weather=-1,held=false
  const projection=new T.Matrix4()
  const prior=V(Infinity,0,0),rotation=new T.Quaternion()
  const inland:T.Group[]=[],feet=V()
  return (g:T.WebGLRenderer,camera:T.PerspectiveCamera,force=false,cast?:readonly {body:T.Group}[])=>{
    tide.value=.015*Math.sin(time.value*.92)
    ocean.material=returnStorm.value>0?surge:calm
    // Hold the added swell with the return pool when motion is reduced.
    // The ordinary tide, reflections and footfall rings remain responsive.
    const hold=returnStorm.still&&returnStorm.value>0
    stormTime.value=hold?3.41:time.value
    // A reflected object must move with its outline. Reuse the reflection
    // only on paused frames, or on still, reduced-cost handheld views.
    const still=phase===skyPhase.value&&weather===returnStorm.value&&held===hold&&projection.equals(camera.projectionMatrix)&&
      prior.distanceToSquared(camera.position)<1e-10&&1.-Math.abs(rotation.dot(camera.quaternion))<1e-12
    if(!force&&still&&(time.value===last||small&&time.value>last&&time.value-last<.033))return
    last=time.value;phase=skyPhase.value;weather=returnStorm.value;held=hold
    // Turn the reflection target with the viewport. Keep the same
    // area budget, even while a browser's address bar changes height.
    const vertical=camera.aspect<1
    if(target.width!==(vertical?h:w))target.setSize(vertical?h:w,vertical?w:h)
    projection.copy(camera.projectionMatrix)
    prior.copy(camera.position)
    rotation.copy(camera.quaternion)
    mirrorCam.position.copy(camera.position)
    mirrorCam.position.y=2*tide.value-camera.position.y
    camera.getWorldDirection(look)
    look.y*=-1
    // During the wake-up the player rolls their head. The reflected
    // camera must carry that roll even when looking almost straight down.
    up.set(0,1,0).applyQuaternion(camera.quaternion)
    mirrorCam.up.set(up.x,-up.y,up.z)
    mirrorCam.lookAt(look.add(mirrorCam.position))
    mirrorCam.fov=camera.fov*1.08
    mirrorCam.zoom=camera.zoom
    mirrorCam.aspect=camera.aspect
    mirrorCam.far=camera.far
    mirrorCam.near=camera.near
    mirrorCam.updateProjectionMatrix()
    mirrorCam.updateMatrixWorld()
    mirror.multiplyMatrices(mirrorCam.projectionMatrix,mirrorCam.matrixWorldInverse)
    ocean.visible=false
    // Make the water surface the mirror camera's near plane. Both views
    // can now use identical shader programs. A per-pass global clipping
    // plane would force the renderer to compile a second copy of each.
    clip.setComponents(0,1,0,-tide.value-.002).applyMatrix4(mirrorCam.matrixWorldInverse)
    plane.set(clip.normal.x,clip.normal.y,clip.normal.z,clip.constant)
    const m=mirrorCam.projectionMatrix.elements
    q.set((Math.sign(plane.x)+m[8])/m[0],(Math.sign(plane.y)+m[9])/m[5],-1,(1+m[10])/m[14])
    const dot=plane.dot(q)
    if(dot>1e-5){
      plane.multiplyScalar(2/dot)
      m[2]=plane.x;m[6]=plane.y;m[10]=plane.z+1;m[14]=plane.w
      mirrorCam.projectionMatrixInverse.copy(mirrorCam.projectionMatrix).invert()
    }
    // A planar reflection lands between the eye and its caster in XZ.
    // Haven's inland strip runs from the raised road to the east orchard.
    // The only channel across it has its own opaque spring surface until
    // z=16. Leave room for the actor's reach and the rippled sample footprint.
    // Test both ends every frame, including residents walking to the shore.
    const {x,y,z}=camera.position
    if(cast&&x>EXPANSE-8&&x<EXPANSE+43&&z> -11&&z<9&&y>1&&y<10&&
        mirrorCam.projectionMatrix.elements[0]>.65){
      for(const {body} of cast){
        if(!body.visible)continue
        body.getWorldPosition(feet)
        if(feet.x>EXPANSE+20&&feet.x<EXPANSE+43&&feet.z> -11&&feet.z<9&&feet.y>.45&&
            Math.hypot(feet.x-x,feet.z-z)<7*y){
          inland.push(body)
          body.visible=false
        }
      }
    }
    try{
      g.setRenderTarget(target)
      g.render(scene,mirrorCam)
    }finally{
      for(const body of inland)body.visible=true
      inland.length=0
      ocean.visible=true
      g.setRenderTarget(null)
    }
  }
}
