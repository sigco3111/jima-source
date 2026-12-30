import {clamp,mix,smooth} from './math.ts'
import {way} from './caravan.ts'
import type {XZ} from './map.ts'

// Metres from the inside of Momo's bend to the drying porch. The two
// switchbacks reach the saddle between the feet of the basalt arch.
// Keep the chart, worn tread and the graded earth on the same survey.
const stations=[
  [44.9,way(44.9),.88],[43,27,.98],[44,20,1.05],[46,14,1.04],
  [44.9,6.05,.88],[42,3.72,.75],[39.6,2.3,.81],
  [38,.5,1.53],[37.86,-1.1,2.22],[38.86,-2.3,2.91],[40.68,-3.33,3.81],
  [43.09,-5.18,5.18],[44.06,-6.4,5.88],[44.22,-7.6,6.4],[43.68,-8.8,6.95],
  [41.95,-10.5,8.01],[41.18,-11.68,8.62],[41.42,-13.1,9.25],
  [42.68,-14.72,10.01],[43.5,-16.2,10.46]
] as const
export const sunfoldTrail:XZ[]=stations.map(([x,z])=>[x,z])
const reaches=stations.slice(1).map(([u,v,h],i)=>{
  const [x,z,y]=stations[i],dx=u-x,dz=v-z
  return {x,z,y,dx,dz,dy:h-y,inv:1/(dx*dx+dz*dz)}
})

function survey(x:number,z:number,y:number,road?:number){
  // Across the open meadow the tread follows the rolling ground. Only
  // the switchbacks need cut and fill where the basalt ridge steepens.
  if(x<35||x>50||z< -19||z>35||road!==undefined&&(road<=6.05||z>9))return y
  let dist=Infinity,weight=0,total=0
  for(const p of reaches){
    const a=x-p.x,b=z-p.z,t=(a*p.dx+b*p.dz)*p.inv,f=clamp(t)
    const d=(a-f*p.dx)**2+(b-f*p.dz)**2
    dist=Math.min(d,dist)
    if(road!==undefined&&d<25){
      // Tangent planes blend across the inside bend. Using the height
      // of the nearest segment alone leaves a stair on the camber.
      const k=(1-d*.04)**16
      total+=k*(p.y+p.dy*t)
      weight+=k
    }
  }
  if(road===undefined)return Math.min(y,Math.sqrt(dist)+.053)
  if(!weight)return y
  // Let the high outside bank roll off over several metres while
  // preserving the full swept width of Momo's feet on the bend.
  const apron=2.48+1.89*smooth(40,44,x)*smooth(0,-5,z)*smooth(-12,-9,z)
  return mix(y,total/weight,smooth(apron,.64,Math.sqrt(dist))*smooth(6.05,8.9,road))
}

export const sunfoldGrade=(x:number,z:number,y:number,road:number)=>survey(x,z,y,road)
export const sunfoldPath=(x:number,z:number,d:number)=>survey(x,z,d)
