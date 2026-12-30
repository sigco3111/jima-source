import * as T from 'three'
import {V} from './shape.ts'
import type {Scope} from './modelposes.ts'

const {sin,cos,sqrt}=Math
const q=()=>new T.Quaternion()
const rot=(x:number,y=0,z=0)=>q().setFromEuler(new T.Euler(x,y,z,'YXZ'))
const cross=(a:T.Vector3,b:T.Vector3)=>V().crossVectors(a,b).normalize()
const down=V(0,-1,0)
const basis=(x:T.Vector3,y:T.Vector3,z:T.Vector3)=>q().setFromRotationMatrix(new T.Matrix4().makeBasis(x,y,z))

// The thumb is opposed in the open hand. Roll the saddle out of opposition
// for a planted palm, preserving the two distal hinges and the nail plane.
function plantThumb(wrist:T.Bone){
  const root=wrist.parent
  const thumb=root?.getObjectByName('Thumb 1 0')
  if(!thumb||!root)return
  const pivot=thumb.position.clone()
  const swivel=q().setFromAxisAngle(V(0,0,1).applyQuaternion(wrist.quaternion),.578)
  for(let i=0;i<3;i++){
    const bone=i===0?thumb:root.getObjectByName('Thumb 1 '+i)
    if(!bone)continue
    bone.position.sub(pivot).applyQuaternion(swivel).add(pivot)
    bone.quaternion.premultiply(swivel)
  }
}

