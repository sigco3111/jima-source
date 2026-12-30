import * as T from 'three'
import {clamp,smooth} from './math.ts'
import type {stormHair} from './stormhair.ts'
type Hair=ReturnType<typeof stormHair>
const {abs,sin,cos,exp}=Math

/** Bake deflection directions before attaching the fine fibres. The
 * pin, root wrap and fitted layer behind the ears remain rigid. */
export function looseLocks(hair:Hair,rootStart:number){
  const {mesh,panels}=hair,g=mesh.geometry
  const p=g.attributes.position
  const modes=g.morphAttributes.position!,gain=mesh.morphTargetInfluences!
  const first=modes.length
  const fields=Array.from({length:3},()=>new T.BufferAttribute(new Float32Array(p.count*3),3))
  const [lateral,down,forward]=fields
  modes.push(...fields);gain.push(0,0,0)
  const last=new T.Vector3(),center=new T.Vector3(),direction=new T.Vector3()
  for(const panel of panels){
    const {n,start,rows,options,family}=panel
    const escape=start>=rootStart&&family==='part'&&(options.wind??0)>.185&&!options.plait
    if(!escape&&(start>=rootStart||options.trim||!(family==='sprig'||family==='fringe'||family==='cheek')))continue
    const tip=start+1+(rows-1)*n
    const tipY=p.getY(tip),tipZ=p.getZ(tip),x=abs(p.getX(tip))
    const near=(!escape&&family!=='sprig')||tipZ>-.032
    const freedom=clamp(((options.wind??.35)-.042)*2.32)
    if(freedom<.03)continue
    const eye=smooth(.111,.055,x)*smooth(.052,.097,tipZ)
    const ear=smooth(.112,.072,x)*smooth(.102,.135,tipY)*smooth(.082,.016,abs(tipZ+.016))
    const depth=(near?.0034:.0113)*freedom*(1-.72*eye)*(1-.81*ear)
    const root=Math.floor((near?.47:.30)*rows)
    const flow=Math.sign(-tipZ)||1
    for(let row=root;row<=rows;row++){
      const head=start+1+(row-1)*n,count=row===rows?1:n
      center.set(0,0,0)
      for(let i=head;i<head+count;i++){
        center.x+=p.getX(i);center.y+=p.getY(i);center.z+=p.getZ(i)
      }
      center.multiplyScalar(1/count)
      if(row===root){last.copy(center);continue}
      // Project the force onto the plane normal to the free length.
      // Use a secant to keep curled tips from kinking at the last row.
      direction.subVectors(center,last)
      const u=(row-root)/(rows-root)
      const w=depth*u*u*(1.5-.5*u)*smooth(.003,.042,direction.length())
      direction.normalize()
      const {x:dx,y:dy,z:dz}=direction
      const zFreedom=near?.38:.8
      for(let i=head;i<head+count;i++){
        lateral.setXYZ(i,w*flow*(1-dx*dx),-w*flow*dy*dx,-w*flow*dz*dx*zFreedom)
        down.setXYZ(i,w*dx*dy,-w*(1-dy*dy),w*dz*dy*zFreedom)
        forward.setXYZ(i,-w*dx*dz,-w*dy*dz,w*(1-dz*dz)*zFreedom)
      }
    }
  }

  const rotation=new T.Quaternion(),previous=new T.Quaternion(),delta=new T.Quaternion()
  const load=new T.Vector3(),force=new T.Vector3(),velocity=new T.Vector3()
  let started=false
  function tick(dt:number){
    const anchor=mesh.parent!
    const neck=anchor.parent as (T.Object3D&{shoulderFrame?:T.Quaternion})|null
    // Read the in-character orientation, never the turntable or camera.
    if(neck?.shoulderFrame||neck?.name==='Portrait socket')rotation.copy(neck.quaternion).multiply(anchor.quaternion)
    else rotation.copy(anchor.quaternion)
    const fresh=!started||dt>.18||abs(previous.dot(rotation))<.84
    if(!fresh&&dt<=0&&abs(previous.dot(rotation))>1-1e-12)return
    delta.copy(previous).invert().multiply(rotation)
    previous.copy(rotation)
    force.set(0,-1,0).applyQuaternion(rotation.invert())
    force.y*=-1
    if(fresh||dt<=0){
      velocity.setScalar(0);load.copy(force)
    }else{
      // Exact damped oscillator for a constant acceleration over one
      // frame. A turn pulls back on the temple and nape in opposite ways.
      const decay=exp(-10.4*dt),c=cos(13.7*dt),s=sin(13.7*dt)
      const hemisphere=delta.w>=0?1:-1
      force.x+=clamp(.586*hemisphere*delta.y/dt,-.94,.94)
      force.z+=clamp(.42*hemisphere*delta.x/dt,-.66,.66)
      for(const k of ['x','y','z'] as const){
        const x=load[k]-force[k],v=(velocity[k]+10.4*x)/13.7
        const x1=(x*c+v*s)*decay
        load[k]=force[k]+x1
        velocity[k]=(v*c-x*s)*13.7*decay-10.4*x1
      }
    }
    started=true
    gain[first]=clamp(load.x,-1.05,1.05)
    gain[first+1]=clamp(load.y,-1,1.02)
    gain[first+2]=clamp(load.z,-.9,.9)
  }
  return tick
}
