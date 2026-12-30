import * as T from 'three'
import {mothling} from './mothling.ts'
import {Draw,V,col,at,lance,tint} from './shape.ts'
import {TAU,clamp,mix,smooth} from './math.ts'
import {flight,landed,mailZ,roosts,teaFlight,type Mail} from './luma-shift.ts'

const {sin,cos,PI,pow,abs,max}=Math
const cream=0xffeab6,copper=0xb45436,gold=0xffb442,lagoon=0x247970,ink=0x2c3045
const Y=V(0,1,0)
const q=(x=0,y=0,z=0)=>new T.Quaternion().setFromEuler(new T.Euler(x,y,z))
const arch=(u:number,p=.66)=>pow(max(0,sin(PI*u)),p)

function pod(d:Draw,x:number,y:number,z:number,size:number,tone:number){
  const r=size
  d.egg([x,y,z],[r,r*1.21,r],(u,v)=>tint(tone,.79+.18*sin(8*PI*u)**2+.23*v),12,8)
  d.ring([x,y-r*.78,z],Y,r*.81,r*.12,copper,12,4)
  d.egg([x,y-.99*r,z],[r*.34,r*.4,r*.34],gold,10,5)
}

// The radial spine grows down into the braided trunk. The bend and
// centreline serve both the painted leaf and its raised central vein.
function fan(d:Draw,a:number,start:number,end:number,y:number,lift:number,width:number,bend:number,c:number){
  const x=sin(a),z=cos(a),dark=col(0x184b50),bright=col(c),tip=col(cream)
  function point(u:number,v:number){
    const h=v*2-1,size=width*arch(u,.7)*(1-.34*cos(PI*u))
    const r=mix(start,end,u)-.032*size*h*h
    const w=size*h+.084*size*sin(4*u+a)
    return V(x*r+z*w,y+u*lift+bend*arch(u,1.24)+size*(.28*abs(h)+.09*sin(6*u+a)*h),z*r-x*w)
  }
  d.sheet(12,6,point,(u,v)=>dark.clone().lerp(bright,.17+.83*smooth(0,.8,u))
    .lerp(tip,.5*smooth(.84,1,u)).multiplyScalar(.94+.11*abs(2*v-1)))
  if(end-start>.31){
    const ribs=Array.from({length:5},(_,i)=>point(i*.236,.5).addScaledVector(Y,.003))
    d.stroke(ribs,t=>.008-.006*t,0xffd47b,4,7)
  }
}

function stem(d:Draw,size:number,top:number){
  const bark=0x873e2e
  for(let i=0;i<9;i++){
    const a=TAU*i/9,root=size*(.38+.08*cos(i*2.4)),p=[]
    for(let j=0;j<=6;j++){
      const t=j/6,turn=a+.89*sin(3*t),r=size*(.086+.059*t)+root*pow(1-t,6)
      p.push(V(sin(turn)*r-.064*size*sin(TAU*t),top*t-.032,cos(turn)*r))
    }
    d.stroke(p,t=>size*(.057+.052*(1-t)**4+.036*t**4),i%2===0?bark:0xa9502d,7,15)
  }
  for(const r of [.29,.35,.78,.84]){
    d.ring([-.064*size*sin(TAU*r),top*r-.032,0],Y,size*(.16+.074*r),size*.023,
      r===.35||r===.84?gold:lagoon,22,5)
  }
  for(let i=0;i<9;i++){
    const v=i%2===0
    fan(d,i*2.39,.064*size,(v?.66:.43)*size,.018,(.16+.18*(.5+.5*sin(2*i)))*size,size*.12,.092*size,v?0x8cad38:lagoon)
  }
}

