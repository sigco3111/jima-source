// The model preference belongs to this device, independent of the voyage.
type Engine={warmup():Promise<void>,stopModel():void}
type State='off'|'loading'|'ready'|'retry'
export function option(key:string,load:()=>Promise<Engine>){
  const listeners=new Set<()=>void>()
  function notify(){for(const done of listeners)done()}
  let state:State='off',generation=0,engine:Engine|undefined
  const save=(on:boolean)=>{
    try{localStorage.setItem(key,on?'on':'off')}catch{}
  }
  async function start(){
    const id=++generation
    state='loading'
    try{
      // Let the game cache claim the tab so both workers can store their
      // runtime on first launch. Still work online if storage is blocked.
      const sw=navigator.serviceWorker
      if(sw&&!sw.controller){
        await new Promise<void>(resolve=>{
          const timer=setTimeout(done,8000)
          function done(){
            sw.removeEventListener('controllerchange',done)
            clearTimeout(timer)
            resolve()
          }
          sw.addEventListener('controllerchange',done)
        })
        if(generation!==id)return
      }
      const mod=await load()
      if(generation!==id)return
      engine=mod
      await mod.warmup()
      if(id===generation)state='ready'
    }catch{
      if(id===generation){
        state='retry'
        engine?.stopModel()
      }
    }finally{
      if(id===generation)notify()
    }
  }
  function enable(){
    if(state==='ready'||state==='loading')return
    save(true)
    void start()
  }
  return {
    get status(){return state},
    restore(defaultOn=true){
      if(state!=='off')return
      let saved:string|null=null
      try{saved=localStorage.getItem(key)}catch{}
      if(saved==='on'||(saved===null&&defaultOn))void start()
    },
    enable,
    wait(signal:AbortSignal,timeout:number):Promise<boolean>{
      if(signal.aborted||state!=='loading')return Promise.resolve(!signal.aborted&&state==='ready')
      return new Promise(resolve=>{
        const timer=setTimeout(done,timeout)
        function done(){
          clearTimeout(timer)
          signal.removeEventListener('abort',done)
          listeners.delete(done)
          resolve(!signal.aborted&&state==='ready')
        }
        listeners.add(done)
        signal.addEventListener('abort',done,{once:true})
      })
    },
    toggle(){
      if(state==='loading'||state==='ready'){
        generation++
        state='off'
        save(false)
        engine?.stopModel()
        notify()
      }else enable()
    }
  }
}
export const chatModel=/* @__PURE__ */ option('jima.browser.chat',()=>import('./edge-chat.ts'))
export const voiceModel=/* @__PURE__ */ option('jima.browser.kokoro',()=>import('./edge-kokoro.ts'))
export function restoreModel(voices=false){chatModel.restore(false);voiceModel.restore(voices)}
