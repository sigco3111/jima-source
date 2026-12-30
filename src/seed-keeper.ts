import type {Group,Vector3} from 'three'
import {Draw,V,at,col,tint} from './shape.ts'
import {TAU,clamp,mix,smooth} from './math.ts'
import {eyeRig} from './momo-eye.ts'
import {oval} from './botany.ts'

const {sin,cos,PI,abs,sqrt,max,exp}=Math
const ink=0x412339,cedar=0x88442a,rose=0xde4735,poppy=0xff7851,pearl=0xfffadc
const gold=0xffbd4b,straw=0xffe297,shell=0xffebb9,palm=0xffcc81,pine=0x14494b
const sea=0x247979,jade=0x60b854,indigo=0x183756,up=V(0,1,0),front=V(0,0,1)
const add=(p:Vector3,x=0,y=0,z=0)=>V(p.x+x,p.y+y,p.z+z)
const path=(n:number,f:(t:number)=>Vector3)=>Array.from({length:n+1},(_,i)=>f(i/n))

// The seed coat widens just below the eyes, tapering to a pointed crown.
// Sample the same surface for the paint, the eyebrows and both lids.
const width=(y:number)=>.243-.132*y
const cheek=(x:number,y:number,d=0)=>V(x,y,.204*sqrt(max(0,1-(x/width(y))**2-(y/.199)**2))+d)

function face(d:Draw){
  d.egg(V(),[1,.199,.204],(u,v,p)=>{
    const x=abs(p.x),y=p.y
    const flush=exp(-(((x-.154)/.045)**2+((y+.028)/.026)**2))*smooth(.055,.12,p.z)
    const shade=.81+.16*cos(PI*(v-.59))+.048*cos(TAU*6*u)*abs(2*v-1)
    return col(shell).lerp(col(pearl),smooth(-.177,.059,y)).lerp(col(0xf49668),flush*.93)
      .multiplyScalar(shade*(1-.24*smooth(.05,.163,y)))
  },56,30,undefined,p=>p.x*=width(p.y))
  for(const s of [-1,1]){
    // Thin shell scrolls protect the ear, with a rose-coloured lining.
    const ear=V(s*.216,.005,.004)
    d.egg(ear,[.069,.071,.047],(_,v)=>col(palm).lerp(col(shell),v),14,9)
    d.egg(add(ear,.029*s,.002,.027),[.03,.045,.018],(_,v)=>col(cedar).lerp(col(poppy),v),12,7)
    d.stroke(path(11,t=>add(ear,s*(.028+.017*cos(t*PI*1.32)),.028*sin(t*PI*1.32),.045)),
      [.006,.004,.002],straw,5,11)
    // Inlaid freckles sit on the face instead of standing proud in profile.
    for(const [x,y,r] of [[.143,-.022,.0065],[.166,-.014,.0045],[.16,-.035,.0037]]){
      d.egg(cheek(x*s,y,.001),[r,r*.8,r],0xbf533a,8,5)
    }
    d.stroke(path(9,t=>cheek(s*(.069+.061*t),.082+.009*sin(PI*t)-.004*t,.001)),
      [.002,.006,.004,.001],cedar,6,9)
  }
  // A tiny apricot beak and a turned-up smile.
  d.egg(cheek(0,-.018,.002),[.019,.012,.011],(_,v)=>col(cedar).lerp(col(gold),v),14,8)
  d.egg(cheek(-.006,-.014,.012),[.005,.002,.001],pearl,7,4)
  d.stroke(path(17,t=>cheek(.111*(t-.5),-.048-.018*sin(PI*t)+.003*sin(2*PI*t),.003)),
    [.002,.006,.005,.002],ink,7,17)
  d.stroke(path(8,t=>cheek(.051*(t-.5),-.076-.004*sin(PI*t),.001)),[.001,.003,.001],0xe69e69,5,8)
}

