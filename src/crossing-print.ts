export interface Screen {
  native:boolean
  readonly position:number
  step(dt:number,captions:boolean):'fallback'|'hold'|'end'|'running'|'pending'
  draw(captions:boolean):void
  pause(value:boolean):void
  dispose():void
}
declare const __PUBLIC__:boolean

type Controls={
  sound:{readonly quiet:boolean}
  volume:number
  hold(value:boolean):void
  skip():void
  rewatch:boolean
}

// The loopback server advertises the print only when it has the local
// MP4 and its companion WebVTT. Never probe a host from the offline game.
export function crossingPrint(actions:Controls):Screen|undefined{
  const pages=typeof __PAGES__!=='undefined'&&__PAGES__
  if((typeof __PAGES__==='undefined'||!__PAGES__)&&typeof __PUBLIC__!=='undefined'&&__PUBLIC__)return
  if((!pages&&location.protocol!=='http:')||!document.querySelector('meta[name="jima-crossing"][content="4k"]'))return
  const video=document.createElement('video')
  // Do not reject the 1080p web encode based on support for 4K High 5.1.
  // Let the decoder inspect the actual media and handle errors below.
  if(!pages&&!video.canPlayType('video/mp4; codecs="avc1.640033, mp4a.40.2"'))return

  // Use the browser's native video plane. The hardware decoder can show
  // the original 24 fps image independently of game resolution and RAF.
  const words=document.createElement('div'),message=document.createElement('div')
  words.className='subtitles'
  words.lang='en'
  message.className='status'
  message.setAttribute('role','status')
  const {stage,dispose:removeOverlay}=filmOverlay(actions.rewatch,actions.skip,()=>{
    if(frozen&&!stopped)actions.hold(false)
  },video,words,message)
  video.controls=false
  video.tabIndex=-1
  video.playsInline=true
  video.disablePictureInPicture=true
  video.disableRemotePlayback=true
  video.preload='auto'
  video.volume=Math.min(1,Math.max(0,actions.volume))
  const track=document.createElement('track')
  track.kind='captions'
  track.srclang='en'
  track.label='English'
  track.src=pages?'./opening.vtt':'/opening.vtt'
  video.append(track)
  // Keep cues ticking even while captions are hidden. In-band MP4
  // subtitles can otherwise draw a second copy on some decoders.
  function tracks(){
    for(const item of Array.from(video.textTracks))
      item.mode=item===track.track?'hidden':'disabled'
  }
  video.textTracks.onaddtrack=tracks
  video.onloadedmetadata=tracks
  tracks()

  let serial=0,frozen=false,failed=false,stopped=false
  let last=0,waiting=0,cc=false
  function lettering(){
    const cue=track.track.activeCues?.[0] as VTTCue|undefined
    // The bulletin has a painted headline across the bottom of the frame.
    words.classList.toggle('bulletin',!!cue&&cue.startTime<10)
    words.textContent=cc?cue?.text??'':''
  }
  track.track.oncuechange=lettering
  function volume(){
    const quiet=actions.sound.quiet
    if(video.muted!==quiet)video.muted=quiet
  }
  volume()
  // Only begin() after Play or a replay request can construct this player.
  // Decode during the menu dissolve. Start sound once the title has faded.
  const review=new URLSearchParams(location.search)
  if(!pages&&!actions.rewatch&&review.has('crossing')&&review.has('dawn')){
    video.addEventListener('loadedmetadata',()=>{
      if(!stopped&&video.duration>96)video.currentTime=96
    },{once:true})
  }
  const source=pages?'./opening.mp4':'/opening.mp4'
  video.src=source
  let recovering=false
  function retry(){
    if(!recovering||stopped)return
    recovering=failed=false
    waiting=0
    stage.classList.remove('interrupted')
    message.replaceChildren()
    video.src=source
    if(last>0)video.addEventListener('loadedmetadata',()=>{
      if(!stopped)video.currentTime=last
    },{once:true})
    actions.hold(false)
  }
  function interrupted(){
    if(recovering)return
    recovering=true
    actions.hold(true)
    stage.classList.add('interrupted')
    const button=document.createElement('button')
    button.type='button'
    button.textContent='Retry film'
    button.onclick=e=>{e.stopPropagation();retry()}
    message.replaceChildren(button)
  }
  function pause(value:boolean){
    if(stopped)return
    if(recovering&&!value){retry();return}
    const ticket=++serial
    frozen=value
    if(frozen){video.pause();return}
    message.textContent=''
    if(!stage.isConnected)document.body.append(stage)
    volume()
    video.play().catch(error=>{
      if(stopped||ticket!==serial)return
      // A trusted tap on the film or the game's P shortcut resumes playback.
      if(error.name==='NotAllowedError'){
        actions.hold(true)
        message.textContent='Tap to play or press P'
      }
      else failed=true
    })
  }
  function draw(enabled:boolean){
    if(cc!==enabled){cc=enabled;lettering()}
    volume()
  }
  function step(dt:number,enabled:boolean){
    if(failed||video.error){
      if(!pages)return 'fallback'
      interrupted()
      return 'hold'
    }
    if(video.ended)return 'end'
    if(!frozen){
      if(video.readyState>=2&&video.currentTime!==last){
        last=video.currentTime
        waiting=0
      }else waiting+=dt
      if(pages){
        // Buffering is normal on mobile. Never swap in a different cut.
        if(waiting>25){interrupted();return 'hold'}
      }else if(waiting>6)return 'fallback'
    }
    draw(enabled)
    return video.readyState<2?'pending':frozen||waiting>.17?'hold':'running'
  }
  function dispose(){
    stopped=true
    removeOverlay()
    serial++
    video.pause()
    track.track.oncuechange=video.textTracks.onaddtrack=video.onloadedmetadata=null
    track.remove()
    video.removeAttribute('src')
    video.load()
  }
  // A failed decoder can reset currentTime before reporting the error.
  // Preserve the last presented timestamp for the fallback decision.
  return {native:true,step,draw,pause,dispose,get position(){return last}}
}

