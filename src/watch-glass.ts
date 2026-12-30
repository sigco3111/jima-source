import * as T from 'three'
import {random,smooth,TAU} from './math.ts'
import {at,Draw,tint,V,lance} from './shape.ts'
import {arc,face,line,mount} from './settlement-craft.ts'
import {keepsake} from './village-story.ts'
import {watchLantern} from './village-story-boat.ts'
import type {Update,World} from './world.ts'

const x=keepsake.x+watchLantern.x,z=keepsake.z+watchLantern.z
export const watchVisitor={x,z:keepsake.z+2.05,yaw:0,pitch:-.266}
export const watchPull={...watchVisitor,pitch:-.544}
export const watchClue='Hold both photographs to the little boat’s lantern. Turn the night glass until three silver stars fill the gold rings.'
const turnHint='Turn the night glass until the silver stars settle in the three gold rings.'
const readHint='Read the letters in the glass or return to the sail. Your place is marked.'
const pullHint='All three stars fit. Read the sail again or pull the brass ring below the glass to call the storm.'
const radius=.308,brass=0xe19943,shadow=0x573442,gilt=0xffdb86,sea=0x116464,ivory=0xfff4bf
const rise=.56,turn=.34,initial=3,stops=8,step=TAU/stops
const stars=[[178,251],[358,106],[572,180]] as const
const {sin,cos}=Math
const point=(a:number,r:number,z:number)=>V(cos(a)*r,sin(a)*r,z)
const navy=0x202441,patina=0x184c56,copper=0xac522e

