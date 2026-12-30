declare const __BUFFER_WORKER__:boolean
import * as T from 'three'
import {Surface,mm,pivot,type XYZ,curve,pad,lerp3} from './surface.ts'
import {shelter} from '../assets/estuary-light.ts'
import {shelter as pilotShelter} from '../assets/pilot-light.ts'
import {faceZ,cranium} from './skull.ts'
import {sunSkin,audience} from './sunskin.ts'
import {dollyLight,boxShadow} from './softbox.ts'
import {jersey,clothHelpers} from './jersey.ts'
import {headshape} from './headshape.ts'
import {throat,collar} from './nape.ts'
import {pinna} from './pinna.ts'
import {socket,sclera} from './socket.ts'
import {corneaKey,performanceKeys,mouth,applyPose,restFace,wideEye,type Pose} from './acting.ts'
import {naris} from './ala.ts'
import {lips} from './lip.ts'
import {filaments} from './filaments.ts'
import {lightDirection,skyPhase} from './atmosphere.ts'
import {penumbra} from './shade.ts'
import {mix,smooth,TAU} from './math.ts'

export function mask(bust=false){
  const s=new Surface([228,161,116])
  const holes=cranium(s)
  socket(s,holes[0],1)
  socket(s,holes[1],-1)
  lips(s,holes[2])
  naris(s,holes[3],1)
  naris(s,holes[4],-1)
  throat(s,bust)
  return s
}
export function pinnae(){
  const s=new Surface()
  const {position:p,index,tone:c}=pinna()
  for(const sign of [1,-1]){
    const o=s.points.length
    for(let i=0;i<p.length;i+=3){
      s.point([p[i]*sign,p[i+1],p[i+2]],[c[i],c[i+1],c[i+2]],[7,sign,0])
    }
    for(let i=0;i<index.length;i+=3)
      s.quad(index[i]+o,index[i+1]+o,index[i+2]+o,index[i]+o,sign<0)
  }
  return s
}

const shared=`
// Thin lip and eyelid triangles can cover a sample without covering its
// pixel centre. Keep pigment and cavity inside that triangle under MSAA.
centroid varying vec3 resting,inkBase,pixel,reg;
centroid varying float shadeCast,vRestZ,vHeight;
varying vec2 thread;
varying vec3 lightLoss,portraitUp,portraitRight;
`
const tools=`
${sunSkin}
${clothHelpers}
uniform vec3 keyDir,irisColor;
uniform float uBroad,uTorso,uPilot,uLamp;
uniform float study,phase,canopy,opening;
uniform vec2 pupil,closing;
float spot(vec2 v){return exp(-dot(v,v));}
// Continuous three-dimensional noise in the undeformed surface.
float seed(vec3 p){
  p=fract(p*vec3(.1031,.1030,.0973));
  p+=dot(p,p.zyx+31.32);
  return fract((p.x+p.y)*p.z);
}
float noise3d(vec3 p){
  vec3 a=floor(p),t=fract(p);t=t*t*(3.-2.*t);
  vec3 i=vec3(1,0,0), j=i.zxy,k=i.yzx;
  return mix(
    mix(mix(seed(a),seed(a+i),t.x),mix(seed(a+j),seed(a+j+i),t.x),t.y),
    mix(mix(seed(a+k),seed(a+i+k),t.x),mix(seed(a+j+k),seed(a+j+i+k),t.x),t.y),t.z);
}
`

