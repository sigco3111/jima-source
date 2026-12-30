import {fitoutBoxes} from './luma-fitout-plan.ts'

/** World metres. All public floors align with the six-metre shelf.
 * open distinguishes the four large civic halls on the original map.
 * Every lot now has a public ground floor. */
export const lumaY=6
export type LumaLot={name:string,x:number,z:number,w:number,d:number,face:1|-1,levels:number,roof:number,colour:number,open:boolean}
const lot=(name:string,x:number,z:number,w:number,d:number,face:1|-1,levels:number,roof:number,colour:number,open=false):LumaLot=>
  ({name,x,z,w,d,face,levels,roof,colour,open})

// The wide door at either end leads out into a different street. The
// outdoor work court east of the kitchen belongs to the kiln keepers.
export const lumaHalls=[
  lot('Sunplum Kitchen',199,-48,12,14,1,2,0,3,true),
  lot('Knot House',241,-21,12,14,-1,3,1,1,true),
  lot('Lantern Hall',261,-48,11,14,1,2,2,2,true),
  lot('Shell Garden',179,-21,11,14,-1,2,3,0,true)
]
export const lumaPlan:LumaLot[]=[
  ...lumaHalls,
  // Trades facing the main street. Upper workshops look out beyond
  // their neighbours, leaving pockets of daylight around the doors.
  lot('Post house',173,-47,6.6,10,1,3,1,1),
  lot('Tea steps',181.5,-47,8,11,1,2,2,0),
  lot('Acorn mill',174,-55,8,4.5,-1,2,3,4),
  lot('Oarwright',182,-55.4,6.5,5,-1,1,0,3),
  lot('Storm office',235,-48.5,7.2,13,1,4,3,1),
  lot('Braiders',244,-46.5,7.7,10,1,2,0,5),
  lot('Shell cutters',244,-55,7,4.5,-1,2,1,2),
  lot('Watch loft',270.5,-49,5.3,14,1,4,1,0),
  lot('Kiln records',194.9,-22.5,6.5,11,-1,3,2,4),
  lot('Pot house',203,-23,7.5,9,-1,2,0,2),
  lot('Coopers',199,-14.5,13,5,1,2,2,0),
  lot('Dye rooms',258,-22,8.2,11,-1,2,0,5),
  lot('Pearl exchange',268,-22.5,10,10,-1,3,3,4),
  lot('Tide baths',263,-14,16,4.7,1,1,2,1),
  // The tall sides of the two garden courts frame the axis without
  // filling the light well above either planting bed.
  lot('Dew library',212,-16,7,7,-1,4,1,1),
  lot('Salt clock',227.5,-17,6.4,9,-1,3,2,0),
  lot('West cistern',212,-56,6.5,3.5,1,2,2,3),
  lot('Cloud reader',226.5,-52,6,11,1,4,3,2),
  // Northern rooftops. A deep market lane runs along their fronts.
  lot('Paper rooms',172,-71,7.5,12,1,2,0,4),
  lot('Bindery',181,-69,7,10,1,3,1,0),
  lot('Dry store',182,-76.5,7.5,4,-1,1,2,2),
  lot('Lantern school',196,-71,8,14,1,3,2,0),
  lot('Cistern loft',205,-69,7,11,1,2,3,3),
  lot('North dial',213,-71,7,13,1,5,1,1),
  lot('Glass orchard',228,-70,8,12,1,3,3,3),
  lot('Ropewalk',238,-72,9,13,1,2,2,4),
  lot('Spindles',246,-68,5,9,1,3,0,2),
  lot('Menders',258,-70,8,12,1,2,0,5),
  lot('Blue kite',269,-70,10,11,1,3,1,1),
  // South balconies catch the wind before it reaches the city.
  lot('Water gate',173,1,8,13,-1,4,3,3),
  lot('Meal house',182,0,7,10,-1,2,0,0),
  lot('Candlers',197,1,9,12,-1,2,2,5),
  lot('Oil press',207,0,7.5,10,-1,1,3,4),
  lot('East loft',214,1,5,12,-1,3,1,2),
  lot('Cloud watch',227,1,7,13,-1,4,1,4),
  lot('Shell washers',235,2,7,11,-1,2,0,1),
  lot('Dyers',244,0,8,10,-1,3,0,5),
  lot('Charthouse',259,1,9,12,-1,2,2,2),
  lot('Rain bell',269,0,8,11,-1,3,3,0)
]

export const lumaHomes=lumaPlan.slice(lumaHalls.length)
// The block behind each of these workshops shares the service alley.
// Never put an apparent exit into a slit between two joined roofs.
const joined=new Set(['Post house','Tea steps','Acorn mill','Oarwright','Braiders','Shell cutters',
  'Kiln records','Pot house','Coopers','Dye rooms','Pearl exchange','Tide baths','Bindery','Dry store'])
export const through=(a:LumaLot)=>!joined.has(a.name)
const quiet=new Set(['Paper rooms','Cistern loft','Blue kite','East loft','Cloud watch','Charthouse'])
export function opening(a:LumaLot,front:boolean){
  if(a.open)return 3
  if(!front)return through(a)?2:0
  if(quiet.has(a.name))return 2.24
  return a.w>=8?2.8:a.w>=6?2.48:2.24
}

// Paired sliding screens run on the same rail as the collision aperture.
// They are a local courtesy, not a lock. All six homes have a second door.
export const screens=lumaHomes.filter(a=>quiet.has(a.name)).map(a=>({
  a,x:a.x,z:a.z+a.face*(a.d/2-.12),half:opening(a,true)/2,split:1,target:1
}))
export type LumaScreen=typeof screens[number]
export function resetLumaScreens(){
  for(const rail of screens)rail.split=rail.target=1
}

