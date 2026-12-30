import {Resident,names} from './resident.ts'
import {Group,PerspectiveCamera} from 'three'
import {residentECS} from './ecs.ts'
import {residentView} from './resident-view.ts'
import type {Look} from './recipe.ts'
import type {Circle} from './lanes.ts'
import {footTraffic,type Pedestrian} from './principal-pass.ts'
import type {FolkState} from './folk-types.ts'
import type {World,Update,Action} from './world.ts'
import type {Boundaries} from './walk.ts'
import type {Arrival} from './arrival-news.ts'
import type {makeVoices} from './voices.ts'

import {neighborExchange} from './neighbor-exchange.ts'
import {reefSurvey,surveyStart} from './reef-survey.ts'
import {neighbors} from './neighbors.ts'
import {doors,porchFloor} from './thresholds.ts'
import {market} from './market.ts'
import {skyPhase} from './atmosphere.ts'
import {groundedBeat,groundedClip} from './ground-clip.ts'
import {crouchTake} from './ground-crouch.ts'
import {callDuration,freeCall,rehearsal} from './rehearsal.ts'
import {exposureTime,type Cadence} from './exposure.ts'
import {stretchTake} from './stretch-take.ts'
import {quietWindow} from './quiet-look.ts'
import {WatchBow} from './watch-bow.ts'

// Detached from the portrait tick. Memory, navigation and contacts must
// survive the character leaving the camera or passing through a doorway.
const dip=groundedClip(crouchTake)
const level=()=>0
const group:readonly [number,number,number][]=[[85.382,.792,3.06],[86.185,.616,3.34],[84.607,.628,2.83],[83.839,.374,2.61]]

// The room is stationary under the island root. Its yaw and translation
// define the planner's local chart and the inverse used by contacts.
type Frame={root:Group,c:number,s:number}
const worldSpace=()=>-1
function chart(frame:Frame,point:Circle,out:Circle){
  const {root,c,s}=frame,x=point.x-root.position.x,z=point.z-root.position.z
  out.x=x*c-z*s
  out.z=z*c+x*s
  out.r=point.r
  return out
}

type HavenNews={chimed:boolean,chart:boolean,sail:boolean,reunion:boolean}

