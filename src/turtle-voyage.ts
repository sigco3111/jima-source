import * as T from 'three'
import {firstSail} from './field-prompts.ts'
import {clamp,mix,smooth} from './math.ts'
import {openWater,tideOrigin} from './offshore.ts'
import {goldAwake,nearKey,type KeyTrail} from './tide-key.ts'
import {diveTime,diveShot,framing} from './turtle-dive.ts'
import {keySplash} from './key-splash.ts'
import {turtleRider} from './turtle-rider.ts'
import type {Art} from './paint.ts'
import type {Look} from './recipe.ts'
import {tideTurtle} from './turtle.ts'
import {turtleWharf} from './turtle-wharf.ts'
import {turtleWake} from './turtle-wake.ts'
import {pierFloor,turtlePilot,wharf,type BoatControls} from './turtle-route.ts'
import type {Update,World} from './world.ts'
import type {Boundaries} from './walk.ts'

const {sin,cos,PI,exp,atan2,abs}=Math
const short=(a:number)=>atan2(sin(a),cos(a))
const {boarding,mooring}=wharf
const fender={x:boarding.x+.44,y:wharf.y+1.485,z:boarding.z}
type Commands=BoatControls&{yaw:number,pitch:number}

/** The walker and boat share one camera and one continuous shore. A save
 * retains a walkable fallback on the pier, independent of the sea route. */
