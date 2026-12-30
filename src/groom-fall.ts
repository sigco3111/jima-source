import * as T from 'three'
import type {Panel,Deck} from './hair-cards.ts'
import type {HairShape} from './stormhair.ts'
import {clamp,smooth} from './math.ts'
import {mantleRear} from './hair-nape.ts'

const {max,min,ceil,sin,exp,abs}=Math
const vec=()=>new T.Vector3()
const quat=()=>new T.Quaternion()
const tip=(p:Panel)=>p.start+1+(p.rows-1)*p.n
// Start the turn towards the chest above a raised rim. Keep the first
// moving section below the ear on the hood, where the sides are open.
const hold=(outfit?:number)=>outfit===6?.164:outfit===9?.13:.108
const root=.626 // fraction of a short lock anchored at its styled root
const swing=.42,halfSwing=Math.cos(.5*swing),cotangent=1/Math.tan(.5*swing)

type Station={
  bone:T.Bone
  rest:T.Vector3
  goal:T.Vector3
  pos:T.Vector3
  speed:T.Vector3
  frame:T.Quaternion
  depth:number
  u:number
  pattern?:T.Vector3
}
type FallingLock={
  n:number,back:boolean,path:Station[],omega:number,drag:number,gravity:number,phase:number
  gathered?:'knot'|'plait'
}

type Field=T.BufferAttribute|T.InterleavedBufferAttribute

// Quadratic blend, easing the end half stations to their exact anchors.
export function smoothJoin(skinIndex:Field,skinWeight:Field,i:number,start:number,f:number,n:number){
  const c=Math.round(f),q=f-c
  const a=.5*(.5-q)**2*smooth(0,.5,n-f)
  const b=.5*(.5+q)**2*smooth(0,.5,f)
  skinIndex.setXYZ(i,start+max(c-1,0),start+c,start+min(c+1,n))
  skinWeight.setXYZ(i,a,1-a-b,b)
}

