import type {BufferAttribute} from 'three'

/** Relax the underside between the heel and ball once, in the same
 * rest coordinates as the other fitted displacements. The positive
 * height factor preserves contact at zero and keeps the arch open. */
export function settleArch(delta:Float32Array,p:BufferAttribute,use:number[],scale:number){
  const unit=.001*scale
  for(let i=0;i<use.length;i++){
    const id=use[i],y=p.getY(id)/unit
    if(y<=0||y>=43)continue
    const z=p.getZ(id)/unit
    if(z<=0||z>=86)continue
    const a=(z-43)/43,span=1-a*a
    const t=Math.min(1,(43-y)/25),sole=t*t*(3-2*t)
    delta[3*i+1]-=unit*4.8*span*span*sole*y/(y+5)
  }
}
