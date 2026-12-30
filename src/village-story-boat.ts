import {CanvasTexture,FrontSide,SRGBColorSpace,type Group} from 'three'
import {at,Draw,V,col,tint,material,type Hue} from './shape.ts'
import {arc,face,line,mount} from './settlement-craft.ts'
import {skyPhase} from './atmosphere.ts'
import {TAU,mix,random,smooth} from './math.ts'

const oak=0x733829,cedar=0xc66836,night=0x27304a,brass=0xdf9039,wire=0xffce76
const cream=0xffedbb,mint=0x91ffed
const {sin,cos,PI}=Math
const half=.442,height=1.137,r=.356,front=.428
export const watchLantern={x:1.075,y:height,z:front+.04} as const
export const sailNote=['Grandma, you can sleep now.','I’m tall enough to light it.'] as const
const point=(a:number,d:number,z:number)=>V(d*cos(a),d*sin(a),z)

// One turned section per bezel, including the return into its bearing.
// The thin reflected edges live on the surface rather than coplanar hoops.
function turn(d:Draw,x:number,y:number,n:number,section:[number,number,number][]){
  const last=section.length-1
  const row=(v:number)=>section[Math.round(v*last)]
  d.sheet(n,last,(u,v)=>{
    const [radius,z]=row(v)
    return point(u*TAU,radius,z).add(V(x,y,0))
  },(u,v)=>tint(row(v)[2],.91+.16*sin(TAU*u)+.13*cos(3*TAU*u)),undefined,true)
}
function stud(d:Draw,p:ReturnType<typeof V>,size:number){
  const i=d.add(p.clone().add(V(0,0,.45*size)),cream)
  for(let j=0;j<=6;j++){
    const k=d.add(p.clone().add(point(TAU*j/6,size,0)),j<3?wire:0xb66933)
    if(j)d.indices.push(i,k-1,k)
  }
}

// The high bow and stern are carved from the
// same stock as the keel. Only the two round leaves can turn.
function hull(d:Draw,trim:Draw){
  const rail=(s:number,u:number,v:number)=>{
    const x=2*u-1
    return V(x*(.94+.421*v),.508+.984*v+(.42-.21*v)*x**4,
      s*(.014+(.335+.03*sin(v*PI))*(1-x**4)*sin(v*2.05)**.53))
  }
  const planks=[0x682f27,0xa4482a,0xc7683b,0x9e4126,0xb15036]
  for(const s of [-1,1]){
    for(const [j,c] of planks.entries()){
      d.sheet(16,2,(u,v)=>rail(s,u,(j+v)/5),(u,v)=>tint(c,.71+.19*v+.17*sin(PI*u)))
      line(d,arc(16,u=>rail(s,u,(j+1)/5)),j===4?.042:.013,j===4?wire:oak)
    }
    line(d,arc(16,u=>rail(s,u,.32)),.041,night)
    line(trim,arc(16,u=>rail(s,u,.34)),.011,brass)
    line(d,arc(16,u=>rail(s,u,.93)),.028,night)
  }
  // Both planked sides meet the same carved timber at each end.
  for(const p of [0,1])line(d,arc(12,v=>rail(0,p,v)),.06,cedar)
  d.sheet(26,2,(u,v)=>rail(2*v-1,u,1),oak)
  // Brass knees carry both lamps forward of the carved leaves.
  d.beam([-1.132,1.136,.319],[1.132,1.136,.319],.123,.142,oak,face)
  for(const s of [-1,1]){
    // The boat rests on two trestles with a pair of cradle blocks.
    for(const side of [-1,1]){
      const p=V(.684*s,0,side*.261)
      d.egg(p,[.206,.127,.156],0x83696a,6,3)
      d.beam(p,[s*.66,.72,side*.183],.145,.125,oak,face)
      d.beam([s*.678,.169,side*.244],[s*.67,.229,side*.238],.151,.139,brass,face)
      d.beam([s*.65,.28,side*.219],[s*.91,.882,side*.126],.09,.092,cedar,face)
    }
    d.beam([s*.662,.47,-.267],[s*.662,.47,.267],.215,.143,cedar)
    const curl=arc(16,u=>V(s*(1.306+(.117-.069*u)*cos(5.3*u-.87)),
      1.79+(.118-.069*u)*sin(5.3*u-.87),0))
    line(d,curl,.045,brass,7)
    line(trim,curl.map(p=>p.add(V(0,0,.044))),.01,wire,4)
    stud(trim,curl.at(-1)!,.032)
    // Brass eyelets hold the rigging, one on each side of the mast.
    line(d,[[0,2.411,0],[s*.674,1.961,.009],[s*1.28,1.712,0]],.016,wire)
    for(let j=0;j<3;j++){
      const p=V(s*(.736+j*.116),1.941-j*.05,.004)
      trim.egg(p,[.021,.024,.021],j===1?0xc84436:wire,7,4)
    }
    const railTop=arc(8,u=>rail(1,s<0?u*.5:.5+u*.5,1))
    line(trim,railTop.map(p=>p.add(V(0,.019,.034))),.007,0xd88944)
  }
  d.beam([-.68,.308,0],[.68,.308,0],.09,.11,oak)
  line(d,[[0,1.38,0],[0,2.45,0]],.043,oak,7)
  d.egg([0,2.45,0],[.074,.093,.074],brass,8,5)
  stud(trim,V(0,2.45,.069),.04)
  line(d,[[-.576,2.29,.052],[.576,2.29,.052]],.035,cedar,7)
  // Wrapped cream canvas stays furled over the yard. The handprints
  // are hidden inside the roll until the watch lantern is lit.
  trim.stroke([[-.51,2.29,.054],[0,2.29,.054],[.51,2.29,.054]],t=>.042+.008*sin(PI*3*t)**2,
    (u,v)=>tint(cream,.76+.19*cos(u*TAU*3)+.13*sin(v*TAU*3)),9,12)
  for(const x of [-.541,-.467,0,.467,.541])
    trim.ring([x,2.29,.052],[1,0,0],.046,.012,brass,10,4)
}

