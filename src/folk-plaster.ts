import {Draw,tint,type Hue} from './shape.ts'
import {smooth} from './math.ts'

// Lime fill is laid between timbers. The side panels, lintel and apron
// share the same height samples, so a wash runs across their joints.
// Bake the sheltered cool strip and reflected light into the street face
// only. Both the indoor lining and the 14 cm reveals remain solid.
export function limePanel(d:Draw,x:number,y:number,width:number,colour:Hue,
  part:'wall'|'apron'|'head'|'door',loft=false){
  const sill=loft?.95:.93,head=loft?2.35:2.24,top=loft?2.764:2.902
  const low=part==='head'?head:part==='door'?2.26:0
  const high=part==='apron'?sill:top
  const left=x-width*.5,right=x+width*.5
  const spread=Math.min(.31,width*.4)
  const columns=width<.28?[left,x,right]:[left,left+spread,right-spread,right]
  const rows=[low,...[.32,.565,sill-.24,sill,head,top-.34].filter(h=>h>low&&h<high),high]
  const n=columns.length-1,m=rows.length-1
  const at=(u:number,v:number)=>[columns[Math.round(n*u)],rows[Math.round(m*v)]]
  d.sheet(n,m,(u,v)=>{
    const [a,h]=at(u,v)
    return [a,y+h,.07]
  },(u,v)=>{
    const [a,h]=at(u,v)
    const edge=1-smooth(.012,.28,Math.min(a-left,right-a))
    const jamb=part==='wall'?edge*smooth(sill-.24,sill,h)*(1-smooth(head,top-.34,h)):0
    const lip=1-smooth(0,.24,Math.abs(h-sill))
    const sillShade=(part==='apron'?1:edge)*lip
    const shade=.33*smooth(top-.62,top-.12,h)+.24*jamb+.19*sillShade+
      .21*(1-smooth(.3,.56,h))
    const c=tint(colour,1.04)
    c.r*=1-1.38*shade
    c.g*=1-1.13*shade
    c.b*=1-.56*shade
    return c
  },(u,v)=>{
    // The village wash darkens UV origins. Carry its coordinates across
    // the whole storey so hidden panel cuts never read as vertical lines.
    const [a,h]=at(u,v)
    return [a+8,h]
  })
  const back=tint(colour,.89),cut=tint(colour,.68)
  d.sheet(1,1,(u,v)=>[right-u*width,y+low+(high-low)*v,-.07],back)
  for(const side of [-1,1]){
    d.sheet(1,1,(u,v)=>[x+side*width*.5,y+low+(high-low)*v,side*(.07-.14*u)],cut)
    d.sheet(1,1,(u,v)=>[left+u*width,y+(side>0?high:low),side*(.07-.14*v)],cut)
  }
}
