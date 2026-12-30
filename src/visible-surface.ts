import type {Mesh} from 'three'

// Use only for a mesh whose conservative bounds do not require evaluating
// its vertices. Three tests the frustum before uploading attributes in
// the eye, mirror and shadow passes. Share a single deformation between
// those passes and sample the latest instant on re-entry, never a backlog.
export function visibleSurface(mesh:Mesh,deform:(time:number)=>void){
  let time=NaN,dirty=false,seenPass=false
  function paint(){
    if(!dirty)return
    deform(time)
    dirty=false
  }
  mesh.intersectsFrustum=function(f){
    seenPass=true
    if(!f.intersectsObject(this))return false
    paint()
    return true
  }
  return (now:number,changed=false)=>{
    if(now!==time||changed)dirty=true
    time=now
    // Keep the first frame and non-rendering samplers usable. Unculled
    // meshes never get a frustum test, so they also sample immediately.
    if(!seenPass||!mesh.frustumCulled)paint()
  }
}