export function turtleVoyage(w:World,bounds:Boundaries,art:Art,visitor:()=>Look,reduce:()=>boolean,ready:()=>boolean,tide?:KeyTrail){
  const water=bounds.sailingGrid(),helm=turtlePilot(water.blocked)
  const pier=turtleWharf(w,bounds,reduce)
  const boat=tideTurtle()
  const splash=keySplash(w.root),snout=new T.Vector3()
  let dive=0,coast=0,shoalSeen=false
  const rider=turtleRider(boat.root,art,visitor)
  const current=openWater(w.root)
  const wake=turtleWake(boat.finTips)
  const focus=new T.Object3D()
  focus.name='Board the tide turtle'
  focus.position.set(mooring.x+.86,1.11,mooring.z+.18)
  w.root.add(boat.root,wake.root,focus)
  const from=new T.Vector3()
  const camera={x:fender.x,y:fender.y,z:fender.z,yaw:0,pitch:0}
  let fromYaw=0,fromPitch=0,look=0,tilt=0,orbit=0,wide=false,wait=0,quiet=0,boom=9.2
  function resetView(){
    wide=false;boom=9.2;dive=0;coast=0;shoalSeen=false
    look=tilt=orbit=wait=quiet=0
    splash(0,0,snout,true)
    from.set(fender.x,fender.y,fender.z)
    fromYaw=1.6;fromPitch=-.35
  }
  function reset(){helm.reset();resetView();current(0);tideOrigin.value.set(0,0)}
  function board(){
    if(!ready()||!helm.board())return
    resetView()
    from.copy(w.camera.position)
    fromYaw=w.camera.rotation.y
    fromPitch=w.camera.rotation.x
    w.sound('burble',focus.position)
  }
  w.addAction({species:'turtle',anchor:focus,radius:1.28,reach:4.25,
    enabled:()=>{
      if(helm.active||!ready())return false
      const {x,z}=w.camera.position
      return abs(z-boarding.z)<2.48&&pierFloor(x,z)!==undefined
    },use:board})
  function heave(time:number){
    return reduce()?0:.025*sin(1.52*time+.04*(helm.at.z+helm.drift.z))+.012*sin(2.36*time+.13*(helm.at.x+helm.drift.x))
  }
  const tick:Update=(time,dt,eye)=>{
    pier(time,dt,eye)
    const {x,z}=helm.at
    current(helm.active?Math.hypot(x,z):0)
    if(helm.active){
      const offset=tideOrigin.value
      if(offset.x!==helm.drift.x||offset.y!==helm.drift.z){
        wake.rebase(offset.x-helm.drift.x,offset.y-helm.drift.z)
        offset.set(helm.drift.x,helm.drift.z)
      }
    }
    const near=helm.active||(eye.x-x)**2+(eye.z-z)**2<82*82
    boat.root.visible=wake.root.visible=near
    if(!near)return
    const gentle=reduce(),pace=helm.speed/6.2
    const pitch=gentle?0:.009*sin(1.43*time)-.023*pace
    const roll=gentle?0:.012*sin(time*1.82)+.032*helm.turn*pace
    boat.root.position.set(x,heave(time),z)
    boat.root.rotation.set(pitch,helm.angle,roll,'YXZ')
    const edge=!helm.active&&!gentle&&pierFloor(eye.x,eye.z)!==undefined
    const attention=edge?smooth(2.5,1.26,abs(eye.z-boarding.z)):0
    boat.tick(time,dt,pace,helm.turn,!helm.active||gentle,attention,dive)
    boat.compass(helm,!!tide?.charted)
    rider(time,dt,helm.speed,helm.turn,helm.active,Math.max(orbit,framing(dive)))
    boat.root.updateMatrixWorld()
    splash(time,dive,snout.setFromMatrixPosition(boat.snout.matrixWorld),gentle,boat.throat)
    wake.tick(time,dt,x,z,helm.angle,helm.speed,gentle)
  }
  function view(time:number,dt=0){
    const k=helm.seat
    const land=helm.stage==='landing'||!helm.active
    const x=land?fender.x:from.x,y=land?fender.y:from.y,z=land?fender.z:from.z
    const startYaw=land?0:fromYaw,startPitch=land?-.135:fromPitch
    const a=helm.angle,s=sin(a),c=cos(a)
    const yaw=a+PI+look+.275*orbit
    const pitch=mix(-.115,-.415,orbit)+tilt
    // Use the helm's conservative turning radius to check the camera
    // boom too. Pull in promptly at rocks, then drift back into the wide.
    if(orbit>0){
      let space=4.4
      for(let d=.6;d<5;d+=.6){
        if(helm.at.x**2+helm.at.z**2<290**2&&!helm.clear(helm.at.x+sin(yaw)*d,helm.at.z+cos(yaw)*d))break
        space=4.4+d
      }
      boom=dt?mix(boom,space,1-exp(-dt*(space<boom?14:3))):space
    }
    const distance=orbit*boom
    const seatZ=mix(.93,.57,orbit),seatX=-.218*(1-orbit)
    const bx=helm.at.x+c*seatX+s*seatZ
    const bz=helm.at.z-s*seatX+c*seatZ
    const by=mix(1.70,.82,orbit)+heave(time)*.55+.86*sin(PI*orbit)
    const rise=reduce()?0:.33*sin(PI*k)
    camera.x=mix(x,bx+sin(yaw)*cos(pitch)*distance,k)
    camera.z=mix(z,bz+cos(yaw)*cos(pitch)*distance,k)
    camera.y=mix(y,by-sin(pitch)*distance,k)+rise
    camera.y=Math.max(camera.y,.73+.5*orbit)
    camera.yaw=startYaw+short(yaw-startYaw)*k
    camera.pitch=mix(startPitch,pitch,k)
    if(dive)diveShot(camera,helm.at,a,dive,w.camera.aspect,reduce())
    return camera
  }
  function advance(time:number,dt:number,input:Commands){
    if(helm.active&&water.refresh())helm.invalidateChart()
    const before=helm.stage
    if(dive>0){
      const prev=dive
      dive=Math.min(1,dive+dt/diveTime)
      if(prev<.225&&dive>=.225||prev<.523&&dive>=.523)w.sound('splash',snout)
      if(prev<.705&&dive>=.705)w.sound('chime',snout)
      if(dive>=1){
        tide?.recover()
        dive=0
        coast=Math.sign(input.forward)
      }
      return view(time,dt)
    }
    // A held stick can be angled or in reverse. Let the rider turn, but
    // wait for a release or a change of direction before applying thrust.
    if(input.use||Math.sign(input.forward)!==coast)coast=0
    helm.advance(dt,coast?{...input,forward:0}:input)
    const inShoal=helm.stage==='sailing'&&nearKey(helm.at)
    // Leave the helm and the homeward action available in daylight.
    // Mention the missing condition once on departure and once offshore.
    if(tide&&helm.stage==='sailing'){
      if(before==='launch'&&tide.charted&&!goldAwake())tide.shoalHint()
      if(inShoal&&!shoalSeen){shoalSeen=true;tide.shoalHint()}
    }
    if(inShoal&&tide?.charted&&goldAwake()){
      helm.stop()
      // Finish a camera toggle before borrowing the view. Its midpoint
      // can be inside the moving neck when the player is looking aft.
      if(wide?orbit>.92:orbit<.06){
        dive=.000001
        return view(time,dt)
      }
    }
    if(before!==helm.stage){
      if(helm.stage==='launch'||helm.stage==='landing')w.sound('splash',focus.position)
      if(helm.stage==='mooring'||helm.stage==='landing'){wide=false;wait=0}
    }
    if(input.jump&&helm.active)wide=!wide
    const openness=smooth(wharf.end+.5,wharf.end+5,helm.at.z)+smooth(6,12,abs(helm.at.x-wharf.x))
    const free=helm.stage==='sailing'||helm.stage==='return'
    const extent=free?1:clamp(openness)
    orbit=mix(orbit,wide?extent:0,1-exp(-dt*4))
    look=short(look+input.yaw)
    tilt=clamp(tilt+input.pitch,-1.13+.27*orbit,1.36-1.25*orbit)
    if(abs(input.yaw)+abs(input.pitch)>.0001)wait=2.7
    wait=Math.max(0,wait-dt)
    if(!wait&&(abs(helm.speed)>.8||!free)){
      const pull=exp(-dt*(free?1.4:2.7))
      look*=pull;tilt*=pull
    }
    quiet=Math.max(0,quiet-dt)
    if(quiet<=0&&!reduce()&&abs(helm.speed)>1.7){
      w.sound('burble',boat.root.position)
      quiet=3.9+1.2*sin(time*.45)
    }
    return view(time,dt)
  }
  function restore(data:unknown){
    resetView()
    if(data&&water.refresh())helm.invalidateChart()
    if(!helm.restore(data))return false
    const s=data as {wide?:boolean,look?:number,tilt?:number,orbit?:number,dive?:number,coast?:number}
    // A dive is committed when she goes under. The saved sky is applied
    // after the helm is restored, so never consult the previous page's sky.
    if(helm.stage==='sailing'&&tide?.charted&&nearKey(helm.at)&&typeof s.dive==='number'&&s.dive>0&&s.dive<1){
      dive=s.dive
      shoalSeen=true
      helm.stop()
    }
    if(helm.stage==='sailing'&&tide?.hasKey()&&nearKey(helm.at)&&!helm.speed&&
      (s.coast===1||s.coast===-1))coast=s.coast
    wide=s.wide===true
    if(typeof s.orbit==='number'&&Number.isFinite(s.orbit))orbit=clamp(s.orbit)
    else if(wide&&(helm.stage==='sailing'||helm.stage==='return'))orbit=1
    if(typeof s.look==='number'&&Number.isFinite(s.look))look=short(s.look)
    if(typeof s.tilt==='number'&&Number.isFinite(s.tilt))tilt=clamp(s.tilt,-1.13,1.36)
    return true
  }
  function record(){
    const route=helm.record()
    return route?{...route,wide,look,tilt,orbit,dive,...(coast?{coast}:{})}:undefined
  }
  return {helm,tick,reset,record,restore,advance,view,fender,get active(){return helm.active},
    get dive(){return dive},
    get label(){
      if(dive)return ''
      if(helm.stage==='launch')return '~'+firstSail
      const action=helm.stage==='return'||(helm.stage==='sailing'&&helm.instruction.startsWith('Return'))
      return (action?'':'~')+helm.instruction
    }}
}
