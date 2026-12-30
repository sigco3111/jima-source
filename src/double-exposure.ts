import * as T from 'three'
import {hour} from './atmosphere.ts'
import {TAU,random} from './math.ts'
import {Draw,V,at} from './shape.ts'
import {line,mount} from './settlement-craft.ts'
import type {Boundaries} from './walk.ts'
import type {Action,Update,World} from './world.ts'

import {exposureSite} from './moon-site.ts'
export {exposureSite,exposureVisitor} from './moon-site.ts'
const {x,z,yaw}=exposureSite, right=Math.cos(yaw),back=Math.sin(yaw)
export const exposureClue='Dozens of footprints follow the wolf inland to a lantern. None lead back to sea. Two stars are circled. The third ring is worn thin.'
const prompts={
  day:'The boat lies empty. Ask the wolf between the lilies for moonlight, then try this plate again.',
  night:'Silver tracks on the glass. Ask the wolf between the lilies for dawn, then try this plate again.',
  between:'The light is changing. Wait for clear sun or a full moon.'
}
export const plateLight=(h:number)=>h<=.35?'day':h>=.82?'night':'between'
export const developmentSeconds=1.85
type Sky=ReturnType<typeof plateLight>
const frameY=1.365

function instrument(w:World,bounds:Pick<Boundaries,'block'>){
  const root=at(w.root,[x,w.ground(x,z),z],yaw)
  root.name='Two exposures'
  const d=new Draw(),brass=0xe49943,old=0x8f4f25,gilt=0xffd786,rose=0xac4929,ink=0x312332
  const bolt=(a:number,b:number,c:number,r=.013)=>{
    d.egg([a,b,c],[r,r,r*.56],gilt,8,4)
    line(d,[[a-r*.58,b,c+r*.53],[a+r*.58,b,c+r*.53]],.0017,old)
  }
  // The three telescoping legs straddle the flower bed path. Each fork
  // is connected to the brass pan head and to the adjustable centre rod.
  bounds.block(x,z,.405)
  for(let i=0;i<3;i++){
    const a=i*TAU/3+Math.PI,s=Math.sin(a),c=Math.cos(a)
    const point=(t:number,u=0)=>{
      const r=.53-.43*t
      return V(s*r+c*u,1.003*t,c*r-s*u)
    }
    const leg=point(0)
    bounds.block(x+leg.x*right+leg.z*back,z+leg.z*right-leg.x*back,.071)
    d.beam(point(-.035),point(.62),.053,.061,rose)
    d.beam(point(-.025),point(.086),.066,.073,old)
    for(const sign of [-1,1]){
      d.beam(point(.424,sign*.042),point(1,sign*.042),.035,.068,0x9b4627)
      d.beam(point(.77,sign*.042),point(.84,sign*.042),.042,.075,brass)
    }
    for(const t of [.425,.585,.918])d.beam(point(t),point(t+.05),.137,.09,brass)
    line(d,[point(.463),[0,.354,0]],.014,old,5)
    line(d,[point(.971,-.078),point(.971,.078)],.033,gilt,9)
  }
  line(d,[[0,.286,0],[0,1.1,0]],.039,old,9)
  for(const [h,r,dh,color] of [[.32,.061,.06,brass],[.966,.133,.034,old],[1,.178,.047,brass],[1.047,.149,.042,ink]])
    line(d,[[0,h,0],[0,h+dh,0]],r,color,16)
  d.beam([-.365,1.094,.019],[.365,1.094,.019],.522,.064,rose)
  for(const sign of [-1,1]){
    d.beam([sign*.297,1.114,-.255],[sign*.297,1.114,.299],.051,.05,brass)
    line(d,[[sign*.354,1.092,0],[sign*.416,1.092,0]],.018,old,8)
    line(d,[[sign*.391,1.092,0],[sign*.42,1.092,0]],.045,brass,16)
  }
  // Ten folds of oxblood leather narrow towards the objective.
  const rect=[[1,.86],[.89,1],[-.89,1],[-1,.86],[-1,-.86],[-.89,-1],[.89,-1],[1,-.86]]
  for(let i=0;i<20;i++){
    d.sheet(8,1,(u,v)=>{
      const [a,b]=rect[Math.round(8*u)%8],k=i+v,h=k%2*.021
      return [a*(.221+k*.0041+h),frameY+b*(.169+k*.0015+h),-.178+.019*k]
    },(_u,v)=>(v+i)%2?0x813e39:0x301928)
  }
  d.beam([-.256,frameY,-.193],[.256,frameY,-.193],.059,.435,0x753120)
  d.beam([-.322,1.139,-.193],[.322,1.139,-.193],.081,.038,old)
  for(const [l,end,r,c] of [[.221,.253,.198,brass],[.252,.332,.164,old],[.331,.351,.157,ink],[.35,.372,.149,brass],[.371,.413,.134,ink]]){
    line(d,[[0,frameY,-l],[0,frameY,-end]],r,c,24)
  }
  for(let i=0;i<24;i++){
    const a=TAU*i/24,u=Math.sin(a)*.164,v=frameY+Math.cos(a)*.164
    line(d,[[u,v,-.263],[u,v,-.323]],.0065,brass,4)
  }
  d.egg([0,frameY,-.412],[.121,.121,.039],0x1a6472,24,9)
  d.ring([0,frameY,-.41],[0,0,1],.122,.011,gilt,24,5)
  d.egg([-.052,frameY+.053,-.444],[.032,.018,.005],0x86ebdb,10,4)
  // Recessed ground glass in an ebonised surround and a dovetailed case.
  d.beam([-.382,frameY,.231],[.382,frameY,.231],.103,.511,rose)
  d.beam([-.344,frameY,.282],[.344,frameY,.282],.023,.406,ink)
  for(const s of [-1,1]){
    for(const [a,b,z,r,c] of [[.327,.184,.295,.0055,brass],[.355,.227,.283,.0029,gilt]]){
      line(d,[[-a,frameY+s*b,z],[a,frameY+s*b,z]],r,c)
      line(d,[[s*a,frameY-b,z],[s*a,frameY+b,z]],r,c)
    }
    d.beam([s*.373,1.122,.249],[s*.373,1.611,.249],.027,.089,old)
    for(const j of [-1,1]){
      const h=frameY+j*.21
      line(d,[[s*.379,h-j*.077,.293],[s*.379,h,.293],[s*.344,h+j*.033,.293],[s*.271,h+j*.033,.293]],.018,brass,5)
      bolt(s*.355,h,.313)
      bolt(s*.291,h+j*.033,.311,.009)
    }
    line(d,[[s*.147,1.6,.225],[s*.147,1.649,.225]],.023,brass,8)
    // A rising tide inlaid beneath the brass viewfinder.
    line(d,[[s*.025,1.58,.284],[s*.07,1.568,.284],[s*.146,1.58,.284],[s*.172,1.571,.284]],.004,gilt)
    line(d,[[s*.045,1.56,.284],[s*.097,1.557,.284],[s*.133,1.569,.284]],.0028,brass)
    bolt(s*.208,1.576,.283,.009)
    bolt(s*.19,1.147,.283,.009)
  }
  line(d,[[0,1.584,.277],[0,1.584,.298]],.039,brass,16)
  line(d,[[0,1.584,.298],[0,1.584,.304]],.029,0x135663,16)
  d.ring([0,1.584,.304],[0,0,1],.018,.004,gilt,16,4)
  d.egg([0,1.584,.305],[.009,.009,.008],0xa3f0db,10,4)
  d.stroke([[-.147,1.646,.225],[-.1,1.706,.225],[.098,1.706,.225],[.147,1.646,.225]],.02,0x411e23,7,12)
  // Squeeze bulb, cloth cord and stamped copper ferrule.
  d.stroke([[.35,1.56,.147],[.477,1.52,.151],[.485,1.315,.223],[.427,1.18,.277]],.009,ink,5,14)
  line(d,[[.427,1.18,.277],[.427,1.133,.277]],.023,gilt,8)
  d.egg([.427,1.073,.277],[.045,.076,.045],0xc93129,12,7)
  mount(root,d,'paint','Teak and copper field camera')
  const anchor=at(root,[0,frameY,.296])
  const mat=new T.MeshBasicMaterial({color:0x224153})
  const plate=new T.Mesh(new T.PlaneGeometry(.648,.3645),mat)
  plate.name='Glass negative'
  anchor.add(plate)
  return {root,anchor,plate}
}

