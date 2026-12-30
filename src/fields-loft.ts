import {V,tint,col} from './shape.ts'
import {TAU} from './math.ts'
import {Field,offset,ray,oak,sap,umber,straw,ivory,sprig,jade,fern,lemon,flowers} from './fields-bed.ts'
import {citrus} from './fields-orchard.ts'
import {joinery} from './fields-joinery.ts'
import type {fieldStops} from './fields-plan.ts'
import type {Vector3} from 'three'

const {sin,cos,abs,PI}=Math
const rust=0xbf4f28,blue=0x47777b

// A crate of the same fruit that hangs under the grafts. Laths overlap
// the corner posts. Keep the basket against the side of the work bay.
function basket(f:Field,p:Vector3){
  const {wood,paint,seed:rand}=f
  for(let i=0;i<6;i++){
    const a=i*TAU/6
    wood.beam(ray(p,a,.20,0),ray(p,a,.314,.44),.045,.054,oak)
  }
  paint.sheet(24,12,(u,v)=>ray(p,u*TAU,.21+.09*v+.008*cos(u*TAU*12+v*PI*6),.423*v),
    (u,v)=>tint(0xe09a49,.75+.23*cos(u*12*TAU+v*PI*6)+.24*v))
  for(const v of [.12,.18,.87,.94])paint.ring(offset(p,0,.423*v,0),[0,1,0],.21+.09*v,.012,v>.9?straw:oak,18,3)
  const top=offset(p,0,.421,0)
  paint.ring(top,[0,1,0],.30,.018,straw,16,4)
  paint.egg(top,[.3,.034,.3],umber,9,3)
  for(let k=0;k<6;k++)citrus(f,ray(top,k*TAU/6,.19,.044+rand()*.04),k,.099)
  citrus(f,offset(top,0,.107,0),2,.132)
  f.block(p,.32)
}

// The thin edge curls as the fruit dries. Vary the rind and turn each
// strand a little on its vertical cord so the flecks catch the sun.
function citrusSlice(f:Field,p:Vector3,dye:number,phase:number){
  const n=f.small?7:9
  const turn=.789*sin(phase),spin=.62*cos(phase*3),size=.089+.008*cos(phase)
  const flesh=tint(dye,1.38),hi=flesh.clone().lerp(col(ivory),.41)
  const at=(s:number,t:number,r:number)=>{
    const a=t+spin
    const l=sin(a)*r*size
    const curl=.012*s+.005*r*sin(a*3+phase)
    return offset(p,curl*cos(turn)+l*sin(turn),cos(a)*r*size*(1+.062*sin(a*2+phase)),l*cos(turn)-curl*sin(turn))
  }
  f.paint.sheet(n*2,1,(u,v)=>at(v*2-1,u*TAU,1),(u,v)=>tint(rust,.82+.37*cos(u*TAU+spin)))
  for(const s of [-1,1]){
    const center=f.paint.add(at(s,0,0),ivory)
    for(let i=0;i<n;i++){
      const a=i*TAU/n,b=(i+1)*TAU/n
      const mid=(a+b)/2
      const k=f.paint.add(at(s,a,1),straw)
      f.paint.add(at(s,mid,1),ivory)
      f.paint.add(at(s,b,1),straw)
      f.paint.indices.push(center,k,k+1,center,k+1,k+2)
      const side=s*1.29
      f.paint.add(at(side,mid,.115),hi)
      f.paint.add(at(side,a+.031,.782),flesh)
      f.paint.add(at(side,mid,.883),tint(flesh,.69+.16*cos(phase+a)))
      f.paint.add(at(side,b-.031,.785),hi)
      f.paint.quad(k+3,k+4,k+5,k+6)
    }
  }
}

