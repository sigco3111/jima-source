import {DynamicDrawUsage,Matrix4,Vector3,type BufferAttribute,type SkinnedMesh} from 'three'
import type {Fit,Joint} from './people.ts'
import {hipSurface} from './hip-surface.ts'
import {bindLimbNormals,type LimbNormals} from './limb-normals.ts'
import {fitLeg} from './bend-profile.ts'
import {smooth} from './math.ts'

const {abs,sqrt,sin,cos,min,max}=Math
const jointNames=/^(Shoulder|Shoulder pad|Elbow|Elbow plane|Elbow fold|Elbow dart|Upper roll|Lower roll|Radius|Hip|Knee|Knee fold) (-?1)$/
type Patch={index:number,x:number,y:number,z:number,d:number,fade:number,arc:number,bank:number,adjust:number,overlap:boolean,normalOffset:number,sameSkin:boolean}
type Link=ReturnType<typeof link>

/** Measure the original section in bind space, including the tailoring.
 * A material point always belongs to the same station even during a scrub. */
function link(mesh:SkinnedMesh,f:Fit,style:number,arm:boolean,s:number){
  const joint=(name:string)=>mesh.skeleton.getBoneByName(name+' '+s) as Joint
  const a=joint(arm?'Shoulder':'Hip'),b=joint(arm?'Elbow':'Knee')
  const c=joint(arm?'Wrist':style===5?'Foot':'Boot')
  const roll=arm?joint('Elbow plane'):a
  const upper=a.rest.y-b.rest.y,lower=b.rest.y-c.rest.y
  const span=arm?.036:.051
  const reach=style===5?1:arm?1.27:style<8?1.5:1.12
  const h=span*f.scale*reach
  const rows:Patch[]=[],overlap:Patch[]=[],ranges:{first:number,last:number}[]=[]
  const leg=!arm&&style===5
  function include(i:number,x:number,y:number,z:number,w:number){
    const d=b.rest.y-y
    const along=d<0?-d/upper:d/lower
    const end=arm?(d<0?(style===7||style===8?.52:style===5?.57:.63):.75):leg?(d<0?.83:.93):.72
    if(along>=end)return
    const taper=smooth(end,arm?(style===7?.16:style===8?.28:.24):leg?(d<0?.34:.60):.34,along)
    const fade=taper*smooth(.4,.98,w)
    if(!fade)return
    const arc=smooth(-h,h,d)-.5
    // Separate the slide from the rotation falloff. Multiplying two
    // smoothsteps used to reverse the inner calf in a tight squat.
    const t=along/end
    const bank=(leg?smooth(1,0,t):t<.90?1-t/.95:5*(1-t)**2/.95)/max(1e-8,taper)
    // Adjacent vertices in a sewn ring often carry identical skinning.
    // This comparison belongs to the bind, rebuilt after every refit.
    const last=rows.at(-1)
    let sameSkin=!!last
    if(last){
      const {skinWeight,skinIndex}=mesh.geometry.attributes
      for(let a=i*4,b=last.index*4;a<i*4+4;a++,b++){
        if(skinWeight.array[a]!==skinWeight.array[b]||skinIndex.array[a]!==skinIndex.array[b]){
          sameSkin=false
          break
        }
      }
    }
    const row={index:i,x,y,z,d,fade,arc,bank,adjust:0,overlap:leg&&d<-.43*upper,normalOffset:-1,sameSkin}
    rows.push(row)
    if(row.overlap)overlap.push(row)
    const prev=ranges.at(-1)
    if(prev&&i-prev.last<=64)prev.last=i
    else ranges.push({first:i,last:i})
  }
  return {arm,s,a,b,c,upper,lower,roll,rows,ranges,overlap,include,active:false,gather:0,limit:min(upper,lower)*.43,
    normals:undefined as LimbNormals|undefined}
}

