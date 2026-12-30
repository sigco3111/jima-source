import * as T from 'three'
import {lightDirection,skyPhase,atmosphere} from './atmosphere.ts'
import {airlight} from './airlight.ts'
import {smooth,random,TAU} from './math.ts'

const {sin,cos,max,abs,floor,sqrt}=Math

// One plate of silverpoint relief, in bind-space millimetres. The three
// separations are indigo wash, crater shadow and silver rim. Alpha stores
// mineral glints. All four planes are data rather than display colours.
function relief(){
  const n=512, px=n/1600, rng=random(92613)
  const data=new Uint8Array(4*n*n)
  function stamp(x:number,y:number,w:number,h:number,a:number,paint:(i:number,u:number,v:number)=>void){
    x=(x+800)*px
    y*=px
    w*=px
    h*=px
    const c=cos(a),s=sin(a)
    const dw=abs(w*c)+abs(h*s),dh=abs(w*s)+abs(h*c)
    for(let j=floor(y-dh);j<=y+dh;j++)for(let i=floor(x-dw);i<=x+dw;i++){
      const dx=i+.5-x,dy=j+.5-y
      const u=(c*dx+s*dy)/w,v=(-s*dx+c*dy)/h
      if(abs(u)<1&&abs(v)<1)paint(4*((i&(n-1))+n*(j&(n-1))),u,v)
    }
  }
  function brush(x:number,y:number,w:number,h:number,a:number,ch:number,strength:number){
    stamp(x,y,w,h,a,(i,u,v)=>{
      const d=u*u+v*v
      if(d>1.12)return
      const edge=d>.28?d+.07*sin(u*13+v*5)+.041*sin(v*33):d
      const t=smooth(1,.72,edge)*(.73+.22*smooth(.75,.26,edge)+.05*rng())
      data[i+ch]=max(data[i+ch],t*strength)
    })
  }
  // A long dark sea under the ridge, a broken curl over each flank and
  // pale ejecta sweeping towards the tail, following the lay of the coat.
  for(const [x,y,w,h,a] of [
    [-110,952,422,68,.055],[-411,839,170,91,-.31],[-478,783,117,87,-.66],
    [-280,806,117,42,.29],[-107,729,176,41,.26],[157,824,151,79,.40],
    [319,913,130,106,.59],[379,1010,114,48,.83],[462,1107,100,37,.71],
    [-539,480,83,26,.28],[317,349,69,21,.15],[592,1172,58,24,.6]
  ]){
    brush(x,y,w,h,a,0,167)
    for(let k=0;k<8;k++){
      const offset=(rng()-.5)*2*h
      brush(x-offset*sin(a),y+offset*cos(a),w*(.45+rng()*.68),h*(.038+rng()*.25),a+.16*rng(),0,147+rng()*108)
    }
  }
  function basin(x:number,y:number,r:number){
    if(r>20)for(let k=0;k<15;k++){
      const a=k*TAU/15+.18*rng()
      const reach=r*(.31+.89*rng())
      brush(x+cos(a)*(r+reach*.62),y+sin(a)*(r+reach*.62),reach,r*.065,a,2,53+rng()*72)
    }
    stamp(x,y,r*1.23,r*1.21,0,(i,u,v)=>{
      const chop=.023*sin(15*v+16*u)+.012*sin(22*u-5*v)
      const d=sqrt(u*u+v*v)+.022*sin(6*u+v*8)+.017*sin(11*v-6*u)+chop
      const lit=smooth(-.24,.47,v-.53*u+chop*2)
      const base=smooth(.78,.66,d)
      const edge=smooth(.18,.051,abs(d-.756))
      const shelf=smooth(.24,.41,d)*smooth(.721,.55,d)
      data[i+1]=max(data[i+1],base*(97+134*lit),edge*(1-lit)*167)
      data[i+2]=max(data[i+2],edge*(61+178*lit),shelf*(1-lit)*135)
      data[i+3]=max(data[i+3],edge*lit*226)
    })
  }
  for(const [x,y,r] of [
    [321,893,51],[264,867,20],[236,824,13],[380,908,11],[332,953,17],[359,981,10],
    [-484,801,45],[-446,860,22],[-509,854,9],[-532,749,16],[-392,926,21],
    [-100,895,31],[-133,875,13],[-6,949,17],[84,793,21],[91,763,8],
    [397,1053,20],[367,1044,10],[429,1090,8],[-526,454,16],[319,399,12],
    [700,514,33],[584,267,24],[-156,1251,25],[-194,1233,12]
  ])basin(x,y,r)
  for(let k=0;k<31;k++){
    const x=1600*rng()-800,y=1600*rng()
    for(let j=0;j<3;j++)basin(x+70*rng(),y+37*rng(),4+rng()*7)
  }
  for(let k=0;k<1380;k++){
    const x=rng()*1600-800,y=rng()*1600
    brush(x,y,4+17*rng(),1.6+2*rng(),.45*rng(),k%4?2:1,39+55*rng())
    if(k%4===0)brush(x,y,4+3*rng(),4,.21,3,255)
  }
  // Pools of darker basalt edged in crushed pearl. A tapered swathe is
  // painted in three passes, with the last pale pass broken into shards.
  // Curves follow the ribcage, shoulder and hock in the sculpt's side view.
  function swathe(x:number,y:number,w:number,h:number,a:number,bend:number){
    const c=cos(a),s=sin(a)
    stamp(x,y,w,h*2,a,(i,u,v)=>{
      const t=1-u*u
      const flow=2*v-bend*(t-.5)+.082*sin(8*u+2*v)+.032*sin(22*u-6*v)
      const taper=flow/(t+.08)
      const cut=abs(taper)
      const base=smooth(1,.53,cut)*smooth(0,.44,t)
      const shard=smooth(.31,.07,abs(taper-.61))*smooth(.04,.38,t)
      const fracture=smooth(-.2,.68,sin(9*u+3*v)+.55*cos(40*v-7*u))
      data[i]=max(data[i],(91+58*fracture)*base)
      data[i+1]=max(data[i+1],67*base*smooth(-.05,-.51,taper))
      data[i+2]=max(data[i+2],shard*(60+127*fracture))
      data[i+3]=max(data[i+3],shard*fracture*122)
    })
    for(let k=0;k<19;k++){
      const u=rng()*1.8-.9,t=1-u*u
      const d=h*(bend*(t-.5)+t*(rng()>.44?.58:-.68))
      const p=x+w*c*u-d*s,q=y+w*s*u+d*c
      const slant=a-2*h*u*bend/w
      brush(p,q,3+rng()*18,1+rng()*3,slant,k%4?2:1,56+142*rng())
      if(k%3===0)brush(p+3,q+6,3+rng()*4,2.8,slant,3,249)
    }
  }
  for(const [x,y,w,h,a,bend] of [
    [411,978,148,45,.72,.58],[263,897,168,39,.36,-.71],[306,803,142,42,.62,-.94],
    [341,739,154,32,.86,-.96],[357,681,117,37,1.02,-.56],[318,611,88,19,1.28,-.8],
    [196,748,169,21,.45,-.86],[71,822,152,44,.24,-.76],[59,763,99,19,.28,-.68],
    [-124,820,163,39,-.19,.91],[-229,873,106,32,.28,.76],[-350,858,138,45,.42,.85],
    [-441,767,129,41,.70,-.9],[-491,674,122,35,-.78,.83],[-436,615,85,24,-.94,.59],
    [-505,483,103,24,.75,.61],[-581,334,108,22,1.31,.77],[-598,235,67,14,1.47,.58],
    [318,392,115,19,1.31,.68],[350,260,95,15,1.32,.65],[410,291,107,17,1.51,.44],
    [-758,778,162,35,.48,.43],[735,582,172,35,.87,-.65],[640,495,130,26,.86,-.88],
    [526,414,178,46,.4,-1.02],[382,355,124,33,.31,-.82],[530,317,143,15,.56,-.89]
  ])swathe(x,y,w,h,a,bend)
  // Silver powder concentrated around the shoulder and ridge.
  for(let k=0;k<390;k++){
    const x=1270*rng()-620,y=646+413*rng()
    const r=1.2+2.2*rng()
    brush(x,y,1.6*r,r,.37,2,68+134*rng())
    if(k%2===0)brush(x,y,r,r,0,3,250)
  }
  // Reserve the top of the plate for fine dry-brush ribbons. Only the
  // upper eighth is read for long pigment strokes along the body.
  data.fill(0,4*n*(n-64))
  for(let i=0;i<1200;i++){
    const x=rng()*1600-800,y=1400+200*rng()
    brush(x,y,6+25*rng(),1.9+4*rng(),.16*rng()-.08,i%2,105+150*rng())
  }
  const tex=new T.DataTexture(data,n,n)
  tex.name='Moon wolf · silverpoint'
  tex.wrapS=tex.wrapT=T.RepeatWrapping
  tex.minFilter=T.LinearMipmapLinearFilter
  tex.magFilter=T.LinearFilter
  tex.generateMipmaps=true
  tex.needsUpdate=true
  return tex
}

