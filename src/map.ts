import {clamp,mix,noise,smooth,softMax} from './math.ts'
import {way,roadBed,landingTrail,berthPath,ridgeCut,turningCourt} from './caravan.ts'
import {sunfoldGrade,sunfoldPath} from './sunfold-trail.ts'
import {porchGrade} from './fields-plan.ts'
import {heightsGrade,heightsPath} from './heights-ground.ts'
import {onNorthBank,folkCoast,folkGrade,folkPath} from './folk-ground.ts'
import {riverHeight,riverPath} from './stream-bed.ts'
import {pierLane,plazaPath} from './plaza.ts'
import {homePlots,yardDistance,shellWalk,loftWalk,beaconWalk,glassWalk,rearPorchSummit} from './home-sites.ts'
import {shelfClearance} from './shelf.ts'
import {eastGrid,heightSampler,upperCoast,upperGround,upperHeight,westGrid} from './uplands.ts'

// Plan view, in meters. z decreases toward the exposed tip of the cape.
export const roosts=[
  {x:2.08,z:-1.53,angle:-.574,y:.48},
  {x:5.15,z:-1.37,angle:-.314,y:.51},
  {x:4.12,z:1.46,angle:-.568,y:.52}
]
export type Pose = typeof roosts[0]
// The living saddle wraps the back, well ahead of the last pair of feet.
export const OFFSET=1.76
export const shellPose=({x,z,angle,y}:Pose)=>({
  x:x-OFFSET*Math.sin(angle),z:z-OFFSET*Math.cos(angle),angle:angle+Math.PI,y:y+2.84
})
export const HOME={...shellPose(roosts[0]),deck:3.35,end:6.12,half:1.02}
export const START={x:0,z:15}
export const POOL={x:-22.15,z:18.64,angle:-.32}
export {glasshouseSill,glassWalk,yardDistance} from './home-sites.ts'
export function inPool(x:number,z:number){
  return x<-18&&Math.hypot(x-POOL.x,z-POOL.z)<2.223
}
export const GUARD={...roosts[0]}
export type XZ = [number,number]
export const TRANSFORM=(p:{x:number,z:number,angle:number})=>{
  return {
    global:(x:number,z:number):XZ=>[p.x+x*Math.cos(p.angle)+z*Math.sin(p.angle),p.z-x*Math.sin(p.angle)+z*Math.cos(p.angle)],
    local:(x:number,z:number):XZ=>[(x-p.x)*Math.cos(p.angle)-(z-p.z)*Math.sin(p.angle),(x-p.x)*Math.sin(p.angle)+(z-p.z)*Math.cos(p.angle)]
  }
}
export const home=TRANSFORM(HOME), guardian=TRANSFORM(GUARD)
const moorings=roosts.map(p=>TRANSFORM(shellPose(p)))
const oval=(x:number,z:number,wx:number,wz:number)=> (1-Math.sqrt(x*x/(wx*wx)+z*z/(wz*wz)))*Math.min(wx,wz)
function originalCoast(x:number,z:number){
  let d=oval(x-6.5,z+2,11.9,10.1)
  d=softMax(d,oval(x-11,z-9,10,14.1),3)
  d=softMax(d,oval(x+.7,z-16.2,11.85,9.85),2.8)
  d=softMax(d,oval(x+10.7,z-17,6.5,5.5),2.9)
  d=softMax(d,oval(x-12.9,z+8,6.6,8.7),2.4)
  // Scooped inlet breaks the silhouette right below the trail.
  d-=1.9*Math.exp(-.081*((z-5)**2)-.023*(x+2)**2)
  d=softMax(d,oval(x-4.4,z-4.76,6.8,6.9),2.1)
  d=softMax(d,oval(x-9.62,z+9.6,6.88,6.1),2.06)
  if(x<-5){
    // Two fingers of the same bank enclose a quiet intertidal nursery.
    let bay=oval(x+21,z-16.17,12.24,8.45)
    bay=softMax(bay,oval(x+28.37,z-11.81,3.9,7.27),1.5)
    bay=softMax(bay,oval(x+14.84,z-12.39,6.71,6.16),2.47)
    const cut=oval(x+22.65,z-10.64,5.85,7.97)
    d=softMax(d,-softMax(-bay,cut,1.05),2.41)
  }
  if(x>10){
    let bay=oval(x-30.71,z-.87,14.49,13.83)
    bay=softMax(bay,oval(x-18,z-1.17,8.28,6.06),1.46)
    bay=softMax(bay,oval(x-36.44,z+4,7.38,9.18),1.88)
    // A spring emerges from a terrace north of town, with the tree
    // on the shoulder between the falls and reed beds.
    if(x>15){
      bay=softMax(bay,oval(x-38.3,z+3.2,18.64,16.97),2.29)
      bay=softMax(bay,oval(x-36,z+12.7,15.73,8.9),3.1)
      bay=softMax(bay,oval(x-47.7,z+11.8,8.6,9.33),2.98)
      bay=softMax(bay,oval(x-34.51,z-9.17,13.9,10.65),1.61)
      bay=softMax(bay,oval(x-48.34,z-5.31,7.72,7.71),1.61)
      if(z>0){
        bay=softMax(bay,oval(x-24.62,z-10.35,10.13,10.65),2.42)
        bay=softMax(bay,oval(x-45.31,z-9.67,10.14,10.72),2.33)
        // A low point of rock supports the far corner of the glasshouse.
        bay=softMax(bay,oval(x-50.19,z-14.67,5.04,5.81),2.13)
      }
    }
    d=softMax(d,bay,2.47)
  }
  return d+.67*noise(x*.27,z*.27)+.21*noise(x*.65,z*.65)+.11*noise(x*1.45,z*1.45)
}
function hill(x:number,z:number,w:number,d:number){
  return Math.exp(-(x*x/(w*w)+z*z/(d*d)))
}
function originalGround(x:number,z:number,d=originalCoast(x,z)) {
  const bank=.48*smooth(-.45,3.25,d)+Math.min(d-.12,0)*.223
  const canopy = 1.25*hill(x+3,z-19,8.1,6.4) + 2.59*hill(x-14,z-8,6,7.3)
    +2.38*hill(x-13,z+9,4.6,5)+1.44*hill(x+11.5,z-17,4.8,5.9)
  const meadow=smooth(4,10,z)+smooth(8,13,x)
  const grit=noise(x*.28,z*.28)*.16+noise(x*.69,z*.69)*.065+noise(x*1.7,z*1.7)*.026
  let y=bank+smooth(.5,4,d)*(canopy+grit*clamp(meadow))+.021*noise(.77*x,.77*z)
  if(x<-5){
    const ridge=3.9*hill(x+14,z-11.85,5.1,3.4)+2.36*hill(x+28.72,z-13.81,4.4,4.8)+1.13*hill(x+21,z-22.19,8,4.7)
    y+=smooth(.41,3.88,d)*ridge*smooth(-5,-9,x)
    if(z>11){
      const descent=.53+1.38*smooth(-20.68,-12.58,x)-.72*smooth(-11.8,-6.5,x)
      y=mix(y,descent+.05*noise(x,z),smooth(2.98,.59,line(x,z,inletTrail))*smooth(-20.89,-19.33,x)*smooth(-5.51,-8.33,x)*smooth(0,2.1,d))
    }
    const r=Math.hypot(x-POOL.x,z-POOL.z)
    y=mix(-.187+.011*noise(x,z),y,smooth(.98,2.38,r))
  }
  if(x>14){
    const town=.93+.061*noise(x*.47,z*.47)+.033*noise(x,z)
    const rise=2.36*hill(x-20.66,z+4.5,4.41,4.1)+2.24*hill(x-23.64,z-7.84,4.8,3.41)
      +2.63*hill(x-39,z+9,5.6,4.43)+1.17*hill(x-30,z-10.77,7.81,3.36)
    y+=rise*smooth(.33,3.5,d)*smooth(14,18,x)
    if(x>22) {
      const shelf=smooth(22,25,x)*smooth(.36,3,d)
      const source=Math.max(smooth(-6.9,-10.51,z),smooth(40.3,43,x)*smooth(9.8,6,z))
      const reeds=smooth(23,29,x)*smooth(2.92,6.32,z)*smooth(18,14,z)*smooth(44,40,x)
      y=mix(y,.984+.63*hill(x-49,z-8,4.3,3.2)+.16*noise(.42*x,.42*z),shelf)
      y=mix(y,town,reeds*shelf)
      y=mix(y,1.3,source*shelf)
    }
    y=mix(y,town,smooth(16,26,x)*smooth(.41,5.17,d)*(1-smooth(5.7,10,Math.abs(z-.66))))
  }
  // The headland stays still while the home moves. A low shelf at the
  // back of each resting site leaves a jump-sized gap under the stairs.
  if(z>-2.2||x<0||x>16)return y
  let beach=0
  for(const place of moorings){
    const [u,v]=place.local(x,z)
    beach=Math.max(beach,smooth(HOME.deck+.22,HOME.end-.71,v)*smooth(HOME.end+4.1,HOME.end+1.76,v)*smooth(3.46,1.38,Math.abs(u)))
  }
  return mix(y,.53+.014*noise(x,z),beach*smooth(.5,1.48,d))
}
const footpath:XZ[]=[[0,20.3],[-.52,17],[-.34,15.8],[.22,14.4],[.81,13.2],[.95,12.2],[.7,10.8],[.63,9.8],[1.12,8.7],[1.87,7.9],[4.13,7.05],[6.31,5.61],[8.56,4.3],[10.08,2.68],[10.9,.09],[10.6,-3.14],[10.12,-6.14],[10.44,-8.33],[9.93,-10.75],[8.45,-11.31],[7.82,-10.48]]
const spur:XZ[]=[[.7,10.8],[2.6,11.1],[5,12.3],[8,12.4],[9.75,11.64],[11.7,9.7],[12.45,6.3],[12.17,4.44],[11.4,.15],[11.65,-3.6],[12.2,-7.32],[13.35,-10]]
export const inletTrail:XZ[]=[[-20.1,18.74],[-18.48,18.23],[-16.83,17.352],[-15.215,16.37],[-13.245,15.42],[-11.4,14.69],[-8.45,14.37],[-6.6,15],[-4.2,15.45],[-2.48,15.17],[-.34,15.8]]
export const eastTrail:XZ[]=[[12.45,6.3],[14.54,5.9],[15.871,4.17],[17.945,2.839],[19.843,2.197],[21.9,.634],[23.85,-.08],[26.61,-.517],[28.886,.191],[31.1,1.1],[33.08,1.27],[35,.87],[35.484,2.481]]
const lane:XZ[]=[[30.28,-3.47],[30.942,-1.69],[32.218,-.93],[32.28,.57],[30.21,2.7],[28.21,2.379]]
function line(x:number,z:number,trail:XZ[]) {
  let best=1e4
  for(let i=1;i<trail.length;i++) {
    const [a,b]=trail[i-1],dx=trail[i][0]-a,dz=trail[i][1]-b
    const t=clamp(((x-a)*dx+(z-b)*dz)/(dx*dx+dz*dz))
    best=Math.min(best,(a+t*dx-x)**2+(b+t*dz-z)**2)
  }
  return Math.sqrt(best)
}
function oldPath(x:number,z:number){
  let d=x<16&&x> -5?Math.min(line(x,z,footpath),line(x,z,spur)+.19):99
  if(x<1.3&&z>11)d=Math.min(d,line(x,z,inletTrail)+.048)
  if(x>9&&z>-6&&z<11)d=Math.min(d,line(x,z,eastTrail),x>24?line(x,z,lane):99)
  if(x>24)d=Math.min(d,plazaPath(x,z))
  return d
}
export function meadow(x:number,z:number,y=ground(x,z)){
  const n=noise(.61*x,.61*z)+.38*noise(2.6*x,2.6*z)
  const grassland=smooth(6.45,8.9,z+n*.74-x*.07)+smooth(8.15,10.65,x+n)
  return clamp(grassland)*smooth(.27,.67,y+.075*n)*smooth(.46,.96,path(x,z)+.21*n)
}
// The winding route between Shell Beach and Haven follows an old herd spoor.
export const EXPANSE=56
export {way,caravan} from './caravan.ts'
function valley(x:number,z:number){
  let d=oval(x-33,z+5.8,26.4,31.44)
  d=softMax(d,oval(x-55,z+3.82,23.2,17.11),4.2)
  d=softMax(d,oval(x-21,z-10.7,14.82,20.44),3.6)
  d=softMax(d,oval(x-36.66,z-16,18.17,12.65),3.1)
  d=softMax(d,oval(x-49.39,z-15.17,10.75,7.31),2.51)
  d=softMax(d,oval(x-58.72,z+19.14,16.36,12.12),3.66)
  d=softMax(d,oval(x-62.89,z-5.17,9.61,17.87),1.36)
  d=softMax(d,oval(x-71.8,z-.83,13.3,14.56),3.88)
  if(x>20&&x<70&&z>0){
    // One broad landform joined along the whole south bank. Its two
    // shoulders recede from the sea window on the crest. The last dry
    // roots sit inside the existing z=49 edge of the terrain lattice.
    let bay=oval(x-41.1,z-26.2,20.94,18.78)
    bay=softMax(bay,oval(x-30,z-25.3,10.1,15.4),2.68)
    bay=softMax(bay,oval(x-51,z-26.17,11.63,16.11),2.96)
    bay=softMax(bay,oval(x-59.45,z-18.6,9.44,13.73),3.18)
    const link=smooth(20,26,x)*smooth(70,65,x)*smooth(0,9,z)
    d=mix(d,softMax(d,bay,3.76),link)
  }
  return d+.88*noise(x*.23,z*.21)+.27*noise(x*.63,z*.63)+.11*noise(x*1.45,z*1.45)
}
function lowerCoast(x:number,z:number){
  if(x<6)return originalCoast(x,z)
  if(x>78)return originalCoast(x-EXPANSE,z)
  const d=valley(x,z)
  if(x<21){
    const old=originalCoast(x,z)
    const bridge=mix(old,softMax(old,d,2.25),smooth(6,10,x))
    return mix(bridge,d,smooth(15,21,x))
  }
  if(x>66)return mix(d,originalCoast(x-EXPANSE,z),smooth(66,78,x))
  return d
}
function lowerGround(x:number,z:number){
  if(x<6)return originalGround(x,z)
  if(x>78)return originalGround(x-EXPANSE,z)
  const d=lowerCoast(x,z)
  const bank=.51*smooth(-.45,3.25,d)+Math.min(d-.12,0)*.223
  const n=noise(.276*x,.312*z)*.143+.057*noise(.781*x,.888*z)+.027*noise(2.1*x,1.78*z)
  const l=ridgeCut(x,z)
  const trade=.521+.72*hill(x-26,z-5,10.7,16.8)+.84*hill(x-55,z+2,11.63,15.8)+.382*smooth(60,71,x)
  let mound=0
  if(l>6.05){
    mound=10.45*hill(x-30,z+13.2,9.86,10.11)+8.75*hill(x-42,z+20.8,10.22,12.3)
      +4.89*hill(x-21,z+19,6.2,9.45)+8.4*hill(x-59,z+18.64,13.4,7.83)
      +2.12*hill(x-65,z+11.23,4.83,5.12)+6.84*hill(x-22,z-21.7,7.2,7.53)
      +4.33*hill(x-39.7,z-21,6.42,5.53)+.94*hill(x-62.7,z-11.34,7.7,6.81)
      +2.57*hill(x-48,z-13,4.27,5.3)+6.88*hill(x-29,z+2.51,6.1,6.75)
  }
  let y=bank+smooth(.3,4.2,d)*(mix(trade-.51+n*.46,mound*(1+.64*n)+n,smooth(6.05,11.2,l)))
  if(x<20)return mix(originalGround(x,z,d),y,smooth(6,20,x))
  if(x>70)y=mix(y,originalGround(x-EXPANSE,z,d),smooth(70,78,x))
  if(x>45&&x<65.4&&z< -1&&z> -16.7){
    // The old road ran directly below the arch. Fill that disused cut
    // with two long grassy folds leading to the weathered basalt feet.
    const skirt=smooth(45,49,x)*smooth(65.4,60.8,x)*smooth(-1,-5,z)*smooth(-16.7,-12.8,z)
    const folds=1.42*hill(x-51.56,z+9.18,5.1,3.4)+.86*hill(x-57.94,z+5.36,2.75,3.96)
    y=mix(y,1.15+6.2*smooth(-3.8,-15.57,z)+folds+1.6*n,skirt)
  }
  if(x<=70&&z> -1){
    const road=roadBed(x,z)
    // Low hummocks frame a long grazing lawn. Only the outer banks
    // rise enough to break the skyline. Across the full reach of the
    // crab's feet the camber changes slowly, including on both bends.
    const roll=.38*hill(x-35,z-25,10.4,12.5)-.27*hill(x-49,z-31.8,8.1,9.3)
    const lawn=.39+.34*hill(x-26,z-6.4,7.4,11)+roll
    const banks=1.71*hill(x-28,z-31,6.1,9.5)+1.28*hill(x-42,z-14,8.4,6.51)
      +1.46*hill(x-59,z-27,7.2,7.7)+1.35*hill(x-63.14,z-16.8,6.21,6.61)
    const verge=smooth(6.4,13.57,road)
    const plain=bank+smooth(.39,4.85,d)*(lawn+verge*banks+n*(.31+.56*verge))
    // The first bank peels away with the diagonal tread. A vertical
    // edge here makes a lip under the outer pair of feet at x≈28.
    const shoulder=22.55+2.45*smooth(12,8,z)+6.7*smooth(13,30,z)
    y=mix(y,plain,smooth(20,shoulder,x)*smooth(70,66,x)*smooth(-1,7,z))
  }
  // Carry the pad under the last riser and feather the ground into
  // the approach, long before reaching the stream and bridge abutment.
  if(Math.abs(x-turningCourt.x)<turningCourt.radius+1.8){
    const turn=Math.hypot(x-turningCourt.x,z-turningCourt.z)
    const lip=clamp((turn-turningCourt.radius)/1.8)
    y=mix(.945,y,lip*(2-lip))
  }
  return porchGrade(x,z,sunfoldGrade(x,z,y,l))
}
function lowerPath(x:number,z:number){
  if(x<8)return oldPath(x,z)
  if(x>78)return oldPath(x-EXPANSE,z)
  const drift=.173*Math.sin(x*.812)+.111*noise(x*.35,z*.35)
  const spoor=roadBed(x,z+drift)-.188
  if(x<18)return Math.min(oldPath(x,z),spoor+2.95*smooth(11,8,x))
  if(x>72)return mix(spoor,oldPath(x-EXPANSE,z),smooth(72,78,x))
  return sunfoldPath(x,z,spoor)
}

