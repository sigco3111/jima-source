import {fitNormals} from './fit-normals.ts'
import * as T from 'three'
import {Surface,mm,type XYZ,pad,lerp3} from './surface.ts'
import {lidShapes,fringeShapes} from './lidding.ts'
import {mix,clamp,smooth} from './math.ts'
import {faceZ} from './skull.ts'
import {orb} from './socket.ts'

const {abs,sign,min,max,pow,cos,sin,PI}=Math
export type Pose={left:number,right:number,smile:number,speech:number,lift:number,worry:number,round:number}
export const restFace=():Pose=>({left:0,right:0,smile:0,speech:0,lift:0,worry:0,round:0})

/** All deformations are relative shape keys. Depth and colour passes
 * share them, as do the CPU queries and exported deformation tests. */
function add(g:T.BufferGeometry,name:string,delta:Float32Array){
  const p=g.getAttribute('position'),n=g.getAttribute('normal')
  const moved=new Float32Array(p.array.length)
  for(let i=0;i<moved.length;i++)moved[i]=p.array[i]+delta[i]
  const displaced=new T.BufferGeometry()
  displaced.setAttribute('position',new T.BufferAttribute(moved,3))
  displaced.setIndex(g.index)
  fitNormals(displaced)
  const m=displaced.getAttribute('normal') as T.BufferAttribute
  for(let i=0;i<moved.length;i++)m.array[i]-=n.array[i]
  const positions=new T.BufferAttribute(delta,3)
  m.name=positions.name=name
  g.morphTargetsRelative=true
  ;(g.morphAttributes.position??=[]).push(positions)
  ;(g.morphAttributes.normal??=[]).push(m)
}
type Channel=(p:XYZ,c:XYZ,i:number)=>XYZ
const zero:XYZ=[0,0,0]
function key(s:Surface,g:T.BufferGeometry,name:string,channel:Channel){
  const d=new Float32Array(s.points.length*3)
  for(let i=0;i<s.points.length;i++){
    const [x,y,z]=channel(s.points[i],s.coords[i],i)
    d[i*3]=x*mm;d[i*3+1]=-y*mm;d[i*3+2]=z*mm
  }
  add(g,name,d)
}

function smile([x,y,z]:XYZ):XYZ{
  if(y<458||y>667||z<792)return zero
  const front=smooth(811,905,z),h=abs(x)
  const corner=(pad((x-50)/31,(y-574)/24)+pad((x+50)/31,(y-574)/24))*smooth(530,549,y)*front
  const cheek=pad((h-84)/34,(y-519)/43)*smooth(469,501,y)*front
  const dimple=pad((h-54)/9,(y-575)/12)*front
  const lip=pad(x/45,(y-579)/19)*front
  return [x*(.127*corner+.014*cheek),-11.4*corner-4.3*cheek+1.15*lip,
    -2.82*corner-1.96*dimple+2.78*cheek+.67*lip]
}

// The resting corners turn up. Lowering them on a wide arc gives a
// round intake of breath or a downturned, slightly asymmetric seam.
function lipIntent(x:number,y:number,z:number,worried:boolean):XYZ{
  if(z<807||y<518||y>660)return zero
  const u=abs(x)
  // Carry the frown on the outer roll. Pulling the inside down as far
  // would expose the side of the lower dental arch through the corner.
  const depth=worried?smooth(890,910,z):smooth(807,892,z)
  const face=depth*smooth(518,545,y)*smooth(660,623,y)
  const a=(u/49)**2
  const arc=a/(1+.25*a*a)
  const seam=arc*pad((y-575)/32)*smooth(117,57,u)*face
  const middle=pad(x/38,(y-577)/29)*face
  const tuck=pad((u-45)/15,(y-578)/15)*face
  return worried?[-x*.077*seam,(13.8+x*.015)*seam-1.24*middle,-.49*seam-1.68*tuck]:
                 [-x*.108*seam,6.95*seam-.36*middle,1.76*seam]
}
function expression(worried:boolean,fibre:boolean){
  return ([x,y,z]:XYZ,[kind]:XYZ):XYZ=>{
    if(!fibre&&y>510)return lipIntent(x,y,z,worried)
    if(fibre&&kind!==3||y<286||y>412||z<758)return zero
    const u=smooth(32,125,abs(x))
    const pivot=373-7.42*pad((abs(x)-94)/48)
    const w=fibre?1:smooth(1,30,abs(x))*smooth(169,141,abs(x))*smooth(788,832,z)
      *smooth(pivot-66,pivot-7,y)*smooth(pivot+24,pivot+11,y)
    if(w<1e-4)return zero
    const dy=w*(worried?mix(-23.9,5.48,u):(-10.6-12.22*pad((abs(x)-65)/44)))
    const dx=worried?sign(x)*-5.13*(1-u)*w:0
    return [dx,dy,(faceZ(x+dx,y+dy)-faceZ(x,y))+(fibre?.31:1.18)*w]
  }
}
function talk([x,y,z]:XYZ,[kind,m]:XYZ):XYZ{
  if(z<751||y<515||y>705)return zero
  const h=abs(x)
  const span=smooth(751,862,z)*smooth(518,551,y)*smooth(704,655,y)
  // A shared opening field on the two rolls avoids squeezing the
  // shallow upper rim back through its neighbours during wide vowels.
  const cut=574+1.6*pad(h/34)
  const lower=kind===0&&abs(m)>0?m>0:y>cut
  const envelope=pow(max(0,1-(x/48.68)**2),1.07)
  const hinge=.382+.618*smooth(578,621,y)
  const part=lower?.999:.024
  const base=smooth(547,604,y)
  const jaw=span*mix(base,mix(hinge,part,envelope),smooth(526,552,y)*smooth(628,597,y))
  const lip=span*pad(h/51,(y-573)/21)
  // A short hinge below the ear plus a little separate upper-lip lift.
  const a=.1193*jaw,c=cos(a),b=sin(a)
  return [-x*.047*lip,(y-497)*(c-1)+(z-759)*b-2.47*lip*(1-jaw),
    (z-759)*(c-1)-(y-497)*b+1.96*lip]
}
function round([x,y,z]:XYZ):XYZ{
  if(z<785||y<504||y>654)return zero
  const local=pad(x/74,(y-576)/38)*smooth(785,872,z)
  return [-x*.313*local,(y-576)*.059*local,6.8*local]
}