const vars=`
centroid varying vec2 vMantle;
centroid varying vec3 vLunarPoint, vLunarWeights, vLunarWorld, vLunarNormal;
`
const shade=`
  vec3 w=vLunarWeights/max(dot(vLunarWeights,vec3(1.)),.0001);
  vec3 p=vLunarPoint;
  vec4 dust=texture2D(lunarAtlas,p.zy+vec2(.5,0.))*w.x
           +texture2D(lunarAtlas,p.zx+vec2(.28,.19))*w.y
           +texture2D(lunarAtlas,p.xy+vec2(.11,.23))*w.z;
  float dark=lunarState.z, cry=lunarState.y;
  vec3 N=vLunarNormal*inversesqrt(max(1.e-8,dot(vLunarNormal,vLunarNormal)))*(gl_FrontFacing?1.:-1.);
  vec3 V=normalize(cameraPosition-vLunarWorld);
  float edge=1.-abs(dot(N,V));
  float face=smoothstep(.27,.365,p.z)*smoothstep(.545,.625,p.y);
  face=max(face,smoothstep(.715,.765,p.y));
  float bib=smoothstep(.227,.381,p.z)*(1.-smoothstep(.032,.127,abs(p.x)));
  dust*=(1.-face)*(1.-.83*bib)*(.31+.69*smoothstep(.19,.41,p.y));
  // Read long and short strokes from a single packed strip. Tilt up over
  // the ruff and down the tail, turning gradually vertical at the feet.
  float flow=p.y-.36*p.z+.063*cos(6.1*p.z)+.25*abs(p.x);
  float hock=1.-smoothstep(.11,.41,p.y);
  vec2 comb=vec2(p.z*.91+p.y*.22+p.x*.76,flow+.46*hock*p.z);
  // Comb outward from the cheek, then turn down under the jaw. The
  // same dry brush strip follows the longer guard hairs in the ruff.
  vec3 r=p*1.6;
  float neck=smoothstep(.62,.92,r.y)*smoothstep(.04,.39,r.z)*(1.-smoothstep(.72,.88,r.z));
  float cheek=smoothstep(.038,.21,abs(r.x));
  float run=.79-r.z;
  float fan=(r.y-1.2-.078*(abs(r.x)-.186)-.24*run*run)/max(.12,run+.126);
  float fall=abs(r.x)-.405+.105*r.y;
  comb=mix(comb,vec2(.34*r.z+.51*r.y,.5+mix(fall,fan*.42,cheek)),neck);
  // Reflect the strip at its ends to avoid seams from the mip gradients.
  vec2 tufts=texture2D(lunarAtlas,vec2(comb.x*2.4,.89+.184*abs(fract(comb.y*4.5)-.5))).rg;
  float fibre=(tufts.r-tufts.g)*(.18-.12*face+.078*neck);
  float sun=dot(N,lunarKey)+dust.b*.105-dust.g*.155+fibre*.21;
  float aa=.035+min(.12,fwidth(sun));
  float halfTone=smoothstep(-.15-aa,-.15+aa,sun);
  float silver=smoothstep(.54-aa,.54+aa,sun);
  vec3 pigment=max(diffuseColor.rgb,vec3(0.))*(1.+fibre);
  pigment=mix(pigment,pigment*vec3(.24,.29,.65)+vec3(.012,.018,.042),dust.r);
  pigment*=1.-dust.g*vec3(.64,.59,.37);
  pigment=mix(pigment,vec3(.93,.96,1.),dust.b*.7);
  vec3 hue=mix(vec3(.393,.413,.644),vec3(.846,.92,1.05),halfTone);
  hue+=silver*vec3(.26,.202,.095);
  vec3 moonlit=vec3(.298,.33,.74)+halfTone*vec3(.20,.27,.20)+silver*vec3(.28,.258,.22);
  vec3 result=pigment*mix(hue,moonlit,dark)*(.865+.135*smoothstep(-1.,.77,sun));
  // Warm ground bounce along the lower flanks, cut by the indigo pools.
  float bounce=smoothstep(.06,.85,-N.y)*(1.-.62*dust.r);
  result+=bounce*mix(vec3(.127,.061,.026),vec3(.064,.029,.085),dark);
  float rim=smoothstep(.54,.86,edge);
  result+=rim*mix(vec3(.188,.169,.127),vec3(.222,.35,.507),dark);
  float glint=.69+.31*sin(dot(p,vec3(17.,54.,29.))-lunarState.x*1.54);
  float crest=smoothstep(.29,.74,p.y);
  vec3 fleck=mix(vec3(1.,.82,.57),vec3(.48,.77,1.),glint);
  result+=fleck*dust.a*glint*(.53+.25*dark+cry)+vec3(.49,.62,1.)*cry*(rim*.30+.20*crest);
  // The aurora begins in the outer guard hairs. Paint on the sculpt's
  // own chart so light travels down each lock as it turns with the wolf.
  if(vMantle.x>.001){
    float strand=abs(r.x)*8.+r.z*5.-r.y*6.;
    float time=lunarState.x;
    float path=vMantle.y;
    float tide=sin(1.31*time-4.1*path+strand);
    float shine=.5+.5*sin(6.*strand+2.3*path-1.84*time+2.5*tide);
    float bright=smoothstep(.03,.89,path+.08*tide+.065*fibre);
    float cool=.5+.5*sin(4.*r.z-4.*r.y+2.45*path+.29*tide-.58*time);
    float band=.5+.5*sin(12.*r.y+11.*r.z+strand+4.4*path-1.31*time+.66*tide);
    vec3 hue=mix(vec3(.18,.25,.70),vec3(.027,.89,.76),cool);
    hue=mix(hue,vec3(.53,.29,.86),.72*band*(1.-cool));
    vec3 light=mix(hue,vec3(.53,1.,.91),bright*bright*(.45+.23*shine));
    float key=.65+.23*halfTone+.12*silver;
    float strength=vMantle.x*(.23+.65*bright+.109*band)*(.83+.17*shine);
    result=mix(result,light*key*(.68+.25*dark+.30*cry),clamp(strength,0.,1.));
    float streak=smoothstep(.68,.99,shine)*(.27+.73*bright);
    result+=light*(.105+.34*cry+.22*dark)*(bright+.37*streak)*vMantle.x;
    float stroke=.67+.35*shine+.22*streak+.39*fibre;
    result*=mix(1.,stroke,neck*vMantle.x);
  }
  // Roll off the highest tones without flattening warm ivory into pure white.
  float peak=max(result.r,max(result.g,result.b));
  float excess=max(0.,peak-.76);
  result*=1.-(excess*excess)/((.30+excess)*max(.76,peak));
  // As the shutter reopens, the pale guard hairs catch first. The
  // metallic silver gives way to the painted flank like a developing
  // plate. Keep a single opaque draw and use the existing coat texture.
  if(lunarArrival<1.){
    float bath=lunarArrival+.094*p.z+.047*fibre+.07*rim+.016*sin(flow*36.);
    float paper=smoothstep(.075,.41,bath);
    float grain=.55*tufts.r+.23*tufts.g+.11+.11*sin(53.*flow+3.*tufts.r);
    if(paper<grain)discard;
    vec3 frost=mix(vec3(.19,.64,.86),vec3(.83,1.,.89),.4+.52*rim+.08*glint);
    result=mix(frost,result,smoothstep(.19,.79,bath));
  }
  outgoingLight=islandAir(result,vLunarWorld,lunarKey);
`

