import {islandNames} from './recipe.ts'
import neighbors from './haven-folk.json' with {type:'json'}

// The splash is removed after boot. Keep only its artwork, using the
// vector shoreline in editions without the painted night sky.
function artwork(){
  const landing=typeof document==='undefined'?null:document.getElementById('landing')
  const mark=landing?.querySelector('#tide-mark')?.cloneNode(true)
  const sky=landing?.querySelector('#first-light')
  const beach=sky?getComputedStyle(sky).backgroundImage:''
  const horizon=beach?null:landing?.querySelector('#offing')?.cloneNode(true)
  return {mark,beach,horizon}
}
const {mark,beach,horizon}=artwork()

function roles(names:readonly string[],jobs:string[]){
  return '<dl>'+names.map((name,i)=>`<div><dt>${jobs[i]}</dt><dd>${name}</dd></div>`).join('')+'</dl>'
}
const cast=roles(islandNames,['Momo’s pilot','Watchkeeper','Glasshouse keeper','Sailmaker'])
const village=roles(neighbors.map(p=>p.name),neighbors.map(p=>p.job))

const credits=`
  <header>
    <h1 aria-label="Jima">JIMA</h1>
    <h2>A game by</h2>
    <strong>itchson</strong>
    <em>@itchson on X</em>
    <p class="subtitle">Astra 12-Day Challenge</p>
  </header>
  <h2>Cast</h2>
  <p>The photographer</p><em>Played by you</em>
  ${cast}
  <p>Yui</p><em>The name in the glass</em>
  <h2>The people of Haven</h2>
  ${village}
  <h2>Island companions</h2>
  <p>Momo &amp; Latchback</p>
  <p>The moon wolf &amp; the tide turtle</p>
  <h2>Development</h2>
  <p>Astra 6.3</p><em>Primary development model</em>
  <p>Three.js</p><em>World rendering</em>
  <h2>Voices &amp; conversation</h2>
  <p>Kokoro</p><em>Voices of Haven</em>
  <p>LFM3</p><em>Custom language adaptation for Jima</em>
  ${typeof __PAGES__!=='undefined'&&__PAGES__?'<p>SmolLM2 · Transformers.js</p><em>On-device island conversations</em>':''}
  <h2>Original score</h2>
  <p>itchson</p><em>Created in ACE Studio</em>
  <h2>Music of the island</h2>
  <p>High Tide</p>
  <p>First Light</p>
  <p>Market on the Steps</p>
  <p>A Light in the Courtyard</p>
  <p>Where the Shoals End</p>
  <p>A Wing Made of Stars</p>
  <p>Amber in the Deep</p>
  <p>The Current Home</p>
  <div id="credits-thanks">
    <h2>Special thanks</h2>
    <strong>Tibo</strong>
    <em>For all the daily resets along the way.</em>
    <p class="subtitle">Thank you for playing Jima.</p>
  </div>`