function lily(d:Draw){
  // The ribs lift the rim away from the eyes. Each painted vein follows
  // the pad's own curl, including its cream underside and turned edge.
  const pad=(a:number,t:number,h=0)=>{
    const r=.348*t*(1+.034*sin(8*a+.28)+.032*cos(3*a))
    const fold=.027*sin(3*a-.753)+.027*cos(a)+.015*sin(7*a)
    return V(r*sin(a)-.038*(1-t),.268-.159*t**.78+t*t*fold+h,r*cos(a)-.018)
  }
  const n=64
  d.sheet(n,11,(u,v)=>pad(TAU*u,v), (u,v)=>{
    const tone=col(pine).lerp(col(sea),.727+.213*cos(TAU*8*u+.25))
      .lerp(col(0x8cd842),.57*v**3+.123*sin(PI*v))
    return tone.multiplyScalar(.896+.25*sin(PI*v)+.136*sin(5*TAU*u+.28))
  },undefined,true)
  d.sheet(n,6,(u,v)=>pad(TAU*u,v,-.014),(u,v)=>tint(0x23786c,.51+.39*v+.154*cos(TAU*8*u)))
  d.sheet(n,2,(u,v)=>pad(TAU*u,1,-.014+.014*v),(_,v)=>v===0?pine:v===1?straw:gold)
  for(let i=0;i<8;i++){
    const a=i*TAU/8
    d.stroke(path(10,t=>pad(a,.074+.892*t,.0015)),[.004,.003,.001],0xd3df62,4,10)
    for(const s of [-1,1])for(const r of [.386,.612]){
      d.stroke(path(5,t=>pad(a+s*.245*t,r+.204*t,.003)),[.0027,.001],0xc0d95b,4,5)
    }
    const q=pad(a+.17,.81,.004)
    d.egg(q,[.008,.007,.008],pearl,7,4)
  }
  // A sprout under a warm brass tie and a little spray over one ear.
  const top=pad(0,0)
  d.egg(top,[.047,.029,.046],gold,14,7)
  d.stroke([top,add(top,.007,.042),add(top,.024,.079,.008)],[.016,.009],pine,7,5)
  for(const s of [-1,1]){
    oval(d,add(top,.008,.049),add(top,s*.112,.104+s*.019,.024),.043,front,.021,sea,0xc4ea5b,7)
  }
  const bloom=add(pad(-.88,.955,.023),0,0,.028)
  for(const a of [-.874,.31,2.13]){
    const end=add(bloom,.106*sin(a),.097*cos(a),-.019)
    oval(d,bloom,end,.033,front,.009,pine,jade,6)
  }
  d.egg(bloom,[.031,.026,.036],pine,10,6)
  for(let j=0;j<6;j++){
    const a=j*TAU/6
    d.sheet(4,7,(u,v)=>{
      const length=.068*v,w=.026*(2*u-1)*sin(PI*v)**.56
      return add(bloom,length*sin(a)+w*cos(a),length*cos(a)-w*sin(a),
        .023+.017*v+.007*sin(PI*u)+.004*cos(v*TAU))
    },(u,v)=>col(rose).lerp(col(0xffb394),.742*v*v+.139*sin(PI*u)))
  }
  d.egg(add(bloom,0,0,.038),[.018,.018,.012],gold,9,6)
  for(let j=0;j<5;j++){
    const a=j*TAU/5
    d.egg(add(bloom,.012*sin(a),.012*cos(a),.046),[.005,.005,.005],pearl,6,4)
  }
}

