import * as T from 'three'
import {Draw,at,col,V,type Point,type Tone} from './shape.ts'
import {TAU,clamp,mix,smooth} from './math.ts'
import {print,discard,faceCamera} from './lettering.ts'
import type {ResidentVoice} from './resident-voice.ts'
import {fieldPrompt,type PromptDevice,type PromptControls} from './field-prompts.ts'

// Notes and rehearsals can have a narrator without opening a live conversation.
import {speakingNames as actors} from './haven-cast.ts'

/** Replies are zero-based. Calling show(next) inside select continues
 * the conversation. Otherwise choosing a reply closes the letter. */
export type Speech={
  speaker:string
  resident?:number
  text:string
  choices:string[]
  select:(index:number)=>void
}

const {min,max,sin,cos,abs,PI}=Math
const serif='Georgia, "Times New Roman", serif'
const fonts=(size:number,weight='bold')=>weight+' '+size+'px '+serif
const graphite=0x172f39, bronze=0x804522, gold=0xf1b754, cream=0xffe7a1
const dark=0x12323b, blue=0x1b595b, peach=0xe85f36

/** A pressed edge on the enamel and paper. The ends of a narrow board
 * point like the tablets on the title screen. The page has soft corners. */
function slab(d:Draw,w:number,h:number,z:number,paper=false){
  const r=min(paper?26:17,h*.371)
  const steps=64
  const reach=paper?r*1.51:r
  const cx=w*.5-reach,cy=h*.5-r
  const xy=(u:number,inset:number)=>{
    const j=u*8,k=Math.floor(j)%8,f=j%1
    let x:number,y:number
    if(k%2===0){
      const a=(k+f*2)*PI/4
      x=(k===0||k===6?cx:-cx)+(reach-inset)*cos(a)
      y=(k<4?cy:-cy)+(r-inset)*sin(a)
    }else if(k===1||k===5){
      const side=k===1?1:-1
      x=side*(1-f*2)*cx
      y=side*(h/2-inset)
    }else{
      const side=k===3?-1:1
      x=side*(w/2-inset)
      y=side*(f*2-1)*cy
    }
    const bend=paper?1.24*sin(x*.021+.37)+.87*cos(x*.013):.59*cos(x*.028)
    const pinch=paper?0:5.7*(2*x/w)*cos(PI*y/h)**2
    return [x+pinch,y+bend]
  }
  const contour=(v:number,i:number,depth:number):Point=>{
    const [x,y]=xy(v,i)
    return [x,y,depth]
  }
  const edge=(inset:number,depth:number,other:number,deep:number,tone:Tone)=>{
    d.sheet(steps,1,(u,v)=>contour(u,mix(inset,other,v),mix(depth,deep,v)),tone)
  }
  const inset=paper?7.7:5.47
  edge(0,z-1,1.96,z-.64,graphite)
  edge(1.92,z-.645,3.44,z-.27,bronze)
  edge(3.4,z-.28,inset-1.38,z+.16,(_u,_v,p)=>p.y>0?cream:gold)
  edge(inset-1.4,z+.151,inset,z+.22,paper?0x9c602f:0x143e3c)
  const bottom=col(paper?0xf8dfa9:dark),top=col(paper?0xfff6d2:0x286867)
  d.sheet(steps,3,(u,v)=>{
    const [x,y]=xy(u,inset-.035)
    return [v*x,v*y,z+.23+.18*(1-v)]
  },(_u,v,p)=>bottom.clone().lerp(top,clamp(.5+p.y/h+.18*(1-v))))
}

function disk(d:Draw,x:number,y:number,z:number,r:number,c:Tone,n=24,extra=0){
  d.sheet(n,1,(u,v)=>[x+v*(r+extra*.5)*cos(TAU*u),y+v*r*sin(TAU*u),z+.019*(1-v)],c)
}
function star(d:Draw,x:number,y:number,z:number,r:number,c:number){
  d.sheet(2,2,(u,v)=>[x+(u-.5)*r*1.31,y+(v-.5)*r*2*(1-abs(2*u-1)),z],c)
}

