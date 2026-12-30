import {clamp,TAU} from './math.ts'
import type {XZ} from './map.ts'
import {chartFrame,terrain,type Frame} from './luma-chart-map.ts'
import {chartArt,roseSize} from './luma-chart-art.ts'

export type ChartPoint={x:number,z:number,label:string,kind:'goal'|'place'|'bear'}
type State={x:number,z:number,yaw:number,points:ChartPoint[]}
type Rect={x:number,y:number,w:number,h:number}
type Sheet=CanvasRenderingContext2D
const dark='#133946',paper='#ffefbe'
const color={goal:'#c54931',place:'#14766e',bear:'#f4ad43'}

/** Leave a leader back to the true anchor when the traveller stands on a pin. */
export function markerLayout(f:Frame,state:State){
  const {w,h,at}=f
  const scale=clamp(Math.min(w/620,h/376),.76,1.12)
  const pad=(x:number,y:number,r:number):XZ=>[clamp(x,r+7,w-r-7),clamp(y,r+7,h-r-7)]
  const [x,y]=pad(...at(state.x,state.z),12*scale)
  const taken=[[x,y,13*scale]]
  const rank={goal:0,bear:1,place:2}
  const pins=state.points.slice().sort((a,b)=>rank[a.kind]-rank[b.kind]).map(p=>{
    const [a,b]=at(p.x,p.z),r=scale*(p.kind==='place'?5.68:10)
    let [u,v]=pad(a,b,r)
    const occupied=()=>taken.some(([tx,ty,tr])=>Math.hypot(tx-u,ty-v)<r+tr+1.2)
    for(let i=0;i<96&&occupied();i++){
      const d=(Math.floor(i/16)*9+9)*scale,angle=(p.kind==='bear'?8:0)+(i%2===0?1:-1)*Math.ceil((i%16)/2)
      const next=pad(a+Math.sin(angle*TAU/16)*d,b-Math.cos(angle*TAU/16)*d,r)
      u=next[0];v=next[1]
    }
    taken.push([u,v,r])
    return {p,x:u,y:v,a,b,r}
  })
  return {x,y,pins,scale}
}

function dot(c:Sheet,x:number,y:number,r:number,fill:string){
  c.fillStyle=fill;c.beginPath();c.arc(x,y,r,0,TAU);c.fill()
}
function glyph(c:Sheet,g:Path2D,tone:string){
  c.strokeStyle=dark;c.lineWidth=5.1;c.stroke(g)
  c.strokeStyle='#fff5cc';c.lineWidth=3.05;c.stroke(g)
  c.fillStyle=tone;c.fill(g)
}
function pin(c:Sheet,kind:ChartPoint['kind'],r:number){
  const face=new Path2D()
  face.arc(0,0,r-1.2,0,TAU)
  glyph(c,face,color[kind])
  c.scale(r/10,r/10)
  if(kind==='place')dot(c,0,0,3.6,paper)
  if(kind==='goal'){
    c.fillStyle='#ffe892'
    c.fill(new Path2D('M0 -8L2 -2L7 0L2 2L0 8L-2 2L-7 0L-2 -2Z'))
  }
  if(kind==='bear'){
    dot(c,0,2,3.9,dark)
    for(const i of [-3,-1,1,3])dot(c,1.67*i,-5+Math.abs(i),1.36,dark)
  }
}

