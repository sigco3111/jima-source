import test from 'node:test'
import assert from 'node:assert/strict'
import {registerHooks} from 'node:module'
import {Group,PerspectiveCamera} from 'three'
import {Gait} from '../src/gait.ts'
import {Boundaries,Footing} from '../src/walk.ts'
import {ground,path,home,HOME,GUARD,roosts} from '../src/map.ts'
import {berthed,guide,travelLimit} from '../src/crossing.ts'
import {residentRequest} from '../src/resident-request.ts'
import type {Action} from '../src/world.ts'
import type {Speech} from '../src/voices.ts'

// Keep the real chart interaction, replacing just the printed canvas.
const paper=registerHooks({load(url,ctx,next){
  if(url.endsWith('/lettering.ts'))return {shortCircuit:true,format:'module',source:`
    import {Mesh} from 'three'
    export * from './lettering.ts?original'
    export function print(parent){const page=new Mesh();parent.add(page);return page}`}
  return next(url,ctx)
}})
const {voyage}=await import('../src/voyage.ts').finally(()=>paper.deregister())

function setup(reunion=()=>false,chimed=()=>false){
  const root=new Group(),camera=new PerspectiveCamera(),bounds=new Boundaries(),gait=new Gait()
  const pilot=gait.pilot,eye=camera.position,anchor=new Group()
  anchor.name='Guide the guardian'
  const cabin=new Group(),momo=new Group()
  cabin.name='The spiral house'
  momo.name='Greet Momo'
  root.add(anchor,cabin,momo)
  const pearl:Action={anchor,reach:3.57,radius:.49,use:()=>gait.takePearl(),enabled:()=>!pilot.active}
  const pat:Action={anchor:momo,reach:2,radius:.4,use(){}}
  const actions=[pearl,pat]
  const world={root,camera,ground,path,clear:bounds.clear,rock:bounds.rock,addAction(a:Action){actions.push(a)},sound(){}}
  let line:Speech|undefined,clock=0
  const voices={get active(){return !!line},close(){line=undefined},show(s:Speech){line=s}} as Parameters<typeof voyage>[3]
  gait.reset()
  const trip=voyage(world,bounds,gait,voices,actions,undefined,undefined,reunion,chimed)
  // Exercise real pilot and collision states without redrawing Nao's skin.
  trip.nao.pose=()=>{}
  trip.nao.frameDetail=()=>{}
  function seat(){
    const [x,z]=home.global(.417,-.156)
    eye.set(x,HOME.y+1.485,z)
  }
  function tick(){
    const dt=1/30
    pilot.desired={forward:-1,right:1,sprint:true}
    trip.control(dt)
    if(pilot.active&&trip.passenger)assert.deepEqual(pilot.desired,guide(pilot))
    gait.tick(dt,eye.x,eye.z)
    seat()
    trip.tick(clock+=dt,dt,eye)
  }
  seat()
  const talk=actions.find(a=>a.anchor.name==='Talk to Nao')!
  const chart=actions.find(a=>a.anchor.name==='Read the folded chart')!
  return {trip,eye,pearl,pilot,gait,tick,talk,pat,chart,page:()=>line,reply(i:number){
    assert.ok(line)
    const speech=line
    voices.close()
    speech.select(i)
    return speech
  }}
}

test('one spoken request starts boarding, with separate consent to leave at the helm',()=>{
  const {trip,talk,page,reply,eye,tick,pilot}=setup()
  function say(words:string){
    const p=page()!
    assert.equal(p.resident,0)
    const choice=residentRequest(0,p.text,p.choices,words)
    assert.notEqual(choice,undefined,words)
    return reply(choice!)
  }
  talk.use()
  assert.match(page()!.text,/Would you like a ride into Haven\?$/)
  assert.equal(page()!.text.split('?').length,2)
  assert.equal(residentRequest(0,page()!.text,page()!.choices,'Yes'),0)
  assert.equal(trip.state,'meet')
  say('Can I climb aboard Momo?')
  assert.equal(page(),undefined)
  assert.equal(trip.state,'lead')
  // Wait on the sand off Nao's path, then join her in the cabin.
  eye.set(11,ground(11,8)+1.485,8)
  for(let i=0;i<30*30&&trip.state!=='helm';i++)trip.tick(i/30,1/30,eye)
  assert.equal(trip.state,'helm')
  tick()
  talk.use()
  assert.match(say('Not yet').text,/steer us to Haven/)
  assert.equal(trip.record().rides,0)
  assert.ok(!pilot.active&&!trip.canDrive)
  talk.use()
  assert.equal(residentRequest(0,page()!.text,page()!.choices,'May I ride with you?'),undefined)
  say('Please take me to Haven.')
  assert.equal(trip.state,'crossing')
  assert.ok(pilot.active&&trip.passenger&&!trip.canDrive)
  assert.equal(trip.record().rides,1)
})

