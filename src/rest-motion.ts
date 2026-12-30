import {Euler,Quaternion,type Vector3} from 'three'
import {mix,smooth} from './math.ts'
import {idleTake} from './idle-take.ts'
import type {Fit,Joint,PersonPose} from './people.ts'
import type {HandFlex} from './hand-motion.ts'

const {abs,cos,sin,sqrt,log,max}=Math

// Chest socket, elbow and wrist clearances in the fitted actor's frame,
// before applying stature. The trailing wrist hangs lower. A pilot's close
// jacket leaves room for a straighter fall than a keeper's shawl or a fleece.
const stances=[
  {side: 1,lead: 1,socket:.017,elbow:.262,looseX:.271,looseZ:.123,heldX:.244,heldZ:.176},
  {side:-1,lead:-1,socket:.004,elbow:.216,looseX:.220,looseZ:.061,heldX:.201,heldZ:.124},
  {side: 1,lead:-1,socket:.005,elbow:.214,looseX:.269,looseZ:.082,heldX:.241,heldZ:.166},
  {side:-1,lead: 1,socket:.009,elbow:.228,looseX:.221,looseZ:.080,heldX:.214,heldZ:.144},
] as const

/** Layer a quiet stance into the existing terrain and two-link solvers.
 * Only residents have a ground sampler. No history, so ground probes and
 * animations sampled twice at the same frame agree. */
