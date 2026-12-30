import type {PersonPose} from './people.ts'
import type {MotionState} from './motion-intent.ts'

/** Positions are absolute island metres, and yaw is measured from +Z.
 * The cast index in haven-folk stays stable across actor LOD and saves. */
export type FolkState={
  x:number
  y:number
  z:number
  yaw:number
  pace:number
  stride:number
  role:string
  talking:boolean
  // A stable roster index, or the approaching visitor. Neither is saved.
  partner?:number|'visitor'
  // Derived from the current route segment. Floors under the same X/Z
  // position can belong to different storeys and different stair flights.
  stair?:FolkStair
  visible:boolean
}
export type FolkStair={x:number,z:number,y:number,dx:number,dz:number,rise:number,lead:number}

/** The game plays a local controller on the actor's own pose clock. */
export type ActorMotion={
  readonly duration:number
  readonly emotion?:MotionState['emotion']
  readonly speech?:boolean
  prepare:(pose:PersonPose,time:number)=>void
  step:(dt:number,interrupt?:boolean)=>boolean
}

export type FolkActor={
  readonly awake:boolean
  readonly performing:boolean
  speakFor:(seconds:number)=>void
  interrupt:()=>void
  converse:(active:boolean)=>void
  perform:(motion:ActorMotion)=>number
}
