import type {Craft} from './nest.ts'
import {TAU} from './math.ts'

type Basket=Pick<Craft,'surface'|'seed'|'cord'>
type Point=[number,number,number]
const {sin,cos,PI,round}=Math
const cream=0xffe4a1,honey=0xffbc51,willow=0xd47a36,bark=0x71332a

// The orchard's six-lobed fruit. Lean the shoulders and the crown
// together, so each plum settles into the space between its neighbours.
function sunplum(b:Basket,x:number,y:number,z:number,r:number,lean:number,phase:number,ripe:boolean){
  const c=cos(lean),s=sin(lean)
  const point=(dx:number,h:number,dz:number):Point=>[x+r*(c*dx+s*h),y+r*(c*h-s*dx),z+r*dz]
  const shape=(a:number,t:number,d=0)=>{
    const lobe=cos(6*a+phase),w=sin(PI*t)*(.963+.049*lobe+.029*t)+d
    return point(w*sin(a),-1.04*cos(PI*t)-(.212+.04*lobe)*t**13,w*cos(a))
  }
  const skin=ripe?[0x742342,0xaa2440,0xe03934,0xff5931,0xffae32,0xba3b25]:
    [0x983135,0xd84d23,0xff8225,0xffb525,0xffdc4c,0xc76923]
  b.surface(18,9,(u,v)=>{
    const stripe=.055*sin(TAU*6*u+phase)*sin(v*PI)
    return skin[round(5*(v+stripe))]
  },(u,v)=>shape(u*TAU,v),(u,v)=>{
    const a=u*TAU
    const light=Math.max(0,cos(a+1.86+.23*cos(phase)))**11
    return .4+.584*v+.081*cos(a*6+phase)+.09*cos(a+1.3)+.87*light*sin(v*PI)**3
  },true)
  // Gold speckles run in short, uneven groups across the blush.
  for(let j=0;j<5;j++){
    const a=-2.37+.367*j+.166*sin(phase),t=.583+.074*cos(j*2.41+phase)
    const [ax,ay,az]=shape(a,t,-.024)
    const q=r*(j%3===0?.065:.042)
    b.seed(ax,ay,az,q,q*1.17,q,j%3===0?cream:honey,5)
  }
  b.cord([point(0,.787,0),point(.041,1.021,0),point(.113,1.197,.039)],r*.063,bark,.44,4,5)
  for(let i=0;i<5;i++){
    const a=phase+i*TAU/5,len=i===0?1.08:.54+.18*cos(i*2.43+phase)
    b.surface(i===0?4:2,i===0?5:3,(u,v)=>u===.5?0xb4da47:v>.57?0x8fc035:0x27733d,(u,v)=>{
      const e=sin(v*PI),w=(2*u-1)*(.013+.22*e)
      const reach=len*v+.046*e
      return point(reach*sin(a)+w*cos(a),.841+v*(i===0?.361:.151)+.149*e-.36*Math.abs(w),
        reach*cos(a)-w*sin(a))
    },(u,v)=>.62+.33*v+.164*sin(PI*u),false,i!==0)
  }
}

// Each transverse reed alternates in front of and behind its neighbour.
// The last rows turn back into the basket, beneath the serving cloth.
function willowBasket(b:Basket,x:number,y:number,z:number){
  const rim=[
    [.163,1,0x892d2b],[.169,1.038,0xb7462c],[.18,1.041,0xe36232],
    [.184,1.054,honey],[.196,1.054,willow],[.201,1.024,cream],
    [.197,.963,honey],[.18,.94,willow],[.029,.744,bark],[.028,0,bark]
  ]
  const n=14+rim.length
  b.surface(48,n,(_,v)=>{
    const k=round(v*n)
    return k>14?rim[k-15][2]:k%2===0?0x91442a:k%4===3?0xf6b24d:0xfece71
  },(u,v)=>{
    const a=TAU*u,k=round(v*n)
    const t=k/14,over=sin(a*6)*sin(PI*k*.5)
    const [h,r]=k>14?rim[k-15]:[t*.158,.729+.279*sin(t*1.502)+.019*over-.012*cos(PI*k)]
    return [x+.28*r*sin(a),y+h,z+.33*r*cos(a)]
  },(u,v)=>{
    const k=round(n*v)
    return k>14?.82+.14*cos(18*TAU*u):.68+.438*v+.173*sin(6*TAU*u)*sin(PI*k*.5)
  },true,false,9)
  for(let j=0;j<12;j++){
    b.surface(2,14,u=>u===.5?honey:willow,(u,t)=>{
      const a=TAU*j/12+(u-.5)*.066
      const r=.735+.28*sin(t*1.502)+.029*sin((7*t+j)*PI)+.009*sin(u*PI)
      return [x+.28*r*sin(a),y+.004+.163*t,z+.33*r*cos(a)]
    },(_,v)=>.54+.4*v,false,true)
  }
}

// A corner of a folded cloth rides over the rolled lip. The double
// gold selvedge echoes the fringe of the scarf across the aisle.
function servingCloth(b:Basket,x:number,y:number,z:number){
  const fold=[
    [.62,.053],[.875,.127],[.93,.184],[.958,.205],[1.012,.212],[1.066,.204],
    [1.081,.179],[1.078,.143],[1.075,.129],[1.072,.125],[1.065,.113],[1.06,.108],
    [1.052,.099],[1.048,.095],[1.046,.085],[1.044,.079]
  ]
  const cloth=(u:number,v:number):Point=>{
    const [radius,h]=fold[round(v*15)],a=-2.432+.846*u+.047*v
    const crease=sin(u*PI*5+.56*v)
    const r=radius+.013*crease+.025*v*v
    const tucked=.004*crease+.044*v**3*(Math.abs(2*u-1)-.42)+.021*v*v*u
    return [x+.28*r*sin(a),y+h+tucked,z+.33*r*cos(a)]
  }
  b.surface(24,15,(u,v)=>{
    const i=round(v*15),j=round(u*24)
    if(i===9||i===12||j===1||j===23)return honey
    if(i===10||i===11)return j%4===2?cream:0xa83631
    return j%3===1?0x299084:0x126672
  },cloth,(u,v)=>.86+.15*sin(u*PI*5+.56*v)+.18*sin(v*PI))
  for(const row of [9,12]){
    b.cord(Array.from({length:25},(_,j)=>cloth(j/24,row/15)),.0019,cream,.39,24,4)
  }
}

export function cabinHarvest(b:Basket,x:number,y:number,z:number){
  willowBasket(b,x,y,z)
  servingCloth(b,x,y,z)
  // One in the middle and six around it, then two across the shoulders.
  sunplum(b,x,y+.121,z,.088,.12,.531,true)
  for(let j=0;j<6;j++){
    const a=TAU*j/6+.054
    sunplum(b,x+.179*sin(a),y+.128+.004*cos(2*a),z+.197*cos(a),
      .091+.004*sin(j*4.26),.326*sin(a),j*2.414,j%3!==1)
  }
  for(const s of [-1,1]){
    sunplum(b,x+.032*s,y+.266+.005*s,z+.101*s,.092,-.335+.188*s,2.48+s,s>0)
  }
}