export function restMotion(t:number,p:PersonPose,f:Fit,style:number,stepWeight:number,helm:number,talk:number){
  // The same weight shift drives a fitting and its outdoor counterpart.
  // Allow only the sleeve and hand clearance to change with the wardrobe.
  const plain=style===5,broad=f.name==='Isao'
  const role=plain?(broad?1:f.name==='Rin'?2:0):style-6
  const pose=stances[role]
  const walk=p.armWalk??stepWeight,work=p.armWork??p.work
  if(!p.ground||!pose||p.fit||p.study||walk>=1&&stepWeight>=1)return
  const b=p.beat
  // Return recorded greetings and choreography to the original solve
  // before their arms cross chest height.
  const gesture=max(p.reply?0:p.wave,p.motion?.weight??0,b?.crouch??0,b?.dance??0)
  const cue=max(gesture,b?.run??0)
  // Preserve the original lower-body support while the arms settle.
  const act=max(helm,talk,cue*1.68)
  // A run already takes the hips through the gait solver below. Applying
  // the fast arm cue to the pelvis as well doubles its starting impulse.
  const effort=p.supportWalk===undefined?act:max(helm,talk,gesture*1.68)
  const support=(1-stepWeight)*(1-smooth(0,.9,max(effort,p.work)))
  const stance=support<.0001?0:support
  const quiet=(1-walk)*(1-smooth(0,.9,max(act,work)))
  if(quiet<.0001&&!stance)return

  const {side,lead}=pose
  const k=f.scale,keeper=role===0,pilot=role===1,fleece=role===3
  const phase=t*(.643+.061*role)+(role+6)*1.611
  const inhale=sin(phase*2.34)+.19*sin(phase*4.16+.6)
  // Let the captured stance go as another performance takes the torso.
  // An arm-only transition cannot change the load under either foot.
  const capture=1-smooth(0,.58,max(p.wave,p.stretch?.weight??0))
  const idle=idleTake(t)
  const sway=mix(.006*cos(phase)+.002*sin(.57*phase),1.9*idle.side,capture)
  const load=side*((broad?.033:.046)+sway)
  const angles=new Euler(0,0,0,'YXZ'),q=new Quaternion()
  const turn=(x:number,y:number,z:number)=>q.setFromEuler(angles.set(x,y,z))

  let slope=0
  function root(hip:Joint,yL:number,yR:number){
    // Keep both soles planted. On a cross slope bring the weight back
    // toward the middle before the existing leg reach limits are applied.
    slope=(yR-yL)/k
    const shift=load*(1-.67*smooth(.021,.114,abs(slope)))
    hip.position.x=mix(hip.position.x,k*shift,stance)
    hip.position.z+=stance*k*(.009+mix(.002*sin(phase-.38),idle.forward,capture))
    const yaw=mix(.012*sin(phase),side*idle.pelvisYaw,capture)
    hip.quaternion.slerp(turn(.037+idle.pelvisPitch*capture,-.053*lead+yaw,
      1.23*shift+side*idle.pelvisRoll*capture),stance)
  }
  function torso(chest:Joint){
    const yaw=mix(.01*inhale,side*idle.turn,capture)
    const roll=mix(.011*sin(phase-.42),side*idle.lean,capture)
    chest.quaternion.multiply(turn(quiet*((pilot?-.011:.015)+idle.pitch*capture),
      quiet*(lead*(keeper?.082:.088)+yaw),quiet*(-side*(broad?.042:.058)+roll)))
  }
  function arm(s:number,hip:Joint,base:Vector3,target:Vector3,pole:Vector3,orient:Quaternion|undefined,aim:number){
    if(!quiet)return aim
    const held=s===lead,lag=phase-.57-.18*s
    const drift=sin(lag*2.34)+.211*sin(3.09*lag+.63)
    // Sweep the dropped sleeve past the fleece pocket as work begins.
    const room=fleece&&s<0?.084*work:0
    const drop=plain?(broad?.018:.011):pilot?.011:fleece?.018:keeper?.017:.021
    base.y-=quiet*k*(drop+(held?-.004:.003)+.0018*drift)
    base.x+=s*quiet*k*(plain?-.003:pose.socket+room)
    base.z+=quiet*k*(plain?.001:fleece?.027:held?.019:.012)

    // Let the cuff follow the hip and the elbow follow the shoulder.
    // Give the inside sleeve room as the torso turns to follow a visitor.
    // The uphill leg bends toward the wrist. Clear the knee before it rises.
    const bank=smooth(.024,.087,s*slope)*(pilot||keeper?1:.42)
    const stride=keeper&&!plain?.031*walk:0
    const tight=max(0,f.chest-s*(base.x-hip.position.x))
    const forward=fleece?.102:keeper?(held?.067:.059):pilot?(held?.026:.007):(held?.066:.034)
    // Follow the actual iliac crest and upper arm volume. This keeps the
    // trailing hand clear of a full hip without widening both shoulders.
    const stock=.014*max(0,f.build??0)+.017*max(0,f.fullness??0)+.008*max(0,f.muscle??0)
    const hipEdge=f.leg/k+(broad?.106:.118)+stock
    const socket=s*(base.x-hip.position.x)/k
    const fingerRoom=held?0:broad?.018:keeper?.006:0
    const outer=plain?max(hipEdge,socket+.021)+fingerRoom:max(hipEdge,held?pose.heldX:pose.looseX)
    const bend=plain?max(socket+.01,hipEdge-.022):broad?max(socket+.013,pose.elbow+stock*.54):pose.elbow
    const midX=hip.position.x+s*(k*(bend+stride+.008*bank+(held?.004:0)+.003*sin(lag))+.42*tight)
    const sleeveZ=hip.position.z+(fleece?.173:pilot?.651:.374)*(base.z-hip.position.z)+k*(forward+.006*cos(lag))
    const x=hip.position.x+s*k*(outer+stride+.039*bank+.0023*drift)
    const z=hip.position.z+.242*(sleeveZ-hip.position.z)+k*((plain?(held?.086:.044):held?pose.heldZ:pose.looseZ)+.026*bank+.008*cos(lag)+.005*drift)
    // A relaxed elbow sits behind the shoulder–wrist line. Crossing
    // that line reverses flexion and can flip the IK pole mid-wave.
    const lineZ=base.z+.531*(z-base.z)
    const trailing=lineZ-k*((held?.028:.019)+.002*sin(lag))
    const midZ=plain?trailing:Math.min(sleeveZ,lineZ-.014*k)

    // Recover the hanging heights from actual segment lengths. Solve for
    // the input to reach()'s exponential soft limit so that its output lands
    // on the intended wrist even near extension. Leave a slight bend.
    const ux=midX-base.x,uz=midZ-base.z
    const dx=x-base.x,dz=z-base.z
    const upper=f.arm*.531,lower=f.arm*.469
    const uy=-sqrt(max(.001,upper*upper-ux*ux-uz*uz))
    const dy=uy-sqrt(max(.001,lower*lower-(x-midX)**2-(z-midZ)**2))
    const distance=sqrt(dx*dx+dy*dy+dz*dz)
    const soft=.061,limit=f.arm-.0006
    const raw=distance>limit-soft?limit-soft-soft*log(max(.025,(limit-distance)/soft)):distance
    const stretch=raw/distance
    target.x=mix(target.x,base.x+dx*stretch,quiet)
    target.y=mix(target.y,base.y+dy*stretch,quiet)
    target.z=mix(target.z,base.z+dz*stretch,quiet)

    // Project the desired elbow off the shoulder-to-wrist axis. Preserve
    // the existing palm and finger animation as a gesture takes over.
    const along=(ux*dx+uy*dy+uz*dz)/(distance*distance)
    const px=ux-along*dx,py=uy-along*dy,pz=uz-along*dz
    const m=1/sqrt(max(.00001,px*px+py*py+pz*pz))
    pole.x=mix(pole.x,px*m,quiet)
    pole.y=mix(pole.y,py*m,quiet)
    pole.z=mix(pole.z,pz*m,quiet)
    if(!orient)return aim
    const pitch=held?(keeper?-.437:pilot?-.226:-.233):-.122
    const roll=held?(pilot?.078:fleece?-.018:-.063):(fleece?.048:.071)
    const yaw=held?(pilot?-.471:fleece?-.657:-.463):(pilot?-.552:fleece?-.631:-.523)
    const attitude=turn(pitch+.023*drift,s*(yaw+.061*drift),s*roll)
    const weight=mix(aim,.869,quiet)
    orient.slerp(attitude,.869*quiet/weight)
    return weight
  }
  // Settle the palm in a loose arc. Leave a little more extension in the
  // index finger. The existing hand solver articulates all three thumb joints.
  function fingers(hand:{s:number,fingers:HandFlex},
    curl:number,fan:number,point:number,pinch:number,digits?:readonly number[],raised=0){
    const s=hand.s,held=s===lead
    const weight=quiet*(1-max(point,pinch))*(s<0&&p.reply?1-p.wave:1)*(1-(p.stretch?.weight??0))
    const a=phase*1.31-.76*s,b=phase*2.7+.42*s
    const ease=sin(a)+.314*sin(b)
    // Differentiate the bend with respect to a, keeping the same idle
    // weight. The hand offsets only the four unoccupied fingers.
    const travel=.022*weight*(cos(a)+.314*(2.7/1.31)*cos(b))
    const bend=(held?.319:.367)+(pilot?.029:fleece?.013:0)+.022*ease
    hand.fingers(mix(curl,bend,weight),mix(fan,(held?.098:.058)+.016*ease,weight),
      mix(point,held?.096:.049,weight),mix(pinch,(held?.112:.084)-.014*ease,weight),0,digits,raised*(1-weight),travel)
  }
  return {root,torso,arm,fingers,quiet:stance,recorded:quiet*capture}
}
