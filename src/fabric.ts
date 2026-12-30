import * as T from 'three'
import {Draw,V,type Tone} from './shape.ts'
import {clamp} from './math.ts'

type Mass={p:T.Vector3,prev:T.Vector3,free:number,u:number,v:number}
type Link={a:Mass,b:Mass,length:number,soft:number,lambda:number}
type Shape=(u:number,v:number)=>T.Vector3
type Force=(p:T.Vector3,u:number,v:number,t:number)=>void
type Project=(p:T.Vector3,u:number,v:number)=>void

// A cut-to-shape piece of fabric. The weave holds both lengths, shears
// slightly and folds easily. XPBD distance constraints use compliance per
// time step. Only pinned points follow the rod directly.
export class Fabric {
  masses:Mass[]=[]
  links:Link[]=[]
  mesh:T.Mesh<T.BufferGeometry,T.Material>
  private xyz:T.BufferAttribute
  private elapsed=0
  constructor(room:T.Group,n:number,m:number,shape:Shape,pin:(u:number,v:number)=>boolean,tone:Tone){
    const d=new Draw()
    d.sheet(n,m,(u,v)=>{
      const p=shape(u,v)
      this.masses.push({u,v,p,prev:p.clone(),free:pin(u,v)?0:1})
      return p
    },tone)
    const link=(i:number,j:number,soft:number)=>{
      const a=this.masses[i],b=this.masses[j]
      if(a.free+b.free===0)return
      this.links.push({a,b,length:a.p.distanceTo(b.p),soft,lambda:0})
    }
    for(let j=0;j<=m;j++)for(let i=0;i<=n;i++){
      const id=(n+1)*j+i
      if(i)link(id,id-1,.00000081)
      if(j)link(id,id-n-1,.00000081)
      if(i&&j){
        link(id,id-n-2,.000016)
        link(id-1,id-n-1,.000016)
      }
      if(i>1)link(id,id-2,.000259)
      if(j>1)link(id,id-2*n-2,.000259)
    }
    this.mesh=d.build(room,'paint',false)
    this.mesh.frustumCulled=false
    this.xyz=this.mesh.geometry.getAttribute('position') as T.BufferAttribute
    this.xyz.setUsage(T.DynamicDrawUsage)
  }
advance(time:number,dt:number,push:Force,project:Project){
    const h=1/90
    this.elapsed+=clamp(dt,0,.1)
    if(this.elapsed<h)return
    const force=V()
    const delta=V()
    while(this.elapsed>=h){
      this.elapsed-=h
      for(const m of this.masses){
        const {p,prev,u,v,free}=m
        if(free){
          push(force,u,v,time-this.elapsed)
          delta.subVectors(p,prev).multiplyScalar(.968)
          prev.copy(p)
          p.add(delta).addScaledVector(force,h*h)
        }else{
          project(p,u,v)
          prev.copy(p)
        }
      }
      for(const seg of this.links)seg.lambda=0
      for(let i=0;i<5;i++){
        for(const seg of this.links){
          const {a,b,length,soft,lambda}=seg
          delta.subVectors(b.p,a.p)
          const d=Math.max(1e-8,delta.length()),alpha=soft/(h*h)
          const corr=(length-d-alpha*lambda)/(a.free+b.free+alpha)
          seg.lambda+=corr
          a.p.addScaledVector(delta,-a.free*corr/d)
          b.p.addScaledVector(delta,b.free*corr/d)
        }
        for(const m of this.masses)if(m.free)project(m.p,m.u,m.v)
      }
    }
    for(let i=0;i<this.masses.length;i++){
      const p=this.masses[i].p
      this.xyz.setXYZ(i,p.x,p.y,p.z)
    }
    this.xyz.needsUpdate=true
    this.mesh.geometry.computeVertexNormals()
  }
}