// The little nautilus clasp matches the brasswork in Momo's cabin.
function shell(d:Draw,x:number,y:number,z:number,r:number){
  for(const [k,scale,tone] of [[0,1,graphite],[1,.923,gold],[2,.821,bronze],[3,.738,peach]]){
    disk(d,x,y,z+k*.063,r*scale,tone)
  }
  d.sheet(34,1,(u,v)=>{
    const a=u*TAU*1.63-.81,k=r*(.016+.657*u+.091*v)
    return [x+cos(a)*k,y+sin(a)*k,z+.261]
  },cream)
  disk(d,x+1,y+1,z+.295,1.97,0xfffee8,11)
}

function canvasLabel(parent:T.Group,w:number,h:number,depth:number,ink:(c:CanvasRenderingContext2D)=>void){
  const mesh=print(parent,w,h,ink,depth,2.25)
  mesh.material.alphaTest=.01
  mesh.renderOrder=depth
  return mesh
}

function line(c:CanvasRenderingContext2D,s:string,x:number,y:number,w:number,size:number,color:string,weight='bold'){
  c.fillStyle=color
  c.font=fonts(size,weight)
  if(weight==='normal'){
    // Keep the serifs when the paper is rendered below its print resolution.
    c.lineWidth=size*.022
    c.strokeStyle=color
    c.strokeText(s,x,y+size*.04,w)
  }
  c.fillText(s,x,y+size*.04,w)
}

/** Fit the fewest rows, then balance them. Ending a line at a sentence
 * boundary reads better than leaving a short orphan on the next row. */
function wrap(ctx:CanvasRenderingContext2D,text:string,width:number,size:number,weight='normal'){
  ctx.font=fonts(size,weight)
  const lines:string[]=[]
  const len=(s:string)=>ctx.measureText(s).width
  const space=len(' ')
  for(const part of text.trim().split(/\n+/)){
    const words:string[]=[]
    for(const word of part.trim().split(/\s+/)){
      if(len(word)<=width){words.push(word);continue}
      let row=''
      for(const point of word){
        if(len(row+point)>width){words.push(row);row=''}
        row+=point
      }
      words.push(row)
    }
    const n=words.length,advances=words.map(len)
    const cost=new Array<number>(n+1).fill(Infinity),next:number[]=[]
    cost[n]=0
    for(let i=n-1;i>=0;i--){
      let used=0
      for(let j=i;j<n;j++){
        used+=advances[j]+(i===j?0:space)
        if(j!==i&&used>width)break
        const end=j===n-1
        const pause=/[.!?…]$/.test(words[j])?.115:/[,—]$/.test(words[j])?.055:0
        const orphan=end&&j===i?.32:0
        const total=cost[j+1]+5+(1-used/width)**2*(end?.56:1)+orphan-pause
        if(total<cost[i]){cost[i]=total;next[i]=j+1}
      }
    }
    for(let i=0;i<n;i=next[i])lines.push(words.slice(i,next[i]).join(' '))
  }
  return lines
}

type Layout={stack:boolean,width:number,height:number,scale:number,bottom:number}
function layout(w:number,h:number):Layout{
  const stack=w<min(h*1.04,927)||w<568&&h>535
  const scale=stack?clamp(min(w/556,h/1005),.55,1.2):
    h<515?clamp(min(w/1210,h/630),.512,.829):clamp(min(w/1280,h/797),.55,1.37)
  const width=w/scale,height=h/scale
  return {stack,scale,width,height,bottom:clamp(height*(stack?.035:.049),22,55)}
}