export function islanders(w:World,bounds:Boundaries,voices:ReturnType<typeof makeVoices>,
  nao:Resident,landed:()=>boolean,preview:boolean,calm:()=>boolean,designs?:readonly Look[],cadence:Cadence='smooth',
  water?:()=>void,visiting=false,repeatSignal=false,introduced:(id:number)=>boolean=()=>false,
  news?:()=>HavenNews,arrival?:(resident:number)=>Arrival){
  const hold=preview&&cadence!=='smooth'
  const review=visiting&&!preview&&repeatSignal
  const plan=neighbors(bounds,doors,market,water)
  const actions:Action[]=[]
  // Sole contacts compare the camera and foot coordinates in the same
  // space. Give each walker a local eye without moving the game camera.
  const views=doors.map(()=>new PerspectiveCamera())
  const cast=[nao,...[1,2,3].map(id=>new Resident({...w,camera:views[id],addAction(a){
    actions.push(a)
    w.addAction(a)
  }},id,()=>talk(id),designs?.[id]))]
  // A custom floor directly under w.root is reserved for Momo's stairs
  // by bootContact. The porch uses the same world axes as the street.
  const porches=new Group()
  porches.name='헤이븐 · 문 앞 동선'
  if(!preview)w.root.add(porches)
  const frames:Frame[]=[]
  const player=footTraffic()
  const records=cast.map(actor=>({
    actor,
    spatial:{x:0,z:0,r:actor.disc.r},
    world:{x:0,y:0,z:0,r:actor.disc.r,yaw:0,pace:0,visible:false},
    contact:{near:false,hello:0,dance:0,inspect:0,dip:0,lastPose:-1,stretchWeight:0,stretchTime:-1,rehearsal:preview||visiting&&!actor.id?rehearsal('free'):undefined},
    blockers:[] as Circle[],beyond:[] as Circle[],peers:[] as Pedestrian[],
    local:Array.from({length:cast.length+1},()=>({x:0,z:0,r:0}))
  }))
  const walkers=records.map(r=>r.world)
  const space=(id:number)=>preview?-1:id===0?(visiting?0:-1):plan.state(id).room
  const active=(id:number)=>preview||(id===0?visiting||nao.awake:id!==3||landed())
  const scheduled=(i:number)=>active(i)&&(preview||visiting||i!==0)
  const exchange=neighborExchange(records,plan.state,doors,bounds,scheduled)
  const reef=reefSurvey()
  // Use the actual world position even between expensive drawing ticks.
  // In particular, a player crossing a sill must not reset anyone's pose.
  const view=residentView(w.camera)
  const ecs=residentECS(records.map(({actor,world})=>({
    id:actor.id,get x(){return world.x},get z(){return world.z},get awake(){return actor.awake},
    get inView(){return preview||view.contains(world.x,world.z)}
  })))
  for(const {actor,world} of records){
    Object.assign(actor.disc,{pedestrian:true,walker:world})
    if(actor.id)bounds.outside.push(actor.disc)
  }
  function publish(id:number){
    const {actor:a,world,spatial}=records[id],f=frames[space(id)]
    spatial.x=a.x;spatial.z=a.z
    world.x=f?f.root.position.x+a.x*f.c+a.z*f.s:a.x
    world.z=f?f.root.position.z-a.x*f.s+a.z*f.c:a.z
    world.y=f?f.root.position.y+a.y:a.y
    world.yaw=a.angle+(f?.root.rotation.y??0)
    world.pace=a.pace
    world.visible=active(id)&&(!!id||visiting||a.disc.x!==-200)
    // Nao's voyage owns her disc, including the seated helm exception.
    if((id||visiting)&&active(id)){
      a.disc.x=world.x
      a.disc.z=world.z
    }
  }
  const moving:Circle[]=[]
  function positions(){
    moving.length=0
    for(const {actor,world} of records){
      if(!active(actor.id))continue
      publish(actor.id)
      moving.push(world)
    }
    return moving
  }
  function attach(id:number,root:Group){
    frames[id]={root,c:Math.cos(root.rotation.y),s:Math.sin(root.rotation.y)}
    publish(id)
  }
  let room=-1,above=false
  function visit(id=-1,elevated=false){
    room=id;above=elevated
  }
  // A name shared with one listener isn't common knowledge. A remark
  // before the first walking tick can precede that actor's schedule row.
  const told=new Set<number>()
  const heardName=(id:number)=>told.has(id)
  function record(){
    return plan.record().map((day,id)=>heardName(id)?{...day,heardName:true}:day)
  }
  function restore(data?:unknown){
    ecs.reset()
    exchange.reset()
    reef.reset()
    plan.restore(data,cast)
    told.clear()
    if(Array.isArray(data)&&news?.().reunion){
      for(const id of [1,3])if(data[id]?.heardName===true)told.add(id)
    }
    for(const {actor:a,contact} of records){
      if(!preview&&!visiting&&!a.id)continue
      a.hide()
      if(preview)a.place(...group[a.id])
      else if(visiting&&!a.id)a.place(surveyStart.x,surveyStart.z,surveyStart.yaw,0)
      a.attention=false
      publish(a.id)
      contact.near=false;contact.hello=contact.dance=contact.inspect=contact.dip=0
      contact.rehearsal?.reset()
      contact.lastPose=-1
      const state=plan.state(a.id)
      contact.stretchTime=state.stretch
      contact.stretchWeight=state.stretch>=0?1:0
      a.resetMotion()
      if(state.crouch)poseDip(a,contact,true,dip.peakTime)
    }
    speaker=-1;mouth=0
  }
  let speaker=-1,mouth=0
  function talk(id:number){
    if(voices.active||!cast[id].awake)return
    const actor=cast[id],r=records[id].contact
    // show() adds an introduction immediately. Capture the visitor's actual
    // knowledge before that, and keep the answers stable during the exchange.
    const first=!introduced(id),knowsIsao=introduced(1)
    const {chimed,chart,sail,reunion}=news?.()??{chimed:landed()&&!visiting,chart:false,sail:false,reunion:false}
    const heard=first&&arrival?.(id)==='heard'
    const home=chimed&&landed()
    const remembers=reunion&&heardName(id)
    const say=(text:string,choices:string[],select:(i:number)=>void)=>{
      speaker=id
      mouth=Math.min(8,.28+text.length/18)
      voices.show({speaker:names[id],resident:r.rehearsal?undefined:id,text,choices,select})
    }
    if(r.rehearsal){
      say([
        '그 발디딤은 흔들리는 갑판에서 배웠어요. 무릎에 힘을 빼야 해요.',
        '등대 위에서는 두 번 손을 흔들어요. 한 번은 바람 때문일 수도 있거든요.',
        '작은 잎들은 그늘이 지면 오므라들어요. 내려와서 봐요.',
        '그 동작은 아직도 기억해요. 내 갑판은 돌아설 만큼도 넓지 않았거든요.'
      ][id],['손을 흔들어 본다','발디딤을 보여 달라','더 자세히 본다','스트레칭을 보여 달라'],i=>{
        r.hello=0
        r.rehearsal?.select((['wave','step','look','stretch'] as const)[i]??'idle')
      })
    }else if(id===1){
      // Let the free greeting settle into speech before the watch signal.
      r.hello=0
      const opening=remembers?'새 장이 필요하겠네요. 유이 이야기를 들은 뒤로 당신 이름 옆 마지막 줄을 채웠어요.':
        heard?'새 장이 필요하겠네요. 저는 이사오예요. 파도에 밀려왔다고 들었어요. 잉크로 적기 전에 당신 이야기를 직접 듣고 싶네요.'+(!chimed?' 아직 한 사람이 모자라요.':''):
        first?'새 장이 필요하겠네요. 저는 이사오예요. 이 책에는 헤이븐 사람마다 한 줄씩 있는데, 당신은 처음 봐요.'+(!chimed?' 그리고 아직 한 사람이 모자라요.':''):
        reunion?'어머니의 손글씨는 여기서 끝나요. 이 비뚤어진 줄이 제 글씨예요. 난간 너머를 겨우 볼 키였거든요.':
        home?'게이가 돌아왔어요. 이름 옆에 표시 보여요? 너무 세게 눌러서 두 장이 뚫렸어요.':
        chimed?'쇠 종소리를 들어 봐요. 아직도 들려요. 저 바깥 불빛에서 눈을 떼지 마세요.':
        '어머니의 손글씨는 여기서 끝나요. 첫 비뚤어진 줄이 제 글씨예요. 게이 이름 옆에도 표시를 하고 싶네요. 돌아올 때가 한참 지났는데.'
      const question=remembers?'뭐라고 적으셨어요?':reunion?'유이도 함께 지켜봤다':sail?'돛의 붉은 손이요?':home?'그 불빛은 어디로 갔어요?':
        chimed?'저게 게이인가요?':chart?'도표의 종 순서요?':'누가 아직 안 왔어요?'
      const answer=remembers?'“유이도 함께 지켜봤다.” 그리고 약속대로 당신 이름 옆에는 “무사히 찾음”이라고 적었어요.':
        reunion?'이제 당신 이름 옆에 뭘 적을지 알겠어요. “무사히 찾음.” 이번엔 제가 불을 지킬 차례네요.':
        sail?'저 붉은 손자국을 누가 남겼는지는 몰라요. 작은 배 등불의 세 별이 내 책에 있는 별과 같아요.':
        home?'꽃밭 너머예요. 물로 가는 길이 게이가 뭍에 닿은 자리예요. 폭포 서쪽 길로 올라가면 작은 배도 빛을 받았어요.':
        chimed?'저게 만을 가로지르는 불빛이에요. 안개만 뚫고 볼 수 있다면 게이는 그 모퉁이를 알 거예요.':
        chart?'쇠 종소리를 들어 봐요. 먼저 파도, 다음 날개, 마지막 태양. 게이에게 불빛을 보내는 순서예요.':
        '게이는 우리 돛 만드는 사람이에요. 안개가 집으로 도는 길을 가려요. 광장의 종 세 개가 그를 인도할 수 있어요. 큰 게 등 위 집에 도표가 있어요.'
      say(opening,['책에 뭐가 적혀 있어요?',question,'등불 잘 지키세요.'],i=>{
          if(i===0)say('할아버지가 이 그림으로 오키나와 하늘을 가르쳐 주셨어요. 저는 가 본 적이 없지만요. 저 세 별 보여요? 작은 배의 등불에도 똑같이 있어요.', ['신호를 보여 주시겠어요?'],()=>actor.greet())
          if(i===1){
            if(reunion&&!remembers)told.add(id)
            say(answer,[reunion?'고마워요, 이사오.':chimed?'그렇군요.':'저도 지켜볼게요.'],()=>{})
          }
          if(i===2&&!calm()&&!actor.signalling&&!actor.farewell&&!r.dip&&!r.stretchWeight){
            actor.farewell=new WatchBow()
            r.hello=actor.farewell.duration
          }
        })
    }else if(id===2){
      say(heard?'어! 이사오인 줄 알았어요. 파도에 밀려온 그 사람이에요? 저는 린이에요. 잔잎 보러 와요!':
        first?'어! 이사오인 줄 알았어요. 여기서 자기소개를 해 본 적이 없는데. 저는 린이에요. 모종밭의 작은 잔잎들을 돌봐요.':
        '갈대새끼들이 또 잔잎마다 비를 담아 놨어요. 할머니는 그 잎을 배라고 불러요. 어릴 때 거기에 꽃을 띄우곤 했어요.',
        ['잔은 얼마나 깊어요?', '밭에는 누가 물을 줘요?',reunion?'여기서 자라셨어요?':sail?'뭘 찍으면 좋을까요?':chimed?'작은 배는 어디에 있어요?':'종은 어디에 있어요?'],i=>{
          if(i===0)say('갈대새끼가 코를 담글 만큼 깊어요. 가장 작은 잎이 첫 물방울을 받아요.', ['보여 주세요.'],()=>{r.inspect=4.6})
          if(i===1)say('갈대새끼들이요. 우리가 길을 내 주면 비를 언덕 위로 날라요. 가는 길에 음악을 좋아해요.', ['이렇게요?'],()=>{r.dance=4.6})
          if(i===2)say(reunion?'유리온실 밑에서 수영을 배웠어요. 지금은 뿌리가 물골을 채웠지만 할머니는 아직도 깊은 못이라고 불러요.':
            sail?'긴 식탁에서 저녁 종 옆 길로 달곶까지 가 봐요. 놋쇠 사진기를 햇빛과 달빛에서 각각 써 봐요. 같은 흙에서 자라는 두 정원 같아요.':
            chimed?'폭포 서쪽 길로 가요. 작은 배는 섬유 밭과 긴 저녁 식탁 사이에 있어요.':
            '광장이에요, 봄의 집 옆. 돌다리를 건너오면 왼쪽에 보여요.', ['고마워요, 린.'],()=>{})
        })
    }else if(id===3){
      if(!home&&!visiting)return
      // Lower the ambient call while Kei tells the story. The reply
      // needs that same right hand, even on a quick dialogue choice.
      if(!actor.farewell)r.hello=0
      const opening=!home?'물 위의 날개. 우리 돛에 새기는 무늬예요. 저는 게이예요.':
        remembers?'마지막 종소리를 선체로 느꼈어요. 유이 이야기를 들은 뒤로 그 두 바늘을 계속 생각했어요.':
        heard?'마지막 종소리를 선체로 느꼈어요. 저는 게이예요. 파도에 밀려왔다고 들었어요. 집으로 가는 길에 불을 밝힌 게 당신인가요?':
        first?'마지막 종소리를 선체로 느꼈어요. 돛 만드는 게이예요. 종 앞에 있던 게 당신이에요? 그 불빛이 절 집으로 데려왔어요.':
        '마지막 종소리를 선체로 느꼈어요. 제 뱃머리도 겨우 보이던 때 그 불빛이 돌아갈 길을 보여 줬어요.'
      const choices=[home?'뭘 보셨어요?':'왜 날개 모양이에요?',
        home?(knowsIsao?'이사오가 당신을 기다리고 있었어요.':'무사히 돌아오셔서 다행이에요.'):'돛이 참 예뻐요.']
      if(sail)choices.push(remembers?'그 바느질이 버틸까요?':reunion?'유이가 내 버클을 고쳤어요':'저 파란 바느질은…')
      say(opening,choices,i=>{
          if(i===2&&sail){
            if(reunion&&!remembers)told.add(id)
            say(remembers?'두 번째 바늘이 첫 번째 바늘의 힘을 덜어 주는 거 보여요? 유이는 정말 잘했어요. 그 버클은 그대로 두는 게 좋겠어요.':
              reunion?'그래서 유이가 그 버클을 고쳐 줬군요. 작은 실 하나가 이렇게 오래 버티다니 신기해요.':
              '돛의 붉은 손 옆에서 똑같은 바느질을 봤어요. 그 얌전한 꿰맴은 어디서든 알아볼 거예요. 다만 누가 했는지는 말해 줄 수 없어요.', ['고마워요, 게이.'],()=>{})
            return
          }
          if(i===1&&!calm()&&!actor.farewell&&!r.dip&&!r.stretchWeight&&!r.dance&&!r.inspect){
            actor.farewell=new WatchBow('gratitude')
            r.hello=actor.farewell.duration
          }
          say(i===0?(home?'물 위의 날개. 그 모양을 백 번도 넘게 돛에 새겼는데, 날아가는 건 처음 봐요.':
            '물 위의 날개. 돛 조각이라도 바람을 받으면 배를 띄울 수 있어요.'):
            home&&knowsIsao?'그이에게 새 깃발을 하나 줘야겠어요. 잠깐만요. 아직도 갑판이 흔들리는 것 같아요.':
            home?'고마워요. 아직 갑판이 흔들리는 것 같아요. 뭍에서 걷는 감각을 찾을 때까지 잠깐만요.':
            '고마워요. 여기, 단을 봐요. 바람이 가장 세게 당기는 곳은 두 번 꿰매요.', ['천천히 하세요.'],()=>{r.inspect=4})
        })
    }
  }
  restore()
  // Contacts are independent of the player's floor and of which model
  // happens to be visible. Only the street itself is shared by both casts.
  let footfall:{person:FolkState,disc:Circle}[]=[]
  function shareStreets(states:readonly FolkState[]){
    footfall=states.map(person=>({person,disc:{x:person.x,z:person.z,r:.309}}))
  }
  function obstacles(i:number,here:number,list:Circle[],peers?:Pedestrian[]){
    const frame=frames[here],pool=records[i].local
    list.length=0
    if(peers)peers.length=0
    // Project *both* sides of a threshold. A visitor just outside the
    // door still occupies part of the final step inside and vice versa.
    const a=records[i].world
    if(!above&&(here>=0||Math.abs(player.y-a.y)<1.25)){
      list.push(frame?chart(frame,player,pool[cast.length]):player)
      peers?.push(player)
    }
    for(const {actor,world} of records){
      const j=actor.id
      if(i!==j&&world.visible){
        list.push(frame?chart(frame,world,pool[j]):world)
        peers?.push(world)
      }
    }
    if(here<0){
      for(const {person,disc} of footfall){
        if(!person.visible||Math.abs(person.y-a.y)>1.24||(person.x-a.x)**2+(person.z-a.z)**2>3.2**2)continue
        disc.x=person.x;disc.z=person.z
        list.push(disc)
        peers?.push(person)
      }
    }
  }
  function poseDip(a:Resident,r:typeof records[number]['contact'],down:boolean,dt:number){
    if(!down&&!r.dip){a.wish.crouch=0;return}
    const {peakTime,duration}=dip
    if(down){
      // Reverse the measured rise in place. Mirroring its timestamp onto
      // the descent can jump between two very different hip positions.
      if(r.dip>peakTime)r.dip=Math.max(peakTime,r.dip-dt)
      else r.dip=Math.min(peakTime,r.dip+dt)
    }else if(r.dip<peakTime)r.dip=Math.max(0,r.dip-dt)
    else r.dip=Math.min(duration,r.dip+dt)
    if(r.dip>=duration||!r.dip){
      r.dip=0;a.wish.grounded=undefined;a.wish.crouch=0
    }else Object.assign(a.wish,groundedBeat(dip.sample(r.dip)))
  }
  const tick:Update=(time,dt,eye,drawing=time)=>{
    // The cast preview has its own timing controls. In play only a
    // settled performer holds a drawing, after the live planner runs.
    const exposure=preview?exposureTime(time,cadence):drawing
    player.track(eye,dt)
    publish(0)
    if(!voices.active)speaker=-1
    mouth=Math.max(0,mouth-dt)
    if(!preview)view.aim(eye)
    ecs.step(dt,eye,-1,worldSpace,scheduled)
    exchange.step(dt,eye,!preview&&room<0&&!voices.active&&!calm()&&skyPhase.value<=.72)
    for(const {actor:a,contact:r,world,blockers,beyond,peers} of records){
      const i=a.id
      if(!preview&&!visiting&&!i)continue
      if(!active(i)){world.visible=false;if(a.awake)a.hide();continue}
      const s=plan.state(i),before=space(i)
      // Long errands still progress when their meshes are invisible.
      const {distance:dist,simulation:d,pose:elapsed}=ecs.get(i)
      if(d<0)continue
      const take=r.rehearsal
      take?.advance(d)
      const speaking=speaker===i
      const enroute=s.crossing||!s.arrived&&(s.task==='visit'||s.task==='home')
      // Only the Studio signal visit can loop Isao's approach. The small
      // margin around the entry radius prevents chatter at the boundary.
      const repeat=review&&i===1
      if(repeat&&r.hello&&(dist>=3.65||before!==room||enroute||voices.active||a.signalling||calm()))r.hello=0
      // Looking at a traveller gets a glance. Only a greeting or an
      // actual conversation should interrupt the walk.
      const survey=visiting&&!preview&&!i
      const notice=speaking||(!above&&!enroute&&dist<4&&(r.hello>0||a.signalling||take?.waving||!!take&&!survey&&(a.attention||dist<2.04)))
      // A visitor can watch a shift up close without replacing a loaded
      // squat or an overhead reach with a wave. Greet after the release.
      const outgoing=exchange.settling(i)
      const occupied=!!s.crouch||!!r.dip||s.stretch>=0||r.stretchWeight>0
      if(!preview&&!above&&before===room&&!enroute&&!occupied&&!r.near&&dist<3.45&&!calm()&&!voices.active){
        r.near=true
        // Finish an existing greeting while looking at the visitor.
        if(!outgoing&&!a.signalling&&!take?.waving)r.hello=callDuration
      }
      if(dist>7)r.near=false
      const stretch=take?.stretch(calm())
      const social=exchange.get(i)
      const free=!outgoing&&!social&&!preview&&!notice&&!take?.looking&&!take?.dancing&&!stretch&&!r.dance&&!r.inspect&&!r.hello&&(!voices.active||s.crossing)
      const focus=views[i].position.copy(eye),frame=frames[before]
      if(frame)frame.root.worldToLocal(focus)
      const passing=before<0&&!above&&!preview&&!voices.active&&!occupied&&!social&&!outgoing&&
        !a.signalling&&!a.farewell&&!r.dance&&!r.inspect&&(!!s.aside||dist<3.3&&player.pace>.36)
      if(passing||free&&!survey)obstacles(i,before,blockers,peers)
      const yielding=passing&&plan.yieldLane(a,d,player,blockers)
      if(yielding)r.hello=0
      else if(outgoing&&dist<4)a.toward(focus,d,2.53)
      else if(social){
        focus.set(social.x,social.y,social.z)
        a.toward(focus,d,3.45)
      }else if(survey){
        obstacles(0,before,blockers)
        reef.step(a,d,blockers,!above&&room===0,free&&!occupied)
        if(!free&&notice)a.toward(focus,d,2.53)
      }
      else if(free){
        obstacles(i,before===-1?i:-1,beyond)
        plan.step(a,d,blockers,skyPhase.value,beyond,peers)
      }else if(notice&&!a.farewell)a.toward(focus,d,2.53)
      else if(preview)a.turn(group[i][2],d)
      if(!yielding&&!free||!(survey?reef.walking:s.walking))a.pace*=Math.exp(-17*d)
      publish(i)
      const here=space(i),home=frames[here]
      if(here!==before){
        focus.copy(eye)
        if(home)home.root.worldToLocal(focus)
      }
      // Blend the last known wrist targets down before speaking or
      // changing job. The planner can clear the post between pose ticks.
      if(free&&s.stretch>=0){
        r.stretchTime=s.stretch
        r.stretchWeight=Math.min(1,r.stretchWeight+d/.48)
      }else r.stretchWeight=Math.max(0,r.stretchWeight-d/.58)
      // Save Isao's recorded watch signal for the explicit story choice.
      // A directed exchange still owns its own timing and finger closure.
      // Advance before sampling, as rehearsal.advance does on this tick.
      // Carry fractional frame time through the wrap. The extra 1.2 s
      // gives freeCall a negative age (hands down) while keeping Isao's
      // attention on the visitor, so no work gesture cuts into the rest.
      if(a.farewell){
        // Reserve the greeting window until both hands have settled,
        // without starting either the ambient call or the watch signal.
        const interrupted=a.farewell.gratitude?!speaking:voices.active
        r.hello=a.farewell.step(d,interrupted||calm()||a.signalling||before!==room||occupied)
        if(!r.hello)a.farewell=undefined
      }else{
        if(repeat&&r.hello>0&&r.hello<=d)r.hello+=callDuration+1.2
        r.hello=Math.max(0,r.hello-d)
      }
      const call=a.farewell?0:r.hello>0?freeCall(callDuration-r.hello):take?.call(calm())
      a.wish.run=free?s.run:0
      a.wish.dance=take?.dancing??+(r.dance>0)
      a.wish.phase=.82*i
      const releasing=a.farewell?.gratitude
      poseDip(a,r,take?.looking||!releasing&&r.inspect>0||free&&!!s.crouch,d)
      r.dance=Math.max(0,r.dance-d)
      if(!releasing)r.inspect=Math.max(0,r.inspect-d)
      if(dist>54){
        ecs.deferPose(i)
        if(a.awake)a.hide()
        continue
      }
      if(elapsed<0)continue
      // Never defer a crossing, step or pivot. A walker may come to rest
      // between exposures, so keep the final step until the clock catches up.
      const settled=!preview&&before===here&&!s.crossing&&!r.dip&&!a.wish.dance&&a.pace<=.011&&
        (!a.awake||a.x===a.body.position.x&&a.z===a.body.position.z&&Math.abs(a.angle-a.body.rotation.y)<.0001)
      const sample=hold||settled
      const poseTime=sample?Math.max(exposure,r.lastPose<=time?r.lastPose:0):time
      if(sample&&a.awake&&dt>0&&r.lastPose===poseTime)continue
      const poseDt=sample&&dt>0&&a.awake&&r.lastPose>=0&&poseTime>=r.lastPose?Math.min(.15,poseTime-r.lastPose):elapsed
      r.lastPose=poseTime
      // The terrain sampler projects both shoes on the island. Only
      // override it in the porch strip and on the level interior floor.
      const approach=!preview&&!home&&doors.some(p=>
        (world.x-p.doorX)**2+(world.z-p.doorZ)**2<4)
      const root=home?.root??(approach?porches:w.root)
      if(a.body.parent!==root)root.add(a.body)
      if(home)a.y=0
      else if(approach)a.y=porchFloor(a.x,a.z)
      a.concern=i===3&&speaking?.63:0
      a.wonder=i===1&&speaking?.24:i===2&&(take?.looking||r.inspect>0)?.28:0
      const glance=!!outgoing&&dist<4||!!social||notice||preview&&dist<6||!above&&a.attention&&dist<4
      const inspecting=free&&s.crouch&&!notice
      if(inspecting)focus.set(a.x+Math.sin(a.angle),a.y+.56,a.z+Math.cos(a.angle))
      const reading=survey&&reef.reading&&!glance
      if(reading)reef.focus(focus)
      const work=survey?reef.work:s.work
      a.frameDetail(preview?0:dist,w.camera,w.renderHeight?.())
      a.intentContext={indoor:!!home,resting:s.resting,watching:glance,
        partner:social?names[social.other]:glance||speaking?'visitor':undefined,
        activity:speaking?'talk':reading||inspecting?'inspect':undefined}
      a.pose(poseTime,poseDt,glance||inspecting||reading?focus:undefined,
        Math.max(+(speaking&&mouth>0),social?.say??0),call??social?.reply??outgoing??0,
        free&&!r.dip?work:0,0,home?level:approach?porchFloor:undefined,
        stretch??(r.stretchWeight?stretchTake(r.stretchTime,calm(),r.stretchWeight):undefined),undefined,
        i===1&&free&&!glance&&!s.trip&&s.task==='work'&&s.post===1&&s.arrived&&!calm()?s.wait:undefined,
        calm()||preview?undefined:quietWindow(i,s,free&&!occupied&&!r.dip))
      if(home){a.disc.x=world.x;a.disc.z=world.z}
    }
  }
  function owner(id:number){
    if(id<0||!active(id)||space(id)!==id)return
    return records[id].spatial
  }
  return {cast,walkers,ecs,exchange,talk,tick,attach,visit,positions,owner,actions,restore,shareStreets,record,heardName,state:plan.state,
    knock:(id:number)=>!preview&&active(id)&&plan.knock(id,cast[id]),
    available:(id:number)=>!preview&&active(id)}
}
