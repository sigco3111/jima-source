import * as T from 'three'
import {atmosphere,lightDirection,skyPhase} from './atmosphere.ts'
import {sunSkin,audience} from './sunskin.ts'
import {airlight} from './airlight.ts'
import {penumbra} from './shade.ts'
import {clothFolds} from './cloth-folds.ts'

// A single skinned draw. Fibre coordinates use the unposed pattern.
// Light follows the posed surface, with moving reflections reserved for fittings.
const varying=`
varying highp vec3 vCut;
varying vec2 vThread;
varying float vStock;
#ifdef JIMA_FOLDS
  varying vec2 vFold;
#endif
`
const lamps=`
${sunSkin}
uniform vec3 uSun;
uniform float uPrint;
uniform sampler2D uPaint;
${atmosphere}
${airlight}
float plate(vec3 r,vec3 direction,vec2 halfWidth){
  vec3 x=normalize(cross(direction,vec3(0.,1.,0.)));
  vec3 y=cross(direction,x);
  vec2 q=abs(vec2(dot(r,x),dot(r,y)))/halfWidth;
  return (1.-smoothstep(.52,1.14,max(q.x,q.y)))*smoothstep(.28,.5,dot(r,direction));
}
float yarn(vec2 p){
  // Fade using projected thread pitch before a weave breaks up into moiré.
  vec2 k=1.-smoothstep(vec2(.19),vec2(.49),fwidth(p));
  vec2 a=cos(6.2831853*p);
  return .45*dot(k,a)+k.x*k.y*.43*a.x*a.y;
}
`
// The legacy texture baker uses the same two rest-space fields as the
// joined fitting mesh. Coverage mixes opaque dyes, never fragment alpha.
const training=`
uniform vec3 uComplexion;
uniform float uBroad;
uniform float uTorso;
uniform float uSculpt;
varying vec2 vFitting;
vec4 fittingInk(vec3 tone){
  vec2 distances=(vFitting-.5)*.08;
  float edge=max(distances.x,distances.y);
  float width=max(.00031,.592*fwidth(edge));
  float cover=smoothstep(-width,width,edge);
  float lower=step(distances.x,distances.y);
  float topEdge=.0065-.0005*smoothstep(.185,.208,vThread.y);
  float bottomEdge=.006+.004*smoothstep(.017,.044,uTorso-vThread.y);
  float binding=mix(topEdge,bottomEdge,lower);
  float trim=1.-smoothstep(binding-width,binding+width,edge);
  float d=abs(edge-.45*binding);
  float aa=max(.00032,.61*fwidth(edge));
  float line=smoothstep(-aa,aa,.00065-d)-smoothstep(-aa,aa,-.00065-d);
  vec3 teal=mix(vec3(.011,.124,.096),vec3(.007,.083,.094),uBroad);
  vec3 fabric=mix(teal*(1.-.36*lower),vec3(.008,.04,.05),trim);
  fabric=mix(fabric,vec3(.982,.525,.15),.61*line);
  return vec4(mix(tone,fabric,cover),1.-cover);
}
`

