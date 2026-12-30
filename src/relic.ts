import * as T from 'three'

// The item is authored and subdivided in Blender. Preserve its corner UVs,
// split normals and triangle diagonals exactly, including across cut seams.
type Packet={vertices:number,triangles:number,stride:number,data:string}
export type Relic={
  name:string
  scale:number
  pages:()=>Promise<{pigment:string,gleam:string}>
  near:Packet
  far:Packet
}

function surface({vertices,triangles,stride,data}:Packet){
  const encoded=atob(data)
  const bytes=new Uint8Array(vertices*16+triangles*6)
  // Undo repeated bytes, then decode each channel's signed differences.
  // The CPU only does this once per item. No async geometry fetch or WASM.
  let offset=0
  for(let i=0;i<encoded.length;i++){
    const b=encoded.charCodeAt(i)
    if(b!==255){bytes[offset++]=b;continue}
    const n=encoded.charCodeAt(++i)
    bytes.fill(encoded.charCodeAt(++i),offset,offset+n)
    offset+=n
  }
  if(offset!==bytes.length)throw Error('Incomplete item packet.')
  offset=0
  function read(target:Int16Array|Uint16Array,width:number){
    const n=target.length
    for(let channel=0;channel<width;channel++){
      let value=0
      for(let i=channel;i<n;i+=width,offset++){
        const d=bytes[offset]|(bytes[offset+n]<<8)
        value+=(d>>>1)^-(d&1)
        target[i]=value
      }
    }
    offset+=n
  }
  const points=new Int16Array(vertices*8),indices=new Uint16Array(triangles*3)
  read(points,8);read(indices,stride)
  const g=new T.BufferGeometry()
  const page=new T.InterleavedBuffer(points,8)
  g.setAttribute('position',new T.InterleavedBufferAttribute(page,3,0,true))
  g.setAttribute('normal',new T.InterleavedBufferAttribute(page,3,3,true))
  g.setAttribute('uv',new T.InterleavedBufferAttribute(page,2,6,true))
  g.setIndex(new T.BufferAttribute(indices,1))
  g.computeBoundingSphere()
  return g
}

const loaded=new WeakMap<Relic,ReturnType<typeof prepare>>()
function prepare(item:Relic){
  // The same geometry is used by the headless boarding tests. Browser
  // builds embed both pages locally and decode them while shaders compile.
  const map=new T.Texture(),emissiveMap=new T.Texture()
  map.colorSpace=T.SRGBColorSpace
  map.anisotropy=4
  if(typeof document!=='undefined')item.pages().then(({pigment,gleam})=>{
    const loader=new T.ImageLoader()
    loader.load(pigment,image=>{map.image=image;map.needsUpdate=true})
    loader.load(gleam,image=>{emissiveMap.image=image;emissiveMap.needsUpdate=true})
  })
  return {map,emissiveMap,near:surface(item.near),far:surface(item.far)}
}

// Both detail levels keep the source pivot. The main view chooses once for
// every pass so its reflection and shadow cannot pick a different version.
export function mountRelic(parent:T.Object3D,item:Relic,range=7.5){
  const asset=loaded.get(item)??prepare(item)
  loaded.set(item,asset)
  const mat=new T.MeshLambertMaterial({map:asset.map,emissiveMap:asset.emissiveMap})
  mat.name='paint'
  const mesh=new T.Mesh(asset.near,mat)
  mesh.name=item.name
  mesh.scale.setScalar(item.scale)
  mesh.castShadow=mesh.receiveShadow=true
  parent.add(mesh)
  const leave=range*range,enter=leave*.72
  function distance(squared:number){
    if(squared>leave)mesh.geometry=asset.far
    else if(squared<enter)mesh.geometry=asset.near
  }
  return {mesh,distance,light:mat.emissive}
}