const repair=[307,337]
// Pigment catches on the weave and wears away at the palm creases.
// Only develop the cloth when the boat first opens. The thread and all
// three impressions share the sail's UVs, including during the unfurl.
function impressions(){
  const el=document.createElement('canvas')
  el.width=1024;el.height=576
  const c=el.getContext('2d')
  if(!c)return null
  const rng=random(4703)
  const base=c.createLinearGradient(0,0,0,576)
  base.addColorStop(0,'#dcaa73');base.addColorStop(.25,'#fff3c9')
  base.addColorStop(.75,'#ffe8b2');base.addColorStop(1,'#e8b67e')
  c.fillStyle=base;c.fillRect(0,0,1024,576)
  c.lineJoin=c.lineCap='round'
  const seam=(path:string,color:string,w:number)=>{
    c.strokeStyle=color;c.lineWidth=w;c.stroke(new Path2D(path))
  }
  c.setLineDash([9,8])
  seam('M27 493V57H997V493','#ad593c',3)
  c.setLineDash([])
  const palm=new Path2D('M-58 55Q-71 36-71 1L-74-23Q-69-39-49-30Q-37-43-16-36Q0-46 18-36Q44-44 58-26L56 5Q58 17 73 4L92-13Q110-25 114-12Q118-3 100 16L71 57Q46 89 24 88Q4 83-8 92Q-42 99-58 55Z')
  const crease='M-67-13Q-34-2-4-13M-58 20Q-30-3 29 12M52 6Q8 16 10 66M-40 29Q-19 68-6 69'
  for(const [i,ink] of ['#a1412e','#315683','#087e70'].entries()){
    const size=[.93,.81,.64][i]
    c.save()
    c.translate([204,509,818][i],[235,231,222][i])
    c.rotate([-.15,.09,.24][i])
    c.scale(size,size*(1-.045*i))
    const stamp=new Path2D(palm)
    for(const [j,length] of [73,110,124,102].entries()){
      const x=-62+j*35,y=-37-(j===0?0:7)
      const lean=(j-1.5)*(.19+.045*i)
      const a=x+sin(lean)*length,b=y-cos(lean)*length
      stamp.moveTo(x-13,y)
      stamp.bezierCurveTo(x-16,y-25,a-14,b+14,a-13,b)
      stamp.bezierCurveTo(a-12,b-18,a+10,b-18,a+13,b)
      stamp.lineTo(x+13,y);stamp.quadraticCurveTo(x,y+9,x-13,y)
    }
    c.clip(stamp)
    const pigment=c.createLinearGradient(-90,85,41,-180)
    pigment.addColorStop(0,ink+'b9');pigment.addColorStop(.42,ink)
    pigment.addColorStop(.72,ink+'d0');pigment.addColorStop(1,ink)
    c.fillStyle=pigment;c.fillRect(-150,-200,300,325)
    seam(crease,'#fff1bd70',4)
    c.fillStyle='#fff3cd77'
    for(let n=0;n<2600-i*550;n++){
      const x=rng()*260-130,y=rng()*300-198
      c.fillRect(x,y,.8+4*rng(),.8+2*rng())
    }
    c.restore()
  }
  // Two lengths of blue thread beside the oldest hand. The visitor
  // wears the same repair, but its maker is still missing from the cloth.
  for(const x of repair){
    seam(`M${x} 265l14 38`,'#8d4a3d88',18)
    seam(`M${x} 265l14 38`,'#163a79',13)
    for(const t of [0,1]){
      c.beginPath();c.ellipse(x+14*t,265+t*38,9,6,-.19,0,TAU)
      c.fillStyle='#4b2735';c.fill()
    }
  }
  seam('M351 303q3 12 16 5M351 303q-1 14 6 18','#264a83',3)
  // A stitched copy of the constellation on the lantern. The needle
  // ran out of cloth on the last ring, leaving two mismatched ends.
  seam('M413 493L503 456L610 475','#bc8d4c',3)
  for(const [i,[x,y]] of [[413,493],[503,456],[610,475]].entries()){
    c.save();c.translate(x,y)
    c.beginPath();c.arc(0,0,22,i===2?.75:0,Math.PI*2)
    c.strokeStyle='#b5773a';c.lineWidth=5;c.stroke()
    c.fillStyle='#245d70'
    c.fill(new Path2D('M0 -17Q3 -3 15 0Q3 3 0 17Q-3 3 -15 0Q-3 -3 0 -17Z'))
    if(i===2)seam('M22 -1Q25 -3 32 0M16 15Q24 15 28 26','#a76138',3)
    c.restore()
  }
  // Two short lines leave room for the brass arch in a close view.
  c.textAlign='center'
  c.font='bold italic 49px Georgia, serif'
  for(const [i,text] of sailNote.entries()){
    const y=364+i*57
    c.fillStyle='#fff9cf';c.fillText(text,512,y+2,758)
    c.fillStyle='#58313a';c.fillText(text,512,y,758)
  }
  for(const s of [-1,1]){
    c.save();c.translate(512,387);c.scale(s,1)
    seam('M330 0Q416 6 432-29C443-53 400-47 416-30M330 0Q407-3 433 31Q459 54 454 17','#af5034',5)
    c.fillStyle='#148879'
    c.fill(new Path2D('M407 0Q435-27 468-11Q444 12 407 0Z'))
    c.restore()
  }
  for(let i=0;i<1024;i+=4){
    c.fillStyle=i%8?'#a95b3020':'#fffade34'
    c.fillRect(i,0,1,576);c.fillRect(0,i,1024,1)
  }
  const map=new CanvasTexture(el)
  map.colorSpace=SRGBColorSpace
  return map
}

