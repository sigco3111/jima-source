import * as T from 'three'
import type {Viseme} from './voice-lips.ts'
import type {ListeningCue} from './listening.ts'
import {at, col, Draw, material, V, vec} from './shape.ts'
import {clamp, mix, smooth, TAU} from './math.ts'
import {lightDirection, skyPhase} from './atmosphere.ts'
import {baseA, baseB, cartographer, weatherObserver, type Look} from './recipe.ts'
import {stormHair,type HairShape} from './stormhair.ts'
import {earCenter, headFit, sculptFace} from './face-sculpt.ts'
import type {person} from './people.ts'
import {actorPortrait} from './performer.ts'
import {eyelashes} from './face-lashes.ts'
import {faceVertex, deform, features, portraitLight} from './face-ink.ts'
import {HOME} from './map.ts'
import {penumbra} from './shade.ts'

const shellLight={value:new T.Vector4(HOME.x,HOME.y,HOME.z,HOME.angle)}

// Character drawings use millimetres. Convert to world units on the finished
// geometry so the parent can turn the portrait about the base of the neck.
const studies=[baseA,baseB,cartographer,weatherObserver]
const skin = [0xffcfaa, 0xbe7858, 0xf4c3a4, 0xd99567]
const palettes = [
  [0x4b2327, 0x813528, 0xaf5232, 0xf7b175],
  [0x262436, 0x555360, 0xaaa8a8, 0xe9e0d2],
  [0x141224, 0x242138, 0x383550, 0x777594],
  [0x171728, 0x25333f, 0x38505c, 0x829baf],
]
const {abs, sin, cos, exp, PI} = Math
type XYZ = [number, number, number]
const millimetres = (d:Draw)=>d.geometry().scale(.001,.001,.001)

// Build four values from a single dye swatch. Work in perceptual sRGB so
// pale hair keeps a distinct shadow and black hair keeps a legible glint.
function dye(hex:number) {
  const {h,s,l}=col(hex).getHSL({h:0,s:0,l:0},T.SRGBColorSpace)
  const hue=s<.04?.64:h
  const tone=(light:number,chroma:number,shift=0)=>new T.Color().setHSL(
    hue+shift,clamp(s*chroma+.072),clamp(light),T.SRGBColorSpace)
  return [tone(.48*l+.034,.82,-.012),tone(.835*l+.047,.96),
    tone(.795*l+.154,.92,.007),tone(.65*l+.351,.70,.022)]
}

// The dark ink and ribbon of reflected light belong to the hair surface.
// UV.x wraps a lock, UV.y runs root to tip inside a two-unit lane per seed.
// This keeps even the finest marks attached when the wind bends the tips.
const fibreVertex=`
attribute vec3 combAxis;
varying vec3 combWorld;
varying vec3 portraitWorld;
varying vec3 fibreNormal, fibrePosition;
varying vec4 fibreBrush;
varying float fibreTilt;
`
const fibreTransform=`
fibrePosition=position*1000.;
portraitWorld=(modelMatrix*vec4(transformed,1.)).xyz;
#ifdef USE_SKINNING
  vec3 brushNormal=normalize(normalMatrix*objectNormal);
  combWorld=mat3(modelMatrix)*mat3(skinMatrix)*combAxis;
#else
  vec3 brushNormal=normalize(normalMatrix*normal);
  combWorld=mat3(modelMatrix)*combAxis;
#endif
fibreNormal=transformNormalByInverseViewMatrix(brushNormal,viewMatrix);
vec3 eyeVector=isOrthographic?vec3(0.,0.,1.):-normalize((modelViewMatrix*vec4(transformed,1.)).xyz);
fibreTilt=dot(brushNormal,eyeVector);
float seed=floor(uv.y*.5);
fibreBrush=vec4(sin(uv.x*6.283185),cos(uv.x*6.283185),uv.y-2.*seed,seed);
`
const fibrePaint=`
varying vec3 combWorld;
varying vec3 fibreNormal, fibrePosition;
varying vec4 fibreBrush;
varying float fibreTilt;
uniform vec3 uDaySun,uRoot,uSheen;
uniform float uPrint;
${portraitLight}
vec3 drawHair(vec3 paint) {
  vec3 n=normalize(fibreNormal);
  float sun=dot(n,uDaySun);
  float lit=smoothstep(-.22,.08,sun)*.46+.54*smoothstep(-.62,.94,sun);
  float seed=fibreBrush.w;
  // Interpolating the comb direction prevents a flat strip of
  // glare along the edge of each triangle when the braid rolls.
  vec3 branch=combWorld*inversesqrt(max(1.e-12,dot(combWorld,combWorld)));
  vec3 halfLight=normalize(uDaySun+normalize(cameraPosition-portraitWorld));
  float across=dot(branch,halfLight);
  float streakLight=pow(max(0.,1.-across*across),19.);
  if(seed>.5) {
    float s=sin(seed*2.61);
    float strand=fibreBrush.x, face=fibreBrush.y, t=fibreBrush.z;
    float front=smoothstep(.09,.77,face);
    float arc=sin(t*4.3+seed);
    float along=strand*sign(s)+.10*arc;
    float width=clamp(.66*fwidth(strand),.008,.53);
    float body=smoothstep(.02,.29,t)*(1.-smoothstep(.78,1.,t));
    float line=1.-smoothstep(.021,.021+width,abs(along-.73));
    float fine=1.-smoothstep(.009,.009+width,abs(along+.62-.16*arc));
    float grain=(1.-smoothstep(.065,.36,width))*smoothstep(-.14,.39,face);
    paint=mix(paint,uRoot,(line*.62+fine*.39)*body*grain);
    // Group a few loose longitudinal strokes under a wider lock. Fade
    // the marks as soon as they are narrower than the fragment footprint.
    float tipRise=smoothstep(.024,.34,t)*(1.-smoothstep(.74,.983,t));
    float part=along+.082*sin(5.*t+s*3.)+.061*arc;
    float drag=smoothstep(.1,.53,.4+.4*sin(7.4*t+seed*4.1));
    float deep=1.-smoothstep(.016,.018+width,abs(part+.116-.31*s));
    float pair=1.-smoothstep(.012,.014+width,abs(part+.048-.31*s));
    float glint=1.-smoothstep(.016,.016+width,abs(part-.32-.087*s));
    float stroke=tipRise*grain*(1.-smoothstep(.054,.19,width));
    paint=mix(paint,uRoot,stroke*drag*(.42*deep+.31*pair));
    paint=mix(paint,uSheen,stroke*(1.-drag*.68)*.196*glint);
    paint=mix(paint,uRoot,body*.28*(1.-smoothstep(.13,.62,face)));
    // Broad broken chevron across the crown. A few tips catch a narrower
    // streak running with the comb, interrupted where a lock rolls over.
    float arcY=fibrePosition.y-266.+.16*abs(fibrePosition.x)+7.*s;
    float lift=arcY+along*(8.*arc-5.*s)+8.*along*along;
    float aa=clamp(.6*fwidth(lift),.48,13.);
    float streak=1.-smoothstep(3.6,3.6+aa,abs(lift+.92*arc));
    float breakAt=along+.021*lift;
    float notch=smoothstep(-.41,-.28,breakAt)*(1.-smoothstep(.08,.25,breakAt));
    float split=1.-smoothstep(.054,.086+width,abs(breakAt+.56));
    float gleam=(streak*(notch+.83*split)+.32*(1.-smoothstep(4.,23.,abs(lift))))*front;
    float narrow=1.-smoothstep(.038,.038+width,abs(along+.24));
    float cut=1.-smoothstep(.04,.18,abs(t-.46-.17*s));
    gleam+=narrow*cut*grain*.57;
    // Let one fine stroke continue outside the broken band of skylight.
    // Fade it before the strand is narrower than a few screen pixels.
    float comb=1.-smoothstep(.017,.017+width,abs(along+.37-.105*arc));
    gleam+=.64*comb*grain*(1.-smoothstep(5.,47.,abs(arcY+8.*s)));
    float marks=.5*sin(47.*along+seed*.41+1.43*arc)+.32*sin(81.*part+seed);
    float lineFade=1.-smoothstep(.024,.083,width);
    float combLight=streakLight*(.021+.041*uPrint)*(.48+.52*lit);
    float faceWrap=smoothstep(-.43,.81,face);
    paint*=1.+lineFade*marks*(.142+.049*uPrint)*(.41+.59*front);
    paint+=vec3(1.,.834,.748)*combLight*faceWrap*body*(1.+.47*marks*lineFade);
    paint=mix(paint,uSheen,min(1.,gleam*body*(.142+.183*lit)));
    if(seed>50.) {
      // The silver thread shares the lock's UV stream so every crossing
      // occludes it correctly, even in a gust or a deep bow.
      float thread=strand-.26*sin(t*4.3+.19);
      float band=.062+.023*sin(3.*t);
      float threadAA=clamp(fwidth(thread)*.51,.004,.74);
      float fibre=1.-smoothstep(band*.71,band+threadAA,abs(thread));
      float split=1.-smoothstep(.014,.023+threadAA,abs(thread+.20));
      vec3 silver=mix(vec3(.281,.214,.172),vec3(.712,.615,.498),front);
      paint=mix(paint,silver,max(fibre,.43*split)*body*(1.-smoothstep(.09,.37,threadAA)));
    }
  }
  float edge=1.-smoothstep(.04,.29,abs(fibreTilt));
  paint=mix(paint,uSheen,.35*edge*smoothstep(.31,.82,sun));
  paint*=mix(vec3(.477,.461,.544),vec3(1.117,1.059,.988),lit);
  paint*=1.-edge*.6*(1.-smoothstep(.04,.64,sun));
  return finishPortrait(paint,uDaySun);
}
`