// A rooted lock keeps its combed shape above the nape. The sprung length
// below it is measured on the fitted surface, including the coat and collar.
export function groomFall(mesh:T.SkinnedMesh,panels:Panel[],data:Deck,look:HairShape){
  const low=hold(look.outfit),cape=look.outfit===6,raised=cape||look.outfit===9
  const old=mesh.skeleton
  const body=mesh.geometry.attributes.position
  const links:T.Bone[]=[]
  const point=vec(),other=vec()
  const shoulder=vec()
  function make(p:Panel,back:boolean,id:number){
    const src=data.chains[p.options.card?.chain??-1]
    const stiff=src?.stiffness??(back?.36:.64)
    const start=old.bones.length+links.length
    const n=back?clamp(ceil((low-body.getY(tip(p)))/(cape?.05:.069)),3,cape?9:7):2
    const path=Array.from({length:n+1},(_,i)=>{
      const bone=new T.Bone()
      bone.name='Tress '+id+' joint '+i
      links.push(bone)
      return {bone,rest:vec(),goal:vec(),pos:vec(),speed:vec(),frame:quat(),depth:0,u:i/n}
    })
    const omega=back?13+14*stiff:26+21*stiff
    const drag=omega*(1.04+.95*(src?.drag??.4))
    // Generated and unbound decks use zero as a neutral gravity offset.
    const gravity=clamp(9.81+(src?.gravity??0),.4,17)
    return {start,n,back,path,center:p,omega,drag,gravity,end:0,phase:id*2.396,
      tip:vec().fromBufferAttribute(body,tip(p)),shoulder:shoulder.clone(),line:Array.from({length:p.rows+1},vec)}
  }
  type Rig=ReturnType<typeof make>
  const rigs:Rig[]=[],assigned=new Map<number,Rig>()
  // Generated short cuts can contain a hundred flyaways without chains.
  // Bind nearby ends to a common guide, but never share a spring between
  // a temple lock and a back lock simply because a source ID was reused.
  for(const p of panels){
    if(p.family==='part'||(!p.options.card&&p.family!=='veil'))continue
    point.fromBufferAttribute(body,tip(p))
    // A short rear sprig can reach a raised collar too. Bind its fine
    // strands to the same shoulder motion as the longer sheets.
    const back=p.family==='veil'&&point.y<.054||raised&&p.family==='sprig'&&point.y<.111&&point.z<-.083
    if(back){
      // Two ends may meet over the spine after descending from opposite
      // shoulders. Include the collar crossing in the binding distance.
      let k=p.start+1
      for(let j=1;j<p.rows-1&&body.getY(k)>.006;j++)k+=p.n
      shoulder.fromBufferAttribute(body,k).lerp(other.fromBufferAttribute(body,k+p.n/2),.5)
    }
    let closest:Rig|undefined,best=Infinity
    for(const rig of rigs){
      if(rig.back!==back||!back&&rig.center.family!==p.family)continue
      const distance=point.distanceToSquared(rig.tip)+(back?.48*shoulder.distanceToSquared(rig.shoulder):0)
      const chain=p.options.card?.chain??-1
      const same=chain>=0&&chain===rig.center.options.card?.chain
      const score=same?.6*distance:distance
      if(score<best){best=score;closest=rig}
    }
    const nearby=best<=(back?.041:.065)**2
    const distant=back&&rigs.length<64&&best>.068**2
    if(!closest||!nearby&&rigs.length<44||distant){
      closest=make(p,back,rigs.length)
      rigs.push(closest)
    }
    assigned.set(p.seed,closest)
  }
  if(!links.length)return
  const parts=[mesh,...mesh.children.filter((p):p is T.SkinnedMesh=>p instanceof T.SkinnedMesh)]
  const skeleton=new T.Skeleton([...old.bones,...links],
    [...old.boneInverses,...links.map(()=>new T.Matrix4())])
  mesh.add(...links)
  for(const part of parts)part.bind(skeleton,new T.Matrix4())
  mesh.geometry.addEventListener('dispose',()=>skeleton.dispose())

  // Fine fibres inherit their owner rather than simulating extra strands.
  const groups=parts.map(part=>{
    const {position,skinIndex,skinWeight,lockInfo}=part.geometry.attributes
    const owner=part.geometry.userData.owners
    const runs:{begin:number,end:number,rig:Rig}[]=[]
    for(let i=0,next=0;i<position.count;i=next){
      const id=lockInfo.getY(i)
      next=i+1
      while(next<position.count&&lockInfo.getY(next)===id)next++
      const rig=assigned.get(owner?.[id]??id)
      if(rig)runs.push({begin:i,end:next,rig})
    }
    return {position,skinIndex,skinWeight,lockInfo,runs,detail:part!==mesh}
  })
  const sim=fall(mesh,look,rigs)
  function refit(){
    for(const rig of rigs){
      const {center:p,path,line}=rig
      line[0].fromBufferAttribute(body,p.start)
      for(let j=1;j<p.rows;j++){
        const i=p.start+1+(j-1)*p.n
        line[j].fromBufferAttribute(body,i).lerp(point.fromBufferAttribute(body,i+p.n/2),.5)
      }
      line[p.rows].fromBufferAttribute(body,tip(p))
      rig.end=min(line[p.rows].y,low-.035)
      for(const knot of path){
        let i=0,w=0
        if(rig.back){
          const y=low+(rig.end-low)*knot.u
          i=p.rows-1
          while(i>0&&line[i].y<y)i--
          const dy=line[i].y-line[i+1].y
          w=dy?clamp((line[i].y-y)/dy):0
        }else{
          const f=(root+(1-root)*knot.u)*p.rows
          i=min(p.rows-1,Math.floor(f));w=f-i
        }
        knot.rest.copy(line[i]).lerp(line[i+1],w)
        knot.depth=0
      }
    }
    for(const {position,skinIndex,skinWeight,lockInfo,runs,detail} of groups){
      for(const {begin,end,rig} of runs){
        const {path,n,back}=rig
        for(let i=begin;i<end;i++){
          let u=back?(low-position.getY(i))/(low-rig.end):(lockInfo.getX(i)-root)/(1-root)
          if(detail&&!back){
            // A short filament begins part way down a longer lock.
            point.fromBufferAttribute(position,i).sub(path[0].rest)
            other.subVectors(path[n].rest,path[0].rest)
            u=point.dot(other)/max(1e-7,other.lengthSq())
          }
          if(u<=0){skinIndex.setXYZ(i,0,0,0);skinWeight.setXYZ(i,1,0,0);continue}
          const f=min(1,u)*n,j=min(n-1,Math.floor(f)),w=f-j
          if(!back){
            skinIndex.setXY(i,rig.start+j,rig.start+j+1)
            skinWeight.setXY(i,1-w,w)
          }else{
            smoothJoin(skinIndex,skinWeight,i,rig.start,f,n)
            const z=path[j].rest.z+(path[j+1].rest.z-path[j].rest.z)*w
            const k=path[Math.round(f)]
            k.depth=max(k.depth,position.getZ(i)-z)
          }
        }
      }
      skinIndex.needsUpdate=skinWeight.needsUpdate=true
    }
    sim.reset()
  }
  refit()
  return {tick:sim.tick,refit}
}

