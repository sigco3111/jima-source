import {V,tint,col,type Hue} from './shape.ts'
import {TAU,mix,random} from './math.ts'
import {crownFeet,gateFeet} from './luma-plan.ts'
import {Marks,box,place,turn,lathe,lantern,flower,plum,lagoon,sea,cedar,copper,gold,ivory} from './luma-draw.ts'

const {sin,cos,abs,PI}=Math
const path=(n:number,fn:(u:number)=>ReturnType<typeof V>)=>Array.from({length:n+1},(_,i)=>fn(i/n))

// Luma's living roof collects rain on the petal veins. A second, open
// fan below catches overflow and carries it down the four hollow timbers.
export function crown(b:Marks){
  const d=b.mass,t=b.trim
  const centre=V(220,0,-34.5)
  for(const [x,z] of crownFeet){
    const dx=x-centre.x,dz=z-centre.z
    const toward=V(dx,0,dz).normalize()
    const across=V(-toward.z,0,toward.x)
    const bend=(u:number)=>V(x,0,z).lerp(centre,.73*u**3).add(V(0,14.3*(1-(1-u)**1.49),0))
    // The post swells into a series of ribs where the roof bears down.
    d.stroke(path(14,bend),[1.26,.87,.64,.68,1.06,.72],(u,v)=>tint(cedar,.58+.46*v+.19*cos(13*u)),10,14)
    for(const q of [-1,1])for(const sign of [-1,1]){
      const rib=path(16,u=>bend(u).addScaledVector(across,q*(.49+.94*u**5)).addScaledVector(toward,sign*.51))
      d.stroke(rib,[.34,.21,.22,.24,.36],sign===q?sea:copper,6,16)
      t.stroke(rib.map(v=>v.clone().addScaledVector(across,q*.19)),.05,gold,4,16)
    }
    for(const [y,r] of [[0,1.36],[.72,1.23],[3.68,1.13],[6.89,1.04]]){
      const p=bend(1-(1-y/14.3)**(1/1.49))
      lathe(d,p.x,y,p.z,[[r,0],[r,.15],[r*.91,.26],[r*.91,.5],[r,.56],[r,.67]],(u,v)=>v===.4?gold:plum,10)
    }
    // A glazed face plate nests on the foot of each rib.
    place(b,x,z,Math.atan2(-dx,-dz),()=>{
      d.egg([0,2.47,1.04],[.75,1.1,.22],sea,12,7)
      t.ring([0,2.46,1.226],[0,0,1],.54,.051,gold,20,5)
      flower(t,0,2.46,1.269,.429,ivory,5)
    })
  }
  place(b,centre.x,centre.z,0,()=>{
    for(const tier of [0,1]){
      const n=tier?8:12
      for(let j=0;j<n;j++){
        const angle=TAU*(j+.5*tier)/n
        const petal=(u:number,v:number)=>{
          const a=angle+(u-.5)*TAU/n*(.16+1.06*sin(PI*v)**.69)
          const radius=tier?1.73+4.6*sin(2.41*v):2.8+11.15*v
          const h=tier?15+11*v+sin(PI*v)*1.8:14.35+2.8*v+3.33*v**4+1.22*sin(PI*v)
          const curl=(2*u-1)**2*sin(PI*v)
          return V(radius*sin(a),h+curl*.8+.44*sin(3*angle)*v,cos(a)*radius)
        }
        const c=col(tier?0xe5683b:0x19757c),tip=col(tier?0xffd589:0x81d9ad)
        d.sheet(8,10,petal,(u,v)=>c.clone().lerp(tip,v**2).multiplyScalar(.77+.19*sin(u*PI)+.11*cos(8*PI*u)))
        for(const u of [0,.5,1]){
          const outline=path(10,v=>petal(u,v))
          d.stroke(outline,[.167,.114,.104,.043],u===.5?ivory:gold,5,10,1,false)
        }
        const tipPoint=petal(.5,1)
        d.egg(tipPoint,[.18,.53,.18],gold,7,4)
        if(!tier&&j%3===0){
          const p=petal(.5,.78)
          d.stroke([p,p.clone().add(V(0,-3.35,0))],.046,plum,4,1)
          lantern(b,p.x,p.y-4.47,p.z,1.84)
        }
      }
    }
    lathe(d,0,13.48,0,[[.68,0],[3.67,.57],[4.12,1],[4.1,1.44],[2.2,1.75]],(u,v)=>v===.5?gold:sea,24)
    // The underside is a second landmark when approached on foot.
    for(const r of [1.8,2.8,3.7])d.ring([0,13.25+r*.175,0],[0,1,0],r,.12,gold,32,5)
    d.egg([0,13.62,0],[1.63,2.52,1.63],(u,v)=>tint(0x57d7cd,.5+.54*v+.22*cos(8*u*TAU)),16,12)
    for(let i=0;i<8;i++){
      const a=i/8*TAU
      d.stroke(path(10,u=>V(1.64*cos(a)*sin(PI*u),13.62-2.53*cos(PI*u),1.64*sin(a)*sin(PI*u))),.074,gold,4,10)
    }
    b.lamp.egg([0,11.07,0],[.39,.58,.39],0xffedb6,9,6)
    d.stroke([[0,14,0],[0,27,0]],.38,copper,8,2)
    d.egg([0,25.82,0],[1.7,2.73,1.7],gold,12,8)
    d.ring([0,27.8,0],[1,0,0],2.51,.134,gold,36,5)
    d.ring([0,27.8,0],[0,0,1],2.51,.134,gold,36,5)
  })
}

