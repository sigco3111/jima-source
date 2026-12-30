import * as T from 'three'
import {neckLight} from './necklight.ts'
import {armCorrectives} from './armplanes.ts'
import {pilotFigure} from './pilot.ts'
import {finishShoulders} from './body-planes.ts'
import {pilotTrunk} from './trunk.ts'
import {fitKeeper} from './tide.ts'
import {faceVolume} from './face-volume.ts'
import {settleArch} from './sole.ts'
import {pattern} from './pattern.ts'
import {fitNormals,restPattern} from './sculpt.ts'
import {tissue} from './tissue.ts'
import {cervical,collarSurface,shoulderShelf} from './cervical.ts'
import {carriage} from './carriage.ts'
import {tintInstep} from './instep.ts'
import {tintDigits} from './thenar.ts'
import {Joint,type person} from './people.ts'
import type {masterHead} from './fresco.ts'
import {bodyShapes,type Look} from './recipe.ts'
import {portraitFit} from './portrait-mass.ts'
import {mix,smooth} from './math.ts'
export {fitSkull} from './portrait-mass.ts'

type Figure=ReturnType<typeof person>
type Subject=ReturnType<typeof masterHead>
type Cell=[number,number,number,number]|[number,number,number]
const {abs,max}=Math
const bodyDials=['width','rise',...bodyShapes] as const

// After the collar has settled, each torso vertex depends only on its
// own coordinates and the fitted dimensions. Keep one previous pair of
// input/output positions for the live editor, independent of drag length.
function torsoFinish(count:number,fit:Figure['fit'],rim:number[]){
  const input=new Float32Array(3*count),output=new Float32Array(3*count)
  const same=new Uint8Array(count)
  let last:number[]=[]
  return {
    compare(raw:T.TypedArray){
      const frame=[fit.head,fit.hip,fit.chest,fit.arm,fit.build??0,fit.fullness??0,
        fit.muscle??0,fit.upperArm??0,fit.forearm??0]
      const match=frame.every((x,i)=>x===last[i])
      last=frame
      if(match){
        for(let i=0,j=0;i<count;i++,j+=3)
          same[i]=+(input[j]===raw[j]&&input[j+1]===raw[j+1]&&input[j+2]===raw[j+2])
        // The joining band also uses the intermediate drawing coordinates.
        for(const i of rim)same[i]=0
      }
      input.set(raw.subarray(0,input.length))
      return match?same:undefined
    },
    finish(raw:T.TypedArray,reuse?:Uint8Array){
      if(reuse)for(let i=0,j=0;i<count;i++,j+=3){
        if(!reuse[i])continue
        raw[j]=output[j];raw[j+1]=output[j+1];raw[j+2]=output[j+2]
      }
      output.set(raw.subarray(0,output.length))
    }
  }
}

export function placeSkull(root:T.Group,look:Look){
  const f=portraitFit(look)
  root.position.set(0,f.y,f.z)
  root.scale.set(f.scale*f.width,f.scale*f.height,f.scale*f.depth)
  return f
}

function openBody(actor:Figure){
  const {mesh,cage,seam}=actor
  if(!cage||!seam)throw Error('Expected a subdivision body')
  const src=mesh.geometry,A=src.attributes,idx=src.index!.array
  const n=cage.quads.length*16+2
  const table=new Int32Array(n).fill(-1),use:number[]=[]
  const loops:Record<string,number[]>={}
  const faces:Cell[]=[],regions:string[]=[]
  function vertex(k:number){
    const orig=seam![k]
    let i=table[orig]
    if(i===-1){
      i=table[orig]=use.length
      use.push(k)
    }
    return i
  }
  // Cut on a complete loop in the subdivision surface. No facets
  // from the closed neck plug survive in the final vertex buffer.
  const rim=new Set<number>()
  if(!cage.plug)throw Error('No neck rim on the base')
  const [first,last]=cage.plug.map(i=>i*6*16)
  const collar=new Set<number>()
  for(let i=first;i<last;i++)collar.add(seam[idx[i]])
  for(let i=0;i<idx.length;i+=6){
    const a=idx[i],b=idx[i+1],c=idx[i+4],d=idx[i+2]
    if(i>=first&&i<last)continue
    const q:Cell=[vertex(b),vertex(c),vertex(d),vertex(a)]
    faces.push(q)
    regions.push(A.surface.getX(a)===8?'training':cage.region[Math.floor(i/96)])
    for(const id of q)if(collar.has(seam[use[id]]))rim.add(id)
  }
  const order=(id:number)=>Math.atan2(A.position.getX(use[id]),A.position.getZ(use[id])-.001)
  const ring=Array.from(rim).sort((a,b)=>order(a)-order(b))
  if(ring.length!==96||seam.length!==A.position.count)throw Error('Unexpected neck section '+ring.length)
  let front=0
  for(let i=0;i<ring.length;i++)if(abs(order(ring[i]))<abs(order(ring[front])))front=i
  loops.Neckline=ring.slice(front).concat(ring.slice(0,front))
  for(const [name,ids] of Object.entries(cage.loops)){
    if(loops[name]||ids.some(i=>table[i]<0))continue
    loops[name]=ids.map(i=>table[i])
  }
  return {use,faces,regions,loops}
}

