import * as T from 'three'
import {clamp,smooth} from './math.ts'

// Only the fine cloth and skin corrections respond to this weight. The
// actor, index selection, bones and animation clock remain independent.
// In a shorter buffer fade between ~127 and ~80 px per metre, preserving
// the near field even on a small display. Keep full range when zoomed.
export function foldDetail(distance:number,scale:number,projection:number,height=1152){
  const lens=Math.max(1,projection/2.2)
  const reach=clamp(height/1152+(lens-1),.7,1)
  return smooth(16,10,distance/(lens*scale*reach))
}

type Index=Uint16Array|Uint32Array
type Job={id:number,points:Float32Array,indices:Index}
type Result={id:number,levels:Index[]}
type Optimizer={
  supported:boolean,ready:Promise<void>
  simplify:(index:Index,vertices:Float32Array,stride:number,target:number,error:number,flags:string[])=>[Index,number]
}

// This function runs inside a local worker alongside the copy of
// meshoptimizer included in Three. Keep its dependencies explicit.
function reduce(opt:Optimizer,port:{
  onmessage:(e:MessageEvent<Job>)=>void
  postMessage:(data:Result,move:Transferable[])=>void
}){
  port.onmessage=async({data:{id,points,indices}})=>{
    const levels:Index[]=[]
    try{
      if(opt.supported){
        await opt.ready
        // Index-only collapses keep the original painted vertices,
        // their skin weights and every facial and wind morph together.
        let prev=indices
        for(const [fraction,error] of [[.19,.00072],[.064,.00173],[.024,.0038]]){
          const count=3*Math.floor(indices.length/3*fraction)
          const flags=levels.length?['ErrorAbsolute','Prune']:['ErrorAbsolute']
          const [next]=opt.simplify(prev,points,3,Math.min(prev.length,count),error,flags)
          if(next.length<3)break
          levels.push(next)
          prev=next
        }
      }
    }catch{levels.length=0}
    port.postMessage({id,levels},levels.map(level=>level.buffer))
  }
}

// All residents share one short-lived worker. A restrictive renderer or
// unsupported WebAssembly simply keeps the full-resolution draw list.
let next=0
let pending:Promise<Worker|undefined>|undefined
const waiting=new Map<number,(levels:Index[])=>void>()
async function worker(){
  try{
    // @ts-expect-error esbuild bundles the local JS module as text for the worker.
    const source=(await import('three/examples/jsm/libs/meshopt_simplifier.module.js',{with:{type:'text'}})).default
    // A classic worker also works in the game's offline file:// build.
    const lib=source.replace(/export\s*\{\s*MeshoptSimplifier\s*\}\s*;?\s*$/,'')
    const code=new Blob([lib,'\n(',reduce.toString(),')(MeshoptSimplifier,self)'],{type:'text/javascript'})
    const url=URL.createObjectURL(code)
    try{
      const w=new Worker(url,{name:'JIMA · wardrobe detail'})
      const close=()=>{w.terminate();pending=undefined}
      w.onerror=w.onmessageerror=()=>{
        close()
        for(const done of waiting.values())done([])
        waiting.clear()
      }
      w.onmessage=({data:{id,levels}}:MessageEvent<Result>)=>{
        const done=waiting.get(id)
        waiting.delete(id)
        done?.(levels)
        if(!waiting.size)close()
      }
      return w
    }finally{URL.revokeObjectURL(url)}
  }catch{return}
}
async function bake(points:Float32Array,indices:Index):Promise<Index[]>{
  if(typeof Worker==='undefined'||typeof WebAssembly==='undefined')return []
  const w=await(pending??=worker())
  if(!w)return []
  return new Promise(resolve=>{
    const id=++next
    waiting.set(id,resolve)
    // The worker gets a structured clone. Never transfer the game's
    // live buffers, which are required by the next animation frame.
    try{w.postMessage({id,points,indices} satisfies Job)}
    catch{
      waiting.delete(id)
      resolve([])
      if(!waiting.size){w.terminate();pending=undefined}
    }
  })
}

