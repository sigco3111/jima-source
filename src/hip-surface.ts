import {Matrix3,Vector3,type SkinnedMesh,type BufferAttribute} from 'three'
import type {Fit,Joint} from './people.ts'
import {smooth} from './math.ts'

type Pad={id:number,x:number,y:number,z:number,left:number,gate:number,lift:number,carry:number,round:number,seat:number}
const {abs,max,min}=Math

/** Two continuous fields meet over the shared seat. Inside the fold,
 * slide the front of the thigh up and forward instead of averaging the
 * abdomen and thigh rotations into the hip. Outside, support the gluteal
 * arc down and back. Distances below are in pelvis coordinates.
 * The patch fades to zero at 56% of the femur. The knee sweep can
 * then blend its own support over these corrected positions. */
export function hipSurface(mesh:SkinnedMesh,fit:Fit){
  let geometry=mesh.geometry
  const bones=mesh.skeleton.bones as Joint[]
  const joint=(name:string)=>mesh.skeleton.getBoneByName(name) as Joint
  const pelvis=joint('Pelvis'),right=joint('Hip -1'),left=joint('Hip 1')
  const knee=joint('Knee 1')
  const pads:Pad[]=[],ranges:{start:number,end:number}[]=[]
  const transforms=bones.map(()=>new Matrix3())
  const translations=bones.map(()=>new Vector3()),point=new Vector3()
  const up=new Vector3(),front=new Vector3(),axis=new Vector3(),delta=new Vector3()
  const blended=new Matrix3()
  const slots=new Set<number>()
  let active=false
  function build(){
    geometry=mesh.geometry
    const {position:p,skinIndex:ids,skinWeight:w}=geometry.attributes
    const mm=.001*fit.scale
    const length=(left.rest.y-knee.rest.y)/mm
    const stop=.56*length
    // A full abdomen already occupies part of the fold. Measure once per
    // fit, so the clearance multiplier stays constant across adjacent faces.
    let belly=0
    for(let i=0;i<(geometry.userData.offset??p.count);i++){
      if(abs(p.getX(i))<left.rest.x&&abs(left.rest.y-p.getY(i))<110*mm)belly=max(belly,p.getZ(i)/mm)
    }
    const room=1-.5*smooth(110,133,belly)

    for(let i=0;i<(geometry.userData.offset??p.count);i++){
      const x=p.getX(i),y=p.getY(i),z=p.getZ(i)
      const d=(left.rest.y-y)/mm,depth=z/mm
      if(d<=-270||d>=stop||abs(depth)<1)continue
      let hip=0,limb=0,torso=0
      for(let j=4*i;j<4*i+4;j++){
        const b=bones[ids.array[j]]
        if(b===left||b===right)limb+=w.array[j]
        if(b===pelvis||b.name==='Spine'||b.name==='Rib cage'||b===left||b===right)torso+=w.array[j]
        if(b===pelvis||b===left||b===right)hip+=w.array[j]
      }
      if(torso<=.04)continue
      // Ease off over the iliac crest. Lifting the entire outer flank
      // drags the waist into the thigh during a seated twist.
      const side=(1-.52*smooth(.92,1.72,abs(x)/left.rest.x)*smooth(83,-30,d))*room
      const weight=mm*smooth(.04,.84,hip)
      const bank=smooth(stop,min(78,stop*.45),d)
      const anterior=weight*side*smooth(0,63,depth)
      const posterior=weight*smooth(0,94,-depth)
      const raise=smooth(-5,105,d)
      // Estimate depth loss in a 99 degree reference bend. The dot
      // product of the unmoved pelvis radial and the thigh anterior
      // is cos(99°). The femur contribution keeps its own radius.
      const compressed=(1-limb)*(.99*d+.16*depth)-limb*depth
      const slim=smooth(80,58,depth)
      const taper=smooth(89,144,d)*smooth(185,144,d)
      const trim=(11+7*slim)*taper+4*slim*smooth(-50,70,d)*smooth(152,70,d)
      const lift=anterior*bank*(min(70,max(0,(62+compressed)*.72+9))-trim)
      const carry=anterior*bank*(raise*16-11*smooth(-180,-95,d)*smooth(0,-95,d))
      const round=posterior*smooth(-125,6,d)*smooth(101,-10,d)*34
      const seat=posterior*smooth(-65,31,d)*bank*25
      if(!(depth>0||round||seat))continue
      for(let j=4*i;j<4*i+4;j++)if(w.array[j])slots.add(ids.array[j])
      const gate=side*smooth(-270,-90,d)*smooth(stop,.68*stop,d)*smooth(0,50,depth)*smooth(.01,.95,torso)
      pads.push({id:i,x,y,z,gate,left:smooth(-.061*fit.scale,.061*fit.scale,x),lift,carry,round,seat})
      const last=ranges.at(-1)
      if(last&&i-last.end<48)last.end=i
      else ranges.push({start:i,end:i})
    }
  }
  function upload(){
    const p=geometry.attributes.position as BufferAttribute
    for(const {start,end} of ranges){
      const lo=start*3,count=(end-start+1)*3
      if(!p.updateRanges.some(r=>r.start<=lo&&r.start+r.count>=lo+count))p.addUpdateRange(lo,count)
    }
    p.needsUpdate=true
  }
  function copyBind(target:BufferAttribute){
    for(const p of pads)target.setXYZ(p.id,p.x,p.y,p.z)
  }
  function restore(){
    if(!active)return
    copyBind(geometry.attributes.position as BufferAttribute)
    upload()
    active=false
  }
  function reset(){
    restore()
    pads.length=ranges.length=0
    slots.clear()
  }
  function flex(b:Joint){
    axis.set(0,-1,0).applyQuaternion(b.quaternion)
    const angle=Math.atan2(axis.dot(front),-axis.dot(up))
    return smooth(.48,1.92,angle)
  }
  function update(){
    if(mesh.geometry!==geometry)reset()
    if(!pads.length)build()
    up.set(0,1,0).applyQuaternion(pelvis.quaternion)
    front.set(0,0,1).applyQuaternion(pelvis.quaternion)
    const l=flex(left),r=flex(right)
    if(!max(l,r)){restore();return}
    for(const slot of slots){
      const b=bones[slot]
      const mat=transforms[slot]
      axis.set(b.scale.x,0,0).applyQuaternion(b.quaternion).toArray(mat.elements,0)
      axis.set(0,b.scale.y,0).applyQuaternion(b.quaternion).toArray(mat.elements,3)
      axis.set(0,0,b.scale.z).applyQuaternion(b.quaternion).toArray(mat.elements,6)
      translations[slot].copy(b.rest).applyMatrix3(mat).negate().add(b.position).sub(pelvis.position)
    }
    const {position:p,skinIndex:ids,skinWeight:w}=geometry.attributes
    for(const pad of pads){
      // Invert only the linear part for a displacement. Translation
      // cancels and the existing sockets still follow their own joints.
      const m=blended.elements
      m.fill(0)
      point.setScalar(0)
      for(let i=pad.id*4;i<pad.id*4+4;i++){
        const weight=w.array[i]
        if(!weight)continue
        point.addScaledVector(translations[ids.array[i]],weight)
        const a=transforms[ids.array[i]].elements
        for(let j=0;j<9;j++)m[j]+=weight*a[j]
      }
      const power=(r+(l-r)*pad.left)*smooth(.015,.12,abs(blended.determinant()))
      delta.copy(up).multiplyScalar((pad.lift-pad.seat)*power)
        .addScaledVector(front,(pad.carry-pad.round)*power)
      // Shear in the posed pelvis plane. Offsets parallel to h leave
      // station u unchanged, preserving the contour through the crease.
      point.add(axis.set(pad.x,pad.y,pad.z).applyMatrix3(blended)).add(delta).divideScalar(fit.scale)
      const y=point.dot(up),z=point.dot(front)
      const u=.92*z-.39*y,h=.92*y+.39*z
      const bulge=.059*smooth(-.104,.051,u)*smooth(.203,.065,u)*smooth(0,.067,h)*pad.gate*power*fit.scale
      delta.addScaledVector(up,.92*bulge).addScaledVector(front,.39*bulge).applyMatrix3(blended.invert())
      p.setXYZ(pad.id,pad.x+delta.x,pad.y+delta.y,pad.z+delta.z)
    }
    active=true
    upload()
  }
  return {update,reset,copyBind,get active(){return active}}
}
