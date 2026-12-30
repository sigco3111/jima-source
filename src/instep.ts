import type * as T from 'three'
import type {Fit} from './people.ts'
import {clamp,smooth} from './math.ts'

const {abs,max,min,exp}=Math
const bell=(t:number)=>exp(-t*t)

/** Bake the warm pressure pads and the shade between toes once, in the
 * bind pose. The shared material can follow the skin with no new pass. */
export function tintInstep(g:T.BufferGeometry,p:T.BufferAttribute,use:number[],fit:Fit){
  const {cavity,pigment}=g.attributes
  const mm=1000/fit.scale
  const loops=g.userData.loops as Record<string,number[]>
  const slots=['Hallux','Toe 2','Toe 3','Toe 4','Toe 5']
  // Sample the actual webbing and the next joint on each side. The cut
  // shortens towards the outside, especially between the last two toes.
  const cuts=slots.slice(1).map((toe,i)=>{
    function centre(suffix:string){
      const a=use[loops[slots[i]+' 1'+suffix][2]],b=use[loops[toe+' 1'+suffix][6]]
      return {x:mm*((p.getX(a)+p.getX(b))*.5-fit.leg),y:mm*(p.getY(a)+p.getY(b))*.5,
        z:mm*(p.getZ(a)+p.getZ(b))*.5}
    }
    const root=centre(''),bend=centre(' joint')
    return {...root,dx:bend.x-root.x,reach:bend.z-root.z}
  })
  for(let i=0;i<use.length;i++){
    const src=use[i],y=mm*p.getY(src)
    if(y>124)continue
    const x=mm*(abs(p.getX(src))-fit.leg),z=mm*p.getZ(src)
    let shade=0
    if(z>95){
      for(const cut of cuts){
        const t=(z-cut.z)/cut.reach
        if(t>2.45||t< -1.9)continue
        const q=(x-cut.x-cut.dx*clamp(t,0,1.5))/(3.12-.7*clamp(t))
        const fold=bell(q)*bell((y-cut.y)/(cut.y*.76))
        shade=max(shade,.42*fold*bell((t-.12)/1.47))
      }
    }
    const outside=x>0
    const ball=bell((z-105+.31*x)/23)*smooth(25,1,y)
    const heel=bell((z+28)/28)*bell((y-9)/19)
    const sole=smooth(20,3,y)*smooth(134,112,z)
    const arch=bell((z-40)/34)*bell((x+21)/14)*bell((y-21)/15)
    const ankle=bell((abs(x)-26)/8)*bell((y-(outside?72:86))/13)*bell((z+(outside?8:-1))/19)
    const pit=bell((z+26)/11)*bell((abs(x)-15)/9)*bell((y-70)/17)
    const warmth=.82*heel+.73*ball+.39*ankle
    const lift=.94*sole+.37*arch+.18*ankle
    const r=pigment.getX(i),b=pigment.getZ(i),green=pigment.getY(i)
    pigment.setXYZ(i,
      clamp(r+(.047+.066*(1-r))*warmth+.027*lift),
      clamp(green*(1-.088*warmth)+.031*lift),
      clamp(b*(1-.047*warmth)+.029*lift))
    const ao=.07*pit+.044*arch+.073*bell((y-52)/9)*bell((z+2)/23)*bell((abs(x)-24)/6)
    cavity.setX(i,min(.7,cavity.getX(i)+shade+ao))
  }
}
