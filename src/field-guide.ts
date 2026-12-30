import {createChart} from './luma-chart.ts'
import {fieldNotes,livingIndex} from './living-index.ts'
import {bearing,guidePins,visits,wayfinding,type Reading,type Stop,type Visit} from './field-guide-path.ts'
import {bagArt,bookArt,keyArt,lineArt,mapArt,pawArt,starArt} from './field-guide-art.ts'
import {fieldStyle} from './field-guide-style.ts'

interface Hooks{
  openBag:()=>void
  hold:(open:boolean)=>void
}
const icons:Record<Stop,string>={
  trail:starArt,bear:lineArt(fieldNotes.bear.icon),kiln:lineArt(fieldNotes.kiln.icon),
  moth:lineArt(fieldNotes.moth.icon),momo:lineArt(fieldNotes.momo.icon),
  archive:lineArt('M2 9L12 2L22 9ZM3 21H21M5 18V12M10 18V12M14 18V12M19 18V12'),
  tree:lineArt('M12 22V10M12 18Q2 17 2 8Q11 7 12 18ZM12 18Q13 7 22 8Q22 17 12 18ZM12 12Q5 6 12 1Q19 6 12 12Z')
}

export function fieldGuide(hooks:Hooks){
  const host=document.createElement('div')
  const root=host.attachShadow({mode:'open'})
  root.innerHTML=`<style>${fieldStyle}</style>
    <div class="hud" hidden>
      <div class="tools" role="group" aria-label="Field equipment">
        <button data-tool="book" title="Field journal (B)" aria-label="Open field journal" aria-keyshortcuts="B">${bookArt}<kbd>B</kbd></button>
        <button data-tool="bag" title="Field satchel (I)" aria-label="Open satchel" aria-keyshortcuts="I">${bagArt}<kbd>I</kbd></button>
      </div>
      <div class="toast" hidden>${starArt}<span role="status" aria-atomic="true"></span></div>
    </div>
    <dialog aria-labelledby="journal-title">
      <header>
        <h2 id="journal-title" tabindex="-1" autofocus>${bookArt}<span>Field journal</span></h2>
        <div role="group" aria-label="Journal pages" class="tabs">
          <button data-page="chart" aria-pressed="true">${mapArt}Island chart</button>
          <button data-page="animals" aria-pressed="false">${pawArt}Creatures</button>
        </div>
        <button class="close" title="Close (Esc)" aria-label="Close journal">${lineArt('M6 6L18 18M6 18L18 6')}</button>
      </header>
      <section class="island" aria-label="Island chart">
        <div class="spread">
          <div class="chart"></div>
          <div class="key">
            <span>${keyArt.you}You</span><span>${keyArt.star}Marker</span>
            <span class="bear">${keyArt.bear}Latchback</span><span>${keyArt.dot}Place</span>
          </div>
        </div>
        <div class="margin">
          <div class="note" aria-live="polite" aria-atomic="true">
            <div class="rubric">${keyArt.star}<span></span></div>
            <h3></h3>
            <div class="bearing">${keyArt.you}<span></span></div>
            <p></p><div class="way"></div>
          </div>
          <h4>Destinations</h4>
          <div class="stations" role="group" aria-label="Choose a destination"></div>
        </div>
      </section>
      <section class="creatures" aria-label="Creature notes" hidden>
        <div class="plates"></div>
        <button class="locate">${mapArt}Show on chart${lineArt('M3 12H20M13 5L20 12L13 19')}</button>
      </section>
    </dialog>`
  const get=<T extends HTMLElement=HTMLElement>(selector:string)=>root.querySelector<T>(selector)!
  const hud=get('.hud'),dialog=get<HTMLDialogElement>('dialog'),toast=get('.toast')
  const spread=get('.island'),creatures=get('.creatures'),rows=get('.stations')
  const chartTab=get<HTMLButtonElement>('[data-page="chart"]')
  const platesTab=get<HTMLButtonElement>('[data-page="animals"]')
  document.body.append(host)
  let read:(()=>Reading)|undefined,here:Reading,list:Visit[]=[]
  let chart:ReturnType<typeof createChart>|undefined,index:ReturnType<typeof livingIndex>|undefined
  let selected:Stop='trail',timer:number|undefined

  function countDown(){
    if(hud.hidden||toast.hidden||timer!==undefined)return
    timer=window.setTimeout(()=>{
      toast.hidden=true
      get('.toast span').textContent=''
      timer=undefined
    },7200)
  }
  function tell(message:string){
    clearTimeout(timer);timer=undefined
    toast.hidden=!message
    get('.toast span').textContent=message
    countDown()
  }
  function visible(value:boolean){
    if(hud.hidden===!value)return
    hud.hidden=!value
    if(value)countDown()
  }

  function select(id:Stop){
    selected=id
    const goal=list.find(p=>p.id===id)!
    const {distance,compass,angle,turn}=bearing(here,goal)
    get('.rubric span').textContent=id==='trail'?'On the trail':'Chosen marker'
    get('h3').textContent=goal.label
    get('.bearing span').textContent=distance?distance+' m '+compass+' · '+turn:'You’re here'
    get('.bearing svg').style.transform='rotate('+(angle+here.yaw)+'rad)'
    get('.bearing svg').style.display=distance?'':'none'
    get('.note p').textContent=goal.note
    get('.way').textContent=wayfinding(here,goal)
    for(const row of rows.querySelectorAll('button'))row.setAttribute('aria-pressed',String(row.dataset.stop===id))
    const pins=guidePins(list,id)
    get('.bear').hidden=!pins.some(p=>p.kind==='bear')
    chart!.update(here.x,here.z,here.yaw,pins)
  }
  function page(animals:boolean){
    creatures.hidden=!animals;spread.hidden=animals
    chartTab.setAttribute('aria-pressed',String(!animals))
    platesTab.setAttribute('aria-pressed',String(animals))
    if(animals){
      if(!index){
        index=livingIndex()
        get('.plates').append(index.element)
      }
      const name=list.find(p=>p.id===selected)!.label
      for(const key of Object.keys(fieldNotes) as (keyof typeof fieldNotes)[]){
        if(fieldNotes[key].name===name)index.show(key)
      }
    }else{
      select(selected)
      get('.margin').scrollTop=0
    }
    dialog.scrollTop=0
  }
  function open(){
    if(dialog.open||!read)return
    here=read()
    list=visits(here)
    if(!chart){
      chart=createChart()
      get('.chart').append(chart.element)
    }
    selected='trail'
    rows.replaceChildren()
    for(const v of list){
      if(v.id!=='trail'&&v.label===here.goal.label)continue
      const row=document.createElement('button')
      row.dataset.stop=v.id
      const {distance,compass}=bearing(here,v)
      row.innerHTML=icons[v.id]+'<span></span><small></small>'
      row.querySelector('span')!.textContent=v.id==='trail'?'Current trail':v.label
      row.querySelector('small')!.textContent=distance?distance+' m '+compass:'Here'
      rows.append(row)
    }
    hooks.hold(true)
    dialog.showModal()
    page(false)
  }
  function close(){
    if(!dialog.open)return
    dialog.close()
    hooks.hold(false)
  }

  get('[data-tool="book"]').addEventListener('click',open)
  get('[data-tool="bag"]').addEventListener('click',()=>hooks.openBag())
  get('.close').addEventListener('click',close)
  chartTab.addEventListener('click',()=>page(false))
  platesTab.addEventListener('click',()=>page(true))
  get('.locate').addEventListener('click',()=>{
    const creature=index!.current
    selected=here.goal.label===fieldNotes[creature].name?'trail':creature
    page(false)
    chartTab.focus({preventScroll:true})
  })
  rows.addEventListener('click',e=>{
    const id=(e.target as Element).closest('button')?.dataset.stop as Stop|undefined
    if(id){
      select(id)
      get('.margin').scrollTop=0
      dialog.scrollTop=0
    }
  })
  dialog.addEventListener('click',e=>{
    if(e.target!==dialog)return
    const b=dialog.getBoundingClientRect()
    if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom)close()
  })
  dialog.addEventListener('cancel',e=>{e.preventDefault();close()})
  dialog.addEventListener('keydown',e=>{
    e.stopPropagation()
    if(e.ctrlKey||e.altKey||e.metaKey)return
    if(e.code==='KeyB'||e.key==='Escape'){
      e.preventDefault()
      if(!e.repeat)close()
    }else if(e.repeat&&(e.code==='Space'||e.key==='Enter'))e.preventDefault()
    else if(e.key==='Tab'){
      // Include the species selectors from the inner shadow tree.
      const controls=[...dialog.querySelectorAll('button')]
      const species=index?.element.shadowRoot?.querySelectorAll('button')
      if(species)controls.splice(controls.indexOf(get('.locate')),0,...species)
      const live=controls.filter(b=>!b.disabled&&b.getClientRects().length)
      const i=live.findIndex(b=>e.composedPath().includes(b))
      if(i<0||i===(e.shiftKey?0:live.length-1)){
        e.preventDefault();live[e.shiftKey?live.length-1:0].focus()
      }
    }
  })
  for(const type of ['click','pointerdown','pointerup','pointermove','pointercancel','mousedown','mouseup','mousemove',
    'touchstart','touchmove','touchend','touchcancel','wheel','keyup']){
    for(const layer of [dialog,get('.tools')])layer.addEventListener(type,e=>e.stopPropagation(),{passive:true})
  }
  return {tell,visible,open,close,observe(callback:()=>Reading){read=callback},get isOpen(){return dialog.open}}
}