function hairInk(h:Coiffure) {
  const ink=material('ink')
  const [root,,,sheen]=h.colors
  const print={value:0}
  ink.userData.print=print
  ink.customProgramCacheKey=()=> 'jima-coiffure'
  ink.onBeforeCompile=shader=>{
    Object.assign(shader.uniforms,{
      uPrint:print,uRoot:{value:root},uSheen:{value:sheen},uHouse:shellLight,
      uDaySun:{value:lightDirection},uHour:skyPhase,
    })
    shader.vertexShader=fibreVertex+shader.vertexShader
      .replace('#include <skinning_vertex>','#include <skinning_vertex>\n'+fibreTransform)
    shader.fragmentShader=fibrePaint+shader.fragmentShader
      .replace('#include <color_fragment>','#include <color_fragment>\ndiffuseColor.rgb=drawHair(diffuseColor.rgb);')
  }
  return ink
}

// Each lock has a broad arched face, a rolled-under edge and a tapered tip.
// Guide points describe the individual silhouette, never a radial hair fan.
class Coiffure {
  readonly crown=new Draw()
  readonly curls=new Draw()
  readonly details=new Draw()
  readonly flex:number[]=[]
  readonly delay:number[]=[]
  readonly comb=new Map<Draw,number[]>([[this.crown,[]],[this.curls,[]]])
  readonly locks=new Map<Draw,number[]>([[this.crown,[]],[this.curls,[]]])
  plait?:{crown:number,curls:number,details:number}
  readonly colors:T.Color[]
  readonly id:number
  constructor(id:number, look?:Look) {
    this.id=id
    this.colors=look?dye(look.hairColor):palettes[id]?.map(col)??dye(0x302028)
    if(id>=5)return
    const old=id===1
    const broad=look?.face===1 && !old
    this.crown.sheet(68,16,(u,v)=>{
      const a=u*TAU, f=cos(a), side=sin(a)
      const bottom=mix(60,old?238:id===0?235:205,smooth(-.52,.94,f))+4*sin(5*a)+4*side
      const b=mix(Math.asin((bottom-176)/151),PI/2,v)
      const r=cos(b)*(1+.022*sin(12*a-2*b)-.16*(1-smooth(0,.062,v)))
      return [(old?130:broad?127:123)*r*side,176+151*sin(b),-10+(f<0?143:broad?153:150)*r*f]
    },(u,v,p)=>{
      const k=sin(TAU*(u*18-v*.64))*.17
      const c=this.colors[0].clone().lerp(this.colors[1],.68+.32*v+k)
      return c.lerp(this.colors[2],.24*smooth(194,317,p.y))
    })
  }

  surface(d:Draw) {
    const geometry=millimetres(d), normals=geometry.getAttribute('normal')
    const penned=this.locks.get(d)!, flow=this.comb.get(d)!
    const comb=new Int8Array(d.pos.length)
    for(let i=0;i<flow.length;i++)comb[i]=Math.round(127*(flow[i]??0))
    geometry.setAttribute('combAxis',new T.BufferAttribute(comb,3,true))
    // Use the derivative of each smooth cross section. This also welds the
    // lighting at the two coincident UV edges along the face of every lock.
    for(let i=0;i<penned.length;i+=3) if(penned[i]!==undefined)
      normals.setXYZ(i/3,penned[i],penned[i+1],penned[i+2])
    return geometry
  }

  startPlait() {
    this.plait={crown:this.crown.count,curls:this.curls.count,details:this.details.count}
  }

  lock(points:XYZ[],width:number,depth:number,facing:XYZ,light=0,wind=0,
    taper=[.29,.86,1,.83,.47,.02],n=10,silver=false) {
    const d=wind?this.curls:this.crown
    const curve=new T.CatmullRomCurve3(points.map(vec))
    const up=vec(facing).normalize()
    const hero=this.id===0&&width>=12&&!this.plait
    if(hero)n=Math.max(n,12)
    const m=Math.max(12,(points.length-1)*(hero||width<6?5:4))
    const [dark,main,pale]=this.colors
    const seed=points[0][0]*.11+points[0][2]*.26
    const lane=(silver?102:2)+2*Math.floor(49*abs(sin(seed*7.91)))
    const center=V(), b=V(), out=V(), normal=V(), penned=this.locks.get(d)!
    const flow=this.comb.get(d)!, tangent=V()
    let span=1
    d.sheet(n,m,(u,v)=>{
      if(!u) {
        curve.getTangent(v,tangent)
        b.crossVectors(tangent,up).normalize()
        out.crossVectors(b,tangent)
        center.copy(curve.getPoint(v))
        const f=(taper.length-1)*v, j=Math.floor(f)
        // Monotone Hermite interpolation through the comb measurements
        // keeps a continuous silhouette without swelling at a tapered end.
        const t=f-j, a=taper[j], c=taper[j+1]??a, d=c-a
        const l=j ? a-taper[j-1] : d, r=j<taper.length-2 ? taper[j+2]-c : d
        const before=l*d>0 ? 2*l*d/(l+d) : 0, after=r*d>0 ? 2*r*d/(r+d) : 0
        span=mix(a,c,t*t*(3-2*t))+t*(1-t)*((1-t)*before-t*after)
      }
      if(wind) {
        this.flex.push(wind*v*v)
        // Keep rings rigid across their width. A wave takes longer to
        // reach the tip than the root, particularly on the longer locks.
        this.delay.push(1.82*sin(seed*.57)+(1+.1*points.length+.34*sin(seed))*v)
      }
      const a=u*TAU
      normal.copy(out).multiplyScalar(width*cos(a)).addScaledVector(b,depth*sin(a)*(1+.36*cos(a))).normalize()
      normal.toArray(penned,d.pos.length)
      tangent.toArray(flow,d.pos.length)
      return center.clone().addScaledVector(b,width*sin(a)*span)
        .addScaledVector(out,depth*(cos(a)-.18*sin(a)**2)*span)
    },(u,v)=>{
      const f=cos(TAU*u)
      const value=.83*light+.1*sin(seed)+.15*sin(PI*v)
      const base=main.clone().lerp(value>0?pale:dark,clamp(abs(value)))
      base.lerp(dark,.68*(1-smooth(-.6,.95,f)))
      base.lerp(dark,.38*(1-smooth(.03,.31,v))+.25*smooth(.78,1,v))
      return base
    },(u,v)=>[u,v+(width<6?0:lane)])
  }
}