// One etched plate, registered to the same landmarks in both exposures.
// The live ground glass shows either light. Only after developing both
// layers can the little procession be seen. Repaint on state changes only.
function illustrate(c:CanvasRenderingContext2D,sky:Sky,day:boolean,night:boolean){
  const complete=day&&night, lunar=sky==='night'&&!complete
  // Moonlight can fill the glass before the shutter opens. The silver
  // animal and its prints belong to the exposed plate, not the preview.
  const amber=complete||sky==='between',tracks=complete||lunar&&night
  const rand=random(532)
  const dark=lunar?'#101940':'#233644',glint='#fff2b2',silver='#adffff'
  const oval=(x:number,y:number,w:number,h:number,ink:string,a=0)=>{
    c.fillStyle=ink;c.beginPath();c.ellipse(x,y,w,h,a,0,TAU);c.fill()
  }
  const path=(s:string,ink:string,width=0)=>{
    const p=new Path2D(s)
    if(width){c.strokeStyle=ink;c.lineWidth=width;c.stroke(p)}
    else{c.fillStyle=ink;c.fill(p)}
  }
  const band=(y:number,h:number,from:string,to:string)=>{
    const g=c.createLinearGradient(0,y,0,y+h)
    g.addColorStop(0,from);g.addColorStop(1,to)
    c.fillStyle=g;c.fillRect(0,y,768,h)
  }
  const halo=(x:number,y:number,r:number,ink:string)=>{
    const g=c.createRadialGradient(x,y,0,x,y,r)
    g.addColorStop(0,ink);g.addColorStop(1,ink.slice(0,7)+'00')
    c.fillStyle=g;c.fillRect(x-r,y-r,r*2,r*2)
  }
  c.save()
  c.lineJoin=c.lineCap='round'
  band(0,210,lunar?'#101745':amber?'#304471':'#158fbd',lunar?'#517dc0':amber?'#ffaf59':'#ffe5a0')
  const sun=lunar?'#caffff':'#fff4b1'
  if(lunar||complete){
    const star=random(1688)
    for(let j=0;j<61;j++)oval(star()*665,star()*164,1.3,1.3,'#c0ffffae')
  }
  halo(334,102,115,lunar?'#45e6ff95':'#ffc36ccc')
  oval(334,102,43,43,sun)
  if(complete)oval(334,102,39,39,'#ffce69')
  for(let j=0;j<9;j++){
    const x=rand()*630,y=55+rand()*110
    oval(x,y,55+rand()*50,5,'#fff8c03a')
    oval(x+18,y-4,19,7,'#ffe9bc28')
  }
  for(let j=0;j<3;j++){
    const y=153+j*28
    c.beginPath();c.moveTo(0,208)
    for(let i=0;i<=96;i++)c.lineTo(i*8,y-62*Math.pow(Math.sin((i+j*9)*.045+.8),4)-Math.sin(i*.5)*5-rand()*9)
    c.lineTo(768,209);c.lineTo(0,209)
    c.fillStyle=(lunar?['#365289','#254071','#192a55']:amber?['#ab7072','#6b5d77','#38516a']:['#72b3ae','#558c91','#306770'])[j];c.fill()
  }
  path('M175 83Q185 79 190 90Q191 77 204 74M214 100Q222 98 226 105Q230 96 236 95',lunar?'#dce9faad':'#213e5cb0',3)
  // A broken reef, and the same wave washed up on the sand.
  band(203,229,lunar?'#1476a0':amber?'#425771':'#167e9e',lunar?'#153366':'#82dfca')
  for(let j=0;j<105;j++){
    const x=rand()*742,y=205+rand()*91
    oval(x,y,3+rand()*26,1.15,Math.abs(x-334)<44?'#fff8ced7':'#bff6ee77')
  }
  const sand='M0 289Q72 284 136 301T312 306Q388 273 502 265L768 215V432H0Z'
  path(sand,lunar?'#234365':amber?'#cd855d':'#eabf77')
  path('M0 289Q72 284 136 301T312 306Q388 273 502 265L768 215',lunar?'#82dbff':'#ffedbe',5)
  path('M0 317Q104 291 148 332T381 321Q507 283 651 276Q403 295 319 338T0 344Z',lunar?'#446684':'#fadd93')
  for(let j=0;j<62;j++)oval(rand()*750,340+82*rand(),2+rand()*8,1.6,lunar?'#bcdff332':'#78344047')
  // Split sail and salt-whitened, stranded hull. Leave a clear band of
  // sand between the bow and the first figures in the procession.
  c.save();c.translate(5,42);c.scale(.84,.84)
  oval(155,328,119,10,'#13173972',.04)
  path('M125 142L153 303M113 168L223 212M129 166L59 268M134 175L273 292',dark,5)
  path('M123 144Q146 127 160 141L151 147L170 157L126 159Z',lunar?'#3c5c92':'#cb4627')
  path('M138 177L221 211L201 213L205 232L180 225L178 241Q155 236 150 250Z',lunar?'#869dbe':'#ffe8b0')
  path('M166 189L176 225L204 232L196 207L205 207L177 196Z',lunar?'#4d6b9a':'#de9658')
  path('M125 170Q110 213 134 254L105 250L77 257Z',lunar?'#7492ae':'#e1b56a')
  path('M37 262Q170 294 277 278L246 320Q115 346 59 306Z',dark)
  path('M37 260Q161 292 277 277M59 293Q139 326 264 301',lunar?'#698ba1':'#bd6437',7)
  path('M41 257Q169 289 276 274',lunar?'#bdffff':glint,4)
  for(let j=0;j<11;j++)oval(58+19*j,273+17*Math.sin(j*.232),2.65,2.65,lunar?'#b6d5f6':'#e9b268')
  c.restore()
  // Low tree spreading over a timber lantern.
  path('M768 285Q705 279 695 207Q688 144 730 0H668Q702 141 584 114L547 88L523 91Q564 151 656 139C709 158 655 259 581 285Q710 273 768 307Z',dark)
  for(let j=0;j<55;j++){
    const x=448+rand()*362,y=rand()*96-25+(x<557?32:0)
    oval(x,y,26+rand()*59,18+rand()*20,(lunar?['#132149','#1c3562','#22537a']:['#173849','#21575d','#368277'])[j%3])
  }
  const detail=random(19)
  for(let j=0;j<86;j++){
    const x=475+detail()*320,y=detail()*63+25-(x-475)*.13
    oval(x,y,4+detail()*9,1+detail()*4,lunar?'#669dd956':'#d6d97058',detail()-.5)
  }
  path('M648 265Q705 246 674 131Q627 133 601 126M700 213Q688 222 712 256',lunar?'#98c7e141':'#d197585e',6)
  for(let j=0;j<34;j++){
    const x=612+detail()*195,y=286+detail()*13
    oval(x,y,4,detail()*17+5,lunar?'#0f2647':'#30545a',detail()*1.7-.8)
    if(j%4===0)oval(x,y-11,3.8,3,lunar?'#79a9d9':'#e7a94f')
  }
  path('M597 130V166M578 174L597 163L616 174H578V212H616V174M584 218H610',dark,6)
  if(complete)halo(597,192,88,'#ffbc3d')
  c.fillStyle=complete?'#fff8b5':'#203959';c.fillRect(582,177,30,31)
  path('M594 178V207M603 178V207',complete?'#feb14e':'#9e8964',2)
  const wolf='M410 307Q439 295 453 273Q464 260 491 265L510 244L510 221L523 234L530 225L534 239L545 245L555 245L548 255L532 257L527 271L519 281L523 302L533 309L520 311L505 285L490 307L496 313L481 311L497 284L482 282L476 293L477 309L486 315L469 316L466 293L447 312L455 318L437 317L455 285Q439 311 410 307Z'
  if(tracks){
    // The pale wolf leads inland. The tide prints curve from the very
    // same point where the empty boat meets the shingle on the day plate.
    halo(497,282,114,'#87f9ff99')
    path(wolf,silver)
    path('M429 300L451 278Q462 262 491 268L511 250L512 228L524 246Q505 260 498 262L504 267L483 273L492 277L459 274Z','#fffde5')
    path('M481 265L496 253L489 253L513 234L513 247Z','#e0fffa')
    oval(531,244,2.5,2.5,dark)
    for(let j=0;j<9;j++){
      const t=j/9,x=226+221*t,y=339+19*Math.sin(4.3*t)+j%2*10,r=6.5-t*2.5
      oval(x,y,r,r*.69,silver,-.3)
      for(let i=-1;i<=1;i++)oval(x+r*(1.23-.35*Math.abs(i)),y+i*r*.66-r*.25,r*.28,r*.28,'#eeffff')
    }
  }
  if(complete){
    // A graphite tracing comes through only where both exposures meet.
    // The third circle wears away in the same place as the sail thread.
    path('M62 81L125 35L196 58','#f1ca88',2)
    for(const [i,[x,y]] of [[62,81],[125,35],[196,58]].entries()){
      c.save();c.translate(x,y)
      halo(0,0,18,'#ffe8ac9c')
      path('M0 -11Q1 -2 9 0Q2 1 0 11Q-2 1 -9 0Q-2 -2 0 -11',silver)
      c.beginPath();c.arc(0,0,15,i===2?.75:0,TAU)
      c.strokeStyle='#ffdc8a';c.lineWidth=2.8;c.stroke()
      c.restore()
    }
    for(let i=0;i<36;i++){
      const y=332+i%2*11+Math.floor(i/9)*13
      oval(107+i%9*16+rand()*6,y+rand()*5,4.2,2.7,'#573a47a1',-.2)
    }
    // Different silhouettes in loose single file, carrying one another's
    // packs. None of the faces can be made out in this photograph.
    for(const [x,y,s] of [[255,348,.89],[293,343,.55],[324,334,1.03],[369,322,.91],[403,309,.74]]){
      c.save();c.translate(x,y);c.scale(s,s)
      oval(-12,2,32,4,'#36213e66')
      if(s>.85)oval(-14,-42,10,15,dark,.11)
      path('M-10 -51Q-3 -63 10 -53L15 -20L-16 -19Z',dark)
      oval(5,-63,9.5,11,dark,-.07)
      path('M-3 -22L-11 -6L-10 0H-5M3 -22L14 0H20M6 -48L17 -35L23 -37M-7 -45L-18 -31',dark,6.5)
      path('M11 -55Q2 -48 -13 -54L-30 -56L-17 -49L-27 -45L-7 -48L7 -46Z',s<.9?'#eb673e':'#efac44')
      c.restore()
    }
  }
  // The faint salt grain is fixed to the plate, never the screen.
  c.fillStyle='#ffe0af26'
  for(let i=0;i<1100;i++)c.fillRect(detail()*768,detail()*432,2,1.24)
  // Twin brass counters flank the lower edge of the ground glass. An
  // unexposed plate has an open ring. The captured light fills it.
  for(const side of [-1,1]){
    const held=side<0?day:night,a=side<0?glint:silver
    c.save();c.translate(384+side*329,377)
    oval(0,0,37,37,held?a:'#b39567');oval(0,0,33,33,'#192b43')
    if(held)oval(0,0,27,27,a)
    const fill=held?'#192b43':a
    if(side<0){
      oval(0,0,11,11,fill)
      for(let j=0;j<8;j++){c.rotate(TAU/8);path('M0 15V21',fill,3)}
    }else path('M7 -19A20 20 0 1 0 19 8A18 18 0 0 1 7 -19',fill)
    c.restore()
  }
  const edge=c.createRadialGradient(384,216,156,384,216,447)
  edge.addColorStop(0,'#11233800');edge.addColorStop(1,'#030c23a4')
  c.fillStyle=edge;c.fillRect(0,0,768,432)
  c.strokeStyle='#fff6c1';c.lineWidth=4
  c.strokeRect(9,9,750,414)
  // This glass is opaque. Store the first shutter's afterimage in its
  // spare alpha channel so developing it never repaints the photograph.
  if(day!==night){
    c.globalCompositeOperation='destination-out'
    c.globalAlpha=.52
    path(wolf,silver)
  }
  c.restore()
}

