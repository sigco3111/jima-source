import * as T from 'three'
import {at,Draw,material,tint} from './shape.ts'
import {mix,random,TAU} from './math.ts'
import {lever} from './home-props.ts'
import type {World} from './world.ts'

// The bottom border stays on show when the rest is wound on the spindle.
// The same dyes tie the painted cloth to the bindings on its lifting rail.
const colours=[
  [0x174c55,0x359486,0xff8055], // Nao, a sounding chart
  [0x222c57,0x5478ac,0xf57943], // Isao, the watch light
  [0x184e48,0x6aab66,0xf06f60], // Rin, a flowering cutting
  [0x643446,0xc56347,0x4eb9ad]  // Kei, a patched lug sail
]
const cream=0xffedc3,brass=0xffc163
const hex=(colour:number)=>'#'+colour.toString(16).padStart(6,'0')

function clothPrint(id:number){
  if(typeof document==='undefined')return null
  const canvas=document.createElement('canvas')
  canvas.width=720;canvas.height=576
  const c=canvas.getContext('2d')!
  const [ink,field,accent]=colours[id].map(hex),ivory=hex(cream),gold=hex(brass)
  const seed=random(713+id)
  function path(d:string,colour:string,width=0){
    const p=new Path2D(d)
    if(width){c.strokeStyle=colour;c.lineWidth=width;c.stroke(p)}
    else{c.fillStyle=colour;c.fill(p)}
  }
  function dot(x:number,y:number,r:number,dye:string,stroke=0){
    c.beginPath();c.arc(x,y,r,0,TAU)
    if(stroke){c.strokeStyle=dye;c.lineWidth=stroke;c.stroke()}
    else{c.fillStyle=dye;c.fill()}
  }
  function radial(x:number,y:number,n:number,draw:(i:number)=>void){
    c.save();c.translate(x,y)
    for(let i=0;i<n;i++){draw(i);c.rotate(TAU/n)}
    c.restore()
  }
  c.lineCap=c.lineJoin='round'
  const ground=c.createLinearGradient(0,0,0,490)
  ground.addColorStop(0,ink);ground.addColorStop(.83,field);ground.addColorStop(1,ink)
  c.fillStyle=ground;c.fillRect(0,0,720,576)
  c.save();c.beginPath();c.rect(27,23,666,465);c.clip()
  if(id===0){
    // Depth contours, an interrupted route and the eight points of a rose.
    for(let j=0;j<8;j++){
      c.save();c.translate(j*18,-j*8)
      path('M-150 88 C93 16 188 170 57 252 S186 370 36 592',field,6)
      c.restore()
    }
    c.setLineDash([4,14])
    path('M70 433 Q172 415 194 300 T395 222 T633 136',ivory,5)
    c.setLineDash([])
    for(const [x,y] of [[70,433],[194,300],[633,136]]){
      dot(x,y,15,ink);dot(x,y,11,accent);dot(x,y,5,ivory)
    }
    dot(397,238,164,ink)
    for(const r of [120,158,171])dot(397,238,r,gold,4)
    radial(397,238,48,i=>path(i%3?'M0 -134V-143':'M0 -127V-151',ivory,3))
    radial(397,238,8,i=>{
      const h=i%2?104:197
      path('M-25 0 L0 -'+h+' V0Z',i===0?accent:ivory)
      path('M25 0 L0 -'+h+' V0Z',i===0?'#bf4732':gold)
    })
    dot(397,238,34,ink);dot(397,238,20,accent);dot(397,238,10,gold)
  }else if(id===1){
    dot(505,157,90,ivory)
    for(let i=0;i<46;i++)dot(48+624*seed(),40+212*seed(),1.3+seed()*2.4,ivory)
    path('M256 140 L-30 18 V289 L256 167 L744 287 V79Z','#ffd784')
    path('M49 370 Q201 299 351 362 T724 338 L728 500 H0Z',ink)
    path('M110 408 Q201 330 292 354 T488 425 L36 442Z',field)
    path('M195 367 L229 190 H286 L320 367Z',ivory)
    path('M216 261 L297 249 L305 290 L208 302Z M233 180H281V126H233Z',accent)
    path('M213 187H300 M230 169V132H283V169',ink,10)
    path('M201 132L256 94L310 132Z',ink)
    dot(256,151,17,ivory);dot(256,93,9,gold)
    path('M256 215V229 M256 319V363',ink,13)
    for(let i=0;i<6;i++)path('M'+(440+i*6)+' '+(370+16*i)+'h'+(132-i*14),gold,5)
  }else if(id===2){
    dot(345,238,193,'#f8d489')
    const stem='M221 509 Q202 409 335 329 T451 130 M330 331 Q258 311 239 195 M409 267 Q532 295 582 195'
    path(stem,ink,13)
    for(const [x,y,a] of [[225,432,-1.12],[260,381,1.83],[349,321,1.54],[410,258,-.91],
      [282,308,-1.48],[253,243,.91],[447,205,1.08],[522,263,1.88],[555,233,-.93]]){
      c.save();c.translate(x,y);c.rotate(a)
      path('M0 0 Q-69 -66 0 -130 Q63 -47 0 0Z',ink)
      path('M0 0 Q-56 -69 0 -130 Q-12 -50 0 0Z',field)
      path('M0 0 Q-10 -46 0 -102',ivory,3)
      c.restore()
    }
    for(const [x,y,r] of [[450,133,1],[238,184,.82],[584,185,.56]]){
      c.save();c.translate(x,y);c.scale(r,r)
      radial(0,0,6,()=>path('M0 8C-75 -44 -16 -97 0 -82 C21 -89 58 -40 0 8Z',accent))
      radial(0,0,6,()=>path('M-2 -4L0 -59L7 -18Z',ivory))
      dot(0,0,25,ink);dot(0,0,16,gold);c.restore()
    }
  }else{
    dot(468,177,109,gold)
    path('M73 385 Q326 410 622 351 Q558 453 440 458 L189 446Z',ink)
    path('M98 390 Q314 415 601 362 M334 405V71',gold,9)
    path('M326 102 Q247 220 109 352 L323 342Z M346 154 L472 199 L556 328 L346 342Z',ivory)
    path('M347 285L524 277L552 318L346 330Z M325 284L196 297L140 336L325 327Z',accent)
    path('M335 67 Q278 95 208 67 L226 92 L202 110 Q288 137 335 96Z',accent)
    path('M341 74L609 359 M324 102L80 385',gold,4)
    path('M380 185L451 206L462 258L377 249Z',field)
    c.setLineDash([5,7]);path('M380 185L451 206L462 258L377 249Z',ink,4);c.setLineDash([])
  }
  if(id!==2)for(let i=0;i<12;i++){
    const x=i*68-14,y=454+12*Math.sin(i*1.53)
    path('M'+x+' '+y+'q32 -20 59 0',i%3?ivory:gold,5)
  }
  c.restore()
  c.strokeStyle=ivory;c.lineWidth=5;c.strokeRect(24,20,672,472)
  c.fillStyle=ink;c.fillRect(0,495,720,81)
  for(let j=0;j<12;j++){
    c.save();c.translate(30+j*60,531)
    const dye=j%2?field:accent
    if(id===0){
      path('M-30 0 L0 -23 L30 0 L0 23Z',dye)
      path('M-14 0 L0 -11 L14 0 L0 11Z',ivory)
    }else if(id===1){
      radial(0,0,8,()=>path('M-5 -9L0 -24L5 -9Z',dye))
      dot(0,0,8,ivory)
    }else if(id===2){
      radial(0,0,6,()=>path('M0 0Q-17 -18 0 -23Q17 -18 0 0Z',dye))
      dot(0,0,6,gold)
    }else{
      path('M-20 13L4 -23V13Z M9 -15L22 10L9 12Z',ivory)
      path('M-25 15H25L18 23H-12Z',dye)
    }
    c.restore()
  }
  c.setLineDash([6,5]);path('M0 499H720M0 561H720',gold,3)
  c.fillStyle='#fff4d516'
  for(let y=0;y<576;y+=3)c.fillRect(0,y,720,1)
  c.fillStyle='#25151f1a'
  for(let x=0;x<720;x+=4)c.fillRect(x,0,1,576)
  const map=new T.CanvasTexture(canvas)
  map.colorSpace=T.SRGBColorSpace
  map.anisotropy=4
  return map
}

