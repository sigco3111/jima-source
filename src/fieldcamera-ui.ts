import * as T from 'three'
import {at} from './shape.ts'
import {print} from './lettering.ts'
import {clamp,mix,random} from './math.ts'
import {cameraDefaults,type CameraSettings} from './journal.ts'

const W=462,H=586,rail=153
const {cos,sin,PI,abs,log,min,max,round}=Math
type Ink=CanvasRenderingContext2D
const stops=[1.4,2,2.8,4,5.6,8,11,16]
const metres=[.25,.35,.5,.7,1,1.4,2,2.8,4,5.6,8,11,16,22,32,45,64,100]
const distanceMark=(v:number)=>log(v/.25)/log(400)
const apertureMark=(v:number)=>log(v/1.4)/log(16/1.4)
const signed=(n:number)=>n<0?'−'+(-n):n?'+'+n:'0'
function adjacent(steps:number[],v:number,d:number){
  if(d<0){
    for(let i=steps.length-1;i>=0;i--)if(steps[i]<v)return steps[i]
    return steps[0]
  }
  return steps.find(x=>x>v)??steps[steps.length-1]
}
const reading=(p:CameraSettings)=>[
  p.focusDistance?p.focusDistance+' m':p.autofocus?'Auto':'Locked',
  'f/'+p.aperture,signed(p.exposure)+' EV',round(p.sharpness*100)+'%'
]
const names=['Focus','Aperture','Exposure','Sharpness','Reset','Back']
const focus=0,aperture=1,exposure=2,sharpness=3,reset=4,backRow=5
const marks=(p:CameraSettings)=>[p.focusDistance?distanceMark(p.focusDistance):-1,
  apertureMark(p.aperture),.5+p.exposure*.5,p.sharpness]
const even=Array.from({length:21},(_,j)=>j/20)
const ticks=[metres.map(distanceMark),stops.map(apertureMark),even,even]