// Sweep the nape locks toward the knot for Nao, out from the crown for
// Isao, and across the nape into the offset braid for Rin.
function nape(h:Coiffure) {
  for(let i=-3;i<=3;i++) {
    const x=i*31, s=i/3, layer=1-s*s
    const rise=8*sin(i*2.7)
    const tilt:XYZ=[s*.65,.16,-1]
    if(h.id===0) {
      h.lock([[x*.35+28,295,-56],[x*.85+12,257+rise,-102-33*layer],
        [x+5,193+rise,-116-37*layer],[x*.91-23,136+rise,-113-31*layer],
        [x*.62-67,102+rise,-95-21*layer],[-110,112,-80]],
        28,15,tilt,.12+.19*cos(i*2.91),0,[.06,.92,1,.97,.79,.05])
    } else if(h.id===1) {
      h.lock([[x*.52+14,288,-73],[x*.78,249,-91-38*layer],
        [x-7,186+rise,-102-49*layer],[x,137+rise,-94-47*layer],
        [x*.77+5,83+rise,-79-41*layer],[x*.65+15,42+rise,-72-32*layer]],
        26,13,tilt,.15+.34*sin(i*2.1),0,[.11,.89,1,.9,.6,.01])
    } else if(h.id===2) {
      h.lock([[x*.61-18,293,-67],[x-13,250+rise,-95-37*layer],[x,187,-104-48*layer],
        [x+21,122+rise,-94-53*layer],[x*.5+65,85,-96-12*layer],[107,83,-64]],
        26,12,tilt,.11+.08*sin(i*2),0,[.08,.91,1,.97,.74,.12])
    } else if(h.id===4) {
      // Under-turned bob. A lock turns in a little more than its neighbours
      // so the bottom edge still reads as cut hair when viewed from behind.
      const tip=35+9*s*s+3*sin(i*2.7)
      h.lock([[x*.42+29,291,-71],[x*.69+14,258+rise,-93-48*layer],
        [x+13,185+rise,-110-51*layer],[x+7,96,-108-55*layer],
        [x*.98-4,tip+11,-97-53*layer],[x*.67-7,tip,-68-44*layer]],
        29,17,tilt,.18+.16*cos(i*2.6),0,[.12,.87,1,1,.72,.04])
    } else {
      const flick=18*sin(i*3.1+.7)
      h.lock([[x*.55-17,298,-65],[x*.8,258+rise,-91-42*layer],[x+8,194+rise,-104-51*layer],
        [x+4,141,-102-49*layer],[x+flick,93+rise,-87-43*layer],[x*.97+flick,55+rise*1.6,-93-35*layer]],
        27,14,tilt,.14+.19*cos(i*2.3),0,[.12,.88,1,.97,.58,.01])
    }
  }
  if(h.id===1) {
    // A stray silver whirl interrupts the regular sweep at the crown.
    h.lock([[71,277,-52],[42,283,-103],[-3,269,-133],[-40,239,-141],[-59,226,-131]],
      24,11,[0,.36,-1],.58)
    h.lock([[73,281,-49],[46,268,-115],[19,235,-147],[-23,223,-149],[-66,209,-138]],
      12,8,[0,.35,-1],.41)
    h.lock([[-53,271,-65],[-27,300,-100],[11,295,-112],[39,275,-116],[80,247,-80]],
      17,9,[0,.5,-1],.74)
  }
  if(h.id===2) {
    h.lock([[-25,306,-21],[-38,314,-86],[-20,270,-132],[37,238,-147],[93,219,-111]],
      24,14,[.04,.46,-1],.13)
    h.lock([[-70,310,-32],[-68,290,-95],[-57,261,-126],[-15,228,-149],[27,190,-154]],
      19,9,[-.21,.3,-1],.37)
  }
}

function earsAndJewels(h:Coiffure, id:number, look?:Look) {
  const d=h.details
  for(const side of [-1,1]) {
    const x=earCenter(id)*side
    if(look?.accessory===3) {
      const rim=x+side*13
      d.stroke([[x,112,13],[rim,106,31],[rim+side*2,90,41],[rim,79,46]],
        [2.7,1.8,1.54,1.82],0xcc8142,6,10)
      d.egg([x+side*4,110,18],[6,6,6],0xffcf64,10,6)
      d.ring([rim,81,47],[.47*side,0,1],10.8,2.2,0xf2b054,20,6)
      d.egg([rim,64,49],[8,14,7],(_u,v)=>col(0x1e5463).lerp(col(0x75ecda),v),12,9,
        undefined,p=>{p.x*=1-p.y*.03;p.z*=1-p.y*.03})
      d.egg([rim-2,67,55],[2.1,3.6,1.6],0xfff9d7,8,6)
    } else if(!look && (id===0 || id===2)) {
      d.egg([x-side*4,112,16],[5,5,5.8],0xe4aa41,9,6)
      if(id===0) {
        d.ring([x,102,17],[.68*side,0,1],8.6,2,0xefb34a,20,6)
        d.egg([x-side*4,89,21],[5.8,9,5.8],(_u,v)=>col(0x08655e).lerp(col(0x87ead7),v),10,7)
        d.egg([x-side*4-2,91,26],[1.8,2.1,1.2],0xfff2cc,6,4)
      } else {
        d.egg([x-side*4,104,21],[11,11,9],(_u,v)=>col(0x346f65).lerp(col(0xc3dfa7),v),14,8)
        d.egg([x-side*5-2,108,29],[2.6,2.3,2],0xfffadd,7,4)
      }
    }
  }
}

function copper(h:Coiffure) {
  // Nao's hair runs from a high broken part to a low knot behind her right
  // ear. The breeze shows in the gaps between the waves and thinner curls.
  const pins=h.details, normal:XYZ=[0,.1,1]
  h.lock([[18,308,-38],[-38,315,-69],[-81,277,-111],[-122,218,-83],[-116,155,-68],[-93,102,-95]],
    36,17,[-.64,.46,-.48],.36,0,[.09,.93,1,.93,.67,.02])
  h.lock([[24,297,39],[-22,331,23],[-86,305,7],[-127,255,-19],[-144,191,-42],[-123,119,-66]],
    39,21,[-.69,.62,.14],.28,0,[.2,.91,1,.9,.65,.04])
  h.lock([[33,291,52],[79,295,-8],[110,244,-64],[104,170,-102],[51,108,-128],[-22,85,-116],[-93,103,-82]],
    35,15,[.77,.3,-.45],.25,0,[.19,.87,.98,1,.93,.53,.02])
  h.lock([[27,313,-17],[83,285,-67],[108,223,-96],[74,158,-139],[10,133,-155],[-87,138,-115]],
    24,13,[.44,.47,-1],.41)
  h.lock([[79,230,-81],[94,181,-123],[68,141,-144],[-6,115,-146],[-69,89,-121],[-109,106,-84]],
    13,9,[.24,.03,-1],.43,0,[.21,.87,1,.84,.54,.04],10,true)
  h.lock([[101,214,51],[122,190,7],[124,149,-52],[112,107,-92],[62,68,-126],[-31,81,-127],[-89,108,-86]],
    27,16,[1,.12,-.37],.09)
  h.lock([[118,171,-23],[123,130,-61],[136,96,-76],[121,72,-83],[71,60,-123],[38,51,-139]],
    11,7,[1,.33,-.14],.38,.57)
  h.lock([[118,171,-36],[109,122,-64],[127,76,-62],[122,52,-61],[99,31,-44],[93,9,-36]],
    7,5,[.82,.12,.74],.15,.88)
  h.lock([[127,192,2],[116,154,-46],[89,112,-100],[49,89,-122],[-19,89,-133]],
    24,14,[.79,.13,-.73],.21)
  // Two rolls part over the forehead, exposing skin for the raised brows.
  h.lock([[19,254,107],[2,296,96],[-43,301,91],[-89,265,92],[-123,213,66],
    [-129,176,8],[-97,156,-87]],28,17,[-.4,.37,1],.4)
  h.lock([[23,245,108],[-5,284,120],[-55,273,121],[-97,235,100],[-132,199,61],
    [-146,162,-4],[-113,121,-80]],28,17,[-.49,.21,1],.51,0,[.41,.9,1,1,.96,.82,.05],12)
  h.lock([[22,242,113],[-4,266,130],[-29,252,138],[-61,220,118],[-102,192,86],
    [-138,185,41],[-153,154,-6],[-147,123,-53]],15,11,[-.29,.26,1],.35,.23,[.32,.86,1,.89,.79,.56,.34,.01])
  h.lock([[13,260,113],[-27,276,126],[-68,251,120],[-104,220,100],[-143,204,51],[-157,196,0]],
    8,7,[-.46,.24,1],.69,.32)
  h.lock([[18,243,111],[34,284,117],[66,290,95],[99,254,65],[124,222,3],[110,190,-76]],
    29,14,[.65,.24,.69],.37)
  h.lock([[20,241,110],[49,268,126],[84,254,116],[106,220,83],[118,169,33],[99,122,-17]],
    21,14,[.41,.02,1],.4,.12,[.33,.91,1,.89,.65,.05])
  h.lock([[19,243,115],[53,275,124],[103,267,94],[137,225,69],[143,198,31],[131,177,7]],
    8,6,[.42,.33,1],.53,.59)
  h.lock([[29,254,115],[64,269,131],[80,249,125],[108,226,89],[125,223,58]],5,4,normal,.62,.38)
  h.lock([[-71,235,102],[-94,208,90],[-105,170,74],[-103,145,61],[-95,131,65]],
    15,9,[-.56,.1,1],.29,.31)
  h.lock([[-61,228,108],[-95,195,103],[-103,159,75],[-93,128,83],[-107,87,81],[-114,48,85],[-97,21,96]],
    5,4,[-.37,0,1],.35,.69,[.32,.91,1,.68,.46,.26,.01])
  h.lock([[60,244,104],[86,224,99],[101,187,80],[95,155,82],[107,118,79],[125,93,83],[117,65,99],[98,57,109]],
    10,8,[.38,.11,1],.26,.86,[.27,.94,1,.86,.76,.39,.23,.01])
  h.lock([[69,244,101],[94,208,97],[103,171,96],[125,149,93],[138,116,94],[127,92,107]],
    4,3,[.49,0,1],.44,.88)
  h.lock([[83,255,91],[124,221,80],[156,177,77],[162,138,80],[150,117,92],[136,115,106]],
    7,4,[.21,.12,1],.34,.97)
  h.lock([[20,245,110],[11,307,94],[-19,339,69],[-74,341,48],[-118,309,25],[-117,290,14]],
    7,5,normal,.45,.62,[.4,1,.91,.63,.38,.01])
  h.lock([[28,275,86],[22,323,53],[-14,354,21],[-61,361,-9],[-76,350,-41]],
    3,2,[.03,.42,1],.53,.54)
  h.lock([[24,261,102],[40,303,81],[73,315,58],[101,305,34],[113,277,28]],
    5,4,normal,.43,.78)
  h.lock([[-60,280,68],[-105,294,44],[-143,276,34],[-163,240,28],[-153,207,35]],
    5,3,normal,.29,.56)
  h.lock([[-95,250,68],[-149,222,41],[-183,179,24],[-194,143,0],[-187,118,-17],[-169,117,-28]],
    8,5,normal,.22,.73)
  h.lock([[-128,211,33],[-143,173,-5],[-162,142,-25],[-162,111,-51],[-135,74,-57]],
    12,8,[-1,.16,.13],.34,.43)
  h.lock([[-81,243,61],[-130,212,24],[-154,164,-23],[-139,118,-61],[-99,100,-67]],
    21,15,[-1,.22,.33],.46,0,[.16,.91,1,.87,.2],10,true)

  // Braid guides turn forward over the right shoulder and taper towards
  // the knot. The front crossings catch a single silver streak.
  h.startPlait()
  const guide=new T.CatmullRomCurve3([
    [-87,169,-105],[-119,118,-80],[-145,57,-59],[-153,17,-5],
    [-157,2,61],[-146,-33,123],[-136,-88,172],[-135,-153,182],
    [-139,-214,183],[-144,-273,181],[-138,-333,177],[-129,-398,173],
  ].map(p=>vec(p as XYZ)))
  const along=(j:number,dx=0,dz=0):XYZ=>{
    const p=guide.getPoint(clamp((j+1)/11))
    const a=1.61*(1-smooth(-1,3.28,j)), c=cos(a), s=sin(a)
    return [p.x+c*dx-s*dz,p.y,p.z+s*dx+c*dz]
  }
  for(let i=0;i<9;i++) {
    const sign=i%2?-1:1, r=1.06-.057*i
    for(const s of [-sign,sign]){
      const facing:XYZ=i<=2?[-1,.31,.14]:[-.24,.21,1]
      h.lock([along(i-.71,s*17*r,-8),along(i,s*30*r,-3),along(i+.46,s*9*r,s*sign*22*r),
        along(i+.86,-s*24*r,0),along(i+1.19,-s*21*r,-11)],31*r,28*r,facing,
        .38+.11*s,0,[.29,.88,1,.89,.39],10,s===sign && i%3===1)
    }
  }
  h.lock([along(1,-17),along(2,-46,8),along(2.4,-65,24),along(3,-68,26),along(3.6,-52,16)],
    6,4,normal,.34,.43)
  h.lock([along(3,-30),along(3.6,-43,29),along(4.1,-57,27),along(4.6,-59,19),along(4.9,-45,11)],
    4,3,normal,.57,.84)
  for(let i=-1;i<=1;i++){
    h.lock([along(8.47),along(8.89,i*11),along(9.25,i*21,8),along(9.63,i*23,9),along(9.97-.16*i,i*14-11,19)],
      17,14,[.31*i,.11,1],.37+.19*i,.79,[.32,.86,1,.54,.01],10)
  }
  pins.ring(along(8.62),[-.03,1,.01],26,6,0x65312b,26,8)
  pins.ring(along(8.69),[-.03,1,.01],26,3,0xdb7a39,26,6)
  pins.ring(along(8.73),[-.03,1,.01],25,2,0x8f3522,26,6)
}

