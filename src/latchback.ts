import type {Update,World} from './world.ts'
import type {Boundaries} from './walk.ts'
import type {Circle,Place} from './lanes.ts'
import {clamp,mix,smooth,TAU} from './math.ts'
import {at,V} from './shape.ts'
import {bearRig} from './latchback-rig.ts'
import {coat} from './latchback-coat.ts'
import {casket} from './latchback-casket.ts'
import {arms,paws} from './latchback-paws.ts'
import {contact} from './latchback-contact.ts'
import {trail} from './latchback-trail.ts'

type Options={
  x?:number,z?:number,yaw?:number,onUse:()=>void,reduced?:()=>boolean,active?:()=>boolean
  locked?:()=>boolean,hasKey?:()=>boolean,showLeaf?:()=>boolean
}
const {cos,sin,hypot,atan2,exp,abs,min,max}=Math
const delta=(a:number,b:number)=>atan2(sin(b-a),cos(b-a))
const ease=(a:number,b:number,d:number)=>mix(a,b,1-exp(-d))
const beat=(t:number,start:number,rise:number,hold:number,end:number)=>smooth(start,rise,t)*smooth(end,hold,t)

/** The satchel owns its inventory. The bear owns only position, mood
 * and the physical state of its fittings. Commands are safe during turns. */