const tailoring=`
vec3 world=cameraPosition-(vec4(vViewPosition,0.)*viewMatrix).xyz;
vec3 n=inverseTransformDirection(normal,viewMatrix);
vec3 v=isOrthographic?vec3(viewMatrix[0].z,viewMatrix[1].z,viewMatrix[2].z):normalize(cameraPosition-world);
vec3 key=normalize(uSun);
float shadow=dressLight(islandShadow());
float stock=floor(.5+vStock);
float skin=1.-step(.45,abs(stock-1.));
float metal=1.-step(.45,abs(stock-2.));
float matte=1.-step(.45,abs(stock-3.));
float tape=1.-step(.45,abs(stock-4.));
float knit=1.-step(.45,abs(stock-5.));
float glass=1.-step(.45,abs(stock-6.));
float hide=1.-step(.45,abs(stock-7.));
float textile=1.-skin-metal-glass-matte-hide;
#ifdef JIMA_TRAINING
  // The old yoke, shorts and cuffs have separate stock IDs. Repaint all
  // three, including areas above the new waist and below each opening.
  vec4 kit=fittingInk(mix(uComplexion,diffuseColor.rgb,skin));
  diffuseColor.rgb=kit.rgb;
  skin=kit.w;
  textile=1.-kit.w;
  knit=0.;
#endif
float facing=clamp(dot(n,v),0.,1.),fall=1.-facing;
float shade=dot(n,key);
// Grazing PCF taps on the lit side can hit the neighbouring thread.
// Preserve true occlusion but suppress the half-visible self-shadow.
float graze=(1.-uPrint)*(1.-smoothstep(.12,.59,shade));
shadow=mix(shadow,smoothstep(.074,.426,shadow),graze);
vec3 halfDir=v+key;
float shine=max(0.,dot(n,halfDir*inversesqrt(max(1.e-6,dot(halfDir,halfDir)))));
float high=clamp(.5+.5*n.y,0.,1.);
float night=nightAmount();
// Set the terminator on the moving form. The weave never drives it.
// Let very small folds average over their pixel footprint.
float incidence=shade+.083*n.y-.049;
float width=clamp(.79*fwidth(incidence),.026,.22);
float gate=smoothstep(-width,width,incidence);
float direct=mix(gate,smoothstep(-.54,.94,shade),.103);
float visibility=mix(smoothstep(.135,.819,shadow),shadow,.284);
float lit=direct*visibility;
float transmission=smoothstep(-.57,.74,shade)*shadow;
float edge=clamp(.93*fwidth(facing),.025,.19);
float edgeMask=1.-smoothstep(.17-edge,.17+edge,facing);
float gleamAA=clamp(.75*fwidth(shine),.007,.095);
float glint=smoothstep(.923-gleamAA,.923+gleamAA,shine)*shadow;
float rim=edgeMask*smoothstep(-.23,.71,shade)*(.55+.45*shadow);
// Garment colour follows the original cut, including the stitched bands.
// Filter each axis separately before blending it into the painted dye.
vec2 cut=vec2(dot(vCut,vec3(.903,.106,.49)),dot(vCut,vec3(-.17,.981,.168)));
float relief=texture2D(uPaint,cut*vec2(10.1,6.8)).g-.751;
#ifdef JIMA_FOLDS
  float weave=yarn(vec2(1.-.38*knit-.34*tape,1.)*cut*(238.-94.*knit));
#else
  float weave=yarn(vec2(1.-.28*knit-.34*tape,1.)*cut*(406.-155.*knit));
#endif
vec3 dye=max(diffuseColor.rgb,vec3(0.));
dye*=1.+textile*(weave*(.016+.041*knit+.018*tape)+.092*relief)+hide*.133*relief;
// Upward-facing folds catch a sliver of blue sky even with the moon
// behind the actor. This masks a colour fill, never a second cast shadow.
float skyward=n.y-.416*n.x;
float pitchAA=clamp(.73*fwidth(skyward),.033,.24);
float lift=smoothstep(.125-pitchAA,.125+pitchAA,skyward)*(1.-lit);
#ifdef JIMA_FOLDS
  // A broad half tone on the hills of a fold. Keep the ink on its far
  // side pinned to the cut, even while the cast shadow passes across it.
  float bend=(255.*vFold.x-128.)/127.;
  float pitch=max(length(dFdx(vCut)),length(dFdy(vCut)));
  float legible=1.-smoothstep(.0018,.005,pitch);
  float trough=smoothstep(.047,.43,-bend);
  float ridge=smoothstep(.146,.51,bend);
  float piping=1.-smoothstep(.16,.56,fwidth(vFold.y));
  float hem=smoothstep(.58,.91,vFold.y)*piping;
  float pressure=legible*(.27*trough+.34*hem);
  float foldLight=incidence+(.078*ridge-.098*trough)*legible+.034*relief;
  float bloom=smoothstep(.386-width,.42+width,foldLight);
  float broad=smoothstep(.713-width,.751+width,foldLight);
  float turned=smoothstep(-width-.062,width-.043,foldLight);
  float plane=(.51*turned+.35*bloom+.14*broad)*visibility;
  float sideLight=smoothstep(-.22,.51,shade);
  float lip=smoothstep(.31,.72,bend)*(.11+.89*visibility)*sideLight*legible;
  // Short, spaced hatching at the value break. Lose it before the marks
  // shrink to a pixel instead of making a second screen-space outline.
  float rake=dot(vCut,vec3(38.,-54.,19.))+.32*relief;
  float inkAA=max(.015,.58*fwidth(rake));
  float scratch=(1.-smoothstep(.079-inkAA,.079+inkAA,abs(fract(rake)-.5)))*
    (1.-smoothstep(.083,.215,inkAA));
  float stitch=smoothstep(.22,.43,vFold.y)*(1.-smoothstep(.51,.72,vFold.y))*piping;
#endif
vec3 soft;
if(skin>.5){
  // Exposed arms share the face palette in sunlight and moonlight.
  vec3 paint=dye*mix(vec3(.666,.433,.405),vec3(1.13,1.024,.956),lit);
  paint*=.961+.069*high;
  paint+=dye*vec3(.125,.028,.011)*gate*(1.-gate);
  paint+=vec3(.058,.032,.023)*glint+.093*rim*vec3(1.,.615,.376);
  soft=uShore>.5?faceAndBody(dye,world,n,v,key,shadow,.633,relief):paint;
  #ifdef JIMA_TRAINING
    float h=vThread.y;
    float x=abs(vThread.x);
    float neck=(1.-smoothstep(.001,.086,h))*(1.-smoothstep(.037,.079,x));
    float pit=exp(-pow(abs((x-(.127+.029*uBroad))/.043),2.)-pow(abs((h-.165)/.053),2.));
    soft*=1.-.16*neck-.117*pit;
  #endif
}else{
  // A warm light shape and a single cooler ink for the reverse side.
  // Return a little sky colour to dark indigo without greying the reds.
  vec3 fibre=sqrt(dye);
  vec3 ink=dye*vec3(.507,.516,.652)+fibre*vec3(.026,.025,.034);
  vec3 sun=dye*vec3(1.135,1.084,.976)+fibre*vec3(.024,.019,.01);
  soft=mix(ink,sun,lit)*(.932+.113*high);
  soft*=1.-.11*(1.-shadow);
  vec3 chalk=vec3(1.,.862,.63);
  float fold=glint*(.026*textile+.037*tape+.127*hide+.027*matte);
  soft+=fibre*chalk*fold;
  soft+=rim*(fibre+.115)*mix(chalk,vec3(.646,.782,1.),night)*(.154+.089*uPrint);
  #ifdef JIMA_FOLDS
    // Colour remains in the shadows. Save the brightest, warmest accents
    // for short ridges that turn into the key, away from the deep hems.
    vec3 umber=dye*vec3(.352,.339,.472)+fibre*vec3(.049,.052,.092);
    vec3 thread=dye*vec3(1.36,1.174,.97)+fibre*vec3(.082,.065,.04);
    vec3 cloth=mix(umber,thread,plane)*(.922+.134*high);
    cloth*=1.-.12*(1.-shadow)-.11*(1.-high);
    cloth+=fibre*(.102*lift*vec3(.51,.72,1.)+.15*lip*chalk);
    cloth*=1.-pressure-.37*scratch*max(trough,ridge*.62)*(1.-plane);
    cloth+=fibre*chalk*stitch*legible*(.055+.33*scratch);
    cloth+=rim*(fibre+.081)*mix(chalk,vec3(.646,.782,1.),night)*(.082+.216*legible);
    float keyline=1.-smoothstep(.09-edge,.125+edge,facing);
    cloth*=1.-keyline*legible*(.63-.49*sideLight);
    soft=mix(soft,cloth,textile);
  #endif
}
if(metal>.5||glass>.5){
  // The bands of a polished fastening are broad enough to read in motion.
  vec3 r=reflect(-v,n);
  float strip=plate(r,normalize(vec3(-.583,.5,.74)),vec2(.172,.53));
  float box=plate(r,normalize(vec3(.63,.409,.63)),vec2(.37,.24));
  float cap=plate(r,normalize(vec3(-.25,.932,-.183)),vec2(.56,.167));
  vec3 reflection=vec3(1.,.841,.698)*strip+vec3(.607,.743,1.)*box+vec3(1.,.62,.31)*cap;
  float horizon=smoothstep(-.086,.114,r.y);
  float fresnel=pow(fall,4.);
  if(glass>.5){
    float ring=length(vThread*2.-1.);
    vec3 thin=mix(vec3(.165,.223,.421),vec3(.449,.168,.226),.5+.5*sin(6.34*ring+2.*r.x));
    soft=dye*(.68+lit*.45)+thin*(.009+.12*fresnel+.048*ring*ring);
    soft+=reflection*vec3(.57,.56,.89)*(.132+.5*fresnel);
    soft+=vec3(.89,.655,.471)*pow(shine,156.);
  }else{
    vec3 room=mix(vec3(.384,.29,.347),vec3(1.16,1.093,.96),horizon);
    soft=dye*(room+.157+.388*lit)+reflection*(.165+.64*dye);
    soft+=vec3(1.,.846,.597)*(.257*fresnel+.294*glint);
  }
}
#ifdef JIMA_TRAINING
if(uSculpt>.0){
  float clay=.543+.377*shade+.096*n.y+.067*high;
  clay+=.151*pow(shine,10.)+.069*rim;
  clay*=mix(.695,1.,shadow);
  float shadeBase=mix(dot(dye,vec3(.2126,.7152,.0722))*1.43,.74,skin);
  soft=mix(soft,shadeBase*vec3(.92,.957,1.06)*clay+.026,uSculpt);
}
#endif
if(uShore>.5){
  soft=islandTint(soft,world,uHour,transmission);
  if(skin<.5){
    float inside=windowFill(world);
    // The same sky shape catches amber at dusk and blue at night.
    vec3 sky=night*vec3(.021,.037,.064)*(.646+1.4*lift);
    sky+=sunsetAmount()*vec3(.057,.031,.038)*lift;
    soft+=sky*(1.-inside)*sqrt(dye);
    #ifdef JIMA_FOLDS
      float dusk=sunsetAmount();
      float reverseLight=smoothstep(-.52,.62,shade)*(1.-smoothstep(.13,.42,facing))
        *(1.-smoothstep(.061,.16,edge))*legible;
      // Sunlit stone returns warm light into the shaded side of the
      // garment. Preserve the local dye and let its hue cool at dusk.
      vec3 bounce=mix(vec3(.32,.34,.25),vec3(.45,.185,.135),dusk)*dye*(1.-night);
      bounce+=vec3(.033,.061,.122)*sqrt(dye)*dusk;
      vec3 rimInk=mix(vec3(.41,.32,.22)+vec3(.52,.17,.04)*dusk,vec3(.16,.34,.63),night);
      soft+=textile*(1.-inside)*(bounce*(.72+.49*high)*(1.-plane)*(1.-pressure)
        +(sqrt(dye)+.08)*rimInk*reverseLight);
    #endif
    soft+=inside*dye*vec3(.183,.089,.035)*(.61+.56*night);
  }
}
vec3 outgoingLight=islandAir(soft,world,key);
`
export function tailorSurface(m:T.MeshLambertMaterial,wash:T.Texture,house:T.Vector4,g?:T.BufferGeometry){
  const form=m.userData.training?.torso?m.userData.training:undefined
  const folds=g&&!m.userData.training&&clothFolds(g)
  m.customProgramCacheKey=()=>form?'jima-conditioning-ink':folds?'jima-cloth-ink':'jima-tailoring-ink'
  const study={value:0}
  m.userData.study=study
  const print={value:0}
  m.userData.print=print
  m.onBeforeCompile=shader=>{
    Object.assign(shader.uniforms,audience(m.userData.islander),{uSun:{value:lightDirection},uPaint:{value:wash},uHour:skyPhase,uShell:{value:house},uPrint:print})
    shader.vertexShader=varying+'attribute float surface;\n'+shader.vertexShader
      .replace('#include <begin_vertex>','#include <begin_vertex>\nvCut=position;vThread=uv;vStock=surface;')
    if(folds){
      shader.defines={...shader.defines,JIMA_FOLDS:1}
      shader.vertexShader='attribute vec2 fold;\n'+shader.vertexShader
        .replace('#include <begin_vertex>','#include <begin_vertex>\nvFold=fold;')
    }
    if(form){
      shader.defines={...shader.defines,JIMA_TRAINING:1}
      shader.vertexShader='attribute vec3 atlas; varying vec2 vFitting;\n'+shader.vertexShader
        .replace('#include <begin_vertex>','#include <begin_vertex>\nvFitting=atlas.yz;')
      Object.assign(shader.uniforms,{uComplexion:{value:form.skin},uBroad:{value:form.broad},uTorso:{value:form.torso},uSculpt:study})
    }
    shader.fragmentShader=varying+lamps+(form?training:'')+shader.fragmentShader
      .replace('#include <shadowmap_pars_fragment>',penumbra+`// Studio key through a broad silk. Solve receiver-plane depth from
// the light-space UV derivatives, then convolve the shadow with a
// fixed disk. A grazing plane should never cast stripes onto itself.
float dressLight(float fallback){
#if defined(USE_SHADOWMAP) && NUM_DIR_LIGHT_SHADOWS > 0 && defined(SHADOWMAP_TYPE_PCF)
  if(uPrint>.5){
    vec3 q=vDirectionalShadowCoord[0].xyz/vDirectionalShadowCoord[0].w;
    vec3 a=dFdx(q), b=dFdy(q);
    float det=a.x*b.y-b.x*a.y;
    vec2 slope=vec2(a.z*b.y-b.z*a.y,a.x*b.z-b.x*a.z);
    slope*=sign(det)/max(abs(det),1.e-13);
    slope*=min(1.,.72/max(.00001,length(slope)));
    vec2 radius=vec2(9.4)/directionalLightShadows[0].shadowMapSize;
    vec2 turn=vec2(.686,.728);
    float pen=0.,sum=0.;
    for(int i=0;i<32;i++){
      float r=(float(i)+.4)/32.;
      turn=mat2(-.7373689,.6754903,-.6754903,-.7373689)*turn;
      vec2 off=turn*radius*sqrt(r);
      float w=1.-.82*r;
      float z=q.z+dot(slope,off)+directionalLightShadows[0].shadowBias;
      pen+=w*texture(directionalShadowMap[0],vec3(q.xy+off,z));
      sum+=w;
    }
    return pen/sum;
  }
#endif
  return fallback;
}
`)
      .replace(/#include <lights_lambert_fragment>[\s\S]*?#include <envmap_fragment>/,tailoring)
  }
}