function gradient(c:Ink,y:number,h:number,colors:string[]){
  const g=c.createLinearGradient(0,y,0,y+h)
  colors.forEach((colour,i)=>g.addColorStop(i/(colors.length-1),colour))
  return g
}
function rect(c:Ink,w:number,h:number,r:number,fill:string|CanvasGradient,x=0,y=0){
  c.fillStyle=fill;c.beginPath();c.roundRect(x-w*.5,y-h*.5,w,h,r);c.fill()
}
function circle(c:Ink,x:number,y:number,r:number,fill:string|CanvasGradient){
  c.fillStyle=fill;c.beginPath();c.arc(x,y,r,0,2*PI);c.fill()
}
function type(c:Ink,words:string,size:number,color:string,x:number,y:number,w:number,align:CanvasTextAlign='center'){
  c.textAlign=align;c.fillStyle=color
  c.font='bold '+size+'px Georgia, serif'
  c.fillText(words,x,y,w)
}
// Only the etched rail being adjusted needs a new texture.
function engraving(parent:T.Group,w:number,h:number,z:number){
  const sheet=print(parent,w,h,()=>{},z,2)
  const map=sheet.material.map!,c=(map.image as HTMLCanvasElement).getContext('2d')!
  let last=''
  return {sheet,ink:(key:string,act:(c:Ink)=>void)=>{
    if(key===last)return
    last=key
    c.clearRect(-w*.5,-h*.5,w,h)
    c.save();act(c);c.restore()
    map.needsUpdate=true
  }}
}
function casework(parent:T.Group){
  const panel=print(parent,W+64,H+76,c=>{
    const rng=random(704)
    const edge=gradient(c,-H/2,H,['#fff2af','#b97538','#f7cf7a','#955124','#f9d68a'])
    c.shadowColor='#101e27ad';c.shadowBlur=21;c.shadowOffsetY=13
    rect(c,W,H,41,'#472c25',0,4)
    c.shadowColor='transparent'
    rect(c,W,H,41,edge)
    rect(c,W-7,H-7,38,'#5a3c2d')
    rect(c,W-13,H-13,35,'#153236')
    rect(c,W-21,H-21,32,gradient(c,-H/2,H,['#255555','#113538','#112a32']))
    for(let i=0;i<2420;i++){
      c.fillStyle=i%2?'#071b232f':'#ffdb8812'
      c.fillRect((rng()-.5)*(W-41),(rng()-.5)*(H-53),1+rng()*4,1)
    }
    c.setLineDash([5,5]);c.lineWidth=1.25;c.strokeStyle='#e6bd757f'
    c.beginPath();c.roundRect(17-W/2,17-H/2,W-34,H-34,27);c.stroke()
    c.setLineDash([])
    for(const s of [-1,1]){
      for(const k of [-1,1]){
        c.save()
        c.translate(s*(W/2-27),k*(H/2-27))
        circle(c,0,1,8,'#301f1c')
        circle(c,0,0,6.5,gradient(c,-7,14,['#fff3b5','#b16631']))
        c.rotate(s*k*.64);rect(c,9,2,1,'#74452c');c.restore()
      }
      for(const y of [-168,168]){
        rect(c,18,64,7,'#563328',s*(W/2-2),y)
        rect(c,16,61,6,gradient(c,y-30,60,['#ffe79b','#bd6a31','#ffe693','#9b582d']),s*(W/2-2),y)
      }
    }
    type(c,'Lens settings',36,'#fff4d0',43,48-H/2,272)
    const line=106-H/2
    for(const s of [-1,1]){
      rect(c,178,1.5,1,'#d39d5a',s*102,line)
      rect(c,178,1,1,'#061d23',s*102,line+2)
      circle(c,s*10,line,1.7,'#d39d5a')
    }
    c.translate(0,line);c.rotate(PI/4)
    rect(c,7,7,1,'#ffda8e')
  },-5,2)
  // Mark the case as foreground paper so the lens keeps the etching
  // sharp at any focus distance. Let the world through its corners.
  panel.material.depthWrite=true
  panel.material.alphaTest=.12
  // A rotating iris and a witness mark show the selected f-stop.
  const ring=at(parent,[-144,H/2-62,0])
  ring.scale.setScalar(.9)
  print(ring,88,88,c=>{
    circle(c,0,2,42,'#071820')
    circle(c,0,0,40,gradient(c,-40,80,['#fff6bf','#bb742c','#ffcf79','#844526']))
    circle(c,0,0,36,'#13252c')
    for(let i=0;i<36;i++){
      c.rotate(PI/18)
      rect(c,i%3===0?2.5:1.6,i%3===0?6:2.9,1,'#ffda8e',0,32)
    }
    circle(c,0,0,28,'#91532d');circle(c,0,0,26,'#243d47')
  },0,2)
  const iris=engraving(ring,52,52,1)
  const hint=engraving(parent,317,30,1)
  hint.sheet.position.set(43,H/2-82,1)
  const touch=matchMedia('(pointer:coarse)')
  return (p:CameraSettings,index:number)=>{
    const label=[
      p.autofocus?'Select to lock focus':'Select for autofocus',
      'Lower f-stops add blur','Adjust brightness','Adjust edge detail',
      'Restore camera defaults','Keep camera settings'
    ][index]??(touch.matches?'Drag a scale to adjust':'Hold Q to zoom in play')
    hint.ink(label,c=>type(c,label,20,'#f4ce88',0,0,294))
    iris.ink(String(p.aperture),c=>{
      const v=apertureMark(p.aperture),r=mix(17,4,v)
      c.rotate(-.82*v)
      for(let i=0;i<8;i++){
        const x=cos(.25*PI)*r,y=sin(.25*PI)*r
        c.rotate(PI/4)
        c.fillStyle=i%2?'#8eb3a3':'#6a988d'
        c.strokeStyle='#15333b';c.lineWidth=1
        c.beginPath();c.moveTo(r,0);c.lineTo(x,y);c.lineTo(-13,21)
        c.arc(0,0,25,2.12,1.34,true);c.closePath();c.fill();c.stroke()
      }
      circle(c,-.22*r,-.22*r,.38*r,'#527d87');circle(c,-.34*r,-.35*r,.14*r,'#fff2ba')
    })
  }
}

