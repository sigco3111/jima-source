import {tint,type Draw,V} from './shape.ts'
import {TAU} from './math.ts'
import {Marks,box,panel,lathe,dye,place,plum,copper,gold,ivory,sea,cedar,lagoon} from './luma-draw.ts'
import type {LumaLot} from './luma-plan.ts'

const {sin,cos,PI}=Math

// Arcaded lights, round ship glass, a slatted drying wall, or a single
// bay projecting over the road. Use the larger marks in the skyline mesh.
export function lights(b:Marks,kind:number,x:number,y:number,z:number,w:number,h:number,accent:number,lit:boolean){
  const m=b.mass,d=b.trim,colour=lit?0xe6a15a:0x3f838b
  if(kind===1){
    const r=Math.min(w,h)*.499
    function disc(radius:number,depth:number,c:number){
      const mid=m.add(V(x,y,depth),c)
      for(let j=0;j<=12;j++){
        const a=TAU*j/12
        const k=m.add(V(x+radius*cos(a),y+radius*sin(a),depth),tint(c,1+.46*sin(a)))
        if(j)m.indices.push(mid,k-1,k)
      }
    }
    disc(r+.101,z+.015,plum)
    disc(r,z+.084,colour)
    d.ring([x,y,z+.113],[0,0,1],r,.048,copper,16,4)
    for(const s of [-1,1])box(d,x+s*r*.251,y,z+.133,.048,1.9*r,.057,ivory)
    box(d,x,y+.04,z+.13,r*2,.054,.058,ivory)
  }else if(kind===2){
    panel(m,x,y,z,w,h,plum)
    for(let i=0;i<6;i++)box(m,x,y+h*(i-2.5)/6,z+.049,w-.08,.071,.161,accent)
    for(const s of [-1,1])panel(d,x+s*.452*w,y,z+.14,.074,h+.24,cedar)
  }else if(kind===3){
    box(m,x,y,z+.285,w,h,.572,accent,.55)
    for(const s of [-1,1])box(m,x,y+s*h*.5,z+.293,w+.213,.139,.697,plum)
    panel(m,x,y,z+.587,w-.17,h-.15,colour,.4)
    for(let i=-2;i<=2;i++)box(d,x+i*.157*w,y,z+.615,.054,h,.052,cedar)
    box(d,x,y+.187*h,z+.617,w,.09,.078,copper)
    for(const s of [-1,1])d.beam([x+s*w*.3,y-h*.5-.391,z],[x+s*w*.3,y-h*.5,z+.536],.091,.091,cedar)
  }else{
    // Two ruled surfaces make a pointed or rounded light with real trim.
    const r=w/2,top=h*.28
    for(const layer of [0,1]){
      const radius=r+.104*(1-layer)
      m.sheet(10,1,(u,v)=>[x+radius*cos(u*PI),y-h*.5-.085*(1-layer)+v*(h-top+.16*(1-layer)+top*sin(u*PI)),z+.028*layer],
        (u,v)=>layer?tint(colour,.38+.61*v):plum)
    }
    box(m,x,y-h*.51,z+.068,w+.35,.124,.192,copper)
    for(const s of [-1,1])panel(d,x+s*w*.184,y,z+.062,.051,h-.098,cedar)
    box(d,x,y+h*.184,z+.083,w,.086,.059,ivory)
  }
}

export function clothes(b:Marks,x:number,y:number,z:number,w:number,family:number){
  const [,,tile,flag]=dye[family],d=b.mass
  const pos=(u:number)=>V(x+(u-.5)*w,y-.259*sin(u*PI),z)
  d.stroke(Array.from({length:9},(_,i)=>pos(i/8)),.024,plum,4,8)
  for(const s of [-1,1]){
    box(d,x+s*w/2,y,z-.67,.101,.106,1.44,cedar)
    b.trim.beam([x+s*w/2,y-.505,z-1.289],[x+s*w/2,y,z-.409],.069,.069,plum)
  }
  const n=Math.max(3,Math.floor(w/.977))
  for(let i=0;i<n;i++){
    const c=[ivory,flag,lagoon,tile,gold][(i+family)%5]
    const h=[.79,.583,1.261,.92][i%4]
    d.sheet(5,3,(u,v)=>pos((i+.116+u*.748)/n).add(V(v*.091*sin(i+.4),-h*v,.1*v*(sin(u*TAU+1.84*i)+.64))),
      (u,v)=>tint(c,.76+.18*v+.18*sin(u*TAU+1.84*i)))
  }
}

