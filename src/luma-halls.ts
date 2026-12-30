import type {Group} from 'three'
import {at,Draw,tint,col,V,lance,material} from './shape.ts'
import {TAU,smooth} from './math.ts'
import {skyPhase} from './atmosphere.ts'
import type {World,Update} from './world.ts'
import {hallFurniture,lumaHalls} from './luma-plan.ts'
import {Marks,box,place,lathe,lantern,dye,plum,cedar,copper,gold,ivory,sea,flower,panel} from './luma-draw.ts'

const {sin,cos,PI,abs}=Math
const labels=['Wake the seed pod','Turn the knot wheel','Raise the lantern','Open the dye shell']
const trades=[
  [0x628831,0xa8c347,0xf79331,0xffd472,0xc14635],
  [0x175178,0x389fa8,0xf4d689,0xf3f0cc,0x5ba3bb],
  [0x404477,0xe99642,0xef6d35,0xfbd069,0xc3492c],
  [0xca4e3c,0xee803e,0xf6c270,0xffe0a1,0x9a3550]
]

function pot(d:Draw,x:number,y:number,z:number,r:number,c:number){
  lathe(d,x,y,z,[[r*.71,0],[r,r*.43],[r,r*1.08],[r*.7,r*1.38],[r*.71,r*1.62],[r*.52,r*1.62],[r*.47,r*1.42],[.001,r*1.38]],
    (u,v)=>v>.83?plum:v>.52&&v<.7?gold:tint(c,.75+.34*v),9)
}

function wares(d:Draw,x:number,y:number,z:number,id:number,i:number){
  const c=trades[id][i%5]
  if(id===0){
    pot(d,x,y,z,.201,c)
    lathe(d,x,y+.317,z,[[.133,0],[.123,.05],[.001,.073]],cedar,8)
    d.egg([x,y+.41,z],[.043,.052,.043],gold,6,3)
  }else if(id===1){
    lathe(d,x,y,z,[[.21,0],[.21,.051],[.158,.058],[.158,.39],[.21,.398],[.21,.441],[.025,.441]],(u,v)=>v<.27||v>.72?copper:c,8)
    for(let j=0;j<4;j++)d.ring([x,y+.111+.069*j,z],[0,1,0],.156,.019,c,8,3)
  }else if(id===2){
    d.egg([x,y+.249,z],[.22,.26,.22],(u,v)=>tint(c,.83+.19*cos(12*PI*u)),12,5)
    for(const h of [.04,.45])box(d,x,y+h,z,.25,.065,.254,plum)
  }else{
    const q=i%3
    d.egg([x,y+.104,z],[.232,.106,.212],c,9,4)
    d.egg([x,y+.197,z],[.127,.057,.114],trades[id][(q+2)%5],8,4)
    d.ring([x,y+.126,z],[0,1,0],.21,.025,ivory,9,3)
  }
}