function invite(parent:T.Group,measure:CanvasRenderingContext2D,prompt:string,device:PromptDevice,layout:Layout){
  const {notice,jump,action,button}=fieldPrompt(prompt,device)
  const tap=device==='touch'
  const extra=button==='Space'?46:button==='Tap'?13:0
  const size=layout.stack?23.6:21.2
  measure.font=fonts(size)
  const limit=tap&&!notice?layout.width*.5-21:layout.width-42
  const length=measure.measureText(action).width
  const w=clamp(length+100+extra,172,min(542,limit))
  const span=w-91-extra
  const rows=length>1.17*span?wrap(measure,action,span,19):[action]
  const h=rows.length>1?22*rows.length+19:tap?max(54,41/layout.scale):layout.stack?54:45
  // In the walking controls, tapping the right side interacts. A touch
  // invitation stays on that side so tapping the label never jumps.
  const offset=tap&&!notice?min(layout.width*.5-w*.5-14,w*.5+9):0
  const board=at(parent,[offset,0,0])
  const d=new Draw(),x=-w*.5+(tap?29:26)+extra*.5,r=min(54,h)
  slab(d,w,h,0)
  disk(d,x,0,.428,r*.454,graphite,24,extra)
  disk(d,x,0,.467,r*.412,gold,24,extra)
  disk(d,x,0,.501,r*.344,0xffefbb,24,extra)
  star(d,w*.5-21,0,.528,5.4,cream)
  d.build(board,'ink',false,false)
  canvasLabel(board,w,h,.67,c=>{
    line(c,button,x,0,r*.727+extra*.76,extra?19:22,'#173f44')
    rows.forEach((word,i)=>line(c,word,(tap?16:13)+extra*.5,(i-(rows.length-1)/2)*22,
      span,rows.length>1?19:size,'#fff9d8'))
  })
  return {board,w,h,device,jump}
}

function paper(parent:T.Group,s:Speech,ctx:CanvasRenderingContext2D,w:number,size:number,stack:boolean,compact:boolean){
  const pad=stack?27:36
  const lines=wrap(ctx,s.text,w-2*pad,size)
  const step=size*(compact?1.197:1.252)
  const h=max(stack?95:104,lines.length*step+(compact?47:stack?56:61))
  const page=at(parent)
  page.name=s.speaker+' · letter'
  const d=new Draw()
  slab(d,w,h,0,true)
  // A hand-drawn wash along the foot of the page and a scalloped seal.
  const ornament=(x:number,y:number,k:number)=>{
    d.sheet(12,2,(u,v)=>{
      const a=PI*u
      return [x+k*cos(a),y+k*(.75+.13*v)*sin(a),.448]
    },0xe1b671)
  }
  for(let i=0;i<(compact?0:4);i++){
    const x=w*.5-43-i*20,y=17-h*.5
    ornament(x,y,10)
    ornament(x,y,6)
  }
  for(let i=0;i<(compact?0:3);i++){
    star(d,w*.5-42-20*i,24-h*.5+i%2*5,.46,i===1?6.4:3.2,0xc78d43)
  }
  d.build(page,'ink',false,false)
  canvasLabel(page,w,h,.653,c=>{
    c.textAlign='left'
    for(let i=0;i<lines.length;i++){
      const y=6.1+(i-(lines.length-1)/2)*step
      line(c,lines[i],-w/2+pad,y,w-pad*2,size,'#173a40','normal')
    }
  })
  const titleSize=max(stack?23:24,size*.92),tagH=stack?43:46
  ctx.font=fonts(titleSize)
  const tagW=clamp(ctx.measureText(s.speaker).width+89,148,w-120)
  const tag=at(page,[-w*.5+tagW*.5+21,h*.5-1.6,1.9])
  const sign=new Draw()
  slab(sign,tagW,tagH,0)
  shell(sign,-tagW*.5+24,.2,.477,tagH*.513)
  star(sign,tagW*.5-18,0,.48,4.47,cream)
  sign.build(tag,'ink',false,false)
  canvasLabel(tag,tagW,tagH,1,c=>{
    line(c,s.speaker,13,0,tagW-73,titleSize,'#fff4c2')
  })
  const close=at(page,[w*.5-25,h*.5-1.8,1.94])
  close.name='Close conversation'
  const b=new Draw()
  disk(b,0,0,0,19,graphite)
  disk(b,0,0,.105,17,gold)
  disk(b,0,0,.2,14.7,blue)
  for(const side of [-1,1]){
    b.sheet(3,2,(u,v)=>[(u-.5)*13+(v-.5)*2,(u-.5)*13*side-(v-.5)*2*side,.32],cream)
  }
  const clasp=b.build(close,'ink',false,false)
  return {page,close,clasp,h}
}

