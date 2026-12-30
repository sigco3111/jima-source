import {Quaternion,Vector3} from 'three'
import {mix,smooth} from './math.ts'
import type {Joint} from './people.ts'
import {watchCurves} from './watch-curves.ts'
import {keiCurves} from './kei-curves.ts'

const xAxis=new Vector3(1,0,0)
const release=.52

/** One respectful nod after “Good watch.”. Feet, heading and the world's
 * navigation root stay with the live resident. The source bows deeply,
 * so reduce its pitch and pelvis displacement together for a farewell. */
export class WatchBow {
  readonly duration:number
  readonly gratitude:boolean
  private curves:number[][]
  age=0
  private fade=0
  private weight=0
  private key=new Float64Array(14)
  private turn=new Quaternion()
  private arc=new Quaternion()
  private ray=new Vector3()
  private target=new Vector3()

  constructor(kind:'bow'|'gratitude'='bow'){
    this.gratitude=kind==='gratitude'
    this.curves=this.gratitude?keiCurves:watchCurves
    this.duration=this.gratitude?3.6:2.6
  }

  // Advance on the simulation clock even when a far pose is deferred.
  // Keep the movement beneath the blend running during an interruption.
  step(dt:number,interrupt:boolean){
    this.age+=dt
    if(interrupt||this.fade>0)this.fade+=dt
    const remaining=Math.min(this.duration-this.age,this.fade>0?release-this.fade:Infinity)
    // Kei can still be lowering the original wave on a quick answer.
    this.weight=smooth(0,this.gratitude?.68:.49,this.age)*smooth(0,release,remaining)
    const frame=Math.min(1,this.age/this.duration)*(this.curves.length-1)
    const a=Math.min(Math.floor(frame),this.curves.length-2)
    for(let i=0;i<this.curves[a].length;i++)
      this.key[i]=.001*mix(this.curves[a][i],this.curves[a+1][i],frame-a)
    return Math.max(0,remaining)
  }
  root(hip:Joint,scale:number){
    const blend=this.weight*(this.gratitude?1:.43)*scale
    hip.position.y+=this.key[0]*blend
    hip.position.z+=this.key[1]*blend
  }
  bend(joint:{quaternion:Quaternion},key:2|3){
    joint.quaternion.multiply(this.turn.setFromAxisAngle(xAxis,this.key[key]*this.weight*(this.gratitude?1:.43)))
  }
  // Aim the two hanging segments in actor space. Preserve twist, wrist
  // orientation relative to the forearm, and this outfit's own lengths.
  private segment(from:Joint,to:Joint,i:number){
    if(this.gratitude)this.target.fromArray(this.key,i).normalize()
    else{
      const x=this.key[i],z=this.key[i+1]
      this.target.set(x,-Math.sqrt(1-x*x-z*z),z)
    }
    this.ray.set(0,-1,0).applyQuaternion(from.quaternion)
    this.arc.setFromUnitVectors(this.ray,this.target)
    this.turn.identity().slerp(this.arc,(this.gratitude?1:.84)*this.weight)
    from.quaternion.premultiply(this.turn)
    to.position.subVectors(to.rest,from.rest).applyQuaternion(from.quaternion).add(from.position)
  }
  arm(side:number,shoulder:Joint,elbow:Joint,wrist:Joint){
    if(!this.weight)return
    if(this.gratitude){
      // The other hand still belongs to live dialogue and can gesture.
      if(side>0)return
      this.segment(shoulder,elbow,4)
      this.segment(elbow,wrist,7)
      wrist.quaternion.slerp(this.turn.fromArray(this.key,10).normalize(),this.weight)
      return
    }
    const i=side<0?4:8
    this.segment(shoulder,elbow,i)
    this.segment(elbow,wrist,i+2)
    wrist.quaternion.premultiply(this.turn)
  }
}
