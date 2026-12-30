import {Draw,V,col,tint} from './shape.ts'
import {TAU,mix,smooth} from './math.ts'
import {profile,turn} from './latchback-forms.ts'
import {portrait} from './latchback-portrait.ts'
import type {BearRig} from './latchback-rig.ts'

const {sin,cos,abs,sqrt,max,hypot,atan2,PI}=Math
const waist=1.75,rim=.70
const torso=profile([[.679,.001,0,0],[.747,.298,0,0],[.946,.694,0,0],
  [1.16,.834,0,0],[1.45,.889,0,0],[1.71,.867,0,0],[2.12,.788,0,0],
  [2.47,.737,0,0],[2.68,.668,0,0],[2.86,.55,0,0],[3.15,.403,0,0],[3.236,.001,0,0]])
// Project out from the circular belly aperture to the side silhouette.
// The front stops on the cabinet lip. There is no skin across the opening.
function edge(a:number){
  const x=abs(sin(a)),y=cos(a)
  let lo=rim,hi=1.65
  for(let i=0;i<16;i++){
    const k=(lo+hi)/2
    if(waist+k*y>.679&&waist+k*y<3.236&&torso.byHeight(waist+k*y)(1)>k*x)lo=k
    else hi=k
  }
  return (lo+hi)/2
}
function trunk(){
  const d=new Draw(),n=88
  const outline=Array.from({length:n+1},(_,i)=>edge(TAU*(i/n-.5)))
  turn(d,n,32,(v,a)=>{
    const r=outline[Math.round((.5+a/TAU)*n)],t=PI*v
    const reach=v<.5?mix(rim,r,sin(t)):r*sin(t)
    return V(reach*sin(a),waist+reach*cos(a),-.06+(v<.5?.62:.69)*cos(t))
  },(u,v,p)=>{
    const neck=smooth(2.55,2.82,p.y)
    const light=smooth(.08,.55,p.z)*smooth(1.045,1.18,p.y)*smooth(.73,.38,abs(p.x))
    const shade=smooth(.486,.786,abs(p.x))*smooth(1.48,2.54,p.y)
    return col(0x9c512f).lerp(col(0xf8bd79),light).lerp(col(0x632f21),neck)
      .multiplyScalar(.98-.54*shade-.43*smooth(1.52,.76,p.y))
  },p=>[2+p.y,p.x+.45*p.z+.058*sin(4*p.y+2*p.x)])
  const tail=profile([[1.025,.001,-.77,-.77],[1.073,.111,-.62,-.885],[1.174,.154,-.585,-.928],
    [1.273,.124,-.621,-.891],[1.322,.002,-.745,-.746]])
  turn(d,24,12,tail.at,(u,v)=>tint(0xb15e33,.55+.55*v),(p,a)=>[p.y-1.17,a*.142-.24])
  return d
}
function belt(){
  const d=new Draw()
  // A double-turned sash, scribed to the actual section of the belly.
  const line=(a:number,v:number,lift:number)=>{
    const c=cos(a),s=sin(a),y=1.24-.322*max(0,c)**3-.014*max(0,-c)+.138*(v-.5)+.031*s
    const r=torso.byHeight(y)(1),x=r*s,at=hypot(x,y-waist),radius=edge(atan2(x,y-waist))
    const t=c>0?(at-rim)/(radius-rim):at/radius
    const z=-.06+(c>0?.62:-.69)*sqrt(max(0,1-t*t))
    return V(x+lift*s,y,z+lift*c)
  }
  const bands=[[-.007,-.018],[0,.032],[.105,.042],[.39,.05],[.55,.039],[.84,.048],[.98,.041],[1,.025],[1,-.012]]
  const rows=bands.map(([v,h])=>Array.from({length:73},(_,i)=>line(TAU*(i/72-.5),v,h)))
  d.sheet(72,bands.length-1,(u,v)=>rows[Math.round(v*(bands.length-1))][Math.round(u*72)],
    (u,v)=>tint(0xd88032,.43+.67*sin(PI*v)**.42+.1*sin(3*TAU*v)),(u,v)=>[1.25+u*5,v*.172+.011*sin(9*TAU*u)])
  return d
}
function mantle(){
  const cloth=new Draw(),gold=new Draw(),pipe=new Draw()
  // Hood folds leave a broad opening at the throat. The hem runs from
  // the spiral to each shoulder and dips lower behind the bear.
  const fold=(a:number,v:number,h=0)=>{
    const c=cos(a),s=sin(a),front=max(0,c),back=max(0,-c)
    const drape=1-front**9
    const low=2.533+.287*drape-.446*back**1.63+.023*s-.146*s*s
    const high=2.867+.221*drape+.045*back-.018*s
    const lift=.028*sin(5.4*PI*v+1.3*s)*sin(PI*v)+.049*sin(PI*v)+h
    const width=mix(.813-.024*back,.492,v)+lift
    const z=mix(.632+.021*front,.48,v)+lift
    return V(width*s,mix(low,high,v)+.029*sin(a*5+v*3)*sin(v*PI),-(.139-.073*v)*back+c*z)
  }
  cloth.sheet(72,18,(u,v)=>fold(TAU*u,v),(u,v)=>{
    const c=cos(TAU*u)
    const color=col(0xdb7622).lerp(col(0xffb34c),smooth(.5,1,c))
    return color.multiplyScalar(.86+.18*sin(PI*v*5.4+1.3*sin(TAU*u))-.33*smooth(.16,0,v))
  })
  for(const v of [0,1]){
    const line=Array.from({length:73},(_,i)=>fold(TAU*i/72,v))
    cloth.stroke(line,v?.024:.018,v?0xd77b28:0x753817,6,72)
    cloth.sheet(72,1,(u,k)=>fold(TAU*u,v,-.309*k),0x8c4019)
  }
  const bib=(a:number,v:number,h=0)=>fold(a,(1-abs(a)*1.71)*v*.826,h+.024)
  pipe.sheet(24,6,(u,v)=>bib((u-.5)*1.126,v),(u,v)=>tint(0xffc171,.7+.26*v),(u,v)=>[2+u*.806,v*.238])
  const line=Array.from({length:25},(_,i)=>bib((i/24-.5)*1.126,0))
  gold.stroke(line,.016,0xe49429,6,24)
  cloth.stroke([[0,2.562,.691],[0,2.686,.69],[0,2.808,.635]],.014,0x743813)
  for(const [y,z] of [[2.78,.641],[2.706,.682]]){
    cloth.egg([0,y,z-.007],[.039,.047,.035],0x663217,12,7)
    gold.egg([0,y,z],[.034,.044,.033],0xde8724,12,7)
  }
  cloth.stroke([[.262,2.887,.505],[.297,2.813,.586],[.326,2.709,.623],[.335,2.68,.601]],.026,0x854219)
  gold.stroke([[.263,2.879,.533],[.294,2.809,.607],[.315,2.776,.616]],.021,0xe5942e,9,7)
  gold.egg([.297,2.806,.612],[.04,.032,.023],0xf5a637)
  // Turned gold pendant with a chased double spiral.
  cloth.egg([0,2.55,.609],[.12,.12,.081],0x643116,24,10)
  gold.egg([0,2.55,.666],[.11,.11,.057],0xc77722,24,10)
  gold.ring([0,2.55,.677],[0,0,1],.099,.012,0xffb13b,36,7)
  gold.stroke(Array.from({length:49},(_,i)=>{
    const t=i/48,a=TAU*2.49*t,r=.003+.081*t
    return V(sin(a)*r,2.55+cos(a)*r,.724-.019*t*t)
  }),.009,0xffbd46,6,48)
  return {cloth,gold,pipe}
}
export function coat(rig:BearRig){
  const pivot=rig.joint(rig.root,'Withers',[0,1.75,0])
  const body=rig.joint(pivot,'Barrel',[0,-1.75,0])
  rig.trace(body,trunk())
  rig.trace(body,belt())
  const {cloth,gold,pipe}=mantle()
  rig.trace(body,cloth,false);rig.trace(body,gold,'gold');rig.trace(body,pipe)
  return {body,pivot,...portrait(rig,body)}
}
