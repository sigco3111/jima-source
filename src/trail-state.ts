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
    onPress(){bear.press();tell('래치백이 줄기 두 개를 눌러 갈대 땋기를 만들었다.')},
    onFire(){kiln.start();tell('신더백이 숨을 들이쉰다. 숯 속의 유리를 지켜봐라.')},
    onFollow(){
      bear.follow(!bear.following)
      tell(bear.following?'래치백이 함께 걸어간다.':'래치백이 여기서 기다린다.')
    },
    following:()=>bear.following,
    onCall(){
      const ok=active()&&bear.call(eye.x,eye.z)
      if(ok)w.sound('call',eye)
      tell(ok?'걸쇠가 달그락거리는 소리가 들린다.':'래치백을 부를 만한 트인 곳을 찾아라.')
    },
    met:()=>met
  })
  const plants=harvest(w,bounds,bag,({kind,n})=>tell(itemName[kind]+'  × '+n+'   ·   가방 안'),calm)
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
        tell('프리즘 렌즈   ·   유리에 햇살이 걸린다. 북쪽 길을 따라가라.')
      }else if(bag.firing!==null)tell('유리가 아직 너무 뜨거워 손댈 수 없다.')
      else open('kiln')
    }
  }
  w.addAction(hearth)
  ticks.push(plants.tick,bear.tick,archive.tick,(t,dt,view,pose,delta)=>{
    const cooling=bag.firing!==null&&!bag.ready
    bag.tick(dt)
    kiln.tick(t,dt,view,pose,delta)
    if(cooling&&bag.ready){
      tell('신더백이 프리즘 렌즈를 네 쪽으로 밀어 준다.')
      w.sound('chime',kiln.anchor.getWorldPosition(w.camera.position.clone()))
    }
    hearth.label=bag.ready?'프리즘 렌즈 가져가기':bag.firing!==null?'유리 확인하기':'신더백에게 가기'
  })

  // The next marker follows the physical location of stored goods. A
  // full chest on the far side of the island is never a remote inventory.
  const go=(p:{x:number,z:number},label:string,note:string):Destination=>({x:p.x,z:p.z,label,note})
  function gather(kind:Find){
    const site=plants.find(kind),left=plants.record()[site.id]??0
    const place=kind==='reed'?site.id==='bed'?'갈대 습지에서':'루마로 가는 길 북쪽':
      kind==='sunplum'?site.id==='glen'?'과수원에서':'길가에서':
      site.id==='cove'?'소금 해안에서':'루마 큰길에서'
    const label=itemName[kind]
    if(left>0){
      const wait=left<=5?'곧':'약 '+Math.ceil(left/5)*5+' seconds'
      return go(site,label,label+' 돌아온다 '+place+' '+wait+'. 반짝임을 살펴라.')
    }
    const note=kind==='reed'?'압착기용 소금 갈대 두 개를 모아라. 금빛 술이 자란다: '+place+'.':
      kind==='sunplum'?'호박빛 열매를 찾아라: '+place+'. 가마지기는 단 걸 좋아한다.':
      '조개 대야에서 조각을 모아라: '+place+'.'
    return go(site,label,note)
  }
  function destination():Destination{
    if(archive.stage===3){
      const {point,note}=stair.guide()
      return go(point,'Crownleaf',note)
    }
    if(archive.stage>0||bag.has('lens'))return go(archive.marker,'유리 기록관',archive.hint)
    const atChest=(item:Item)=>go(bear,'Latchback','가져가기: '+itemName[item].toLowerCase()+' 살아 있는 궤에서 가방으로.')
    if(bag.count('lens','chest'))return atChest('lens')
    if(bag.firing!==null)return go(CINDERBACK,'Cinderback',bag.ready?'식은 프리즘 렌즈를 놋쇠 받침에서 꺼내라.':'유리가 식는 동안 가마 옆에 있어라.')
    if(!bag.has('braid')){
      if(bag.count('braid','chest'))return atChest('braid')
      if(bag.count('reed')+bag.count('reed','chest')<2)return gather('reed')
      return go(bear,'Latchback','나무 곰에게 갈대를 땋아 달라고 해라. 걸쇠는 옆구리에 있다.')
    }
    if(!bag.has('sunplum'))return bag.count('sunplum','chest')?atChest('sunplum'):gather('sunplum')
    if(!bag.has('glass'))return bag.count('glass','chest')?atChest('glass'):gather('glass')
    return go(CINDERBACK,'Cinderback','루마의 가마 연기를 따라가라. 땋기와 해살자두, 바다 유리 조각을 바쳐라.')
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
