import {createDictation} from './village-dictation.ts'
import {lineArt,starArt} from './field-guide-art.ts'
import type {ChoiceCommand} from './voices.ts'
import {talkStyle} from './village-talk-style.ts'

// A painted version of the nautilus clasp on the regular dialogue page.
const shell=`<svg aria-hidden="true" class="shell" viewBox="0 0 48 48" fill="none">
  <circle cx="24" cy="24" r="22" fill="#ffc15e" stroke="#18343c" stroke-width="2.8"/>
  <circle cx="24" cy="24" r="18" fill="#d64f2c" stroke="#944123" stroke-width="2"/>
  <path d="M8 21A16 16 0 0 1 36 13Q22 10 8 28Z" fill="#fa7841"/>
  <path d="M24 25a3 3 0 0 1 5 0c1 5-7 8-11 3-6-7 2-15 10-13 11 2 13 15 4 21C18 45 2 29 12 14Q16 8 24 7" stroke="#ffed9e" stroke-linecap="round" stroke-width="3"/>
  <circle cx="24" cy="25" r="2.5" fill="#fffad5"/></svg>`
const compass=`<svg aria-hidden="true" viewBox="0 0 40 40">
  <circle cx="20" cy="20" r="17" fill="#164851" stroke="#8c4b24" stroke-width="1.5"/>
  <path d="M20 5V9M20 31V35M5 20H9M31 20H35" fill="none" stroke="#ffc96e" stroke-width="2"/>
  <path d="M7 20L20 17L33 20L20 23ZM20 7L23 20L20 33L17 20Z" fill="#7ac1b1"/>
  <path d="M10 30L16 16L30 10L24 24Z" fill="#ffefbf" stroke="#103037" stroke-linejoin="round"/>
  <path d="M16 16L30 10L24 24Z" fill="#e56538"/>
  <path d="M20 20L30 10L24 24Z" fill="#b63822"/>
  <circle cx="20" cy="20" r="3" fill="#ffcc60" stroke="#593629"/></svg>`
/** The game owns the voice preference. This panel keeps the player's
 * words and the displayed reply only for the current conversation. */
