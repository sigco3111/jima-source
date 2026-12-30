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
    name:'Spindle moth',short:'Moth',habitat:'Haven · Fibre croft',
    mark:'Silk combs',
    alt:'A golden moth with crescent wings, feathery antennae and a long thread trailing from its spindle.',
    detail:'Two curved feet cradle the silk. They let go together as the bundle settles into the basket.',
    observation:'Stand in front of the loom to spin cradle fibre. At the chime, bundle the silk.',
    icon:'M12 8Q5 2 2 5Q0 10 7 12Q1 17 5 20Q9 20 12 14Q15 20 19 20Q23 17 17 12Q24 10 22 5Q19 2 12 8ZM12 8V16M9 2L12 7L15 2M6 8L9 10M18 8L15 10',
    picture:()=>spindlePlate
  },
  kiln:{
    name:'Cinderback',short:'Kiln',habitat:'Luma · Kiln court',
    mark:'Basalt shell',
    detail:'A little garden grows between the plates. Even when the hearth is bright, the white flowers stay open.',
    alt:'White flowers grow beside a glowing oven beneath a domed basalt shell.',
    observation:'Pack a sunplum, sea glass and a reed braid in your pouch. Fire the prism lens at the front tray.',
    icon:'M3 19V13A9 9 0 0 1 21 13V19ZM7 19V14A5 5 0 0 1 17 14V19M10 18Q9 16 12 13Q15 15 14 18M9 4V2H15V4',
    picture:()=>companion('kiln')
  },
  bear:{
    name:'Latchback',short:'Bear',habitat:'Haven road',
    mark:'Living chest',
    alt:'A wood-grained bear carries a curved chest with a golden latch and leafy hinges.',
    detail:'The bell swings with each step. A small chest nestles between the shoulders.',
    observation:'Latchback can press two salt reeds into a braid. The reeds can be in your pouch or the chest.',
    icon:'M5 9A7 7 0 0 1 19 9Q24 18 16 20Q12 22 8 20Q0 18 5 9ZM5 9C-1 7 4 -1 8 4M19 9C25 7 20 -1 16 4M8 11V12M16 11V12M10 15H14L12 17Z',
    picture:()=>companion('chest')
  },
  momo:{
    name:'Momo',short:'Momo',habitat:'Shell Beach',
    mark:'Home crab',
    alt:'A smiling crab with leaf-tipped feelers carries a cabin with a green roof and a red pennant.',
    detail:'The same warm grain runs through the cheeks and the cabin boards. Little bells hang from the eaves.',
    observation:'Greet Momo face to face. Walk around to the far side of the shell to find the cabin steps.',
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
      <div class="species" role="group" aria-label="Choose a creature">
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
