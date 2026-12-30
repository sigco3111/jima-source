import * as T from 'three'

type V=T.Vector3
const {PI,cos,sin,max,min,abs}=Math
export const clamp=(t:number)=>max(0,min(1,t))
const ease=(t:number)=>clamp(t)**2*(3-2*clamp(t))
export const skin=0xc98456, sea=0x195458, deep=0x113944, gold=0xe3ae60, seam=0x317877
export type Mat=(c:number)=>T.Material

// Cross sections in mm. Piecewise cubic interpolation with slope limiting
// keeps the narrow creases, cuffs and joint landmarks in their own rows.
type Row=[number,number,number,number,number] // station, width, depth, lateral and sagittal offsets
export function rails(rows:Row[],steps=3){
  const out:Row[]=[]
  const slope=(i:number,j:number)=>{
    if(i===0||i===rows.length-1)return 0
    const a=rows[i-1],b=rows[i],c=rows[i+1]
    const x=(b[j]-a[j])/(b[0]-a[0]),y=(c[j]-b[j])/(c[0]-b[0])
    return x*y<=0?0:2*x*y/(x+y)
  }
  for(let i=0;i<rows.length-1;i++)for(let n=0;n<steps;n++){
    const a=rows[i],b=rows[i+1],u=n/steps
    out.push(a.map((v,j)=>j? v+(b[j]-v)*ease(u)+(b[0]-a[0])*u*(1-u)*((1-u)*slope(i,j)-u*slope(i+1,j)):v+(b[0]-v)*u) as Row)
  }
  return [...out,rows.at(-1)!]
}

export function loft(root:T.Group,name:string,rows:Row[],mat:Mat,paint:(d:number)=>number,sides=32){
  const g=new T.BufferGeometry(),indices:number[]=[],materials:T.Material[]=[]
  const p=new T.BufferAttribute(new Float32Array(rows.length*sides*3),3).setUsage(T.DynamicDrawUsage)
  const circle=Array.from({length:sides},(_,i)=>[cos(i*2*PI/sides),sin(i*2*PI/sides)])
  g.setAttribute('position',p)
  for(let j=1;j<rows.length;j++){
    const material=mat(paint((rows[j][0]+rows[j-1][0])*.5))
    if(!materials.includes(material))materials.push(material)
    const index=materials.indexOf(material)
    if(g.groups.at(-1)?.materialIndex!==index)g.addGroup(indices.length,0,index)
    for(let i=0;i<sides;i++){
      const u=(j-1)*sides+i,v=(j-1)*sides+(i+1)%sides
      indices.push(u,u+sides,v+sides,u,v+sides,v)
      g.groups.at(-1)!.count+=6
    }
  }
  g.setIndex(indices)
  const mesh=new T.Mesh(g,materials)
  mesh.name=name
  mesh.castShadow=true
  mesh.frustumCulled=false
  root.add(mesh)
  function upload(){
    p.needsUpdate=true
    g.computeVertexNormals()
  }
  return {p,circle,upload}
}