// A dark underside, thin pale rim and salt-glaze stripes keep a pair of
// jars distinct under the deep eaves at sunset.
function stoneware(f:Field,p:Vector3,size:number){
  const {paint:d}=f
  const sections=[[.126,0],[.132,.017],[.17,.054],[.19,.132],[.185,.197],[.168,.239],[.119,.28],[.113,.316],[.132,.342],[.124,.358]]
  const colors=[0x102736,0x784533,0x255061,0x2c7880,0x61b7aa,0x399093,0x215771,0x1c4349,0xdf903b,0xffefac]
  const sides=f.small?13:20
  d.sheet(sides,9,(u,v)=>{
    const [r,y]=sections[Math.round(9*v)]
    return ray(p,u*TAU,r*size,y*size)
  },(u,v)=>tint(colors[Math.round(9*v)],.88+sin(TAU*3*u+v)*.15+sin(17*TAU*u+v*2)*.091))
  const lip=offset(p,0,.355*size,0)
  d.egg(lip,[.124*size,.014*size,.124*size],0x201a2a,12,3)
  d.ring(lip,[0,1,0],.128*size,.014*size,ivory,12,3)
  for(const [h,r] of [[.072,.179],[.191,.187],[.241,.17]])d.ring(offset(p,0,h*size,0),[0,1,0],r*size,.006*size,straw,sides,3)
  // Slip-painted pairs of leaves rise above a warm double stripe.
  for(let i=0;i<9;i++){
    const a=i*TAU/9
    for(const side of [-1,1]){
      const point=(u:number,h:number)=>ray(p,a+side*u,(.194-.013*Math.abs(h-.132)/.062)*size,h*size)
      const k=d.add(point(.005,.087),straw)
      d.add(point(.206,.108),ivory)
      d.add(point(.275,.166),ivory)
      d.add(point(.079,.146),tint(straw,1.27))
      d.add(ray(p,a+side*.138,.195*size,.13*size),ivory)
      for(let j=0;j<4;j++)d.indices.push(k+j,k+(j+1)%4,k+4)
    }
  }
  // Contact occlusion beneath the foot holds the glaze to the wood.
  d.egg(offset(p,0,.002,0),[.142*size,.004,.141*size],umber,12,3)
}

function creeper(f:Field,base:Vector3,top:Vector3){
  const n=f.small?19:31
  let start=base
  for(let j=1;j<=n;j++){
    const t=j/n,a=t*14
    const p=ray(base.clone().lerp(top,t),a,.176,0)
    f.leaves.stroke([start,p],.021,0x455325,3,1,1,false)
    for(const side of [-1,1]){
      const s=a+side*1.04
      sprig(f.leaves,p,s,.22+.13*sin(a*6),.28*cos(a*4)-.083,.093,jade,j%4?fern:lemon,.11)
    }
    if(j%5===0){
      const c=ray(p,a,.19,-.09)
      f.paint.egg(c,[.095,.074,.081],j%2?ivory:0xfa6637,7,3)
      f.leaves.stroke([p,c],.018,jade,3,1,1,false)
    }
    start=p
  }
}

