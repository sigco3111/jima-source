// Metres in the house frame. The street is at +Z. Yaw turns +Z toward
// +X and describes the front of a work surface or the foot of a bed.
export type Placement={x:number,z:number,yaw:number}
export type Partition={x0:number,x1:number,z:number,depth?:number}
export type HomePlan={
  desk:Placement,cabinet:Placement,seat:Placement,bed:Placement,
  chest:Placement,plant:Placement,archive:Placement,relief:Placement
}
const left=()=>({x0:-3.6,x1:-1.237,z:0})
const right=()=>({x0:1.237,x1:3.6,z:0})
export const partitions:Partition[][]=[[left()],[left(),right()],[right()],[]]

// A single survey for interior finishes, the outside elevations and walking.
// Heights are always measured from the street-level floor. The paired
// landings at the back leave a continuous aisle to the balcony at the front.
export const upperLevel=3.54,slabDepth=.18
export const homeStairsPlan=[1,-1,1,-1].map(sign=>({
  bottomX:-2.225*sign,topX:2.225*sign,z:-3.51,width:1.48,steps:19
}))
export const balconyDoor=.81,balconyHead=5.76
// North bank entrances align with the clear landing at the head of
// each internal stair. Z increases from the lane towards the loft.
export const rearLoft=(id:number)=>id===1||id===3
export const rearLoftX=-2.85,rearLoftHalf=.71,rearLoftWidth=2.02
export const rearLoftBack=-7.19,rearLoftTop=-5.79,rearLoftSteps=4,rearLoftGround=3.84
export const balconies=[
  {half:1.82,front:6.02},{half:1.54,front:6.18},
  {half:2.32,front:6.01},{half:3.38,front:6.15}
]
// Clear glass, measured to the jambs. Pairs are centred at x±2.39 and
// z±2.22 respectively. The single stair window straddles x=0.
export const upperSill=4.32,upperHead=5.61
export const upperWindows=[
  {front:.88,side:1.21,rear:1.89},{front:.819,side:1.16,rear:1.62},
  {front:1.087,side:1.50,rear:2.45},{front:1.02,side:1.38,rear:1.72}
]

const east=Math.PI/2,west=-east,north=Math.PI
const at=(x:number,z:number,yaw=0):Placement=>({x,z,yaw})
export const homePlans:HomePlan[]=[
  // Nao. The long open side lets rolled charts come in from the landing.
  // A crosswise bunk lies upstairs, against the cool, shaded side.
  {
    desk:at(2.82,1.97,west),seat:at(1.964,2.984,-.357),
    cabinet:at(-2.878,2.047,east),chest:at(2.932,-1.308,west),
    bed:at(-1.968,-1.186,east),plant:at(-2.86,-.764),
    archive:at(-2.526,.239),relief:at(2.703,4.397,north)
  },
  // Isao. A public writing room faces the door. A pair of panels forms
  // the private stair hall where he keeps the chest beneath the window.
  {
    desk:at(2.855,2.232,west),seat:at(1.964,2.984,2.23),
    cabinet:at(-2.936,2.216,east),chest:at(-2.923,-1.37,east),
    bed:at(-2.47,1.58),plant:at(2.815,-.754),
    archive:at(-2.526,.239),relief:at(2.522,.08)
  },
  // Rin. Dewflowers need the shaded window. Her unbroken planting
  // aisle runs up the left wall, across from a sheltered storage nook.
  {
    desk:at(-2.762,2.12,east),seat:at(-1.91,1.121,.287),
    cabinet:at(2.956,2.665,west),chest:at(2.942,-1.37,west),
    bed:at(2.469,.97,north),plant:at(-2.829,-.453),
    archive:at(2.526,.239),relief:at(-2.703,4.397,north)
  },
  // Kei. An open loft keeps a full length of sailcloth clear between
  // the door and loom. The small chest stores cloth near the entrance.
  {
    desk:at(-2.82,-1.332,east),seat:at(-1.949,-.354,-.792),
    cabinet:at(2.972,.439,west),chest:at(-2.925,1.293,east),
    bed:at(-2.355,-.178,.17),plant:at(2.916,3.566),
    archive:at(-2.621,4.24,north),relief:at(2.703,4.397,north)
  }
]
