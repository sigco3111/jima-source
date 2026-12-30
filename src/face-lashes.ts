import * as T from 'three'
import {Draw,material} from './shape.ts'
import {smooth} from './math.ts'
import {eyeStage,orbit} from './face-eye.ts'
import {portraitLight} from './face-ink.ts'
import {lightDirection,skyPhase} from './atmosphere.ts'

// A row of cupped, tapered strokes. The skin carries a fine line underneath
// to seal the lid at a distance. These strokes turn out towards the camera,
// so their tips actually cross the head silhouette in profile.
export function eyelashes(id:number,dye:T.Color,eyes:T.Vector4,mood:T.Vector2,house:{value:T.Vector4}){
  const d=new Draw(), root:number[]=[], offset:number[]=[]
  const opal=id===6, jade=id===4
  const dark=new T.Color(.018,.009,.015).lerp(dye,.24)
  const warm=dark.clone().lerp(new T.Color(.328,.123,.082),.59)
  const tint=dark.clone().lerp(new T.Color(.13,.069,.096),.19)
  // Supply a neutral mesh as well as its travelling coordinates. A
  // renderer without the live lid evaluator still has a resting fringe.
  function plot(side:number,u:number,bottom:number,t:number,dx:number,dy:number,dz:number):[number,number,number]{
    const x=jade?45.31+u*23.12:46.58+(opal?.71:0)+u*(25.72+(opal?.18:0))
    const a=1-u*u, arc=a/Math.sqrt(.042+.958*a)
    const y=jade?152.43+2.74*u+arc*(15.62+1.81*u):150.7+(opal?.88:0)+u*(opal?3.41:2.33)
      +arc*(bottom?-(14.48+(opal?1.69:0)+1.98*u):16.07+(opal?1.52:0)+2.31*u)
    const z=orbit(x,y)+(bottom?1.24:jade?2.27:2.51)*(1-smooth(jade?.53:.62,jade?1.018:1.04,Math.abs(u)))
    root.push(side,u,bottom,t)
    offset.push(dx,dy,dz)
    return [side*(x+dx),y+dy,z+dz]
  }
  // root position around the opening, spread, rise, depth and half-width
  const top=[
    [-.35,.53,4.87,4.3,.57],[-.07,1.54,6.22,5.6,.716],
    [.259,4.16,7.64,7.21,.94],[.449,4.76,5.15,6.04,1.12],
    [.614,6.06,6.58,6.96,1.52],[.753,9.77,7.26,7.59,1.86],
    [.831,12.42,8.71,7.84,2.12],[.908,11.31,6.86,7.45,2.46],
    [.969,9.95,6.68,6.77,1.87],[.995,8.13,4.26,5.14,1.07],
  ]
  const base=[
    [-.079,.11,-2.91,2.34,.32],[.129,.56,-3.68,2.43,.43],
    [.286,1.06,-4.37,3.18,.46],[.493,2.07,-4.36,3.12,.523],
    [.635,3.14,-4.23,2.83,.58],[.778,3.29,-3.01,3.21,.49],
    [.88,3.82,-2.12,3.16,.46],
  ]
  for(const side of [-1,1]) {
    d.sheet(42,4,(s,v)=>{
      const u=s*1.955-.963
      const w=smooth(-1.,.36,u)*(.76+.241*Math.cos(4.18*u))
      if(jade) {
        const f=smooth(-.912,-.46,u)*(1.-smooth(.61,1.,u))
        return plot(side,u,0,v,v*(.36+2.61*u)*f,
          .31+v*(2.29+1.44*u)*f,.21+v*(3.71+.73*u)*f)
      }
      return plot(side,u,0,v,v*(1.+3.3*u)*w,
        .24+v*(2.86+2.35*smooth(.214,.917,u))*w,.24+v*(4.33+1.54*u)*w)
    },(_u,v)=>dark.clone().lerp(tint,.53*v))
    const light=[[.732,4.7,4.51,4.06,.86],[.878,7.54,4.16,5.01,1.15],[.948,5.33,2.57,4.04,.82]]
    for(let b=0;b<=(jade?0:1);b++)for(const [u,sx,sy,z,w] of jade?light:b?base:top) {
      const length=Math.hypot(sx,sy)
      d.sheet(2,8,(v,t)=>{
        const blade=(v*2-1)*w*(1.003-t*t)*(.871+.16*Math.sin(t*4.77))*(b?.847:1)
        const weight=b?(opal?.758:.638):opal?1.036:.919
        const curve=(.912+side*.07)*(jade?.74:b?.59:u<.58?1.36:2.46)*t*(1-t)*4.
        const x=t*sx*weight-blade*sy/length
        const y=(b?-.52:1.41)+t*sy*weight+blade*sx/length-curve
        return plot(side,u,b,t,x,y,.63+z*t*(1.49-.49*t)+.31*(1-t)*Math.sin(v*Math.PI))
      },(v,t)=>(b?warm:dark).clone().lerp(tint,b?.417:.63*t*v))
    }
  }
  const geometry=d.geometry().scale(.001,.001,.001)
  geometry.setAttribute('lashAnchor',new T.Float32BufferAttribute(root,4))
  geometry.setAttribute('lashBend',new T.Float32BufferAttribute(offset,3))
  const ink=material('ink')
  ink.customProgramCacheKey=()=> 'jima-eyelashes'
  ink.onBeforeCompile=shader=>{
    Object.assign(shader.uniforms,{
      uEyes:{value:eyes}, uMood:{value:mood}, uPerson:{value:id},
      uDaySun:{value:lightDirection}, uHour:skyPhase, uHouse:house,
    })
    shader.vertexShader=fringe+shader.vertexShader
      .replace('#include <begin_vertex>','#include <begin_vertex>\n'+align)
    shader.fragmentShader=`uniform vec3 uDaySun;
`+portraitLight+shader.fragmentShader
      .replace('#include <color_fragment>','#include <color_fragment>\ndiffuseColor.rgb=finishPortrait(diffuseColor.rgb,uDaySun);')
  }
  return {geometry,ink}
}

