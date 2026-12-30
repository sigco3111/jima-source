import {bakeExpressions} from './folk-keys.ts'
import {fitCollar} from './collarfit.ts'
import {estuaryHair} from './estuary-hair.ts'
import {Color,Group,Mesh} from 'three'
import {masterHead,studioMasks} from './fresco.ts'
import {portraitID} from './headshape.ts'
import {islanders,sameLook,type Look} from './recipe.ts'
import {expeditionWear,photographerLook} from './turtle-photographer.ts'
import {person} from './people.ts'
import {pack,type Pattern,type Packet} from './cast-buffer.ts'

// A numbered request uses a shipped resident. The turtle has its own
// one-use worker receiving only the visitor's local numeric appearance.
const masks=studioMasks()
self.onmessage=({data}:MessageEvent<number|{rider:Look,folk?:boolean}>)=>{
  const folk=typeof data!=='number'&&data.folk
  const id=typeof data==='number'?data:folk?data.rider.outfit-6:0
  const look=typeof data==='number'?islanders[id]:data.rider
  const root=new Group()
  let body!:Pattern
  const outerwear=typeof data!=='number'&&!folk&&sameLook(look,photographerLook)?expeditionWear:undefined
  const figure=person(root,id,look,undefined,{outerwear,collect:part=>body=part})
  const face=look.face>=4?masterHead(false,portraitID(look),look.skin,look.eyes,masks.make):undefined
  if(folk&&face)fitCollar(figure,face,look,true)
  const transfer=new Set<ArrayBuffer>()
  if(folk)face?.root.children.forEach(m=>bakeExpressions((m as Mesh).geometry,transfer))
  const head=Object.fromEntries((face?.root.children??[]).map(part=>[part.name,pack((part as Mesh).geometry,transfer)]))
  if(folk&&look.hair>=5&&look.hair<=12&&look.hair!==7){
    const cut=estuaryHair(root,look.hair,new Color(look.hairColor),look.face,look,undefined,'world','bake')
    head['Haven hair']=pack(cut.mesh.geometry,transfer)
  }
  const packet:Packet={id,pieces:{body:{...body,geometry:pack(body.geometry,transfer)},head}}
  self.postMessage(packet,{transfer:[...transfer]})
}