// Only the small corneal surfaces need an extra key. Follow the same
// curvature as the turned-under lid, including during a partial blink.
export function corneaKey(s:Surface,g:T.BufferGeometry){
  key(s,g,'Reveal',([x,y],[,dy])=>[0,dy,orb(x,y+dy)-orb(x,y)])
}
export function performanceKeys(s:Surface,g:T.BufferGeometry,part:'face'|'fibre'|'mouth'){
  if(part!=='mouth'){
    const regions=part==='fibre'?fringeShapes(s):lidShapes(s)
    for(const side of ['L','R'] as const){
      const full=new Float32Array(s.points.length*3)
      const arc=new Float32Array(full.length)
      for(const [i,dy,dz,y,z] of regions[side]){
        full[i*3+1]=-dy*mm;full[i*3+2]=dz*mm
        arc[i*3+1]=-y*mm;arc[i*3+2]=z*mm
      }
      add(g,'Blink.'+side,full)
      add(g,'Arc.'+side,arc)
    }
    key(s,g,'Lift',expression(false,part==='fibre'))
    key(s,g,'Concern',expression(true,part==='fibre'))
  }
  if(part==='face'){
    key(s,g,'Smile',smile)
    key(s,g,'Speak',talk)
    key(s,g,'Round',round)
  }else if(part==='mouth'){
    key(s,g,'Speak',([x,y,z],[lower])=>lower?[0,lower*.123*(z-759),-lower*.123*(y-497)]:zero)
  }
}

// Negative travel opens the upper lid. A full blink still meets at one.
export const wideEye=.149
function lidTravel(closed:number,p:Pose){
  return closed+(1-closed)*(.115*p.worry-wideEye*p.lift)
}
export function applyPose(body:T.Mesh[],p:Pose,closing?:T.Vector2,pilot=false){
  const left=lidTravel(p.left,p),right=lidTravel(p.right,p)
  closing?.set(left,right)
  // The pilot sculpt compresses lip height. Restore jaw travel for
  // wonder on both the lip roll and the matching lower dental arch.
  const speech=p.speech*(pilot?1+.314*p.lift:1)
  // Relax the frown a little as the jaw opens on a broad vowel.
  const concern=p.worry*(1-.22*smooth(.42,.84,p.speech))
  for(const obj of body){
    const ids=obj.morphTargetDictionary!,v=obj.morphTargetInfluences!
    if('Blink.L' in ids){
      v[ids['Blink.L']]=left
      v[ids['Blink.R']]=right
      v[ids['Arc.L']]=4*left*(1-left)
      v[ids['Arc.R']]=4*right*(1-right)
      v[ids.Lift]=p.lift
      v[ids.Concern]=concern
    }
    if('Smile' in ids){
      v[ids.Smile]=p.smile;v[ids.Round]=p.round
    }
    if('Speak' in ids)v[ids.Speak]=speech
  }
}
// The gum, tooth line and tongue live inside the lip roll and each
// follows its own side of the jaw. A continuous tooth line reads at
// this size without drawing deep gaps between every incisor.
export function mouth(){
  const s=new Surface()
  for(let band=0;band<3;band++){
    let prev:number[]=[]
    const lower=band!==0
    for(let i=0;i<=16;i++){
      const row:number[]=[]
      for(let j=0;j<=72;j++){
        const v=i/16,u=j/36-1,x=(band===2?34:44.7)*u
        const incisor=Math.pow(Math.cos(u*PI*3),8)
        const inc=band===0?1:-1
        const edge=band===0?579.7:band===1?583.6:581.8
        const y=band===2?edge+4.2*u*u+v*16:edge+inc*(-13.7+13.7*v-.27*incisor*v)-3.01*u*u-2.83*u**8-(band===0?6*(1-v)**1.5:0)
        const z=band===2?906+4.3*sin(PI*v)-15*u*u:917-24*u*u+.991*incisor+.96*sin(PI*v)-1.15*v**12-(band===0?18*u**10:0)
        const shade=band===2?lerp3([143,63,54],[85,33,31],v):
          lerp3(band===0?[245,215,172]:[209,158,121],[66,24,20],min(1,.083+.76*u*u+.41*(1-v)+.042*(1-incisor)))
        row.push(s.point([x,y,z],shade,[band===2?.465:lower?1:0,0,0]))
      }
      if(i)s.band(prev,row,band===1,false)
      prev=row
    }
  }
  return s
}
