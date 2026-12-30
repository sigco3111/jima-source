import * as T from 'three'
import {sourceMaterial} from './visibility.ts'

// Keep one draw per landscape batch. Skip only consecutive triangles at
// either end of the index buffer, preserving winding, order and every seam.
// These are rigid meshes. Leaves and tufts have a bounded bend in paint.ts.
const surfaces=new Map([
  ['Cape and shallows','earth'],['Shell grit','earth'],['Shore outcrops','stone'],
  ['Halophytes','leaves'],['Leaf rosettes','leaves'],
  ['Painted upper shade','tuft'],['Windward heartwood','bark']
])
// Only the fixed street batches built by luma.ts, never doors or room props.
const street=/^(?:Luma \d+ \/ -?\d+|Inlaid streets|Rain crown|Dawn arch|Haven gate) · (?:skyline|facing)$/
const block=12

export function clipLandscape(root:T.Object3D){
  const view=new T.Frustum(),matrix=new T.Matrix4()
  const projection=new T.Matrix4(),eye=new T.Matrix4()
  let current:T.Camera|undefined
  function look(camera:T.Camera){
    // The waterline gives the reflection its own oblique near plane.
    if(current!==camera||!projection.equals(camera.projectionMatrix)||!eye.equals(camera.matrixWorldInverse)){
      current=camera
      projection.copy(camera.projectionMatrix)
      eye.copy(camera.matrixWorldInverse)
      matrix.multiplyMatrices(projection,eye)
      view.setFromProjectionMatrix(matrix,camera.coordinateSystem,camera.reversedDepth)
    }
  }
  root.traverse(mesh=>{
    if(!(mesh instanceof T.Mesh)||mesh instanceof T.SkinnedMesh||mesh instanceof T.InstancedMesh||
       !mesh.frustumCulled||mesh.onBeforeRender!==T.Object3D.prototype.onBeforeRender||
       mesh.onAfterRender!==T.Object3D.prototype.onAfterRender||
       mesh.intersectsFrustum!==T.Mesh.prototype.intersectsFrustum)return
    const g:T.BufferGeometry=mesh.geometry,m=mesh.material
    const city=m.name==='paint'&&street.test(mesh.name)
    if(!m.isMeshLambertMaterial||!m.name||(!city&&surfaces.get(mesh.name)!==m.name)||
       g.groups.length||g.drawRange.start!==0||g.drawRange.count!==Infinity||
       g instanceof T.InstancedBufferGeometry||g.morphAttributes.position)return
    const idx=g.index,p=g.attributes.position,uv=g.attributes.uv
    const bends=m.name==='leaves'||m.name==='tuft'
    // A half-row on a normal-sized cape tile keeps the end strips tight.
    const stride=3*(mesh.name==='Cape and shallows'?104:192)
    if(!idx||idx.count<stride*4||!(p instanceof T.BufferAttribute)||
      !(uv instanceof T.BufferAttribute)||p.itemSize!==3||uv.itemSize!==2||
      !(p.array instanceof Float32Array)||!(uv.array instanceof Float32Array))return
    const pv=p.version,iv=idx.version,uvv=uv.version
    const bounds:T.Box3[]=[],groups:T.Box3[]=[],whole=new T.Box3()
    const pos=p.array,tex=uv.array,indices=idx.array
    mesh.updateWorldMatrix(true,false)
    const fixed=mesh.matrixWorld.clone()
    // The cape shares its vertex attributes between meshes, so each box
    // must follow the local indices. All work here happens once at load.
    for(let i=0;i<idx.count;i+=stride){
      let x0=Infinity,y0=Infinity,z0=Infinity,x1=-Infinity,y1=-Infinity,z1=-Infinity,wind=0
      for(let j=i,stop=Math.min(i+stride,idx.count);j<stop;j++){
        const k=indices[j],x=pos[3*k],y=pos[3*k+1],z=pos[3*k+2]
        x0=Math.min(x0,x);y0=Math.min(y0,y);z0=Math.min(z0,z)
        x1=Math.max(x1,x);y1=Math.max(y1,y);z1=Math.max(z1,z)
        if(bends)wind=Math.max(wind,Math.abs(tex[2*k+1]))
      }
      // gust <= 1, breeze <= .79. The largest component is .088*.79.
      const box=new T.Box3(new T.Vector3(x0,y0,z0),new T.Vector3(x1,y1,z1))
      box.expandByScalar(.005+.081*wind).applyMatrix4(fixed)
      if(bounds.length%block===0)groups.push(new T.Box3())
      groups[groups.length-1].union(box)
      bounds.push(box)
      whole.union(box)
    }
    const staticDepth=()=>!mesh.customDepthMaterial&&!mesh.customDistanceMaterial&&!m.displacementMap
    const shadow=mesh.castShadow&&(city||m.name==='bark'||m.name==='stone')&&staticDepth()&&
      mesh.onBeforeShadow===T.Object3D.prototype.onBeforeShadow&&mesh.onAfterShadow===T.Object3D.prototype.onAfterShadow
    const valid=()=>{
      // A terrain fade replaces only the fragment mask. Its own registered
      // source still has the same positions, wind envelope and index order.
      const unchanged=mesh.material===m||(mesh.name==='Cape and shallows'&&sourceMaterial(mesh.material)===m)
      return mesh.geometry===g&&unchanged&&g.index===idx&&g.attributes.position===p&&
        p.version===pv&&idx.version===iv&&(!bends||g.attributes.uv===uv&&uv.version===uvv)&&
        g.drawRange.start===0&&g.drawRange.count===Infinity&&fixed.equals(mesh.matrixWorld)&&staticDepth()
    }
    // Narrow the stock sphere test only for batches with known bounds.
    if(!mesh.castShadow||shadow){
      mesh.intersectsFrustum=function(f){
        return f.intersectsObject(this)&&(!valid()||f.intersectsBox(whole))
      }
    }
    let trimmed=false
    const trim=(camera:T.Camera)=>{
      if(!valid()||camera instanceof T.ArrayCamera)return
      look(camera)
      let first=0,last=groups.length
      while(first<last&&!view.intersectsBox(groups[first]))first++
      while(first<last&&!view.intersectsBox(groups[last-1]))last--
      let lo=first*block,hi=Math.min(bounds.length,last*block)
      while(lo<hi&&!view.intersectsBox(bounds[lo]))lo++
      while(lo<hi&&!view.intersectsBox(bounds[hi-1]))hi--
      if(lo===0&&hi===bounds.length)return
      const start=Math.min(lo*stride,idx.count)
      g.setDrawRange(start,Math.min(hi*stride,idx.count)-start)
      trimmed=true
    }
    function reset(){
      if(trimmed){g.setDrawRange(0,Infinity);trimmed=false}
    }
    mesh.onBeforeRender=(_gl,_scene,camera)=>trim(camera)
    mesh.onAfterRender=reset
    if(shadow){
      // A roof behind the eye can still shade the street. Use the light's
      // own projection and restore the full index span before the next pass.
      mesh.onBeforeShadow=(_gl,_scene,_eye,light)=>trim(light)
      mesh.onAfterShadow=reset
    }
  })
}