function coat(d:Draw){
  const hem=(u:number,v:number)=>{
    const a=TAU*u,r=(.168+.042*sin(PI*v)-.067*v*v)*(1+.036*cos(8*a))
    return V(r*sin(a),.54+.392*v,.826*r*cos(a))
  }
  d.sheet(40,14,hem,(u,v)=>col(indigo).lerp(col(sea),.767*v+.122*cos(TAU*8*u)))
  d.sheet(40,2,(u,v)=>add(hem(u,.036+.065*v),.003*sin(TAU*u),0,.003*cos(TAU*u)),
    (_,v)=>v===.5?gold:rose)
  // Crossed lapels run from the shoulder down to the sash.
  for(const s of [-1,1]){
    d.sheet(4,11,(u,v)=>{
      const a=s*(.151-.209*v+.031*(u-.5))
      return add(hem(a,.897-.706*v),.005*sin(TAU*a),0,(s===1?.009:.005)*cos(TAU*a))
    },u=>u===0?straw:u===1?pine:0x419b91)
  }
  // Crossed silk. As it turns around the shoulders the low fold
  // follows the embroidered border instead of forming a stiff ring.
  const collar=(a:number,t:number,h=0)=>{
    const radius=.174+.018*sin(PI*t)-t*.028+.005*cos(4*a)+h
    return V(radius*sin(a),.805+.097*t+.016*sin(2*a+.2)-.012*cos(a),radius*.915*cos(a))
  }
  d.sheet(40,9,(u,v)=>collar(TAU*u,v),(u,v)=>tint(col(rose).lerp(col(poppy),v),
    .71+.24*sin(3*PI*v+u)+.12*cos(5*TAU*u)))
  for(const t of [.117,.273])d.sheet(40,1,(u,v)=>collar(TAU*u,t+.036*v,.002),t<.2?gold:straw)
  for(let j=-5;j<6;j++){
    const i=d.count
    for(const [x,y] of [[0,0],[1,1],[0,2],[-1,1]]){
      d.add(collar(.182*j+.049*x,.414+.109*y,.002),y===2?pearl:gold)
    }
    d.quad(i,i+1,i+2,i+3)
  }
  d.egg([0,.789,.17],[.042,.049,.019],gold,12,8)
  d.ring([0,.795,.183],front,.03,.006,straw,14,5)
  d.egg([0,.795,.19],[.017,.018,.009],sea,12,8)
  d.egg([-.004,.802,.198],[.005,.003,.002],pearl,6,4)
  for(const s of [-1,1]){
    d.egg([s*.122,.556,.089],[.072,.058,.089],palm,12,7)
    for(let i=-1;i<=1;i++)d.egg([s*.122+.033*i,.55,.151],[.021,.034,.024],shell,8,5)
  }
}


function elbow(s:number){return V(s*.241,.718,.151)}
function sleeve(d:Draw,s:number){
  d.stroke([[s*.132,.787,.008],[s*.219,.762,.051],elbow(s)],
    [.081,.075,.064],(_,v)=>tint(sea,.74+.297*sin(PI*v)),13,8)
  d.egg(elbow(s),[.064,.064,.064],sea,12,7)
}

function paw(d:Draw,s:number){
  d.stroke([V(),V(.002*s,.001,.091)],[.063,.058,.051],sea,13,5)
  for(const [z,r,c] of [[.051,.06,gold],[.064,.058,rose],[.076,.056,straw]]){
    d.ring([0,0,z],front,r,.008,c,14,5)
  }
  d.egg([0,-.011,.128],[.066,.056,.067],(_,v)=>col(palm).lerp(col(shell),v),14,9)
  for(let j=-1;j<=1;j++){
    const z=.176-.013*j*j
    d.egg([j*.031,-.025,z],[.024,.041,.043],(_,v)=>col(palm).lerp(col(shell),v),12,7)
    d.egg([j*.031,-.062,z],[.013,.006,.017],0xf19564,10,6)
  }
  d.egg([-.052*s,-.023,.116],[.027,.035,.046],shell,10,7)
  d.egg([0,-.059,.122],[.033,.009,.025],0xf18e5d,12,7)
}

