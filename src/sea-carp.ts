import * as T from 'three'
import {Draw,V,col} from './shape.ts'
import {TAU,random,smooth,clamp,sample} from './math.ts'
import {outerSea} from './bluewater.ts'
import {tideOrigin} from './offshore.ts'
import {skyPhase} from './atmosphere.ts'
import {carpScales} from './carp-scales.ts'
import type {World,Update} from './world.ts'

const {sin,cos,PI,abs,hypot,sqrt,atan2}=Math
const profile=[.084,.70,.91,1,.99,.886,.715,.512,.36,.247,.23]
const lift=(t:number)=>.016*sin(PI*(t-.12))
const white=0xffefc3,ink=0x281426,gold=0xffba37

// One unit from snout to tail joint, the flowing fins continue past the
// spine. Set zero UV for every painted detail outside the scale atlas.
function brocade(king:boolean,small:boolean){
  const d=new Draw()
  const red=king?0x134b77:0xce331c,orange=king?0x12a1a8:0xff7d21
  function skin(u:number,t:number){
    const r=sample(profile,t),a=TAU*u
    // Compress the tail stock to a sliver inside the fin membrane.
    const keel=smooth(.921,1,t)
    return V(.117*r*sin(a)*(1-.94*keel),lift(t)-.164*r*cos(a)*(1-.72*keel),.5-t)
  }
  const sides=small?24:40
  d.sheet(sides,small?32:48,skin,0xffffff,undefined,true)
  const bodyCount=d.count
  for(const end of [0,1]){
    const pole=d.add(V(0,lift(end),.5-end),end?red:ink)
    const first=end?bodyCount-sides-1:0
    for(let i=first;i<first+sides;i++)d.indices.push(pole,i+end,i+1-end)
  }
  // Flexible rays branch from a common root, splaying into a fork at
  // the tail. Fold the membrane between adjacent ribs like a paper fan.
  function fan(path:(t:number,f:number)=>T.Vector3,rays:number,n:number,tail=false){
    d.sheet(2*rays,n,(u,t)=>{
      const p=path(t,u)
      p.x+=.006*sin(t*PI)*cos(TAU*rays*u)
      return p
    },(u,t)=>{
      const ray=Math.round(u*2*rays)%2===0
      if((u===0&&!tail)||u===1)return king?gold:0xffc054
      if(t>.94)return white
      const c=col(red).lerp(col(orange),.86*t).lerp(col(white),smooth(.68,.99,t)*.77)
      if(tail){
        // A broken band of pigment follows the sweep of the outer rays.
        const band=t-.66+.16*u+.066*sin(13*u)
        const wash=smooth(.24,.035,abs(band))*(.63+.32*cos(8*u))
        c.lerp(col(king?0x073761:0x9c1824),wash)
        c.lerp(col(king?0x63e7cb:0xffc449),smooth(.077,.008,abs(band-.149))*.86)
      }
      if(ray)c.lerp(col(king?gold:white),(king?.49:.29)*(.74+.25*sin(27*u)))
      return c
    })
  }
  const length=king?.86:.47
  for(const s of [-1,1]){
    fan((t,u)=>{
      const curve=.62+.38*u+.029*cos(u*PI*6)+.062*sin(PI*u)
      const spread=king?.305:.201
      // Both halves share the centre ray all the way to the fork.
      return V(.094*t*smooth(.24,.61,t)*sin(5*t+(2+s)*u),lift(1)+s*u*(.034+t*spread+.089*sin(t*PI)),
        -.437-length*curve*t*(.86+.14*u))
    },13,22,true)
    // Pelvic and pectoral fins are swept back in flight.
    for(const v of [.245,.56]){
      const base=skin(.184,v)
      const span=(v<.4?1:.57)*(king?1.22:1)
      fan((t,u)=>V(
        s*(base.x-.02+span*(.29*t*(1-.58*u)+.077*sin(t*PI))),
        base.y+.031-.079*u-span*t*(.09+.053*sin(PI*t)+.062*sin(PI*u)),
        base.z-.06*u-span*t*(.178+.219*u+.039*sin(u*5*PI)+.072*sin(u*PI))),9,11)
    }
    // Draw the iris, pupil and ink rim on a single lens. Only the rim
    // follows the slope of the cheek, leaving a round pupil.
    const eye=skin(.272,.113)
    const lens=(u:number,r:number)=>{
      const p=skin(.272+.047*r*sin(TAU*u),.113-.036*r*cos(TAU*u))
      const rim=smooth(.57,1,r)
      p.x=s*(eye.x+(p.x-eye.x)*rim+.002+.019*(1-r*r))
      p.y+=(eye.y+.035*r*sin(TAU*u)-p.y)*(1-rim)
      return p
    }
    const spokes=small?16:24
    const centre=d.add(lens(0,0),ink)
    d.sheet(spokes,10,(u,v)=>lens(u,.07+.93*v),(u,v)=>{
      if(v<.48||v>.84)return ink
      const glow=clamp(.49-.56*sin(TAU*u)+.12*sin(7*TAU*u))
      return col(0x88382a).lerp(col(0xffd760),glow)
    })
    for(let j=0;j<spokes;j++)d.indices.push(centre,centre+j+2,centre+j+1)
    d.egg(lens(.128,.34),[.006,.008,.008],0xfff9df,8,5)
    d.egg(lens(.619,.53),[.002,.003,.003],white,6,4)
    // The curved lips and paired barbels carry the point of the nose.
    d.stroke([[0,0,.505],[.026*s,-.009,.493],[.045*s,-.014,.476]],t=>.009-.004*t,0xf29955,6,6)
    const whisker=king?.46:.188
    d.stroke([[.028*s,-.017,.49],[.086*s,-.05,.494],[.137*s,-.072,.421],
      [.167*s,-.057,.43-whisker*.67],[.18*s,-.117,.41-whisker]],t=>.006*(1-.84*t),gold,6,17)
    if(king){
      d.stroke([[.053*s,.069,.37],[.048*s,.125,.304],[.066*s,.195,.259],
        [.061*s,.212,.176]],t=>.018-.016*t,gold,7,10)
      d.stroke([[.052*s,.14,.301],[.096*s,.169,.288],[.109*s,.2,.278]],t=>.009-.008*t,0xffdb75,6)
    }
  }
  fan((t,u)=>{
    const v=.28+.502*u,r=sample(profile,v)
    return V(.015*sin(u*7+t)*t,lift(v)+.151*r+t*(.041+.124*(1-u)+.027*sin(PI*u)),.5-v-.146*t)
  },11,8)
  // The eye and fin meshes share the same batch and white texel.
  d.uv.fill(0,bodyCount*2)
  const geo=d.geometry()
  const mat=new T.MeshLambertMaterial({map:carpScales(king),vertexColors:true,side:T.DoubleSide})
  const mesh=new T.SkinnedMesh(geo,mat)
  mesh.name=king?'Carp King':'Festival carp'
  const steps=20
  const joints=new Uint16Array(4*d.count),weights=new Float32Array(4*d.count)
  const bones=Array.from({length:steps+1},(_,i)=>{
    const b=new T.Bone()
    b.position.z=.5-i*.1
    mesh.add(b)
    return b
  })
  for(let i=0;i<d.count;i++){
    const bone=clamp((.5-d.pos[3*i+2])*10,0,steps-.001)
    const k=Math.floor(bone),f=bone-k
    joints[i*4]=k;joints[i*4+1]=k+1
    weights[i*4]=1-f;weights[i*4+1]=f
  }
  geo.setAttribute('skinIndex',new T.BufferAttribute(joints,4))
  geo.setAttribute('skinWeight',new T.BufferAttribute(weights,4))
  mesh.bind(new T.Skeleton(bones))
  mesh.boundingSphere=new T.Sphere(V(),2.1)
  const axis=V()
  function bend(phase:number,curve:number,roll:number){
    for(let i=0;i<=steps;i++){
      const t=i*.1,b=bones[i]
      const yaw=(.074+.39*smooth(.34,1.18,t))*sin(phase-4.52*t)
      const arch=curve*(.5-t)+.103*smooth(.82,1.71,t)*cos(phase-6*t)
      b.rotation.set(arch,yaw,roll*sin(2*t+phase*.33),'YXZ')
    }
    bones[5].position.set(0,0,0)
    // Integrate the tangent in both directions from the centre of mass
    // so every section keeps the same length when the spine bends.
    for(let k=1;k<=steps;k++){
      const i=k<=5?5-k:k
      const j=k<=5?i+1:i-1
      const delta=k<=5?.05:-.05
      bones[i].position.copy(bones[j].position)
      bones[i].position.add(axis.set(0,0,delta).applyQuaternion(bones[j].quaternion))
      bones[i].position.add(axis.set(0,0,delta).applyQuaternion(bones[i].quaternion))
    }
  }
  return {mesh,bend}
}

