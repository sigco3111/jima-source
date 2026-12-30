import * as T from 'three'
import {Draw,at,col,lance,tint,V,type Point} from './shape.ts'
import {villagePaint} from './village-paint.ts'
import {skyPhase} from './atmosphere.ts'
import {mix,smooth,TAU} from './math.ts'
import {rooms,type Place} from './tide-placements.ts'
import {tidePlan,type TideRoom} from './tide-plan.ts'
import type {Cue,Update,World} from './world.ts'

const {sin,cos,PI}=Math
const up=V(0,1,0),front=V(0,0,1)
const oak=0xca8147,cedar=0x954828,clay=0xb85438,ink=0x392335,rose=0xf69372
const cream=0xffefc5,brass=0xe9a244,lemon=0xffd464,walnut=0x65302b
const deep=0x183e4b,enamel=0x236e78,blue=0x3c6484,jade=0x228778,glaze=0x93dac0
const pine=0x255c42,sage=0x91bd5c,red=0xc83d29

// All four rooms share three batches. Contents are drawn once in their
// own convenient work frame, then baked into the tree's coordinates.
class Finish {
  wood=new Draw()
  paint=new Draw()
  shadow=new Draw()
  contact(x:number,y:number,z:number,w:number,d:number){
    this.shadow.sheet(14,2,(u,v)=>[x+w*cos(TAU*u)*v,y+.003,z+d*sin(TAU*u)*v],
      (_,v)=>col(0xffffff).lerp(col(0x361e31),.61*(1-smooth(.18,1,v))))
  }
  place(target:Finish,p:Place,y:number){
    for(const key of ['wood','paint','shadow'] as const){
      const a=this[key],b=target[key],base=b.count
      for(let i=0;i<a.pos.length;i+=3){
        const x=a.pos[i],z=a.pos[i+2]
        b.pos.push(p.u+(p.side?p.side*z:x),y+a.pos[i+1],p.v+(p.side?-p.side*x:z))
      }
      for(const n of a.indices)b.indices.push(base+n)
      for(const n of a.colors)b.colors.push(n)
      for(const n of a.uv)b.uv.push(n)
    }
  }
}

// The broad faces carry a lighter worn edge. Small handles, buttons
// and wheel teeth share a short cross section to keep the cost local.
function pin(d:Draw,x:number,y:number,z:number,r:number,c:number){
  d.stroke([[x,y,z],[x,y,z+r*.65]],[r,r*.83],c,7,1)
}
function shelf(f:Finish,p:Place,h:number,c:number,open=false){
  const {w,d}=p,t=f.wood,a=f.paint
  f.contact(0,0,.055,w*1.071,d+.063)
  for(const s of [-1,1]){
    const x=s*(w-.093)
    t.beam([x,0,0],[x,h-.067,0],.084,2*d-.075,walnut)
    if(!open)pin(a,x,h*.45,d-.029,.032,brass)
  }
  t.beam([-w,h-.042,0],[w,h-.042,0],2*d,.084,oak,up,.32)
  t.beam([.053-w,.117,0],[w-.053,.117,0],2*d-.055,.094,cedar)
  if(!open){
    t.beam([.122-w,h*.5+.041,-.029],[w-.122,h*.5+.041,-.029],2*d-.087,h-.206,walnut)
    for(const s of [-1,1]){
      const x=s*(w-.109)
      a.beam([x,h*.5+.032,d-.049],[.008*s,h*.5+.032,d-.049],.042,h-.274,c)
      a.beam([x,h-.158,d-.026],[.008*s,h-.158,d-.026],.006,.021,lemon)
      pin(a,s*.115,h*.5+.051,d-.032,.038,lemon)
    }
  }
  a.beam([.041-w,h-.061,d+.001],[w-.041,h-.061,d+.001],.006,.014,brass)
}
function jar(d:Draw,x:number,y:number,z:number,h:number,r:number,color:number){
  d.stroke([[x,y,z],[x,y+h,z]],[r*.69,r,r*.94,r*.59,r*.54],
    (u,v)=>tint(color,.71+.29*v+.11*cos(TAU*(u-.157))),10,5)
  d.stroke([[x,y+h-.035,z],[x,y+h+.009,z]],r*.64,lemon,10,1,1,false)
  d.stroke([[x,y+h+.009,z],[x,y+h+.055,z]],[r*.449,r*.411],walnut,9,1)
  d.stroke([[x,y+.586*h,z],[x,y+.662*h,z]],[r*.834,r*.738],cream,10,1,1,false)
}
function cup(d:Draw,x:number,y:number,z:number,r:number,c:number){
  d.stroke([[x,y,z],[x,y+r,z]],[r*.59,r*.85,r],c,10,2)
  d.stroke([[x,y+r-.012,z],[x,y+r+.007,z]],r*1.045,lemon,10,1)
  d.sheet(10,1,(u,v)=>[x+.896*r*cos(u*TAU)*v,y+r+.009,z+.896*r*sin(u*TAU)*v],walnut)
}
function saucer(a:Draw,x:number,h:number){
  // Independent foot and glazed inner face. Sharing the rim normal
  // turns the lip dark at grazing angles.
  a.stroke([[x,h+.005,0],[x,h+.051,0]],[.159,.236],cream,13,2,1,false)
  for(const top of [true,false]){
    const center=a.add(V(x,h+(top?.043:.005),0),cream)
    const radius=top?.236:.159
    for(let i=0;i<13;i++){
      const u=i*TAU/13
      a.add(V(x+radius*cos(u),h+(top?.051:.005),radius*sin(u)),cream)
      const p=center+1+i,q=center+1+(i+1)%13
      a.indices.push(center,top?q:p,top?p:q)
    }
  }
  a.ring([x,h+.054,0],up,.179,.012,blue,13,4)
}

