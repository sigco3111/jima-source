import {mobileLandscape} from './mobile-landscape.ts'
import {boarding} from './boarding.ts'
import {studioMasks} from './fresco.ts'
import * as T from 'three'
import {ardyTakes} from './ardy-takes.ts'
import {installArmTakes} from './arm-performance.ts'
import {windwood} from './windwood.ts'
import {turtleVoyage} from './turtle-voyage.ts'
import {mistPass} from './offshore.ts'
import {diveLens,diveTime} from './turtle-dive.ts'
import {plateLight} from './double-exposure.ts'
import {keyWater,keyTrail} from './tide-key.ts'
import {seaCarp} from './sea-carp.ts'
import {seaLanterns} from './sea-lanterns.ts'
import {pilotPods} from './pilot-pods.ts'
import {turtleWharf} from './turtle-wharf.ts'
import {crescentGrove} from './crescent-grove.ts'
import {northShore} from './north-shore.ts'
import {cradle} from './cradle.ts'
import {spine} from './spine.ts'
import {villageStream} from './village-stream.ts'
import {villageHeights} from './village-heights.ts'
import {wildlifeLog} from './sightings.ts'
import {photoPlace} from './photo-place.ts'
import {photoPrint} from './photo-print.ts'
import type {Recollection} from './memory-leaves.ts'
import {villageJournal} from './village-journal.ts'
import {havenTrail} from './haven-trail.ts'
import {returnCurrent,stormRise} from './return-current.ts'
import {photographerLook} from './turtle-photographer.ts'
import {homecoming} from './homecoming.ts'
import {villageHall} from './village-hall.ts'
import {haven} from './haven.ts'
import {carillon} from './carillon.ts'
import {nursery} from './nursery.ts'
import {makeConstellation} from './constellation.ts'
import {campaignCast} from './campaign-role.ts'
import {readLook} from './recipe.ts'
import {warmStage} from './warm-stage.ts'
import {passingWords} from './passing-words.ts'
import {havenNames,introductions,firstNeighbor} from './haven-cast.ts'
import {folkCommunity} from './folk-community.ts'
import {folkGallery} from './folk-gallery.ts'
import {folkFloor} from './folk-floor.ts'
import {makeVoices} from './voices.ts'
import {edgeVoice} from './edge-voice.ts'
import {restoreModel,voiceModel} from './edge-options.ts'
import {arrivalNews} from './arrival-news.ts'
import {villageConversation} from './village-conversation.ts'
import {voyage} from './voyage.ts'
import {travelFov,windowLean,windowSeat} from './passenger-view.ts'
import {islanders} from './islanders.ts'
import {doors} from './thresholds.ts'
import {porches} from './porches.ts'
import {houseWalls} from './house-walls.ts'
import {FramePacer} from './frame-watch.ts'
import {islandTrail,visits,type IslandTrail} from './trail.ts'
import {CINDERBACK} from './cinderback.ts'
import {lumaSight} from './luma-plan.ts'
import {fieldGuide} from './field-guide.ts'
import {performanceClock} from './exposure.ts'
import {leafWalk} from './leaf-stair-path.ts'
import {springEye} from './hall-stairs.ts'
import {galleryEye} from './arbor-path.ts'
import {dwellings} from './dwellings.ts'
import {homeStage} from './home-stage.ts'
import {Menu} from './menu.ts'
import {Journal,type Page} from './journal.ts'
import {berth,returnTo} from './berth.ts'
import {skyRay} from './skyray.ts'
import {daylight,wish,hour,skyPhase} from './atmosphere.ts'
import {senseMotion} from './dynamics.ts'
import {Gait} from './gait.ts'
import {Lens} from './lens.ts'
import {crossingPrint,type Screen} from './crossing-print.ts'
import {landfallGate} from './landfall.ts'
import {loadArt,time,viewer,syncPaint,glaze} from './paint.ts'
import {clipLandscape} from './sightlines.ts'
import {Soundscape} from './sound.ts'
import {Input} from './input.ts'
import {V} from './shape.ts'
import {clamp,mix,smooth} from './math.ts'
import {useHavenCoast,EXPANSE,START,POOL,HOME,GUARD,coast,ground,path,home,meadow} from './map.ts'
import {Footing,Boundaries,cabinLevel,floor,stairAt} from './walk.ts'
import {createCabin} from './cabin.ts'
import {createBubbles} from './bubbles.ts'
import {createGuardian} from './guardian.ts'
import {seedStrand} from './strand.ts'
import {arbor} from './arbor.ts'
import {terrace} from './terrace.ts'
import {makeReedlings} from './reedlings.ts'
import {courier} from './courier.ts'
import {makeHarbor} from './harbor.ts'
import {makeMarket} from './market.ts'
import {orchards} from './orchards.ts'
import {settlement} from './settlement.ts'
import {growForest} from './grove.ts'
import {growMeadow} from './meadow.ts'
import {createLand,scatter} from './land.ts'
import {addSky} from './sky.ts'
import {addSea,disturb,clearTide,returnWake} from './sea.ts'
import {createIslets} from './islets.ts'
import {createDrifters} from './drifters.ts'
import {createShoals} from './shoals.ts'
import {createMoths} from './moths.ts'
import {createBells} from './bells.ts'
import {createSprigs} from './sprigs.ts'
import type {Action,World,Update} from './world.ts'

declare const __PUBLIC__:boolean
declare const __CAST_WORKER__:string

declare global {
  interface Window {
    jimaBoot?: {
      step(done:number,total:number,status:string):Promise<void>
      title?():void|((shore?:boolean)=>void)
      ready():void
      fail(reason?:unknown):void
    }
  }
}

