import {Euler,Quaternion,type SkinnedMesh} from 'three'
import {baseB,type Look} from './recipe.ts'
import {V,col} from './shape.ts'
import {cameraHousing} from './fieldcamera.ts'
import {raincoat,rainSleeve} from './raincoat.ts'
import type {Jacket} from './expedition.ts'

/** The expedition photographer's rain gear. */
export const photographerLook:Look={
  ...baseB,skin:0xe7a167,hairColor:0x342b2a,eyes:0x603823,
  cloth:0xffbb31,trim:0xeb6c29,
  fringe:.43,length:.34,wave:.76,sweep:.23,
  jaw:.15,chin:.08,cheek:-.09,nose:.11,shoulders:.12,
}

function expeditionCoat(pattern:Jacket){
  raincoat(pattern)
  const {g,ribs,f}=pattern,k=f.scale,h=(f.head-f.hip)/k
  const center=V(.006,.065,.209).multiplyScalar(k)
  const tilt=new Quaternion().setFromEuler(new Euler(.079,.033,-.045))
  cameraHousing(g,ribs,center,tilt)
  for(const side of [-1,1]){
    const eye=V(side*.081,.025,-.006).applyQuaternion(tilt).add(center)
    g.stock('metal').piece(ribs,d=>{
      d.egg(eye,[.008,.007,.008],0xa08051,10,6)
      d.ring(eye.clone().add(V(0,.009,0)),[0,0,1],.009,.0019,0xe4bb76,16,6)
    })
    g.stock('webbing').piece(ribs,d=>{
      const path=[V(side*.046,h-.219,-.045),V(side*.057,h-.193,.012),V(side*.055,h-.206,.068),
        V(side*.049,.248,.141),V(side*.051,.197,.181),V(side*.065,.117,.207)].map(v=>v.multiplyScalar(k))
      path.push(eye.clone().add(V(0,.013,0)))
      d.stroke(path,.0104,0x32272a,10,20,.32)
    })
  }
}

// Preserve pressure shading under the dark trousers and boot welt. Carry
// the support range with the fitted mesh so a worker can hand it off.
export const expeditionWear={
  jacket:expeditionCoat,
  sleeve:rainSleeve,
  finish(mesh:SkinnedMesh,legs:number){
    mesh.geometry.userData.photographerLegs=legs
    const {color,surface}=mesh.geometry.attributes
    const cloth=col(0x414745),hide=col(0x403638),gold=col(0xe9a535)
    for(let i=0;i<legs;i++){
      const m=surface.getX(i)
      const tint=m===0?cloth:m===7?hide:m===3?gold:null
      if(!tint)continue
      const value=Math.min(1.24,color.getX(i)/(m===0?.283:m===7?.127:.296))
      color.setXYZ(i,tint.r*value,tint.g*value,tint.b*value)
    }
  }
}
