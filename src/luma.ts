import {at,material} from './shape.ts'
import {skyPhase} from './atmosphere.ts'
import {glaze,type Art} from './paint.ts'
import {Marks,lathe,plum,ivory,copper,sea} from './luma-draw.ts'
import {lumaBeds,lumaPlan,lumaY,lumaHalls,screens,resetLumaScreens} from './luma-plan.ts'
import {sliding} from './luma-threshold.ts'
import {workshops} from './luma-workshops.ts'
import {crown,gate,street} from './luma-crown.ts'
import {workroom} from './luma-halls.ts'
import {house} from './luma-houses.ts'
import {gateShade,wallShade} from './luma-shade.ts'
import {orchardTree} from './garden-tree.ts'
import type {World,Update} from './world.ts'

/** Four streets of work and shelter around the open rain crown. */
export function luma(w:World,reduced:()=>boolean,tell:(text:string)=>void=()=>{},art?:Art):Update{
  const city=at(w.root,[0,lumaY,0])
  city.name='Luma'
  const finish=material('paint'),glow=material('sun')
  const visits=lumaHalls.map((_,id)=>workroom(w,city,id,reduced))
  resetLumaScreens()
  for(const p of screens)visits.push(sliding(w,city,p,reduced))
  visits.push(workshops(w,city,reduced,tell,root=>{if(art)glaze(root,art)}))
  const bands:{x:number,z:number,r:number,part:{visible:boolean}}[]=[]
  function block(name:string,b:Marks,x:number,z:number,far=158,near=48){
    const root=at(city)
    root.name=name
    bands.push({x,z,r:far,part:root})
    for(const d of [b.mass,b.trim,b.lamp]){
      if(!d.count)continue
      const light=d===b.lamp
      const mesh=d.build(root,light?glow:finish,!light&&d!==b.trim&&b!==streets,!light)
      mesh.name=name+(light?' · lamps':d===b.mass?' · skyline':' · facing')
      if(d!==b.mass)bands.push({x,z,r:light?near+28:near,part:mesh})
    }
  }
  const streets=new Marks(),rain=new Marks()
  street(streets);crown(rain)
  block('Inlaid streets',streets,220,-34.5,148)
  block('Rain crown',rain,220,-34.5,338,79)
  for(const east of [false,true]){
    const b=new Marks()
    gate(b,east)
    gateShade(b,east)
    block(east?'Dawn arch':'Haven gate',b,east?274:168,-34.5,189,73)
  }
  // Keep the front surfaces at mid distance. Fine mullions, copperwork
  // and flowers appear only on the street and the next one beyond it.
  for(const x of [177,206,235,264])for(const z of [-69,-48,-21,1]){
    const here=(u:number,v:number)=>Math.abs(u-x)<14.5&&(z===-69?v< -60:z===-48?v>=-60&&v< -34.5:z===-21?v>=-34.5&&v< -9:v>=-9)
    const b=new Marks()
    for(const a of lumaPlan)if(here(a.x,a.z)){
      house(b,a)
      wallShade(b,a)
    }
    for(const [u,v] of lumaBeds)if(here(u,v)){
      lathe(b.mass,u,0,v,[[.97,0],[.97,.45],[1,.49],[1,.59],[.83,.59],[.81,.51],[.001,.51]],
        (s,t)=>t<.29?sea:t<.56?copper:t<.73?ivory:plum,9)
      const from=b.mass.pos.length
      orchardTree(b.mass,u,.51,v,Math.round(u*1147+17*v))
      // Prune the narrow avenue beds below nearby eaves.
      if(v< -55||v> -14||u===171.3||u===233)for(let i=from;i<b.mass.pos.length;i+=3){
        b.mass.pos[i]=u+(b.mass.pos[i]-u)*.51
        b.mass.pos[i+1]=.51+(b.mass.pos[i+1]-.51)*.68
        b.mass.pos[i+2]=v+(b.mass.pos[i+2]-v)*.51
      }
    }
    block('Luma '+x+' / '+z,b,x,z)
  }
  return (time,dt,eye)=>{
    const x=eye.x,z=eye.z
    for(const b of bands)b.part.visible=(b.x-x)**2+(b.z-z)**2<b.r*b.r
    glow.color.setScalar(.65+.48*skyPhase.value)
    for(const tick of visits)tick(time,dt,eye)
  }
}
