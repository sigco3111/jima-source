import {Euler,Quaternion,type Object3D,type Vector3} from 'three'
import type {Fit,PersonPose} from './people.ts'
import {clamp,mix,smooth,TAU} from './math.ts'
import {dancePeriod,danceTake} from './dance-take.ts'
import {runTake} from './run-take.ts'

/** Actor-local weights. Dance phase is an offset in radians, not elapsed time. */
export interface MotionBeat {
  run?:number,crouch?:number,dance?:number,phase?:number
  /** Hip shifts are fractions of leg length. Angles are in radians. */
  grounded?:{depth:number,flex:number,back:number,side:number,lean:number}
}
type Pose=Pick<PersonPose,'speed'|'stride'> & Partial<PersonPose>
type Sole={x:number,z:number,pitch:number,yaw:number,lift:number,roll:number,restX?:number,restZ?:number}
const {abs,cos,sin,PI,max,exp}=Math

// A performer changing steps must finish the old foot contact. Measure
// the anchor in travelled metres so a pace change cannot drag a sole.
// Static poses need no history. Repeated requests at the same timestamp
// (height probe and skeleton solve) use a single result.
type Plant={t:number,x:number,z:number,air:number,yaw:number,start:number,fromX:number,fromZ:number,fromYaw:number,held:boolean}
const contacts=new WeakMap<MotionBeat,Plant[]>()
function settleSole(feet:Plant[],i:number,t:number,p:Pose,q:Sole,air:number,k:number){
  const z=q.z+p.stride
  const foot=feet[i],other=feet[1-i]
  if(!foot||t<foot.t||t-foot.t>.19||abs(foot.z-z)>.68*k){
    feet[i]={t,x:q.x,z,air,yaw:q.yaw,start:-Infinity,fromX:0,fromZ:0,fromYaw:0,held:false}
    return air
  }
  if(foot.t===t){
    q.x=foot.x;q.z=foot.z-p.stride;q.yaw=foot.yaw
    return foot.air
  }
  const distance=Math.hypot(q.x-foot.x,foot.z-z)
  const duration=.189
  const held=foot.held
  foot.held=false
  if(foot.air<.000001&&(air<.000001||held)&&t-foot.start>=duration&&distance>.00005){
    const swap=p.speed<.62&&other&&other.air<.003&&distance>.00015*k
    if(air<.000001&&!swap&&abs(foot.z-p.stride)<.44*k&&distance<.245*k){
      q.x=foot.x;q.z=foot.z-p.stride;q.yaw=foot.yaw
      foot.held=true
    } else if(distance>.00015*k){
      foot.start=t
      foot.fromX=foot.x-q.x;foot.fromZ=foot.z-z;foot.fromYaw=foot.yaw-q.yaw
    }
  }
  const u=(t-foot.start)/duration
  if(u<1){
    const hold=1-ease(u)
    q.x+=hold*foot.fromX;q.z+=hold*foot.fromZ;q.yaw+=hold*foot.fromYaw
    const room=Math.hypot(foot.fromX,foot.fromZ)
    air=max(air,.029*k*smooth(0,.043*k,room)*sin(PI*u)**2)
  }
  foot.t=t;foot.x=q.x;foot.z=q.z+p.stride;foot.yaw=q.yaw;foot.air=air
  return air
}

/** Call once per actor update. Rendering and ground queries can then read
 * the same settled pose without advancing the gesture a second time. */
export function easeBeat(state:MotionBeat,wish:MotionBeat,dt:number){
  const settle=(a=0,b=0,rate=8)=>{
    const to=clamp(b)
    if(dt<=0)return a
    const v=mix(a,to,1-exp(-rate*dt))
    return abs(to-v)<.0001?to:v
  }
  state.run=settle(state.run,wish.run,7.2)
  if(wish.grounded){
    // Measured samples already carry the timing of the original action.
    state.grounded=wish.grounded
    state.crouch=clamp(wish.crouch??0)
  }else{
    state.crouch=settle(state.crouch,wish.crouch,6.3)
    if(!state.crouch||wish.crouch)state.grounded=undefined
  }
  state.dance=settle(state.dance,wish.dance,6.3)
  if(state.run||state.crouch||state.dance){
    if(!contacts.has(state))contacts.set(state,[])
  }else contacts.delete(state)
  if(wish.phase!==undefined){
    const a=state.phase??wish.phase,turn=wish.phase-a
    state.phase=a+Math.atan2(sin(turn),cos(turn))*(1-exp(-8*max(dt,0)))
  }
  return state
}

// The same support interval is used for both soles. Positive pitch raises
// the heel around the front tread, negative pitch tips back on the heel.
const pivot=(pitch:number)=>pitch>0?.161:-.072
const ease=(t=0)=>smooth(0,1,t)

