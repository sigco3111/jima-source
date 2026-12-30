import type {World,Update,Action} from './world.ts'
import type {Boundaries} from './walk.ts'
import {leafStair} from './leaf-stair.ts'
import {latchback} from './latchback.ts'
import {createCinderback,CINDERBACK} from './cinderback.ts'
import {glassPath} from './glass-path.ts'
import {harvest,type Find} from './forage.ts'
import {createSatchel,itemName,type SatchelMode,type Item} from './satchel.ts'

export interface TrailOptions{
  w:World
  bounds:Boundaries
  calm:()=>boolean
  tell:(text:string)=>void
  hold:(state:boolean)=>void
  active:()=>boolean
  ticks:Update[]
}
export interface Destination{x:number,z:number,label:string,note:string}

// Keep the same interactions and simulation when the field is loaded
// without a populated city, for example in a headless route test.
export function trailState({w,bounds,calm,tell,hold,active,ticks}:TrailOptions){
  const eye=w.camera.position
  let met=false
  const kiln=createCinderback(w,bounds,CINDERBACK,calm)
  function open(mode:SatchelMode='pouch'){
    if(bag.isOpen)return
    hold(true)
    bag.open(mode)
  }
  const bag=createSatchel({
    onChange:()=>bear.load(bag.total('chest')),
    onClose(){bear.open(false);hold(false)},
    onPress(){bear.press();tell('Latchback pressed two stalks into a reed braid.')},
    onFire(){kiln.start();tell('Cinderback draws a breath. Watch the glass in the coals.')},
    onFollow(){
      bear.follow(!bear.following)
      tell(bear.following?'Latchback will walk with you.':'Latchback will wait here.')
    },
    following:()=>bear.following,
    onCall(){
      const ok=active()&&bear.call(eye.x,eye.z)
      if(ok)w.sound('call',eye)
      tell(ok?'You hear the latch rattle.':'Find some open ground to call Latchback.')
    },
    met:()=>met
  })
  const plants=harvest(w,bounds,bag,({kind,n})=>tell(itemName[kind]+'  × '+n+'   ·   In your satchel'),calm)
  const stair=leafStair(w,calm,tell)
  ticks.push(stair.tick)
  const archive=glassPath(w,bounds,()=>bag.has('lens'),tell,calm)
  const bear=latchback(w,bounds,{active,reduced:calm,onUse(){met=true;open('chest')}})
  const hearth:Action={
    anchor:kiln.anchor,radius:1.02,reach:3.4,focus:kiln.focus,
    enabled:()=>active()&&kiln.canReach(eye),
    use(){
      if(bag.collectLens()){
        kiln.clear();w.sound('chime',eye)
        tell('Prism lens   ·   Sunlight catches in the glass. Follow the north road.')
      }else if(bag.firing!==null)tell('The glass is still too hot to touch.')
      else open('kiln')
    }
  }
  w.addAction(hearth)
  ticks.push(plants.tick,bear.tick,archive.tick,(t,dt,view,pose,delta)=>{
    const cooling=bag.firing!==null&&!bag.ready
    bag.tick(dt)
    kiln.tick(t,dt,view,pose,delta)
    if(cooling&&bag.ready){
      tell('Cinderback nudges the prism lens towards you.')
      w.sound('chime',kiln.anchor.getWorldPosition(w.camera.position.clone()))
    }
    hearth.label=bag.ready?'Take the prism lens':bag.firing!==null?'Check the glass':'Visit Cinderback'
  })

  // The next marker follows the physical location of stored goods. A
  // full chest on the far side of the island is never a remote inventory.
  const go=(p:{x:number,z:number},label:string,note:string):Destination=>({x:p.x,z:p.z,label,note})
  function gather(kind:Find){
    const site=plants.find(kind),left=plants.record()[site.id]??0
    const place=kind==='reed'?site.id==='bed'?'in the reed marsh':'north of the road to Luma':
      kind==='sunplum'?site.id==='glen'?'in the orchard':'by the road':
      site.id==='cove'?'on the salt shore':'on the main street in Luma'
    const label=itemName[kind]
    if(left>0){
      const wait=left<=5?'in a moment':'in about '+Math.ceil(left/5)*5+' seconds'
      return go(site,label,label+' will return '+place+' '+wait+'. Watch for the glint.')
    }
    const note=kind==='reed'?'Gather two salt reeds for the press. Golden tassels grow '+place+'.':
      kind==='sunplum'?'Look for amber fruit '+place+'. The kiln keeper likes something sweet.':
      'Collect a shard from the shell basin '+place+'.'
    return go(site,label,note)
  }
  function destination():Destination{
    if(archive.stage===3){
      const {point,note}=stair.guide()
      return go(point,'Crownleaf',note)
    }
    if(archive.stage>0||bag.has('lens'))return go(archive.marker,'Glass Archive',archive.hint)
    const atChest=(item:Item)=>go(bear,'Latchback','Take the '+itemName[item].toLowerCase()+' from the living chest into your satchel.')
    if(bag.count('lens','chest'))return atChest('lens')
    if(bag.firing!==null)return go(CINDERBACK,'Cinderback',bag.ready?'Take the cooled prism lens from the brass cradle.':'Stay near the kiln while the glass cools.')
    if(!bag.has('braid')){
      if(bag.count('braid','chest'))return atChest('braid')
      if(bag.count('reed')+bag.count('reed','chest')<2)return gather('reed')
      return go(bear,'Latchback','Ask the wood bear to press the reeds into a braid. The clasp is on its flank.')
    }
    if(!bag.has('sunplum'))return bag.count('sunplum','chest')?atChest('sunplum'):gather('sunplum')
    if(!bag.has('glass'))return bag.count('glass','chest')?atChest('glass'):gather('glass')
    return go(CINDERBACK,'Cinderback','Follow the kiln smoke in Luma. Offer a braid, a sunplum and a shard of sea glass.')
  }
  function record(){
    return {met,stair:stair.save(),packs:bag.snapshot(),latch:bear.record(),growth:plants.record(),glass:archive.save()}
  }
  function restore(raw?:unknown){
    const data=raw&&typeof raw==='object'?raw as Partial<ReturnType<typeof record>>:undefined
    // Never carry a harvest, puzzle or cooling notice into another save.
    tell('')
    met=data?.met===true
    bag.restore(data?.packs)
    plants.restore(data?.growth)
    kiln.clear()
    if(bag.firing!==null)kiln.start(bag.firing)
    stair.restore(data?.stair===true)
    archive.restore(data?.glass)
    bear.restore(data?.latch)
    bear.load(bag.total('chest'))
  }
  return {open,bag,bear,kiln,plants,archive,stair,record,restore,destination,get met(){return met}}
}