/** One sculpt, deformation keys and skeleton. Only the two orbits
 * remain open. Faces and weights are also used by the Blender exporter. */
export function unite(actor:Figure,subject:Subject,look:Look,studio?:{unfitted?:boolean}){
  const {mesh,fit}=actor
  const src=mesh.geometry,body=src.attributes as Record<string,T.BufferAttribute>
  const f=subject.face.geometry,head=f.attributes as Record<string,T.BufferAttribute>
  if(f.userData.loops.neckline)throw Error('Use the fitted form, masterHead(false)')
  const {scale,y:up,z:forward}=portraitFit(look)
  // The eyes, ears, teeth and groom share one rest transform. Leave the
  // registered surface in its original coordinates until weight fitting.
  const seat=studio?.unfitted?0:look.body===1?.0135:look.body===0?.0105:0
  const refit=actor.refit
  refit(look)
  const {use,faces,regions,loops}=openBody(actor)
  const bodyFaces=faces.length
  const offset=use.length,n=head.position.count
  const extra=3*192+2*96
  const count=offset+n+extra
  const g=new T.BufferGeometry()
  const allocate=(name:string,w:number,arr:T.TypedArray=new Float32Array(count*w),norm=false)=>{
    const a=new T.BufferAttribute(arr,w,norm)
    g.setAttribute(name,a)
    return a
  }
  const p=allocate('position',3),draw=allocate('drawing',3),pig=allocate('pigment',3),atlas=allocate('atlas',3)
  const si=allocate('skinIndex',4,new Uint16Array(4*count)),sw=allocate('skinWeight',4)
  const cavity=allocate('cavity',4,new Uint8Array(4*count),true)
  const uv=allocate('uv',2),stock=allocate('surface',1,new Uint8Array(count))
  const skin=new T.Color(look.skin).convertLinearToSRGB(),neck=mesh.skeleton.bones.findIndex(o=>o.name==='Neck')
  const chest=mesh.skeleton.bones.indexOf(actor.chest)
  const h=f.userData.loops.throat as number[]
  if(h.length!==192||neck<0||chest<0)throw Error('Invalid cervical topology')
  // Some poses turn the head farther than the neck. The new final joint
  // inherits the exact anchor used by the eyes, inner mouth and groom.
  const rig=mesh.skeleton
  const skull=new Joint(rig.bones.length,'Cranium',new T.Vector3(0,fit.head,0))
  // Stretch in the cranium frame so live size changes affect relative
  // expression keys too, including those already uploaded by Three.
  // Correct for the drawing pivot above and ahead of the skull joint.
  let neckGrowth=0
  const correction=new T.Vector3(),offsetWorld=new T.Vector3()
  function fitPortrait(next:Look){
    const size=placeSkull(subject.root,next)
    subject.root.position.y=up-seat
    skull.scale.set(size.width,size.height,size.depth)
    correction.set(0,(up-seat)*(1-size.height),forward*(1-size.depth))
    neckGrowth=size.neck-1
  }
  fitPortrait(look)
  mesh.add(skull)
  const inverse=new T.Matrix4().makeTranslation(0,-fit.head,0)
  const bones=new T.Skeleton([...rig.bones,skull],[...rig.boneInverses,inverse])
  mesh.bind(bones,mesh.bindMatrix)
  const pose=actor.tick
  const cervicalBone=rig.bones[neck]
  const vertical=new T.Vector3(),level=new T.Quaternion()
  const reserve=studio?.unfitted?0:seat+(look.face===5&&look.body!==1?.0085:seat?.0029:0)
  function follow(){
    // Recover cervical extension as the jaw approaches the shoulder.
    // Measure the relative tilt so turning the entire body, or merely
    // looking left/right, leaves the resting height unchanged.
    if(reserve){
      const q=actor.head.quaternion
      vertical.set(0,1,0).applyQuaternion(actor.chest.quaternion).applyQuaternion(level.copy(q).invert())
      const rise=reserve*smooth(.19,.48,Math.hypot(vertical.x,Math.min(0,vertical.z)))
      actor.head.position.add(vertical.set(0,rise,0).applyQuaternion(q))
      cervicalBone.position.lerp(actor.head.position,.514)
    }
    skull.put(actor.head.position,actor.head.quaternion)
    if(neckGrowth)skull.position.add(offsetWorld.copy(correction).applyQuaternion(skull.quaternion))
    // Keep the neck halfway between the two rigid frames. Linear
    // blending contracts rings during twists and can collapse the
    // base if one of the two arcs is much larger than the other.
    const c=cervicalBone.quaternion.copy(actor.chest.quaternion).slerp(actor.head.quaternion,.514)
    const q=c.dot(actor.chest.quaternion)
    const radial=Math.min(.055,.33*Math.max(0,1-q*q))
    cervicalBone.scale.set(1+radial,1,1+radial)
  }
  follow()
  const high=h.slice(144).concat(h.slice(0,144)).map(id=>id+offset)
  const low=loops.Neckline
  for(const [key,points] of Object.entries(f.userData.loops as Record<string,number[]>))loops[key]=points.map(k=>k+offset)
  const faceIndex=f.index!.array
  for(let i=0;i<faceIndex.length;){
    const a=faceIndex[i],b=faceIndex[i+1],c=faceIndex[i+2]
    const quad=faceIndex[i+3]===a&&faceIndex[i+4]===c
    faces.push(quad?[a+offset,b+offset,c+offset,faceIndex[i+5]+offset]:[a+offset,b+offset,c+offset])
    regions.push('head')
    i+=quad?6:3
  }
  const bridge=faces.length
  let next=offset+n
  const row=(n:number)=>Array.from({length:n},()=>next++)
  const bands=[high,row(192),row(192),row(192),row(96),row(96),low]
  function cell(a:number,b:number,c:number,d:number){
    faces.push([a,b,c,d]);regions.push('neck')
  }
  for(let k=1;k<bands.length;k++){
    const a=bands[k-1],b=bands[k]
    if(a.length===b.length){
      for(let i=0;i<a.length;i++){
        const j=(i+1)%a.length
        cell(a[i],b[i],b[j],a[j])
      }
    }else{
      // Adjacent valence 3 and 5 poles absorb one edge in every pair.
      for(let i=0;i<96;i+=2){
        const l=b[i],q=b[i+1],r=b[(i+2)%96],j=i*2
        cell(a[j],l,q,a[j+1])
        cell(a[j+1],q,a[j+3],a[j+2])
        cell(a[j+3],q,r,a[(j+4)%192])
      }
    }
  }
  const indices:number[]=[]
  for(const [a,b,c,d] of faces){
    indices.push(a,b,c)
    if(d!==undefined)indices.push(a,c,d)
  }
  g.setIndex(indices)
  g.userData={loops,faces,regions,bodyFaces,bridge,offset,unified:true,scale}
  for(let i=0;i<offset;i++){
    const src=use[i]
    si.copyAt(i,body.skinIndex,src)
    sw.copyAt(i,body.skinWeight,src)
    uv.copyAt(i,body.uv,src)
    stock.copyAt(i,body.surface,src)
    const color=body.color
    const warm=body.surface.getX(src)===1
    const nail=warm?max(0,(color.getZ(src)-skin.b**2.2)*.46):0
    pig.setXYZ(i,skin.r,skin.g+nail*.19,skin.b+nail*.41)
    atlas.setXYZ(i,-2,0,0)
    cavity.setXYZW(i,0,128/255,128/255,128/255)
  }
  const template=restPattern(src,fit)
  const collarLight=tissue(g,template.body.position,use,template.fit,look.body,bones.bones)
  pattern(g,template.body,use,template.fit)
  const sole=new Float32Array(3*use.length)
  if(!studio?.unfitted&&look.body!==2)settleArch(sole,template.body.position,use,template.fit.scale)
  tintDigits(g,template.body.position,use,template.fit.scale)
  tintInstep(g,template.body.position,use,template.fit)
  for(let j=0;j<n;j++){
    const i=j+offset
    si.setXYZW(i,skull.slot,0,0,0)
    sw.setXYZW(i,1,0,0,0)
    draw.copyAt(i,head.drawing,j);pig.copyAt(i,head.pigment,j)
    atlas.copyAt(i,head.atlas,j);cavity.copyAt(i,head.cavity,j)
    stock.setX(i,1)
  }
  g.morphTargetsRelative=true
  for(const channel of ['position','normal'] as const){
    g.morphAttributes[channel]=(f.morphAttributes[channel]??[]).map(a=>{
      const full=new Float32Array(count*3)
      full.set(a.array,offset*3)
      if(channel==='position')for(let i=offset*3;i<(offset+n)*3;i++)full[i]*=scale
      const attribute=new T.BufferAttribute(full,3)
      attribute.name=a.name
      return attribute
    })
  }
  function drawPoint(id:number){
    draw.setXYZ(id,p.getX(id)/scale,(p.getY(id)-fit.head-up)/scale,(p.getZ(id)-forward)/scale)
  }
  const fair=carriage(p,faces,bands,offset,n,scale,look.body===1)
  const neckShape=cervical(p,scale,look.body===1)
  const neckFinish=collarSurface(p,faces,scale,look.body===1)
  const pilot=look.body===1&&!studio?.unfitted?pilotFigure(g,fit,bones.bones):undefined
  const trunk=pilot?pilotTrunk(g,fit,template.body.position,use,template.fit):undefined
  let torso:ReturnType<typeof torsoFinish>|undefined
  function sculpt(first=false){
    // These attributes are all packed, unnormalised float triplets.
    // Read the drawing coordinates back after the Float32 rounding step.
    const pos=body.position.array,face=head.position.array
    const raw=p.array,ink=draw.array,height=fit.head
    for(let i=0;i<offset;i++){
      const base=3*i,id=3*use[i]
      raw[base]=pos[id]+sole[base]
      raw[base+1]=pos[id+1]+sole[base+1]
      raw[base+2]=pos[id+2]+sole[base+2]
      ink[base]=raw[base]/scale
      ink[base+1]=(raw[base+1]-height-up)/scale
      ink[base+2]=(raw[base+2]-forward)/scale
    }
    for(let j=0,to=3*offset;j<3*n;j+=3,to+=3){
      raw[to]=face[j]*scale
      raw[to+1]=height+up+face[j+1]*scale
      raw[to+2]=forward+face[j+2]*scale
    }
    // Blend the last anatomical sections into an even perimeter. This
    // spreads the old jaw sampling density around the whole tendon loop.
    for(let i=0;i<192;i++){
      const edge=high[i],a=low[i>>1],b=low[((i>>1)+1)%96],t=(i%2)*.5
      const x=mix(p.getX(a),p.getX(b),t),y=mix(p.getY(a),p.getY(b),t),z=mix(p.getZ(a),p.getZ(b),t)
      const X=x*.927,Z=z*.941+.00235
      const Y=p.getY(edge)
      for(let k=0;k<34;k++){
        const id=edge-k*192
        const m=smooth(look.body===1?27:22,0,k)
        const skullWeight=smooth(0,31,k)
        si.setXYZW(id,skull.slot,neck,0,0)
        sw.setXYZW(id,skullWeight,1-skullWeight,0,0)
        if(first){
          const tint=smooth(30,-1,k)
          for(let c=0;c<3;c++){
            const bare=mix(pig.getComponent(a,c),pig.getComponent(b,c),t)
            pig.setComponent(id,c,mix(head.pigment.getComponent(id-offset,c),bare,tint))
          }
        }
        const reach=1+.0033*k+(look.body===1?.017*smooth(2,19,k):0)
        p.setXYZ(id,mix(p.getX(id),X*reach,m),p.getY(id),mix(p.getZ(id),Z*reach,m))
      }
      for(let k=1;k<bands.length-1;k++){
        if(k>=4&&i%2)continue
        const id=bands[k][k<4?i:i>>1]
        const dist=[0,.139,.276,.452,.665,.83][k]-(k===3&&i%4===2?.071:0)
        const u=smooth(-.36,1,dist)
        p.setXYZ(id,mix(X,x,u),mix(Y,y,dist),mix(Z,z,u))
        if(!first)continue
        atlas.setXYZ(id,-2,0,0)
        // Continue each clavicle’s actual weights around the circumference.
        // A constant binary blend pinched the nape during deep flexion.
        if(si.getX(a)!==neck)throw Error('Neck ring lost its primary influence')
        si.copyAt(id,si,a)
        stock.setX(id,1);uv.setXY(id,p.getX(id)/fit.scale,(fit.head-p.getY(id))/fit.scale)
        for(let l=0;l<3;l++)pig.setComponent(id,l,mix(pig.getComponent(edge,l),pig.getComponent(a,l),dist))
        for(let l=0;l<4;l++)cavity.setComponent(id,l,mix(cavity.getComponent(edge,l),cavity.getComponent(a,l),dist))
      }
    }
    if(first)collarLight()
    fair(fit.head)
    neckShape(fit.head)
    shoulderShelf(p,fit.head,.001*fit.scale,look.body===1)
    neckFinish(fit.head)
    if(look.body===0&&!studio?.unfitted)fitKeeper(p,offset,fit.scale)
    // Measure the weight ramp after fairing. The 192-to-96 pole
    // ring has uneven spacing. A nominal row number can make a short
    // edge move twice as far as its neighbours when the chin is tucked.
    for(let i=0;i<192;i++){
      const top=high[i],a=low[i>>1],b=low[((i>>1)+1)%96]
      const t=(i%2)*.5
      const x=p.getX(top),y=p.getY(top),z=p.getZ(top)
      const dx=mix(p.getX(a),p.getX(b),t)-x
      const dy=mix(p.getY(a),p.getY(b),t)-y
      const dz=mix(p.getZ(a),p.getZ(b),t)-z
      const d2=dx*dx+dy*dy+dz*dz
      const rib=si.getY(a),cap=si.getZ(a)||si.getZ(b)
      const rRib=mix(sw.getY(a),sw.getY(b),t)
      const rCap=mix(sw.getZ(a),sw.getZ(b),t)
      const toChest=rRib+rCap
      for(let k=-13;k<6;k++){
        if(k>=4&&i%2)continue
        const id=k<=0?top+192*k:bands[k][k<4?i:i>>1]
        // The extension into the nape distributes flexion under the jaw.
        const t=((p.getX(id)-x)*dx+(p.getY(id)-y)*dy+(p.getZ(id)-z)*dz)/d2
        const f=k<=0?.181*smooth(-.52,0,Math.min(0,t)):Math.min(1,.181+.819*t)
        if(k<=0){
          const cranium=smooth(0,31,-k),r=toChest*f
          si.setXYZW(id,skull.slot,neck,rib,cap)
          sw.setXYZW(id,cranium,1-cranium-r,rRib*f,rCap*f)
        }else{
          si.setXYZW(id,neck,rib,cap,0)
          sw.setXYZW(id,1-f*toChest,rRib*f,rCap*f,0)
        }
      }
    }
    // Mirror the scalars, retaining the side-specific clavicle.
    for(let k=-13;k<6;k++){
      const row=bands[max(0,k)],off=Math.min(0,k)*192
      for(let i=1;i<row.length/2;i++){
        const a=row[i]+off,b=row[row.length-i]+off
        for(let j=0;j<4;j++){
          const w=(sw.getComponent(a,j)+sw.getComponent(b,j))*.5
          sw.setComponent(a,j,w)
          sw.setComponent(b,j,w)
        }
      }
    }
    if(!first)torso??=torsoFinish(offset,fit,low)
    const reuse=torso?.compare(raw)
    pilot?.(reuse)
    trunk?.()
    // Shade the continuous column in the same rest coordinates on
    // both sides, including the portion inherited from the cranial cut.
    for(let k=0;k<32;k++){
      const w=smooth(32,5,k)
      for(const edge of high){
        const i=edge-192*k,j=i-offset
        draw.setXYZ(i,
          mix(head.drawing.getX(j),p.getX(i)/scale,w),
          mix(head.drawing.getY(j),(p.getY(i)-fit.head-up)/scale,w),
          mix(head.drawing.getZ(j),(p.getZ(i)-forward)/scale,w))
      }
    }
    for(const row of bands.slice(1))for(const id of row)drawPoint(id)
    if(seat){
      // Compress the throat across the old cage, the bridge and the lower
      // cranial courses. The chin and every facial key translate rigidly.
      // Only the shoulder saddle follows the throat into the chest.
      const bottom=fit.head-.048*fit.scale,top=fit.head+.019
      for(let i=0;i<count;i++){
        const id=i*3,y=raw[id+1]
        if(y<=bottom)continue
        const center=i>=offset?1:1-smooth(.055,.116,abs(raw[id])/fit.scale)
        if(!center)continue
        raw[id+1]=y-seat*center*smooth(bottom,top,y)
      }
    }
    if(!studio?.unfitted)finishShoulders(g,fit,reuse)
    torso?.finish(raw,reuse)
    // The joined form replaces the free portrait's lower neck with a
    // bridge to the torso. Fade the missing volume through those shared
    // courses, then out along the clavicle, stopping before the deltoid.
    if(neckGrowth){
      const base=height-.086*fit.scale,top=height-.026*fit.scale
      // End the taper medial to the first deltoid courses. Including
      // them would displace the shoulder crest under a short raised arm.
      const inner=.065,outer=.129
      // The narrow cages taper further in at the middle of the throat
      // than the pilot cage. Carry their side wall farther up the bridge.
      const side=look.body===1?.67:1.12
      const widen=(id:number,w:number)=>{
        const j=id*3,x=raw[j],y=raw[j+1],z=raw[j+2]
        const a=w*neckGrowth*smooth(base,top,y)*smooth(outer,inner,abs(x))
        raw[j]=x*(1+side*a)
        raw[j+2]=z*(1+.53*a)
      }
      for(let i=0;i<offset;i++){
        if(raw[3*i+1]>base&&abs(raw[3*i])<outer)widen(i,1)
      }
      for(let i=offset+n;i<count;i++)widen(i,1)
      for(let k=0;k<31;k++){
        const w=smooth(31,look.body===1?0:5,k)
        for(const id of high)widen(id-192*k,w)
      }
    }
    p.needsUpdate=draw.needsUpdate=sw.needsUpdate=true
    fitNormals(g)
  }
  faceVolume(f,look,false)
  sculpt(true)
  g.addEventListener('dispose',()=>{src.dispose();rig.dispose();f.dispose()})
  const full:T.SkinnedMesh=mesh
  full.material=subject.face.material
  subject.face.material.userData.broad.value=+(look.body===1)
  subject.face.material.userData.torso.value=(template.fit.head-template.fit.hip)/template.fit.scale
  full.geometry=g
  full.name='Estuary · continuous figure'
  full.updateMorphTargets()
  subject.face.morphTargetInfluences=full.morphTargetInfluences
  subject.face.removeFromParent()
  actor.head.add(subject.root)
  const correctArms=studio?.unfitted?undefined:armCorrectives(full,fit,actor.chest,look.body!==2)
  actor.tick=(t,dt,fields)=>{
    pose(t,dt,fields)
    follow()
    // Fitting studies inspect the original bind sections.
    correctArms?.(false,fields.limbMode!=='legacy'||!!fields.study||(fields.fit??0)>.5)
  }
  const lighting=neckLight(full,offset+n-34*192,neck)
  const express=subject.express
  // Expression evaluation follows the skeletal pose in both viewers
  // and in the game. The lower lip keys also move the under-chin loops.
  subject.express=fields=>{express(fields);lighting.update()}
  let previous={...look}
  actor.refit=next=>{
    actor.bends?.reset()
    correctArms?.(true)
    faceVolume(f,next,false)
    if(bodyDials.some(key=>next[key]!==previous[key])){
      refit(next)
      fitPortrait(next)
      skull.rest.set(0,fit.head,0);inverse.makeTranslation(0,-fit.head,0)
      previous={...next}
    }
    sculpt()
    lighting.refit()
  }
  return {mesh:full,bands,faces,regions,loops}
}