// Sea-level spray, arcing droplets and little four-point glints share
// one dynamic batch. Reuse the swell coordinates even across a sea fold.
function foam(w:World,small:boolean){
  const segments=small?36:60,drops=small?34:68,stars=22
  // Allow both splashes to overlap while the king is still in flight.
  const capacity=4*(2*(3*segments+drops)+2*stars)
  const positions=new T.BufferAttribute(new Float32Array(3*capacity),3).setUsage(T.DynamicDrawUsage)
  const colors=new T.BufferAttribute(new Float32Array(4*capacity),4).setUsage(T.DynamicDrawUsage)
  const g=new T.BufferGeometry()
  g.setAttribute('position',positions);g.setAttribute('color',colors)
  const indices=[]
  for(let i=0;i<capacity;i+=4)indices.push(i,i+1,i+2,i,i+2,i+3)
  g.setIndex(indices)
  g.setDrawRange(0,0)
  const mesh=new T.Mesh(g,new T.MeshBasicMaterial({side:T.DoubleSide,vertexColors:true,depthWrite:false,transparent:true,forceSinglePass:true}))
  mesh.name='Scattered pearls'
  mesh.frustumCulled=false
  mesh.visible=false
  w.root.add(mesh)
  let count=0
  const pearl=col(0xe5ffed),aqua=col(0x89ebee),deep=col(0x118fa2),light=col(0xffde81)
  function add(x:number,y:number,z:number,c:T.Color,alpha=1){
    positions.setXYZ(count,x,y,z)
    colors.setXYZW(count++,c.r,c.g,c.b,alpha)
  }
  const across=V()
  function diamond(x:number,y:number,z:number,b:number,h:number,c:T.Color){
    add(x,y+h,z,c);add(x+across.x*b,y,z+across.z*b,c)
    add(x,y-h,z,c);add(x-across.x*b,y,z-across.z*b,c)
  }
  function reset(){
    count=0
    across.setFromMatrixColumn(w.camera.matrixWorld,0)
  }
  function draw(){
    mesh.visible=count>0
    g.setDrawRange(0,count/4*6)
    if(!count)return
    const night=smooth(.55,.98,skyPhase.value)
    mesh.material.color.setRGB(1-.78*night,1-.47*night,1-.24*night)
    for(const a of [positions,colors]){
      a.clearUpdateRanges();a.addUpdateRange(0,count*a.itemSize);a.needsUpdate=true
    }
  }
  function splash(x:number,z:number,t:number,time:number,size:number,yaw:number,entry:boolean){
    const age=t/(1.37*sqrt(size))
    if(age<0||age>=1)return
    const seed=random(entry?319:4232)
    // The tail kicks water back on launch. At entry a low sheet runs
    // forward past the nose. Both leave a quieter broken rim behind.
    const radius=size*(.14+1.48*sqrt(age)),push=entry?1:-1
    const fx=push*sin(yaw),fz=push*cos(yaw)
    const fade=smooth(0,.04,age)*smooth(1,.26,age)
    const crest=size*smooth(0,.09,age)*smooth(.39,.13,age)
    const drift=size*.14*smooth(0,.27,age),kick=age*size*1.12
    const tide=.016+.015*sin(.92*time)
    for(let k=0;k<3;k++){
      const start=seed()*TAU
      if(k===2&&!crest)continue
      const base=radius*(1-.22*k)
      const spread=size*(k===1?.23:.11)*(1-.74*age)
      const rim=k===1?aqua:pearl,strength=k===2?fade*smooth(.39,.23,age):fade
      for(let i=0;i<segments;i++){
        for(let j=0;j<2;j++){
          const angle=start+TAU*(i+j)/segments
          const sx=cos(angle),sz=sin(angle),front=.5+.5*(sx*fx+sz*fz)
          const fringe=smooth(-.82,.71,sin(7*angle+3*age)+.77*cos(3*angle)+.41*sin(17*angle))
          const inner=base*(1+.047*sin(5*angle)+.03*sin(11*angle))
          const alpha=strength*(.09+.91*fringe)
          for(let side=0;side<2;side++){
            const edge=side===j,r=edge?inner+spread*(.42+.66*fringe):inner
            const u=x+sx*r+fx*drift,v=z+sz*r+fz*drift
            const ox=u+tideOrigin.value.x,oz=v+tideOrigin.value.y
            const water=tide+.017*sin(.87*ox-.43*oz-.78*time)+.009*sin(2.2*ox+.9*oz+1.83*time)
            const crown=edge&&k===2?crest*(.14+.39*front)*(.23+.77*fringe):0
            add(u,water+crown,v,edge?rim:deep,alpha*(edge?1:k===1?.04:.46))
          }
        }
      }
    }
    for(let i=0;i<drops;i++){
      const a=seed()*TAU,r=(.22+seed()*2.7)*age*size
      const h=age*(2.3+seed()*3.8)*size-4.905*t*t
      const b=(.007+.019*seed())*sqrt(size)*(1-age)
      if(h>0)diamond(x+cos(a)*r+fx*kick,h,z+sin(a)*r+fz*kick,b,b*(1.16+abs(.21-age)*7),i%4===0?aqua:pearl)
    }
  }
  function glints(p:T.Vector3,size:number,t:number){
    const rng=random(8519)
    for(let i=0;i<stars;i++){
      const a=rng()*TAU
      const r=size*(.29+rng()*.38)
      const h=size*.103*Math.max(0,sin(t*8.2+21*rng()))**8
      const x=p.x+cos(a)*r,y=p.y+size*(rng()-.28),z=p.z+sin(a)*r
      if(h<.002||y<.12)continue
      diamond(x,y,z,h*.21,h,light);diamond(x,y,z,h*.84,h*.17,pearl)
    }
  }
  return {reset,draw,splash,glints}
}