function tablet(c:Ink,w:number,h:number,i:number,value:string,point:number){
  const back=i===backRow
  const brass=gradient(c,-h/2,h,['#feedbb','#ca8641','#f1c572'])
  rect(c,w-4,h-3,19,'#091e25',0,1)
  rect(c,w-4,h-4,19,back?brass:'#947343',0,-1)
  rect(c,w-7,h-7,18,back?'#734526':'#11272b',0,-1)
  rect(c,w-11,h-11,16,back?brass:gradient(c,-h/2,h,['#2d5b56','#153b3d']),0,-1)
  if(i>=reset){type(c,names[i],26,back?'#472e23':'#fff3d3',0,-1,w-18);return}
  type(c,names[i],26,'#fff3d1',-rail,-14,157,'left')
  // Lining figures distinguish 0 EV from a lowercase letter at phone size.
  if(i===focus&&point<0)type(c,value,25,'#ffdb8d',rail,-14,142,'right')
  else{
    c.textAlign='right';c.fillStyle='#ffdb8d'
    c.font='bold 26px Cambria, "Times New Roman", serif'
    c.fillText(value,rail,-13,142)
  }
  for(const side of [-1,1])type(c,side===1?'›':'‹',35,'#fadb95',side*181,-4,23)
  rect(c,2*rail+4,7,3,'#0a2429',0,15)
  if(point>=0){
    const zero=i===exposure?0:-rail,x=(2*point-1)*rail
    rect(c,abs(x-zero)+.01,4,1,'#ebb45b',(x+zero)*.5,15)
  }
  ticks[i].forEach((u,j)=>rect(c,2,i===aperture||j%5===0||u===1?12:6,1,'#e5d3a5',(2*u-1)*rail,15))
  if(point>=0){
    const x=(2*point-1)*rail
    circle(c,x,16,10,'#5d3924')
    circle(c,x,15,8.8,brass)
    circle(c,x,15,4.4,'#9b4824')
    circle(c,x-1,13,1.6,'#ffedb6')
  }
}

