import test from 'node:test'
import assert from 'node:assert/strict'
import {villageMemory,type ConversationFacts,type Reply} from '../src/village-memory.ts'
import {keyTrail} from '../src/tide-key.ts'
import residents from '../src/haven-folk.json' with {type:'json'}

const party=4+residents.length
const start:ConversationFacts={chimed:false,solved:false,period:'morning'}
const late:ConversationFacts={...start,chimed:true,solved:true,keiBack:true,moon:true,installed:true,reunion:true}
const reply:Reply={reply:'Good morning.',action:'talk',style:'turn',mood:'warm'}
test('all forty speakers receive actual public progress but only Nao can be told the name',()=>{
  const m=villageMemory(party)
  const tide=keyTrail(()=>{})
  for(const advance of [()=>{},tide.seek,tide.discover,tide.recover,()=>tide.latch(false),()=>tide.latch(true)]){
    advance()
    for(let id=0;id<party;id++){
      const get=(facts:ConversationFacts)=>m.context(id,{...facts,tide:tide.record()}).context
      assert.equal(get(start).tide,tide.record())
      assert.equal(get({...start,shared:true}).shared,undefined)
      assert.equal(get({...start,chimed:true}).keiBack,undefined)
      assert.equal(get(late).keiBack,true)
      assert.equal(get(late).shared,undefined)
      assert.equal(get({...start,heardName:true}).heardName,undefined)
      assert.equal(get({...late,heardName:true}).heardName,[1,3].includes(id)?true:undefined)
      assert.equal(get({...late,shared:true}).shared,id===0?true:undefined)
    }
  }
  assert.equal(tide.record(),'leaf')
  m.restore(JSON.parse(JSON.stringify(m.record())))
  assert.equal(m.context(0,late).context.shared,undefined)
  assert.equal(m.context(0,{...late,shared:true}).context.shared,true)
})
test('Isao recalls his own mother without substituting her for the player’s friend',()=>{
  const m=villageMemory(party)
  m.accept(1,'Hello',reply)
  m.accept(1,'How have you been?',reply)
  assert.ok(m.memory(1,'Do you remember the stitches?',late))
  assert.equal(m.memory(1,'Did Yui make the stitches?',late),undefined)
  m.pause(1,'Who was Yui?',late)
  assert.equal(m.memory(1,'Was that her sail?',late),undefined)
  m.leave(1)
  assert.ok(m.memory(1,'Who repaired the sail?',late))
})