export function latchback(w:World,bounds:Boundaries,options:Options){
  const {x=131,z=-30.68,yaw=-2.12,reduced=()=>false,active=()=>true,onUse,locked,hasKey,showLeaf}=options
  const rig=bearRig(),{body,pivot,head,ears,eyes,brows,lashes,jaw}=coat(rig)
  const chest=casket(rig,body,showLeaf),feet=paws(rig,body,w.ground),swing=arms(rig,body)
  const model=rig.finish()
  w.root.add(model)
  const shade=contact(model,w.ground)
  const anchor=at(pivot,[0,0,.51]),cue=V()
  anchor.name='Latchback'
  const disc={x,z,r:1.125}
  // Leave room to open the door without cutting through a stationary
  // visitor. The two offset arcs keep the sides and rear approachable.
  const parts=[.382,.382,.712,.716].map(r=>({x,z,r}))
  const path=trail(bounds,w.ground,disc,parts)
  bounds.outside.push(disc,...parts)
  function footprint(d:Circle,u:number,v:number,c:number,s:number){
    d.x=disc.x+c*u+s*v;d.z=disc.z+c*v-s*u
  }
  let heading=yaw,following=false,sleeping=false,opened=false,focus=false
  let pressTime=-1,rattle=-1,opening=0,spring=0,nap=0,load=0,attention=0
  let yawAim=0,pitchAim=0,twitch=0,interest=0,stride=1.24,weight=0,turn=0,phase=0
  let greeted=false,notice=-1,nearEar=1
  let route:Place|undefined,wait=0,speed=0,blocked=0,recall=false
  let resetFeet=true,plantedAt=NaN,slope=0,bank=0
  function halt(){
    route=undefined;wait=speed=blocked=0
  }
  function place(p:Place,direction:number){
    disc.x=p.x;disc.z=p.z
    heading=direction;phase=weight=turn=yawAim=pitchAim=0
    notice=-1;greeted=false;interest=0
    resetFeet=true;recall=false;halt()
    path.gather(disc.x,disc.z)
  }
  function open(value:boolean){
    if(value){
      if(locked?.())return
      rattle=-1;sleeping=false;halt()
    }
    if(value!==opened)twitch=.94
    opened=value
  }
  function follow(value:boolean){
    if(value)sleeping=false
    following=value;recall=false;halt()
  }
  function sleep(value:boolean){
    if(value){follow(false);open(false)}
    sleeping=value
  }
  function sound(cueName:'hatch'|'pet'|'chime'){
    if(model.visible)w.sound(cueName,cue.set(disc.x,model.position.y+.9,disc.z))
  }
  function press(){
    if(pressTime>=0||locked?.())return false
    sleeping=false;halt();pressTime=0
    return true
  }
  function use(){
    sleep(false)
    if(locked?.()){
      // The key plate can turn against the stop. The lid never moves.
      if(rattle<0){
        rattle=0;twitch=.57;halt()
        w.sound('hatch',anchor.getWorldPosition(cue))
      }
    }else open(true)
    onUse()
  }
  function returnTo(x:number,z:number){
    const p=path.nearest(x,z,atan2(disc.x-x,disc.z-z),2.23,6)
    if(!p)return false
    place(p,atan2(x-p.x,z-p.z))
    return true
  }
  function call(x:number,z:number){
    if(!Number.isFinite(x+z))return false
    const distance=hypot(x-disc.x,z-disc.z)
    if((distance>18||distance<2.43&&!path.sight({x,z}))&&!returnTo(x,z))return false
    follow(true);open(false)
    recall=true;twitch=1.08
    return true
  }
  function walk(dt:number,eye:Place,ready:boolean){
    const dx=eye.x-disc.x,dz=eye.z-disc.z,d=hypot(dx,dz)
    if(recall&&d<2.43){
      if(!path.sight(eye))returnTo(eye.x,eye.z)
      recall=false
    }
    if(!following||!ready||sleeping||opened||opening>.08||pressTime>=0||nap>.18||d<2.02){
      halt();return 0
    }
    wait-=dt
    if(wait<=0){
      route=path.plan(eye);wait=route ? .36 : .69
    }
    if(!route){
      speed=0;blocked+=dt
      if(recall&&blocked>1.35){returnTo(eye.x,eye.z);blocked=0}
      return 0
    }
    const a=route.x-disc.x,b=route.z-disc.z
    const change=delta(heading,atan2(a,b)),rotate=clamp(change,-2.07*dt,2.07*dt)
    heading=delta(0,heading+rotate)
    const goal=min(3.82,1.76*(d-1.98))*smooth(1.25,.18,abs(change))
    speed=ease(speed,goal,dt*(speed>goal?14:4.4))
    const step=min(speed*dt,hypot(a,b),d-1.91)
    const p={x:disc.x+sin(heading)*step,z:disc.z+cos(heading)*step}
    if(!path.clear(disc,p)){
      wait=0;speed=0;blocked+=dt
      return abs(rotate)*.44
    }
    disc.x=p.x;disc.z=p.z
    if(step>dt*.03)blocked=0
    if(hypot(route.x-p.x,route.z-p.z)<.18)wait=0
    turn=ease(turn,clamp(rotate/(step+.0001),-1,1),dt*8)
    return hypot(step,.617*rotate)
  }
  function paint(t:number,dt:number,eye:Place&{y:number},ready:boolean){
    const quiet=reduced(),amount=quiet ? .28 : 1
    const {x,z}=disc,c=cos(heading),s=sin(heading)
    const dx=eye.x-x,dz=eye.z-z,d=hypot(dx,dz)
    const bearing=delta(heading,atan2(dx,dz))
    // Hear the visitor, then look down and greet once. Hysteresis keeps
    // a step back or a brush past the focus target from replaying the nod.
    if(dt>0){
      if(d>7)greeted=false
      if(notice>=0){
        notice+=dt
        if(notice>2.04)notice=-1
      }
      if(!greeted&&notice<0&&ready&&!sleeping&&!opened&&nap<.01&&weight<.1&&
         pressTime<0&&d<=5.25&&abs(bearing)<1.63){
        greeted=true;notice=0;nearEar=bearing<0?-1:1
      }
    }
    const expression=amount*(1-nap)*(1-opening)*smooth(7,5.25,d)
    const listen=expression*beat(notice,.046,.374,.47,.932)
    const nod=expression*beat(notice,.48,1.012,1.123,1.902)
    // The root and both sole pivots rest on static ground. Breathing and
    // looking around move the upper bones independently of these contacts.
    const moved=resetFeet||model.position.x!==x||model.position.z!==z||model.rotation.y!==heading
    if(moved){
      model.position.set(x,w.ground(x,z),z);model.rotation.y=heading
      slope=w.ground(x-.44*s,z-.44*c)-w.ground(x+.44*s,z+.44*c)
      bank=w.ground(x+.34*c,z-.34*s)-w.ground(x-.34*c,z+.34*s)
      footprint(parts[2],-.647,1.29,c,s)
      footprint(parts[3],.07,1.054,c,s)
    }
    const y=model.position.y
    const breath=mix(sin(t*2.38),sin(t*1.59),nap)
    const strideBeat=sin(TAU*phase),drop=cos(2*TAU*phase)
    const squash=pressTime<0?0:smooth(.45,.91,pressTime)*smooth(1.38,1.03,pressTime)
    pivot.position.set(-.085*weight*strideBeat,1.75+amount*(.009*breath-.033*squash-.036*drop*weight)-.249*nap-.015*nod,-.083*nap)
    pivot.rotation.set(clamp(atan2(slope,.88),-.1,.1)+.029*weight*drop+.087*nap+.011*nod,
      .046*weight*strideBeat,clamp(atan2(bank,.68),-.12,.12)+.03*weight*strideBeat,'YXZ')
    swing(phase,weight,nap,opening,amount*breath)
    const planted=!moved&&weight===0&&plantedAt===nap
    if(!planted)feet(phase,stride,weight,turn,nap,resetFeet)
    plantedAt=weight===0?nap:NaN
    resetFeet=false
    const knock=rattle<0?0:beat(rattle,0,.082,.106,.19)-.59*beat(rattle,.106,.184,.231,.312)
      +.35*beat(rattle,.24,.311,.337,.39)-.13*beat(rattle,.34,.397,.42,.509)
    const sway=showLeaf&&!quiet ? .097*opening*sin(5.23*t) : 0
    chest(opening,pressTime,load,amount*knock,sway)
    const gaze=ready?(focus||opened?1:smooth(6.12,2.82,d)):0
    attention=ease(attention,gaze,dt*5)
    const aim=attention*(1-nap)*smooth(3.1,2.45,abs(bearing))
    yawAim=ease(yawAim,aim*clamp(bearing,-.894,.894),dt*6)
    pitchAim=ease(pitchAim,aim*clamp(atan2(eye.y-y-3.34,max(.35,d-.7)),-.297,.205),dt*5.7)
    interest=ease(interest,twitch,dt*11)
    const perk=amount*(interest+.22*attention)
    const tilt=amount*(.021*sin(t*1.56)+.047*perk-.084*squash)-.079*nearEar*listen
    head.position.y=3.08-.053*nap+.012*perk+.006*weight*strideBeat+.011*listen-.014*nod
    head.position.z=.113+.031*nap
    head.rotation.set(.127+.016*sin(t*1.73)*(1-.8*nap)-.69*pitchAim+.149*nap+.084*squash+.029*weight*drop-.049*listen+.126*nod,
      .72*yawAim+.028*sin(t*.83)*amount+.105*nap,tilt+.024*weight*strideBeat+.05*nap,'YXZ')
    const blink=(a:number)=>smooth(.084,.022,abs(a))
    const closed=max(nap,blink(t%4.87-1.68),blink(t%7.33-5.391),squash,
      (1-opening)*beat(notice,.799,.906,.986,1.144))
    for(let i=0;i<2;i++){
      const side=2*i-1
      footprint(parts[i],pivot.position.x+side*(1.416+.077*opening-.109*nap),
        .099-.27*weight*side*cos(TAU*phase-.14),c,s)
      const turnEar=expression*beat(notice-(side===nearEar?0:.135),0,.197,.237,.64)
      ears[i].rotation.set(.098+.42*nap-.23*perk+.12*weight*drop-.214*turnEar,
        .17*side+amount*.116*sin(t*2.47+i)+.23*nearEar*turnEar,
        side*(-.08-.58*nap+.3*perk-.16*squash+.139*turnEar)+tilt)
      eyes[i].scale.y=max(.009,1-closed)
      eyes[i].scale.z=1-.95*smooth(.42,1,closed)
      lashes[i].scale.setScalar(.001+.999*smooth(.76,.95,closed))
      brows[i].scale.setScalar(1-.999*smooth(.84,.985,closed))
      brows[i].position.y=eyes[i].position.y+.014*perk+.002-.023*closed-side*.04*tilt+.006*listen
      brows[i].rotation.z=side*(.068*closed-.045*perk-.033)
    }
    jaw.rotation.x=.006+.015*squash+.008*weight*(1+sin(4.7*t))
    shade(d,planted)
  }
  const tick:Update=(time,dt,eye)=>{
    const ready=active(),distance=hypot(eye.x-disc.x,eye.z-disc.z)
    model.visible=distance<66
    if(!model.visible&&!following&&!opened&&pressTime<0&&!resetFeet)return
    if(opened&&locked?.())open(false)
    if(rattle>=0&&(rattle+=dt)>.61)rattle=-1
    const previous=opening
    // Bound spring and footfall integration, including low-rate world updates.
    for(let left=dt;left>1e-7;){
      const h=min(left,1/60);left-=h
      const ds=walk(h,eye,ready)
      stride=ease(stride,1.24+.68*smooth(.04,3.71,ds/h),h*6)
      phase=(phase+ds/stride)%1
      weight=ease(weight,smooth(.012,.83,ds/h),h*13)
      twitch=max(0,twitch-1.26*h)
      if(pressTime>=0){
        const p=pressTime
        pressTime+=h
        if(p<.91&&pressTime>=.91)sound('hatch')
        if(p<1.46&&pressTime>=1.46)sound('chime')
        if(pressTime>=2-1e-6)pressTime=-1
      }
      const stop=opened?(pressTime<0?1:smooth(1.26,1.55,pressTime)):0
      spring+=h*(196*(stop-opening)-23*spring)
      opening=clamp(opening+h*spring)
      nap=ease(nap,+(sleeping&&pressTime<0&&opening<.15),h*(sleeping?2.77:4.91))
    }
    if((previous<=.045&&opening>.045)||(previous>=.026&&opening<.026&&pressTime<0))sound('hatch')
    // Finish the eased landing at sub-micron precision so the paws can
    // settle. Fittings still integrate on dt while the satchel holds time.
    if(weight<1e-8)weight=0
    if(nap<1e-8)nap=0
    if(nap>1-1e-8)nap=1
    paint(time,dt,eye,ready)
  }
  function record(){
    return {x:disc.x,z:disc.z,yaw:heading,following,sleeping}
  }
  function restore(data?:unknown){
    const saved=data as Partial<ReturnType<typeof record>>|undefined
    const ok=saved&&Number.isFinite(saved.x)&&Number.isFinite(saved.z)&&Number.isFinite(saved.yaw)
      &&abs(saved.x!)<1e4&&abs(saved.z!)<1e4&&abs(saved.yaw!)<=TAU
    const point=ok&&path.nearest(saved.x!,saved.z!,saved.yaw!)
    place(point||path.nearest(x,z,yaw)||{x,z},point?saved!.yaw!:yaw)
    following=!!point&&saved?.following===true
    sleeping=!!point&&saved?.sleeping===true&&!following
    nap=+sleeping;opened=focus=false
    opening=spring=twitch=attention=0;pressTime=rattle=-1
    paint(0,0,w.camera.position,false)
  }
  w.addAction({species:'bear',anchor,radius:.85,reach:3.37,get label(){
    if(!locked&&!hasKey&&!showLeaf)return undefined
    if(locked?.())return 'Try the lock'
    if(hasKey?.())return 'Unlock Latchback’s cabinet'
    if(opened)return showLeaf?.()?'Take the jade leaf':'Look inside'
    return 'Open Latchback’s cabinet'
  },focus:v=>{
    if(v&&!focus)twitch=.78
    focus=v
  },enabled:()=>active()&&hypot(w.camera.position.x-disc.x,w.camera.position.z-disc.z)<3.5&&path.sight(w.camera.position),
    use})
  restore()
  return {tick,open,sleep,follow,press,call,record,restore,load:(units:number)=>{load=Number.isFinite(units)?clamp(units,0,6):0},
    get x(){return disc.x},get z(){return disc.z},get yaw(){return heading},
    get following(){return following},get sleeping(){return sleeping},get opened(){return opened},get pressing(){return pressTime>=0}}
}
