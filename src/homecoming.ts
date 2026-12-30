import {smooth} from './math.ts'
import {rescueLight} from './rescue-light.ts'
import {naoInk} from './nao-ink.ts'
import {naoSignature} from './nao-signature.ts'
import {creditsStyle,filmCredits} from './credits.ts'
import haven from '../assets/haven-print.webp'
import type {Lens} from './lens.ts'

// One clock runs the live cutter, captions, score cue and photograph.
// No wall-clock animation can advance past a paused or hidden game.
const lines=[
  [2.5,5.8,'The rescue crew found me before sunset.'],
  [6.4,10,'On Earth, it was still the day we left.'],
  [10.9,14.1,'They put me down as the only survivor.'],
  [14.8,18.9,'I knew the others had made it. I’d met their families.']
] as const
const recollection=14.45,end=19.65
type NaoMemory={personal:boolean,shared:boolean}
// The visitor can solve the glass without ever telling Nao the name.
function familyNote({personal,shared}:NaoMemory){
  if(shared)return personal?
    'Remember how I knew your life jacket? Yui drew it on the first page of our family book.':
    'I wrote Yui’s name under the red hand on the first page of our family book.'
  return personal?
    'Gran copied your jacket from the first page of our family book. Two blue stitches and all.':
    'There’s a sketch of your orange jacket on the first page of our family book.'
}
const last='I put my copy of this photo on the last page.'

const style=`
  :host{position:fixed;inset:0;z-index:10;pointer-events:none;color:#fffbeb;
    font:clamp(18px,min(2.12vw,3.8vh),42px)/1.3 Georgia,serif;overflow:hidden}
  *{box-sizing:border-box}
  [hidden]{display:none!important}
  aside{position:absolute;inset:0;opacity:0;background:radial-gradient(ellipse at 45% 30%,#0c28366b,#051723e8 87%)}
  section{position:absolute;inset:env(safe-area-inset-top) 0 max(16%,72px);display:grid;place-items:center;
    perspective:175vh;opacity:0;transform-origin:center}
  figure{position:relative;margin:0;width:min(87vw,94vh);aspect-ratio:1.495;container-type:inline-size;
    transform-style:preserve-3d;color:#223e40}
  .side{position:absolute;inset:0;backface-visibility:hidden;border-radius:.45cqw;
    background:linear-gradient(142deg,#fff9e6,#fff2d1 57%,#f1d8ac);
    box-shadow:0 2px 1px #bb8b60,0 .55cqw 1.4cqw #29120555,0 3cqw 7cqw #02192376}
  .front{padding:2.1%;transform:translateZ(.02px)}
  img{display:block;width:100%;aspect-ratio:1.6;box-shadow:0 0 0 1px #8043276e}
  figcaption{font:italic 3.18cqw/1 Georgia,serif;display:flex;gap:2.1cqw;align-items:center;margin:.9cqw .3cqw 0}
  figcaption:after{content:'';height:1px;background:#a376453f;flex:auto}
  figcaption small{order:2;color:#935028;font:600 1.8cqw Georgia,serif;letter-spacing:.25em}
  .back{transform:rotateY(180deg);background:linear-gradient(123deg,#f4e0b8,#fff9e6 44%,#f9e7c3);
    display:grid;grid-template-columns:35% 1fr;align-items:center;padding:3.6%;gap:3%}
  .back:before{content:'';position:absolute;inset:1.7%;border:.15cqw solid #a072405e;outline:.13cqw solid #b079394f;outline-offset:.4cqw}
  .back>svg{width:100%;transform:rotate(-5deg)}
  article{border-left:.13cqw solid #966c4361;padding:1% 3% 0 7%;font:italic 3.58cqw/1.29 Georgia,serif}
  article p{margin:0 0 .58em}
  article svg{width:40%;display:block;margin-left:auto}
  footer,nav{position:absolute;inset:auto 0 0;display:flex;align-items:center;justify-content:center;text-align:center}
  footer{height:27%;padding:2vh 5vw env(safe-area-inset-bottom);text-wrap:balance;
    background:linear-gradient(transparent,rgba(9,24,40,.64) 64%,rgba(7,23,34,.73))}
  footer p{margin:0;text-shadow:0 .05em .18em #0a2036}
  nav{bottom:max(5%,calc(env(safe-area-inset-bottom) + 8px));gap:clamp(6px,1.65vw,32px)}
  button{pointer-events:auto;cursor:pointer;touch-action:manipulation;color:#fff3ce;background:#133e42;
    border:1px solid #efbf7e;border-radius:2em;box-shadow:0 0 0 3px #103134,0 .3em 1em #081c2970;
    padding:.64em 1.18em;min-height:46px;font:600 clamp(16px,min(1.54vw,2.55vh),36px)/1.25 Georgia,serif}
  button:first-child{background:linear-gradient(#fff1ca,#f8c67f);color:#103e3e}
  button:is(:hover,:focus-visible){outline:2px solid #ffe6aa;outline-offset:4px}
  kbd{font:600 .69em/1.2 system-ui;border:1px solid currentColor;border-radius:5px;
    display:inline-block;padding:.19em .44em;margin-right:.63em;vertical-align:.13em}
  @media(pointer:coarse),(max-width:480px){kbd{display:none}}
  @media(max-height:490px){
    footer{height:33%}
    figure{width:min(91vw,99vh)}
    nav{bottom:max(10px,env(safe-area-inset-bottom))}
  }
  @media(max-width:630px){
    button{padding:.55em .75em;font-size:15px}
    nav{gap:12px}
    kbd{display:none}
  }
  @media(max-width:390px){
    nav{gap:9px}
    button{padding:.55em .57em;font-size:13px}
  }
  @media(max-aspect-ratio:4/5){
    section{bottom:10%}
    figure{width:91vw}
    nav{bottom:max(12%,env(safe-area-inset-bottom))}
  }
  @media(max-aspect-ratio:4/5),(max-height:490px),(max-width:480px){
    .back{grid-template-columns:22% 1fr;padding:3%;gap:1%}
    article{font-size:4.5cqw;line-height:1.16;padding-left:5%}
    article svg{width:30%}
  }
`