const arm:Row[]=[
 [-350,.2,.2,0,0],[-346,20,20,0,0],[-335,35,36,0,0],[-320,44,48,0,0],
 [-301,48,54,0,0],[-271,49,55,0,-1],[-240,45,52,0,-2],[-221,42,48,0,-3],
 [-218,42,48,0,-3],[-208,40,47,0,-2],[-206,38.5,45,0,-2],[-185,37,45,0,0],
 [-144,35,44,0,2],[-109,34,42,0,3],[-74,31,38,0,2],[-43,29,34,0,1],
 [-22,29,31,0,0],[-12,30,30,0,-1],[0,31,29,0,-2],[12,30,30,0,-2],
 [30,29,33,0,0],[58,31,37,0,2],[85,30,36,0,2],[124,26,31,0,1],
 [179,20,25,0,.2],[218,17,22,0,0],[243,17,22,0,0],[253,17.5,23,0,0],[261,16,21,0,0]
]
export const leg:Row[]=[
 [-520,1,1,0,0],[-506,49,55,0,-6],[-481,75,82,0,-6],[-445,89,98,0,-4],
 [-409,92,105,0,-4],[-373,90,107,0,-3],[-336,87,104,0,1],[-303,82,98,0,4],
 [-292,81,96,0,4],[-289,81,96,0,4],[-277,79,94,0,5],[-275,77,92,0,5],
 [-234,73,88,0,6],[-191,67,80,0,7],[-143,58,70,0,8],[-93,49,60,0,7],
 [-59,44,53,0,7],[-33,42,48,0,6],[-16,42,46,0,6],
 [0,42,44,0,7],[14,40,43,0,6],[34,38,42,0,3],[62,37,44,0,-3],
 [98,40,47,0,-9],[141,43,49,0,-13],[182,42,47,0,-14],[226,36,41,0,-13],
 [288,28,33,0,-8],[345,22,27,0,-4],[385,23,28,0,-2],[410,24,29,0,0],[427,20,24,0,0]
]

// A bend-space sweep. The front and back use different trajectories.
// On the tension side the surface fans around the bone end. On the
// compression side, two offset rays meet at the angle bisector. Sliding
// the rings away from this meeting line prevents the inner wall folding
// back into the joint. No blend of a shin and a thigh matrix is involved.
export function limb(root:T.Group,s:number,isArm:boolean,mat:Mat){
  const rows=rails(isArm?arm:leg)
  const paint=(d:number)=>isArm?d<-221?sea:d<-218?gold:d<-208?deep:skin:
    d<-292?deep:d<-289?gold:d<-277?sea:skin
  const {p,circle,upload}=loft(root,(isArm?'Arm ':'Leg ')+s,rows,mat,paint)
  const u=new T.Vector3(),v=u.clone(),n=u.clone(),t=u.clone(),inward=u.clone(),offset=u.clone(),hint=u.clone()
  return (a:V,b:V,c:V,rotation:T.Quaternion)=>{
    u.subVectors(b,a).normalize()
    v.subVectors(c,b).normalize()
    n.crossVectors(u,v)
    let angle=Math.atan2(n.length(),u.dot(v))
    if(angle<.28){
      hint.set(isArm?-1:1,0,0).applyQuaternion(rotation)
      hint.addScaledVector(u,-hint.dot(u))
      if(hint.lengthSq()<.0001)hint.set(0,0,1).cross(u)
      hint.normalize()
      if(n.dot(hint)<0){n.negate();angle=-angle}
      n.normalize().lerp(hint,1-ease(abs(angle)/.28))
    }
    n.normalize()
    const tan=Math.tan(min(angle,2.23)/2)
    let index=0
    for(const [d,w,h,,z] of rows){
      const half=isArm?36:51
      const front=isArm?z:-z
      const blend=ease((d+half)/(2*half))
      t.copy(u).applyAxisAngle(n,angle*blend)
      inward.crossVectors(n,t)
      const bone=d<0?u:v
      const sag=offset.crossVectors(n,bone)
      for(const [x,y] of circle){
        const r=front+h*y
        const hingeDepth=isArm?29*y-2:44*y-7
        const line=ease(hingeDepth/14)
        const softness=1-ease(abs(d)/(isArm?240:395))
        const shift=(d<0?-1:1)*max(0,hingeDepth)*tan*softness
        const center=d*.001,lateral=x*w*.001,depth=r*.001
        const ray=(center+shift*.001)*line,arc=1-line
        p.setXYZ(index++,
          b.x+n.x*lateral+arc*(t.x*center+inward.x*depth)+bone.x*ray+line*sag.x*depth,
          b.y+n.y*lateral+arc*(t.y*center+inward.y*depth)+bone.y*ray+line*sag.y*depth,
          b.z+n.z*lateral+arc*(t.z*center+inward.z*depth)+bone.z*ray+line*sag.z*depth)
      }
    }
    upload()
  }
}
