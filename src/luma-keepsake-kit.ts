import type {Mesh} from 'three'
import {V,tint,type Draw,type Point,type Hue} from './shape.ts'
import type {Cue} from './world.ts'
import {box,lathe,plum,cedar,copper,gold,ivory,sea,lagoon} from './luma-draw.ts'
import {line,up,face,arc} from './settlement-craft.ts'
import {TAU} from './math.ts'

export {V,tint,box,lathe,plum,cedar,copper,gold,ivory,sea,lagoon,line,up,face,arc,TAU}
export {lance} from './shape.ts'
export {turn,flower} from './luma-draw.ts'
export {smooth} from './math.ts'
export const {sin,cos,PI}=Math
export const red=0xed5240,leaf=0x77b03e,blue=0x524fad,mint=0xa0f8e3,rose=0xff8a99

// Each articulated piece has one batched geometry. Animate relative to the
// specified pivot, with phase [0,1], a held open amount and one eased turn.
export type Pose=(mesh:Mesh,phase:number,open:number,turn:number)=>void
type Piece=(pivot:Point,draw:(d:Draw)=>void,pose:Pose,lit?:boolean)=>void
export type Stories=Record<string,[label:string,cue:Cue,story:string,draw:(fixed:Draw,piece:Piece)=>void]>

export function bead(d:Draw,x:number,y:number,z:number,r:number,c:Hue){
  d.egg([x,y,z],[r,r,r],c,8,6)
}
export function disc(d:Draw,x:number,y:number,z:number,r:number,h:number,c:Hue){
  lathe(d,x,y,z,[[0,0],[r*.95,0],[r,h*.25],[r,h*.8],[r*.95,h],[0,h]],c,12)
}
export function bowl(d:Draw,x:number,y:number,z:number,r:number,h:number,c:Hue,fill?:Hue){
  lathe(d,x,y,z,[[0,0],[r*.49,0],[r*.84,h*.48],[r,h],[r*.92,h],[r*.79,h*.5],[0,h*.18]],c,14)
  d.ring([x,y+h,z],up,r*.97,.012,gold,14,4)
  if(fill)disc(d,x,y+h*.819,z,r*.87,h*.066,fill)
}
export function frame(d:Draw,w:number,h:number,z=0){
  box(d,0,.04,z,w+.18,.08,.42,plum)
  box(d,0,.087,z,w+.14,.022,.38,copper)
  for(const s of [-1,1]){
    box(d,s*w/2,h*.5,z,.066,h,.074,cedar)
    disc(d,s*w/2,h,z,.063,.055,gold)
  }
  box(d,0,h-.055,z,w+.20,.079,.10,plum)
}
export function cloud(d:Draw,x:number,y:number,z:number,r:number,c:Hue){
  d.egg([x,y,z],[r,r*.32,r*.42],c,10,6)
  bead(d,x-r*.27,y+r*.19,z,r*.44,c)
  bead(d,x+r*.31,y+r*.1,z,r*.36,c)
}
export function sail(d:Draw,x:number,y:number,z:number,w:number,h:number,c:Hue){
  d.sheet(6,6,(u,v)=>[x+w*(u-.5)*(1-v*.91),y+v*h,z+w*.27*sin(PI*u)*sin(PI*v)],
    (u,v)=>tint(c,.7+.32*v+.21*sin(PI*u)))
  line(d,[[x-w*.52,y,z],[x+w*.52,y,z]],.014,cedar)
}
export function star(d:Draw,x:number,y:number,z:number,r:number,c:Hue){
  for(let i=0;i<5;i++){
    const a=TAU*i/5
    d.sheet(2,2,(u,v)=>{
      const w=(u-.5)*(v===.5?.8:v===0?.14:.025)*r
      return [x+sin(a)*v*r+cos(a)*w,y+cos(a)*v*r-sin(a)*w,z+r*(1-v)*(.07+.18*sin(PI*u))]
    },(u,v)=>tint(c,.66+.35*v+.19*u))
  }
  bead(d,x,y,z+.18*r,r*.18,ivory)
}