export function gate(b:Marks,east:boolean){
  const d=b.mass,t=b.trim
  const [x,z]=gateFeet[east?2:0]
  const h=east?5.6:7.45,r=abs(z+34.5)
  place(b,x,-34.5,east?PI/2:-PI/2,()=>{
    for(const s of [-1,1]){
      const a=r*s
      box(d,a,h/2,0,1.37,h,1.53,cedar,.52)
      for(const q of [-1,1])for(const k of [-1,1])box(d,a+.63*q,h/2,.71*k,.2,h,.21,copper)
      for(const y of [0,.69,3.86,h-.75]){
        box(d,a,y+.22,0,1.79,.435,1.76,y===0?sea:plum)
        box(t,a,y+.36,0,1.824,.091,1.81,gold)
      }
      for(const k of [-1,1])place(b,a,0,k<0?PI:0,()=>{
        d.egg([0,2.53,.765],[.63,.79,.18],sea,12,7)
        flower(t,0,2.54,.969,.474,ivory)
        b.trim.beam([0,4.47,.68],[0,5.25,1.56],.14,.12,plum)
        lantern(b,0,4.1,1.53,1.68,0xffaf51)
      })
      for(const q of [-1,1]){
        const edge=path(12,u=>V(a*(1-u),h-2.76+2.78*Math.sqrt(1-(1-u)**2),q*.56))
        d.stroke(edge,.268,plum,7,12)
        t.stroke(edge.map(p=>p.clone().add(V(0,.068,.22*q))),.09,gold,5,12)
      }
    }
    box(d,0,h+.05,0,2*r+3.8,.64,2.21,plum)
    for(const s of [-1,1]){
      const profile=(u:number,v:number)=>{
        const a=2*u-1
        return V(a*(r+2.7-.8*v),h+.33+1.19*v**1.45+.93*a**6,s*2.38*(1-v))
      }
      d.sheet(22,6,profile,(u,v)=>tint(east?0x9e3935:sea,.82+.28*cos(10*v)+.18*sin(41*u)))
      for(let i=0;i<6;i++){
        const p=path(22,u=>profile(u,i/6))
        if(!i)d.stroke(p,.165,copper,6,22)
        else t.stroke(p,.054,i%2?lagoon:sea,4,22)
      }
      const rail=path(22,u=>profile(u,0).add(V(0,-.145,0)))
      d.stroke(rail,.084,gold,4,22)
      for(const q of [-1,1]){
        d.stroke(path(8,v=>profile(q>0?1:0,v)),.163,cedar,6,8)
        d.beam([q*r,h-.8,.64*s],[q*(r+1.47),h+.2,1.91*s],.234,.248,copper)
      }
    }
    d.stroke(path(22,u=>V((u*2-1)*(r+2),h+1.57+.89*(u*2-1)**6,0)),.25,copper,7,22)
    d.ring([0,h+2.79,0],[0,0,1],1.9,.16,gold,32,6)
    for(const q of [-1,1]){
      d.egg([0,h+.15,q*1.187],[1.54,1.16,.22],sea,14,6)
      place(b,0,0,q>0?0:PI,()=>flower(d,0,h+.18,1.39,.91,ivory,7))
      d.stroke(path(12,u=>V(q*(.67+u*3.54),h+1.38+2.23*(u**2),0)),[.61,.37,.06],sea,7,12)
    }
    d.stroke([[0,h+1.47,0],[0,h+4.66,0]],.093,plum,6,1)
    d.egg([0,h+2.97,0],[.61,.899,.61],0xff873f,10,6)
  })
}

export {street} from './luma-paving.ts'
