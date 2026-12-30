// node --experimental-strip-types --test tests/turtle-navigation.test.ts
import assert from 'node:assert/strict'
import test from 'node:test'
import {Group} from 'three'
import {outerSea} from '../src/bluewater.ts'
import {createIslets} from '../src/islets.ts'
import {useHavenCoast} from '../src/map.ts'
import {courseLength,distance,homeCourse,type Fix} from '../src/sea-course.ts'
import {mouth,soundings,turtlePilot,wharf} from '../src/turtle-route.ts'
import {Boundaries} from '../src/walk.ts'
import type {World} from '../src/world.ts'

useHavenCoast()
const bounds=new Boundaries()
createIslets({root:new Group()} as World,false,bounds.reefs)
const water=soundings(bounds.swimBlock)
const pilot=()=>turtlePilot(bounds.swimBlock)
type Helm=ReturnType<typeof pilot>
type Save=NonNullable<ReturnType<Helm['record']>>
const idle={forward:0,right:0,use:false,jump:false,sprint:false}
const swim={...idle,forward:1,sprint:true},use={...idle,use:true}
const dt=1/8

function launch(p=pilot()){
  assert.ok(p.board())
  for(let i=0;i<80&&p.stage!=='sailing';i++)p.advance(dt,idle)
  assert.equal(p.stage,'sailing')
  assert.deepEqual(p.at,mouth)
  return p
}
function plot(p:Helm){
  // Search yields according to the frame budget. Test convergence without
  // making the exact slice count depend on the speed of this machine.
  for(let i=0;i<4096&&p.record()?.plotting;i++)p.advance(dt,idle)
  const save=p.record()!
  assert.equal(save.stage,'return')
  assert.ok(!save.plotting)
  return save
}
function course(save:Save):Fix[]{
  const waypoints=save.path.map(([x,z,fold])=>({x,z,fold:fold===1}))
  const route=[{x:save.x,z:save.z,fold:false},...waypoints.reverse()]
  assert.equal(distance(route.at(-1)!,mouth),0)
  for(let i=1;i<route.length;i++){
    const a=route[i-1],b=route[i]
    if(!a.fold)assert.ok(water.stretch(a,b),`Obstructed leg ${i}`)
    else for(const p of [a,b])assert.ok(Math.abs(Math.hypot(p.x,p.z)-outerSea)<.12)
  }
  return route
}
function land(p:Helm){
  for(let i=0;i<2400&&p.active;i++){
    p.advance(dt,idle)
    if(p.stage==='return')assert.ok(water.clear(p.at.x,p.at.z))
  }
  assert.equal(p.stage,'docked')
  assert.equal(distance(p.at,wharf.mooring),0)
  assert.equal(p.record(),undefined)
}

test('a grazing passage samples the same cells outbound and home, including grid corners',()=>{
  const chart=soundings((x,z)=>x===149+1/3&&z===100)
  const a={x:149,z:100}
  for(const z of [102,102-1e-6,102+1e-6]){
    const b={x:151,z}
    assert.equal(chart.stretch(a,b),chart.stretch(b,a))
    if(z<=102)assert.equal(chart.stretch(a,b),false,'even a corner touch must block the run')
    if(z>102)assert.equal(chart.stretch(a,b),true,'clear water on the other side of the corner')
  }
})

test('backing around the end of the pier leaves a navigable save on every frame',()=>{
  const p=launch(),restored=pilot()
  const reverse={...idle,forward:-1,right:1}
  for(let frame=0;frame<360;frame++){
    p.advance(1/60,reverse)
    const saved=p.record()!
    assert.ok(water.clear(saved.x,saved.z))
    assert.ok(restored.restore(saved),`The wake cut across the pier on frame ${frame}`)
  }
  restored.advance(dt,use)
  course(plot(restored))
  land(restored)
})

test('a clear approach sails directly home and survives saves all the way through landing',()=>{
  const p=launch(),loaded=pilot()
  for(let i=0;i<146;i++)p.advance(dt,swim)
  assert.ok(p.record()!.path.length>4)
  p.advance(dt,use)
  const direct=plot(p)
  assert.deepEqual(direct.path,[[mouth.x,mouth.z]])
  assert.ok(distance(direct,mouth)>90)
  // Compare as saved JSON (+0 and -0 are equivalent). The last fix at
  // the pier can be discarded once mooring starts.
  const state=(h:Helm)=>JSON.stringify(h.stage==='return'?h.record():{...h.record(),path:[]})
  const stages=new Set<string>()
  for(let i=0;i<400&&p.active;i++){
    const saved=p.record()!
    stages.add(saved.stage)
    assert.ok(loaded.restore(JSON.parse(JSON.stringify(saved))),`Reload failed in ${p.stage}`)
    for(const h of [loaded,p])h.advance(dt,idle)
    assert.equal(state(loaded),state(p))
  }
  assert.deepEqual([...stages],['return','mooring','landing'])
  assert.equal(p.stage,'docked')
})

