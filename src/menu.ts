import * as T from 'three'
import {chatModel,voiceModel} from './edge-options.ts'
import {fieldCameraUI} from './fieldcamera-ui.ts'
import {emblem} from './emblem.ts'
import {at} from './shape.ts'
import {clamp,mix,smooth} from './math.ts'
import {plate,caption,discard,print,faceCamera} from './lettering.ts'
import {Journal,place,type Page,type Preferences} from './journal.ts'
import {menuPad} from './journal-pad.ts'
import {pauseColumn,touchPlate} from './menu-input.ts'

export type Leaf='models'|'start'|'pause'|'settings'|'graphics'|'audio'|'return'|'load'|'save'|'fresh'|'replace'|'controls'|'camera'|'issue'|'session'
export interface Button {label:string, action?:(direction:number)=>void, small?:boolean}
export interface MenuHooks {
  voice?:{readonly enabled:boolean,setEnabled(enabled:boolean):void}
  apply:(cameraOnly?:boolean)=>void
  begin:()=>void
  load:(value:Page)=>void
  save:(idx:number)=>boolean
  play:()=>void
  returnTitle:()=>void
  openBook?:()=>void
  openBag?:()=>void
  gesture:(use:boolean)=>void
}
const sin=Math.sin
const swatch=(v:number)=>Math.round(v*100)+'%'
function slide(value:number,d:number,min:number,max:number,add:number){
  const v=Math.round((value+(d||1)*add)*100)/100
  return v<min?max:v>max?min:v
}
export class Menu{
  readonly scene=new T.Scene()
  private stage=at(this.scene)
  private shell=emblem(this.stage)
  private body=at(this.stage)
  private heading=at(this.stage)
  private map=new T.Raycaster()
  private down=-1
  private hover=-1
  private usePad=false
  private pad=menuPad()
  private title=true
  private choose=1
  private stamp=0
  private elapsed=0
  private screen:Leaf='start'
  private freshFrom:'start'|'load'='start'
  private cards:(ReturnType<typeof plate>&{index:number,feel:number,item:Button})[]=[]
  private field?:ReturnType<typeof fieldCameraUI>
  private parents=new Map<Leaf,string>()
  private step=80
  private plateSize=new T.Vector2()
  private blank=false
  active=false
  locked=false
  get isTitle(){return this.title}
  constructor(private canvas:HTMLCanvasElement,private camera:T.PerspectiveCamera,private book:Journal,private p:Preferences,private hooks:MenuHooks){
    this.stage.name='Carved tide tablets'
    const other=(e:PointerEvent)=>this.field&&(!e.isPrimary||this.field.other(e))
    canvas.addEventListener('pointermove',e=>{
      if(!this.active||this.locked||other(e)||this.field?.move(e)||e.pointerType==='touch')return
      this.usePad=false
      this.hover=this.hit(e)?.index??-1
      this.pointer()
    })
    canvas.addEventListener('pointerleave',()=>{this.hover=-1;this.pointer()})
    canvas.addEventListener('pointerdown',e=>{
      if(!this.active||this.locked||e.button!==0||other(e))return
      e.preventDefault()
      this.usePad=false
      this.hover=this.down=this.hit(e)?.index??-1
      this.field?.press(this.down,e,this.camera)
      this.hooks.gesture(false)
      if(e.isTrusted)this.canvas.setPointerCapture(e.pointerId)
    })
    const cancel=()=>{this.field?.release();this.down=-1}
    canvas.addEventListener('pointercancel',e=>{if(!this.field?.other(e))cancel()})
    canvas.addEventListener('lostpointercapture',e=>{if(this.field&&!this.field.other(e))cancel()})
    window.addEventListener('blur',cancel)
    canvas.addEventListener('pointerup',e=>{
      if(!this.active||this.locked||e.button!==0||other(e))return
      if(this.field?.release(e)){
        this.down=-1;this.hooks.gesture(true)
        return
      }
      const hit=this.hit(e)
      if(hit&&this.down===hit.index){
        this.hooks.gesture(true)
        this.run(hit.index,hit.dir)
      }
      this.down=-1
    })
    window.addEventListener('keydown',e=>{
      if(!this.active||e.ctrlKey||e.metaKey||e.altKey)return
      if(['ArrowDown','ArrowUp','ArrowLeft','ArrowRight','KeyS','KeyW','KeyA','KeyD','Tab','Escape','Enter','Space','KeyE','KeyP','Backspace'].includes(e.code)){
        e.preventDefault()
        if(e.repeat||this.locked)return
        this.hooks.gesture(false)
        this.nav(e.code,e.shiftKey)
      }
    })
  }
  private pointer(){this.canvas.style.cursor=this.active&&this.hover>=0?'pointer':'default'}
  private ray(e:PointerEvent){
    const box=this.canvas.getBoundingClientRect()
    const p=new T.Vector2((e.clientX-box.left)/box.width*2-1,1-(e.clientY-box.top)/box.height*2)
    this.map.setFromCamera(p,this.camera)
    return this.map
  }
  private hit(e:PointerEvent){
    if(e.pointerType==='touch'&&!this.field){
      const box=this.canvas.getBoundingClientRect(),unit=box.height/900
      const scale=unit*this.body.scale.x
      const x=(e.clientX-box.left-box.width/2-this.body.position.x*unit)/scale
      const y=(box.top+box.height/2-e.clientY-this.body.position.y*unit)/scale
      const centres=this.cards.map(c=>c.mount.position)
      const index=touchPlate(centres,x,y,this.plateSize.x,this.plateSize.y,scale)
      if(this.cards[index]?.item.action)return {index,dir:x<centres[index].x?-1:1}
      return
    }
    const result=this.ray(e).intersectObjects(this.cards.map(v=>v.enamel),false)[0]
    if(!result)return
    const row=this.cards.find(c=>c.enamel===result.object)
    if(!row?.item.action)return
    const u=result.uv?.x??.5
    const dir=this.field&&row.index===0?u<.113?-1:u>.887?1:0:u<.5?-1:1
    return {index:row.index,dir}
  }
  private get splitPause(){return this.screen==='pause'&&this.camera.aspect>=1.45&&innerHeight<=540}
  private run(i:number,d=this.field?0:1){
    const item=this.cards[i]?.item
    if(item?.action){
      item.action(d)
    }
  }
  private nav(code:string,shift=false){
    this.usePad=true
    if(this.field){
      this.down=-1
      if(this.field.release()&&code==='Escape')return
      if(this.hover>=4&&(code==='ArrowLeft'||code==='ArrowRight')){
        this.hover=code==='ArrowLeft'?4:5
        return
      }
    }
    if(code==='Escape'||code==='Backspace'||code==='KeyP'){this.back();return}
    if(['Space','KeyE','Enter'].includes(code)){
      this.hooks.gesture(true)
      this.run(this.hover<0?0:this.hover)
      return
    }
    if(['ArrowLeft','ArrowRight','KeyA','KeyD'].includes(code)){
      const dir=code==='ArrowLeft'||code==='KeyA'?-1:1
      if(this.splitPause)this.hover=pauseColumn(this.hover,this.cards.length,dir)
      else if(this.hover>=0&&this.cards[this.hover].item.small)this.run(this.hover,dir)
      return
    }
    const a=this.cards.length,delta=code==='ArrowUp'||code==='KeyW'||shift?-1:1
    for(let j=0;j<a;j++){
      this.hover=this.hover<0?(delta===1?0:a-1):(this.hover+delta+a)%a
      if(this.cards[this.hover]?.item.action)break
    }
  }
  private controller(){
    if(!document.hasFocus()||this.locked)return
    try{
      const pad=navigator.getGamepads?.().find(p=>p?.connected&&p.mapping==='standard')
      const key=this.pad.sample(pad)
      if(key)this.nav(key)
    }catch{}
  }
  show(title=true){
    this.parents.clear()
    this.pad.reset(title)
    this.active=true
    this.title=title
    this.locked=false
    this.open(title?'start':'pause')
  }
  close(){
    this.field?.release()
    this.active=this.locked=false
    this.hover=this.down=-1
    this.pointer()
  }
  back(){
    if(this.screen==='pause')this.hooks.play()
    else if(this.screen==='replace')this.open('save')
    else if(this.screen!=='start'){
      const page=this.screen
      const parent=page==='fresh'?this.freshFrom:page==='camera'?'graphics':
        page==='models'||page==='controls'||page==='graphics'||page==='audio'?'settings':this.title?'start':'pause'
      this.open(parent)
      // Settings can move a row if another tab adds or clears a save.
      if(this.usePad){
        const label=this.parents.get(page)
        const row=this.cards.find(c=>c.item.label===label)
        if(row)this.hover=row.index
      }
    }
  }
  fail(){
    this.locked=false
    this.open('issue')
  }
  private saveSlot(){
    if(!this.hooks.save(this.choose))this.open('issue')
    else this.open(this.book.sessionOnly(this.choose)?'session':'pause')
  }
  private open(leaf:Leaf,same=false){
    this.field?.release()
    this.field=undefined
    this.screen=leaf
    this.down=-1
    const p=this.p,book=this.book
    const back={label:'Back',action:()=>this.back()}
    const access=(label:string,page:Leaf)=>({label,action:()=>{
      this.parents.set(page,label)
      this.open(page)
    }})
    let entries:Button[]=[],header=''
    const newGame:Button={label:'New game',action:()=>{
      if(this.title&&!book.latest()){this.hooks.begin();return}
      this.freshFrom=leaf==='start'?'start':'load'
      this.parents.set('fresh',newGame.label)
      this.open('fresh')
    }}
    if(leaf==='start'){
      const saved=!!book.latest()
      entries=[{label:saved?'Continue':'Play',action:()=>{
        // A different tab may have saved or cleared the voyage since the
        // title opened. Never turn Continue into an unrequested new game.
        const page=book.latest()
        if(!!page!==saved)this.open('start')
        else if(page)this.hooks.load(page)
        else this.hooks.begin()
      }},access('Load','load')]
      if(saved)entries.push(newGame)
      entries.push(access('Settings','settings'))
    }
    if(leaf==='pause'){
      header='JIMA'
      entries=[{label:'Resume',action:()=>this.hooks.play()}]
      const openPage=(label:string,show?:()=>void)=>{
        if(show)entries.push({label,action:()=>{this.hooks.play();show()}})
      }
      openPage('Field journal',this.hooks.openBook)
      openPage('Satchel',this.hooks.openBag)
      entries.push(access('Save','save'),access('Load','load'),access('Settings','settings'),access('Return to title','return'))
    }
    if(leaf==='return'){
      header='Return to title?'
      entries=[back,{label:'Return to title',action:()=>this.hooks.returnTitle()}]
    }
    if(leaf==='load'||leaf==='save'){
      header=leaf==='save'?'Save voyage':'Load voyage'
      if(!book.local&&leaf==='save')header='This session only'
      for(let i=leaf==='load'?0:1;i<4;i++){
        const s=book.load(i)
        const date=s?new Date(s.created).toLocaleString('en-GB',{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'}):''
        const when=book.sessionOnly(i)?'This session only':date
        const label=(i?i+'   ':'Auto   ')+(s?place(s,!!this.hooks.openBag)+'   ·   '+when:'Empty')
        entries.push({label,action:leaf==='load'?(s?()=>this.hooks.load(s):undefined):()=>{
          this.choose=i
          if(s)this.open('replace')
          else this.saveSlot()
        }})
      }
      if(leaf==='load')entries.push(newGame)
      entries.push(back)
    }
    if(leaf==='fresh'||leaf==='replace'){
      const fresh=leaf==='fresh'
      header=fresh?(book.load(0)?'Replace autosave?':this.title?'Start a new game?':'Leave this voyage?'):'Replace save '+this.choose+'?'
      entries=[back,{label:fresh?'Begin again':'Save here',action:()=>{
        if(fresh)this.hooks.begin()
        else this.saveSlot()
      }}]
    }
    if(leaf==='issue'){header='Save unavailable';entries=[back]}
    if(leaf==='session'){
      header='Saved until reload'
      entries=[{label:'Back to pause',action:()=>this.back()}]
    }
    if(leaf==='settings'){
      header='Settings'
      entries=[access('Graphics & camera','graphics'),access('Audio','audio'),access('Controls','controls'),
        access('On-device AI','models'),back]
    }
    if(leaf==='models'){
      header='On-device AI'
      const control=(engine:typeof chatModel,name:string,mb:number):Button=>{
        const label={off:'Download · '+mb+' MB',loading:'Loading · Cancel',ready:'On · Turn off',retry:'Retry · '+mb+' MB'}[engine.status]
        return {label:name+'    '+label,small:true,action:()=>{
          engine.toggle()
          if(engine===voiceModel)this.hooks.voice?.setEnabled(engine.status==='loading')
          this.open(leaf,true)
        }}
      }
      this.modelState=chatModel.status+voiceModel.status
      entries=[{label:'Runs on this device'},control(chatModel,'Chat',162),control(voiceModel,'Kokoro',130),back]
    }
    if(leaf==='graphics'||leaf==='audio'){
      header=leaf==='graphics'?'Graphics & camera':'Audio'
      const control=(label:string,apply:(d:number)=>void)=>({label:'‹   '+label+'   ›',small:true,action:(d:number)=>{
        apply(d)
        book.useSettings(p)
        this.hooks.apply()
        this.open(leaf,true)
      }})
      const opts=[.66,.84,1,1.15]
      const i=Math.max(0,opts.indexOf(p.quality))
      const voice=this.hooks.voice
      // Lowering a muted channel must never wrap around to full volume.
      const level=(label:string,key:'volume'|'music'|'voiceLevel')=>control(label+'    '+swatch(p[key]),d=>{
        p[key]=clamp(Math.round(p[key]*100)+d*10,0,100)/100
      })
      entries=leaf==='audio'?[
        level('Master volume','volume'),
        level('Music','music'),
        ...voice?[level('Voice volume','voiceLevel'),control('Voices    '+(voice.enabled?'On':'Off'),()=>voice.setEnabled(!voice.enabled))]:[],
        back
      ]:[
        control('Look speed    '+swatch(p.sensitivity),d=>p.sensitivity=slide(p.sensitivity,d,.4,2,.1)),
        control('Motion    '+(p.reduced?'Reduced':'Full'),d=>p.reduced=!p.reduced),
        control('Detail    '+['Light','Balanced','High','Fine'][i],d=>p.quality=opts[(i+d+opts.length)%opts.length]),
        control('Frame rate    '+p.frameRate+' FPS',()=>p.frameRate=p.frameRate===30?60:30),
        access('Lens settings','camera'),back]
    }
    if(leaf==='controls'){header='Controls';entries=[back]}
    discard(this.body)
    discard(this.heading)
    this.blank=leaf==='controls'
    const home=leaf==='start'
    const wide=leaf==='load'||leaf==='save'
    const w=home?324:wide?566:462,h=home?74:leaf==='settings'?64:69
    this.plateSize.set(w,h)
    this.step=home?93:leaf==='settings'?78:leaf==='graphics'?81:87
    if(leaf==='camera'){
      this.field=fieldCameraUI(this.body,p,()=>this.hooks.apply(true),()=>book.useSettings(p),()=>this.back())
    }
    this.cards=this.field?.cards??entries.map((item,index)=>{
      const model=plate(this.body,w,h)
      model.mount.name=item.label
      const size=home?39:item.small?26:leaf==='settings'?32:item.label.length>22?23:item.label.length>15?26:32
      caption(model.mount,item.label,size,w-85,item.action?'#fff5d1':'#9fb7ae')
      return {...model,index,item,feel:0}
    })
    if(header){
      const width=Math.max(365,header.length*26+90)
      const text=caption(this.heading,header,leaf==='pause'?62:48,width,'#fff9dc')
      const shadow=print(this.heading,width+112,133,c=>{
        const g=c.createRadialGradient(0,0,12,0,0,(width+74)/2)
        g.addColorStop(0,'#113438ed');g.addColorStop(.6,'#14332eb3');g.addColorStop(1,'#0d323300')
        c.scale(1,95/(width+74))
        c.fillStyle=g
        c.fillRect(-width/2-51,-500,width+102,1000)
      },1,1.5)
      shadow.renderOrder=1;text.renderOrder=2
    }
    if(this.blank)this.guide()
    if(!same){
      this.hover=this.usePad?this.cards.findIndex(c=>c.item.action!==undefined):-1
      this.stamp=this.elapsed
      this.pointer()
    }
  }
  private guide(){
    const list=[
      ['Move   /   Run','W A S D   /   Shift'],
      ['Look','Mouse or arrows'],
      ['Zoom','Hold Q'],
      ['Jump','Space'],
      ['Talk   /   Interact','E'],
      ['Sound','M'],
      ['Pause   /   Save','P   or   Esc'],
      ['Replay   /   Skip','J   /   K'],
      ['Return to Momo','R']
    ]
    if(this.hooks.openBook&&this.hooks.openBag)list.splice(5,0,['Journal   /   Satchel','B   /   I'])
    else if(this.hooks.openBook)list.splice(5,0,['Journal   /   Photo','B   /   C'])
    const guide=print(this.body,607,567,c=>{
      c.fillStyle='#113338ee'
      c.strokeStyle='#ffdc88'
      c.lineWidth=2.4
      c.beginPath()
      c.roundRect(-298,-280,596,560,34)
      c.fill()
      c.stroke()
      c.font='bold 24px Georgia, serif'
      const step=370/(list.length-1)
      for(let i=0;i<list.length;i++){
        c.textAlign='left'
        c.fillStyle='#fff6df'
        c.fillText(list[i][0],-267,-237+i*step)
        c.textAlign='right'
        c.fillStyle='#ffdc8e'
        c.fillText(list[i][1],266,-237+i*step)
      }
      c.fillStyle='#d4edda'
      c.textAlign='center'
      c.font='24px Georgia, serif'
      c.fillText('Drag left to walk, right to look.',0,188)
      c.fillText('Tap left to jump, right to interact.',0,222)
      c.fillText('Tap with both thumbs to pause.',0,255)
    },6,2)
    guide.position.y=63
    guide.material.depthWrite=true
    guide.material.alphaTest=.01
  }
  private modelState=''
  draw(dt:number){
    if(this.screen==='models'&&this.modelState!==chatModel.status+voiceModel.status)
      this.open('models',true)
    this.controller()
    this.elapsed+=dt
    const still=this.p.reduced
    const t=still?0:this.elapsed,a=this.camera.aspect
    const span=a*900, home=this.screen==='start'
    const wide=a>1.09
    faceCamera(this.stage,this.camera,this.title?.78:.117)
    const narrow=['settings','models','pause','audio','graphics','return'].includes(this.screen)
    // Landscape phones have room for two columns at a readable scale.
    const split=this.splitPause
    const f=split?Math.min(1.5,span/1180):home?Math.min(1,span/(wide?980:584)):Math.min(narrow&&innerHeight<=540?Math.min(1.42,span/1150):1,span/(narrow?596:742))
    const column=wide?-span*(a>2.2?.204:.263):0
    this.shell.root.visible=home
    if(home){
      const crest=this.shell.root
      crest.position.set(column,(wide?186:304)+5.2*sin(t*1.15),0)
      crest.scale.setScalar(wide?clamp(.69*a,.83,1.285):Math.min(1,span/581))
      crest.rotation.set(.009*sin(1.13*t),.026*sin(.72*t),-.009+.009*sin(.68*t))
      this.shell.float(t)
    }
    const rows=split?Math.ceil(this.cards.length/2):this.cards.length
    const h=rows*this.step
    const enter=still?0:1-smooth(0,.36,this.elapsed-this.stamp)
    if(this.field){
      this.field.draw(dt,a,this.hover,this.down,this.p.reduced,enter)
      this.stage.updateMatrixWorld(true)
      return this.scene
    }
    // Keep Play and Continue in the same spot. Make room for a fourth
    // tablet below Load without pushing Settings off shorter portrait views.
    const height=home?(wide?-26-(rows-1)*this.step*.5:Math.max(-284,h*f*.5-416)):
      this.blank?-22:-38
    // Keep the right-hand half of the title illustration clear. In the
    // paused world the same controls sit centrally over the player's view.
    const left=home||this.title&&a>=1.5
    this.body.position.set(left?column:0,height-enter*8,0)
    this.body.scale.setScalar(f*(1-.036*enter))
    this.heading.scale.setScalar(f)
    this.heading.position.set(this.body.position.x,height+(this.blank?405:h*.5+52)*f+1.8*sin(t*1.23),0)
    for(const item of this.cards){
      const {index:i,mount,enamel,spark}=item
      const weight=this.hover===i?1:0, pressed=this.down===i
      item.feel=mix(item.feel,weight,still?1:1-Math.exp(-18*dt))
      const q=item.feel
      const right=i>=rows
      const row=right?i-rows:i
      mount.position.set(split?(right?278:-278):0,this.blank?-279:((rows-1)*.5-row)*this.step+1.96*sin(1.37*t+i*.53),4+13*q)
      mount.rotation.set(.017*sin(t*1.7+i),.015*sin(t*.93+i),.004*sin(1.38*t+i))
      mount.scale.setScalar(pressed?.945:1+.057*q)
      spark.visible=q>.01
      spark.scale.set(.931+.069*q,q*(1+.1*sin(t*4.1)),1)
      const c=enamel.material as T.MeshBasicMaterial
      c.color.setRGB(1+q*.77,1+q*.71,1+q*.35)
    }
    this.stage.updateMatrixWorld(true)
    return this.scene
  }
}
