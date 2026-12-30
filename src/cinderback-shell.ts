import {Group,MultiplyBlending} from 'three'
import {Draw,col,material} from './shape.ts'
import {smooth,TAU} from './math.ts'
import {carapace} from './cinderback-basalt.ts'
import {coat} from './cinderback-coat.ts'
import {garden} from './cinderback-garden.ts'

const {sin,cos}=Math

export function shell(root:Group,heat:Draw){
  // Soft contact under the belly and each weight-bearing claw. These
  // stay legible even in deep shade under the kitchen eaves.
  const shade=new Draw(),wash=material('sun')
  wash.transparent=wash.forceSinglePass=true
  wash.blending=MultiplyBlending
  wash.premultipliedAlpha=true
  wash.depthWrite=false
  function patch(x:number,z:number,a:number,b:number){
    shade.sheet(18,5,(u,v)=>[x+a*cos(u*TAU)*v,.013,z+b*sin(u*TAU)*v],
      (u,v)=>col(0x947881).lerp(col(0xffffff),smooth(.15,1,v)))
  }
  patch(0,0,1.56,1.052)
  patch(-1.126,.652,.656,.624)
  for(const s of [-1,1])for(const f of [-1,1])patch(.89*s,.44*f+.11,.378,.423)
  shade.build(root,wash,false,false).name='Cinderback · contact'
  const d=new Draw()
  coat(d)
  const vents=carapace(d,heat)
  const outline=d.indices.length
  garden(d)
  const shell=d.build(root,'stone')
  shell.name='Cinderback · fired scales'
  function pose(breath:number,near:boolean){
    // Inhale against the stationary oven lining. A 4 mm rise at the
    // highest course keeps every paw grounded and the drawer seated.
    shell.scale.y=1+.00174*breath
    shell.geometry.setDrawRange(0,near?Infinity:outline)
  }
  return {vents,pose}
}