function flower(h:Coiffure, custom:boolean) {
  const pins=h.details
  // Five cupped silk petals. The thin edges curl over independently of the
  // raised centre veins and the protruding stamens catch the sky.
  const pin=custom ? [V(-112,228,119),V(-103,229,85),V(-103,224,109),V(-107,224,96),V(-111,223,92),V(-121,228,119),V(-116,228,118),
    V(-101,224,94),V(-115,225,103),V(-108,224,99),
    V(-108,223,102),V(-105,224,103),V(-111,226,107)][h.id]
    :V(-106,232,119)
  const n=V(-.52,.11,.86).normalize()
  const x=V(n.z,0,-n.x).normalize(), y=V().crossVectors(n,x)
  const shade=col(custom?0xcd5b2c:0x9b2027), tip=col(custom?0xffebaf:0xfd7252)
  const size=custom?(h.id===0?1.04:.79):1.29
  const offset=(a:number,b:number,c:number)=>pin.clone()
    .addScaledVector(x,a*size).addScaledVector(y,b*size).addScaledVector(n,c*size)
  pins.stroke([pin.clone().add(V(25,-9,-30)),pin],3.2,0x8f572b,6,3)
  for(let i=0;i<5;i++) {
    const angle=TAU*i/5+.107*sin(i*2.8)
    pins.sheet(12,10,(u,v)=>{
      const s=u*2-1
      const length=5+v*(39+3*sin(i*2.5)-8*s*s-2*cos(u*TAU*2))
      const span=22*s*Math.pow(sin(2.51*v),.68)
      const roll=4*v*s+6*v*s*s+3*v*sin(u*17+i)
      const depth=roll+11*sin(2.7*v)+1.8*sin(i+2*v)
      return offset(length*cos(angle)-span*sin(angle),length*sin(angle)+span*cos(angle),depth)
    },(u,v)=>shade.clone().lerp(tip,clamp(.14+.83*v+.17*sin(u*21+i)*sin(PI*v))))
  }
  pins.egg(offset(0,0,6),[6,6,6],0xe59129,10,7)
  for(let i=0;i<4;i++){
    const bud=offset(-7+i*4,6+5*sin(i*1.57),21+3*cos(i))
    pins.stroke([pin,bud],.93,0xffc03d,5,2)
    pins.egg(bud,[2.3,2.3,2.3],0xffe77b,6,4)
  }
}

function glasses(h:Coiffure) {
  const d=h.details, gold=0xc8904e, horn=0x482b2a
  for(const s of [-1,1]) {
    // Spectacles follow the temples. Bare rims and a few reflection strokes
    // keep the eyes legible without transparent sorting near the lashes.
    const c:XYZ=[s*46,155,126], n:XYZ=[.245*s,0,1]
    d.ring(c,n,33.1,2.55,horn,44,7)
    d.ring([c[0],c[1],c[2]+1.6],n,33.1,1.08,gold,44,5)
    d.stroke([[s*78,155,119],[s*106,156,77],[s*123,161,30],[s*121,151,-8]],
      [2.8,2.3,2.3,3],horn,7,12)
    d.egg([s*80,155,118],[5,3.1,3.2],gold,8,5)
    d.stroke([[s*21,180,133],[s*30,184,131],[s*43,188,129]],[.42,1.29,.4],0xffedbf,5,8)
    d.stroke([[s*64,132,122],[s*69,137,121],[s*72,144,120]],[.33,.95,.33],0xffedbf,5,8)
  }
  d.stroke([[-13,158,134],[-8,163,136],[0,164,136],[8,163,136],[13,158,134]],2.17,horn,8,12)
  d.stroke([[-9,164,138],[0,166,138],[9,164,138]],[.4,1.04,.4],gold,6,8)
}

function whiskers(h:Coiffure) {
  for(const s of [-1,1]) {
    // Tapered whiskers overlap at the philtrum, leaving the lip seam visible.
    h.lock([[s*1,95,123],[s*15,94,124],[s*29,91,119],[s*47,87,110],[s*64,87,101],[s*74,96,96]],
      12,10,[0,-.2,1],.36,0,[.59,1,1,.94,.52,.01])
    h.lock([[s*2,95,129],[s*10,92,134],[s*26,88,129],[s*44,83,117],[s*60,82,107]],
      9,5,[0,.2,1],.55,0,[.6,.92,1,.57,.01])
    h.lock([[s*8,99,129],[s*19,100,131],[s*35,94,123],[s*49,89,115],[s*68,92,103]],
      4,4,[0,.2,1],.85,0,[.14,.9,1,.8,.01],8)
    h.lock([[s*8,92,131],[s*12,87,134],[s*17,84,130],[s*19,78,128]],
      4,3,[0,.2,1],.44)
    h.lock([[s*4,53,109],[s*7,44,113],[s*8,32,113],[s*5,23,102],[s*2,16,90]],
      11,7,[0,0,1],.69)
    h.lock([[s*18,47,106],[s*17,39,111],[s*18,29,109],[s*18,19,101]],
      8,5,[0,0,1],.46)
    h.lock([[s*22,41,103],[s*24,37,108],[s*26,31,103],[s*32,25,94]],
      6,4,[0,0,1],.51,0,[.27,.91,.7,.02],8)
  }
}