// A pose-space sweep on the original vertices. Project the radial offsets
// into the moving hinge plane. Outside, fan them around the point of the
// elbow or patella. Inside, slide the two banks toward a shared miter.
// The same signed depth drives the miter and section so that both sides
// meet at station zero, even when the cut is asymmetric.
export function limbSurface(mesh:SkinnedMesh,f:Fit,style:number){
  let geo=mesh.geometry,links:Link[]=[]
  const matrices=new Float64Array(mesh.skeleton.bones.length*12)
  const frame=new Matrix4()
  const u=new Vector3(),v=new Vector3(),n=new Vector3(),m=new Vector3(),inward=new Vector3()
  const across=new Vector3(),front=new Vector3()
  let enabled=true,detail=1
  const hips=style===5?hipSurface(mesh,f):undefined
  function build(){
    geo=mesh.geometry
    const {position:p,skinWeight:w,skinIndex:ids}=geo.attributes
    ;(p as BufferAttribute).setUsage(DynamicDrawUsage)
    links=[link(mesh,f,style,true,-1),link(mesh,f,style,true,1),
      link(mesh,f,style,false,-1),link(mesh,f,style,false,1)]
    const slots=mesh.skeleton.bones.map(j=>{
      const match=jointNames.exec(j.name)
      if(!match)return
      return links[(match[1]==='Hip'||match[1].startsWith('Knee')?2:0)+(+match[2]>0?1:0)]
    })
    const end=geo.userData.offset??p.count
    for(let i=0;i<end;i++){
      const t=i*4
      let chain:Link|undefined,weight=0
      for(let k=t;k<t+4;k++){
        const part=slots[ids.array[k]]
        if(!part||!w.array[k])continue
        if(!chain)chain=part
        if(chain===part)weight+=w.array[k]
      }
      if(chain&&weight>.4)chain.include(i,p.getX(i),p.getY(i),p.getZ(i),weight)
    }
    if(hips)for(const k of links)if(!k.arm){
      const radius=fitLeg(k.rows,k.b.rest.z,k.upper,k.lower)
      // The outer arc and inner slide add length proportional to flexion.
      // Draw the surrounding skin toward the hinge, more on a thicker leg.
      k.gather=min(.17,.075+1.45*radius/f.scale)
    }
    bindLimbNormals(geo,links)
  }
  function upload(chain:Link){
    const p=geo.attributes.position as BufferAttribute
    // A hidden resident can receive several updates between uploads.
    for(const {first,last} of chain.ranges)
      if(!p.updateRanges.some(range=>range.start===first*3))p.addUpdateRange(first*3,(last-first+1)*3)
    p.needsUpdate=true
  }
  function restore(chain:Link,all=false){
    if(!chain.active)return
    const p=geo.attributes.position
    for(const r of chain.rows)if(all||!r.overlap)p.setXYZ(r.index,r.x,r.y,r.z)
    chain.normals?.restore()
    upload(chain)
    chain.active=false
  }
  // The tape needs the tailored mesh before pose corrections. Reuse the
  // saved patch coordinates without resetting or uploading the live figure.
  function bindPositions(){
    const p=mesh.geometry.attributes.position as BufferAttribute
    if(mesh.geometry!==geo||(!hips?.active&&!links.some(chain=>chain.active)))return p
    const copy=p.clone()
    if(hips?.active)hips.copyBind(copy)
    for(const chain of links)if(chain.active)
      for(const r of chain.rows)copy.setXYZ(r.index,r.x,r.y,r.z)
    return copy
  }
  function reset(){
    hips?.reset()
    for(const chain of links)restore(chain,true)
    links=[]
  }
  function prepare(){
    // JIMA's deformation joints are siblings in actor space. Their bind
    // inverses are translations, hence these are the exact shader matrices.
    for(const bone of mesh.skeleton.bones as Joint[]){
      const e=frame.compose(bone.position,bone.quaternion,bone.scale).elements
      const {x,y,z}=bone.rest
      for(let i=0;i<3;i++){
        const j=bone.slot*12+i*4
        matrices[j]=e[i];matrices[j+1]=e[i+4];matrices[j+2]=e[i+8]
        matrices[j+3]=e[i+12]-e[i]*x-e[i+4]*y-e[i+8]*z
      }
    }
  }
  function pose(chain:Link){
    const {a,b,c,arm,roll,limit}=chain
    u.subVectors(b.position,a.position).normalize()
    v.subVectors(c.position,b.position).normalize()
    const dot=u.dot(v)
    const amount=detail*smooth(.975,.54,dot)
    n.crossVectors(u,v)
    if(!amount||n.lengthSq()<1e-10){restore(chain);return}
    n.normalize()
    m.addVectors(u,v).normalize()
    inward.crossVectors(n,m)
    const angle=Math.acos(max(-1,min(1,dot)))
    const co=cos(angle*.5),si=sin(angle*.5)
    const deep=arm&&style===5?smooth(.64,.475,co):0
    across.set(1,0,0).applyQuaternion(roll.quaternion)
    front.set(0,0,1).applyQuaternion(roll.quaternion)
    const nx=n.dot(across),nz=n.dot(front)
    const {position,skinIndex,skinWeight}=geo.attributes
    const out=position.array,ids=skinIndex.array,weights=skinWeight.array
    const bx=b.rest.x,bz=b.rest.z
    // A slight bend on the resting limbs of a moving figure should not
    // require rebuilding every fan. Fade in with the positional solve.
    const fan=amount>.02?chain.normals:undefined
    const compress=arm?(style===5?.21:style===8?.40:.32)*smooth(.89,.585,co):0
    const flatten=.61*(1-co)*deep
    const gather=chain.gather*angle
    const reach=limit*co/si
    let A=0,B=0,C=0,D=0,E=0,F=0,G=0,H=0,I=0,tx=0,ty=0,tz=0
    let i00=0,i01=0,i02=0,i10=0,i11=0,i12=0,i20=0,i21=0,i22=0,det=0,invertible=0
    for(const row of chain.rows){
      const {index,x,y,z,fade,arc,bank}=row
      const d=gather?row.d*(1-gather*smooth(.48,.14,abs(row.d)/(row.d<0?chain.upper:chain.lower))):row.d
      const side=(x-bx)*nx+(z-bz+row.adjust)*nz
      const depth=(x-bx)*nz-(z-bz+row.adjust)*nx
      const line=smooth(0,arm?.014:.018,depth)
      // Beyond the short hinge strip a whole section rotates by the
      // same half angle. Reuse its exact sine and cosine on both banks.
      const ca=abs(arc)===.5?co:cos(angle*arc)
      const sa=arc===.5?si:arc===-.5?-si:sin(angle*arc)
      let along=d*ca-depth*sa,radial=d*sa+depth*ca
      // Under deep flexion keep the ulna point while softening the
      // compression wall. A rigid miter expands as 1/cos(half angle).
      if(deep)radial+=min(depth,0)*.08*deep*smooth(.056,0,abs(d))
      if(line){
        // Compress the material into the crook of the elbow. Both banks
        // meet at the same depth, then recover along the sleeve grain.
        const pressure=compress?compress*smooth(.135,0,abs(d)):0
        const h=min(depth*(1-pressure)*(flatten?1-flatten*smooth(.075,0,abs(d)):1),reach)
        const run=abs(d)+bank*h*si/co
        along+=line*((d<0?-1:1)*(run*co-h*si)-along)
        const crease=arm?abs(d)*smooth(style===5?.032:.05,0,abs(d)):0
        radial+=line*((run-crease)*si+h*co-radial)
      }
      const targetX=b.position.x+n.x*side+m.x*along+inward.x*radial
      const targetY=b.position.y+n.y*side+m.y*along+inward.y*radial
      const targetZ=b.position.z+n.z*side+m.z*along+inward.z*radial

      // Reuse the inverse only for this run of identical joint weights,
      // never across poses. Each vertex still has a distinct target.
      if(!row.sameSkin){
        // Seed the affine blend from the first joint, avoiding twelve
        // additions to zero. Later influences need not be contiguous.
        const start=index*4,w=weights[start],j=ids[start]*12
        A=matrices[j]*w;B=matrices[j+1]*w;C=matrices[j+2]*w;tx=matrices[j+3]*w
        D=matrices[j+4]*w;E=matrices[j+5]*w;F=matrices[j+6]*w;ty=matrices[j+7]*w
        G=matrices[j+8]*w;H=matrices[j+9]*w;I=matrices[j+10]*w;tz=matrices[j+11]*w
        for(let k=start+1;k<start+4;k++){
          const w=weights[k]
          if(!w)continue
          const j=ids[k]*12
          A+=matrices[j]*w;B+=matrices[j+1]*w;C+=matrices[j+2]*w;tx+=matrices[j+3]*w
          D+=matrices[j+4]*w;E+=matrices[j+5]*w;F+=matrices[j+6]*w;ty+=matrices[j+7]*w
          G+=matrices[j+8]*w;H+=matrices[j+9]*w;I+=matrices[j+10]*w;tz+=matrices[j+11]*w
        }
        i00=E*I-F*H;i10=F*G-D*I;i20=D*H-E*G
        i01=C*H-B*I;i11=A*I-C*G;i21=B*G-A*H
        i02=B*F-C*E;i12=C*D-A*F;i22=A*E-B*D
        det=A*i00+B*i10+C*i20
        invertible=smooth(.002,.05,abs(det))
      }
      const blend=amount*fade*invertible
      const alpha=blend?blend/det:0
      const X=targetX-tx,Y=targetY-ty,Z=targetZ-tz
      const k=index*3
      out[k]=(row.overlap?out[k]:x)*(1-blend)+alpha*(i00*X+i01*Y+i02*Z)
      out[k+1]=(row.overlap?out[k+1]:y)*(1-blend)+alpha*(i10*X+i11*Y+i12*Z)
      out[k+2]=(row.overlap?out[k+2]:z)*(1-blend)+alpha*(i20*X+i21*Y+i22*Z)
      const t=row.normalOffset
      if(fan&&t>=0){
        const {x:q,basis}=fan
        q[t]=A*out[k]+B*out[k+1]+C*out[k+2]+tx
        q[t+1]=D*out[k]+E*out[k+1]+F*out[k+2]+ty
        q[t+2]=G*out[k]+H*out[k+1]+I*out[k+2]+tz
        if(t<fan.limit){
          const j=t*3
          fan.sign[t/3]=det<0?-invertible:invertible
          basis[j]=i00;basis[j+1]=i01;basis[j+2]=i02
          basis[j+3]=i10;basis[j+4]=i11;basis[j+5]=i12
          basis[j+6]=i20;basis[j+7]=i21;basis[j+8]=i22
        }
      }
    }
    if(fan)fan.update((amount-.02)/.98)
    else chain.normals?.restore()
    chain.active=true
    upload(chain)
  }
  function prepareHips(){
    if(hips)for(const chain of links)if(chain.active)
      for(const r of chain.overlap)geo.attributes.position.setXYZ(r.index,r.x,r.y,r.z)
    hips?.update()
  }
  // During the one-off seated solve the rig has moved but the position
  // buffer still describes the previous pose. Sample the same sweep that
  // will be drawn once the solver settles on a support height.
  function refreshLeg(s:number){
    if(!links.length||mesh.geometry!==geo)build()
    prepareHips()
    prepare()
    pose(links[s<0?2:3])
  }
  function update(on:boolean,surfaceDetail=1){
    enabled=on
    if(!enabled){if(links.length)reset();return}
    // Keep the authored skinning and the full pose clock. Only the
    // fine elbow and knee displacement vanishes with projected size.
    // Restore once, retaining all bind data for the return walk.
    detail=hips?1:surfaceDetail
    // Bind once on the first pose, not when someone crosses the detail
    // boundary mid-walk. Building scans the complete costume index.
    if(!links.length||mesh.geometry!==geo)build()
    if(!detail){
      for(const chain of links)restore(chain)
      return
    }
    prepareHips()
    prepare()
    for(const chain of links)pose(chain)
  }
  function refreshArm(s:number){
    if(!enabled||!detail||!links.length)return
    prepare()
    pose(links[s<0?0:1])
  }
  return {update,refreshArm,refreshLeg,reset,bindPositions}
}
