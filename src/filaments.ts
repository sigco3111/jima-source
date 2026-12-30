import {Surface,type XYZ,lerp3,curve,unit,offset,diff,cross3,pad} from './surface.ts'
import {faceZ} from './skull.ts'
import {orb,aperture} from './socket.ts'
import {clamp,mix,random,smooth,TAU} from './math.ts'
const {min,max,cos,sin,abs,hypot,PI,pow,sqrt}=Math
type Point=(t:number)=>XYZ
/** Continuous, tapered fibre. Width is measured in the frontal plane,
 * depth follows a local second axis, so these hold up in profile. */
export function fibre(s:Surface,path:Point,width:(t:number)=>number,dye:(t:number)=>XYZ,count:number,cross:number,flatten=1,id=0,side=1){
  let last:number[]=[]
  for(let i=0;i<=count;i++){
    const u=i/count
    const p=path(u), c=dye(u),r=max(.013,width(u))
    const tangent=unit(diff(path(min(1,u+.003)),path(max(0,u-.003))))
    const lateral=unit(cross3(tangent,[0,0,1]))
    const out=unit(cross3(lateral,tangent))
    const row:number[]=[]
    for(let j=0;j<cross;j++){
      const a=TAU*j/cross
      row.push(s.point(offset(offset(p,lateral,r*cos(a)),out,r*flatten*sin(a)),c,[id,u,side]))
    }
    if(last.length)s.band(last,row,true)
    last=row
  }
}
const bowLine=[
  [30,394,394.3],[34,385.1,392.9],[40,377.2,389.24],[52,370.6,384.4],
  [67,364.1,379.7],[86,359.9,373.1],[106,358.8,369.4],[122,361.2,369.1],
  [135,365.9,371.1],[148,374.1,375.7],[152,377.6,377.8]
]
// Lower and straighter through the inner third, with the peak past
// the centre of the iris. Independent strand roots keep the brow
// expressive without stretching the skin above the lid.
const sable=[
  [30,381,381.7],[34,375,386],[40,371.9,388.7],[52,370.7,388.2],
  [67,368,384],[86,364.1,379.1],[106,361.4,374.4],[122,362.1,371.4],
  [135,365.9,372.3],[148,374.1,376.3],[152,377.6,377.9]
]
function eyebrow(s:Surface,side:number,pilot:boolean){
  const arch=pilot?sable:bowLine
  const roll=random(side===1?321:543)
  const point=(x:number,v:number,raise:number):XYZ=>{
    const y=mix(curve(arch,x,1),curve(arch,x,2),v)
    return [side*x,y,faceZ(x,y)+raise]
  }
  const low:XYZ=[65,38,26],deep:XYZ=[45,27,23],high:XYZ=[109,66,45]
  fibre(s,u=>point(31+120*u,.512,.417),u=>{
    const x=31+120*u
    return .445*smooth(32.5,48,x)*(curve(arch,x,2)-curve(arch,x))
  },t=>lerp3(low,deep,sin(PI*t)),60,10,.19,3,side)
  for(let i=0;i<132;i++){
    const base=30.1+109*pow(roll(),1.29)
    const length=(8+15*smooth(31,99,base))*(.71+.56*roll())
    const thick=.21+roll()*.311
    const start=roll()*.92+.057
    const tilt=roll()*.14+.614*(1-smooth(32,68,base))
    const z=roll()*1.16+1.72
    const band=lerp3(deep,high,roll()*(pilot?.66:.861))
    fibre(s,t=>point(min(152,base+t*length),mix(start,clamp(start-tilt,.022,.921),t)
      -.114*sin(t*PI),z+.39*sin(PI*t)),t=>thick*pow(abs(sin(t*PI)),.687),t=>band,7,4,.71,3,side)
  }
}
function inkLids(s:Surface,side:number,pilot:boolean){
  const roll=random(side===1?123:5012)
  const root:XYZ=[36,19,20],smoke:XYZ=[54,30,22],tip:XYZ=[76,45,33]
  const rim=(angle:number,top:boolean,dy:number,dz:number):XYZ=>{
    const [x,h,l]=aperture(-cos(PI*angle))
    const y=top?h:l
    return [x*side,y+dy,orb(x,y)+dz]
  }
  fibre(s,u=>rim(u,true,-2.49*sin(u*PI*.83),5.086),
    u=>((.22+(pilot?3.14:3.974)*smooth(.04,.566,u)))*(1-.16*smooth(.758,.977,u)),
    u=>lerp3(smoke,root,smooth(.15,.69,u)),68,12,.71,1,side)
  fibre(s,u=>rim(u,false,.34,2.91),u=>.22+1.06*u*u,
    u=>lerp3([158,88,63],smoke,smooth(.25,.971,u)),58,7,.94,2,side)
  // A solid taper continues the upper rim past the outer corner.
  fibre(s,t=>{
    const [x,y,z]=rim(.845,true,-1.52,5.4)
    if(pilot)return [x+10.3*t*side,y+7.25*t-2.1*t*t,z-9.1*t]
    return [x+19.24*t*side,y+12.7*t-10.1*t*t,z-14.4*t+.782*sin(t*PI)]
  },u=>(pilot?3.11:4.42)*pow(1-u,.949),t=>lerp3(root,smoke,t),18,10,.57,1,side)
  for(let j=0;j<2;j++){
    const n=j?26:31
    for(let i=0;i<n;i++){
      const u=.202+.776*(i+.92*roll())/n
      const r=roll()
      const [x,y,z]=rim(u,!j,j?.286:-1.82,j?2.7:5.67)
      const lean=mix(4,15,smooth(.32,.914,u))*(.55+.53*roll())
      const fly=(j?-.23:.659)*(.31+.69*sqrt(sin(PI*u)))*(7+9.2*roll())
      const sun=lerp3(root,j?tip:smoke,.37+roll()*.619)
      const length=(pilot?j?1.9:4.1:j?3:9.45)*(1+roll()*.58)
      fibre(s,t=>[x+side*t*(lean*(pilot?.399:j?.57:1)+2*t),y-fly*(pilot?.38:1)*pow(t,1.86)+(j?2.1:2.5)*t,
        z+t*length-2*t*t],t=>(pilot?j?.14:.52:j?.31:.82)*(.54+r)*pow(1.-t,.77),t=>lerp3(sun,tip,t*.73),10,5,.95,j?2:1,side)
    }
  }
}
export function filaments(pilot=false){
  const s=new Surface()
  for(const side of [-1,1]){
    eyebrow(s,side,pilot)
    inkLids(s,side,pilot)
  }
  return s
}