export function motionBeats(t:number,p:Pose,f:Fit,style:number){
  const b=p.beat
  if(!b||p.fit||p.study||!(b.run||b.crouch||b.dance))return
  const free=1-ease(p.helm)
  const sprint=ease(b.run),low=ease(b.crouch),festival=ease(b.dance)
  const sum=sprint+low+festival
  const scale=free/max(1,sum)
  const amount=sum*scale
  if(amount<.00001)return
  // Factor a single weighted pose into sequential slerps. A dancer can
  // accelerate directly into a run without flashing the neutral pose.
  const dance=festival*scale
  const crouch=low*scale/max(.00001,1-dance)
  const run=sprint*scale/max(.00001,1-dance-low*scale)
  const feet=contacts.get(b)

  const keeper=style===6,pilot=style===7,weaver=style===8
  const k=f.scale,armLength=f.arm,legLength=f.hip-.087*k
  const breath=sin(t*1.83+.61*style)
  // One full running cycle takes two steps. It is driven by distance, so
  // the planted sole travels exactly backwards at the actor's ground speed.
  const cycle=legLength*2.12
  const laps=p.stride/cycle,runAngle=TAU*laps
  const jog=run?runTake(runAngle):undefined
  const effort=jog?smooth(1.65,2.86,p.speed):0
  const sweep=cos(runAngle+.24),support=cos(runAngle-1.11)
  const beat=TAU*t/dancePeriod+(b.phase??0)
  const sway=dance?danceTake(beat,style):undefined
  const rock=sway?.rock??0,lift=sway?.drop??0
  const drop=legLength*(pilot?.224:weaver?.206:.262)
  // The optional captured shifts are already relative to standing. Undo
  // their depth envelope before applying the shared crouch weight below.
  const take=b.grounded,depth=max(.06,take?.depth??0)
  const back=take?clamp(take.back/depth,0,.31):.203
  const side=take?clamp(take.side/depth,-.143,.143)*legLength:k*((keeper?.012:-.012)+.014*breath)
  const lean=take ? .093+clamp(take.lean/depth,-.15,.51) : .511-.022*breath
  const fold=take ? .051+.137*clamp(take.flex/depth,0,2) : .255
  const rot=new Quaternion(),angles=new Euler(0,0,0,'YXZ')
  const turn=(bone:Object3D,a:number,x:number,y:number,z:number)=>{
    rot.setFromEuler(angles.set(x,y,z))
    bone.quaternion.slerp(rot,a)
  }

  function step(q:Sole,s:number){
    if(!run&&!dance&&!feet)return q
    // A traveller can wear another role's clothes. Preserve the actual
    // idle stance before adding a brush or easing out of the last step.
    const idleX=q.restX??q.x,idleZ=q.restZ??q.z
    let air=max(0,q.lift-k*(.087*cos(q.pitch)+pivot(q.pitch)*sin(q.pitch)))
    if(run){
      const offset=laps+(s>0?.5:0)
      const phase=offset-Math.floor(offset)
      const stance=.375
      const flight=clamp((phase-stance)/(1-stance))
      const arc=sin(PI*flight)**1.8
      const back=sin(TAU*flight)
      // Rock onto the ball before toe-off. Recover the heel quickly,
      // then straighten the leg in front as it reaches the next strike.
      const tilt=-.079*(1-smooth(0,.107,phase))+.57*smooth(.18,.46,phase)*
        (1-smooth(.58,.83,phase))-.079*smooth(.84,1,phase)
      q.x=mix(q.x,s*(.99*f.leg+.021*k*arc),run)
      q.z=mix(q.z,cycle*(.143-phase+ease(flight)),run)
      q.pitch=mix(q.pitch,tilt,run)
      q.yaw=mix(q.yaw,s*(.065+.056*arc),run)
      air=mix(air,legLength*arc*((pilot?.212:weaver?.256:.245)+.095*back),run)
    }
    const quiet=(low+festival)*scale
    if(quiet){
      // The resting sole holds its exact starting spot while the other
      // brushes out and returns. Never pivot a boot under a planted leg.
      const brush=festival/(low+festival)*smooth(.12,1,-s*rock)
      const brushWidth=pilot?.079:weaver?.129:.103
      q.x=mix(q.x,idleX+s*brushWidth*k*brush,quiet)
      q.z=mix(q.z,idleZ+k*(.117+.047*s*cos(beat))*brush,quiet)
      q.pitch=mix(q.pitch,.168*brush,quiet)
      q.yaw=mix(q.yaw,s*(.126+.187*brush),quiet)
      air=mix(air,legLength*(pilot?.082:keeper?.107:weaver?.123:.144)*brush,quiet)
    }
    if(feet)air=settleSole(feet,s>0?1:0,t,p,q,air,k)
    const a=.087*k,v=pivot(q.pitch)*k
    q.lift=air+a*cos(q.pitch)+v*sin(q.pitch)
    q.roll=v*(1-cos(q.pitch))+a*sin(q.pitch)
    return q
  }

  function root(hip:Object3D,yL=p.yL??0,yR=p.yR??0){
    const pos=hip.position
    const floor=f.hip+.5*(yL+yR)
    if(run){
      pos.x=mix(pos.x,-.023*k*support,run)
      pos.y=mix(pos.y,floor-legLength*(.077+.029*cos(2*runAngle-2.15)),run)
      pos.z=mix(pos.z,-.01*k,run)
      turn(hip,run,.183,.146*sweep,.044*support)
    }
    if(crouch){
      pos.z=mix(pos.z,-legLength*back,crouch)
      pos.y=mix(pos.y,floor-drop+.006*k*breath,crouch)
      pos.x=mix(pos.x,side,crouch)
      turn(hip,crouch,fold,.043+.01*breath,.014*breath)
    }
    if(dance){
      pos.x=mix(pos.x,k*.078*rock,dance)
      pos.y=mix(pos.y,floor-legLength*(.073+.031*lift),dance)
      pos.z=mix(pos.z,k*(-.022-.014*lift),dance)
      turn(hip,dance,.057+.021*lift,.121*cos(beat-.14),-.043*rock)
    }
  }
  function torso(chest:Object3D){
    if(jog){
      // Keep a little forward intent above the measured jog for the
      // game's quicker pace and the pilot's heavier coat.
      turn(chest,run,jog.lean+(pilot?.057:.03)+.067*effort,-(.178+.052*effort)*sweep,-.047*support)
    }
    if(crouch)turn(chest,crouch,lean,-.088+.018*breath,-.02)
    if(sway)turn(chest,dance,.067+.035*lift,-.159*cos(beat-.36),.169*sway.lean)
  }
  function look(head:Object3D){
    // Leave the live look direction intact. The head counterbalances the
    // chest by a few degrees instead of rigidly following its rotation.
    const x=scale*(sprint*(.05-.022*cos(2*runAngle-2.7))+low*(.213+.028*breath)+festival*(.015+.022*lift))
    const y=scale*(-sprint*.058*sweep-low*.069-festival*.086*cos(beat-.54))
    const z=scale*(-sprint*.024*support+low*.014+festival*.059*(sway?.lean??0))
    head.quaternion.multiply(rot.setFromEuler(angles.set(x,y,z)))
  }
  function arm(s:number,base:Vector3,target:Vector3,pole:Vector3){
    const hand=(1-ease(p.speaking))*(1-ease(p.work))*(s<0?1-ease(p.wave):1)
    if(hand<.0001)return 0
    function guide(weight:number,x:number,y:number,z:number,dx:number,dy:number,dz:number){
      const a=hand*weight
      target.x=mix(target.x,base.x+s*x*armLength,a)
      target.y=mix(target.y,base.y+y*armLength,a)
      target.z=mix(target.z,base.z+z*armLength,a)
      pole.x=mix(pole.x,s*dx,a)
      pole.y=mix(pole.y,dy,a)
      pole.z=mix(pole.z,dz,a)
    }
    if(jog){
      // A hurry reads from further away. Raise both arms a few degrees
      // and expand the first harmonic as pace rises, keeping the timing.
      const energy=(pilot?.93:keeper?1:weaver?.97:1.08)+.407*effort
      const a=jog.upper-s*energy*jog.lift+.092*effort
      const b=jog.lower-s*energy*jog.pump+.048*effort
      // The side view cannot measure lateral motion. Reserve sleeve room
      // at the elbow and bring the wrist inward as it comes ahead.
      const back=s*jog.lift/.406
      const dx=(pilot?.351:keeper?.302:weaver?.277:.345)+.019*back
      const x=(pilot?.14:keeper?.095:weaver?.088:.137)+.123*back
      // Project the *actual* two-link lengths onto the sagittal plane.
      // Using that upper vector as the pole gives IK the observed elbow
      // and wrist paths, even as the two angles peak at different times.
      const span=Math.sqrt(1-dx*dx),dy=-span*cos(a),dz=span*sin(a)
      const fore=Math.sqrt(.469**2-(x-.531*dx)**2)
      guide(run,x,.531*dy-fore*cos(b),.531*dz+fore*sin(b),dx,dy,dz)
    }
    if(crouch){
      const offer=s===(weaver||pilot?1:-1)
      guide(crouch,offer?(pilot?.17:.081):.231,
        offer?(keeper?-.583:-.502):-.724,offer?.695+.029*breath:.381,.73,-.41,-.84)
    }
    if(sway)guide(dance,...sway.arm(s),.473,-.953,-.687)
    // Let an authored idle wrist aim give way to the current forearm.
    // This does not change any grip, finger or prop controls.
    return hand*amount
  }
  return {root,step,torso,look,arm,runShare:sprint/sum}
}
