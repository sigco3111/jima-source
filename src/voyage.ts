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
  const action=actions.find(a=>a.anchor.name==='Guide the guardian')!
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
    action.label=phase==='helm'?'Ride with Nao':helmLabel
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
    if(s.phase==='meet'||s.phase==='return')return ['Show me the way',invite]
    if(s.phase==='helm')return ['Ride to Haven',takeTrip]
    return ['Thank you, Nao']
  }
  function bells(){
    ask('Three bells in Haven. Ring them in order and a light skims the water, all the way to the far bank. You can see it even in the fog.',
      s.note?['Wave, wing, sun.']:['Which order?',()=>ask('Turn over the folded chart on Momo’s bench. I drew the marks there in case I ever had to ring them in a hurry.',
        ['I’ll look'],leave())],leave())
  }
  function sailLoft(){
    if(lit()){
      ask('Kei makes our sails. I saw the light sweep the bay and heard all three bells. Whoever rang them gave Kei a way through that mist.',
        ['I rang them',()=>ask('You did? Oh, thank you. I’ve been out on that water when all you can see is the end of your own oar.',leave())],leave())
      return
    }
    ask('Kei makes our sails. When the mist comes down, even Kei can miss the turn for home. See that bank of white over the bay?',
      ['How can I help?',bells],leave(),['I’ll keep a lookout'])
    worry=.94
  }
  function kei():Reply{
    return [lit()?'Who was the light for?':'Is anyone still out there?',sailLoft]
  }
  function families(){
    s.history=true
    ask('Haven’s our village. Gran could name every family by the flowers in their windows. I wish I could ask her what to do when a stranger comes ashore.',
      ['Has it happened before?',()=>ask('Nobody here remembers it. Isao keeps the watch books. Maybe there’s something in the oldest one.',
        kei(),leave(),['I need a moment'])],
      kei(),leave())
  }
  function jacket():Reply{
    return [s.personal?'About Gran’s drawings…':'You know this jacket?',more]
  }
  function more(){
    const again=s.personal
    s.personal=true
    ask(again?'My gran used to draw those jackets on scraps of sailcloth. I’d ask for a little boat under each one. She always drew the two blue stitches first.':
      'My gran used to draw those jackets for me. I thought she’d made up that colour. Wait. Even the two blue stitches by the buckle are there.',
      ['Who lives here?',families],kei(),reunion()?familyName():leave())
    worry=.54
  }
  function familyName():Reply{
    return [s.shared?'More about Yui':'I found a name',familyBook]
  }
  function familyBook(){
    if(!reunion())return
    const again=s.shared
    s.shared=true
    ask(again?'Yui. I keep saying it to myself. Will you tell me a little more about her?':
      'Yui. Your best friend left that red handprint? I used to fit my fingers inside hers and wish I knew her name. What was she like?',
      ['She fixed everything',()=>ask(s.personal?
        'Even that buckle of yours. Gran copied the drawing from the first page of our family book. I want to put a picture of us on the last.':
        'Then I know where Gran got it. She stitched our family book back together so many times it barely shuts. There’s still room for a picture of us.',
        ['Let’s take one together'])],
      ['She hated being in photos',()=>ask('Oh, that runs in the family. All right. One picture. You and me, and Momo if she’ll hold still.',
        ['I’ll stand beside you'])],
      ['I miss her',()=>ask('Sit with me a minute. You can tell me about your best friend, and I’ll tell you what became of her family.',
        ['I’d like that'])])
  }
  function shell(){
    ask('She grew every plank. When I was small, all she had was a little roof to keep the rain off. I made the quilt. Badly.',
      leave(),jacket(),['Stay here a while'])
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
      hint('Come inside and talk to Nao')
      return
    }
    s.rides++
    shift('crossing')
    steer()
    pilot.desired=halt
    hint('Nao is steering. You can walk around the cabin.',5)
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
    const choices:Reply[]=[['Ride to Haven',takeTrip],['Not yet']]
    if(talking)choices.push(reunion()?['Can we talk first?',()=>ask('Of course. Momo can wait. What’s on your mind?',familyName(),jacket(),leave())]:jacket())
    ask('Come up beside me. I’ll steer us to Haven. You’re free to look around the cabin while we go. Ready?',
      ...choices)
  }
  function underway(){
    if(s.phase==='arrive'){
      ask(berthed(pilot)?'There’s the bridge. Give her a moment to fold her legs, then you can try the pearl yourself.':
        'She’s feeling for a safe spot. Once she settles we can try again.', ['I’ll wait'])
    }else if(pilot.at.x<32){
      ask('Feel that under your feet? Bend your knees a little and let her do the work.',
        ['How do you steer?',()=>ask('A light touch on the pearl. She’ll let you guide her once I’ve brought us into Haven.', ['I’ll wait my turn'])],
        ['Did you make the quilt?',()=>ask('I did. See that crooked seam? I tried to sew it while she walked.', ['I can see why'])])
    }else if(pilot.at.x<51){
      ask('Here’s my favourite bend. As a girl I’d lean right up to the glass and pretend we were sailing.',
        ['Can we get out on the water?',()=>ask('Follow the market lane down to the wharf. Look for a boat with a very long neck.', ['A neck? I’ll look'])],
        ['I’ll look out the window'])
    }else{
      ask('Momo likes to turn around before she kneels. That way the first thing you see from the steps is the road home.',
        lit()?kei():[s.note?'What are the bells on your chart?':'Where should I go first?',()=>ask(
          s.note?'Over the bridge. Ring the bells the way I drew them. A wave, a wing and the sun.':
          'Over the bridge to the bells. Turn over the chart on the bench here if you’d like to see the order.', ['Thank you, Nao'])],
        ['I’ll watch her turn'])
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
  const hello=actions.find(a=>a.anchor.name==='Greet Momo')
  if(hello){
    const pat=hello.use
    hello.use=()=>{s.pet=true;pat()}
  }
  function landing(){
    if(reunion())return s.shared?'I still want to hear about Yui. I’ve got a whole book of names, and you knew her.':
      'You’ve got that look Gran used to get when she found something in the old pages. What did you find?'
    if(!atHaven(GUARD.x,GUARD.z))return 'Your hands are steadier than mine were. Tap the pearl again if you like. Momo knows the way back to the beach.'
    return lit()?'There, beyond the stone bridge. See the light from the terrace? I can breathe a little easier now.':
      'There, beyond the stone bridge. That’s Haven. The path at the foot of the back steps winds through the flowers. It’ll take you to the bells.'
  }
  function greeting(ready:boolean){
    if(s.met===1){
      // Ask just one question. A short yes can only answer the offer,
      // never double as a reply about whether the visitor is hurt.
      const ride=ready?' Would you like a ride into Haven?':' Are you all right?'
      if(lit())return 'I know every face in Haven. You’re new here. I’m Nao. There’s something about that life jacket…'+ride
      if(s.pet)return 'Momo, you found someone! Easy now. I’m Nao. I’ve never met anyone from outside Haven. That life jacket…'+ride
      if(s.margin)return 'You found my chart! I’m Nao. I thought I knew everyone in Haven. That life jacket looks familiar.'+ride
      return 'Oh, you’re soaked. Here, take my hand. I’m Nao. That’s Momo. I know every face in Haven. Only your jacket looks familiar.'+ride
    }
    if(!ready)return 'I’ll be here by the salve flowers. We can go together once Momo gets back.'
    if(s.delivered)return 'Momo’s ready when you are. Would you like another ride into Haven?'
    return 'Momo’s ready when you are. Would you like a ride into Haven?'
  }
  function converse(){
    if(s.phase==='helm'){offer(true);return}
    if(s.phase==='lead'||s.phase==='jump'||s.phase==='climb'){
      ask('Let me through and follow me up. The first step is a little high. Take a short run at it.', ['I’ll follow'])
      return
    }
    if(s.phase==='arrive'||s.phase==='crossing'){underway();return}
    const found=reunion()
    if(s.phase==='moored'){
      ask(landing(),
        ['Tell me about home',()=>ask('I got caught in the rain as a kid. I asked a little forest creature if I could sit under her roof. We’ve both grown a bit since then.', ['Thank you, Nao'])],
        found?familyName():jacket(),found?jacket():['See you outside'])
      return
    }
    const ready=gait.resting&&pilot.mode==='idle'
    if(ready){
      s.roost=gait.index
      lanes=undefined
      shift('meet')
    }
    s.met++
    ask(greeting(ready),ready?['Take me to Haven',invite]:['I’ll wait for Momo'],
      found?jacket():['That house is alive?',shell],found?familyName():jacket())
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
    hint('Follow the beach to Momo’s steps')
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
        hint('Step back to let Nao jump',.4)
      }
      if(approach(dt,p,1.581)){
        if(here<.89||Math.abs(u)<.66&&v>HOME.end-.95&&v<HOME.end+1.3){
          hint('Step back to let Nao jump',.4)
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
        hint('Step aside to let Nao through',.4)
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
      else hint('Make room for Nao',.36)
      const v=Math.max(-.953,HOME.end-.165-s.climb*1.19)
      const u=-.826*smooth(1.36,-.826,v)
      point(u,v,v<=HOME.deck?HOME.y:treadAt(v))
      const follow=HOME.angle+PI+.438*Math.sin(PI*smooth(1.44,-.5,v))-.684*smooth(-.328,-.953,v)
      nao.turn(follow,dt,3.5)
      if(v<=-.953){
        shift('helm')
        hint('Join Nao at the pearl',5.5)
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
        hint('Welcome to Haven. You can guide Momo at the pearl now.',4.42)
      }else{
        // A blocked route can kneel at an earlier safe spot. Let Nao
        // resume from there rather than counting it as a completed ride.
        shift('helm')
        hint('Talk to Nao to continue to Haven')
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
        hint('Momo is finding a place to rest')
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
    action.label=action.conversation?'Ride with Nao':helmLabel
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
    if(pilot.mode==='back')return 'Momo is finding safe footing'
    const [u,v]=home.local(observer.x,observer.z)
    const onBoard=cabinLevel(u,v)
    // A visitor on the sand needs the jump even if Nao boarded first.
    if((s.phase==='helm'||s.phase==='climb')&&!pilot.active&&!onBoard&&
       v>HOME.end&&v<HOME.end+2.25&&abs(u)<HOME.half-.12)return firstStep
    // Let people talk as soon as they have Nao in their sights. Keep
    // the escort cue and give her room to cross the landing first.
    if(focused&&(s.phase==='meet'||s.phase==='return'||s.phase==='helm'||s.phase==='crossing'||s.phase==='arrive'))return ''
    if(worldTime<hideNotice){
      if(onBoard&&notice==='Join Nao at the pearl'&&v<1.93)return ''
      if(!(onBoard&&notice===firstStep))return notice
    }
    if(!focused&&onBoard&&v<1.93&&!s.delivered&&['away','return','meet'].includes(s.phase))
      return 'Meet Nao by the rear steps before guiding Momo'
    if(s.phase==='lead'&&(!focused||s.elapsed<6))return 'Follow Nao to Momo’s rear steps'
    if(s.phase==='moored'&&s.elapsed>4.5&&s.elapsed<10&&atHaven(GUARD.x,GUARD.z)&&onBoard)return 'Take the rear steps and follow the path to the stone bridge'
    if(s.phase==='meet'&&s.met===0&&s.elapsed>.3&&s.elapsed<5.5){
      if(onBoard)return 'Someone is calling from the steps…'
      if(apart(nao,observer)<7)return 'Nao   ·   Are you all right?'
    }
    if(s.phase==='return'&&s.call>0&&s.elapsed<7&&apart(nao,observer)<6)return 'A voice on the path…'
    if(atWake&&!focused&&s.elapsed>=12&&s.elapsed<18)return firstLook
    return ''
  }
  return {tick,control,restore,record,home:disappear,previewRide,nao,prompt,
    get state(){return s.phase},get passenger(){return s.phase==='crossing'},get canDrive(){return canDrive()}}
}
