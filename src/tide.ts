import type {BufferAttribute} from 'three'
import {tideform} from './tideform.ts'

/*! Body proportions and surface fit adapted from Anime BaseMesh Sculpt 01
 * by DJP3D (https://sketchfab.com/deathjoeproductions), CC BY 4.0
 * https://sketchfab.com/3d-models/anime-basemesh-sculpt-01-2d3274ec91374f168fde152542f961bc
 * https://creativecommons.org/licenses/by/4.0/
 * JIMA changes include proportions, retopology, a new head, costume, weights and rig.
 */
type Run={offset:number,values:Float32Array}
let runs:Run[]|undefined

function decode(count:number){
  const bytes=Uint8Array.from(atob(tideform),s=>s.charCodeAt(0))
  const data=new DataView(bytes.buffer)
  const parts:Run[]=[]
  for(let pos=0;pos<bytes.length;){
    const start=data.getUint32(pos,true),end=data.getUint32(pos+4,true)
    if(end<=start||end>count)throw Error('Keeper registration index out of bounds')
    pos+=8
    const values=new Float32Array((end-start)*3)
    for(let j=0;j<values.length;j++,pos+=2)values[j]=data.getInt16(pos,true)/896000
    parts.push({offset:start*3,values})
  }
  return parts
}

// Canonical offsets are in the neutral skeleton, before skinning. No
// nearest-point lookup, data downloads or per-frame morph are needed.
export function fitKeeper(p:BufferAttribute,bodyCount:number,scale:number){
  if(bodyCount!==92305||p.count!==155904)throw Error('Keeper control cage has changed')
  const raw=p.array
  for(const {offset,values} of runs??=decode(p.count)){
    for(let j=0;j<values.length;j++)raw[offset+j]+=values[j]*scale
  }
}