type Keepsake={
  pivot:Point
  hit:Point
  paint:Draw
  label:string
  cue:Cue
  seconds:number
  pose:(o:T.Mesh,t:number)=>void
}

// The seed store's vanes are made of four paired samaras. The
// neighbouring tide dial carries a brass sun around a ceramic moon.
function keepsake(room:TideRoom,f:Finish,p:Place):Keepsake{
  const a=f.paint,d=new Draw(),t=f.wood
  if(room.name==='seed'){
    shelf(f,p,.769,jade)
    t.beam([0,.762,-.106],[0,1.53,-.106],.209,.124,cedar)
    t.beam([-.309,.817,-.063],[.309,.817,-.063],.275,.097,cedar)
    a.stroke([[0,1.456,-.112],[0,1.456,.047]],.065,brass,11,1)
    for(let i=0;i<8;i++){
      const angle=i*TAU/8
      const axis=(r:number,turn:number,z:number)=>V(r*cos(angle+turn),r*sin(angle+turn),z)
      const tip=axis(.538,.53,0),mid=axis(.278,.166,.024),stem=axis(.082,0,0)
      const bow=mid.clone().sub(stem.clone().lerp(tip,.5))
      lance(d,stem,tip,.09,bow,front,i%2?clay:enamel,i%2?lemon:glaze,7)
      d.stroke([stem,mid.clone().setZ(.067),tip.clone().setZ(.01)],.008,cream,4,7)
      d.egg(stem,[.068,.06,.03],brass,8,4)
    }
    d.egg([0,0,.033],[.095,.095,.052],red,11,6)
    pin(d,0,0,.078,.037,lemon)
    for(const s of [-1,1])jar(a,.681*s,.769,.014,s===1?.257:.365,.125,s===1?pine:clay)
    f.contact(0,.769,-.046,.426,.216)
    return {pivot:[0,1.456,.069],hit:[0,1.456,.146],paint:d,
      label:'Spin the seeds',cue:'flutter',seconds:3.65,pose(o,t){o.rotation.z=-TAU*2*smooth(0,1,Math.sqrt(t))}}
  }
  if(room.name==='clock'){
    shelf(f,p,.666,deep)
    for(const s of [-1,1]){
      t.beam([s*.462,.664,-.194],[s*.437,1.092,-.194],.133,.146,cedar)
      pin(a,s*.451,.813,-.133,.041,brass)
    }
    const c=V(0,1.417,-.096)
    t.stroke([c.clone().setZ(-.224),c],[.649,.661,.614],walnut,32,3)
    a.stroke([c,c.clone().setZ(-.054)],.581,deep,32,1)
    a.ring(c.clone().setZ(-.049),front,.597,.027,brass,32,6)
    a.ring(c.clone().setZ(-.049),front,.431,.008,glaze,32,4)
    for(let i=0;i<24;i++){
      const angle=i*TAU/24
      const tick=(r:number)=>V(r*sin(angle),1.417+r*cos(angle),-.038)
      a.stroke([tick(i%3?.516:.464),tick(.55)],i%3?.009:.017,i%3?cream:lemon,5,1,1,false)
    }
    for(let i=0;i<3;i++){
      const y=1.51-.093*i
      a.sheet(24,1,(u,v)=>[(u-.5)*.749,y+.041*sin(u*6*PI+.55*i)+.047*v,-.045],
        (_,v)=>tint(i===0?glaze:i===1?jade:blue,.797+.2*v))
    }
    a.stroke([[0,1.417,-.091],[0,1.417,.031]],.069,brass,10,1)
    d.stroke([[0,-.386,0],[0,.339,0]],[.031,.014,.063,.022,.03],brass,7,5)
    d.egg([0,.341,0],[.101,.101,.038],lemon,12,5)
    for(let i=0;i<8;i++){
      const angle=i*.25*PI
      lance(d,[.083*sin(angle),.341+.083*cos(angle),0],[.149*sin(angle),.341+.149*cos(angle),0],
        .021,[0,0,.01],front,brass,cream,3)
    }
    d.egg([0,-.386,0],[.075,.075,.048],cream,10,5)
    d.egg([0,0,.016],[.078,.078,.052],clay,12,6)
    pin(d,0,0,.063,.031,lemon)
    f.contact(0,.666,-.059,.827,.221)
    return {pivot:[0,1.417,.039],hit:[0,1.417,.109],paint:d,
      label:'Wind the tide clock',cue:'chime',seconds:4.3,pose(o,t){o.rotation.z=.786-TAU*smooth(0,1,t)}}
  }
  return room.name==='lodge'?steamer(f,p):swallow(f,p)
}