function roost(parent:T.Group,id:number){
  const group=at(parent,[roosts[id],6,mailZ]),plant=new Draw(),rim=new Draw()
  const coral=id?0xed8355:0xe76a41
  stem(plant,1,1.41)
  for(let i=0;i<9;i++){
    const a=i*TAU/9
    fan(plant,a,.082,.68,1.11,.175,.207,-.19,i%2?0x348d6d:0x389987)
    fan(plant,a+.16,.059,.637,1.27,.393,.192,-.004,i%2?coral:0xffb347)
    const p=V(sin(a)*.52,1.03,cos(a)*.52)
    plant.stroke([p,V(sin(a)*.54,.938,cos(a)*.54),V(sin(a)*.53,.823,cos(a)*.53)],.012,0xffd58a,5,4)
    pod(plant,p.x,.782,p.z,.061,i%2?lagoon:gold)
    if(i%3===0)fan(plant,a+.7,.099,.59,.6,.6,.122,-.118,0x91b83d)
  }
  // Concave flower lining under the traveller's feet.
  plant.egg([0,1.46,0],[.46,.163,.46],lagoon,30,10)
  plant.egg([0,1.611,.09],[.179,.024,.152],0xf2af51,20,8)
  for(let i=0;i<7;i++){
    const a=TAU*i/7
    plant.ring([0,1.578+.011*sin(a),0],Y,.42-.039*i,.028,i%2?0xf2b354:0x713733,30,5)
  }
  plant.ring([0,1.545,0],Y,.416,.022,gold,32,7)
  plant.build(group,'paint').name='Kite post · woven flower'
  const shade=at(group,[0,1.598,0])
  for(let i=0;i<11;i++){
    const a=TAU*i/11
    fan(rim,a,.033,.399,.0,.042,.081,.024,id?0xffb148:0xffde54)
  }
  rim.build(shade,'paint',false)
  const bell=new Draw(),badge=at(group,[0,1.268,.49])
  bell.egg([0,0,0],[.125,.136,.029],ink,18,8)
  bell.ring([0,0,.008],[0,0,1],.124,.016,gold,28,6)
  for(const s of [-1,1])bell.stroke([[0,-.045,.035],[.039*s,.022,.034],[.093*s,.05,.03]],
    t=>.022-.018*t,cream,7,7)
  bell.build(badge)
  const light=new Draw()
  light.egg([0,0,.045],[.039,.064,.021],0xffeda1,14,8)
  const pearl=light.build(badge,'sun',false,false)
  group.name=(id?'East':'West')+' · kite post'
  return {group,shade,pearl}
}

export function signalFlower(parent:T.Group,x:number,z:number,tone:number){
  const root=at(parent,[x,6,z]),trunk=new Draw(),bloom=new Draw(),ember=new Draw()
  stem(trunk,.65,.965)
  trunk.stroke([[0,.69,0],[.061,1.08,0],[0,1.27,0]],v=>.063-.019*v,0x448467,8,8)
  for(let i=0;i<7;i++){
    const a=TAU*i/7
    fan(trunk,a,.05,.33,.68,.484,.086,-.088,i%2?lagoon:0x85a436)
    fan(bloom,a,.023,.324,0,.29,.107,-.049,i%2?tone:gold)
    fan(bloom,a+.41,.022,.22,.062,.34,.09,.053,i%2?0xffaa67:cream)
  }
  const bud=at(root,[0,1.15,0])
  pod(trunk,0,1.24,0,.125,0xe9853b)
  trunk.build(root)
  bloom.build(bud,'paint',false)
  ember.egg([0,0,0],[.088,.118,.088],0xffde7b,14,9)
  const core=ember.build(root,'sun',false,false)
  root.name='Kite post · song flower'
  return (t:number,strength:number,night:number,calm:boolean)=>{
    const v=clamp(.19*night+strength)
    bud.scale.set(.43+.57*v,1.06-.25*v,.43+.57*v)
    const sway=calm?0:sin(1.64*t+.43*x)
    bud.rotation.z=.062*sway
    core.position.set(-.011*sway,1.338+.147*v,0)
    core.scale.setScalar(.57+.62*v)
  }
}

// Aya's lamps are tended by little moths which come down to her palms
// when she cups both hands. Keep this light in actor space as she turns.
export function lanternMoth(parent:T.Group,head:number){
  const insect=at(parent)
  insect.name='Lantern moth'
  const fan=mothling(insect,'lantern')
  return (t:number,work:number,song:number,calm:boolean)=>{
    const f=calm?.24:1
    insect.position.set(.31*(1-work)+.046*sin(2.4*t)*f,
      head+.096-.258*work+.109*song+.032*sin(3.18*t)*f,
      .065+.383*work+.033*cos(2.31*t)*f)
    insect.rotation.y=.35*sin(1.73*t)*f
    const stroke=.67+.52*cos(12.91*t)*f
    fan(stroke,t,calm)
  }
}