export function seedKeeper(parent:Group,seat:Vector3,originX:number,originZ:number,trim:(d:Draw)=>void){
  const root=at(parent,seat,-PI/2),head=at(root,[0,1.051,0])
  root.name='Nursery · seed merchant'
  const mount=(d:Draw,group:Group,name:string)=>{
    trim(d)
    const mesh=d.build(group,'paint',false)
    mesh.name=name
    return mesh
  }
  const mask=new Draw(),body=new Draw()
  face(mask);lily(mask);coat(body)
  mount(mask,head,'Seed keeper')
  const scale=.119
  const lenses=at(head)
  lenses.scale.setScalar(scale)
  const eyes=[-1,1].map(s=>eyeRig(lenses,s,(u,v,h)=>{
    const x=.092*s+.408*(u-.351*s),y=.015+.335*(v-.363)
    return cheek(x,y).multiplyScalar(1/scale).addScaledVector(V(x*2.94,y*3,1).normalize(),h)
  },'Seed keeper',scale))
  const palmPivot=at(root,elbow(1))
  for(const s of [-1,1]){
    sleeve(body,s)
    if(s===1){
      const hand=new Draw()
      paw(hand,s)
      mount(hand,palmPivot,'Greeting paw')
    }else{
      // The resting paw shares the still coat batch.
      const base=body.pos.length,p=elbow(s),q=V()
      paw(body,s)
      for(let i=base;i<body.pos.length;i+=3)q.fromArray(body.pos,i).add(p).toArray(body.pos,i)
    }
  }
  mount(body,root,'Seed merchant · coat and clasp')

  const target=V(),inv=head.quaternion.clone()
  let entered=-10,near=false,last=-1
  const pulse=(age:number,rise:number,hold:number,end:number)=>
    smooth(0,rise,age)*(1-smooth(hold,end,age))
  return (time:number,_dusk:number,spell:number,eye:Vector3)=>{
    const dx=originX-seat.z-eye.x,dz=originZ+seat.x-eye.z
    const dy=eye.y-seat.y-1.051
    const distance=Math.hypot(dx,dz)
    if(distance>24){near=false;return}
    const here=(1-smooth(2.4,5.8,distance))*smooth(.067,.65,dz)*(1-smooth(1,2.4,abs(dy)))
    // A visitor merits one wave per approach. Keep a little space
    // between arrival and departure so a half-step can't retrigger it.
    if(time<last)near=false
    if(!near&&here>.77){entered=time;near=true}
    if(here<.16)near=false
    last=time
    const t=time%9.7
    const age=time-entered
    const welcome=here*pulse(age-.24,.57,1.66,2.24)
    const inspect=pulse(t-4.49,.57,1.64,2.29)*(1-welcome)
    const lean=here*(1-inspect)
    const side=clamp(Math.atan2(dx,max(.12,dz)),-.683,.683)
    const up=clamp(Math.atan2(dy,max(.23,distance)),-.33,.544)
    head.position.y=1.051+.005*sin(2.91*time)+.011*welcome
    head.rotation.set(.056-lean*(up+.046)+.08*inspect+.019*sin(2.63*time)-.127*spell,
      side*lean-.38*inspect+.082*sin(1.371*time)+.11*spell,
      -.083*welcome+.071*inspect+.034*sin(1.794*time),'YXZ')
    palmPivot.rotation.set(-welcome*(1.42+.125*sin(10*age)),-.115*welcome,
      welcome*(.248*sin(9.72*age)-.16),'ZYX')
    // The pupils lead the head towards a seedling, then back to the visitor.
    const glance=pulse(t-4.27,.247,1.81,2.19)*(1-welcome)
    target.set(mix(.63*sin(time),dx,here),mix(-.24,dy,here),mix(1,max(.23,dz),here))
    target.x=mix(target.x,-.631,glance)
    target.y=mix(target.y,-.282,glance)
    target.z=mix(target.z,.345,glance)
    target.applyQuaternion(inv.copy(head.quaternion).invert()).multiplyScalar(1/scale)
    const blink=max(pulse(t-4.086,.084,.103,.216),pulse(t-7.841,.073,.097,.203))
    for(const eye of eyes)eye(target,blink,0,welcome)
  }
}