function canvas(root:Group){
  const d=new Draw(),sail=at(root,[0,2.288,.071])
  const hem=(u:number,v:number)=>V((u-.5)*(.978+.225*v),-v*(.572+.072*sin(PI*u)),
    sin(v*PI)*(.057+.054*sin(PI*u)+.011*cos(8*PI*u)))
  const panel=new Draw(),fabric=material('sun')
  const fold=(u:number,v:number)=>tint(0xffffff,.82+.16*sin(PI*v)+.081*cos(9*PI*u))
  // Back the embroidery with plain linen from the left selvedge.
  fabric.side=FrontSide
  panel.sheet(24,10,hem,fold,(u,v)=>[u,1-v],true)
  panel.sheet(24,10,hem,fold,(u,v)=>[.004+.014*u,1-v])
  mount(sail,panel,fabric,'The night watch · three generations',false,false)
  for(const side of [0,1])line(d,arc(9,v=>hem(side,v)),.011,brass)
  line(d,arc(14,u=>hem(u,1)),.018,night)
  line(d,arc(14,u=>hem(u,.938)),.012,0xc9563a)
  for(let i=0;i<20;i++){
    const t=(i+.5)/20
    if(Math.abs(t-.5)<.15)continue
    line(d,[hem(t-.012,.872),hem(t+.012,.893)],.004,0xb16838,4)
  }
  // The same pair of punctures is painted into the linen and worked
  // with raised blue silk. Feed these vertices with the cloth UV during
  // the reveal, then leave the hem batch untouched for the rest of play.
  const first=d.count
  for(const x of repair)d.sheet(4,8,(u,v)=>V((x+14*v+6*(2*u-1))/1024,(265+38*v-2*(2*u-1))/576,
    .002+.008*sin(PI*u)*sin(PI*v)),(u,v)=>tint([0x152658,0x2366ce,0x8cd8ff,0x1e51a7,0x132b72][u*4],
      .7+.3*sin(v*PI)+.14*cos(TAU*v*4)))
  const silk=d.pos.slice(3*first)
  for(let i=0;i<silk.length;i+=3){
    const p=hem(silk[i],silk[i+1])
    d.pos[first*3+i]=p.x;d.pos[first*3+i+1]=p.y;d.pos[first*3+i+2]+=p.z
  }
  const border=mount(sail,d,'sun','Bound hem',false,false)
  let feed=1
  let developed=false
  function unroll(){
    if(!developed&&typeof document!=='undefined'){
      developed=true
      fabric.map=impressions()
      fabric.needsUpdate=true
    }
    // Feed the cloth from the yard without squeezing the writing.
    if(fabric.map){
      fabric.map.repeat.y=sail.scale.y
      fabric.map.offset.y=1-sail.scale.y
    }
    if(feed!==sail.scale.y){
      feed=sail.scale.y
      const pos=border.geometry.getAttribute('position')
      for(let i=0;i<silk.length;i+=3){
        const v=silk[i+1]/feed
        const p=hem(silk[i],Math.min(1,v))
        pos.setXYZ(first+i/3,p.x,p.y,p.z+(v<=1?silk[i+2]:0))
      }
      pos.needsUpdate=true
    }
  }
  return {sail,unroll}
}