// One decision for the complete actor per camera pass. Reflections and
// zoomed views have their own resolution, projection and hysteresis.
function selector(body:T.Object3D){
  const last=new WeakMap<T.Camera,number>()
  let frame=-1,tier=0,view:T.Camera|undefined
  return (gl:T.WebGLRenderer,camera:T.Camera)=>{
    if(view===camera&&frame===gl.info.render.frame)return tier
    view=camera
    frame=gl.info.render.frame
    const m=body.matrixWorld.elements,v=camera.matrixWorldInverse.elements
    const ortho=camera.projectionMatrix.elements[15]===1
    const depth=ortho?1:-(v[2]*m[12]+v[6]*(m[13]+.9*m[5])+v[10]*m[14]+v[14])
    const height=gl.getRenderTarget()?.height??gl.domElement.height
    const pixels=height*.5*Math.abs(camera.projectionMatrix.elements[5]*m[5])/Math.max(.01,depth)
    // Protect the entire 3.48 m interaction range. Beyond it, use
    // projected pixels per metre, including the camera's zoom.
    const old=last.get(camera)??0
    tier=(!ortho&&depth<(old===0?3.88:3.58))||pixels>(old===0?270:310)?0:
      pixels>(old<=1?105:126)?1:pixels>(old<=2?39:47)?2:3
    last.set(camera,tier)
    return tier
  }
}

/** Install after the final portrait attachment on an island resident.
 * No render-loop calls. Original drawing resumes on a partial draw,
 * a changed pattern or a renderer without workers. */
export function residentLOD(body:T.Object3D,fieldOutfit?:T.Mesh){
  const choose=selector(body),jobs:Promise<void>[]=[],undo:(()=>void)[]=[]
  let closed=false
  body.traverse(mesh=>{
    if(!(mesh instanceof T.Mesh)||mesh instanceof T.InstancedMesh||Array.isArray(mesh.material))return
    const g:T.BufferGeometry=mesh.geometry,p=g.attributes.position,index=g.index
    const base=T.Object3D.prototype
    const available=()=>mesh.onBeforeRender===base.onBeforeRender&&mesh.onAfterRender===base.onAfterRender&&
      mesh.onBeforeShadow===base.onBeforeShadow&&mesh.onAfterShadow===base.onAfterShadow
    if(!index||index.count<4500||index.count%3||g.groups.length||
      !(p instanceof T.BufferAttribute)||p.itemSize!==3||!(p.array instanceof Float32Array)||
      !(index.array instanceof Uint16Array||index.array instanceof Uint32Array)||!available())return
    const iv=index.version,pv=p.version
    // The field costume is immutable in topology. Its elbow and knee
    // corrections upload fresh positions every frame, so position.version
    // is a pose counter on this mesh. Capture the bind geometry before the
    // worker starts and retain the stricter version guard for other meshes.
    const animated=mesh===fieldOutfit
    const same=()=>mesh.geometry===g&&g.index===index&&g.attributes.position===p&&iv===index.version&&(animated||pv===p.version)
    jobs.push(bake(animated?p.array.slice():p.array,index.array).then(levels=>{
      if(closed||!levels.length||!same()||!available())return
      const tiers=levels.map(a=>new T.BufferAttribute(a,1))
      const casts=mesh.castShadow
      // The head already casts the exterior. The eyes, lashes and
      // mouth are smaller than the penumbra and need no extra draws.
      const inside=mesh.name==='Cornea.L'||mesh.name==='Cornea.R'||mesh.name==='Palate'||
        mesh.name.endsWith(' · brows and lashes')
      if(inside)mesh.castShadow=false
      let switched=false
      // Three binds the element buffer inside renderBufferDirect, after
      // these hooks. Restore before raycasts or the next camera pass.
      const use=(tier:number)=>{
        if(tier&&same()&&g.drawRange.start===0&&g.drawRange.count>=index.count){
          g.index=tiers[Math.min(tier,tiers.length)-1]
          switched=true
        }
      }
      function reset(){
        if(switched){g.index=index;switched=false}
      }
      const paint=mesh.onBeforeRender=(gl,_scene,camera)=>use(choose(gl,camera))
      // At 4096 texels across 54 m, even the last level is accurate
      // to less than a shadow texel. Keep the same skeleton and time.
      const cast=mesh.onBeforeShadow=()=>use(3)
      mesh.onAfterRender=mesh.onAfterShadow=reset
      undo.push(()=>{
        reset()
        if(inside)mesh.castShadow=casts
        if(mesh.onBeforeRender===paint)mesh.onBeforeRender=base.onBeforeRender
        if(mesh.onBeforeShadow===cast)mesh.onBeforeShadow=base.onBeforeShadow
        if(mesh.onAfterRender===reset)mesh.onAfterRender=base.onAfterRender
        if(mesh.onAfterShadow===reset)mesh.onAfterShadow=base.onAfterShadow
      })
    }))
  })
  return {ready:Promise.all(jobs).then(()=>{}),dispose(){
    closed=true
    for(const restore of undo)restore()
    undo.length=0
  }}
}