// North of the falls, two walking roads climb around the old rock wall.
// The survey uses Haven coordinates, as do buildings and the orchard.
export const upperLane:XZ[]=[
  [18.3,2.13],[15.11,-2.79],[12.71,-6.18],[12.69,-21.18],[15.92,-21.19],
  [18.67,-21.34],[20.31,-21.43],[22.17,-21.74],[24.82,-22.87],[28.13,-23.05],
  [30.11,-23.63],[30.5,-25.35],[30.5,-34.5]
]
export const millRoad:XZ[]=[
  [30,-6.24],[32.4,-6.27],[34.1,-5.84],[35.32,-5.31],[35.63,-8.67],
  [35.76,-17.82],[35.74,-21.54],[34.31,-22.71],[30.57,-22.58],upperLane[8]
]
export const rimLane:XZ[]=[
  [53.46,1.29],[53.61,-1.68],[53.73,-4.2],[54.5,-7.84],[55.61,-10.13],
  [56.11,-13.17],[56.54,-17.6],[56.34,-24.51],[56.1,-32.88],[55.6,-34.11],[54.2,-34.5]
]
// Haven metres, running under the Spring Room arch to the coast path.
// Keep the footway, its short grass and the gate on the same survey.
export const springGate:XZ=[41.1,1.4]
export const springWalk:XZ[]=[
  [35,.87],[37.59,.75],[39.21,1.19],springGate,[42.4,1.49],
  [45.41,1.9],[48.65,2.19],[50.91,2.23],rimLane[0]
]
export function springMargin(u:number,z:number){
  if(u<31||u>57||z< -4||z>7)return 99
  const arch=smooth(36.3,39,u)*smooth(45.5,44,u)
  const fork=smooth(44,45.5,u)*smooth(49,47,u)
  return line(u,z,springWalk)-1.4-.85*arch-.24*fork
}
function westGround(x:number,z:number){
  const u=x-EXPANSE,y=havenGrade(x,z)
  if(u>20&&u<28&&z>3.02&&z<13.6){
    return mix(y,.945,smooth(2.91,1.231,line(u,z,shellWalk))*smooth(3.02,4.59,z))
  }
  if(u<31||u>57||z< -4||z>14.3)return y
  const gate=Math.max(Math.abs(u-41.4)-1.21,Math.abs(z-2.1)-3.72)
  const glass=u>41&&u<52&&z> -1.14?line(u,z,glassWalk)-1.29:99
  const margin=Math.min(gate,springMargin(u,z),glass)
  const coastFade=u<52?1:smooth(.35,1.36,westCoast(x,z))
  return mix(y,.945,smooth(1.61,0,margin)*coastFade)
}
const upperWalk:XZ[]=[[20.16,-36.8],[21.36,-35.38],[23.66,-34.5],[27.7,-34.32],[32.65,-34.5],
  [37.35,-34.74],[41.67,-34.35],[48.5,-34.5],[52.36,-34.36],[56,-34.5]]
