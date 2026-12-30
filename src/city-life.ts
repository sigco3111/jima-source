import * as T from 'three'
import {at,V} from './shape.ts'
import {person,type PersonPose} from './people.ts'
import {bodyScale} from './recipe.ts'
import {residentLOD} from './resident-lod.ts'
import {residentView} from './resident-view.ts'
import {replyTake} from './reply-take.ts'
import {turnTake} from './turn-take.ts'
import {bootPlant} from './boot-plant.ts'
import {skyPhase} from './atmosphere.ts'
import {MotionIntent} from './motion-intent.ts'
import {liveIntent} from './motion-intent-live.ts'
import {fieldBreeze} from './fabric-motion.ts'
import {clamp,mix,smooth} from './math.ts'
import {teaStation} from './tea.ts'
import {kitePost,signalFlower,lanternMoth} from './kite-post.ts'
import {lumaFace} from './luma-face.ts'
import {advanceMail,advanceRoute,cupLook,flight,landed,letter,mailZ,roosts,route,send,shifts,type Mail} from './luma-shift.ts'
import type {World} from './world.ts'
import type {Boundaries} from './walk.ts'
import type {Resident} from './resident.ts'
import type {makeVoices} from './voices.ts'

const {sin,cos,atan2,abs,hypot,exp,min,max}=Math
const flat=()=>0
const shortest=(a:number)=>atan2(sin(a),cos(a))
const street=6
const teaX=183,teaZ=-38.5,teaYaw=-.35
const relay=[
  ['The kitchen has six bags of sunplum seed. How many lamps can you light for the seed feast?',
    'Six bags! We’ll open the whole street for you. Ask Pell to sing the lamps awake.'],
  ['A neighbour’s new baby needs a name thread for the commons. Has Teo any blue left?',
    'There’s a spool tied to the bell. Send Pell home. Her song will tell the parents it’s ready.'],
  ['The last tea leaves have gone to sea. Would you send some cups to the west bank?',
    'Look at the bottom of Pell’s bag. Two little seeds. Plant them in rain and the cups will grow.']
]
type Save={mail:Mail,shifts:number[],tea:number}
type Voices=Pick<ReturnType<typeof makeVoices>,'active'|'show'>
type Costume={
  rig:ReturnType<typeof person>
  face:ReturnType<typeof lumaFace>
  boots:ReturnType<typeof bootPlant>
  moth?:ReturnType<typeof lanternMoth>
}

function field(group:T.Group){
  group.traverse(item=>{
    if(item instanceof T.Mesh){
      const m=item.material
      for(const item of Array.isArray(m)?m:[m])item.userData.islander=true
    }
  })
  residentLOD(group)
}