function keeper(h:Coiffure) {
  for(const s of [-1,1]) {
    // Swept-back waves, with two silvery locks curling over each temple.
    for(let i=0;i<4;i++){
      const x=i*5, bend=sin(i*4.1+s)*9
      h.lock([[s*(47+x),276-i*17,85],[s*(84+x),277-i*22+bend,86-i*3],
        [s*(115+x),257-i*23,39+bend],[s*(125+x*.5),235-i*24-bend,-14],[s*(116+x*.3),232-i*26,-74+bend],
        [s*81,256-i*30-bend,-116]],27-i*2.7,16,[s,.2,.41],.28+i*.15,0,[.21,.85,1,.89,.59,.01])
    }
    h.lock([[s*37,271,79],[s*89,280,55],[s*99,283,-2],[s*81,281,-69],[s*21,259,-110]],
      28,14,[s*.68,1,0],.44)
    h.lock([[s*97,222,67],[s*113,214,65],[s*117,172,43],[s*110,142,36],[s*108,121,46]],
      15,13,[s,.1,.45],.92)
    h.lock([[s*93,207,76],[s*104,184,66],[s*104,157,56],[s*104,128,54]],7,6,[s,.2,.6],.46)
    h.lock([[s*119,174,-31],[s*118,127,-39],[s*104,92,-54],[s*87,57,-76],[s*91,51,-90]],
      24,14,[s,0,-.41],.37)
    h.lock([[s*107,118,-58],[s*112,111,-76],[s*95,83,-95],[s*70,43,-91]],19,13,[s,0,-.41],.65)
    h.lock([[s*72,169,-114],[s*68,127,-137],[s*47,90,-135],[s*23,45,-105]],24,11,[s*.6,0,-1],.51)
    h.lock([[s*105,243,51],[s*114,256,50],[s*126,263,14],[s*152,245,-15]],8,6,[s,.4,.29],.86,.66)
  }
  for(let i=0;i<4;i++) {
    const x=(i-1.5)*32
    h.lock([[x-16,250,97],[x+6,280,109],[x+24,313,74],[x+22,323,20],
      [x+4,317,-39],[x-13,277,-91]],27,17,[.1,1,.58],.51+.09*i,.16,[.2,.81,1,.86,.45,.04])
  }
  h.lock([[-71,236,88],[-41,261,114],[-2,269,117],[31,285,115],[64,315,76],[78,310,21]],
    22,16,[.23,.54,1],.73,.32)
  h.lock([[-52,251,90],[-10,254,119],[16,261,123],[39,281,112],[61,285,101]],
    9,6,[.1,.64,1],.94,.42)
  h.lock([[-17,288,96],[-30,309,87],[-41,329,69],[-72,333,48]],9,6,[0,.8,1],.85,.8)
  h.lock([[36,296,86],[63,298,99],[87,279,92],[107,257,72],[127,252,37]],11,7,[.42,0,1],.57,.13)
  h.lock([[-49,277,79],[-77,263,92],[-87,231,91],[-101,211,77]],8,5,[-.49,0,1],.81,.23)
  h.lock([[-64,237,95],[-87,211,84],[-104,207,76],[-124,203,53]],4,3,[-.15,0,1],.96,.2)
  h.lock([[12,271,93],[51,300,90],[67,325,42],[56,340,11],[21,344,-11]],6,4,[.24,.65,1],.82,.53)
  h.lock([[34,265,77],[18,302,90],[-3,331,84],[-34,336,63],[-69,312,42],[-110,307,18]],
    15,6,[.16,1,.73],.88,.27)
  h.lock([[-49,249,84],[-81,262,23],[-132,230,-29],[-154,189,-73],[-142,174,-103]],
    7,4,[-1,.15,.53],.72,.54)
  h.lock([[-84,214,42],[-119,191,-8],[-135,145,-45],[-136,124,-77],[-122,103,-109]],
    7,4,[-1,.31,.37],.59,.58)
}

function nightBraid(h:Coiffure) {
  const d=h.details, cord=0xf79a19
  for(const s of [-1,1]) {
    h.lock([[s*33,274,80],[s*71,297,49],[s*86,286,-25],[s*86,259,-86],[s*46,200,-147]],
      28,14,[s,.75,-.3],.19)
    h.lock([[s*25,316,42],[s*86,274,50],[s*119,230,18],[s*128,165,-12],[s*97,95,-51],[s*82,74,-37]],
      32,16,[s,0,.38],.33)
    h.lock([[s*92,259,52],[s*125,223,5],[s*126,136,-62],[s*93,84,-82],[s*63,78,-84]],
      28,15,[s,0,-.33],.12)
    h.lock([[s*110,210,-59],[s*119,149,-83],[s*82,109,-113],[s*41,70,-110],[s*19,68,-102]],
      24,16,[s,.04,-.54],.42)
    h.lock([[s*26,310,38],[s*70,287,86],[s*102,248,81],[s*103,169,71],[s*94,127,77],[s*82,111,94]],
      22,15,[s*.67,.1,1],.56,.34)
    h.lock([[s*92,216,88],[s*104,180,74],[s*111,138,58],[s*109,90,57],[s*129,68,41]],
      7,6,[s*.33,0,1],.39,.9)
    h.lock([[s*77,247,67],[s*93,210,99],[s*99,176,87],[s*88,140,93]],5,4,[.25*s,0,1],.63,.63)
  }
  h.lock([[55,284,72],[17,307,72],[-45,294,76],[-88,253,94],[-112,204,62],[-114,154,46]],
    25,20,[-.27,.57,.89],.51,.13)
  h.lock([[42,251,105],[14,277,122],[-37,269,122],[-78,227,111],[-105,194,92],[-123,193,56]],
    24,17,[0,.27,1],.41,.4)
  h.lock([[36,255,113],[12,254,133],[-23,227,129],[-63,208,115],[-92,213,103]],
    16,12,[-.1,.05,1],.5,.55)
  h.lock([[32,245,115],[12,245,138],[-6,218,138],[-30,208,129],[-41,199,119]],
    7,5,[0,.05,1],.36,.68)
  h.lock([[33,244,123],[29,219,127],[13,202,125],[4,184,126]],4,4,[0,0,1],.35,.77)
  h.lock([[36,247,115],[59,240,117],[78,212,107],[86,190,91],[102,179,82]],16,12,[.23,.08,1],.33,.48)
  h.lock([[36,247,115],[54,219,129],[58,194,117],[65,180,114]],6,5,[.2,0,1],.21,.68)
  h.lock([[51,276,73],[15,313,73],[-34,335,64],[-76,330,32],[-97,313,19]],6,4,[0,1,.32],.41,.86)
  h.lock([[32,297,64],[4,323,57],[-33,344,51],[-62,342,33]],3,2,[0,.69,1],.48,.9)
  h.lock([[36,287,70],[41,328,64],[67,343,39],[94,329,19],[102,293,-1]],
    4,3,[.18,.23,1],.74,.86)
  h.lock([[8,298,72],[-16,331,65],[-50,351,49],[-91,348,36],[-111,317,11]],
    3,2,[.08,.2,1],.45,.82)
  h.lock([[63,243,97],[98,225,102],[120,181,104],[121,149,100],[136,103,94],[158,85,76]],
    4,3,[.08,.2,1],.51,.88)
  h.lock([[-75,255,89],[-107,224,83],[-139,200,81],[-141,160,97],[-118,145,118]],
    4,2,[.1,.14,1],.58,.72)
  // A loop above the braid softens the back of the head in profile.
  h.lock([[82,197,-86],[109,264,-130],[86,273,-182],[72,234,-192],[88,184,-163],[97,145,-109]],
    24,15,[1,.23,.14],.31,.42)
  h.lock([[77,215,-110],[75,273,-139],[45,293,-166],[37,249,-189],[60,186,-156],[77,141,-118]],
    22,15,[.93,.03,.16],.24,.33)
  h.lock([[66,215,-125],[57,279,-175],[66,272,-210],[97,203,-222],[107,171,-204]],
    4,3,[.88,.04,.21],.43,.76)
  h.lock([[25,185,-90],[53,203,-166],[58,244,-161],[53,255,-131],[78,197,-111]],
    28,22,[.63,.1,-1],.27)
  h.lock([[37,194,-130],[73,220,-146],[98,186,-168],[112,134,-193],[99,126,-174]],
    17,11,[1,.1,-.1],.33,.57)
  h.lock([[36,211,-129],[88,230,-166],[115,204,-181],[131,159,-201],[153,149,-205]],
    5,4,[1,.1,-.2],.53,.73)

  // A single offset plait below a saffron cord. Alternate the front strand
  // from knot to knot and let the loose ends of the tie move separately.
  h.lock([[54,121,-92],[90,111,-73],[116,91,-25],[126,76,17],[128,67,43]],32,28,[1,0,0],.24)
  h.startPlait()
  const path=(i:number,dx=0,dz=0):XYZ=>[119+dx+5*sin(i*.93),86-i*23,13+27*i-1.4*i*i+dz]
  for(let i=0;i<6;i++){
    const s=i%2?-1:1
    h.lock([path(i-.59,s*13,-11),path(i-.12,s*15,-4),path(i+.4,s*1,-9),path(i+.92,-s*14,-1),path(i+1.4,-s*10,-14)],
      17-i*.75,13-i*.52,[.3,.32,1],.17-.12*s,0,[.51,.86,1,.95,.57],10)
    h.lock([path(i-.72,-s*13,-10),path(i-.1,-s*18),path(i+.46,-s*2,8),path(i+.9,s*15),path(i+1.46,s*10,-14)],
      20-i*.9,16-i*.69,[.41,.41,1],.33+.21*s,0,[.55,.87,1,.95,.56],10)
  }
  for(let i=0;i<2;i++) {
    d.ring(path(i*.27+.18),[.13,-.74,.67],28,3.4,cord,23,6)
    d.ring(path(5.6+i*.21),[0,-.89,.43],18,3.2,i?0xdc5916:cord,21,6)
  }
  d.stroke([[140,94,14],[152,120,9],[175,128,3],[171,112,17],[148,90,24]],3.8,cord,7,17)
  d.stroke([[140,94,14],[166,101,11],[180,82,5],[158,82,17],[147,88,21]],3.2,cord,7,17)
  d.egg([145,91,20],[9,9,9],0xffcf6a,10,7)
  d.stroke([[163,86,12],[170,51,14],[155,14,32],[163,-18,74]],[3.2,2.8,2.7,1],cord,6,14)
  for(let i=-1;i<=1;i++) {
    h.lock([path(5.3,0),path(5.8,i*6),[120+i*12,-64,126],[122+i*15,-84,138],[111+i*22,-97,149]],
      11,10,[.1,0,1],.24+.17*i,1)
  }
}