// Latchback carries the actual dial. Its carvings are shared with the
// mounted piece, without the in-place lights, bearings or thumb ring.
export function drawJadeLeaf(wheel:Draw,engraving:Draw){
  drawLeaf(-1,wheel,engraving)
}
function drawLeaf(s:number,wheel:Draw,engraving:Draw,glow?:Draw){
  const jade=s<0,base=jade?0x10404c:0x392c59,mid=jade?0x1ca59d:0x8463b4,tip=jade?0x94f2b1:0xffb4ba
  turn(wheel,0,0,32,[[0,-.053,base],[.329,-.045,base],[r,-.021,night],
    [r,.002,mid],[.338,.004,base],[.31,.003,base],[0,0,base]])
  for(let k=0;k<9;k++){
    const a=TAU*(k+.5)/9
    // Cut both facets from the same spine. The one narrow raised vein
    // follows that cut exactly, even on the dial hanging in Latchback.
    const leaf=(u:number,v:number)=>{
      const wide=Math.max(0,sin(PI*v))**.79
      const theta=a+.39*v*v-.26*v+(2*u-1)*(.44-.24*v)*wide
      return point(theta,.042+.27*v,.006+.017*wide*(1-1.68*Math.abs(u-.5)))
    }
    wheel.sheet(4,7,leaf,(u,v)=>col(mid).lerp(col(tip),
      (.11+.89*v)*(u<.5?.22:.77)*(k%3?.64:1)).multiplyScalar(.62+.4*v+(u===.5?.39:0)),undefined,true)
    const spine=arc(5,u=>leaf(.5,.09+u*.78).add(V(0,0,.002)))
    line(engraving,spine,.0036,k%3?(jade?0x69d7bd:0xcca6ed):tip,3)
    stud(engraving,point(a+.13,.319,.006),.0075)
  }
  turn(engraving,0,0,16,[[0,.045,oak],[.016,.045,night],[.021,.051,brass],
    [.044,.041,wire],[.054,.027,0xa04c26],[.059,.012,night]])
  stud(engraving,V(0,0,.045),.009)
  const vein=arc(18,v=>V(s*r*(1-v)**2,r*v**2,.037))
  for(const p of [vein[0],vein.at(-1)!]){
    turn(engraving,p.x,p.y,9,[[0,.099,oak],[.027,.098,brass],[.04,.096,wire],[.046,.082,brass],[.043,.013,night]])
    if(glow)stud(glow,p.clone().add(V(0,0,.064)),.026)
  }
  line(wheel,vein,.042,night,6)
  const inlay=vein.map(p=>p.clone().add(V(0,0,.023)))
  inlay[0].lerp(inlay[1],.15)
  inlay.at(-1)!.lerp(inlay.at(-2)!,.15)
  line(wheel,inlay,.03,wire,6)
  line(engraving,vein.map(p=>p.clone().add(V(0,0,.044))),.012,0xb05529,4)
  if(glow)line(glow,vein.map(p=>p.clone().add(V(0,0,.051))),.017,mint,4)
}

