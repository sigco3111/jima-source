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
    day:'저 조개 가장자리의 분홍빛 보여요? 옆에 물그릇을 가져다 두면 색이 위로 올라와요.',
    evening:'부드러운 조개는 밤새 내놓아요. 하늘의 붉은빛을 마셔요.',
    prompt:'염료는 어디로 가요?',
    tip:'기둥 새들의 작은 앞치마로 가요. 첫 번째 새는 내 바구니에 앉아서 자기 앞치마를 직접 꿰맸어요.'},
  {name:'Suzu',role:2,x:199,z:-38.45,width:6.4,pace:1.08,rest:10.4,offset:13.2,
    look:{...cartographer,body:2,face:6,outfit:2,hair:11,bangs:9,height:.982,width:1.01,
      skin:0x975439,eyes:0x3f3038,hairColor:0x40283c,cloth:0x577950,trim:0xeeb344,
      fringe:.67,length:.62,sweep:.45,wave:.38,cheek:.43,chin:-.24,nose:.12,fullness:.2},
    day:'부엌은 씨앗을 빌려 가요. 하나는 요리사 몫, 하나는 새 몫, 하나는 내 찬장으로 돌아와요.',
    evening:'익은 해살자두는 첫 더운 비 냄새가 나요. 어두워진 뒤에도 찾을 수 있어요.',
    prompt:'떨어진 것들은요?',
    tip:'하나를 신더백에게 남겨 둬요. 꼰 자리와 바다 유리 조각 위에 놓고 기다리면 작은 한숨을 쉬어요.'},
  {name:'Nagi',role:1,x:217.42,z:-37.65,width:3.06,pace:1.02,rest:5.8,offset:5.1,
    look:{...weatherObserver,body:1,face:7,outfit:0,hair:8,bangs:6,height:.977,width:.946,
      skin:0xd28e5c,eyes:0x735034,hairColor:0x263346,cloth:0x346877,trim:0xf08547,
      fringe:.6,length:.45,sweep:-.76,wave:.23,build:-.35,chin:.31,nose:-.26},
    day:'펠은 바람이 잠든 날에도 먼 횃대까지 편지를 가져가요.',
    evening:'작은 종소리 들려요? 연 기둥은 아직 열려 있어요. 등잔 만드는 사람들이 편지를 기다려요.',
    prompt:'어떻게 보내요?',
    tip:'서쪽 꽃 위의 새를 찾아요. 그 발밑 꽃잎을 만지고, 동쪽 꽃까지 따라가면 답이 있어요.'},
  {name:'Teo',role:1,x:241,z:-30.9,width:5.9,pace:1.12,rest:7.1,offset:17,
    look:{...baseB,outfit:7,hair:9,bangs:11,height:1.049,width:.937,skin:0x9e6044,hairColor:0x5f362a,
      eyes:0x7d512b,cloth:0x324269,trim:0x52ab8c,build:.03,muscle:.15,shoulders:-.18,jaw:.42,
      nose:-.26,fringe:.71,length:.59,sweep:-.56,wave:.47,accessory:2},
    day:'길 위의 큰 매듭은 모두의 것이에요. 아이가 태어나면 집집마다 실을 하나씩 가져와요.',
    evening:'우리 파란 줄은 습기에서 색이 짙어져요. 세 언덕 떨어진 곳의 돌풍도 냄새로 알아요.',
    prompt:'줄은 누가 꼬아요?',
    tip:'래치백들이요. 뚜껑 아래에 소금 갈대를 넣는 걸 좋아해요. 잘 늘리고 길게 낮잠을 자면 섬유가 꼰 줄이 돼요.'},
  {name:'Aya',role:2,x:261,z:-38.45,width:6.3,pace:1.03,rest:12.4,offset:4,
    look:{...baseA,outfit:8,hair:10,bangs:8,face:4,height:1.074,width:.952,skin:0xf3b080,
      hairColor:0x342347,eyes:0x45654e,cloth:0xf6b842,trim:0x483864,
      fringe:.53,length:.76,sweep:.84,wave:-.53,cheek:-.28,chin:.27,jaw:.21,arms:.21},
    day:'등불 봉오리는 바람알이 노래할 때 열려요. 노래가 집집마다 이어지는 게 온 길에 보여요.',
    evening:'이 모든 빛이 작은 목구멍 하나에서 나와요. 나는 밤마다 아버지 창가에 봉오리를 하나 놓아요.',
    prompt:'그 노래 들을 수 있어요?',
    tip:'광장을 가로질러 편지를 가져다주고 답을 가져와요. 편지가 무사하면 펠이 바로 노래해요.'}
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
