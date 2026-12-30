import {at,Draw,V} from './shape.ts'
import {plum,reeds,shard} from './forage-art.ts'
import type {World,Update} from './world.ts'
import type {Boundaries} from './walk.ts'
import type {Satchel} from './satchel.ts'
import {itemName} from './satchel-items.ts'
import {smooth} from './math.ts'

export type Find='reed'|'sunplum'|'glass'
export type Source={id:string,kind:Find,x:number,z:number,n:number}
export const sources:Source[]=[
  {id:'mill',kind:'reed',x:140,z:-37.8,n:2},
  {id:'bower',kind:'sunplum',x:152,z:-31.1,n:1},
  {id:'shell',kind:'glass',x:204.7,z:-37.86,n:1},
  {id:'glen',kind:'sunplum',x:157,z:5,n:2},
  {id:'bed',kind:'reed',x:258,z:82,n:4},
  {id:'cove',kind:'glass',x:354,z:-51,n:2}
]
const cycle=160
export function harvest(w:World,bounds:Pick<Boundaries,'block'>,bag:Satchel,
  picked:(s:Source)=>void,reduced:()=>boolean){
  const branches=sources.map((s,i)=>{
    const {x,z,kind,n,id}=s
    const y=w.ground(x,z)
    const group=at(w.root,[x,y,z],kind==='glass'?0:i*.61)
    const {base,fruit,level}=kind==='reed'?reeds():kind==='sunplum'?plum():shard(id==='shell')
    const title=itemName[kind]
    group.name=title+' · '+id
    base.build(group)
    const crop=fruit.build(group)
    crop.name=title
    const anchor=at(group,[0,level*.76,0])
    anchor.name=(kind==='glass'?'Collect sea glass':kind==='reed'?'Gather salt reed':'Pick a sunplum')
    const point=anchor.getWorldPosition(V()),eye=w.camera.position
    if(kind!=='reed')bounds.block(x,z,id==='shell'?.41:.288)

    // The burst is a tiny eight-pointed reflection in the camera plane.
    // Its centre is fixed relative to the fruit, even on a steep bank.
    const marks=new Draw()
    for(let j=0;j<16;j++){
      const a=j*Math.PI/8,b=(j+1)*Math.PI/8
      const r=(k:number)=>k%4===0?.082:k%2===0?.044:.015
      const h=marks.add(V(),0xfffff4)
      marks.add(V(Math.cos(a)*r(j),Math.sin(a)*r(j),0),0xfce58e)
      marks.add(V(Math.cos(b)*r(j+1),Math.sin(b)*r(j+1),0),0xfff1b4)
      marks.indices.push(h,h+1,h+2)
    }
    const glint=marks.build(group,'sun',false,false)
    const local=group.quaternion.clone().invert()
    let left=0,focus=false
    const available=()=>left<=0&&point.distanceToSquared(eye)<3.27*3.27
    w.addAction({anchor,radius:.52,reach:3.27,enabled:available,focus:active=>{focus=active},
      use(){
        if(!available()||!bag.acquire(kind,n))return
        left=cycle
        focus=false
        w.sound('chime',point)
        picked(s)
      }})
    const update:Update=(t,dt,eye)=>{
      if(left>0)left=Math.max(0,left-dt)
      const visible=point.distanceToSquared(eye)<57**2
      group.visible=visible
      if(!visible)return
      const age=cycle-left,calm=reduced()
      const pluck=left>0&&!calm&&age<.32
      crop.visible=left===0||pluck
      crop.position.y=pluck?age*.88:0
      crop.scale.setScalar(pluck?1-smooth(.08,.32,age):1)
      crop.rotation.z=calm||kind==='glass'?0:(kind==='reed'?.058:.018)*Math.sin(t*2.94+i)
      const gleam=(1+Math.cos(3.88*t+i*1.24))*.5
      glint.visible=left===0
      glint.position.set(.075,level+.06,0)
      glint.quaternion.multiplyQuaternions(local,w.camera.quaternion)
      glint.scale.setScalar(calm?(focus?1.3:.78):(focus?1.16:.49)+gleam**4*.91)
    }
    function restore(age?:unknown){
      left=typeof age==='number'&&Number.isFinite(age)&&age>=0&&age<=cycle?age:0
      focus=false
    }
    return {s,update,restore,get left(){return left}}
  })
  const tick:Update=(t,dt,p)=>{for(const b of branches)b.update(t,dt,p)}
  const record=()=>Object.fromEntries(branches.filter(b=>b.left>0).map(b=>[b.s.id,b.left]))
  function restore(value?:unknown){
    const ages=value&&typeof value==='object'?value as Record<string,unknown>:{}
    for(const b of branches)b.restore(ages[b.s.id])
  }
  function find(k:Find){
    let best:Source|undefined,arrival=Infinity,nearest=Infinity
    const p=w.camera.position
    for(const {s,left} of branches)if(s.kind===k){
      // Growth continues during travel. Estimate a walk to within arm's
      // reach, favouring a ripe patch when the difference is marginal.
      const walk=(Math.hypot(s.x-p.x,s.z-p.z)-2.5)/3.12
      const seconds=Math.max(left,walk)+(left>0?1:0)
      if(seconds<arrival||seconds===arrival&&walk<nearest){best=s;arrival=seconds;nearest=walk}
    }
    return best!
  }
  return {tick,record,restore,find}
}