// Lift the woven cover to find warm buns with a pressed petal mark.
// The back edge stays pinned to a hinge behind the food.
function steamer(f:Finish,p:Place):Keepsake{
  const a=f.paint,d=new Draw()
  shelf(f,p,.805,clay)
  const offset=.09
  a.stroke([[0,.805,offset],[0,1.042,offset]],[.301,.346,.363],cedar,24,3)
  for(const y of [.845,.998])a.stroke([[0,y,offset],[0,y+.031,offset]],y<.9?.348:.37,lemon,24,1,1,false)
  a.stroke([[0,1.041,offset],[0,1.043,offset]],.342,pine,21,1)
  for(let i=0;i<4;i++){
    const x=i%2?.124:-.124,z=offset+(i<2?.124:-.124)
    a.egg([x,1.096,z],[.109,.08,.108],(_,v)=>tint(cream,.72+.31*v),10,6)
    for(let j=0;j<3;j++){
      const ang=TAU*j/3
      a.egg([x+.019*sin(ang),1.174,z+.019*cos(ang)],[.017,.008,.017],red,6,3)
    }
  }
  for(const s of [-1,1]){
    a.stroke([[s*.103,1.039,offset-.258],[s*.103,1.065,offset-.354]],.036,walnut,6,1)
    jar(a,s*.881,.805,-.044,s<0?.465:.331,.178,s<0?enamel:clay)
    cup(a,s*.594,.805,.119,.089,s<0?jade:cream)
  }
  a.stroke([[-.175,1.063,offset-.346],[.175,1.063,offset-.346]],.027,brass,10,1)
  d.stroke([[0,-.013,.346],[0,.213,.346]],[.374,.382,.347,.251,.102],
    (u,v)=>tint(oak,.962+.215*v+.107*sin(u*TAU*12)),26,6,1,false)
  d.stroke([[0,-.013,.346],[0,.199,.346]],[.36,.364,.326,.232,.079],cedar,26,6,1,false)
  d.stroke([[0,.189,.346],[0,.215,.346]],.106,walnut,14,1)
  for(const [y,r] of [[.013,.378],[.068,.371],[.134,.303]])
    d.ring([0,y,.346],up,r,.013,y>.1?walnut:lemon,24,4)
  d.stroke([[0,.21,.346],[0,.297,.346]],[.05,.041,.083,.081,.042],walnut,10,4)
  d.ring([0,.261,.346],up,.08,.009,lemon,12,4)
  f.contact(0,.805,offset,.491,.347)
  return {paint:d,pivot:[0,1.063,offset-.346],hit:[0,1.191,.213],label:'Lift the steamer',
    cue:'hatch',seconds:4,pose(o,t){o.rotation.x=-1.069*(smooth(0,.282,t)-smooth(.696,1,t))}}
}