test('Nao signals a blocked approach and resumes without another conversation',()=>{
  const {trip,talk,eye,page,reply,pearl}=setup()
  assert.ok(talk.conversation)
  for(const [x,z] of [home.global(0,HOME.end+1.1),[11.68,5.65]]){
    trip.restore(undefined)
    eye.set(x,ground(x,z)+1.485,z)
    talk.use()
    assert.equal(reply(0).choices[0],'Take me to Haven')
    assert.equal(page(),undefined)
    assert.equal(trip.state,'lead')
    for(let i=0;i<480;i++)trip.tick(i/30,1/30,eye)
    if(x===11.68)assert.ok(trip.record().stride>1,'Nao must walk around a close visitor')
    else assert.match(trip.prompt(true),/Step (back|aside)/)
    trip.restore(JSON.parse(JSON.stringify(trip.record())))
    eye.set(9,ground(9,6)+1.485,6)
    for(let i=0;i<900&&trip.state!=='helm';i++)trip.tick(16+i/30,1/30,eye)
    assert.equal(trip.state,'helm')
    assert.ok(pearl.conversation)
    assert.equal(trip.record().rides,0)
  }
})

test('Nao recognises only a repair until the watch glass resolves the missing name',()=>{
  let found=false
  const {trip,talk,reply}=setup(()=>found)
  trip.restore({...trip.record(),phase:'meet'})
  talk.use()
  const opening=reply(2),clasp=reply(0),families=reply(0),watch=reply(2)
  assert.match(opening.text,/every face in Haven/)
  assert.match(clasp.text,/two blue stitches/)
  assert.match(watch.text,/Nobody here remembers/)
  for(const page of [opening,clasp,families,watch]){
    assert.doesNotMatch(JSON.stringify(page),/Yui|best friend|two thousand|descendant|those boats/)
  }
  found=true
  talk.use()
  assert.equal(reply(2).choices[2],'I found a name')
  assert.match(reply(0).text,/Yui.*red handprint/)
  assert.match(reply(0).text,/family book/)
  assert.equal(trip.state,'meet')
})

test('Nao’s chart records the margin separately from turning it over, including after a reload',()=>{
  const {trip,talk,chart,reply}=setup()
  chart.use()
  assert.match(reply(1).text,/salve trail/)
  trip.restore(JSON.parse(JSON.stringify(trip.record())))
  assert.equal(trip.record().margin,true)
  assert.equal(trip.record().note,false)
  talk.use()
  const intro=reply(2)
  assert.match(intro.text,/You found my chart/)
  assert.doesNotMatch(intro.text,/drawing|stitches/)
  assert.equal(trip.record().personal,true)
  assert.equal(trip.record().history,false)
  reply(1)
  assert.equal(reply(0).choices[0],'How can I help?')
  assert.equal(reply(0).choices[0],'Which order?')
  assert.match(reply(0).text,/Turn over/)
  chart.use()
  reply(0)
  assert.equal(trip.record().note,true)
  assert.match(reply(0).text,/wave, a wing, and at last the sun/)
  chart.use()
  reply(1)
  trip.restore({...trip.record(),margin:undefined})
  assert.ok(trip.record().margin&&trip.record().note)
  talk.use()
  reply(2)
  reply(1)
  reply(0)
  assert.equal(reply(0).choices[0],'Wave, wing, sun.')
})

test('the road to Haven works before an introduction, without repeating a finished signal',()=>{
  const {trip,talk,reply,pat}=setup(()=>false,()=>true)
  pat.use()
  trip.restore(JSON.parse(JSON.stringify(trip.record())))
  assert.equal(trip.record().pet,true)
  talk.use()
  const intro=reply(1)
  assert.match(intro.text,/I’m Nao/)
  assert.doesNotMatch(intro.text,/soaked|Yui|made up that colour/)
  assert.match(reply(1).text,/She grew every plank/)
  assert.equal(reply(1).choices[1],'Who was the light for?')
  const mist=reply(0)
  assert.doesNotMatch(JSON.stringify(mist),/How can I help|Ring them|Yui/)
  assert.match(reply(0).text,/thank you/)
  assert.equal(trip.state,'lead')
  assert.equal(trip.record().rides,0)
})

