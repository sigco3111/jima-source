import type * as T from 'three'
import type {Look} from './recipe.ts'
import type {Gait} from './gait.ts'
import type {World,Action,Update} from './world.ts'
import type {Boundaries} from './walk.ts'
import {treadAt,cabinLevel} from './walk.ts'
import {HOME,home,GUARD,guardian,ground,roosts,POOL} from './map.ts'
import {clamp,mix,smooth} from './math.ts'
import {atHaven,berthed,guide,halt,travelLimit,shortest} from './crossing.ts'
import {reberth,resumeInnerBank,type Passenger} from './ride-return.ts'
import {apart,Lanes,type Circle,type Place} from './lanes.ts'
import {footTraffic,giveWay,passingStep} from './principal-pass.ts'
import {Resident} from './resident.ts'
import {tideThread} from './thread.ts'
import {fieldNote} from './letter.ts'
import {firstLook,firstStep} from './field-prompts.ts'
import type {makeVoices} from './voices.ts'

type Voices=ReturnType<typeof makeVoices>
type Reply=[string,(()=>void)?]
const {sin,cos,abs,PI,hypot,exp}=Math
const phases=['away','gather','return','meet','lead','jump','climb','helm','crossing','arrive','moored'] as const
type Phase=typeof phases[number]
function diary(){
  return {phase:'away' as Phase,elapsed:0,visit:0,met:0,pet:false,margin:false,note:false,personal:false,history:false,shared:false,
    rides:0,delivered:false,stall:0,roost:0,climb:0,call:0}
}
function atStep(u:number,v:number){
  const [x,z]=home.global(u,v)
  return {x,z}
}