/** A spring roller fitted just behind the model cabinet. The hem carries
 * the pattern down the window at its woven scale as the spindle pays out. */
export function windowShade(w:World,id:number,shade:{value:number}){
  const [ink,field,accent]=colours[id]
  const mount=at(w.root,[-3.438,3.065,2.22],Math.PI/2)
  mount.name=['Sounding chart','Watch light','Dewflower','Patched sail'][id]+' · shade'
  const trim=new Draw(),roll=new Draw(),fabric=new Draw(),hem=new Draw(),cord=new Draw()
  const axis:[number,number,number]=[1,0,0]
  const spindle=at(mount,[0,0,.069]),rail=at(mount)
  roll.stroke([[-1.254,0,0],[1.254,0,0]],.069,(u,v)=>tint(field,.87+.14*Math.cos(u*TAU*6)),24,2)
  hem.stroke([[-1.236,0,0],[1.236,0,0]],.021,ink,12,2)
  for(const side of [-1,1]){
    const x=side*1.266
    trim.beam([x,0,-.158],[x,0,.136],.113,.134,ink)
    trim.egg([x,0,.139],[.042,.042,.02],brass,10,6)
    for(const r of [1.19,1.224]){
      roll.ring([side*r,0,0],axis,.07,.012,brass,20,5)
      hem.ring([side*r,0,0],axis,.023,.007,brass,12,4)
    }
    // A beaded pull on the street side, clear of the glass and the lamp.
    cord.stroke([[0,0,side*.067],[0,-1.286,side*.021]],.009,cream,6,1)
  }
  trim.stroke([[-1.256,0,.069],[-1.358,0,.069]],.026,brass,10,2)
  trim.ring([-1.34,0,.069],axis,.067,.016,brass,24,6)
  cord.egg([0,-1.29,0],[.044,.064,.043],accent,12,6)
  cord.ring([0,-1.422,0],[0,0,1],.099,.016,brass,30,7)
  cord.stroke([[0,-1.51,0],[0,-1.655,0]],[.017,.025,.052],field,12,5)
  cord.egg([0,-1.544,0],[.034,.031,.034],brass,10,5)
  trim.build(mount).name='Shade brackets'
  const pull=at(mount,[-1.34,0,.069])
  cord.build(pull).name='Brass shade pull'
  roll.build(spindle).name='Shade roller'
  hem.build(rail).name='Weighted hem'
  const cloth=material('paint')
  cloth.map=clothPrint(id)
  fabric.sheet(40,16,(u,v)=>[(2*u-1)*1.21,v-1,.017*Math.sin(v*Math.PI)*Math.sin(7*TAU*u)],
    (u,v)=>tint(0xffffff,.88+.098*Math.cos(7*TAU*u)+.022*v))
  const screen=fabric.build(mount,cloth)
  screen.name='Woven shade'
  const turn=lever(w,pull,[0,-1.422,0],['Lower the shade','Raise the shade'],'flutter',3.94,'shade')
  return (dt:number)=>{
    shade.value=turn(dt)
    const length=mix(.275,1.935,shade.value)
    rail.position.y=-length
    screen.scale.y=length
    spindle.rotation.x=-(length-.275)/.069
    pull.rotation.x=-.06*Math.sin(Math.PI*shade.value)
    if(cloth.map)cloth.map.repeat.y=length/1.935
  }
}
