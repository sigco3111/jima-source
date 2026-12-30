import type {Vector3} from 'three'
import {Draw,col,tint} from './shape.ts'

type Glazier={paint:Draw,lamp:Draw}
type Plane=(u:number,v:number,d:number)=>Vector3
const {cos,sin,PI}=Math
const wicks=[0xeaba7f,0xf1ac59,0xead491,0xffbc72]
const glass=[0x77beba,0x709fce,0x77bea4,0x8ab3c2]

// The reflected canopy, its sunlit rim and the sky share one continuous
// skin. Neighbouring panels pick up the same sweep, with a small jog at
// the leading where the hand-blown glass changes thickness.
export function washPane(h:Glazier,id:number,bay:Plane,i:number,count:number,dice:number,lit:boolean){
  const sky=col(glass[id]),foot=col(wicks[id]),shade=col(0x23334b)
  const tinting=.73+.27*dice
  const horizon=(u:number)=>{
    const x=(i+u)/count
    return .504+.068*sin(5.1*x+id)+.037*cos(11*x)+.024*(dice-.49)
  }
  h.paint.sheet(2,4,(u,v)=>{
    const y=v===.25?.313:v===.5?horizon(u):v===.75?horizon(u)+.024:v
    return bay(u,y,0)
  },(u,v)=>{
    const tone=v===0?shade:v===.25?foot.clone().lerp(sky,.46):
      v===.5?shade.clone().lerp(sky,.15):v===.75?sky:shade
    return tint(tone,tinting*(.63+.26*sin(PI*u)+.17*u)*(v===.25?.44:1))
  })
  // One streak of light crosses the entire bay and splits at the joints.
  // A shorter sliver follows the streak on the sunward side of the glass.
  const flash=(u:number)=>.535+.201*(i+u)/count+.016*dice
  if(dice>.16)h.paint.sheet(1,1,(u,v)=>bay(u,flash(u)+(.025-.022*(i+u)/count)*v,.008),
    (u,v)=>tint(0xceede9,.49+.173*dice-.239*(i+u)/count-.106*v))
  if(dice>.57&&i<count/2)h.paint.sheet(1,1,(u,v)=>{
    const x=.044+.823*u
    return bay(x,flash(x)+.037+.009*v*(1-.83*u),.008)
  },(u,v)=>tint(0xf0fff9,.93-.562*u-.081*v))
  // Light ends behind the muntin instead of halfway down a lower pane.
  if(lit)h.lamp.sheet(2,2,(u,v)=>bay(u,.318*v,.007),(u,v)=>
    tint(wicks[id],tinting*(.237+.29*sin(PI*v)+.223*v+.092*cos(5*(i+u)/count))*(.74+.254*sin(PI*u))))
}

// Salvaged coloured offcuts, copper-foiled into the narrow lights above
// the shop windows. Each motif meets the same two horizontal glazing bars.
export function fanlight(h:Glazier,id:number,bay:Plane,i:number){
  const enamel=[0x37b6b0,0x568ed8,0x89cd75,0xe8804a][id]
  const line=(u:number)=>{
    const x=i%2?1-u:u
    if(id===0)return .874+.05*cos(PI*x)+.029*sin(PI*x)
    if(id===1)return .955-.139*(1-Math.abs(2*x-1))
    if(id===2)return .793+.139*sin(PI*x)
    return .954-.153*x
  }
  const cuts=id===3?1:4
  h.paint.sheet(cuts,1,(u,v)=>bay(u,line(u)+(1-line(u))*v,.009),
    (u,v)=>tint(enamel,(1.058-.73*v)*(.843+.25*sin(PI*u))))
  h.paint.sheet(cuts,1,(u,v)=>bay(u,line(u)+.011*(v-.5),.013),
    (_,v)=>v?0xffdf87:0xa95025)
  if(id===2)return
  const x=id===1?.5:i%2?.257:.743,y=line(x)
  // Gold lozenge at the low point of the cut, with two bright facets.
  for(const s of [-1,1]){
    const a=h.lamp.add(bay(x,y-.026,.017),0xc67936)
    const b=h.lamp.add(bay(x+.072*s,y,.017),s<0?0xffc254:0xffebb2)
    const c=h.lamp.add(bay(x,y+.026,.017),0xffe5a5)
    h.lamp.indices.push(a,s<0?c:b,s<0?b:c)
  }
}
