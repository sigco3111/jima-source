import * as T from 'three'

/** Area-weighted normals for the indexed fitting mesh. Accumulate
 * in index order with the same float rounding as Three so the lighting
 * stays identical during a drag and after the final cut. */
export function fitNormals(geometry:T.BufferGeometry){
  const {index}=geometry
  const position=geometry.getAttribute('position')
  if(!index||!(position instanceof T.BufferAttribute)||position.itemSize!==3||
    !(position.array instanceof Float32Array))return geometry.computeVertexNormals()
  let normal=geometry.getAttribute('normal')
  if(!normal||position.count!==normal.count){
    normal=new T.BufferAttribute(new Float32Array(position.count*3),3)
    geometry.setAttribute('normal',normal)
  }
  if(!(normal instanceof T.BufferAttribute)||normal.itemSize!==3||
    !(normal.array instanceof Float32Array))return geometry.computeVertexNormals()
  const ids=index.array,p=position.array,n=normal.array
  n.fill(0)
  for(let i=0;i<ids.length;i+=3){
    const a=3*ids[i],b=3*ids[i+1],c=3*ids[i+2]
    const ux=p[c]-p[b],uy=p[c+1]-p[b+1],uz=p[c+2]-p[b+2]
    const vx=p[a]-p[b],vy=p[a+1]-p[b+1],vz=p[a+2]-p[b+2]
    const x=uy*vz-uz*vy,y=uz*vx-ux*vz,z=ux*vy-uy*vx
    n[a]+=x;n[a+1]+=y;n[a+2]+=z
    n[b]+=x;n[b+1]+=y;n[b+2]+=z
    n[c]+=x;n[c+1]+=y;n[c+2]+=z
  }
  for(let i=0;i<n.length;i+=3){
    const x=n[i],y=n[i+1],z=n[i+2]
    const inverse=1/(Math.sqrt(x*x+y*y+z*z)||1)
    n[i]=x*inverse;n[i+1]=y*inverse;n[i+2]=z*inverse
  }
  normal.needsUpdate=true
}