function notes(c:Sheet,f:Frame,state:State){
  const {w,h}=f
  const {x,y,pins,scale}=markerLayout(f,state)
  const compact=w<505||h<297
  const big=clamp(Math.round(17*scale),13,19),small=clamp(Math.round(13*scale),12,15)
  const rose=roseSize(w,h)
  const used:Rect[]=[{x,y,w:26*scale,h:26*scale},{x:rose,y:rose,w:rose*1.43,h:rose*1.76}]
  c.lineJoin='round';c.lineCap='round';c.textAlign='center';c.textBaseline='middle'
  for(const mark of pins){
    const {x,y,a,b,r}=mark
    used.push({x,y,w:2*r+3,h:2*r+3})
    if(Math.hypot(x-a,y-b)>1){
      c.beginPath();c.moveTo(a,b);c.lineTo(x,y)
      c.strokeStyle=dark;c.lineWidth=3.25;c.stroke()
      c.strokeStyle=paper;c.lineWidth=1.45;c.stroke()
      dot(c,a,b,2.6,dark);dot(c,a,b,1.54,paper)
    }
  }
  for(const {x,y,p,r} of pins){
    c.save();c.translate(x,y);pin(c,p.kind,r);c.restore()
  }
  const names=new Set<string>()
  function label(text:string,px:number,py:number,style:'town'|'sea'|'land'|'goal'|'place'|'bear',radius=0){
    if(!text||names.has(text.toLowerCase()))return
    const town=style==='town',sea=style==='sea'
    const size=town?big:sea?small-1:small
    c.font=(sea?'italic ':style==='land'?'bold italic ':'bold ')+size+'px Georgia, "Times New Roman", serif'
    const tw=c.measureText(text).width
    const width=tw+(town?compact?16:21:7),height=size+(town?8:4)
    const dx=radius+width*.5+4,dy=radius+height*.5+4
    const offsets:XZ[]=radius?
      [[0,-dy],[0,dy],[dx,0],[-dx,0],[dx,-dy],[-dx,-dy],[dx,dy],[-dx,dy]]:
      [[0,0],[0,-.88*height],[0,.84*height],[.46*width,0],[-.46*width,0]]
    if(style==='bear')offsets.unshift([0,dy])
    if(style==='goal'){
      offsets.splice(1,0,[dx,-dy],[-dx,-dy],[dx*.41,-dy*1.6],[-dx*.41,-dy*1.6])
      const shift=clamp(px,width/2+10,w-width/2-10)-px
      for(const sign of [-1,1])for(let i=1;i<=3;i++)offsets.push([shift,sign*(dy+i*height)])
      if(compact)offsets.push([w*.58-px,height/2+15-py],[w/2-px,h-height/2-15-py])
    }
    if(town)offsets.push([-.38*width,-height],[.38*width,-height],[-.45*width,height],[.45*width,height],
      [.73*width,-1.29*height],[.73*width,1.04*height],[-.71*width,-1.4*height],[0,-2.3*height])
    for(const [tx,ty] of offsets){
      const x=px+tx,y=py+ty
      if(x-width/2<8||x+width/2>w-8||y-height/2<8||y+height/2>h-8)continue
      if(used.some(o=>Math.abs(x-o.x)<(o.w+width)/2+1.5&&Math.abs(y-o.y)<(o.h+height)/2+1.5))continue
      used.push({x,y,w:width,h:height});names.add(text.toLowerCase())
      if(town){
        c.save();c.translate(x,y)
        const a=width/2,b=height/2
        c.beginPath()
        for(const [u,v] of [[-a,0],[-a+5,-b],[a-5,-b],[a,0],[a-5,b],[-a+5,b]])c.lineTo(u,v)
        c.closePath()
        c.strokeStyle='#484233';c.lineWidth=3.5;c.stroke()
        c.strokeStyle='#edbf65';c.lineWidth=1.66;c.stroke()
        c.fillStyle=dark;c.fill()
        c.fillStyle=paper;c.fillText(text,0,.65);c.restore()
      }else{
        c.strokeStyle=sea?'#255767':paper;c.lineWidth=sea?2.83:3.39
        c.strokeText(text,x,y)
        c.fillStyle=sea?'#f9ecc8':style==='goal'?'#892f24':dark
        c.fillText(text,x,y)
      }
      return
    }
  }
  const printed=(text:string,u:number,v:number,style:'town'|'land'|'sea'='land')=>label(text,...f.at(u,v),style)
  // Protect the ascent from Haven and Luma's central street.
  const [rx,ry]=f.at(168,-34.5)
  used.push({x:rx,y:ry,w:174*f.m,h:4*f.m})
  const [ax,ay]=f.at(220,-137)
  used.push({x:ax,y:ay,w:21*f.m,h:18*f.m})
  for(const {p,x,y,r} of pins)if(p.kind==='goal'&&p.label!=='Haven'&&p.label!=='Luma')label(p.label,x,y,p.kind,r)
  printed('Haven',compact?50:73,-73,'town')
  printed('Luma',compact?275:258,23,'town')
  printed('Shell Beach',11,43)
  if(!compact){
    printed('Glass Archive',210,-160)
    for(const {p,x,y,r} of pins)if(p.kind!=='goal')label(p.label,x,y,p.kind,r)
    printed('Reed Marsh',249,102)
    printed('Orchard',155,47)
    printed('Salt Coast',351,-20)
    if(w>630){
      printed('Broken Crescent',80,-151,'sea')
      printed('Eye of the Tide',-54,-50,'sea')
    }
  }
  // The camera looks along (-sin(yaw), -cos(yaw)). Canvas angles increase
  // clockwise, so the north-pointing nib turns by minus the camera yaw.
  c.save();c.translate(x,y);c.rotate(-state.yaw);c.scale(scale,scale)
  glyph(c,new Path2D('M0 -12L9 9L0 5L-9 9Z'),'#196286')
  c.fillStyle='#72d5da';c.fill(new Path2D('M0 -8L0 3L6 6Z'))
  c.restore()
}

