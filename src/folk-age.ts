import * as T from 'three'
import {folkLook} from './folk-looks.ts'
import residents from './haven-folk.json' with {type:'json'}

// Follow the same rest-space drawing as the face painter. The ink stays on
// the cheeks when a visitor blinks, smiles or talks. One program serves all
// the older residents, with no extra geometry, samples or draw calls.
// Width of the upper sweep and depth of the chin patch. The colours come
// from the same dye as each haircut, including silver and umber tips.
export const whiskers:Partial<Record<string,[number,number]>>={
  Gen:[1,.75],Masa:[.87,0],Goro:[.98,.62],Kota:[.79,0],
  Jin:[0,1],Yohei:[0,.6],Akio:[0,.41],Tomo:[.73,0]
}
const weathering=`
{
  float years=uHavenYears;
  vec2 q=vec2(abs(resting.x),resting.y);
  float side=sign(resting.x);
  float aa=max(.68,.53*max(fwidth(q.x),fwidth(q.y)));
  float coverage=smoothstep(783.,883.,resting.z)*(1.-smoothstep(1.8,8.8,aa));
  if(coverage>0.&&q.y>272.&&q.y<694.&&reg.x<6.5){
    // The soft plane underneath the socket breaks into two tapered strokes
    // and a laugh crease. The outside corner sits higher than the inside.
    float x=(q.x-90.)/43.;
    float fold=q.y-(463.-9.*x-11.*x*x+1.4*side);
    float edge=havenMark(fold,x,.86,aa);
    float second=havenMark(fold-9.,(x-.36)*1.54,.61,aa);
    float outer=(q.x-144.)/17.;
    float ray=q.y-(429.+5.*outer+side);
    float laugh=havenMark(ray,outer,.99,aa)
      +.84*havenMark(ray-9.-4.*outer,outer+.15,.83,aa);
    float socket=spot(vec2(x,fold/12.));
    // Leave daylight between the cheek crease and the moving mouth.
    float y=(q.y-559.)/36.;
    float curve=q.x-(61.+12.*y-9.*y*y+1.7*side);
    float smile=havenMark(curve,y,1.21,aa);
    float corner=havenMark(q.x-(41.-(q.y-610.)*.29),(q.y-610.)/15.,1.,aa);
    float brow=q.y-320.+.0012*q.x*q.x;
    float temple=havenMark(brow,q.x/98.,.81,aa)+.77*havenMark(brow+13.,q.x/78.,.77,aa);
    float depth=years*coverage;
    float dark=.28*socket+.75*edge+.84*laugh+.81*smile
      +years*(.62*second+.55*corner+.44*temple);
    float light=.48*havenMark(fold-3.8,x,1.04,aa)+.38*havenMark(curve-3.6,y,1.6,aa);
    outgoingLight*=1.+depth*(light*vec3(.32,.275,.217)-min(1.,dark)*vec3(.56,.72,.68));
    if(q.y>524.&&q.x<80.&&max(uBrush.x,uBrush.y)>0.){
      float run=q.x/max(1.,(62.+3.*side)*uBrush.x);
      float bow=544.+run*(7.+run*(15.+4.*side));
      float line=q.y-bow;
      float comb=.5+.5*sin((q.y-7.*run-16.*run*run)*1.63+1.7*side+lint*2.6);
      float fleck=clamp(1.-(aa-.7)*.48,0.,1.);
      float thickness=17.*uBrush.x*(1.-run*run*run)*(.69+.31*smoothstep(.0,.22,run));
      float hairs=thickness-abs(line)+fleck*(2.*comb-1.)*1.6;
      float upper=(1.-smoothstep(.78,1.,run))*smoothstep(-aa,aa+1.,hairs)*smoothstep(.03,.18,uBrush.x);
      float lower=(q.y-622.+5.*cos(q.x*.087))*.023;
      float chin=q.x/max(1.,73.*uBrush.y);
      float tuft=smoothstep(-.08,.16,lower-.20*chin*chin+.16*tea)*(1.-smoothstep(.53,1.11,chin+.074*tea));
      float bristle=.5+.5*sin(q.x*(1.+.39*lower)+.06*q.y+2.*lint+2.*tea);
      float tail=tuft*smoothstep(.17,.45,uBrush.y);
      float shade=clamp(dot(n,l)*.65+.48,.29,1.);
      float lineLight=1.-smoothstep(.03,.88,abs(line)/max(1.,thickness));
      vec3 tint=uPigment*(.33+.69*shade)*(.64+.24*lineLight+.43*fleck*mix(comb,bristle,tail));
      outgoingLight=mix(outgoingLight,tint,coverage*max(.95*upper,.87*tail));
    }
  }
}
`
const stroke=`
uniform float uHavenYears;
uniform vec2 uBrush;
uniform vec3 uPigment;
float havenMark(float d,float u,float stroke,float aa){
  float t=max(0.,1.-u*u);
  float w=stroke*t;
  return (1.-smoothstep(w-aa,w+aa,abs(d)))*min(1.,2.*w/aa);
}
`

export function ageDetail(root:T.Object3D,i:number){
  const age=residents[i]?.age
  if(!(age>38))return
  const face=root.getObjectByName('Estuary · facial loops')
  if(!(face instanceof T.Mesh)||!(face.material instanceof T.MeshPhongMaterial))return
  const ink=face.material
  if(ink.userData.havenYears)return
  const years=ink.userData.havenYears={value:Math.min(1,(age-38)/34)}
  const style=whiskers[residents[i].name]
  const brush=new T.Vector2(...(style??[0,0])),pigment=new T.Color(folkLook(i).hairColor)
  const paint=ink.onBeforeCompile.bind(ink)
  const key=ink.customProgramCacheKey()+'-haven'
  ink.customProgramCacheKey=()=>key
  ink.onBeforeCompile=(shader,renderer)=>{
    paint(shader,renderer)
    shader.uniforms.uHavenYears=years
    shader.uniforms.uBrush={value:brush}
    shader.uniforms.uPigment={value:pigment}
    const contour='float contour=abs(dot(n,v));'
    shader.fragmentShader=stroke+shader.fragmentShader.replace(contour,weathering+contour)
  }
  ink.needsUpdate=true
}