// The native print, embedded screening and real-time fallback share
// one input surface. Canvas sequences show through the clear stage.
export function filmOverlay(rewatch:boolean,onSkip:()=>void,resume:()=>void,...content:HTMLElement[]){
  const stage=document.createElement('section')
  stage.id='crossing'
  stage.setAttribute('aria-label','The Crossing')
  const style=document.createElement('style')
  style.textContent=filmStyle
  const skip=document.createElement('button')
  skip.type='button'
  skip.className='skip'
  skip.setAttribute('aria-label',rewatch?'Return to game':'Skip film')
  skip.setAttribute('aria-keyshortcuts','K Escape')
  skip.innerHTML=`<svg aria-hidden="true" viewBox="0 0 32 32" fill="currentColor">
    <path d="M6 8.5Q6 7.1 7.2 8l8.8 6.9V8.5Q16 7.1 17.2 8l9.2 7.1q1 .9 0 1.8L17.2 24q-1.2.9-1.2-.5v-6.4L7.2 24Q6 24.9 6 23.5Z"/>
  </svg>`
  if(!content.length)stage.style.background='transparent'
  stage.append(style,...content,skip)
  let idle=0,stopped=false
  // Playback, pause, cue changes and loading must never summon controls.
  // A wall-clock timer also fades the cursor while the movie is paused.
  function hide(){
    window.clearTimeout(idle)
    stage.classList.remove('show')
  }
  function reveal(){
    window.clearTimeout(idle)
    stage.classList.add('show')
    idle=window.setTimeout(hide,2200)
  }
  stage.onpointermove=e=>{if(e.pointerType!=='touch')reveal()}
  stage.onpointerleave=e=>{if(e.pointerType==='mouse')hide()}
  // While hidden the skip target cannot receive a tap. Require a new
  // contact on the revealed icon, even if the first touch landed over it.
  let revealing=false
  stage.onpointerdown=e=>{
    revealing=e.pointerType==='touch'&&!stage.classList.contains('show')&&!stage.classList.contains('interrupted')
    if(e.pointerType==='touch')reveal()
  }
  skip.onclick=e=>{
    e.stopPropagation()
    if(!stopped&&(!revealing||e.detail===0))onSkip()
  }
  stage.onclick=resume
  stage.onkeydown=e=>{
    if(e.code==='Space'||e.code==='Enter')e.stopPropagation()
  }
  return {stage,dispose(){
    stopped=true
    hide()
    stage.remove()
  }}
}

const filmStyle=`
#crossing{position:fixed;inset:0;z-index:10;background:#06111a;color:#fff8e6;font:16px/1.3 Georgia,serif;cursor:none;touch-action:manipulation;user-select:none}
#crossing video{width:100%;height:100%;object-fit:cover;object-position:50% 50%;display:block;pointer-events:none}
#crossing video::-webkit-media-controls{display:none!important}
#crossing .subtitles,#crossing .status{position:absolute;left:50%;transform:translateX(-50%);box-sizing:border-box;max-width:calc(94% - env(safe-area-inset-left) - env(safe-area-inset-right));width:max-content;text-align:center;white-space:pre-line;pointer-events:none}
#crossing .subtitles{bottom:max(9%,calc(env(safe-area-inset-bottom) + 74px));font:600 clamp(16px,2.9vmin,40px)/1.28 system-ui,sans-serif;background:#07151dda;padding:.16em .58em .24em;border-radius:5px}
#crossing .subtitles:empty{display:none}
#crossing .subtitles.bulletin{bottom:auto;top:max(5%,env(safe-area-inset-top))}
#crossing .status{top:48%;text-shadow:0 1px 6px #000}
#crossing.show,#crossing.interrupted{cursor:default}
#crossing.interrupted .skip{opacity:1;pointer-events:auto}
#crossing.interrupted .status button{pointer-events:auto;background:#09252b;color:#fff2d2;border:1px solid #ffe2a9;border-radius:30px;font:inherit;padding:.8em 2em;cursor:pointer}
#crossing .skip{
  --edge:clamp(14px,3.4vmin,40px);
  position:absolute;right:calc(var(--edge) + env(safe-area-inset-right));bottom:calc(var(--edge) + env(safe-area-inset-bottom));
  display:grid;place-items:center;box-sizing:border-box;width:48px;height:48px;padding:0;
  border-radius:50%;border:1px solid #ffe2a9b8;background:#09252bba;color:#fff2d2;
  box-shadow:0 2px 8px #04141b57,inset 0 0 0 3px #0c283357;
  opacity:0;pointer-events:none;cursor:pointer;transition:opacity .24s,background-color .15s
}
#crossing .skip svg{width:26px;height:26px;pointer-events:none}
#crossing.show .skip,#crossing .skip:focus-visible{opacity:1;pointer-events:auto}
#crossing .skip:hover,#crossing .skip:focus-visible{background:#113c41ed;border-color:#ffdc90}
#crossing .skip:focus-visible{outline:2px solid #fff4ce;outline-offset:4px}
@media(prefers-reduced-motion:reduce){#crossing .skip{transition:none}}
@media(max-height:440px){#crossing .subtitles:not(.bulletin){bottom:max(4%,env(safe-area-inset-bottom));max-width:calc(100% - 148px)}}
`