test('a first meeting after the glass can share Yui’s name without presuming earlier conversations',()=>{
  const {trip,talk,reply,gait}=setup(()=>true)
  gait.resting=false
  talk.use()
  const intro=reply(2)
  assert.equal(intro.choices[2],'I found a name')
  assert.doesNotMatch(JSON.stringify(intro),/Yui|soaked|Take me to Haven/)
  assert.match(reply(2).text,/Yui.*red handprint/)
  assert.match(reply(0).text,/best friend/)
  assert.equal(trip.state,'away')
  assert.ok(!trip.record().personal&&!trip.record().history&&trip.record().shared)
  gait.reset()
  trip.restore(JSON.parse(JSON.stringify(trip.record())))
  talk.use()
  const back=reply(1)
  assert.equal(back.choices[2],'More about Yui')
  assert.equal(back.choices[1],'You know this jacket?')
  assert.match(reply(2).text,/two blue stitches/)
  assert.match(reply(1).text,/little more/)
  assert.match(reply(0).text,/family/)
  assert.ok(trip.record().personal&&!trip.record().history&&trip.record().shared)
  talk.use()
  assert.equal(reply(0).choices[0],'Take me to Haven')
  assert.equal(trip.state,'lead')
})

test('family and jacket conversations survive the helm, landing, departure and return',()=>{
  const {trip,talk,reply,pearl,gait}=setup(()=>true)
  trip.restore({...trip.record(),phase:'helm',met:1})
  talk.use()
  assert.equal(reply(2).choices[2],'Can we talk first?')
  assert.equal(reply(1).choices[1],'You know this jacket?')
  assert.match(reply(0).text,/two blue stitches/)
  assert.equal(reply(2).choices[2],'Ride to Haven')
  assert.equal(trip.state,'crossing')
  assert.ok(trip.record().history&&trip.record().personal&&!trip.record().shared)
  assert.ok(!pearl.enabled!()&&!trip.canDrive)
  gait.reset()
  trip.restore({...trip.record(),phase:'moored',rides:1,delivered:true})
  talk.use()
  assert.doesNotMatch(JSON.stringify(reply(1)),/Yui|bells/)
  assert.match(reply(0).text,/red handprint/)
  reply(0)
  trip.home()
  trip.restore(JSON.parse(JSON.stringify(trip.record())))
  assert.ok(trip.canDrive&&trip.record().shared)
  talk.use()
  assert.match(reply(2).text,/another ride/)
  assert.match(reply(0).text,/little more/)
  reply(0)
})

test('a first ride after solving the bells acknowledges the signal aboard and at the bridge',()=>{
  const {trip,tick,talk,reply,pilot}=setup(()=>false,()=>true)
  trip.previewRide()
  for(let i=0;i<30*travelLimit&&pilot.at.x<52;i++)tick()
  assert.ok(trip.passenger&&pilot.at.x>=52)
  talk.use()
  assert.equal(reply(0).choices[0],'Who was the light for?')
  assert.match(reply(1).text,/gave Kei a way/)
  for(let i=0;i<30*travelLimit&&!trip.canDrive;i++)tick()
  assert.equal(trip.state,'moored')
  talk.use()
  assert.match(reply(2).text,/light from the terrace/)
  assert.equal(trip.record().personal,false)
  assert.equal(trip.record().shared,false)
})

test('Nao can yield the beach path without advancing the voyage',()=>{
  const {trip,eye,pearl}=setup()
  trip.restore({...trip.record(),phase:'meet'})
  const {x,y,z}=trip.nao
  for(let i=0;i<72;i++){
    eye.set(x,y+1.485,z-2.65+i*.052)
    trip.tick(i/60,1/60,eye)
  }
  assert.ok(Math.abs(trip.nao.x-x)>.8)
  assert.equal(trip.nao.y,ground(trip.nao.x,trip.nao.z))
  assert.equal(trip.state,'meet')
  assert.ok(!trip.canDrive&&!pearl.enabled!())
})

