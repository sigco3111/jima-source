import * as T from 'three'
import type {Scope} from './modelposes.ts'
import {V} from './shape.ts'
import {smooth} from './math.ts'

const {sin,sqrt,PI}=Math
const down=V(0,-1,0)
const q=()=>new T.Quaternion()
const rot=(x:number,y=0,z=0)=>q().setFromEuler(new T.Euler(x,y,z,'YXZ'))
const swing=(v:T.Vector3)=>q().setFromUnitVectors(down,v)

// A pause on each palm, then a longer look back to the observer.
function attention(t:number){
  const a=(t+9.25)%9.25
  return smooth(4.41,5.12,a)*smooth(6.04,5.54,a)-smooth(1.16,1.85,a)*smooth(2.93,2.39,a)
}

// Let the eyes move first. The usual blink and manual expressions stay independent.
export function balanceReaction(t:number){
  const focus=attention(t+.094),what=Math.abs(focus),light=.5+.5*sin(t*2*PI/9.25+.4)
  const target={smile:.59-.37*what+.16*light,lift:.44+.39*what,worry:.089+.24*what,
    speech:.128+.24*what+.063*light,round:.041+.44*what}
  return {target,glance:new T.Vector2(.535*focus,.029-.538*what)}
}

export function balance(scope:Scope,time:number){
  const {f,hip,chest,neck,head,legs,arms,panels,breathe,reach,palm}=scope
  const k=f.scale,broad=+(f.name==='Isao'),build=f.build??0
  // Keep the raised thigh clear of the supporting leg. At the elbow,
  // reserve space for the actual measured change around the waist.
  const pad=Math.max(0,f.fullness??0),tone=Math.max(0,f.muscle??0)
  // At the densest builds, added arm volume fills the inside of the
  // hinge. Open the bend slightly without changing either segment.
  const armVolume=Math.max(0,f.upperArm??0,f.forearm??0)
  const short=f.name==='Rin'?smooth(.52,.464,f.arm/k):0
  const elbowRoom=Math.max(.32*armVolume,short*(.12+.13*armVolume))*smooth(.8,1.9,pad+tone)*smooth(.2,1,build)
  const legSpace=broad*(.055*pad+.017*tone)
  const armSpace=(.028-.012*broad)*pad+.011*tone
  const wave=.78*sin(1.934*time)+.17*sin(3.39*time-.6)
  const drift=sin(.856*time+.38)
  const focus=attention(time),what=Math.abs(focus)

  // Anchor the supporting ankle. Solve for the highest possible pelvis
  // with a small reserve of knee flexion so the heel stays planted on inhale.
  hip.position.set((.003+.008*broad+.0024*drift)*k,f.hip,(-.012+.002*wave)*k)
  hip.quaternion.copy(rot(.051,.335+.041*broad+.015*drift,.057+.011*wave))
  const [raised,support]=legs
  const {thigh,knee,foot}=support
  foot.position.set(0,foot.rest.y,-.019*k)
  foot.quaternion.copy(rot(0,.138))
  const top=hip.carry(thigh),dx=top.x-foot.position.x,dz=top.z-foot.position.z
  const length=thigh.rest.y-foot.rest.y-(.00131-.00024*wave)*k
  hip.position.y+=foot.position.y+sqrt(length*length-dx*dx-dz*dz)-top.y
  reach(thigh,knee,foot,hip.carry(thigh),foot.position,V(.112,0,1))
  panels[1].put(hip.carry(panels[1]),thigh.quaternion)

  // Cross in front of the supporting knee. Recover the plane of flexion
  // for the ankle and allow the upper thigh to take part of that twist.
  const upper=raised.thigh.rest.y-raised.knee.rest.y,lower=raised.knee.rest.y-raised.foot.rest.y
  const base=hip.carry(raised.thigh)
  const u=V(.165-.12*broad+.011*drift-legSpace,-.825,.545+.011*wave).normalize()
  const v=V(-.378+.011*wave,-.173+.015*drift,-.905).normalize()
  const bend=base.clone().addScaledVector(u,upper)
  const end=bend.clone().addScaledVector(v,lower)
  const axis=V().crossVectors(u,v).normalize(),up=u.clone().negate()
  const turn=q().setFromRotationMatrix(new T.Matrix4().makeBasis(axis,up,V().crossVectors(axis,up)))
  const ankle=q().setFromUnitVectors(u,v).multiply(turn)
  raised.thigh.put(base,swing(u).slerp(turn,.683))
  raised.knee.put(bend,ankle)
  raised.foot.put(end,ankle.multiply(rot(.264+.026*wave,-.073,-.046)))
  panels[0].put(hip.carry(panels[0]),raised.thigh.quaternion)

  chest.put(hip.carry(chest),rot(-.039-.013*wave+.041*what,-.022+.12*focus,-.052-.013*broad+.013*drift+.078*focus))
  head.position.copy(chest.carry(neck))
  head.quaternion.copy(rot(-.041+.325*what+.014*wave,-.103+.562*focus+.022*drift,
    -.108+.029*drift-.088*focus))
  neck.put(head.position,chest.quaternion.clone().slerp(head.quaternion,.613))
  breathe(time,wave,0)
  const lead=attention(time+.21)
  for(const {s,shoulder,elbow,wrist,deform,fingers} of arms){
    const side=Math.max(0,s*lead)
    const settle=sin(1.93*time+s*.76)
    const origin=chest.carry(shoulder)
    const arm=shoulder.rest.y-elbow.rest.y,fore=elbow.rest.y-wrist.rest.y
    // On a short torso the elbow can reach the iliac crest. Reserve
    // lateral room according to the fitted hip and the true arm span.
    const overlap=smooth(.184,.074,(origin.y-arm-hip.position.y)/k)
    const room=Math.max(0,f.leg+.039*k-Math.abs(shoulder.rest.x))
    const spread=.158+.045*broad+.023*build+overlap*room/arm+armSpace*k/arm
    const first=V(s*spread,-.975,.08+.023*settle)
      .normalize().applyQuaternion(chest.quaternion)
    const last=V(s*(.605-.092*s+.022*settle-.081*side),.737-.043*s+.088*side+.026*settle,
      .496+.128*s-.032*side).normalize().applyQuaternion(chest.quaternion)
    // Leave space at the elbow even with a short forearm and a broad bicep.
    const close=-first.dot(last)
    const stop=.55-.044*broad-.04*Math.max(0,build)-elbowRoom
    if(close>stop){
      const bend=stop+.038*(1-Math.exp((stop-close)/.038))
      last.addScaledVector(first,close).normalize().multiplyScalar(sqrt(1-bend*bend))
      last.addScaledVector(first,-bend)
    }
    const hinge=origin.clone().addScaledVector(first,arm)
    const tip=hinge.clone().addScaledVector(last,fore)
    // Keep the sleeve seam aligned with the chest. Rotate the elbow
    // towards the bend before rolling the forearm into an upturned palm.
    const humerus=swing(first)
    const inverse=humerus.clone().invert()
    const local=last.clone().applyQuaternion(inverse)
    const plane=Math.atan2(local.x,local.z)
    const frame=inverse.multiply(chest.quaternion)
    const follow=2*Math.atan2(frame.y,frame.w)
    shoulder.put(origin,humerus.clone().multiply(rot(0,.933*follow+.067*plane)))
    elbow.put(hinge,q().setFromUnitVectors(first,last).multiply(humerus).multiply(rot(0,.756*plane)))
    const aim=V(s*(.746-.123*s),.052+.034*settle+.065*side,.596+.223*s)
    const roll=V(-s*.24,.936,.223-.123*s-.084*side)
    wrist.put(tip,palm(s,aim,roll).premultiply(chest.quaternion))
    fingers(.159+s*.061+.018*settle-.019*side,.631-.116*s+.041*side,.083+.092*side,0)
    deform()
  }
}
