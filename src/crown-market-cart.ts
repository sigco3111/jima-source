import type {Group} from 'three'
import {Draw,V,at,material,tint,col,lance} from './shape.ts'
import {line,arc,up,face,mount} from './settlement-craft.ts'
import {box,lathe,plum,sea,lagoon,gold,ivory,cedar,copper,flower} from './luma-draw.ts'
import {TAU} from './math.ts'
import {goods,ear,fruit,peel} from './crown-market-goods.ts'

const {cos,sin,PI}=Math
const teal=0x137079,red=0xc53542,chalk=0xffedbf,honey=0xe69945

function awning(d:Draw,fine:Draw,bulbs:Draw){
  // The cart's shade borrows the shape of the rain crown. A pitched
  // petal rises in each third stripe and the silk curls under at the edge.
  const ribs=9,width=1.893
  for(let i=0;i<ribs;i++){
    const colour=i%2===1?chalk:i%4===0?teal:lagoon
    const top=(u:number,v:number)=>{
      const a=2*(i+u)/ribs-1,w=sin(PI*u)
      return V(width*a*(1-.102*sin(PI*v)),2.444+.538*sin(PI*v)+.191*(a*a)+.058*w,
        1.042-2.019*v+.041*cos(PI*u*2))
    }
    d.sheet(5,9,top,(u,v)=>tint(colour,.71+.257*sin(PI*u)+.177*sin(PI*v)))
    const edge=(u:number,t:number)=>{
      const p=top(u,0)
      return p.add(V(0,-t*(.176+.148*sin(PI*u)),.096*t-.07*t*t))
    }
    d.sheet(6,2,edge,(u,v)=>tint(colour,.86+.088*cos(u*TAU)+.083*v))
    line(d,arc(6,u=>edge(u,1)),.019,gold,4)
    if(i%2===0){
      const p=edge(.5,.417)
      flower(fine,p.x,p.y,p.z+.041,.087,ivory,5)
    }
    const hem=top(.5,1)
    line(fine,arc(8,v=>top(0,v)),.016,gold)
    if(i%3===1)line(fine,[hem,hem.clone().add(V(0,-.243,0))],.028,red,4)
  }
  for(const s of [-1,1]){
    const x=1.414*s
    for(const z of [-.458,.496]){
      line(d,[[x,.578,z],[x,2.619,z]],.051,cedar,7)
      for(const y of [1.06,1.197,2.296,2.457])line(fine,[[x,y,z],[x,y+.055,z]],.069,gold,6)
    }
    d.beam([x,.982,-.417],[x,2.56,.577],.061,.069,copper)
    line(d,arc(9,t=>V(s*1.89*(1-.102*sin(PI*t)),2.637+.539*sin(PI*t),1.083-2.019*t)),.048,cedar,6)
    d.beam([s*1.29,2.51,.496],[s*1.881,2.639,1.048],.08,.078,copper)
    // Twin lanterns on weighted silk cords, just inside the corner posts.
    const p=V(x,1.93,.702)
    line(d,[[x,2.479,.702],[x,1.384,.702]],.017,plum)
    bulbs.egg(p,[.139,.205,.139],(u,v)=>col(0xe54825).lerp(col(0xffcf4e),.954*sin(PI*v)),10,7,
      undefined,(q,u)=>q.multiplyScalar(1+.053*sin(TAU*5*u)))
    for(const t of [-1,1])lathe(d,x,1.923+.176*t,.702,[[.084,0],[.093,.043],[0,.045]],plum,8)
    for(let i=-1;i<=1;i++)fine.ring([x,p.y+.083*i,p.z],up,.136-.013*i*i,.009,gold,10,4)
    line(d,[[x,1.707,.702],[x,1.519,.702]],.035,red,5)
  }
  line(d,[[ -1.707,2.491,.481],[1.707,2.491,.481]],.061,plum,7)
}