const paintEye=`
vec2 p=vec2(abs(resting.x),resting.y);
float side=sign(resting.x);
float u=clamp((p.x-89.1)/43.7,-1.,1.);
float seam=427.18-11.72*u+4.91*pow(max(0.,u),2.39);
float arc=sqrt(max(0.,1.-u*u));
float hi=seam-arc*(23.81-10.83*u-2.62*u*u);
float lo=seam+arc*(19.42+8.99*u-1.93*u*u);
float blink=side>0.?closing.x:closing.y;
p.y+=reg.y*max(0.,-blink/${wideEye});
float closed=mix(438.90,420.37,.5+.5*u)+8.25*(1.-u*u);
hi=mix(hi,closed,blink);lo=mix(lo,closed,blink);
float distanceLid=p.y-hi;
vec2 cornea=(p-vec2(85.1,423.13)-vec2(18.*pupil.x*side,-13.*pupil.y))/vec2(23.26,23.85);
// The pilot lids close over a round iris. Compensate for the shallower
// aperture without flattening the pupil or the reflected softbox.
cornea=(cornea+vec2(.056,.013)*uPilot)*mix(vec2(1.),vec2(1.217,1.027),uPilot);
float r=length(cornea);
float filterWidth=clamp(.53*fwidth(r),.005,.174);
float angle=atan(cornea.y,cornea.x);
float open=abs(dot(n,v));
float crease=smoothstep(-.78,4.83,min(lo-p.y,distanceLid));
float temper=.246+.754*smoothstep(1.,32.,distanceLid);
float tear=spot((p-vec2(45.,438.))/vec2(7.7,10.))+spot((p-vec2(133.,419.))/vec2(9.,12.));
vec3 white=mix(vec3(.626,.405,.251),vec3(.514,.196,.113),tear);
white*=mix(vec3(.53,.397,.341),vec3(1.),crease)*(.64+.36*arc);
white*=temper*mix(.701,1.,open)*mix(.54,1.,visibility);
// A wavy collarette separates the tightly woven inner spokes from the
// more transparent outer iris. Work in wrapped radial coordinates,
// filtering the finer striae first as the head moves into the distance.
vec2 radial=cornea/max(r,.01);
float focus=1.-smoothstep(.022,.095,filterWidth);
float root=side*26.73;
float knots=noise3d(vec3(radial*6.14,root+r*3.5));
float ridge=.581+.088*(knots-.5)+.034*cos(angle*16. + sin(23.*angle));
float broken=noise3d(vec3(radial*16.,root+r*9.26));
float col=spot(vec2((r-ridge-.129*(broken-.5))/.034,0.));
float bend=.23*cos(angle*9.-r*7.)+6.8*knots;
float branch=sin(angle*27.+r*6.71+bend)+.38*sin(angle*42.-r*7.14+bend*.82);
float threads=noise3d(vec3(radial*35.3,root+r*6.6));
float strands=mix(0.,.36*branch+1.1*(threads-.5)+.203*cos(angle*82.+bend),focus);
float river=smoothstep(.386,.542,r)*(1.-smoothstep(.764,1.,r));
float brighten=(.314+.463*smoothstep(-.26,.812,cornea.y));
float translucency=smoothstep(-.46,.76,cornea.y);
float wave=brighten*(.783+.358*knots+.173*focus*col+.225*strands);
vec3 iris=irisColor*wave;
iris+=river*vec3(.049,.024,.004)*(.23+1.73*broken*knots+.196*strands);
iris*=.57+.43*smoothstep(.418,.741,r+.127*broken);
iris=mix(iris,vec3(.015,.008,.004),.872*smoothstep(.78,1.01,r));
float pupilAlpha=1.-smoothstep(.341-filterWidth,.383+filterWidth,r);
iris=mix(iris,mix(vec3(.007,.004,.003),vec3(.019,.011,.006),translucency),pupilAlpha);
iris*=mix(vec3(1.),vec3(.84,.89,.923),uPilot);
iris*=mix(.133,1.,temper)*(.562+.438*visibility);
// Leave a single pool of pigment beneath a graphic upper lid.
float pool=smoothstep(.095-filterWidth,.18+filterWidth,cornea.y);
vec3 dye=mix(irisColor*vec3(.27,.238,.29),irisColor*1.18,pool);
dye=mix(dye,vec3(.014,.006,.009),.88*max(pupilAlpha,smoothstep(.76,1.,r)));
iris=mix(iris,dye,.63);
white=mix(white,mix(vec3(.489,.335,.25),vec3(.973,.843,.67),
  smoothstep(4.,9.,distanceLid)),.77);
vec3 glass=mix(iris,white,smoothstep(.986-filterWidth,1.012+filterWidth,r));
// Warm softbox riding the cornea. Small change in angle as
// the highlight crosses the eye.
float via=dot(normalize(l+v),n);
vec2 fleck=vec2(cornea.x*side,cornea.y)-vec2(.241,-.338);
fleck+=vec2(.113*(.147-l.x)+.117*(.86-via)*side,.075*(l.y-.538));
float sparkle=smoothstep(.15,.836,open)*smoothstep(1.,6.1,distanceLid)*mix(.514,1.,visibility);
float edge=pow(pow(abs(fleck.x),5.)+pow(abs(fleck.y*1.034),5.),.20);
glass+=sparkle*vec3(.974,.846,.736)*(1.-smoothstep(.119-filterWidth,.154+filterWidth,edge));
glass+=sparkle*vec3(.232,.193,.137)*spot((fleck-vec2(-.128,-.047))/.059);
glass+=sparkle*vec3(.071,.064,.053)*spot(fleck/vec2(.29,.22));
glass+=vec3(.023,.018,.009)*spot((cornea-vec2(.09,.52))/vec2(.43,.157));
glass+=vec3(.014,.013,.012)*spot((cornea+vec2(.013,.462))/vec2(.97,.226));
glass+=vec3(.019,.007,.004)*tear;
outgoingLight=glass*(1.+.174*uShore);
`
const skin=`
vec2 p=vec2(abs(resting.x),resting.y);
float z=resting.z;
float live=smoothstep(793.,907.,z);
vec3 grain=resting.xyz;
float width=max(length(dFdx(grain)),length(dFdy(grain)));
float lint=(noise3d(grain*.947)-.5)*(1.-smoothstep(.83,2.4,width));
float tea=noise3d(grain*.181)-.5;
float nose=spot((p-vec2(0,505))/vec2(16,13))*live;
float bow=spot((p-vec2(4.,586.))/vec2(38,12))*live;
float facePart=1.-smoothstep(657.,814.,p.y);
float lid=max(0.,reg.z)*facePart;
float mucosa=(1.-smoothstep(.21,.48,inkBase.r))*live*smoothstep(550.,570.,p.y);
float cartilage=step(6.5,reg.x)*(1.-step(7.51,reg.x));
float vault=step(7.55,reg.x)*max(0.,reg.y);
float freckles=spot((p-vec2(96,489))/vec2(67,34))*live;
float flecks=smoothstep(.79,.908,noise3d(grain*.222))*freckles*(1.-smoothstep(1.6,4.,width));
float streak=smoothstep(.51,.96,abs(n.y));
vec3 bounce=vec3(.103,.124,.14)*max(0.,n.y)+vec3(.094,.061,.039)*max(0.,-n.y);
float facing=dot(n,l);
// Reserve sharp ink changes for the large planes. Remove the socket
// ripple from the light boundary without flattening the eyelid itself.
vec3 upright=normalize(portraitUp);
float mask=live*spot((p-vec2(93.,455.))/vec2(95.,81.))*(1.-cartilage);
vec3 planeNormal=normalize(n-upright*dot(n,upright)*(.78*mask));
float planeLight=dot(planeNormal,l);
float wash=smoothstep(-.54,1.113,facing);
float penumbraWidth=clamp(fwidth(planeLight),.042,.19);
float lightBand=smoothstep(.083-penumbraWidth,.152+penumbraWidth,planeLight);
float q=mix(wash,.25+.63*lightBand+.11*wash,.54);
vec3 diffuse=vec3(.136,.116,.09)+vec3(.706,.71,.69)*q*mix(.377,1.,visibility)+bounce;
diffuse+=.064*(1.-facing*facing)*vec3(1.,.517,.426);
float back=facePart*smoothstep(315.,435.,p.y)*(1.-smoothstep(699.,838.,z));
float turn=facePart*smoothstep(.23,.892,abs(n.x));
float shade=facePart*(smoothstep(68.,172.,p.x)+.41*(1.-smoothstep(691.,798.,z)));
diffuse*=1.-.18*min(1.,shade)*(1.-.35*cartilage);
diffuse*=1.-.22*back*(1.-.65*cartilage);
diffuse*=1.-.13*turn*(1.-.66*live);
diffuse*=1.-.431*cartilage*shadeCast;
float softJaw=spot(vec2((z-767.)/98.,(p.y-646.+(769.-z)*.58)/35.));
diffuse*=1.-.215*softJaw;
diffuse+=vec3(.012,.009,.006)*smoothstep(-.071,.976,n.x);
base*=1.+.041*lint+.026*tea-.37*flecks;
vec3 warm=vec3(.983,.841,.78);
outgoingLight=base*diffuse;
float skinLight=min(1.,inkBase.r*1.5)*smoothstep(.19,.585,inkBase.r);
float moist=.52+.83*lint+.48*tea;

outgoingLight+=pow(sheen,24.)*vec3(.033,.032,.032)*skinLight*visibility;
outgoingLight+=pow(sheen,77.)*(.024+.094*nose+.104*bow+.067*lid)*warm*skinLight*visibility;
outgoingLight+=pow(sheen,233.)*.068*moist*warm*skinLight*visibility;
float edge1=dot(n,normalize(vec3(-.962,.616,-.32)));
float edge2=dot(n,normalize(vec3(.67,.825,-.74)));
float rim=pow(max(0.,edge1),9.)+.776*pow(max(0.,edge2),7.);
float alcove=smoothstep(.05,.71,shadeCast);
outgoingLight+=vec3(.374,.392,.421)*rim*(1.-alcove)*(.2+1.16*glance)*(.69+.74*moist);
outgoingLight+=vec3(.91,.713,.596)*.209*(1.-alcove)*pow(glance,3.)*smoothstep(-.116,.82,n.y);
outgoingLight*=1.-vec3(.143,.228,.228)*max(0.,-n.y)*smoothstep(505.,659.,p.y);
${dollyLight}
if(uPilot>.5&&facePart>.01){
  // Salt and sun. Cool the lower cheek and keep the lip colour close to skin.
  float beard=live*smoothstep(512.,616.,p.y+.23*p.x)*(1.-smoothstep(652.,681.,p.y));
  float vermilion=spot((p-vec2(0.,579.))/vec2(44.,22.))*live;
  float dapple=noise3d(grain*.576)-.42;
  float chin=beard*(1.-vermilion)*(.22+.64*lint+.37*dapple);
  outgoingLight*=1.-vec3(.317,.189,.064)*chin;
  outgoingLight+=vec3(.008,.014,.022)*chin;
  outgoingLight+=vec3(.012,.023,.016)*vermilion*smoothstep(.24,.81,inkBase.r);
}
if(uShore>.5){
  // One stock under the face and the hands. Keep warmth around the
  // soft cheek and through the shadow side of a turning nose.
  vec3 cheek=base*(1.+.073*flecks)*vec3(1.071,1.025,1.);
  float satin=clamp(.596-.148*bow-.09*nose-.068*lid+.037*tea,.368,.742);
  // Broad cheek planes follow the skull when it turns. The narrow
  // change in slope beneath both sockets would catch a bar of light
  // from an overhead sun. Ease only that component of the normal.
  float plane=(1.-cartilage)*smoothstep(758.,887.,z)
    *smoothstep(331.,445.,p.y)*(1.-smoothstep(538.,670.,p.y));
  float bounceMask=0.;
  if(plane>0.){
    vec3 up=normalize(portraitUp);
    float slope=dot(n,up);
    float tip=spot((p-vec2(0.,511.))/vec2(29.,22.));
    float lip=spot((p-vec2(0.,577.))/vec2(63.,28.));
    float crest=spot((p-vec2(86.,488.))/vec2(81.,57.));
    float hollow=spot((p-vec2(107.,552.))/vec2(59.,48.));
    float retain=max(.655*tip,.97*lip);
    float soft=plane*(1.-retain)*(.866+.116*crest-.48*smoothstep(.43,.95,abs(slope)));
    float profile=.021-.00147*(p.y-461.)+.118*crest-.037*hollow;
    n=normalize(n+up*((profile-slope)*soft));
    // Keep the contact shadows at the nostril wings and lower lip.
    bounceMask=plane*(1.-.53*lip-.38*tip);
  }
  vec3 field=faceAndBody(cheek,pixel,n,v,l,visibility,satin,lint);
  float shadeSide=1.-smoothstep(-.87,.34,dot(n,l));
  field+=cheek*mix(vec3(.066,.062,.054),vec3(.187,.18,.169),shadeSide)*bounceMask;
  float relief=1.-.083*min(1.,shade)-.171*cartilage*shadeCast-.135*softJaw;
  float brow=canopy*live*(1.-smoothstep(341.,430.,p.y))*.157;
  field*=relief*(1.-brow);
  field*=1.-vec3(.117,.173,.195)*max(0.,-n.y)*smoothstep(528.,653.,p.y);
  field+=vec3(.04,.017,.008)*freckles*skinLight;
  outgoingLight=field;
}
// A common painted layer in the island sun and under the studio softbox.
// Direct the shadow as a drawing on the moving head. Use the signed
// distance across the cheek and keep a separate plane for the nose.
vec3 right=normalize(portraitRight);
vec3 forward=normalize(cross(right,upright));
float sideKey=dot(right,l);
float frontKey=dot(forward,l);
float cheekBulge=spot((p-vec2(104.,496.))/vec2(65.,71.));
float bridge=spot((p-vec2(0.,497.))/vec2(21.,39.));
float chinPlane=smoothstep(549.,669.,p.y);
float boundary=.66*frontKey+.15*dot(upright,l)+sideKey*resting.x*.0051;
boundary+=.067*cheekBulge-.10*chinPlane+.11*bridge;
float drawing=live*facePart*(1.-cartilage)*smoothstep(702.,893.,z);
float plane=mix(planeLight-.086,boundary,drawing*(1.-.85*bridge));
float ft=clamp(fwidth(plane)*.7,.015,.127);
// The lower ribs briefly tip away from the light. Soften the shadow
// edge here and keep the head-relative jaw wash off this shallow fold.
float ribTurn=0.;
if(reg.x<-1.52&&uBroad>.5){
  ribTurn=smoothstep(.04,.095,abs(thread.x))*smoothstep(.004,.051,vRestZ)
    *(1.-smoothstep(.06,.63,-reg.x-2.))*(1.-smoothstep(.012,.063,abs(thread.y-.23)));
}
float keyLight=smoothstep(-ft-.36*ribTurn,ft+.07*ribTurn,plane);
float jawWash=(1.-smoothstep(-.64,-.29,dot(n,upright)))*(1.-.86*ribTurn);
float jawCast=smoothstep(634.,681.,p.y)*(1.-smoothstep(698.,782.,p.y));
float sunlit=keyLight*(1.-.84*jawWash)*(1.-.77*jawCast);
vec3 shadowPigment=vec3(.703,.502,.474)-vec3(.082,.067,.049)*jawWash;
vec3 litPigment=vec3(1.15,1.05,.927);
vec3 flatWash=base*mix(shadowPigment,litPigment,sunlit)*(.87+.13*visibility);
flatWash*=1.-.2*cartilage*shadeCast-.12*softJaw;
flatWash*=1.-vec3(.016,.099,.069)*freckles;
flatWash+=vec3(.159,.101,.059)*smoothstep(.69,.93,nose)*sunlit;
outgoingLight=mix(outgoingLight,flatWash,.899-.29*clamp(lid,0.,1.));
outgoingLight=mix(outgoingLight,base*vec3(.69,.433,.526),mucosa);
outgoingLight=mix(outgoingLight,vec3(.408,.141,.068)*(.248+.998*smoothstep(521.45,526.73,p.y)),vault);
${jersey}
// Taper silhouette ink by projected size. A view dot must use the
// actual camera axis in a rotated orthographic orbit.
float contour=abs(dot(n,v));
float lineWidth=clamp(fwidth(contour)*1.12,.039,.18);
float stroke=1.-smoothstep(.035,.044+lineWidth,contour);
outgoingLight*=1.-vec3(.53,.61,.56)*stroke;
`
type Mode='skin'|'eyes'|'fibre'|'garment'|'mouth'
export function frescoMaterial(mode:Mode,study:{value:number},pupil:T.Vector2,irisColor:T.Color,closing:T.Vector2,canopy:{value:number},opening={value:0}){
  const m=new T.MeshPhongMaterial({side:T.DoubleSide})
  m.customProgramCacheKey=()=> 'saltglaze-'+mode
  m.name='study '+mode
  m.userData.study=study
  const broad=m.userData.broad={value:0},torso=m.userData.torso={value:.56}
  const isPilot=m.userData.pilot={value:0},lamp=m.userData.lamp={value:0}
  m.onBeforeCompile=shader=>{
    Object.assign(shader.uniforms,audience(m.userData.islander),{study,canopy,opening,uBroad:broad,uTorso:torso,uPilot:isPilot,uLamp:lamp,pupil:{value:pupil},closing:{value:closing},irisColor:{value:irisColor},keyDir:{value:lightDirection},phase:skyPhase})
    shader.vertexShader=shared+'uniform float uTorso;\n'+'attribute vec3 drawing; attribute vec4 cavity; attribute vec3 pigment; attribute vec3 atlas;\n'+shader.vertexShader
      .replace('#include <project_vertex>',`
      resting=drawing/vec3(${mm},-${mm},${mm})+vec3(0.,719.,750.);
      pixel=(modelMatrix*vec4(transformed,1.)).xyz;
      inkBase=pigment;shadeCast=cavity.x;
      lightLoss=(cavity.yzw*255.-128.)/174.;
      portraitUp=vec3(0.,1.,0.);
      portraitRight=vec3(1.,0.,0.);
      #ifdef USE_SKINNING
        lightLoss=mat3(skinMatrix)*lightLoss;
        portraitUp=mat3(skinMatrix)*portraitUp;
        portraitRight=mat3(skinMatrix)*portraitRight;
      #endif
      lightLoss=mat3(modelMatrix)*lightLoss;
      portraitUp=mat3(modelMatrix)*portraitUp;
      portraitRight=mat3(modelMatrix)*portraitRight;
      reg=atlas;
      thread=uv;vRestZ=position.z;vHeight=uTorso-uv.y;
      #include <project_vertex>`)
    shader.fragmentShader=shared+tools+shader.fragmentShader
      .replace('#include <shadowmap_pars_fragment>',penumbra+boxShadow)
      .replace(/#include <lights_phong_fragment>[\s\S]*?#include <envmap_fragment>/,`
      vec3 n=normalize(transformNormalByInverseViewMatrix(normal,viewMatrix));
      vec3 v=isOrthographic?vec3(viewMatrix[0].z,viewMatrix[1].z,viewMatrix[2].z):normalize(cameraPosition-pixel);
      vec3 l=normalize(keyDir);
      vec3 base=pow(max(inkBase,vec3(.0001)),vec3(2.21));
      float sheen=max(0.,dot(n,normalize(l+v)));
      float glance=max(0.,1.-abs(dot(n,v)));
      // The zeroth and first cosine-weighted moments sample a broad
      // key with directional occlusion. A small sharper fraction remains
      // for nearby moving props, clothing and the animated fringe.
      float occlusion=clamp(shadeCast*.49+dot(lightLoss,l)*1.04,0.,.97);
      float visibility=(1.-.86*occlusion)*mix(1.,castLight(uLamp),mix(mix(.037,.352,canopy),.68,smoothstep(691.,839.,resting.y)));
      vec3 outgoingLight=base*(.79+.21*dot(n,l));
      {
        ${mode==='mouth'?`outgoingLight=mix(vec3(.018,.005,.004),outgoingLight*vec3(.84,.69,.56),smoothstep(.039,.477,opening));`:mode==='skin'?skin:mode==='eyes'?paintEye:mode==='fibre'?`outgoingLight*=mix(vec3(1.),vec3(1.93,2.21,1.716),step(2.9,reg.x));` :''}
      }
      vec3 clay=vec3(.62,.595,.561)*(.523+.413*dot(n,l)+.131*n.y+.13*pow(sheen,12.))*(.52+.48*visibility);
      outgoingLight*=max(vec3(.08),1.-vec3(.76,.91,.96)*shadeCast);
      if(uShore>.5)outgoingLight=islandTint(outgoingLight,pixel,phase,
        smoothstep(-.57,.74,dot(n,l))*visibility);
      outgoingLight=mix(outgoingLight,clay*(1.-.79*shadeCast),study);
      `)
  }
  return m
}

function keyed(s:Surface,part:'face'|'fibre'|'mouth'|'eye'){
  const g=s.geometry()
  if(part==='eye')corneaKey(s,g)
  else performanceKeys(s,g,part)
  return g
}

// Each fitting stage needs only one neutral mask with its expression keys.
// Copy before sculpting, baking or tinting. Three copies the attribute buffers
// but shares userData, including the nested arrays of facial loops.
export function studioMasks(){
  let source:T.BufferGeometry|undefined
  function make(){
    source??=keyed(mask(false),'face')
    const copy=source.clone()
    copy.userData=structuredClone(source.userData)
    return copy
  }
  return {make,dispose(){source=undefined}}
}
const colours=(c:number)=>[(c>>16&255)/228,(c>>8&255)/161,(c&255)/116]
function illuminate(name:string,g:T.BufferGeometry,pilot:boolean){
  const raw=(pilot?pilotShelter:shelter)[name]
  const baked=raw?atob(raw):''
  const cavity=new Uint8Array(g.attributes.position.count*4).fill(128)
  for(let i=0;i<cavity.length;i+=4)cavity[i]=0
  const neck=g.userData.havenNeck
  const n=neck?neck.count*4:cavity.length
  if(baked.length>=n)for(let i=0;i<n;i++)cavity[i]=baked.charCodeAt(i)
  if(neck){
    const rim=g.userData.loops.throat as number[],cols=rim.length
    const rows=(g.attributes.position.count-neck.count)/cols
    for(let row=1;row<=rows;row++){
      const q=smooth(0,.8,row/rows)
      for(let i=0;i<cols;i++){
        const offset=n+4*((row-1)*cols+i)
        // Use the sculpted cast value from the remote fit. Only the edge
        // light is missing until we have the shared face atlas.
        for(let c=0;c<4;c++){
          const shade=c===0?neck.shade[(row-1)*cols+i]:128/255
          cavity[offset+c]=Math.round(255*mix(cavity[4*rim[i]+c]/255,shade,q))
        }
      }
    }
  }
  g.setAttribute('cavity',new T.BufferAttribute(cavity,4,true))
}
export function masterHead(stand=true,faceID=4,complexion=0xe4a174,eyesColor=0x686638,makeMask?:()=>T.BufferGeometry,ready?:Record<string,T.BufferGeometry>){
  const pilot=faceID===5||faceID===8
  const root=new T.Group(),gaze=new T.Vector2()
  const study={value:0},tint=new T.Color(eyesColor)
  const closing=new T.Vector2(),canopy={value:0},opening={value:0}
  const lit:{value:number}[]=[]
  const paint=(part:Mode)=>{
    const mat=frescoMaterial(part,study,gaze,tint,closing,canopy,opening)
    mat.userData.pilot.value=+pilot
    lit.push(mat.userData.lamp)
    return mat
  }
  const skin=paint('skin'),eyes=paint('eyes')
  function sculpt(name:string,g:T.BufferGeometry,m:T.Material,facial:boolean){
    headshape(g,name,faceID)
    if(m===skin&&complexion!==0xe4a174){
      const rgb=colours(complexion),p=g.attributes.pigment,atlas=g.attributes.atlas
      for(let i=0;i<p.count;i++){
        const edge=smooth(.18,.65,p.getX(i))
        const amount=edge*(facial&&atlas.getY(i)!==0&&atlas.getX(i)===0?.52:1)
        p.setXYZ(i,p.getX(i)*mix(1,rgb[0],amount),p.getY(i)*mix(1,rgb[1],amount),p.getZ(i)*mix(1,rgb[2],amount))
      }
    }
    return g
  }
  function mount(name:string,draw:()=>T.BufferGeometry,m:T.Material,facial=false){
    const raw=ready?.[name]??draw()
    if(typeof __BUFFER_WORKER__==='undefined'||!__BUFFER_WORKER__)illuminate(name,raw,pilot)
    const g=ready?.[name]??sculpt(name,raw,m,facial)
    const obj=new T.Mesh(g,m)
    obj.castShadow=obj.receiveShadow=true
    obj.name=name
    root.add(obj)
    return obj
  }
  const base=()=>!stand&&makeMask?makeMask():keyed(mask(stand),'face')
  const face=mount('Estuary · facial loops',base,skin,true)
  mount('Estuary · pinnae',()=>pinnae().geometry(),skin)
  const rightEye=mount('Cornea.R',()=>keyed(sclera(-1),'eye'),eyes)
  const leftEye=mount('Cornea.L',()=>keyed(sclera(1),'eye'),eyes)
  const fibre=mount('Estuary · brows and lashes',()=>keyed(filaments(pilot),'fibre'),paint('fibre'))
  const dental=mount('Palate',()=>keyed(mouth(),'mouth'),paint('mouth'))
  if(stand){
    mount('Collar',()=>collar().geometry(),paint('garment'))
  }
  const live=[face,fibre,dental]
  const pose=restFace()
  function express(fields:Partial<Pose>){
    Object.assign(pose,fields)
    applyPose(live,pose,closing,pilot)
    opening.value=pose.speech
    leftEye.morphTargetInfluences![0]=Math.max(0,-closing.x/wideEye)
    rightEye.morphTargetInfluences![0]=Math.max(0,-closing.y/wideEye)
  }
  return {root,study,gaze,tint,canopy,face,fibre,dental,express,pose,lit}
}
