import {lineArt,starArt} from './field-guide-art.ts'
import {landPlates} from './land-plates.ts'
import {oceanPlates} from './ocean-plates.ts'
import type {Species,WildlifeLog} from './sightings.ts'
import type {Mark} from './village-chart.ts'

const artwork={...landPlates,...oceanPlates}
const notes:Record<Species,[string,string,string]>={
  momo:['Momo','조개 해변','처음 본 건 지붕이었어. 그러고 집 전체가 깜빡였지. 모모는 무릎 굽히기 전에 몸을 돌려서 뒷계단이 길을 향해.'],
  reedling:['Reedling','비 보육원','턱 아래 주머니가 꽃에 물을 주기 전에 부풀어. 작은 새는 긴 걸음 하나씩으로 길을 배우는 중이야.'],
  bear:['Latchback','해살골 밭','나뭇결이 앞발에서 배의 작은 문까지 이어져. 경첩까지 거기서 자란 것처럼 보여.'],
  wolf:['달 늑대','달곶','빛은 목둘레깃에 먼저 모인다. 늑대가 머리를 들어 부르면 그 빛깔이 하늘까지 올라간다.'],
  turtle:['조수 거북이','헤이븐 부두','등껍질 테두리가 고깃배 뱃머리처럼 말려 있다. 누가 가까이 가면 부두를 보려고 몸을 돌린다.'],
  pilot:['깃 키잡이','연안 물','꼬리가 있을 자리에서 바퀴가 돈다. 깃은 잠수를 위해 납작해졌다가, 키잡이가 물 위로 나오면 다시 빛을 받는다.'],
  lantern:['Glasswing','먼 바다','파도 바로 위에서 느슨한 원을 그리며 떠 있다. 우리 뱃머리가 가까워지자 원 전체가 떠올라 우리를 지나가게 했다.'],
  carp:['축제 잉어','깊은 물','물이 튀고 비단이 번쩍이더니, 배 하나 거리에서 또 한 번 튄다. 지느러미가 공중에서 종이 부채처럼 펴진다.'],
  king:['잉어 왕','깊은 물','잠깐은 또 다른 섬이 올라오는 줄 알았다. 그다음 수염을 봤지. 거인이 사라진 뒤에도 물이 반짝였다.']
}

// Field leads point to habitat. The rare visitor has no vacant slot,
// tally or hint to give it away before the player witnesses a leap.
const leads:[Species,Mark,string,string][]=[
  ['momo','momo','조개 해변','모래에 발자국이 있는 집을 찾아라.'],
  ['reedling','wharf','부두 길','부두로 가는 길에 꽃 옆에 서서 누가 물을 주는지 봐.'],
  ['turtle','wharf','헤이븐 부두','부두 끝까지 걸어가. 오른쪽 아래를 내려다봐.'],
  ['pilot','wharf','연안 물','배가 움직일 때 뱃머리 양옆을 봐.'],
  ['lantern','wharf','먼 바다','파도 위 파란 불꽃을 봐. 불꽃마다 뒤에 있는 날개를 찾아봐.'],
  ['bear','fields','해살골 밭','말리는 창고 옆에서 걸을 줄 아는 나무를 찾아라.'],
  ['wolf','cape','달곶','저녁 종 옆 길로 가. 놋쇠 사진기 너머 풀숲의 은빛 번쩍임을 찾아봐.']
]
export function fieldLead(found:readonly {id:Species}[],atSea:boolean,exposed=false){
  const lead=leads.find(([id])=>(!atSea||id==='pilot'||id==='lantern')&&!found.some(e=>e.id===id))
  if(!lead)return
  const [id,mark,label,text]=lead
  const hint=id==='wolf'&&!exposed?
    '저녁 종 옆 길로 가. 놋쇠 사진기를 써 보고, 유리에서 올려다봐.':text
  return {mark,label,hint}
}
const quill=lineArt('M3 21L14 10M6 18C5 10 11 3 21 3Q21 8 17 12L13 12L15 14Q12 17 6 18Z')
const map=lineArt('M3 5L9 3L15 5L21 3V19L15 21L9 19L3 21ZM9 3V19M15 5V21')
const moon=lineArt('M19 16A9 9 0 1 1 9 3A9 9 0 0 0 19 16Z')
const sun=lineArt('M17 12A5 5 0 1 1 7 12A5 5 0 0 1 17 12ZM12 2V4M12 20V22M2 12H4M20 12H22M5 5L6 6M18 18L19 19M5 19L6 18M18 6L19 5')