export function villageTalkUI(send:(message:string)=>void,close:()=>void,onVoice:(enabled:boolean)=>void,hush:()=>void){
  const host=document.createElement('div')
  host.hidden=true
  const root=host.attachShadow({mode:'open'})
  root.innerHTML=`<style>${talkStyle}</style>
    <div class="frame">
      <section role="dialog" aria-modal="true" aria-labelledby="speaker" aria-describedby="reply" tabindex="-1">
        <header>
          <h2>${shell}<span id="speaker"></span>${starArt}</h2>
          <button class="recall" type="button" hidden>${lineArt('M4 10A8 8 0 1 1 5 17M4 5V10H9M12 7V12L15 14')}</button>
          <button class="voice" aria-label="Read replies aloud" aria-pressed="false" title="Turn voice on">
            ${lineArt('M3 9H7L13 4V20L7 15H3Z')}
            ${lineArt('M17 8Q21 12 17 16M20 5Q26 12 20 19')}
            ${lineArt('M17 10L22 15M22 10L17 15')}
          </button>
          <button class="fold" aria-controls="compose" aria-expanded="true"><span>Reply</span>${lineArt('M5 9L12 16L19 9')}</button>
          <button class="close" title="End conversation (Esc)" aria-label="End conversation" aria-keyshortcuts="Escape">${lineArt('M6 6L18 18M6 18L18 6')}</button>
        </header>
        <div class="paper">
          <div class="subtitle">
            <div id="reply" role="status" aria-live="polite" aria-atomic="true"></div>
            <button class="more" aria-controls="reply" hidden>${lineArt('M5 9L12 16L19 9')}</button>
          </div>
          <div class="status" role="status"></div>
          <form id="compose" autocomplete="off">
            <div class="answers" id="suggestions" role="group" aria-label="Suggestions" hidden></div>
            <div class="entry">
              <button class="compass" type="button" aria-controls="suggestions" aria-expanded="false" aria-keyshortcuts="ArrowUp">${compass}</button>
              <input id="message" type="text" title="Press / to type. Residents can remember personal details in this save. Say “forget me” to clear them for this person." aria-label="Your message" maxlength="240" enterkeyhint="send">
              <button type="button" class="mic" aria-pressed="false" hidden>${lineArt('M9 6a3 3 0 0 1 6 0v6a3 3 0 0 1-6 0zM5 11v1a7 7 0 0 0 14 0v-1M12 19v3M8 22h8')}${lineArt('M6 6H18V18H6Z')}</button>
              <button type="submit" class="send" aria-label="Send" disabled><span>Send</span> ${lineArt('M3 4L22 12L3 20L6 12ZM6 12H15')}</button>
            </div>
          </form>
        </div>
      </section>
    </div>`
  document.body.append(host)
  const get=<T extends HTMLElement=HTMLElement>(selector:string)=>root.querySelector<T>(selector)!
  const frame=get('.frame'),speaker=get('#speaker'),reply=get('#reply'),more=get('.more'),statusLine=get('.status')
  const fold=get('button.fold'),voice=get('button.voice'),form=get<HTMLFormElement>('form')
  const input=get<HTMLInputElement>('input'),submit=get<HTMLButtonElement>('button.send')
  const dialog=get('section'),guide=get<HTMLButtonElement>('.compass')
  const freshKeys=new Set<string>()
  let events:AbortController|undefined,previous:HTMLElement|null=null
  let busy=false,voiced=false,composing=false,autoFolded=false

  const answers=get('.answers'),mic=get<HTMLButtonElement>('.mic'),recall=get<HTMLButtonElement>('.recall')
  let buttons:HTMLButtonElement[]=[],story='',spoken='',recording=false,transcribing=false,selected=0
  const dictation=createDictation({
    status,
    result(text,send){
      if(host.hidden||!text.trim()||busy||composing)return
      const draft=input.value.trim()
      const combined=(draft?draft+' ':'')+text
      input.value=combined.slice(0,input.maxLength)
      ready()
      if(send&&!draft&&combined.length<=input.maxLength&&!form.hidden)form.requestSubmit()
      else{
        status(combined.length>input.maxLength?'Shortened to 240 characters. Review before sending.':'Edit your words or send when ready.')
        focusInput()
      }
    },
    change:micState
  })
  function micState(active:boolean,working:boolean){
    recording=active
    transcribing=working
    mic.setAttribute('aria-pressed',String(active))
    mic.title=active?'Stop and edit':working?'Cancel transcription':'Speak · Sends after 3 seconds of quiet. Tap again to edit.'
    mic.setAttribute('aria-label',active?'Stop and edit':working?'Cancel transcription':'Speak a reply')
    ready()
  }
  micState(false,false)
  mic.onclick=()=>{
    if(recording)dictation.finish()
    else if(transcribing)dictation.cancel()
    else if(!busy&&!composing){
      hush()
      dictation.start()
    }
  }
  function highlight(index:number){
    const choice=buttons[index]
    if(!choice||host.hidden||form.hidden||answers.hidden)return
    if(root.activeElement===input)input.blur()
    choice.focus({preventScroll:true})
    choice.scrollIntoView({block:'nearest',inline:'nearest'})
  }
  // Show the authored replies without taking focus from the writer.
  // Arrow Up and the controller move into the row explicitly.
  function suggest(open:boolean,moveFocus=true){
    if(open&&(host.hidden||form.hidden||guide.disabled||composing))return
    answers.hidden=!open
    guide.setAttribute('aria-expanded',String(open))
    guide.setAttribute('aria-label',open?'Hide suggestions':'Show suggestions')
    guide.title=open?'Hide suggestions':'Show suggestions (↑)'
    if(open&&moveFocus)highlight(selected)
  }
  function compose(){
    if(matchMedia('(pointer:coarse)').matches)dialog.focus({preventScroll:true})
    else focusInput()
  }
  guide.onclick=()=>{
    if(answers.hidden)suggest(true)
    else{suggest(false);compose()}
  }
  function control(command:ChoiceCommand){
    if(host.hidden)return
    const active=root.activeElement
    if(command==='read'||command==='reread'){
      if(!more.hidden)readPage(command==='read'?1:-1)
    }else if(command==='back'){
      if(recording||transcribing)dictation.cancel()
      else close()
    }else if(form.hidden){
      autoFolded=false
      expand(true,false)
      compose()
    }else if(command==='choose'){
      if(active instanceof HTMLButtonElement&&active.getClientRects().length)active.click()
      else if(active===input&&!submit.disabled)submit.focus()
      else if(answers.hidden)suggest(true)
      else highlight(selected)
    }else if(answers.hidden){
      suggest(true)
    }else{
      const at=buttons.indexOf(active as HTMLButtonElement)
      highlight(at<0?selected:(at+buttons.length+(command==='prev'?-1:1))%buttons.length)
    }
  }
  function display(original:boolean){
    reply.textContent=original?story:spoken
    reply.scrollTop=0
    recall.title=original?'Show latest reply':'Show first line'
    recall.setAttribute('aria-label',recall.title)
    recall.setAttribute('aria-pressed',String(original))
    overflow()
  }
  recall.onclick=()=>display(reply.textContent!==story)
  function layout(){
    const view=window.visualViewport,w=view?.width??innerWidth,h=view?.height??innerHeight
    frame.style.width=w+'px'
    frame.style.height=h+'px'
    frame.style.left=(view?.offsetLeft??0)+'px'
    frame.style.top=(view?.offsetTop??0)+'px'
    frame.classList.toggle('narrow',w<670)
    frame.classList.toggle('brief',w<795)
    frame.classList.toggle('short',h<512)
    frame.classList.toggle('tight',h<300)
    if(h<260&&root.activeElement===input)input.scrollIntoView({block:'nearest'})
    input.placeholder=w<360?'Reply…':w<470?'Say something…':'Talk to '+speaker.textContent+'…'
  }
  function focusInput(){input.focus({preventScroll:true})}
  function expand(expanded:boolean,moveFocus=true){
    form.hidden=!expanded
    fold.setAttribute('aria-expanded',String(expanded))
    fold.title=expanded?'Minimise conversation':'Write a reply'
    fold.setAttribute('aria-label',fold.title)
    frame.classList.toggle('folded',!expanded)
    if(!host.hidden)overflow()
    if(!moveFocus)return
    if(expanded)compose()
    else fold.focus({preventScroll:true})
  }
  fold.onclick=()=>{dictation.cancel();autoFolded=false;expand(!!form.hidden)}
  // A performance can arrive several seconds after its caption. Leave a
  // draft, IME session or in-progress reading alone. Reopen only if the
  // player hasn't already chosen how to leave the panel.
  function performing(active:boolean){
    if(host.hidden)return
    frame.classList.toggle('performing',active)
    if(active){
      if(form.hidden||answers.contains(root.activeElement)||input.value||composing||busy||recording||transcribing||root.activeElement===reply||root.activeElement===more)return
      autoFolded=true
      expand(false,form.contains(root.activeElement))
    }else if(autoFolded){
      autoFolded=false
      // Don't pop a mobile keyboard back up after the last step.
      expand(true,root.activeElement===fold&&matchMedia('(pointer:fine)').matches)
    }
  }
  get('button.close').onclick=close
  function setVoiced(value:boolean){
    voiced=value
    voice.setAttribute('aria-pressed',String(voiced))
    voice.title=voiced?'Turn voice off':'Turn voice on'
  }
  voice.onclick=()=>{
    setVoiced(!voiced)
    onVoice(voiced)
  }
  function ready(){
    submit.disabled=busy||recording||transcribing||!input.value.trim()
    mic.disabled=busy
    // Picking an action cancels the pending turn before it advances the story.
    guide.disabled=recording||transcribing
    for(const button of buttons)button.disabled=guide.disabled
    input.readOnly=recording||transcribing
  }
  function status(text:string){
    if(!host.hidden){
      statusLine.textContent=text
      statusLine.title=text
    }
  }
  function pending(){
    if(host.hidden||busy)return
    busy=true
    ready()
    status('')
    form.setAttribute('aria-busy','true')
  }
  function show(text:string,label:string){
    if(host.hidden)return
    busy=false
    form.removeAttribute('aria-busy')
    spoken=text
    recall.hidden=story===text
    display(false)
    status(label)
    ready()
  }
  // Connection errors are never a line spoken by the resident. Keep the
  // previous caption and restore the question unless a new draft replaced it.
  function retry(message:string){
    if(host.hidden)return
    busy=false
    form.removeAttribute('aria-busy')
    if(!input.value&&!composing)input.value=message
    status('No reply came through. Try again or choose a reply.')
    ready()
  }
  form.onsubmit=e=>{
    e.preventDefault()
    const message=input.value.slice(0,input.maxLength).trim()
    if(host.hidden||busy||recording||transcribing||composing||form.hidden||!message)return
    input.value=''
    pending()
    if(root.activeElement!==mic)focusInput()
    send(message)
  }
  input.oninput=ready
  input.addEventListener('compositionstart',()=>{composing=true})
  input.addEventListener('compositionend',()=>{composing=false})
  // Leave long replies readable even in the folded view and over a mobile
  // keyboard. Advancing by full lines keeps the next sentence intact.
  function overflow(){
    const scroll=reply.scrollHeight-reply.clientHeight
    reply.tabIndex=scroll>1?0:-1
    more.hidden=scroll<=1
    const last=scroll-reply.scrollTop<2
    more.classList.toggle('last',last)
    more.title=last?'Start of reply':'Read more'
    more.setAttribute('aria-label',more.title)
  }
  function readPage(direction:number){
    const line=parseFloat(getComputedStyle(reply).lineHeight)
    reply.scrollTop+=direction*line*Math.max(1,Math.floor(reply.clientHeight/line))
    overflow()
  }
  more.onclick=()=>{if(more.classList.contains('last')){reply.scrollTop=0;overflow()}else readPage(1)}
  reply.addEventListener('scroll',overflow)
  const resize=new ResizeObserver(overflow)

  // Catch keys on the way down if a tap has blurred the editor. Inside the
  // shadow tree let native input, selection and IME events finish first.
  function key(e:KeyboardEvent){
    const inside=e.composedPath().includes(host)
    if(e.isComposing||e.keyCode===229||composing){
      if(!inside)e.stopImmediatePropagation()
      return
    }
    // A held walk or interact key can keep repeating after focus moves
    // from the world into the editor. Accept repeats only from this page.
    if(e.repeat&&!freshKeys.has(e.code)){
      e.preventDefault()
      e.stopImmediatePropagation()
      return
    }
    freshKeys.add(e.code)
    if(e.key==='Escape'){
      e.preventDefault()
      e.stopImmediatePropagation()
      if(!e.repeat)control('back')
    }else if(!more.hidden&&!e.ctrlKey&&!e.metaKey&&!e.altKey&&(e.key==='PageUp'||e.key==='PageDown')){
      e.preventDefault()
      e.stopImmediatePropagation()
      readPage(e.key==='PageUp'?-1:1)
    }else if(e.key==='Tab'){
      const items=[...root.querySelectorAll<HTMLElement>('input:enabled,button:enabled,[tabindex="0"]')]
        .filter(el=>el.tabIndex>=0&&el.getClientRects().length)
      const i=items.findIndex(el=>el===root.activeElement)
      const next=i<0?(e.shiftKey?items.length-1:0):(i+(e.shiftKey?-1:1)+items.length)%items.length
      e.preventDefault()
      e.stopImmediatePropagation()
      items[next]?.focus({preventScroll:true})
      items[next]?.scrollIntoView({block:'nearest',inline:'nearest'})
    }else if(!e.ctrlKey&&!e.metaKey&&!e.altKey&&e.key==='/'&&root.activeElement!==input){
      e.preventDefault()
      e.stopImmediatePropagation()
      autoFolded=false
      expand(true,false)
      focusInput()
    }else if(!e.ctrlKey&&!e.metaKey&&!e.altKey&&!form.hidden&&e.key==='ArrowUp'&&
      (root.activeElement===input&&!input.value||root.activeElement===dialog||!inside)){
      e.preventDefault()
      e.stopImmediatePropagation()
      if(!e.repeat)suggest(true)
    }else if(root.activeElement!==input&&!form.hidden&&!answers.hidden&&!e.ctrlKey&&!e.metaKey&&!e.altKey&&
      (buttons.includes(root.activeElement as HTMLButtonElement)||root.activeElement===dialog||!inside)){
      const k=e.code
      if(!/^(Key[WASDE]|Arrow(Left|Right|Up|Down)|(Digit|Numpad)[1-9]|(Numpad)?Enter|Space)$/.test(k))return
      e.preventDefault()
      e.stopImmediatePropagation()
      if(e.repeat)return
      if(k.startsWith('Digit')||/^Numpad\d$/.test(k))buttons[Number(k.slice(-1))-1]?.click()
      else if(['KeyS','KeyD','ArrowRight','ArrowDown'].includes(k))control('next')
      else if(['KeyW','KeyA','ArrowLeft','ArrowUp'].includes(k))control('prev')
      else if(buttons.includes(root.activeElement as HTMLButtonElement))buttons[selected]?.click()
    }else if(!inside){
      e.stopImmediatePropagation()
      if(!e.ctrlKey&&!e.metaKey&&!e.altKey)e.preventDefault()
    }else if(e.key==='Enter'&&(e.repeat||e.ctrlKey||e.metaKey||e.altKey))e.preventDefault()
  }
  for(const type of ['keydown','keyup','keypress','pointerdown','pointerup','pointermove','pointercancel',
    'touchstart','touchmove','touchend','touchcancel','click','dblclick','mousedown','mouseup','mousemove',
    'wheel','contextmenu','submit']){
    host.addEventListener(type,e=>e.stopPropagation(),{passive:true})
  }
  function open(name:string,hint:string,choices:readonly string[],pick:(index:number)=>void){
    if(host.hidden)previous=document.activeElement instanceof HTMLElement?document.activeElement:null
    else events?.abort()
    dictation.cancel()
    events=new AbortController()
    const signal=events.signal
    story=hint
    selected=0
    freshKeys.clear()
    speaker.textContent=name
    answers.replaceChildren()
    buttons=(choices.length?choices:['Continue']).map((label,i)=>{
      const button=document.createElement('button')
      button.type='button'
      button.setAttribute('aria-keyshortcuts',String(i+1))
      const number=document.createElement('span')
      number.setAttribute('aria-hidden','true')
      number.textContent=String(i+1)
      button.append(number,document.createTextNode(label))
      button.onfocus=()=>{selected=i}
      button.onclick=()=>{
        if(host.hidden||form.hidden||answers.hidden||guide.disabled||buttons[i]!==button)return
        if(composing)return
        pick(i)
      }
      answers.append(button)
      return button
    })
    input.setAttribute('aria-keyshortcuts','/')
    mic.hidden=true
    void dictation.available(signal).then(ok=>{if(!signal.aborted)mic.hidden=!ok}).catch(()=>{})
    speaker.title=name
    input.value=''
    composing=false
    host.hidden=false
    layout()
    expand(true,false)
    show(hint,'')
    answers.scrollTop=0
    suggest(true,false)
    compose()
    resize.observe(reply)
    window.addEventListener('keydown',key,{capture:true,signal})
    window.addEventListener('keyup',e=>freshKeys.delete(e.code),{capture:true,signal})
    for(const type of ['keyup','keypress'])window.addEventListener(type,e=>{
      if(!e.composedPath().includes(host))e.stopImmediatePropagation()
    },{capture:true,signal})
    window.addEventListener('resize',layout,{signal})
    window.visualViewport?.addEventListener('resize',layout,{signal})
    window.visualViewport?.addEventListener('scroll',layout,{signal})
  }
  function hide(){
    if(host.hidden)return
    events?.abort()
    dictation.cancel()
    buttons=[]
    story=spoken=''
    answers.replaceChildren()
    events=undefined
    resize.disconnect()
    host.hidden=true
    autoFolded=false
    frame.classList.remove('performing')
    input.value=reply.textContent=statusLine.textContent=''
    if(previous?.isConnected)previous.focus({preventScroll:true})
    previous=null
  }
  return {open,highlight,control,pending,show,retry,status,hide,performing,setVoiced,get isOpen(){return !host.hidden},get voiced(){return voiced}}
}
