import * as T from 'three'
import {Draw,at,V,col} from './shape.ts'

/** Print on a plane in the world. The sheet is sized in local units. */
export function print(parent:T.Object3D,w:number,h:number,ink:(c:CanvasRenderingContext2D)=>void,depth=1,scale=3){
  const sheet=document.createElement('canvas')
  sheet.width=Math.ceil(w*scale)
  sheet.height=Math.ceil(h*scale)
  const ctx=sheet.getContext('2d')!
  ctx.scale(scale,scale)
  ctx.translate(w*.5,h*.5)
  ctx.textAlign='center'
  ctx.textBaseline='middle'
  ink(ctx)
  const map=new T.CanvasTexture(sheet)
  map.colorSpace=T.SRGBColorSpace
  map.anisotropy=4
  const m=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map,transparent:true,depthWrite:false}))
  m.position.z=depth
  parent.add(m)
  return m
}
export function caption(p:T.Object3D,label:string,size:number,w=310,ink='#fff6d8',weight='bold'){
  return print(p,w,Math.ceil(size*1.68),c=>{
    c.font=weight+' '+size+'px Georgia, "Times New Roman", serif'
    c.letterSpacing=size*.036+'px'
    c.fillStyle=ink
    c.shadowColor='#152c30'
    c.shadowBlur=4
    c.shadowOffsetY=3
    c.fillText(label,0,.041*size,w-4)
  },3)
}
export function discard(root:T.Object3D){
  root.traverse(mesh=>{
    if(!(mesh instanceof T.Mesh))return
    mesh.geometry.dispose()
    const materials=Array.isArray(mesh.material)?mesh.material:[mesh.material]
    for(const material of materials){
      if(material instanceof T.MeshBasicMaterial)material.map?.dispose()
      material.dispose()
    }
  })
  root.clear()
}
export function plate(parent:T.Object3D,w:number,h:number){
  const mount=at(parent)
  const a=new Draw(),b=new Draw()
  const profile=(p:number,q:number)=>{
    const k=Math.abs(p*2-1)
    const fold=1-Math.pow(k,23)
    const flare=.945+.055*Math.cos(k*4.83)
    return V((p-.5)*w,(q-.5)*h*flare*fold+1.8*(k*k-.4),0)
  }
  for(const [y,z,border,color] of [[-2,-9,1.1,0x162e34],[0,-6,1.045,0xf3ba60],[0,-4,.965,0x694335],[0,-3,.905,0xf8d08b]]){
    a.sheet(56,2,(p,q)=>{
      const pt=profile(p,q)
      return pt.set(pt.x*(1+.44*(border-1)),pt.y*border+y,z)
    },color)
  }
  a.build(mount,'ink',false,false)
  b.sheet(56,10,(p,q)=>{
    const pt=profile(p,q)
    return pt.set(pt.x*.927,pt.y*.866,-2.8+2*Math.sin(q*Math.PI)*Math.sin(p*Math.PI))
  },(p,q)=>col(0x103138).lerp(col(0x28706d),.13+.63*q+.23*Math.sin(p*Math.PI)))
  const enamel=b.build(mount,new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide}),false,false)
  const dots=new Draw()
  for(const s of [-1,1]){
    const x=s*(w*.5-27)
    dots.sheet(1,2,(u,v)=>[x+(u-.5)*(1-Math.abs(v-.5)*2)*8,(v-.5)*13,1],0xffdb92)
    dots.egg([x-s*9,0,1],[1.44,1.44,1],0xcba265,7,4)
  }
  dots.build(mount,'ink',false,false)
  const spark=at(mount)
  const gold=new Draw()
  for(const s of [-1,1]){
    const x=s*(w*.5+21)
    gold.sheet(4,2,(u,v)=>[x+16*(u-.5),(1-Math.abs(u-.5)*2)*(v-.5)*24,1],0xffe6a3)
    gold.egg([x,0,2],[4.42,4.42,2.6],0xfff9d4,14,7)
    gold.egg([x+s*15,0,1],[2.8,2.8,2],0xffe7aa,10,5)
  }
  gold.build(spark,'ink',false,false)
  return {mount,spark,enamel}
}
export function faceCamera(root:T.Group,lens:T.PerspectiveCamera,distance:number,height=900){
  root.position.set(0,0,-distance).applyQuaternion(lens.quaternion).add(lens.position)
  root.quaternion.copy(lens.quaternion)
  root.scale.setScalar(2*distance*Math.tan(lens.fov*Math.PI/360)/height)
}
