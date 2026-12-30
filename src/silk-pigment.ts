import * as T from 'three'
import {random, TAU} from './math.ts'

// Paired margins of a wing, in its *rest* drawing plane. Each station is
// [costa x,y, inner margin x,y]. The last stations of the lower wing curl
// back into the wake. They make a real narrow twist, even in the shadow.
const fore=[
  [704,226,704,279],[622,218,616,300],[560,182,540,342],
  [486,133,484,366],[426,101,428,381],[371,74,386,386],
  [331,56,342,393],[293,43,316,404],[251,33,279,414],
  [218,28,248,408],[184,24,228,402],[146,22,204,408],
  [110,24,170,419],[79,28,141,412],[59,33,127,398],
  [44,38,108,381],[34,44,96,358],[23,51,86,327],
  [15,61,89,298],[11,72,81,272],[10,82,52,253],
  [12,91,38,221],[16,99,47,178],[21,104,46,149],
  [24,111,37,130],[27,118,31,123]
]
const hind=[
  [633,265,683,302],[550,293,680,360],[457,326,668,431],
  [380,359,652,511],[314,391,627,567],[266,424,614,607],
  [224,461,593,633],[193,501,583,650],[177,529,569,649],
  [166,551,556,669],[163,570,535,697],[168,579,510,715],
  [179,582,481,719],[176,602,441,735],[176,632,414,745],
  [183,640,409,721],[202,632,390,707],[224,651,353,714],
  [237,681,309,733],[239,718,274,767],[227,758,243,808],
  [201,794,211,842],[163,820,166,863],[117,845,128,877],
  [79,878,103,898],[59,913,93,927],[58,946,94,955],
  [78,981,109,960],[110,1002,128,967],[148,994,137,958],
  [168,966,146,953],[161,937,144,948],[141,932,142,943],
  [133,943,140,949]
]
const rails=(a:number[][])=>{
  const spline=(i:number)=>new T.CatmullRomCurve3(a.map(q=>new T.Vector3(q[i],q[i+1],0)),false,'catmullrom',.46)
  const outer=spline(0),inner=spline(2)
  return {outer,inner,n:a.length-1}
}
export const margins=[rails(fore),rails(hind)]
export const pageWidth=736,pageHeight=1232,overleaf=216

type Tone=string|CanvasGradient
let atlas:T.Texture|undefined