function outfit(b:Marks,id:number){
  const d=b.mass,t=b.trim,[,,tile,flag]=dye[lumaHalls[id].colour],c=trades[id],w=lumaHalls[id].w
  // A continuous mat leads through to the narrow street behind the hall.
  box(d,0,0,0,w-.28,.052,14.1,copper)
  for(let i=0;i<32;i++)box(t,0,.027,i*.424-6.571,w-.39,.016,.416,tint(copper,.78+.11*(i%3)))
  box(d,0,.038,0,2.18,.017,13.79,tile)
  for(const s of [-1,1]){
    box(t,.95*s,.047,0,.071,.006,13.77,gold)
    for(let j=-6;j<=6;j++)box(t,.822*s,.047,j,.083,.006,.277,ivory)
  }
  box(d,0,3.814,0,w-.29,.164,13.75,cedar)
  for(const z of [-6,-3,0,3,6]){
    box(d,0,3.62,z,w-.38,.22,.18,plum)
    for(const s of [-1,1]){
      const x=(w*.5-.255)*s
      box(d,x,1.84,z,.17,3.65,.213,cedar)
      t.beam([x,2.781,z],[x-s*.823,3.61,z],.126,.134,copper)
    }
    if(abs(z)!==6)lantern(b,0,2.853,z,1.12,c[3])
  }
  for(const sign of [-1,1]){
    const x=sign*(w*.5-.277)
    place(b,x,0,sign===-1?PI*.5:-PI*.5,()=>{
      for(let j=0;j<4;j++){
        const u=(j-1.5)*3
        panel(d,u,1.911,.01,2.514,2.11,plum)
        panel(b.lamp,u,1.911,.023,2.35,1.95,0xffde9b,.53)
        for(let k=0;k<5;k++)box(t,u+(k-2)*.39,1.911,.048,.035,2.02,.044,cedar)
        box(t,u,2.28,.052,2.4,.056,.054,cedar)
        box(t,u,1.38,.052,2.4,.056,.054,cedar)
        box(t,u,.869,.06,2.65,.134,.113,copper)
      }
    })
    // The lintel and a two-colour knotted valance frame both exits.
    place(b,0,sign*6.69,sign>0?PI:0,()=>{
      box(d,0,3.149,0,3.84,.181,.21,cedar)
      for(let j=0;j<5;j++){
        const x=(j-2)*.54
        t.sheet(5,4,(u,v)=>[x+(u-.5)*.525,3.148-v*(.459+.069*sin(PI*u)),.085+.044*sin(u*TAU+.6*j)],c[(j+2)%5])
      }
      for(const side of [-1,1]){
        const x=(w+2.2)*.25*side
        panel(d,x,1.827,.043,1.61,2.114,c[0],.54)
        box(t,x,2.907,.076,1.954,.09,.094,copper)
        box(t,x,.752,.076,1.856,.09,.094,copper)
        flower(t,x,1.936,.086,.582,c[3],5+id)
      }
    })
  }
  const [[tx,tz,tw,td],[sx,sz],[bx,bz,bw,bd],[px,pz,pw,pd],[vx,vz]]=hallFurniture
  box(d,tx,.86,tz,tw,.16,td,cedar)
  box(d,tx,.745,tz,tw-.16,.083,td-.18,gold)
  for(const s of [-1,1])for(const q of [-1,1])box(t,tx+s*(tw/2-.18),.391,tz+q*.49,.162,.754,.152,plum)
  for(const z of [sz-2.22,sz,sz+2.22])box(d,sx,1.414,z,.74,2.81,.097,plum)
  for(let j=0;j<5;j++){
    const y=.242+j*.609
    box(d,sx,y,sz,.815,.091,4.71,cedar)
    if(j<4)for(let k=0;k<8;k++)wares(t,sx+.071,y+.047,sz+.54*(k-3.5),id,k+j*3)
  }
  // Upholstered bench and a low tray of work ready for tomorrow.
  box(d,bx,.276,bz,bw,.496,bd,cedar)
  box(d,bx+.522,1,bz,.133,1.01,bd,plum)
  for(let j=0;j<4;j++){
    const z=bz+(j-1.5)*1.2
    t.egg([bx-.034,.547,z],[.58,.145,.601],c[j],10,5)
    t.egg([bx+.31,.801,z],[.179,.428,.574],c[(j+2)%5],10,6)
    t.egg([bx+.167,.841,z],[.061,.081,.078],gold,6,4)
  }
  box(d,px,.455,pz,pw,.866,pd,cedar)
  box(d,px,.924,pz,pw+.026,.114,pd+.022,plum)
  for(const side of [-1,1]){
    box(t,px+.639*side,.481,pz+pd*.5,1.158,.687,.079,c[0])
    t.ring([px+.19*side,.513,pz+pd*.5+.076],[0,0,1],.086,.022,gold,9,4)
  }
  for(let j=0;j<7;j++)wares(t,px+(j%4-1.5)*.584,.99,pz+(j<4?.28:-.28),id,j)
  for(let j=0;j<4;j++)wares(t,tx-.837-(j%2)*.29,.94,tz+(j>=2?.286:-.286),id,j)
  // The room's trade hangs above the bench in five different stages.
  for(let j=0;j<5;j++){
    const z=bz+(j-2)*1.021,y=2.37+.25*sin(j*1.37)
    if(id===0){
      pot(t,bx,y,z,.24,c[j])
      for(const s of [-1,1]){
        t.stroke([[bx+s*.158,y+.17,z],[bx+s*.2,y+.39,z],[bx,3.75,z]],.017,ivory,4,5)
        lance(t,[bx,y+.36,z],[bx+s*.44,y+.35,z],.125,[0,.2,.03],[0,0,1],0x306747,0xa2bd42,3)
      }
    }else if(id===1){
      for(let k=0;k<5;k++)t.stroke(Array.from({length:11},(_,i)=>[bx+.086*cos(i+k),3.75-.17*i,z+.102*(k-2)+.04*sin(i*1.47)]),.045,c[k],5,12)
    }else if(id===2){
      lantern(b,bx,y,z,1.36,c[j])
      box(d,bx,3.48,z,.034,.54,.034,plum)
    }else{
      t.sheet(6,6,(u,v)=>[bx+.059*sin(2*PI*u),3.75-v*(3.79-y),z+(u-.5)*.879],(u,v)=>col(c[j]).lerp(col(ivory),.47*sin(v*PI)))
    }
  }
  pot(t,vx,.045,vz,.446,flag)
  for(let i=0;i<8;i++){
    const a=TAU*i/8
    lance(t,[vx,.665,vz],[vx+.65*sin(a),.944+.29*sin(5*a),vz+.373*cos(a)],.141,[0,.58,.027],[0,0,1],sea,0x9eb935,5)
  }
}

