import {test} from 'node:test'
import assert from 'node:assert/strict'
import {option} from '../src/edge-options.ts'
import {phrases} from '../src/edge-voice.ts'

test('first visit loads the cast, honours turning it off and restores retries',async t=>{
  const data=new Map<string,string>()
  const original=Object.getOwnPropertyDescriptor(globalThis,'localStorage')
  Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{
    getItem:(key:string)=>data.get(key)??null,
    setItem:(key:string,value:string)=>data.set(key,value)
  }})
  t.after(()=>{
    if(original)Object.defineProperty(globalThis,'localStorage',original)
    else Reflect.deleteProperty(globalThis,'localStorage')
  })
  let calls=0,fail=false
  const create=()=>option('voice',async()=>({
    async warmup(){calls++;if(fail)throw Error('offline')},stopModel(){}
  }))
  const signal=new AbortController().signal
  const voice=create()
  voice.restore()
  voice.restore()
  assert.ok(await voice.wait(signal,100))
  assert.equal(calls,1)
  voice.toggle()
  const saved=create()
  saved.restore()
  assert.equal(saved.status,'off')
  fail=true
  saved.enable()
  assert.equal(await saved.wait(signal,100),false)
  assert.equal(saved.status,'retry')
  fail=false
  saved.toggle()
  assert.ok(await saved.wait(signal,100))
  assert.equal(calls,3)
})

test('cancelling a line does not cancel model startup and disabling releases waiters',async()=>{
  const model=option('chat',async()=>({warmup:()=>new Promise<void>(()=>{}),stopModel(){}}))
  model.enable()
  const controller=new AbortController()
  const line=model.wait(controller.signal,1000)
  controller.abort()
  assert.equal(await line,false)
  assert.equal(model.status,'loading')
  const next=model.wait(new AbortController().signal,1000)
  model.toggle()
  assert.equal(await next,false)
  assert.equal(model.status,'off')
})

test('Kokoro delivers the first thought early without clipping a later sentence',()=>{
  const text='I know every face in Haven. Where did you… Oh, you’re soaked. Are you hurt? I’m Nao.'
  const parts=phrases(text)
  assert.equal(parts[0],'I know every face in Haven.')
  assert.equal(parts.join(' '),text)
  assert.deepEqual(phrases('Oh! You came back.'),['Oh! You came back.'])
})
