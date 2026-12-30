import {lineArt} from './field-guide-art.ts'
import {journalPad} from './journal-pad.ts'
import {printPostcard} from './postcard.ts'

export const cameraGlyph=lineArt('M3 7H7L9 4H15L17 7H21Q22 7 22 9V18Q22 20 20 20H4Q2 20 2 18V9Q2 7 3 7ZM16 13A4 4 0 1 1 8 13A4 4 0 1 1 16 13M18 10H19')
const down=lineArt('M12 3V15M7 10L12 15L17 10M4 15V20H20V15')
const cross=lineArt('M6 6L18 18M6 18L18 6')
const css=`
  :host{all:initial}
  *{box-sizing:border-box}
  dialog{padding:0;border:0;overflow:visible;background:none;color:#fff4d7;font:16px "Segoe UI",system-ui,sans-serif;
    width:min(94vw,1360px);height:94dvh;max-width:none;max-height:none;user-select:none;touch-action:manipulation}
  dialog[open]{display:grid;grid-template-rows:auto minmax(0,1fr) auto;gap:clamp(8px,2vh,20px)}
  dialog::backdrop{background:#081e26dc;backdrop-filter:blur(9px)}
  header,footer,button,h2,div{display:flex;align-items:center}
  header{justify-content:space-between;gap:12px}
  h2{font:normal clamp(21px,3vw,31px) Georgia,serif;letter-spacing:-.02em;margin:0;gap:12px}
  svg{width:20px;flex:none}
  h2 svg{color:#ffda91;width:1.03em}
  figure{display:grid;place-items:center;min-width:0;min-height:0;margin:0;grid-template:100% / 100%}
  canvas{display:block;max-width:100%;max-height:100%;box-shadow:0 12px 34px #07151ab8}
  [hidden]{display:none}
  footer{justify-content:center;gap:clamp(10px,2vw,26px);position:relative}
  button{padding:0 20px;min-height:44px;justify-content:center;gap:8px;cursor:pointer;color:inherit;
    background:transparent;border-radius:24px;border:0;font:600 16px "Segoe UI",system-ui,sans-serif}
  button:hover{background:#ffffff1c}
  button:focus-visible,.pad button:focus{outline:3px solid white;outline-offset:3px}
  header button{width:44px;padding:0;border:1px solid #ffe0a382}
  div{border:1px solid #ffda8d88;border-radius:28px;padding:3px;background:#0e3036}
  button[aria-pressed=true]{color:#fff7d8;background:#316662;box-shadow:inset 0 0 0 1px #f3dc96}
  .save{background:linear-gradient(#ffedbc,#f8c572);color:#163e40;border:1px solid #ffebb6;min-height:48px}
  .save:hover{background:#fff1c6}
  .save:disabled{opacity:.72}
  small{font-size:14px;line-height:1.25;text-align:center;position:absolute;bottom:110%;background:#153c40;padding:5px 12px;border-radius:6px}
  small:empty{display:none}
  @media(max-width:480px),(max-height:480px){
    button{font-size:14px;padding:0 12px;min-height:38px;gap:4px}
    .save{min-height:44px}
    header button{min-height:38px;width:38px}
  }
  @media(max-width:355px){button{padding:0 9px}.save svg{display:none}}
`

