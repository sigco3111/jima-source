import * as T from 'three'
import {smooth,TAU} from './math.ts'
import {V} from './shape.ts'

// The island's directional shadow can fall clear of the toes. One small
// transparent batch for the diffuse contact at both soles.
// Fit each ellipse to the local slope and fade as the paw leaves the ground.
export function contact(root:T.Group,ground:(x:number,z:number)=>number){
  const soles=['Hind 1','Hind -1'].map(key=>root.getObjectByName('Paw '+key)!)
  const g=new T.BufferGeometry(),n=12,stride=1+2*n
  const pos=new T.BufferAttribute(new Float32Array(soles.length*stride*3),3).setUsage(T.DynamicDrawUsage)
  const rgba=new T.BufferAttribute(new Float32Array(soles.length*stride*4),4).setUsage(T.DynamicDrawUsage)
  const indices:number[]=[],ring=Array.from({length:n},(_,i)=>V(Math.sin(TAU*i/n),0,Math.cos(TAU*i/n)))
  for(let i=0;i<soles.length;i++){
    const first=i*stride
    for(let k=0;k<n;k++){
      const j=first+1+k,l=first+1+(k+1)%n
      indices.push(first,j,l,j,j+n,l,l,j+n,l+n)
    }
  }
  g.setIndex(indices);g.setAttribute('position',pos);g.setAttribute('color',rgba)
  g.boundingSphere=new T.Sphere(V(),2.2)
  const mesh=new T.Mesh(g,new T.MeshBasicMaterial({
    vertexColors:true,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1
  }))
  mesh.name='Foot shadows'
  root.add(mesh)
  const p=V()
  let lastFade=-1
  return (distance:number,planted=false)=>{
    mesh.visible=distance<16
    if(!mesh.visible){lastFade=-1;return}
    const fade=smooth(16,9,distance)
    if(planted&&lastFade===fade)return
    lastFade=fade
    const yaw=root.rotation.y,c=Math.cos(yaw),s=Math.sin(yaw)
    for(let i=0;i<soles.length;i++){
      const paw=soles[i]
      p.copy(paw.position)
      const x=root.position.x+c*p.x+s*p.z,z=root.position.z-s*p.x+c*p.z
      const y=ground(x,z)-root.position.y
      const alpha=fade*smooth(.161,.002,p.y-y)
      const a=paw.rotation.y,ca=Math.cos(a),sa=Math.sin(a)
      const dx=Math.tan(paw.rotation.z),dz=-Math.tan(paw.rotation.x)
      for(let j=0;j<stride;j++){
        const r=j===0?0:j>n?1:.56,v=ring[(j+n-1)%n]
        const u=v.x*r*.444,w=v.z*r*.579+.111,k=i*stride+j
        pos.setXYZ(k,p.x+u*ca+w*sa,y+.008+dx*u+dz*w,p.z-u*sa+w*ca)
        rgba.setXYZW(k,.026,.018,.014,alpha*(j===0?.61:j>n?0:.41))
      }
    }
    pos.needsUpdate=rgba.needsUpdate=true
  }
}