function wagon(d:Draw,fine:Draw){
  box(d,0,.662,0,2.662,.493,1.021,0x6d3230)
  for(let i=0;i<9;i++)box(d,(i-4)*.286,.681,0,.269,.392,1.091,i%2?cedar:copper)
  for(const y of [.457,.914]){
    box(d,0,y,0,2.936,.103,1.244,plum)
    box(d,0,y+.052,0,2.944,.034,1.266,honey)
  }
  line(d,[[-1.561,.487,0],[1.561,.487,0]],.08,plum,7)
  for(const s of [-1,1]){
    const x=1.442*s
    d.ring([x,.487,0],[1,0,0],.424,.065,plum,16,5)
    d.ring([x,.487,0],[1,0,0],.389,.044,gold,16,4)
    for(let i=0;i<7;i++){
      const a=TAU*i/7
      line(d,[[x,.487,0],[x,.487+.391*sin(a),.391*cos(a)]],.029,copper,4)
    }
    for(const z of [-.444,.444]){
      box(d,s*1.107,.249,z,.117,.498,.126,plum)
      box(d,s*1.107,.049,z,.166,.088,.166,teal)
    }
    for(const side of [-1,1]){
      const z=side*.566
      flower(fine,1.112*s,.685,z,.144,ivory,6)
    }
  }
  // A woven runner goes over the lip instead of intersecting the floor.
  for(const s of [-1,1]){
    const fall=(u:number,v:number)=>V(.996*(u-.5),.986-.697*v,.646*s+.021*s*sin(PI*v*3)+.009*sin(TAU*u*5))
    d.sheet(12,8,fall,(u,v)=>tint(v===.75||v===.875?peel:sea,.809+.193*sin(PI*v)+.1*sin(TAU*u*5)))
    for(const t of [.087,.71,.938])line(fine,arc(9,u=>fall(u,t).add(V(0,0,.009*s))),.009,gold,4)
    for(let i=0;i<12;i++){
      const p=fall((i+.5)/12,1)
      line(fine,[p,p.clone().add(V(.01*sin(i),-.077-.018*cos(i),0))],.014,ivory)
    }
  }
  for(let j=0;j<8;j++){
    const a=j*TAU/8
    lance(d,[0,.707,.685],[.22*cos(a),.706+.176*sin(a),.679],.047,[0,0,.029],face,peel,ivory,3)
  }
  d.egg([0,.709,.731],[.053,.054,.02],gold,6,4)
  box(d,0,.979,0,.99,.024,1.27,sea)
}
// The shuttle cloth is rolled out under the wheel chocks at market time.
// It sits above the crown inlays but below the visitor's feet.
function mat(d:Draw){
  const lineAt=(u:number,v:number,y:number)=>V(4.618*(u-.5),y,.93*v+.012*sin(26*u))
  d.sheet(24,2,(u,v)=>lineAt(u,2*v-1,.008),(u,v)=>tint(0x9e4d38,.53+.133*Math.abs(2*v-1)+.116*cos(12*TAU*u)))
  for(const sign of [-1,1]){
    d.sheet(24,2,(u,v)=>lineAt(u,sign*(.817+.153*v),.009),red)
    for(const k of [.814,.965])d.sheet(23,1,(u,v)=>lineAt(u,sign*(k+.019*v),.011),gold)
    for(let j=0;j<21;j++){
      d.sheet(2,2,(u,v)=>lineAt((j+.5+.337*(2*u-1)*(v===.5?1:.02))/21,sign*(.853+.098*v),.013),j%2?ivory:honey)
    }
  }
}

export function sunplumCart(group:Group){
  const d=new Draw(),fine=new Draw(),lamps=new Draw()
  const paint=material('paint'),glow=material('sun')
  wagon(d,fine)
  mat(fine)
  awning(d,fine,lamps)
  goods(d,fine)
  const pivot=at(group,[0,1.798,.311])
  // Brass scale with two independent, level suspension points.
  lathe(d,0,.991,.311,[[.236,0],[.227,.043],[.086,.108],[.052,.693],[.121,.764],[.036,.896]],gold,12)
  const beam=at(pivot),bar=new Draw()
  line(bar,[[-.457,0,0],[.457,0,0]],.033,plum,6)
  for(const s of [-1,1])bar.egg([s*.457,0,0],[.052,.052,.052],gold,7,4)
  bar.egg([0,0,.092],[.069,.069,.069],red,8,5)
  line(bar,[[0,-.025,.135],[0,.163,.135]],.013,ivory)
  mount(beam,bar,paint,'Brass beam',false,false)
  const left=at(pivot),right=at(pivot)
  const pan=new Draw()
  for(const u of [-1,1])line(pan,[[0,0,0],[.179*u,-.523,0]],.01,plum,4)
  lathe(pan,0,-.604,0,[[0,0],[.126,0],[.187,.078],[.151,.067],[0,.047]],lagoon,12)
  pan.ring([0,-.529,0],up,.181,.015,gold,12,4)
  const l=mount(left,pan,paint,'Scale pan',false,false)
  right.add(l.clone())
  const plumFruit=at(right),sheaf=at(left),p=new Draw(),bundle=new Draw()
  fruit(p,0,-.414,0,.145,true)
  mount(plumFruit,p,paint,'Suzu’s sunplum',false,false)
  for(const s of [-1,1])ear(bundle,[.053*s,-.558,0],s*.034,.337)
  mount(sheaf,bundle,paint,'Salt reeds',false,false)
  sheaf.visible=false
  mount(group,d,paint,'Orchard cart',true,true)
  mount(group,lamps,glow,'Paper lanterns',false,false)
  const details=mount(group,fine,paint,'Weave and blossoms',false,true)
  return {details,pivot,beam,left,right,plum:plumFruit,sheaf,glow}
}