// Both imported locks and our gathered braids use the same head socket,
// substeps and collar support. A gathered lock has a single centreline so
// its crossing strands cannot diverge on a fast turn.
export function fall(mesh:T.SkinnedMesh,look:HairShape,rigs:FallingLock[]){
  const big=+(look.body===1),mass=max(0,look.build??0),coat=look.outfit
  const low=hold(coat),lastTurn=coat===6?.039:coat===9?.064:big?-.043:-.081
  const point=vec()
  let ready=false,lastTime=0,lastWind=0,lastTorso:T.Quaternion|undefined
  function reset(){
    if(ready){
      ready=false
      tick(lastTime,0,lastWind,0,0,lastTorso)
      mesh.updateMatrixWorld()
    }
  }

  const origin=vec(),offset=vec(),skull=quat(),trunk=quat(),previous=vec(),prevHead=quat(),prevTrunk=quat()
  const now=vec(),head=quat(),chest=quat(),inv=quat(),backFrame=quat()
  const direction=vec(),axis=vec(),delta=vec(),next=vec(),arc=quat()
  // The upper collar is rounded. Sweep the gathered lock over its rim
  // along the surface normal, retaining contact under a large head turn.
  function rear(x:number,y:number,depth:number){
    const r=mantleRear(y)+depth+.018*big+.012*mass
    const collar=Math.sqrt(max(0,r*r-.71*x*x))
    return r+(collar-r)*smooth(.008,.073,y)
  }
  function support(p:T.Vector3,depth:number,restX:number,plait=false){
    point.copy(p).sub(now).applyQuaternion(backFrame).sub(offset)
    const {x,y}=point
    if(coat===6){
      if(y>.127)return
      if(plait){
        const excess=point.z+rear(x,y,depth)
        if(excess>0){
          const dx=clamp(250*(rear(x+.002,y,depth)-rear(x-.002,y,depth)),-1.5,1.5)
          const dy=clamp(250*(rear(x,y+.002,depth)-rear(x,y-.002,depth)),-2.6,0)
          const d=excess*smooth(.127,.092,y)/(1+dx*dx+dy*dy)
          point.x-=d*dx;point.y-=d*dy;point.z-=d
          p.copy(point).add(offset).applyQuaternion(chest).add(now)
        }
        return
      }
      const z=-(mantleRear(y)+depth+.018*big+.012*mass)
      if(point.z>z){
        point.z+=min(0,z-point.z)*smooth(.127,.077,y)
        p.copy(point).add(offset).applyQuaternion(chest).add(now)
      }
      return
    }
    const loose=coat===5&&!plait
    const top=loose?.097:.063
    if(y>top)return
    const slope=smooth(.037,-.087,y),waist=smooth(-.157,-.305,y)
    const breadth=smooth(.088,.182,abs(x))
    const neck=.008*smooth(.044,-.009,y)*smooth(-.099,-.039,y)
    const scapula=.005*smooth(-.078,-.149,y)*smooth(-.265,-.194,y)
    const skin=.077+.044*slope-.033*waist+scapula+big*(.017+.024*slope+neck)+.021*mass
    const layer=coat===7?.061:coat===9?.114:coat===5?0:coat===0?.078:coat===4?.061:.039
    // A turning shoulder catches the inner edges of the loose sheets
    // above the ribs. The broad vest carries them down to the waist.
    // Apply the support in chest space, leaving the pinned roots alone.
    let vest=0
    if(loose){
      const upper=big?.015*smooth(.067,-.021,y):.025*smooth(.005,-.085,y)
      const nape=.008*smooth(.086,.028,abs(x))*smooth(-.05,.015,y)
      vest=nape+upper*smooth(-.357,-.228,y)+.020*big*smooth(-.063,-.141,y)*smooth(-.382,-.275,y)
    }
    let limit=skin+vest+layer*smooth(.066,-.093,y)-.021*breadth
    // The open hood projects behind the shoulder blade. A returning
    // lock can swing back in towards the jacket below the fold.
    if(coat===9&&!plait)limit=max(limit,.292*smooth(-.21,-.1,y)+.021*big)
    const z=-(limit+depth+.003)
    // The reed keeper's scarf streams over the right shoulder. Guide
    // the loose locks to the left so its two free tails keep a lane.
    const knot=coat===1?smooth(.043,-.057,y)*smooth(-.28,-.194,y):0
    const side=coat===1?max(0,x-.17+.212*knot-.31*clamp(restX,-.12,.07)):0
    if(point.z>z||side){
      point.x-=side
      point.z+=min(0,z-point.z)*smooth(top,loose?.038:.015,y)
      p.copy(point).add(offset).applyQuaternion(chest).add(now)
    }
  }
  function project(p:T.Vector3,root:T.Vector3,length:number,node:Station){
    for(let pass=0;pass<6;pass++){
      p.sub(root).setLength(length).add(root)
      delta.copy(p)
      support(p,node.depth,node.rest.x,true)
      if(delta.distanceToSquared(p)<1e-12)break
    }
  }
  const temple=vec().set(0,.146,-.01)
  function tick(t:number,dt:number,wind:number,_yaw=0,_pitch=0,torso?:T.Quaternion){
    lastTime=t;lastWind=wind;lastTorso=torso
    const holder=mesh.parent
    if(!holder)return
    const socket=holder.parent as (T.Object3D&{shoulderFrame?:T.Quaternion})|null
    const worn=socket&&(socket.shoulderFrame||torso||socket.name==='Portrait socket')
    // Use only character-local transforms. The orbit turntable is above
    // this frame and never contributes to gravity or angular momentum.
    const scale=1/max(.001,holder.scale.x)
    offset.copy(holder.position).multiplyScalar(scale)
    if(worn){
      skull.copy(socket.quaternion).multiply(holder.quaternion)
      origin.copy(socket.position).multiplyScalar(scale)
    }else{
      skull.copy(holder.quaternion)
      origin.set(0,0,0)
    }
    if(torso||socket?.shoulderFrame)trunk.copy(torso??socket!.shoulderFrame!)
    else trunk.identity()
    const reset=!ready||dt>.17||origin.distanceToSquared(previous)>.021||
      abs(skull.dot(prevHead))<.825||abs(trunk.dot(prevTrunk))<.825
    if(ready&&dt<=0&&!reset&&origin.distanceToSquared(previous)<1e-12&&
      abs(skull.dot(prevHead))>1-1e-10&&abs(trunk.dot(prevTrunk))>1-1e-10)return
    const snap=reset||dt<=0
    const steps=snap?1:max(1,ceil(dt*120)),h=snap?0:dt/steps
    for(let step=1;step<=steps;step++){
      const f=step/steps,clock=t-(steps-step)*h
      now.lerpVectors(previous,origin,f)
      head.slerpQuaternions(prevHead,skull,f)
      chest.slerpQuaternions(prevTrunk,trunk,f)
      backFrame.copy(chest).invert()
      inv.copy(head).invert()
      for(const rig of rigs){
        const {path,n,omega,drag,gravity,back,phase,gathered}=rig
        const spring=omega*omega
        const retain=h*exp(-drag*h)
        const breeze=wind*(.48+.31*sin(2.06*clock+.18*phase)+.19*sin(3.3*clock+.38*phase))
        for(let j=0;j<=n;j++){
          const node=path[j],u=node.u
          const {frame,goal,rest,pos,speed}=node
          frame.copy(head)
          if(gathered==='knot')frame.slerp(chest,.87*smooth(.18,1,u))
          else if(gathered==='plait')frame.slerp(chest,smooth(0,.456,u))
          else if(back)frame.slerp(chest,smooth(low,lastTurn,rest.y))
          goal.copy(node.pattern??rest).add(offset).applyQuaternion(frame).add(now)
          if(!j){pos.copy(goal);continue}
          const parent=path[j-1]
          direction.subVectors(goal,parent.goal)
          let length=direction.length()
          if(node.pattern){
            // Blend tangent directions, never the lengths between two
            // differently rotated points. Otherwise an upward glance
            // stretches a long plait by the distance to the shoulder.
            axis.subVectors(node.pattern,parent.pattern!).applyQuaternion(frame)
            length=axis.length()
            direction.normalize().lerp(axis.normalize(),.56).setLength(length)
            goal.copy(parent.goal).add(direction)
            project(goal,parent.goal,length,node)
            direction.subVectors(goal,parent.goal)
          }
          if(length<.0001){pos.copy(goal);speed.setScalar(0);continue}
          // A damped mass on each guide, with an inextensible link to
          // its parent. Project velocity after the contact correction.
          const free=back?1:.12+.88*smooth(.249,.124,rest.y)
          const load=gathered?smooth(0,.43,u)*(gathered==='knot'?.39:.26):back?smooth(0,.48,u):.245*free
          const force=back?9.6:7.3
          delta.copy(parent.pos).add(direction)
          if(snap)next.copy(delta)
          else next.copy(pos).addScaledVector(speed,retain).lerp(delta,h*h*spring)
          next.addScaledVector(point.set(breeze*force,-gravity,-force*.2*breeze),
            load*(snap?1/spring:h*h))
          const bound=gathered?.001+u*u*(gathered==='knot'?.098:.073):back?.001+.073*u*u:free*(.0009+.0046*u)
          // On spawn or refit, settle each resting link against the
          // collar before its child inherits that position. Otherwise
          // the first live frame resolves the entire contact at once.
          const passes=gathered?0:snap&&back?9:1
          if(gathered){
            next.sub(goal).clampLength(0,bound).add(goal)
            // A broad pony has much more mass than its centre guide.
            // Bound each link's bend before projecting back to length.
            delta.copy(parent.pos).add(direction)
            next.sub(delta).clampLength(0,length*(gathered==='knot'?.196:.321)).add(delta)
            project(next,parent.pos,length,node)
          }
          for(let k=0;k<passes;k++){
            if(passes>1)delta.copy(next)
            next.sub(goal).clampLength(0,bound).add(goal)
            next.sub(parent.pos).setLength(length).add(parent.pos)
            if(back)support(next,coat===6?clamp(.007+node.depth,.014,.044):min(.033,node.depth),rest.x)
            if(passes>1&&next.distanceToSquared(delta)<1e-12)break
          }
          if(!back){
            next.sub(goal).clampLength(0,bound).add(goal)
            // Preserve the authored clearance at the brow and temples.
            axis.copy(rest).sub(temple).normalize().applyQuaternion(head)
            const d=point.subVectors(next,goal).dot(axis)
            if(d<0)next.addScaledVector(axis,-d)
          }
          if(snap)speed.setScalar(0)
          else speed.subVectors(next,pos).multiplyScalar(1/h).clampLength(0,3.5)
          pos.copy(next)
        }
        if(step!==steps)continue
        for(let j=0;j<=n;j++){
          const {pos,rest,bone,frame}=path[j]
          const a=path[max(0,j-1)],b=path[min(n,j+1)]
          if(gathered)direction.subVectors(b.rest,a.rest).normalize().applyQuaternion(frame)
          else direction.subVectors(b.goal,a.goal).normalize()
          axis.subVectors(b.pos,a.pos).normalize()
          // A short folded tuft can end beside its own root. Translation
          // keeps the pin fixed without a near-zero tangent flipping the tip.
          if(back&&j>0){
            arc.setFromUnitVectors(direction,axis)
            // The centreline can fold sharply at a collar. Keep the
            // broad ribbon edges within 24 degrees of their guide.
            if(arc.w<halfSwing){
              arc.w=cotangent*Math.sqrt(1-arc.w*arc.w)
              arc.normalize()
            }
          }else arc.identity()
          bone.quaternion.copy(inv).multiply(arc).multiply(frame)
          if(gathered==='knot'&&j){
            // Transport the broad cross-section without a sudden change
            // of roll at the ends. A small turn at the shaft can fold a
            // wide outer lock all the way back under its preceding ring.
            const rotation=a.bone.quaternion
            const angle=rotation.angleTo(bone.quaternion)
            if(angle>.129)bone.quaternion.slerp(rotation,1-.129/angle)
          }
          bone.position.subVectors(pos,now).applyQuaternion(inv).sub(offset)
            .sub(point.copy(rest).applyQuaternion(bone.quaternion))
        }
      }
    }
    previous.copy(origin);prevHead.copy(skull);prevTrunk.copy(trunk)
    ready=true
  }
  return {tick,reset}
}