test('the first pearl visit belongs to Nao until she finishes turning and lowers Momo',()=>{
  const {trip,pearl,pilot,gait,tick,reply,talk}=setup()
  for(const phase of ['away','gather','meet','return','lead','jump','climb'] as const){
    trip.restore({...trip.record(),phase})
    assert.equal(pearl.enabled!(),false)
    pearl.use()
    assert.ok(!trip.canDrive&&!pilot.active&&gait.resting)
  }
  trip.restore({...trip.record(),phase:'helm'})
  assert.ok(pearl.enabled!())
  assert.equal(pearl.label,'Ride with Nao')
  pearl.use()
  assert.deepEqual(reply(1).choices,['Ride to Haven','Not yet'])
  assert.ok(!pilot.active&&!trip.canDrive)
  pearl.use()
  reply(0)
  assert.ok(trip.passenger&&pilot.active)
  assert.equal(trip.prompt(true),'')
  trip.tick(travelLimit+1,travelLimit+1,trip.nao.body.position)
  assert.equal(trip.record().elapsed,0,'cosmetic ticks cannot time out an idle pilot')
  const spoken=new Set<string>()
  for(let i=0;i<30*travelLimit&&trip.passenger;i++){
    if(i===350)trip.restore(JSON.parse(JSON.stringify(trip.record())))
    if(i===0||spoken.size===1&&pilot.at.x>34||spoken.size===2&&pilot.at.x>52){
      talk.use()
      tick()
      spoken.add(reply(0).text)
      reply(0)
    }
    assert.ok(!trip.canDrive&&!pearl.enabled!())
    tick()
  }
  assert.ok(berthed(pilot))
  assert.equal(spoken.size,3)
  assert.equal(trip.state,'arrive')
  assert.ok(!gait.resting&&!trip.canDrive)
  for(let i=0;i<100&&!gait.resting;i++){
    pearl.use()
    assert.ok(!pilot.active&&!trip.canDrive)
    tick()
  }
  assert.ok(gait.resting&&trip.canDrive&&pearl.enabled!())
  assert.equal(pearl.label,undefined)
  const delivered=trip.record()
  trip.restore(delivered)
  const mooring={...GUARD}
  for(let i=0;i<3000;i++)gait.tick(1/30,82,1)
  assert.deepEqual(GUARD,mooring)
  pearl.use()
  assert.ok(pilot.active&&!trip.passenger)
  trip.restore({...delivered,delivered:undefined})
  assert.ok(trip.canDrive&&pilot.active,'old guided arrivals keep their manual helm')
  for(let i=0;i<90;i++)tick()
  assert.ok(Math.abs(GUARD.angle-mooring.angle)>.05,'the player can steer after the lesson')
  trip.home()
  assert.ok(trip.canDrive)
  gait.reset()
  trip.restore()
  assert.ok(!trip.canDrive)
})

test('obsolete departure commands and an early helm save cannot strand the player away from Nao',()=>{
  const {trip,pilot,gait,eye,tick,pearl}=setup()
  assert.ok(!('stroll' in trip)&&!('request' in gait))
  gait.takePearl()
  for(let i=0;i<360;i++){
    pilot.desired=guide(pilot)
    gait.tick(1/30,eye.x,eye.z)
    const [x,z]=home.global(.417,-.156)
    eye.set(x,HOME.y+1.485,z)
  }
  assert.ok(Math.hypot(GUARD.x-roosts[0].x,GUARD.z-roosts[0].z)>.1)
  const feet=new Footing()
  feet.reset(eye.x,eye.z)
  const walker={x:eye.x,z:eye.z,y:eye.y,yaw:HOME.angle,pitch:0,driving:1,lookX:0,lookY:0}
  trip.restore({...trip.record(),phase:'gather',requested:true},{feet,walker})
  eye.set(walker.x,walker.y,walker.z)
  assert.ok(Math.abs(feet.y-HOME.y)<1e-7&&Math.abs(walker.yaw-HOME.angle)<1e-7)
  assert.equal(walker.driving,0)
  assert.ok(!pilot.active&&!trip.canDrive&&!pearl.enabled!())
  for(let i=0;i<3000;i++)tick()
  assert.equal(GUARD.x,roosts[0].x)
  assert.equal(trip.state,'meet')
})

test('legacy early steering and a blocked crossing do not count as a successful arrival',()=>{
  const {trip,pearl,pilot,gait,tick}=setup()
  gait.takePearl()
  trip.restore({...trip.record(),phase:'moored',rides:0,delivered:undefined})
  assert.ok(!pilot.active&&!trip.canDrive&&!pearl.enabled!())
  tick()
  assert.equal(trip.state,'helm')
  trip.previewRide()
  assert.ok(trip.passenger)
  pilot.occupied=()=>true
  for(let i=0;i<300&&trip.state!=='helm';i++)tick()
  assert.equal(trip.state,'helm')
  assert.ok(!trip.canDrive&&pearl.enabled!()&&!pilot.active)
})