// Cropped windblown bob. The crown curls toward the right temple, then
// breaks into shorter tips around both ears, leaving the jewellery clear.
function stormCut(h:Coiffure) {
  for(const s of [-1,1]) {
    h.lock([[s*18,316,17],[s*70,302,50],[s*106,267,60],[s*118,219,66],[s*145,196,43]],
      31,18,[s,.3,.81],.33)
    h.lock([[s*63,288,43],[s*105,270,17],[s*123,235,-1],[s*138,194,-25],[s*161,179,-55]],
      29,17,[s,.28,.15],.19)
    h.lock([[s*78,264,-19],[s*114,236,-67],[s*123,196,-72],[s*112,130,-62],[s*130,93,-69]],
      30,15,[s,.21,-.35],.28)
    h.lock([[s*97,198,-47],[s*119,171,-36],[s*126,143,-34],[s*134,115,-48],[s*147,109,-73]],
      18,13,[s,.14,.33],.28,.47)
    h.lock([[s*97,163,-48],[s*105,119,-52],[s*93,88,-62],[s*102,52,-71],[s*116,42,-94]],
      22,17,[s,.14,-.38],.21,.34)
    h.lock([[s*69,234,94],[s*103,213,86],[s*114,177,66],[s*108,151,53],[s*98,130,63]],
      18,13,[s*.61,.1,1],.47,.26)
    h.lock([[s*79,221,92],[s*104,198,79],[s*124,185,55],[s*151,186,19]],10,9,[s,.24,.51],.41,.5)
    h.lock([[s*94,218,78],[s*117,196,55],[s*132,162,32],[s*143,143,6]],
      11,9,[s,.21,.45],.24,.43)
  }
  h.lock([[-68,266,74],[-47,308,87],[-7,326,53],[39,327,-2],[98,302,-47]],
    34,19,[.22,1,.61],.36)
  h.lock([[-63,277,63],[-64,299,78],[-69,334,73],[-95,351,21]],
    18,11,[-.4,.25,.92],.49,.54)
  h.lock([[-32,274,97],[-24,312,88],[2,340,55],[51,353,27],[92,341,-2]],
    17,13,[0,.43,1],.36,.74)
  h.lock([[-47,297,46],[-29,324,15],[-36,352,-19],[-19,371,-48]],
    9,7,[-.14,.13,1],.62,.84)
  h.lock([[21,298,46],[68,321,31],[98,314,-9],[119,292,-55],[130,299,-86]],
    17,10,[.39,1,-.04],.45,.61)
  h.lock([[-71,280,53],[-98,281,47],[-134,256,19],[-156,224,-7]],17,10,[-.4,.72,.47],.48,.44)
  h.lock([[-75,246,81],[-31,281,122],[13,291,115],[66,272,109],[109,233,77]],
    27,19,[.08,.46,1],.44)
  h.lock([[-50,254,108],[-17,265,133],[33,248,136],[63,213,119],[99,183,85]],
    23,16,[.23,.17,1],.36,.32)
  h.lock([[-42,252,117],[8,253,138],[35,229,135],[49,205,121],[72,181,116]],
    12,9,[.07,.22,1],.49,.42)
  h.lock([[-48,247,111],[-28,250,132],[3,225,139],[21,192,131],[14,178,123]],
    16,11,[.08,.11,1],.52,.61)
  h.lock([[-32,248,116],[-29,229,130],[-45,209,127],[-59,196,113]],
    11,8,[-.02,0,1],.54,.37)
  h.lock([[-23,256,106],[-67,250,116],[-84,215,109],[-88,182,91],[-108,165,69]],
    19,13,[-.24,.09,1],.32,.42)
  h.lock([[-60,240,107],[-75,211,112],[-74,192,104],[-89,168,82]],
    7,5,[-.19,.08,1],.53,.63)
  h.lock([[-11,220,126],[-2,207,136],[-7,192,132],[-16,184,121]],5,4,[0,.01,1],.21,.58)
  h.lock([[58,250,-57],[45,299,-85],[6,311,-85],[-31,287,-116],[-60,238,-125]],
    24,14,[.09,.54,-1],.24)
  h.lock([[3,281,-86],[-19,281,-121],[-45,247,-133],[-88,197,-128],[-120,172,-93]],
    21,13,[-.25,.2,-1],.31)
  // Salt-tossed hooks break the otherwise short, tight silhouette.
  h.lock([[-24,296,63],[-35,325,40],[-64,340,37],[-96,339,32],[-111,313,19]],
    5,4,[-.22,.31,1],.41,.79)
  h.lock([[-18,304,38],[5,341,22],[31,349,19],[54,337,19],[54,311,15]],
    4,3,[.24,.31,1],.44,.66)
  h.lock([[-91,212,58],[-135,218,35],[-155,235,26],[-153,251,37]],5,4,[-.5,.1,1],.36,.84)
  h.lock([[91,262,67],[119,263,51],[143,242,44],[152,217,52],[143,195,53]],
    5,4,[.43,.11,1],.48,.77)
  h.lock([[107,235,39],[132,198,36],[147,166,28],[141,137,21],[127,133,29]],
    8,5,[.57,.12,1],.27,.61)
  h.lock([[-28,257,128],[-9,259,141],[13,233,146],[17,198,136],[8,169,128]],
    6,4,[.27,.13,1],.63,.49)
}