// The family put the first swallow of spring on a curved runner.
// Rock the toy and the tail traces a diminishing arc over the cradle.
function swallow(f:Finish,p:Place):Keepsake{
  const a=f.paint,t=f.wood,d=new Draw()
  shelf(f,p,.721,blue)
  t.beam([-.396,.77,-.04],[.396,.77,-.04],.348,.098,cedar)
  t.beam([0,.81,-.109],[0,1.321,-.109],.086,.067,walnut)
  for(const s of [-1,1]){
    a.stroke([[0,.801,-.111],[s*.292,.947,-.112],[s*.353,1.187,-.106]],
      [.047,.031,.013],brass,7,6)
    pin(a,s*.353,1.188,-.097,.04,lemon)
  }
  a.stroke([[0,1.306,-.113],[0,1.306,.021]],.044,brass,8,1)
  d.stroke([[-.267,.022,0],[-.073,.03,0],[.11,.093,0],[.274,.184,0],[.364,.194,0]],
    [.041,.119,.14,.083,.053],deep,11,11)
  d.egg([.071,.049,.032],[.15,.092,.109],cream,12,7)
  d.egg([.267,.184,0],[.118,.103,.097],enamel,12,7)
  d.stroke([[.344,.168,0],[.489,.154,0]],[.053,.003],lemon,7,1)
  for(const s of [-1,1]){
    d.egg([.291,.209,s*.089],[.029,.032,.017],ink,8,4)
    d.egg([.297,.22,s*.102],[.009,.01,.008],cream,6,3)
    d.stroke([[-.147,.045,0],[-.376,.055+s*.071,0],[-.586,.134+s*.144,0]],
      [.049,.029,.008],enamel,6,6)
    const tip=V(-.327,.472+.185*s,.135*s)
    lance(d,[.12,.086,.077*s],tip,.114,[-.126,-.039,.039*s],[0,0,s],blue,glaze,8)
    lance(d,[.118,.066,.124*s],tip.clone().add(V(.046,-.078,.006*s)),.051,[-.1,-.066,.023*s],[0,0,s],jade,cream,7)
  }
  pin(d,0,0,.148,.039,brass)
  d.stroke([[0,.039,0],[0,-.211,0]],.014,brass,6,1)
  d.egg([0,-.228,0],[.068,.088,.056],red,9,5)
  f.contact(0,.721,-.041,.537,.269)
  return {paint:d,pivot:[0,1.306,.036],hit:[.061,1.382,.179],label:'Rock the swallow',
    cue:'call',seconds:4.2,pose(o,t){o.rotation.z=-.161+.346*sin(4*TAU*t)*(1-t)**2}}
}

// The seed jars are sorted into lots on one sill. Across the aisle,
// a cutting kept from the last windfall has taken root in a cracked pot.
function nursery(f:Finish,p:Place,i:number){
  const a=f.paint,h=i?.576:.723
  shelf(f,p,h,i?cedar:pine,!!i)
  if(!i){
    for(let j=-1;j<=1;j++){
      const x=j*.453
      jar(a,x,h,.024,j?.326:.533,.171,[jade,clay,glaze][j+1])
      f.contact(x,h,.024,.216,.201)
    }
    return
  }
  const x=.088
  a.stroke([[x,h,0],[x,h+.373,0]],[.146,.211,.194],clay,13,4)
  a.stroke([[x,h+.303,0],[x,h+.365,0]],.219,lemon,12,1)
  a.stroke([[x,h+.364,0],[x,h+.379,0]],.176,walnut,12,1)
  a.stroke([[x,h+.372,0],[.09,h+.644,0],[-.021,h+.932,0],[.092,h+1.11,0]],
    [.037,.021,.014,.011],pine,6,6)
  for(let j=0;j<7;j++){
    const x0=.043+.045*cos(j*1.26),y0=h+.441+.105*j
    const left=j%2?1:-1
    const to=V(x0+left*(.431-.029*j),y0+.103*j-.019*j**1.36, .091*sin(j*2))
    const mid=V((x0+to.x)*.5,(y0+to.y)*.5+.084,.046)
    lance(a,[x0,y0,0],to,.11,[0,.086,.04],front,pine,j%2?sage:glaze,6)
    a.stroke([[x0,y0,.021],mid.clone().setZ(.101),to],.007,sage,4,4)
  }
  for(const s of [-1,1])cup(a,s*.326,.164,0,.136,glaze)
  f.contact(x,h,0,.275,.221)
}