function answer(parent:T.Group,value:string,lines:string[],index:number,w:number,h:number,size:number){
  const board=at(parent)
  board.name=value
  const d=new Draw(),x=-w*.5+32
  slab(d,w,h,0)
  const badge=min(h,65)
  disk(d,x,0,.42,badge*.39,dark)
  disk(d,x,0,.445,badge*.351,gold)
  disk(d,x,0,.486,badge*.302,0xffedb1)
  star(d,w*.5-23,0,.491,5.87,cream)
  disk(d,w*.5-33,0,.49,1.2,gold,8)
  const enamel=d.build(board,'ink',false,false)
  canvasLabel(board,w,h,.694,c=>{
    line(c,String(index+1),x,0,badge*.49,badge*.385,'#513620')
    lines.forEach((text,i)=>line(c,text,12,(i-(lines.length-1)/2)*size*1.12,w-105,size,'#fff6d8'))
  })
  const mote=at(board,[-w*.5-11,0,.371])
  const spark=new Draw()
  star(spark,0,0,-.114,15,graphite)
  star(spark,0,.8,0,11.84,gold)
  star(spark,0,1,.2,7,0xffffd8)
  spark.build(mote,'ink',false,false)
  return {board,enamel,mote,feel:index===0?1:0}
}

function conversation(parent:T.Group,s:Speech,ctx:CanvasRenderingContext2D,l:Layout){
  const {stack,width,height,scale,bottom}=l
  const choices=s.choices.length?s.choices:['Continue']
  const n=choices.length
  const skinny=height<747
  const compact=stack&&height<1070
  const gap=stack?7:10
  const size=max(15.5/scale,stack?compact?24.2:25.26:skinny?27.6:27.25)
  const answerSize=max(14/scale,stack?25:skinny?24.5:23.5)
  const available=min(stack?787:1228,width-(stack?41:75))
  ctx.font=fonts(answerSize)
  const need=max(...choices.map(answer=>ctx.measureText(answer).width+120))
  const repliesW=stack?min(551,available-26):
    min(clamp(available*.354,308,417),max(n===1?273:346,need))
  // The printed face and its pointer target share the same row height.
  const rows=choices.map(text=>ctx.measureText(text).width<=(repliesW-105)*1.08?[text]:
    wrap(ctx,text,repliesW-105,answerSize,'bold'))
  const h=max(stack?compact?57:60:skinny?65:57,max(...rows.map(lines=>lines.length))*answerSize*1.12+16)
  const repliesH=h*n+gap*(n-1)
  ctx.font=fonts(size,'normal')
  const bodyW=stack?available:min(available-repliesW-39,max(374,ctx.measureText(s.text).width+89))
  const span=stack?bodyW:bodyW+repliesW+39
  const {page,close,clasp,h:pageH}=paper(parent,s,ctx,bodyW,size,stack,compact)
  const jump=stack?repliesH+(compact?10:13):0
  const center=-height/2+bottom
  const centerY=center+(stack?0:max(pageH+21,repliesH)*.5)
  const pageBase=stack?center+jump+pageH*.5:centerY-9
  page.position.set(stack?0:(bodyW-span)*.5,pageBase,0)
  const x=stack?0:(span-repliesW)*.5
  const y=stack?center+repliesH-h*.5:centerY+(repliesH-h)*.5
  const replies=choices.map((message,i)=>{
    const row=answer(parent,message,rows[i],i,repliesW,h,answerSize)
    row.board.position.set(x,y-i*(h+gap),.038)
    return row
  })
  return {page,pageBase,close,clasp,diameter:clamp(42/scale,44,68),replies,x,y,h,gap,w:repliesW}
}

