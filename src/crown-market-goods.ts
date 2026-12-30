import {Draw,V,col,tint,lance,type Point} from './shape.ts'
import {line,arc,up,face} from './settlement-craft.ts'
import {box,lathe,copper,ivory,gold,sea,lagoon,plum,flower} from './luma-draw.ts'
import {TAU} from './math.ts'

const {cos,sin,PI}=Math
export const peel=0xef5532,saffron=0xf89629,grass=0x78ad38,lemon=0xebe75a
const willow=0xda8737,wheat=0xffcb76

// Rattan runs against the grain of the darker vertical ribs.
export function hamper(d:Draw,fine:Draw,x:number,y:number,z:number,r:number,h:number){
  const side=(v:number)=>r*(.759+.265*v+.048*sin(PI*v))
  lathe(d,x,y,z,[[.655*r,0],[.779*r,.065*h],[.94*r,.446*h],[1.019*r,h],[r*.919,h],[r*.861,.611*h],[0,.57*h]],
    (u,v)=>tint(willow,.61+.41*v+.12*cos(12*TAU*u)),14)
  for(const j of [0,1])d.ring([x,y+h*(.065+.93*j),z],up,side(j),.056*r,wheat,14,4)
  for(let i=0;i<12;i++){
    const a=i*TAU/12
    line(fine,arc(3,v=>V(x+side(v)*sin(a),y+h*v,z+side(v)*cos(a))),.027*r,0xa84d2a)
  }
  for(let i=0;i<4;i++){
    const v=.164+.214*i
    line(fine,arc(16,u=>V(x+(side(v)+.013*r)*sin(u*TAU),y+(v+.017*cos(8*TAU*u))*h,
      z+(side(v)+.013*r)*cos(u*TAU))),.024*r,i===1?sea:wheat)
  }
}

// Same six lobes, honey freckles and bright leafy sepals as the orchard crop.
export function fruit(d:Draw,x:number,y:number,z:number,r:number,hero=false){
  d.egg([x,y,z],[r,r*1.064,r],(u,v)=>col(0xb6202c).lerp(col(0xff6328),.93*v)
    .lerp(col(0xffc63a),Math.max(0,1.91*v-.916)),hero?18:8,hero?10:5,undefined,(q,u,v)=>{
    const k=.95+.064*cos(6*TAU*u)+.028*sin(PI*v)
    q.x*=k;q.z*=k;q.y-=r*.197*(v**11)
  })
  const n=hero?7:3
  for(let i=0;i<n;i++){
    const a=i*TAU/n
    lance(d,[x,y+.797*r,z],[x+.737*r*cos(a),y+1.123*r,z+.697*r*sin(a)],.148*r,[0,.116*r,0],up,0x457632,lemon,hero?4:2)
  }
  if(hero)for(let i=0;i<11;i++){
    const a=(i-5)*.287,v=i*2.16,e=.457+.232*cos(v),b=r*(.964+.062*cos(a*6))*cos(e)
    d.egg([x+sin(a)*b,y+1.06*r*sin(e),z+b*cos(a)],[r*.038,r*.064,r*.041],gold,5,3)
  }
}

// Two reed heads tip the left pan during the exchange.
export function ear(d:Draw,p:Point,lean:number,h:number){
  const q=Array.isArray(p)?V(...p):p
  const stalk=(t:number)=>q.clone().add(V(lean*t,h*t,0))
  line(d,[q,stalk(1)],h*.032,gold,4)
  for(const s of [-1,1])for(let i=0;i<3;i++){
    const k=.327+i*.198
    lance(d,stalk(k),stalk(k+.344).add(V(h*s*(.204-.027*i),0,0)),.104*h,[s*h*.049,0,0],face,saffron,lemon,3)
  }
  lance(d,stalk(.739),stalk(1.185),.118*h,[0,0,.024],face,peel,wheat,3)
}

export function goods(d:Draw,fine:Draw){
  // A split crate of fruit. Leaves follow the diagonals of the slats.
  const x=-.976
  for(const s of [-1,1]){
    box(d,x+s*.269,1.06,.032,.042,.224,.802,copper)
    for(const k of [-1,1])box(d,x,1.068+.058*k,.032+s*.374,.54,.072,.046,k>0?gold:copper)
  }
  for(let i=0;i<3;i++)for(let j=0;j<2;j++){
    fruit(d,x+.23*(j-.5),1.184,.259-.221*i,.124)
  }
  fruit(d,x,1.352,.139,.119)
  fruit(d,x,1.371,-.081,.132)
  for(let i=0;i<3;i++){
    const z=.008-.122*i,b=V(x-.109,1.17,z)
    lance(fine,b,b.clone().add(V(-.271,.372-.081*i,.119*i)),.073,[.021,.104,0],face,0x35844b,grass,4)
  }
  // A spray of orchard blossoms still clings to the shoulders of the
  // stacked fruit. The branch curls over the corner of the crate.
  const vine=arc(12,t=>V(-1.199-.21*sin(PI*t),1.48-.694*t,-.054+.716*t+.29*sin(t*PI)))
  line(fine,vine,.017,0x40673c)
  for(let j=0;j<11;j++){
    const p=vine[j],s=j%2===0?1:-1
    const tip=p.clone().add(V(.185*s,.157*cos(j*.93),.065))
    lance(fine,p,tip,.069,[0,.063,.046],face,0x248555,grass,3)
    if(j%3===1)flower(fine,p.x,p.y,p.z+.061,.096,ivory,5)
  }
  // Bundles for the weavers. Paper bands repeat the awning's colours.
  const q=.969
  hamper(d,fine,q,.969,.032,.253,.279)
  for(let i=0;i<5;i++){
    const a=i*TAU/5,k=.161*cos(a)
    const low=V(q+.086*sin(a),1.189,k*.647),top=V(q+.186*sin(a),1.471+.066*cos(2*a),k*1.174)
    line(d,[low,top],.062,i%2?copper:wheat,6)
    line(fine,[low.clone().lerp(top,.469),low.clone().lerp(top,.633)],.071,i%2?lagoon:peel,6)
    ear(fine,top,.057*sin(a),.192)
  }
  // Two panniers at the axle. One with a spill of fruit, the other
  // carrying rolled runners with contrasting selvedges.
  for(const s of [-1,1]){
    const u=s*1.807
    const h=s===1?.571:.394
    hamper(d,fine,u,0,.057,.344,h)
    for(let i=0;i<5;i++){
      const a=i*TAU/5,p=V(u+.208*cos(a),h+.041,.057+.21*sin(a))
      if(s<0){fruit(d,p.x,p.y,p.z,.135);continue}
      p.y-=.115
      const r=.087,kind=[0x356b7c,peel,0x5a4882,lagoon,0xc43b4b][i]
      const b=.435+.113*cos(2*a)
      lathe(d,p.x,p.y,p.z,[[r,0],[r,b],[r*.773,b],[r*.737,b-.052],[0,b-.074]],kind,8)
      for(const q of [.048,.12])fine.ring([p.x,p.y+b-q,p.z],up,r,.012,ivory,8,4)
    }
    if(s<0)fruit(d,u,h+.187,.057,.166)
    else{
      lathe(d,u,h-.06,.057,[[.119,0],[.119,.69],[.094,.69],[.086,.644],[0,.618]],plum,8)
      for(const y of [.485,.563])fine.ring([u,h+y,.057],up,.121,.013,gold,8,4)
    }
  }
}