export function doubleExposure(w:World,bounds:Pick<Boundaries,'block'>,tell:(s:string)=>void,active:()=>boolean,reduce:()=>boolean,
  firstExposure?:()=>void){
  const {root,anchor,plate}=instrument(w,bounds)
  let day=false,night=false,lit=false,now=0,exposed=-Infinity
  const development={value:0}
  plate.material.onBeforeCompile=shader=>{
    shader.uniforms.development=development
    shader.fragmentShader='uniform float development;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
      #ifdef USE_MAP
        if(development>0.){
          vec2 p=(vMapUv-vec2(.636,.365))*vec2(1.78,1.);
          float t=development-.35*p.x-.11*p.y;
          float wash=smoothstep(.08,.35,t)*(1.-smoothstep(.62,1.,t));
          float halo=exp(-39.*dot(p,p));
          float silver=clamp((1.-diffuseColor.a)*2.,0.,1.);
          outgoingLight*=1.-.59*wash*halo;
          outgoingLight+=wash*(halo*.24+silver)*vec3(.48,.98,1.);
        }
      #endif
      #include <opaque_fragment>
    `)
  }
  let state=-1,canvas:CanvasRenderingContext2D|null=null
  const reach=2.22,position=anchor.getWorldPosition(V())
  const fromGlass=()=>(w.camera.position.x-x)*back+(w.camera.position.z-z)*right
  const enabled=()=>w.camera.position.distanceToSquared(position)<=reach**2&&fromGlass()>.41&&active()
  function light(){
    const {current,next}=hour(),sky=plateLight(current)
    // A repeat visit during the first moments of a change should not
    // send the visitor to ask for the light that's already coming.
    if(day!==night&&(day?sky==='day':sky==='night')&&plateLight(next)!==sky)return 'between'
    return sky
  }
  const action:Action={radius:.235,reach,anchor,enabled,focus(v){lit=v},use(){
    if(!enabled())return
    const sky=light()
    if(day&&night){tell(exposureClue);return}
    if(sky==='between'||(sky==='day'?day:night)){tell(prompts[sky]);return}
    if(sky==='day')day=true
    else night=true
    if(!day||!night)firstExposure?.()
    exposed=reduce()?-Infinity:now
    w.sound(day&&night?'chime':'hatch',position)
    // After the shutter the needed light may already be on its way.
    // Use the same reading as the newly exposed plate's prompt.
    tell(day&&night?exposureClue:prompts[light()])
    update()
  }}
  function update(){
    const sky=light()
    anchor.name=action.label=day&&night?'Read the photograph':sky==='between'?'Check the light':
      (sky==='day'?day:night)?'Inspect the plate':sky==='day'?'Capture sunlight':'Capture moonlight'
    if(reduce()||now<exposed)exposed=-Infinity
    const elapsed=now-exposed
    development.value=day!==night&&elapsed<developmentSeconds?elapsed/developmentSeconds:0
    plate.material.color.setScalar(elapsed<.26?.07+.93*(elapsed/.26)**.7:lit?1:.83)
    // Looking away needn't repaint and upload another 768×432 texture.
    const key=day&&night?3:Number(day)+2*Number(night)+(sky==='day'?0:sky==='night'?4:8)
    if(key===state||typeof document==='undefined')return
    if(!canvas){
      const el=document.createElement('canvas')
      el.width=768;el.height=432
      canvas=el.getContext('2d')
      if(!canvas)return
      const map=new T.CanvasTexture(el)
      map.colorSpace=T.SRGBColorSpace
      plate.material.map=map
      plate.material.needsUpdate=true
    }
    illustrate(canvas,sky,day,night)
    plate.material.map!.needsUpdate=true
    state=key
  }
  const tick:Update=(t,_dt,eye)=>{
    now=t
    const dist=(eye.x-x)**2+(eye.z-z)**2
    root.visible=dist<48**2
    plate.visible=dist<16**2&&fromGlass()>.296
    if(plate.visible)update()
  }
  function record(){return {day,night}}
  function restore(raw?:unknown){
    const saved=raw as {day?:unknown,night?:unknown}|undefined
    day=saved?.day===true
    night=saved?.night===true
    exposed=-Infinity
    lit=false
    if(plate.visible)update()
  }
  plate.visible=root.visible=false
  anchor.name=action.label='Inspect the plate'
  w.addAction(action)
  return {tick,record,restore,get exposed(){return day||night},get solved(){return day&&night}}
}
