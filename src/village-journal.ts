import {bookArt,keyArt,lineArt,pawArt,starArt} from './field-guide-art.ts'
import {chartReading,guidedCourse,placeBearing,places,type JournalReading,type Mark,type Place} from './village-chart.ts'
import {hour} from './atmosphere.ts'
import {plateLight} from './double-exposure.ts'
import {goldAwake} from './tide-key.ts'
import {villageChart} from './village-chart-art.ts'
import {journalStyle} from './village-journal-style.ts'
import {peoplePage} from './people-page.ts'
import {journalPad} from './journal-pad.ts'
import type {WildlifeLog} from './sightings.ts'
import {cameraGlyph} from './photo-print.ts'
import {wildlifePage} from './wildlife-page.ts'
import {wildlifeStyle} from './wildlife-style.ts'
import {memoryPage} from './memory-page.ts'
import {memoryStyle} from './memory-style.ts'
import type {Recollection} from './memory-leaves.ts'

const pen:Record<Mark,string>={
  home:lineArt('M2 11L12 3L22 11M5 9V21H19V9M10 21V14H14V21'),
  story:starArt,memory:starArt,
  bear:pawArt,
  momo:lineArt('M6 14Q12 6 18 14L17 19Q12 22 7 19ZM6 14L2 15L2 18M18 14L22 15L22 18M7 13L5 9M17 13L19 9M5 9Q1 9 2 4L5 6L7 3Q9 7 5 9ZM19 9Q23 9 22 4L19 6L17 3Q15 7 19 9ZM10 15V15.6M14 15V15.6'),
  beach:lineArt('M2 11Q6 11 7 8Q10 14 14 8Q17 12 22 10M2 16Q6 16 7 13Q10 19 14 13Q17 17 22 15M8 6Q12 0 16 6M9 20H15'),
  bridge:lineArt('M2 9Q12 2 22 9M2 13Q12 6 22 13M5 7V12M19 7V12M3 13V19H7Q12 5 17 19H21V13M9 21Q12 18 15 21'),
  hall:lineArt('M3 12Q8 10 12 4Q16 10 21 12ZM5 12V20H19V12M10 20V15H14V20M2 20H22M12 2V4'),
  wharf:lineArt('M4 15Q4 6 11 6Q18 6 18 15ZM6 10L9 11H13L16 10M9 11L11 6L13 11L14 15M9 11L8 15M18 13Q21 8 22 12T18 15M4 14L2 13M3 19Q6 21 9 19Q12 17 15 19Q18 21 21 19'),
  terrace:lineArt('M3 19H8V14H13V9H18V4H22M3 22H22M4 12L10 6M5 6H10V11'),
  cape:lineArt('M21 13A9 9 0 0 1 11 3A8 8 0 1 0 21 13ZM2 20Q5 17 9 20T16 20T22 20'),
  reading:lineArt('M2 5Q7 3 12 7Q17 3 22 5V19Q17 17 12 21Q7 17 2 19ZM12 7V21M5 9L9 10M5 13L9 14M15 10L19 9M15 14L19 13'),
  bank:lineArt('M2 8L6 3H18L22 8ZM4 8V21H20V8M3 14H21M8 10V12M12 10V12M16 10V12M9 21V17H15V21'),
  fields:lineArt('M12 22V9M12 10Q7 6 12 2Q17 6 12 10ZM12 14Q6 14 5 8Q11 8 12 14ZM12 19Q6 19 5 14Q11 14 12 19ZM12 14Q18 14 19 8Q13 8 12 14ZM12 19Q18 19 19 14Q13 14 12 19Z')
}

