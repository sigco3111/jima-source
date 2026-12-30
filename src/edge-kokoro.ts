// A single CPU worker owns the English checkpoint and all cast profiles.
async function runCast(){
  try{
    const cdn='https://cdn.jsdelivr.net/npm/'
    const {KokoroTTS,env}=await import(cdn+'kokoro-js@1.2.1/dist/kokoro.web.js')
    // Identical ORT distribution to the chat runtime. Reuse its cache.
    env.wasmPaths=cdn+'@huggingface/transformers@3.8.1/dist/'
    const name='onnx-community/Kokoro-82M-v1.0-ONNX'
    const root='https://huggingface.co/'+name+'/resolve/'
    const pinned=root+'1939ad2a8e416c0acfeecc08a694d14ef25f2231/'
    const remote=fetch.bind(self)
    // kokoro-js exposes no revision setting. Pin the requests within this
    // worker only. No player dialogue or game state enters these URLs.
    self.fetch=(input,init)=>{
      const url=input instanceof Request?input.url:String(input)
      if(url.startsWith(root+'main/'))return remote(url.replace(root+'main/',pinned),
        {...init,credentials:'omit',referrerPolicy:'no-referrer'})
      return remote(input,init)
    }

    // Keep the same English lead, secondary voice, share and pace as
    // the animation pipeline. The colour is blended at the model's
    // full 256-value conditioning row for this specific phoneme length.
    const cast:Record<string,[string,string,number,number]>={
      Nao:['af_bella','af_heart',.44,.91],
      Rin:['bf_emma','af_sky',.39,.975],
      Isao:['am_michael','am_puck',.21,.955],
      Kei:['am_puck','am_echo',.27,.97],
      Mio:['af_bella','af_nova',.18,.97],
      Orin:['bm_george','bm_lewis',.22,.96],
      Suzu:['af_sarah','af_jessica',.20,1.02],
      Nagi:['am_fenrir','am_liam',.18,1.03],
      Teo:['bm_daniel','bm_fable',.16,1.02],
      Aya:['bf_isabella','bf_emma',.16,.99],
      Kinu:['bf_isabella','bf_alice',.26,.97],
      Yohei:['am_eric','am_michael',.20,1.02],
      Haru:['af_kore','af_sarah',.43,.96],
      Sora:['am_echo','am_fenrir',.40,1.01],
      Masa:['am_onyx','am_fenrir',.29,.97],
      Ume:['bf_emma','bf_alice',.44,.95],
      Yori:['af_sky','af_bella',.27,1.01],
      Sena:['af_nova','af_aoede',.34,1.03],
      Ryo:['am_liam','am_onyx',.35,.98],
      Fumi:['af_alloy','af_sarah',.26,.955],
      Taku:['bm_lewis','bm_daniel',.24,1.01],
      Chika:['af_alloy','af_heart',.31,.99],
      Jiro:['am_puck','am_fenrir',.46,1.04],
      Asa:['bf_alice','bf_lily',.40,.95],
      Jin:['bm_daniel','bm_george',.45,.97],
      Mei:['bf_lily','bf_emma',.19,1.05],
      Shun:['am_michael','am_echo',.43,1.01],
      Ami:['af_bella','af_kore',.42,.98],
      Gen:['am_santa','am_michael',.21,.96],
      Maki:['af_jessica','af_sarah',.18,.97],
      Kota:['bm_george','bm_fable',.38,1.01],
      Ena:['af_heart','af_sky',.47,1.06],
      Riku:['am_fenrir','am_eric',.41,.98],
      Sumire:['af_sarah','af_nova',.44,1.00],
      Iori:['bm_fable','bm_lewis',.30,1.04],
      Yuna:['af_sky','af_alloy',.40,1.04],
      Eiji:['am_eric','am_puck',.36,1.02],
      Tomo:['bm_lewis','bm_george',.46,.94],
      Rei:['bf_lily','bf_isabella',.44,.98],
      Ken:['am_echo','am_onyx',.41,.97],
      Minato:['am_liam','am_puck',.29,1.05],
      Hana:['af_river','af_heart',.44,1.00],
      Yuki:['af_alloy','af_sarah',.46,.94],
      Goro:['am_onyx','am_santa',.36,.95],
      Kaede:['af_nova','af_heart',.28,.98],
      Akio:['bm_fable','bm_daniel',.41,.99],
    }
    const profiles=new Map<string,Float32Array>()
    const voices=[...new Set(Object.values(cast).flatMap(([lead,tint])=>[lead,tint]))]
    const cache=await caches.open('kokoro-voices').catch(()=>undefined)
    async function readVoices(){
      for(let v;(v=voices.pop());){
        const key=root+'main/voices/'+v+'.bin'
        const size=510*256*4
        const hit=await cache?.match(key).catch(()=>undefined)
        let bytes=hit?.ok?await hit.arrayBuffer().catch(()=>undefined):undefined
        if(bytes?.byteLength!==size){
          if(hit)await cache?.delete(key).catch(()=>{})
          const response=await fetch(key)
          if(!response.ok)throw Error('Missing voice')
          bytes=await response.arrayBuffer()
          if(bytes.byteLength!==size)throw Error('Invalid voice')
          await cache?.put(key,new Response(bytes)).catch(()=>{})
        }
        profiles.set(v,new Float32Array(bytes))
      }
    }
    const [tts]=await Promise.all([KokoroTTS.from_pretrained(name,{dtype:'q8',device:'wasm'}),
      readVoices(),readVoices(),readVoices(),readVoices()])
    const model=tts.model
    let alternate:Float32Array,share=0
    tts.model=(input:{style:{data:Float32Array},input_ids:{dims:number[]}})=>{
      const offset=Math.min(509,Math.max(0,input.input_ids.dims.at(-1)!-2))*256
      const style=input.style.data
      for(let i=0;i<style.length;i++)style[i]+=(alternate[offset+i]-style[i])*share
      return model(input)
    }
    let work=Promise.resolve(),latest=0
    self.onmessage=({data:{id,actor,text}}:MessageEvent<{id:number,actor:string,text:string}>)=>{
      latest=id
      if(!text)return
      work=work.then(async()=>{
        if(latest!==id)return
        try{
          const [voice,tint,weight,speed]=cast[actor]
          alternate=profiles.get(tint)!
          share=weight
          const {audio}=await tts.generate(text,{voice,speed})
          if(latest!==id)return
          if(!(audio instanceof Float32Array)||audio.length>24000*32)throw Error('Invalid line')
          self.postMessage({id,audio},{transfer:[audio.buffer]})
        }catch{self.postMessage({id})}
      })
    }
    self.postMessage({ready:true})
  }catch{self.postMessage({failed:true})}
}

