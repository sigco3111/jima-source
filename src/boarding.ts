import {unpack,type Packet,type Costume} from './cast-buffer.ts'
import {islanders,readLook,type Look} from './recipe.ts'
declare const __CAST_WORKER__:string

export function openWorker(background=false){
  const memory=(navigator as Navigator&{deviceMemory?:number}).deviceMemory??0
  if((!background&&(navigator.hardwareConcurrency<6||memory<8))||typeof __CAST_WORKER__==='undefined'||!__CAST_WORKER__)return
  const url=URL.createObjectURL(new Blob([__CAST_WORKER__],{type:'text/javascript'}))
  try{return new Worker(url,{name:'JIMA · backstage cast'})}
  finally{URL.revokeObjectURL(url)}
}

// A single optional fitting, independent of the four-resident opening
// roster. Only fitted patterns can be transferred. The journal stays on
// the main thread. The caller cancels stale requests when disembarking.
export function prepareRider(look:Look,ready:(stage?:Costume)=>void){
  if(look.outfit<6||look.outfit>9)return
  let worker:Worker|undefined
  function cancel(){
    if(!worker)return
    worker.onmessage=worker.onerror=worker.onmessageerror=null
    worker.terminate()
    worker=undefined
  }
  function finish(stage?:Costume){
    if(!worker)return
    cancel()
    ready(stage)
  }
  try{
    worker=openWorker()
    if(!worker)return
    worker.onerror=e=>{e.preventDefault();finish()}
    worker.onmessageerror=()=>finish()
    worker.onmessage=({data}:MessageEvent<Packet>)=>{
      let stage:Costume|undefined
      try{if(data?.id===0)stage=unpack(data.pieces)}catch{/* Refit on the main thread. */}
      finish(stage)
    }
    worker.postMessage({rider:readLook(look)})
    return cancel
  }catch{cancel()}
}

function screenState():'running'|'wait'|'stop'{
  if(document.hidden)return 'wait'
  const video=document.querySelector<HTMLVideoElement>('#crossing video')
  if(!video||video.paused||video.seeking||video.readyState<3)return 'wait'
  return video.getVideoPlaybackQuality?.().droppedVideoFrames?'stop':'running'
}

/** Warm immutable actor buffers at low duty on capable desktops while the
 * decoder owns the picture. Keep the native controls and renderer entirely
 * independent. Any unfinished slots fall back to normal character creation. */
export function boarding(open=openWorker,status=screenState){
  let worker:Worker|undefined,closed=false
  const ready=new Map<Look,Costume>()
  let next=0,due=4,waiting=false
  function stop(){
    if(worker)worker.onmessage=worker.onerror=worker.onmessageerror=null
    worker?.terminate()
    worker=undefined
    closed=true
  }
  function tick(seconds:number){
    if(closed||waiting||seconds<due)return
    try{
      const state=status()
      if(state==='wait')return
      if(state==='stop'){stop();return}
      if(!worker){
        worker=open()
        if(!worker){stop();return}
        worker.onerror=e=>{e.preventDefault();stop()}
        worker.onmessageerror=stop
        worker.onmessage=({data}:MessageEvent<Packet>)=>{
          if(data?.id!==next||!waiting){stop();return}
          try{ready.set(islanders[next],unpack(data.pieces))}
          catch{stop();return}
          waiting=false
          if(++next===islanders.length)stop()
        }
      }
      waiting=true
      due=seconds+9
      worker.postMessage(next)
    }catch{stop()}
  }
  // Called once before constructing or skipping to the island, never awaited.
  function collect(){
    stop()
    return (look:Look)=>{
      const result=ready.get(look)
      ready.delete(look)
      return result
    }
  }
  return {tick,collect,get finished(){return closed}}
}
