import {Pilot} from './drive.ts'
import {GUARD,HOME,ground,guardian,home,roosts,shellPose,type Pose} from './map.ts'
import {smooth} from './math.ts'
import {cabinLevel} from './walk.ts'

// Version-one saves bound the elapsed time of the former beach walk.
export const walkLength=2.42+10.88+2.77

export class Gait {
  pilot=new Pilot()
  solveLegs=()=>{}
  index=0
  resting=true
  lift=0
  progress=0
  roll=0
  moved=false
  settled=false
  takePearl(){
    this.pilot.board(this.index)
    this.resting=false
  }
  reset(index=0){
    this.pilot.reset()
    this.index=index
    this.resting=true
    this.settled=false
    this.progress=this.lift=this.roll=0
    this.place(roosts[index])
    this.moved=true
    this.solveLegs()
  }
  private place(p:Pose){
    Object.assign(GUARD,p)
    Object.assign(HOME,shellPose(p))
  }
  tick(dt:number,x:number,z:number){
    this.settled=this.moved=false
    const pilot=this.pilot
    // Neither waiting nor a visitor passing by can start a journey.
    if(pilot.parked)return
    if(!cabinLevel(...home.local(x,z))){
      if(pilot.active)pilot.release()
      if(pilot.mode==='back')return
    }
    const wasResting=this.resting
    this.place(pilot.tick(dt))
    this.lift=smooth(0,1,pilot.rise)
    this.roll=pilot.leaning
    this.progress=pilot.tread/5%1
    this.moved=true
    this.resting=pilot.parked
    this.settled=!wasResting&&this.resting
    if(this.resting)this.progress=this.roll=this.lift=0
  }
  foot(u:number,v:number,index:number){
    if(this.pilot.mode!=='idle')return this.pilot.foot(u,v,index)
    const [x,z]=guardian.global(u,v)
    return {x,z,y:ground(x,z)-.078,lift:0}
  }
}
