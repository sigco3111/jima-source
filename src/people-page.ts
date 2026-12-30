import {lineArt,starArt} from './field-guide-art.ts'
import {homePin,peopleNotes} from './people-notes.ts'
import type {Place} from './village-chart.ts'
import portraits from '../assets/haven-faces.webp'

const pin=lineArt('M12 22Q4 14 4 9A8 8 0 1 1 20 9Q20 14 12 22ZM15 9A3 3 0 1 1 9 9A3 3 0 1 1 15 9Z')
const link=lineArt('M5 12H19L13 6M19 12L13 18')

// A glimpse of the harbour before the first portrait. No silhouettes of
// undiscovered residents, empty slots or hints about the size of the cast.
const harbour=`<svg viewBox="0 0 340 150" aria-hidden="true" fill="none" stroke-linecap="round" stroke-linejoin="round">
  <circle cx="208" cy="59" r="48" fill="#f7bd5a"/>
  <path fill="#fff9dc" d="M179 40q4-7 12-5q10-13 23 0q16-2 18 5ZM224 54q4-11 20-9q14-22 32 1q13-1 19 8Z"/>
  <path fill="#649d8e" d="M22 109q6-9 19-8q12-24 31-15q21-35 46 0l54 10q36-32 71-7q23-23 46 6q16-2 27 14Z"/>
  <path stroke="#30585c" stroke-width="1.8" d="M234 23q9 1 12 7q4-8 13-10M267 32q4 0 8 5q3-5 9-5M66 45q7-1 11 5q1-5 9-8"/>
  <g stroke="#573832" stroke-width="2">
    <path fill="#ffe2ac" d="M110 105V34l27-20l26 20v71Z"/>
    <path fill="#bc5035" d="M96 39Q120 32 137 9q14 23 40 30l-7 3h-67Z"/>
    <path stroke="#f4ba55" d="M108 37q17-7 29-22q13 16 28 21"/>
    <path fill="#226169" d="M118 49h37v13h-37Z"/>
    <path stroke="#ffd88a" d="M127 50v12m9-12v12m10-12v12"/>
    <path fill="#ffd991" d="M85 108V78h105v30h-34q0-18-18-18t-18 18Z"/>
    <path fill="#1d6364" d="M73 82q18-6 24-15h81q5 9 24 15q-50 7-129 0Z"/>
    <path stroke="#ffbb60" d="M88 80q51 5 101-1"/>
    <path d="M94 85v22m15-21v21m57-21v21m14-22v22M86 95h24m56 0h24"/>
    <path d="M178 66q30 16 82 2v43m-46-2V77" stroke-width="1.6"/>
    <g fill="#db5d37"><path d="M199 74l3 11l7-10ZM234 74l6 11l5-12Z"/></g>
    <path fill="#ffde87" d="M220 76l6 10l4-11Z"/>
    <path fill="#d8803c" d="M202 102h79l-11 10h-54Z"/>
  </g>
  <path stroke="#428683" stroke-width="3" d="M17 110h185m78 0h38M52 117h72m15 0h37m22 1h80M88 125h87m9 0h43m-98 8h64m22 0h31m-90 7h19"/>
  <path stroke="#df9b47" stroke-width="3" d="M183 113h27m-30 5h12m6 7h13m-36 7h12"/>
</svg>`