export function describeChart({x,z,yaw,points}:State){
  const direction=(r:number)=>['north','northeast','east','southeast','south','southwest','west','northwest'][(Math.round(r*8/TAU)%8+8)%8]
  const destinations=points.map(p=>{
    const dx=p.x-x,dz=p.z-z,d=Math.round(Math.hypot(dx,dz))
    const title=(p.kind==='goal'?'Goal, ':'')+p.label
    return d?title+', '+d+' m '+direction(Math.atan2(dx,-dz)):title+', here'
  })
  return ['Island chart, north up','Facing '+direction(-yaw),...destinations].join('. ')+'.'
}

/** The page owns its two canvas layers. No animation loop or scene listener. */
export function createChart(){
  const element=document.createElement('div')
  element.style.cssText='position:relative;width:100%;height:100%;overflow:hidden'
  element.setAttribute('role','img')
  function layer(){
    const canvas=document.createElement('canvas')
    canvas.style.cssText='position:absolute;inset:0;width:100%;height:100%;display:block'
    element.appendChild(canvas)
    return canvas.getContext('2d')!
  }
  const art=layer(),ink=layer()
  let state:State|undefined,land:ReturnType<typeof terrain>|undefined,frame:Frame|undefined
  function render(){
    const w=element.clientWidth,h=element.clientHeight
    if(w<10||h<10||!state)return
    const density=clamp(window.devicePixelRatio,1,2.5)
    const width=Math.round(w*density),height=Math.round(h*density)
    if(!frame||frame.w!==w||frame.h!==h||art.canvas.width!==width||art.canvas.height!==height){
      for(const c of [art,ink]){
        c.canvas.width=width;c.canvas.height=height;c.scale(width/w,height/h)
      }
      frame=chartFrame(w,h)
      chartArt(art,frame,land??=terrain())
    }
    ink.clearRect(0,0,w,h);notes(ink,frame,state)
  }
  new ResizeObserver(render).observe(element)
  function update(x:number,z:number,yaw:number,points:ChartPoint[]){
    state={x,z,yaw,points}
    const label=describeChart(state)
    if(label!==element.getAttribute('aria-label'))element.setAttribute('aria-label',label)
    render()
  }
  return {element,update}
}
