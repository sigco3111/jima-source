import {fitNormals} from './fit-normals.ts'
import * as T from 'three'
import {TAU, sample} from './math.ts'

export const V = (x=0,y=0,z=0)=>new T.Vector3(x,y,z)
export type Point = [number,number,number] | T.Vector3
export const vec = (p:Point)=>p instanceof T.Vector3?p.clone():V(...p)
export const col = (c:T.ColorRepresentation)=>new T.Color(c)
export const tint = (c:T.ColorRepresentation,value:number)=>col(c).multiplyScalar(value)
export type Hue = T.ColorRepresentation
export type Tone = Hue|((u:number,v:number,p:T.Vector3)=>Hue)
const resolve=(tone:Tone,u:number,v:number,p:T.Vector3)=>typeof tone==='function'?tone(u,v,p):tone
export function at(parent:T.Object3D,position:Point=[0,0,0],angle=0){
  const group=new T.Group()
  parent.add(group)
  group.position.copy(vec(position))
  group.rotation.y=angle
  return group
}

export type Finish = 'paint'|'wood'|'stone'|'skin'|'face'|'limb'|'chalk'|'leaves'|'sun'|'earth'|'tuft'|'blade'|'ink'
export function material(finish:Finish='paint'){
  const opt={vertexColors:true,side:T.DoubleSide}
  const m=(finish==='sun'||finish==='ink')?new T.MeshBasicMaterial(opt):new T.MeshLambertMaterial(opt)
  m.name=finish
  return m
}

