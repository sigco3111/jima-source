import {DoubleSide,Float32BufferAttribute,Group,MeshLambertMaterial} from 'three'
import {skyPhase} from './atmosphere.ts'
import {oval,rosette} from './botany.ts'
import {landSurface} from './land.ts'
import {random,smooth,TAU} from './math.ts'
import type {Art} from './paint.ts'
import {col,Draw,material,tint,V} from './shape.ts'
import {trimTips} from './strandStone.ts'
import type {Boundaries} from './walk.ts'
import type {Update,World} from './world.ts'

import {exposureVisitor,wolfSite} from './moon-site.ts'
export {wolfSite,wolfVisitor} from './moon-site.ts'
const {sin,cos}=Math

// Leave a run behind the resting spot, shared by the roaming wolf,
// the short meadow grass and the two banks of moon lilies.
const cx=wolfSite.x+.95*cos(wolfSite.yaw),cz=wolfSite.z-.95*sin(wolfSite.yaw)
export function wolfMargin(x:number,z:number){
  return Math.hypot(x-cx,z-cz)-3.6
}

// A single wash clipped against the same terrain triangles as the island.
// Its ragged outer edge feathers into the long grass. No extra floor height.
function earth(w:World,root:Group){
  if(!w.root.getObjectByName('Cape and shallows'))return
  const bed=new Draw(),normals:number[]=[],{drape}=landSurface(w)
  const s=sin(wolfSite.yaw),c=cos(wolfSite.yaw)
  const wash=col(0x2e585c),teal=wash.toArray(),straw=col(0xc5c272).toArray()
  const rim=Array.from({length:32},(_,i)=>{
    const a=-TAU*i/32,u=cos(a)*2.27,v=sin(a)*1.78
    return V(cx+s*u+c*v,0,cz+c*u-s*v)
  })
  // A faint ring of lighter grass where paws have bent the blades.
  // Fade the entire mark away before reaching the edge of the mesh.
  drape(bed,normals,rim,wash,0)
  for(let k=0;k<bed.pos.length;k+=3){
    const dx=bed.pos[k]-cx,dz=bed.pos[k+2]-cz
    const u=(s*dx+c*dz)/2.27,v=(c*dx-s*dz)/1.78
    const d=Math.hypot(u,v),rough=.026*sin(13*dx+dz)+.04*cos(11*dz)
    const edge=smooth(.99,.68,d)
    const shade=edge*(.49+.089*sin(8*dx-3*dz))
    const worn=edge*smooth(.22,.018,Math.abs(d+rough-.67))*(.34+.128*sin(11*u+8*v))
    for(let i=0;i<3;i++){
      const base=bed.colors[k+i]
      bed.colors[k+i]=base+(teal[i]-base)*shade+(straw[i]-base)*worn
    }
  }
  const clay=material('earth')
  clay.depthWrite=false
  clay.polygonOffset=true
  clay.polygonOffsetFactor=-.025
  clay.polygonOffsetUnits=-3
  const bedMesh=bed.build(root,clay,false)
  bedMesh.geometry.setAttribute('normal',new Float32BufferAttribute(normals,3))
  bedMesh.renderOrder=1
  bedMesh.name='Pressed grass'
}

