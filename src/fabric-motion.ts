import {Quaternion,Vector3,type Object3D,type SkinnedMesh} from 'three'
import {clamp,smooth} from './math.ts'
import type {Fit,Joint,PersonPose} from './people.ts'

export type FabricSite={
  eye:Vector3
  reduced?:()=>boolean
  outside?:Object3D
  time?:()=>number
}

const {abs,cos,sin,exp,max}=Math

// The signed wind front shared with the meadow shader. A crest bends
// the grass to the west. Sample at the midpoint of the pose interval.
const gustAt=(t:number,x:number,z:number)=>sin(.74*x-.24*z+2.07*t+sin(.86*z-.49*t))
export function fieldBreeze(t:number,x:number,z:number,gust=gustAt(t,x,z)){
  return .55*gust+.24*sin(1.73*x+.84*z+3.12*t)
}

class Spring {
  value=0
  speed=0
  reset(){this.value=this.speed=0}
  // Closed-form critical damping for a held target. Bounded input keeps
  // the cloth inside its allowance even if the next exposure arrives late.
  // Derivation at https://www.ryanjuckett.com/damped-springs/
  step(target:number,dt:number,rate:number,decay:number){
    const gap=this.value-target
    const lead=(this.speed+rate*gap)*dt
    this.value=target+(gap+lead)*decay
    this.speed=(this.speed-rate*lead)*decay
  }
}

/** Travel, turn and the same two waves as the meadow, in the wearer's frame.
 * The three state variables describe the loose edge, never the body's bones. */
export class FabricMotion {
  private lateral=new Spring()
  private forward=new Spring()
  private turn=new Spring()
  private time=NaN
  private x=0
  private z=0
  private angle=0
  get cross(){return this.lateral.value}
  get along(){return this.forward.value}
  get twist(){return this.turn.value}

  reset(){
    this.time=NaN
    this.lateral.reset()
    this.forward.reset()
    this.turn.reset()
  }

  step(t:number,dt:number,x:number,z:number,yaw:number,air=1){
    const age=t-this.time,dx=x-this.x,dz=z-this.z
    if(age===0&&dx===0&&dz===0&&yaw===this.angle)return
    const jump=!(age>0&&age<=.21)||dt<=0||dx*dx+dz*dz>.8*.8
    if(jump)this.reset()
    const spin=yaw-this.angle
    this.time=t;this.x=x;this.z=z;this.angle=yaw
    // After loading or crossing a threshold the first frame only locates
    // the new anchor. A discontinuity is never interpreted as a gust.
    if(jump)return
    const at=t-.5*age,mx=x-.5*dx,mz=z-.5*dz
    const gust=gustAt(at,mx,mz),breeze=fieldBreeze(at,mx,mz,gust)
    const wx=air*(-.27-.95*breeze)-.45*dx/age
    const wz=air*.51*gust-.45*dz/age
    const delta=Math.atan2(sin(spin),cos(spin)),angle=yaw-.5*delta
    const c=cos(angle),s=sin(angle),rate=14,decay=exp(-rate*age)
    this.lateral.step(clamp(c*wx-s*wz,-1,1),age,rate,decay)
    this.forward.step(clamp(s*wx+c*wz,-1,1),age,rate,decay)
    this.turn.step(clamp(-delta/(4*age),-1,1),age,rate,decay)
  }
}

// Reuse the two otherwise unweighted coat controls on these cuts. The
// assigned vertices include their existing lining, trim and stitching.
// The original sleeve, cap, neck, skin and trouser channels stay untouched.
function bind(mesh:SkinnedMesh,start:number,style:number,k:number,hip:Joint,chest:Joint,
              ribs:Joint,panels:Joint[],thighs:Joint[]){
  const {position,skinIndex,skinWeight}=mesh.geometry.attributes
  let breath=0
  for(let i=start;i<position.count;i++){
    if(style===6){
      // Only the keeper's mantle has all four of these channels. Its
      // entire cut follows a common fraction of the breathing scale.
      if(skinIndex.getX(i)!==chest.slot||skinIndex.getY(i)!==ribs.slot||!skinIndex.getW(i))continue
      const rest=skinWeight.getX(i)+skinWeight.getY(i)
      breath=skinWeight.getY(i)/rest
      const front=smooth(-.104,.104,position.getZ(i)/k)
      skinIndex.setXY(i,panels[0].slot,panels[1].slot)
      skinWeight.setXY(i,rest*(1-front),rest*front)
    }else{
      // The weather coat already follows the two thighs at its knitted
      // hem. Duplicate that frame on the coat side of the seam only.
      if(skinIndex.getX(i)!==hip.slot||skinIndex.getY(i)!==thighs[0].slot||
         skinIndex.getZ(i)!==thighs[1].slot)continue
      skinIndex.setY(i,panels[0].slot)
      skinIndex.setZ(i,panels[1].slot)
    }
  }
  return breath
}