export function voyage(w:World,bounds:Boundaries,gait:Gait,voices:Voices,actions:Action[],previewTalk?:()=>void,design?:Look,
    reunion:()=>boolean=()=>false,chimed:()=>boolean=()=>false){
  const pilot=gait.pilot
  const lit=()=>chimed()||reunion()
  let s=diary()
  let lanes:Lanes|undefined,road:Place[]=[]
  let wait=0,mouth=0,worldTime=0,notice='',hideNotice=0
  let atWake=false
  const nao=new Resident(w,0,previewTalk??converse,design)
  // Each speech owns an expression. The actor eases out on dismissal.
  let surprise=0,worry=0
  // Nao has a real place on the island even when the traveller is still
  // in the pool. She can be found tending her equipment below the trees.
  // The trunk screens her from the opening path until the shell clears
  // the grass. She stays in the world if the traveller comes another way.
  const patch={x:11.68,z:6.22}
  nao.place(patch.x,patch.z,-1.12)
  const thread=tideThread(w,nao.figure)
  const indoor={x:32,z:32,r:.334}
  const observer=footTraffic(),traffic=[observer],passing={steer:0}
  let aside:Place|undefined
  bounds.outside.push(Object.assign(nao.disc,{pedestrian:true as const}))
  bounds.inside.push(indoor)
  const letter=fieldNote(w,line=>voices.show(line),turned=>{
    s.margin=true
    if(turned)s.note=true
  })
  const action=actions.find(a=>a.anchor.name==='수호자를 이끌기')!
  const steer=action.use
  const visible=action.enabled
  const helmLabel=action.label
  // Only Nao can wake the pearl for the first crossing. A ride count
  // records departures, so it cannot establish that the lesson finished.
  const canDrive=()=>s.delivered&&!['lead','jump','climb','helm','crossing','arrive'].includes(s.phase)
  action.enabled=()=>!pilot.active&&(s.phase==='helm'?gait.resting:canDrive())&&
    cabinLevel(...home.local(w.camera.position.x,w.camera.position.z))&&(!visible||visible())
  function shift(phase:Phase){
    s.phase=phase
    passing.steer=0
    aside=undefined
    action.conversation=phase==='helm'
    action.label=phase==='helm'?'나오와 함께 타기':helmLabel
    s.elapsed=s.stall=wait=0
    road=[]
  }
  function hint(text:string,seconds=5){
    notice=text;hideNotice=worldTime+seconds
  }
  function ask(text:string,...choices:Reply[]){
    surprise=worry=0
    mouth=Math.min(6,.23+text.length/19)
    voices.show({speaker:'Nao',resident:0,text,choices:choices.map(c=>c[0]),select:i=>choices[i]?.[1]?.()})
  }
  function leave():Reply{
    if(s.phase==='meet'||s.phase==='return')return ['길을 알려 줘',invite]
    if(s.phase==='helm')return ['헤이븐으로 가기',takeTrip]
    return ['고마워요, 나오']
  }
  function bells(){
    ask('헤이븐에 종이 세 개 있어. 차례로 울리면 빛이 물 위를 스쳐 건너편 둑까지 간다. 안개 속에서도 보인다.',
      s.note?['Wave, wing, sun.']:['무슨 순서야?',()=>ask('모모 벤치에 접힌 도표를 펼쳐 봐. 급히 울려야 할 때를 대비해 표시를 그려 뒀어.',
        ['찾아볼게요'],leave())],leave())
  }
  function sailLoft(){
    if(lit()){
      ask('게이가 우리 돛을 만들어. 빛이 만을 훑고 종 세 개가 다 들렸어. 울린 사람이 게이에게 안개를 뚫을 길을 준 거야.',
        ['내가 울렸어요',()=>ask('그랬어? 아, 고마워. 자기 노 끝만 보이는 물에서 나도 헤엄쳐 본 적 있어.',leave())],leave())
      return
    }
    ask('게이가 우리 돛을 만들어. 안개가 내려오면 게이도 집으로 가는 굽이를 놓칠 수 있어. 만 위로 하얗게 깔린 게 보여?',
      ['어떻게 도와줄까?',bells],leave(),['내가 지켜볼게요'])
    worry=.94
  }
  function kei():Reply{
    return [lit()?'그 빛은 누구를 위한 거였어?':'아직 밖에 있는 사람이 있어?',sailLoft]
  }
  function families(){
    s.history=true
    ask('헤이븐이 우리 마을이야. 할머니는 집집마다 창가의 꽃으로 가족을 다 알아보셨어. 낯선 사람이 떠밀려 오면 어떻게 할지 물어보고 싶어.',
      ['전에도 이런 일이 있었어?',()=>ask('여기선 아무도 기억 못 해. 이사오가 관측 장부를 맡고 있어. 제일 오래된 장부에 뭔가 있을지도.',
        kei(),leave(),['잠깐만'])],
      kei(),leave())
  }
  function jacket():Reply{
    return [s.personal?'할머니 그림에 대해서…':'이 재킷을 알아?',more]
  }
  function more(){
    const again=s.personal
    s.personal=true
    ask(again?'할머니가 돛천 조각에 그런 재킷을 그리곤 하셨어. 난 그 밑에 작은 배를 그려 달라고 했지. 늘 파란 실 두 코를 먼저 그리셨어.':
      '할머니가 나를 위해 그런 재킷을 그려 주셨어. 그 색은 지어낸 줄 알았어. 잠깐. 버클 옆 파란 실 두 코까지 있네.',
      ['여기 누가 살아?',families],kei(),reunion()?familyName():leave())
    worry=.54
  }
  function familyName():Reply{
    return [s.shared?'유이에 대해 더':'이름을 찾았어',familyBook]
  }
  function familyBook(){
    if(!reunion())return
    const again=s.shared
    s.shared=true
    ask(again?'유이. 자꾸 혼자 되뇌게 돼. 조금 더 얘기해 줄래?':
      '유이. 네 가장 친한 친구가 그 붉은 손자국을 남겼다고? 난 그 손에 내 손가락을 맞춰 보며 이름을 알고 싶어 했어. 어떤 사람이었어?',
      ['무엇이든 고쳐 줬어',()=>ask(s.personal?
        '네 버클까지도. 할머니가 우리 가족 책 첫 페이지에서 그 그림을 베꼈어. 마지막 페이지엔 우리 사진을 넣고 싶어.':
        '그럼 할머니가 어디서 얻었는지 알겠네. 우리 가족 책은 꿰매고 꿰매서 이제 겨우 닫혀. 우리 사진 넣을 자리는 아직 있어.',
        ['같이 한 장 찍자'])],
      ['사진 찍히는 걸 싫어했어',()=>ask('아, 그건 집안 내력이네. 좋아. 한 장만. 너와 나, 모모가 가만히 있어 준다면 셋이서.',
        ['네 옆에 설게'])],
      ['보고 싶어',()=>ask('잠깐 같이 앉아. 가장 친한 친구 얘기를 들려주면, 그 가족이 어떻게 됐는지 내가 알려 줄게.',
        ['좋아'])])
  }
  function shell(){
    ask('널빤지를 전부 자기가 키웠어. 내가 어릴 땐 비를 피할 작은 지붕뿐이었어. 이불은 내가 만들었는데, 솜씨가 형편없었지.',
      leave(),jacket(),['여기서 좀 쉬어'])
  }
  function invite(){
    if(s.phase!=='meet'&&s.phase!=='return')return
    shift('lead')
    hideNotice=0
  }
  function takeTrip(){
    if(s.phase!=='helm'||pilot.active)return
    const eye=w.camera.position
    const [u,v]=home.local(eye.x,eye.z)
    if(!cabinLevel(u,v)||v>HOME.deck){
      hint('안으로 들어가 나오와 얘기해')
      return
    }
    s.rides++
    shift('crossing')
    steer()
    pilot.desired=halt
    hint('나오가 키를 잡고 있어. 선실을 둘러봐도 돼.',5)
  }
  // Save-isolated ride preview. Start from Nao's real helm position,
  // then run the same boarding action, controls and mooring as the story.
  function previewRide(){
    if(pilot.mode!=='idle'||!gait.resting)return
    s=diary()
    s.roost=gait.index
    s.met=1
    shift('helm')
    const seat=atStep(-.826,-.953)
    nao.place(seat.x,seat.z,HOME.angle+2.451,HOME.y)
    takeTrip()
    cabin(0,w.camera.position)
  }
  function manual(){
    // Let the pearl's own interaction take over from the boarding cue.
    hideNotice=0
    steer()
  }
  function offer(talking=false){
    const choices:Reply[]=[['헤이븐으로 가기',takeTrip],['아직은 안 돼']]
    if(talking)choices.push(reunion()?['먼저 얘기해도 돼?',()=>ask('그럼. 모모는 기다릴 수 있어. 무슨 생각이야?',familyName(),jacket(),leave())]:jacket())
    ask('내 옆으로 올라와. 헤이븐까지 내가 키를 잡을게. 가는 동안 선실을 둘러봐도 돼. 준비됐어?',
      ...choices)
  }
  function underway(){
    if(s.phase==='arrive'){
      ask(berthed(pilot)?'저기 다리야. 다리를 접을 시간을 조금 주고, 그다음 진주를 직접 만져 봐.':
        '안전한 자리를 더듬는 중이다. 자리를 잡으면 다시 해 보자.', ['기다릴게'])
    }else if(pilot.at.x<32){
      ask('발밑에 느껴져? 무릎을 살짝 굽히고 모모가 하게 두면 돼.',
        ['어떻게 조종해?',()=>ask('진주를 살짝 만지면 돼. 내가 헤이븐으로 데려가면 네가 이끌 수 있을 거야.', ['차례를 기다릴게'])],
        ['이불은 네가 만든 거야?',()=>ask('그랬어. 저 삐뚤어진 이음매 보여? 모모가 걷는 동안 꿰매 보려고 했어.', ['왜 그랬는지 알겠어'])])
    }else if(pilot.at.x<51){
      ask('내가 제일 좋아하는 굽이야. 어릴 땐 창에 바짝 붙어서 우리가 항해하는 척했어.',
        ['물 위로 나갈 수 있어?',()=>ask('시장 골목을 따라 부두로 내려가. 목이 아주 긴 배를 찾아봐.', ['목이? 찾아볼게'])],
        ['창밖을 볼게'])
    }else{
      ask('모모는 무릎을 굽히기 전에 몸을 돌리는 걸 좋아해. 그래야 계단에서 제일 먼저 집으로 가는 길이 보이거든.',
        lit()?kei():[s.note?'도표의 종들은 뭐야?':'어디부터 가면 좋을까?',()=>ask(
          s.note?'다리 건너. 내가 그린 대로 종을 울려. 물결, 날개, 그리고 해.':
          '다리 건너 종까지. 순서를 보고 싶으면 여기 벤치에 놓인 도표를 펼쳐 봐.', ['고마워요, 나오'])],
        ['도는 걸 볼게'])
    }
  }
  action.use=()=>{
    if(!action.enabled?.())return
    if(s.phase==='helm'){offer();return}
    if(s.phase==='meet'||s.phase==='return'){
      // Leave her on shore. Her disc remains part of the pilot’s clearance.
      shift('gather')
      lanes=undefined
    }
    manual()
  }
  const hello=actions.find(a=>a.anchor.name==='모모에게 인사하기')
  if(hello){
    const pat=hello.use
    hello.use=()=>{s.pet=true;pat()}
  }
  function landing(){
    if(reunion())return s.shared?'아직 유이 얘기가 듣고 싶어. 난 이름 책을 한 권 갖고 있고, 넌 유이를 알았잖아.':
      '할머니가 오래된 페이지에서 뭔가 찾았을 때 하던 표정이야. 뭘 찾았어?'
    if(!atHaven(GUARD.x,GUARD.z))return '네 손이 내 손보다 안정됐어. 원하면 진주를 다시 눌러. 모모는 해변으로 돌아가는 길을 알아.'
    return lit()?'저기, 돌다리 건너. 테라스에서 나오는 빛 보여? 이제 좀 숨이 쉬어진다.':
      '저기, 돌다리 건너가 헤이븐이야. 뒷계단 아래 길이 꽃 사이로 이어져. 종까지 데려다줄 거야.'
  }
  function greeting(ready:boolean){
    if(s.met===1){
      // Ask just one question. A short yes can only answer the offer,
      // never double as a reply about whether the visitor is hurt.
      const ride=ready?' 헤이븐까지 태워 줄까?':' 괜찮아?'
      if(lit())return '헤이븐 얼굴은 다 알아. 넌 처음이네. 난 나오야. 그 구명조끼엔 뭔가 있어…'+ride
      if(s.pet)return '모모, 누굴 찾았어! 천천히. 난 나오야. 헤이븐 밖에서 온 사람은 처음 만나. 그 구명조끼…'+ride
      if(s.margin)return '내 도표를 찾았구나! 난 나오야. 헤이븐 사람은 다 아는 줄 알았어. 그 구명조끼가 익숙해 보여.'+ride
      return '어머, 흠뻑 젖었네. 자, 손 잡아. 난 나오야. 저건 모모고. 헤이븐 얼굴은 다 알아. 네 재킷만 익숙해 보여.'+ride
    }
    if(!ready)return '난 연고 꽃 옆에 있을게. 모모가 돌아오면 같이 가자.'
    if(s.delivered)return '준비되면 모모가 갈 거야. 헤이븐까지 한 번 더 태워 줄까?'
    return '준비되면 모모가 갈 거야. 헤이븐까지 태워 줄까?'
  }
  function converse(){
    if(s.phase==='helm'){offer(true);return}
    if(s.phase==='lead'||s.phase==='jump'||s.phase==='climb'){
      ask('비켜 줄게, 따라 올라와. 첫 계단이 조금 높아. 짧게 뛰어 봐.', ['따라갈게'])
      return
    }
    if(s.phase==='arrive'||s.phase==='crossing'){underway();return}
    const found=reunion()
    if(s.phase==='moored'){
      ask(landing(),
        ['집 얘기 좀 해 줘',()=>ask('어릴 때 비를 맞은 적이 있어. 작은 숲속 생물에게 그 지붕 밑에 앉아도 되냐고 물었지. 그 뒤로 우리 둘 다 좀 컸어.', ['고마워요, 나오'])],
        found?familyName():jacket(),found?jacket():['밖에서 볼게'])
      return
    }
    const ready=gait.resting&&pilot.mode==='idle'
    if(ready){
      s.roost=gait.index
      lanes=undefined
      shift('meet')
    }
    s.met++
    ask(greeting(ready),ready?['헤이븐으로 데려가 줘',invite]:['모모를 기다릴게'],
      found?jacket():['그 집이 살아 있어?',shell],found?familyName():jacket())
    if(s.met===1)surprise=1
  }

  // Rasterise once per berth. Include the animal’s planted feet, hull and
  // both stair rails. Leave the take-off point just clear of the last step.
  function chart(){
    const geometry:Circle[]=[...bounds.rocks,...bounds.outside.filter(a=>a!==nao.disc),...bounds.legs.map(d=>({...d}))]
    for(let k=-3;k<=3;k++){
      const [x,z]=guardian.global(0,k*.73)
      geometry.push({x,z,r:3.21-.124*k*k})
    }
    for(let i=0;i<7;i++){
      const p=atStep(0,HOME.end-1.13-.327*i)
      geometry.push({...p,r:1.131})
    }
    lanes=new Lanes(geometry,-10,-14.4)
    road=[]
  }
  function plan(target:Place,avoid=true){
    if(!lanes)chart()
    road=lanes!.route(nao,target,avoid?traffic:[])
    wait=.82
    return !!road.length
  }
  function askNao(){
    chart()
    s.roost=gait.index
    if(plan(atStep(0,HOME.end+1.24),false)){
      shift('return')
      return
    }
    hint('해변을 따라 모모 계단까지')
  }
  function gather(){
    shift('gather')
    s.visit=s.call=0
    lanes=undefined
  }
  function tend(dt:number,eye:T.Vector3){
    const here=apart(eye,nao)
    const tending=s.phase==='away'
    const byPatch=apart(nao,patch)<.3
    if(voices.active||here<2.2&&tending){
      nao.toward(eye,dt)
      nao.pace*=exp(-dt*15)
    }else if(tending||byPatch){
      nao.pace*=exp(-dt*15)
      nao.turn(-1.12,dt)
    }else if(pilot.mode==='idle'&&gait.resting){
      if(s.roost!==gait.index){s.roost=gait.index;lanes=undefined;road=[]}
      approach(dt,patch,1.34)
    }else{
      nao.toward(GUARD,dt)
      nao.pace*=exp(-dt*15)
    }
    const look=here<2.4||voices.active?eye:undefined
    nao.pose(worldTime,dt,look,+(voices.active&&mouth>0),0,byPatch&&!look?.72+.21*sin(worldTime*1.054):0)
    if(!tending&&byPatch&&!voices.active){
      shift('away')
      s.visit=-2
      lanes=undefined
    }
  }
  // A conversation can finish closer than the normal walking clearance.
  // Find a shoulder that moves away from the player for the entire step.
  function skirtVisitor(target:Place){
    const d=apart(nao,observer)
    if(!lanes||d<.01||d>1.1||apart(observer,target)<.89)return
    const x=(nao.x-observer.x)/d,z=(nao.z-observer.z)/d
    const right=(target.x-nao.x)*z-(target.z-nao.z)*x>=0?1:-1
    for(const side of [right,-right]){
      const p={x:nao.x+.18*x+.81*side*z,z:nao.z+.18*z-.81*side*x}
      const y=ground(p.x,p.z)
      if(y>.115&&abs(y-nao.y)<.24&&lanes.swept(nao,p,.36)){
        road=[p]
        passing.steer=s.stall=0
        return
      }
    }
  }
  function approach(dt:number,target:Place,speed:number){
    wait-=dt
    const near=apart(nao,target)
    if(near<.192)return true
    if(s.phase==='lead'&&!road.length&&s.stall>.25)skirtVisitor(target)
    if(!road.length&&wait<=0){
      plan(target)
      if(!road.length&&apart(nao,observer)>1.3)plan(target,false)
    }
    let next=road[0]
    if(!next&&near<.47&&lanes?.swept(nao,target,.323))next=target
    if(!next){s.stall+=dt;return false}
    // Nao approaches the visitor intentionally on her return. Steer around
    // them when leading to Momo, leaving the jump and stair marks untouched.
    const aim=lanes&&s.phase!=='return'&&near>.47?
      passingStep(nao,next,speed,dt,traffic,passing,p=>ground(p.x,p.z)>.115&&
        lanes!.swept(nao,p,.351)&&lanes!.swept(p,next,.351)):next
    if(!nao.move(aim,dt,speed,traffic)){
      road=[];s.stall+=dt;wait=Math.min(wait,.15)
      return false
    }
    s.stall=0
    if(apart(next,nao)<.026)road.shift()
    if(!road.length)wait=0
    return false
  }
  function waiting(dt:number,eye:T.Vector3){
    const here=apart(nao,eye)
    const [u,v]=home.local(eye.x,eye.z)
    const deck=cabinLevel(u,v)
    if(!voices.active&&s.phase==='return'){
      if(here<2.36||deck&&apart(nao,atStep(0,HOME.end+.9))<1.03){
        shift('meet');s.call=2
      }else{
        const goal=deck?atStep(.064,HOME.end+1.61):eye
        if(wait<=0&&road.length&&apart(road[road.length-1],goal)>1.55)road=[]
        approach(dt,goal,Math.min(1.73,here*.589))
        if(here<5.3&&s.call===0){s.call=2.4;w.sound('call',nao.body.position)}
      }
    }
    if(!voices.active&&here>16&&apart(eye,GUARD)>17&&s.elapsed>5&&(s.phase==='meet'||s.phase==='return')){
      gather()
      return
    }
    if(s.phase==='meet'&&!voices.active&&!deck&&here>4.39&&here<15&&s.elapsed>2.6&&eye.x<16){
      shift('return')
    }
    if(s.phase==='lead'&&!voices.active){
      const p=atStep(0,HOME.end+1.1)
      // The route can end at a nearby free cell while the visitor is on
      // the jump mark. Signal the obstruction even before Nao reaches it.
      if(apart(eye,p)<.89){
        hint('물러나 나오가 뛰게 하기',.4)
      }
      if(approach(dt,p,1.581)){
        if(here<.89||Math.abs(u)<.66&&v>HOME.end-.95&&v<HOME.end+1.3){
          hint('물러나 나오가 뛰게 하기',.4)
        }else{
          nao.turn(HOME.angle+PI,dt)
          if(abs(shortest(HOME.angle+PI-nao.angle))<.12){
            shift('jump')
            w.sound('flutter',nao.body.position)
          }
        }
      }
      if(s.stall>.45&&here<1.4){
        nao.pace*=exp(-dt*15)
        hint('비켜서 나오가 지나가게 하기',.4)
      }
    }
    // While waiting on the beach she can step out of a walking line.
    // A reply, the take-off point and all deck motion own their marks.
    if(s.phase==='meet'&&!voices.active&&dt>0&&!deck){
      aside??=giveWay(nao,observer,p=>{
        if(!lanes)chart()
        return ground(p.x,p.z)>.115&&abs(ground(p.x,p.z)-nao.y)<.25&&lanes!.swept(nao,p,.36)
      })
      if(aside&&(!nao.move(aside,dt,1.46,traffic)||apart(nao,aside)<.02))aside=undefined
    }else aside=undefined
    if(s.phase==='meet'&&!aside||voices.active){
      nao.toward(eye,dt)
      nao.pace*=exp(-dt*15)
    }
    const wave=s.phase==='meet'&&!aside&&!voices.active?smooth(1.17,1.64,s.elapsed%7.61)*smooth(4,3.5,s.elapsed%7.61):0
    const attention=voices.active||s.phase==='meet'||here<3.91&&s.phase!=='lead'
    nao.pose(worldTime,dt,attention?eye:undefined,voices.active&&mouth>0?1:0,wave)
  }
  const deckFloor=(x:number,z:number)=>{
    const [u,v]=home.local(x,z)
    return v>HOME.deck?treadAt(v):HOME.y
  }
  function climb(dt:number,eye:T.Vector3){
    let contact=deckFloor
    const point=(u:number,v:number,h:number)=>{
      const {x,z}=atStep(u,v)
      const d=hypot(x-nao.x,z-nao.z)
      nao.x=x;nao.z=z;nao.y=h
      nao.pace=mix(nao.pace,Math.min(1.5,d/Math.max(dt,.001)),1-exp(-dt*12))
      nao.stride+=d
      indoor.x=u;indoor.z=v
    }
    if(s.phase==='jump'){
      const k=clamp(s.elapsed/.493)
      const v=mix(HOME.end+1.1,HOME.end-.165,k)
      const p=atStep(0,HOME.end+1.1)
      const y=mix(ground(p.x,p.z),treadAt(HOME.end-.165),k)+.59*4*k*(1-k)
      point(0,v,y)
      contact=()=>y
      if(k>=1){
        shift('climb');s.climb=0
        hint(firstStep)
        w.sound('hatch',nao.body.position)
      }
    }else{
      const [px,pz]=home.local(eye.x,eye.z)
      const ahead=cabinLevel(px,pz)&&hypot(px-indoor.x,pz-indoor.z)<.8&&pz<indoor.z
      if(!ahead)s.climb+=dt
      else hint('나오 자리 만들기',.36)
      const v=Math.max(-.953,HOME.end-.165-s.climb*1.19)
      const u=-.826*smooth(1.36,-.826,v)
      point(u,v,v<=HOME.deck?HOME.y:treadAt(v))
      const follow=HOME.angle+PI+.438*Math.sin(PI*smooth(1.44,-.5,v))-.684*smooth(-.328,-.953,v)
      nao.turn(follow,dt,3.5)
      if(v<=-.953){
        shift('helm')
        hint('진주 옆 나오에게 가기',5.5)
      }
    }
    nao.pose(worldTime,dt,undefined,0,0,0,0,contact)
  }
  function cabin(dt:number,eye:T.Vector3){
    const seat=atStep(-.826,-.953)
    const course=HOME.angle+2.451
    if(s.phase==='crossing'){
      if(!pilot.active||berthed(pilot)){
        if(pilot.active)pilot.release()
        shift('arrive')
        w.sound('sleep',eye)
      }
    }else if(s.phase==='arrive'&&gait.resting){
      if(s.rides>0&&berthed(pilot)){
        s.delivered=true
        shift('moored')
        hint('헤이븐에 온 걸 환영해. 이제 진주에서 모모를 이끌 수 있어.',4.42)
      }else{
        // A blocked route can kneel at an earlier safe spot. Let Nao
        // resume from there rather than counting it as a completed ride.
        shift('helm')
        hint('나오와 얘기해 헤이븐으로 계속')
      }
    }
    const steering=+(s.phase==='crossing'||s.phase==='arrive')
    const peek=s.phase==='helm'&&!pilot.active||s.phase==='moored'&&!pilot.active
    nao.x=seat.x;nao.z=seat.z;nao.y=HOME.y
    indoor.x=-.826;indoor.z=-.953
    nao.pace=0
    if(peek&&apart(nao,eye)<3.42)nao.toward(eye,dt,2.16)
    else nao.angle+=clamp(shortest(course-nao.angle),-dt*4.2,dt*4.2)
    // Glance at a nearby passenger while answering, with both hands on the pearl.
    const speaking=voices.active&&mouth>0
    nao.pose(worldTime,dt,peek||speaking&&apart(nao,eye)<3.42?eye:undefined,+speaking,0,0,steering,deckFloor)
    thread(worldTime,dt,nao.helm)
    nao.disc.x=-200
  }
  function disappear(){
    shift('away')
    s.visit=0
    nao.hide()
    nao.place(patch.x,patch.z,-1.12)
    nao.helm=0
    thread(worldTime,0,0)
    indoor.x=32
    lanes=undefined
  }
  function control(dt:number){
    if(s.phase==='crossing'&&pilot.active){
      // Count only time at the helm. Reading the field book may suspend
      // the world controls while the occupants keep animating.
      s.elapsed+=dt
      pilot.desired=guide(pilot)
      s.stall=pilot.bump>.23?s.stall+dt:0
      if(s.stall>=1.8||s.elapsed>travelLimit){
        pilot.release()
        shift('arrive')
        hint('모모가 쉴 자리를 찾는 중')
      }
    }
  }
  const tick:Update=(t,dt,eye)=>{
    worldTime=t
    nao.frameDetail(apart(eye,nao),w.camera)
    observer.track(eye,dt)
    if(atWake&&(s.elapsed>=18||s.phase!=='away'||apart(observer,POOL)>.13))atWake=false
    mouth=voices.active?Math.max(0,mouth-dt):0
    const speaking=voices.active&&mouth>0
    nao.wonder=speaking?surprise*smooth(0,2,mouth):0
    nao.concern=speaking?worry*smooth(0,1.5,mouth):0
    letter(t,dt,eye)
    if(s.phase!=='crossing')s.elapsed+=dt
    const byShell=apart(eye,GUARD)<11.7
    if(s.phase==='gather'){tend(dt,eye);return}
    if(s.phase==='away'){
      if(!gait.resting||pilot.mode!=='idle'||!byShell||voices.active){tend(dt,eye);return}
      if(dt>0)s.visit+=dt
      if(s.visit>(s.margin?1.2:s.pet?2.4:7.66)){
        askNao()
        if(s.phase==='away')s.visit=-.5
      }
      if(s.phase==='away'){tend(dt,eye);return}
    }
    if(['return','meet','lead'].includes(s.phase)){
      if(!gait.resting||gait.index!==s.roost||pilot.mode!=='idle'){
        gather()
        tend(dt,eye)
        return
      }
      waiting(dt,eye)
    }else if(s.phase==='jump'||s.phase==='climb')climb(dt,eye)
    else cabin(dt,eye)
  }
  function record(){
    const {x,y,z,angle,stride}=nao
    return {...s,x,y,z,angle,stride,route:'crescent'}
  }
  function restore(value?:unknown,passenger?:Passenger){
    readDiary(value,passenger)
    // Older saves could strand an untaught traveller miles from Nao.
    // Return the cabin to her beach before play resumes. Keep guided
    // crossings and interrupted lessons at their recorded mooring.
    const naoAboard=s.phase==='helm'||s.phase==='crossing'||s.phase==='arrive'
    if(pilot.mode!=='idle'&&!s.delivered&&!naoAboard){
      if(passenger)reberth(GUARD,roosts[gait.index],passenger)
      gait.reset(gait.index)
    }else if(pilot.active&&s.phase!=='crossing'&&!canDrive())pilot.release()
  }
  function readDiary(value?:unknown,passenger?:Passenger){
    voices.close()
    mouth=surprise=worry=0
    disappear()
    s=diary()
    atWake=value===undefined
    hideNotice=-1
    if(!value||typeof value!=='object')return
    const p=value as ReturnType<typeof record>
    if(!phases.includes(p.phase)||[p.x,p.y,p.z,p.angle,p.visit,p.elapsed,p.climb,p.stride].some(k=>!Number.isFinite(k)||abs(k)>1e6))return
    if(!Number.isInteger(p.roost)||!roosts[p.roost])return
    if(p.phase==='crossing'&&!pilot.active)return
    if(abs(p.x)>124||abs(p.z)>50||p.y< -1||p.y>18)return
    for(const k of Object.keys(s) as (keyof typeof s)[]){
      const val=p[k]
      if(typeof val===typeof s[k]&&(typeof val!=='number'||Number.isFinite(val)))Object.assign(s,{[k]:val})
    }
    // Earlier diaries recorded one flag for the whole chart.
    if(s.note)s.margin=true
    if(p.delivered===undefined&&s.phase==='moored'&&s.rides>0)s.delivered=true
    if(s.rides<=0)s.delivered=false
    if(s.phase==='moored'&&!s.delivered)shift('helm')
    action.conversation=s.phase==='helm'
    action.label=action.conversation?'나오와 함께 타기':helmLabel
    if(s.phase==='away')return
    nao.place(p.x,p.z,p.angle,p.y)
    nao.stride=p.stride
    const elapsed=passenger&&resumeInnerBank(p,gait,passenger)
    if(elapsed!==undefined){
      s.elapsed=elapsed
      s.stall=0
      nao.angle=HOME.angle+2.451
      cabin(0,w.camera.position)
    }
    if(s.phase==='jump'||s.phase==='climb'){
      const [u,v]=home.local(p.x,p.z)
      indoor.x=u;indoor.z=v
    }
  }
  function prompt(focused=false){
    if(voices.active)return ''
    if(pilot.mode==='back')return '모모가 안전한 발디딤을 찾는 중'
    const [u,v]=home.local(observer.x,observer.z)
    const onBoard=cabinLevel(u,v)
    // A visitor on the sand needs the jump even if Nao boarded first.
    if((s.phase==='helm'||s.phase==='climb')&&!pilot.active&&!onBoard&&
       v>HOME.end&&v<HOME.end+2.25&&abs(u)<HOME.half-.12)return firstStep
    // Let people talk as soon as they have Nao in their sights. Keep
    // the escort cue and give her room to cross the landing first.
    if(focused&&(s.phase==='meet'||s.phase==='return'||s.phase==='helm'||s.phase==='crossing'||s.phase==='arrive'))return ''
    if(worldTime<hideNotice){
      if(onBoard&&notice==='진주 옆 나오에게 가기'&&v<1.93)return ''
      if(!(onBoard&&notice===firstStep))return notice
    }
    if(!focused&&onBoard&&v<1.93&&!s.delivered&&['away','return','meet'].includes(s.phase))
      return '모모를 이끌기 전에 뒷계단에서 나오를 만나기'
    if(s.phase==='lead'&&(!focused||s.elapsed<6))return '나오를 따라 모모 뒷계단으로'
    if(s.phase==='moored'&&s.elapsed>4.5&&s.elapsed<10&&atHaven(GUARD.x,GUARD.z)&&onBoard)return '뒷계단을 올라 길을 따라 돌다리로'
    if(s.phase==='meet'&&s.met===0&&s.elapsed>.3&&s.elapsed<5.5){
      if(onBoard)return '계단에서 누가 부르고 있어…'
      if(apart(nao,observer)<7)return '나오   ·   괜찮아?'
    }
    if(s.phase==='return'&&s.call>0&&s.elapsed<7&&apart(nao,observer)<6)return '길에서 들리는 목소리…'
    if(atWake&&!focused&&s.elapsed>=12&&s.elapsed<18)return firstLook
    return ''
  }
  return {tick,control,restore,record,home:disappear,previewRide,nao,prompt,
    get state(){return s.phase},get passenger(){return s.phase==='crossing'},get canDrive(){return canDrive()}}
}