// A tide archivist's side part. The scalloped weight at the jaw balances a
// broad high wave and exposes one ear for a pin or a pair of reading glasses.
function sidePart(h:Coiffure) {
  for(const s of [-1,1]) {
    const away:XYZ=[s,.08,-.32], out:XYZ=[s,.14,.33]
    h.lock([[33,304,-36],[59*s,301,-73],[104*s,249,-82],[121*s,163,-81],
      [130*s,72,-77],[108*s,42,-78],[78*s,42,-83]],37,20,away,.32,0,[.18,.78,1,1,.94,.56,.02])
    h.lock([[39,302,32],[75*s,292,-13],[122*s,231,-22],[137*s,152,-35],
      [142*s,77,-36],[126*s,36,-39],[93*s,35,-55]],34,17,[s,.1,.02],.18,0,[.21,.91,1,1,.91,.5,.03])
    h.lock([[80*s,244,43],[113*s,217,-3],[130*s,171,-24],[134*s,107,-36],
      [125*s,45,-51],[87*s,39,-49]],21,15,out,.47,0,[.21,.82,1,.93,.61,.02])
    h.lock([[123*s,142,-45],[143*s,95,-49],[149*s,62,-61],[135*s,37,-83]],
      5,4,away,.24,.54)
  }
  h.lock([[49,288,34],[65,299,72],[98,259,83],[121,210,56],[130,181,1],[132,155,-46]],
    34,18,[.65,.5,.35],.33)
  h.lock([[44,258,102],[67,273,103],[91,252,97],[110,212,72],[108,174,54],[98,143,59]],
    19,13,[.47,.11,1],.49,.19,[.38,.91,1,.82,.39,.01])
  h.lock([[50,245,114],[71,248,117],[91,227,100],[101,202,84],[120,178,38]],
    9,7,[.46,.14,1],.63,.23)
  h.lock([[56,272,101],[77,269,116],[102,247,105],[120,215,91],[128,191,66]],
    4,3,[.2,.17,1],.47,.58)
  h.lock([[43,316,-26],[18,332,12],[-59,305,46],[-104,260,53],[-129,196,34],[-131,110,21],
    [-114,56,20],[-82,44,18]],42,24,[-.62,.63,.51],.29,0,[.21,.91,1,1,.88,.83,.52,.01],12)
  h.lock([[48,295,58],[1,321,61],[-70,296,78],[-114,244,66],[-133,185,47],[-129,118,52],
    [-107,66,66],[-73,69,63]],32,19,[-.59,.22,.68],.38,0,[.21,.92,1,1,.94,.78,.56,.02],12)
  h.lock([[45,263,97],[22,294,108],[-28,294,121],[-76,254,110],[-111,217,84],
    [-124,169,67],[-121,93,72],[-96,59,78]],30,17,[-.4,.26,1],.59,.26,[.37,.9,1,1,.86,.79,.59,.02],12)
  h.lock([[39,260,108],[12,274,128],[-21,262,138],[-57,229,124],[-87,207,110],
    [-117,184,72],[-132,157,42]],19,14,[-.2,.2,1],.53,.12,[.27,.92,1,.97,.81,.41,.02])
  h.lock([[43,250,111],[19,263,136],[-13,237,143],[-45,217,129],[-83,203,111],[-112,175,90]],
    8,6,[-.07,.2,1],.68,.36)
  h.lock([[41,247,113],[20,245,136],[-4,223,142],[-33,210,137],[-52,208,125]],
    4,3,[.09,.13,1],.39,.56)
  h.lock([[-89,218,93],[-108,180,85],[-107,136,87],[-115,94,85],[-109,68,96],[-89,57,109]],
    9,6,[-.34,.16,1],.31,.42)
  h.lock([[-119,173,37],[-145,141,39],[-152,96,43],[-143,78,57]],4,3,[-.36,.17,1],.3,.83)
  h.lock([[41,291,68],[16,338,30],[-31,349,8],[-79,322,7],[-99,281,11]],
    3,2,[0,.24,1],.55,.52)
  h.lock([[40,319,-14],[11,321,-72],[-26,284,-116],[-87,234,-126],[-118,187,-106]],
    19,11,[-.27,.58,-1],.44)
}

// The same continuous weight binds the cord, braid and free ends, although
// each lives in a separate batch. Leave the knot and the ear anchored.
function braidSway(g:T.BufferGeometry,long:boolean,first=0,end=g.attributes.position.count) {
  const p=g.getAttribute('position')
  const offset=new Float32Array(3*p.count), lift=new Float32Array(3*p.count)
  const angle=long?-.82:-.72, c=cos(angle), s=sin(angle)
  for(let i=first;i<end;i++) {
    const y=p.getY(i),z=p.getZ(i)
    const w=long ? clamp((.03-y)/.426) : 1-smooth(-.064,.106,y)
    offset[3*i]=(long?-.029:-.013)*w
    offset[3*i+1]=(long?.003:.002)*w
    offset[3*i+2]=(long?.008:.006)*w
    // As the wearer bows, the free end hangs below the shoulder.
    const dy=y-(long?-.081:.087), dz=z-(long?.171:.025)
    const bend=long?smooth(.107,.37,w):1
    // In a deep working bow the reaching arm occupies the outside
    // of the shoulder. Let the free hair fall just inside the elbow.
    if(long)lift[3*i]=.112*smooth(.024,.317,w)
    lift[3*i+1]=((c-1)*dy-s*dz)*bend
    lift[3*i+2]=(s*dy+(c-1)*dz)*bend
  }
  g.morphTargetsRelative=true
  g.morphAttributes.position??=[]
  g.morphAttributes.position.push(new T.BufferAttribute(offset,3),new T.BufferAttribute(lift,3))
}

// Solve the two attachment frames of Nao's braid in portrait space.
// A small chain distributes up to a full turn of the neck over the arc from
// ear to shoulder. Once over the clavicle the hair follows the coat. Every
// material uses the same chain, including the thin copper binding at the tip.
function shoulderBraid() {
  const steps=6, chain=Array.from({length:steps+1},(_,i)=>{
    const b=new T.Bone()
    b.name='Plait '+i
    return b
  })
  const skeleton=new T.Skeleton(chain), identity=new T.Matrix4()
  const relative=new T.Quaternion(), neutral=new T.Quaternion()
  function skin(g:T.BufferGeometry,ink:T.Material,first:number,end:number) {
    const p=g.getAttribute('position'), indices=new Uint16Array(p.count*4), w=new Float32Array(p.count*4)
    for(let i=0;i<p.count;i++){
      const f=i<first || i>=end ? 0 : steps*smooth(-.165,.134,p.getZ(i)-.46*(p.getY(i)-.033))
      const j=Math.min(Math.floor(f),steps-1)
      indices[4*i]=j
      indices[4*i+1]=j+1
      w[4*i]=1-(f-j)
      w[4*i+1]=f-j
    }
    g.setAttribute('skinIndex',new T.BufferAttribute(indices,4))
    g.setAttribute('skinWeight',new T.BufferAttribute(w,4))
    const mesh=new T.SkinnedMesh(g,ink)
    mesh.bind(skeleton,identity)
    mesh.boundingSphere=new T.Sphere(V(),.62)
    return mesh
  }
  function turn(head:T.Quaternion,group:T.Quaternion,chest?:T.Quaternion) {
    relative.copy(head).multiply(group).invert()
    if(chest)relative.multiply(chest)
    for(let j=1;j<=steps;j++) chain[j].quaternion.slerpQuaternions(neutral,relative,j/steps)
  }
  return {skin,turn,chain,skeleton}
}

/** Attach to the neck socket. The caller owns neck orientation. Gaze is
 * signed in local XY. Speech, smile, wind, wonder and concern are 0…1. */