type Blocked=(x:number,z:number,r:number)=>boolean
type Flight={x:number,z:number,yaw:number,size:number,king:boolean,range:number,air:number}

/** A straight flight across the view with room for both impact rings.
 * Require a deep occupied corridor, not just a clear take-off point. */
function choose(w:World,blocked:Blocked,eye:T.Vector3,rng:()=>number,boat?:{x:number,z:number}):Flight|undefined{
  const king=rng()<1/180
  const size=king?5.42:.77+rng()*.64
  const air=sqrt(size)*(king?1.01:.89+.24*rng())
  const range=size*(king?3.01:3.52+.81*rng())
  const clearance=size*(king?.79:1.33)
  const angle=atan2(-w.camera.matrixWorld.elements[8],-w.camera.matrixWorld.elements[10])
  // The low seat is offset to port. The upright neck is about .45 rad
  // across from the centre-to-seat bearing. Keep the apex in open water.
  const seat=boat?hypot(eye.x-boat.x,eye.z-boat.z):0
  const neck=boat&&seat>.5&&seat<1.3?atan2(eye.x-boat.x,eye.z-boat.z)+.45:undefined
  const frame=atan2(.86,w.camera.projectionMatrix.elements[0])
  for(let tryNo=0;tryNo<6;tryNo++){
    // If the straight-ahead water is occupied, sample the edges of the
    // frame and the next swell beyond it before abandoning this leap.
    const offset=(rng()-.5)*(tryNo<3?Math.min(2*frame,.98):1.35)
    let look=angle+offset
    if(neck!==undefined&&cos(look-neck)>.96){
      look=angle-offset
      if(cos(look-neck)>.96)continue
    }
    const distance=king?36+rng()*6:(tryNo<3?16:22)+rng()*9
    const yaw=look+(rng()<.5?-1:1)*(1.22+.74*rng())
    const x=eye.x+sin(look)*distance,z=eye.z+cos(look)*distance
    // Allow the entire hull, including fins, to advance at full speed
    // throughout the flight, regardless of which way the player steers.
    if(boat&&hypot(x-boat.x,z-boat.z)<5.68+range*.5+air*1.38*6.2)continue
    if(hypot(x,z)>outerSea-range*.8||hypot(x,z)<36||hypot(x-89.7,z-26)<11
      ||hypot(x-113.22,z-130)<15+range*.5+size*1.78)continue
    let clear=true
    const steps=Math.ceil((range+size*2)/clearance)
    for(let i=0;i<=steps&&clear;i++){
      const d=(i/steps-.5)*(range+size*2)
      const u=x+sin(yaw)*d,v=z+cos(yaw)*d
      if(blocked(u,v,clearance)||w.ground(u,v)>-(king?2.3:1.16)){clear=false;break}
      for(const side of [-1,1])if(w.ground(u+cos(yaw)*clearance*side,v-sin(yaw)*clearance*side)>-.6)clear=false
    }
    if(clear)return {x,z,yaw,size,king,range,air}
  }
}

