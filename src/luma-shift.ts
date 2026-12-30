import {baseA,baseB,cartographer,weatherObserver,type Look} from './recipe.ts'
import {clamp,mix,smooth} from './math.ts'

export const cupLook:Look={...baseA,height:.974,rise:.75,width:1.01,build:.09,fullness:.12,
  cheek:.32,nose:-.19,face:7,hair:12,bangs:0,hairColor:0x453236,eyes:0x655c38,skin:0xd69568,
  cloth:0x4d8282,trim:0xf9d288,fringe:.40,length:.54,sweep:-.22,wave:.28}

export type Shift={
  name:string
  look:Look
  role:number
  x:number
  z:number
  width:number
  rest:number
  pace:number
  offset:number
  day:string
  evening:string
  prompt:string
  tip:string
}

// Separate adult designs in the compact civic patterns. Each role indexes
// the motion rig and its prop, never an identity in the traveller's ledger.
export const shifts:readonly Shift[]=[
  {name:'Orin',role:1,x:179,z:-30.9,width:6.1,pace:.93,rest:8.6,offset:1.7,
    look:{...baseB,outfit:1,hair:6,bangs:8,fringe:.49,length:.29,sweep:.45,wave:.31,
      height:1.01,skin:0xb87554,hairColor:0xc7aa86,eyes:0x3e594c,accessory:1,
      cloth:0x90463a,trim:0xffca63,build:.24,fullness:.18,jaw:.26,cheek:.17,nose:.38},
    day:'See the pink rim on that shell? Bring a bowl of water near it and the colour runs uphill.',
    evening:'We leave the soft shells out overnight. They drink the red out of the sky.',
    prompt:'Where does the dye go?',
    tip:'Into the little aprons on the post birds. The first one stitched her own, just by roosting in my workbasket.'},
  {name:'Suzu',role:2,x:199,z:-38.45,width:6.4,pace:1.08,rest:10.4,offset:13.2,
    look:{...cartographer,body:2,face:6,outfit:2,hair:11,bangs:9,height:.982,width:1.01,
      skin:0x975439,eyes:0x3f3038,hairColor:0x40283c,cloth:0x577950,trim:0xeeb344,
      fringe:.67,length:.62,sweep:.45,wave:.38,cheek:.43,chin:-.24,nose:.12,fullness:.2},
    day:'The kitchen borrows seeds. One for the cook, one for the bird, one to return to my cupboard.',
    evening:'A ripe sunplum smells like the first hot rain. Even after dark I can find one.',
    prompt:'What about the fallen ones?',
    tip:'Save one for a Cinderback. Lay it on a nest of braid and a sliver of sea glass. Then wait for the little sigh.'},
  {name:'Nagi',role:1,x:217.42,z:-37.65,width:3.06,pace:1.02,rest:5.8,offset:5.1,
    look:{...weatherObserver,body:1,face:7,outfit:0,hair:8,bangs:6,height:.977,width:.946,
      skin:0xd28e5c,eyes:0x735034,hairColor:0x263346,cloth:0x346877,trim:0xf08547,
      fringe:.6,length:.45,sweep:-.76,wave:.23,build:-.35,chin:.31,nose:-.26},
    day:'Pell will take a letter to the far roost even when the wind is asleep.',
    evening:'Hear the little bells? The kite post is still open. The lamp makers are waiting for a letter.',
    prompt:'How do I send one?',
    tip:'Find the bird on the west flower. Touch the petal below her feet, then follow her to the east flower for the answer.'},
  {name:'Teo',role:1,x:241,z:-30.9,width:5.9,pace:1.12,rest:7.1,offset:17,
    look:{...baseB,outfit:7,hair:9,bangs:11,height:1.049,width:.937,skin:0x9e6044,hairColor:0x5f362a,
      eyes:0x7d512b,cloth:0x324269,trim:0x52ab8c,build:.03,muscle:.15,shoulders:-.18,jaw:.42,
      nose:-.26,fringe:.71,length:.59,sweep:-.56,wave:.47,accessory:2},
    day:'The great knot above the street belongs to everyone. Each home brings a thread when a child is born.',
    evening:'Our blue cord darkens in the damp. I can smell a squall while it’s still three hills off.',
    prompt:'Who twists the cord?',
    tip:'The Latchbacks. They like salt reeds under their lids. A good stretch and a long nap press the fibres into braid.'},
  {name:'Aya',role:2,x:261,z:-38.45,width:6.3,pace:1.03,rest:12.4,offset:4,
    look:{...baseA,outfit:8,hair:10,bangs:8,face:4,height:1.074,width:.952,skin:0xf3b080,
      hairColor:0x342347,eyes:0x45654e,cloth:0xf6b842,trim:0x483864,
      fringe:.53,length:.76,sweep:.84,wave:-.53,cheek:-.28,chin:.27,jaw:.21,arms:.21},
    day:'A lantern bud opens when a windling sings. You can see the whole street pass a song from house to house.',
    evening:'All this light from one small throat. I put a bud by the window for my father every night.',
    prompt:'Can I hear the song?',
    tip:'Take a letter across the square and bring the answer back. Pell sings as soon as the letter is safe.'}
]