test('the sleeping school forces a detour, but a wide outbound arc is not retraced',()=>{
  const wake=[mouth,{x:126,z:98},{x:155,z:196},{x:130,z:233}]
  const at={x:86.96,z:220}
  const original=structuredClone(wake)
  const outbound=[...wake,at]
  for(let i=1;i<outbound.length;i++)assert.ok(water.stretch(outbound[i-1],outbound[i]))
  assert.equal(water.stretch(at,mouth),false)
  const search=homeCourse(water,at,mouth,wake)
  let result=search.next()
  for(let i=0;i<30000&&!result.done;i++)result=search.next()
  assert.ok(result.done&&result.value)
  const route=result.value
  assert.deepEqual(wake,original)
  assert.equal(distance(at,route[0]),0)
  assert.equal(distance(mouth,route.at(-1)!),0)
  assert.ok(courseLength(route)<.8*courseLength(outbound))
  for(let i=1;i<route.length;i++)assert.ok(water.stretch(route[i-1],route[i]))
  const p=launch(),save={...p.record()!,...at,stage:'return',plotting:true,path:wake.map(q=>[q.x,q.z])}
  assert.ok(p.restore(save))
  p.advance(dt,use)
  assert.equal(p.stage,'sailing','cancel an unfinished search')
  p.advance(dt,use)
  assert.ok(courseLength(course(plot(p)))<.8*courseLength(outbound))
  land(p)
})

test('a clear direct passage cannot displace a shorter surveyed route through the mist',()=>{
  const polar=(a:number,r=outerSea-.004)=>({x:r*Math.cos(a),z:r*Math.sin(a)})
  const at=polar(.96,outerSea-5)
  const wake=[mouth,polar(Math.atan2(mouth.z,mouth.x)),{...polar(.96),fold:true}]
  const cost=courseLength([at,...wake.slice().reverse()])
  assert.ok(water.stretch(at,mouth)&&cost<distance(at,mouth))
  const result=homeCourse(water,at,mouth,wake)
  let offer=result.next()
  while(!offer.done)offer=result.next()
  assert.ok(offer.value&&courseLength(offer.value)<=cost+.001)
})

test('a reef entering a previously clear return leg triggers a fresh route, including after reload',()=>{
  let rock:Fix|undefined
  const blocked=(x:number,z:number,r:number)=>bounds.swimBlock(x,z,r)||
    !!rock&&Math.hypot(x-rock.x,z-rock.z)<r+1
  const p=launch(turtlePilot(blocked))
  for(let i=0;i<130;i++)p.advance(dt,swim)
  p.advance(dt,use)
  const straight=plot(p)
  assert.equal(straight.path.length,1)
  rock={x:(mouth.x+p.at.x)/2,z:(mouth.z+p.at.z)/2}
  p.invalidateChart()
  const pending=p.record()!
  assert.deepEqual(pending.path,[])
  assert.ok(pending.plotting&&pending.untracked)
  const q=turtlePilot(blocked)
  assert.ok(q.restore(pending))
  for(const helm of [p,q]){
    const route=course(plot(helm))
    assert.ok(route.length>2)
    const map=soundings(blocked)
    for(let i=1;i<route.length;i++)assert.ok(map.stretch(route[i-1],route[i]))
    land(helm)
  }
})

test('a closed channel hands back manual control and the turtle can retry when it opens',()=>{
  let closed=false
  const p=launch(turtlePilot((x,z,r)=>closed&&distance({x,z},mouth)<r+1))
  for(let i=0;i<72;i++)p.advance(dt,swim)
  const start={...p.at}
  closed=true
  p.invalidateChart()
  p.advance(dt,use)
  assert.equal(p.stage,'sailing')
  assert.deepEqual(p.at,start)
  assert.equal(p.speed,0)
  assert.match(p.instruction,/channel/i)
  const saved=p.record()!
  assert.deepEqual(saved.path,[])
  assert.ok(p.restore(saved))
  p.advance(dt,swim)
  assert.ok(distance(start,p.at)>0)
  closed=false
  p.invalidateChart()
  p.advance(dt,use)
  plot(p)
  land(p)
})