const wellWalk:XZ[]=[[30.5,-27.4],[32.7,-27.4]]
const sailWalk:XZ[]=[[41,-28],[48.5,-28],[48.5,-38.36]]
const seedWalk:XZ[]=[[32.65,-34.5],[32.69,-37.16],[32.55,-40.74],[32.65,-44]]
const dyeWalk:XZ[]=[[40,-47.5],[43.27,-47.41],[48.73,-47.54],[54.5,-47.5]]
export const upperYards=[
  [25,40.5,-51,-36.6],[40.5,55,-51,-44],
  [32,41,-32.8,-23.3],[43.3,54.6,-32.5,-23.55],[42.4,54.6,-42.9,-35.8]
]
export const benchHeight=3.84

// Two capes enclose a small cove on the north side. Keep the isthmus
// behind the old falls well clear of their basin and the arrival marsh.
function headland(u:number,z:number){
  let d=oval(u-37,z+32.8,22.41,19.44)
  d=softMax(d,oval(u-26.8,z+45.13,12.84,16.67),3.36)
  d=softMax(d,oval(u-39.79,z+42.88,15.14,14.11),2.51)
  d=softMax(d,oval(u-50.75,z+46.73,10.91,13.56),3.27)
  d=softMax(d,oval(u-53.37,z+31.3,8.51,15.38),3.22)
  d=softMax(d,oval(u-53.38,z+16.95,7.22,12.46),2.36)
  d=softMax(d,oval(u-23.92,z+17.72,8.33,13.11),3.03)
  d=softMax(d,oval(u-15.7,z+17.84,5.88,10.2),2.68)
  d=softMax(d,oval(u-18.14,z+30.72,8.26,7.39),2.94)
  return d+.61*noise(u*.197,z*.214)+.27*noise(u*.54,z*.77)+.09*noise(u*1.42,z*1.4)
}
// Both the offshore navigation field and the terrain use this contour.
function moonCape(x:number,z:number){
  const head=oval(x-120,z+42.65,10.57,10.02)
  const neck=oval(x-114.5,z+37.5,10.51,9.22)
  const spit=oval(x-126.8,z+44.7,5.22,5.81)
  return softMax(softMax(head,neck,3.2),spit,2.04)+
    .56*noise(x*.26,z*.24)+.24*noise(x*.57,z*.62)+.08*noise(x*1.46,z*1.37)
}
export const capeWalk:XZ[]=[[110.05,-34.46],[111.64,-34.95],[113.06,-35.74],
  [114.46,-36.93],[115.26,-38.33],[116.27,-39.67]]
