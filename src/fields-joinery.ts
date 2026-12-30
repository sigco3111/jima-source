import {TAU} from './math.ts'
import {V,tint} from './shape.ts'
import {Field,offset,umber,ivory,oak,straw} from './fields-bed.ts'
import type {fieldStops} from './fields-plan.ts'

const {sin,cos,PI}=Math
const copper=0xcf753c,water=0x287b79

// Two laminated bows growing out of the posts. Keep the spring low by
// the work benches, with more than two metres above the picking aisle.
export function joinery(f:Field,plot:typeof fieldStops[number]){
  const {x,z,rise,width:w,depth:d}=plot
  const {wood,paint}=f
  const y=f.height(x,z)+rise
  for(const end of [-1,1]){
    const point=(u:number,h:number,v:number)=>V(x+u,y+h,z+end*(d+v))
    const bow=(t:number,h:number=0,v:number=0)=>
      point(w*sin(t),-.185-1.02*(1-cos(t))**1.35+h,v)
    const segments=f.small?14:22
    const arch=(h:number,v:number)=>Array.from({length:segments+1},(_,i)=>bow((i/segments-.5)*PI,h,v))
    wood.stroke(arch(0,0),t=>.101+.047*cos(PI*t)**8,
      (u,v)=>tint(0xb55f39,.91+.26*sin(TAU*u)+.1*sin(v*PI)),8,segments)
    for(const face of [-1,1]){
      paint.stroke(arch(.018,.099*face),.027,umber,5,segments)
      paint.stroke(arch(.028,.117*face),.013,straw,4,segments)
      for(const side of [-1,1]){
        // A shallow scroll follows the compression brace into the post.
        const curl=Array.from({length:12},(_,i)=>{
          const a=(i/11)*PI*1.84-PI*.48,r=.208-.174*i/11
          return point(side*(1.862+cos(a)*r),-.345+sin(a)*r,.046*face)
        })
        paint.stroke(curl,t=>.033-.018*t,copper,5,11)
        paint.egg(curl[11],[.045,.045,.028],straw,7,4)
      }
    }
    // Brace collars finish below the arch, clear of the working surface.
    for(const side of [-1,1]){
      const cap=point(w*side,-1.03,0)
      wood.beam(offset(cap,0,-.115,0),offset(cap,0,.112,0),.29,.273,oak)
      for(const h of [-.09,.069]){
        const base=offset(cap,0,h,0)
        paint.beam(base,offset(base,0,.038,0),.308,.287,h<0?copper:straw)
      }
    }
    // The enamel inset repeats the fruit hanging under the eaves. Both
    // faces share a single rounded core passing through the plaster.
    wood.sheet(18,4,(u,v)=>{
      const r=v===0||v===1?0:v===.5?.391:.376
      return point(r*cos(TAU*u),.359+r*sin(TAU*u),v===0||v===1?(v-.5)*.37:(v-.5)*.551)
    },umber)
    for(const face of [-1,1]){
      const at=(a:number,r:number,v:number)=>point(cos(a)*r,.359+sin(a)*r,v*face)
      paint.ring(at(0,0,.142),[0,0,1],.34,.038,copper,16,4)
      paint.sheet(16,2,(u,v)=>at(TAU*u,.327*v,.197-.035*v*v),water)
      paint.egg(at(0,0,.193),[.082,.082,.039],straw,9,4)
      for(let i=0;i<8;i++){
        const a=TAU*i/8
        const k=paint.add(at(a,.079,.201),copper)
        paint.add(at(a-.322,.19,.209),straw)
        paint.add(at(a,.283,.205),ivory)
        paint.add(at(a+.322,.19,.209),straw)
        paint.add(at(a,.209,.23),ivory)
        for(let j=0;j<4;j++)paint.indices.push(k+j,k+(j+1)%4,k+4)
      }
    }
  }
}
