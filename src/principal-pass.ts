import {passHeading} from './folk-pass.ts'
import {apart,type Place} from './lanes.ts'
import {smooth} from './math.ts'

export type Pedestrian=Place&{y:number,yaw:number,pace:number,visible?:boolean}

// Derive motion from the feet rather than the view direction. A turn,
// restore or authoring camera cut must never send someone diving aside.
export function footTraffic(){
  let fresh=true
  return {x:0,y:0,z:0,r:.291,yaw:0,pace:0,
    track(eye:Place&{y:number},dt:number){
      const dx=eye.x-this.x,dz=eye.z-this.z
      const speed=dt>0&&!fresh?Math.hypot(dx,dz)/dt:0
      this.pace=speed<.16||speed>6.5?0:speed
      this.yaw=Math.atan2(dx,dz)
      this.x=eye.x;this.y=eye.y-1.485;this.z=eye.z
      fresh=false
    }}
}

// The path still owns each checkpoint. Only deflect the next footfall
// if both that step and the leg back to the checkpoint remain walkable.
export function passingStep(a:Place&{y:number},next:Place,speed:number,dt:number,
  peers:readonly Pedestrian[],state:{steer:number},walkable:(p:Place)=>boolean){
  const heading=Math.atan2(next.x-a.x,next.z-a.z)
  const desired=passHeading(a,heading,speed,peers)
  state.steer+=(desired-state.steer)*(1-Math.exp(-10*dt))
  const distance=apart(a,next),turn=state.steer*smooth(.08,.61,distance)
  if(Math.abs(turn)<.004)return next
  const length=Math.min(distance,speed*dt)
  const p={x:a.x+length*Math.sin(heading+turn),z:a.z+length*Math.cos(heading+turn)}
  return walkable(p)?p:next
}

// Someone simply looking at a shopkeeper can come close. A visitor on a
// collision course is different. Pick the nearer free shoulder of the lane.
export function giveWay(a:Place&{y:number},visitor:Pedestrian,walkable:(p:Place)=>boolean){
  if(visitor.pace<.37||Math.abs(a.y-visitor.y)>1.25)return
  const dx=Math.sin(visitor.yaw),dz=Math.cos(visitor.yaw),x=a.x-visitor.x,z=a.z-visitor.z
  const along=x*dx+z*dz,side=x*dz-z*dx
  if(along<.04||along>Math.min(3.2,.59+.76*visitor.pace)||Math.abs(side)>.79)return
  for(const sign of side<0?[-1,1]:[1,-1]){
    const shift=.96*sign-side
    const p={x:a.x+dz*shift+dx*.15,z:a.z-dx*shift+dz*.15}
    if(walkable(p))return p
  }
}