function westCoast(x:number,z:number){
  const old=lowerCoast(x,z)
  if(z>11&&z<27&&x>70&&x<112){
    // Two low spits support the new garden walls. Leave a tidal hollow
    // around the jetty between them, with its existing water depth.
    const u=x-EXPANSE
    const bed=u<30?oval(u-23.42,z-17.33,7.29,6.17):oval(u-48.46,z-17.49,7.18,6.94)
    const edge=u<30?smooth(29.6,27.3,u)*smooth(14,18,u):smooth(56,53,u)
    return mix(old,softMax(old,bed,1.27),edge*smooth(11,15,z)*smooth(27,25,z))
  }
  if(x<65||z>=-4)return old
  let d=headland(x-EXPANSE,z)
  if(firstIsland&&x>103&&z< -22&&z> -60){
    const rim=smooth(103,108,x)*smooth(-22,-28,z)*smooth(-60,-54,z)
    d=mix(d,softMax(d,moonCape(x,z),3.7),rim)
  }
  return mix(old,softMax(old,d,2.27),smooth(65,69,x)*smooth(-4,-8.04,z))
}
function bankHeight(x:number,z:number){
  const u=x-EXPANSE
  if(u>=24&&u<=56&&z<=-23&&z>=-52)return benchHeight
  const old=lowerGround(x,z)
  if(z>11&&z<27&&x>70&&x<112){
    const d=westCoast(x,z)
    if(d>lowerCoast(x,z))return Math.max(old,.494*smooth(-.34,3.14,d)+Math.min(0,d-.12)*.269)
  }
  if(x<65||z>=-2.3)return old
  const swing=5.2*smooth(-16.96,-21,z)
  const apron=Math.max(smooth(-16.84,-22.67,z),smooth(-2.3,-7.97,z)*smooth(24.14,22.41,u-swing),
    smooth(-3.46,-8.7,z)*smooth(51.27,54.22,u))*smooth(65,73.6,x)
  if(apron<=0)return old
  const d=westCoast(x,z)
  const beach=.47*smooth(-.44,2.69,d)+Math.min(0,d-.12)*.304
  if(d<.28)return mix(old,beach,apron)
  const rise=smooth(-7.41,-22.49,z)
  const level=mix(.977,benchHeight,rise)
  const apronRim=Math.max(24-u,u-56,-52-z,z+23)
  const rim=smooth(0,3.61,apronRim)
  const grain=.142*noise(u*.431,z*.387)+.061*noise(.681*u,z*.78)+.024*noise(1.46*u,1.64*z)
  const folds=3.94*hill(u-16,z+28.12,4.72,5.32)+2.31*hill(u-18.74,z+44.86,3.91,6.76)
    +2.21*hill(u-24.41,z+57.37,5.48,3.47)+1.44*hill(u-54.16,z+55.84,6.41,3.55)
    +1.35*hill(u-59.26,z+31.16,2.33,5.87)
  const y=level+rim*(folds+grain*(.35+.65*rise))
  if(firstIsland&&x>112&&z< -25&&z> -57){
    // A firm, level centre with folded shoulders down to the sea.
    const r=Math.hypot(x-120,z+42.65)
    const verge=smooth(112,114.9,x)*smooth(-25,-30,z)*smooth(-57,-52,z)
    const seat=benchHeight+.43*smooth(112.6,117.1,x)
    const crest=seat+smooth(4.9,8.3,r)*(grain*1.36+.82*hill(x-123,z+36,3,2.9)+.54*hill(x-116,z+50,4.4,2))
    return mix(mix(beach,y,smooth(.28,3.44,d)),mix(beach,crest,smooth(.28,4.1,d)),verge)
  }
  const bank=mix(old,mix(beach,y,smooth(.28,3.44,d)),apron)
  if(z< -27||u>33&&u<51)return bank
  // Pack an even grade under the walking line before it bends behind
  // the falls. The surrounding grass keeps the small rises in the bluff.
  const lane=u<=33?line(u,z,upperLane):line(u,z,rimLane)
  return mix(bank,level+.04*rim*grain,smooth(2.13,.843,lane)*smooth(-2.3,-6.37,z)*smooth(-27,-23.2,z))
}
function havenGrade(x:number,z:number){
  const u=x-EXPANSE
  if(u<10||u>56||z>24||z< -26)return bankHeight(x,z)
  // The ends of the orchard road climb slowly on each side of the two
  // houses. Hold the bank down behind the walls. Let it meet the same
  // high path between them without pulling the two floors off level.
  if(z<1.8&&u<38){
    const apron=smooth(10,11.54,u)*smooth(37.84,36.91,u)*smooth(1.8,-2.7,z)*smooth(-26,-23,z)
    const plots=smooth(13.86,14.51,u)*smooth(34.67,34.06,u)
    const east=smooth(21.45,26.03,u)
    const start=10.31+(6.86+1.65*east)*plots
    const summit=rearPorchSummit(u,19.96+(.13+1.21*east)*plots)
    const t=clamp((-z-start)/(summit-start))
    const rise=t<.1?t*t*5:t>.9?.9-(1-t)*(1-t)*5:t-.05
    const level=mix(.945,benchHeight,rise/.9)
    if(apron>=1)return level
    if(apron>0)return mix(bankHeight(x,z),level,apron)
  }
  const margin=yardDistance(u,z)
  // Ease the east garden into the tidal shelf instead of raising the
  // waterline with the corners of the rectangular house foundation.
  if(z>8&&margin>.48&&margin<3.4){
    const dry=smooth(.28,1.2,westCoast(x,z))
    return mix(bankHeight(x,z),.945,dry*smooth(3.4,.48,margin))
  }
  return margin<=.48?.945:mix(.945,bankHeight(x,z),smooth(.48,3.4,margin))
}
export const dockWalk:XZ[]=[[84.95,12.8],[84.95,16],[85.69,17.36],[89.7,17.36],[89.7,20.3]]
export const pierWalk:XZ[]=[[EXPANSE+pierLane,2.13],[EXPANSE+pierLane,17.36],[EXPANSE+pierLane,20.3]]
function westPath(x:number,z:number){
  let prior=lowerPath(x,z)
  if(x>67&&x<79&&z> -1&&z<8)prior=Math.min(line(x,z,landingTrail)-.12,prior)
  if(x>53&&x<74&&z>2&&z<15)prior=Math.min(line(x,z,berthPath)+.07,prior)
  if(x>86&&x<93&&z>3&&z<23)prior=Math.min(prior,line(x,z,pierWalk)-.64)
  if(x>82&&x<93&&z>10&&z<23){
    const dock=.32+.41*smooth(89.7,90.38,x)*smooth(16.18,17.61,z)
    prior=Math.min(prior,line(x,z,dockWalk)-dock)
  }
  if(x<EXPANSE+10||z>23||z< -50.1)return prior
  const u=x-EXPANSE
  let d=prior
  if(u>31&&u<57&&z> -4&&z<7)d=Math.min(d,springMargin(u,z)+.53)
  if(u<34&&z> -37)d=Math.min(d,line(u,z,upperLane)-.177)
  if(u<38&&z> -25)d=Math.min(d,line(u,z,millRoad)-.085)
  if(z> -21&&u>12&&u<55){
    d=Math.min(d,yardDistance(u,z)+.34)
    if(z> -12&&z<13)d=Math.min(d,line(u,z,shellWalk),line(u,z,glassWalk)-.21,line(u,z,loftWalk),line(u,z,beaconWalk))
  }
  if(firstIsland&&x>108&&x<119&&z< -32&&z> -43)
    d=Math.min(d,line(x,z,capeWalk)+.38*smooth(113,116.2,x)+.07*noise(x*1.41,z*1.37))
  if(u>50&&z> -37)d=Math.min(d,line(u,z,rimLane)-.034)
  if(z< -21){
    if(z< -32&&z> -39)d=Math.min(d,line(u,z,upperWalk)-.344-.081*Math.sin(.73*u+.82))
    if(z< -32&&u>30&&u<35)d=Math.min(d,line(u,z,seedWalk)-.144)
    if(z< -45)return Math.min(d,line(u,z,dyeWalk)-.036)
    d=Math.min(d,line(u,z,wellWalk)-.187,line(u,z,sailWalk)-.216)
    // The steps beside the well wear a softer oval in the turf. The
    // edge of each deck is polished by shoulders passing with a load.
    const wear=.187*noise(u*.84,z*.73)+.092*noise(1.826*u,1.727*z)
    const well=Math.hypot(u-36.54,(z+28.04)*1.125)-3.32
    const loft=Math.max(Math.abs(u-49)-4.55,Math.abs(z+27.95)-2.7)
    const porch=Math.max(Math.abs(u-48.5)-4.56,Math.abs(z+39.35)-2.73)
    d=Math.min(d,Math.min(well,loft,porch)+.086+wear)
  }
  return d
}
export const pads=homePlots.map(([x,z])=>[x+EXPANSE,z,3.95])
// Keep Haven's pier, terraces and roads intact. The road runs through
// the lee of the last bluff straight into the broader valley beyond.
// Choose the chart once at world boot. Isolated legacy survey pages
// still use the original two-grid projections for save compatibility.
let firstIsland=false
export function useHavenCoast(){firstIsland=true}
export function isHavenCoast(){return firstIsland}
export function coast(x:number,z:number){
  if(firstIsland&&onNorthBank(x,z))return folkCoast(x,z,westCoast(x,z))
  if(firstIsland||x<=108)return westCoast(x,z)
  const east=upperCoast(x,z)
  if(x>=eastGrid.x)return east
  const west=westCoast(x,z)
  return mix(mix(west,softMax(west,east,2.42),smooth(108,112,x)),east,smooth(116,eastGrid.x,x))
}
const {sample:approach}=heightSampler({...westGrid,x:108,width:63},(x,z)=>{
  if(x>=eastGrid.x)return upperGround(eastGrid.x,z)
  const v=upperHeight(x,z,coast(x,z))
  if(x<=114)return mix(westGround(x,z),v,smooth(108,114,x))
  if(x<=119.4)return v
  // Ease the last metre up to the shared coarse edge.
  const seam=upperGround(eastGrid.x,z)-upperHeight(eastGrid.x,z)
  return v+seam*smooth(119.4,eastGrid.x,x)
})
export function ground(x:number,z:number){
  if(firstIsland||x<=108){
    const bed=heightsGrade(x-EXPANSE,z,riverHeight(x-EXPANSE,z,westGround(x,z)),firstIsland)
    return firstIsland&&onNorthBank(x,z)?folkGrade(x,z,bed):bed
  }
  return x>=eastGrid.x?upperGround(x,z):approach(x,z)
}
export function path(x:number,z:number){
  if(firstIsland||x<=108){
    const track=heightsPath(x-EXPANSE,z,riverPath(x-EXPANSE,z,westPath(x,z)),firstIsland)
    return firstIsland?folkPath(x,z,track):track
  }
  const lane=shelfClearance(x,z)+.7
  return x>=117?lane:Math.min(westPath(x,z),lane+1.28*smooth(115,108,x))
}
