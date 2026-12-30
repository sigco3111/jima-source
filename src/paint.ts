import {latchGrain,latchLight,latchGlint,latchBronze,latchMoon,turtleSkin,turtleLight} from './latchwood.ts'
import {CasementGlass,silverGlass} from './casement.ts'
import {tailorSurface} from './couture.ts'
import {villageFinish,villagePigment,villageLight,villageEdge} from './village-paint.ts'
import {woodPigment,woodGlint,woodPearl,pearlPulse} from './heartwood.ts'
import {airlight} from './airlight.ts'
import {sourceMaterial} from './visibility.ts'
import {penumbra,toes} from './shade.ts'
import * as T from 'three'
import {V} from './shape.ts'
import skyURL from '../assets/sky.webp'
import crownURL from '../assets/crown.webp'
import reliefURL from '../assets/heartwood.webp'
import grainURL from '../assets/grain.webp'
import washURL from '../assets/wash.webp'
import {groundPigment} from './land.ts'
import {northShale} from './north-shale.ts'
import {HOME,OFFSET} from './map.ts'

import {lightDirection as sun,skyPhase,atmosphere} from './atmosphere.ts'
export const time={value:0}
export const tide={value:0}
import {shellPosition as house} from './sunskin.ts'
export function syncPaint(){house.set(HOME.x,HOME.y,HOME.z,HOME.angle)}
export const viewer={value:V()}
export async function loadArt(){
  const loader=new T.TextureLoader()
  const [sky,crown,grain,wash,relief]=await Promise.all([skyURL,crownURL,grainURL,washURL,reliefURL].map(url=>loader.loadAsync(url)))
  sky.colorSpace=crown.colorSpace=T.SRGBColorSpace
  for(const t of [grain,wash,relief]){
    t.wrapS=t.wrapT=T.MirroredRepeatWrapping
    t.anisotropy=4
  }
  crown.anisotropy=4
  return {sky,crown,grain,wash,relief}
}
export type Art=Awaited<ReturnType<typeof loadArt>>

const common=`
${atmosphere}
${airlight}
varying vec3 vModelPoint;
varying vec2 vPage;
uniform float uClock;
uniform vec3 uVisitor;
uniform vec4 uHouse;
#ifdef WOOD
  uniform vec4 uPearl;
#endif
#ifdef EARTH
  uniform vec3 uToes[10];
  varying float vPressure;
#endif
uniform vec3 uSun;
uniform sampler2D uPaint;
uniform sampler2D uGrain;
uniform sampler2D uRelief;
#if defined(WOOD) || defined(LIMB) || defined(VILLAGE)
// Difference of softened steps. When the projected width is below a
// pixel, the line loses opacity without gaining apparent thickness.
float brushedLine(float d,float halfWidth,float blur){
  return smoothstep(-blur,blur,d+halfWidth)-smoothstep(-blur,blur,d-halfWidth);
}
#endif
`