test('a full circuit finds a shorter coastal route instead of going back across the horizon',()=>{
  const p=launch()
  for(let i=0;i<960;i++){
    p.advance(dt,swim)
    if(!p.speed)break
  }
  const outbound=course(p.record()!)
  assert.ok(outbound.some(p=>p.fold))
  assert.ok(Math.hypot(p.at.x,p.at.z)<130,'returned to the far side of the island')
  assert.ok(!water.stretch(p.at,mouth))
  p.advance(dt,use)
  const returning=course(plot(p))
  assert.ok(!returning.some(p=>p.fold))
  assert.ok(courseLength(returning)<courseLength(outbound)*.6)
  land(p)
})

test('returning through the mist preserves continuous travel and allows taking the helm at either lip',()=>{
  const p=launch()
  for(let i=0;i<480&&p.at.z>0;i++)p.advance(dt,swim)
  for(let i=0;i<8;i++)p.advance(dt,swim)
  const wake=course(p.record()!)
  assert.ok(wake.some(p=>p.fold))
  p.advance(dt,use)
  const planned=course(plot(p))
  assert.equal(planned.filter(p=>p.fold).length,1)
  assert.ok(courseLength(planned)<=courseLength(wake)+.01)
  const unwrapped=(s:Save)=>({x:s.x+s.drift.x,z:s.z+s.drift.z})
  let crossed=false
  for(let i=0;i<150&&!crossed;i++){
    const before=p.record()!
    p.advance(dt,idle)
    const after=p.record()!
    assert.ok(distance(unwrapped(before),unwrapped(after))<=6.2*dt+.04)
    if(distance(before,after)<outerSea)continue
    crossed=true
    const checkpoint=pilot()
    assert.ok(checkpoint.restore(before))
    checkpoint.advance(dt,idle)
    assert.deepEqual(checkpoint.record(),after)
    for(const saved of [before,after]){
      const q=pilot()
      assert.ok(q.restore(saved))
      q.advance(dt,use)
      assert.equal(q.stage,'sailing')
      const manual=q.record()!
      assert.ok(!manual.plotting)
      assert.ok(checkpoint.restore(manual))
      assert.ok(distance(unwrapped(saved),unwrapped(manual))<1)
    }
  }
  assert.ok(crossed)
  land(p)
})

test('cancelling with a full 240-fix log frees safe bends without losing the mist crossing',()=>{
  const p=launch()
  for(let i=0;i<480&&p.at.z>0;i++)p.advance(dt,swim)
  const saved=p.record()!
  const [x,z]=saved.path[1]
  const extra=240-saved.path.length
  const redundant=Array.from({length:extra},(_,i)=>{
    const t=(i+1)/(extra+1)
    return [mouth.x+(x-mouth.x)*t,mouth.z+(z-mouth.z)*t]
  })
  saved.path.splice(1,0,...redundant)
  assert.ok(p.restore({...saved,stage:'return',plotting:true}))
  p.advance(dt,use)
  assert.equal(p.stage,'sailing')
  const packed=p.record()!
  assert.ok(packed.path.length<240)
  assert.equal(course(packed).filter(p=>p.fold).length,1)
  assert.ok(p.restore(packed))
  p.advance(dt,use)
  plot(p)
  land(p)
})

test('malformed helm saves leave a clean, boardable turtle',()=>{
  const p=launch(),valid=p.record()!
  const start=[mouth.x,mouth.z]
  const bad=[
    null,{}, {...valid,stage:'lost'},{...valid,speed:NaN},{...valid,elapsed:-1},
    {...valid,plotting:'yes'},{...valid,drift:{x:Infinity,z:0}},
    {...valid,untracked:true},{...valid,untracked:true,path:[],stage:'return'},
    {...valid,untracked:true,path:[],x:0,z:0},{...valid,untracked:'yes',path:[]},
    {...valid,x:outerSea+1},{...valid,x:86.96,z:220}, // clear endpoint through a reef
    ...[[],[start,null],[start,[0,0,0]],[start,[NaN,0]],[[mouth.x+1,mouth.z]],
      [start,[mouth.x,mouth.z+2,1]],Array(500).fill(start)].map(path=>({...valid,path})),
    {...valid,...wharf.mooring,stage:'boarding',path:[null]}
  ]
  for(const [i,record] of bad.entries()){
    assert.equal(p.restore(record),false,`Accepted malformed save ${i}`)
    assert.equal(p.stage,'docked')
    assert.equal(p.record(),undefined)
    assert.equal(distance(p.at,wharf.mooring),0)
    assert.ok(p.board())
  }
})
