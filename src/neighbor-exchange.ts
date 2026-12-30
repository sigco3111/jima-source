import type {Circle,Place} from './lanes.ts'
import {replyTake,type ReplyGesture} from './reply-take.ts'

type Shift={
  room:number,task:string,arrived:boolean,post:number,wait:number,crossing:boolean,work:number,
  crouch:number,stretch:number,run:number,trip:boolean,resting:boolean,visibility:number
}
type Walker=Place&{
  y:number,id:number,angle:number,disc:Circle,awake:boolean,attention:boolean,busy:number,
  talk:number,wave:number,helm:number,figure:{fit:{head:number}},body:{scale:{y:number}}
}
type RecordView={
  actor:Walker,
  contact:{hello:number,dance:number,inspect:number,dip:number,stretchWeight:number,near:boolean}
}
type Target=Place&{y:number,other:number,say:number,reply?:ReplyGesture}
type Entrance={doorX:number,doorZ:number}
type Bounds={outside:readonly Circle[],rocks:readonly Circle[]}
const {atan2,cos,hypot,max,min}=Math
const facing=(actor:Walker,other:Walker)=>cos(actor.angle-atan2(other.x-actor.x,other.z-actor.z))
const span=(a:Place,b:Place)=>hypot(a.x-b.x,a.z-b.z)
const syllable=(t:number,width:number)=>Math.max(0,1-(t/width)**2)**2

// Test the segment between the two people, including a little clearance
// for the edges of stall fronts. Resident discs live in the same list.
function open(a:Walker,b:Walker,list:readonly Circle[]){
  const x=b.x-a.x,z=b.z-a.z,inverse=1/(x*x+z*z)
  const l=min(a.x,b.x),r=max(a.x,b.x),f=min(a.z,b.z),g=max(a.z,b.z)
  for(const d of list){
    if(d===a.disc||d===b.disc)continue
    const w=d.r+.105
    if(d.x+w<l||d.x-w>r||d.z+w<f||d.z-w>g)continue
    const t=max(0,min(1,((d.x-a.x)*x+(d.z-a.z)*z)*inverse))
    if((a.x+t*x-d.x)**2+(a.z+t*z-d.z)**2<w*w)return false
  }
  return true
}

// One pair per street. A turn is a temporary pause in the existing
// route. Neither actor, task, path, clock nor collision disc is rewritten.
// Keep the two clocks together even if one drawing is skipped by the ECS.
export function neighborExchange(records:readonly RecordView[],state:(id:number)=>Shift,
  doors:readonly Entrance[],bounds:Bounds,scheduled:(id:number)=>boolean){
  const targets:Target[]=records.map(()=>({other:-1,x:0,y:0,z:0,say:0}))
  // A nearby player immediately owns the gaze and conversation. Keep
  // the outgoing wrist on its recorded arc as it settles to the side.
  const lowering=records.map(()=>({left:0,pose:undefined as ReplyGesture|undefined}))
  const near=records.map(()=>false),visitorHold=records.map(()=>0)
  let first=-1,second=-1,turn=0,age=-1,wait=0
  function release(cooldown:number){
    for(const i of [first,second]){
      if(i<0)continue
      const pose=targets[i].reply
      if(pose&&pose.lift>.001)lowering[i]={left:.72,pose}
    }
    first=second=-1
    wait=cooldown
    age=-1
    turn=0
  }
  function reset(){
    release(0)
    for(const item of lowering){item.left=0;item.pose=undefined}
    near.fill(false)
    visitorHold.fill(0)
  }
  function eligible(i:number,eye:Place,joining:boolean){
    const {actor:a,contact:r}=records[i]
    if(!scheduled(i)||!a.awake||a.attention||r.hello||r.dance||r.inspect||r.dip||r.stretchWeight||
      visitorHold[i]||a.busy>.07||a.helm>.01||joining&&(a.wave>.02||a.talk>.02))return false
    const s=state(i)
    if(s.room!==-1||s.crossing||s.trip||s.resting||s.stretch>=0||s.crouch||s.run||s.work||
      s.visibility<1||s.task!=='market'&&s.task!=='work')return false
    // Do not interrupt the beacon keeper's hand shading his eyes.
    if(i===1&&s.task==='work'&&s.arrived&&s.post===1&&s.wait<=5.25&&s.wait>1.6)return false
    const d=span(a,eye)
    if(d<3.65||d>22)return false
    for(const door of doors)if((a.x-door.doorX)**2+(a.z-door.doorZ)**2<2.12**2)return false
    return true
  }
  function clear(a:Walker,b:Walker){
    const d=span(a,b)
    return d>1.57&&d<6.32&&Math.abs(a.y-b.y)<.55&&
      open(a,b,bounds.outside)&&open(a,b,bounds.rocks)
  }
  function find(eye:Place){
    let best=Infinity
    // Nao is controlled by the voyage, or in her room during visits.
    for(let i=1;i<records.length;i++){
      if(!eligible(i,eye,true))continue
      const a=records[i].actor
      for(let j=i+1;j<records.length;j++){
        const b=records[j].actor
        if(!eligible(j,eye,true)||!clear(a,b))continue
        const score=span(a,b)-(state(i).task==='market'||state(j).task==='market'?.78:0)
        if(score>=best)continue
        best=score
        const leading=facing(a,b)>=facing(b,a)
        first=leading?i:j
        second=leading?j:i
      }
    }
  }
  function aim(i:number,j:number,start:number,length:number){
    const p=targets[i],a=records[j].actor
    p.other=j
    p.x=a.x;p.z=a.z
    p.y=a.y+(a.figure.fit.head+.105)*a.body.scale.y
    // A short call, a beat for recognition and a briefer answering hand.
    // Both use the captured forearm, palm and finger timing.
    const t=age-start
    p.reply=replyTake(t,length)
    p.say=.37*syllable(t-.39,.19)+.48*syllable(t-.713,.232)+.29*syllable(t-1.021,.14)
  }
  function step(dt:number,eye:Place,allowed:boolean){
    for(let i=1;i<records.length;i++){
      const item=lowering[i]
      item.left=max(0,item.left-dt)
      if(!item.left)item.pose=undefined
      const contact=records[i].contact
      // Isao's long player-facing wave has its own private motion layer.
      if(i===1&&contact.near&&!near[i])visitorHold[i]=4.66
      near[i]=contact.near
      visitorHold[i]=max(0,visitorHold[i]-dt)
    }
    wait=max(0,wait-dt)
    if(!allowed){
      if(first>=0)release(9)
      return
    }
    if(dt<=0||wait>0)return
    if(first<0){
      find(eye)
      if(first<0){wait=.12;return}
    }
    const a=records[first].actor,b=records[second].actor
    if(!eligible(first,eye,false)||!eligible(second,eye,false)||!clear(a,b)){
      release(9)
      return
    }
    if(age<0){
      turn+=dt
      if(turn>1.52){release(9);return}
      if(turn>=.42&&facing(a,b)>.95&&facing(b,a)>.95)age=0
    }else age+=dt
    if(age>=3.07){release(32);return}
    aim(first,second,0,1.92)
    aim(second,first,1.121,1.629)
  }
  function get(id:number):Target|undefined{
    return first>=0&&(id===first||id===second)?targets[id]:undefined
  }
  function settling(id:number){
    const {pose,left}=lowering[id]
    if(!pose)return
    const t=left/.72
    return {...pose,lift:pose.lift*t*t*(3-2*t)}
  }
  return {reset,step,get,settling}
}