// The first loose page is the strand. Only a real encounter replaces it.
const beach=`<g fill="none" stroke-linecap="round">
  <circle cx="196" cy="70" r="34" fill="#efaf4d" opacity=".68"/>
  <path d="M26 106Q51 93 62 77T78 70Q85 73 97 34Q108 0 113 61T124 84Q134 51 145 88Q148 105 164 104M242 107Q251 88 267 92L293 107" fill="#71958b" stroke="#416b67" stroke-width="1.3"/>
  <path d="M50 97L78 74L56 98M81 95L104 37L96 91M127 90L134 76L133 90" fill="#b1c695"/>
  <path d="M24 105H299M45 113H157M168 112H215M204 120H269M57 120H132M107 127H176M76 134H112M189 137H228M140 145H182" stroke="#4c9890" stroke-width="2.8"/>
  <path d="M164 47q7 -2 12 4q3 -7 10 -8M208 26q5 -2 10 3q3 -5 9 -5M211 51q4 -1 8 3q2 -4 8 -6" stroke="#354f4f" stroke-width="1.8"/>
</g>`

export function wildlifePage(page:HTMLElement,log:WildlifeLog,locate:(mark:Mark)=>void){
  page.innerHTML=`
    <article class="study" aria-live="polite" aria-atomic="true">
      <div class="folio"><span></span>${starArt}<small></small></div>
      <div class="drawing"></div>
      <div class="caption"><h3></h3><div class="hour"></div></div>
      <p></p>
    </article>
    <div class="register">
      <h4>${quill}Sightings</h4>
      <div class="sightings" role="group" aria-label="스케치 고르기"></div>
      <aside><h4>어디를 볼까</h4><p></p><button>${map}<span></span></button></aside>
    </div>`
  const get=(s:string)=>page.querySelector<HTMLElement>(s)!
  const entries=get('.sightings'),guide=get('aside')
  const selected=()=>entries.querySelector<HTMLButtonElement>('[aria-pressed=true]')
  function show(id?:Species){
    const all=log.entries(),i=all.findIndex(e=>e.id===id)
    const [name,place,text]=id?notes[id]:['첫 발자국','조개 해변','생물 가까이에서 잠깐 멈춰 바라봐. 물 위에서는 파도 위의 움직임을 살펴. 본 것을 여기에 그려 둘게.']
    get('.folio span').textContent=place
    get('.folio small').textContent=id?'Study '+String(i+1).padStart(2,'0'):'현장 기록'
    get('.drawing').innerHTML=`<svg aria-hidden="true" viewBox="0 0 320 180">${id?artwork[id]:beach}</svg>`
    get('.caption h3').textContent=name
    get('.hour').innerHTML=!id?'':all[i].night?moon+'밤에 처음 봄':sun+'낮에 처음 봄'
    get('.study p').textContent=text
    get('.study').scrollTop=0
    if(id)log.read(id)
    for(const row of entries.querySelectorAll('button')){
      const on=row.dataset.species===id
      row.setAttribute('aria-pressed',String(on))
      row.tabIndex=on?0:-1
      if(on)row.removeAttribute('data-unread')
    }
  }
  function populate(atSea:boolean,exposed=false){
    const all=log.entries()
    entries.replaceChildren()
    for(const e of [...all].reverse()){
      const row=document.createElement('button')
      row.dataset.species=e.id
      if(e.unread)row.dataset.unread=''
      row.innerHTML=`<span>${notes[e.id][0]}</span>${e.night?moon:sun}`
      row.onclick=()=>{
        show(e.id)
        // Touch, Enter and the controller's confirm button all return
        // to the drawing. Browsing with arrows keeps the list in view.
        page.closest('dialog')?.scrollTo(0,0)
      }
      entries.append(row)
    }
    if(!all.length)entries.textContent='No sketches yet'
    const lead=fieldLead(all,atSea,exposed)
    guide.hidden=!lead
    if(lead){
      const {mark,label,hint}=lead
      get('aside p').textContent=hint
      get('aside button span').textContent='Map · '+label
      get('aside button').hidden=atSea
      get('aside button').onclick=()=>locate(mark)
    }
    show((all.findLast(e=>e.unread)??all.at(-1))?.id)
    entries.scrollTop=0
    selected()?.scrollIntoView({block:'nearest'})
  }
  function move(key:string,tab:HTMLElement){
    const list=[...entries.querySelectorAll('button')],current=selected()
    if(!current)return
    const i=list.indexOf(current),last=list.length-1
    const cols=list.length>1&&list[1].offsetLeft!==list[0].offsetLeft?2:1
    let index=i
    if(key==='ArrowUp'){
      if(i<cols){tab.focus();return}
      index=i-cols
    }else if(key==='ArrowDown'){
      if(Math.floor(i/cols)===Math.floor(last/cols)){
        const mapButton=get('aside button')
        if(!guide.hidden&&!mapButton.hidden){mapButton.focus();return}
        index=i%cols
      }else index=Math.min(last,i+cols)
    }else if(key==='Home')index=0
    else if(key==='End')index=last
    else index=(i+(key==='ArrowLeft'?-1:1)+list.length)%list.length
    const next=list[index]
    show(next.dataset.species as Species)
    next.focus()
  }
  return {populate,selected,move}
}
