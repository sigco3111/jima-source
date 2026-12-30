import {MeshLambertMaterial} from 'three'
import {at,tint,material,type Draw} from './shape.ts'
import {Marks,box,place,lathe,lantern,flower,plum,copper,gold,ivory,sea} from './luma-draw.ts'
import {mount,line} from './settlement-craft.ts'
import {villagePaint} from './village-paint.ts'
import {skyPhase} from './atmosphere.ts'
import {distanceFade} from './visibility.ts'
import {folkDyes} from './folk-roof.ts'
import {bankExposure,folkSites} from './folk-sites.ts'
import {folkHomes,folkPoint,bedroomHalf,type FolkHome,type FolkRoom} from './folk-plan.ts'
import {folkBlock} from './folk-floor.ts'
import {folkLook} from './folk-looks.ts'
import {worktop,vessel,sprig} from './folk-keepsakes.ts'
import roster from './haven-folk.json' with {type:'json'}
import type {World,Update} from './world.ts'

const {PI,cos,sin,min,abs}=Math
const oak=0x774131,larch=0xaa5a35,reed=0xeab362
const sides=[-1,1]

// Low pile with a dark woven selvedge. Raised outlines would catch the
// shadows of the residents' feet and make the mats look like steps.
function mat(d:Draw,x:number,z:number,w:number,l:number,paint:number,trim:number){
  d.sheet(1,20,(u,v)=>[x+(u-.5)*w,.013,z+(.5-v)*l],
    (u,v)=>v===0||v===1?oak:v===.05||v===.95?trim:tint(paint,.81+.14*u+.09*cos(44*v)))
  for(const s of sides){
    d.sheet(1,1,(u,v)=>[x+s*(w*.5-.033)+.029*(u-.5),.017,z+(.5-v)*l],trim)
    // Chain of split diamonds. Their tips taper into the weft.
    for(const f of [-1,0,1]){
      const cx=x+f*w*.245,cz=z+s*l*.334
      for(const side of sides)d.sheet(2,1,(u,v)=>[cx+(u-.5)*.19*w,.017,
        cz+side*((u===.5?.044:0)*l+.014*v)],trim)
    }
  }
}

// Shoji-like wood and lime dividers. The dyed lintel is over the entire
// clear opening. The threshold and the bedroom axis stay level and open.
function partition(b:Marks,h:FolkHome,r:FolkRoom,cloth:number,trim:number){
  const d=b.mass,t=b.trim,x=r.x,z=r.door,q=(r.right-r.left)*.5
  const [,paint,lime]=folkDyes[h.site]
  const w=q-bedroomHalf
  if(r.room!==0){
    box(d,r.left,1.44,r.z,.105,2.88,z-h.back,lime,.61)
    box(d,r.left,.09,r.z,.143,.18,z-h.back,oak)
    box(t,r.left,2.72,r.z,.164,.18,z-h.back,larch)
  }
  for(const s of sides){
    const a=x+s*(q-w*.5)
    box(d,a,1.44,z,w,2.88,.105,lime,.62)
    box(d,a,.101,z,w,.202,.14,oak)
    box(d,x+s*(bedroomHalf+.042),1.081,z,.106,2.162,.153,oak)
    box(t,x+s*(bedroomHalf+.067),1.071,z,.04,2.142,.173,larch)
    box(t,a,.879,z,w,.061,.118,paint)
  }
  box(d,x,2.505,z,bedroomHalf*2,.75,.105,lime)
  box(d,x,2.195,z,bedroomHalf*2+.388,.13,.211,oak)
  box(d,x,2.73,z,2*q,.149,.186,larch)
  for(const s of sides){
    t.sheet(8,6,(u,v)=>[x+s*(.612-.599*u),2.154+.493*v+.022*(1-v)*sin(PI*u),
      z+.152+.026*cos(12*u+v)*(1-v)],(u,v)=>tint(v===1/6?trim:cloth,.87+.19*cos(12*u+v)))
  }
  box(t,x,2.647,z+.059,1.426,.05,.225,copper)
}