/** These displays are part of the workshop table. None owns inventory or
 * a persistent switch, so a visitor can leave during any demonstration. */
export function workroom(w:World,city:Group,id:number,reduced:()=>boolean):Update{
  const a=lumaHalls[id],root=at(city,[a.x,0,a.z],a.face===1?0:PI),b=new Marks()
  root.name=a.name
  outfit(b,id)
  b.mass.build(root,'paint')
  b.trim.build(root,'paint',false)
  const lights=material('sun')
  b.lamp.build(root,lights,false,false)
  const table=at(root,[-3.03,.94,1.74],PI/2)
  const anchor=at(table,[0,.476,0])
  anchor.name=labels[id]
  const c=trades[id],base=new Draw(),moving=new Draw()
  const axis=at(table,[0,0,0])
  const wings=[] as Group[]
  if(id===0||id===3){
    // A closed husk opens around a seed. The dyer's ridged shells are
    // hinged on the same stand and carry pigment in their shallow bowls.
    lathe(base,0,0,0,[[.32,0],[.24,.14],[.48,.306],[.51,.382],[.43,.391],[.39,.331],[.001,.32]],(u,v)=>v<.4?c[0]:gold,16)
    moving.egg([0,.113,0],[.184,.214,.184],id===0?0xff892a:0xd85756,12,8)
    for(let i=0;i<6;i++){
      const petal=new Draw(),joint=at(at(table,[0,.342,0],i*TAU/6),[0,0,.122])
      petal.sheet(8,8,(u,v)=>{
        const blade=sin(PI*v)**.64
        return [(u-.5)*(.095+.28*blade),.637*v,.114+.105*blade-.23*v+.049*sin(u*PI)+(id===3?.016*sin(9*PI*u):0)]
      },(u,v)=>col(c[(i%2)*2]).lerp(col(c[3]),v**1.36))
      petal.build(joint,'paint',false)
      wings.push(joint)
    }
  }else if(id===1){
    for(const s of [-1,1])box(base,s*.457,.391,0,.105,.741,.163,cedar)
    box(base,0,.047,0,1.153,.092,.412,plum)
    moving.ring([0,0,0],[0,0,1],.413,.063,c[0],24,6)
    for(let i=0;i<8;i++){
      const a=i/8*TAU
      moving.stroke([[0,0,0],[.413*sin(a),.413*cos(a),0]],.038,copper,6,1)
      moving.egg([.362*sin(a),.362*cos(a),.063],[.068,.068,.084],c[i%5],8,4)
    }
    moving.stroke(Array.from({length:65},(_,k)=>[.331*sin(k*TAU/64),.331*cos(k*TAU/64),.097+.057*sin(k*PI*.25)]),.018,ivory,4,64)
    moving.egg([0,0,.065],[.1,.1,.123],gold,9,5)
    axis.position.set(0,.568,.137)
  }else{
    box(base,0,.095,0,1.13,.188,.74,c[0])
    box(base,0,.98,-.27,.085,1.96,.085,cedar)
    box(base,0,1.904,-.042,.085,.081,.56,copper)
    box(base,0,1,.062,.019,1.78,.019,plum)
    moving.egg([0,0,0],[.333,.364,.333],(u,v)=>tint(c[3],.65+.17*cos(u*TAU*8)+.26*sin(v*PI)),16,12)
    for(const s of [-1,1])box(moving,0,.328*s,0,.39,.075,.39,plum)
    for(let j=0;j<3;j++)moving.ring([0,(j-1)*.177,0],[0,1,0],j===1?.33:.289,.012,c[2],16,4)
  }
  base.build(table,'paint')
  const display=material(id===2?'sun':'paint')
  moving.build(axis,display,false)
  let age=5,focus=false
  w.addAction({anchor,label:labels[id],reach:2.74,radius:.52,
    enabled:()=>root.visible&&age>=3.2,
    use:()=>{
      if(age<3.2)return
      age=0
      w.sound(id===0?'seed':id===1?'flutter':id===2?'chime':'burble',anchor.getWorldPosition(V()))
    },focus:on=>{focus=on}})
  return (_time,dt,eye)=>{
    age=Math.min(5,age+dt)
    root.visible=Math.abs(eye.x-a.x)<22&&Math.abs(eye.z-a.z)<27
    if(!root.visible)return
    const t=smooth(0,1.07,age)*smooth(3.15,1.97,age),ease=reduced()?.28:1
    const gain=focus?.108:0
    lights.color.setScalar(.69+.271*skyPhase.value)
    display.color.setScalar(1+.33*t+gain)
    if(id===0||id===3){
      for(const wing of wings)wing.rotation.x=.094+.996*ease*t+gain
      axis.position.y=.354+.187*t*ease
    }else if(id===1)axis.rotation.z=(reduced()?.46*t:TAU*smooth(0,3.1,age))
    else axis.position.set(0,.568+.865*ease*t,.062)
  }
}
