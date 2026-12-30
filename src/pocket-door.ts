import {clamp,smooth} from './math.ts'

// A resident can request a passage without changing how the player left it.
// Never squeeze a body on the sill, even on a reversal or a restored game.
export class PocketDoor {
  private phase=0
  private hold=0
  latched=false
  get open(){return smooth(0,1,this.phase)}
  restore(open:boolean,passage=false){
    this.hold=passage?.45:0
    this.latched=open
    this.phase=+(open||passage)
  }
  advance(dt:number,traveller:boolean,occupied:boolean){
    if(traveller)this.hold=.45
    else this.hold=Math.max(0,this.hold-dt)
    const widening=this.latched||this.hold>0||occupied&&this.phase>0
    this.phase=clamp(this.phase+(widening?dt:-dt)/.53)
  }
}