// Settle onto folded legs, plant one palm and turn to listen. All contacts
// live in character coordinates so orbiting the camera cannot move a hand.
export function recline(scope:Scope,time:number){
  const {f,hip,chest,neck,head,legs,arms,panels,breathe,reach,palm}=scope
  const k=f.scale,broad=+(f.name==='Isao'),compact=f.name==='Rin',mass=f.build??0
  // A fuller shoulder needs room below the collar during deep flexion.
  const fullness=Math.min(1,Math.max(0,mass*1.72)),bulk=broad*fullness
  const pulse=.71*sin(2.18*time)+.194*sin(3.474*time)
  const pivot=rot(0,-.695)
  const local=(x:number,y:number,z:number)=>V(x,y,z).multiplyScalar(k).applyQuaternion(pivot)
  const turn=(x:number,y=0,z=0)=>rot(x,y,z).premultiply(pivot)

  // Invert the pelvis slider in bodySculpt. These support heights fit the
  // subdivided seat, lateral knee and inner forefoot pads, in metres.
  const baseWidth=broad?.106:compact?.087:.093
  const spread=((f.leg-baseWidth)/k-.009*mass)/.014
  // The pilot's shorter inseam shifts the support from the lateral
  // knee towards its fold at narrow widths. Heights are in unscaled
  // metres and use the signed dials measured on the joined surface.
  const rise=f.rise??.47,tissue=f.fullness??0,shape=f.muscle??0
  const pad=Math.max(0,tissue),tone=Math.max(0,shape)
  const narrow=.25*(1-mass)*(1-spread)
  // Rin shares Nao's forefoot profile. Her shorter torso needs more
  // forward pelvic tilt at full volume without splaying the thighs.
  const crease=broad?.117*pad+.024*tone:compact?.14*pad:0
  const spreadFold=broad*crease*.34+.086*bulk*pad*tone*(1-rise)
  const height=rise-.47
  const seat=broad?
    .1094+.0099*mass+.011*spread+.0013*(bulk+height)
    -.00106*(tissue+pad)-.0016*(shape+tone)+narrow*(.004*rise+.002*tone-.0017):
    compact?.10905+.0065*mass+.0068*spread+.0047*rise+.0059*pad+.0025*tone:
    .1157+.00637*(.932-f.hip)+.01055*mass+.01035*spread
    +.05*(f.hip-.83-.102*(f.rise??0))/k+.0097*pad+.006*tone
  const kneePad=broad?
    .05634+.00475*mass+.00993*spread+.00035*height
    +.00271*tissue+.00336*shape+.00438*pad+.00488*tone:
    compact?.05185+.00525*mass+.01085*spread+.002*narrow
    +.0021*tissue+.00204*shape+.0041*pad+.005*tone:
    .05075+.0047*mass+.00815*spread+.0058*pad+.003*tone
  const footPad=broad?.0513+.0015*mass+.0029*spread+.0017*pad+.002*tone:
    .04978+.00455*mass+.0072*spread+.00181*pad+.00092*tone
  const offset=broad?.00022+.00039*mass+.00042*spread-.00066*shape-.00162*pad:
    compact?.0001:.00065+.0006*mass
  hip.position.set(.046*k,seat*k,.037*k)
  // Let the pelvis follow the ribs. Shorter waists need more rotation
  // to keep the front crease open as the supporting arm reaches.
  const follow=broad?.152:compact?.079:-.009
  hip.quaternion.copy(turn(.146+follow*fullness+crease,-.081-.039*bulk,.006+.0105*mass-.0165*spread+.007*bulk))
  // Both thighs drive the shared hip patch. Put both in the seated pose
  // before measuring either one, even when coming straight from a walk.
  const prime=scope.seated?.heights.some(Number.isNaN)
  for(let phase=prime?0:1;phase<=1;phase++)for(const [i,{s,thigh,knee,foot}] of legs.entries()){
    const p=hip.carry(thigh)
    const padShift=broad*narrow*(s<0?.0026*(1-pad)*(1-tone)-.0013*pad*tone:.0059*pad*tone)
    const pending=scope.seated&&Number.isNaN(scope.seated.heights[i])
    const contact=phase&&pending?scope.seated!.contact(knee):undefined
    let ky=pending||!scope.seated?(kneePad-offset*s+padShift)*k:scope.seated.heights[i]
    // Solve once after a refit. Breathing and the listening turn leave both
    // legs still, so subsequent frames reuse the measured support height.
    let lastGap=0,lastY=ky
    for(let settle=0;;settle++){
      let fy=(footPad-.00016*s)*k
      const upper=thigh.rest.y-knee.rest.y,lower=knee.rest.y-foot.rest.y
      const a=(s>0?.553:-.424)+s*spreadFold,b=s>0?.714:.896
      const d=sqrt(upper*upper-(ky-p.y)**2)
      const hinge=V(d*sin(a),ky-p.y,d*cos(a)).applyQuaternion(pivot).add(p)
      const u=hinge.clone().sub(p).normalize()
      const shin=V(s*sin(b),0,-cos(b)).applyQuaternion(pivot)
      const end=V(),v=V(),x=V()
      // The adult feet roll onto the inner ball. Their measured
      // support points are rigid across fits. Project their offsets
      // (mm, including the 1.025 rad toe turn) onto the floor normal.
      // Readjust the ankle height along the shin arc to preserve length.
      for(let pass=0;;pass++){
        const l=sqrt(lower*lower-(fy-ky)**2)
        end.copy(shin).multiplyScalar(l).setY(fy-ky).add(hinge)
        v.subVectors(end,hinge).normalize()
        x.crossVectors(u,v).normalize()
        if(pass===3)break
        const r=-s*x.y,z=x.x*v.z-x.z*v.x
        const h=broad?Math.min(48.989*r+145.367*v.y+4.292*z,
          49.22*r+146.12*v.y+2.576*z,49.33*r+144.632*v.y+1.76*z):
          Math.min(48.387*r+143.072*v.y+2.898*z,48.491*r+141.624*v.y+2.218*z)
        const gap=fy+.001*k*(h-.12)
        if(Math.abs(gap)<.00001)break
        fy-=.70*gap
      }
      // The normal of the bend plane anchors the ankle roll. Share the axial
      // twist with the thigh instead of pulling the seat around with the foot.
      const y=u.clone().negate()
      const natural=basis(x,y,cross(x,y))
      const thighQ=q().setFromUnitVectors(down,u).slerp(natural,.626)
      const shinQ=q().setFromUnitVectors(u,v).multiply(natural)
      thigh.put(p,thighQ)
      knee.put(hinge,shinQ)
      foot.put(end,shinQ.multiply(rot(1.025)))
      if(!contact)break
      const gap=contact()-.0005*k
      if(settle===5||Math.abs(gap)<.00007*k){
        scope.seated!.heights[i]=ky
        break
      }
      // A pad closer to the hip follows only part of the knee lift.
      // Estimate its travel from the last two trials and bound the step.
      const gain=settle&&gap!==lastGap?(ky-lastY)/(gap-lastGap):1.24
      lastGap=gap
      lastY=ky
      ky-=Math.min(4,Math.max(.75,gain))*gap
    }
    panels[i].put(hip.carry(panels[i]),thigh.quaternion)
  }

  // Lean until the supporting elbow has a small reserve of flexion. This
  // keeps the palm fixed through changes in torso length and arm span.
  const cap=.014+.006*broad+.0035*bulk*pad
  const target=local(.055,0,.313).add(hip.position).setY(.0245*k)
  const reachLimit=f.arm-(.018+.009*broad)*k
  const socket=arms[1].shoulder.rest.clone().sub(chest.rest)
  socket.x+=cap*k
  chest.position.copy(hip.carry(chest))
  const euler=new T.Euler(0,0,0,'YXZ'),test=V()
  // Lower the supporting shoulder on the pilot, sharing the lean
  // with the ribs. Leave room between a full upper arm and thigh.
  const release=broad-0.82*bulk
  let lo=-.025,hi=1.2
  for(let j=0;j<12;j++){
    const t=(lo+hi)*.5
    const roll=.394-.264*t
    euler.set(.443+.484*t,-.394+.005*pulse,roll-release*(roll+0.074))
    chest.quaternion.setFromEuler(euler).premultiply(pivot)
    test.copy(socket).applyQuaternion(chest.quaternion).add(chest.position)
    if(test.distanceToSquared(target)>reachLimit*reachLimit)lo=t
    else hi=t
  }
  head.position.copy(chest.carry(neck))
  // Leave room for the chin above the high shoulder during the turn.
  head.quaternion.copy(rot(.183-.091*bulk+.008*pulse,.054+.036*sin(.76*time),-.084))
  neck.put(head.position,chest.quaternion.clone().slerp(head.quaternion,f.name==='Isao'?.516:.612))
  breathe(time,pulse,0)
  for(const {s,shoulder,elbow,wrist,deform,fingers} of arms){
    const push=s>0
    const offset=V(s*(push?cap:.014+.012*bulk+.013*fullness)*k,0,0).applyQuaternion(chest.quaternion)
    const start=chest.carry(shoulder).add(offset)
    const dest=push?target:local(-.098,-.074+.017*bulk,.351+.026*broad).multiplyScalar(f.arm/(.567*k)).add(start)
    const pole=push?local(.985,-.11,.626):local(-.398-.044*bulk,-.627+.049*bulk,-.778)
    reach(shoulder,elbow,wrist,start,dest,pole)

    // Recover the upper arm's axial frame from the shoulder girdle after IK.
    // This untwists the deltoid while preserving the elbow and wrist targets.
    const delta=shoulder.quaternion.clone().invert().multiply(chest.quaternion)
    const twist=rot(0,2*Math.atan2(delta.y,delta.w)+(push?0:.248*bulk))
    shoulder.quaternion.multiply(twist)
    elbow.quaternion.multiply(twist)
    const face=push?palm(1,V(-.323,-.083,.912),V(.04,-1,.046)):
      palm(-1,V(.173,-.018+.023*pulse,.933),V(.924,.409,.04))
    wrist.quaternion.copy(face).premultiply(pivot)
    fingers(push?.021:.361-.022*pulse,push?.607:.257,0,0)
    if(push)plantThumb(wrist)
    deform()
  }
}
