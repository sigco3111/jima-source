import * as T from 'three'
import {Draw,material,V,type Point,vec} from './shape.ts'

// One set of bind matrices shared by paint and living wood. The armature
// stays local to the animal, so moving it around the island never rebakes UVs.
export function bearRig(){
  const root=new T.Group(),bones:T.Bone[]=[]
  root.name='Latchback'
  const batch=()=>({d:new Draw(),ids:[] as number[],weights:[] as number[]})
  const paints=batch(),cedar=batch()
  function joint(parent:T.Object3D,name:string,location:Point=[0,0,0]){
    const b=new T.Bone()
    b.name=name;b.position.copy(vec(location))
    parent.add(b);bones.push(b)
    return b
  }
  type Seam=(p:T.Vector3)=>[T.Bone,number]
  function bind(b:T.Bone,d:Draw,finish:boolean|'gold'|'inlay'|'jade'=false,blend?:Seam,absolute=false){
    const q=finish===true?cedar:paints,base=q.d.count,p=V()
    b.updateWorldMatrix(true,false)
    const id=bones.indexOf(b)
    for(let i=0;i<d.count;i++){
      p.fromArray(d.pos,i*3)
      const other=blend?.(p),w=other?.[1]??0
      if(!absolute)p.applyMatrix4(b.matrixWorld)
      q.d.pos.push(p.x,p.y,p.z)
      q.d.colors.push(d.colors[i*3],d.colors[i*3+1],d.colors[i*3+2])
      // The night puzzle uses shell inlay on bronze and a translucent
      // dial. Keep both on the existing paint batch. See latchBronze.
      if(finish==='gold'||finish==='inlay')q.d.uv.push(p.z+(finish==='inlay'?20:10),p.y+.45*p.x+10)
      else if(finish==='jade')q.d.uv.push(p.z-10,p.y)
      else q.d.uv.push(d.uv[2*i],d.uv[2*i+1])
      q.ids.push(id,other?bones.indexOf(other[0]):0,0,0)
      q.weights.push(1-w,w,0,0)
    }
    for(const i of d.indices)q.d.indices.push(base+i)
  }
  function finish(){
    root.updateMatrixWorld(true)
    const skeleton=new T.Skeleton(bones)
    for(const q of [paints,cedar]){
      const g=q.d.geometry()
      g.setAttribute('skinIndex',new T.Uint16BufferAttribute(q.ids,4))
      g.setAttribute('skinWeight',new T.Float32BufferAttribute(q.weights,4))
      const mesh=new T.SkinnedMesh(g,material('paint'))
      mesh.name=q===cedar?'Living cedar':'Aged bronze and inlay'
      mesh.material.name=q===cedar?'latchwood':'latchgold'
      mesh.castShadow=mesh.receiveShadow=true
      mesh.bind(skeleton,new T.Matrix4())
      // The open cabinet reaches two metres forward of the hips.
      mesh.boundingSphere=new T.Sphere(V(0,1.88,.25),2.74)
      root.add(mesh)
    }
    return root
  }
  // Sculpt continuous forms in one bind pose, independent of pivot choice.
  const trace=(b:T.Bone,d:Draw,m:boolean|'gold'=true,seam?:Seam)=>bind(b,d,m,seam,true)
  return {root,joint,bind,trace,finish}
}
export type BearRig=ReturnType<typeof bearRig>
