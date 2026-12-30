import * as T from 'three'
import {type Art,glaze} from './paint.ts'
import {discard} from './lettering.ts'
import {openWorker} from './boarding.ts'
import {unpack,type Costume,type Packet} from './cast-buffer.ts'
import {Resident} from './resident.ts'
import type {World} from './world.ts'
import type {FolkActor,FolkState} from './folk-types.ts'
import {waitingForVoice,hasRecording} from './voice-lips.ts'
import {firstNeighbor} from './haven-cast.ts'
import {lightExpressions} from './folk-keys.ts'
import {folkCoverage} from './folk-coverage.ts'
import {ageDetail} from './folk-age.ts'
import {folkLook} from './folk-looks.ts'
import {portraitScale,portraitReach,portraitRank,selectPortraits} from './folk-focus.ts'
import {bankExposure} from './folk-sites.ts'
import {effort,stairHeight} from './folk-action.ts'
import {folkDistance} from './folk-distance.ts'
import roster from './haven-folk.json' with {type:'json'}
import {TAU} from './math.ts'
declare const __PUBLIC__:boolean

// The application addresses a persistent slot even if its detailed body is
// still in the fitting queue. A distant walker never gets a second simulation.
export function folkActors(w:World,art:Art,small:boolean,warm?:(root:T.Object3D)=>Promise<unknown>,prepared?:Set<T.Material>){
  const crowd=folkDistance(w)
  glaze(crowd.mesh,art,prepared)
  crowd.finish()
  const company=new T.Group()
  company.name='Haven · neighbours'
  w.root.add(company)
  const limit=small?2:4,capacity=limit+(small?1:2)
  const cone=new T.Frustum(),camera=new T.Matrix4(),sphere=new T.Sphere(),projected=new T.Vector4()
  let worker:Worker|undefined,failed=false,busy=-1,closed=false,now=0,lastRequest=0
  let focused=-1
  const slots=roster.map(({name},i)=>{
    const look=folkLook(i)
    const slot={
      i,name,look,rig:undefined as Resident|undefined,rank:Infinity,near:false,
      active:false,eligible:false,detailed:false,inPass:false,range:Infinity,apparentRange:Infinity,
      awake:false,conversation:false,seconds:0,
      floor:0,used:0,ready:false,coverage:{value:0},
      stair:undefined as FolkState['stair'],
      level(x:number,z:number){return slot.stair?stairHeight(slot.stair,x,z):slot.floor},
    }
    return slot
  })
  type Slot=typeof slots[number]
  const order:Slot[]=[]
  const partnerEye=new T.Vector3()
  function remove(slot:Slot){
    const rig=slot.rig
    if(!rig)return
    rig.releaseDetail()
    rig.body.removeFromParent()
    rig.body.traverse(node=>{if(node instanceof T.SkinnedMesh)node.skeleton.dispose()})
    discard(rig.body)
    slot.coverage.value=0
    slot.ready=false
    slot.rig=undefined
    slot.active=false
  }
  const reusable=(x:Slot)=>x.ready&&!x.near&&!x.rig?.body.visible&&x.i!==focused&&
    !x.conversation&&!x.seconds&&!x.rig?.performing
  function install(slot:Slot,stage?:Costume){
    if(closed)return
    if(slot.rig)return slot.rig
    // A costume owns its morph attributes, skeleton and simulation history.
    // Retire the least recent unused body first. Never recycle live bones.
    const cached=slots.filter(x=>x.rig)
    if(cached.length>=capacity){
      const oldest=cached.filter(reusable).sort((a,b)=>a.used-b.used)[0]
      if(oldest)remove(oldest)
      else return
    }
    const rig=new Resident({...w,fitting:()=>stage},slot.look.outfit-6,()=>{},slot.look,slot.i+firstNeighbor)
    // Only the ship uses a moving deck frame. Neighbours stand on their
    // simulation's local floor, including the galleries over the harbour.
    company.add(rig.body)
    rig.body.visible=false
    rig.body.name=slot.name+' · Haven'
    rig.converse(slot.conversation)
    rig.speakFor(slot.seconds)
    ageDetail(rig.body,slot.i)
    glaze(rig.body,art)
    const compile=lightExpressions(rig.body)
    const done=new Set<T.Material>()
    rig.body.traverse(node=>{
      if(!(node instanceof T.Mesh))return
      for(const ink of [node.material].flat() as T.Material[]){
        if(done.has(ink))continue
        done.add(ink)
        const key=ink.customProgramCacheKey()+'-folk',paint=ink.onBeforeCompile.bind(ink)
        ink.customProgramCacheKey=()=>key
        ink.onBeforeCompile=(shader,renderer)=>{
          paint(shader,renderer)
          shader.uniforms.havenPortrait=slot.coverage
          shader.fragmentShader='uniform float havenPortrait;\n'+shader.fragmentShader
          folkCoverage(shader,'havenPortrait',true)
        }
      }
    })
    slot.rig=rig
    slot.ready=!warm
    if(warm){
      const resume=()=>{if(slot.rig===rig)slot.ready=true}
      compile(warm).then(resume,resume)
    }
    slot.used=now
    return rig
  }
  const handles:FolkActor[]=slots.map(slot=>({
    get awake(){return slot.awake},
    get performing(){return !!slot.rig?.performing},
    converse(on){slot.conversation=on;slot.seconds=0;slot.rig?.converse(on)},
    speakFor(seconds){slot.seconds=seconds;slot.rig?.speakFor(seconds)},
    interrupt(){slot.rig?.interrupt()},
    perform(motion){
      const rig=install(slot)
      if(!rig)throw new Error('No actor slot available')
      return rig.perform(motion)
    }
  }))
  function retire(){
    worker?.terminate()
    worker=undefined
    busy=-1
  }
  function unavailable(){
    retire()
    failed=true
  }
  // One worker with a single request in flight bounds memory on long walks.
  // Transfer only immutable garment/face buffers, leaving acting on the
  // render clock. An obsolete fitting is dropped before allocating a rig.
  function request(slot:Slot){
    // Wait for the last pixels of an outgoing portrait before replacing it.
    let held=0
    for(const x of slots)if(x.rig&&!reusable(x))held++
    if(held>=capacity)return
    if(typeof __PUBLIC__==='undefined'||!__PUBLIC__){
      if(busy!==-1)return
      if(!worker&&!failed){
        try{
          worker=openWorker(true)
          if(worker){
            worker.onerror=e=>{e.preventDefault();unavailable()}
            worker.onmessageerror=unavailable
            worker.onmessage=({data}:MessageEvent<Packet>)=>{
              const done=slots[busy]
              busy=-1
              if(closed||!done?.near||done.rig)return
              let stage:Costume
              try{stage=unpack(data.pieces)}catch{unavailable();return}
              install(done,stage)
            }
          }else failed=true
        }catch{unavailable()}
      }
      if(worker){
        lastRequest=now
        busy=slot.i
        try{worker.postMessage({rider:slot.look,folk:true})}catch{unavailable()}
      }
    }else failed=true
    // Focus alone must never start a synchronous sculpt on the walking path.
    if(failed&&(slot.conversation||slot.seconds>0))install(slot)
  }
  function tick(states:readonly FolkState[],eye:T.Vector3,time:number,dt:number){
    if(closed)return
    now+=dt
    order.length=0
    w.camera.updateWorldMatrix(true,false)
    cone.setFromProjectionMatrix(camera.multiplyMatrices(w.camera.projectionMatrix,w.camera.matrixWorldInverse))
    for(const slot of slots){
      const s=states[slot.i]
      slot.awake=!!s?.visible
      slot.near=slot.detailed=slot.inPass=false
      if(slot.seconds>0){
        const id=firstNeighbor+slot.i
        if(hasRecording(id))slot.seconds=0
        else if(!waitingForVoice(id))slot.seconds=Math.max(0,slot.seconds-dt)
      }
      if(!s?.visible)continue
      const engaged=slot.conversation||slot.seconds>0||slot.rig?.performing
      const selected=slot.i===focused
      slot.stair=s.stair
      slot.floor=s.stair?stairHeight(s.stair,s.x,s.z):s.y
      sphere.center.set(s.x,slot.floor+.9*slot.look.height,s.z)
      const range=slot.range=eye.distanceTo(sphere.center)
      // The distant group shares a draw call. Keep shadow casters beside
      // and behind the viewer without submitting the entire market.
      sphere.radius=4.7
      slot.inPass=range<5||cone.intersectsSphere(sphere)
      if(!engaged&&!slot.inPass&&range>8)continue
      const scale=portraitScale(w.camera.projectionMatrix.elements[5],slot.look.height)
      // Both visual tiers share a lens correction. Gaze, animation and
      // the contact surface continue to use unscaled island metres.
      const distance=slot.apparentRange=range/scale,reach=portraitReach(small,slot.active)
      if(!engaged&&distance>reach+6)continue
      // Fit neighbours just outside the shot before a turn, but don't let
      // an unseen face evict a visible one. A sphere alone includes stalls
      // behind the viewer; project the upper trunk for the margin test.
      projected.set(s.x,slot.floor+1.32*slot.look.height,s.z,1).applyMatrix4(camera)
      const offset=projected.w<=0?4:Math.max(Math.abs(projected.x),Math.abs(projected.y))/projected.w
      sphere.radius=1.42*slot.look.height
      const inView=cone.intersectsSphere(sphere)&&(offset<(slot.active?1.5:1.24)||range<1.75&&projected.w>0)
      if(!engaged&&!inView&&distance>6.5)continue
      // The actual talk prompt has passed the room and line-of-sight tests.
      // Fit it ahead of passers-by, behind an ongoing line or performance.
      slot.eligible=!!engaged||selected||inView&&distance<=reach
      const priority=(slot.conversation?-100:engaged?-50:selected?-10:0)+distance
      slot.rank=portraitRank(priority,offset,slot.active,!!slot.rig,slot.eligible,inView)
      order.push(slot)
    }
    selectPortraits(order,limit,capacity)
    const next=order.find(x=>x.near&&!x.rig)
    if(next)request(next)
    else if(worker&&busy<0&&now-lastRequest>30)retire()
    const cover=1-bankExposure(eye.x,eye.z)
    crowd.begin(time)
    for(const slot of slots){
      const {rig,i,look}=slot,s=states[i]
      const detailed=slot.detailed
      const q=slot.coverage,step=dt>0?Math.min(1,dt/.24):1
      q.value=!s?.visible?0:detailed?Math.min(1,q.value+step):Math.max(0,q.value-step)
      if(slot.inPass&&q.value<1){
        const phase=TAU*s.stride/(look.height*[1.12,1.08,1.03][look.body])
        const mask=s.z< -23&&s.x<68?Math.max(cover,q.value):q.value
        const listen=s.role==='chat'&&!s.talking
        crowd.show(i,s.x,slot.floor,s.z,s.yaw,s.pace,phase,slot.apparentRange,slot.conversation||listen?'watch':s.role,mask)
      }
      if(!rig||!q.value){
        if(rig&&!s?.visible&&(rig.awake||rig.performing))rig.hide()
        else if(rig)rig.body.visible=false
        slot.active=false
        continue
      }
      slot.active=!!detailed
      slot.used=now
      rig.x=s.x;rig.z=s.z;rig.y=slot.floor;rig.angle=s.yaw
      rig.pace=s.pace;rig.stride=s.stride
      rig.frameDetail(slot.range,w.camera,w.renderHeight?.())
      // The near gaze follows the same exchange as the street group. A
      // visitor just behind a listener must not steal their partner's gaze.
      const guest=slot.conversation||slot.seconds>0||s.partner==='visitor'
      const other=!guest&&typeof s.partner==='number'?slots[s.partner]:undefined
      const peer=other&&states[other.i]
      const focus=guest?eye:peer&&other?partnerEye.set(peer.x,peer.y+1.48*other.look.height,peer.z):undefined
      const t=time+i*1.793,home=s.role==='rest'
      const work=!focus&&!s.talking&&s.pace<.12?effort(s.role,t,i,!!w.reduced?.()):0
      rig.intentContext={activity:peer?'talk':s.role,partner:guest?'visitor':other?.name,resting:home,indoor:home}
      rig.pose(t,dt,focus,+s.talking,0,work,0,slot.level)
    }
    crowd.end()
  }
  function dispose(){
    closed=true
    retire()
    slots.forEach(remove)
    company.removeFromParent()
    crowd.dispose()
  }
  function focus(i:number,on:boolean){
    if(on)focused=i
    else if(focused===i)focused=-1
  }
  return {tick,actor:(i:number)=>handles[i],focus,dispose}
}
