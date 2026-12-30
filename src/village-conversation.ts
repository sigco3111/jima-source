import type {FolkActor} from './folk-types.ts'
import {chatModel,voiceModel} from './edge-options.ts'
import {residentRequest} from './resident-request.ts'
import {havenNames} from './haven-cast.ts'
import {villageTalkUI} from './village-talk-ui.ts'
import {villageMemory,type ConversationFacts,type Reply} from './village-memory.ts'
import {conversationMotion} from './conversation-motion.ts'
import type {ResidentVoice} from './resident-voice.ts'

type Options={
  news:ReturnType<typeof import('./arrival-news.ts').arrivalNews>
  cast:readonly FolkActor[],busyAtHelm:()=>boolean,facts:(id:number)=>ConversationFacts,
  voice:ResidentVoice,calm:()=>boolean
}

export function villageConversation({cast,busyAtHelm,facts,voice,calm,news}:Options){
  const memory=villageMemory(cast.length,news)
  const roster=new Set(havenNames)
  let id=-1,request:AbortController|undefined,hiddenTurn=false
  let queued:{reply:Reply,seconds:number,voiced:boolean,started:boolean}|undefined
  let playing=false
  let offer:{greeting:string,choices:string[],pick:(index:number)=>void}|undefined
  let authored='',engaged=false,endPage:(()=>void)|undefined
  const ui=villageTalkUI(message=>{void send(message)},()=>endPage?.(),enableVoice,cancel)
  function localStatus(){
    const chat=chatModel.status,spoken=voice.enabled&&!voice.muted?voiceModel.status:'off'
    if(chat==='retry'||spoken==='retry'){
      const name=chat==='retry'?spoken==='retry'?'Chat and voices':'Chat':'Voices'
      return name+' unavailable · Retry in Settings → On-device AI'
    }
    if(chat==='loading')return spoken==='loading'?'Loading chat and voices…':'Loading chat…'
    if(spoken==='loading')return 'Loading voices…'
    if(chat==='off')return 'Chat model off · Settings → On-device AI'
    return ''
  }
  let initial=''
  function enableVoice(enabled:boolean){
    initial=''
    voice.setEnabled(enabled)
    ui.status(!enabled?'Captions only':voice.muted?'Game sound is muted.':'Voice on for the next reply')
  }
  function cancel(){
    request?.abort()
    request=undefined
    voice.stop()
    if(id>=0){cast[id].speakFor(0);if(engaged)cast[id].interrupt()}
    queued=undefined
    if(playing)ui.performing(false)
    playing=false
  }
  function close(){
    if(id<0)return
    cancel()
    if(engaged)cast[id].converse(false)
    memory.leave(id)
    id=-1
    engaged=false
    endPage=undefined
    offer=undefined
    ui.hide()
  }
  // The resident owns the available actions. Only an explicit request can
  // accept one. The language model has no authority over the playthrough.
  let activity:ConversationFacts['activity']
  function open(index:number,greeting:string,choices:string[],pick:(i:number)=>void,end:()=>void){
    if(!cast[index]?.awake||!roster.has(havenNames[index]))return false
    id=index
    authored=greeting
    offer={greeting,choices,pick}
    endPage=end
    activity=facts(index).activity
    ui.setVoiced(voice.enabled)
    ui.open(havenNames[id],greeting,choices,pick)
    initial=localStatus()
    if(initial)ui.status(initial)
    return true
  }
  async function send(message:string){
    initial=''
    if(id<0)return
    if(offer){
      const index=residentRequest(id,offer.greeting,offer.choices,message)
      // After an intervening question, a bare yes is no longer consent.
      offer.greeting=''
      if(index!==undefined){offer.pick(index);return}
    }
    cancel()
    if(!engaged&&!(id===0&&busyAtHelm())){
      cast[id].converse(true)
      engaged=true
    }
    request=new AbortController()
    hiddenTurn=document.hidden
    const {signal}=request,actor=havenNames[id],a=cast[id],world={...facts(id),activity}
    let answered=false
    try{
      const memoryLine=memory.memory(id,message,world)
      if(!memoryLine){
        ui.status(localStatus()||actor+' is thinking…')
        // Preserve the cancellation point before preparing a new turn.
        await Promise.resolve()
        if(signal.aborted)return
      }
      // Limit the UTF-8 context to 4 KiB. Drop
      // whole older pairs before touching the current message or story.
      const turn={actor,message,...memory.context(id,world,authored,message)}
      while(turn.history.length&&new TextEncoder().encode(JSON.stringify(turn)).length>4096)
        turn.history.shift()
      const r=memoryLine??await (await import('./edge-reply.ts')).edgeReply({...turn,voyage:world.voyage},signal)
      if(signal.aborted)return
      // Grounded arrival and unfamiliar-word lines count as heard turns.
      // Protected story answers and error text stay out of memory.
      if(memoryLine||r.grounded)memory.accept(id,message,r,!!memoryLine)
      else memory.pause(id,message,world)
      const label=memoryLine?(r.action==='talk'?'A memory from the night watch':'Personal details cleared'):
        r.action!=='talk'&&calm()?'Reduced motion is on':''
      const preparing=voice.enabled&&!voice.muted
      ui.show(r.reply,label||localStatus()||(preparing?'Preparing voice…':''))
      answered=true
      // Voice drives the face directly from the mixer clock. Only a
      // caption-only reply needs a reading timer to pace the gesture.
      const spoken=hiddenTurn?0:await voice.say(actor,r.reply,signal)
      if(signal.aborted||hiddenTurn)return
      if(preparing&&!label)ui.status(localStatus())
      const seconds=spoken||Math.min(8,Math.max(1.1,.28+r.reply.length/18))
      if(!spoken){
        a.speakFor(seconds)
        if(!label&&voice.enabled&&!voice.muted)ui.status(localStatus()||'Voice unavailable · Captions only')
      }
      if(engaged&&!calm())queued={reply:r,seconds,voiced:!!spoken,started:false}
    }catch{
      if(signal.aborted)return
      if(answered){ui.status('Captions only');return}
      memory.pause(id)
      ui.retry(message)
    }
  }
  function tick(_time:number,dt:number){
    if(id<0)return
    const a=cast[id]
    if(initial&&initial!==localStatus()){
      initial=localStatus()
      ui.status(initial)
    }
    if(!a.awake){endPage?.();return}
    if((queued||playing)&&(calm()||hiddenTurn||id===0&&busyAtHelm())){
      queued=undefined
      a.interrupt()
      if(playing)ui.performing(false)
      playing=false
      return
    }
    if(playing&&!a.performing){playing=false;ui.performing(false);ui.status('')}
    if(!queued||dt<=0||document.hidden)return
    const line=queued
    line.seconds=Math.max(0,line.seconds-dt)
    // The mixer can finish before the simulation clock (or be muted).
    // Release the phrase promptly instead of gesturing through silence.
    if(line.started&&line.voiced&&!voice.busy&&a.performing)a.interrupt()
    // Let an interrupted arm return before the next phrase takes over.
    // Keep the complete caption visible until the spoken line finishes.
    if(a.performing)return
    try{
      if(line.voiced?voice.busy:line.seconds>0){
        if(!line.started&&line.seconds>0){
          a.perform(conversationMotion(line.reply,activity,line.seconds))
          line.started=true
        }
        return
      }
      queued=undefined
      if(line.reply.action==='talk')return
      a.perform(conversationMotion(line.reply,activity))
      playing=true
      ui.status('')
      ui.performing(true)
    }catch{queued=undefined;ui.status('That movement didn’t come through. You can keep talking.')}
  }
  document.addEventListener('visibilitychange',()=>{
    if(document.hidden&&id>=0)hiddenTurn=true
  })
  return {open,close,highlight:ui.highlight,control:ui.control,tick,get isOpen(){return id>=0},record:memory.record,
    restore(data?:unknown){close();memory.restore(data)}}
}
