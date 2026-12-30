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
        return status('다시 눌러 이 기기에 영어 받아쓰기를 설치하세요.')
      }
      confirmUntil=0
      const install=current=new AbortController()
      change(false,true)
      status('영어 받아쓰기 설치 중…')
      // The browser owns the download. Cancelling restores the keyboard
      // and discards a late install result without starting the microphone.
      const timeout=setTimeout(()=>{cancel();status('마이크를 선택해 다시 확인하세요.')},60000)
      install.signal.onabort=()=>clearTimeout(timeout)
      void (async()=>{
        let ok=false
        try{ok=await api.install!(options)&&!install.signal.aborted&&await available(install.signal)}
        catch{ /* A declined language pack leaves the keyboard available. */ }
        if(install.signal.aborted)return
        cancel()
        status(ok&&ready?'마이크를 눌러 말하세요.':'받아쓰기를 쓸 수 없습니다. 직접 입력해도 됩니다.')
      })()
      return
    }
    const session=current=new AbortController(),{signal}=session
    const close=(message:string)=>{if(!signal.aborted){cancel();status(message)}}
    try{
      const reader=new api()
      reader.processLocally=true
      if(reader.processLocally!==true)return close('기기 내 받아쓰기를 쓸 수 없습니다.')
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
        status('받아쓰기 마무리 중…')
        deadline=setTimeout(()=>close('받아쓰기 시간이 초과됐습니다. 답변을 입력해 보세요.'),4000)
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
        status('이 기기에서 듣는 중… 3초 멈추면 보내고, 멈추면 고칠 수 있습니다.')
      }
      reader.onresult=({results})=>{
        if(signal.aborted)return
        const parts=Array.from(results)
        words=parts.map(r=>r[0].transcript.trim()).join(' ').trim()
        final=parts.every(r=>r.isFinal)
        clearTimeout(quiet)
        if(words&&!stopping)quiet=setTimeout(()=>stop(true),3000)
      }
      reader.onerror=e=>close(e.error==='not-allowed'?'마이크 접근이 거부됐습니다. 직접 입력해도 됩니다.':
        e.error==='no-speech'?'말소리가 감지되지 않았습니다. 다시 하거나 답변을 입력하세요.':'받아쓰기를 쓸 수 없습니다. 직접 입력해도 됩니다.')
      reader.onend=()=>{
        if(signal.aborted)return
        if(document.hidden)return cancel()
        if(!words)return close('말소리가 감지되지 않았습니다. 다시 하거나 답변을 입력하세요.')
        cancel()
        result(words,send&&final)
      }
      deadline=setTimeout(()=>close('마이크 요청 시간이 초과됐습니다.'),30000)
      change(true,false)
      status('마이크 접근을 기다리는 중…')
      reader.start()
    }catch{close('기기 내 받아쓰기를 쓸 수 없습니다. 직접 입력해도 됩니다.')}
  }
  return {start,finish:()=>finish(),cancel,available}
}