// Two circular crops of the field camera's view. The boat and the tree
// belong to the sun plate. Only moonlight caught the tracks and the wolf.
// Draw once on first use. Turns move the glass itself, never its pixels.
function negative(night:boolean){
  const el=document.createElement('canvas')
  el.width=el.height=768
  const c=el.getContext('2d')
  if(!c)return
  const rand=random(814)
  c.lineCap=c.lineJoin='round'
  const stroke=(d:string,ink:string,w=0)=>{
    const path=new Path2D(d)
    if(w){c.lineWidth=w;c.strokeStyle=ink;c.stroke(path)}
    else{c.fillStyle=ink;c.fill(path)}
  }
  const dot=(x:number,y:number,w:number,h:number,ink:string,angle=0)=>{
    c.fillStyle=ink;c.beginPath();c.ellipse(x,y,w,h,angle,0,TAU);c.fill()
  }
  const halo=(x:number,y:number,r:number,ink:string)=>{
    const shade=c.createRadialGradient(x,y,0,x,y,r)
    shade.addColorStop(0,ink);shade.addColorStop(1,ink.slice(0,7)+'00')
    c.fillStyle=shade;c.fillRect(x-r,y-r,r*2,r*2)
  }
  const ink='#132944',silver='#b7fbff'
  if(!night){
    const sky=c.createLinearGradient(0,0,0,768)
    for(const [v,col] of [[0,'#102045'],[.22,'#2d4b72'],[.37,'#cd7969'],[.504,'#ffba5b'],
      [.51,'#28607b'],[.68,'#33a294'],[1,'#091c3a']] as const)sky.addColorStop(v,col)
    c.fillStyle=sky;c.fillRect(0,0,768,768)
    halo(333,326,175,'#ffb642')
    dot(333,326,62,62,'#fff8bc')
    for(let i=0;i<23;i++)dot(45+rand()*701,175+146*rand(),18+rand()*68,2+rand()*4,'#ffd5a347')
    for(let i=0;i<3;i++){
      c.beginPath();c.moveTo(0,390)
      for(let j=0;j<=96;j++){
        const h=Math.sin((j+19*i)*.091+.48)**4
        c.lineTo(j*8,353+20*i-(54-7*i)*h-rand()*10-28*Math.abs(1-j/48))
      }
      c.lineTo(768,390);c.fillStyle=['#bb645c','#714560','#3c415f'][i];c.fill()
    }
    for(let i=0;i<240;i++){
      const x=rand()*768,y=392+136*rand()
      dot(x,y,2+rand()*23,1.2+rand(),Math.abs(x-333)<28+rand()*29?'#ffee9be8':'#94f4d495')
    }
    stroke('M0 512Q129 472 231 531T447 502Q551 467 768 457V768H0Z',ink)
    stroke('M0 512Q129 472 231 531T447 502Q551 467 768 457','#fff6b2',6)
    stroke('M0 518Q129 490 231 547T447 516Q551 477 768 463','#d47e5d',10)
    for(let i=0;i<95;i++)dot(rand()*750,555+rand()*168,1+rand()*8,2,'#60939366')
    // The broken mast and split, patched sail.
    stroke('M160 333L193 536M149 366L256 402M161 368L86 483M178 377L295 509',ink,7)
    stroke('M158 333Q185 315 218 330L203 341L223 352L161 356Z','#e5553c')
    stroke('M179 378L253 406L234 419L244 434L222 429L219 450Q195 449 194 465Z','#ffdf9d')
    stroke('M72 469Q181 504 293 486L266 532Q176 560 101 526Z',ink)
    stroke('M83 484Q169 511 286 498M109 518Q178 539 265 520','#b86746',9)
    stroke('M72 468Q181 503 293 485','#fff0a8',5)
    // The lantern fills the gap between the two boughs.
    stroke('M768 482Q649 453 663 348C666 289 699 230 751 192L645 185Q669 308 515 256L486 225Q496 306 627 310C640 395 612 461 561 472Q658 467 768 504Z',ink)
    for(let i=0;i<38;i++){
      const x=490+rand()*308,y=180+rand()*74
      dot(x,y,19+rand()*59,15+rand()*23,['#123048','#245764','#2a756e'][i%3],-.27)
    }
    stroke('M556 282V327M529 340L556 326L583 340ZM535 341V382H577V341M543 392H571',ink,7)
    for(const [a,b] of stars){
      halo(a,b,52,'#ffc34888')
      dot(a,b,33,33,'#ffde80');dot(a,b,27,27,'#342c50')
    }
    const rim=c.createRadialGradient(384,384,250,384,384,384)
    rim.addColorStop(0,'#0b173400');rim.addColorStop(1,'#0318349c')
    c.fillStyle=rim;c.fillRect(0,0,768,768)
  }else{
    for(let i=0;i<145;i++)dot(768*rand(),768*rand(),1.2,1.3,'#c6fbffb0')
    halo(556,360,67,'#ffe67e')
    stroke('M539 343H573V378H539Z','#fffad0')
    stroke('M550 344V378M562 344V378','#edac4a',3)
    // A cut-paper silhouette in silver emulsion.
    halo(461,487,128,'#6eeaff80')
    const wolf='M380 545Q432 520 428 475L483 469L507 439L510 408L524 425L538 411L541 431L561 442L554 452L537 455L523 484L536 514L522 513L501 488L493 523L481 522L492 490L464 491L450 530L436 531L450 483Q437 546 380 545Z'
    stroke(wolf,'#122d5e',6);stroke(wolf,silver)
    stroke('M414 533L458 478L493 473L518 449L502 482L457 485Z','#4795c0')
    dot(535,439,3,2,ink)
    for(let i=0;i<13;i++){
      const t=i/12,x=234+198*t,y=543+55*Math.sin(t*Math.PI)-13*t+14*(i%2)
      dot(x,y,7.5,4,silver,Math.cos(Math.PI*t)*.73)
    }
    stroke('M178 251L358 106L572 180','#1a375c',8)
    stroke('M178 251L358 106L572 180',silver,3)
    for(const [a,b] of stars){
      halo(a,b,41,'#5debf6')
      c.save();c.translate(a,b)
      const star='M0 -26Q4 -4 24 0Q4 4 0 26Q-4 4 -24 0Q-4 -4 0 -26Z'
      stroke(star,'#113860',6);stroke(star,'#edffff')
      c.restore()
    }
  }
  const texture=new T.CanvasTexture(el)
  texture.colorSpace=T.SRGBColorSpace
  return texture
}

// Each band is spun from a single profile. The return lip, flanks and
// highlight share their vertices even along the rotating blue enamel.
function spin(d:Draw,profile:[number,number,number][]){
  const last=profile.length-1
  d.sheet(64,last,(u,v)=>{
    const [r,z]=profile[Math.round(v*last)]
    return point(u*TAU,r,z)
  },(u,v)=>tint(profile[Math.round(v*last)][2],.91+.24*sin(TAU*u*2+.85)+.18*cos(TAU*u*3)))
}

