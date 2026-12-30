import {BufferGeometry,BufferAttribute,InstancedMesh,SkinnedMesh,Mesh,type Group} from 'three'
import {distanceFade} from './visibility.ts'

// Keep the original vertex streams. The extra index buffer references
// points on the actual shell with their original normals, pigment, UVs,
// and the window-light attributes added by lightShell.
export function coastalIndex(full:BufferGeometry,cell:number){
  const p=full.attributes.position.array,src=full.index!.array
  const link=new Uint32Array(p.length/3)
  const cells=new Map<number,number>()
  for(let i=0;i<link.length;i++){
    const j=i*3
    const key=Math.round(p[j]/cell)+1024*(Math.round(p[j+1]/cell)+1024*Math.round(p[j+2]/cell))
    let base=cells.get(key)
    if(base===undefined){base=i;cells.set(key,i)}
    link[i]=base
  }
  const dst=link.length<65535?new Uint16Array(src.length):new Uint32Array(src.length)
  let n=0
  for(let i=0;i<src.length;i+=3){
    const a=link[src[i]],b=link[src[i+1]],c=link[src[i+2]]
    if(a===b||a===c||b===c)continue
    dst[n++]=a;dst[n++]=b;dst[n++]=c
  }
  return dst.slice(0,n)
}

// The cheek is a regular parametric surface. Preserve the exact seam,
// endpoints and cheek projection beneath both moving eyes.
function cheekIndex(){
  const index=new Uint16Array(49*32*6)
  let n=0
  for(let y=0;y<96;y+=3)for(let x=0;x<196;x+=4){
    const a=y*197+x,b=a+3*197
    index[n++]=a;index[n++]=a+4;index[n++]=b
    index[n++]=a+4;index[n++]=b+4;index[n++]=b
  }
  return index
}

export function shoreDetail(root:Group,part:'shell'|'guardian'){
  const passes:((m:number)=>void)[]=[]
  root.traverse(o=>{
    if(!(o instanceof Mesh)||o.children.length||o instanceof InstancedMesh||o instanceof SkinnedMesh)return
    const g:BufferGeometry=o.geometry,index=g.index
    if(!index||index.count<1600||g.morphAttributes.position||Array.isArray(o.material))return
    const name=o.name,m=o.material.name
    if(part==='shell'){
      // The interior has its own culling. Never override it or the helm.
      if(o.parent!==root&&!/^(Shellwood wall |Springwood reveal |Root light|Hanging husks)/.test(name))return
      // The tiles form the largest colour field, even at sea. Keep the
      // overlapping edges intact so the blue-green wash stays continuous.
      if(name==='Sea-glazed scales')return
    }else if(m!=='face'&&m!=='skin'&&m!=='limb'&&m!=='paint')return
    // Very fine inlay and secondary lacquer break into noise long before
    // the profile. Let them leave first to stagger the transition cost.
    if(/^(Bindings and stair grain|Lines of new growth|Ceiling ribs|Polished eave ends)/.test(name)
      ||part==='guardian'&&m==='skin'&&!o.castShadow){
      passes.push(distanceFade(o,39,48))
      return
    }
    const cheek=m==='face'&&g.attributes.position.count===197*97
    const indices=cheek?cheekIndex():coastalIndex(g,m==='limb'?.139:m==='skin'?.146:.104)
    if(indices.length>.86*index.count)return
    const simple=new BufferGeometry()
    for(const key of Object.keys(g.attributes))simple.setAttribute(key,g.attributes[key])
    simple.setIndex(new BufferAttribute(indices,1))
    simple.boundingSphere=g.boundingSphere
    const low=new Mesh(simple,o.material)
    low.name='Coastal profile '+name
    low.castShadow=o.castShadow
    low.receiveShadow=o.receiveShadow
    // Joint solving writes directly to the leg matrix, not to a detached
    // transform. The near mesh stays in the hierarchy as the owner.
    low.matrixAutoUpdate=false
    low.matrix=o.matrix
    const start=part==='guardian'?59:m==='wood'?53:47
    const detail=distanceFade(o,start,start+7)
    const profile=distanceFade(low,start,start+7,true)
    passes.push(distance=>{
      detail(distance)
      if(profile(distance)){
        if(!low.parent)o.parent!.add(low)
        low.matrixWorldNeedsUpdate=true
      }else if(low.parent)low.removeFromParent()
    })
  })
  let near=true
  return (distance:number)=>{
    if(near&&distance<=39)return
    near=distance<=39
    for(const update of passes)update(distance)
  }
}
