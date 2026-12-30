import {lineArt,starArt} from './field-guide-art.ts'
import {landPlates} from './land-plates.ts'
import {oceanPlates} from './ocean-plates.ts'
import type {Species,WildlifeLog} from './sightings.ts'
import type {Mark} from './village-chart.ts'

const artwork={...landPlates,...oceanPlates}
const notes:Record<Species,[string,string,string]>={
  momo:['Momo','Shell Beach','The first thing I saw was a roof. Then the whole house blinked. Momo turns around before she kneels, so the back steps face the road.'],
  reedling:['Reedling','The rain nursery','The pouch under its chin swells before it waters a flower. The smaller bird is learning the route, one long step at a time.'],
  bear:['Latchback','Sunfold fields','The grain runs all the way from his paws to the little door on his belly. Even the hinges look as if they grew there.'],
  wolf:['Moon wolf','Moon Cape','The light gathers in the ruff first. When the wolf lifts its head to call, the colour runs all the way up into the sky.'],
  turtle:['Tide turtle','Haven wharf','The rim of her shell curls into the bow of a fishing boat. She turns to watch the pier when someone steps close.'],
  pilot:['Feather pilot','Coastal waters','A wheel turns where I expected a tail. The feathers lie flat for a dive, then catch the light again as the pilot breaks the surface.'],
  lantern:['Glasswing','Open water','They hover in loose circles just above the waves. As our bow drew near, a whole circle lifted and let us pass underneath.'],
  carp:['Festival carp','Deep water','A splash, a flash of brocade, then another splash a boat length away. The fins unfold like paper fans in the air.'],
  king:['Carp King','Deep water','For a moment I thought another island was coming up. Then I saw the whiskers. Even after the giant vanished, the water glittered.']
}

// Field leads point to habitat. The rare visitor has no vacant slot,
// tally or hint to give it away before the player witnesses a leap.
const leads:[Species,Mark,string,string][]=[
  ['momo','momo','Shell Beach','Look for a house with footprints in the sand.'],
  ['reedling','wharf','Wharf path','On the way to the pier, stop beside the flowers and watch who waters them.'],
  ['turtle','wharf','Haven wharf','Walk to the end of the pier. Look down over the right side.'],
  ['pilot','wharf','Coastal waters','When the boat is moving, look out to either side of the bow.'],
  ['lantern','wharf','Open water','Watch the blue sparks over the waves. Look for the wings behind each one.'],
  ['bear','fields','Sunfold fields','By the drying shelter, look for a tree that has learned to walk.'],
  ['wolf','cape','Moon Cape','Take the path beside the Supper Bell. Look past the brass camera for a flash of silver in the grass.']
]
export function fieldLead(found:readonly {id:Species}[],atSea:boolean,exposed=false){
  const lead=leads.find(([id])=>(!atSea||id==='pilot'||id==='lantern')&&!found.some(e=>e.id===id))
  if(!lead)return
  const [id,mark,label,text]=lead
  const hint=id==='wolf'&&!exposed?
    'Take the path beside the Supper Bell. Try the brass camera, then look up from the glass.':text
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
      <div class="sightings" role="group" aria-label="Choose a sketch"></div>
      <aside><h4>Where to look</h4><p></p><button>${map}<span></span></button></aside>
    </div>`
  const get=(s:string)=>page.querySelector<HTMLElement>(s)!
  const entries=get('.sightings'),guide=get('aside')
  const selected=()=>entries.querySelector<HTMLButtonElement>('[aria-pressed=true]')
  function show(id?:Species){
    const all=log.entries(),i=all.findIndex(e=>e.id===id)
    const [name,place,text]=id?notes[id]:['First tracks','Shell Beach','Pause near a creature and look at it for a moment. On the water, watch for movement above the waves. I’ll sketch what I see here.']
    get('.folio span').textContent=place
    get('.folio small').textContent=id?'Study '+String(i+1).padStart(2,'0'):'Field notes'
    get('.drawing').innerHTML=`<svg aria-hidden="true" viewBox="0 0 320 180">${id?artwork[id]:beach}</svg>`
    get('.caption h3').textContent=name
    get('.hour').innerHTML=!id?'':all[i].night?moon+'First seen at night':sun+'First seen by day'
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