function carrier(d:Draw){
  // The lamp lights the back of a fluted reflector. No reversed image
  // or vacant holes in the sky when the visitor walks behind the hull.
  spin(d,[[0,-.017,brass],[.117,-.021,copper],[.131,-.03,gilt],[.144,-.027,shadow],
    [.29,-.027,patina],[.303,-.035,brass],[.31,-.035,gilt],[.32,-.032,copper],
    [.356,-.032,shadow],[.365,-.023,brass],[.365,-.012,copper],[.361,-.01,navy],
    [.361,.007,sea],[.368,.01,copper],[.368,.021,brass],[.362,.025,gilt],
    [.353,.024,brass],[.351,.013,shadow],[.307,-.006,navy],[0,-.006,navy]])
  for(let i=0;i<stops*3;i++){
    const a=i*step/3
    lance(d,point(a,.148,-.029),point(a,i%3?.248:.292,-.03),.019,V(0,0,-.008),face,
      i%3?sea:brass,i%3?0x66c3af:gilt,4)
    if(i%3){
      d.egg(point(a,.273,-.028),[.009,.009,.007],brass,6,3)
      continue
    }
    // Slotted screws in the retaining hoop.
    const p=point(a+step*.5,.359,.025)
    d.egg(p,[.009,.009,.004],shadow,8,3)
    line(d,[p.clone().add(V(-.005,-.003,.004)),p.clone().add(V(.005,.003,.004))],.0015,gilt)
  }
  // Fixed sight and clevis. The moon passes directly under the sight
  // once a revolution. Neither fitting moves with the photographic plate.
  for(const s of [-1,1]){
    d.stroke([[0,s*.352,.02],[0,s*.373,.013],[0,s*.39,.002]],[.035,.03,.014],
      u=>tint(brass,.92+.4*cos(TAU*u+.65)),8,3,.64)
    for(const side of [-1,1]){
      lance(d,[0,s*.375,.019],[side*.088,s*.351,.024],.011,V(0,s*.01,.004),face,copper,gilt,4)
    }
  }
  d.egg([0,.373,.03],[.022,.024,.012],navy,8,4)
  lance(d,[0,.389,.038],[0,.35,.033],.013,V(0,0,.007),face,brass,ivory,4)
  d.egg([0,-.366,.028],[.024,.018,.012],shadow,10,4)
  d.egg([0,-.364,.037],[.016,.015,.008],0xe84a32,8,4)
  d.egg([-.005,-.358,.044],[.005,.004,.002],ivory,6,3)
}

function bezel(plate:T.Mesh){
  const d=new Draw()
  spin(d,[[.309,-.003,shadow],[.309,.01,brass],[.313,.015,ivory],[.317,.016,brass],
    [.319,.014,patina],[.347,.014,navy],[.349,.016,brass],[.35,.012,copper],[.35,.001,shadow]])
  for(let i=0;i<stops;i++){
    const a=TAU/4+step*i
    // Ivory crescent for the night plate, seven brass lozenges and
    // smaller divisions cut between the eight stops of the mechanism.
    if(i){
      lance(d,point(a-.047,.333,.017),point(a+.047,.333,.017),.011,V(0,0,.003),face,brass,ivory,4)
    }else{
      d.sheet(12,2,(u,v)=>{
        const t=TAU*(.126+.748*u)
        return V(.014*cos(t)+.011*v*sin(Math.PI*u),.333+.014*sin(t),.018)
      },(_u,v)=>v===.5?ivory:0x9becff)
    }
    for(let j=1;j<8;j++){
      const b=a+j*step/8
      line(d,[point(b,j===4?.32:.328,.016),point(b,.342,.016)],j===4?.0026:.0015,j===4?gilt:sea)
    }
  }
  mount(plate,d,'sun','Crescent bezel',false,false)
}

