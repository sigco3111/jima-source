/** 100STYLE, Followed_ID.bvh, frames 537–657. See THIRD_PARTY.md. */
export const attentionCredit = {
  title: 'The 100STYLE Dataset – Followed_ID',
  author: 'Ian Mason, Sebastian Starke and Taku Komura',
  source: 'https://zenodo.org/records/8127870',
  project: 'https://www.ianxmason.com/100style/',
  license: 'https://creativecommons.org/licenses/by/4.0/',
  changes: 'JIMA isolated a planted look behind, removed stance drift and fitted a smaller, mirrorable glance with independent hip, chest and head timing.'
} as const

export const attentionDuration=2

// Cubic spline controls at 15 Hz. Side and forward in hundredths of
// a millimetre, then pelvis yaw, chest YXZ and head YXZ in 0.0001 rad.
const keys=new Int16Array([
  9,-4,-11,-36,-18,7,-231,5,25,
  82,36,-71,-266,-29,28,-1617,34,103,
  131,112,-125,-474,-4,34,-2855,125,253,
  212,224,-197,-721,29,40,-4284,310,207,
  360,251,-275,-973,147,56,-5554,530,-112,
  514,212,-355,-1170,287,69,-6396,692,-295,
  608,242,-431,-1338,337,110,-6829,778,-253,
  689,301,-501,-1496,344,153,-7117,810,-230,
  763,345,-565,-1628,338,169,-7340,822,-266,
  836,336,-617,-1731,326,153,-7519,817,-332,
  898,280,-650,-1796,310,106,-7591,797,-382,
  908,203,-661,-1820,269,29,-7501,760,-439,
  814,162,-645,-1800,142,-43,-6980,695,-452,
  706,159,-617,-1705,31,-43,-5874,573,-175,
  656,124,-575,-1533,29,0,-4627,447,115,
  628,56,-517,-1326,68,16,-3480,361,260,
  574,-6,-451,-1124,98,0,-2556,269,340,
  502,-61,-387,-950,123,-39,-1888,165,303,
  445,-124,-333,-808,150,-60,-1439,89,240,
  418,-196,-285,-684,196,-36,-1138,50,203,
  376,-245,-244,-574,229,6,-902,35,147,
  313,-285,-210,-474,239,31,-696,33,105,
  252,-326,-175,-378,233,48,-523,35,56,
  197,-359,-137,-285,214,62,-379,33,7,
  145,-341,-91,-201,168,56,-243,26,-13,
  99,-310,-53,-130,133,47,-139,21,-23,
  25,-111,-10,-25,49,17,-22,5,-15,
])

/** A single glance from rest. Direction -1 looks to the character's
 * right, +1 to their left. Positive pitch tips down. Angles are offsets
 * in the figure frame, so each joint receives its own turn exactly once.
 * The caller owns the clock, interruptions, focus and hand contacts. */
export function attentionTake(age:number,direction:-1|1=-1,reduced=false,influence=1){
  if(!(age>0&&age<attentionDuration)||!Number.isFinite(influence)||influence<=0)return
  if(direction!==-1&&direction!==1)return
  const gain=Math.min(1,influence)*(reduced?.34:1)
  const mirror=-direction
  const frame=age*15,k=Math.floor(frame),u=frame-k,v=1-u
  const a=v*v*v,b=4-6*u*u+3*u*u*u,c=4-6*v*v+3*v*v*v,d=u*u*u
  // Three zero controls at either end bring position, velocity and
  // acceleration back to the live stance without retiming the turn.
  const i=k*9
  const read=(column:number)=>{
    const j=i+column
    return (a*(keys[j-27]??0)+b*(keys[j-18]??0)+c*(keys[j-9]??0)+d*(keys[j]??0))*gain/6
  }
  return {
    side:mirror*read(0)*.00001,forward:read(1)*.00001,
    pelvisYaw:mirror*read(2)*.0001,
    chestYaw:mirror*read(3)*.0001,chestPitch:read(4)*.0001,chestRoll:mirror*read(5)*.0001,
    yaw:mirror*read(6)*.0001,pitch:read(7)*.0001,roll:mirror*read(8)*.0001,
    credit:attentionCredit
  }
}

export type AttentionGesture=NonNullable<ReturnType<typeof attentionTake>>