/** One binding pass at construction. Two panel frames per pose. */
export function fabricMotion(mesh:SkinnedMesh,start:number,style:number,f:Fit,hip:Joint,chest:Joint,
                             panels:Joint[],root:Object3D,site:FabricSite){
  if(style<6||style>9)return
  const bone=(name:string)=>mesh.skeleton.getBoneByName(name) as Joint
  const ribs=bone('Rib cage'),thighs=[bone('Hip -1'),bone('Hip 1')]
  const k=f.scale,edge=style===8?[bone('Skort back'),bone('Skort front')]:panels
  const breath=style===6||style===9?bind(mesh,start,style,k,hip,chest,ribs,panels,thighs):0
  const spring=new FabricMotion()
  const pivot=new Vector3(),offset=new Vector3(),q=new Quaternion()
  return (t:number,dt:number,pose:PersonPose)=>{
    const {x,z}=root.position
    const r=(site.eye.x-x)**2+(site.eye.z-z)**2
    const active=r<18*18&&!pose.tPose&&!pose.fit&&!pose.study&&!site.reduced?.()
    if(active)spring.step(site.time?.()??t,dt,x,z,root.rotation.y,
      site.outside&&root.parent!==site.outside?0:1)
    else spring.reset()
    // Leave the leg solver the entire fold on a deep squat. Hold no
    // spring energy off camera. The near field fades over ten metres.
    const bend=max(pose.beat?.crouch??0,(hip.rest.y-hip.position.y)/(.30*k))
    const amount=active?smooth(18*18,8*8,r)*smooth(.74,.09,bend):0
    const across=amount*spring.cross,along=amount*spring.along,turn=amount*spring.twist
    for(let i=0;i<2;i++){
      const sign=i?1:-1,p=edge[i]
      if(style===6){
        // Pivot the leaves about the matching point under the collar.
        // Both faces can lift outwards. Neither can blow into the chest.
        const up=.008*max(0,sign*along)+.004*abs(across)+.001*abs(turn)
        const tilt=.0024*across+sign*.0016*turn
        q.set(-.5*sign*up,0,.5*tilt,1).normalize()
        p.quaternion.copy(ribs.quaternion).multiply(q)
        p.scale.setScalar(1).lerp(ribs.scale,breath)
        pivot.set(0,f.hip+.466*k,sign*.115*k)
        offset.subVectors(pivot,ribs.rest).multiply(p.scale).applyQuaternion(ribs.quaternion)
        p.position.subVectors(p.rest,pivot).multiply(p.scale).applyQuaternion(p.quaternion)
          .add(offset).add(ribs.position)
      }else if(style===8){
        // The wrap follows the leading knee. Apply lift in this tilted
        // frame, leaving the side pleats on the underlying leg controls.
        const shift=.009*across+sign*.006*turn
        const open=.013*max(0,sign*along)+.008*abs(across)+.004*abs(turn)
        offset.set(shift,.26*open,sign*open).applyQuaternion(p.quaternion)
        p.position.addScaledVector(offset,k)
      }else{
        // The two short jackets differ in how much weight their hems
        // hand off to the legs. Spread the front and rear together so a
        // shift towards one face keeps the opposite face over the shorts.
        if(style===9)p.put(thighs[i].position,thighs[i].quaternion)
        const gain=style===7?2.2:1
        const side=max(0,sign*across),pull=along-sign*turn*.54
        p.position.x+=k*sign*.009*gain*side
        p.position.y+=k*.004*gain*(abs(pull)+side)
        p.position.z+=k*.005*gain*pull
        p.scale.z=1+gain*(.054*abs(pull)+.023*side)
      }
    }
  }
}
