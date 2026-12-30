import {lineArt,starArt} from './field-guide-art.ts'
import {chartArt,jacketArt} from './shore-memories.ts'
import {bellsArt,sailArt} from './haven-memories.ts'
import {keyArt,leafArt} from './tide-memories.ts'
import {printsArt,dayArt,nightArt,lanternArt} from './light-memories.ts'
import {memories,type Memory,type Recollection} from './memory-leaves.ts'
import {EXPANSE} from './map.ts'
import {atShrine} from './plaza.ts'
import {keepsake} from './village-story.ts'
import {exposureVisitor} from './moon-site.ts'
import {watchPull} from './watch-glass.ts'
import type {Mark,Place} from './village-chart.ts'

const pin=lineArt('M12 22Q4 14 4 9A8 8 0 1 1 20 9Q20 14 12 22M15 9A3 3 0 1 0 9 9A3 3 0 1 0 15 9')
const arrows=lineArt('M4 12H19M13 6L19 12L13 18')
const index=(n:number)=>String(n).padStart(2,'0')

// A page can revisit the instrument without replacing today's objective.
// Use live landmarks for Momo and Latchback. At fixed instruments mark
// the visitor's side, so “You’re here” puts the controls within reach.
export function memoryLocation({id,site}:Memory,state:Recollection):Mark|Place{
  const mark=({x,z}:{x:number,z:number},note:string):Place=>({id:'memory',x,z,label:site,note})
  switch(id){
    case 'jacket':return 'beach'
    case 'chart':return 'momo'
    case 'key':return 'wharf'
    case 'leaf':return 'bear'
    case 'bells':{
      const [x,z]=atShrine(0,-2.02)
      return mark({x:EXPANSE+x,z},'Cross the stone bridge into Haven. Turn left into the bell court beside the market.')
    }
    case 'sail':return mark({x:keepsake.x,z:watchPull.z},
      'Take the uphill lane west of the falls. Face the little boat from the path and look up at the sail.')
    case 'prints':return mark(exposureVisitor,
      'Follow the path beside the Supper Bell to Moon Cape. Stand behind the brass camera, facing the wolf.')
    case 'lantern':return mark(watchPull,state.storm?
      'From the little boat, take the lane downhill. Follow the road to Shell Beach, then head west to the pool among the lilies.':
      'Face the lantern on the little boat. Look below the glass and pull the brass ring when you’re ready to call the storm.')
  }
}

export function memoryPage(page:HTMLElement,locate:(to:Mark|Place)=>void){
  page.innerHTML=`
    <article class="spread" aria-live="polite" aria-atomic="true">
      <div class="watercolour"></div>
      <div class="memo">
        <div class="byplace">${starArt}<span></span></div>
        <h3></h3><p></p><em></em>
        <button>${pin}<span></span>${arrows}</button>
      </div>
    </article>
    <div class="contact" role="group" aria-label="Choose a memory"></div>`
  const strip=page.querySelector<HTMLElement>('.contact')!
  const spread=page.querySelector('article')!,picture=page.querySelector('.watercolour')!
  const title=page.querySelector('h3')!,text=page.querySelector('p')!,detail=page.querySelector('em')!
  const label=page.querySelector('.byplace span')!,link=page.querySelector('button')!
  const buttons:HTMLButtonElement[]=[]
  let current=0
  function select(i:number){
    current=i
    buttons.forEach((item,n)=>{
      item.tabIndex=n===i?0:-1
      item.setAttribute('aria-pressed',String(n===i))
    })
    buttons[i].scrollIntoView({block:'nearest',inline:'nearest'})
    spread.scrollTop=0
  }
  function populate(state:Recollection){
    const pages=memories(state)
    const {day,night}=state.exposure
    const art={jacket:jacketArt,chart:chartArt,bells:bellsArt,key:keyArt,leaf:leafArt,
      sail:sailArt,prints:day&&night?printsArt:day?dayArt:nightArt,lantern:lanternArt}
    strip.replaceChildren()
    buttons.length=0
    strip.hidden=pages.length===1
    for(const [n,memory] of pages.entries()){
      const button=document.createElement('button')
      button.title=memory.title
      button.setAttribute('aria-label',memory.title)
      // Thumbnails share the unmodified artwork via image documents, so
      // each paint gradient stays local even when the full plate is open.
      const thumb=new Image()
      thumb.alt=''
      thumb.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(art[memory.id])
      button.append(thumb)
      button.onclick=()=>{
        title.textContent=memory.title
        picture.innerHTML=art[memory.id]
        text.textContent=memory.text
        detail.textContent=memory.accent
        label.textContent=index(n+1)+'  /  '+memory.site
        link.querySelector('span')!.textContent='Show on map'
        link.onclick=()=>locate(memoryLocation(memory,state))
        select(n)
      }
      strip.appendChild(button)
      buttons.push(button)
    }
    buttons.at(-1)!.click()
  }
  const selected=()=>strip.hidden?link:buttons[current]
  function move(key:string,tab:HTMLElement){
    const focus=page.querySelector(':focus')
    if(key==='ArrowUp'||key==='ArrowDown'){
      if(key==='ArrowUp')(focus===link?tab:link).focus()
      else (focus===link&&!strip.hidden?buttons[current]:tab).focus()
      return
    }
    if(strip.hidden){tab.focus();return}
    const count=buttons.length
    const n=key==='Home'?0:key==='End'?count-1:(current+(key==='ArrowLeft'?-1:1)+count)%count
    buttons[n].click()
    buttons[n].focus({preventScroll:true})
  }
  return {populate,selected,move}
}
