import * as T from 'three'
import type {Fit} from './people.ts'

// In-memory, single-use parcels, never a save format. Messages have no
// scripts, render resources or live bones. The worker transfers ownership
// of the underlying typed arrays instead of cloning hundreds of MB.
export type Pattern<G=T.BufferGeometry>={
  clothStart:number,garmentIndices:number,fit:Fit,
  slots:string[],rest:number[][],geometry:G
}
export type Costume<G=T.BufferGeometry>={body:Pattern<G>,head:Record<string,G>}

export function pack(g:T.BufferGeometry,transfer:Set<ArrayBuffer>){
  function attr(a:T.BufferAttribute){
    transfer.add(a.array.buffer as ArrayBuffer)
    return {array:a.array,size:a.itemSize,name:a.name,normalized:a.normalized}
  }
  const attrs=Object.entries(g.attributes).map(([k,a])=>[k,attr(a as T.BufferAttribute)] as const)
  const morph=Object.entries(g.morphAttributes).map(([k,keys])=>[k,keys.map(a=>attr(a as T.BufferAttribute))] as const)
  return {attrs,morph,index:g.index&&attr(g.index),relative:g.morphTargetsRelative,loops:g.userData}
}
export type Packet={id:number,pieces:Costume<ReturnType<typeof pack>>}

export function unpack({body,head}:Packet['pieces']):Costume{
  function load(parts:ReturnType<typeof pack>){
    function attr(a:typeof parts.attrs[number][1]){
      const b=new T.BufferAttribute(a.array,a.size,a.normalized)
      b.name=a.name
      return b
    }
    const geo=new T.BufferGeometry()
    for(const [k,a] of parts.attrs)geo.setAttribute(k,attr(a))
    geo.morphAttributes=Object.fromEntries(parts.morph.map(([k,keys])=>[k,keys.map(attr)]))
    if(parts.index)geo.setIndex(attr(parts.index))
    geo.morphTargetsRelative=parts.relative
    geo.userData=parts.loops
    return geo
  }
  return {body:{...body,geometry:load(body.geometry)},head:Object.fromEntries(Object.entries(head).map(([key,p])=>[key,load(p)]))}
}