// The veins and scale barbules are painted once on the same curved margins
// used to loft the 3D wings. Light through a nacre window uses the opacity
// channel. The tiny moths share both this atlas and its complete mip chain.
export function silkPigment(){
  if(atlas)return atlas
  if(typeof document==='undefined')return null
  const paper=document.createElement('canvas')
  const scale=1.5
  paper.width=pageWidth*scale
  paper.height=pageHeight*scale
  const c=paper.getContext('2d')!
  c.scale(scale,scale)
  c.lineCap=c.lineJoin='round'
  const rng=random(56913)
  const fill=(p:Path2D,t:Tone)=>{c.fillStyle=t;c.fill(p)}
  const stroke=(p:Path2D,t:Tone,r:number)=>{c.strokeStyle=t;c.lineWidth=r;c.stroke(p)}
  const wash=(x:number,y:number,a:number,b:number,...pigments:string[])=>{
    const g=c.createLinearGradient(x,y,a,b)
    pigments.forEach((t,i)=>g.addColorStop(i/(pigments.length-1),t))
    return g
  }
  const leaf=(x:number,y:number,dx:number,dy:number,r:number,t:Tone,bend=.8)=>{
    const l=Math.hypot(dx,dy),nx=-dy*r/l,ny=dx*r/l
    const p=new Path2D()
    p.moveTo(x,y)
    p.bezierCurveTo(x+.26*dx+nx*(1+bend),y+.26*dy+ny*(1+bend),
      x+.65*dx+1.28*nx,y+.65*dy+1.28*ny,x+dx,y+dy)
    p.bezierCurveTo(x+.56*dx-nx,y+.56*dy-ny,x+.15*dx+nx*(bend-.83),y+.15*dy+ny*(bend-.83),x,y)
    fill(p,t)
  }
  const vein=(d:string,w=3.45)=>{
    const p=new Path2D(d)
    stroke(p,'#48253899',1.66*w)
    stroke(p,'#cd7733',w*1.11)
    stroke(p,'#ffc870',w*.74)
    c.translate(.39,-.41)
    stroke(p,'#fff4b5',w*.26)
    c.translate(-.39,.41)
  }
  const sprig=(x:number,y:number,r:number,angle:number,n:number,bow:number)=>{
    c.save()
    c.translate(x,y)
    c.rotate(angle)
    const stem=new Path2D()
    stem.moveTo(0,0)
    stem.quadraticCurveTo(.52*r,bow*2,r,0)
    stroke(stem,'#eab261',1.82)
    for(let i=0;i<n;i++){
      const u=(i+.3)/n,l=r/n*(1.33+.8*Math.sin(Math.PI*u)),x=u*r,y=4*u*(1-u)*bow
      const rise=4*(1-2*u)*bow/r,h=(i%2?-1:1)*(.47+.18*rng())+rise
      const dy=l*h,w=l*(.096+.055*rng())
      leaf(x,y,l,dy,w,'#f6ba58',-.2)
      leaf(x+.6,y-.5,l*.85,dy*.84,.63*w,'#ffe89d',-.8)
      leaf(x+.6,y,l*.63,dy*.51,.27*w,'#ffeebe')
    }
    c.restore()
  }
  const pearl=(d:string,x:number,y:number,a:number,b:number,n=32)=>{
    const p=new Path2D(d)
    fill(p,wash(x,y,a,b,'#a3564d','#e39b79','#efbfb3','#fffbc8','#b2d8d9','#b69abb','#fddf9c'))
    c.save()
    c.clip(p)
    const size=Math.hypot(x-a,y-b)
    for(let i=0;i<n;i++){
      const l=size*(rng()*.37+.053),q=rng()*.3-1.09
      leaf(x+(rng()-.5)*size*2,y+(rng()-.5)*size*2,
        l*Math.cos(q),l*Math.sin(q),.033*size*rng()+.54,i%3?'#fff9d8ad':'#97c3d7b4')
    }
    c.globalCompositeOperation='destination-out'
    fill(p,'#00000076')
    c.restore()
    vein(d,2.29)
  }
  const star=(x:number,y:number,r:number)=>{
    leaf(x-r,y,r*2,.25,.15*r,'#ffda87',.14)
    leaf(x-.8,y-1.46*r,1.6,r*2.92,r*.15,'#fff1b4',.16)
  }
  const moon=(x:number,y:number,r:number,turn:number)=>{
    c.save()
    c.translate(x,y);c.rotate(turn)
    const cut=1.073
    const p=new Path2D()
    p.arc(0,0,r,cut,TAU-cut)
    p.bezierCurveTo(-.64*r,-.94*r,-.69*r,.86*r,r*Math.cos(cut),r*Math.sin(cut))
    p.closePath()
    stroke(p,'#733e32',4.4)
    fill(p,wash(-r,0,r*.33,r*.78,'#ffdb65','#e2892e','#ffcb51'))
    stroke(p,'#ffebb0',2.18)
    c.save()
    c.clip(p)
    for(let i=0;i<310;i++){
      const a=rng()*TAU,d=rng()*r
      c.fillStyle=i%3?'#fff5c0ce':'#fbf1b389'
      c.fillRect(d*Math.cos(a),d*Math.sin(a),rng()*2.47+.82,rng()*2.16+.6)
    }
    c.restore()
    star(.77*r,-.126*r,8.4)
    star(-.79*r,-.23*r,5.2)
    c.restore()
  }
  const fringe=(index:number)=>{
    const {outer,inner,n}=margins[index],m=n*9
    const line=(curve:T.CatmullRomCurve3)=>{
      const p=new Path2D()
      for(let j=0;j<=m;j++){
        const q=curve.getPoint(j/m)
        if(j)p.lineTo(q.x,q.y)
        else p.moveTo(q.x,q.y)
      }
      return p
    }
    for(const [i,edge] of [outer,inner].entries()){
      const p=line(edge)
      stroke(p,'#582d36',i?23:15)
      stroke(p,'#cc754d',i?20:12)
      stroke(p,'#fac678',i?17:8.6)
      stroke(p,'#ffecac',i?12:4.6)
      for(let j=0;j<m*1.17;j++){
        const t=(j+rng())/(m*1.17)
        if(t>=1)continue
        const q=edge.getPoint(t),h=(i?outer:inner).getPoint(t)
        const w=(i?12:5)*(.54+.51*rng())/(q.distanceTo(h)+11)
        leaf(q.x,q.y,w*(h.x-q.x)+1,w*(h.y-q.y),.92,'#b96a455b')
      }
      stroke(p,'#9b5035',2.23)
    }
  }
  // The marbling follows the root, then forks into finer marks parallel
  // to the outer margin. Nothing is generated or resampled on a stroke.
  const scales=(index:number)=>{
    const {outer,inner}=margins[index]
    for(let i=0;i<2240;i++){
      const t=rng(),u=rng(),q=outer.getPoint(t).lerp(inner.getPoint(t),u)
      const k=Math.min(1,t+.005+.036*rng())
      const p=outer.getPoint(k).lerp(inner.getPoint(k),u)
      leaf(q.x,q.y,p.x-q.x,p.y-q.y,.28+rng()*1.76,
        i%5===1?'#6a362420':i%3?'#fffad524':'#ebac6244')
    }
  }

  c.fillStyle=wash(11,68,176,384,'#df9155','#d57358','#984142','#de7550','#ffba66','#ffd485')
  c.fillRect(0,0,pageWidth,451)
  fill(new Path2D('M18 12 Q172 19 264 46 C364 73 511 189 670 245 L405 251 C367 204 249 174 212 249 C180 309 113 312 98 362 Q100 140 164 144 Q228 123 289 175 Q261 78 160 28Z'),
    wash(131,43,283,303,'#182d43','#2a6371','#124650','#498777'))
  fill(new Path2D('M115 9 C226 29 230 163 284 171 Q180 99 87 186 Q130 108 181 92 Q112 3 45 48Z'),'#bd6545')
  fill(new Path2D('M108 -4 C260 16 223 173 309 184 Q367 211 416 244 Q472 265 667 261 L630 0Z'),
    wash(313,12,417,225,'#162d42','#184658','#1d625f','#123d55','#639578'))
  fill(new Path2D('M101 377 C124 337 167 306 213 292 C259 279 266 344 372 278 C432 241 546 273 612 263 Q488 281 343 365 Q229 393 175 441 L89 431Z'),
    wash(194,304,223,412,'#163a4f','#316f76','#6baa83','#ebca65'))
  fill(new Path2D('M232 24 C323 41 285 149 382 187 Q437 194 487 202 C427 104 351 39 232 24Z'),
    wash(310,49,467,232,'#5c9682','#277478','#14364d','#5d9b74'))
  for(const d of [
    'M58 254 Q111 237 130 176 Q105 229 143 262 Q114 281 101 357Z',
    'M41 66 Q85 15 161 26 Q267 73 289 175 Q205 97 108 161Z',
    'M271 47 Q331 41 361 99 Q316 51 312 119Z',
    'M263 162 C175 100 79 195 132 278 C118 166 183 125 263 162',
    'M93 390 Q198 255 317 316 Q213 290 124 409Z',
    'M423 161 Q484 238 611 235 Q526 184 423 161'
  ])fill(new Path2D(d),'#f7c76538')
  for(const d of [
    'M7 71 Q134 -28 235 95 C265 143 238 148 331 209 Q435 270 577 250',
    'M267 48 C327 101 274 197 449 199 C551 196 520 250 631 248',
    'M290 169 C183 97 75 205 121 317',
    'M96 371 Q129 297 214 285 C263 276 270 344 397 261 Q497 252 624 255',
    'M130 405 Q235 286 312 320 Q382 319 431 262',
    'M275 413 Q315 311 441 282 Q556 262 622 266'
  ])vein(d,2.51)
  // A single opaque eye set between the leading and radial veins.
  const eye='M192 286 C244 262 210 211 283 201 Q352 191 401 247 L434 257 Q384 258 367 277 C287 335 249 269 192 286Z'
  fill(new Path2D(eye),wash(275,200,304,307,'#954738','#e07a4a','#fbac50','#ad4a36'))
  vein(eye,3.2)
  const seed='M239 263 C254 260 257 216 308 219 C346 219 363 242 384 252 Q362 259 339 282 C297 311 267 266 239 263Z'
  fill(new Path2D(seed),wash(276,213,314,285,'#dc8433','#fff5aa','#ffe7a4','#ffa94c'))
  vein(seed,2.4)
  fill(new Path2D('M277 255 C291 221 320 217 345 251 C318 286 297 288 277 255Z'),
    wash(304,232,316,275,'#1e354b','#19656b','#6fa675','#ecd074'))
  vein('M243 263 Q280 259 312 254 Q353 243 382 254',.93)
  pearl('M20 74 Q20 49 54 43 C102 33 107 55 76 70 C39 91 14 101 20 74Z',32,43,74,90)
  pearl('M96 59 Q126 23 184 78 Q168 88 123 80 Q97 75 96 59Z',134,41,127,96)
  pearl('M38 110 Q44 90 86 76 Q130 80 115 90 Q76 132 38 110Z',53,74,95,125)
  pearl('M70 138 Q108 79 164 88 Q210 88 241 133 Q186 119 145 140 Q91 154 70 138Z',127,74,169,154)
  pearl('M196 410 Q228 348 284 339 Q264 387 239 401Z',252,341,232,405)
  pearl('M248 407 Q270 339 333 334 Q310 409 248 407Z',314,327,275,421)
  pearl('M421 193 Q463 206 500 199 Q542 212 589 246 Q487 264 421 193Z',477,164,522,261)
  const p=new Path2D('M307 420 Q398 286 597 260 Q465 308 440 391Z')
  fill(p,wash(423,291,462,375,'#822f3b','#bf5d52','#ed8657','#ffbf74','#fcdf9b'))
  for(let j=0;j<25;j++){
    const x=349+9.8*j,y=394-.49*(x-349)
    leaf(x,y,86-1.9*j,-97+j*2.74,4.9,j%3!==0?'#a641423f':'#fff7a97d')
  }
  for(const d of ['M455 288 Q401 311 335 400','M520 275 Q470 293 404 383',
    'M575 265 Q511 292 464 375','M94 185 Q114 160 189 144','M68 238 Q121 212 156 170',
    'M43 154 Q70 177 113 154','M180 376 Q217 310 306 318'])
    vein(d,1.11)
  scales(0)
  sprig(313,184,186,2.72,14,51)
  sprig(518,263,177,2.78,14,13)
  sprig(345,206,119,-2.34,7,-23)
  moon(381,132,36,.08)
  for(const [x,y,r] of [[201,42,3],[223,51,4],[240,64,6],[268,93,3],[323,109,5],[339,124,2],[377,197,3],[146,167,2]])star(x,y,r)
  fringe(0)

  c.translate(0,overleaf)
  c.fillStyle=wash(247,453,461,749,'#993f40','#cd6752','#f5a450','#fdd373','#db713e')
  c.fillRect(0,238,pageWidth,778)
  fill(new Path2D('M661 266 Q437 272 303 443 Q248 505 249 693 C224 856 74 821 58 935 Q85 881 154 869 Q261 831 287 755 Q356 616 457 574 Q560 552 572 517 Q604 523 598 618 Q665 535 679 321Z'),
    wash(289,425,519,676,'#2c5966','#16445a','#19605e','#7dae75','#f9d267'))
  fill(new Path2D('M635 296 C391 364 396 397 315 494 Q286 537 286 599 C341 500 437 587 497 473 Q582 333 605 466 Q652 393 635 296Z'),
    wash(391,356,493,522,'#418f85','#16344c','#193c53','#3f857a'))
  for(const d of [
    'M640 297 Q325 389 301 503 Q236 751 205 798 Q181 821 131 850 C52 897 45 966 97 989',
    'M622 346 C421 366 327 437 300 647 Q296 729 233 792 Q195 840 142 858',
    'M658 343 Q569 371 520 487 Q488 568 389 575 Q326 596 274 759 Q211 848 128 873',
    'M593 397 Q538 488 506 541 Q475 571 373 586 Q327 608 296 695',
    'M630 315 C631 476 619 457 585 552 Q565 519 527 582 Q508 569 488 578'
  ])vein(d,2.51)
  pearl('M201 526 Q233 477 313 447 Q273 512 206 559Z',274,453,221,552)
  pearl('M243 596 Q249 561 289 520 Q285 574 246 650Z',271,528,234,631)
  pearl('M309 683 Q371 561 465 575 Q408 660 309 683Z',388,584,421,667)
  pearl('M390 646 Q422 589 480 569 Q477 639 437 693 Q420 636 390 646Z',439,553,447,690)
  pearl('M444 691 Q463 658 505 543 Q532 650 444 691Z',481,565,505,681)
  pearl('M506 653 Q497 562 546 544 Q568 601 506 653Z',507,529,563,643)
  pearl('M554 605 Q539 551 576 516 Q603 537 584 604 Q574 589 554 605Z',560,515,589,600)
  pearl('M488 441 Q505 357 606 322 Q579 402 488 441Z',579,333,530,442)
  fill(new Path2D('M249 684 C230 832 148 824 83 885 C44 927 74 994 121 993 Q58 957 98 898 C143 850 235 885 292 703Z'),
    wash(151,807,195,878,'#1e535e','#579485','#f4bf57','#ec8563'))
  for(const d of ['M110 994 C59 959 61 887 161 844 Q245 796 263 696',
    'M104 984 C52 877 210 874 252 782','M416 744 Q403 680 334 710',
    'M552 660 Q577 577 591 643','M565 651 Q518 728 482 704'])vein(d,1.93)
  scales(1)
  sprig(503,502,179,2.86,14,12)
  sprig(379,545,74,-2.4,7,-10)
  moon(409,476,43,-.58)
  for(const [x,y,r] of [[363,460,2],[374,453,3],[428,394,4],[355,414,5],[372,398,2],[481,507,4]])star(x,y,r)
  fringe(1)
  atlas=new T.CanvasTexture(paper)
  atlas.name='Sickle and nacre · scales on both vanes'
  atlas.colorSpace=T.SRGBColorSpace
  atlas.flipY=false
  atlas.anisotropy=4
  return atlas
}
