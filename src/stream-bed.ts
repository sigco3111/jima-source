import {clamp,mix,smooth} from './math.ts'
import {loftWalk,shellWalk} from './home-sites.ts'

// Haven metres. The road rises before reaching the arch, but the rails
// only protect the water. Both landing courts are clear across their width.
export const ford={x:22.4,z:2.13,span:1.66,half:1.174,parapet:.852,rail:1.037}
const {abs,cos,sin}=Math
const north=ford.z-ford.half,south=ford.z+ford.half

// Make space for the workshop garden without changing the arch or the
// stream lip beside Momo's feet.
export const tailShift=(z:number)=>2.4*smooth(8.4,14.5,z)
export function riverAxis(z:number){
  if(z<north)return ford.x+2.52*smooth(north,-3.78,z)
  if(z<=south)return ford.x
  if(z<6.85)return mix(ford.x,18.36,smooth(south,6.85,z))
  return 18.36-.91*smooth(6.85,10.48,z)+.91*smooth(10.48,13.64,z)
    -.67*smooth(13.64,16.66,z)+.6*smooth(16.66,19.66,z)-tailShift(z)
}

export function riverRadius(z:number){
  const throat=1-.46*smooth(-.28,-3.9,z)
  const turn=1-.38*smooth(3.55,6.14,z)+.27*smooth(7.94,10.7,z)
  const reach=throat*turn*(1.47+.071*sin(2*z)+.045*cos(5.7*z))+.48*smooth(13.8,18.9,z)
  return mix(.677,reach,smooth(ford.half+.15,3.92,abs(z-ford.z)))
}
export const waterLevel=(z:number)=>.47-.13*smooth(-3.7,-.2,z)
  -.091*smooth(4.48,6.47,z)-.122*smooth(9.67,10.48,z)-.18*smooth(15.98,19.92,z)

// A symmetric grade meeting the court paving at each end.
export function bridgeLevel(x:number,z:number){
  const grade=mix(1.369,1.065,smooth(0,ford.span,abs(x-ford.x)))
  return grade-.016*clamp(abs(z-ford.z)/ford.half)**2
}
function channel(x:number,z:number,y:number){
  const d=abs(x-riverAxis(z))/riverRadius(z)
  if(d>1.64)return y
  const under=.016-.34*smooth(14.42,18.92,z)
  const k=smooth(1.54,.57,d)*smooth(-4.41,-3.54,z)*smooth(20.61,18.59,z)
  return mix(y,Math.min(y,under),k)
}
const underSpan=(x:number,z:number)=>abs(z-ford.z)<=ford.half&&abs(x-ford.x)<=ford.span

export function riverHeight(x:number,z:number,prior:number){
  if(x<11.5||x>27.5||z< -4.42||z>20.64)return prior
  if(underSpan(x,z))return bridgeLevel(x,z)
  const approach=smooth(3.56,ford.span,abs(x-ford.x))*smooth(ford.half+1.22,ford.half,abs(z-ford.z))
  const y=approach?mix(prior,bridgeLevel(x,z),approach):prior
  return channel(x,z,y)
}

// Only the land lattice sees this lower surface beneath the vaulted
// crossing. Draw the bed continuously under the visible arch.
export function riverBed(x:number,z:number,y:number){
  if(x<19||x>26||!underSpan(x,z))return y
  // Drop the bank below the stone springers, but meet the path flush.
  const foot=smooth(1.066,.69,abs(x-ford.x))
  return channel(x,z,mix(y,.473,foot))
}

// The two turning courts follow the door paths. At the arch keep the
// return stones square to the road for the first stride.
export function courtX(z:number){
  const west=z<ford.z,points=west?loftWalk:shellWalk
  for(let i=1;i<points.length;i++){
    const [x0,z0]=points[i-1],[x1,z1]=points[i]
    if((z-z0)*(z-z1)>0)continue
    return mix(west?20.8:24,mix(x0,x1,(z-z0)/(z1-z0)),smooth(1.4,3.65,abs(z-ford.z)))
  }
  return points[0][0]
}
export function riverPath(x:number,z:number,prior:number){
  if(x<11.5||x>29||z< -8.5||z>20.7)return prior
  // Keep meadow and shoreline growth off the flagstones and out of
  // the channel. The river owns its own reeds and flowers.
  const crossing=abs(z-ford.z)-.8+.95*smooth(3.34,6.6,abs(x-ford.x))
  const door=Math.max(abs(x-courtX(z))-.346,loftWalk[0][1]-z,z-shellWalk[0][1])
  const water=abs(x-riverAxis(z))-riverRadius(z)+.18+.9*smooth(-3.55,-4.5,z)
  return Math.min(prior,crossing,z< -4.5?99:water,door)
}
