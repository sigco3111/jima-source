import type {Destination,TrailOptions} from './trail-state.ts'
import type {Art} from './paint.ts'
import {sunfoldBear} from './fields-plan.ts'
import {villageFields} from './village-fields.ts'
import {villageStory} from './village-story.ts'
import {latchback} from './latchback.ts'
import {GUARD} from './map.ts'
import {turningCourt} from './caravan.ts'
import {moonWatch} from './moonwatch.ts'
import {watchGlass,watchVisitor} from './watch-glass.ts'
import {returnClue,stormRise,type returnCurrent} from './return-current.ts'
import {keyTrail,type KeyTrail} from './tide-key.ts'
import type {Speech} from './voices.ts'

interface HavenOptions extends TrailOptions{
  art:Art
  small:boolean
  chimed:()=>boolean
  introduced?:()=>boolean
  tide?:KeyTrail
  current?:ReturnType<typeof returnCurrent>
  checkpoint?:()=>void
  read?:(page:Speech)=>void
}

// These are inscriptions and family notes. No remote conversation or
// introduction credit for a resident who might be across the island.
import entries from './watch-letters.json' with {type:'json'}

// The shore, Momo and the village are one continuous walk. No inventory
// check or shop transaction gates a clue on the night watch route.
export function havenTrail({w,bounds,art,small,calm,tell,active,ticks,chimed,introduced,tide=keyTrail(tell),current,checkpoint,read}:HavenOptions){
  ticks.push(villageFields(w,bounds,small,calm,art.crown))
  const moon=moonWatch(w,bounds,art,small,tell,active,calm)
  ticks.push(moon.tick)
  // Save the count of acknowledged pages. A page on screen has not yet
  // been accepted. Closing a letter therefore needs no special UI hook.
  let letters=0,revision=0
  let pending:Speech|undefined
  const finished=()=>letters===entries.length
  function readNames():boolean{
    if(!glass?.developed)return false
    if(pending){pending.select(0);return true}
    tell('')
    const page=(i:number)=>{
      const [speaker,text,choice]=entries[i]
      const stamp=++revision
      const leaf:Speech={speaker,text,choices:[choice],select:index=>{
        if(index!==0||stamp!==revision)return
        revision++
        pending=undefined
        if(letters===i){
          letters++
          checkpoint?.()
        }
        if(i+1<entries.length)page(i+1)
        else if(!current?.active)tell(glass.note())
      }}
      if(read)read(leaf)
      // Small world studies without the full dialogue presenter use
      // the same interaction again to turn each page.
      else{pending=leaf;tell(text)}
    }
    page(finished()?0:letters)
    return true
  }
  const story=villageStory(w,bounds,calm,tell,chimed,tide,readNames)
  const ready=()=>story.revealed&&moon.solved
  // The discovery and calling the storm are separate decisions.
  const glass=current&&watchGlass(w,()=>active()&&ready()&&!current.active,calm,tell,()=>{
    current.summon()
    checkpoint?.()
  },{
    finished,
    open(){
      if(letters===0)checkpoint?.()
      readNames()
    }
  })
  const reunion=()=>!!glass?.developed&&finished()&&ready()
  if(glass)ticks.push(glass.tick)
  let closing=0
  const bear=latchback(w,bounds,{...sunfoldBear,active,reduced:calm,
    locked:tide.locked,hasKey:tide.hasKey,showLeaf:tide.showLeaf,onUse(){
      // The door opens on the first press. Keep it open for a separate,
      // deliberate inspection with the piece actually visible.
      const take=closing>0&&closing<8.6
      if(closing>0&&!take)return
      tide.latch(take)
      if(!tide.locked())closing=tide.hasLeaf()?4.4:9
    }})
  ticks.push(story.tick,bear.tick,(_t,dt)=>{
    if(closing>0&&(closing-=dt)<=0)bear.open(false)
  })
  // Preserve unvisited expedition data across a resave, without creating
  // the entire eastern city, its recipes, crowds or market on this route.
  let previous:Record<string,unknown>={}
  // In the survey 'glass' holds a numeric archive code. Use a separate
  // slot on those pages only, so the archive can still read the code.
  const lensSlot=()=>Number.isInteger(previous.glass)?'watchGlass':'glass'
  function record(){
    return {...previous,latch:bear.record(),keepsake:story.record(),tideKey:tide.record(),moon:moon.record(),
      [lensSlot()]:glass?.record(),letters,reunion:reunion(),storm:current?.record()}
  }
  function restore(raw?:unknown){
    tell('')
    revision++
    pending=undefined
    letters=0
    previous=raw&&typeof raw==='object'&&!Array.isArray(raw)?raw as Record<string,unknown>:{}
    story.restore(previous.keepsake)
    tide.restore(previous.tideKey,story.installed)
    moon.restore(previous.moon)
    const count=previous.letters
    const complete=count===entries.length&&previous.reunion===true
    glass?.restore(ready()?previous[lensSlot()]:undefined,complete)
    const lens=glass?.record()
    const aligned=lens?.raised&&lens.slot===0
    const storm=previous.storm
    // A legacy alignment opened the first page but did not prove anyone
    // had read it. Preserve an already-called storm on old shore saves.
    const legacyStorm=count===undefined&&(previous.reunion===undefined||previous.reunion===true)&&aligned&&
      typeof storm==='number'&&storm>=0&&storm<=stormRise
    if((complete&&glass?.developed)||legacyStorm)letters=entries.length
    else if(aligned&&typeof count==='number'&&Number.isInteger(count)&&count>0&&count<entries.length)letters=count
    current?.restore(aligned&&reunion()?storm:undefined)
    // Survey saves can place the travelling bear anywhere. On this route
    // his cabinet belongs at the Sunfold clue, even after a route change.
    bear.restore()
    closing=0
  }
  function destination():Destination{
    if(current?.active){
      const {x,z}=w.camera.position
      if(Math.hypot(x-returnClue.x,z-returnClue.z)<3.2)return {...returnClue,
        note:'Stand among the lilies and look out to sea. Follow the tide when you’re ready to go home.'}
      if(x<12)return {...returnClue,
        note:'From Shell Beach, follow the sand west to the lilies between the rocks.'}
      if(x>turningCourt.x-4&&Math.hypot(GUARD.x-turningCourt.x,GUARD.z-turningCourt.z)<1)return {...returnClue,
        note:'Take the lane down to Momo. Walk around her on the sea side and follow the winding road back to Shell Beach.'}
      return returnClue
    }
    if(glass&&ready())return {x:watchVisitor.x,z:watchVisitor.z,label:'The last light',note:glass.note()}
    const clue=tide.destination()
    if(clue)return clue
    if(w.camera.position.x<54&&GUARD.x<54&&!chimed()){
      if(introduced?.())return {...story.goal(),
        note:'Follow the road east to Haven on foot or ride with Nao. Look left for the three bells just across the stone bridge.'}
      if(!tide.hasLeaf())return {
        x:GUARD.x,z:GUARD.z,label:'A house on the shore',
        note:'I saw a roof moving above the trees. Follow the sandy path to the house and look for Nao.'
      }
    }
    if(story.revealed&&!moon.solved)return moon.destination()
    return story.goal()
  }
  return {bear,story,tide,moon,glass,record,restore,destination,get reunion(){return reunion()}}
}
