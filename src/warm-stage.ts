import * as T from 'three'
import {shadowFor,sourceMaterial,warmDistance} from './visibility.ts'

type Batch={root:T.Object3D,meshes:T.Mesh[],at:number,finish?:()=>void}
const uploadBudgetMs=1.4
type Cast=readonly {body:T.Object3D}[]

// compileAsync links programs, but the driver still sees the vertex buffers,
// expression atlas and textures for the first time when the actor appears.
// Send those a few at a time through an isolated, single-triangle draw. The real
// meshes keep their transforms, camera-dependent LOD and render callbacks.
export function warmStage(gl:T.WebGLRenderer,scene:T.Scene,camera:T.Camera,frame:T.WebGLRenderTarget){
  const queue:Batch[]=[]
  const scratch=new T.Scene()
  scratch.matrixWorldAutoUpdate=false
  const target=new T.WebGLRenderTarget(1,1,{samples:frame.samples,type:frame.texture.type})
  target.texture.colorSpace=frame.texture.colorSpace
  const plain=new T.Mesh(),skin=new T.SkinnedMesh()
  plain.frustumCulled=skin.frustumCulled=false
  const empty=plain.geometry,blank=plain.material,unbound=skin.skeleton

  function upload(mesh:T.Mesh){
    const geometry=mesh.geometry
    const {start,count}=geometry.drawRange
    const proxy=mesh instanceof T.SkinnedMesh?skin:plain
    if(mesh instanceof T.SkinnedMesh){
      skin.skeleton=mesh.skeleton
      skin.bindMatrix.copy(mesh.bindMatrix)
      skin.bindMatrixInverse.copy(mesh.bindMatrixInverse)
    }
    proxy.geometry=geometry
    proxy.material=Array.isArray(mesh.material)?mesh.material.map(sourceMaterial):sourceMaterial(mesh.material)
    proxy.morphTargetInfluences=mesh.morphTargetInfluences
    // Keep the lens lights in their own scene. Shadow maps are read only.
    scratch.fog=scene.fog
    scratch.environment=scene.environment
    for(const o of scene.children)if(o instanceof T.Light)scratch.children.push(o)
    scratch.children.push(proxy)
    const prior=gl.getRenderTarget(),auto=gl.shadowMap.autoUpdate,redraw=gl.shadowMap.needsUpdate
    try{
      gl.shadowMap.autoUpdate=gl.shadowMap.needsUpdate=false
      // An empty draw still lets some drivers delay pipeline setup until
      // the first visible frame. Submit one triangle to the 1px target.
      geometry.setDrawRange(0,3)
      gl.setRenderTarget(target)
      gl.render(scratch,camera)
    }finally{
      gl.setRenderTarget(prior)
      gl.shadowMap.autoUpdate=auto
      gl.shadowMap.needsUpdate=redraw
      geometry.setDrawRange(start,count)
      scratch.children.length=0
      proxy.geometry=empty
      proxy.material=blank
      proxy.morphTargetInfluences=undefined
      skin.skeleton=unbound
    }
  }
  function collect(root:T.Object3D,largeOnly=false,seen=new Set<T.BufferGeometry>()){
    const meshes:T.Mesh[]=[]
    root.traverse(m=>{
      if(!(m instanceof T.Mesh)||m instanceof T.InstancedMesh||seen.has(m.geometry))return
      if(!m.geometry.attributes.position)return
      if(largeOnly&&(m instanceof T.SkinnedMesh||m.geometry.attributes.position.count<16000))return
      seen.add(m.geometry)
      meshes.push(m)
    })
    return {root,meshes,at:0}
  }
  function prime(root:T.Object3D,cast:Cast){
    // Link-time reflection is cheap in a single pass, but the same queries
    // interleaved with live draws repeatedly stall the graphics queue.
    for(const p of gl.info.programs??[])if(p.program)p.getUniforms()
    const seen=new Set<T.BufferGeometry>()
    for(const name of ['Tide turtle','Latchback','Orchard courier','The rain nursery']){
      const group=root.getObjectByName(name)
      if(group)queue.push(collect(group,false,seen))
    }
    for(const role of cast){
      const batch=collect(role.body,false,seen)
      // Packing the original cast's full-precision facial keys is one
      // indivisible operation per face. Do that behind the loading cover.
      batch.meshes=batch.meshes.filter(m=>{
        const g=m.geometry
        if(g.attributes.position.count<16000||!g.morphAttributes.position?.length)return true
        upload(m)
        return false
      })
      queue.push(batch)
    }
    const haven=root.getObjectByName('Haven')
    if(haven)queue.push(collect(haven,true,seen))
  }
  // The compiler reads material lists synchronously. Show it both the
  // surface and shadow pass without changing a single live draw.
  function shades(groups:T.Object3D[],subject:T.Object3D){
    const prior=gl.getRenderTarget()
    const restore=new Map<T.Mesh,T.Material|T.Material[]>()
    gl.setRenderTarget(frame)
    try{
      // The face already supplies its matching expression/depth pair. Also
      // prepare shadows for the skinned coat, hair, hands and accessories.
      for(const group of groups)group.traverse(m=>{
        if(!(m instanceof T.Mesh)||!m.castShadow||m.customDepthMaterial||restore.has(m))return
        const colours:T.Material[]=Array.isArray(m.material)?m.material:[m.material]
        restore.set(m,m.material)
        m.material=[...colours,...colours.map(shadowFor)]
      })
      return gl.compileAsync(subject,camera,scene)
    }finally{
      for(const [m,material] of restore)m.material=material
      gl.setRenderTarget(prior)
    }
  }
  function compile(root:T.Object3D,cast:Cast){
    const groups=cast.map(role=>role.body)
    const turtle=root.getObjectByName('Tide turtle')
    if(turtle)groups.push(turtle)
    return warmDistance(root,()=>shades(groups,scene))
  }
  function actor(group:T.Object3D){
    const first=gl.info.programs?.length??0
    const compiled=shades([group],group)
    const additions=gl.info.programs?.slice(first)??[]
    return compiled.then(async()=>{
      if(!group.parent||!additions.length)return
      // Three waits on the last program for a material. Ears and skinned
      // face share ink, but we need both programs ready before first use.
      const context=gl.getContext()
      const status=context.getExtension('KHR_parallel_shader_compile')?.COMPLETION_STATUS_KHR
      if(status!==undefined){
        while(additions.some(p=>p.program&&!context.getProgramParameter(p.program as WebGLProgram,status))){
          if(context.isContextLost())return
          await new Promise<number>(resolve=>requestAnimationFrame(resolve))
          if(!group.parent||context.isContextLost())return
        }
        // Some drivers still block on first-use reflection after linking.
        // If one lookup consumed our upload budget, let a frame through
        // before asking for another. Keep the actor hidden until ready.
        let start=performance.now()
        for(const p of additions){
          if(!p.program)continue
          if(performance.now()-start>=uploadBudgetMs){
            await new Promise<number>(resolve=>requestAnimationFrame(resolve))
            if(!group.parent||context.isContextLost())return
            start=performance.now()
          }
          if(p.program)p.getUniforms()
        }
      }
    }).then(()=>new Promise<void>(finish=>{
      if(!group.parent){finish();return}
      queue.unshift({...collect(group),finish})
    }))
  }
  function tick(){
    if(!queue.length)return
    const start=performance.now()
    let budget=30000
    do{
      const batch=queue[0]
      if(!batch.root.parent||batch.at===batch.meshes.length){
        queue.shift()
        // Give the first visible frame a chance to land before uploading
        // the next visitor's costume and atlas.
        if(batch.finish){batch.finish();return}
        continue
      }
      const mesh=batch.meshes[batch.at++]
      if(!mesh.parent)continue
      upload(mesh)
      budget-=mesh.geometry.attributes.position.count
    }while(queue.length&&budget>0&&performance.now()-start<uploadBudgetMs)
  }
  return {compile,prime,actor,tick}
}
