import {Draw,at,V,tint,material} from './shape.ts'
import {TAU} from './math.ts'
import {mount} from './settlement-craft.ts'
import {Field,fence,grain,flowers,gardenWalk,ray,offset,sprig,oak,jade,straw,ivory} from './fields-bed.ts'
import {orchard} from './fields-orchard.ts'
import {shelter} from './fields-loft.ts'
import {fieldStops,fieldBeds,fieldRails} from './fields-plan.ts'
import {groveHorizon} from './grove-horizon.ts'
import type {World,Update} from './world.ts'
import type {Boundaries} from './walk.ts'
import type {Group,Texture} from 'three'

/** Reed pods strung along the harvest porch rattle as a hand brushes
 * them. Let a second stroke start from the current angle and velocity. */
function seedRattle(w:World,root:Group,f:Field,site:typeof fieldStops[number]){
  const {x,z,depth:d}=site
  const y=f.height(x,z)+2.63
  const pivot=at(root,[x+1.23,y,z+d])
  const spot=at(pivot,[0,-.81,0])
  const draw=new Draw()
  // The split husks swell below the cord, then narrow into a dark tip.
  // Paint the binding directly on each rib so it follows the entire pod.
  const husk=[0,.094,.27,.428,.449,.516,.54,.728,.867,1]
  const ribs=f.small?10:14
  for(let i=0;i<6;i++){
    const q=i*2.399
    const p=ray(V(),q,.126,-.51-i*.075)
    draw.stroke([[0,.14,0],ray(V(),q,.12,-.28),p],.011,straw,4,3,1,false)
    const rind=i%2?0xfb7232:0xffc45c
    draw.sheet(ribs,9,(u,v)=>{
      const t=husk[Math.round(v*9)],a=u*TAU+q+.23*t
      const tie=t>=.449&&t<=.516
      const radius=(t===1?0:Math.sin(Math.PI*t)**.67)*(.122-.058*t)
      return ray(p,a,radius*(tie?1.055:1+.059*Math.cos(u*ribs*Math.PI)),t*.317-.166)
    },(u,v)=>{
      const j=Math.round(v*9)
      const dye=j===4||j===5?ivory:j===3||j===6?0xe28e3c:j===1?0xb7542c:rind
      return tint(dye,.89+.47*v+.192*Math.cos(u*ribs*Math.PI))
    })
    draw.stroke([offset(p,0,-.15,0),offset(p,0,-.199,0)],[.016,.008],oak,5,1)
    draw.egg(offset(p,0,-.209,0),[.022,.029,.022],straw,6,3)
    for(let k=-1;k<=1;k++)sprig(draw,offset(p,0,.143,0),q+k*.8,k?.113:.169,k?-.066:.013,.04,jade,k?0x7a942d:0xb0cb4a)
  }
  const rattle=material('paint')
  mount(pivot,draw,rattle,'Dry seed pods')
  let angle=0,speed=0,pulse=0
  w.addAction({anchor:spot,label:'Brush the seed pods',radius:.257,reach:2.24,
    use(){
      speed=speed>0?-2.85:2.85
      pulse=1
      w.sound('flutter',spot.getWorldPosition(V()))
    }})
  return (time:number,dt:number,calm:boolean)=>{
    // Damped spring in closed form. Bound the response even after an interruption.
    const a=angle,b=(speed+2.5*a)/8,s=Math.sin(dt*8),c=Math.cos(dt*8),k=Math.exp(-2.5*dt)
    angle=k*(a*c+b*s)
    speed=8*k*(b*c-a*s)-2.5*angle
    pulse=Math.max(0,pulse-dt*2.6)
    pivot.rotation.z=calm?0:angle+.021*Math.sin(time*1.84+x)
    pivot.rotation.x=calm?0:.41*angle+.032*Math.sin(time*1.56+z)
    if('emissive' in rattle)rattle.emissive.setRGB(.26*pulse,.091*pulse,.019*pulse)
  }
}

/** Sunfold sits in the saddle between the two outcrops above Windwood. */
export function villageFields(w:World,bounds:Boundaries,small:boolean,calm:()=>boolean,crown?:Texture):Update{
  const root=at(w.root)
  root.name='Sunfold fields'
  const f=new Field(w.ground,small,crown)
  const pods=fieldStops.map(site=>{
    shelter(f,site)
    return seedRattle(w,root,f,site)
  })
  orchard(f)

  // Leave the aisle through the shelter open to the sea and a wide
  // shoulder where Latchback rests.
  for(const [x,z,l,w,across,ripe] of fieldBeds)grain(f,x,z,l,w,across,ripe)
  for(const [x,z,dx,dz] of fieldRails){
    fence(f,x,z,dx,dz)
    for(let j=0;j<4;j++)flowers(f,f.at(x+dx*j/3,z+dz*j/3),small?3:4)
  }
  gardenWalk(f)

  bounds.extend(f.clearance())
  const {breeze,canopy}=f.finish(root)
  const view=groveHorizon(root,small?19:27,small?29:39,
    m=>m.name==='Dry seed pods'?0:m.name==='Sunfold grain'?.144:.233,canopy)
  return (time,dt,eye)=>{
    const quiet=calm()
    breeze(time,quiet)
    if(view(Math.hypot(eye.x-44.9,eye.z+21.2)))for(const tick of pods)tick(time,dt,quiet)
  }
}