export function seaCarp(w:World,blocked:Blocked,small:boolean,reduce:()=>boolean,
  vessel?:()=>{x:number,z:number}|undefined):Update{
  const rng=random(418313)
  const fish=[brocade(false,small),brocade(true,small)]
  for(const {mesh} of fish){w.root.add(mesh);mesh.visible=false}
  const spray=foam(w,small)
  let wait=6,flight:Flight|undefined,age=0
  function stop(){
    for(const {mesh} of fish)mesh.visible=false
    spray.reset();spray.draw()
    flight=undefined
    wait=6+rng()*9
  }
  return (time,dt,eye)=>{
    if(!flight){
      wait-=dt
      if(wait>0)return
      wait=3+rng()*3
      const boat=vessel?.()
      if(reduce()||eye.y>9||hypot(eye.x,eye.z)<30||(!boat&&w.ground(eye.x,eye.z)>-.48))return
      flight=choose(w,blocked,eye,rng,boat)
      if(!flight)return
      age=-.21*flight.air
    }
    const {x,z,yaw,size,range,air,king}=flight
    age+=dt
    if(reduce()||age>air+1.39*sqrt(size)||hypot(x-eye.x,z-eye.z)>72){stop();return}
    const {mesh,bend}=fish[king?1:0]
    const phase=age/air
    const dx=sin(yaw)*range,dz=cos(yaw)*range
    const h=4.905*age*(air-age)
    mesh.position.set(x+dx*(phase-.5),h,z+dz*(phase-.5))
    const speed=range/air,vertical=9.81*(air*.5-age)
    const g=sqrt(speed*speed+vertical*vertical)
    const curvature=clamp(9.81*speed*size/(g*g*g),0,.85)
    mesh.visible=phase<1.37
    if(mesh.visible){
      mesh.rotation.set(-atan2(vertical,speed),yaw,.38*sin(5.2*phase-.48),'YXZ')
      if(h>.35*size)w.spot?.(king?'king':'carp',mesh.position)
      mesh.scale.setScalar(size)
      bend(phase*8.72,curvature,.22)
    }
    spray.reset()
    spray.splash(x-dx*.5,z-dz*.5,age+.067*air,time,size,yaw,false)
    spray.splash(x+dx*.5,z+dz*.5,age-.931*air,time,size,yaw,true)
    if(king&&mesh.visible)spray.glints(mesh.position,size,phase)
    spray.draw()
    if((age>=0&&age<dt||age>=air&&age<air+dt)&&!reduce())w.sound('splash',mesh.position)
  }
}
