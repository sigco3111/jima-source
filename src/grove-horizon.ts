import {Group,Mesh,InstancedMesh,Color,Matrix4,Vector3,type Object3D} from 'three'
import {Draw} from './shape.ts'
import {distanceFade} from './visibility.ts'

/** Contract small triangles onto existing vertices in a local grid, so no
 * point can protrude beyond its source and roofs keep their authored slopes.
 * Keep all working buffers separate from the long-lived update closures. */
function wash(root:Group,cell:(m:Mesh)=>number){
  const draw=new Draw()
  const p=new Vector3(),colour=new Color(),instance=new Matrix4(),pose=new Matrix4()
  const triangles=new Set<number>()
  root.updateWorldMatrix(true,true)
  const inv=root.matrixWorld.clone().invert()
  function imprint(mesh:Mesh,pitch:number){
    const g=mesh.geometry,index=g.index
    const {position:v,color:c,uv}=g.attributes
    if(!index||!v||!c)return
    const scale=1/pitch
    const remap=new Uint32Array(v.count)
    const emitted=new Uint32Array(v.count)
    // Skip the many tiny blades and joints that contract to an edge or
    // point. Only vertices still carrying a face need a normal and UV.
    function corner(i:number){
      if(!emitted[i]){
        p.fromBufferAttribute(v,i).applyMatrix4(pose)
        colour.fromBufferAttribute(c,i)
        emitted[i]=1+draw.add(p,colour,uv?.getX(i)??0,uv?.getY(i)??0)
      }
      return emitted[i]-1
    }
    const bins=new Map<number,number>()
    const count=mesh instanceof InstancedMesh?mesh.count:1
    for(let k=0;k<count;k++){
      pose.multiplyMatrices(inv,mesh.matrixWorld)
      if(mesh instanceof InstancedMesh){
        mesh.getMatrixAt(k,instance)
        pose.multiply(instance)
      }
      bins.clear()
      if(k)emitted.fill(0)
      for(let j=0;j<v.count;j++){
        p.fromBufferAttribute(v,j).applyMatrix4(pose)
        const key=(Math.round(p.x*scale)*4096+Math.round(p.y*scale))*4096+Math.round(p.z*scale)
        let id=bins.get(key)
        if(id===undefined){
          id=j
          bins.set(key,id)
        }
        remap[j]=id
      }
      const first=g.drawRange.start,end=Math.min(index.count,first+g.drawRange.count)
      for(let j=first;j<end;j+=3){
        const s=remap[index.array[j]],t=remap[index.array[j+1]],u=remap[index.array[j+2]]
        if(s===t||t===u||u===s)continue
        const a=corner(s),b=corner(t),c=corner(u)
        // Both faces of a narrow blade can contract onto one double-sided
        // triangle. Keep only one so the pair cannot cancel its normal.
        const lo=Math.min(a,b,c),hi=Math.max(a,b,c)
        const key=(lo*131072+(a+b+c-lo-hi))*131072+hi
        if(triangles.has(key))continue
        triangles.add(key)
        draw.indices.push(a,b,c)
      }
    }
  }
  root.traverseVisible(m=>{
    if(!(m instanceof Mesh))return
    const pitch=cell(m)
    if(pitch>0)imprint(m,pitch)
  })
  return draw
}

/** One opaque colour wash of the actual planted forms. Alpha-cut foliage
 * and patterned textiles keep their own drawing throughout the transition. */
export function groveHorizon(root:Group,near:number,far:number,
  cell:(m:Mesh)=>number,retain?:Object3D){
  const frame=new Group()
  frame.name=root.name+' · horizon'
  root.parent!.add(frame)
  frame.position.copy(root.position)
  frame.quaternion.copy(root.quaternion)
  frame.scale.copy(root.scale)
  if(retain)frame.add(retain)
  const bank=wash(root,cell).build(frame,'paint',false,false)
  bank.name=root.name+' · distant colour'
  bank.visible=false
  const close=distanceFade(root,near,far)
  const horizon=distanceFade(bank,near,far,true)
  return (d:number)=>{
    horizon(d)
    return close(d)
  }
}
