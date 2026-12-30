import * as T from 'three'
import {Draw,V,col,material,vec,type Point,type Tone} from './shape.ts'
import {clamp,mix,TAU} from './math.ts'

const {sin,cos,PI}=Math
type SkinWeights=(x:number,y:number,z:number,i:number)=>[T.Bone,number][]
type Blend=(x:number,y:number,z:number)=>[T.Bone,number,T.Bone?]

/** Absolute bind-space coordinates make art direction of the crater chart
 * independent of the neck's nod, planted feet and overlapping tail joints. */
export function armature(dust:T.Material){
  const root=new T.Group(),bones:T.Bone[]=[],origins:T.Vector3[]=[]
  root.name='Lunar wolf'
  const batch=(name:string,m:T.Material)=>({name,m,d:new Draw(),id:[] as number[],w:[] as number[]})
  const batches=[batch('Moondust',dust),batch('Kohl and horn',material('paint')),batch('Amber light',material('sun'))]
  function joint(name:string,origin:Point,parent?:T.Bone){
    const b=new T.Bone(),p=vec(origin)
    b.name=name
    b.position.copy(p)
    if(parent)b.position.sub(origins[bones.indexOf(parent)])
    const frame=parent||root
    frame.add(b)
    origins.push(p);bones.push(b)
    return b
  }
  function skin(b:T.Bone,d:Draw,kind:'dust'|'ink'|'light'='dust',blend?:Blend,weights?:SkinWeights){
    const a=batches[kind==='dust'?0:kind==='ink'?1:2]
    const start=a.d.count,id=bones.indexOf(b)
    for(let j=0;j<d.count;j++){
      const x=d.pos[3*j],y=d.pos[3*j+1],z=d.pos[3*j+2]
      const pair=blend?.(x,y,z),f=pair?clamp(pair[1]):0
      a.d.pos.push(x,y,z)
      a.d.uv.push(d.uv[2*j],d.uv[2*j+1])
      a.d.colors.push(d.colors[3*j],d.colors[3*j+1],d.colors[3*j+2])
      if(weights){
        const influences=weights(x,y,z,j)
        for(let k=0;k<4;k++){
          a.id.push(k<influences.length?bones.indexOf(influences[k][0]):0)
          a.w.push(k<influences.length?influences[k][1]:0)
        }
        continue
      }
      a.id.push(pair?.[2]?bones.indexOf(pair[2]):id,pair?bones.indexOf(pair[0]):0,0,0)
      a.w.push(1-f,f,0,0)
    }
    for(const i of d.indices)a.d.indices.push(start+i)
  }
  function finish(){
    root.updateMatrixWorld(true)
    const rig=new T.Skeleton(bones)
    for(const a of batches){
      if(!a.id.length)continue
      const g=a.d.geometry()
      g.setAttribute('skinIndex',new T.Uint16BufferAttribute(a.id,4))
      g.setAttribute('skinWeight',new T.Float32BufferAttribute(a.w,4))
      const skin=new T.SkinnedMesh(g,a.m)
      skin.bind(rig,new T.Matrix4())
      skin.name=a.name
      skin.castShadow=skin.receiveShadow=a!==batches[2]
      skin.boundingSphere=new T.Sphere(V(0,.757,-.108),1.61)
      root.add(skin)
    }
    return root
  }
  return {joint,skin,finish}
}
export type WolfRig=ReturnType<typeof armature>

// Close the rings and weld the two samples at the longitudinal seam.
// Tiny open tips were dark pinholes against the night sky with MSAA.
function cap(d:Draw,start:number,first:number,sides:number,steps:number,flip:boolean){
  for(let i=start;i<d.indices.length;i++){
    const k=d.indices[i]-first
    const col=k%(sides+1)
    d.indices[i]=first+Math.floor(k/(sides+1))*sides+col%sides
  }
  for(const data of [d.pos,d.colors,d.uv]){
    const stride=data===d.uv?2:3
    for(let j=1;j<=steps;j++){
      const src=first+j*(sides+1)
      data.copyWithin((src-j)*stride,src*stride,(src+sides)*stride)
    }
    data.length-=(steps+1)*stride
  }
  for(const j of [0,steps]){
    const k=first+j*sides
    const p=V()
    for(let i=k;i<k+sides;i++){
      p.x+=d.pos[3*i];p.y+=d.pos[3*i+1];p.z+=d.pos[3*i+2]
    }
    const index=d.add(p.multiplyScalar(1/sides),col(0).fromArray(d.colors,3*k),d.uv[2*k],0)
    for(let i=0;i<sides;i++){
      const a=k+i,b=k+(i+1)%sides
      if((j===0)!==flip)d.indices.push(index,b,a)
      else d.indices.push(index,a,b)
    }
  }
}

// A muscle or bone described by transverse sections. The sampling is
// piecewise cubic so that paw pads can turn up sharply at their ends.
type Section=[x:number,y:number,z:number,rx:number,ry:number]
export function loft(d:Draw,axis:'y'|'z',rows:Section[],tone:Tone,sides=16,detail=2){
  const n=rows.length-1
  const at=(u:number,v:number)=>{
    const t=v*n,i=Math.min(n-1,Math.floor(t)),f=t-i
    const b=rows[i],c=rows[i+1],a=rows[i-1]??b,e=rows[i+2]??c
    const k=(j:number)=>mix(b[j],c[j],f*f*(3-2*f))+.5*f*(1-f)*((1-f)*(c[j]-a[j])-f*(e[j]-b[j]))
    const A=u*TAU-PI,p=V(k(0)+k(3)*sin(A),k(1),k(2))
    if(axis==='y')p.z+=k(4)*cos(A)
    else p.y+=k(4)*cos(A)
    return p
  }
  const extent=rows.reduce((r,e)=>Math.max(r,e[3],e[4]),0)
  const len=Math.hypot(...rows[0].slice(0,3).map((c,i)=>c-rows[n][i]))
  const start=d.indices.length
  const first=d.sheet(sides,n*detail,at,tone,(u,v)=>[len*v,TAU*extent*(u-.5)],axis==='z')
  cap(d,start,first,sides,n*detail,axis==='z')
  return at
}
