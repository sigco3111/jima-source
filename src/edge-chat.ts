// Keep this function self-contained. The standalone player serializes it into
// a module worker so model loading and decoding never occupy the render loop.
async function runModel(){
  try{
    const base='https://cdn.jsdelivr.net/npm/@huggingface/transformers@3.8.1/dist/'
    const {env,pipeline,StoppingCriteria}=await import(base+'transformers.min.js')
    env.allowLocalModels=false
    env.useBrowserCache=true
    // Single-threaded WASM also works without cross-origin isolation. Avoid
    // competing with the game's WebGL scene for VRAM or the GPU command queue.
    env.backends.onnx.wasm.numThreads=1
    const model=await pipeline('text-generation','HuggingFaceTB/SmolLM2-135M-Instruct',{
      revision:'12fd25f77366fa6b3b4b768ec3050bf629380bac',dtype:'q8',device:'wasm'
    })
    let active=0
    let work=Promise.resolve()
    self.onmessage=({data:{id,prompt}}:MessageEvent<{id:number,prompt?:string}>)=>{
      if(!prompt&&active!==id)return
      active=prompt?id:0
      if(!prompt)return
      // One decoder at a time. Discard cancelled turns even if synthesis
      // resolves after the player has already moved to another character.
      work=work.then(async()=>{
        if(active!==id)return
        try{
          // Stop decoding at the first sentence boundary, instead of computing
          // another paragraph which the resident would never speak.
          const stop=new class extends StoppingCriteria{
            _call(rows:number[][]){
              return rows.map(row=>active!==id||/[.?!…]/.test(model.tokenizer.decode(row.slice(-1))))
            }
          }()
          const lines=prompt.split('\n')
          const role=lines.length>1?lines.shift()!:'Answer the visitor in character in a single short sentence.'

          const question=lines.join(' ').replace(/<\|[^|]*\|>/g,'').trim()
          const result=await model([
            {role:'system',content:role},
            {role:'user',content:question}
          ],{
            max_new_tokens:40,do_sample:false,repetition_penalty:1.12,
            return_full_text:false,stopping_criteria:stop
          })
          const turn=result[0].generated_text.at(-1)
          let text=turn.role==='assistant'?turn.content.trim():''
          // The small instruction model sometimes answers as an assistant or
          // narrates the speaker in third person. Give only failed turns one
          // more try as a dialogue completion, with a local first-person example.
          const name=role.match(/^You are ([A-Za-z]+),/)?.[1]
          const missed=!/[.!?…]/.test(text)||/\b(?:japan\w*|as an? (?:ai|assistant)|misunderstanding|language model|cannot provide|great question|glad you asked)\b/i.test(text)
          if(active===id&&name&&(missed||text.startsWith(name+' '))){
            const scene=role.replace('You are '+name+', ',name+', ').replace('You live',name+' lives')
            const script=scene+'\nVisitor: Hello.\n'+name+': Oh! Good to see you.\nVisitor: '+question+'\n'+name+':'
            const retry=await model(script,{max_new_tokens:34,do_sample:false,repetition_penalty:1.12,
              return_full_text:false,stopping_criteria:stop})
            text=retry[0].generated_text.trim()
          }
          if(active===id)self.postMessage({id,text})
        }catch{
          if(active===id)self.postMessage({id,text:''})
        }
      })
    }
    self.postMessage({ready:true})
  }catch{
    self.postMessage({failed:true})
  }
}

type Session={
  worker:Worker
  ready:boolean
  boot:Promise<void>
  reject:(error:Error)=>void
  reply?:(text:string)=>void
}
let session:Session|undefined
let serial=0

export function ready(){return session?.ready===true}

export function stopModel(){
  ++serial
  const current=session
  if(!current)return
  session=undefined
  current.worker.terminate()
  current.reject(new Error('Local model stopped'))
  current.reply?.('')
}

// Loading policy lives in edge-options. Dialogue cannot initiate a download.
export async function warmup():Promise<void>{
  if(session)return session.boot
  const blob=new Blob(['(',runModel.toString(),')()'],{type:'text/javascript'})
  const url=URL.createObjectURL(blob)
  let worker:Worker
  try{
    worker=new Worker(url,{type:'module',name:'JIMA · conversation'})
  }catch(error){
    return Promise.reject(error)
  }finally{
    URL.revokeObjectURL(url)
  }
  let resolve!:()=>void,reject!:(error:Error)=>void
  const boot=new Promise<void>((yes,no)=>{resolve=yes;reject=no})
  const current:Session={worker,ready:false,boot,reject}
  session=current
  const timeout=setTimeout(fail,240000)
  function fail(){
    if(session!==current)return
    reject(new Error('Local language model unavailable'))
    stopModel()
  }
  worker.onerror=worker.onmessageerror=fail
  worker.onmessage=({data})=>{
    if(session!==current)return
    if(data.failed)fail()
    else if(data.ready){current.ready=true;resolve()}
    else if(data.id===serial)current.reply?.(data.text)
  }
  return boot.finally(()=>clearTimeout(timeout))
}

export async function generate(prompt:string,signal:AbortSignal):Promise<string>{
  signal.throwIfAborted()
  const current=session
  if(!current?.ready||!prompt.trim()||prompt.length>4096)return ''
  current.reply?.('')
  const id=++serial
  return new Promise<string>((resolve,reject)=>{
    const cancel=()=>{
      current.worker.postMessage({id})
      current.reply=undefined
      reject(signal.reason)
    }
    current.reply=text=>{
      signal.removeEventListener('abort',cancel)
      current.reply=undefined
      resolve(text.trim())
    }
    signal.addEventListener('abort',cancel,{once:true})
    current.worker.postMessage({id,prompt})
  })
}