// Two different parts of the clockmaker's bench. The rack stores
// spare wheels. A cloth-bound ledger and two dockets wait for pickup.
function workbench(f:Finish,p:Place,i:number){
  const a=f.paint,t=f.wood,h=.757
  shelf(f,p,h,i?blue:enamel,!!i)
  if(i){
    for(const s of [-1,1])jar(a,s*.416,.165,0,.324,.146,s===1?clay:blue)
    for(let j=0;j<3;j++){
      const x=.233-.127*j,y=h+.047+j*.096
      a.beam([x-.336,y,0],[x+.348,y,0],.444,.093,[red,deep,blue][j])
      a.beam([x-.317,y,.019],[x+.344,y,.019],.421,.066,cream)
      a.beam([x-.32,y,.014],[x-.281,y,.014],.449,.094,brass)
    }
    cup(a,-.579,h,.062,.113,red)
    f.contact(.156,h,.024,.653,.302)
    return
  }
  t.beam([-.878,h+.054,-.044],[.868,h+.054,-.044],.31,.109,cedar)
  for(let k=0;k<3;k++){
    const x=.587*(k-1),r=k===1?.297:.185,y=h+.18+r
    t.beam([x,h+.087,-.165],[x,y+.021,-.165],.077,.076,walnut)
    a.stroke([[x,y,-.17],[x,y,.022]],.039,brass,9,1)
    a.ring([x,y,-.039],front,r,.021,k===2?clay:brass,18,4)
    for(let j=0;j<8;j++){
      const angle=j*TAU/8
      const at=(l:number)=>V(x+l*sin(angle),y+l*cos(angle),-.039)
      a.stroke([at(0),at(r)],.01,brass,4,1,1,false)
      a.stroke([at(r-.008),at(r+.054)],.023,walnut,4,1)
    }
    pin(a,x,y,.017,.051,deep)
  }
}

// The lodge's front windows remain open above a sunlit bench. The
// broad aisle bends off the cross passage towards the shared meal.
function familyTable(f:Finish,p:Place,i:number){
  const a=f.paint,h=i?.394:.751
  shelf(f,p,h,red,true)
  if(i){
    for(const s of [-1,0,1]){
      const x=s*.819
      a.egg([x,.438,0],[.409,.089,.304],(u,v)=>tint(s?red:jade,.81+.224*v),12,5)
      for(const j of [-1,1])
        a.egg([x+.206*j,.516,0],[.031,.012,.024],lemon,6,4)
    }
    return
  }
  a.sheet(9,1,(u,v)=>[(u-.5)*2.19,h+.004,v*.729-.352],
    (u,v)=>tint(u===0||u===1?brass:enamel,1-.221*v))
  for(const s of [-1,1]){
    const x=s*.706
    saucer(a,x,h)
    cup(a,x-.206*s,h+.006,-.206,.098,blue)
    for(const j of [0,1])a.stroke([[x-.183,h+.026,.264+j*.041],[x+.174,h+.026,.216+j*.041]],.013,walnut,6,1)
  }
  a.stroke([[0,h+.006,0],[0,h+.184,0]],[.124,.228,.264],clay,14,4)
  a.ring([0,h+.183,0],up,.261,.018,lemon,17,5)
  for(let j=0;j<6;j++){
    const x=.13*sin(j*1.257),z=.13*cos(j*1.257)
    a.egg([j?x:0,h+(j?.207:.306),j?z:0],[.091,.086,.091],j%3?brass:rose,8,5)
  }
  f.contact(0,h+.004,0,.321,.318)
}