function glass(root:T.Group){
  const d=new Draw(),rim=new Draw(),pull=new Draw(),glint=new Draw()
  const clip=at(root,[0,0,.115]),casework=at(root,[0,0,.191])
  const hook=at(casework,[0,-.344,.008]),lever=at(hook,[0,-.067,.008])
  casework.rotation.x=-.167
  // A narrow brass collar on the existing lantern takes the two plates.
  d.ring([0,0,0],face,.172,.012,brass,32,5)
  for(const s of [-1,1]){
    d.beam([s*.149,0,-.09],[s*.17,0,.014],.038,.045,shadow,face)
    d.egg([s*.169,0,.012],[.024,.026,.014],gilt,7,4)
    rim.stroke([[s*.169,.011,-.065],[s*.142,.006,-.048],[s*.127,0,-.022]],
      [.018,.012,.025],brass,8,4)
  }
  mount(clip,d,'sun','Watch lantern · plate clips',false,false)
  const halo=new Draw()
  halo.ring([0,0,.013],face,.164,.005,ivory,32,4)
  const shine=mount(clip,halo,'sun','Window of the watch lantern',false,false)
  carrier(rim)
  mount(casework,rim,'sun','Brass glass carrier',false,false)
  // Set the loop below the pin, clear of the crescent at the fourth stop.
  const loop=.056,offset=loop-.065
  pull.ring([0,offset,0],face,loop,.014,shadow,24,6)
  pull.ring([0,offset,.006],face,loop,.013,(u,v)=>tint(brass,
    1.18+.53*sin(TAU*u*3)+.57*sin(TAU*v-.61)),32,8)
  for(const s of [-1,1])line(pull,arc(10,t=>point((t-.5)*1.01+(s<0?TAU/2:0),loop,.018)
    .add(V(0,offset,0))),.0028,ivory)
  pull.egg([0,-.071,0],[.02,.022,.015],brass,7,4)
  pull.stroke([[0,-.083,0],[-.006,-.135,-.008],[.012,-.171,-.015]],[.011,.022,.012],0xd3422b,6,6)
  pull.ring([0,-.099,-.002],[0,1,0],.016,.004,gilt,10,4)
  for(let i=-1;i<=1;i++)line(pull,[[i*.009,-.105,.013],[i*.013-.005,-.136,.013],[i*.012+.009,-.17,-.003]],.002,0xff9c63)
  mount(lever,pull,'sun','Storm pull',false,false)
  glint.ring([0,offset,.018],face,loop,.006,0xc1ffff,24,5)
  const bead=mount(lever,glint,'sun','Silver on brass',false,false)
  const shape=new T.CircleGeometry(radius+.004,64)
  const sun=new T.Mesh(shape,new T.MeshBasicMaterial())
  const moon=new T.Mesh(shape,new T.MeshBasicMaterial({transparent:true,depthWrite:false}))
  moon.position.z=.003
  sun.name='Sunlight on the shore'
  moon.name='The wolf’s path'
  casework.add(sun,moon)
  bezel(moon)
  const pulse=new Draw()
  pulse.egg([0,-.364,.039],[.016,.015,.009],0x73ffeb,8,4)
  pulse.egg([-.005,-.358,.047],[.005,.004,.002],ivory,6,3)
  for(const [a,b] of stars){
    const k=(radius+.004)/384
    pulse.ring([(a-384)*k,(384-b)*k,.006],face,30*k,.003,ivory,22,4)
  }
  // Traced on the *fixed* glass, under the last footprint. The signature
  // develops with the three star rims. No name on either unpaired plate.
  const scale=(radius+.004)/384
  const pen=(a:number,b:number)=>V((a-384)*scale,(384-b)*scale,.006)
  const stroke=(...p:[number,number][])=>{
    const last=p.length-1
    pulse.sheet(last,1,(u,v)=>{
      const i=Math.round(u*last),a=p[Math.max(0,i-1)],b=p[Math.min(last,i+1)]
      const across=V(b[1]-a[1],b[0]-a[0],0).normalize()
      return pen(...p[i]).addScaledVector(across,(v-.5)*(i&&i<last?.0056:.0025))
    },ivory)
  }
  stroke([294,632],[307,623],[315,623],[319,630],[314,652],[315,663],[323,665],[338,657],[353,639])
  stroke([359,623],[343,671],[333,690],[322,699],[310,696],[311,686],[337,670],[367,650])
  stroke([375,640],[365,661],[366,666],[374,666],[389,654],[400,639],[390,660],[392,666],[400,666],[414,654])
  stroke([424,639],[413,661],[416,666],[426,663],[440,655])
  pulse.egg(pen(429,625),[.004,.005,.003],gilt,8,4)
  stroke([366,681],[405,676],[450,676],[474,680])
  const matched=mount(casework,pulse,'sun','Three stars in the rings',false,false)
  function develop(){
    if(sun.material.map||typeof document==='undefined')return
    for(const item of [sun,moon]){
      item.material.map=negative(item===moon)??null
      item.material.needsUpdate=true
    }
  }
  return {clip,shine,casework,hook,lever,bead,sun,moon,matched,develop}
}