export function homecoming(lens:Lens,title:()=>void,reprise:()=>void,memory:NaoMemory){
  const shot=rescueLight(lens.small)
  const host=document.createElement('div')
  host.dataset.ending='rescue'
  const ui=host.attachShadow({mode:'open'})
  ui.innerHTML=`<style>${style}${creditsStyle}</style>
    <aside aria-hidden="true"></aside>
    <section aria-label="A photograph from Haven" aria-hidden="true">
      <figure>
        <div class="side front"><img alt="Nao waves beside Isao, Rin and Kei beneath the blossoms at Spring Hall.">
          <figcaption>Spring Hall, Haven <small>JIMA</small></figcaption></div>
        <div class="side back" aria-hidden="true">${naoInk}
          <article><p>${familyNote(memory)}</p><p>${last}</p>${naoSignature}</article>
        </div>
      </figure>
    </section>
    <footer><p aria-live="polite" aria-atomic="true"></p></footer>
    <nav hidden aria-label="Journey’s end">
      <button aria-keyshortcuts="F"><kbd aria-hidden="true">F</kbd><span>Read note</span></button>
      <button aria-keyshortcuts="C"><kbd aria-hidden="true">C</kbd>Credits</button>
      <button aria-keyshortcuts="E"><kbd aria-hidden="true">E</kbd><span>Return to title</span></button>
    </nav>`
  const footer=ui.querySelector('footer')!,text=footer.querySelector('p')!,nav=ui.querySelector('nav')!
  const shade=ui.querySelector('aside')!,frame=ui.querySelector('section')!,card=ui.querySelector('figure')!
  const [front,reverse]=ui.querySelectorAll('.side'),[turn,roll,leave]=nav.querySelectorAll('button')
  const [readKey,rollKey,leaveKey]=nav.querySelectorAll('kbd')
  const command=turn.querySelector('span')!
  const exit=leave.querySelector('span')!
  const film=filmCredits(ui,command)
  const photo=ui.querySelector('img')!
  // Decode under the first shot, leaving the island's boot budget alone.
  photo.src=haven
  footer.style.opacity='0'
  document.body.append(host)
  let elapsed=0,reading=false,angle=0,visible=false,disposed=false,reduced=false
  function dismiss(){
    if(!film.active)return
    film.close()
    host.setAttribute('aria-label','A photograph from Haven')
    roll.hidden=frame.hidden=false
    command.textContent=reading?'View photo':'Read note'
    turn.setAttribute('aria-pressed',String(reading))
    exit.textContent='Return to title'
    roll.focus({preventScroll:true})
  }
  function credits(){
    if(disposed||elapsed<end)return
    if(film.active)return dismiss()
    host.setAttribute('aria-label','Jima credits')
    roll.hidden=frame.hidden=true
    turn.removeAttribute('aria-pressed')
    exit.textContent='Back to photo'
    film.open(reduced)
    turn.focus({preventScroll:true})
  }
  function confirm(){
    if(disposed||elapsed<end)return
    if(film.active)dismiss()
    else title()
  }
  function flip(){
    if(disposed||elapsed<end)return
    if(film.active)return film.toggle()
    reading=!reading
    command.textContent=reading?'View photo':'Read note'
    front.setAttribute('aria-hidden',String(reading))
    reverse.setAttribute('aria-hidden',String(!reading))
    turn.setAttribute('aria-pressed',String(reading))
  }
  turn.onclick=flip
  roll.onclick=credits
  card.onclick=flip
  // A click on the photograph or the sea must not refocus the canvas.
  host.onmousedown=e=>{
    if(nav.hidden||e.composedPath().some(el=>el instanceof HTMLButtonElement))return
    e.preventDefault()
    turn.focus({preventScroll:true})
  }
  leave.onclick=confirm
  host.onkeydown=e=>{
    if(film.active){
      const increments:Record<string,number>={ArrowUp:-.12,ArrowDown:.12,PageUp:-.82,PageDown:.82,Home:-Infinity,End:Infinity}
      if(e.code in increments){
        e.preventDefault()
        film.seek(increments[e.code])
        return
      }
    }
    if(e.code==='Tab'&&!e.altKey&&!e.ctrlKey&&!e.metaKey){
      e.preventDefault()
      const buttons=film.active?[turn,leave]:[turn,roll,leave]
      const i=buttons.findIndex(b=>ui.activeElement===b)
      buttons[(i+(e.shiftKey?-1:1)+buttons.length)%buttons.length].focus({preventScroll:true})
    }
    if(e.code==='Enter'||e.code==='Space'){
      e.stopPropagation()
      if(e.repeat)e.preventDefault()
    }
  }
  function showPad(present:boolean){
    const label=present?'X':'E'
    if(leaveKey.textContent===label)return
    leaveKey.textContent=label
    rollKey.textContent=present?'B':'C'
    readKey.textContent=present?'Y':'F'
  }
  function advance(dt:number){
    elapsed+=dt
    if(!visible&&elapsed>=recollection){
      visible=true
      reprise()
    }
    if(elapsed>=end){
      if(nav.hidden){
        footer.hidden=true
        host.setAttribute('role','dialog')
        host.setAttribute('aria-modal','true')
        host.setAttribute('aria-label','A photograph from Haven')
        host.style.pointerEvents='auto'
        frame.removeAttribute('aria-hidden')
        card.style.pointerEvents='auto'
        card.style.cursor='pointer'
        nav.hidden=false
        turn.focus({preventScroll:true})
      }
      if(nav.style.opacity!=='1')nav.style.opacity=String(smooth(end,end+.45,elapsed))
      if(film.active)film.tick(dt)
      angle=Math.max(0,Math.min(1,angle+(reading?1:-1)*dt/.56))
      return
    }
    for(const [from,to,line] of lines){
      if(elapsed<from||elapsed>to)continue
      if(text.textContent!==line)text.textContent=line
      footer.style.opacity=String(smooth(from,from+.39,elapsed)*(1-smooth(to-.38,to,elapsed)))
      return
    }
    footer.style.opacity='0'
  }
  function draw(dt:number,still:boolean,fade=0){
    reduced=still
    if(fade>0)host.style.opacity=String(1-fade)
    if(film.active&&fade<=0)return
    lens.veil.value=Math.max(fade,1-smooth(.25,2,elapsed))
    const aspect=innerWidth/Math.max(1,innerHeight)
    shot.tick(elapsed,dt,aspect,still)
    lens.draw(shot.scene,shot.camera,false)
    if(!visible)return
    const lift=smooth(recollection,16.2,elapsed)
    const close=smooth(18.18,end,elapsed)
    const spread=smooth(.85,1.65,aspect)
    const u=still?+reading:smooth(0,1,angle)
    const placement=still?1:close
    const x=-25*spread*(1-placement),y=still?0:40*(1-lift)
    const scale=1-(.22+.19*spread)*(1-placement)
    frame.style.opacity=String(lift)
    shade.style.opacity=String(.26*lift+.74*close)
    // Rest flat when read. The small print stays crisp even on a phone.
    const tilt=still?0:(-5+3.6*placement)*(1-u)
    frame.style.transform=`translate(${x}%,${y}%) scale(${scale}) rotate(${tilt}deg)`
    card.style.transform=`rotateY(${180*u}deg)`
  }
  function dispose(){
    disposed=true
    host.remove()
    shot.dispose()
  }
  return {advance,draw,dispose,showPad,flip,confirm,credits,dismiss,
    scrollCredits:(direction:number)=>film.seek(direction*.65),get ready(){return elapsed>=end}}
}
