import * as T from 'three'
import {clamp,mix,smooth} from './math.ts'
import {bodyScale,sameLook,type Look} from './recipe.ts'
import {glaze,type Art} from './paint.ts'
import {person,palm,reach,type PersonPose} from './people.ts'
import {portrait} from './portraits.ts'
import {actorPortrait} from './performer.ts'
import {PerformanceLegs} from './performance-legs.ts'
import {PoseTransition} from './pose-transition.ts'
import {discard} from './lettering.ts'
import {prepareRider} from './boarding.ts'
declare const __PUBLIC__:boolean
import {residentLOD} from './resident-lod.ts'
import {expeditionWear,photographerLook} from './turtle-photographer.ts'
import type {Costume} from './cast-buffer.ts'

const {sin,cos,abs,min,max}=Math
// turtle-shell.ts, in turtle space. The toes also have to clear the
// vertical face of the breasthook in front of the bench.
const deck=.36,seat=.82,bench=.965,wall=1.73

// Only this seated copy has a fixed pelvis and knees. Compress the
// trousers or the loose back of a skirt against the thwart once, mapping
// the support lift back through each vertex's weighted skin transform.
function pressSeat(mesh:T.SkinnedMesh,z:number,h:number){
  const {position,skinIndex,skinWeight}=mesh.geometry.attributes
  const skin=mesh.skeleton
  skin.update()
  const matrix=new T.Matrix3(),v=new T.Vector3()
  const m=matrix.elements,b=skin.boneMatrices!
  const top=(seat-deck-.002)/h
  const patch:number[]=[]
  const cloth=skin.bones.map(b=>/^(Hip |Knee |Pelvis|Thigh |Panel |Skirt )/.test(b.name))
  for(let j=0;j<position.count;j++){
    if(!cloth[skinIndex.getX(j)]||position.getY(j)<.36||position.getY(j)>1.18)continue
    mesh.getVertexPosition(j,v)
    const lip=abs(z+h*v.z-bench)
    if(v.y>top+.013||v.y<top-.13||lip>.28)continue
    const d=top-v.y,lift=.5*(d+Math.sqrt(d*d+.000078))*smooth(.28,.224,lip)
    m.fill(0)
    for(let i=0;i<4;i++){
      const weight=skinWeight.getComponent(j,i)
      if(!weight)continue
      const start=16*skinIndex.getComponent(j,i)
      for(let c=0;c<3;c++)for(let r=0;r<3;r++)
        m[3*c+r]+=weight*b[start+c*4+r]
    }
    v.set(0,lift,0).applyMatrix3(matrix.invert())
    patch.push(j,position.getX(j)+v.x,position.getY(j)+v.y,position.getZ(j)+v.z)
  }
  // The generic bend pass restores rest coordinates on every tick.
  // Reinstate only the seated points, without accumulating displacement.
  return ()=>{
    for(let i=0;i<patch.length;i+=4)position.setXYZ(patch[i],patch[i+1],patch[i+2],patch[i+3])
  }
}