function attic(f:Finish,p:Place,i:number){
  const {wood:t,paint:a}=f
  if(i){
    // Shallow airing rail fitted below the side window.
    for(const s of [-1,1])t.beam([s*.632,0,0],[s*.632,.914,0],.084,.123,cedar)
    t.beam([-.713,.878,0],[.713,.878,0],.201,.084,oak)
    for(const s of [-1,1]){
      a.sheet(10,5,(u,v)=>[s*.301+(u-.5)*.511,.907-v*(s<0?.603:.44),.075+.024*sin(u*8*PI)],
        (u,v)=>tint(v===1?cream:s<0?blue:red,.811+.145*cos(u*8*PI)))
    }
    return
  }
  const {w,d}=p
  f.contact(0,0,0,.712,1.282)
  t.beam([0,.151,.015-d],[0,.151,d-.015],w*2,.301,cedar)
  t.beam([0,.322,-d],[0,.322,d],w*2+.015,.078,oak)
  t.beam([.019-w,.609,-1.134],[w-.019,.609,-1.134],.069,.536,walnut)
  for(const j of [-1,1]){
    a.beam([w,.172,.499*j-.437],[w,.172,.499*j+.437],.028,.197,blue)
    a.egg([w+.035,.177,j*.499],[.036,.047,.075],brass,7,4)
  }
  a.beam([0,.463,-1.105],[0,.463,1.164],.973,.218,cream,up,.89)
  const quilt=(u:number,v:number)=>{
    const b=2*u-1
    return V(.551*b,.639+.018*sin(5*v+2*u)-.248*Math.pow(b,12)+.014*sin(29*v),-.489+1.667*v+.008*sin(5*u+5*v))
  }
  const band=[0,.073,.089,.114,.147,.846,.863,.963,1]
  const dyes=[cream,lemon,blue,glaze,blue,lemon,enamel,deep]
  for(let i=0;i<dyes.length;i++){
    a.sheet(18,i===4?8:1,(u,v)=>quilt(u,mix(band[i],band[i+1],v)),
      (u,v)=>tint(dyes[i],.984+.059*sin(v*15)+.088*cos(u*7*PI)))
  }
  for(const s of [-1,1]){
    const b=quilt(.5,.435).add(V(0,.014,0)),top=quilt(.5+s*.271,.503).add(V(0,.009,0))
    lance(a,b,top,.081,[0,.058,.093],up,lemon,cream,7)
  }
  a.sheet(18,2,(u,v)=>quilt(u,1).setY(mix(quilt(u,1).y,.362,v)),enamel)
  a.egg([-.024,.612,-.779],[.431,.12,.241],(u,v)=>tint(cream,.716+.35*v),14,7)
  const seam=Array.from({length:21},(_,j)=>V(-.024+.431*cos(j*PI*.1),.611,-.779+.241*sin(j*PI*.1)))
  a.stroke(seam,.012,glaze,5,20,1,false)
}

function furnishing(room:TideRoom,f:Finish,p:Place,i:number){
  const make={seed:nursery,clock:workbench,lodge:familyTable,loft:attic}
  make[room.name](f,p,i)
}

