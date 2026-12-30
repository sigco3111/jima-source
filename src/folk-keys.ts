import * as T from 'three'

// Populate the animation layers in backstage time. The native path converts
// every facial key to a float RGBA array during its first visible draw.
// Half precision is used for small *relative* deltas, never world positions.
type Atlas={pixels:Uint16Array,rows:number,depth:number}
export function bakeExpressions(g:T.BufferGeometry,transfer:Set<ArrayBuffer>){
  const {position,normal}=g.morphAttributes
  if(!g.morphTargetsRelative||!position?.length||!normal||normal.length!==position.length)return
  const count=g.attributes.position.count
  if(count<16000)return
  const rows=Math.ceil(count/1024),depth=position.length,pixels=new Uint16Array(rows*8192*depth)
  const half=T.DataUtils.toHalfFloat
  for(let k=0;k<depth;k++){
    const p=position[k].array,n=normal[k].array
    let cursor=k*rows*8192
    for(let j=0;j<count*3;j+=3,cursor+=8){
      pixels[cursor]=half(p[j]);pixels[cursor+1]=half(p[j+1]);pixels[cursor+2]=half(p[j+2])
      pixels[cursor+4]=half(n[j]);pixels[cursor+5]=half(n[j+1]);pixels[cursor+6]=half(n[j+2])
    }
  }
  g.userData.expressions={pixels,rows,depth}
  transfer.add(pixels.buffer)
}

export function lightExpressions(root:T.Object3D){
  const depthPass:T.Mesh[]=[]
  root.traverse(mesh=>{
    if(!(mesh instanceof T.Mesh))return
    const g=mesh.geometry as T.BufferGeometry,keys:Atlas|undefined=g.userData.expressions
    if(!keys)return
    const influences=mesh.morphTargetInfluences
    if(!influences||influences.length!==keys.depth)return
    delete g.userData.expressions
    const count=keys.depth
    const sampler=new T.DataArrayTexture(keys.pixels,2048,keys.rows,count)
    sampler.type=T.HalfFloatType
    sampler.needsUpdate=true
    // Preserve Three's live influence list and dictionary, with pre-packed
    // deltas shared between the colour and depth draws of the same actor.
    g.morphAttributes={}
    function use(m:T.Material){
      const prior=m.onBeforeCompile.bind(m),key=m.customProgramCacheKey()+'-folio-'+count
      m.customProgramCacheKey=()=>key
      m.onBeforeCompile=(s,renderer)=>{
        prior(s,renderer)
        // The unskinned pinnae use the same ink as the skinned face.
        if(s.skinning!==!!(mesh instanceof T.SkinnedMesh))return
        s.uniforms.folioKeys={value:sampler}
        s.uniforms.folioWeights={value:influences}
        s.vertexShader=s.vertexShader.replace('#include <morphtarget_pars_vertex>',`
          uniform highp sampler2DArray folioKeys;
          uniform float folioWeights[${count}];
          vec3 expressionDelta(int component){
            ivec2 at=ivec2((gl_VertexID%1024)*2+component,gl_VertexID/1024);
            vec3 sum=vec3(0.);
            for(int i=0;i<${count};i++)
              if(folioWeights[i]!=0.)sum+=texelFetch(folioKeys,ivec3(at,i),0).xyz*folioWeights[i];
            return sum;
          }`)
          .replace('#include <morphnormal_vertex>','objectNormal+=expressionDelta(1);')
          .replace('#include <morphtarget_vertex>','transformed+=expressionDelta(0);')
      }
    }
    use(mesh.material)
    const shadow=mesh.customDepthMaterial=new T.MeshDepthMaterial({side:T.DoubleSide})
    use(shadow)
    depthPass.push(mesh)
    g.addEventListener('dispose',()=>{sampler.dispose();shadow.dispose()})
  })
  return (warm:(root:T.Object3D)=>Promise<unknown>)=>{
    const prev=depthPass.map(mesh=>mesh.material)
    depthPass.forEach(mesh=>mesh.material=[mesh.material,mesh.customDepthMaterial!].flat())
    try{return warm(root)}
    finally{depthPass.forEach((mesh,i)=>mesh.material=prev[i])}
  }
}