function embark(look:Look,art?:Art,stage?:Costume){
  const body=new T.Group()
  body.name='Traveller · forward thwart'
  const outerwear=sameLook(look,photographerLook)?expeditionWear:undefined
  const rig=person(body,0,look,undefined,{outerwear,body:stage?.body})
  const {mesh,fit:f}=rig,stock=mesh.material
  const face=look.face>=4?actorPortrait(rig.head,3,look,rig,undefined,stage?.head,'world'):
    portrait(rig.head,3,look,rig)
  if(stock!==mesh.material)stock.dispose()
  body.traverse(o=>{
    if(o instanceof T.Mesh)for(const m of [o.material].flat())m.userData.islander=true
  })
  if(art)glaze(body,art)

  // The seated pose uses the same two-link solve, wrist twist and leg
  // surface as a walker. Both feet are pinned in the moving boat frame.
  const legs=new PerformanceLegs(),pose=new PoseTransition()
  const p:PersonPose={performance:legs,transition:pose,speed:0,stride:0,yL:0,yR:0,
    pitch:0,yaw:0,smile:.14,speaking:0,wave:0,work:0}
  const k=f.scale,h=look.height,L=f.hip-.087*k
  const rise=(seat-deck)/h,shin=L*.478*h
  const short=smooth(.445,.33,shin),perch=smooth(.338,.27,shin)
  const z=bench-.05+.105*short+.063*perch
  legs.weight=1
  legs.key.y=(rise+.113*k-f.hip+.005*k)/L
  const supports=rig.arms.map(hand=>{
    const s=hand.s,i=s<0?0:1,foot=legs.key.feet[i]
    foot.x=s*(f.leg+.046*k)/L
    foot.z=min((wall-z)/h-.22*k,L*(.512+.036*s))/L
    foot.yaw=s*(.135+.05*short)
    foot.knee=s*.18
    foot.pitch=.29*short*short
    const hip=mesh.skeleton.getBoneByName('Hip '+s)!.position
    const knee=mesh.skeleton.getBoneByName('Knee '+s)!.position
    return {hip,knee,hand,foot,aim:new T.Vector3(),normal:new T.Vector3(),contact:new T.Vector3()}
  })
  // Calibrate once in unscaled actor coordinates. A high hem, a broad
  // thigh and a shallow shoe all move the contact surface independently.
  const v=new T.Vector3(),pole=new T.Vector3()
  const {position,skinIndex}=mesh.geometry.attributes
  const legEnd=mesh.geometry.userData.photographerLegs??position.count
  const lower=mesh.skeleton.bones.map(b=>/^(Hip |Knee |Pelvis|Thigh )/.test(b.name))
  const shoes=mesh.skeleton.bones.map(b=>b.name.startsWith('Boot '))
  function sample(){
    rig.tick(0,0,p)
    body.updateMatrixWorld(true)
  }
  sample()
  let base=Infinity
  const soles=[Infinity,Infinity]
  for(let j=0;j<position.count;j++){
    const bone=skinIndex.getX(j)
    if(shoes[bone]){
      mesh.getVertexPosition(j,v)
      const i=v.x<0?0:1
      soles[i]=min(soles[i],v.y)
    }else if(lower[bone]&&position.getY(j)>f.hip-.32*k&&j<legEnd){
      // The loose raincoat tail drapes over the seat. Only the trousers
      // set the height of the pelvis, before pressing the hem to the wood.
      mesh.getVertexPosition(j,v)
      if(abs(v.z)<.071*k&&abs(v.x)<f.leg*1.5)base=min(base,v.y)
    }
  }
  if(Number.isFinite(base))legs.key.y+=clamp(rise-.006*k-base,-.06*k,.06*k)/L
  for(let i=0;i<2;i++)if(Number.isFinite(soles[i]))supports[i].foot.y-=soles[i]/L
  sample()
  for(const {hip,knee,hand,aim,normal,contact} of supports){
    aim.subVectors(knee,hip)
    const span=aim.length()
    aim.normalize()
    normal.set(0,1,0).addScaledVector(aim,-aim.y).normalize()
    const at=(hand.s<0?.521:.588)-(look.outfit===8?.085:0)-.107*perch
    let heel=0,tip=0
    for(let j=0;j<position.count;j++){
      if(!lower[skinIndex.getX(j)]||position.getY(j)<f.hip-L*.62)continue
      mesh.getVertexPosition(j,v).sub(hip)
      const d=v.dot(aim),a=d/span
      if(a<at-.07||a>.94||abs(v.x-d*aim.x)>.032*k)continue
      const r=v.dot(normal)
      if(r>.159*k)continue
      if(a<at+.14)heel=max(heel,r)
      if(a>at+.24)tip=max(tip,r)
    }
    heel ||= f.leg
    contact.lerpVectors(hip,knee,at).addScaledVector(normal,heel+.026*k)
    contact.x+=hand.s*.016*k
    aim.addScaledVector(normal,clamp(((tip||heel)-heel-.013*k)/(.15*k),-.39,.05))
    aim.x-=hand.s*.15
    normal.negate()
  }
  const contact=pressSeat(mesh,z,h)
  const angles=new T.Euler(0,0,0,'YXZ')
  let lean=0,turn=0
  pose.turn=(joint,q)=>{
    if(joint==='chest')q.setFromEuler(angles)
  }
  pose.arm=({s,shoulder,elbow,wrist})=>{
    const {hand,contact,aim,normal}=supports[s<0?0:1]
    // A short arm needs a little clavicle glide to rest on a steep
    // thigh. Keep bend reserve for a turn away from that hand.
    const slack=shoulder.rest.y-wrist.rest.y-shoulder.position.distanceTo(contact)
    const advance=clamp(.028*k-slack,0,.038*k)
    if(advance)shoulder.position.addScaledVector(v.subVectors(contact,shoulder.position).normalize(),advance)
    reach(shoulder,elbow,wrist,shoulder.position,contact,pole.set(s*.46,-.17,-1),.016*k)
    wrist.quaternion.copy(palm(s,v.copy(aim),pole.copy(normal)))
    hand.fingers(.053,.18,0,0,0)
  }
  body.scale.copy(bodyScale(look))
  body.position.set(0,deck,z)
  const lod=residentLOD(body,mesh)
  function dispose(){
    lod.dispose()
    body.removeFromParent()
    discard(body)
  }
  function tick(t:number,dt:number,speed:number,steering:number,down=0){
    const pace=clamp(abs(speed)/6.2),yaw=clamp(steering,-1,1)
    const damp=1-Math.exp(-dt*5.6)
    turn=mix(turn,yaw,damp)
    lean=mix(lean,turn*pace,damp*.61)
    const glance=.11*sin(.73*t)*smooth(-.37,.91,cos(.51*t))*(1-abs(turn))
    const lift=.012*sin(1.64*t)
    angles.set(.119+.074*pace+lift+.16*perch,.112*turn+.27*glance,-.09*lean+.009*sin(t*1.51))
    p.yaw=.36*turn+glance
    p.pitch=-.046+.021*sin(.89*t)-.015*pace-.36*down
    rig.tick(t,dt,p)
    contact()
    face.tick(t,dt,.22*yaw+.068*sin(1.34*t),-.048+lift-.64*down,0,p.smile,
      .29+.59*pace,.07*pace,0,rig.chest.quaternion)
  }
  return {body,tick,look,dispose}
}

