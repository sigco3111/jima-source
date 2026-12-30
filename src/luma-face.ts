import * as T from 'three'
import {applyPose,restFace,wideEye} from './acting.ts'
import {fitCollar} from './collarfit.ts'
import {estuaryHair} from './estuary-hair.ts'
import {frescoMaterial,type masterHead} from './fresco.ts'
import {furnish} from './furnish.ts'
import {headPoint,portraitID} from './headshape.ts'
import {mm,pivot} from './surface.ts'
import {clamp,mix,smooth} from './math.ts'
import {actorPortrait} from './performer.ts'
import type {person} from './people.ts'
import type {Look} from './recipe.ts'
import type {Resident} from './resident.ts'

type Figure=ReturnType<typeof person>
type Head=ReturnType<typeof masterHead>
const {sin,cos,exp,abs,max}=Math
const mask='Estuary · facial loops'

// Copy the face up to its original jaw / throat edge. The last fourteen
// bands belong to the previous shirt. fitCollar allocates the new arrays
// before it changes anything. Other parts share immutable template buffers.
function drawing(original:T.BufferGeometry,throat:boolean){
  const g=new T.BufferGeometry()
  const trim=throat?original.userData.loops.throat.length*14:0
  const count=original.attributes.position.count-trim
  function slice(a:T.BufferAttribute){
    if(!trim)return a
    const b=new T.BufferAttribute(a.array.subarray(0,count*a.itemSize),a.itemSize,a.normalized)
    b.name=a.name
    return b
  }
  for(const [name,a] of Object.entries(original.attributes)){
    if(name!=='skinIndex'&&name!=='skinWeight')g.setAttribute(name,slice(a as T.BufferAttribute))
  }
  const index=original.index!
  g.setIndex(trim?new T.BufferAttribute(index.array.subarray(0,index.count-trim*6),1):index)
  if(!trim)g.morphAttributes=original.morphAttributes
  g.morphTargetsRelative=original.morphTargetsRelative
  if(throat)g.userData={loops:{...original.userData.loops}}
  return g
}

// The permanent drawing is in neutral facial coordinates. A donor's
// position already includes its build and cheek sliders. Sculpt again
// from the drawing so no two workers inherit a traveller's adjustments.
function resetFace(g:T.BufferGeometry,id:number){
  const p=g.attributes.drawing.clone()
  if(id===5||id===8)for(let i=0;i<p.count;i++){
    const [x,y,z]=headPoint(p.getX(i)/mm,pivot[1]-p.getY(i)/mm,pivot[2]+p.getZ(i)/mm,id)
    p.setXYZ(i,x*mm,(pivot[1]-y)*mm,(z-pivot[2])*mm)
  }
  g.setAttribute('position',p)
}

function recolor(g:T.BufferGeometry,original:number,next:number){
  const a=new T.Color(original).convertLinearToSRGB(),b=new T.Color(next).convertLinearToSRGB()
  const tint=[b.r/max(.08,a.r),b.g/max(.08,a.g),b.b/max(.08,a.b)]
  const p=g.attributes.pigment.clone(),atlas=g.attributes.atlas
  for(let i=0;i<p.count;i++){
    const line=g.userData.loops&&atlas.getY(i)!==0&&atlas.getX(i)===0
    const amount=smooth(.18,.65,p.getX(i))*(line?.52:1)
    for(let j=0;j<3;j++)p.setComponent(i,j,p.getComponent(i,j)*mix(1,tint[j],amount))
  }
  g.setAttribute('pigment',p)
}

export function lumaFace(figure:Figure,look:Look,cast:readonly Resident[]){
  const id=portraitID(look),pilot=id===5||id===8
  const source=cast.find(a=>{
    const model=portraitID(a.look)
    const compatible=pilot?model===id:model!==5&&model!==8
    const g=(a.face.group.getObjectByName(mask) as T.Mesh|undefined)?.geometry
    return compatible&&g?.userData.loops?.collar?.length===192
  })
  // A private studio preview may replace the entire field cast.
  if(!source)return actorPortrait(figure.head,look.body,look,figure)
  const root=new T.Group(),study={value:0},canopy={value:1},opening={value:0}
  const gaze=new T.Vector2(),closing=new T.Vector2(),tint=new T.Color(look.eyes)
  const paint=(mode:Parameters<typeof frescoMaterial>[0])=>{
    const m=frescoMaterial(mode,study,gaze,tint,closing,canopy,opening)
    m.userData.pilot.value=+pilot
    m.userData.islander=true
    return m
  }
  const skin=paint('skin'),eyes=paint('eyes')
  const part=(name:string,material:T.MeshPhongMaterial)=>{
    const template=source.face.group.getObjectByName(name) as T.Mesh
    const g=drawing(template.geometry,name===mask)
    if(name===mask)resetFace(g,id)
    if(material===skin)recolor(g,source.look.skin,look.skin)
    const piece=new T.Mesh(g,material)
    piece.name=name
    piece.castShadow=piece.receiveShadow=true
    root.add(piece)
    return piece
  }
  const head=part(mask,skin),left=part('Cornea.L',eyes),right=part('Cornea.R',eyes)
  part('Estuary · pinnae',skin)
  const fibre=part('Estuary · brows and lashes',paint('fibre')),dental=part('Palate',paint('mouth'))
  const pose=restFace(),live:T.Mesh[]=[head,fibre,dental]
  const express:Head['express']=p=>{
    Object.assign(pose,p)
    applyPose(live,pose,closing,pilot)
    opening.value=pose.speech
    left.morphTargetInfluences![0]=max(0,-closing.x/wideEye)
    right.morphTargetInfluences![0]=max(0,-closing.y/wideEye)
  }
  const subject:Head={root,study,gaze,tint,canopy,face:head,fibre,dental,pose,express,lit:[]}
  fitCollar(figure,subject,look)
  // Relative expression keys have zero displacement in all collar rows.
  // Share the immutable deltas but never a mesh's current expression.
  const donor=(source.face.group.getObjectByName(mask) as T.Mesh).geometry
  subject.face.geometry.morphAttributes=donor.morphAttributes
  subject.face.updateMorphTargets()
  live[0]=subject.face
  root.name='Luma · portrait'
  figure.head.add(root)
  const hair=estuaryHair(root,look.hair,new T.Color(look.hairColor),look.face,look,study,'world')
  if(look.accessory)furnish(root,look,study)
  const phase=look.hair*1.043+.79*look.height
  function tick(t:number,dt:number,x:number,y:number,speaking:number,smile:number,wind:number,
                wonder=0,concern=0,torso=figure.chest.quaternion){
    const age=t+phase,k=dt?1-exp(-dt*19):1
    const drift=.074*sin(age*1.72)*smooth(.38,.85,cos(age*3.2))*smooth(.63,.08,abs(x))
    gaze.set(mix(gaze.x,clamp(x+drift,-1,1),k),mix(gaze.y,clamp(y,-1,1),k))
    const blink=(age+.57*sin(age*.39))%4.32
    const eye=mix(smile*.127,1,1-smooth(.013,blink<1.94?.084:.117,abs(blink-1.94)))
    const speech=clamp(speaking)*(.42+.39*sin(age*15.3+.48*sin(age*4.5))+.12*cos(age*31.4))
    express({left:eye,right:eye,smile:clamp(smile),speech:clamp(speech),round:.6*wonder+.32*speech,lift:wonder,worry:concern})
    hair.tick(t,dt,wind,figure.head.rotation.y,figure.head.rotation.x,torso)
  }
  return {group:root,tick,subject}
}
