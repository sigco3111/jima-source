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
  porches.name='Haven · door approaches'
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
        'I learnt that step on a moving deck. You have to let your knees go soft.',
        'Up at the light, we wave twice. Once could just be the wind.',
        'The little leaves close when they feel a shadow. Come down and see.',
        'I still remember the steps. My deck was barely wide enough to turn around.'
      ][id],['Give a wave','Show me the step','Look closer','Show me the stretch'],i=>{
        r.hello=0
        r.rehearsal?.select((['wave','step','look','stretch'] as const)[i]??'idle')
      })
    }else if(id===1){
      // Let the free greeting settle into speech before the watch signal.
      r.hello=0
      const opening=remembers?'I’ll need a new page. After you told me about Yui, I filled the last line in my watch book.':
        heard?'I’ll need a new page. I’m Isao. They say you washed ashore. I’d like your own account before I put it in ink.'+(!chimed?' I’m still one short.':''):
        first?'I’ll need a new page. I’m Isao. My watch book has a line for everyone in Haven, but I’ve never seen you before.'+(!chimed?' And I’m still one short.':''):
        reunion?'My mother’s hand ends here. That crooked line is mine. I was barely tall enough to see over the rail.':
        home?'Kei’s back. See that tick by his name? I pressed so hard I went through two pages.':
        chimed?'Listen to the iron tongues. I can still hear them. Keep your eyes on the light out there.':
        'My mother’s hand ends here. That first crooked line is mine. I wish I could put a tick beside Kei’s name. He’s overdue.'
      const question=remembers?'What did you write?':reunion?'Yui kept watch, too.':sail?'The red hand on the sail?':home?'Where did the light go?':
        chimed?'Is that Kei?':chart?'The bells on the chart?':'Who’s overdue?'
      const answer=remembers?'“Yui kept watch.” And next to your name, just as I promised, “Found safe.”':
        reunion?'Then I know what to write beside your name. “Found safe.” It’s my turn to keep the light.':
        sail?'I don’t know who left that red print. The three stars on the little boat’s lantern match the ones in my book.':
        home?'Beyond the flower beds. The path to the water is where Kei came ashore. Up the lane west of the falls, a little boat caught the light too.':
        chimed?'That’s the light crossing the bay. Kei knows the turn, if only he can see it through the mist.':
        chart?'Listen to the iron tongues. A wave first, then a wing, then the sun. That’s how we send a light out for Kei.':
        'Kei, our sailmaker. The mist hides the turn for home. The three bells in the square can guide him in. There’s a chart in the house on the giant crab.'
      say(opening,['What’s in the book?',question,'Good watch.'],i=>{
          if(i===0)say('My grandfather taught me the sky over Okinawa from this drawing. I’ve never been there. See those three stars? They’re on the little boat’s lantern, too.', ['May I see the signal?'],()=>actor.greet())
          if(i===1){
            if(reunion&&!remembers)told.add(id)
            say(answer,[reunion?'Thank you, Isao.':chimed?'I see.':'I’ll keep watch.'],()=>{})
          }
          if(i===2&&!calm()&&!actor.signalling&&!actor.farewell&&!r.dip&&!r.stretchWeight){
            actor.farewell=new WatchBow()
            r.hello=actor.farewell.duration
          }
        })
    }else if(id===2){
      say(heard?'Oh! I thought you were Isao. Are you the one they say washed up? I’m Rin. Come see the cup leaves!':
        first?'Oh! I thought you were Isao. I’ve never had to introduce myself before. I’m Rin. I look after the little cup leaves at the nursery.':
        'The reedlings. They’ve filled every little cup leaf with rain again. Gran calls the leaves boats. I used to float flowers in them.',
        ['How deep are the cups?', 'Who waters the beds?',reunion?'Did you grow up here?':sail?'What should I photograph?':chimed?'Where’s the little boat?':'Where are the bells?'],i=>{
          if(i===0)say('Deep enough for a reedling to dip its nose. The smallest leaves catch the first drops.', ['Show me.'],()=>{r.inspect=4.6})
          if(i===1)say('The reedlings. We clear a path for them, and they carry the rain uphill. They like a bit of music on the way.', ['Like this?'],()=>{r.dance=4.6})
          if(i===2)say(reunion?'I learnt to swim beneath the glasshouse. Roots fill the basin now, but Gran still calls it the deep pool.':
            sail?'At the Long Table, take the path beside the Supper Bell to Moon Cape. Try the brass camera in sunlight and moonlight. It’s like two gardens growing in the same soil.':
            chimed?'Take the lane west of the falls. The little boat sits between the fibre beds and the long supper table.':
            'In the square, by Spring Hall. Coming over the stone bridge, you’ll see them on your left.', ['Thank you, Rin.'],()=>{})
        })
    }else if(id===3){
      if(!home&&!visiting)return
      // Lower the ambient call while Kei tells the story. The reply
      // needs that same right hand, even on a quick dialogue choice.
      if(!actor.farewell)r.hello=0
      const opening=!home?'A wing on the water. That’s the pattern I stitch into our sails. I’m Kei.':
        remembers?'I felt that last bell through the hull. Ever since you told me about Yui, I’ve been thinking about those two stitches.':
        heard?'I felt that last bell through the hull. I’m Kei. They say you washed up here. Was it you who lit the way home?':
        first?'I felt that last bell through the hull. I’m Kei, the sailmaker. Was that you at the bells? That light got me home.':
        'I felt that last bell through the hull. I could barely see my own bow, then that light showed me the turn.'
      const choices=[home?'What did you see?':'Why a wing?',
        home?(knowsIsao?'Isao was watching for you.':'Glad you made it back.'):'Lovely sails.']
      if(sail)choices.push(remembers?'Will her stitches hold?':reunion?'Yui mended my buckle.':'Those blue stitches…')
      say(opening,choices,i=>{
          if(i===2&&sail){
            if(reunion&&!remembers)told.add(id)
            say(remembers?'See how the second stitch takes the strain off the first? Yui knew what she was doing. I’d leave that buckle just as it is.':
              reunion?'So Yui mended that buckle for you. Funny how a little thread can hold for so long.':
              'I saw the same pair beside the red hand on the sail. I’d know that neat little repair anywhere. I couldn’t tell you who made it.', ['Thank you, Kei.'],()=>{})
            return
          }
          if(i===1&&!calm()&&!actor.farewell&&!r.dip&&!r.stretchWeight&&!r.dance&&!r.inspect){
            actor.farewell=new WatchBow('gratitude')
            r.hello=actor.farewell.duration
          }
          say(i===0?(home?'A wing on the water. I’ve stitched that shape into a hundred sails. First time I’ve seen it fly.':
            'A wing on the water. Even a scrap of sail can lift a boat when it catches the wind.'):
            home&&knowsIsao?'I owe him a new pennant. Give me a moment. I can still feel the deck moving.':
            home?'Thank you. I can still feel the deck moving. Give me a moment to find my land legs.':
            'Thank you. Here, look at the hem. I sew it twice where the wind pulls hardest.', ['Take your time.'],()=>{r.inspect=4})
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