export function roundLength(s:Shift){
  return s.width/s.pace+.85+s.rest
}

export type Route={time:number,x:number,z:number,yaw:number,pace:number,stride:number,dwell:number}
export function route(s:Shift,time=s.offset,out:Route={time:0,x:0,z:0,yaw:0,pace:0,stride:0,dwell:0}){
  const half=roundLength(s),leg=Math.floor(time/half)
  const dir=leg%2===0?1:-1
  const age=time-leg*half,travel=half-s.rest,t=clamp(age-s.rest,0,travel)
  // Symmetric acceleration and braking, with a constant velocity between.
  const ramp=.85,edge=Math.min(t,travel-t)
  const distance=edge<ramp?.5*edge*edge/ramp:edge-ramp*.5
  const walked=Math.min(s.width,distance*s.pace)
  const length=t<travel*.5?walked:s.width-walked
  const porch=s.z<-34.5?1:-1
  const facing=porch===1?0:Math.PI
  const arrival=facing-dir*porch*Math.PI*.5
  const departure=facing+dir*porch*Math.PI*.5
  const inspect=facing+dir*porch*.24
  const turn=mix(arrival,inspect,smooth(.06,.99,age))
  out.time=time
  out.x=s.x+dir*(length-s.width*.5)
  out.z=s.z
  out.yaw=mix(turn,departure,smooth(s.rest-1.18,s.rest-.06,age))
  out.pace=s.pace*clamp(edge/ramp)
  out.stride=leg*s.width+length
  out.dwell=age<s.rest?Math.min(age,s.rest-age):0
  return out
}

export type Position={x:number,z:number}
export function advanceRoute(s:Shift,p:Route,next:Route,dt:number,visitor:Position,hold:boolean){
  if(dt<=0||hold)return false
  route(s,p.time+dt,next)
  const after=Math.hypot(visitor.x-next.x,visitor.z-next.z)
  if(after<.825&&after<Math.hypot(visitor.x-p.x,visitor.z-p.z))return false
  Object.assign(p,next)
  return true
}

export const roosts=[215,225] as const
export const mailZ=-39.5
export const flightSeconds=8
export type Mail={stage:number,age:number,turns:number}
const ageLimit=(stage:number)=>stage===4?12:flightSeconds
export function letter(data?:unknown):Mail{
  const d=data as Partial<Mail>|undefined
  const stage=typeof d?.stage==='number'&&Number.isInteger(d.stage)&&d.stage>=0&&d.stage<=4?d.stage:0
  const age=typeof d?.age==='number'&&Number.isFinite(d.age)?clamp(d.age,0,ageLimit(stage)):0
  const turns=typeof d?.turns==='number'&&Number.isSafeInteger(d.turns)&&d.turns>=0?Math.min(999,d.turns):0
  return {stage,age,turns}
}
export function landed(post:Mail){
  return post.stage===2?1:post.stage===0||post.stage===4?0:-1
}
export function send(post:Mail,side:number){
  if(side<0||landed(post)!==side)return false
  post.stage=side?3:1
  post.age=0
  return true
}
export function advanceMail(post:Mail,dt:number){
  if(!(dt>0)||post.stage===0)return false
  post.age=Math.min(ageLimit(post.stage),post.age+dt)
  if(post.age<flightSeconds-1e-9||landed(post)!==-1)return false
  post.age=0
  post.stage++
  if(post.stage===4)post.turns=Math.min(999,post.turns+1)
  return true
}

// The glider leaves and lands along the normal of each open flower. A
// short pause at the top of the arc gives the visitor time to look up.
export function flight(post:Mail){
  const wait=landed(post),back=post.stage===3
  const u=wait<0?post.age/flightSeconds:wait
  const path=back?1-u:u,t=smooth(.07,.93,path)
  const high=4*smooth(0,1,u)*(1-smooth(0,1,u))
  const bow=high*(1.30+.37*Math.sin(2*Math.PI*u))
  const x=mix(roosts[0],roosts[1],t),y=7.904+high*(3.47+.44*Math.cos(2*Math.PI*u))
  const yaw=(back?-1:1)*smooth(0,.25,u)*smooth(1,.74,u)*(.5*Math.PI-.52*Math.cos(Math.PI*u))
  return {x,y,z:mailZ+bow,yaw,high,u,wait}
}

// An updraft over the tea street carries the ribbon gatherer out to
// the kitchen and back. The wide bank anticipates each tight turn.
export function teaFlight(t:number){
  const a=.269*t+2.95,v=Math.sin(a),u=Math.cos(a)
  const x=187+10.65*v,y=12.18+.92*Math.cos(2*a+.6)+.16*Math.sin(6*a),z=-34.5+.81*u
  return {x,y,z,yaw:Math.atan2(u,-.34*v),roll:.47*v**5,pitch:.31*Math.sin(2*a+.6)}
}