// Bench-relative origin for the rescue cut. The frame faces positive Z.
export function seatedPhotographer(){
  const {body:rider,tick,dispose}=embark(photographerLook)
  rider.position.set(0,deck-seat,0)
  const body=new T.Group()
  body.add(rider)
  tick(0,0,0,0)
  return {body,tick,dispose(){body.removeFromParent();dispose()}}
}

export function turtleRider(boatRoot:T.Group,art:Art,visitor:()=>Look){
  let rider:ReturnType<typeof embark>|undefined
  let pending:{look:Look,cancel:()=>void}|undefined
  return (time:number,dt:number,speed:number,turn:number,active:boolean,wide:number)=>{
    if(!active){
      pending?.cancel()
      pending=undefined
      if(rider)rider.body.visible=false
      return
    }
    const current=visitor()
    if(pending){
      if(sameLook(current,pending.look))return
      pending.cancel()
      pending=undefined
    }
    if(!rider||!sameLook(current,rider.look)){
      rider?.dispose()
      rider=undefined
      const look={...current}
      const cancel=typeof __PUBLIC__!=='undefined'&&__PUBLIC__?undefined:prepareRider(look,stage=>{
        pending=undefined
        if(!sameLook(look,visitor()))return
        rider=embark(look,art,stage)
        rider.body.visible=false
        boatRoot.add(rider.body)
      })
      if(cancel){pending={look,cancel};return}
      rider=embark(look,art)
      boatRoot.add(rider.body)
    }
    rider.body.visible=wide>.18
    if(rider.body.visible)rider.tick(time,dt,speed,turn)
  }
}
