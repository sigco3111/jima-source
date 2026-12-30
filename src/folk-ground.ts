import {clamp,mix,noise,smooth,softMax} from './math.ts'
import {folkSites,folkStreet,folkWalks} from './folk-sites.ts'

// The outer face of the existing basalt ridge falls in three shoulders
// towards the north sea. All coordinates are world metres, never Haven's
// local grid. Leave the rock gate, Sunfold and the eastern cliff intact.
export function onNorthBank(x:number,z:number){
  return x>13&&x<73&&z< -21.18&&z> -61
}
function mask(x:number,z:number){
  const orchard=smooth(37.3,39.5,x)*smooth(52.5,50.51,x)
  // The eastern cottage sits close behind the last row of citrus.
  // Follow its corner around the beds, leaving a slope for the roots.
  const toe=21.18+(5.46-.82*smooth(47.5,49.68,x))*orchard
  return smooth(13,16.65,x)*smooth(72.96,69.41,x)*smooth(-toe,-toe-3.72,z)*smooth(-61,-57,z)
}
function profile(x:number,z:number){
  const west=17-Math.sqrt(((x-26.6)*.91)**2+(z+29.55)**2)
  const crown=21.1-Math.sqrt(((x-43.61)*.78)**2+(z+33.19)**2)
  const east=13.54-Math.sqrt(((x-59.6)*1.04)**2+((z+36.54)*.83)**2)
  return softMax(softMax(west,crown,5.22),east,4.81)
    +.73*noise(.242*x,.29*z)+.288*noise(.53*x,.66*z)+.1*noise(1.48*x,1.33*z)
}
export function folkCoast(x:number,z:number,original:number){
  return mix(original,softMax(original,profile(x,z),1.9),mask(x,z))
}

const aprons=folkSites.map(({x,z,angle,y},i)=>({
  x,z,c:Math.cos(angle),s:Math.sin(angle),y:y-.03,small:i>=4
}))
type Point=[number,number]
function segments(points:Point[]){
  return points.slice(1).map(([p,q],i)=>{
    const [x,z]=points[i],u=p-x,v=q-z
    return {x,z,u,v,k:1/(u*u+v*v)}
  })
}
const lane=segments(folkStreet)
const thresholds=folkWalks.flatMap(segments)
function distance2(x:number,z:number,lines:typeof lane){
  let best=1000
  for(const l of lines){
    const a=x-l.x,b=z-l.z
    const t=clamp((a*l.u+b*l.v)*l.k)
    best=Math.min(best,(a-l.u*t)**2+(b-l.v*t)**2)
  }
  return best
}
export function folkPath(x:number,z:number,original:number){
  if(x<14||x>71||z> -19||z< -53)return original
  // Keep the underside of porches, first risers and the paths people take
  // around them free of grass. Retain a narrow verge by the back windows.
  let border=original
  for(const p of aprons){
    const a=x-p.x,b=z-p.z
    if(Math.abs(a)>9.6||Math.abs(b)>9.6)continue
    const u=Math.abs(a*p.c-b*p.s),v=a*p.s+b*p.c
    const width=p.small?3.3:5.1,rise=p.small?3.85:4.65
    border=Math.min(border,Math.max(u-width,-v-rise,v-rise-.47)+.086)
  }
  return Math.min(border,Math.sqrt(distance2(x,z,lane))-.53,
    Math.sqrt(distance2(x,z,thresholds))-.21)
}
export function folkGrade(x:number,z:number,original:number){
  const coverage=mask(x,z)
  if(!coverage)return original
  const edge=profile(x,z)
  if(edge< -4)return original
  const bank=.47*smooth(-.41,2.41,edge)+Math.min(0,edge-.12)*.267
  const street=distance2(x,z,lane)
  const level=mix(aprons[0].y,aprons[2].y,smooth(39.38,40.28,x))
  const rise=smooth(-24,-33,z)
  const inland=mix(level,mix(3.84,aprons[2].y,rise),smooth(57.25,67.82,x))
  const fold=.35*noise(.193*x,.25*z)+.116*noise(.64*x,.62*z)+.022*noise(1.42*x,1.45*z)
  const hill=mix(bank,inland+fold*smooth(.69,7.4,street),smooth(.32,4.58,edge))
  let y=mix(original,Math.max(original,hill),coverage*smooth(-4,-.5,edge))
  // Cut an even grade through the saddle, with an easing run at each end.
  // Its centreline skirts the roots of the sea almond on the sheltered side.
  const saddle=smooth(69.32,68.39,x)*smooth(-21.25,-23.57,z)
  y=mix(y,inland,saddle*smooth(6.36,1.43,street))
  // A single sampler supports feet, the grass line and the rendered
  // foundations. Flat lips extend one terrain cell past each outer post.
  let blend=0
  for(const p of aprons){
    const a=x-p.x,b=z-p.z
    if(Math.abs(a)>10.6||Math.abs(b)>10.6)continue
    const u=Math.abs(a*p.c-b*p.s),v=a*p.s+b*p.c
    const margin=p.small
      ?Math.min(Math.max(u-3.3,Math.abs(v)-3.85),Math.max(u-.92,Math.abs(v)-5.3))
      :Math.max(u-5.1,-v-4.65,v-6.4)
    if(margin<=.26)return mix(y,p.y,smooth(0,.124,coverage))
    blend=Math.max(blend,smooth(2.48,.26,margin))
  }
  return mix(y,level,blend*smooth(0,.124,coverage))
}