let abortAssembly:(()=>void)|undefined
async function island(){
  const profile:Record<string,number>={}
  let started=performance.now()
  function mark(key:string){const now=performance.now();profile[key]=Math.round(now-started);started=now}
  const phone=mobileLandscape()
  const canvas=document.querySelector('canvas')!
  const scene=new T.Scene()
  const root=new T.Group()
  scene.add(root)
  const camera=new T.PerspectiveCamera(49,1,.036,450)
  const lens=new Lens(canvas,scene,camera)
  const gl=lens.gl
  const uploads=warmStage(gl,scene,camera,lens.frame)
  const sound=new Soundscape()
  const query=new URLSearchParams()
  const gathering=query.has('cast')
  const firstHome=Number(query.get('home'))
  const arrive=Object.keys(visits).find(key=>query.has(key))
  const survey=arrive!==undefined&&['trail','luma','tea','market','kiln','archive','orchard','salt','marsh','crownleaf'].includes(arrive)
  if(!survey)useHavenCoast()
  let surveyTrail:IslandTrail|undefined
  const walkHaven=!!arrive||query.has('haven')||query.has('home')
  const visiting=false
  const riding=query.has('ride')&&!gathering&&!walkHaven&&!visiting
  const preview=gathering||walkHaven||riding
  const shoreCast=gathering||visiting
  // A new-voyage preview starts from Play even when a save already
  // exists. The real voyage and character stay on the device untouched.
  const book=new Journal(preview||query.has('crossing'))
  // Walking studies use a read-only snapshot of the chosen traveller.
  // Settings, saves and later wardrobe trials remain in the temporary book.
  if(walkHaven&&!survey){
    const saved=new Journal().character()
    if(saved)book.dress(saved)
  }
  const savedLook=book.character()
  let visitor=savedLook?readLook(savedLook):{...photographerLook}
  const settings=book.getSettings(matchMedia('(prefers-reduced-motion: reduce)').matches)
  const voice=edgeVoice({
    output:()=>sound.voiceOutput(),quiet:()=>sound.quiet||settings.volume<=0||settings.voiceLevel<=0,
    volume:()=>settings.volume*settings.voiceLevel,onPlayback:active=>sound.speaking(active),
    enabled:book.getVoices(),onChange:enabled=>{
      book.useVoices(enabled)
      if(enabled)voiceModel.enable()
    }
  })
  const drawing=performanceClock()
  let reduce=settings.reduced
  let screen:Screen|undefined
  let cc=false
  const title=true
  const early=!__DEV__&&(typeof __PAGES__!=='undefined'&&__PAGES__||typeof __PUBLIC__!=='undefined'&&!__PUBLIC__)&&title&&!!window.jimaBoot?.title
  const preparation=typeof __CAST_WORKER__!=='undefined'&&__CAST_WORKER__&&early?boarding():undefined
  const shore=early?landfallGate():undefined
  let entering=false
  let proceed:((resume:()=>void,skip:boolean)=>void)|undefined
  let film=false
  let frame=0,held=false,waking=0,skip=false,first=false
  let wake=0,saveTime=0,easeIn=0,manual=false
  let entrance=0,cut:(()=>void)|undefined
  let replay:Page|undefined
  let storm:ReturnType<typeof returnCurrent>|undefined
  let rescue:ReturnType<typeof homecoming>|undefined
  let shorePage:Page|undefined
  const controls=new Input(canvas,()=>sound.unlock())
  controls.suspend(title)
  const apply=(cameraOnly=false)=>{
    lens.optics=settings
    if(cameraOnly)return
    controls.sensitivity=settings.sensitivity
    if(settings.reduced!==reduce){
      reduce=settings.reduced
    }
    if(lens.quality!==settings.quality)lens.resize(settings.quality)
    sound.volume(settings.volume)
    sound.music(settings.music)
    sound.voiceLevel(settings.voiceLevel)
  }
  apply()
  mark("renderer")
  await window.jimaBoot?.step(1,early?6:8,'Mixing the colours')
  const art=await loadArt()
  mark("source")
  await window.jimaBoot?.step(2,early?6:8,'Raising the island')
  const bounds=new Boundaries()
  const gait=new Gait()
  const centre=V(),pilot=gait.pilot
  pilot.occupied=(x,z,r)=>x>114||Math.abs(z)>56||!bounds.districtClear(x,z,r)||bounds.rock(x,z,r)||bounds.outside.some(d=>Math.hypot(d.x-x,d.z-z)<d.r+r)
  let driving=0,passenger=0,lookX=0,lookY=0
  const actions:Action[]=[]
  const w:World={root,camera,renderHeight:()=>canvas.height,ground,path,reduced:()=>reduce,clear:bounds.clear,rock:bounds.rock,addAction:a=>actions.push(a),sound:(cue,p)=>sound.play(cue,p)}
  const ticks:Update[]=[]
  const eye=camera.position
  let observingSea=false
  function tickWorld(dt:number){
    observingSea=dt>0
    const pose=drawing(time.value,dt,reduce)
    for(const tick of ticks)tick(time.value,dt,eye,pose.time,pose.dt)
  }
  const velocity=V(),feet=new Footing()
  let yaw=0, pitch=0,travel=0,zoom=0,bob=0
  function eyeReset(){
    settings.autofocus=true
    settings.focusDistance=0
    zoom=0
    lens.focus.clear()
  }
  // Keep the comparison camera close to the centre of the four figures.
  // An eye-level wide lens made the outer two shoulders appear inflated.
  // The bells frame the cast from behind. Widen the lens on portrait
  // screens so the camera stays in the lane in front of the beacon.
  const castDistance=3.36,castHalfWidth=2.09
  const castLens=(aspect:number)=>clamp(Math.max(40+26*Math.max(0,1.53-aspect),
    Math.atan2(castHalfWidth,aspect*castDistance)*360/Math.PI),40,116)
  const eyeLevel=gathering?1.29:1.485
  const spawn=(cove=false)=>{
    driving=passenger=lookX=lookY=0
    eyeReset()
    let {x,z}=cove?POOL:START
    yaw=cove?-.066:0
    pitch=cove?-.106:0
    if(gathering){
      const aspect=Math.max(.1,innerWidth/Math.max(1,innerHeight))
      const fov=castLens(aspect)
      const d=clamp(castHalfWidth/(aspect*Math.tan(fov*Math.PI/360)),3.29,castDistance)
      yaw=3.06;pitch=-Math.atan2(eyeLevel-.92,d)
      x=85.19+d*Math.sin(yaw);z=.64+d*Math.cos(yaw)
      cove=false
    }
    if(!gathering&&walkHaven){
      if(arrive){
        const v=visits[arrive]
        x=v[0];z=v[1];yaw=v[2];pitch=v[3]
        if(arrive==='talk'){
          // Keep Isao within speaking distance with room for his hands
          // on portrait screens when he takes a step towards us.
          const back=innerWidth<innerHeight?.61:.31
          x+=Math.sin(yaw)*back;z+=Math.cos(yaw)*back
          yaw+=.035;pitch=-.209
        }
        if(arrive==='moth'&&innerWidth<innerHeight){
          x=88.65;z=-39.5;yaw=0;pitch=.082
        }
        if(arrive==='wolf'&&innerWidth<innerHeight*.634){
          x=95.24;z=-49.13;yaw=.729;pitch=-.066
        }
      }else if(visiting&&query.has('street')&&!query.has('home')){
        // Start outside the greeting radius so visitors can watch the
        // morning exchange before stepping up to either resident.
        if(innerWidth/Math.max(1,innerHeight)<1.16){
          x=81.4;z=-.88;yaw=-1.495;pitch=-.117
        }else{
          x=84.30;z=.95;yaw=-1.072;pitch=-.134
        }
      }else if(visiting||query.has('home')){
        const pad=doors[firstHome]??doors[0]
        const [px,pz]=pad.global(0,6.62)
        x=px;z=pz;yaw=pad.yaw;pitch=-.083
      }else{
        x=EXPANSE+17.1;z=2.14;yaw=-Math.PI/2;pitch=.085
      }
      cove=false
    }
    if(riding){
      [x,z]=home.global(windowSeat.x,windowSeat.z)
      yaw=HOME.angle;pitch=windowSeat.pitch;cove=false
    }
    eye.set(x,floor(x,z)+eyeLevel,z)
    feet.reset(x,z)
    first=cove
    wake=cove?44:0
    clearTide()
    travel=0;zoom=0;bob=0;velocity.set(0,0,0)
  }
  let rooms:ReturnType<typeof dwellings>
  let turtle:ReturnType<typeof turtleVoyage>|undefined
  const view=(minimumFov=0)=>{
    if(turtle?.active)minimumFov=Math.max(minimumFov,61)
    const aspect=Math.max(.1,innerWidth/Math.max(1,innerHeight))
    const base=Math.max(minimumFov,gathering?castLens(aspect):clamp(49+17*Math.max(0,1.53-aspect),49,75))
    const normal=travelFov(base,aspect,zoom,driving,passenger)
    const fov=turtle?.dive?diveLens(normal,turtle.dive,aspect,reduce):normal
    // Village trim is millimetres proud. Keep useful depth precision
    // across the square. The original beach / film retain their lens.
    const near=turtle?.active ? .14 : !gathering&&eye.x>25 ? .099 : .036
    if(camera.fov!==fov||camera.aspect!==aspect||camera.near!==near){
      camera.near=near
      camera.fov=fov;camera.aspect=aspect
      camera.updateProjectionMatrix()
    }
    const rising=reduce?0:smooth(.17,2.48,waking)
    camera.rotation.set(pitch-.442*rising,yaw+.071*rising,.034*rising,'YXZ')
    camera.updateMatrixWorld()
    viewer.value.copy(eye)
  }
  spawn(query.has('cove'));view()
  addSky(root,art)
  const seaMist=mistPass(root)
  const drifters=createDrifters(w)
  // Compile behind the cloud bank while terrain is built on the CPU.
  if(!__DEV__){
    const arrivalPitch=pitch
    pitch=.363
    view()
    drifters(0,0,eye)
    lens.warm(scene,camera)
    pitch=arrivalPitch
    view()
    await new Promise<void>(resolve=>setTimeout(resolve,1))
  }
  const prepared=new Set<T.Material>()
  function queueScenery(){
    if(!early)return
    glaze(root,art,prepared)
    gl.setRenderTarget(lens.frame)
    try{gl.compile(scene,camera)}finally{gl.setRenderTarget(null)}
  }
  const heights=createLand(w,!survey)
  queueScenery()
  mark("terrain")
  const reef=seedStrand(w,bounds,heights)
  mark("reef")
  await window.jimaBoot?.step(3,early?6:8,'Waking the shell keeper')
  const guardianTick=createGuardian(w,bounds,gait,()=>bubbles.greet())
  const bubbles=createBubbles(w,gait)
  const introductionsBook=introductions()
  const news=arrivalNews()
  const wildlife=wildlifeLog()
  const voices=makeVoices(canvas,camera,()=>reduce,open=>{
    if(open)controls.suspend(true)
    else resumeInput()
    velocity.set(0,0,0)
  },voice,()=>sound.toggle(),name=>{
    introductionsBook.meet(name)
    if(name==='Nao')news.found()
  })
  if(voice)ticks.push(()=>voice.tick())
  // The title coast draws the cabin before Nao and her voyage exist.
  let onPassage=()=>false
  // The pearl is also active when Nao steers. Passengers can consult
  // the book without dismounting or taking the controls from her.
  const bookAvailable=()=>!shoreCast&&(!pilot.active||onPassage())
  ticks.push(guardianTick,bubbles,createCabin(w,bounds,gait,()=>onPassage()))
  queueScenery()
  mark("guardian")
  await window.jimaBoot?.step(4,early?6:8,'Growing the forest')
  if(!survey&&!shoreCast)bounds.enableFolk()
  ticks.push(growForest(w,bounds,art,lens.small))
  mark("trees")
  ticks.push(windwood(w,bounds,art,lens.small),spine(w,bounds,lens.small))
  if(!survey)ticks.push(crescentGrove(w,bounds,art,lens.small),northShore(w,bounds,art,lens.small,heights))
  const reflect=addSea(scene,heights,lens.small,lens.hdr)
  mark('windwood')
  const village=haven(w,bounds)
  const local=village.local,town=village.bounds
  const buildings=makeHarbor(local,town),crown=arbor(local,town),falls=terrace(local,town)
  const creek=villageStream(local,town,()=>reduce),hall=villageHall(local,town,()=>reduce)
  const hillside=villageHeights(local,town,()=>reduce,art.crown)
  const stalls=makeMarket(local,town,()=>reduce),groves=orchards(local,town,()=>reduce)
  const commons=settlement(local,town,()=>reduce)
  const constellation=makeConstellation(w,()=>reduce)
  const farm=makeReedlings(local,town)
  const lastLight=arrive==='lastlight'||arrive==='storm'
  let count=arrive==='keepsake'||lastLight?3:0
  const bells=carillon(local,town,(id,origin)=>{
    sound.strike(id,origin)
    if(count<3){
      count=id===[2,0,1][count]?count+1:id===2?1:0
      if(count===3){
        wish(1)
        constellation.release(origin)
      }
    }
    return count
  })
  if(count)bells.show(count)
  const cart=courier(local,town)
  const flying=V(),entrySound=V()
  let inAir=-1
  ticks.push(village.commit(buildings,crown,falls,creek,hall,hillside,farm.tick,bells.tick,cart,stalls,groves.tick,commons.tick),constellation.tick)
  ticks.push((_t,dt)=>{
    const age=constellation.elapsed
    if(dt&&constellation.lookAt(flying)){
      sound.soar(flying,age)
      if(inAir>=0&&inAir<constellation.touchdown&&age>=constellation.touchdown
        &&age-inAir<.2&&age-inAir<=dt+1e-6){
        disturb(flying.x,flying.z,1.17)
        // The flight already carries the airy rush. Give the impact a
        // longer reach than a foot splash, on the same bearing from the bells.
        sound.play('splash',entrySound.lerpVectors(eye,flying,.33))
      }
    }
    inAir=age
  })
  queueScenery()
  mark("haven")
  scatter(w,!survey)
  mark("sands")
  await window.jimaBoot?.step(5,early?6:8,early?'Painting the shore':'Gathering the islanders')
  const grass:T.Object3D[]=[...growMeadow(w,lens.small),reef]
  mark("meadow")
  ticks.push(createIslets(w,survey,survey?undefined:bounds.reefs))
  ticks.push(drifters)
  ticks.push(skyRay(w,V(-47,0,-17),V(-8,0,-19),3.55,(p,age)=>{
    if(constellation.elapsed<0||constellation.elapsed>=14)sound.soar(p,age)
  }))
  const patches:[number,number][]=[[-1.96,11],[3.45,11],[8.4,9.4],[14.7,-8],[-9.17,16.1],[-1.83,18.7]]
  ticks.push(createShoals({...w,rock:bounds.swimBlock}),createSprigs(w),createBells(w,patches),createMoths(w,!survey&&!shoreCast?[...patches,[39.72,-50.14],[56.93,-48.27]]:patches))
  ticks.push(nursery(w,bounds),cradle(w,bounds,()=>reduce))
  const pacer=new FramePacer()
  let lastShadow=-10,padStart=false,padReturn=-1,padFlip=false,padCredits=false,padScroll=0,scheduled=false
  // If the tab was hidden during arrival, a previous title frame can
  // still be queued when the finished island asks for its first draw.
  function requestTick(){
    if(scheduled||entering)return
    scheduled=true
    requestAnimationFrame(loop)
  }
  const menu:Menu=new Menu(canvas,camera,book,settings,{
    voice,
    apply,begin:()=>begin(false),load:s=>fade(()=>onArrival(()=>restore(s))),
    save:i=>save(i),play:()=>resume(),returnTitle,
    openBag:survey?()=>surveyTrail?.open():undefined,openBook:()=>field.open(),
    gesture:use=>{sound.unlock();if(menu.isTitle&&!cut)sound.title(true);if(use)sound.play('chime',eye)},
  })
  let playing=!title,prev=0
  const persist=title
  let printOpen=false,padCamera=false
  const touches=new Map<number,{x:number,y:number}>()
  let chord=0
  function takePhoto(){
    if(proceed||!playing||entering||film||waking>0||easeIn>0||cut||menu.active||survey||shoreCast||
        voices.active||reading()||rescue||storm?.leaving||turtle?.dive||document.hidden)return
    // A single zero-time exposure retains the player's exact lens, even
    // if they were holding Q. Let WebGL release the buffer as usual.
    const spot=turtle?.active?turtle.helm.at:rooms.current?doors[rooms.id]:eye
    const place=photoPlace(spot.x,spot.z,!!turtle?.active)
    touches.clear()
    chord=0
    draw(0,false,true)
    const resumePhoto=()=>{
      printOpen=false
      prev=0
      hold(false)
      sound.holdDawn(false)
      requestTick()
    }
    try{
      hold(true)
      printOpen=true
      photoPrint(canvas,place,skyPhase.value>.5,resumePhoto)
      sound.holdDawn(true)
    }catch{
      resumePhoto()
      field.tell('The camera couldn’t keep that picture. Try again.')
    }
  }
  function listen(){
    if(lens.small)lens.resize()
    phone.listen(blocked=>{
      prev=chord=0
      velocity.set(0,0,0)
      touches.clear()
      controls.suspend(controls.suspended)
      sound.portrait(blocked)
      if(film){
        screen?.pause(blocked||held||document.hidden)
        if(blocked)sound.film(frame,!!screen,true)
      }
      if(!blocked)requestTick()
    })
    window.addEventListener('keydown',e=>{
      if(entering||e.repeat||e.ctrlKey||e.metaKey||e.altKey||e.defaultPrevented||cut)return
      if(storm?.leaving){
        if(e.code==='KeyM')sound.toggle()
        if(e.code==='KeyF')rescue?.flip()
        if(e.code==='KeyC')rescue?.credits()
        if(e.code==='Escape')rescue?.dismiss()
        if(e.code==='KeyE'||e.code==='Enter'||e.code==='Space'){
          e.preventDefault()
          rescue?.confirm()
        }
        return
      }
      if(menu.active&&menu.isTitle&&e.code==='KeyM'){sound.unlock();sound.toggle();return}
      if(menu.active||voices.active||reading())return
      if(film){
        if(e.code==='KeyK'||e.code==='Escape')skip=true
        if(e.code==='KeyC'){
          cc=!cc
          if(held)redrawOpening()
        }
        if(e.code==='KeyP'){
          holdOpening(!held)
        }
        return
      }
      if(e.code==='KeyC'&&!survey&&!shoreCast){e.preventDefault();takePhoto();return}
      if(playing&&bookAvailable()){
        if(e.code==='KeyI'&&surveyTrail){e.preventDefault();surveyTrail.open();return}
        if(e.code==='KeyB'){e.preventDefault();field.open();return}
      }
      if(e.code==='KeyJ')begin(true)
      if(e.code==='KeyP'||e.code==='Escape')pause()
    })
    // A deliberate two-thumb tap pauses without interfering with moving
    // and looking at once. A missed or dragged contact cancels the chord.
    canvas.addEventListener('pointerdown',e=>{
      if(entering||storm?.leaving||e.pointerType!=='touch'||menu.active||cut||film||voices.active||reading())return
      if(touches.size===0)chord=e.timeStamp
      touches.set(e.pointerId,{x:e.clientX,y:e.clientY})
      if(touches.size>2)chord=0
    })
    canvas.addEventListener('pointermove',e=>{
      const p=touches.get(e.pointerId)
      if(p&&Math.hypot(e.clientX-p.x,e.clientY-p.y)>7)chord=0
    })
    canvas.addEventListener('pointercancel',e=>{touches.delete(e.pointerId);chord=0})
    canvas.addEventListener('pointerup',e=>{
      if(!touches.has(e.pointerId))return
      if(chord&&touches.size===2&&e.timeStamp-chord<270){
        chord=0
        pause()
      }
      touches.delete(e.pointerId)
    })
    window.addEventListener('resize',()=>{
      lens.resize()
      if(entering)return
      if(film)redrawOpening()
      else if(menu.active&&menu.isTitle)landing(0)
      else view()
      if(manual)draw(0,true)
    })
    window.addEventListener('pagehide',()=>save())
    document.addEventListener('visibilitychange',()=>{
      prev=0;velocity.set(0,0,0)
      if(document.hidden){
        save()
        if(film){screen?.pause(true);sound.film(frame,!!screen,true)}
      }else if(film&&!held&&!phone.blocked)screen?.pause(false)
    })
  }
  function welcome(){
    if(title){
      menu.show();landing(0)
      sound.title(true)
    }
    draw(0,true)

    mark("first frame")
  }
  const reading=()=>!proceed&&(printOpen||field.isOpen||!!surveyTrail?.bag.isOpen)

  // Start with a playable title. The decoder keeps presenting the film
  // while the remaining actors, rooms and materials are prepared.
  // Restore opt-ins before the title can display or change them. The rest
  // of the island waits for Play, which can be much later.
  if(typeof __PAGES__!=='undefined'&&__PAGES__)restoreModel(book.getVoices())
  if(shore){
    glaze(root,art,prepared)
    clipLandscape(root)
    gl.setRenderTarget(lens.frame)
    try{await gl.compileAsync(scene,camera)}finally{gl.setRenderTarget(null)}
    listen()
    let cover:((shore?:boolean)=>void)|undefined
    proceed=(next,skipped)=>{
      entering=true
      controls.suspend(true)
      menu.locked=true
      // The native film holds its white last frame until the first
      // beach draw. Only an early skip or a load needs the cover.
      shore.enter(next,()=>{if(skipped||!screen?.native)cover?.(skipped)})
    }
    welcome()
    cover=window.jimaBoot?.title?.()||undefined
    requestTick()
    abortAssembly=()=>{
      entering=true
      film=false
      screen?.dispose()
      screen=undefined
      sound.film(null)
      preparation?.collect()
    }
    await shore.build
    await window.jimaBoot?.step(0,8,'Gathering the islanders')
  }
  const designs=campaignCast()
  const cadence:string|null=null
  // A shared blank, private geometry and expression keys per sitter.
  const masks=studioMasks()
  const company={...w,portraitMask:masks.make,fitting:preparation?.collect()}
  function reunion():boolean{return 'reunion' in trail&&trail.reunion===true}
  const journey=voyage(company,bounds,gait,voices,actions,shoreCast?()=>crew.talk(0):undefined,designs[0],reunion,()=>count===3)
  onPassage=()=>journey.passenger||journey.state==='arrive'||pilot.mode==='back'
  if(early)await window.jimaBoot?.step(1,8,'Calling the neighbours')
  const roadside=[...bounds.rocks,...bounds.outside]
  function resumeInput(){
    // A pause menu can open the journal, and the journal can open a photo.
    // Settle those synchronous transitions before requesting capture, while
    // this keyboard or pointer gesture can still grant it.
    controls.suspend(false)
    queueMicrotask(()=>{
      if(playing&&!entering&&!film&&!cut&&!menu.active&&!reading()&&!voices.active&&!storm?.leaving)
        controls.restorePointer()
    })
  }
  function hold(open:boolean){
    if(open)controls.suspend(true)
    else if(!reading())resumeInput()
    velocity.set(0,0,0)
    if(open)sound.hushDistrict()
  }
  const field=survey?fieldGuide({openBag:()=>surveyTrail?.open(),hold}):villageJournal({
    hold,met:introductionsBook.met,wildlife,takePhoto:shoreCast?undefined:takePhoto,
    recall:shoreCast?undefined:():Recollection=>{
      // Read on opening the page, never on each frame. The archived
      // expedition has its own book and cannot enter this callback.
      if(!('moon' in trail))throw Error('Expected the Haven journal')
      return {voyage:journey.record(),chimed:count===3,tide:tide.record(),installed:trail.story.installed,
        sail:trail.story.revealed,reunion:trail.reunion,exposure:trail.moon.record().exposure,storm:!!storm?.active}
    }
  })
  houseWalls(bounds)
  // The strike and the ray touching the bay are different story beats.
  // A completed shrine without a flight epoch is an already-landed
  // preview or an older save. A real third strike always starts a flight.
  const keiBack=()=>visiting||count===3&&(constellation.elapsed<0||constellation.elapsed>=constellation.touchdown)
  const crew=islanders(company,bounds,voices,journey.nao,
    keiBack,gathering,()=>reduce,designs,
    cadence==='ones'||cadence==='twos'?cadence:'smooth',()=>{if(!farm.ripe())farm.water()},visiting,
    arrive==='signal'&&query.has('repeat'),id=>introductionsBook.met().includes(id),
    ()=>({chimed:count===3,sail:'story' in trail&&trail.story.revealed,reunion:reunion(),chart:journey.record().note}),news.arrival)
  if(riding)journey.previewRide()
  masks.dispose()
  if(early)await window.jimaBoot?.step(2,8,'Opening the road to Haven')
  if(!shoreCast)ticks.push(journey.tick)
  ticks.push(crew.tick)
  // Fit the distant Luma shifts during driver compilation. Their paths
  // and action anchors exist now. All outfits load before the first tick.
  const workers:(()=>void)[]=[]
  const fittings:Promise<T.Object3D>[]=[]
  const tide=keyTrail(field.tell,()=>count===3)
  if(arrive==='shoal'){daylight(0,1);tide.discover()}
  if(!survey&&!shoreCast){
    storm=returnCurrent(w,scene,()=>reduce,lens.small,field.tell,
      ()=>playing&&feet.onGround&&!pilot.active&&!turtle?.active&&!rooms?.current&&!voices.active&&!cut,
      ()=>{
        // Capture the last grounded pose before we move the camera off
        // the island. Session previews keep this page entirely in memory.
        shorePage=snapshot()
        save(0,shorePage)
        controls.suspend(true)
        velocity.set(0,0,0)
        clearAction()
        field.visible(false)
        sound.leaveIsland()
        sound.hushDistrict()
      })
    const atSea=root.children.length
    turtle=turtleVoyage(w,bounds,art,()=>visitor,()=>reduce,()=>feet.onGround&&!pilot.active&&!rooms?.current&&!voices.active,tide)
    // Observe in the main view before the reflection pass changes camera.
    // The water simulation also runs while reading or on the title screen.
    w.spot=(id,p)=>{
      if(observingSea&&playing&&turtle?.active&&!turtle.dive&&!menu.active&&!reading()&&!cut&&!film&&!voices.active)
        wildlife.offshore(id,p,camera,skyPhase.value>.5)
    }
    const skipper=()=>turtle?.active?turtle.helm:undefined
    const boatAt=()=>skipper()?.at
    ticks.push(turtle.tick,pilotPods(w,bounds.swimBlock,lens.small,()=>reduce,skipper),
      seaCarp(w,bounds.swimBlock,lens.small,()=>reduce,boatAt),
      seaLanterns(w,bounds.swimBlock,lens.small,()=>reduce,keyWater,boatAt))
    seaMist.keepFrom(atSea)
  }else ticks.push(turtleWharf(w,bounds,()=>reduce))
  if(early)await window.jimaBoot?.step(3,8,'Following the tide')
  const trail=survey?(surveyTrail=islandTrail({
    wardrobe:job=>workers.push(job),
    warm:group=>fittings.push(gl.compileAsync(group,camera,scene)),
    w,bounds,art,small:lens.small,voices,cast:crew.cast,calm:()=>reduce,
    tell:field.tell,hold,active:()=>!pilot.active&&!rooms?.current,ticks
  })):havenTrail({
    read:voices.show,
    w,bounds,art,small:lens.small,calm:()=>reduce,tell:field.tell,hold,
    active:()=>!pilot.active&&!turtle?.active&&!rooms?.current&&!reading()&&!voices.active,ticks,tide,chimed:()=>count===3,
    introduced:()=>{const v=journey.record();return !!(v.met||v.note||v.margin)},
    current:storm,checkpoint:()=>save()
  })
  if(arrive==='wolf'&&'moon' in trail)trail.moon.restore({exposure:{day:true}})
  if(lastLight&&storm){
    const open=arrive==='storm'
    trail.restore({keepsake:{leaves:[0,0],installed:true},moon:{exposure:{day:true,night:true}},
      glass:open?{raised:true,slot:0}:undefined,storm:open?stormRise:undefined})
  }
  if(surveyTrail){
    grass.push(surveyTrail.grass)
    const bag=surveyTrail.bag
    sound.hearth(CINDERBACK,()=>bag.firing!==null&&!bag.ready)
  }
  // The local audition service is optional. Shared builds have no live
  // text route. Authored choices and puzzle logic still work on their own.
  const inHaven=!survey&&!shoreCast
  if(early)await window.jimaBoot?.step(4,8,'Crossing the North Bank')
  const bank=inHaven?folkGallery(w,bounds):undefined
  const neighbors=inHaven?folkCommunity({w,bounds,art,small:lens.small,voices,prepared,
    introduced:resident=>introductionsBook.met().includes(resident),
    arrival:news.arrival,tellArrival:news.tell,
    visitorPreview:arrive==='kinu'?0:undefined,
    active:()=>!pilot.active&&!turtle?.active&&!cut&&!rooms?.current&&feet.onGround,
    warm:uploads.actor
  }):undefined
  if(neighbors&&bank){
    crew.shareStreets(neighbors.states)
    ticks.push((t,dt,eye)=>neighbors.tick(t,dt,eye,skyPhase.value,
      dt===0||!!film||!!cut||menu.active||!!storm?.leaving),bank)
  }
  const passers=neighbors?[...crew.walkers,...neighbors.states]:crew.walkers
  if(inHaven)ticks.push((_,dt)=>{
    if(playing&&!film&&!cut&&!menu.active&&!voices.active&&!storm?.leaving&&!document.hidden)news.tick(dt,passers,bounds)
  })
  let call:AbortController|undefined
  const courtesy=passingWords(passers,(id,line)=>{
    if(!('remark' in field)||voice?.busy||!field.remark(havenNames[id],line))return
    const actor=id<firstNeighbor?crew.cast[id]:neighbors?.cast[id-firstNeighbor]
    actor?.speakFor(Math.min(2,.22+line.length/20))
    if(!voice||voice.muted||!voice.enabled)return
    call=new AbortController()
    void voice.say(havenNames[id],line,call.signal).catch(()=>{})
  })
  const dialogue=!survey?
    villageConversation({news,cast:neighbors?[...crew.cast,...neighbors.cast]:crew.cast,calm:()=>reduce,voice,
      busyAtHelm:()=>journey.state!=='meet'&&journey.state!=='moored',
      facts:id=>{
        const {current:phase,next}=hour()
        const member=crew.cast[id]
        const activity=member?member.intentContext.resting?'rest':member.pace>.16?'walk':
          member.intentContext.activity==='inspect'?'inspect':member.intentContext.watching?'watch':'chat'
          :neighbors?.activity(id-firstNeighbor)
        const voyage=journey.record()
        const haven='moon' in trail?trail:undefined
        const plate=haven?.moon.record().exposure
        const place=rooms.current?doors[rooms.id]:eye
        return {activity,chimed:count===3,voyage:id===0?voyage.phase:undefined,
          place:onPassage()||!rooms.current&&cabinLevel(...home.local(eye.x,eye.z))?'Momo':photoPlace(place.x,place.z,!!turtle?.active),
          plate:plate&&plate.day!==plate.night?plate.day?'day':'night':undefined,
          light:plateLight(phase)===plateLight(next)?plateLight(phase):'between',
          keiBack:keiBack(),chart:voyage.note,tide:tide.record(),
          solved:!!haven?.story.revealed,installed:!!haven?.story.installed,moon:!!haven?.moon.solved,
          reunion:reunion(),shared:voyage.shared,heardName:crew.heardName(id),storm:!!storm?.active,
          period:phase>.8?'night':phase>.48?'evening':phase>.15?'afternoon':'morning'}
      }}):undefined
  if(dialogue){
    voices.conversation(dialogue)
    ticks.push(dialogue.tick)
  }
  const journalGoal=()=>('moon' in trail&&(arrive==='wolf'||arrive==='exposure')&&!trail.moon.solved&&!tide.destination()&&!trail.story.solved)?
    trail.moon.destination():trail.destination()
  field.observe(()=>({x:eye.x,z:eye.z,yaw,goal:journalGoal(),bear:trail.bear,momo:GUARD,
    turtle:turtle?.active?{...turtle.helm.at,angle:turtle.helm.angle,returning:turtle.helm.stage==='return'}:undefined}))
  mark(survey?'city':'village')
  const gates=porches(w,crew,()=>!pilot.active&&!voices.active&&!cut&&feet.onGround)
  const porch=V()
  function clearAction(){
    focused?.focus?.(false)
    focused=undefined
    wildlife.look(undefined,0,false,false)
  }
  mark("life")
  await window.jimaBoot?.step(early?5:6,8,'Lighting the bay')
  glaze(root,art,prepared)
  clipLandscape(root)
  mark("materials")
  // Furnish one house per task while the native decoder owns the
  // screen. No render target stays bound across a resize or pause.
  const furnished:ReturnType<typeof homeStage>[]=[]
  if(early)await window.jimaBoot?.step(6,8,'Lighting the houses')
  if(film&&screen?.native){
    for(let i=0;i<doors.length&&film;i++){
      furnished.push(homeStage(w,i,art))
      await window.jimaBoot?.step(6,8,'Lighting the houses')
    }
  }
  let compiled:Promise<unknown>
  gl.setRenderTarget(lens.frame)
  try{
    const island=uploads.compile(root,crew.cast)
    for(const sew of workers)sew()
    workers.length=0
    rooms=dwellings(w,art,crew,gates,()=>reduce,roadside,furnished)
    ticks.push(rooms.tick)
    mark("islandQueueAndRooms")
    // Include the invisible fixture materials in the same render target
    // and lighting context. Otherwise the first moving door has to wait.
    const homes=rooms.interiors.map(room=>gl.compileAsync(room,camera,scene))
    compiled=Promise.all([island,...homes,...fittings])
  }finally{gl.setRenderTarget(null)}
  await compiled
  fittings.length=0
  mark("precompile")
  if(inHaven)uploads.prime(root,crew.cast)
  await window.jimaBoot?.step(7,8,early?'Arriving on Jima':'Opening the journal')

  let focused:Action|undefined
  const to=V(),forward=V()
  function pick(use:boolean,dt=0,explicitUse=false) {
    camera.getWorldDirection(forward)
    let best=Infinity,choice:Action|undefined
    const [u,v]=home.local(eye.x,eye.z)
    for(const a of actions){
      if(a.enabled&&!a.enabled())continue
      a.anchor.getWorldPosition(to)
      const [ax,az]=home.local(to.x,to.z)
      if((Math.abs(ax)<2.55&&Math.abs(az)<2.15&&to.y>HOME.y)!==(Math.abs(u)<2.7&&Math.abs(v)<2.53&&eye.y>HOME.y)) continue
      const d=to.distanceTo(eye)
      if(d>a.reach||!rooms.canSee(eye,to,a)||(survey&&!lumaSight(eye,to)))continue
      const along=to.sub(eye).dot(forward)
      if(along<0)continue
      const miss=Math.sqrt(Math.max(0,d*d-along*along))
      const reach=a.radius+.36*d
      let score=miss/reach+.07*d
      if(miss<reach&&score<best){best=score;choice=a}
    }
    if(choice!==focused){
      focused?.focus?.(false);focused=choice;choice?.focus?.(true)
    }
    // Resolve focus first so a click on a person cannot hit the object behind them.
    if(focused?.conversation&&!explicitUse)use=false
    if(!survey&&!shoreCast&&dt>0&&waking<=0&&!cut)
      wildlife.look(focused?.species,dt,use,skyPhase.value>.5)
    if(use)focused?.use()
  }
  // Only the person steering gives up their walking controls. Nao's
  // crossing uses the same moving floor as an ordinary visitor on board.
  const steering=()=>pilot.active&&!journey.passenger&&journey.canDrive
  function stroll(dt:number) {
    const [u,v]=home.local(eye.x,eye.z)
    const height=HOME.y,heading=HOME.angle
    gait.tick(dt,eye.x,eye.z)
    if(!gait.moved)return
    gait.solveLegs()
    const [x,z]=home.global(u,v)
    if(cabinLevel(u,v)){
      const turn=HOME.angle-heading
      const c=Math.cos(turn),s=Math.sin(turn)
      const rise=HOME.y-height
      feet.y+=rise
      eye.set(x,eye.y+rise,z)
      yaw+=turn
      velocity.set(c*velocity.x+s*velocity.z,0,c*velocity.z-s*velocity.x)
    }else{
      const [nx,nz]=bounds.push(eye.x,eye.z,x-eye.x,z-eye.z,feet.y)
      eye.x=nx;eye.z=nz
    }
  }
  function advance(dt:number){
    // This also runs in the live walk previews and after loading a save.
    if(inHaven&&playing&&!film&&!cut&&!rescue&&!storm?.leaving&&!menu.active&&lens.veil.value<1)
      sound.score(eye.x,eye.z,!!turtle?.active,dt,voices.active,!!storm?.active,
        constellation.elapsed,(turtle?.dive??0)*diveTime)
    if(rescue){
      rescue.advance(dt)
      return
    }
    if(reading()){
      // A dialog holds the camera and movement. The kiln, lid and
      // residents keep animating behind it.
      return
    }
    if(voices.active){
      // Reading the chart and talking to Nao leave the cabin in motion.
      // The menu, unlike a conversation, pauses the whole journey.
      if(onPassage()){
        journey.control(dt)
        stroll(dt)
        senseMotion(dt)
      }
      view()
      if(rooms.current)sound.update(time.value,dt,camera,0,true)
      else sound.update(time.value,dt,camera,1-smooth(0,10,coast(eye.x,eye.z)),cabinLevel(...home.local(eye.x,eye.z)))
      return
    }
    const input=controls.sample(dt)
    // The wolf conducts the turn of the sky in the story. Keep the
    // keyboard study control in authoring and isolated survey views.
    if(input.sky&&(__DEV__||survey||shoreCast))wish()
    daylight(dt)
    const dive=storm?.advance(dt)
    if(dive){
      eye.set(dive.x,dive.y,dive.z)
      yaw=dive.yaw;pitch=dive.pitch
      lens.veil.value=dive.veil
      view()
      if(storm?.passed){
        daylight(0,0)
        lens.held=0
        lens.focus.clear()
        // Prepare First Light while the cutter approaches. Start it only
        // when the photograph appears, respecting mute and score volume.
        sound.prepareDawn()
        rescue=homecoming(lens,finishVoyage,()=>sound.score(START.x,START.z,false,0,false),journey.record())
      }
      return
    }
    if(input.mute)sound.toggle()
    if(input.reset){turtle?.reset();rooms.exit();crew.restore();neighbors?.restore();clearAction();if(!shoreCast)journey.home();gait.reset();spawn();if(riding)journey.previewRide()}
    if(turtle?.active){
      clearAction()
      journey.control(dt)
      gait.tick(dt,eye.x,eye.z)
      if(gait.moved)gait.solveLegs()
      wildlife.see('turtle',skyPhase.value>.5)
      const deck=turtle.advance(time.value,dt,input)
      eye.set(deck.x,deck.y,deck.z)
      yaw=deck.yaw;pitch=deck.pitch
      driving=passenger=bob=travel=zoom=0
      velocity.set(0,0,0)
      feet.reset(turtle.fender.x,turtle.fender.z)
      senseMotion(dt)
      view()
      sound.update(time.value,dt,camera,1,false)
      return
    }
    const indoors=!!rooms.current
    if(first&&eye.x>-5&&eye.z<18)first=false
    wake=Math.max(0,wake-dt)
    const atHelm=steering()
    if(atHelm&&(input.use||input.jump)){
      pilot.release()
      sound.play('sleep',eye)
      lookX=lookY=0
    }
    if(atHelm)pilot.desired=input
    if(!indoors){
      if(!shoreCast)journey.control(dt)
      // The ride releases the helm before the shell settles. Ease back to
      // standing height and lens together, including the last step ashore.
      const settle=1-Math.exp(-5.6*dt)
      driving=mix(driving,+pilot.active,settle)
      passenger=mix(passenger,+(pilot.active&&journey.passenger),settle)
      stroll(dt)
      senseMotion(dt)
    }
    if(steering()){
      const q=1-Math.exp(-7*dt)
      lookX=clamp(lookX+input.yaw,-1.44,1.44)
      lookY=clamp(lookY+input.pitch,-.94,1.09)
      const d=HOME.angle-yaw+lookX
      yaw+=Math.atan2(Math.sin(d),Math.cos(d))*q
      pitch=mix(pitch,-.146+lookY,q)
      const [a,b]=home.local(eye.x,eye.z)
      const [gx,gz]=home.global(mix(a,0,q),mix(b,-.542,q))
      eye.x=gx;eye.z=gz
      velocity.set(0,0,0)
      feet.reset(gx,gz)
    }else{
      yaw+=input.yaw
      pitch=clamp(pitch+input.pitch,-1.528,1.51)
    }
    zoom=mix(zoom,+input.zoom,1-Math.exp(-15*dt))
    const x=eye.x,z=eye.z
    const inCabin=cabinLevel(...home.local(x,z))
    const onDeck=indoors||inCabin||(galleryEye(x,z,feet.y)??springEye(x,z,feet.y))!==undefined||inHaven&&folkFloor(x,z,feet.y)!==undefined
    const speed=atHelm?0:(input.sprint?5.45:3.12)*(onDeck?.72:1)*(1-zoom*.58)
    const c=Math.cos(yaw),s=Math.sin(yaw)
    const rate=1-Math.exp(-16*dt)
    velocity.x=mix(velocity.x,(c*input.right-s*input.forward)*speed,rate)
    velocity.z=mix(velocity.z,(-s*input.right-c*input.forward)*speed,rate)
    feet.takeoff(dt,input.jump&&!atHelm)
    const dx=velocity.x*dt,dz=velocity.z*dt
    const slip=courtesy.slip
    const [nx,nz]=rooms.move(x,z,dx,dz,slip)??bounds.move(x,z,dx,dz,feet.y,onPassage(),slip)
    if(inHaven&&feet.onGround&&!pilot.active&&!input.use&&waking<=0)
      courtesy.advance(time.value,dt,x,feet.y,z,dx,dz,nx,nz)
    const landed=feet.settle(nx,nz,rooms.support??(inHaven?folkFloor(nx,nz,feet.y):undefined))
    const grounded=feet.onGround
    eye.x=nx;eye.z=nz
    rooms.locate(eye)
    const dist=Math.hypot(nx-x,nz-z)
    if(grounded)travel+=dist*(onDeck?1.74:input.sprint?.91:1.17)
    if(travel>=1||landed){
      travel=landed?0:travel-1
      if(!onDeck&&feet.y<.086){
        disturb(nx,nz,landed?1.2:.76)
        sound.play('splash',eye)
      }else sound.step(onDeck?'wood':meadow(nx,nz)>.32?'grass':'sand',input.sprint)
    }
    bob=mix(bob,+grounded*clamp(dist/Math.max(dt*2.7,.001)),rate)
    const offset=reduce?0:.018*bob*Math.sin(travel*Math.PI*2)
    const [a,b]=home.local(nx,nz)
    const y=feet.onGround?(rooms.stairEye??galleryEye(nx,nz,feet.y)??springEye(nx,nz,feet.y)??
      leafWalk.eye(nx,nz)??(b>HOME.deck&&cabinLevel(a,b)?stairAt(b)+.008:feet.y)):feet.y
    // At the front window, rise just enough to see the path over the
    // pearl. Leave position and facing entirely in the walker’s hands.
    const lean=passenger>0&&!reduce&&feet.onGround
      ?windowLean(yaw,HOME.angle)*smooth(.94,.23,Math.hypot(a-windowSeat.x,b-windowSeat.z)):0
    const lift=.286*(driving-passenger)+(.286+windowSeat.lift)*passenger*lean
    eye.y=mix(eye.y,y+eyeLevel+lift+offset,1-Math.exp(-38*dt))
    view()
    pick(input.use&&!atHelm&&!cut,dt,input.explicitUse)
    if(indoors){
      sound.update(time.value,dt,camera,0,true)
      return
    }
    sound.update(time.value,dt,camera,1-smooth(0,10,coast(nx,nz)),inCabin&&home.local(nx,nz)[1]<2.35)
    sound.guardian(dt,time.value,gait.lift,gait.progress,centre.set(GUARD.x,GUARD.y,GUARD.z),gait.resting)
  }
  function draw(dt:number,force=false,expose=false){
    lens.title=menu.active&&menu.isTitle
    lens.delta=dt
    lens.held=zoom
    lens.conversation=voices.active
    lens.reduce=reduce
    if(rescue){
      gl.info.reset()
      lens.held=0
      rescue.draw(dt,reduce,cut?smooth(0,.436,entrance):0)
      return
    }
    returnWake.value=wake
    syncPaint()
    const delta=menu.active&&!menu.isTitle?0:dt
    tickWorld(delta)
    storm?.paint(time.value)
    // Keep a casting actor and its shadow on the same animation frame.
    // Reuse only during a genuinely frozen pause.
    const shadow=force||time.value!==lastShadow
    if(shadow)lastShadow=time.value
    uploads.tick()
    gl.info.reset()
    const fog=turtle?.active?seaMist.cover(turtle.helm.at):undefined
    try{
      if(!fog)for(const m of grass)m.visible=false
      reflect(gl,camera,force,proceed?undefined:crew.cast)
      if(fog)fog.afterReflection()
      else for(const m of grass)m.visible=true
      if(proceed){
        lens.draw(scene,camera,shadow,menu.draw(dt))
        return
      }
      const showBook=!film&&!storm?.leaving&&!menu.active&&!cut&&!voices.active&&!reading()&&bookAvailable()&&!(__DEV__&&manual)&&!turtle?.dive&&waking<=0
      if(call&&(!showBook||!voice?.busy)){call.abort();call=undefined}
      field.visible(showBook)
      const tip=shoreCast||storm?.leaving||eye.x>109||reading()?'':journey.prompt(!steering()&&!!focused)
      const label=turtle?.active?turtle.label:tip?'~'+tip:steering()?undefined:focused?.label||focused?.anchor.name
      lens.draw(scene,camera,shadow,expose?undefined:menu.active?menu.draw(dt):voices.draw(dt,label,controls))
    }finally{fog?.finish()}
  }
  function snapshot():Page{
    const pos=eye
    if(rooms.current){
      const pad=doors[rooms.id]
      porch.set(pad.x,floor(pad.x,pad.z)+eyeLevel,pad.z)
    }
    const outside=turtle?.active?turtle.fender:rooms.current?porch:pos
    const b=berth(gait,feet,{x:outside.x,y:outside.y,z:outside.z,
      yaw:turtle?.active?0:yaw,pitch:turtle?.active?-.135:pitch,driving,lookX,lookY})
    // The exterior recovery pose must stay on its own porch even when the
    // indoor record is halfway up a staircase.
    if(rooms.support!==undefined||turtle?.active)b.feet={y:outside.y-eyeLevel,vy:0,onGround:true,buffer:0,grace:0}
    return {created:Date.now(),seconds:time.value,day:hour(),first,wake,berth:b,
      village:{trail:trail.record(),turtle:turtle?.record(),conversation:dialogue?.record()??(inHaven?passers.map((_,i)=>news.record(i)):undefined),people:introductionsBook.record(),wildlife:wildlife.record(),folk:neighbors?.record(),voyage:journey.record(),neighbors:crew.record(),homes:rooms.record(pos,yaw,pitch),count,
        orchard:groves.record(),terrace:commons.record(),
        epoch:constellation.elapsed<0?-1:time.value-constellation.elapsed}}
  }
  function save(i=0,page?:Page){
    if(!playing||film||storm?.leaving||(!persist&&!i))return false
    try{
      book.save(page??snapshot(),i)
      saveTime=time.value
      return true
    }catch(e){
      if(__DEV__)console.warn('Save skipped',e)
      return false
    }
  }
  function fade(action:()=>void){
    if(cut)return
    if(menu.isTitle)sound.title(false)
    menu.locked=true
    controls.suspend(true)
    cut=action;entrance=0
  }
  function resume(){
    sound.holdDawn(false)
    menu.close();resumeInput()
    prev=0
    manual=false
    velocity.set(0,0,0)
    view()
  }
  function pause(){
    if(!playing||film||storm?.leaving||cut||menu.active||voices.active||reading())return
    sound.holdDawn(true)
    sound.hushDistrict()
    controls.suspend(true)
    save()
    menu.show(false)
  }
  function finishVoyage(){
    if(!rescue?.ready||!shorePage||cut)return
    // Keep the last grounded save. Never save the camera on the cutter.
    fade(()=>{
      rescue?.dispose()
      rescue=undefined
      shorePage=undefined
      padReturn=-1
      padFlip=padCredits=false
      padScroll=0
      showTitle()
      canvas.focus({preventScroll:true})
    })
  }
  function restore(s:Page){
    const v=returnTo(gait,feet,s.berth,survey?undefined:{bounds,eyeLevel})
    if(!v){
      easeIn=.48
      if(!menu.active)menu.show(!playing)
      if(menu.isTitle)sound.title(true)
      menu.fail()
      return
    }
    eyeReset()
    constellation.reset()
    time.value=saveTime=s.seconds
    const village=s.village as {trail?:unknown,turtle?:unknown,conversation?:unknown,people?:unknown,wildlife?:unknown,folk?:unknown,voyage?:unknown,count?:number,epoch?:number,homes?:unknown,neighbors?:unknown,
      orchard?:unknown,terrace?:unknown}|undefined
    if(!shoreCast)journey.restore(village?.voyage,{walker:v,feet})
    eye.set(v.x,v.y,v.z)
    groves.restore(village?.orchard)
    commons.restore(village?.terrace,time.value)
    count=[0,1,2,3].includes(village?.count??-1)?village!.count!:0
    bells.show(count)
    const since=village?.epoch
    if(count===3&&typeof since==='number'&&since>=0&&since<=time.value)
      constellation.release(undefined,undefined,since)
    clearAction()
    trail.restore(village?.trail)
    courtesy.reset()
    if(dialogue)dialogue.restore(village?.conversation)
    else news.restore(village?.conversation)
    introductionsBook.restore(village?.people)
    if(introductionsBook.met().includes(0)||journey.record().met)news.found()
    wildlife.restore(village?.wildlife)
    crew.restore(village?.neighbors)
    neighbors?.restore(village?.folk)
    const entry=rooms.restore(village?.homes,!pilot.active)
    if(entry){
      feet.reset(entry.x,entry.z,rooms.support)
      eye.set(entry.x,(rooms.stairEye??feet.y)+eyeLevel,entry.z)
      yaw=entry.yaw;pitch=entry.pitch
    }else{
      yaw=v.yaw;pitch=v.pitch
      if(!pilot.active){
        const outside=rooms.resumeStreet(eye)
        if(outside){
          feet.reset(outside.x,outside.z)
          eye.set(outside.x,feet.y+eyeLevel,outside.z)
          yaw=outside.yaw
        }
      }
    }
    turtle?.reset()
    if(!entry&&!pilot.active&&turtle?.restore(village?.turtle)){
      const deck=turtle.view(time.value)
      eye.set(deck.x,deck.y,deck.z)
      yaw=deck.yaw;pitch=deck.pitch
    }
    driving=v.driving;lookX=steering()?v.lookX:0;lookY=steering()?v.lookY:0
    passenger=journey.passenger||journey.state==='arrive'?driving:0
    first=s.first;wake=s.wake
    clearTide()
    zoom=travel=bob=0
    daylight(0,s.day.current)
    wish(s.day.next)
    // On a slot change the first cue belongs to the restored location.
    // Replaying the film within a voyage retains the paused loop.
    if(menu.active)sound.resetScore()
    playing=true
    waking=0
    lens.lensing.value.setScalar(0)
    easeIn=.48
    resume()
    draw(0,true)
  }
  function begin(rewatch:boolean){
    if(cut||film)return
    sound.unlock()
    controls.suspend(true)
    if(rewatch)sound.holdDawn(true)
    else sound.prepareDawn()
    replay=rewatch?snapshot():undefined
    if(rewatch)save()
    // The production print owns both first play and journal replays.
    // Reduced motion still controls the island camera after landing.
    try{
      screen=crossingPrint({
        sound,volume:settings.volume,hold:holdOpening,
        skip:()=>skip=true,rewatch
      })
    }catch{screen=undefined}
    if(screen?.native)sound.film(0,true,true)
    fade(()=>{
      menu.close()
      playing=false
      film=true
      frame=0
      skip=held=false
      waking=0
      manual=false
      sound.film(0,!!screen,true)
      if(!screen){landfall(true);return}
      screen.pause(document.hidden||phone.blocked)
      controls.suspend(false)
      prev=0
    })
  }
  function holdOpening(value:boolean){
    held=value
    screen?.pause(held||phone.blocked||document.hidden)
    if(held)sound.film(frame,!!screen,true)
    prev=0
  }
  function redrawOpening(){
    if(screen)screen.draw(cc)
  }
  function onArrival(enter:()=>void,skipped=false){
    if(proceed)proceed(enter,skipped)
    else enter()
  }
  function landfall(skipped:boolean){
    film=skip=held=false
    if(skipped||!screen?.native){
      screen?.dispose()
      screen=undefined
    }
    sound.film(null)
    onArrival(()=>{
      try{wakeOnShore(skipped)}
      finally{screen?.dispose();screen=undefined}
    },skipped)
  }
  function wakeOnShore(skipped:boolean){
    if(replay){
      const s=replay
      replay=undefined
      restore(s)
      return
    }
    resetIsland()
    waking=skipped?.32:2.7
    easeIn=skipped?.32:0
    playing=true
    resume()
    draw(0,true)
    save()
  }
  function resetIsland(){
    time.value=0
    constellation.reset()
    bells.show(count=0)
    clearAction()
    rooms.restore()
    groves.restore()
    commons.restore()
    crew.restore()
    neighbors?.restore()
    trail.restore()
    courtesy.reset()
    if(dialogue)dialogue.restore()
    else news.restore()
    introductionsBook.restore()
    wildlife.restore()
    turtle?.reset()
    if(!shoreCast)journey.restore()
    daylight(0,0)
    gait.reset()
    spawn(true)
    lens.lensing.value.setScalar(0)
    lens.veil.value=1
  }
  function returnTitle(){
    if(!persist){
      // A location preview must never replace the player's voyage.
      location.replace(location.pathname+(__DEV__?'?title':''))
      return
    }
    if(!save()){menu.fail();return}
    fade(showTitle)
  }
  function showTitle(){
    controls.forgetPointer()
    playing=false
    sound.resetScore()
    resetIsland()
    waking=0
    easeIn=.48
    menu.show()
    landing(0)
    sound.title(true)
    draw(0,true)
  }
  function project(dt:number){
    const input=controls.sample(dt)
    if(input.mute)sound.toggle()
    if(skip||input.reset){landfall(true);return}
    if(input.jump||input.use){
      // A decoder failure can remove the native Play button while
      // paused, even at frame zero. Consume the first tap as resume.
      if(!screen&&held){holdOpening(false);return}
      if(frame>.25){landfall(true);return}
    }
    if(screen){
      const status=screen.step(dt,cc)
      if(status==='end'){landfall(false);return}
      if(status==='fallback'){
        landfall(true);return
      }
      if(status!=='pending')frame=screen.position
      if(shore&&proceed&&status==='running'&&!held){
        if(screen.native)preparation?.tick(frame)
        // The four worker fittings normally start at 4, 13, 22 and 31s.
        // A busy or unsupported worker must never strand the build.
        if(frame>=36||frame>=3&&(!screen.native||!preparation||preparation.finished))shore.prepare()
      }
      // Use the normal small upload budget to warm the actors and
      // scenery while the decoder still owns the display.
      if(screen.native&&proceed&&status==='running')uploads.tick()
      // The local MP4 carries its own mix, including the bulletin.
      sound.film(frame,true,screen.native||status!=='running')
      return
    }
  }
  function landing(dt:number){
    const a=innerWidth/Math.max(1,innerHeight)
    const t=reduce?0:time.value
    const wide=a>1.09
    zoom=mix(zoom,0,1-Math.exp(-15*dt))
    // Stay in front of the headland canopy. Backing the eye into those
    // branches put leaves between the lens and the carved sign on phones.
    // Hold the horizontal span for both front claws in each menu layout.
    // The camera-facing sign scales with the lens, so tap targets stay put.
    const x=wide?-.84:.3,z=wide?16.87:18.22
    eye.set(x+.14*Math.sin(t*.203),wide?3.13+.08*Math.sin(t*.283):3.1,z+.164*Math.sin(t*.117))
    yaw=wide?.154-.011*Math.sin(t*.203):-.089-.008*Math.sin(t*.203)
    pitch=wide?.026+.004*Math.cos(t*.219):.032
    const halfSpan=wide?.8:.38
    view(clamp(360/Math.PI*Math.atan(halfSpan/a),wide?49:68,96))
    sound.update(time.value,dt,camera,.586,false)
  }
  function loop(stamp:number){
    scheduled=false
    if(entering||printOpen||phone.blocked)return
    // Leave prev at the last presented frame. Movement and audio receive
    // the real elapsed interval including any skipped display callbacks.
    if(!manual&&!document.hidden&&!pacer.due(stamp,prev,settings.frameRate)){
      requestTick()
      return
    }
    const dt=prev?clamp((stamp-prev)/1000,0,.075):0
    prev=stamp
    if(!manual&&!document.hidden){
      if(cut){
        entrance+=dt
        lens.veil.value=smooth(0,.436,entrance)
        if(entrance>=.442){
          const next=cut
          cut=undefined
          next()
          requestTick()
          return
        }
      }else if(easeIn>0){
        easeIn=Math.max(0,easeIn-dt)
        lens.veil.value=smooth(0,.48,easeIn)
      }
      if(film)project(dt)
      else if(menu.active){
        if(menu.isTitle){
          time.value+=dt
          landing(dt)
        }else{
          zoom=mix(zoom,0,1-Math.exp(-15*dt))
          view()
        }
        draw(dt)
      }else{
        time.value+=dt
        if(waking>0){
          waking=Math.max(0,waking-dt)
          if(!cut&&easeIn===0)lens.veil.value=smooth(1.08,2.7,waking)
        }
        advance(dt)
        if(!storm?.leaving&&time.value-saveTime>6)save()
        draw(dt)
        try{
          const pads=navigator.getGamepads?.()
          if(rescue?.ready&&!cut){
            const pad=pads?.find(p=>p?.connected&&p.mapping==='standard')
            rescue.showPad(!!pad)
            const flip=!!pad?.buttons[3]?.pressed
            if(flip&&!padFlip)rescue.flip()
            padFlip=flip
            const credits=!!pad?.buttons[1]?.pressed
            if(credits&&!padCredits)rescue.credits()
            padCredits=credits
            const scroll=pad?.buttons[12]?.pressed?-1:pad?.buttons[13]?.pressed?1:0
            if(scroll&&scroll!==padScroll)rescue.scrollCredits(scroll)
            padScroll=scroll
            // Only the same connected pad can complete a release. Never
            // treat unplugging it as a request to leave the photograph.
            const down=pad?.buttons[0]?.pressed||pad?.buttons[2]?.pressed
            if(pad&&!down&&padReturn===pad.index){padReturn=-1;rescue.confirm()}
            else padReturn=pad&&down?pad.index:-1
          }else{
            const down=pads?.some(p=>!!p?.buttons[9]?.pressed)
            if(down&&!padStart)pause()
            padStart=down
            const shutter=!!pads?.some(p=>p?.mapping==='standard'&&p.buttons[3]?.pressed)
            if(shutter&&!padCamera)takePhoto()
            padCamera=shutter
          }
        }catch{}
      }
    }
    requestTick()
  }
  if(shore){
    const arrival=await shore.ready()
    abortAssembly=undefined
    proceed=undefined
    entering=false
    menu.locked=false
    prev=0
    arrival()
  }else{
    listen()
    welcome()
  }
  requestTick()
}
import {primeHair} from './hair-session.ts'
primeHair()
installArmTakes(ardyTakes)
const task=island()
task.then(()=>window.jimaBoot?.ready(),err=>{
  abortAssembly?.()
  window.jimaBoot?.fail(err)
  console.error(err)
  throw err
})
