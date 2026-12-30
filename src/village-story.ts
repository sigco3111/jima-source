import {EXPANSE} from './map.ts'
import {shrine} from './plaza.ts'
import {smooth} from './math.ts'
import {at,V} from './shape.ts'
import {makeBoat,sailNote,watchLantern} from './village-story-boat.ts'
import type {Destination} from './trail-state.ts'
import type {Boundaries} from './walk.ts'
import type {Action,Update,World} from './world.ts'

// A late visitor at the fibre beds can see the mast above the leaves.
// Both stops use world coordinates. The model faces south across the lane.
const bells={x:EXPANSE+shrine.x,z:shrine.z}
export const keepsake={x:EXPANSE+40.25,z:-36.85}
const chart='Follow the flowers over the bridge into Haven. The three bells are on the left. A chart in Momo’s cabin shows their order.'
const unlit='The pearl is dark. Ring the three bells in the square below to light it.'
const socket='There’s an empty brass socket to the left of the violet leaf. Look inside it.'
const trail='Climb the lane west of the falls. A little boat waits between the moth and the supper table.'
const empty='One leaf is missing. Look for Latchback in Sunfold, by the drying shelter.'
const carry='Fit the jade leaf into the empty brass socket on the left.'
const thread='Turn the two leaves to join the brass thread from pearl to lantern.'
const memory='Two blue stitches beside the red handprint. Beneath the smallest hand, a note. “'+sailNote.join(' ')+'”'
const stops=[1,2] as const
const turn=.34,fit=.42,unfurl=.72