function bed(b:Marks,w:number,cloth:number,trim:number,style:number){
  const d=b.mass,t=b.trim
  box(d,0,.12,0,w-.109,.24,1.98,oak,.53)
  box(d,0,.24,0,w,.092,2.12,larch)
  box(d,0,.382,-1.026,w,.764,.077,oak)
  box(t,0,.726,-1.026,w+.052,.064,.107,copper)
  box(t,0,.603,-.979,w-.09,.129,.026,cloth)
  box(d,0,.35,-.031,w-.099,.141,1.928,ivory)
  d.egg([0,.464,-.748],[w*.406,.106,.202],ivory,12,6)
  // The stripes, cuff and hanging edges all follow one folded surface.
  d.sheet(12,14,(u,v)=>{
    const side=u===0||u===1,foot=v===1
    const x=side?(u-.5)*(w+.027):(u-.5)*1.2*(w-.042)
    const y=.486-((side||foot)?.198:0)+.012*cos(28*u+v*6)
    return [x,y,foot?1.074:-.53+v*1.637+.013*sin(7*u)]
  },(u,v)=>{
    const row=Math.round(v*14),band=row===1||row===12||style===1&&row===6||style===2&&row===9
    return tint(row===0?ivory:band?trim:cloth,.87+.15*cos(31*u+v*6))
  },undefined,true)
  for(const s of sides){
    box(t,s*(w*.5-.045),.128,0,.039,.138,1.815,larch)
    for(const z of [-.434,.434])box(t,s*(w*.5-.022),.129,z,.03,.044,.149,gold)
  }
}

// In the broad rooms the back wall also takes a window seat, a patchwork
// wall hanging and a tool bench beside the daylight. None project into
// the central walk from the passage.
function windowSeat(b:Marks,h:FolkHome,r:FolkRoom,s:number,cloth:number,trim:number){
  const d=b.mass,t=b.trim,x=r.x,z=h.back+.408,half=(r.right-r.left)*.5
  box(d,x,.216,z,1.612,.432,.51,oak)
  box(d,x,.433,z,1.677,.095,.557,copper)
  for(const a of sides){
    const c=x+a*.397
    box(t,c,.237,z+.262,.742,.257,.026,larch)
    box(t,c,.237,z+.294,.151,.052,.05,gold)
    d.egg([c,.51,z],[.409,.088,.242],a===s?cloth:trim,10,4)
  }
  folkBlock(h.home,x-.839,x+.839,z-.28,z+.28)
  for(const a of sides){
    const u=x+a*(half-.895),v=h.back+.111
    const c=a===s?cloth:trim
    line(t,[[u-.491,2.328,v],[u+.491,2.328,v]],.033,larch,7)
    t.sheet(6,7,(p,q)=>[u+(p-.5)*.775,1.565+.764*q-.176*(1-q)**6*sin(PI*p),v+.019+.01*cos(13*p)],
      (p,q)=>tint(q===1/7||q===6/7?ivory:c,.76+.19*sin(12*p)+.18*q))
    flower(t,u,1.927,v+.057,.236,tint(a===s?trim:cloth,1.24),5+h.home%4)
  }
  if(h.roomCount===1){
    const u=x-s*(half-.447),v=r.z+.212
    vessel(d,u,0,v,.308,.564,trim)
    sprig(t,u,.488,v,.529,true)
    folkBlock(h.home,u-.303,u+.303,v-.303,v+.303)
  }
}

function bedroom(b:Marks,h:FolkHome,r:FolkRoom){
  const i=roster.findIndex(p=>p.home===h.home&&p.room===r.room)
  const {cloth,trim}=folkLook(i)
  partition(b,h,r,cloth,trim)
  const half=(r.right-r.left)*.5,s=(i+h.level)%2?-1:1
  const w=min(1.254,half-.495),x=r.x+s*(half-.133-w*.5),z=h.back+1.267
  place(b,x,z,0,()=>bed(b,w,cloth,trim,i%3))
  folkBlock(h.home,x-w*.5,x+w*.5,z-1.065,z+1.075)
  if(half>2){
    const x=r.x-s*(half-.895),z=h.back+.454
    place(b,x,z,0,()=>worktop(b,roster[i].job,cloth,trim))
    folkBlock(h.home,x-.635,x+.635,z-.277,z+.277)
    windowSeat(b,h,r,s,cloth,trim)
  }else{
    const desk=r.x-s*(half-.443)
    place(b,desk,r.z,s*PI*.5,()=>worktop(b,roster[i].job,cloth,trim))
    folkBlock(h.home,desk-.277,desk+.277,r.z-.635,r.z+.635)
  }
  mat(b.trim,r.x,r.z+.141,min(1.292,half-.55),r.door-h.back-.496,cloth,trim)
  lantern(b,r.x-s*.293,2.412,r.z,.63,0xffda75)
}

