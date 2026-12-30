/** Keep the browser shell and attribution identical across local and offline builds. */
import {miniMomo} from './mini-momo.mjs'
import {frontispiece} from './splash.mjs'

export const escapeScript=script=>script.replaceAll('</script','<\\/script')

// This short script executes as soon as the shell arrives. No dependency on
// the game, WebGL, a font or an external request. The game supplies every step.
function installSplash(){
  const byId=id=>document.getElementById(id)
  const cover=byId('landing'),caption=byId('arrival'),meter=byId('passage')
  const retry=byId('again'),canvas=document.querySelector('canvas')
  let complete=false,started=false,stages=0,fade
  function painted(){
    if(document.hidden)return Promise.resolve()
    return new Promise(resolve=>{
      // Resume in a task *after* rendering, not a microtask inside the frame.
      // The timer only unblocks startup if a tab stops receiving frames.
      const frame=requestAnimationFrame(()=>{clearTimeout(fallback);setTimeout(resolve,0)})
      const fallback=setTimeout(()=>{cancelAnimationFrame(frame);resolve()},100)
    })
  }
  function finish(){
    if(complete)return false
    complete=true
    removeEventListener('error',fail)
    removeEventListener('unhandledrejection',fail)
    delete window.jimaBoot
    return true
  }
  function progress(n){
    meter.setAttribute('aria-valuemax',stages)
    meter.setAttribute('aria-valuenow',n)
    meter.setAttribute('aria-valuetext',n+' of '+stages+' stages complete')
    meter.style.setProperty('--distance',n/stages*100+'%')
  }
  function stopFade(){
    fade?.cancel()
    fade=undefined
    cover.removeAttribute('aria-hidden')
    cover.style.pointerEvents=''
  }
  // The title has drawn, or the game has taken over. Input never waits for
  // the last stride. The same cover can be needed again before this fades.
  function reveal(){
    canvas.removeAttribute('inert')
    if(stages)progress(stages)
    function detach(){
      cover.remove()
      stopFade()
      if(complete)byId('landing-ink').remove()
    }
    if(cover.isConnected===false||!stages||!cover.animate||document.hidden||window.matchMedia('(prefers-reduced-motion: reduce)').matches){
      detach()
      return
    }
    cover.style.pointerEvents='none'
    cover.setAttribute('aria-hidden','true')
    const leaving=cover.animate([{opacity:1},{opacity:0}],{delay:130,duration:300,fill:'forwards'})
    fade=leaving
    leaving.onfinish=()=>{if(fade===leaving)detach()}
  }
  function coverIsland(shore=false){
    stopFade()
    stages=0
    meter.removeAttribute('aria-valuenow')
    meter.removeAttribute('aria-valuemax')
    meter.removeAttribute('aria-valuetext')
    meter.style.setProperty('--distance','0%')
    cover.className=shore?'shore':''
    caption.textContent='Gathering the islanders'
    canvas.setAttribute('inert','')
    document.body.appendChild(cover)
  }
  function fail(reason){
    if(!finish())return
    if(cover.isConnected===false||fade)coverIsland()
    const detail=reason?.reason??reason?.error??reason
    caption.setAttribute('role','alert')
    caption.setAttribute('aria-live','assertive')
    caption.textContent=/webgl|graphics context/i.test(typeof detail==='string'?detail:detail?.message)
      ?'Jima needs WebGL 2. Check hardware acceleration.'
      :'Jima couldn’t open. Please try again.'
    meter.hidden=true
    cover.className='failed'
    retry.hidden=false
    retry.onclick=()=>location.reload()
    retry.focus()
  }
  addEventListener('error',fail)
  addEventListener('unhandledrejection',fail)
  window.jimaBoot={
    async run(game){
      if(started||complete)return
      started=true
      await painted()
      if(!complete)game()
    },
    async step(done,total,status){
      if(complete)return
      if(status)caption.textContent=status
      if(Number.isFinite(total)&&total>0&&Number.isFinite(done)){
        stages=total
        progress(Math.max(0,Math.min(total,done)))
      }
      await painted()
    },
    title(){
      if(complete)return
      reveal()
      return coverIsland
    },
    ready(){
      if(!finish())return
      document.querySelector('meta[name=theme-color]').content='#80cfe9'
      reveal()
    },
    fail
  }
}

export const gameScript=code=>`window.jimaBoot.run(()=>{\n${code}\n})`

