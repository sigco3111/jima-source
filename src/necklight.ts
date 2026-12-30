import * as T from 'three'
import {smooth} from './math.ts'

// A weighted rotation transforms a point, but misses how the weights
// change across a triangle. That term matters when the jaw turns over
// the clavicles. Rebuild just the affected fans from the deformed
// surface, then pull their normals back through the shader's transform.
// Positions, bind data and the artist's rig remain intact.
export function neckLight(mesh:T.SkinnedMesh,first:number,neck:number){
  const g=mesh.geometry
  const {skinIndex,skinWeight,normal,position}=g.attributes as Record<string,T.BufferAttribute>
  const index=g.index!.array, J=skinIndex.array, W=skinWeight.array
  const {bones,boneInverses}=mesh.skeleton
  const ids:number[]=[],faces:number[]=[],used=new Set<number>()
  const address=new Int32Array(position.count).fill(-1)
  function add(v:number){
    if(address[v]===-1){
      address[v]=ids.length*3
      ids.push(v)
      for(let k=v*4;k<v*4+4;k++)used.add(J[k])
    }
    return address[v]
  }
  // In the folded bind the lower armhole can be less than a millimetre
  // wide. When the arm lifts, transporting its old normals misses the
  // opening of the fold. Include both fans in this same dynamic pass.
  // UV height is the neutral cut, independent of the body dials.
  const {atlas,uv}=g.attributes
  for(let v=0;v<position.count;v++){
    const j=4*v
    const fold=v<g.userData.offset&&atlas.getX(v)<-2.013&&uv.getY(v)<.217&&uv.getY(v)>.119
    if(fold||v>=first||J[j]===neck||J[j+1]===neck||J[j+2]===neck||J[j+3]===neck)add(v)
  }
  const count=ids.length
  // Include the full one-ring neighbourhood, but do not change the
  // normals of its outside boundary (those fans would be incomplete).
  for(let k=0;k<index.length;k+=3){
    const a=index[k],b=index[k+1],c=index[k+2]
    if((address[a]>>>0)<count*3||(address[b]>>>0)<count*3||(address[c]>>>0)<count*3)
      faces.push(add(a),add(b),add(c))
  }
  const ranges:{start:number,count:number}[]=[]
  for(let i=0;i<count;){
    const start=ids[i++]
    while(i<count&&ids[i]-ids[i-1]<=32)i++
    ranges.push({start:start*3,count:(ids[i-1]-start+1)*3})
  }
  const vertices=Int32Array.from(ids),tri=Int32Array.from(faces)
  // Neighbouring triangles at the inner armhole open at very different
  // rates. Average their deformed normals across the narrow transition
  // while the support is extended, keeping the silhouette and ink edge.
  type Fan={k:number,amount:number,ring:number[],x:number,y:number,z:number}
  const pads=bones.map(joint=>joint.name.startsWith('Shoulder pad ')?{joint,fans:[] as Fan[]}:null)
  const rings:number[][]=[]
  for(let i=0;i<count;i++){
    const v=vertices[i]
    if(v>=g.userData.offset)continue
    const u=uv.getY(v),side=Math.abs(uv.getX(v))
    if(u<.128||u>.213||side>.183)continue
    for(let j=4*v;j<4*v+4;j++){
      const pad=pads[J[j]]
      if(!pad||!W[j])continue
      const amount=smooth(0,.12,W[j])*smooth(.128,.15,u)*smooth(.213,.19,u)*smooth(.183,.165,side)
      const ring:number[]=[]
      rings[3*i]=ring
      pad.fans.push({k:3*i,amount,ring,x:0,y:0,z:0})
    }
  }
  for(let k=0;k<tri.length;k+=3){
    for(let j=0;j<3;j++)rings[tri[k+j]]?.push(tri[k+(j+1)%3])
  }
  const shoulders=pads.filter(pad=>pad!==null)
  const x=new Float64Array(ids.length*3),sum=new Float64Array(x.length)
  const delta=new Float64Array(x.length)
  const skin=new Float64Array(bones.length*16),matrix=new T.Matrix4()
  const joints=Array.from(used)
  const basis=new Float64Array(count*9)
  // No need to traverse the eye keys while blinking.
  const targets=g.morphAttributes.position!.map((p,key)=>{
    const n=g.morphAttributes.normal![key]
    const samples:number[]=[]
    for(let i=0;i<vertices.length;i++){
      for(let axis=0;axis<3;axis++){
        const offset=vertices[i]*3+axis
        const dp=p.array[offset],dn=n.array[offset]
        if(dp||dn)samples.push(i*3+axis,dp,dn)
      }
    }
    return {key,samples:Float32Array.from(samples)}
  }).filter(t=>t.samples.length)
  let dirty=true
  normal.setUsage(T.DynamicDrawUsage)
  normal.onUpload(()=>normal.clearUpdateRanges())
  function refit(){
    normal.clearUpdateRanges()
    // Keep a full refit pending even if limb updates arrive before the
    // next draw. Hidden figures can be posed many times between uploads.
    normal.addUpdateRange(0,normal.array.length)
    dirty=true
  }
  refit()
  const keys=new Float64Array(targets.length)
  function update(){
    // The figure's joints are siblings in mesh space. World motion
    // cancels the inverse bind, including during the studio turntable.
    for(const j of joints){
      const b=bones[j]
      matrix.compose(b.position,b.quaternion,b.scale).multiply(boneInverses[j])
      const e=matrix.elements
      for(let k=0;k<16;k++){
        if(Math.abs(skin[16*j+k]-e[k])>1e-8)dirty=true
        skin[16*j+k]=e[k]
      }
    }
    for(let i=0;i<targets.length;i++){
      const key=mesh.morphTargetInfluences![targets[i].key]
      if(key!==keys[i])dirty=true
      keys[i]=key
    }
    if(!dirty)return
    dirty=false
    // The shoulder crest can move between fittings. Use the same
    // positions here as in the live skin, before adding facial keys.
    for(let i=0;i<vertices.length;i++){
      const a=vertices[i]*3
      x[3*i]=position.array[a]
      x[3*i+1]=position.array[a+1]
      x[3*i+2]=position.array[a+2]
    }
    delta.fill(0)
    for(let i=0;i<targets.length;i++){
      const w=keys[i]
      if(!w)continue
      const s=targets[i].samples
      for(let k=0;k<s.length;k+=3){
        x[s[k]]+=w*s[k+1]
        delta[s[k]]+=w*s[k+2]
      }
    }
    for(let i=0;i<vertices.length;i++){
      const k=i*3
      let a=0,b=0,c=0,d=0,e=0,f=0,h=0,j=0,l=0,tx=0,ty=0,tz=0
      for(let m=4*vertices[i],stop=m+4;m<stop;m++){
        const w=W[m]
        if(!w)continue
        const s=16*J[m]
        a+=w*skin[s];b+=w*skin[s+1];c+=w*skin[s+2]
        d+=w*skin[s+4];e+=w*skin[s+5];f+=w*skin[s+6]
        h+=w*skin[s+8];j+=w*skin[s+9];l+=w*skin[s+10]
        tx+=w*skin[s+12];ty+=w*skin[s+13];tz+=w*skin[s+14]
      }
      const u=x[k],v=x[k+1],z=x[k+2]
      x[k]=a*u+d*v+h*z+tx
      x[k+1]=b*u+e*v+j*z+ty
      x[k+2]=c*u+f*v+l*z+tz
      // Adjugate of the actual per-vertex skin matrix. Uniform
      // factors cancel on normalization. These arcs have positive det.
      if(i>=count)continue
      const s=i*9
      basis[s]=e*l-j*f;basis[s+1]=f*h-l*d;basis[s+2]=d*j-e*h
      basis[s+3]=j*c-l*b;basis[s+4]=l*a-h*c;basis[s+5]=h*b-j*a
      basis[s+6]=b*f-c*e;basis[s+7]=c*d-a*f;basis[s+8]=a*e-b*d
    }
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
    for(const {joint,fans} of shoulders){
      const lift=.85*smooth(1,1.35,joint.scale.x)
      if(!lift)continue
      for(let pass=0;pass<3;pass++){
        for(const fan of fans){
          const {k,ring,amount}=fan
          let u=0,v=0,w=0
          for(const j of ring){
            u+=sum[j];v+=sum[j+1];w+=sum[j+2]
          }
          const gain=lift*amount,tap=gain/ring.length
          fan.x=(1-gain)*sum[k]+tap*u
          fan.y=(1-gain)*sum[k+1]+tap*v
          fan.z=(1-gain)*sum[k+2]+tap*w
        }
        for(const {k,x,y,z} of fans){
          sum[k]=x;sum[k+1]=y;sum[k+2]=z
        }
      }
    }
    const n=normal.array
    for(let i=0;i<count;i++){
      const a=i*9,k=i*3,b=vertices[i]*3
      const r=sum[k],s=sum[k+1],t=sum[k+2]
      const u=basis[a]*r+basis[a+1]*s+basis[a+2]*t
      const v=basis[a+3]*r+basis[a+4]*s+basis[a+5]*t
      const w=basis[a+6]*r+basis[a+7]*s+basis[a+8]*t
      const len=Math.sqrt(u*u+v*v+w*w)
      if(len<1e-15)continue
      n[b]=u/len-delta[k]
      n[b+1]=v/len-delta[k+1]
      n[b+2]=w/len-delta[k+2]
    }
    // The limb pass has already queued its own ranges on this attribute.
    for(const {start,count} of ranges)
      if(!normal.updateRanges.some(r=>r.start<=start&&r.start+r.count>=start+count))
        normal.addUpdateRange(start,count)
    normal.needsUpdate=true
  }
  return {refit,update}
}