type Session={
  worker:Worker
  boot:Promise<void>
  reject:(error:Error)=>void
  ready:boolean
  replays:Map<string,Float32Array>
  pending?:(audio?:Float32Array)=>void
}
let session:Session|undefined,sequence=0
export function ready(){return session?.ready===true}
export function stopModel(){
  const old=session
  if(!old)return
  session=undefined
  old.worker.terminate()
  old.pending?.()
  old.reject(new Error('Local voice model stopped'))
}
export function warmup():Promise<void>{
  if(session)return session.boot
  const url=URL.createObjectURL(new Blob(['(',runCast.toString(),')()'],{type:'text/javascript'}))
  let worker:Worker
  try{
    worker=new Worker(url,{type:'module',name:'JIMA · Kokoro'})
  }catch(error){return Promise.reject(error)}
  finally{URL.revokeObjectURL(url)}
  let resolve!:()=>void,reject!:(error:Error)=>void
  const boot=new Promise<void>((yes,no)=>{resolve=yes;reject=no})
  const current:Session=session={worker,ready:false,boot,reject,replays:new Map()}
  function fail(){
    if(session!==current)return
    reject(new Error('Local voices unavailable'))
    stopModel()
  }
  const timer=setTimeout(fail,240000)
  worker.onerror=fail
  worker.onmessage=({data})=>{
    if(session!==current)return
    if(data.failed)fail()
    else if(data.ready){current.ready=true;resolve()}
    else if(data.id===sequence)current.pending?.(data.audio)
  }
  boot.then(()=>clearTimeout(timer),()=>clearTimeout(timer))
  return boot
}

export function renderLine(actor:string,text:string,signal:AbortSignal):Promise<Float32Array|undefined>{
  if(!session?.ready||signal.aborted)return Promise.resolve(undefined)
  const current=session
  current.pending?.()
  // Repeated greetings need no inference. Keep at most one minute of
  // speech in memory (~5.5 MiB) and never persist dialogue to disk.
  const key=actor+'\n'+text
  const cached=current.replays.get(key)
  if(cached){
    current.replays.delete(key)
    current.replays.set(key,cached)
    return Promise.resolve(cached)
  }
  const id=++sequence
  return new Promise(resolve=>{
    function finish(audio?:Float32Array){
      clearTimeout(timer)
      signal.removeEventListener('abort',cancel)
      current.pending=undefined
      if(audio?.length){
        current.replays.set(key,audio)
        let samples=0
        for(const clip of current.replays.values())samples+=clip.length
        for(const [name,clip] of current.replays){
          if(samples<=60*24000)break
          current.replays.delete(name)
          samples-=clip.length
        }
      }
      resolve(audio)
    }
    function cancel(){
      current.worker.postMessage({id:0})
      finish()
    }
    // Single-threaded WASM can take more than 15 seconds for a full reply.
    const timer=setTimeout(cancel,15000+text.length*200)
    current.pending=finish
    signal.addEventListener('abort',cancel,{once:true})
    current.worker.postMessage({id,actor,text})
  })
}