export function peoplePage(page:HTMLElement,onMap:(place:Place)=>void){
  page.innerHTML=`
    <div class="empty-book" hidden>${harbour}<h3>People I’ve met</h3>
      <p>When someone tells me their name, I’ll sketch their face here and mark the way to their door.</p>
    </div>
    <article class="person">
      <div class="byline"><span>People I’ve met</span>${starArt}<small></small></div>
      <div class="profile" aria-live="polite" aria-atomic="true">
        <div class="print"><div class="portrait" role="img"></div></div>
        <div class="who"><h3></h3><div class="trade"></div></div>
        <p class="sketch"></p>
      </div>
      <div class="address">
        <h4>At home</h4>
        <p class="home"></p>
        <div class="kin" hidden><span>Lives with</span><div></div></div>
        <button class="locate">${pin}<span></span>${link}</button>
      </div>
    </article>
    <aside class="roll">
      <h4 id="roll-title">Names<small></small></h4>
      <div class="names" role="group" aria-labelledby="roll-title"></div>
    </aside>`
  const get=<T extends HTMLElement=HTMLElement>(selector:string)=>page.querySelector<T>(selector)!
  const article=get('.person'),aside=get('.roll'),blank=get('.empty-book')
  const rows=get('.names'),image=get('.portrait'),kin=get('.kin'),links=get('.kin div')
  let cards:ReturnType<typeof peopleNotes>=[]
  const controls=new Map<number,HTMLButtonElement>()
  const selected=()=>rows.querySelector<HTMLButtonElement>('[aria-pressed=true]')
  function show(id:number,focus=false){
    const card=cards.find(c=>c.id===id)
    if(!card)return
    get('.byline small').textContent='No. '+String(cards.indexOf(card)+1).padStart(2,'0')
    image.setAttribute('aria-label','Portrait of '+card.name)
    if(!image.style.backgroundImage)image.style.backgroundImage='url("'+portraits+'")'
    image.style.backgroundPosition=(id%8)*100/7+'% '+Math.floor(id/8)*25+'%'
    get('.who h3').textContent=card.name
    get('.trade').textContent=card.job
    get('.sketch').textContent=card.note
    get('.home').textContent=card.home
    for(const [i,button] of controls){
      button.setAttribute('aria-pressed',String(i===id))
      button.tabIndex=i===id?0:-1
    }
    links.replaceChildren()
    kin.hidden=card.housemates.length===0
    for(const member of card.housemates){
      const button=document.createElement('button')
      button.textContent=cards.find(c=>c.id===member)!.name
      button.onclick=()=>show(member,true)
      links.append(button)
    }
    const home=homePin(id)
    get('.locate span').textContent='Map · '+home.label
    get('.locate').onclick=()=>onMap(home)
    const row=controls.get(id)!
    if(focus)row.focus({preventScroll:true})
    if(row.offsetTop<rows.scrollTop||row.offsetTop+row.offsetHeight>rows.scrollTop+rows.clientHeight)
      rows.scrollTop=row.offsetTop-(rows.clientHeight-row.offsetHeight)/2
    article.scrollTop=0
  }
  function populate(ids:readonly number[]){
    cards=peopleNotes(ids)
    controls.clear()
    rows.replaceChildren()
    blank.hidden=!!cards.length
    article.hidden=aside.hidden=!cards.length
    if(!cards.length){
      // A new save must not inherit the previous traveller's discoveries.
      links.replaceChildren()
      image.removeAttribute('style')
      image.removeAttribute('aria-label')
      get('.locate').onclick=null
      for(const k of ['.byline small','#roll-title small','.who h3','.trade','.sketch','.home','.locate span'])get(k).textContent=''
      return
    }
    get('#roll-title small').textContent=String(cards.length)
    for(let i=cards.length-1;i>=0;i--){
      const {id,name,job}=cards[i]
      const button=document.createElement('button')
      button.dataset.person=String(id)
      button.innerHTML='<span></span><small></small>'+starArt
      button.querySelector('span')!.textContent=name
      button.querySelector('small')!.textContent=job
      button.onclick=()=>show(id)
      controls.set(id,button)
      rows.append(button)
    }
    rows.scrollTop=0
    show(cards[cards.length-1].id)
  }
  function move(key:string,tab:HTMLElement){
    const row=selected()
    if(!row)return
    const order=[...controls.keys()],i=order.indexOf(Number(row.dataset.person))
    const cols=order.length>1&&controls.get(order[1])!.offsetLeft!==controls.get(order[0])!.offsetLeft?2:1
    if(key==='ArrowUp'&&i<cols){tab.focus();return}
    if(key==='ArrowLeft'&&i%cols===0){get('.locate').focus();return}
    const step=key==='ArrowUp'?-cols:key==='ArrowDown'?cols:key==='ArrowLeft'?-1:1
    const next=key==='Home'?0:key==='End'?order.length-1:Math.max(0,Math.min(order.length-1,i+step))
    show(order[next],true)
  }
  return {populate,move,selected}
}
