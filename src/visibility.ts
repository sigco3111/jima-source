import * as T from 'three'

// Glaze can run in several loading passes, even in the middle of a transition.
// Keep painting the actual source so both representations see the new finish.
const sources=new WeakMap<T.Material,T.Material>()
const registered=new WeakMap<T.Object3D,(queue:boolean)=>void>()
export const sourceMaterial=(m:T.Material)=>sources.get(m)??m

// Three's compileAsync enumerates materials synchronously, then waits on
// the driver. Queue both passes in the original lighting/geometry context
// while loading and restore the draw materials before the next frame.
export function warmDistance<R>(root:T.Object3D,compile:()=>R):R{
  const pending:Array<(queue:boolean)=>void>=[]
  try{
    root.traverse(obj=>{
      const stage=registered.get(obj)
      if(stage){pending.push(stage);stage(true)}
    })
    return compile()
  }finally{
    for(const stage of pending)stage(false)
  }
}

// Randomize the phase of each 2x2 pixel block to avoid diagonal bands. Four
// quarter-spaced ranks ensure that half coverage is exactly two pixels per
// block. Near and far evaluate the *same* comparison, including ties.
// Test after shading to keep implicit texture gradients intact at the cut.
const mask=`
uniform vec2 jimaCoverage;
void main(){
  jimaSurface();
  vec2 p=floor(gl_FragCoord.xy)*.5;
  float q=fract(dot(floor(p),vec2(.06711056,.00583715)));
  float n=fract(q*(q+1.)*53.+dot(fract(p),vec2(1.,1.5)));
  if((n < jimaCoverage.x) != (jimaCoverage.y > .5)) discard;
}`

function masked(source:T.Material,coverage:T.IUniform<T.Vector2>){
  // One renderer identity per fade and source. A shared material with a
  // per-draw callback would leave Three's previous uniforms bound. Inherit the
  // live colours, maps, animated opacity, flags and hooks without copying
  // textures or ShaderMaterial uniforms into a frozen snapshot.
  const identity=new T.Material()
  // Three increments the local version while drawing both sides of glass.
  // Keep listening to source changes after a local increment.
  let revision=0
  const variant:T.Material=Object.create(source,{
    id:{value:identity.id},uuid:{value:identity.uuid},_listeners:{value:{}},
    version:{get:()=>source.version+revision,set:(v:number)=>{revision=v-source.version}},
    opacity:{get:()=>source.opacity,set:(v:number)=>{source.opacity=v}}
  })
  variant.customProgramCacheKey=()=>source.customProgramCacheKey()+'|jima-coverage-1'
  variant.onBeforeCompile=(shader,renderer)=>{
    source.onBeforeCompile(shader,renderer)
    shader.uniforms={...shader.uniforms,jimaCoverage:coverage}
    shader.fragmentShader=shader.fragmentShader.replace(/\bvoid\s+main\s*\(\s*(?:void\s*)?\)\s*\{/,'void jimaSurface(){')+mask
  }
  sources.set(variant,source)
  const release=()=>variant.dispose()
  source.addEventListener('dispose',release)
  variant.addEventListener('dispose',()=>source.removeEventListener('dispose',release))
  return variant
}

// Match the PCF shadow pass used by Lens. Without these flags the first
// affected caster still compiles another material on the approach.
const depthSources=new WeakMap<T.Material,T.MeshDepthMaterial>()
export function shadowFor(m:T.Material&{map?:T.Texture|null,alphaMap?:T.Texture|null}){
  const existing=depthSources.get(m)
  if(existing)return existing
  const side=m.side===T.DoubleSide?T.DoubleSide:m.side===T.FrontSide?T.BackSide:T.FrontSide
  const depth=new T.MeshDepthMaterial({
    side:m.shadowSide??side,alphaTest:m.alphaToCoverage?.5:m.alphaTest,
    map:m.map??null,alphaMap:m.alphaMap??null
  })
  const release=()=>depth.dispose()
  m.addEventListener('dispose',release)
  depth.addEventListener('dispose',()=>{
    depthSources.delete(m)
    m.removeEventListener('dispose',release)
  })
  depthSources.set(m,depth)
  return depth
}

/** Opt in a finished, independently visible group. Update with the same
 * distance and range for the full model and its inverse distant replacement.
 * Register a nested detail group before the parent's first update and use
 * a shorter range for it. Ordinary child visibility remains untouched. */
export function distanceFade(root:T.Object3D,near:number,far:number,inverse=false,includeSkinned=false){
  const coverage={value:new T.Vector2(0,Number(inverse))}
  const swaps:Array<(active:boolean|'queue')=>void>=[]
  let fading=false,prepared=false
  function prepare(){
    const variants=new Map<T.Material,T.Material>()
    const depths=new Map<T.Material,T.Material>()
    function variant(source:T.Material){
      let m=variants.get(source)
      if(!m){m=masked(source,coverage);variants.set(source,m)}
      return m
    }
    function visit(mesh:T.Object3D){
      if(mesh!==root&&registered.has(mesh))return
      for(const child of mesh.children)visit(child)
      if(!(mesh instanceof T.Mesh)||(!includeSkinned&&mesh instanceof T.SkinnedMesh))return
      const original:T.Material|T.Material[]=mesh.material
      const tinted=Array.isArray(original)?original.map(variant):variant(original)
      swaps.push(active=>{
        mesh.material=active==='queue'?[original,tinted].flat():active?tinted:original
      })
      if(!mesh.castShadow||Array.isArray(original)&&!original.length)return
      const originalDepth=mesh.customDepthMaterial
      const key=originalDepth??(Array.isArray(original)?original[0]:original)
      let depth=depths.get(key)
      if(!depth){
        depth=variant(originalDepth??shadowFor(key))
        depths.set(key,depth)
      }
      swaps.push(active=>{
        if(active==='queue')mesh.material.push(sourceMaterial(depth),depth)
        else mesh.customDepthMaterial=active?depth:originalDepth
      })
    }
    visit(root)
    prepared=true
  }
  registered.set(root,queue=>{
    if(queue&&!prepared)prepare()
    for(const swap of swaps)swap(queue?'queue':fading)
  })
  return (distance:number,exposure=1)=>{
    const t=distance<=near?0:distance>=far?1:(distance-near)/(far-near)
    // Dissolve both tiers behind the same headland without adding another
    // shader pass. Keep their coverage intervals disjoint during the blend.
    const fade=t*t*(3-2*t)
    const threshold=exposure===1?fade:inverse?fade*exposure:1-(1-fade)*exposure
    const active=threshold>0&&threshold<1
    if(active)coverage.value.x=threshold
    // Only draws inside the transition use a discard shader. Both settled
    // levels retain the exact original materials and normal early depth test.
    if(active!==fading){
      if(active&&!prepared)prepare()
      for(const swap of swaps)swap(active)
      fading=active
    }
    return root.visible=inverse?threshold>0:threshold<1
  }
}
