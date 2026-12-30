import {DynamicDrawUsage,type BufferAttribute,type BufferGeometry} from 'three'
import {smooth} from './math.ts'

type Row={index:number,d:number,fade:number,normalOffset:number}
export type LimbNormals=ReturnType<typeof fan>
type Limb={rows:Row[],upper:number,lower:number,normals?:LimbNormals}

/** Restrict lighting to the centre of the bend. A triangle on the edge
 * of the correction is useful as support, but a vertex with an incomplete
 * fan must keep its authored normal. Scan the index once for all limbs. */
export function bindLimbNormals(geo:BufferGeometry,links:Limb[]){
  const normal=geo.attributes.normal as BufferAttribute,index=geo.index!.array
  normal.setUsage(DynamicDrawUsage)
  const owner=new Int8Array(normal.count).fill(-1),local=new Int32Array(normal.count)
  const weight=new Float32Array(normal.count),faces=links.map(()=>[] as number[])
  for(let j=0;j<links.length;j++){
    const {rows,upper,lower}=links[j]
    for(let i=0;i<rows.length;i++){
      const {index:v,d,fade}=rows[i]
      owner[v]=j
      local[v]=i
      weight[v]=smooth(.06,.66,fade)*smooth(.46,.29,Math.abs(d)/(d<0?upper:lower))
    }
  }
  for(let i=0;i<index.length;i+=3){
    const a=index[i],b=index[i+1],c=index[i+2],j=owner[a]
    if(j===owner[b]&&j===owner[c]){
      if(j>=0&&(weight[a]||weight[b]||weight[c]))faces[j].push(local[a],local[b],local[c])
    }else weight[a]=weight[b]=weight[c]=0
  }
  for(let j=0;j<links.length;j++)links[j].normals=fan(normal,links[j].rows,faces[j],weight)
}

function fan(normal:BufferAttribute,rows:Row[],faces:number[],weight:Float32Array){
  // Pack writable vertices first, then the one-ring neighbours needed
  // only to reconstruct their normals. The limb sweep supplies both.
  const out=normal.array,ids:number[]=[],weights:number[]=[],base:number[]=[]
  const ranges:{start:number,count:number}[]=[]
  for(const row of rows){
    if(!weight[row.index])continue
    row.normalOffset=ids.length*3
    const b=row.index*3
    ids.push(b)
    weights.push(weight[row.index])
    base.push(out[b],out[b+1],out[b+2])
    const last=ranges.at(-1)
    if(last&&b-last.start-last.count<64*3)last.count=b-last.start+3
    else ranges.push({start:b,count:3})
  }
  const limit=ids.length*3
  let end=limit
  for(let i=0;i<faces.length;i++){
    const row=rows[faces[i]]
    if(row.normalOffset<0){row.normalOffset=end;end+=3}
    faces[i]=row.normalOffset
  }
  const tri=Int32Array.from(faces),vertices=Int32Array.from(ids)
  const rest=Float32Array.from(base),mix=Float32Array.from(weights)
  const x=new Float32Array(end),sum=new Float32Array(end)
  const basis=new Float32Array(limit*3),sign=new Float32Array(vertices.length)
  let active=false
  function upload(){
    for(const {start,count} of ranges)
      if(!normal.updateRanges.some(r=>r.start<=start&&r.start+r.count>=start+count))
        normal.addUpdateRange(start,count)
    normal.needsUpdate=true
  }
  function restore(){
    if(!active)return
    for(let i=0;i<vertices.length;i++){
      const b=vertices[i],k=i*3
      out[b]=rest[k];out[b+1]=rest[k+1];out[b+2]=rest[k+2]
    }
    active=false
    upload()
  }
  function update(amount:number){
    sum.fill(0)
    for(let k=0;k<tri.length;k+=3){
      const a=tri[k],b=tri[k+1],c=tri[k+2]
      const ux=x[b]-x[a],uy=x[b+1]-x[a+1],uz=x[b+2]-x[a+2]
      const vx=x[c]-x[a],vy=x[c+1]-x[a+1],vz=x[c+2]-x[a+2]
      const X=uy*vz-uz*vy,Y=uz*vx-ux*vz,Z=ux*vy-uy*vx
      sum[a]+=X;sum[a+1]+=Y;sum[a+2]+=Z
      sum[b]+=X;sum[b+1]+=Y;sum[b+2]+=Z
      sum[c]+=X;sum[c+1]+=Y;sum[c+2]+=Z
    }
    // Three's skin shader applies the same blended linear transform to
    // directions as to positions. Its inverse is the cached adjugate
    // times the determinant sign, up to normalization.
    for(let i=0;i<vertices.length;i++){
      const a=i*9,k=i*3,b=vertices[i]
      const r=sum[k],s=sum[k+1],t=sum[k+2]
      const u=basis[a]*r+basis[a+1]*s+basis[a+2]*t
      const v=basis[a+3]*r+basis[a+4]*s+basis[a+5]*t
      const w=basis[a+6]*r+basis[a+7]*s+basis[a+8]*t
      const len=Math.sqrt(u*u+v*v+w*w)
      const alpha=len>1e-14?amount*mix[i]*sign[i]:0
      const gain=alpha?alpha/len:0,keep=1-Math.abs(alpha)
      out[b]=u*gain+rest[k]*keep
      out[b+1]=v*gain+rest[k+1]*keep
      out[b+2]=w*gain+rest[k+2]*keep
    }
    active=true
    upload()
  }
  return {x,basis,sign,limit,update,restore}
}
