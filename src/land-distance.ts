import * as T from 'three'
import {distanceFade} from './visibility.ts'

// Reduce only the regular, 20 cm Haven lattice. Keep the full survey for
// footsteps, decals, contact shadows, bathymetry and the eye's near field.
// Coarse tiles index the existing colour, normal and position buffers.
function capeIndices(g:T.BufferGeometry,width:number,depth:number,stride:number,near=false){
  const input=g.index!
  const height=g.attributes.position.array,shade=g.attributes.color.array,cliff=g.attributes.uv.array
  const start=input.getX(0),w=width&~1,h=depth&~1
  const output=new Uint32Array(input.count)
  let at=0
  function keep(v:number,step:number){
    // Test an edge midpoint only against its ends, so neighbours always
    // reach the same decision. Lock waterline and cliff-paint boundaries.
    const k=3*v,d=step*3,y=height[k+1]
    // Even at the shore, a flat submerged shelf below the last pigment
    // can be indexed more sparsely. All dry near faces stay identical.
    if(near)return y> -1.55||height[k-d+1]> -1.55||height[k+d+1]> -1.55
    if(Math.abs(y)<.226||Math.abs(y*2-height[k-d+1]-height[k+d+1])>.074)return true
    if(cliff[2*v]<0||cliff[2*(v-step)]<0||cliff[2*(v+step)]<0)return true
    return Math.abs(shade[k]*2-shade[k-d]-shade[k+d])>.27||
      Math.abs(shade[k+1]*2-shade[k-d+1]-shade[k+d+1])>.27||
      Math.abs(shade[k+2]*2-shade[k-d+2]-shade[k+d+2])>.27
  }
  function face(a:number,b:number,c:number){
    output[at++]=a;output[at++]=b;output[at++]=c
  }
  for(let j=0;j<h;j+=2){
    for(let i=0;i<w;i+=2){
      const a=start+i+j*stride,b=a+2,d=a+2*stride,c=d+2,p=a+stride+1
      // Never drop a boundary vertex. A neighbour can be at any zoom.
      const north=j===0||keep(a+1,1),south=j+2===h||keep(d+1,1)
      const west=i===0||keep(a+stride,stride),east=i+2===w||keep(b+stride,stride)
      if(!north&&!west&&!south&&!east&&!keep(p,stride-1)){
        face(a,d,b);face(d,c,b)
      }else{
        // Preserve the original diagonals of each retained corner.
        if(west&&north){face(a,a+stride,a+1);face(a+stride,p,a+1)}
        else{
          if(west)face(a,a+stride,p);else face(a,d,p)
          if(north)face(a+1,a,p);else face(b,a,p)
        }
        if(west)face(a+stride,d,p)
        if(north)face(b,a+1,p)
        if(south&&east){face(p,d+1,b+stride);face(d+1,c,b+stride)}
        else{
          if(south)face(d+1,c,p);else face(d,c,p)
          if(east)face(c,b+stride,p);else face(c,b,p)
        }
        if(south)face(d,d+1,p)
        if(east)face(b+stride,b,p)
      }
    }
    if(w<width)for(let r=0;r<2;r++){
      const a=start+w+(j+r)*stride,d=a+stride
      face(a,d,a+1);face(d,d+1,a+1)
    }
  }
  if(h<depth){
    const tail=input.array.subarray(h*width*6)
    output.set(tail,at)
    at+=tail.length
  }
  return output.slice(0,at)
}

export function capeDetail(tile:T.Mesh,width:number,depth:number,stride:number){
  const g=tile.geometry,box=g.boundingBox!
  if(!g.index||g.index.count!==width*depth*6||width<4||depth<4)return tile
  const indices=capeIndices(g,width,depth,stride)
  if(box.min.y<=-1.55){
    const fine=capeIndices(g,width,depth,stride,true)
    if(fine.length<g.index.count*.94)g.setIndex(new T.BufferAttribute(fine,1))
  }
  if(indices.length>=g.index!.count*.9)return tile
  const geometry=new T.BufferGeometry()
  for(const [k,a] of Object.entries(g.attributes))geometry.setAttribute(k,a)
  geometry.setIndex(new T.BufferAttribute(indices,1))
  geometry.boundingBox=box
  geometry.boundingSphere=g.boundingSphere
  const far=new T.Mesh(geometry,tile.material)
  far.receiveShadow=tile.receiveShadow
  far.raycast=()=>{}
  far.name=tile.name
  far.visible=false

  // Use the nearest edge, not tile centres. The planar mirror and the eye
  // have the same horizontal coordinates, including during the wake-up.
  const lod=new T.LOD()
  lod.add(tile,far)
  const nearView=distanceFade(tile,24,33),farView=distanceFade(far,24,33,true)
  lod.update=camera=>{
    const m=camera.matrixWorld.elements
    const dx=Math.max(0,box.min.x-m[12],m[12]-box.max.x)
    const dz=Math.max(0,box.min.z-m[14],m[14]-box.max.z)
    const distance=Math.sqrt(dx*dx+dz*dz)
    nearView(distance)
    farView(distance)
  }
  return lod
}