// Copy synchronously while WebGL still owns this frame. Only a deliberate
// Save action runs the encoder. Neither image is part of a voyage save.
export function photoPrint(source:HTMLCanvasElement,place:string,night:boolean,leave:()=>void){
  const photo=document.createElement('canvas')
  photo.width=source.width;photo.height=source.height
  const c=photo.getContext('2d',{alpha:false})
  if(!c||!photo.width||!photo.height)throw new Error('No image')
  c.drawImage(source,0,0)
  const card=printPostcard(photo,place,night)
  const host=document.createElement('div'),root=host.attachShadow({mode:'open'})
  root.innerHTML=`<style>${css}</style><dialog aria-labelledby="camera-heading">
    <header><h2 id="camera-heading">${cameraGlyph}Field camera</h2>
      <button aria-label="Return to the island" title="Return to the island (Esc)">${cross}</button></header>
    <figure></figure>
    <footer><div role="group" aria-label="Print style"><button autofocus>Postcard</button><button>Photo</button></div>
      <button class="save">${down}Save PNG</button><small role="status"></small>
    </footer>
  </dialog>`
  const dialog=root.querySelector('dialog')!,status=dialog.querySelector('small')!
  const [exit,mounted,plain,save]=dialog.querySelectorAll('button')
  const strip=[mounted,plain,save,exit]
  for(const [i,image] of [card,photo].entries()){
    image.setAttribute('role','img')
    image.setAttribute('aria-label',(i?'Photograph of ':'Postcard from ')+place+(night?' at night':' by day'))
    dialog.querySelector('figure')!.append(image)
  }
  function style(framed:boolean){
    card.hidden=!framed;photo.hidden=framed
    mounted.setAttribute('aria-pressed',String(framed))
    plain.setAttribute('aria-pressed',String(!framed))
    status.textContent=''
  }
  mounted.onclick=()=>style(true)
  plain.onclick=()=>style(false)
  style(true)
  function close(){
    if(!dialog.open)return
    pad.stop()
    dialog.close()
    host.remove()
    // Drop large backing stores immediately, including on coarse devices.
    photo.width=card.width=0
    leave()
  }
  function step(key:string){
    const i=strip.indexOf(root.activeElement as HTMLButtonElement)
    if(key==='Escape'){close();return}
    if(key==='Enter'){strip[i]?.click();return}
    const back=key==='ArrowLeft'||key==='ArrowUp'||key==='Map'
    for(let n=1;n<=strip.length;n++){
      const button=strip[(i+(back?-n:n)+strip.length)%strip.length]
      if(!button.disabled){button.focus();break}
    }
  }
  const pad=journalPad(key=>{dialog.classList.add('pad');step(key)})
  exit.onclick=close
  save.onclick=()=>{
    const framed=!card.hidden,print=framed?card:photo
    const filename=['JIMA',place.replaceAll(' ','-'),night?'Night':'Day',framed?'Postcard':'Photo'].join('-')+'.png'
    save.disabled=true
    function fail(){
      save.disabled=false
      status.textContent='Couldn’t save this image. Try again.'
    }
    try{
      // A confirmed download must survive an immediate return to play.
      // The encoder has its own snapshot once toBlob returns.
      print.toBlob(blob=>{
        if(!blob){if(dialog.open)fail();return}
        const a=document.createElement('a')
        a.href=URL.createObjectURL(blob)
        a.download=filename
        a.click()
        window.setTimeout(()=>URL.revokeObjectURL(a.href),10000)
        if(!dialog.open)return
        save.disabled=false
        if(!root.activeElement||root.activeElement===dialog)save.focus()
      },'image/png')
    }catch{fail()}
  }
  dialog.addEventListener('cancel',e=>{e.preventDefault();close()})
  dialog.addEventListener('pointerdown',()=>dialog.classList.remove('pad'))
  dialog.addEventListener('keydown',e=>{
    e.stopPropagation()
    if(e.metaKey||e.altKey||e.ctrlKey)return
    if(e.key==='Escape'||e.code==='KeyC'||e.code==='KeyB'){
      e.preventDefault()
      if(!e.repeat)close()
    }else if(e.key==='Tab'||e.key.startsWith('Arrow')){
      e.preventDefault()
      step(e.key==='Tab'?(e.shiftKey?'ArrowLeft':'ArrowRight'):e.key)
    }else if(e.repeat&&(e.code==='Space'||e.key==='Enter'))e.preventDefault()
  })
  for(const event of ['click','pointerdown','pointermove','pointerup','pointercancel','touchstart','touchmove','touchend','wheel','keyup'])
    dialog.addEventListener(event,e=>e.stopPropagation(),{passive:true})
  document.body.append(host)
  try{dialog.showModal();pad.start()}catch(error){host.remove();throw error}
}
