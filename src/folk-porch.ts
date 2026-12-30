import {Draw,V,tint} from './shape.ts'
import {box,copper,gold,ivory} from './luma-draw.ts'
import {TAU} from './math.ts'

const {PI,sin,cos}=Math,wood=0x733927

// A length of block-printed cotton folded over the top rail. Both the
// indigo and the resist follow the folds, including the turned hem.
function hanging(d:Draw,t:Draw,x:number,y:number,z:number,w:number,h:number,dye:number){
  const cloth=(u:number,v:number,k=0)=>V(x+w*(u-.5)+.047*v*sin(u*4),
    y+.99-h*v+.053*sin(PI*3*u+.4)*v,z+.033+.041*cos(u*16)*(.43+v)+.067*v+k)
  d.sheet(16,5,cloth,(u,v)=>tint(dye,.84+.18*cos(u*16)+.17*v))
  d.sheet(16,4,(u,v)=>cloth(u,0).add(V(0,.055*sin(PI*v),-.175*v)),dye)
  for(const f of [.092,.136,.844,.906])
    t.sheet(16,1,(u,v)=>cloth(u,f+v*.021,.006),ivory)
  for(const s of [-1,1]){
    t.sheet(18,3,(u,v)=>{
      const r=.205+.057*v
      return cloth(.5+s*r*sin(PI*u),.49+s*r*cos(PI*u),.009)
    },ivory)
    t.sheet(8,2,(u,v)=>cloth(.5+s*(.16*u-.038*sin(PI*u)+.11*(v-.5)*sin(PI*u)),
      .49-s*(.117*u+.037*sin(PI*u)-.085*(v-.5)*sin(PI*u)),.014),(u,v)=>tint(gold,.728+.62*v))
  }
}

// Bent ribs anchor a sailcloth shade to the beam. Radiused scallops,
// stripes and copper piping use the same curve as the webs.
function shade(d:Draw,t:Draw,x:number,y:number,z:number,deep:boolean){
  const run=deep?.98:.62,rise=deep?.52:.37,n=deep?9:7
  const edge=(u:number,v:number)=>V(x+2.64*(u-.5),
    y+2.886-rise*(1-cos(1.43*v))-.071*sin(PI*u),z+run*sin(v*1.43))
  for(let i=0;i<n;i++){
    const dye=i%2?ivory:deep?0xe05930:0x30847b
    d.sheet(2,5,(u,v)=>edge((u+i)/n,v),(u,v)=>tint(dye,1.13-.36*v+.14*sin(u*PI)))
    const skirt=(u:number,v:number)=>edge((i+u)/n,1).add(V(0,-v*(.108+.108*sin(PI*u)),.039*v))
    d.sheet(6,2,skirt,(u,v)=>tint(dye,.73+.26*v))
    t.sheet(6,1,(u,v)=>skirt(u,.78+.078*v).add(V(0,0,.006)),i%2?copper:gold)
  }
  d.beam(edge(0,1),edge(1,1),.062,.066,wood)
  for(const s of [-1,1]){
    const u=.5+s*.413,end=edge(u,1)
    t.stroke([end,V(end.x,y+2.402,z+.31),V(end.x,y+2.14,z-.046)],.045,wood,5,5)
    t.stroke(Array.from({length:6},(_,i)=>edge(u,i/5).add(V(0,-.035,0))),.032,copper,5,5)
    t.egg(end,[.058,.067,.084],gold,7,4)
  }
}

// Painted ship knees in place of square brackets on the pilot's loggia.
function arcade(d:Draw,t:Draw,x:number,y:number,z:number,buoys:boolean){
  const arc=(u:number,v:number)=>V(x+(u-.5)*2.21,y+2.104+.672*v+.55*Math.sqrt(4*u*(1-u))*(1-v),z)
  d.sheet(24,1,arc,(u,v)=>tint(0x29496f,.84+v*.36))
  t.stroke(Array.from({length:25},(_,i)=>arc(i/24,0)),.041,copper,5,24)
  for(const s of [-1,1])t.egg([x+s*.952,y+2.607,z+.021],[.074,.076,.036],gold,7,4)
  if(!buoys)return
  // Glass floats ride outside the railing in their hemp cradles.
  for(let i=0;i<3;i++){
    const a=x+.55-.34*i,b=y+1.63+.185*i,r=.185-.024*i,c=z+.131
    t.stroke([[a,y+2.81,z-.019],[a,b+.92*r,c]],.018,wood,4,1)
    d.egg([a,b,c],[r,r,r],(u,v)=>tint([0x1d99a1,0x4ebfba,0xff9933][i],.5+.86*v+.24*sin(u*TAU)),10,6)
    t.ring([a,b,c],[0,1,0],r,.014,gold,10,4)
    t.ring([a,b,c],[1,0,.43],r,.013,ivory,10,4)
    t.egg([a+.29*r,b+.45*r,c+.824*r],[.034,.043,.031],ivory,6,3)
  }
}

export function householdPorch(d:Draw,t:Draw,site:number,level:number,y:number,z:number){
  if(site===0){
    if(level===0)shade(d,t,-3.9,y,z,false)
    if(level===1)hanging(d,t,3.89,y,z,1.4,1.38,0x28698c)
    if(level===2){
      hanging(d,t,-4.33,y,z,.78,1.18,0xe26b41)
      hanging(d,t,-3.47,y,z,.71,.92,0xdf9638)
    }
  }else if(site===1){
    for(const s of [-1,1])arcade(d,t,s*3.9,y,z+.051,level===1&&s===-1)
  }else if(site===2&&level!==1)shade(d,t,level===0?3.9:-3.9,y,z,true)
  else if(site===3&&level===1)hanging(d,t,-3.88,y,z,1.72,.78,0x853246)
  else if(site===5)hanging(d,t,2.14,y,z,1.28,.76,0x1a5a77)
}