export function watchGlass(w:World,enabled:()=>boolean,calm:()=>boolean,tell:(s:string)=>void,complete:()=>void,
    letters?:{open:()=>void,finished:()=>boolean}){
  const root=at(w.root,[x,w.ground(keepsake.x,keepsake.z)+watchLantern.y,z])
  root.name='The last light'
  const g=glass(root),aim=V(),to=V()
  let now=0,started=-Infinity,turned=-Infinity,tug=-Infinity,slot=initial
  let raised=false,called=false,focused=false,seen=false
  const active=()=>!called&&enabled()
  const onSide=()=>{
    const eye=w.camera.position
    return eye.z>z+.24&&(eye.x-x)**2+(eye.z-z)**2<3.2**2&&active()
  }
  const settled=()=>now-started>=rise&&now-turned>=turn
  const aligned=()=>raised&&slot===0&&settled()
  const unread=()=>!!letters&&!letters.finished()
  function pose(){
    const still=calm()
    if(still)started=turned=tug=-Infinity
    g.shine.visible=focused&&!raised
    g.casework.visible=raised
    if(!raised)return
    if(root.visible)g.develop()
    const lift=1-smooth(0,rise,now-started)
    g.casework.position.y=-.34*lift
    g.casework.position.z=.191+.104*lift
    g.casework.rotation.x=-.167-.43*lift
    g.moon.rotation.z=(slot+1-smooth(0,turn,now-turned))*step
    const finished=aligned()&&!active()
    g.matched.visible=aligned()
    g.bead.visible=g.matched.visible&&!finished&&!unread()
    g.bead.scale.setScalar(still?1:1+.065*Math.sin(now*5))
    // The loop lifts toward the visitor and settles back into its seat.
    // Once opened the camera plates stay here, even on a later visit.
    const swing=Math.sin(Math.PI*smooth(0,finished?.78:.35,now-tug))
    g.hook.rotation.x=-(finished?1.28:.69)*swing
    const glimmer=finished?Math.sin(Math.PI*smooth(.1,1.25,now-tug)):0
    g.sun.material.color.setScalar(1+.56*glimmer)
    g.moon.material.color.setScalar(1+.88*glimmer)
    if(!seen&&g.matched.visible&&root.visible&&!finished){
      seen=true
      letters?.open()
    }
  }
  // The final gesture is deliberately off the axis of both the moving
  // plate and the sail. Repeatedly turning the dial cannot call the storm.
  function sight(){
    g.lever.getWorldPosition(to).sub(w.camera.position)
    w.camera.getWorldDirection(aim)
    const along=to.dot(aim)
    return along>0&&to.lengthSq()-along*along<.165**2
  }
  const action=(label:string,anchor:T.Object3D,live:()=>boolean,press:()=>void,radius=.194)=>{
    const p=at(anchor)
    p.name=label
    const available=()=>onSide()&&live()
    w.addAction({label,anchor:p,radius,reach:2.8,enabled:available,
      focus:v=>{focused=v},use(){
        if(!available())return
        press()
        pose()
      }})
  }
  action('Hold up the glass',g.clip,()=>!raised,()=>{
    raised=true;started=now
    w.sound('hatch',root.position)
    tell(turnHint)
  })
  // Leave the plates together until the last page is acknowledged.
  // Escape, closing with the pointer, or a reload must all leave a
  // reachable way back in, even if the visitor is looking at the pull.
  if(letters)action('Read the letters',g.casework,()=>aligned()&&unread(),letters.open,.49)
  action('Turn the night glass',g.casework,()=>raised&&settled()&&!sight()&&(slot!==0||!unread()),()=>{
    slot=(slot+stops-1)%stops
    turned=now
    w.sound(slot===0?'chime':'hatch',root.position)
    if(slot===0)tell(unread()?readHint:pullHint)
    else if(slot===stops-1)tell(turnHint)
  })
  action('Try the ring',g.lever,()=>raised&&slot!==0&&settled()&&sight(),()=>{
    tug=now
    w.sound('hatch',g.lever.getWorldPosition(V()))
    tell('The ring catches. '+turnHint)
  })
  action('Call the storm',g.lever,()=>aligned()&&!unread()&&sight(),()=>{
    called=true
    tug=now
    w.sound('hatch',g.lever.getWorldPosition(V()))
    complete()
  })
  const tick:Update=(t,_dt,eye)=>{
    now=t
    root.visible=(eye.x-x)**2+(eye.z-z)**2<24**2&&(active()||aligned())
    if(root.visible)pose()
  }
  function restore(data?:unknown,completed=false){
    const state=data as {raised?:unknown,slot?:unknown}|undefined
    const n=state?.slot
    const valid=state?.raised===true&&typeof n==='number'&&Number.isInteger(n)&&n>=0&&n<stops
    raised=valid
    slot=valid?n:initial
    // Loading a settled image should not open a dialogue during spawn.
    // The name on the image is distinct from reading the family record.
    seen=raised&&(slot===0||completed)
    started=turned=tug=-Infinity
    called=focused=false
    root.visible=false
    pose()
  }
  restore()
  const note=()=>!raised?watchClue:slot!==0?turnHint:unread()?readHint:pullHint
  return {tick,record:()=>({raised,slot}),restore,note,get developed(){return seen}}
}