export function moonGlade(w:World,bounds:Boundaries,_art:Art,small:boolean):Update{
  const root=new Group()
  root.name='Moon lilies on the north terrace'
  w.root.add(root)
  earth(w,root)
  const slate=new Draw(),stems=new Draw(),flowers=new Draw(),seed=random(579)
  function stone(x:number,z:number,r:number,h:number,tilt:number){
    const y=w.ground(x,z),n=small?8:11
    const contour=Array.from({length:n},()=>.81+.185*seed())
    const bands=[-.61,.24,.42,.77,.833,1],shape=[.69,1,.99,.86,.84,.52]
    const seams=[0x31394d,0x48586a,0x5b7586,0x8198aa,0xb6ced0,0x81999c,0xd8ded6]
    slate.sheet(n,6,(u,v)=>{
      const a=TAU*u,j=Math.round(v*6)
      if(j===6)return V(x,y+h,z)
      const k=contour[Math.round(u*n)%n]*shape[j]
      return V(x+r*cos(a)*k,y+h*(bands[j]+tilt*cos(a)*k-.095*sin(a)*k),z+.786*r*sin(a)*k)
    },(u,v)=>tint(seams[Math.round(6*v)],.88+.19*cos(u*TAU*3)),undefined,true)
    if(h>.13)bounds.block(x,z,r*.87)
  }
  // Look up the same line as the plate. Keep the nearest bank low and
  // open the middle for the wolf, including the lift of the muzzle.
  const sx=sin(exposureVisitor.yaw),sz=cos(exposureVisitor.yaw)
  const across=V(sz,0,-sx),toward=V(sx,0,sz)
  function bank(u:number,v:number){
    const x=cx+sz*u-sx*v,z=cz-sx*u-sz*v
    return V(x,w.ground(x,z),z)
  }
  for(const [u,v,r,h,tilt] of [
    [-4.43,1.52,.571,.487,-.19],[-4.09,1.84,.317,.27,-.31],[-4.23,.86,.255,.124,-.074],
    [3.93,2.21,.513,.373,.294],[3.63,2.62,.349,.271,.24],[3.79,1.65,.238,.127,.08]
  ]){
    const {x,z}=bank(u,v)
    stone(x,z,r,h,tilt)
  }
  // Outward-curving petals in two whorls, warm anthers in the cool cup.
  function lily(u:number,v:number,h:number,lean:number){
    const p=bank(u,v),s=h/.61
    p.y-=.042
    const bend=p.clone().addScaledVector(across,-lean*.37).addScaledVector(toward,.044)
    const q=p.clone().addScaledVector(across,lean).addScaledVector(toward,.092)
    q.y+=h;bend.y+=h*.56
    rosette(stems,seed,p,.321*s,small?5:8,0x64cba9,0x16455e,-.21,small?3:4)
    stems.stroke([p,bend,q],[.016,.009,.012],0x5da388,5,5,1,false)
    const n=toward.clone().addScaledVector(across,lean*3)
    n.y=.52+.34*seed();n.normalize()
    const axis=V().crossVectors(n,across).normalize(),side=V().crossVectors(axis,n)
    const spin=.64*seed()
    for(let i=0;i<6;i++){
      const a=i*TAU/6+spin,k=s*(i%2?.812:1)
      const tip=q.clone().addScaledVector(axis,k*.168*cos(a)).addScaledVector(side,k*.168*sin(a)).addScaledVector(n,k*(i%2?.12:.043))
      oval(flowers,q,tip,.064*k,n,-.033*k,i%2?0x455599:0x175f81,0xd3faff,small?4:6)
    }
    flowers.egg(q.clone().addScaledVector(n,s*.059),[.035*s,.046*s,.035*s],0xffbc41,7,4)
    for(let i=0;i<3;i++){
      const a=spin+i*TAU/3
      const tip=q.clone().addScaledVector(axis,.041*s*cos(a)).addScaledVector(side,.041*s*sin(a))
        .addScaledVector(n,(i===1?.106:.127)*s)
      flowers.stroke([q,tip],.0046*s,0xffbf54,3,1,1,false)
      flowers.egg(tip,[.011*s,.014*s,.011*s],0xffde65,5,3)
    }
  }
  lily(-4.17,1.04,.91,.127)
  lily(-4.42,.54,.66,-.074)
  lily(-4.087,.78,.488,.074)
  lily(-3.42,2.57,.72,-.069)
  lily(3.86,1.68,.714,-.092)
  lily(4.17,1.32,.529,.064)
  lily(3.28,2.81,.89,-.134)
  lily(3.42,3.16,.556,.074)
  trimTips(slate).build(root,'stone').name='Silver shale'
  trimTips(stems).build(root,'paint',false).name='Sea holly'
  const pearl=new MeshLambertMaterial({vertexColors:true,side:DoubleSide})
  pearl.name='paint'
  trimTips(flowers).build(root,pearl,false).name='Pearl bells'
  return (_time,_dt,eye)=>{
    const d=(eye.x-wolfSite.x)**2+(eye.z-wolfSite.z)**2
    root.visible=d<44**2
    if(root.visible)pearl.emissive.setHex(0x75a4bd).multiplyScalar(smooth(.52,.89,skyPhase.value))
  }
}