// An old woven picture survives in two pieces above the cot and in the
// dining lodge. Build its hills from overlapping bands of thread. A few
// raised seams catch the light without a separate texture or material.
function hangings(f:Finish,r:TideRoom){
  const d=f.paint
  const base=r.v1+.138
  function hang(x:number,y:number,width:number,height:number,color:number){
    const z=base
    y+=r.y
    const l=x-width*.5,h=y+height
    for(const Y of [y,h]){
      f.wood.stroke([[l-.059,Y,z],[l+width+.059,Y,z]],.018,walnut,6,1)
      for(const s of [-1,1]){
        const X=x+s*(width*.5+.053)
        d.sheet(1,1,(u,v)=>[X+.027*(u-v),Y+.027*(u+v-1),z+.019],brass)
      }
    }
    d.sheet(4,3,(u,v)=>[l+u*width,y+v*height,z],
      (u,v)=>tint(color,(.629+.371*sin(v*PI))*(.844+.156*sin(u*PI))))
    for(const t of [y+.046,h-.066])
      d.sheet(1,1,(u,v)=>[l+u*width,t+.016*v,z+.003],brass)
    return (u:number,v:number,dz:number)=>V(l+u*width,y+v*height,z+dz)
  }
  if(r.name==='seed'||r.name==='clock'){
    const young=r.name==='seed'
    for(const s of [-1,1]){
      const p=hang(r.door+(young?1.134:1.278)*s,young?.816:1.019,young?.427:.397,young?1.415:1.269,
        young?pine:deep)
      // Curled pea sprouts, or opposite phases of the moon over waves.
      d.sheet(16,1,(u,v)=>p(.5+.253*cos(TAU*u)*v,.799+.079*sin(TAU*u)*v,.005),young?rose:lemon)
      if(young){
        const stalk=(v:number)=>p(.5+s*.182*sin(7*v),v,.006)
        d.stroke(Array.from({length:8},(_,i)=>stalk(.093+.091*i)),.008,lemon,4,7,1,false)
        for(let j=0;j<4;j++){
          const t=.148+.121*j,x=j%2?s:-s
          lance(d,stalk(t),p(.5+.377*x,t+.16,.008),.039,[.019*x,0,.001],front,glaze,cream,3)
        }
      }else{
        d.sheet(14,1,(u,v)=>p(.5+s*.112+.22*cos(TAU*u)*v,.826+.079*sin(TAU*u)*v,.008),deep)
        for(let j=0;j<5;j++){
          d.sheet(8,1,(u,v)=>p(.071+.858*u,.15+.083*j+.038*sin(u*TAU*s+j*.72)+.018*v,.007),j%2?jade:glaze)
        }
      }
    }
  }else{
    const berth=r.name==='loft'
    const p=berth?hang(-1.583,1.126,1.245,.937,blue):hang(-1.3,.942,3.316,1.327,enamel)
    d.sheet(10,2,(u,v)=>p(.04+.92*u,.2+v*.642,.003),(_,v)=>tint(berth?blue:rose,.77+.5*v))
    d.sheet(20,1,(u,v)=>p(.691+(berth?.107:.061)*cos(TAU*u)*v,.675+.137*sin(TAU*u)*v,.006),cream)
    for(let j=0;j<3;j++){
      const ridge=(u:number)=>.528-.082*j+.076*cos(13*u+j*2)+.044*sin(22*u+j*5)+.015*cos(85*u)
      d.sheet(34,1,(u,v)=>p(.04+.92*u,mix(.177,ridge(u),v),.009+j*.003),
        (_,v)=>tint([glaze,jade,deep][j],.763+.309*v))
    }
    d.sheet(14,1,(u,v)=>p(.04+.92*u,.145+.119*v,.019),(_,v)=>tint(blue,.881+.36*v))
    for(let j=0;j<5;j++){
      d.sheet(1,1,(u,v)=>p(.677+.022*j+(u-.5)*(.113-.016*j),.239-.017*j+.006*v,.022),glaze)
    }
    for(const [x,y] of [[.156,.685],[.255,.739],[.359,.689]]){
      for(const s of [-1,1])d.sheet(3,1,(u,v)=>p(x+u*.049*s,y+.036*sin(PI*u*.71)+.012*v*(1-u),.024),cream)
    }
  }
}