function kitchen(b:Marks,w:number,paint:number,accent:number){
  const d=b.mass,t=b.trim,n=w<2?3:5
  box(d,0,.084,0,w-.121,.168,.492,plum)
  box(d,0,.461,0,w-.07,.62,.553,oak)
  box(d,0,.804,0,w,.087,.648,larch)
  for(let i=0;i<n;i++){
    const width=(w-.132)/n,x=(i+.5-n*.5)*width
    box(t,x,.46,.281,width-.029,.556,.038,paint)
    box(t,x,.442,.307,width-.088,.409,.017,tint(paint,.69))
    box(t,x,.588,.323,.079,.043,.043,gold)
  }
  const hearth=.5*w-.35
  lathe(d,hearth,.848,0,[[.236,0],[.198,.102],[0,.102]],plum,10)
  lathe(t,hearth,.95,0,[[.131,0],[.19,.087],[.168,.182],[.206,.204],[.09,.249],[0,.249]],
    (_,v)=>v===.6?copper:sea,10)
  line(t,[[hearth-.179,1.108,0],[hearth-.132,1.309,0],[hearth+.132,1.309,0],[hearth+.179,1.108,0]],.021,oak)
  line(t,[[hearth-.13,1.064,.071],[hearth-.225,1.091,.096],[hearth-.293,1.202,.103]],.047,sea,8)
  lathe(t,hearth,1.186,0,[[.046,0],[.047,.053],[0,.059]],oak,8)
  const vase=-w*.5+.304
  vessel(t,vase,.848,0,.193,.268,accent)
  sprig(t,vase,1.059,0,.372,true)
  for(let i=0;i<n-2;i++)vessel(t,vase+.417+i*.356,.848,-.057,.123,.227+(i%2)*.093,i%2?paint:ivory)
  if(n>3){
    for(let i=0;i<3;i++)lathe(t,.49,.85+.043*i,0,[[.089,0],[.182,.107],[.156,.107],[.057,.033],[0,.033]],i%2?ivory:accent,10)
    t.sheet(4,7,(u,v)=>[.617+(u-.5)*.31,.862-Math.max(0,v-.303)*.506,
      min(v*1.205,.38)+.015*cos(u*9)],(u,v)=>tint(v===6/7?accent:ivory,.84+.17*cos(u*9)))
  }
}

// A family print on the wall *between* bedroom doors. Each household
// keeps a different view of the stacks off the strand, from dawn to dusk.
function shorePrint(t:Draw,h:FolkHome,paint:number,accent:number){
  const first=t.pos.length
  const x=h.roomCount%2?h.half/min(3,h.roomCount+1):0,z=h.rooms[0].door+.079
  const dusk=h.home%3===0,rose=h.home%3===1,sign=h.home%2?1:-1
  const sky=dusk?0x414d83:rose?0xd97253:0x388ba8
  const light=dusk?0xf2a674:rose?0xffdc89:0xffebc4
  const shore=dusk?0x2b365c:rose?0x773949:0x15526a
  box(t,x,1.683,z,1.025,1.36,.034,paint)
  for(const s of sides){
    box(t,x,1.683+.686*s,z+.01,1.148,.045,.058,oak)
    box(t,x,1.683+.591*s,z+.019,1.025,.022,.017,accent)
    for(const q of sides)box(t,x+.574*q,1.683+.686*s,z+.01,.048,.061,.072,gold)
  }
  t.sheet(1,1,(u,v)=>[x+(u-.5)*.906,1.149+1.071*v,z+.024],ivory)
  t.sheet(1,2,(u,v)=>[x+(u-.5)*.858,1.168+1.033*v,z+.028],(_,v)=>v===0?sea:v===.5?light:sky)
  const sun=x+.19*sign,cy=1.912+.059*cos(4*h.home)
  t.sheet(16,1,(u,v)=>[sun+.138*cos(PI*u),cy+(.001+.137*sin(PI*u))*(1-2*v),z+.031],ivory)
  for(let i=0;i<3;i++){
    const p=(.11+.155*i)*sign,hill=.115+.047*i
    t.sheet(24,1,(u,v)=>{
      const u0=u-.5,q=u0+p+.036*sin(8*u+h.home)
      const height=.068*(2-i)+hill*(.32+.24*cos(u*20+i)+2.14*Math.exp(-122*q*q))
      return [x+.858*u0,1.399+v*height,z+.034+.004*i]
    },(u,v)=>tint(shore,(1.82-.51*i)*(.8+.24*v)))
  }
  for(let i=0;i<8;i++){
    t.sheet(1,1,(u,v)=>[sun+.043*sin(i*12)+(.31-.029*i)*(u-.5),
      1.365-.024*i+.009*v,z+.045],i%2?light:ivory)
  }
  for(let i=0;i<3;i++){
    t.sheet(4,1,(u,v)=>[x-sign*(.12*i-.014)+.134*(u-.5),1.923+.068*i+
      .034*abs(sin(PI*(u-.5)))+v*(.017-.015*abs(2*u-1)),z+.046],shore)
  }
  // Narrow four-bedroom bays only have 90 cm between overhanging
  // lintels. Reduce the whole print, keeping the moon round.
  const clear=2*h.half/h.roomCount-2*bedroomHalf-.388
  const scale=min(1,(clear-.075)/1.196)
  if(scale<1)for(let j=first;j<t.pos.length;j+=3){
    t.pos[j]=x+(t.pos[j]-x)*scale
    t.pos[j+1]=1.683+(t.pos[j+1]-1.683)*scale
  }
}