export function portrait(parent:T.Object3D & {shoulderFrame?:T.Quaternion}, id:number, look?:Look, figure?:ReturnType<typeof person>,mask?:()=>T.BufferGeometry,ready?:Record<string,T.BufferGeometry>) {
  if(look&&figure&&(figure.cage||look.face>=4))return actorPortrait(parent,id,look,figure,mask,ready)
  if(!look && id>=4) look=studies[id-4]
  const group=at(parent)
  if(look?.outfit===5) {
    const fit=headFit(look.body,look.hair===7)
    group.scale.setScalar(fit.scale)
    group.position.y=fit.offset
  }
  const faceID=look?.face??id, cut=look?.hair??(id>=6?id+4:id>=4?id+1:id)
  const bald=cut===7, beard=faceID===1 && !bald
  // Match the soft skylight occlusion to both the chosen fringe and
  // its live length control. The directional light uses the actual locks.
  const heights=[232,226,202,205,211,218,224,500,242,221,215,230,215,225,225]
  const hairline={value:heights[cut]}
  function placeShade(shape?:HairShape) {
    if(cut<5||bald)return
    const bangs=shape?.bangs
    const style=bangs&&bangs>=5&&bangs!==7&&heights[bangs]?bangs:cut
    const f=clamp(shape?.fringe??0,-1,1)
    hairline.value=heights[style]-f*(f<0?21:17)
  }
  placeShade(look)
  const hair=new Coiffure(cut,look)
  const complexion=look?.skin??skin[faceID]
  const brow=hair.colors[0].clone().lerp(hair.colors[1],.34)
  const crease=col(complexion).multiply(new T.Color(.39,.19,.23))
  group.name=look?'Traveller':['Nao','Isao','Rin','Traveller'][faceID]
  // Reuse the renderer's light and shadow bindings. The colour pass
  // below replaces stock specular and diffuse lighting with drawn skin.
  const face=new T.MeshPhongMaterial({vertexColors:true,side:T.DoubleSide})
  const print={value:0}
  face.userData.print=print
  face.name='portrait'
  const eyes=new T.Vector4(), lips=new T.Vector4(), mood=new T.Vector2()
  face.customProgramCacheKey=()=> 'jima-portrait'
  face.onBeforeCompile=shader=>{
    Object.assign(shader.uniforms,{
      uPerson:{value:faceID}, uMouth:{value:lips}, uEyes:{value:eyes}, uMood:{value:mood},uPrint:print,
      uCustom:{value:look?1:0}, uHairline:hairline,
      uIris:{value:col(look?.eyes??0x57311f).multiplyScalar(1.25)},
      uBrow:{value:brow}, uCrease:{value:crease}, uHouse:shellLight,
      uDaySun:{value:lightDirection}, uHour:skyPhase,
    })
    shader.vertexShader=faceVertex+shader.vertexShader
      .replace('#include <begin_vertex>','#include <begin_vertex>\n'+deform)
    shader.fragmentShader=shader.fragmentShader
      .replace('#include <shadowmap_pars_fragment>',penumbra+features)
      .replace(/#include <lights_phong_fragment>[\s\S]*?#include <envmap_fragment>/,
        'vec3 outgoingLight=drawFeatures(diffuseColor.rgb);')
  }
  const drape=cut===0?shoulderBraid():undefined
  const build=(geometry:T.BufferGeometry,m:T.Material,name:string,first?:number,last=geometry.attributes.position.count)=>{
    const mesh=drape && first!==undefined ? drape.skin(geometry,m,first,last) : new T.Mesh(geometry,m)
    mesh.name=group.name+' · '+name
    mesh.receiveShadow=name==='details'||m===face
    mesh.castShadow=name==='crown'||m===face
    if(geometry.attributes.position.count)group.add(mesh)
    return mesh
  }
  build(sculptFace(faceID,cut,complexion,hair.colors[0],hair.colors[1]),face,'expression')
  if(faceID>=6 || faceID===4) {
    const lash=eyelashes(faceID,brow,eyes,mood,shellLight)
    build(lash.geometry,lash.ink,'lashes')
  }
  earsAndJewels(hair,faceID,look)
  const accessory=look?.accessory??[2,1,0,0,0,0,0,0][faceID]
  if(accessory===1) glasses(hair)
  if(accessory===2 && !bald) flower(hair,!!look)
  const storm=cut>=5 && !bald?stormHair(group,cut,new T.Color(look?.hairColor??0x302028),faceID,look):undefined
  if(!storm && !bald) {
    nape(hair)
    const coiffure=[copper,keeper,nightBraid,stormCut,sidePart][cut]
    coiffure(hair)
  }
  // Fit the free strands around the cheekbone and jaw. The hairline and
  // ornaments stay anchored while the tips clear a wider face in wind.
  if(cut===0 || cut===2 || cut===4) {
    const extra=faceID===1?19:faceID===5?15:faceID===3?8:0
    const xyz=hair.curls.pos
    for(let i=0;extra && i<xyz.length;i+=3) {
      const x=xyz[i],y=xyz[i+1],z=xyz[i+2]
      const cheek=smooth(71,94,abs(x))*smooth(20,43,z)*smooth(32,78,y)*(1-smooth(126,189,y))
      xyz[i]+=Math.sign(x)*extra*cheek
      xyz[i+2]+=.35*extra*cheek
    }
  }
  const beardStart=hair.crown.count
  if(beard) whiskers(hair)
  const paint=material('paint'), ink=hairInk(hair)
  const cap=hair.surface(hair.crown)
  if(beard) {
    // The moustache and beard share a draw with the roots. The beard uses
    // the same jaw falloff as the skin, with the moustache remaining fixed.
    const points=cap.getAttribute('position')
    const jaw=new Float32Array(points.count*3)
    for(let i=beardStart;i<points.count;i++) {
      if(points.getZ(i)<.074 || points.getY(i)>.061) continue
      const weight=1-smooth(.048,.097,points.getY(i))
      jaw[i*3+1]=-.008*weight
      jaw[i*3+2]=-.002*weight
    }
    cap.morphTargetsRelative=true
    cap.morphAttributes.position=[new T.BufferAttribute(jaw,3)]
  }
  const trim=millimetres(hair.details)
  const loose=hair.surface(hair.curls), p=loose.getAttribute('position')
  // Two quadrature modes carry a travelling bend, evaluated once per
  // vertex at construction. Runtime work is three weights for the groom.
  const gust=new Float32Array(p.count*3), curl=new Float32Array(p.count*3), lag=new Float32Array(p.count*3)
  for(let i=0;i<p.count;i++){
    const w=hair.flex[i], s=sin(hair.delay[i]), c=cos(hair.delay[i])
    const k=3*i
    gust[k]=-.024*w
    gust[k+1]=(.005+.004*sin(34*p.getX(i)))*w
    gust[k+2]=(.009+.006*sin(22*p.getY(i)))*w
    curl[k]=-.011*w*c
    curl[k+1]=.009*w*s
    curl[k+2]=.006*w*c
    lag[k]=.011*w*s
    lag[k+1]=.009*w*c
    lag[k+2]=-.006*w*s
  }
  loose.morphTargetsRelative=true
  loose.morphAttributes.position=[new T.BufferAttribute(gust,3)]
  const braidIndex=cap.morphAttributes.position?.length??0
  const plait=hair.plait
  if(plait) {
    braidSway(cap,cut===0,plait.crown,beardStart)
    braidSway(trim,cut===0,plait.details)
    braidSway(loose,cut===0,plait.curls)
  }
  const waveIndex=loose.morphAttributes.position.length
  loose.morphAttributes.position.push(new T.BufferAttribute(curl,3),new T.BufferAttribute(lag,3))
  const crown=build(cap,ink,'crown',plait?.crown,beardStart)
  const details=build(trim,paint,'details',plait?.details)
  const curls=build(loose,ink,'wind',plait?.curls)
  if(drape) {
    crown.add(...drape.chain)
    cap.addEventListener('dispose',()=>drape.skeleton.dispose())
  }
  let started=false, trailingYaw=0
  function tick(t:number,dt:number,gazeX:number,gazeY:number,speech:number,smile:number,wind:number,wonder=0,concern=0,torso=parent.shoulderFrame,voice?:Viseme,answer?:ListeningCue) {
    shellLight.value.set(HOME.x,HOME.y,HOME.z,HOME.angle)
    const clock=t+id*2.91
    const cycle=(clock+.66*sin(clock*.42))%4.11
    const idle=1-smooth(.016,cycle<2.68?.087:.132,abs(cycle-2.68))
    const blink=answer?mix(idle,answer.left,answer.weight):idle
    // The eyes settle about 90 ms into a glance, before the head finishes
    // turning. Keep the small idle shifts out of deliberate sideways looks.
    // A held model sheet can switch from a speaking pose to neutral
    // while simulation time stays still. Snap that pose immediately.
    const tracking=started && dt>0
    const track=tracking ? 1-exp(-dt*26) : 1
    const settle=(1-smooth(.051,.492,Math.hypot(gazeX,gazeY)))*(1-(answer?.weight??0))
    const glance=.112*sin(clock*1.5)*smooth(.34,.82,cos(clock*3.7))*settle
    const drift=.057*sin(clock*1.821)*smooth(.147,.79,cos(clock*2.17))*settle
    const aim=tracking?1-exp(-dt*15):1
    const weight=Math.max(1,clamp(wonder)+clamp(concern))
    mood.set(mix(mood.x,clamp(wonder)/weight,aim),mix(mood.y,clamp(concern)/weight,aim))
    eyes.set(mix(eyes.x,clamp(gazeX+glance,-1,1),track),mix(eyes.y,clamp(gazeY+drift,-1,1),track),
      blink,mix(eyes.w,clamp(smile)*(1-mood.y-.8*mood.x),aim))
    const syllable=clamp(.53+.51*sin(clock*23+.79*sin(clock*6))+.15*sin(clock*43))
    const word=clamp(speech)*(.1+.9*syllable)
    const part=.68*mood.x+.13*mood.y+.418*smooth(.64,.98,eyes.w)
    lips.set(voice?.open??mix(part,1,word),voice?.round??mix(.5+.5*sin(clock*8),.55,mood.x),0,
      .3*sin(clock*2.1)+speech*(.59+.36*sin(clock*4.3)))
    if(beard) crown.morphTargetInfluences![0]=lips.x
    const breeze=clamp(wind)
    storm?.tick(t,dt,breeze,parent.rotation.y+group.rotation.y,parent.rotation.x+group.rotation.x,torso)
    const phase=clock*3.69+.51*sin(clock*1.25)
    const motion=curls.morphTargetInfluences!
    motion[0]=breeze*(.43+.34*sin(clock*2.3)+.12*sin(clock*4.3))
    motion[waveIndex]=breeze*sin(phase)
    motion[waveIndex+1]=breeze*cos(phase)
    if(plait) {
      const q=parent.quaternion
      const yaw=2*(q.y+group.quaternion.y)
      const nod=2*(q.w*q.x-q.y*q.z)+group.rotation.x
      trailingYaw=mix(trailingYaw,yaw,tracking?1-exp(-dt*7):1)
      const lag=(yaw-trailingYaw)*(cut===0?-2.4:1.7)
      const swing=clamp((.12+.79*clamp(wind))*sin(clock*2.3-1.12)+lag,-1,1)
      drape?.turn(q,group.quaternion,torso)
      const bow=torso?2*(torso.w*torso.x-torso.y*torso.z):0
      const lift=cut===0?smooth(.03,.85,bow):clamp(smooth(.02,.69,nod)+.62*smooth(.22,1.,yaw))
      crown.morphTargetInfluences![braidIndex]=details.morphTargetInfluences![0]=curls.morphTargetInfluences![1]=swing
      crown.morphTargetInfluences![braidIndex+1]=details.morphTargetInfluences![1]=curls.morphTargetInfluences![2]=lift
    }
    started=true
  }
  return {group,tick,preview:(shape:HairShape)=>{placeShade(shape);storm?.preview(shape)}}
}