export const crownFeet=[[210,-43],[230,-43],[210,-26],[230,-26]]
export const gateFeet=[[167.8,-40.2],[167.8,-28.8],[274,-39],[274,-30]]
export const lumaBeds=[
  [193.8,-56.68],[204.3,-56.68],[256.1,-56.68],[265.85,-56.68],
  [174.1,-12.35],[183.9,-12.35],[235.6,-12.35],[246.4,-12.35],
  [215.9,-50.6],[214,-23.9],[225.9,-24.2],[171.3,-19],
  [215.8,-44.2],[224.2,-43.9],[233,-24.3]
]
// Work table, shelf, window seat, rear storage. Local +Z faces the avenue.
export const hallFurniture=[
  [-3.33,1.74,2.66,1.37],[-4.71,-2.93,.85,4.72],
  [3.93,1.65,1.2,5],[3.3,-4.95,2.7,1.48],[-3.75,5.65,1.6,.93]
]

type Solid={x:number,z:number,w:number,d:number,opaque:boolean}
const solids:Solid[]=[]
const wall=(x:number,z:number,w:number,d:number)=>solids.push({x,z,w:w/2,d:d/2,opaque:true})
// Tables carry the interaction anchors themselves. Display stands and
// planting beds are also below eye level, though they block the feet.
const fitting=(x:number,z:number,w:number,d:number)=>solids.push({x,z,w:w/2,d:d/2,opaque:false})
for(const a of lumaPlan){
  const {x,z,w,d,face}=a
  for(const s of [-1,1]){
    wall(x+s*(w-.24)/2,z,.4,d)
    if(a.open)fitting(x+s*(w+2.3)*.25,z+face*(d/2+.367),2.84,.783)
    for(const r of [-1,1]){
      const gap=opening(a,r===face)
      wall(x+s*(w+gap)/4,z+r*(d-.24)/2,(w-gap)/2+.16,.42)
    }
  }
  const furniture=a.open?hallFurniture:fitoutBoxes(a,lumaHomes.indexOf(a))
  for(const [u,v,b,l] of furniture)fitting(x+face*u,z+face*v,b,l)
}
for(const [x,z] of crownFeet)wall(x,z,2.6,2.6)
for(const [x,z] of gateFeet)wall(x,z,1.8,1.8)
for(const [x,z] of lumaBeds)fitting(x,z,1.95,1.95)

// A single bucket covers an ordinary step or either half of a reach
// centred here. Larger queries can cross several, so use the full list.
const halo=2
const cells=new Map<number,Solid[]>()
const cell=(x:number,z:number)=>Math.floor(x/8)+64*Math.floor(z/8)
for(const a of solids){
  for(let x=Math.floor((a.x-a.w-halo)/8);x<=Math.floor((a.x+a.w+halo)/8);x++)
    for(let z=Math.floor((a.z-a.d-halo)/8);z<=Math.floor((a.z+a.d+halo)/8);z++){
      const key=x+64*z,lot=cells.get(key)
      if(lot)lot.push(a)
      else cells.set(key,[a])
    }
}
export function lumaClear(x:number,z:number,r=.222){
  if(x<166-r||x>276+r||z< -80-r||z>10+r)return true
  for(const p of screens){
    if(p.split===1||Math.abs(z-p.z)>.08+r)continue
    const u=Math.abs(x-p.x)
    if(u<=p.half+r&&u+r>=p.split*p.half)return false
  }
  const local=r>halo?solids:cells.get(cell(x,z))
  if(!local)return true
  for(const a of local){
    const dx=Math.abs(x-a.x)-a.w,dz=Math.abs(z-a.z)-a.d
    if(dx>r||dz>r)continue
    if(dx<=0||dz<=0||dx*dx+dz*dz<=r*r)return false
  }
  return true
}

type Place={x:number,z:number}

// Segment against a rectangle. Compare their projections along both
// wall axes and the segment normal. No sampling through a thin jamb.
// (x,z) is the midpoint relative to the box, (u,v) the half segment.
function crosses(x:number,z:number,u:number,v:number,w:number,d:number){
  return Math.abs(x)<=w+Math.abs(u)&&Math.abs(z)<=d+Math.abs(v)&&
    Math.abs(x*v-z*u)<=w*Math.abs(v)+d*Math.abs(u)
}

/** Unobstructed interaction from an eye to an anchor in world metres. */
export function lumaSight(a:Place,b:Place){
  const u=(b.x-a.x)*.5,v=(b.z-a.z)*.5,x=a.x+u,z=a.z+v
  const w=Math.abs(u),d=Math.abs(v)
  if(x+w<166||x-w>276||z+d< -80||z-d>10)return true
  const local=w>halo||d>halo?solids:cells.get(cell(x,z))
  if(local)for(const p of local){
    if(p.opaque&&crosses(x-p.x,z-p.z,u,v,p.w,p.d))return false
  }
  for(const p of screens){
    if(p.split===1||Math.abs(z-p.z)>d+.08||Math.abs(x-p.x)>w+p.half)continue
    // The shared handle anchor lies on the rail itself. From either
    // street or room a visitor must still be able to open closed leaves.
    if(b.x===p.x&&b.z===p.z)continue
    const half=(1-p.split)*p.half*.5,offset=p.half-half
    if(crosses(x-p.x+offset,z-p.z,u,v,half,.08)||
       crosses(x-p.x-offset,z-p.z,u,v,half,.08))return false
  }
  return true
}
