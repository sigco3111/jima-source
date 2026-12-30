import * as T from 'three'
import {clamp,mix,smooth} from './math.ts'
import {returnPool} from './storm-pool.ts'
import {returnStorm} from './sea.ts'
import {stormSky} from './storm-sky.ts'
import {returnEye} from './return-site.ts'
import {POOL} from './map.ts'
import type {Destination} from './trail-state.ts'
import type {World} from './world.ts'

export const stormRise=12
const departure=6
export const returnClue:Destination={x:POOL.x,z:POOL.z,label:'The returning tide',
  note:'The storm has opened a path home. Return to the tide pool on the western shore, where you first woke.'}
const easeAngle=(a:number)=>Math.atan2(Math.sin(a),Math.cos(a))

// The storm belongs to the same island as the first wake-up. It can be
// explored for as long as the player likes. Only stepping into the pool
// and deliberately accepting the crossing commits the camera to the dive.
export function returnCurrent(w:World,scene:T.Scene,reduce:()=>boolean,small:boolean,
    tell:(message:string)=>void,free:()=>boolean,onEnter:()=>void){
  const sky=stormSky(w,reduce,small),pool=returnPool(w,reduce,small)
  const sun=scene.children.find((o):o is T.DirectionalLight=>o instanceof T.DirectionalLight)
  const fill=scene.children.find((o):o is T.HemisphereLight=>o instanceof T.HemisphereLight)
  const dawn=sun?.color.clone(),day=fill?.color.clone(),sand=fill?.groundColor.clone()
  const soft=fill?.intensity??0,key=sun?.intensity??0
  const peach=new T.Color(0xffae7d),mint=new T.Color(0x8ceddb)
  const cloud=new T.Color(0xa9aff9),lavender=new T.Color(0xaa82aa)
  const anchor=new T.Object3D()
  anchor.name='Follow the tide home'
  anchor.position.set(POOL.x+.13,1.18,POOL.z-2.04)
  w.root.add(anchor)
  let seconds=-1,exit=0,painted=false
  const start={x:0,y:0,z:0,yaw:0,pitch:0}
  const ready=()=>seconds>=stormRise*.79&&!exit&&free()&&
    Math.hypot(w.camera.position.x-POOL.x,w.camera.position.z-POOL.z)<2.15
  function summon(){
    if(seconds>=0)return
    seconds=0
    w.sound('chime')
    tell(returnClue.note)
  }
  const getStrength=()=>smooth(0,stormRise,seconds)
  function paint(time:number){
    if(seconds<0&&!painted)return
    const power=getStrength(),still=reduce()
    painted=seconds>=0
    const arrival=smooth(.13,.79,exit)
    if(sun&&dawn){
      sun.color.copy(dawn).lerp(peach,power).lerp(mint,arrival)
      sun.intensity=key*(1-.36*power+.22*arrival)
    }
    if(fill&&day&&sand){
      fill.color.copy(day).lerp(cloud,power)
      fill.groundColor.copy(sand).lerp(lavender,power)
      fill.intensity=soft*(1-.38*power+.14*arrival)
    }
    returnStorm.value=power*(still?.65:1)
    returnStorm.still=still
    sky(time,power,exit)
    pool(time,power,exit)
  }
  w.addAction({anchor,radius:1.13,reach:4.74,enabled:ready,use(){
    if(!ready())return
    onEnter()
    tell('')
    start.x=w.camera.position.x;start.y=w.camera.position.y;start.z=w.camera.position.z
    start.yaw=w.camera.rotation.y;start.pitch=w.camera.rotation.x
    exit=.000001
    w.sound('splash',anchor.position)
  }})
  function advance(dt:number){
    if(seconds<0)return
    seconds=Math.min(stormRise,seconds+dt)
    if(!exit)return
    const old=exit
    exit=Math.min(1,exit+dt/departure)
    if(exit>=.54&&old<.54)w.sound('wake',anchor.position)
    const calm=reduce()
    const slide=calm?0:smooth(.06,1,exit),aim=smooth(0,.35,exit)
    const drift=calm?0:.35*Math.sin(slide*3.14)
    const x=mix(start.x,returnEye.x,slide)+drift
    const y=mix(start.y,.5,slide)+drift*2.1
    const z=mix(start.z,returnEye.z,slide)
    const yaw=calm?start.yaw:start.yaw+aim*easeAngle(Math.atan2(start.x-returnEye.x,start.z-returnEye.z)-start.yaw)
    const pitch=calm?start.pitch:mix(start.pitch,.062-smooth(.24,.93,slide)*.86,aim)
    return {x,y,z,yaw,pitch,veil:smooth(.69,.965,exit)}
  }
  function restore(state?:unknown){
    seconds=typeof state==='number'&&Number.isFinite(state)&&state>=0?clamp(state,0,stormRise):-1
    exit=0
    paint(0)
  }
  return {summon,advance,paint,restore,record:()=>seconds<0?undefined:seconds,
    get active(){return seconds>=0},get leaving(){return exit>0},get passed(){return exit>=1},
    get strength(){return getStrength()}}
}
