import {spindlePlate} from './living-index-moth.ts'
import {momoPlate} from './living-index-momo.ts'
import {companion} from './satchel-creatures.ts'
import {journalStyle} from './living-index-style.ts'

type Species='moth'|'kiln'|'bear'|'momo'
type Entry={
  name:string,short:string,habitat:string,mark:string,detail:string,observation:string
  icon:string,alt:string,picture:()=>string
}

// The character of the animal and the practical note remain separate.
// At pocket size only the latter is set beside the illustration.
export const fieldNotes:Record<Species,Entry>={
  moth:{
    name:'방추나방',short:'Moth',habitat:'헤이븐 · 섬유 마당',
    mark:'비단 빗',
    alt:'초승달 날개에 깃털 같은 더듬이, 물레에서 긴 실이 늘어진 금빛 나방.',
    detail:'굽은 발 두 개가 비단을 받치고 있다. 뭉치가 바구니에 자리 잡으면 함께 놓아준다.',
    observation:'베틀 앞에 서서 요람 섬유를 잣는다. 종이 울리면 비단을 뭉친다.',
    icon:'M12 8Q5 2 2 5Q0 10 7 12Q1 17 5 20Q9 20 12 14Q15 20 19 20Q23 17 17 12Q24 10 22 5Q19 2 12 8ZM12 8V16M9 2L12 7L15 2M6 8L9 10M18 8L15 10',
    picture:()=>spindlePlate
  },
  kiln:{
    name:'Cinderback',short:'Kiln',habitat:'루마 · 가마 마당',
    mark:'현무암 껍질',
    detail:'판 사이에 작은 정원이 자란다. 화덕이 밝아도 흰 꽃은 계속 피어 있다.',
    alt:'둥근 현무암 껍질 아래 빛나는 화덕 옆에서 흰 꽃이 자란다.',
    observation:'주머니에 해살자두, 바다 유리, 갈대 땋기를 넣어라. 앞쪽 쟁반에 프리즘 렌즈를 쏴라.',
    icon:'M3 19V13A9 9 0 0 1 21 13V19ZM7 19V14A5 5 0 0 1 17 14V19M10 18Q9 16 12 13Q15 15 14 18M9 4V2H15V4',
    picture:()=>companion('kiln')
  },
  bear:{
    name:'Latchback',short:'Bear',habitat:'헤이븐 길',
    mark:'살아 있는 궤',
    alt:'나뭇결 무늬 곰이 금빛 걸쇠와 잎사귀 경첩이 달린 굽은 궤를 지고 있다.',
    detail:'걸음마다 종이 흔들린다. 어깨 사이에 작은 궤가 자리 잡고 있다.',
    observation:'래치백은 소금 갈대 두 개를 땋아 누를 수 있다. 갈대는 주머니에 있어도 궤 안에 있어도 된다.',
    icon:'M5 9A7 7 0 0 1 19 9Q24 18 16 20Q12 22 8 20Q0 18 5 9ZM5 9C-1 7 4 -1 8 4M19 9C25 7 20 -1 16 4M8 11V12M16 11V12M10 15H14L12 17Z',
    picture:()=>companion('chest')
  },
  momo:{
    name:'Momo',short:'Momo',habitat:'조개 해변',
    mark:'집게',
    alt:'잎 끝이 달린 더듬이를 가진 웃는 게가 초록 지붕과 붉은 깃발이 달린 선실을 지고 있다.',
    detail:'뺨과 선실 널빤지에 같은 따뜻한 나뭇결이 흐른다. 처마에 작은 종들이 매달려 있다.',
    observation:'모모와 마주 보고 인사해. 등껍질 반대쪽으로 돌아가면 선실 계단이 있어.',
    icon:'M5 13V7L12 2L19 7V13M9 11V7H15V11M5 13Q12 9 19 13M5 13Q2 12 2 17M19 13Q22 12 22 17M5 14Q3 21 12 21Q21 21 19 14M9 15V16M15 15V16',
    picture:()=>momoPlate
  }
}
const names=Object.keys(fieldNotes) as Species[]
const icon=(path:string)=>`<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="${path}"/></svg>`

export function livingIndex(){
  const element=document.createElement('div')
  const root=element.attachShadow({mode:'open'})
  root.innerHTML=`<style>${journalStyle}</style>
    <div class="page">
      <div class="species" role="group" aria-label="생물 고르기">
        ${names.map(id=>{
          const entry=fieldNotes[id]
          const label=entry.name.toLowerCase().includes(entry.short.toLowerCase())?entry.name:entry.short+' · '+entry.name
          return `<button type="button" aria-label="${label}">${icon(entry.icon)}<span>${entry.short}</span></button>`
        }).join('')}
      </div>
      <article aria-live="polite" aria-atomic="true"></article>
    </div>`
  const article=root.querySelector('article')!
  const buttons=Array.from(root.querySelectorAll('button'))
  let current:Species='moth'
  function show(id:Species){
    const i=names.indexOf(id)
    if(i<0||current===id&&article.childElementCount)return
    current=id
    for(const [k,b] of buttons.entries())b.setAttribute('aria-pressed',String(k===i))
    const a=fieldNotes[id]
    article.innerHTML=`<figure>
      <span class="plate" aria-hidden="true">Plate ${['I','II','III','IV'][i]}</span>
      <div class="subject" role="img" aria-label="${a.alt}">${a.picture()}</div>
    </figure>
    <section>
      <div class="mark" aria-hidden="true">${a.mark}</div>
      <h3>${a.name}</h3>
      <div class="habitat">${icon('M12 22Q4 13 4 9A8 8 0 1 1 20 9Q20 13 12 22ZM9 9A3 3 0 1 0 15 9A3 3 0 1 0 9 9')}${a.habitat}</div>
      <p class="detail">${a.detail}</p>
      <p class="observation">${a.observation}</p>
    </section>`
  }
  buttons.forEach((b,i)=>{
    b.addEventListener('click',()=>show(names[i]))
    b.addEventListener('keydown',event=>{
      if(event.key!=='ArrowLeft'&&event.key!=='ArrowRight')return
      event.preventDefault()
      event.stopPropagation()
      const n=(i+(event.key==='ArrowLeft'?-1:1)+names.length)%names.length
      buttons[n].focus()
      show(names[n])
    })
  })
  show('moth')
  return {element,show,get current(){return current}}
}