// One amber float per household. Its pool of reflected light is baked
// into the furniture, using the secondary UV gradient of Haven's lamps.
// The title and distant views need no extra light passes or timers.
function floatLamp(f:Finish,p:Place,room:TideRoom){
  const {paint:a}=f
  const x=room.name==='seed'?-.759:room.name==='clock'?-.789:.768
  const y=room.sides?2.233:1.914
  const z=.133
  a.stroke([[x,y+.127,z],[x,y+.219,z],[x,y+.225,-p.d-.11]],.016,walnut,5,2,1,false)
  a.stroke([[x,y-.147,z],[x,y+.142,z]],[.033,.097,.114,.083,.037],
    (_,v)=>v===0||v===1?brass:0xffc45e,8,4)
  return V(p.u+(p.side?p.side*z:x),room.y+y,p.v+(p.side?-p.side*x:z))
}
function eveningLight(group:T.Group,lamps:T.Vector3[]){
  const ramp=new T.DataTexture(new Uint8Array([0,0,0,255,255,255,255,255]),2,1)
  ramp.channel=1
  ramp.minFilter=ramp.magFilter=T.LinearFilter
  ramp.needsUpdate=true
  const surfaces:T.MeshLambertMaterial[]=[]
  const v=V(),n=V(),local=new T.Matrix4(),frame=new T.Matrix4()
  group.updateWorldMatrix(true,true)
  frame.copy(group.matrixWorld).invert()
  group.traverse(o=>{
    if(!(o instanceof T.Mesh)||!(o.material instanceof T.MeshLambertMaterial))return
    const {position,normal,color}=o.geometry.attributes,uv=new Float32Array(position.count*2)
    local.multiplyMatrices(frame,o.matrixWorld)
    const moving=o.parent!==group
    for(let i=0;i<position.count;i++){
      v.fromBufferAttribute(position,i).applyMatrix4(local)
      n.fromBufferAttribute(normal,i).transformDirection(local)
      const lamp=lamps[v.y<tidePlan[1].y?0:v.y<tidePlan[2].y?1:v.y<tidePlan[3].y?2:3]
      v.sub(lamp)
      const r=v.length(),front=moving?.7:.21+.79*Math.max(0,-n.dot(v)/Math.max(.001,r))
      const shine=.12+.49*color.getX(i)+.35*color.getY(i)+.19*color.getZ(i)
      const bounce=front*shine/(1.41+.893*r*r)
      uv[2*i]=.25+.5*Math.min(1,bounce+smooth(.231,.087,r))
      uv[2*i+1]=.5
    }
    o.geometry.setAttribute('uv1',new T.BufferAttribute(uv,2))
    o.material.emissiveMap=ramp
    surfaces.push(o.material)
  })
  const honey=col(0xffb257)
  let phase=-1
  return ()=>{
    if(phase===skyPhase.value)return
    phase=skyPhase.value
    const value=.106+.748*smooth(.32,.931,phase)
    for(const m of surfaces)m.emissive.copy(honey).multiplyScalar(value)
  }
}

// Check the visitor against the same room frame as each action, even
// when a neighbouring window puts the next floor's contents in reach.
export function tideRooms(root:T.Group,w:World):Update{
  const finish=new Finish(),eye=V(),group=at(root)
  group.name='Tide rooms'
  const lamps:T.Vector3[]=[]
  const moves:((dt:number)=>void)[]=[]
  for(const room of tidePlan){
    const [p,...extras]=rooms[room.name],f=new Finish()
    const {paint,pivot,hit,seconds,label,cue,pose}=keepsake(room,f,p)
    lamps.push(floatLamp(f,p,room))
    f.place(finish,p,room.y)
    extras.forEach((q,i)=>{
      const other=new Finish()
      furnishing(room,other,q,i)
      other.place(finish,q,room.y)
    })
    hangings(finish,room)
    const frame=at(group,[p.u,room.y,p.v],p.side*PI/2),anchor=at(frame,hit)
    const part=paint.build(at(frame,pivot),'paint',false)
    part.name='Tide rooms · '+label
    anchor.name=label
    let t=1
    function enabled(){
      if(t<1||!root.visible||!w.root.visible)return false
      root.worldToLocal(w.camera.getWorldPosition(eye))
      return eye.y>=room.y+.62&&eye.y<room.y+room.h&&
        eye.x>=room.u1&&eye.x<=room.u2&&eye.z>=room.v1&&eye.z<=room.v2
    }
    w.addAction({anchor,reach:2.32,radius:.341,label,enabled,use(){
      if(!enabled())return
      t=0
      w.sound(cue,anchor.getWorldPosition(V()))
    }})
    pose(part,0)
    moves.push(dt=>{
      if(t>=1)return
      t=Math.min(1,t+dt/seconds)
      pose(part,t===1?0:t)
    })
  }
  finish.wood.build(group,'wood',false).name='Tide rooms · Cedar'
  finish.paint.build(group,'paint',false).name='Tide rooms · Lacquer'
  finish.shadow.build(group,new T.MeshBasicMaterial({
    side:T.DoubleSide,vertexColors:true,transparent:true,blending:T.MultiplyBlending,
    depthWrite:false,forceSinglePass:true,premultipliedAlpha:true
  }),false,false).name='Tide rooms · Floor wash'
  const pools=eveningLight(group,lamps)
  villagePaint(group)
  return (_,dt)=>{pools();for(const step of moves)step(dt)}
}
