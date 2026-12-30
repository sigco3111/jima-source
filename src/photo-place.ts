import {EXPANSE,POOL,springGate} from './map.ts'
import {turningCourt} from './caravan.ts'
import {onNorthBank} from './folk-ground.ts'
import {homePlots} from './home-sites.ts'
import {ford} from './stream-bed.ts'
import {nursery,shrine} from './plaza.ts'
import {wharf} from './turtle-route.ts'
import {exposureVisitor,wolfSite} from './moon-site.ts'

const homes=['Shell Workshop','Beacon','Glasshouse','Sail Loft']

// Caption the photographer's surroundings, never a quest target or a
// creature in the frame. Boarding at the pier keeps the same caption.
export function photoPlace(x:number,z:number,afloat:boolean):string{
  if(!Number.isFinite(x)||!Number.isFinite(z))return 'Jima'
  const near=(a:number,b:number,r:number)=>Math.hypot(x-a,z-b)<=r
  if(afloat)return near(wharf.mooring.x,wharf.mooring.z,3)?'Haven Wharf':'Open Water'
  if(z>=wharf.start&&z<=wharf.end&&Math.abs(x-wharf.x)<=wharf.half)return 'Haven Wharf'
  if(near(POOL.x,POOL.z,7))return 'Tide Pool'
  // The last two field terraces sit inside the north bank terrain mask.
  if(x>=38.5&&x<=51.5&&z>=-27.4&&z<=-10.5)return 'Sunfold Fields'
  if(onNorthBank(x,z)&&x<69)return 'North Bank'
  if(x<=16)return x< -5?'Coast Path':'Shell Beach'
  if(near(turningCourt.x,turningCourt.z,turningCourt.radius))return 'Haven Landing'
  if(x<turningCourt.x)return 'Windwood'

  // Only the village plan uses a local east-west origin.
  const u=x-EXPANSE
  const house=homePlots.findIndex(([a,b])=>Math.abs(u-a)<=4&&Math.abs(z-b)<=5.8)
  if(house>=0)return homes[house]
  if(Math.abs(u-ford.x)<=ford.span&&Math.abs(z-ford.z)<=ford.half)return 'Stone Bridge'
  if(near(EXPANSE+springGate[0],springGate[1],4.85))return 'Spring Hall'
  if(near(EXPANSE+shrine.x,shrine.z,4.15))return 'Bell Court'
  if(z>=nursery.rows[0]-.7&&z<=nursery.rows[1]+1&&Math.abs(u-nursery.x)<5)return 'Rain Nursery'
  // The bend past the east end of the Long Table opens onto the cape.
  if(x>=exposureVisitor.x-1&&z< -34.5&&near(wolfSite.x,wolfSite.z,13))return 'Moon Cape'
  if(z< -21)return x<81?'West Hillside':z< -45?'North Terrace':'Upper Terrace'
  if(u>ford.x+ford.span&&u<42&&z>0&&z<nursery.rows[0])return 'Haven Market'
  return 'Haven'
}
