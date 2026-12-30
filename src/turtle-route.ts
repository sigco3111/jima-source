import {clamp,mix,smooth} from './math.ts'
import {outerSea,crossHorizon} from './bluewater.ts'
import {ground} from './map.ts'
import {homeCourse,openLeg,openWake} from './sea-course.ts'

/** A single survey for the mesh, navigation, helm, and mooring. Angles
 * rotate the animal's forward +Z into +X. The camera looks down -Z. */
export const wharf={
  x:89.7,half:1.24,start:17.63,end:29.5,y:.98,
  mooring:{x:86.96,z:26.35,angle:0},
  boarding:{x:88.91,z:26.35}
}

// The landward edge is scribed to the beach. Both the oak and the
// walking surface rise from that same line to meet the first plank.
export const sillDepth=.218
export function sillLevel(x:number,t:number){
  return mix(ground(x,wharf.start-sillDepth),wharf.y,t)
}

export function pierFloor(x:number,z:number){
  if(z<wharf.start-sillDepth||z>wharf.end||Math.abs(x-wharf.x)>wharf.half)return
  return z<wharf.start?sillLevel(x,1+(z-wharf.start)/sillDepth):wharf.y
}

/** Keep visitors on the planks with a margin for shoulders, including
 * at the open boarding edge. Enter only from the grounded shore end. */
export function pierOpen(x:number,z:number){
  if(z<wharf.start-.12||z>wharf.end+.25||Math.abs(x-wharf.x)>wharf.half+.23)return
  if(z<wharf.start&&Math.abs(x-wharf.x)>wharf.half-.24)return
  return z<=wharf.end-.31&&x-wharf.x<=.8&&wharf.x-x<=(z<22.3?.80:wharf.half-.24)
}


type Point={x:number,z:number,fold?:boolean}
type Sounding=(x:number,z:number,r:number)=>boolean
type Stage='docked'|'boarding'|'launch'|'sailing'|'return'|'mooring'|'landing'
export type BoatControls={forward:number,right:number,sprint:boolean,use:boolean,jump:boolean}
const {abs,cos,sin,hypot,PI}=Math
const delta=(angle:number)=>Math.atan2(sin(angle),cos(angle))
const along=(a:Point,b:Point)=>hypot(a.x-b.x,a.z-b.z)
export const mouth={x:wharf.mooring.x,z:wharf.end+6.7}
const slipAngle=.273
const transit=mouth.z-wharf.mooring.z
const slipDuration=transit/1.98
const glide=1.05
const ring=Array.from({length:16},(_,i)=>({x:cos(i*PI/8)*5.56,z:sin(i*PI/8)*5.56}))

/** Chart depths lazily around the boat. A conservative turning circle keeps
 * the neck and tips clear while the helm turns in place. Only the straight
 * channel beside the pier uses a narrower, pre-surveyed envelope. */
export function soundings(blocked:Sounding){
  const cells=new Map<number,boolean>()
  function sample(i:number,j:number){
    const key=i*2048+j
    const old=cells.get(key)
    if(old!==undefined)return old
    const u=i/3,v=j/3
    const dx=Math.max(0,abs(u-wharf.x)-wharf.half)
    const dz=Math.max(0,v-wharf.end,wharf.start-v)
    const near=u> -51&&u<131&&v> -77&&v<57
    let free=hypot(dx,dz)>5.52&&(!near||ground(u,v)<-.86)&&!blocked(u,v,5.68)
    if(free&&near)for(const p of ring)if(ground(u+p.x,v+p.z)>-.21){free=false;break}
    if(cells.size>140000)cells.clear()
    cells.set(key,free)
    return free
  }
  function clear(x:number,z:number){
    return Number.isFinite(x+z)&&x*x+z*z<=outerSea**2+.001&&sample(Math.round(x*3),Math.round(z*3))
  }
  // Walk every crossed cell, including very short visits at corners.
  // A course stays clear if paused, saved or split into smaller steps.
  function stretch(a:Point,b:Point){
    if(!clear(a.x,a.z)||!clear(b.x,b.z))return false
    const x=a.x*3,z=a.z*3,endX=Math.round(b.x*3),endZ=Math.round(b.z*3)
    let i=Math.round(x),j=Math.round(z)
    const dx=b.x*3-x,dz=b.z*3-z,sx=Math.sign(dx),sz=Math.sign(dz)
    const tx=abs(1/dx),tz=abs(1/dz)
    let u=dx?(i+.5*sx-x)/dx:Infinity,v=dz?(j+.5*sz-z)/dz:Infinity
    while(i!==endX||j!==endZ){
      // At a grid corner inspect both flanks. A legal crossing must
      // still be legal if the boat reverses or restores the return leg.
      if(i!==endX&&j!==endZ&&abs(u-v)<1e-10){
        if(!sample(i+sx,j)||!sample(i,j+sz))return false
        i+=sx;j+=sz;u+=tx;v+=tz
      }else if(j===endZ||i!==endX&&u<v){i+=sx;u+=tx}
      else {j+=sz;v+=tz}
      if(!sample(i,j))return false
    }
    return true
  }
  return {clear,stretch,invalidate:()=>cells.clear()}
}

