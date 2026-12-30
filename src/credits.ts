import {islandNames} from './recipe.ts'
import neighbors from './haven-folk.json' with {type:'json'}
import {jobLabel} from './folk-jobs.ts'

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
const cast=roles(islandNames,['모모의 키잡이','등대지기','유리온실지기','돛장이'])
const village=roles(neighbors.map(p=>p.name),neighbors.map(p=>jobLabel(p.job)))

const credits=`
  <header>
    <h1 aria-label="Jima">JIMA</h1>
    <h2>만든 사람</h2>
    <strong>itchson</strong>
    <em>@itchson on X</em>
    <p class="subtitle">Astra 12-Day Challenge</p>
  </header>
  <h2>출연</h2>
  <p>사진사</p><em>당신이 연기한 사람</em>
  ${cast}
  <p>유이</p><em>유리 속의 이름</em>
  <h2>헤이븐 사람들</h2>
  ${village}
  <h2>섬의 동료들</h2>
  <p>모모와 래치백</p>
  <p>달 늑대와 조수 거북이</p>
  <h2>개발</h2>
  <p>Astra 6.3</p><em>주 개발 모델</em>
  <p>Three.js</p><em>월드 렌더링</em>
  <h2>목소리와 대화</h2>
  <p>Kokoro</p><em>헤이븐의 목소리</em>
  <p>LFM3</p><em>지마를 위한 한국어 번역</em>
  ${typeof __PAGES__!=='undefined'&&__PAGES__?'<p>SmolLM2 · Transformers.js</p><em>기기 안에서 이루어지는 섬 대화</em>':''}
  <h2>오리지널 스코어</h2>
  <p>itchson</p><em>ACE Studio에서 제작</em>
  <h2>섬의 음악</h2>
  <p>만조</p>
  <p>첫 빛</p>
  <p>계단 위의 시장</p>
  <p>마당의 불빛</p>
  <p>여울이 끝나는 곳</p>
  <p>별로 만든 날개</p>
  <p>깊은 곳의 호박빛</p>
  <p>흐름이 머무는 집</p>
  <div id="credits-thanks">
    <h2>특별히 고마운 사람들</h2>
    <strong>Tibo</strong>
    <em>가는 길의 모든 하루를 위해.</em>
    <p class="subtitle">지마를 플레이해 주셔서 고맙습니다.</p>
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
    <div data-credits tabindex="-1" role="region" aria-label="영상 크레딧"><div class="roll">${credits}</div></div>`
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
    label.textContent=run?'멈춤':position>=limit()-.5?'다시 보기':'재생'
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