// A traveling front. All vegetative layers sample the same phase, with stiffness
// in vPage.y. Grass roots stay planted and respond to the actual visitor.
const breeze=`
vModelPoint=position;
vPage=uv;
#ifdef EARTH
  // Sample the pressure field on the 20 cm terrain lattice. A single
  // interpolant keeps this independent of screen resolution and depth.
  vec2 soil=(modelMatrix*vec4(transformed,1.)).xz;
  // Sea.ts drives a centimetre-scale tide and two trains of ripples.
  // Let the wet shore recede behind the foam, including on grit decals.
  vPage.y=0.;
  if(position.y>-.28&&position.y<.34){
    float clock=uClock-.57;
    vPage.y=.015*sin(.92*clock)
      +.017*sin(dot(soil,vec2(.87,-.43))-.78*clock)
      +.009*sin(dot(soil,vec2(2.2,.9))+1.83*clock);
  }
  vec2 delta=soil-uHouse.xz;
  vPressure=0.;
  if(dot(delta,delta)<111.){
    for(int i=0;i<10;i++){
      vec2 d=soil-uToes[i].xy;
      float k=max(0.,1.-1.69*dot(d,d));
      vPressure=max(vPressure,k*k*k*k*uToes[i].z);
    }
  }
#endif
#ifdef REEDS
  // A sheaf is described by the root, height, plan-view width and lean.
  // Each instance bends along a different quadratic arc in the breeze.
  float t=uv.y;
  transformed=reedBase.xyz;
  transformed.xz+=reedSpan.xy*(uv.x*2.-1.)*(.937+.22*sin(3.14*t)-.904*t*t)+reedSpan.zw*t*t;
  transformed.y+=reedBase.w*t*(1.15-.15*t);
  vModelPoint=transformed;
  vColor.rgb*=mix(vec3(.168,.302,.346),vec3(1.298,1.164,.992),smoothstep(.037,1.,t))*(.974+.126*uv.x);
#endif
#if defined(BLADE) || defined(TUFT) || defined(LEAVES)
  vec3 w=(modelMatrix*vec4(transformed,1.)).xyz;
  float gust=sin(dot(w.xz,vec2(.74,-.24))+uClock*2.07+sin(w.z*.86-uClock*.49));
  float breeze=gust*.55+sin(dot(w.xz,vec2(1.73,.84))+uClock*3.12)*.24;
  #ifdef BLADE
    float bend=uv.y*uv.y;
    vec2 shell=w.xz-uHouse.xz+vec2(sin(uHouse.w),cos(uHouse.w))*${OFFSET.toFixed(2)};
    float flatten=1.-smoothstep(2.76,4.69,length(shell));
    vec2 dd=w.xz-uVisitor.xz;
    float push=1.-smoothstep(.14,.83,length(dd));
    transformed.xz+=bend*(vec2(-.045-.118*breeze,.039*gust)+push*.31*dd/max(length(dd),.123));
    transformed.y-=bend*(.029*abs(breeze)+push*.147);
    #ifdef REEDS
      transformed.y-=flatten*reedBase.w*t*.922;
    #else
      transformed.y-=flatten*uv.y*.65;
    #endif
  #else
    transformed.xz+=vec2(-.088*breeze,.022*gust)*uv.y;
    transformed.y+=.036*gust*uv.y;
  #endif
#endif
`
const wash=`
// Local coordinates keep the paint moving with the object.
vec3 wpos=cameraPosition-(vec4(vViewPosition,0.)*viewMatrix).xyz;
vec3 N=inverseTransformDirection(normal,viewMatrix);
vec2 paper=vModelPoint.xz+vModelPoint.y*vec2(.676,.925);
float stroke=texture2D(uPaint,paper*.425).g-.751;
float fine=texture2D(uPaint,paper*1.47+.35).g-.751;
float brush=stroke+.6*fine;
float clay=1.+.72*brush;
#ifdef LATCHWOOD
  ${latchGrain}
#elif defined(TURTLESKIN)
  ${turtleSkin}
#elif defined(BARK)
  float cut=texture2D(uGrain,vPage*vec2(1.03,1.39)+.077*brush).g-.387;
  float splits=texture2D(uPaint,vec2(vPage.x*3.,vPage.y*17.)).g-.776;
  float lichen=smoothstep(.13,.274,stroke+.66*fine+.64*cut+N.y*.081);
  diffuseColor.rgb=mix(diffuseColor.rgb,mix(vec3(.063,.163,.074),vec3(.409,.51,.115),max(0.,N.y)),lichen);
  clay=clamp(1.+1.479*brush+3.19*cut+1.39*splits,.366,1.72);
#elif defined(STONE)
  // A few broad, opaque sweeps leave the finer mineral grain visible
  // underneath. Soften the cut when a projected pixel covers the stroke.
  float vein=stroke+.28*fine;
  float bleed=.018+min(.108,.55*fwidth(vein));
  clay=.99+.86*brush+.167*smoothstep(.036-bleed,.044+bleed,vein)
    -.152*smoothstep(.046-bleed,.056+bleed,-vein);
#elif defined(EARTH)
  // Two overlapping impressions of the same brush, pinned to the
  // terrain in metres. Their unrelated scales keep the washes irregular.
  vec2 sand=vModelPoint.xz;
  vec4 dab=texture2D(uGrain,sand*.192+vec2(.03,.48))-.502;
  vec4 slip=texture2D(uGrain,mat2(.293,.161,-.161,.293)*sand)-.502;
  float glaze=dab.r+.58*slip.r;
  float bristle=dab.g+.61*slip.g;
  float dust=dab.b+.57*slip.b;
  float shellChips=dab.a+.61*slip.a;
  float umber=smoothstep(.018,.215,diffuseColor.r-diffuseColor.g);
  float earth=umber*smoothstep(-.31,.096,vModelPoint.y);
  float drift=glaze+.63*bristle;
  brush=stroke*.68+.064*drift;
  float mottling=.206*glaze+.197*bristle+.273*dust+.415*shellChips;
  clay=1.+.82*stroke+clamp(mottling,-.34,.29)*(.43+.57*earth);
  diffuseColor.rgb=max(vec3(0.),diffuseColor.rgb+earth*(vec3(.011,.064,.083)*drift+vec3(.036,.089,.23)*shellChips));
  // Widen the same oyster-shell marks into transparent washes beneath
  // the scuffed surface. The underlying pigment is fixed to the beach.
  vec4 under=texture2D(uGrain,mat2(.067,-.014,.014,.067)*sand)-.502;
  float wash=under.r+.48*glaze+.21*under.g+.26*stroke;
  float bleed=.025+min(.154,.65*fwidth(wash));
  float shell=smoothstep(.071-bleed,.093+bleed,wash);
  float sienna=smoothstep(.081-bleed,.102+bleed,-wash);
  // A darker tide of colour collects at the drying edge of the umber.
  float pool=sienna*(1.-sienna)*(.025/bleed);
  diffuseColor.rgb*=1.+earth*(shell*vec3(.067,.151,.238)-sienna*vec3(.078,.158,.227)-pool*vec3(.18,.31,.28));
  diffuseColor.rgb*=1.+vec3(-.224,-.072,.106)*(1.-umber)*smoothstep(.04,.21,vModelPoint.y);
  // Separate the old strand line, a damp band, and the mirror left by
  // the retreating tide. Only the narrow film moves with the last wave.
  float line=vModelPoint.y+.024*glaze+.016*bristle+.14*stroke;
  float wetLand=smoothstep(-.16,-.015,line);
  float damp=wetLand*(1.-smoothstep(.104,.172,line-.3*vPage.y));
  float film=wetLand*(1.-smoothstep(.037,.087,line-vPage.y));
  float strand=wetLand*(1.-smoothstep(.003,.021,abs(line-.056-vPage.y*.58-.013*drift)));
  float margin=wetLand*smoothstep(.085,.138,line)*(1.-smoothstep(.14,.179,line));
  diffuseColor.rgb*=1.-damp*vec3(.196,.239,.194);
  diffuseColor.rgb+=margin*vec3(.143,.107,.068)*smoothstep(-.1,.176,drift+.75*dust);
  ${northShale}
#elif defined(SKIN) || defined(FACE) || defined(LIMB) || defined(WOOD)
  // The same sapwood under the roof, cheeks and legs. The grain follows
  // the limb, widens into rings round a bud scar and curves with the brow.
  vec2 barkUV=vPage;
  float heart=.0;
  #ifdef FACE
    float a0=abs(vPage.x),b0=vPage.y;
    float knot=length(vec2((a0-.794)*1.6,b0-.232));
    float slope=.094*sin(a0*3.85+1.)+.029*sin(7.*a0+4.*b0)+.019*sin(13.*a0-3.*b0);
    barkUV=vec2(.99*vPage.x+.48,b0*1.095+slope+.244*exp(-9.*knot*knot)+.5);
    heart=(1.-smoothstep(.211,.645,a0))*(1.-smoothstep(.374,.711,abs(b0-.16)));
  #elif defined(WOOD)
    // A cut follows a bundle of the very same fibres as a living leg.
    // Bend the lines into long ovals where a side shoot used to be.
    vec2 bud=vec2(barkUV.x-.53,(barkUV.y-.39)*1.43);
    float crook=.037*sin(barkUV.x*5.1-.36)+.018*sin(barkUV.y*6.283+4.*barkUV.x);
    barkUV.y+=crook+.098*exp(-11.*dot(bud,bud));
  #elif defined(LIMB)
    float bend=.061*sin(5.1*vPage.y-.36)+.037*sin(vPage.x*12.566+4.*vPage.y);
    barkUV=vec2(vPage.y*.81+.12,vPage.x*2.+bend);
  #endif
  ${woodPigment}
#endif
#ifdef FACE
  float a=abs(vPage.x), b=vPage.y;
  float mouthLine=.055+.088*cos(a*2.42)+.039*sin(8.*a-.82)+.16*smoothstep(.63,1.34,a);
  float front=1.-smoothstep(.43,.92,a);
  float under=mix(.07,mouthLine,front);
  float blush=length(vec2((a-.42)*3.6,(b-.169)*2.2));
  float fade=smoothstep(-.099,.106,b-under+brush*.23);
  vec3 gold=mix(vec3(1.,.585,.247),vec3(1.,.762,.434),.52+.46*cos(a*14.));
  gold=mix(gold,vec3(1.,.784,.455),heart*.73);
  vec3 coral=mix(vec3(.889,.31,.086),vec3(.469,.104,.045),smoothstep(.11,.923,b));
  coral=mix(coral,vec3(.99,.302,.085),heart*.84);
  vec3 tone=mix(gold,coral,fade);
  tone=mix(tone,vec3(.992,.188,.083),.53*(1.-smoothstep(.065,.55,blush+brush*.7)));
  // Milk-cream dorsal brush marks, drawn in shell coordinates.
  float swash=length(vec2((a-.64)/.284,(b-.903+.19*sin(7.*a+1.))/.074));
  float swash2=length(vec2((a-.865)/.169,(b-.76+.122*sin(7.*a))/.052));
  float fleck=length(vec2((a-.29)/.065,(b-.794+.022*sin(7.*a))/.052));
  float shell=max(max(1.-smoothstep(.93,1.,swash+brush),1.-smoothstep(.89,1.,swash2+brush)),1.-smoothstep(.89,1.,fleck+brush));
  tone=mix(tone,vec3(1.,.72,.321),shell);
  // A dark living edge where two layers of heartwood meet.
  tone*=1.-.3*smoothstep(.26,1.09,a)*(1.-smoothstep(.005,.044,abs(b-under+.16*ring)));
  tone*=mix(.72,1.,smoothstep(-.85,-.087,b));
  diffuseColor.rgb=tone;
#endif
#if defined(WOOD) || defined(LIMB)
  // Living shell and sawn planks share heartwood, the lighter spring
  // growth and a narrow iron-red margin on the outermost ring.
  vec3 sapwood=vec3(.939,.566,.258);
  #ifdef WOOD
  float source=diffuseColor.r;
  float cut=smoothstep(.144,.974,source);
  vec3 heartwood=mix(vec3(.469,.104,.045),vec3(.889,.31,.086),cut);
  heartwood=mix(diffuseColor.rgb*vec3(1.09,.897,.84),heartwood,.72*smoothstep(.077,.56,source));
  // Take gradients on the uninterrupted stroke, before the wrap or
  // grain modulation. At grazing angles integrate to the duty cycle.
  float axis=barkUV.y+.047*sin(barkUV.x*5.7+2.1)+.024*cos(17.*barkUV.x);
  float nib=.61*length(vec2(dFdx(axis),dFdy(axis)));
  float stripe=fract(axis+brush*.143+.115*ring+.1)-.5;
  float distant=smoothstep(.131,.343,nib);
  float pale=mix(brushedLine(stripe,.054,max(.015,nib)),.108,distant)*smoothstep(.11,.32,source);
  float marginBlur=max(.006,nib);
  float margins=brushedLine(stripe-.057,.009,marginBlur)+brushedLine(stripe+.057,.009,marginBlur);
  float edge=mix(margins,.036,distant);
  vec3 sawn=mix(heartwood,sapwood,smoothstep(.633,.93,source)*.59);
  sawn=mix(sawn,sapwood*(.44+.55*cut),pale*.702);
  diffuseColor.rgb=sawn*(1.-.277*edge);
  #else
  float axis=vPage.y+.064*sin(vPage.x*18.85)+.024*cos(vPage.x*37.7);
  float nib=.61*length(vec2(dFdx(axis),dFdy(axis)));
  float bandpos=axis+brush*.18;
  float bib=brushedLine(bandpos-.455,.067,max(.008,nib));
  float end=smoothstep(.694,.851,bandpos+.36*brush);
  float dotmark=length(vec2((fract(vPage.x*3.+.2)-.5)*3.96,(vPage.y-.211)*12.8));
  vec3 sap=mix(sapwood,vec3(.746,.362,.129),end);
  diffuseColor.rgb=mix(diffuseColor.rgb,sap,max(bib,max(end,1.-smoothstep(.9,1.,dotmark))));
  float mossEdge=brushedLine(bandpos-.521+ring*.09,.0135,max(.0105,nib));
  diffuseColor.rgb*=1.-.51*mossEdge;
  #endif
#endif
#ifdef VILLAGE
  ${villagePigment}
#endif
// Grain follows the rest mesh, ahead of bend, cloth, breath and skinning.
#if !defined(BLADE) && !defined(TUFT) && !defined(EARTH)
  vec2 pigmentUV=vec2(dot(vModelPoint,vec3(.878,.231,-.341)),dot(vModelPoint,vec3(-.112,.741,.816)));
  vec2 tx=dFdx(pigmentUV),ty=dFdy(pigmentUV);
  float tooth=textureGrad(uPaint,pigmentUV*2.278,tx*2.278,ty*2.278).g-.751;
  float hairline=textureGrad(uPaint,pigmentUV.yx*6.725,tx.yx*6.725,ty.yx*6.725).g-.751;
  // The dry, finer impression withdraws smoothly when the longer
  // projected pixel axis spans more than a few brush fibres.
  float contact=1.-smoothstep(.000011,.000237,max(dot(tx,tx),dot(ty,ty)));
  float chalk=smoothstep(.019,.127,tooth)-smoothstep(.026,.126,-tooth);
  float inkTooth=.26*tooth+.18*hairline+.034*chalk;
  inkTooth+=contact*(.204*tooth+.336*hairline+.044*chalk);
  #ifdef FACE
    inkTooth*=1.-.7*heart;
  #endif
  clay+=inkTooth;
#endif
diffuseColor.rgb*=clay;
`
const light=`
float sh=islandShadow();
// Cut the lighting into designed values. Brush and cloud fields break the
// terminator, with a broad amber bounce lip on the lit side of the shadow.
float nl=dot(N,uSun);
float rim=1.-max(0.,dot(normal,normalize(vViewPosition)));
float band=nl+brush*.76;
float face=smoothstep(-.105,-.025,band)*.66+smoothstep(.1,.23,band)*.15+.19*smoothstep(-.3,.9,nl);
float light=smoothstep(.1,.89,sh)*face;
vec3 dark=vec3(.316,.385,.53)+max(0.,N.y)*vec3(.108,.131,.128);
vec3 hi=vec3(1.065,1.012,.907)*(.91+.14*max(0.,nl));
#ifdef VILLAGE
  ${villageLight}
#elif defined(SKIN) || defined(FACE) || defined(LIMB) || defined(WOOD)
  dark=vec3(.424,.343,.405)+max(0.,N.y)*.125;
  // Knife edge on the peel, softer reflected light from the sand below.
  float daylit=smoothstep(-.084,-.039,band*.5+.5*nl);
  light=mix(light,daylit*smoothstep(.23,.71,sh),.43);
  dark+=vec3(.069,.04,.017)*smoothstep(.14,.66,-N.y);
  hi+=.036;
#ifdef WOOD
  dark+=vec3(.076,.071,.026);
#endif
#ifdef FACE
  float soft=(1.-smoothstep(.49,1.03,a))*(1.-smoothstep(.4,.88,abs(b-.24)));
  light=mix(light,.951+.049*max(0.,nl),soft*.924);
#endif
#elif defined(LATCHWOOD)
  ${latchLight}
#elif defined(EARTH)
  // Broken shade picks up the blue of the open sky. The warm half-tone
  // lives on the sunward side of a cast edge, away from the contact dark.
  light=face*mix(sh,smoothstep(.19,.79,sh),.54);
  dark=mix(vec3(.213,.369,.592),vec3(.292,.397,.801),earth);
  hi=vec3(1.076,1.032,.953)*(.94+.101*max(0.,nl));
  dark+=vec3(.159,.054,.008)*smoothstep(.12,.61,sh);
#elif defined(STONE)
  // Group round volumes into a cool reflected plane and two sun planes.
  float plane=nl+.53*stroke;
  float feather=.041+min(.23,.72*fwidth(plane));
  float shelf=smoothstep(.46-feather,.51+feather,plane);
  light=sh*(.75*smoothstep(-.074-feather,-.018+feather,plane)+.25*shelf);
  dark=vec3(.292,.389,.598)+.084*max(0.,N.y);
  hi=vec3(1.123,1.048,.92);
#elif defined(BLADE) || defined(LEAVES) || defined(TUFT)
  // Light through a group of leaves, with cool stems and lemon tips.
  // Use the folded surface, including backlit leaves, for a soft second cut.
  float exposure=.67*abs(nl)+.33*max(0.,N.y)+.49*stroke;
  float spread=.055+min(.21,.69*fwidth(exposure));
  float crown=smoothstep(.39-spread,.5+spread,exposure);
  light=(.151+.849*sh)*(.674+.326*crown);
  dark=vec3(.161,.411,.57);
  hi=mix(vec3(.973,1.036,1.031),vec3(1.327,1.171,.812),crown);
  #ifdef LEAVES
    // The folded leaf sheets share a ridge at u=.5. Let its light
    // stroke die away before the tip and before the blade gets too small.
    float axis=abs(vPage.x-.5);
    float nib=max(.012,fwidth(vPage.x)*.65);
    float nearLeaf=1.-smoothstep(.044,.188,nib);
    float sap=1.-smoothstep(.49,.97,vPage.y);
    float vein=1.-smoothstep(.013-nib,.013+nib,axis);
    float lip=smoothstep(.447-nib,.484+nib,axis);
    float green=smoothstep(.0,.062,diffuseColor.g-diffuseColor.r*.81);
    diffuseColor.rgb*=1.+nearLeaf*green*(sap*vein*vec3(.77,.42,.16)-lip*vec3(.411,.296,.144));
  #endif
#endif
vec3 lit=mix(dark,hi,light);
vec3 outgoingLight=diffuseColor.rgb*lit;
outgoingLight+=diffuseColor.rgb*vec3(.096,.038,.009)*(1.-smoothstep(-.1,.05,band))*smoothstep(-.45,-.1,band);
#ifdef STONE
  // Keep the sun-facing dry edge on the rock as the viewer passes it.
  outgoingLight+=sh*shelf*smoothstep(.059,.112,vein)*vec3(.1,.079,.038);
  outgoingLight+=(1.-light)*vec3(.004,.012,.022);
#elif defined(VILLAGE)
  ${villageEdge}
#elif !defined(LEAVES) && !defined(TUFT) && !defined(BLADE) && !defined(EARTH)
  float rake=smoothstep(.715,.92,rim+.3*brush);
  outgoingLight+=rake*smoothstep(.08,.21,nl)*sh*vec3(.153,.126,.077);
#endif
#if defined(SKIN) || defined(FACE) || defined(LIMB) || (defined(WOOD) && !defined(VILLAGE))
  ${woodGlint}
#elif defined(LATCHWOOD)
  ${latchGlint}
#elif defined(TURTLESKIN)
  ${turtleLight}
#elif defined(LATCHGOLD)
  ${latchBronze}
#endif
// Warm pockets of reflected light in the cedar chamber.
vec3 hh=wpos-uHouse.xyz;
float hc=cos(uHouse.w),hs=sin(uHouse.w);
vec2 h=mat2(hc,hs,-hs,hc)*hh.xz;
#ifdef EARTH
  // Wet sand only picks up a broad cool glint. A broken peach line at
  // eye level keeps the distant route legible under grazing light.
  float skim=smoothstep(.54,.9,rim+.16*brush);
  outgoingLight+=sh*smoothstep(.08,.27,nl)*skim*vec3(.058,.046,.029);
  outgoingLight=mix(outgoingLight,outgoingLight*vec3(.86,1.04,1.16)+vec3(.052,.151,.167)*(.39+.61*sh),
    film*(.62+.38*skim));
  float salt=film*smoothstep(.17,.43,drift+.8*shellChips)+strand*smoothstep(-.027,.165,drift+.61*dust);
  outgoingLight+=salt*sh*vec3(.136,.159,.133);
  outgoingLight*=1.-vPressure*vec3(.505,.475,.422);
  vec2 beneath=(h+vec2(0.,${(OFFSET+.23).toFixed(2)}))/vec2(4.1,5.9);
  outgoingLight*=1.-.737*(1.-smoothstep(.0,1.,dot(beneath,beneath)))*clamp(2.185-uHouse.y*.36,.42,1.);
#endif
float inside=(1.-smoothstep(.94,1.13,max(abs(h.x)/2.55,abs(h.y)/2.2)))*smoothstep(-.21,.08,hh.y)*(1.-smoothstep(2.65,3.84,hh.y));
float pools=1./(.65+dot(h-vec2(0.,-1.22),h-vec2(0.,-1.22))+.52*pow(abs(hh.y-1.),2.));
outgoingLight+=inside*diffuseColor.rgb*vec3(.264,.137,.017)*(.713+pools);
float windPhase=dot(wpos.xz,vec2(.74,-.24))+uClock*2.07+sin(wpos.z*.86-uClock*.49);
#if defined(SKIN) || defined(FACE) || defined(LIMB)
  outgoingLight=cloudWash(outgoingLight,wpos,uSun,uClock,.37*(1.-inside));
#else
  outgoingLight=cloudWash(outgoingLight,wpos,uSun,uClock,(.33+.67*sh)*(1.-inside));
#endif
#ifdef BLADE
  outgoingLight+=diffuseColor.rgb*vec3(.21,.17,.045)*smoothstep(.53,.91,sin(windPhase))*vPage.y;
#endif
if(wpos.y<.032){
  float depth=max(0.,-wpos.y);
  outgoingLight=mix(outgoingLight,vec3(.014,.33,.419),.24*smoothstep(0.,.49,depth));
  // Two interference fields cast broken sun webs on sand and swimmers.
  vec2 g=wpos.xz*6.8+vec2(wpos.y*.83,wpos.y*.42);
  float tick=uClock*.72;
  g+=vec2(1.39*sin(.59*g.y+tick),1.24*cos(.53*g.x-tick*1.11))+.64*sin(g.yx*1.47+tick);
  float wave=sin(g.x+tick*.53)+sin(.866*g.y-.5*g.x-tick*.71)+cos(.866*g.y+.5*g.x+tick*.28);
  float cells=1.-smoothstep(.009,.238,abs(wave+.39));
  float sparkle=cells*(.27+.67*max(0.,sin(.514*g.y+.342*g.x+tick)));
  outgoingLight+=vec3(.183,.409,.239)*sparkle*smoothstep(.024,.208,depth)*(1.-smoothstep(.88,1.52,depth))*sh;
  outgoingLight*=1.-.31*smoothstep(.631,1.54,depth);
}
float evening=nightAmount(),sunset=sunsetAmount();
vec3 shadeRose=mix(vec3(.418,.24,.408),vec3(1.13,.642,.277),light);
vec3 moon=mix(vec3(.057,.102,.226),vec3(.176,.355,.567),light);
float threshold=1.-smoothstep(.34,2.87,length(vec3(h.x,hh.y-1.,h.y-2.28)));
float windows=1.-smoothstep(.37,2.03,length(vec3(h.x,hh.y-1.4,abs(h.y)-2.27)));
windows+=1.-smoothstep(.37,2.03,length(vec3(abs(h.x)-2.63,hh.y-1.43,h.y)));
float lanterns=max(.73*inside,max(.771*windows,.957*threshold));
vec3 warmth=vec3(1.14,.557,.235)*lanterns;
moon+=warmth;
shadeRose+=warmth*.41;
vec3 nightLight=outgoingLight*moon + vec3(.004,.012,.033)*(1.-inside);
nightLight+=vec3(.048,.146,.223)*rim*rim*rim*(1.-lanterns)*max(.16,dot(N,uSun));
#ifdef LATCHGOLD
${latchMoon}
#endif
#ifdef FACE
nightLight+=vec3(.148,.077,.023)*soft*diffuseColor.rgb+shell*vec3(.833,.424,.092);
#endif
outgoingLight=mix(outgoingLight,outgoingLight*shadeRose,sunset);
outgoingLight=mix(outgoingLight,nightLight,evening);
${woodPearl}
outgoingLight+=totalEmissiveRadiance;
outgoingLight=islandAir(outgoingLight,wpos,uSun);
`
export function glaze(root:T.Object3D,art:Art,done=new Set<T.Material>()){
  root.traverse(obj=>{
    if(!(obj instanceof T.Mesh)) return
    const mats:T.Material[]=Array.isArray(obj.material)?obj.material:[obj.material]
    for(const displayed of mats){
      const m=sourceMaterial(displayed)
      if(done.has(m))continue
      if(m instanceof CasementGlass){
        done.add(m)
        silverGlass(m,art.sky)
        continue
      }
      if(!(m instanceof T.MeshLambertMaterial))continue
      done.add(m)
      if(m.name==='tailoring'){tailorSurface(m,art.wash,house,obj.geometry);continue}
      const houseFinish=villageFinish(m)
      const tag=houseFinish??(['latchwood','latchgold','turtleskin','wood','bark','stone','earth','leaves','tuft','blade','reeds','skin','face','limb'].includes(m.name)?m.name.toUpperCase():'BODYPAINT')
      m.customProgramCacheKey=()=>tag
      m.onBeforeCompile=shader=>{
        if(tag==='BODYPAINT'||houseFinish){
          // Narrow street inlays can cover one MSAA sample while their
          // pixel centre lies far outside the triangle. Avoid extrapolating
          // the two edge pigments to black at grazing angles.
          shader.vertexShader=shader.vertexShader.replace('#include <color_pars_vertex>',
            T.ShaderChunk.color_pars_vertex.replace('varying vec4 vColor','centroid varying vec4 vColor'))
          shader.fragmentShader=shader.fragmentShader.replace('#include <color_pars_fragment>',
            T.ShaderChunk.color_pars_fragment.replace('varying vec4 vColor','centroid varying vec4 vColor'))
        }
        Object.assign(shader.uniforms,{uPearl:pearlPulse,uClock:time,uToes:{value:toes},uHouse:{value:house},uHour:skyPhase,uVisitor:viewer,uSun:{value:sun},uPaint:{value:art.wash},uGrain:{value:art.grain},uRelief:{value:art.relief}})
        if(tag==='EARTH')shader.uniforms.uGrain={value:groundPigment()}
        const base=houseFinish?'#define VILLAGE\n'+(tag==='VILLAGE_CEDAR'?'#define WOOD\n':'')
          :tag==='REEDS'?'#define BLADE\n':''
        const pre='#define '+tag+'\n'+base+common+'\n'
        const attrs=tag==='REEDS'?'attribute vec4 reedBase;\nattribute vec4 reedSpan;\n':''
        shader.vertexShader=pre+attrs+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n'+breeze)
        shader.fragmentShader=pre+shader.fragmentShader
          .replace('#include <shadowmap_pars_fragment>',penumbra)
          .replace(/#include <lights_lambert_fragment>[\s\S]*?#include <envmap_fragment>/,wash+light)
      }
    }
  })
}
