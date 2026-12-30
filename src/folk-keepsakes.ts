import {V,tint,type Draw,type Hue} from './shape.ts'
import {box,flower,lathe,plum,copper,gold,ivory,sea,type Marks} from './luma-draw.ts'
import {line} from './settlement-craft.ts'
import {TAU} from './math.ts'

const {cos,sin,PI}=Math
const oak=0x71412f,leaf=0x558343,apricot=0xf5873e
const up=V(0,1,0)

// Keep the occupation in the silhouette. A visitor should see what is
// being repaired on a bench without text or an extra interaction prompt.
export const keepsakes:Record<string,string>={
  'reed mat weaver':'loom','net mender':'net','dye keeper':'dyes','thread runner':'spools',
  'citrus grower':'oranges','marmalade cook':'preserves','bee tender':'honey',
  'shell inlayer':'inlay','hull carpenter':'hull','weather reader':'gauge','coastal pilot':'sail',
  'lamp warden':'lights','glass cutter':'glass','seed librarian':'seeds','field surveyor':'survey',
  'seedling keeper':'sprouts','clay artist':'clay','tile painter':'tiles','retired coxswain':'skiff',
  'bread baker':'loaves','mill keeper':'flour','pastry apprentice':'buns','tree surgeon':'graft',
  'blossom keeper':'flowers','soil reader':'soil','map painter':'chart','bookbinder':'books',
  'ferry bell tuner':'chimes',potter:'pots','bell caster':'bell','turtle keeper':'turtle',
  'tide recorder':'tide','tea blender':'tea','orchard keeper':'fruit',herbalist:'herbs',
  'telescope maker':'lens'
}

export function vessel(d:Draw,x:number,y:number,z:number,r:number,h:number,paint:Hue){
  lathe(d,x,y,z,[[r*.64,0],[r,h*.48],[r*.73,h*.81],[r*.69,h],[r*.55,h],[r*.49,h*.66],[0,h*.61]],
    (u,v)=>v>.74?oak:v>.48?gold:tint(paint,.71+.27*v+.1*sin(TAU*u)),9)
}

export function sprig(d:Draw,x:number,y:number,z:number,r:number,bloom:boolean){
  for(let i=0;i<7;i++){
    const a=i*2.39,h=r*(1.16-.106*i),l=r*(.14+.099*i)
    d.sheet(2,3,(u,v)=>{
      const w=(u-.5)*r*(.022+.342*sin(PI*v)),reach=l*v
      return [x+sin(a)*reach+cos(a)*w,y+h*(v+.23*sin(PI*v))+(u===.5?.034:0)*sin(PI*v),z+cos(a)*reach-sin(a)*w]
    },(u,v)=>tint(i%2?leaf:0x9eaf45,.51+.49*v+.25*u))
  }
  if(bloom){
    line(d,[[x,y,z],[x+r*.16,y+r*1.1,z+.02]],.009,leaf)
    flower(d,x+r*.16,y+r*1.1,z+.02,r*.36,0xff9568)
  }
}