export function shelter(f:Field,plot:typeof fieldStops[number]){
  const {x,z,rise,width:w,depth:d}=plot
  const {wood,paint,seed:rand}=f
  const base=f.height(x,z)
  // The drying porch opens to the south, facing the last rise of Windwood.
  const at=(u:number,h:number,v:number)=>V(x+u,base+h,z+v)
  const beam=(a:Vector3,b:Vector3,r:number,c:number,h=r)=>wood.beam(a,b,r,h,c)
  joinery(f,plot)
  for(const side of [-1,1]){
    for(const end of [-1,1]){
      const u=w*side,v=d*end
      const top=at(u,rise,v)
      const floor=f.at(top.x,top.z,-.07)
      beam(floor,top,.212,oak)
      f.block(floor,.168)
      f.rock.beam(offset(floor,0,-.13,0),offset(floor,0,.27,0),.36,.34,0x9d8066)
      const foot=offset(floor,0,.27,0)
      f.rock.beam(foot,offset(foot,0,.089,0),.442,.412,0xc4ab76)
      if(side===end)creeper(f,floor,at(u,2.67,v))
      flowers(f,offset(floor,.25*side,.093,.16*end),6)
      beam(at(u,rise-.66,v),at(u,rise-.048,v-.64*end),.134,sap)
      for(const y of [rise-.23,rise-.33])paint.beam(at(u,y,v),at(u,y+.073,v),.237,.237,straw)
    }
    beam(at(w*side,rise,-d-.51),at(w*side,rise,d+.51),.236,oak,.278)
    wood.beam(at(-w-.43,rise,d*side),at(w+.43,rise,d*side),.23,.23,sap,[0,1,0],.11,-.059)
    beam(at(-w,rise,d*side),at(0,rise+1.37,d*side),.19,oak)
    beam(at(w,rise,d*side),at(0,rise+1.37,d*side),.19,oak)
    // Reed-coloured plaster catches the light through the cedar battens.
    paint.sheet(12,1,(u,v)=>at(w*(2*u-1),rise+v*1.37*(1-abs(2*u-1)),d*side),
      (u,v)=>tint(ivory,.86-.3*v))
    for(let i=-4;i<=4;i++){
      const u=w*i*.20
      beam(at(u,rise+.07,d*side),at(u,rise+1.37*(1-abs(u)/w),d*side),i===0?.187:.073,oak,.114)
    }
  }
  // Sun-dried citrus hang in twos or threes from a lath in the eaves.
  for(const side of [-1,1]){
    beam(at(w*side,2.21,-d),at(w*side,2.21,d),.09,oak)
    for(let j=0;j<8;j++){
      const v=(j-3.5)*.253
      const hang=.41+.27*abs(v)+.12*rand()
      const a=at(w*side,2.21,v),b=at(w*side,2.21-hang,v)
      paint.stroke([a,b],.011,ivory,3,1,1,false)
      paint.ring(a,[0,0,1],.064,.013,straw,7,3)
      for(let k=0;k<(hang>.59?3:2);k++){
        const p=offset(b,0,.211*k,0)
        citrusSlice(f,p,(2*j+k)%5===1?0xf04d28:0xff8616,j*1.03+k*.341+side*.63)
      }
    }
    beam(at(w*side,.84,-d),at(w*side,.84,d),.52,sap,.126)
    stoneware(f,at(w*side,.902,-.87*side),1.06)
    stoneware(f,at(w*side,.902,-.47*side),.73)
    // Indigo-dyed linen rolls over the near edge. A folded hem and a
    // double stripe let the eye follow its turn over the cedar counter.
    const linen=(u:number,v:number)=>{
      const down=Math.max(0,v-.5)*2
      const near=.277+.022*down*cos(u*16)-Math.max(0,.5-v)*.974
      return at((w-near)*side,.914-down*(.306+.012*sin(7*u))+.005*cos(u*13),(.47+(u-.5)*.89)*side)
    }
    paint.sheet(20,12,linen,
      (u,v)=>tint(u<.07||u>.93?blue:v>.8&&v<.92?rust:v>.65&&v<.73?straw:ivory,.82+.17*cos(u*13)))
    for(let j=0;j<3;j++){
      const r=.083+.012*cos(j*3),p=linen(.25+.238*j,.241+sin(2*j)*.091)
      paint.egg(p,[r*.87,.006,r*.81],0xb57836,8,2)
      citrus(f,offset(p,0,1.14*r,0),j+side*.72,r,true)
    }
    for(const t of [-1,1])beam(at(w*side,.39,d*t),at(w*side,.85,d*t*.68),.122,oak)
    f.block(at(w*side,0,-d),.28,at(w*side,0,d))
  }
  basket(f,f.at(x+w-.51,z-.86))
  basket(f,f.at(x-w+.53,z+.76))
  // Slightly flared clipped eaves. Each course overlaps the one below,
  // exposing a thin shaded edge instead of one uninterrupted blue slab.
  const roof=(side:number,u:number,v:number,lift=0)=>{
    const h=1.48*Math.max(0,1-u)**1.7+.034+.14*v*v*(.6+u)+lift
    return at(side*(w+.65)*u,rise+h,(d+.73+.155*u)*v)
  }
  for(const side of [-1,1]){
    wood.sheet(8,6,(u,v)=>roof(side,u,2*v-1,-.087),umber)
    for(const end of [-1,1]){
      wood.stroke(Array.from({length:9},(_,i)=>roof(side,i/8,end,-.067)),.133,sap,6,8)
      paint.stroke(Array.from({length:9},(_,i)=>roof(side,i/8,end*1.047,-.068)),.036,ivory,4,8)
      paint.egg(roof(side,1,end,-.07),[.162,.138,.146],rust,6,4)
    }
    wood.stroke(Array.from({length:9},(_,i)=>roof(side,1,i*.25-1,-.068)),.16,oak,6,8)
    const tiles=f.small?11:15
    const folds=f.small?2:3
    for(let row=0;row<8;row++){
      const u=row/8
      for(let i=0;i<tiles;i++){
        const dye=tint((i%3?0x933f2c:0xbc562f),.84+.29*rand())
        paint.sheet(folds,1,(a,b)=>roof(side,u+.133*b,(i+a)*2/tiles-1,.036+.027*sin(PI*a)+.029*b),
          (a,b)=>tint(dye,.88+.23*a+.17*b))
        paint.sheet(folds,1,(a,b)=>roof(side,u+.133,(i+a)*2/tiles-1,.065+.027*sin(PI*a)-.053*b),
          tint(dye,.57))
      }
    }
  }
  paint.stroke(Array.from({length:9},(_,i)=>roof(1,0,i*.28-1.12,.074)),.139,rust,7,8)
  for(const side of [-1,1]){
    const peak=roof(1,0,side*1.12,.09)
    paint.egg(peak,[.157,.197,.154],straw,7,4)
    paint.stroke([peak,offset(peak,0,.26,0),offset(peak,.06,.41,0)],[.095,.061,.011],straw,6,3)
  }
}