export function roofGear(b:Marks,a:LumaLot,y:number,variant:number){
  const [,,tile,flag]=dye[a.colour],d=b.mass,t=b.trim
  const x=a.w*.225,z=-a.d*.236
  if(variant===0){
    // Two unequal flues share a clay skirt on the leeward slope.
    for(const q of [0,1]){
      const u=x+.64*q,h=y+3.17+.693*q
      box(d,u,(h+y)*.5,z,.517,h-y,.575,0xd09067)
      box(d,u,h,z,.704,.195,.757,plum)
      box(d,u,h+.23,z,.341,.273,.36,sea)
      box(d,u,h+.438,z,.583,.151,.558,copper)
    }
  }else if(variant===1){
    // A narrow copper condenser on three legs, fed by a curved pipe.
    const top=y+3.562
    for(let i=0;i<3;i++){
      const a=i*TAU/3
      d.stroke([[x+1.11*sin(a),y,z+1.11*cos(a)],[x+.585*sin(a),top,z+.585*cos(a)]],.107,plum,5,1)
    }
    lathe(d,x,top,z,[[.18,-.53],[1.031,0],[1.094,1.16],[1.29,1.224],[.421,1.747],[.01,1.874]],
      (u,v)=>v>.57?tile:tint(copper,.729+.327*v+.172*cos(u*31)),12)
    for(const h of [.082,.879])d.ring([x,top+h,z],[0,1,0],1.069,.069,plum,14,4)
    d.stroke([[x,top,z],[x-.373,top-.45,z],[x-1.412,top-.474,z],[x-1.775,y+.07,z]],.083,lagoon,5,8)
  }else if(variant===2){
    const p=V(0,y+3.843,z)
    d.stroke([[0,y,z],p,[0,p.y+1.735,z]],.074,plum,5,3)
    d.sheet(8,2,(u,v)=>[u*2.167,p.y+1.535-v*.845*(1-u*.924)-u*.444,z+.235*sin(u*PI*1.82)],
      (u,v)=>v===.5?gold:flag)
    d.egg([0,p.y+1.729,z],[.133,.178,.125],gold,7,4)
    for(const s of [-1,1])t.stroke([[0,p.y+.145,z],[1.881*s,y+.882,z]],.022,ivory,3,1)
  }
}

// A timber tide dial can be read through the west gate, and again
// above the northward path. Hands mark ebb and flood, not game time.
export function tideDial(b:Marks,x:number,y:number,z:number,r:number){
  const d=b.mass,t=b.trim
  d.egg([x,y,z],[r,r,.122],ivory,18,6)
  d.ring([x,y,z+.117],[0,0,1],r,.119,plum,24,6)
  t.ring([x,y,z+.143],[0,0,1],r-.132,.046,gold,24,4)
  for(let i=0;i<12;i++){
    const a=TAU*i/12
    t.stroke([[x+r*.64*sin(a),y+r*.64*cos(a),z+.153],[x+r*.804*sin(a),y+r*.804*cos(a),z+.153]],.04,sea,4,1)
  }
  d.stroke([[x-r*.48,y+r*.422,z+.172],[x,y,z+.172],[x+r*.625,y+.226*r,z+.172]],.073,sea,5,2)
  t.egg([x,y,z+.211],[.123,.123,.091],copper,7,4)
}

// A circular reading room with deeply shaded glazing overtops the
// gatehouse. Its narrow drum leaves the drip edge on the level below.
export function tower(b:Marks,a:LumaLot,y:number,r:number){
  const [,,tile]=dye[a.colour],d=b.mass
  const h=a.name==='North dial'?4.83:3.921
  lathe(d,0,y,0,[[r,0],[r*.924,.389],[r*.924,h-.29],[r,h]],(u,v)=>v>.2&&v<.8?0xf5ca8f:plum,16)
  for(let i=0;i<12;i++){
    const a=TAU*i/12
    d.stroke([[r*.926*sin(a),y,r*.926*cos(a)],[r*.925*sin(a),y+h,r*.925*cos(a)]],.092,cedar,5,1)
  }
  for(let i=0;i<4;i++){
    place(b,0,0,PI*i/2,()=>tideDial(b,0,y+.51*h,r*.917,r*.442))
  }
  const top=y+h
  lathe(d,0,top,0,[[r*1.26,0],[r*1.32,.273],[r*1.12,.52],[r*.86,.85],[r*.64,1.92],[r*.39,3.64],[r*.12,4.443],[.02,5.86]],
    (u,v)=>v<.22?copper:tint(tile,.924+.273*cos(8*u*TAU)),16)
  for(let i=0;i<8;i++){
    const a=TAU*i/8
    d.stroke([[r*1.33*sin(a),top+.239,r*1.33*cos(a)],[r*.884*sin(a),top+.841,r*.884*cos(a)],
      [r*.392*sin(a),top+3.671,r*.392*cos(a)],[0,top+5.318,0]],.058,gold,5,9)
  }
  d.egg([0,top+5.793,0],[.25,.369,.25],gold,8,5)
}
