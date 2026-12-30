import * as T from 'three'
import {at,V} from './shape.ts'
import {smooth} from './math.ts'
import {person} from './people.ts'
import type {portrait} from './portraits.ts'
import {actorPortrait} from './performer.ts'
import {baseA,bodyScale,fittingLayer,type Look} from './recipe.ts'
import {teaHand} from './tea-hand.ts'
import {teaWares,cupSeat,teaTable,rimRadius} from './tea-wares.ts'

type Figure=ReturnType<typeof person>
type Face=Pick<ReturnType<typeof portrait>,'group'|'tick'>&Partial<Pick<ReturnType<typeof actorPortrait>,'subject'>>
const {sin,cos,PI}=Math
const cycle=13.4,finish=7.84
const X=V(1)
const ground=()=>0

/** Use the central roll on the fitted lower lip. The head and the neck can
 * move independently of the upper body when a deep glance loads a collar.
 * Sample after that correction, including expression morphs, before IK. */
function drinkingPoint(figure:Figure,group:T.Group){
  const face=group.getObjectByName('Estuary · facial loops') as T.Mesh|undefined
  const g=face?.geometry
  const rim:number[]|undefined=g?.userData.loops?.lip
  const at=V(),anchor=V(),point=V(),support:number[]=[]
  const k=figure.fit.scale
  let id=-1
  if(g&&rim?.length){
    const p=g.attributes.position
    const y=rim.reduce((m,i)=>Math.min(m,p.getY(i)),Infinity)-.0045
    let best=Infinity
    for(let i=0;i<p.count;i++){
      if(Math.abs(p.getX(i))<.0024&&Math.abs(p.getY(i)-y)<.013&&p.getZ(i)>.068)support.push(i)
      if(Math.abs(p.getX(i))>.001||Math.abs(p.getY(i)-y)>.004)continue
      const score=Math.abs(p.getY(i)-y)+Math.abs(p.getX(i))-.22*p.getZ(i)
      if(score<best){best=score;id=i}
    }
  }
  function center(){
    if(face&&id>=0)T.Mesh.prototype.getVertexPosition.call(face,id,at)
    else at.set(0,.073,.105)
    anchor.copy(at).multiply(group.scale).applyQuaternion(group.quaternion).add(group.position)
    return anchor.applyQuaternion(figure.head.quaternion).add(figure.head.position)
  }
  // A few rows of the actual lip profile in cup space. Move the bearing
  // out along the rim normal just far enough to meet the nearest point.
  function bearing(angle:number){
    if(!face||!support.length)return .0005
    const c=cos(angle),s=sin(angle)
    let depth=-3
    for(const i of support){
      T.Mesh.prototype.getVertexPosition.call(face,i,point)
      point.sub(at).multiply(group.scale).applyQuaternion(group.quaternion).multiplyScalar(1000/k)
      const {x,y,z}=point
      const r=rimRadius(39+c*y-s*z)
      if(r>Math.abs(x))depth=Math.max(depth,s*y+c*z+Math.sqrt(r*r-x*x)-34)
    }
    return (depth+.15)*.001*k
  }
  return {center,bearing}
}

/** Seconds within a serving. A finger opens before the reach ends, and a
 * set-down transfers all weight to the table before any finger lets go. */
export function teaBeat(t:number){
  const interval=(a:number,b:number,c:number,d:number)=>smooth(a,b,t)*smooth(d,c,t)
  const prepare=interval(.14,.785,7.166,finish)
  const arrive=interval(.56,1.138,6.81,7.354)
  const grip=interval(.985,1.345,6.478,6.886)
  const lift=interval(1.452,2.344,5.395,6.372)
  const drink=interval(2.461,3.237,4.553,5.26)
  const tip=interval(3.256,3.837,4.034,4.541)
  const swallow=interval(3.483,3.944,finish+.65,cycle-.45)
  const down=interval(0,.537,1.547,2.733)+interval(4.745,5.779,6.75,7.87)
  const action=t>=finish?'idle':t<.985?'reach':t<1.452?'grasp':t<3.237?'lift':
    t<4.553?'sip':t<6.372?'lower':t<6.886?'release':'return'
  return {prepare,arrive,grip,lift,drink,tip,swallow,down,action}
}

/** The station owns no navigation or timers. Place the root at standing
 * foot level, local +Z towards the street. Callers cull the complete stand. */
