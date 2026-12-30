import {TAU,clamp} from './math.ts'

// Angle zero points from the tree to the orchard road. The entrance
// occupies the gap in the circle, so each point has just one footing.
// The roots below the steps and belvedere occupy the full underside.
export const crownleaf={
  x:178,z:35.5,y:5.27,steps:28,rise:.21,
  start:.54,landing:4.72,end:5.94,inner:2.63,outer:4.21,rail:5.11
}
const {x:cx,y:base,z:cz,start,landing,end,inner,outer,rail,rise,steps}=crownleaf
const {abs,atan2,hypot,min}=Math
export const pitch=(landing-start)/steps
export const porchHeight=steps*rise
const angle=(u:number,v:number)=>{
  const a=atan2(u,-v)
  return a<0?a+TAU:a
}
const local=(x:number,z:number)=>abs(x-cx)<6.3&&abs(z-cz)<6.3
// Allow a shoulder's width at the short return rail by the stairs.
const limit=(a:number)=>a<landing+.066?outer:rail

export class LeafWalk {
  // Only fully unfurled leaves carry a visitor.
  count=0
  clear=(x:number,z:number,r:number)=>(x-cx)**2+(z-cz)**2>(6.12+r)**2
  open(x:number,z:number,foot?:number){
    if(!local(x,z))return true
    const u=x-cx,v=z-cz,r=hypot(u,v)
    if(r<inner)return false
    if(r>6.11)return true
    const a=angle(u,v)
    if(a<start||a>end){
      if(a>=end+.1||a<start-.09)return true
      if(a>end)return r>6.11
      return r<=outer||r>5.09
    }
    // A visitor can walk around the root bed. A band along the tips
    // prevents sideways shortcuts from the soil onto an upper step.
    if(r>limit(a))return r>(a<landing-.093?5.09:6.11)
    const n=min(steps,Math.floor((a-start)/pitch)+1)
    return n<=this.count&&(foot===undefined||foot===0||base+n*rise-foot<.277)
  }
  private coord(x:number,z:number,approach=false){
    if(!this.count||!local(x,z))return
    const u=x-cx,v=z-cz,a=angle(u,v)
    if(a<start-(approach?.5*pitch:0)||a>end)return
    const r=hypot(u,v)
    if(r<inner||r>limit(a))return
    const t=(a-start)/pitch
    if(t>=this.count&&this.count<steps)return
    return t
  }
  floor(x:number,z:number){
    const t=this.coord(x,z)
    if(t!==undefined)return base+rise*min(steps,Math.floor(t)+1)
  }
  eye(x:number,z:number){
    const t=this.coord(x,z,true)
    if(t!==undefined)return base+rise*clamp(t+.5,0,this.count)
  }
}
export const leafWalk=new LeafWalk()
