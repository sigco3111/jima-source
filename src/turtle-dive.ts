import {clamp,mix,smooth} from './math.ts'

type Camera={x:number,y:number,z:number,yaw:number,pitch:number}
const {sin,cos,atan2,hypot,PI}=Math
const short=(a:number)=>atan2(sin(a),cos(a))
export const diveTime=8
export const framing=(p:number)=>smooth(0,.19,p)*smooth(1,.84,p)

/** Start and end at the player's exact orbit. Go round the starboard rail
 * instead of sweeping through the head or the seated passenger. */
export function diveShot(cam:Camera,at:{x:number,z:number},heading:number,p:number,aspect:number,gentle:boolean){
  const k=framing(p)
  if(!k)return
  const low=gentle?0:smooth(.095,.255,p)*smooth(.627,.494,p)
  const show=gentle?0:smooth(.51,.68,p)*smooth(.975,.844,p)
  // The teeth need a quiet patch of neck behind them. A little more
  // starboard separation clears the gold rail during the close-up.
  const posX=mix(4.58,3.12,show),posZ=mix(7.6,5.63,show)
  const posY=mix(3.15,2.99,show)-low*.24
  const aimX=mix(.45,1.14,show),aimY=mix(1.50,2.52,show)-low*1.07,aimZ=mix(4.46,4.39,show)+low*1.06
  const pull=1+clamp((1.26-aspect)*.72)*.72+(gentle?.3:0)
  const s=sin(heading),c=cos(heading)
  const dx=cam.x-at.x,dz=cam.z-at.z
  // Orbit the subject. Even a passenger looking back over the bow
  // rounds the neck from outside as the camera pulls away.
  const lx=c*dx-s*dz,lz=c*dz+s*dx
  const pivot=4.36,across=.61,height=2.03
  const from=atan2(lx-across,lz-pivot),start=hypot(lx-across,lz-pivot)
  // Choose the branch once against a fixed bearing. The moving focus
  // cannot flip the yaw by a full turn when the snout crosses the water.
  const look=short(heading+from-cam.yaw)
  const arc=short(.92-from+.5*look)-.5*look
  const turn=arc+atan2(posX-aimX,posZ-aimZ)-.92
  const azimuth=heading+from+turn*k
  // Rise over the forward rail before looking back. This keeps the
  // seated passenger behind the camera at the first-person handoff.
  const seat=1-smooth(1,3,hypot(lx,lz))
  const distance=mix(start,pull*hypot(posX-aimX,posZ-aimZ),k)+(.78-4*seat*(1-k)**2)*sin(PI*k)
  const x=mix(across,aimX,k),z=mix(pivot,aimZ,k),y=mix(height,aimY,k)
  const pitch=atan2(height-cam.y,start)
  cam.x=at.x+c*x+s*z+sin(azimuth)*distance
  cam.z=at.z-s*x+c*z+cos(azimuth)*distance
  cam.y=mix(cam.y,aimY+(posY-aimY)*pull,k)+1.23*sin(PI*k)
  // In portrait the raised head can leave the narrow side of the
  // frame before the rail has cleared. Lead the turn by a few degrees.
  const lead=seat*smooth(1,.4,aspect)*smooth(0,.19,k)*smooth(.79,.31,k)
  cam.yaw+=turn*k+look*k*(1.61-.61*k)+.145*lead
  cam.pitch=atan2(y-cam.y,distance)+(cam.pitch-pitch)*(1-k)**2
}
export function diveLens(base:number,p:number,aspect:number,still:boolean){
  const tight=still?0:smooth(.52,.71,p)*smooth(.967,.84,p)
  return mix(base,57-17*tight+clamp(1.22-aspect)*12,framing(p))
}