function controller(){
  if(!document.hasFocus())return undefined
  try{return navigator.getGamepads?.().find(d=>d?.connected&&d.mapping==='standard')}
  catch{return undefined}
}

export type ChoiceCommand='back'|'choose'|'prev'|'next'|'read'|'reread'
function command(pad:Gamepad,reading=false):ChoiceCommand|''{
  const pressed=(b:number)=>pad.buttons[b]?.pressed
  if(pressed(1)||pressed(8))return 'back'
  if(pressed(0)||pressed(2))return 'choose'
  if(reading&&pressed(4))return 'reread'
  if(reading&&pressed(5))return 'read'
  if(pressed(12)||pressed(14)||pad.axes[1]<-.57||pad.axes[0]<-.57)return 'prev'
  if(pressed(13)||pressed(15)||pad.axes[1]>.57||pad.axes[0]>.57)return 'next'
  return ''
}

export function makeVoices(canvas:HTMLCanvasElement,camera:T.PerspectiveCamera,
  reduced:()=>boolean,focus:(open:boolean)=>void,voice?:Pick<ResidentVoice,'say'|'stop'>,mute?:()=>void,meet?:(name:string)=>void){
  const scene=new T.Scene()
  scene.name='Tide letters'
  const stage=at(scene),paperwork=at(stage),hints=at(stage)
  const meter=document.createElement('canvas').getContext('2d')!
  const coarse=matchMedia('(pointer: coarse)')
  const ray=new T.Raycaster(),local=new T.Ray(),inverse=new T.Matrix4(),uv=new T.Vector2()
  const p=V()
  let live:{
    readonly isOpen:boolean
    open(id:number,greeting:string,choices:string[],pick:(i:number)=>void,end:()=>void):boolean
    close():void
    highlight(index:number):void
    control?(command:ChoiceCommand):void
  }|undefined
  let speech:Speech|undefined,art:ReturnType<typeof conversation>|undefined
  let prompt:ReturnType<typeof invite>|undefined,caption='',hintTime=0
  let page=0,age=0,selected=0,hover=-1,down=-1,contact=-1
  let width=0,height=0,coords=layout(1,1)
  let oldCursor='',last='',latch:ChoiceCommand|''='',blocked=false
  let events:AbortController|undefined

  function release(){
    if(contact>=0&&canvas.hasPointerCapture(contact))canvas.releasePointerCapture(contact)
    down=contact=-1
  }
  function reset(){
    release()
    hover=-1
    last=latch=''
    blocked=true
  }
  function close(){
    if(!speech)return
    if(live?.isOpen)live.close()
    else voice?.stop()
    events?.abort()
    events=undefined
    reset()
    speech=art=undefined
    discard(paperwork)
    canvas.style.cursor=oldCursor
    focus(false)
  }
  function choose(index:number){
    if(!speech||index<0||index>=max(1,speech.choices.length))return
    // The speaker can replace this page in the callback. Keep input
    // suspended between pages and restore it only at the end of the chat.
    const before=page
    // End a pending turn before invoking the game's choice. An authored
    // gesture must be able to take the stage synchronously.
    live?.close()
    try{speech.select(index)}
    finally{if(before===page)close()}
  }
  function cycle(step:number){
    if(!speech)return
    const n=max(1,speech.choices.length)
    selected=(selected+step+n)%n
    live?.highlight(selected)
    hover=-1
    canvas.style.cursor='default'
  }
  function key(e:KeyboardEvent){
    if(live?.isOpen||!speech||e.ctrlKey||e.metaKey||e.altKey)return
    const k=e.code
    if(!/^(Key[WASDEGJPKQTRM]|Shift(Left|Right)|Arrow(Left|Right|Up|Down)|(Digit|Numpad)[1234]|(Numpad)?Enter|Space|Escape|Backspace|Tab)$/.test(k))return
    e.preventDefault()
    e.stopImmediatePropagation()
    if(e.repeat)return
    if(k==='Escape'||k==='Backspace')close()
    else if(k==='KeyM')mute?.()
    else if(k==='Space'||k==='KeyE'||k.endsWith('Enter'))choose(selected)
    else if(k.startsWith('Digit')||k.startsWith('Numpad'))choose(Number(k.slice(-1))-1)
    else if(['KeyS','KeyD','ArrowRight','ArrowDown'].includes(k))cycle(1)
    else if(['KeyW','KeyA','ArrowLeft','ArrowUp'].includes(k))cycle(-1)
    else if(k==='Tab')cycle(e.shiftKey?-1:1)
  }
  // Intersect the printed plane in its local frame, including the small
  // motion on a held or focused response. No screen-space DOM hit boxes.
  function inside(group:T.Group,w:number,h:number){
    local.copy(ray.ray).applyMatrix4(inverse.copy(group.matrixWorld).invert())
    if(abs(local.direction.z)<1e-8)return false
    local.at(-local.origin.z/local.direction.z,p)
    return abs(p.x)<=w*.5&&abs(p.y)<=h*.5
  }
  function hit(e:PointerEvent){
    if(!art)return -1
    const r=canvas.getBoundingClientRect()
    uv.set(2*(e.clientX-r.left)/r.width-1,1-2*(e.clientY-r.top)/r.height)
    ray.setFromCamera(uv,camera)
    if(inside(art.close,art.diameter,art.diameter))return -2
    const {w,h,gap}=art
    return art.replies.findIndex(item=>inside(item.board,w+7,h+gap-1))
  }
  function pointer(e:PointerEvent){
    if(live?.isOpen||!speech||e.target!==canvas)return
    if(e.type==='pointercancel'||e.type==='lostpointercapture'){
      if(e.pointerId===contact)release()
      return
    }
    if(e.type==='pointerup'&&contact!==e.pointerId)return
    if(e.type==='pointermove'&&e.pointerType==='touch'&&contact!==e.pointerId)return
    e.preventDefault()
    e.stopImmediatePropagation()
    if(contact!==-1&&contact!==e.pointerId)return
    const index=hit(e)
    hover=index
    canvas.style.cursor=index!==-1?'pointer':'default'
    if(index>=0)selected=index
    if(e.type==='pointerdown'&&e.button===0){
      down=index
      contact=e.pointerId
      if(e.isTrusted)canvas.setPointerCapture(contact)
    }
    if(e.type==='pointerup'){
      const ok=down===index
      release()
      if(ok&&index===-2)close()
      else if(ok&&index>=0)choose(index)
    }
  }
  function show(s:Speech){
    const fresh=!speech
    live?.close()
    speech=s
    meet?.(s.speaker)
    if(voice){
      voice.stop()
      if(actors.has(s.speaker))void voice.say(s.speaker,s.text).catch(()=>{})
    }
    page++
    discard(paperwork)
    art=undefined
    reset()
    age=selected=0
    const device=controller()
    blocked=!!device&&!!command(device)
    if(s.resident!==undefined){
      const ticket=page
      live?.open(s.resident,s.text,s.choices,
        i=>{if(page===ticket&&speech===s)choose(i)},
        ()=>{if(page===ticket&&speech===s)close()})
    }
    if(!fresh)return
    oldCursor=canvas.style.cursor
    canvas.style.cursor='default'
    events=new AbortController()
    const opts={capture:true,signal:events.signal}
    window.addEventListener('keydown',key,opts)
    for(const event of ['pointerdown','pointerup','pointermove','pointercancel','lostpointercapture'] as const){
      canvas.addEventListener(event,pointer,opts)
    }
    // Only leaving the window should require a neutral gamepad frame.
    // Capturing focus changes inside the panel eats the next press.
    window.addEventListener('blur',reset,{signal:events.signal})
    focus(true)
  }

  function respond(action:ChoiceCommand){
    // The live panel owns focus, including a draft, the story controls
    // and the collapsed page. Never confirm a stale canvas selection.
    if(live?.isOpen&&live.control)return live.control(action)
    if(action==='read'||action==='reread')return
    if(action==='back')close()
    else if(action==='choose')choose(selected)
    else cycle(action==='next'?1:-1)
  }
  function pad(){
    const device=controller()
    if(!device){blocked=false;last=latch='';return}
    const input=command(device,!!live?.isOpen)
    // Ignore the press that began the conversation. Confirm on release so
    // the same held gamepad button cannot jump or interact in the world.
    if(blocked){blocked=!!input;return}
    if(input===last)return
    last=input
    if(latch){
      if(input)return
      const action=latch
      latch=''
      respond(action)
    }else if(input==='next'||input==='prev')respond(input)
    else latch=input
  }

  function draw(delta:number,promptText?:string,controls?:PromptControls){
    if(controls)controls.jumpTarget=undefined
    if(speech)pad()
    if(live?.isOpen)return
    if(!speech&&!promptText?.trim()){
      hintTime=0
      return undefined
    }
    const w=canvas.clientWidth||innerWidth,h=canvas.clientHeight||innerHeight
    if(w!==width||h!==height){
      width=w;height=h
      coords=layout(w,h)
      discard(paperwork)
      discard(hints)
      art=undefined
      prompt=undefined
    }
    const dt=clamp(delta,0,.117),still=reduced()
    paperwork.visible=!!speech
    hints.visible=!speech
    // The turtle camera moves its near plane to .14 m. Keep the paper
    // in front of Lens's .175 m focus cutoff there as well as on foot.
    faceCamera(stage,camera,min(.162,max(.117,camera.near*1.63)),coords.height)
    if(!speech){
      const device=controls?.device??(coarse.matches?'touch':'keys')
      if(!prompt||caption!==promptText||prompt.device!==device){
        discard(hints)
        caption=promptText!
        prompt=invite(hints,meter,caption,device,coords)
        hintTime=0
      }
      hintTime+=dt
      const enter=still?0:1-smooth(0,.182,hintTime)
      const drift=still?0:1.55*sin(hintTime*2.64)
      prompt.board.position.y=-coords.height/2+coords.bottom+.5*prompt.h+drift-8*enter
      prompt.board.scale.setScalar(1-.047*enter)
      if(controls&&prompt.jump&&device==='touch'){
        const {x,y}=prompt.board.position,k=coords.scale
        controls.jumpTarget={x:w*.5+k*x,y:h*.5-k*y,w:k*prompt.w+12,h:max(48,k*prompt.h+14)}
      }
    }else{
      hintTime=0
      age+=dt
      art??=conversation(paperwork,speech,meter,coords)
      const {page,pageBase,x,y,h,gap,close,clasp,replies}=art
      const q=still?0:1-smooth(0,.229,age)
      page.position.y=pageBase-14*q
      page.rotation.z=-.012*q
      close.scale.setScalar(down===-2?.94:hover===-2?1.084:1)
      const light=hover===-2?1.58:1
      ;(clasp.material as T.MeshBasicMaterial).color.setScalar(light)
      for(let i=0;i<replies.length;i++){
        const row=replies[i],pick=selected===i
        row.feel=mix(row.feel,pick?1:0,still?1:1-Math.exp(-21*dt))
        const f=row.feel,offset=still?0:1-smooth(0,.187,age-.029*i)
        const pressed=down===i&&hover===i||latch==='choose'&&pick
        const c=(row.enamel.material as T.MeshBasicMaterial).color
        c.setRGB(1+.395*f,1+.672*f,1+.572*f)
        row.board.position.set(x+offset*12-(coords.stack?0:6*f),y-i*(h+gap)-offset*7,.03)
        row.board.scale.setScalar(pressed?.969:1+.018*f)
        row.mote.visible=f>.035
        row.mote.scale.setScalar(f*(still?1:1+.086*sin(age*5.3)))
      }
    }
    stage.updateMatrixWorld(true)
    return scene
  }
  return {get active(){return !!speech||!!live?.isOpen},show,close,draw,
    conversation(value:NonNullable<typeof live>){live=value}}

}
