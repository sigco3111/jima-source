import {test,type TestContext} from 'node:test'
import assert from 'node:assert/strict'
import {Input} from '../src/input.ts'

function harness(t:TestContext){
  const canvas=Object.assign(new EventTarget(),{
    style:{touchAction:''},getBoundingClientRect:()=>({left:0,top:0,width:640,height:360}),
    requestPointerLock:undefined as (()=>void)|undefined
  })
  const frame=Object.assign(new EventTarget(),{
    hasFocus:()=>true,pointerLockElement:null as typeof canvas|null,
    exitPointerLock(){this.pointerLockElement=null;this.dispatchEvent(new Event('pointerlockchange'))}
  })
  const pad={connected:true,mapping:'standard',id:'Xbox',axes:[0,0,0,0],
    buttons:Array.from({length:16},()=>({pressed:false,value:0}))}
  // Use one EventTarget to retain the canvas as the window mouseup target.
  const mocks={window:canvas,document:frame,navigator:{getGamepads:()=>[pad]}}
  const original=Object.getOwnPropertyDescriptors(globalThis)
  for(const [key,value] of Object.entries(mocks))Object.defineProperty(globalThis,key,{configurable:true,value})
  const input=new Input(canvas as unknown as HTMLCanvasElement,()=>{})
  t.after(()=>{
    input.dispose()
    for(const key of Object.keys(mocks)){
      if(original[key])Object.defineProperty(globalThis,key,original[key])
      else Reflect.deleteProperty(globalThis,key)
    }
  })
  const fire=(name:string)=>canvas.dispatchEvent(Object.assign(new Event(name,{cancelable:true}),
    {pointerType:'touch',pointerId:1,clientX:510,clientY:150,button:0,code:'KeyE'}))
  const lock=()=>{
    frame.pointerLockElement=canvas
    frame.dispatchEvent(new Event('pointerlockchange'))
  }
  const click=()=>{fire('mousedown');fire('mouseup')}
  const sample=()=>{
    const {use,mouseUse,explicitUse}=input.sample(.033)
    return [use,mouseUse,explicitUse]
  }
  return {input,canvas,frame,pad,fire,lock,click,sample}
}

test('capture and double-click do not count as explicit speech, even in a drag-only embed',t=>{
  const {canvas,frame,lock,click,sample}=harness(t)
  canvas.requestPointerLock=lock
  click()
  assert.deepEqual(sample(),[false,false,false])
  click()
  assert.deepEqual(sample(),[true,true,false])
  assert.deepEqual(sample(),[false,false,false])
  frame.exitPointerLock()
  canvas.requestPointerLock=undefined
  click()
  assert.deepEqual(sample(),[true,true,false])
})

test('E, touch and controller speech remain distinct from a mouse click in the same frame',t=>{
  const {pad,fire,click,sample}=harness(t)
  click()
  fire('keydown')
  assert.deepEqual(sample(),[true,true,true])
  fire('keyup')
  fire('pointerdown')
  fire('pointerup')
  assert.deepEqual(sample(),[true,false,true])
  pad.buttons[2].pressed=true
  assert.deepEqual(sample(),[true,false,true])
  assert.deepEqual(sample(),[false,false,false])
})

test('restore only a previously captured pointer, and let a rejected restoration retry without using anything',t=>{
  const {input,canvas,frame,lock,click,sample}=harness(t)
  let attempts=0
  canvas.requestPointerLock=()=>{attempts++;frame.dispatchEvent(new Event('pointerlockerror'))}
  const talk=()=>{input.suspend(true);input.suspend(false);input.restorePointer()}
  talk()
  assert.equal(attempts,0)
  lock()
  click()
  talk()
  input.restorePointer()
  assert.equal(attempts,1)
  assert.deepEqual(sample(),[false,false,false])
  canvas.requestPointerLock=lock
  click()
  assert.equal(frame.pointerLockElement,canvas)
  assert.deepEqual(sample(),[false,false,false])
  talk()
  assert.equal(frame.pointerLockElement,canvas)
})

test('journal to camera retains one lock intent until the final close',t=>{
  const {input,canvas,frame,lock}=harness(t)
  let captures=0
  canvas.requestPointerLock=()=>{captures++;lock()}
  lock()
  input.suspend(true)
  input.suspend(false)
  input.suspend(true)
  input.restorePointer()
  assert.equal(frame.pointerLockElement,null)
  input.suspend(false)
  input.restorePointer()
  input.restorePointer()
  assert.equal(frame.pointerLockElement,canvas)
  assert.equal(captures,1)
  input.suspend(true)
  input.forgetPointer()
  input.suspend(false)
  input.restorePointer()
  assert.equal(frame.pointerLockElement,null,'returning to title ends the prior FPS session')
})

test('a late capture cannot trap the pointer inside a conversation',t=>{
  const {input,canvas,frame,lock}=harness(t)
  input.suspend(true)
  lock()
  assert.equal(frame.pointerLockElement,null)
  canvas.requestPointerLock=lock
  input.suspend(false)
  input.restorePointer()
  assert.equal(frame.pointerLockElement,canvas)
})
