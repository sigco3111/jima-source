import * as T from 'three'
import {type Joint,type person,reach} from './people.ts'
import {V} from './shape.ts'
import {smooth} from './math.ts'

type Figure=ReturnType<typeof person>
const X=V(1),Y=V(0,1),Z=V(0,0,1)
const palmUp=new T.Quaternion().setFromAxisAngle(X,-Math.PI/2)
const thumbAxis=V(0,-1,0).applyAxisAngle(X,-.846)
// The palm faces +X, fingers extend along -Y and the thumb side is +Z.
// These contact angles fit the *skinned pads* of the field hand around a
// 64 mm yunomi. Each row gives the three joint bends and the finger's fan.
// All dimensions scale with that hand, independently of shoulder width.
const contact=[
  [.58897,.43079,.38918,.02568],
  [.65367,.51458,.44520,.01783],
  [.57426,.46160,.45751,.01382],
  [.40307,.25628,.42141,-.06533]
]
const opposition=[[.01426,-.28682],[.12064,-.214],[-.24836,-.21127]]
function profile(digit:number,part:number,loose:boolean){
  if(digit===4){
    const [a,b]=opposition[part],az=a+(loose?.34:0),up=b+(loose?.105:0)
    const direction=V(Math.cos(az)*Math.cos(up),Math.sin(az)*Math.cos(up),Math.sin(up))
    return new T.Quaternion().setFromUnitVectors(thumbAxis,direction)
  }
  const row=contact[digit]
  const bend=(row[0]+(part?row[1]:0)+(part===2?row[2]:0))*(loose?.32:1)
  return new T.Quaternion().setFromAxisAngle(X,row[3]+(loose?(digit-1.5)*.046:0))
    .multiply(new T.Quaternion().setFromAxisAngle(Z,bend))
}

export function teaHand(figure:Figure){
  const arm=figure.arms[0],{shoulder,elbow,wrist}=arm,k=figure.fit.scale
  const fingers=['Index','Middle','Ring','Little','Thumb'].map((name,digit)=>{
    let previous=wrist
    return [0,1,2].map(part=>{
      const joint=figure.mesh.skeleton.getBoneByName(name+' -1 '+part) as Joint
      const offset=joint.rest.clone().sub(previous.rest)
      previous=joint
      return {joint,offset,loose:profile(digit,part,true),closed:profile(digit,part,false)}
    })
  })
  const axis=V(),target=V(),base=V(),pole=V(),turn=new T.Quaternion(),grasp=new T.Quaternion()
  const carry=new T.Quaternion()
  const center=V(.04845,-.0698,.0006).multiplyScalar(k)
  const seated=new T.Quaternion().setFromAxisAngle(Y,.127)
  const spread=.019*k
  // Adjust the length of the stand's legs once per fitting. With short
  // arms the usual hip-height saucer can lie beyond the reach sphere.
  // Reserve room for breathing and for the hand opening beside the cup.
  function lowestSeat(seat:{x:number,z:number},fitted:boolean){
    turn.copy(seated).multiply(palmUp)
    axis.copy(center).addScaledVector(X,spread).applyQuaternion(turn)
    const x=seat.x-axis.x-shoulder.rest.x,z=seat.z-axis.z-shoulder.rest.z
    // The fitting rig also draws its narrower shoulder socket back
    // through the turn. Leave that travel in the elbow at full reach.
    const length=shoulder.rest.y-wrist.rest.y-(fitted?.035:.016)*k
    return shoulder.rest.y+axis.y-Math.sqrt(Math.max(0,length*length-x*x-z*z))
  }
  function place(cup:T.Group,prepare:number,arrive:number,grip:number,lift:number,drink:number){
    if(!prepare)return
    // Rotate around the cup axis without changing which knuckle touches
    // the glaze. Carry the little finger underneath as the elbow flexes.
    cup.quaternion.multiply(turn.setFromAxisAngle(Y,.577*lift+.922*drink))
    turn.copy(seated).premultiply(cup.quaternion).multiply(palmUp)
    axis.set(-spread*(1-grip),0,0).sub(center)
    target.copy(axis).applyQuaternion(turn).add(cup.position)
    const loose=1-arrive
    target.x-=.073*k*loose
    target.y+=.091*k*loose
    target.z-=.089*k*loose
    target.lerp(wrist.position,1-prepare)
    const arc=4*prepare*(1-prepare)
    target.z-=.099*k*arc
    target.x-=.043*k*arc
    // Preserve the existing elbow plane while picking the arm up from its
    // resting position. A hand can approach from either side of vertical.
    base.copy(shoulder.position)
    axis.subVectors(wrist.position,base).normalize()
    pole.subVectors(elbow.position,base)
    pole.addScaledVector(axis,-pole.dot(axis)).normalize()
    axis.set(-.7-.52*lift,-.91+.054*lift,-.42+.43*lift-.086*drink)
    pole.lerp(axis,smooth(0,.81,prepare))
    reach(shoulder,elbow,wrist,base,target,pole)
    carry.copy(wrist.quaternion).invert()
    wrist.quaternion.slerp(turn,prepare)
    carry.premultiply(wrist.quaternion)
    // Start from the articulated hand's own local curls, retaining those
    // rolls through the first part of the reach and last part of release.
    for(const [i,chain] of fingers.entries()){
      const amount=smooth(.023*i,1,grip)
      let parent=wrist
      for(const {joint,offset,loose,closed} of chain){
        grasp.copy(loose).slerp(closed,amount).premultiply(wrist.quaternion)
        joint.position.copy(offset).applyQuaternion(parent.quaternion).add(parent.position)
        joint.quaternion.premultiply(carry).slerp(grasp,prepare)
        parent=joint
      }
    }
    arm.deform()
    figure.bends?.refreshArm(arm.s)
  }
  return {place,lowestSeat}
}