export function cityLife(w:World,bounds:Boundaries,voices:Voices,calm:()=>boolean,
                         prepare:(group:T.Group)=>void,cast:readonly Resident[],
                         defer?:(build:()=>void)=>void){
  const view=residentView(w.camera)
  const stage=at(w.root)
  stage.name='Luma · kite post and hall shifts'
  const costumes=at(stage)
  const tea=teaStation(costumes,cupLook,(rig,look)=>lumaFace(rig,look,cast))
  tea.root.position.set(teaX,street,teaZ)
  tea.root.rotation.y=teaYaw
  field(tea.root)
  for(const {x,z,r} of tea.blockers)
    bounds.block(teaX+x*cos(teaYaw)+z*sin(teaYaw),teaZ-x*sin(teaYaw)+z*cos(teaYaw),r)
  const table=at(tea.root,[0,1.23,.18])
  table.name='Visit Mio'
  const loft=at(stage)
  const display=kitePost(loft)
  const post=letter()
  let focus=-1,speaker='',mouth=0,now=0,clock=0,lastCup=0,previousTea=''
  const recent:{name:string,action:string,time:number}[]=[]
  function event(name:string,action:string){
    if(recent.length===12)recent.shift()
    recent.push({name,action,time:now})
  }
  const say=(name:string,text:string,choices:string[],select:(i:number)=>void=()=>{})=>{
    speaker=name
    mouth=.28+text.length/18
    voices.show({speaker:name,text,choices,select})
  }
  const close=(x:number,z:number,r:number)=>abs(w.camera.position.y-7.46)<2.12&&
    (w.camera.position.x-x)**2+(w.camera.position.z-z)**2<r*r
  w.addAction({conversation:true,anchor:table,reach:3.05,radius:.373,enabled:()=>!voices.active&&close(teaX,teaZ,3.5),
    use(){
      if(voices.active)return
      event('Mio','visit')
      const serving=tea.busy()
      say('Mio','The first cup is for the tree. The second is for its keeper. I’m still deciding who gets the third.',
        [serving?'About the tea…':'A toast to Luma!','Who carries the letters?','Enjoy your tea.'],i=>{
          if(i===0){
            if(serving)say('Mio','The reed leaf folds into a cup as it dries. You can drink the last little bit through the stem.', ['Thank you.'])
            else tea.interact()
          }
          if(i===1)say('Mio','Go east along this street. Nagi keeps two tall flowers by the great knot. Look for a blue bird among the petals.', ['I’ll find them.'])
        })
    }})
  function dispatch(side:number){
    if(!send(post,side))return
    event('Pell',side?'return':'dispatch')
    w.sound('flutter',V(roosts[side],7.73,mailZ))
  }
  roosts.forEach((x,i)=>{
    const anchor=at(loft,[x,7.485,mailZ+.26])
    anchor.name=i?'Read the reply':'Send a letter'
    bounds.block(x,mailZ,.65)
    w.addAction({anchor,radius:.58,reach:3.45,
      enabled:()=>!voices.active&&landed(post)===i&&close(x,mailZ,3.9),
      focus:active=>{if(active)focus=i;else if(focus===i)focus=-1},
      use:()=>{
        if(voices.active||landed(post)!==i)return
        say(i?'East roost':'West roost',relay[post.turns%relay.length][i],
          [i?'Fly home, Pell.':'Fly east, Pell.','Leave the letter.'],choice=>{if(choice===0)dispatch(i)})
      }
    })
  })
  const workers=shifts.map(s=>{
    const {role,look,name}=s
    const root=at(costumes),state=route(s),sample=route(s)
    root.name=name+' · Luma'
    root.scale.copy(bodyScale(look))
    root.visible=false
    const disc={x:state.x,z:state.z,r:.34*look.height}
    const anchor=at(root)
    anchor.name='Talk to '+name
    const signal=name!=='Nagi'
    const x=s.x+2.7,z=s.z<-34.5?-39.71:-29.63
    if(signal)bounds.block(x,z,.39)
    const flower=signal?signalFlower(stage,x,z,look.trim):undefined
    const turn=turnTake()
    // Board thickness on the work porches and worn inlay on the square.
    const floor=street+(signal?.0205:.033)
    const a={s,root,state,sample,disc,turn,flower,floor,intent:new MotionIntent(),costume:undefined as Costume|undefined,
      elapsed:0,focus:false,attention:false,greeting:0,reply:0,
      speed:0,yaw:state.yaw,work:0,talk:0,last:'',activity:'',lastPose:NaN,news:-1,signalDelay:.34+abs(s.x-215)*.065}
    // A shift exists independently of its rendering. If the world queues
    // wardrobe jobs during the approach, install each collider and portrait
    // together, using the current shift position even after loading a save.
    function mount(){
      if(a.costume)return
      const rig=person(root,role,look,{eye:w.camera.position,reduced:calm,time:()=>now}),face=lumaFace(rig,look,cast)
      const moth=name==='Aya'?lanternMoth(root,rig.fit.head):undefined
      field(root)
      anchor.position.y=rig.fit.head-.11
      root.position.set(state.x,floor,state.z)
      root.rotation.y=state.yaw
      if(defer)prepare(root)
      a.costume={rig,face,boots:bootPlant(root,rig.fit),moth}
      bounds.outside.push(disc)
    }
    if(defer)defer(mount)
    else mount()
    w.addAction({conversation:true,anchor,radius:.34*look.height,reach:3.28,
      enabled:()=>!!a.costume&&root.visible&&!voices.active&&close(state.x,state.z,3.67),
      focus:active=>{a.focus=active},
      use(){
        if(voices.active)return
        event(name,'conversation')
        const greeting=post.stage===4&&name==='Nagi'?'Listen. That last note is hers. She learned it from the whistling cups at the tea stall.':
          skyPhase.value>.66?s.evening:s.day
        say(name,greeting,[s.prompt,'Good to meet you.'],choice=>{
          if(!choice){
            const words=name==='Nagi'&&post.stage===2?'Pell has landed on the east flower. The letter is under her feet. Read it and send her back.':s.tip
            say(name,words,['Thank you.'],()=>{a.reply=1.75})
          }else a.reply=1.75
        })
      }
    })
    return a
  })
  // Already mounted before the island's material pass. This callback also
  // lets the standalone preview light just this group.
  if(!defer)prepare(costumes)

  function pose(a:typeof workers[number],t:number,d:number,eye:T.Vector3,dist:number,step:boolean,snap:boolean){
    const {state:p,s,root}=a
    const {rig,face,boots,moth}=a.costume!
    const look=s.look
    const spoken=speaker===s.name&&voices.active,watch=spoken||a.focus||dist<2.28
    const dx=eye.x-p.x,dz=eye.z-p.z
    const target=watch?atan2(dx,dz):p.yaw
    const turn=shortest(target-a.yaw)
    a.turn.aim(target)
    a.yaw+=snap?turn:clamp(turn*(1-exp(-9*d)),-3.72*d,3.72*d)
    root.rotation.y=a.yaw
    const gaze=watch?clamp(shortest(atan2(dx,dz)-a.yaw),-1,1):0
    const pitch=watch?atan2(eye.y-a.floor-(rig.fit.head+.1)*look.height,max(.4,dist)):0
    const landing=a.news>=0&&a.news<3.4
    const inspect=p.dwell>1&&!watch&&!landing&&!step
    const k=snap?1:1-exp(-7*d)
    a.work=mix(a.work,+inspect,k)
    a.talk=mix(a.talk,+(spoken&&mouth>0),k)
    const raised=landing?smooth(0,.48,a.news)*smooth(3.4,2.81,a.news):0
    const smile=.165+.281*a.talk+.24*raised
    const pace=a.speed/root.scale.x
    const phase=t+1.64*s.offset
    const reply=a.reply>0?replyTake(1.75-a.reply,1.75,calm()):undefined
    const work=a.work
    if(snap)boots.reset()
    const stride=boots.resume(p.stride/root.scale.x,pace)
    const request:PersonPose={speed:pace,stride,yaw:gaze,pitch,speaking:a.talk,work,smile,
      plant:(l,r)=>boots.apply(l,r,d,stride,pace),
      wave:raised,ground:flat,yL:0,yR:0,reply}
    request.attention=a.turn.step(a.yaw,d,request,watch)
    if(snap)a.intent.reset()
    request.intent=liveIntent(a.intent,s.name,request,d,fieldBreeze(t,p.x,p.z),skyPhase.value,
      {activity:a.activity,watching:watch,wonder:raised*.39,focused:a.focus,
        held:inspect&&a.activity==='write'?'right':inspect&&a.activity==='read'?'left':'free'})
    rig.tick(phase,d,request)
    moth?.(phase,work,raised,calm())
    face.tick(phase,d,gaze*.69,pitch*.69,a.talk,smile,calm()?.04:.36+.18*sin(.7*t),
      raised*.39,0,rig.chest.quaternion)
  }

  function tick(t:number,dt:number,eye:T.Vector3,performanceTime=t,performanceDt=dt){
    now=t
    const night=skyPhase.value
    const enter=eye.x>114&&eye.x<332&&eye.z>-137&&eye.z<66
    stage.visible=enter
    if(enter)view.aim(eye)
    const arrived=advanceMail(post,dt)
    if(arrived){
      const side=post.stage===2?1:0
      event('Pell',side?'east roost':'sang')
      if(close(roosts[side],mailZ,29))w.sound(side?'burble':'call',V(roosts[side],7.62,mailZ))
    }
    if(!voices.active)speaker=''
    mouth=max(0,mouth-dt)
    const sipDt=calm()?dt:performanceDt
    clock+=sipDt
    const nearTea=enter&&hypot(eye.x-teaX,eye.z-teaZ)<32
    tea.root.visible=nearTea
    if(nearTea){
      tea.tick(t,dt,clock,sipDt,speaker==='Mio')
      lastCup=clock
      const activity=tea.debug().action
      if(activity!==previousTea){event('Mio',activity);previousTea=activity}
    }
    loft.visible=enter&&hypot(eye.x-220,eye.z-mailZ)<61
    if(loft.visible)display(post,performanceTime,calm(),focus,night)
    for(const a of workers){
      const p=a.state
      const dist=enter?hypot(eye.x-p.x,eye.z-p.z):Infinity
      const closeBy=!!a.costume&&dist<2.28
      const speaking=speaker===a.s.name
      const wait=closeBy||speaking||a.focus||a.reply>0
      const moved=dt===0?!wait:advanceRoute(a.s,p,a.sample,dt,eye,wait)
      const walk=moved&&p.pace>.01
      a.disc.x=p.x;a.disc.z=p.z
      if(closeBy&&!a.attention&&!calm()&&!voices.active&&a.greeting<=0){
        a.reply=1.75;a.greeting=14
      }
      a.greeting=max(0,a.greeting-dt)
      a.reply=max(0,a.reply-dt)
      a.attention=closeBy
      a.news=post.stage===4?post.age-a.signalDelay:-1
      const duty=a.s.name==='Aya'?'tend lantern':a.s.name==='Teo'?'test wind':a.s.role===2?'write':'read'
      const activity=speaking?'talk':a.reply?'greet':a.news>=0&&a.news<3.4?'answer':walk?'walk':
        p.dwell>1&&!wait?duty:'watch'
      a.activity=activity
      if(enter&&a.last!==activity){event(a.s.name,activity);a.last=activity}
      // Simulation and support continue off camera. Expensive poses sample
      // only in the occupied street and hold the last exposure when still.
      const energy=post.stage===4?smooth(0,.4,a.news)*smooth(7.4,5.94,a.news):0
      if(enter)a.flower?.(performanceTime,energy,night,calm())
      if(!a.costume||dist>36){a.root.visible=false;continue}
      const fresh=!a.root.visible
      a.root.visible=true
      a.root.position.set(p.x,a.floor,p.z)
      a.speed=mix(a.speed,walk?p.pace:0,fresh?1:1-exp(-17*dt))
      const live=walk||a.speed>.033
      const exposure=live?t:performanceTime
      a.elapsed+=dt
      const interval=dist>24?.118:dist>12?.072:dist>6?.039:0
      if(!fresh&&dt>0&&(a.lastPose===exposure||a.elapsed<interval&&!view.contains(p.x,p.z)))continue
      pose(a,exposure,min(.18,a.elapsed),eye,dist,walk,fresh||dt===0)
      a.lastPose=exposure
      a.elapsed=0
    }
  }

  function record():Save{
    const teaAge=tea.debug()
    return {mail:{...post},shifts:workers.map(a=>a.state.time),tea:(teaAge.phase+clock-lastCup)%teaAge.cycle}
  }
  function restore(data?:unknown){
    const saved=data as Partial<Save>|undefined
    Object.assign(post,letter(saved?.mail))
    speaker='';focus=-1;mouth=0;recent.length=0;previousTea=''
    const age=saved?.tea
    const cycle=tea.debug().cycle
    clock=lastCup=typeof age==='number'&&age>=0&&age<cycle?age:cycle-1.08
    tea.seek(clock)
    for(const [i,a] of workers.entries()){
      const offset=saved?.shifts?.[i]
      route(a.s,typeof offset==='number'&&Number.isFinite(offset)&&offset>=0&&offset<1e9?offset:a.s.offset,a.state)
      a.disc.x=a.state.x;a.disc.z=a.state.z
      a.root.visible=a.focus=a.attention=false
      a.turn.reset();a.yaw=a.state.yaw
      a.speed=a.work=a.talk=a.reply=a.greeting=a.elapsed=0
      a.lastPose=NaN;a.last='';a.intent.reset()
    }
  }
  function debug(){
    return {mail:{...post,...flight(post)},tea:{name:'Mio',x:teaX,y:street,z:teaZ,yaw:teaYaw,visible:stage.visible&&tea.root.visible,...tea.debug()},
      residents:workers.map(a=>({name:a.s.name,x:a.state.x,y:a.floor,z:a.state.z,yaw:a.yaw,activity:a.activity,
        visible:stage.visible&&a.root.visible,loaded:!!a.costume,pace:a.speed,time:a.state.time,intent:a.intent.cue})),recent:[...recent]}
  }
  restore()
  return {tick,record,restore,debug}
}
