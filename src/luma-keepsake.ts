import type {Group} from 'three'
import {Draw,V,at,material} from './shape.ts'
import {TAU,smooth} from './math.ts'
import {mount} from './settlement-craft.ts'
import {skyPhase} from './atmosphere.ts'
import {lumaY,type LumaLot} from './luma-plan.ts'
import type {Update,World} from './world.ts'
import type {Stories} from './luma-keepsake-kit.ts'
import {avenue} from './luma-keepsake-avenue.ts'
import {courts} from './luma-keepsake-courts.ts'
import {north} from './luma-keepsake-north.ts'
import {south} from './luma-keepsake-south.ts'

const stories:Stories={...avenue,...courts,...north,...south}
const duration=4.2

// Called once as a street interior comes into range. Only the house the
// visitor is standing in can perform. Nothing is taken from the household.
export function keepsake(w:World,home:Group,a:LumaLot,id:number,reduced:()=>boolean,tell:(text:string)=>void):Update{
  const [label,cue,story,draw]=stories[a.name]
  const table=at(home,[-1.52,.85,0],Math.PI/2)
  table.name='Keepsake '+id+' · '+a.name
  const anchor=at(table,[0,.34,0])
  anchor.name=label
  const target=V(a.x-1.52*a.face,lumaY+1.19,a.z)
  const finish=material('paint')
  const base=new Draw(),motions:Array<(u:number,open:number,turn:number)=>void>=[]
  draw(base,(pivot,build,pose,lit=false)=>{
    const part=at(table,pivot)
    const d=new Draw()
    build(d)
    const m=mount(part,d,lit?'sun':finish,label,false,false)
    motions.push((u,open,turn)=>pose(m,u,open,turn))
  })
  if(base.count)mount(table,base,finish,a.name,false,false)
  function sample(u:number){
    const open=smooth(0,.33,u)*(1-smooth(.67,1,u))
    const turn=TAU*smooth(.015,.985,u)
    for(const pose of motions)pose(u,open,turn)
  }
  sample(0)
  let elapsed=duration,focus=false
  const enabled=()=>{
    const p=w.camera.position
    return Math.abs(p.x-a.x)<a.w/2-.14&&Math.abs(p.z-a.z)<a.d/2-.14&&Math.abs(p.y-target.y)<1.65
  }
  const direction=V(),ray=V(),reach=2.38,radius=.4
  w.addAction({anchor,label,radius,reach,enabled,focus:on=>{focus=on},use(){
    if(elapsed<duration||!enabled())return
    const dist=ray.subVectors(target,w.camera.position).length()
    const along=ray.dot(w.camera.getWorldDirection(direction))
    if(dist>reach||along<0||dist*dist-along*along>(radius+.36*dist)**2)return
    elapsed=0
    tell(story)
    w.sound(cue,target)
  }})
  return (_time,dt,eye)=>{
    if(Math.abs(eye.x-a.x)>a.w/2||Math.abs(eye.z-a.z)>a.d/2){
      if(elapsed<duration){elapsed=duration;sample(0)}
      return
    }
    const night=smooth(.48,1,skyPhase.value)
    const gain=1+(focus?.23:0)
    finish.color.setRGB(gain*(1+night*3),gain*(1+night*1.9),gain*(1+night*.72))
    if(elapsed===duration)return
    elapsed=Math.min(duration,elapsed+dt)
    // The still version holds the revealing pose instead of spinning or swaying.
    sample(elapsed===duration?0:reduced()?.41:elapsed/duration)
  }
}