/** Parametric surfaces, ribbons and lofts drawn into an indexed batch with a single material. */
export class Draw {
  pos:number[]=[]
  uv:number[]=[]
  colors:number[]=[]
  indices:number[]=[]
  get count(){return this.pos.length/3}
  add(p:T.Vector3,c:Hue,u=0,v=0) {
    const i=this.count
    const rgb=c instanceof T.Color?c:col(c)
    this.pos.push(p.x,p.y,p.z)
    this.colors.push(rgb.r,rgb.g,rgb.b)
    this.uv.push(u,v)
    return i
  }
  quad(a:number,b:number,c:number,d:number){
    this.indices.push(a,b,d,b,c,d)
  }
  sheet(n:number,m:number,fn:(u:number,v:number)=>Point,c:Tone,tex?:(u:number,v:number)=>[number,number],flip=false){
    const i0=this.count
    for(let j=0;j<=m;j++) for(let i=0;i<=n;i++){
      const u=i/n,v=j/m,p=vec(fn(u,v))
      const uv=tex?.(u,v)
      const d=this.add(p,resolve(c,u,v,p),uv?.[0]??u,uv?.[1]??v)
      if(i*j){
        const a=d-n-2
        if(flip)this.quad(a,d-1,d,a+1)
        else this.quad(a,a+1,d,d-1)
      }
    }
    return i0
  }
  egg(cp:Point,r:Point,c:Tone,n=16,m=10,q?:T.Quaternion,warp?:(p:T.Vector3,u:number,v:number)=>void){
    const center=vec(cp),scale=vec(r)
    this.sheet(n,m,(u,v)=>{
      const a=u*TAU,b=Math.PI*(v-.5),w=Math.cos(b)
      const p=V(Math.sin(a)*w,Math.sin(b),Math.cos(a)*w).multiply(scale)
      warp?.(p,u,v)
      if(q)p.applyQuaternion(q)
      return p.add(center)
    },c)
  }
/** Parallel-transported cross-section. U follows the ring, V the spine. */
  stroke(points:Point[],r:number|number[]|((t:number)=>number),c:Tone,sides=8,steps=0,stretch=1,caps=true){
    const curve=new T.CatmullRomCurve3(points.map(vec))
    const h=steps||Math.max(2,points.length*3-3)
    const first=this.count, length=curve.getLength(), up=V(0,1,0)
    const radii=typeof r==='number'?()=>r:typeof r==='function'?r:(t:number)=>sample(r,t)
    let t0=curve.getTangent(0)
    const n=V().crossVectors(t0,Math.abs(t0.y)<.96?up:V(0,0,1)).normalize()
    const q=new T.Quaternion()
    for(let j=0;j<=h;j++){
      const v=j/h,center=curve.getPoint(v),t=curve.getTangent(v)
      n.applyQuaternion(q.setFromUnitVectors(t0,t)).normalize()
      t0=t
      const b=V().crossVectors(t,n).normalize(),radius=radii(v)
      for(let i=0;i<=sides;i++){
        const u=i/sides,a=u*TAU,p=center.clone().addScaledVector(n,Math.cos(a)*radius).addScaledVector(b,Math.sin(a)*radius*stretch)
        const d=this.add(p,resolve(c,u,v,p),v*length*.31,u)
        if(i*j)this.quad(d-sides-2,d-sides-1,d,d-1)
      }
    }
if(caps)for(const end of [0,1]){
      const id=first+end*h*(sides+1),center=curve.getPoint(end)
      const ct=this.add(center,resolve(c,.5,end,center),.5,.5)
      for(let i=id;i<id+sides;i++){
        if(end)this.indices.push(ct,i,i+1)
        else this.indices.push(ct,i+1,i)
      }
    }
  }
  ring(center:Point,normal:Point,r:number,rim:number,c:Tone,segments=36,sides=8){
    const p=vec(center),q=new T.Quaternion().setFromUnitVectors(V(0,0,1),vec(normal).normalize())
    this.sheet(segments,sides,(u,v)=>{
      const a=TAU*u,b=TAU*v
      return V(Math.cos(a)*(r+rim*Math.cos(b)),Math.sin(a)*(r+rim*Math.cos(b)),rim*Math.sin(b)).applyQuaternion(q).add(p)
    },c,(u,v)=>[u*TAU*r*.42,v])
  }
  /** Chamfered timber running from start to end, with grain following its length. */
  beam(start:Point,end:Point,width:number,depth:number,c:Tone,normal:Point=[0,1,0],bevel=.12,warp=0){
    const a=vec(start),b=vec(end),t=b.clone().sub(a).normalize()
    let y=vec(normal)
    if(Math.abs(t.dot(y))>.995)y=V(0,0,1)
    const x=V().crossVectors(y,t).normalize()
    y=V().crossVectors(t,x)
    const w=width*.5,h=depth*.5,f=Math.min(w,h)*bevel
    const edge=[[w,h-f],[w-f,h],[f-w,h],[-w,h-f],[-w,f-h],[f-w,-h],[w-f,-h],[w,f-h]]
const curve=(i:number,v:number)=>a.clone().lerp(b,v).addScaledVector(x,edge[i%8][0]).addScaledVector(y,edge[i%8][1]+warp*Math.sin(v*Math.PI))
    const length=a.distanceTo(b),o=(a.x*4.31+a.y*.31+a.z*.53)%1
    for(let i=0;i<8;i++){
      const detail=warp?5:1
      const g=Math.hypot(edge[i][0]-edge[(i+1)%8][0],edge[i][1]-edge[(i+1)%8][1])
      this.sheet(1,detail,(u,v)=>curve(i+u,v),(u,v,p)=>tint(resolve(c,u,v,p),i%2?1:1.12),(u,v)=>[o+v*length*.32,i*.31+o+u*g*.64])
    }
    for(const j of [0,1]){
      const p=j?b:a,k=this.add(p,tint(resolve(c,.5,j,p),.76),.5,.5)
      for(let i=0;i<=8;i++){
        const d=this.add(curve(i,j),tint(resolve(c,.5,j,p),.92),.5+.32*edge[i%8][0],.5+.32*edge[i%8][1])
        if(i) this.indices.push(k,j?d-1:d,j?d:d-1)
      }
    }
  }
  geometry(){
    const geo=new T.BufferGeometry()
    geo.setAttribute('position',new T.Float32BufferAttribute(this.pos,3))
    geo.setAttribute('color',new T.Float32BufferAttribute(this.colors,3))
    geo.setAttribute('uv',new T.Float32BufferAttribute(this.uv,2))
    geo.setIndex(this.indices)
    fitNormals(geo)
    return geo
  }
  build(parent:T.Object3D,m:Finish|T.Material='paint',cast=true,receive=true){
    const mesh=new T.Mesh(this.geometry(),typeof m==='string'?material(m):m)
    mesh.castShadow=cast
    mesh.receiveShadow=receive
    parent.add(mesh)
    return mesh
  }
}
// A folded leaf, twisted from the stem to the tip. The fold catches a narrow
// slash of light which persists when the leaf turns parallel to the sun.
export function lance(draw:Draw,base:Point,tip:Point,half:number,bow:Point,normal:Point,from:Hue,to:Hue,steps=6){
  const a=vec(base),b=vec(tip),d=b.clone().sub(a).normalize()
  const n=vec(normal),s=V().crossVectors(d,n).normalize()
  const curve=vec(bow)
  const c0=col(from),c1=col(to)
  draw.sheet(4,steps,(u,v)=>{
    const blade=Math.pow(Math.max(0,Math.sin(Math.PI*Math.pow(v,.81))),.715)
    return a.clone().lerp(b,v).addScaledVector(curve,4*v*(1-v))
      .addScaledVector(s,half*(2*u-1)*blade)
      .addScaledVector(n,half*blade*(.35-.59*Math.abs(u-.5)+(u-.5)*.58*v))
  },(u,v)=>c0.clone().lerp(c1,v).multiplyScalar(u===.5?1.13:u<.5?.91:1))
}