export function gamePage(code,licence,splash=''){
  return `<!DOCTYPE html>
<!-- Three.js
${licence.replaceAll('--','—')} -->
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no,viewport-fit=cover">
<meta name="theme-color" content="#020609">
<title>Jima</title>
<link rel="icon" href="data:,">
<style>
*{box-sizing:border-box}html,body,canvas{width:100%;height:100%;margin:0;display:block;overflow:hidden;touch-action:none;overscroll-behavior:none;user-select:none;-webkit-user-select:none;-webkit-touch-callout:none}body{background:#9bdaed}canvas:focus{outline:none}
</style>
<style id="landing-ink">
body{background:#020609}
#landing{--h:66%;--ivory:#ffedc5;position:fixed;inset:0;overflow:hidden;isolation:isolate;color:var(--ivory);font:16px/1.3 Georgia,'Times New Roman',serif;background:radial-gradient(ellipse 63% 60% at 50% 57%,#103642 0%,#061820 42%,#02080d 75%,#010306)}
#landing svg{display:block;pointer-events:none;overflow:visible}
#offing,#tide-mark{position:absolute;left:50%}
#offing{width:min(100vw,215vh);top:var(--h);transform:translate(-50%,-62.5%);mask-image:linear-gradient(to right,transparent,#000 18% 82%,transparent);z-index:-1}
#tide-mark{width:min(62vw,54vh);top:35%;transform:translate(-50%,-50%)}
#landing .star{transform-box:fill-box;transform-origin:center;animation:glimmer 3.6s ease-in-out infinite alternate}
#landing .late{animation-delay:-3.5s}
@keyframes glimmer{0%,15%{opacity:.25;transform:scale(.55)}74%,100%{opacity:1;transform:scale(1.15)}}
#voyage{position:absolute;left:50%;top:var(--h);transform:translateX(-50%);width:min(66%,64vh);text-align:center}
#arrival{margin:clamp(17px,3.8vh,80px) -12% 0;font-size:clamp(15px,2.24vh,48px);letter-spacing:.06em;text-wrap:balance}
#passage{--distance:0%;--line:#ffda87;--track:#436263;position:absolute;top:0;width:100%;height:clamp(2px,.23vh,6px);background:var(--track)}
#passage:before,#passage:after{content:'';position:absolute;top:50%;width:clamp(6px,.85vh,20px);aspect-ratio:1;background:var(--line);transform:translate(-50%,-50%) rotate(45deg)}
#passage:before{left:0}#passage:after{left:100%}
/* Same travel and easing on both layers, including during shader compilation. */
#passage i,#passage b,#passage span{display:block;width:100%;height:100%}
#passage i{overflow:hidden}
#passage b,#passage span{transition:transform .34s cubic-bezier(.25,.57,.35,1);will-change:transform}
#passage b{background:var(--line);transform:translateX(calc(var(--distance) - 100%))}
#passage span{position:absolute;top:0;transform:translateX(var(--distance))}
#mini-momo{position:absolute;width:min(26%,16vh);bottom:44%;transform:translateX(-50%)}
#passage span:before{content:'';position:absolute;left:-12%;top:190%;width:24%;height:clamp(8px,1.7vh,42px);background:linear-gradient(#ffcb78a8,transparent);clip-path:polygon(2% 15%,96% 0,79% 21%,89% 29%,62% 44%,78% 52%,64% 68%,72% 84%,30% 100%,45% 64%,14% 48%,40% 30%)}
#landing.shore{background:#f7f6e7;color:#204549}
#landing.shore #tide-mark,#landing.shore #offing{display:none}
#landing.shore #voyage{width:min(56%,33vh);top:82%;animation:landfall .4s .85s both}
#landing.shore #passage span:before{display:none}
#landing.shore #passage{--line:#206c69;--track:#cbd4c4}
#landing.shore #arrival{font-size:clamp(14px,1.9vh,40px);margin-top:2.1vh;letter-spacing:.025em}
@keyframes landfall{from{opacity:0}to{opacity:1}}
#landing.failed{z-index:11}
#landing.failed #voyage{top:54%;width:min(80%,76vh)}
#landing.failed #arrival{margin:0}
#landing.failed #offing{opacity:.45}
#again{font:inherit;font-size:clamp(16px,2.1vh,44px);letter-spacing:.02em;min-height:44px;border-radius:2em;border:1px solid #efc67c;background:#123c49;padding:.45em 1.5em;color:#fff2cb;margin-top:2vh}
#again:is(:hover,:focus-visible){background:#225c66;outline:2px solid white;outline-offset:3px;cursor:pointer}
@media(max-aspect-ratio:3/2){
  #offing{width:150vh}
}
@media(max-aspect-ratio:1/1){
  #landing{--h:62%}
  #tide-mark{top:35%;width:min(70vw,50vh)}
  #offing{width:166vw}
}
@media(max-height:420px){
  #landing.failed #tide-mark{width:42vh;top:25%}
  #landing.failed #voyage{top:49%;width:86%}
  #landing.shore #voyage{width:48%;top:76%}
}
@media (prefers-reduced-motion:reduce){
  #landing *{animation:none!important;transition:none!important}
}
</style>
<noscript><style>#arrival,#passage{display:none}</style></noscript>
</head>
<body>
<canvas inert aria-label="Jima. Click to look around, WASD to walk, Space to jump, E to interact. Arrow keys to look. M to mute." tabindex="0"></canvas>
<section id="landing" aria-label="Jima">
${frontispiece(splash)}
<div id="voyage">
<p id="arrival" role="status" aria-live="polite" aria-atomic="true">Preparing the voyage</p>
<div id="passage" role="progressbar" aria-label="Opening Jima"><i><b></b></i><span aria-hidden="true">${miniMomo}</span></div>
<button id="again" hidden>Try again</button>
<noscript>Turn on JavaScript to visit Jima.</noscript>
</div>
</section>
<script data-splash>(${installSplash.toString()})()</script>
<script>${gameScript(code)}</script>
</body>
</html>\n`
}