let plate:T.DataTexture|undefined
export function moonDust(){
  const material=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide})
  material.name='Moon wolf · silver mantle'
  const state=new T.Vector3()
  const arrival={value:1}
  const atlas=plate??=relief()
  material.customProgramCacheKey=()=>'jima-moon-dust'
  material.onBeforeCompile=s=>{
    Object.assign(s.uniforms,{lunarAtlas:{value:atlas},lunarKey:{value:lightDirection},lunarState:{value:state},lunarArrival:arrival,uHour:skyPhase})
    // Keep the colour sample inside skinny, subpixel triangles at MSAA edges.
    const centroid=(chunk:string)=>chunk.replace('varying vec4 vColor','centroid varying vec4 vColor')
    s.vertexShader=vars+s.vertexShader
      .replace('#include <color_pars_vertex>',centroid(T.ShaderChunk.color_pars_vertex))
      .replace('#include <project_vertex>',`
      #include <project_vertex>
      vMantle=uv.x<-1.99 ? vec2(-uv.x-2.,uv.y) : vec2(0.);
      vLunarPoint=position*.625;
      vLunarWeights=normal*normal;
      vLunarWeights*=vLunarWeights;
      vLunarWorld=(modelMatrix*vec4(transformed,1.)).xyz;
      #ifdef USE_SKINNING
        vLunarNormal=transformDirectionByInverseViewMatrix(transformedNormal,viewMatrix);
      #else
        vLunarNormal=transformDirectionByInverseViewMatrix(normalMatrix*normal,viewMatrix);
      #endif
    `)
    s.fragmentShader=vars+atmosphere+airlight+`
      uniform sampler2D lunarAtlas;
      uniform vec3 lunarKey, lunarState;
      uniform float lunarArrival;
    `+s.fragmentShader
      .replace('#include <color_pars_fragment>',centroid(T.ShaderChunk.color_pars_fragment))
      .replace('#include <opaque_fragment>',shade+'\n#include <opaque_fragment>')
  }
  return {material,tick(time:number,howl:number,night:number,developed=1){
    state.set(time,howl,night)
    arrival.value=developed
  }}
}