export const creditsStyle=`
  .film{position:absolute;inset:0;--width:56%;--bottom:max(17%,calc(env(safe-area-inset-bottom) + 76px));
    background:radial-gradient(ellipse at 70% 58%,#125061,#031b2b 54%,#010d19)}
  .film .beach{position:absolute;inset:0;background-position:76% 51%;background-size:cover;pointer-events:none}
  .film #offing{position:absolute;inset:auto 0 0;width:100%}
  .film:after{content:'';position:absolute;inset:0;pointer-events:none;
    background:linear-gradient(90deg,#01142485 0%,#02172a9c 40%,transparent 64%)}
  [data-credits]{position:absolute;z-index:1;inset:env(safe-area-inset-top) auto var(--bottom) 0;
    width:var(--width);padding-left:env(safe-area-inset-left);overflow-y:auto;overscroll-behavior:contain;
    scrollbar-width:none;touch-action:pan-y;outline:none;mask-image:linear-gradient(transparent,#000 10% 90%,transparent);
    text-shadow:0 2px 6px #001522;container-type:size}
  .roll{text-align:center;line-height:1.45;font-size:clamp(16px,min(4.5cqw,5.65cqh),52px)}
  .roll header,#credits-thanks{min-height:100cqh;display:flex;flex-direction:column;
    justify-content:center;align-items:center;gap:.2em;padding:6cqh 0}
  .roll h1{width:min(68cqw,82cqh);font-size:2em;margin:0 auto .12em}
  .roll h1 svg{display:block;width:100%;overflow:visible}
  .roll h2{margin:2.75em auto 1em;text-transform:uppercase;display:flex;align-items:center;
    justify-content:center;gap:1em;letter-spacing:.17em;color:#ffda91;font:600 max(12px,.58em)/1.35 Georgia,serif}
  .roll h2:before,.roll h2:after{content:'';width:3.6em;height:.6em;
    background:linear-gradient(90deg,transparent,#fbd280);clip-path:polygon(0 46%,80% 40%,88% 0,100% 50%,88% 100%,80% 60%,0 54%)}
  .roll h2:after{transform:rotate(180deg)}
  .roll header h2,#credits-thanks h2{margin:.5em auto 0}
  .roll strong{font-size:1.42em;font-weight:normal;color:#fff0c9;line-height:1.16}
  .roll p{margin:0 auto;text-wrap:balance}
  .roll em,.roll .subtitle{display:block;font-style:italic;color:#b7e6db;font-size:max(14px,.77em)}
  .roll em+p{margin-top:1.2em}
  .roll .subtitle{margin-top:.8em}
  .roll dl{margin:1.1em auto;width:95%}
  .roll dl div{display:grid;grid-template-columns:56% 1fr;gap:1.1em;align-items:baseline;
    text-align:left;padding:.12em 0}
  .roll dd{margin:0}
  .roll dt{text-align:right;font-size:max(13px,.77em);font-style:italic;color:#b7e6db}
  .roll dt:first-letter{text-transform:uppercase}
  .film:not([hidden])~nav{width:56%;padding-left:env(safe-area-inset-left)}
  @media(max-width:740px){
    .film:not([hidden])~nav button{font-size:14px;padding:.55em .75em}
    .film:not([hidden])~nav kbd{display:none}
  }
  @media(max-aspect-ratio:5/4),(max-width:480px){
    .film{--width:100%}
    .film:after{background:#00142196}
    .film:not([hidden])~nav{width:100%}
  }`

export function filmCredits(root:ShadowRoot,label:HTMLElement){
  const stage=document.createElement('div')
  stage.className='film'
  stage.hidden=true
  stage.innerHTML=`<div class="beach" aria-hidden="true"></div>
    <div data-credits tabindex="-1" role="region" aria-label="Film credits"><div class="roll">${credits}</div></div>`
  // Clones avoid retaining a completed rescue via the global artwork.
  if(mark)stage.querySelector('h1')!.replaceChildren(mark.cloneNode(true))
  if(beach)stage.querySelector<HTMLElement>('.beach')!.style.backgroundImage=beach
  else if(horizon)stage.querySelector('.beach')!.append(horizon.cloneNode(true))
  root.querySelector('nav')!.before(stage)
  const port=stage.querySelector<HTMLElement>('[data-credits]')!
  const roll=stage.querySelector<HTMLElement>('.roll')!
  let position=0,playing=false
  const limit=()=>port.scrollHeight-port.clientHeight
  function state(run:boolean){
    playing=run
    if(!run)roll.style.transform=''
    label.textContent=run?'Pause':position>=limit()-.5?'Replay':'Play'
  }
  function open(still:boolean){
    stage.hidden=false
    port.scrollTop=position=0
    state(!still)
  }
  function tick(dt:number){
    if(!playing)return
    const end=limit()
    position=Math.min(end,position+dt*Math.max(29,port.clientHeight*.105))
    port.scrollTop=position
    // Native scrolling rounds to device pixels. Carry the subpixel
    // remainder on the lettering, especially on short phone screens.
    roll.style.transform=`translateY(${port.scrollTop-position}px)`
    if(position>=end)state(false)
  }
  function toggle(){
    if(!playing&&position>=limit()-.5)port.scrollTop=position=0
    state(!playing)
  }
  function seek(fraction:number){
    if(stage.hidden)return
    port.scrollTop=position=Math.max(0,Math.min(limit(),port.scrollTop+fraction*port.clientHeight))
    state(false)
  }
  port.onwheel=port.onpointerdown=()=>state(false)
  port.onscroll=()=>{
    if(playing||stage.hidden)return
    position=port.scrollTop
    state(false)
  }
  return {open,tick,toggle,seek,get active(){return !stage.hidden},close(){
    playing=false
    stage.hidden=true
    roll.style.transform=''
  }}
}