export function fieldCameraUI(parent:T.Group,p:CameraSettings,apply:()=>void,save:()=>void,back:()=>void){
  const crown=casework(parent)
  const cards=names.map((name,index)=>{
    const mount=at(parent),foot=index>=reset
    const w=foot?198:409,h=foot?66:85
    const row=engraving(mount,w,h,1)
    const item={label:name,small:!foot,action:(d:number)=>step(index,d)}
    const spark=at(mount)
    const gold=print(spark,w+5,h+5,c=>{
      c.strokeStyle='#ffe89a';c.lineWidth=3
      c.beginPath();c.roundRect(-w*.5,-h*.5-1,w,h,21);c.stroke()
    },2,2)
    gold.material.depthTest=false;gold.renderOrder=10
    const x=foot?(index===reset?-105:105):0
    const y=foot?62-H*.5:H*.5-161-91*index
    return {mount,enamel:row.sheet,ink:row.ink,spark,item,index,x,y,w,h,feel:0}
  })
  function update(){
    const values=reading(p),points=marks(p)
    for(const card of cards){
      const {item,w,h,index:i}=card
      item.label=names[i]+(i<reset?'    '+values[i]:'')
      card.mount.name=item.label
      card.ink(item.label,c=>tablet(c,w,h,i,values[i],points[i]))
    }
  }
  update()
  function changed(commit:boolean){
    update()
    apply()
    if(commit)save()
  }
  function manual(d:number){
    p.focusDistance=d
    p.autofocus=false
  }
  function step(i:number,d:number){
    if(i===backRow){back();return}
    if(i===reset)Object.assign(p,cameraDefaults)
    if(i===focus){
      if(d)manual(adjacent(metres,p.focusDistance||2,d))
      else{p.autofocus=!p.autofocus;p.focusDistance=0}
    }
    if(i===aperture)p.aperture=adjacent(stops,p.aperture,d)
    if(i===exposure)p.exposure=clamp(round(100*p.exposure)+(d||1)*10,-100,100)/100
    if(i===sharpness)p.sharpness=clamp(round(100*p.sharpness)+(d||1)*5,0,100)/100
    changed(i!==focus)
  }
  type Slide={id:number,i:number,from:number,centre:number,scale:number,initial:number,
    direct:boolean,moved:boolean,start:CameraSettings}
  let slide:Slide|undefined
  function press(i:number,e:PointerEvent,camera:T.PerspectiveCamera){
    if(i<focus||i>=reset||slide)return
    const canvas=e.target as HTMLCanvasElement,box=canvas.getBoundingClientRect()
    const matrix=cards[i].enamel.matrixWorld
    const centre=new T.Vector3().setFromMatrixPosition(matrix).project(camera)
    const x=box.left+box.width*(1+centre.x)*.5,y=box.top+box.height*(1-centre.y)*.5
    const scale=(new T.Vector3(rail,0,0).applyMatrix4(matrix).project(camera).x-centre.x)*box.width*.5/rail
    const direct=e.clientY>y+6*scale&&abs(e.clientX-x)<(rail+7)*scale
    const initial=marks(p)[i]
    slide={id:e.pointerId,i,from:e.clientX,centre:x,scale,initial:initial<0?distanceMark(2):initial,direct,moved:false,start:{...p}}
    if(direct)move(e)
  }
  function move(e:PointerEvent){
    if(!slide||e.pointerId!==slide.id)return false
    const {i,from,centre,scale,initial,direct}=slide
    if(!slide.moved&&!direct&&abs(e.clientX-from)<3)return true
    slide.moved=true
    const v=clamp((direct?.5:initial)+(e.clientX-(direct?centre:from))/(2*rail*scale))
    const before=marks(p)[i]
    if(i===focus)manual(round(25*Math.pow(400,v))/100)
    if(i===aperture)p.aperture=round(14*Math.pow(16/1.4,v))/10
    if(i===exposure)p.exposure=round((v*2-1)*100)/100
    if(i===sharpness)p.sharpness=round(v*100)/100
    if(before!==marks(p)[i])changed(false)
    return true
  }
  function release(e?:PointerEvent){
    if(!slide||e&&e.pointerId!==slide.id)return false
    const {moved,start,i}=slide
    slide=undefined
    if(!moved)return false
    if(!e){
      Object.assign(p,start)
      changed(false)
    }else if(i!==focus)save()
    return true
  }
  function draw(dt:number,aspect:number,hover:number,pressed:number,calm:boolean,enter:number){
    const span=900*aspect,wide=aspect>1.09
    const scale=wide?min(1.36,.442*span/W,max(.924,474/innerHeight)):
      min(.935*span/W,.67)
    const start=-span*.5+W*.5*scale+min(62,.044*span)
    parent.position.set(wide?start-42*enter:0,wide?0:H*.5*scale-424-21*enter,0)
    parent.scale.setScalar(scale)
    crown(p,slide?.i??hover)
    for(const card of cards){
      const {mount,spark,index,x,y}=card
      const hoverNow=(slide?.i??hover)===index
      const q=card.feel=mix(card.feel,+hoverNow,calm?1:1-Math.exp(-20*dt))
      const down=pressed===index
      mount.position.set(x,y,q*.8)
      mount.scale.setScalar(1+.009*q-(down?.013:0))
      card.enamel.material.color.setRGB(1+q*.28,1+q*.37,1+q*.29)
      spark.visible=q>.05
    }
  }
  // A pen, mouse and finger can each be primary at the same time.
  // Keep one slider transaction until that specific pointer lifts.
  const other=(e:PointerEvent)=>!!slide&&e.pointerId!==slide.id
  return {cards,press,move,release,draw,other}
}