function table(b:Marks,w:number,n:number,paint:number,accent:number){
  const d=b.mass,t=b.trim
  mat(t,0,0,w+.131,1.339,paint,reed)
  box(d,0,.401,0,w,.077,.65,larch)
  box(d,0,.341,0,w-.103,.073,.55,oak)
  box(t,0,.443,0,w+.006,.008,.296,accent)
  for(const s of sides){
    box(t,0,.448,s*.122,w,.004,.013,ivory)
    // Share a plate of island citrus at each end, clear of the cups.
    const x=s*(w*.5-.176)
    t.sheet(10,2,(u,v)=>[x+.131*v*cos(2*PI*u),.448+.028*v*v,.095*v*sin(2*PI*u)],
      (_,v)=>v?ivory:sea)
    for(const a of sides){
      const p=x+.049*a
      t.egg([p,.506,0],[.053,.045,.052],a>0?0xed6622:0xffad28,7,4)
      t.sheet(2,1,(u,v)=>[p+.066*a*u,.551+.018*sin(PI*u),(.003+.043*sin(PI*u))*(v-.5)],0x528044,undefined,a>0)
    }
  }
  for(const s of sides)for(const a of sides)box(d,s*(w*.5-.143),.16,a*.211,.088,.32,.091,oak)
  for(let j=0;j<n;j++){
    const s=j%2===0?-1:1,x=n<3||n===3&&j===1?0:(j<2?-.235:.235)*w
    d.egg([x,.079,s*.517],[.298,.075,.172],paint,8,4)
    vessel(t,x,.441,s*.213,.072,.096,ivory)
  }
  vessel(t,0,.447,0,.118,.184,sea)
  lantern(b,0,2.291,0,.797,0xffdd89)
}

function furnish(h:FolkHome){
  const b=new Marks(),small=h.site>=4
  for(const r of h.rooms)bedroom(b,h,r)
  const [,paint,,accent]=folkDyes[h.site]
  shorePrint(b.trim,h,paint,accent)
  const s=h.home%2?1:-1,tx=s*(small?2.059:2.97),tz=small?1.672:1.217,tw=small?1.132:h.roomCount>2?1.94:1.498
  place(b,tx,tz,0,()=>table(b,tw,h.roomCount,paint,accent))
  folkBlock(h.home,tx-tw*.5,tx+tw*.5,tz-.673,tz+.673)
  const kx=-s*(small?2.144:3.312),kz=h.front-.557,kw=small?1.679:2.962
  place(b,kx,kz,PI,()=>kitchen(b,kw,paint,accent))
  folkBlock(h.home,kx-kw*.5,kx+kw*.5,kz-.324,kz+.324)
  return b
}

export function folkInteriors(w:World):Update{
  const paint=material('paint'),lamp=material('sun')
  const rooms=folkHomes.map(h=>{
    const b=furnish(h),root=at(w.root,folkPoint(h.home,0,0),folkSites[h.site].angle)
    root.name='Haven household '+h.home
    const near=at(root)
    mount(root,b.mass,paint,'Cedar bedsteads and partitions',false)
    mount(near,b.trim,paint,'Household work and table settings',false)
    mount(near,b.lamp,lamp,'Paper lights',false,false)
    villagePaint(root)
    return {p:root.position,h,c:cos(root.rotation.y),s:sin(root.rotation.y),
      detail:distanceFade(near,23,32),visible:distanceFade(root,42,54)}
  })
  return (_time,_dt,eye)=>{
    lamp.color.setScalar(.862+.43*skyPhase.value)
    if(paint instanceof MeshLambertMaterial)paint.emissive.setRGB(.053,.019,.006).multiplyScalar(skyPhase.value)
    const exposure=bankExposure(eye.x,eye.z)
    for(const room of rooms){
      const {h,p,c,s}=room,x=eye.x-p.x,z=eye.z-p.z,y=abs(eye.y-p.y-1.45)
      // Within the footprint, solid floorboards cover every line of
      // sight to furnishings on the other storeys. The exterior flight
      // stays outside this test, so it sees all the open windows.
      const v=x*s+z*c
      const hidden=y>1.74&&abs(x*c-z*s)<h.half-.1&&v>h.back+.1&&v<h.front
      const d=hidden?Infinity:Math.sqrt(x*x+z*z+y*y)
      if(room.visible(d,exposure))room.detail(d,exposure)
    }
  }
}