export function villageJournal(hooks:{hold:(open:boolean)=>void,met?:()=>readonly number[],wildlife?:WildlifeLog,recall?:()=>Recollection,takePhoto?:()=>void}){
  const host=document.createElement('div')
  const root=host.attachShadow({mode:'open'})
  root.innerHTML=`<style>${journalStyle}${wildlifeStyle}${memoryStyle}</style>
    <div class="hud" hidden>
      <button data-tool="book" title="Field journal (B)" aria-label="Open field journal" aria-keyshortcuts="B">${bookArt}<kbd>B</kbd></button>
      <div class="toast" hidden>${starArt}<span role="status" aria-atomic="true"></span></div>
    </div>
    <dialog aria-labelledby="title">
      <header>
        <h2 id="title" tabindex="-1" autofocus aria-label="Field journal">${bookArt}<span>Field journal</span></h2>
        <div class="tabs" role="tablist" aria-label="Journal pages">
          <button role="tab" id="chart-tab" aria-controls="chart" aria-selected="true">${lineArt('M3 5L9 3L15 5L21 3V19L15 21L9 19L3 21ZM9 3V19M15 5V21')}Map</button>
          <button role="tab" id="people-tab" aria-controls="people" aria-selected="false" tabindex="-1">${lineArt('M2 20Q2 14 8 14Q14 14 14 20M11.5 8A3.5 3.5 0 1 1 4.5 8A3.5 3.5 0 1 1 11.5 8ZM15 5Q21 8 15 11M16 14Q21 14 22 20')}People</button>
          <button role="tab" id="wildlife-tab" aria-controls="wildlife" aria-selected="false" tabindex="-1">${pawArt}Wildlife</button>
          <button role="tab" id="memories-tab" aria-controls="memories" aria-selected="false" tabindex="-1">${lineArt('M5 5L17 2L21 18L9 21ZM5 9L2 10L5 22L13 20M9 12L11 9L14 11L16 8L18 13L10 15Z')}Memories</button>
        </div>
        <button class="close" title="Close (Esc)" aria-label="Close journal">${lineArt('M6 6L18 18M6 18L18 6')}</button>
      </header>
      <section id="chart" role="tabpanel" aria-labelledby="chart-tab">
        <div class="page">
          <div class="mapbar">
            <h3>Haven &amp; the coast</h3>
            <button class="course" hidden>${pen.wharf}<span>Sea chart</span></button>
            <button class="zoom" aria-label="Zoom in on selected place" aria-pressed="false">${lineArt('M18 17L22 21M18 10A7.5 7.5 0 1 1 3 10A7.5 7.5 0 1 1 18 10ZM7 10H14.1')}<span></span></button>
            <button class="shutter" aria-label="Take photo" aria-keyshortcuts="C" title="Take photo (C)">${cameraGlyph}<span>Take photo</span></button>
          </div>
          <div class="atlas"><canvas role="img"></canvas></div>
          <div class="legend">
            <span data-key="you">${keyArt.you}<b>You</b></span><span>${keyArt.star}Selected</span>
            <span data-key="course" hidden>${lineArt('M1 12H5M10 12H15M19 12H23M11 9L15 12L11 15')}<b>Course</b></span>
            <span data-key="momo" class="crab">${pen.momo}Momo</span>
            <span data-key="bear">${keyArt.bear}Latchback</span><span data-key="place">${keyArt.dot}Place</span>
          </div>
        </div>
        <div class="leaf">
          <div class="note" aria-live="polite" aria-atomic="true">
            <div class="label">${starArt}<span></span></div>
            <h3 tabindex="-1"></h3>
            <div class="bearing">${lineArt('M12 2L21 21L12 17L3 21Z')}<span></span></div>
            <p></p>
          </div>
          <h4>Places<small></small></h4>
          <div class="places" role="group" aria-label="Choose a place"></div>
        </div>
      </section>
      <section id="people" role="tabpanel" aria-labelledby="people-tab" hidden></section>
      <section id="wildlife" role="tabpanel" aria-labelledby="wildlife-tab" hidden></section>
      <section id="memories" role="tabpanel" aria-labelledby="memories-tab" hidden></section>
    </dialog>`
  document.body.append(host)
  const get=<T extends HTMLElement=HTMLElement>(selector:string)=>root.querySelector<T>(selector)!
  const hud=get('.hud'),toast=get('.toast'),dialog=get<HTMLDialogElement>('dialog')
  const rows=get('.places'),note=get('.note'),zoom=get('button.zoom'),course=get('button.course')
  const chart=get('#chart'),people=get('#people'),chartTab=get('#chart-tab'),peopleTab=get('#people-tab')
  const wildlife=get('#wildlife'),wildTab=get('#wildlife-tab')
  const keeps=get('#memories'),memTab=get('#memories-tab')
  const tabs=[chartTab]
  wildTab.hidden=!hooks.wildlife
  peopleTab.hidden=!hooks.met
  if(hooks.met)tabs.push(peopleTab)
  if(hooks.wildlife)tabs.push(wildTab)
  memTab.hidden=!hooks.recall
  if(hooks.recall)tabs.push(memTab)
  get('.tabs').hidden=tabs.length<2
  function locate(mark:Mark){
    flip(chartTab)
    closeup=false
    pick(mark,true,false)
  }
  function pin(place:Place){
    flip(chartTab)
    // Temporary map pins never change the active story objective.
    selected=place
    sea=false
    closeup=true
    pick(place.id)
  }
  const portraits=peoplePage(people,pin)
  const album=hooks.recall&&memoryPage(keeps,to=>typeof to==='string'?locate(to):pin(to))
  let populated=false,remembered:Recollection|undefined
  const sketches=hooks.wildlife&&wildlifePage(wildlife,hooks.wildlife,locate)
  function flip(active:HTMLElement,focus=true){
    if(!tabs.includes(active))return
    chart.hidden=active!==chartTab
    const openingWildlife=active===wildTab&&wildlife.hidden
    wildlife.hidden=active!==wildTab
    people.hidden=active!==peopleTab
    keeps.hidden=active!==memTab
    if(!keeps.hidden&&!populated&&album&&remembered){
      album.populate(remembered)
      populated=true
    }
    if(openingWildlife)sketches?.populate(!!here.turtle,here.exposed)
    for(const tab of tabs){
      tab.setAttribute('aria-selected',String(tab===active))
      tab.tabIndex=tab===active?0:-1
    }
    dialog.scrollTop=0
    if(focus)active.focus({preventScroll:true})
  }
  for(const tab of tabs)tab.onclick=()=>flip(tab)
  let read:(()=>JournalReading)|undefined,here:JournalReading,list:Place[],sheet:ReturnType<typeof villageChart>|undefined
  let passing=false
  let timer:number|undefined,closeup=false,sea=false,selected:Place
  function startTimer(){
    if(!hud.hidden&&!toast.hidden&&timer===undefined)timer=window.setTimeout(()=>tell(''),7200)
  }
  function tell(text:string){
    clearTimeout(timer);timer=undefined
    passing=false
    get('.toast span').textContent=text
    toast.hidden=!text
    startTimer()
  }
  function remark(name:string,line:string){
    // A stranger giving way cannot displace a clue or reopen the journal.
    if(hud.hidden||!toast.hidden)return false
    get('.toast span').textContent=name+'  “'+line+'”'
    toast.hidden=false
    passing=true
    timer=window.setTimeout(()=>tell(''),2850)
    return true
  }
  function visible(value:boolean){
    if(!value&&passing)tell('')
    if(hud.hidden===!value)return
    hud.hidden=!value
    if(value)startTimer()
    else{clearTimeout(timer);timer=undefined}
  }
  function map(){
    get('.mapbar h3').textContent=sea?'Sea chart':course.hidden?'Haven & the coast':'Haven'
    get('button.course span').textContent=sea?'Haven':'Sea chart'
    course.setAttribute('aria-label',sea?'Show Haven map':'Show sea chart')
    get('[data-key="you"] b').textContent=here.turtle?'Turtle':'You'
    get('[data-key="course"]').hidden=!sea||!guidedCourse(here)
    get('[data-key="course"] b').textContent=here.goldAwake?'Course':'After dark'
    zoom.setAttribute('aria-pressed',String(closeup))
    zoom.setAttribute('aria-label',closeup?'Show full map':'Zoom in on selected place')
    get('.zoom span').textContent=closeup?'Full map':'Zoom in'
    sheet!(here,list,selected,closeup,sea)
  }
  function pick(id:string,revealNote=true,showSea=id==='story'&&guidedCourse(here)||id==='wharf'&&!!here.turtle){
    if(showSea!==sea)closeup=false
    sea=showSea
    if(id!=='home'&&id!=='memory')selected=list.find(p=>p.id===id)!
    const {distance,compass,relative,angle,turn,toPier,atShoal}=placeBearing(here,selected)
    get('.label span').textContent=id==='story'?'Current story':id==='home'?'Home address':id==='memory'?'Memory':'Landmark'
    get('.label svg').outerHTML=id==='home'?pen.home:starArt
    get('.note h3').textContent=selected.label
    get('.note p').textContent=selected.note
    const steer=Math.abs(turn)<=1?'Ahead':(turn<0?'Left ':'Right ')+Math.abs(turn)+'°'
    const cue=toPier?'to turtle':sea&&id==='story'?steer:relative
    get('.bearing span').textContent=atShoal?'At the shoal':distance?distance+' m '+compass+' · '+cue:toPier?'At the wharf':'You’re here'
    get('.bearing svg').style.transform='rotate('+(angle+here.yaw)+'rad)'
    get('.bearing svg').style.display=distance&&!atShoal?'':'none'
    for(const row of rows.querySelectorAll('button'))row.setAttribute('aria-pressed',String(row.dataset.stop===id))
    map()
    note.scrollTop=0
    dialog.scrollTop=0
    // A longer note can shorten the place index after the tap. Keep the
    // current landmark in sight without taking focus from the chart.
    if(rows.scrollHeight>rows.clientHeight){
      rows.querySelector('[aria-pressed=true]')?.scrollIntoView({block:'nearest'})
    }
    if(revealNote&&dialog.scrollHeight>dialog.clientHeight){
      // On a phone held sideways the page scrolls. Keep as much of the
      // illustration as possible above the chosen entry.
      const entry=note.getBoundingClientRect(),page=dialog.getBoundingClientRect()
      dialog.scrollTop=Math.max(0,Math.min(entry.bottom-page.bottom+14,entry.top-get('header').getBoundingClientRect().bottom-8))
    }
  }
  function open(){
    if(dialog.open||!read)return
    // Read the world once. The map, album and field notes all describe
    // the same light and glass plate, even when opened in a different order.
    const sky=hour(),record=hooks.recall?.()
    remembered=record&&{...record,light:plateLight(sky.current),nextLight:plateLight(sky.next)}
    const exposed=!!(record?.exposure.day||record?.exposure.night)
    here=chartReading({...read(),exposed,goldAwake:goldAwake(sky.current)})
    list=places(here)
    get('.leaf h4 small').textContent=String(list.length)
    closeup=false
    populated=false
    flip(chartTab,false)
    portraits.populate(hooks.met?.()??[])
    course.hidden=!here.turtle&&!guidedCourse(here)
    sheet??=villageChart(get('canvas'),pick,keys=>{
      for(const k of ['you','momo','bear','place'])get('[data-key="'+k+'"]').hidden=!keys.has(k)
    })
    rows.replaceChildren()
    rows.scrollTop=0
    for(const p of list){
      const row=document.createElement('button')
      row.dataset.stop=p.id
      row.innerHTML=pen[p.id]+'<span></span><small></small>'
      row.querySelector('span')!.textContent=p.id==='story'?'Current story':p.label
      const {distance,compass,atShoal}=placeBearing(here,p)
      row.querySelector('small')!.textContent=distance&&!atShoal?distance+' m '+compass:'Here'
      row.onclick=()=>{
        pick(p.id)
        // A short screen scrolls back to the note. Keep keyboard focus in
        // view when that moves the selected row below the fold.
        const r=row.getBoundingClientRect()
        if(r.bottom>dialog.getBoundingClientRect().bottom)get('.note h3').focus({preventScroll:true})
      }
      rows.append(row)
    }
    hooks.hold(true)
    dialog.showModal()
    pick(here.turtle&&!guidedCourse(here)?'wharf':'story',false)
    pad.start()
  }
  function close(){
    if(!dialog.open)return
    pad.stop()
    dialog.classList.remove('pad')
    dialog.close()
    hooks.hold(false)
  }
  const book=get('button[data-tool="book"]')
  hooks.wildlife?.onChange(unread=>{
    book.toggleAttribute('data-unread',unread)
    wildTab.toggleAttribute('data-unread',unread)
    book.title=unread?'New wildlife sketch (B)':'Field journal (B)'
    book.setAttribute('aria-label',unread?'Open field journal, new wildlife sketch':'Open field journal')
  })
  book.addEventListener('click',open)
  get('.close').onclick=close
  const shutter=get('.shutter')
  shutter.hidden=!hooks.takePhoto
  function expose(){
    if(!hooks.takePhoto)return
    close()
    hooks.takePhoto()
  }
  shutter.onclick=expose
  zoom.onclick=()=>{closeup=!closeup;map()}
  course.onclick=()=>pick(!sea&&guidedCourse(here)?'story':'wharf',true,!sea)
  dialog.addEventListener('cancel',e=>{e.preventDefault();close()})
  dialog.addEventListener('click',e=>{
    if(e.target!==dialog)return
    const r=dialog.getBoundingClientRect()
    if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)close()
  })
  function controls(){
    return [...dialog.querySelectorAll('button')].filter(b=>b.tabIndex>=0&&!b.closest('[hidden]')&&!b.disabled)
  }
  function navigate(key:string){
    const active=root.activeElement as HTMLElement|null
    const up=key==='ArrowUp',down=key==='ArrowDown'
    const back=key==='ArrowLeft'||up
    const tab=!keeps.hidden?memTab:!wildlife.hidden?wildTab:people.hidden?chartTab:peopleTab
    if(active===get('h2')||active===tab){
      if(down){
        const target=!keeps.hidden?album?.selected():!wildlife.hidden?sketches?.selected()??get('#wildlife aside button'):
          people.hidden?(course.hidden?zoom:course):portraits.selected()
        ;(target??tab).focus()
      }else if(up)get('.close').focus()
      else if(tabs.length>1)flip(tabs[key==='Home'?0:key==='End'?tabs.length-1:
        (tabs.indexOf(tab)+(back?-1:1)+tabs.length)%tabs.length])
      else zoom.focus()
      return
    }
    if(active===get('.close')){
      if(tabs.length>1)tab.focus()
      else zoom.focus()
      return
    }
    if(!keeps.hidden&&album){album.move(key,memTab);return}
    if(!wildlife.hidden&&sketches){
      if(active===sketches.selected()){sketches.move(key,tab);return}
      if(up){(sketches.selected()??tab).focus();return}
    }
    if(!people.hidden){
      const current=portraits.selected()
      if(active===current&&current){portraits.move(key,peopleTab);return}
      if(key==='ArrowRight'&&current){current.focus();return}
    }
    const list=controls()
    const i=list.indexOf(active as HTMLButtonElement)
    const at=key==='Home'?0:key==='End'?list.length-1:(i+(back?-1:1)+list.length)%list.length
    list[at]?.focus()
  }
  const pad=journalPad(key=>{
    dialog.classList.add('pad')
    if(key==='Escape')close()
    else if(key==='Map'||key==='People'){
      const current=tabs.findIndex(tab=>tab.tabIndex===0)
      flip(tabs[(current+(key==='Map'?-1:1)+tabs.length)%tabs.length])
    }
    else if(key==='Enter'){
      if(root.activeElement instanceof HTMLButtonElement)root.activeElement.click()
      else navigate('ArrowDown')
    }else navigate(key)
  })
  dialog.addEventListener('pointerdown',()=>dialog.classList.remove('pad'))
  dialog.addEventListener('keydown',e=>{
    e.stopPropagation()
    if(e.ctrlKey||e.altKey||e.metaKey)return
    if(e.code==='KeyC'&&hooks.takePhoto){
      e.preventDefault();if(!e.repeat)expose()
    }else if(e.key==='Escape'||e.code==='KeyB'){
      e.preventDefault()
      if(!e.repeat)close()
    }else if(e.key==='Tab'){
      const visible=controls()
      const first=visible[0],last=visible[visible.length-1]
      if(root.activeElement===get('h2')||root.activeElement===(e.shiftKey?first:last)){
        e.preventDefault();(e.shiftKey?last:first).focus()
      }
    }else if(e.key.startsWith('Arrow')||e.key==='Home'||e.key==='End'){
      e.preventDefault();navigate(e.key)
    }else if(e.repeat&&(e.key==='Enter'||e.code==='Space'))e.preventDefault()
  })
  for(const type of ['click','pointerdown','pointerup','pointermove','pointercancel','mousedown','mouseup','mousemove',
    'touchstart','touchmove','touchend','touchcancel','wheel','keyup']){
    for(const layer of [dialog,book])layer.addEventListener(type,e=>e.stopPropagation(),{passive:true})
  }
  return {open,close,tell,visible,remark,observe(fn:()=>JournalReading){read=fn},get isOpen(){return dialog.open}}
}