export function teaStation(parent:T.Group,look:Look=baseA,makeFace?:(figure:Figure,look:Look)=>Face){
  const root=at(parent),local=at(root)
  root.name='Sunplum tea'
  local.scale.copy(bodyScale(look))
  const id=look.body===1?1:0
  const figure=person(local,id,look)
  figure.group.name='Tea keeper'
  const face=makeFace?.(figure,look)??actorPortrait(figure.head,id,look,figure)
  figure.group.traverse(child=>{
    if(child instanceof T.Mesh){
      const m=child.material
      for(const layer of Array.isArray(m)?m:[m])layer.userData.islander=true
    }
  })
  const lip=drinkingPoint(figure,face.group)
  const hand=teaHand(figure)
  const f=figure.fit,k=f.scale,base=.008+.048*k
  const table=Math.max(f.hip+.053*k,hand.lowestSeat(cupSeat,look.outfit===fittingLayer)-base)
  const {cup,pour,drift}=teaWares(local,table,k)
  const seat=V(cupSeat.x,table+base,cupSeat.z)
  const rim=V(0,.039,-.034).multiplyScalar(k)
  const mouth=V(),anchor=V(),chest=V(),rotation=new T.Quaternion()
  const clock={time:0,start:1.08,previous:-Infinity,held:false}
  let phase=cycle-clock.start,beat=teaBeat(phase)
  function pose(t:number,dt:number){
    const {prepare,arrive,grip,lift,drink,tip,swallow,down}=beat
    const nod=.305*down+.074*lift-.094*drink-.137*tip
    const gaze=-.226*down-.086*lift+.063*drink
    const smile=.197*(1-drink)+.142*smooth(4.296,4.97,phase)*smooth(6.656,5.266,phase)
    figure.tick(t,dt,{speed:0,stride:0,yL:0,yR:0,ground,pitch:-nod,yaw:gaze,
      smile,speaking:0,wave:0,work:0})
    face.tick(t,dt,-.29*down,-.55*down-.28*drink,0,smile,.12,.01,0,figure.chest.quaternion)
    if(face.subject&&drink){
      const rest=smooth(3.123,3.456,phase)*smooth(4.73,4.222,phase)
      const {left,right}=face.subject.pose
      face.subject.express({left:Math.max(left,rest),right:Math.max(right,rest),
        round:.157*drink,speech:.062*drink})
    }

    // A single cup frame supplies the grip, lip and base. Neither a scene
    // reparent nor a change of coordinate system occurs at the handoff.
    mouth.copy(lip.center())
    const angle=.263+.366*tip
    rotation.setFromAxisAngle(X,-angle).premultiply(figure.head.quaternion)
    anchor.set(0,0,drink?lip.bearing(angle):0).sub(rim).applyQuaternion(rotation).add(mouth)
    chest.set(-.119*k+.005*sin(1.34*t),f.head-.203*k+.005*cos(2.16*t),.275*k)
    cup.position.copy(seat).lerp(chest,lift).lerp(anchor,drink)
    cup.position.x-=.021*k*sin(PI*lift)
    cup.position.z+=k*(.058*sin(PI*drink)+.014*sin(PI*lift))
    cup.quaternion.identity().slerp(rotation,drink)
    hand.place(cup,prepare,arrive,grip,lift,drink)
    pour(swallow)
  }
  function sample(t:number,dt:number){
    clock.time=t
    phase=(t-clock.start)%cycle
    if(phase<0)phase+=cycle
    beat=teaBeat(phase)
    pose(t,dt)
    clock.previous=t
  }
  const busy=()=>phase<finish
  function interact(){
    if(busy())return false
    clock.start=clock.time
    clock.previous=-Infinity
    clock.held=false
    phase=0
    beat=teaBeat(phase)
    return true
  }
  function tick(t:number,dt:number,performanceTime=t,performanceDt=dt,hold=false){
    // Pause between servings while talking. A cup already in the air
    // completes its journey, including the set-down and finger release.
    if((hold&&!busy())||clock.held)clock.start=performanceTime+1.08
    if(performanceTime!==clock.previous)sample(performanceTime,performanceDt)
    clock.held=hold&&!busy()
    drift(t,beat.drink)
  }
  function seek(seconds:number){
    clock.start=0
    clock.held=false
    sample(seconds,0)
    drift(seconds,beat.drink)
  }
  function debug(){
    return {action:beat.action,phase,cycle,grip:beat.grip,tip:beat.tip,busy:busy(),
      cup:cup.position.toArray(),lip:mouth.toArray(),rest:seat.toArray()}
  }
  const blockers=[{x:0,z:0,r:.32},{...teaTable,r:.301}].map(p=>({
    x:p.x*look.height,z:p.z*look.height,r:p.r*look.height
  }))
  tick(0,0)
  return {root,tick,interact,busy,seek,debug,blockers,figure,cup}
}