const fringe=`
uniform vec4 uEyes;
uniform vec2 uMood;
uniform float uPerson;
attribute vec4 lashAnchor;
attribute vec3 lashBend;
varying vec3 portraitWorld;
${eyeStage}
`

const align=`
vec3 eyeVector=isOrthographic?vec3(0.,0.,1.):-normalize(modelViewMatrix[3].xyz+.133*modelViewMatrix[1].xyz);
float yaw=dot(eyeVector,normalize(modelViewMatrix[0].xyz));
float side=lashAnchor.x, u=lashAnchor.y, bottom=lashAnchor.z, t=lashAnchor.w;
vec2 a=socket(side,yaw), limit=eyeBounds(u,side);
float x=a.x+u*a.y;
float y=mix(limit.x,limit.y,bottom);
float z=eyeDepth(x,y)+eyelidLift(u,y,limit);
float blink=uEyes.z;
float s=mix(1.,.21,blink);
float lowerBlink=blink*t*(1.-bottom)*2.36;
float nearWing=smoothstep(.23,.74,side*yaw);
float farWing=smoothstep(.22,.78,-side*yaw);
float spread=1.+.58*nearWing-.38*farWing;
float dx=lashBend.x*mix(1.,s,bottom)*spread;
float dy=lashBend.y*mix(1.,s,.76+.24*bottom)-lowerBlink;
float dz=lashBend.z*(1.-.46*bottom*blink)*(1.-.46*farWing*t);
if(uPerson<5.5) {
  float wrap=smoothstep(.59,.994,u);
  dz+=.33-.86*wrap;
  dx+=nearWing*(.91+.73*wrap);
  float tucked=smoothstep(.549,.894,-side*yaw);
  dz-=tucked*(max(dz,0.)+2.74);
  dx*=1.-.92*tucked;
}
transformed=.001*vec3(side*(x+dx),y+dy,z+dz);
portraitWorld=(modelMatrix*vec4(transformed,1.)).xyz;
`