function lens(root:Group,d:Draw,trim:Draw,s:number){
  const x=s*half,pivot=at(root,[x,height,front])
  d.egg([x,height,.323],[.432,.432,.089],oak,20,4)
  turn(trim,x,height,40,[[r,front-.011,oak],[.36,front+.011,wire],[.369,front+.012,brass],
    [.377,front+.007,0x111b34],[.406,front+.007,0x223953],[.414,front+.006,wire],
    [.421,front-.003,brass],[.425,front-.025,night],[.424,front-.099,oak]])
  for(let k=0;k<12;k++){
    const p=point((k+.5)*TAU/12,r+.037,front+.012).add(V(x,height,0))
    stud(trim,p,.013)
  }
  const wheel=new Draw(),glow=new Draw(),halo=new Draw(),engraving=new Draw()
  drawLeaf(s,wheel,engraving,glow)
  halo.ring([0,0,.014],face,.39,.007,cream,40,3)
  const glass=material('paint')
  const dial=mount(pivot,wheel,glass,s<0?'Jade leaf':'Violet leaf')
  const gold=mount(pivot,engraving,'sun','Gold leaf',false,false)
  const highlight=mount(pivot,halo,'sun','Thumb ring',false,false)
  const shine=mount(pivot,glow,'sun','Light along the vein',false,false)
  return {pivot,highlight,shine,glass,dial,gold}
}

// With the jade dial out, the visitor can see the ring worn bright
// by its edge and the square key at the bottom of the empty bearing.
function brassSocket(root:Group){
  const cup=new Draw(),anchor=at(root,[-half,height,front])
  const shade=0x392434,patina=0xa85731
  turn(cup,0,0,40,[[0,.015,night],[.112,.012,brass],[.126,.009,wire],[.141,-.013,oak],
    [.201,-.012,shade],[.295,-.008,patina],[.308,-.003,brass],[.318,.012,wire],
    [.328,.008,brass],[.341,-.01,oak],[r,-.012,shade]])
  // Ghosts of the missing enamel leaves are stamped into the worn cup.
  for(let k=0;k<9;k++){
    const a=TAU*(k+.5)/9
    cup.sheet(2,4,(u,v)=>point(a+.27*v*v+(u-.5)*.42*sin(v*PI),.153+.134*v,-.008+.004*v),
      (u,v)=>tint(u===.5?brass:patina,.49+.46*v),undefined,true)
  }
  for(let i=0;i<3;i++){
    const a=TAU*(i+.75)/3
    const peg=point(a,.256,.002)
    cup.egg(peg,[.031,.031,.013],brass,9,4)
    line(cup,[peg.clone().add(point(a,.018,.012)),peg.clone().add(point(a,-.018,.012))],.005,shade,4)
  }
  cup.ring([0,0,.016],face,.074,.005,wire,16,4)
  cup.beam([-.043,0,.023],[.043,0,.023],.029,.085,night)
  cup.beam([-.031,0,.038],[.031,0,.038],.006,.058,brass)
  const metal=material('paint')
  const bowl=mount(anchor,cup,metal,'Empty brass socket')
  return {anchor,bowl,metal}
}

