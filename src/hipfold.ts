import {smooth} from './math.ts'
import type {Fit,Joint} from './people.ts'
import type {Cage,Weight} from './form.ts'

/**
 * The seat and the two thighs share a single bridge. Diffuse both thigh
 * weights across its quad edges so that the two legs can swing apart
 * without stretching the back of the shorts over a rigid centre line.
 * Solve once at construction, before splitting the surface for materials.
 */
export function blendSeat(c:Cage,f:Fit,hip:Joint,left:Joint,right:Joint,level:number){
  // Broad hips sit 19.7 mm higher in the source cage, including the inseam.
  const pilot=f.name==='Isao'
  const lift=pilot?.0197:0
  const slots=new Int32Array(c.positions.length)
  const nodes:number[]=[],depth:number[]=[]
  for(let i=0;i<c.positions.length;i++){
    const t=(f.hip-c.positions[i].y)/f.scale+lift
    if(t<-.167||t>.262)continue
    const row=c.weights[i]
    let root=false,extra=0
    for(const [joint] of row){
      if(joint===hip||joint===left||joint===right)root=true
      else extra++
    }
    // One slot stays available for ribs or a knee. Other limb surfaces
    // that happen to pass through the same height must remain unchanged.
    if(!root||extra>1)continue
    nodes.push(i);depth.push(t)
    slots[i]=nodes.length
  }

  // Traverse each oriented edge once. Quad diagonals would imprint
  // their direction on the cloth and pull the two sides out of balance.
  const n=nodes.length
  const fan=nodes.map(()=>[] as number[])
  for(const q of c.quads){
    for(let i=0;i<4;i++){
      const u=slots[q[i]],v=slots[q[(i+1)%4]]
      if(u&&v)fan[u-1].push(2*(v-1))
    }
  }
  const offset=new Int32Array(n+1)
  for(let i=0;i<n;i++)offset[i+1]=offset[i]+fan[i].length
  const taps=new Int32Array(offset[n])
  let a=new Float64Array(n*2),b=a.slice()
  for(let i=0;i<n;i++){
    taps.set(fan[i],offset[i])
    for(const [joint,w] of c.weights[nodes[i]]){
      if(joint===left)a[2*i]=w
      if(joint===right)a[2*i+1]=w
    }
  }
  // A lazy random walk avoids oscillation on a bipartite grid. Variance
  // grows with pass count, so halve edge length and use four times the passes.
  const sweeps=8*4**Math.min(2,level)
  for(let pass=0;pass<sweeps;pass++){
    for(let i=0;i<n;i++){
      const start=offset[i],end=offset[i+1]
      if(end===start)continue
      let x=0,y=0
      for(let j=start;j<end;j++){const k=taps[j];x+=a[k];y+=a[k+1]}
      const scale=.7/(end-start)
      b[2*i]=a[2*i]*.3+x*scale
      b[2*i+1]=a[2*i+1]*.3+y*scale
    }
    const swap=a;a=b;b=swap
  }
  for(let i=0;i<n;i++){
    const id=nodes[i],t=depth[i],p=c.positions[id]
    const fade=smooth(-.138,-.044,t)*smooth(.225,.133,t)
    if(!fade||offset[i]===offset[i+1])continue
    // Preserve the ribs and knee, assigning only the pelvic share.
    let remain=1,x=0,y=0
    const row:Weight[]=[]
    for(const [joint,w] of c.weights[id]){
      if(joint===left)x=w
      else if(joint===right)y=w
      else if(joint!==hip){row.push([joint,w]);remain-=w}
    }
    // Support the rear waistband from the pelvis. Leave more movement
    // at the front to make room for a bent thigh.
    const back=smooth(.022,-.070,p.z/f.scale)
    const carry=1-(.21+.48*back)*(1-smooth(-.097,.017,t))
    x+=(a[2*i]*carry-x)*fade
    y+=(a[2*i+1]*carry-y)*fade
    // A narrow inseam spans both thighs. Share some rotation
    // across the bridge, tapering before the separate leg loops.
    const bridge=smooth(.005,.048,t)*smooth(.110,.065,t)*
      smooth(.036,0,Math.abs(p.x)/f.scale)*smooth(.079,.015,Math.abs(p.z)/f.scale)
    const transfer=(x-y)*bridge*(pilot?.25:.16)
    x-=transfer
    y+=transfer
    if(pilot){
      // Spread the front of the inner pad across more than one strip
      // of quads. A full thigh on narrow hips otherwise folds over the
      // next strip in a seated turn. Leave the weight-bearing back intact.
      const front=smooth(.012,.055,p.z/f.scale)*smooth(.195,.166,t)
      const pad=smooth(.107,.160,t)*smooth(.225,.184,t)*
        smooth(.067+.017*front,.016-.007*front,Math.abs(p.x)/f.scale)
      const give=Math.max(0,remain-x-y)*pad
      if(p.x<0)x+=give
      else y+=give
    }
    // At deep flexion, the steepest change in influence coincides
    // with the outer hip crease. Flatten that gradient around the
    // nearly equal blend, preserving the split between the two legs.
    const flank=smooth(.018,.089,Math.abs(p.x)/f.scale)*smooth(-.10,-.016,p.z/f.scale)
    const share=x+y,spread=.47-share
    const ease=.54*smooth(-.094,-.022,t)*smooth(.150,.048,t)*flank
    if(ease&&share>0){
      const gain=1+ease*spread*Math.exp(-15*spread*spread)/share
      x*=gain;y*=gain
    }
    if(x+y>remain){const k=remain/(x+y);x*=k;y*=k}
    if(x>0)row.push([left,x])
    if(y>0)row.push([right,y])
    const pelvic=remain-x-y
    if(pelvic>0)row.push([hip,pelvic])
    c.weights[id]=row.sort((a,b)=>b[1]-a[1]||a[0].slot-b[0].slot)
  }
}
