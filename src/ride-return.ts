import type {Walker} from './berth.ts'
import {cabinLevel,type Footing} from './walk.ts'
import type {Gait} from './gait.ts'
import {Pilot} from './drive.ts'
import {guide,terminus,travelLimit} from './crossing.ts'
import {GUARD,HOME,home,shellPose,TRANSFORM,type Pose} from './map.ts'
import {mix} from './math.ts'
import {arrivalLook,landingSpot,stepBack} from './passenger-view.ts'

export type Passenger={walker:Walker,feet:Footing}

// Move only a passenger in the old cabin frame. A traveller already
// ashore keeps their position, even when the old shell has moved away.
export function reberth(from:Pose,to:Pose,{walker,feet}:{walker:Walker,feet:Pick<Footing,'y'>}){
  const [u,v]=TRANSFORM(shellPose(from)).local(walker.x,walker.z)
  if(!cabinLevel(u,v))return
  const [x,z]=TRANSFORM(shellPose(to)).global(u,v)
  walker.x=x
  walker.z=z
  walker.y+=to.y-from.y
  walker.yaw+=to.angle-from.angle
  walker.driving=walker.lookX=walker.lookY=0
  feet.y+=to.y-from.y
}

// Earlier editions crossed a bank now occupied by the central ridge. Only
// an unversioned *guided* crossing with a recorded passage through that
// bank needs remapping. In particular, never move a hand-steered shell.
export function resumeInnerBank(trip:{phase:string,route?:unknown},gait:Gait,{walker,feet}:Passenger){
  const pilot=gait.pilot
  if(trip.route!==undefined||trip.phase!=='crossing'||!pilot.active||pilot.mode!=='drive')return
  if(pilot.at.x<31||pilot.at.x>69||pilot.path.some(p=>p.z>17)||
     !pilot.path.some(p=>p.x>=31&&p.x<=44&&p.z>=4&&p.z<14.5))return

  // Rebuild the trail, contacts and leg phase together before the first
  // frame. Only the route past the fork changed. Advance to the equivalent
  // progress on that section, keeping the arrival turn for the player.
  const fork=25,oldEnd=68.74,dt=1/15
  const target=mix(fork,terminus-.2,Math.min(1,(pilot.at.x-fork)/(oldEnd-fork)))
  const replay=new Pilot()
  replay.board(pilot.origin)
  replay.at=replay.path[0]=pilot.path[0]
  let elapsed=0
  while(replay.at.x<target){
    replay.desired=guide(replay)
    replay.tick(dt)
    elapsed+=dt
    if(replay.bump||elapsed>travelLimit)return
  }

  const [u,v]=home.local(walker.x,walker.z),height=walker.y-HOME.y
  Object.assign(pilot,replay,{occupied:pilot.occupied})
  pilot.desired=guide(pilot)
  gait.tick(dt,walker.x,walker.z)
  gait.solveLegs()
  const bearing=arrivalLook(GUARD.x,GUARD.z,GUARD.angle)
  const rear=stepBack(bearing)
  const [x,z]=home.global(mix(u,landingSpot.x,rear),mix(v,landingSpot.z,rear))
  feet.reset(x,z)
  Object.assign(walker,{x,z,y:HOME.y+height,yaw:HOME.angle+bearing+walker.lookX})
  return elapsed+dt
}
