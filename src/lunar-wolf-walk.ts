import {clamp,mix,smooth,TAU} from './math.ts'
import type {lunarWolf} from './lunar-wolf.ts'
import type {World} from './world.ts'

const {sin,cos,atan2}=Math
const strides=13
// Extra half steps either side let the last hind foot catch up while
// the shoulders are already still in the photograph.
export const circuit=strides+2.5

export function wolfWalk({root,feet}:ReturnType<typeof lunarWolf>,ground:World['ground']){
  const home=root.position.clone(),yaw=root.rotation.y,k=root.scale.x
  const right=cos(yaw),forward=sin(yaw)
  // The long axis runs along the wolf's flank. The path closes behind
  // the animal, leaving the camera side of the clearing open.
  function path(step:number){
    const t=clamp(step-.75,0,strides+1)
    const travel=t<1?.5*t*t:t>strides?strides-.5*(strides+1-t)**2:t-.5
    const a=TAU*travel/strides,side=1.3*(1-cos(a)),along=1.8*sin(a)
    const x=home.x+right*side+forward*along,z=home.z-forward*side+right*along
    return {x,z,angle:yaw+atan2(1.3*sin(a),1.8*cos(a))}
  }
  // A four-beat walk. Each hind paw leads the forepaw on its own side.
  // A footprint is fixed in the world for the entire stance, including
  // the turning part of the route. Sample the sole plane once per print.
  const legs=feet.map(({sole},i)=>{
    const offset=[.75,0,.25,.5][i]
    const prints=Array.from({length:Math.ceil(circuit)+2},(_,j)=>{
      const p=path(j-offset+.3),s=sin(p.angle),c=cos(p.angle)
      const x=p.x+k*(c*sole.x+s*sole.z),z=p.z+k*(c*sole.z-s*sole.x)
      const slope=(u:number,v:number)=>atan2(ground(x+u,z+v)-ground(x-u,z-v),.24)
      return {x,z,y:ground(x,z),angle:p.angle,pitch:-slope(.12*s,.12*c),roll:slope(.12*c,-.12*s)}
    })
    return {offset,prints}
  })
  return (step:number,walk:number)=>{
    const p=path(step),s=sin(p.angle),c=cos(p.angle)
    root.position.set(p.x,ground(p.x,p.z),p.z)
    root.rotation.y=p.angle
    for(let i=0;i<feet.length;i++){
      const {paw,bend,sole,joint}=feet[i],{offset,prints}=legs[i]
      const j=Math.floor(step+offset),a=prints[j],b=prints[j+1]
      const swing=smooth(.6,1,step+offset-j)
      const lift=4*swing*(1-swing)*walk
      const dx=mix(a.x,b.x,swing)-p.x,dz=mix(a.z,b.z,swing)-p.z
      const angle=a.angle-p.angle+atan2(sin(b.angle-a.angle),cos(b.angle-a.angle))*swing
      const y=(mix(a.y,b.y,swing)-root.position.y)/k
      paw.position.set((c*dx-s*dz)/k,y+.087*lift,(s*dx+c*dz)/k)
      paw.rotation.set(mix(a.pitch,b.pitch,swing)+lift*(.36-.52*swing),angle,mix(a.roll,b.roll,swing),'YXZ')
      bend.position.copy(paw.position).sub(sole).multiplyScalar(.59).add(joint)
      bend.position.z+=(i%2?-.044:.041)*lift
      bend.rotation.y=atan2(sin(angle),cos(angle))*.52
    }
  }
}
