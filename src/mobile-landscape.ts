// The game has one layout viewport. The visual viewport, on the other
// hand, also moves and shrinks while the player types in a conversation.
export function mobileLandscape(){
  let blocked=false,guide:HTMLDialogElement|undefined
  let notify:((blocked:boolean)=>void)|undefined
  const touch=navigator.maxTouchPoints>0&&matchMedia('(pointer:coarse)').matches
  function update(){
    const next=innerHeight>=innerWidth
    if(next===blocked)return
    blocked=next
    if(blocked){
      guide??=rotationGuide()
      // Also cover any open journal, photo or satchel in the top layer.
      guide.showModal()
      window.dispatchEvent(new Event('jima:portrait'))
    }else guide?.close()
    notify?.(blocked)
  }
  if(touch){
    window.addEventListener('resize',update)
    window.addEventListener('pageshow',update)
    document.addEventListener('fullscreenchange',update)
    // A modal makes the canvas inert, but the menu and dialogue also have
    // window shortcuts. Keep those from acting on keys behind the guide.
    window.addEventListener('keydown',event=>{
      if(blocked)event.stopImmediatePropagation()
    },true)
    update()
  }
  return {
    get blocked(){return blocked},
    listen(change:(blocked:boolean)=>void){
      notify=change
      if(blocked)change(true)
    }
  }
}

function rotationGuide(){
  const guide=document.createElement('dialog')
  guide.id='jima-landscape'
  guide.setAttribute('aria-labelledby','rotate-heading')
  guide.setAttribute('aria-describedby','rotate-help')
  guide.innerHTML=`
    <style>
    #jima-landscape{
      position:fixed;inset:0;width:100%;height:100%;max-width:none;max-height:none;
      margin:0;border:0;padding:max(20px,env(safe-area-inset-top)) 20px max(20px,env(safe-area-inset-bottom));
      background:radial-gradient(ellipse at 50% 43%,#184e55,#082432 48%,#030d16);
      color:#ffedc5;font:17px/1.4 Georgia,serif;text-align:center;overflow:auto;overscroll-behavior:none
    }
    #jima-landscape[open]{display:flex;flex-direction:column;align-items:center}
    #jima-landscape svg{width:min(64vw,40vh,248px);flex:none;margin:auto 0 18px}
    #jima-landscape h1{font:normal clamp(25px,7vw,38px)/1.15 Georgia,serif;margin:0}
    #jima-landscape p{color:#c0ded7;margin:12px 0 0;max-width:17em;text-wrap:balance}
    #jima-landscape button{
      background:#12424d;color:inherit;border:1px solid #f5c97a;border-radius:2em;
      min-height:46px;padding:10px 24px;margin-top:24px;cursor:pointer;font:inherit;touch-action:manipulation
    }
    #jima-landscape button:focus-visible{outline:2px solid #fff5cf;outline-offset:4px}
    #jima-landscape::after{content:'';margin-bottom:auto}
    @media(max-height:460px){#jima-landscape svg{width:29vh;margin-bottom:8px}}
    </style>
    <svg viewBox="0 0 224 162" aria-hidden="true">
      <g fill="#ffdc93">
        <path id="tide-spark" d="M21 45Q22 54 28 55Q22 56 21 65Q20 56 14 55Q20 54 21 45"/>
        <use href="#tide-spark" x="179" y="56"/>
        <circle cx="188" cy="34" r="1.6"/><circle cx="37" cy="132" r="1.8"/>
        <circle cx="17" cy="85" r="1.2"/><circle cx="55" cy="29" r="1.2"/>
      </g>
      <g fill="none" stroke="#efbf73" stroke-width="3">
        <rect x="78" y="12" width="68" height="138" rx="12" opacity=".34"/>
        <path d="M161 18Q183 24 184 48l-9-9m9 9 10-10" stroke-linecap="round" stroke-linejoin="round"/>
        <rect x="39" y="55" width="146" height="77" rx="11" fill="#082635"/>
      </g>
      <rect x="49" y="62" width="126" height="63" rx="5" fill="#1b5360"/>
      <circle cx="138" cy="86" r="15" fill="#ffdfa2"/>
      <path d="M49 103q13-1 20-21t12 2l4 7q8-18 16 2l7 10h67v17q0 5-5 5H54q-5 0-5-5Z" fill="#0a3544"/>
      <path d="M84 102q8-23 14 0" fill="#1b5360"/>
      <path d="M121 104h38l-28 2zm6 6h22l-17 2zm8 6h8l-6 2z" fill="#ffd997"/>
      <path d="M58 110h18m4 7h23m46 2h16m-62-12h9" stroke="#5ca39c" stroke-linecap="round"/>
    </svg>
    <h1 id="rotate-heading">Turn your device sideways</h1>
    <p id="rotate-help" role="status">Jima plays in landscape.</p>
    <button type="button" hidden>Play in fullscreen</button>`
  guide.addEventListener('cancel',event=>event.preventDefault())
  const button=guide.querySelector('button')!
  // Only a direct tap may request fullscreen or lock orientation. Engines
  // without both APIs can still rotate naturally, including mobile Safari.
  if(document.fullscreenEnabled&&typeof screen.orientation?.lock==='function'){
    button.hidden=false
    button.onclick=async()=>{
      button.disabled=true
      try{
        if(!document.fullscreenElement)await document.documentElement.requestFullscreen()
        if(guide.open&&document.fullscreenElement)await screen.orientation.lock('landscape')
      }catch{
        guide.querySelector('p')!.textContent='Enable auto-rotate, then turn your device sideways.'
        button.hidden=true
      }finally{button.disabled=false}
    }
  }
  document.body.append(guide)
  return guide
}
