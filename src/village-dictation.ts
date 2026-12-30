type Callbacks={
  status:(message:string)=>void
  result:(text:string,send:boolean)=>void
  change:(active:boolean,busy:boolean)=>void
}

// SpeechRecognition defaults to remote processing on some browsers. Require
// both the on-device capability check and the local-only switch, or stay typed.
type Options={langs:string[],processLocally:true}
type Reader={
  processLocally:boolean,lang:string,continuous:boolean,interimResults:boolean,
  start():void,stop():void,abort():void,
  onstart:()=>void,onend:()=>void,onerror:(e:{error:string})=>void,
  onresult:(e:{results:ArrayLike<{0:{transcript:string},isFinal:boolean}>})=>void
}
type Speech={
  new():Reader
  available(options:Options):Promise<string>
  install?(options:Options):Promise<boolean>
}
export function createDictation({status,result,change}:Callbacks){
  const w=window as Window&{SpeechRecognition?:Speech,webkitSpeechRecognition?:Speech}
  const api=w.SpeechRecognition??w.webkitSpeechRecognition
  const options:Options={langs:['en-US'],processLocally:true}
  let ready=false,offer=false,confirmUntil=0
  let current:AbortController|undefined
  let finish=()=>{}
  async function available(signal:AbortSignal){
    if(!window.isSecureContext||!api?.available||!('processLocally' in api.prototype))return false
    const state=await api.available(options).catch(()=>'unavailable')
    if(signal.aborted)return false
    ready=state==='available'
    offer=!!api.install&&(state==='downloadable'||state==='downloading')
    return ready||offer
  }
  function cancel(){
    confirmUntil=0
    if(!current)return
    current.abort()
    current=undefined
    finish=()=>{}
    change(false,false)
    status('')
  }
  function start(){
    if(current||document.hidden||!api||!navigator.userActivation?.isActive)return
    if(!ready){
      if(!offer||!api.install)return
      if(Date.now()>confirmUntil){
        confirmUntil=Date.now()+8000
        return status('Tap again to install English dictation on this device.')
      }
      confirmUntil=0
      const install=current=new AbortController()
      change(false,true)
      status('Installing English dictation…')
      // The browser owns the download. Cancelling restores the keyboard
      // and discards a late install result without starting the microphone.
      const timeout=setTimeout(()=>{cancel();status('Select the microphone to check again.')},60000)
      install.signal.onabort=()=>clearTimeout(timeout)
      void (async()=>{
        let ok=false
        try{ok=await api.install!(options)&&!install.signal.aborted&&await available(install.signal)}
        catch{ /* A declined language pack leaves the keyboard available. */ }
        if(install.signal.aborted)return
        cancel()
        status(ok&&ready?'Tap the microphone to speak.':'Dictation unavailable. You can still type.')
      })()
      return
    }
    const session=current=new AbortController(),{signal}=session
    const close=(message:string)=>{if(!signal.aborted){cancel();status(message)}}
    try{
      const reader=new api()
      reader.processLocally=true
      if(reader.processLocally!==true)return close('On-device dictation unavailable.')
      reader.lang=options.langs[0]
      reader.continuous=reader.interimResults=true
      let quiet=0,deadline=0,words='',send=false,stopping=false,final=false
      const stop=(auto:boolean)=>{
        if(signal.aborted||stopping)return
        stopping=true
        send=auto
        clearTimeout(quiet)
        clearTimeout(deadline)
        change(false,true)
        status('Finishing dictation…')
        deadline=setTimeout(()=>close('Dictation timed out. Try typing your reply.'),4000)
        try{reader.stop()}catch{cancel()}
      }
      finish=()=>stop(false)
      signal.onabort=()=>{
        clearTimeout(quiet)
        clearTimeout(deadline)
        reader.abort()
      }
      document.addEventListener('visibilitychange',()=>{if(document.hidden)cancel()},{signal})
      window.addEventListener('pagehide',cancel,{signal})
      window.addEventListener('jima:portrait',cancel,{signal})
      reader.onstart=()=>{
        if(signal.aborted||stopping)return
        clearTimeout(deadline)
        deadline=setTimeout(finish,12000)
        status('Listening on this device… Pause for 3 seconds to send, or stop to edit.')
      }
      reader.onresult=({results})=>{
        if(signal.aborted)return
        const parts=Array.from(results)
        words=parts.map(r=>r[0].transcript.trim()).join(' ').trim()
        final=parts.every(r=>r.isFinal)
        clearTimeout(quiet)
        if(words&&!stopping)quiet=setTimeout(()=>stop(true),3000)
      }
      reader.onerror=e=>close(e.error==='not-allowed'?'Microphone access denied. You can still type.':
        e.error==='no-speech'?'No speech detected. Try again or type your reply.':'Dictation unavailable. You can still type.')
      reader.onend=()=>{
        if(signal.aborted)return
        if(document.hidden)return cancel()
        if(!words)return close('No speech detected. Try again or type your reply.')
        cancel()
        result(words,send&&final)
      }
      deadline=setTimeout(()=>close('Microphone request timed out.'),30000)
      change(true,false)
      status('Waiting for microphone access…')
      reader.start()
    }catch{close('On-device dictation unavailable. You can still type.')}
  }
  return {start,finish:()=>finish(),cancel,available}
}