export function villageStory(w:World,bounds:Pick<Boundaries,'block'>,calm:()=>boolean,
    tell:(s:string)=>void,chimed:()=>boolean,gift?:{hasLeaf:()=>boolean,seek:()=>void,destination?:()=>Destination|undefined},reread?:()=>boolean){
  const {x,z}=keepsake
  const root=at(w.root,[x,w.ground(x,z),z])
  root.name='The first boat'
  const boat=makeBoat(root,!!gift)
  for(let i=-2;i<=2;i++)bounds.block(x+i*.335,z,.425)
  // The two lamps sit forward of the keel.
  for(const side of [-1,1])bounds.block(x+side*1.075,z+.09,.411)
  const leaves=boat.lenses.map((lens,i)=>({
    ...lens,slot:Number(stops[i]),start:-Infinity,lit:false
  }))
  const jade=leaves[0],seat=jade.pivot.position.clone()
  let now=0,opened=-Infinity,seated=-Infinity,installed=!gift,litSocket=false,unread=false
  const solved=()=>chimed()&&installed&&leaves.every(l=>l.slot===0)
  const revealed=()=>solved()&&now-opened>=turn+unfurl
  const turning=()=>chimed()&&installed&&now-seated>=fit&&!solved()
  // Every accepted input advances exactly one mechanical stop. Save
  // the stop, never the partial turn or the time left before opening.
  function pose(){
    const ready=chimed(),still=calm()
    // Changing the motion preference must not wind a leaf or sail back.
    if(still){
      for(const leaf of leaves)leaf.start=-Infinity
      seated=opened=-Infinity
    }
    const settled=(start:number)=>now-start>=turn
    const first=ready&&installed&&jade.slot===0&&settled(jade.start)
    const last=first&&leaves[1].slot===0&&settled(leaves[1].start)
    boat.illuminate()
    boat.pearl.visible=ready
    boat.bridge.visible=first
    boat.lantern.visible=last
    for(const [i,l] of leaves.entries()){
      l.pivot.rotation.z=(l.slot+(settled(l.start)?0:1-smooth(l.start,l.start+turn,now)))*Math.PI/2
      l.highlight.visible=l.lit&&turning()
      l.shine.visible=(i===0?first:last)
    }
    if(boat.socket){
      const fitting=installed&&now-seated<fit
      boat.socket.bowl.visible=!installed||now-seated<fit*.54
      jade.dial.visible=jade.gold.visible=installed
      jade.pivot.position.copy(seat)
      if(!installed)jade.highlight.visible=litSocket&&ready
      if(fitting){
        // Slide the keyed centre onto the pin, then seat the brass lip
        // with one small rebound. The keyed stop is unchanged.
        const t=(now-seated)/fit,lift=1-smooth(0,.76,t)
        jade.pivot.position.y-=.073*lift
        jade.pivot.position.z+=.227*lift+.012*Math.sin(Math.PI*smooth(.76,1,t))
        jade.pivot.rotation.z-=.225*lift
        jade.highlight.visible=true
      }
    }
    const open=opened===-Infinity?1:smooth(opened+turn,opened+turn+unfurl,now)
    boat.sail.visible=last&&open>0
    boat.sail.scale.y=.045+.955*open
    if(boat.sail.visible&&root.visible)boat.unroll()
    if(unread&&revealed()){
      unread=false
      tell(memory)
    }
  }
  const front=()=>w.camera.position.z>z+.43
  const install=(label:string,anchor:Action['anchor'],enabled:()=>boolean,use:()=>void,focus?:Action['focus'])=>{
    anchor.name=label
    const live=()=>front()&&enabled()
    w.addAction({label,anchor,radius:.32,reach:2.85,enabled:live,focus,use(){if(live())use()}})
  }
  for(const [i,l] of leaves.entries()){
    install(i?'Turn the violet leaf':'Turn the jade leaf',l.pivot,turning,()=>{
      if(!calm()&&now-l.start<turn)return
      l.slot=(l.slot+3)%4
      l.start=now
      if(solved()){opened=now;unread=true}
      w.sound(solved()?'chime':'hatch',l.pivot.getWorldPosition(V()))
      if(!solved())tell(leaves[0].slot===0?'The thread shines as far as the violet leaf.':
        leaves[1].slot===0?'The violet leaf meets the lantern. Trace the other end back to the pearl.':thread)
      pose()
    },lit=>{l.lit=lit})
  }
  install('Read the sail',at(root,[0,1.96,.13]),revealed,()=>{if(!reread?.())tell(memory)})
  if(gift&&boat.socket){
    // The pearl sits opposite the lantern. Early visitors can learn why
    // the mechanism is still asleep without starting the cabinet quest.
    const pearl=at(root,[-watchLantern.x,watchLantern.y,watchLantern.z])
    install('Examine the dark pearl',pearl,()=>!chimed(),()=>tell(unlit))
    const {anchor}=boat.socket
    const vacant=()=>chimed()&&!installed
    const focus=(lit:boolean)=>{litSocket=lit}
    install('Inspect the socket',at(anchor),()=>vacant()&&!gift.hasLeaf(),()=>{
      gift.seek()
      tell(gift.destination?.()?.note??empty)
    },focus)
    install('Fit the jade leaf',at(anchor),()=>vacant()&&gift.hasLeaf(),()=>{
      installed=true
      seated=now
      litSocket=false
      w.sound('hatch',anchor.getWorldPosition(V()))
      tell('The jade leaf clicks into place. '+thread)
      pose()
    },focus)
  }

  function goal():Destination{
    const eye=w.camera.position
    const here=(eye.x-x)**2+(eye.z-z)**2<5.5**2
    if(!chimed())return {...bells,label:'Windfall shrine',note:here&&gift?unlit:chart}
    if(solved())return {...keepsake,label:'The night watch',note:revealed()?memory:'The lantern is lit. Look up at the sail.'}
    // Keep the lock, key or cabinet clue when someone returns early.
    // Until they inspect the socket there is no reason to know the bear.
    const pending=!installed&&gift?.destination?.()
    if(pending)return pending
    const note=!here?trail:installed?thread:gift?.hasLeaf()?carry:socket
    return {...keepsake,label:'The first boat',note}
  }
  function record(){
    const state={leaves:leaves.map(l=>l.slot)}
    return gift?{...state,installed}:state
  }
  function restore(data?:unknown){
    const saved=data as {leaves?:unknown,installed?:unknown}|undefined
    const raw=saved?.leaves
    const valid=chimed()&&Array.isArray(raw)&&raw.length===2&&stops.every((_,i)=>[0,1,2,3].includes(raw[i]))
    // Old saves have only the two stops. A moved dial proves this
    // visitor already had both pieces, even before Latchback's gift.
    installed=!gift||valid&&(saved?.installed===true||
      (saved?.installed===undefined&&stops.some((slot,i)=>raw[i]!==slot)))
    leaves.forEach((l,i)=>{
      l.slot=valid&&installed?raw[i]:stops[i]
      l.start=-Infinity
      l.lit=false
    })
    seated=opened=-Infinity
    unread=litSocket=false
    pose()
  }
  const tick:Update=(t,_dt,eye)=>{
    now=t
    root.visible=(eye.x-x)**2+(eye.z-z)**2<54**2
    if(root.visible)pose()
  }
  restore()
  return {tick,record,restore,goal,get installed(){return installed},get solved(){return solved()},get revealed(){return revealed()}}
}