// One little cabinet at each resident's desk. The leg braces and the
// seam between the storage doors are readable from the opposite wall.
export function worktop(b:Marks,job:string,paint:number,trim:number){
  const d=b.mass,t=b.trim,kind=keepsakes[job]
  box(d,0,.08,0,1.14,.16,.4,plum)
  box(d,0,.39,0,1.2,.52,.44,oak)
  for(const s of [-1,1]){
    box(t,s*.293,.392,.227,.558,.45,.026,paint)
    box(t,s*.293,.386,.25,.466,.363,.026,tint(paint,.72))
    box(t,s*.126,.49,.27,.084,.041,.047,gold)
  }
  box(d,0,.694,0,1.27,.089,.54,copper)
  box(t,0,.66,.268,1.24,.022,.012,ivory)
  const y=.74
  const book=(x:number,h:number,w:number,c:number)=>{
    box(t,x,y+h/2,-.043,w,h,.243,c)
    for(const f of [.12,.82])box(t,x,y+h*f,.081,w*.93,.018,.012,gold)
    box(t,x,y+h-.01,-.043,w-.021,.025,.207,ivory)
  }
  const pot=(x:number,h:number,c:number)=>vessel(t,x,y,-.056,.129,h,c)
  const brush=(x:number)=>{
    pot(x,.205,sea)
    for(let i=-1;i<=1;i++){
      const end=V(x+i*.148,y+.45+i*.029,-.079+i*.037)
      line(t,[[x,y+.14,-.059],end],.013,copper,5)
      t.egg(end,[.024,.064,.023],i?plum:ivory,5,3)
    }
  }
  function leaves(x:number,h:number,bloom:boolean){
    pot(x,.196,x===0?paint:trim)
    sprig(t,x,y+.159,-.056,h,bloom)
  }
  if(kind==='loom'||kind==='net'||kind==='honey'){
    for(const s of [-1,1]){
      box(d,s*.357,y+.28,-.05,.05,.56,.059,oak)
      box(d,0,y+.29+s*.222,-.056,.818,.054,.057,copper)
    }
    if(kind==='honey'){
      for(let j=-1;j<=1;j++)for(let i=-2;i<=2;i++){
        const x=i*.127+.035*(j%2),h=y+.29+j*.117
        t.sheet(6,1,(u,v)=>[x+.071*sin(TAU*u+PI/6),h+.071*cos(TAU*u+PI/6),-.068+v*.051],
          (_,v)=>v?gold:oak)
        t.sheet(6,1,(u,v)=>[x+.071*v*sin(TAU*u+PI/6),h+.071*v*cos(TAU*u+PI/6),-.05],i%2?apricot:0xfeb936)
      }
    }else{
      if(kind==='loom')box(t,0,y+.209,-.032,.6,.248,.017,paint)
      for(let i=-3;i<=3;i++){
        const x=.087*i,h=y+.29+.056*i
        if(kind==='loom'){
          line(t,[[x,y+.071,-.023],[x,y+.51,-.023]],.007,ivory)
          line(t,[[-.353,h,-.019],[0,h-.014,-.014],[.353,h,-.019]],.009,i%2?trim:ivory)
        }else{
          for(const s of [-1,1])line(t,[[x-.087*s,y+.071,-.023],[x+.087*s,y+.51,-.023]],.006,ivory)
          if(i%2===0)t.egg([x,y+.085,.005],[.027,.057,.026],apricot,6,3)
        }
      }
      t.egg([.281,y+.055,.124],[.131,.033,.04],oak,8,4)
      t.egg([.281,y+.059,.124],[.062,.038,.042],trim,7,4)
    }
  }else if(kind==='dyes'||kind==='spools'||kind==='preserves'||kind==='flour'||kind==='soil'){
    for(let i=-1;i<=1;i++){
      const x=.342*i,h=.262+.051*i,c=[paint,trim,sea][i+1]
      if(kind==='spools'){
        lathe(t,x,y,0,[[.131,0],[.131,.045],[.097,.045],[.097,h],[.131,h],[.131,h+.034],[0,h+.034]],
          (_,v)=>v>.32&&v<.667?c:copper,9)
        for(const f of [.34,.58,.8])t.ring([x,y+h*f,0],up,.098,.006,ivory,8,3)
      }else{
        const tone=kind==='preserves'?apricot:kind==='flour'?ivory:kind==='soil'?tint(oak,1+.55*i):c
        vessel(t,x,y,0,.148,h,tone)
        lathe(t,x,y+h,0,[[.119,0],[.097,.044],[0,.044]],kind==='preserves'?c:gold,8)
        if(kind==='preserves')t.sheet(12,2,(u,v)=>{
          const r=.114+.031*v
          return [x+r*sin(TAU*u),y+h+.029-.08*v+.009*cos(31*u),r*cos(TAU*u)]
        },i%2?ivory:trim)
        if(kind==='flour')line(t,[[x-.105,y+h*.36,.082],[x+.114,y+h*.81,.082]],.011,c,5)
        else box(t,x,y+h*.47,.148,.132,.065,.012,ivory)
      }
    }
  }else if(kind==='oranges'||kind==='fruit'||kind==='loaves'||kind==='buns'){
    const bread=kind==='loaves'||kind==='buns'
    lathe(t,0,y,0,[[.29,0],[.492,.158],[.452,.158],[.28,.029],[0,.029]],copper,12,.46)
    for(let i=0;i<6;i++){
      const x=i<3?(i-1)*.227:(i-4)*.181
      const h=y+(i<3?.135:.26)
      t.egg([x,h,i<3?.05:-.057],[.114,.098,kind==='loaves'?.19:.107],
        (u,v)=>tint(bread?0xe99244:kind==='fruit'?0xa4b637:apricot,.63+.55*v),8,5)
      const z=i<3?.05:-.057
      if(bread)box(t,x,h+.094,z,.105,.014,.024,ivory)
      else line(t,[[x,h+.08,z],[x+.043,h+.133,z+.02]],.019,leaf,5)
    }
  }else if(kind==='sail'||kind==='hull'||kind==='skiff'||kind==='turtle'){
    // Half model of the vessel at the wharf, displayed on two cradles.
    for(const s of [-1,1])box(d,s*.206,y+.064,0,.052,.128,.29,oak)
    if(kind==='turtle'){
      t.egg([0,y+.19,0],[.326,.181,.205],paint,12,5)
      t.egg([.362,y+.174,.012],[.117,.1,.1],0x80a65a,8,4)
      for(const s of [-1,1])t.egg([s*.213,y+.128,.108],[.095,.047,.137],leaf,7,4)
      t.egg([.398,y+.2,.105],[.018,.018,.012],plum,6,3)
    }else{
      t.sheet(10,6,(u,v)=>[u-.5,y+.182+.125*cos(PI*v*2)+.155*(2*u-1)**2,.183*sin(TAU*v)*sin(u*PI)],
        (_,v)=>v<.26||v>.74?paint:copper)
      if(kind==='sail'){
        line(t,[[.007,y+.235,0],[.007,y+.714,0]],.016,oak)
        for(const s of [-1,1])t.sheet(3,2,(u,v)=>[s*(.024+u*.298*(1-.98*v)),y+.346+.319*v,.068*sin(PI*u)],s<0?ivory:trim)
      }else if(kind==='skiff'){
        for(const s of [-1,1]){
          line(t,[[s*.42,y+.031,.174],[-s*.384,y+.419,.17]],.019,oak,6)
          line(t,[[s*.425,y+.036,.174],[s*.246,y+.119,.173]],.042,trim,6)
        }
      }else brush(-.508)
    }
  }else if(kind==='lights'||kind==='bell'||kind==='chimes'){
    for(const s of [-1,1])box(d,s*.43,y+.32,0,.052,.64,.075,oak)
    box(d,0,y+.617,0,.98,.063,.082,copper)
    const n=kind==='bell'?0:1
    for(let i=-n;i<=n;i++){
      const x=.254*i,h=y+.356+i*.071,r=n?.108:.217
      line(t,[[x,y+.61,0],[x,h-.132,0]],.013,plum)
      if(kind==='lights')b.lamp.egg([x,h,0],[r,.135,r],ivory,9,4)
      else lathe(t,x,h,0,[[r,-.13],[r*.86,-.089],[r*.71,.025],[r*.42,.085],[0,.109]],gold,10)
      t.egg([x,h-.143,0],[.037,.041,.036],copper,6,3)
    }
  }else if(kind==='gauge'||kind==='tide'){
    // Barometer and tide clock. The inner blue sweep is the flood, not
    // lettering; both instruments remain legible in the warm dusk light.
    const x=-.11,h=y+.32
    box(d,x,y+.051,0,.624,.102,.272,oak)
    line(t,[[x,h,-.077],[x,h,.057]],.274,copper,18)
    line(t,[[x,h,.057],[x,h,.076]],.234,kind==='tide'?sea:ivory,18)
    for(let j=0;j<12;j++){
      const a=j*PI/6
      line(t,[[x+.191*cos(a),h+.191*sin(a),.082],[x+.218*cos(a),h+.218*sin(a),.082]],.011,
        kind==='tide'?gold:plum,4)
    }
    line(t,[[x+.024,h-.035,.086],[x-.114,h+.139,.086]],.013,kind==='tide'?ivory:apricot,6)
    if(kind==='tide'){
      t.sheet(10,2,(u,v)=>[x+(u-.5)*.334,h-.115+.082*v+.024*sin(11*u),.086],ivory)
      book(.287,.398,.061,sea)
      book(.356,.343,.063,trim)
    }else vessel(t,.36,y,-.034,.114,.381,0x87c7cf)
  }else if(kind==='lens'||kind==='survey'){
    for(const x of [-.228,.228])line(t,[[x,y,.128],[0,y+.278,0],[x,y,-.128]],.026,oak,5)
    line(t,[[-.352,y+.224,0],[.388,y+.452,0]],.084,kind==='lens'?sea:paint,9)
    for(const s of [-1,1])line(t,[[s*.303,y+.333+s*.092,0],[s*.372,y+.333+s*.116,0]],.098,gold,10)
    line(t,[[.375,y+.448,0],[.389,y+.452,0]],.078,0x64b7c1,10)
    if(kind==='survey')t.ring([0,y+.213,0],up,.142,.024,trim,12,4)
    book(-.51,.31,.083,sea)
  }else if(kind==='tiles'||kind==='glass'||kind==='inlay'||kind==='chart'){
    const c=kind==='glass'?0x81c4bc:kind==='chart'?ivory:paint
    box(t,-.142,y+.246,-.065,.648,.49,.046,oak)
    box(t,-.142,y+.254,-.036,.583,.432,.031,c)
    if(kind==='chart'){
      t.sheet(15,1,(u,v)=>{
        const a=TAU*u,r=v*(.162+.032*sin(5*a))
        return [-.142+r*cos(a),y+.251+r*sin(a)*.827,-.011]
      },leaf)
      line(t,[[-.35,y+.095,0],[-.25,y+.23,0],[-.104,y+.194,0],[.048,y+.408,0]],.012,sea,4)
    }else if(kind==='glass'){
      for(const s of [-1,1])line(t,[[-.397,y+.256+s*.164,-.012],[.112,y+.256-s*.164,-.012]],.016,ivory)
      t.ring([-.142,y+.253,-.014],[0,0,1],.144,.017,gold,10,4)
    }else flower(t,-.142,y+.253,-.019,.17,ivory,kind==='inlay'?9:5)
    brush(.417)
  }else if(kind==='sprouts'||kind==='flowers'||kind==='herbs'){
    for(let j=-1;j<=1;j++)leaves(j*.372,j===0?.36:.187,kind==='flowers'||kind==='herbs'&&j===0)
  }else if(kind==='tea'){
    leaves(-.358,.271,false)
    vessel(t,.025,y,0,.163,.276,trim)
    lathe(t,.025,y+.272,0,[[.139,0],[.082,.056],[0,.056]],paint,9)
    for(const s of [-1,1])vessel(t,.376,y,s*.107,.086,.125,ivory)
  }else if(kind==='graft'){
    vessel(t,0,y,0,.225,.197,trim)
    line(t,[[0,y+.162,0],[-.083,y+.307,0],[.094,y+.493,0]],.044,oak)
    for(const s of [-1,1]){
      line(t,[[-.029,y+.363,0],[s*.235,y+.47,0]],.023,copper)
      t.egg([s*.257,y+.48,0],[.196,.109,.154],leaf,8,5)
    }
    t.egg([.053,y+.593,0],[.174,.111,.158],0x8caa41,8,5)
  }else if(kind==='clay'||kind==='pots'){
    pot(-.254,.416,paint)
    pot(.056,.292,trim)
    pot(.348,.224,sea)
    if(kind==='clay')brush(-.515)
    else t.ring([-.373,y+.239,-.056],[0,0,1],.084,.021,paint,8,4)
  }else{
    for(let i=0;i<5;i++)book(-.43+i*.117,.315+.036*(i%3),.109,[trim,sea,copper,ivory,paint][i])
    if(kind==='seeds'){
      pot(.381,.186,trim)
      sprig(t,.381,y+.155,-.056,.211,false)
    }else brush(.381)
  }
}