// A windling has a furred breast, ear sails, grasping feet and seven
// tapered vanes on each wing. The pale marks follow the feather curves.
function courier(parent:T.Group,errand=false){
  const root=at(parent),body=new Draw(),brow=new Draw(),toes=new Draw(),shell=at(root)
  const ermine=0xffecd0,berry=0xd94436
  const fur=errand?0xb54d37:0x236169,mantle=errand?0xd7733b:lagoon
  root.name=errand?'Mugi · tea windling':'Pell · letter windling'
  root.scale.setScalar(errand?.88:1)
  body.egg([0,.047,-.06],[.21,.223,.367],(u,v)=>tint(v<.42?cream:mantle,.85+.21*v),27,14)
  body.egg([0,.045,.116],[.194,.183,.179],ermine,26,15)
  body.egg([0,.218,.143],[.237,.198,.21],fur,30,18)
  // The white is a continuous face marking. Compress only the wet eye
  // during a blink and leave the down and cheek dots in place.
  const eyes=at(shell,[0,.234,.349])
  body.egg([0,.188,.253],[.21,.111,.082],ermine,30,14)
  for(const s of [-1,1]){
    body.egg([s*.093,.207,.25],[.113,.111,.098],ermine,24,15)
    brow.egg([s*.089,0,-.009],[.043,.053,.026],0x342031,20,13)
    brow.egg([s*.089,-.014,-.002],[.036,.036,.02],0x955033,18,11)
    brow.egg([s*.09,.002,.003],[.031,.041,.021],0x22213b,18,12)
    brow.egg([s*.09-.011,.016,.022],[.012,.014,.008],0xfff8ce,11,7)
    brow.egg([s*.09+.008,-.023,.02],[.0045,.0045,.0045],0xffde8b,8,5)
    body.egg([s*.135,.175,.336],[.024,.01,.009],0xe8865a,14,7,q(0,s*.47))
    body.stroke([[s*.026,.324,.322],[s*.104,.332,.295],[s*.171,.313,.249]],
      t=>.015-.012*t,0xffba5d,6,9)
    for(let i=0;i<3;i++){
      const j=i/2
      lance(body,[s*.109,.328,.106],[s*(.267-.08*j),.507+.113*j,-.142-.114*j],
        .054,[s*.044,.072,0],[0,.1,1],mantle,i===2?0xffc556:0x7fd3a0,10)
    }
    body.egg([s*.088,-.169,.039],[.055,.087,.049],0x71342e,13,8)
    for(const j of [-1,0,1]){
      const x=s*(.084+.032*j)
      toes.stroke([[.09*s,-.2,.058],[x,-.236,.089],[x,-.25,.132],[x,-.273,.136]],
        [.021,.016,.014,.004],gold,6,6)
    }
    for(let i=0;i<3;i++){
      lance(body,[s*.128,.137,-.16],[s*(.098+i*.057),.078-.063*i,-.58+.033*i],
        .065,[s*.05,.025,-.043],[0,1,0],0x267778,i===1?0xf18647:0x75c99a,8)
    }
  }
  body.egg([0,.182,.354],[.033,.019,.031],0xb44a35,16,9)
  body.egg([0,.198,.359],[.039,.022,.043],0xffa62a,18,10,q(.16))
  body.stroke([[-.157,.099,.195],[-.11,.058,.273],[0,.042,.293],
    [.11,.058,.273],[.157,.099,.195]],.018,berry,9,16)
  pod(body,0,.011,.309,.036,gold)
  body.build(shell)
  toes.build(root)
  brow.build(eyes)
  const carrier=at(root,[0,-.131,.217]),parcel=new Draw()
  if(errand){
    for(let i=-2;i<=2;i++){
      lance(parcel,[0,-.022,0],[i*.124,.091-.029*i*i,.024],
        .061,[i*.014,.092,.054],[0,0,1],lagoon,0xaac553,7)
    }
    parcel.ring([0,0,0],[1,0,0],.071,.013,berry,20,5)
  }else{
    parcel.beam([-.114,0,0],[.114,0,0],.143,.047,cream,[0,0,1],.29)
    parcel.stroke([[-.115,.062,.025],[0,-.012,.031],[.115,.062,.025]],.005,copper,6,8)
    parcel.egg([0,-.01,.034],[.034,.034,.012],berry,12,6)
  }
  for(const s of [-1,1])parcel.stroke([[.091*s,0,-.022],[.129*s,.087,-.045],[.17*s,.164,-.198]],.011,gold,5,8)
  parcel.build(carrier)
  const wings=[-1,1].map(s=>{
    const pivot=at(shell,[s*.131,.129,.021]),arm=new Draw()
    arm.egg([s*.15,0,-.056],[.229,.074,.173],errand?0xb94331:0x1d7378,18,10)
    const root=col(errand?0xab392d:0x166371),mid=col(errand?0xff9148:0x31b59b),tip=col(0xfcc24e)
    for(let i=0;i<7;i++){
      const bend=i/6,span=1.055-.618*bend*bend,back=.072+.713*bend
      function p(t:number,v:number){
        const w=(v*2-1)*(.111+.054*(1-bend))*arch(t,.71)
        return V(s*(.025+span*t+back*w),.11*arch(t)-.072*bend-.176*t**3-.166*w*w,
          -.088-back*t+span*w+.164*sin(PI*t)*(1-bend))
      }
      arm.sheet(16,6,p,(t,v)=>{
        const pigment=root.clone().lerp(mid,smooth(.13,.71,t)).lerp(tip,smooth(.78,.925,t))
        if(t>.7&&t<.83&&abs(v-.5)<.208)pigment.lerp(col(cream),.88)
        return pigment.multiplyScalar(.77+.25*arch(v))
      },undefined,s===1)
      arm.stroke(Array.from({length:6},(_,j)=>p(j*.185,.5).addScaledVector(Y,.005)),t=>.009-.007*t,
        i===0?gold:0x7adca4,4,8)
    }
    for(let i=0;i<4;i++){
      const b=.21*i
      lance(arm,[.044*s,.025,-.013],[s*(.83-.33*b),.13-.101*b,-.065-.632*b],
        .084,[s*.031,.052,-.021],[0,1,0],lagoon,i%2?0xe67746:0xffda76,10)
    }
    arm.build(pivot)
    return pivot
  })
  const tails=[-1,1].map(s=>{
    const pivot=at(root,[.089*s,.092,-.307]),d=new Draw()
    d.sheet(19,4,(t,v)=>V(s*(.39*t+.094*sin(TAU*t))+(v-.5)*(.132*arch(t)+.047),
      .035-.13*sin(PI*t)+.064*sin(TAU*t),-1.035*t),
    (t,v)=>v===0||v===1?gold:t>.71?0xee7b4b:0x22576d)
    d.egg([.39*s,.032,-1.029],[.086,.038,.133],0xffba5b,15,9,q(0,-s*.43))
    d.build(pivot,'paint',false)
    return pivot
  })
  return (post:Mail,t:number,calm:boolean,focus:boolean)=>{
    const run=errand?teaFlight(t):undefined
    const {x,y,z,yaw,high,u}=run?{...run,high:1,u:.5}:flight(post)
    root.position.set(x,y,z)
    const lift=smooth(0,.18,u)*smooth(1,.83,u)
    const breeze=calm?.25:1
    const wave=sin(t*2.72)
    root.rotation.set(run?.pitch??.23*lift*cos(PI*u),yaw+.134*sin(1.4*t)*breeze*(1-lift),
      run?.roll??.17*high*sin(TAU*u)*breeze,'YXZ')
    shell.position.y=(.017+.007*lift)*wave*breeze
    shell.rotation.x=focus?-.115:.047*sin(t*.97)*breeze
    eyes.scale.y=1-.93*smooth(.09,.012,abs((t%4.25)-3.72))
    carrier.rotation.x=errand?.061*wave:.092*wave*breeze*lift
    for(const [i,s] of [-1,1].entries()){
      const sway=breeze*(.09*wave+lift*.418*sin(t*7.1))
      wings[i].rotation.set(.27*(1-lift),s*(.91-.83*lift),s*(.31+.118*lift+sway),'YXZ')
      tails[i].rotation.set((.42+.086*sin(t*2.17))*breeze*(1-lift)+.17*lift,
        s*.12+.15*breeze*sin(1.75*t+.4*i),s*.32)
    }
  }
}

export function kitePost(parent:T.Group){
  const plant=roosts.map((_,i)=>roost(parent,i))
  const bird=courier(parent),tea=courier(parent,true)
  return (mail:Mail,t:number,calm:boolean,focus:number,night:number)=>{
    bird(mail,t,calm,focus===landed(mail)&&focus>=0)
    tea(mail,t,calm,false)
    for(const [i,p] of plant.entries()){
      const ready=landed(mail)===i,engaged=focus===i
      const glow=ready?1:night*.34
      p.pearl.scale.setScalar(.55+glow*(engaged?1.06:.69))
      p.shade.rotation.y=calm?0:.12*sin(t*1.5)
      p.shade.scale.y=ready?.61:engaged?1.84:1
    }
  }
}
