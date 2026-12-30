import * as T from 'three'
import {smooth} from './math.ts'
import {V} from './shape.ts'
import type {Fit,Joint} from './people.ts'
import {recline} from './foreshore.ts'

type Arm={s:number,shoulder:Joint,elbow:Joint,wrist:Joint,cap:Joint,deform:()=>void,
 fingers:(curl:number,fan:number,point:number,pinch:number)=>void}
type Leg={s:number,thigh:Joint,knee:Joint,foot:Joint}
export type Scope={f:Fit,hip:Joint,chest:Joint,neck:Joint,head:T.Group,legs:Leg[],arms:Arm[],
 seated?:{heights:number[],contact:(knee:Joint)=>()=>number},
 panels:Joint[],breathe:(t:number,b:number,talk:number)=>void,
 reach:(a:Joint,b:Joint,end:Joint,base:T.Vector3,target:T.Vector3,pole:T.Vector3,soft?:number)=>void,
 palm:(s:number,fingers:T.Vector3,normal:T.Vector3)=>T.Quaternion}
const {sin,sqrt}=Math
const rot=(x=0,y=0,z=0)=>new T.Quaternion().setFromEuler(new T.Euler(x,y,z,'YXZ'))

// The solo study puts weight on the right leg. On a turnaround the
// pelvis is centred over both feet, with soft knees and a quiet breath.
export function modelPose(scope:Scope,time:number,sitting:boolean,plate=false){
  const {f,hip,chest,neck,head,legs,arms,panels,breathe,reach,palm}=scope
  const k=f.scale,broad=f.name==='Isao',build=f.build??0
  if(sitting){
    recline(scope,time)
    if(broad)return
    // As the free elbow rises in front of the ribs, let the clavicle
    // support slide in and up to open the front fold. The compact
    // frame also needs a forward roll. Leave both hand targets alone.
    const {cap,shoulder}=arms[0]
    const up=V(0,1,0).applyQuaternion(chest.quaternion)
    const lift=V(0,-1,0).applyQuaternion(shoulder.quaternion).dot(up)
    const ease=smooth(-.115,.127,lift)
    const tuck=f.name==='Rin'?smooth(.137,.111,Math.abs(shoulder.rest.x)/k):0
    if(ease||tuck)cap.position.addScaledVector(
      V(.0066*ease+.004*tuck,.002*ease,.005*tuck).applyQuaternion(chest.quaternion),k)
    return
  }
  // The forearm passes the iliac crest on the way down. Leave extra
  // space there and solve the whole arm again from the same shoulder.
  const full=Math.max(0,f.fullness??0),tone=Math.max(0,f.muscle??0)
  // The little finger sweeps the upper thigh on a turnaround. Give the
  // hanging hand the extra room through IK without lengthening the arm.
  const thighRoom=.01*Math.max(0,f.thigh??0)
  const allowance=plate?(broad?.018:f.name==='Nao'?.042:.031)*full+.009*tone+thighRoom:.013*full+.006*tone
  const breath=.79*sin(1.68*time)+.173*sin(3.341*time-.39)
  const drift=sin(.741*time)+.2*sin(1.41*time)
  // A broad frame carries its weight closer to the centre. Keep the belt
  // level through the breath and turn the ribs with the pelvis.
  const sway=plate?.001*k*drift:(broad?.0035:.006)*k*drift-Math.min((broad?.019:.056)*k,.72*f.leg)
  hip.position.set(sway,f.hip,(.002+.0027*breath)*k)
  hip.quaternion.copy(plate?
    rot(.029,.002*drift,-.002*drift):
    broad?rot(.019,-.029+.008*drift,.005*drift-.021):
    rot(.046,-.067+.012*drift,.009*drift-.11))
  // The heels and balls of the feet remain planted. Calculate the
  // highest reachable pelvis before solving either knee, leaving
  // just enough bend in the supporting leg to keep the pole stable.
  for(const {s,thigh,foot} of legs){
    const ankle=f.leg*(plate?.772:s<0?(broad?1.015:.84):(broad?1.155:1.44))
    foot.position.set(s*ankle,foot.rest.y,plate?0:(s<0?-.01:.041)*k)
    const base=hip.carry(thigh)
    const dx=foot.position.x-base.x,dz=foot.position.z-base.z
    const span=thigh.rest.y-foot.rest.y-(.00093-.00018*breath)*k
    const top=foot.position.y+sqrt(Math.max(0,span*span-dx*dx-dz*dz))
    hip.position.y+=Math.min(0,top-base.y)
  }
  for(let i=0;i<legs.length;i++){
    const {s,thigh,knee,foot}=legs[i]
    foot.quaternion.copy(rot(0,plate?s*.082:s<0?-.094:.142))
    const track=plate?s*.045:s<0?.064:broad?-.078:-.243
    reach(thigh,knee,foot,hip.carry(thigh),foot.position,V(track,0,1))
    panels[i].put(hip.carry(panels[i]),thigh.quaternion)
  }
  chest.put(hip.carry(chest),plate?
    rot(-.017-.007*breath,.004*drift,.004*drift):
    broad?rot(-.015-.008*breath,.032-.011*drift,.011+.006*drift):
    rot(-.029-.009*breath,.078-.016*drift,.024+.009*drift))
  head.position.copy(chest.carry(neck))
  head.quaternion.copy(plate?
    rot(-.01+.006*breath,.008*sin(.657*time),.005*drift):
    rot((broad?-.034:.007)+.01*breath,(broad?.033:.04)+.036*sin(.657*time),-.031+.011*sin(.834*time)))
  neck.put(head.position,head.quaternion)
  breathe(time,breath,0)
  for(const {s,shoulder,elbow,wrist,cap,deform,fingers} of arms){
    const support=!plate&&s<0
    const base=chest.carry(shoulder)
    // Release both shoulders before solving the hanging arms. Moving
    // the socket with the breath preserves elbow and wrist lengths.
    if(plate){base.y-=((broad?.020:.012)-.002*breath)*k;base.x-=s*.003*k;base.z+=(broad?-.003:.0015)*k}
    const swing=sin(1.673*time-.51*s)
    // Keep the hanging elbow outside the ribs as the player brings
    // the shoulder inward, preserving the arm's two segment lengths.
    const crowd=Math.max(0,(broad?.176:.139)+.022*build-Math.abs(shoulder.rest.x)/k)
    // A long forearm can reach the top of the hip. Blend between
    // hanging from the shoulder and clearing this moving silhouette.
    const low=Math.max(0,.102*k+.58*f.arm+hip.position.y-base.y)
    const room=(plate?(broad?.109:.106):(broad?.117:.124)+(support?(broad?.015:.028):.017))+.012*build
    const border=f.leg+(room+.31*crowd+allowance)*k+.2*low
    const fall=s*(base.x-hip.position.x)+(plate?.018:.041)*k
    const outward=.5*(border+fall+sqrt((border-fall)**2+(.006*k)**2))
    const dx=hip.position.x+s*(outward+.0021*k*swing)-base.x
    const dz=hip.position.z+k*((plate?.036:support?.04:.076)+.004*swing)-base.z
    const length=f.arm-((plate?.004:support?.008:.012)+.001*breath)*k
    const target=V(dx,-sqrt(Math.max(.008,length*length-dx*dx-dz*dz)),dz).add(base)
    const plane=(plate?.092:support?(broad?-.11:-.225):.172)+(broad?11:7)*crowd
    reach(shoulder,elbow,wrist,base,target,V(s*plane,0,-1))
    const hand=palm(s,V(plate?-.064*s:support?.035:-.091,-.977,support?.109:.202),V(-s,-.025,support?.276:.164))
    wrist.quaternion.copy(elbow.quaternion).slerp(hand,.9)
    fingers((plate?.26:support?.42:.378)+.032*breath,.221,0,0)
    deform()
    // Reopen the rear armhole on a broad chest with narrow sockets.
    // Remove the frame's width contribution before judging the inset.
    if(plate&&broad){
      const inset=smooth(.168,.149,Math.abs(shoulder.rest.x)/k-.013*build)
      const ease=.002*k*inset*(1+full+tone)
      if(ease)cap.position.addScaledVector(V(s,.33,.5).applyQuaternion(chest.quaternion),ease)
    }
  }
}