/** The outbound log gives the search an upper bound even in a narrow cove.
 * Every return starts a new search, including after taking the helm again. */
export function turtlePilot(blocked:Sounding){
  const chart=soundings(blocked)
  const breadcrumbs:Point[]=[]
  let plotting:ReturnType<typeof homeCourse>|undefined
  let noChannel=false
  function returnToPort(){
    stage='return';elapsed=shoal=0;noChannel=false
    plotting=homeCourse(chart,at,mouth,breadcrumbs)
  }
  function giveHelm(){
    plotting=undefined
    breadcrumbs.length=0
    stage='sailing';speed=turn=elapsed=shoal=0
    noChannel=true
  }
  function plot(){
    if(!plotting)return
    const end=performance.now()+2.1
    do{
      const offer=plotting.next()
      if(offer.done){
        if(!offer.value||offer.value.length>242){giveHelm();return false}
        breadcrumbs.splice(0,breadcrumbs.length,...offer.value.slice(1).reverse())
        plotting=undefined
        return
      }
    }while(performance.now()<end)
    speed=turn=0
  }
  const at={x:wharf.mooring.x,z:wharf.mooring.z}
  const ahead={x:0,z:0}
  // Texture-space distance is continuous even when world coordinates fold.
  const drift={x:0,z:0}
  function transitTo(point:Point){
    drift.x+=at.x-point.x
    drift.z+=at.z-point.z
    at.x=point.x
    at.z=point.z
  }
  let stage:Stage='docked',speed=0,angle=0,turn=0,elapsed=0,shoal=0
  function reset(){
    plotting=undefined
    noChannel=false
    stage='docked'
    speed=angle=turn=elapsed=shoal=0
    drift.x=drift.z=0
    at.x=wharf.mooring.x
    at.z=wharf.mooring.z
    breadcrumbs.length=0
  }
  function board(){
    if(stage!=='docked')return false
    stage='boarding'
    elapsed=0
    return true
  }
  function remember(to:Point){
    if(!breadcrumbs.length)return
    const n=breadcrumbs.length-1,p=breadcrumbs[n]
    // The boat can round a reef corner within one logging interval.
    // Preserve the last safe turn before advancing. Both p → at and
    // at → to have already passed the hull sweep, even beside a fold.
    if(!chart.stretch(p,to)){breadcrumbs.push({...at});return}
    if(along(to,p)<.85)return
    // A recent corner is normally all that needs checking. The older
    // points only come into play when the player sails back across a route.
    for(let i=0;i<n;i++){
      if(along(breadcrumbs[i],to)<5&&chart.stretch(breadcrumbs[i],to)){
        breadcrumbs.length=i+1
        return
      }
    }
    if(n&&!p.fold&&along(breadcrumbs[n-1],to)<18&&chart.stretch(breadcrumbs[n-1],to)){
      p.x=to.x;p.z=to.z
    }else breadcrumbs.push({...to})
  }
  // Do not seize the helm when a long voyage fills the save log. Delete
  // a bend only if both surrounding legs can be replaced by one clear
  // sweep. The two fixes at every mist crossing must stay together.
  function compactWake(){
    let kept=1
    for(let i=1;i<breadcrumbs.length;i++){
      const bend=breadcrumbs[i],end=breadcrumbs[i+1]??at
      if(!bend.fold&&!end.fold&&chart.stretch(breadcrumbs[kept-1],end))continue
      breadcrumbs[kept++]=bend
    }
    // An irreducible log is no longer a bounded fallback. The planner
    // can still chart a fresh route from the current position.
    breadcrumbs.length=kept>=240?0:kept
  }
  function helm(dt:number,input:BoatControls){
    turn=mix(turn,-input.right,1-Math.exp(-dt*5.1))
    angle=delta(angle+turn*dt*(1.45-.083*abs(speed)))
    const desired=input.forward*(input.forward<0?2.32:input.sprint?6.2:4.15)
    const slowing=abs(desired)<abs(speed)||desired*speed<0
    speed=mix(speed,desired,1-Math.exp(-dt*(slowing?3.11:1.88)))
    if(abs(speed)<.002)speed=0
    ahead.x=at.x+sin(angle)*speed*dt
    ahead.z=at.z+cos(angle)*speed*dt
    const next=crossHorizon(at,ahead)
    if(next&&chart.clear(next.x,next.z)){
      // No piers, sea stacks or shallows reach the outer current. Both
      // ends are kept in the return log until a shorter course is clear.
      if(breadcrumbs.length)breadcrumbs.push({...at})
      drift.x+=ahead.x-at.x;drift.z+=ahead.z-at.z
      transitTo(next)
      if(breadcrumbs.length)breadcrumbs.push({...at,fold:true})
    }else if(!next&&chart.stretch(at,ahead)){
      if(speed)remember(ahead)
      at.x=ahead.x
      at.z=ahead.z
    }else{
      shoal=1.4
      speed=0
    }
    if(speed)noChannel=false
    if(breadcrumbs.length>=240)compactWake()
  }
  function comeHome(dt:number){
    const next=breadcrumbs[breadcrumbs.length-1]??mouth,d=along(at,next)
    const pivot=d<.035&&breadcrumbs.length<=1
    const error=delta((pivot?slipAngle:Math.atan2(next.x-at.x,next.z-at.z))-angle)
    const change=clamp(error,-1.7*dt,1.7*dt)
    angle=delta(angle+change)
    turn=mix(turn,clamp(error*3,-1,1),1-Math.exp(-dt*6))
    if(pivot){
      speed=0
      if(abs(error)<.027){at.x=mouth.x;at.z=mouth.z;stage='mooring';angle=slipAngle;elapsed=0;turn=0}
      return
    }
    // The shell turns first, then follows the centre of a known-clear
    // stretch. A sharp bend slows the stroke instead of cutting a reef.
    const target=6.2*smooth(1.04,.12,abs(error))*Math.min(1,Math.sqrt(d*.81))
    speed=mix(Math.max(0,speed),target,1-Math.exp(-dt*3.4))
    const step=Math.min(d,speed*dt*smooth(1.18,.34,abs(error)))
    if(d>.001){at.x+=(next.x-at.x)*step/d;at.z+=(next.z-at.z)*step/d}
    if(d-step<.035&&breadcrumbs.length>1){
      at.x=next.x;at.z=next.z
      breadcrumbs.pop()
      if(next.fold){
        if(!openLeg(chart,next,breadcrumbs[breadcrumbs.length-1])){giveHelm();return}
        transitTo(breadcrumbs[breadcrumbs.length-1])
        if(breadcrumbs.length>1)breadcrumbs.pop()
      }
    }
  }
  function advance(dt:number,input:BoatControls){
    if(!Number.isFinite(dt)||dt<=0||stage==='docked'||!Number.isFinite(input.forward+input.right))return
    const n=Math.max(1,Math.ceil(Math.min(.25,dt)*60))
    const h=Math.min(.25,dt)/n
    const pressed=input.use
    if(stage==='return'&&pressed){plotting=undefined;stage='sailing';elapsed=0}
    else if(stage==='launch'&&pressed){stage='mooring';elapsed=slipDuration-elapsed}
    else if(stage==='boarding'&&pressed){stage='landing';elapsed=glide-elapsed}
    else if(stage==='sailing'&&pressed)returnToPort()
    if(plot()===false)return
    for(let i=0;i<n;i++){
      elapsed+=h
      shoal=Math.max(0,shoal-h)
      if(stage==='boarding'){
        if(elapsed>=glide){elapsed=0;stage='launch'}
      }else if(stage==='launch'||stage==='mooring'){
        const sign=stage==='launch'?1:-1
        const u=clamp(elapsed/slipDuration)
        const leg=sign>0?smooth(0,1,u):smooth(1,0,u)
        at.z=wharf.mooring.z+leg*transit
        at.x=mouth.x
        angle=slipAngle*smooth(.64,1,leg)
        speed=sign*6*u*(1-u)*transit/slipDuration
        if(u>=1){
          elapsed=0
          if(stage==='launch'){
            stage='sailing'
            breadcrumbs.push({...at})
          }else stage='landing'
        }
      }else if(stage==='sailing')helm(h,input)
      else if(stage==='return'&&!plotting)comeHome(h)
      else if(stage==='landing'&&elapsed>=glide){reset();break}
    }
  }
  function record(){
    if(stage==='docked')return
    const untracked=!breadcrumbs.length&&(stage==='sailing'||stage==='return')
    if(untracked&&!chart.clear(at.x,at.z))return
    return {stage,plotting:!!plotting,...(untracked?{untracked:true}:{}),x:at.x,z:at.z,angle,speed,turn,elapsed,drift:{...drift},
      path:breadcrumbs.map(p=>p.fold?[p.x,p.z,1]:[p.x,p.z])}
  }
  function restore(data:unknown){
    reset()
    if(!data||typeof data!=='object')return false
    const saved=data as NonNullable<ReturnType<typeof record>>
    if(![saved.x,saved.z,saved.angle,saved.speed,saved.turn,saved.elapsed].every(Number.isFinite)
      ||abs(saved.angle)>PI+.01||abs(saved.speed)>6.25||abs(saved.turn)>1.01||saved.elapsed<0
      ||!Array.isArray(saved.path)||saved.path.length>241)return false
    const active=saved.stage==='sailing'||saved.stage==='return'
    const inSlip=saved.stage==='launch'||saved.stage==='mooring'
    if(!active&&!inSlip&&saved.stage!=='boarding'&&saved.stage!=='landing')return false
    if(saved.plotting!==undefined&&(typeof saved.plotting!=='boolean'||saved.plotting&&saved.stage!=='return'))return false
    // A changed coast or an unusually long journey can invalidate the
    // entire log. Resume only at a navigable point, never on an unchecked
    // leg. An interrupted return must search again before moving.
    if(saved.untracked!==undefined&&(saved.untracked!==true||saved.path.length||
      !active||saved.stage==='return'&&!saved.plotting))return false
    // Historical returns keep the mouth until the last landing step.
    if(!active&&saved.path.length){
      const [p]=saved.path
      if(saved.stage==='boarding'||saved.stage==='launch'||saved.path.length!==1||
         !Array.isArray(p)||p.length!==2||p[0]!==mouth.x||p[1]!==mouth.z)return false
    }
    const savedCourse:Point[]=[]
    if(active){
      if(!chart.clear(saved.x,saved.z))return false
      for(const pair of saved.path){
        if(!Array.isArray(pair)||!(pair.length===2||pair.length===3&&pair[2]===1)||!pair.every(Number.isFinite))return false
        const p={x:pair[0],z:pair[1],fold:pair.length===3}
        savedCourse.push(p)
      }
      if(!saved.untracked&&!openWake(chart,{x:saved.x,z:saved.z},mouth,savedCourse))return false
    }else{
      if(saved.elapsed>(inSlip?slipDuration:glide))return false
      const u=saved.elapsed/slipDuration
      const k=inSlip?(saved.stage==='launch'?smooth(0,1,u):smooth(1,0,u)):0
      if(abs(saved.x-mouth.x)>.001||abs(wharf.mooring.z+k*transit-saved.z)>.001||(abs(saved.angle-slipAngle*smooth(.64,1,k))>.001&&abs(saved.angle)>.001))return false
    }
    if(saved.drift!==undefined){
      if(!saved.drift||![saved.drift.x,saved.drift.z].every(n=>Number.isFinite(n)&&abs(n)<1e6))return false
      drift.x=saved.drift.x;drift.z=saved.drift.z
    }
    breadcrumbs.push(...savedCourse)
    stage=saved.stage;speed=saved.speed;angle=saved.angle;turn=saved.turn;elapsed=saved.elapsed
    at.x=saved.x;at.z=saved.z
    if(saved.stage==='return'&&saved.plotting!==false)returnToPort()
    return true
  }
  return {at,drift,board,reset,advance,record,restore,clear:chart.clear,
    invalidateChart(){
      chart.invalidate()
      if((stage==='sailing'||stage==='return')&&!openWake(chart,at,mouth,breadcrumbs))breadcrumbs.length=0
      if(stage==='return')returnToPort()
    },
    stop(){speed=turn=0},
    get active(){return stage!=='docked'},get stage(){return stage},get elapsed(){return elapsed},
    get speed(){return speed},get angle(){return angle},get turn(){return turn},
    get seat(){return stage==='docked'?0:stage==='boarding'?smooth(0,glide,elapsed):stage==='landing'?smooth(glide,0,elapsed):1},
    get instruction(){
      if(stage==='boarding')return 'Step aboard'
      if(stage==='launch')return 'Leaving the wharf'
      if(stage==='return')return plotting?'Finding a clear channel':'Resume sailing'
      if(stage==='mooring'||stage==='landing')return 'Coming alongside'
      if(noChannel)return 'No clear channel · Take the helm'
      if(shoal>0)return 'Shallow water · Turn back'
      if(stage==='sailing')return 'Return to the wharf'
      return ''
    }}
}