function shell(d:Draw,trim:Draw,g:Draw,p:ReturnType<typeof V>){
  // A fan of shell ridges catches light behind the first pearl.
  line(d,[p,V(p.x,p.y,.316)],.081,brass)
  for(let i=0;i<9;i++){
    const a=.91+i*.355
    const peak=.179+.046*sin(i*PI/8)
    const fluke=(u:number,v:number)=>p.clone().add(point(a+(u-.5)*.41,
      mix(.083,peak,v)-.015*v*(1-sin(u*PI)),.022+.02*sin(u*PI)*v))
    trim.sheet(4,3,fluke,(u,v)=>col(0xc45e30).lerp(col(cream),v*(.24+.67*sin(u*PI))),undefined,true)
    stud(trim,fluke(.5,.87),.011)
  }
  // Concentric shell and pearl. Seat the lip ahead of the copper feed
  // so neither the pipe nor a dark backing shows through the lit face.
  turn(trim,p.x,p.y,24,[[0,p.z+.036,night],[.093,p.z+.057,night],[.099,p.z+.066,brass],
    [.107,p.z+.067,wire],[.118,p.z+.06,night],[.123,p.z-.011,night],[0,p.z-.043,oak]])
  g.sheet(24,6,(u,v)=>p.clone().add(point(u*TAU,.096*v,.118-.058*v*v)),
    (u,v)=>col(cream).lerp(col(0xff9663),v*v*(.64-.32*sin(TAU*u))),undefined,true)
  g.egg(p.clone().add(V(-.032,.044,.099)),[.018,.019,.01],0xfffffa,7,3)
  g.egg(p.clone().add(V(-.06,.013,.095)),[.006,.006,.006],0xfffffa,6,3)
}

function lamp(d:Draw,trim:Draw,g:Draw,p:ReturnType<typeof V>){
  line(d,[p,V(p.x,p.y,.316)],.066,brass)
  d.egg(p,[.119,.151,.119],night,16,6)
  const loc=(a:number,v:number)=>V(p.x+.127*sin(a)*cos(v),p.y+.161*sin(v),p.z+.127*cos(a)*cos(v))
  g.sheet(18,8,(u,v)=>loc(TAU*u,(v-.5)*2.28),(u,v)=>col(0xef6017).lerp(col(cream),sin(v*PI)*(.91+.09*cos(6*TAU*u))))
  for(let i=0;i<6;i++)line(trim,arc(8,u=>loc((i+.5)*TAU/6,(u-.5)*2.28)),.008,0xa34b27,5)
  for(const s of [-1,1]){
    const cap=p.clone().add(V(0,s*.153,0))
    trim.egg(cap,[.087,.034,.087],(u,v)=>tint(brass,.36+.64*sin(PI*v)),10,4)
    trim.ring(cap,[0,1,0],.087,.007,wire,12,4)
  }
  trim.stroke([p.clone().add(V(0,-.172,0)),p.clone().add(V(0,-.213,0)),p.clone().add(V(.041,-.34,0))],
    [.026,.017,.044],(u,v)=>tint(0xeb4631,.84-.31*v+.22*cos(u*TAU*4)),10,5)
  trim.ring(p.clone().add(V(0,-.211,0)),[0,1,0],.019,.007,brass,8,4)
}

export function makeBoat(root:Group,missingLeaf=false){
  const d=new Draw(),trim=new Draw()
  hull(d,trim)
  const {sail,unroll}=canvas(root)
  const lenses=[lens(root,d,trim,-1),lens(root,d,trim,1)]
  const socket=missingLeaf?brassSocket(root):undefined
  const light=(curve:ReturnType<typeof arc>,name:string,end:number,c:Hue)=>{
    const g=new Draw()
    line(d,curve,.037,brass,6)
    line(trim,curve.map(p=>p.clone().add(V(0,0,.034))),.012,0xcb8444,5)
    line(g,curve.map(p=>p.clone().add(V(0,0,.047))),.016,c,5)
    if(end)(end<0?shell:lamp)(d,trim,g,curve.at(-1)!)
    return mount(root,g,'sun',name,false,false)
  }
  const port=(s:number)=>[V(s*(half+r),height,front+.04),V(s*watchLantern.x,watchLantern.y,watchLantern.z)]
  const pearl=light(port(-1),'Pearl of the market',-1,wire)
  const bridge=light(arc(22,t=>V(mix(-half,half,t),height+r+.093*sin(t*PI),front+.04)),'Brass thread',0,mint)
  const lantern=light(port(1),'Watch lantern',1,wire)
  const cedarLight=material('wood')
  mount(root,d,cedarLight,'Keel, gunwale and stays')
  mount(root,trim,'sun','Warm inlays',false,false)
  const illuminate=()=>{
    const twilight=smooth(.27,.91,skyPhase.value)
    cedarLight.color.setScalar(1+2.4*twilight)
    socket?.metal.color.setScalar(1+2.4*twilight)
    for(const lens of lenses)lens.glass.color.setScalar(1+3*twilight)
  }
  return {pearl,bridge,lantern,lenses,socket,sail,unroll,illuminate}
}
