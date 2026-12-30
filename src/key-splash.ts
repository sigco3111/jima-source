import * as T from 'three'
import {atmosphere,skyPhase} from './atmosphere.ts'
import {tideOrigin} from './offshore.ts'
import {clamp,mix,smooth,TAU} from './math.ts'
import {diveTime} from './turtle-dive.ts'

const {sin,cos,sqrt}=Math

// Contact, two sweeps along the seabed, a last tug, then the breach.
// The smaller trailing marks are water falling off the beak and key.
const beats=[.225,.291,.35,.425,.5217,.55,.564,.578,.606,.638,.671,.735]
const pressure=[.9,.45,.52,.47,1]

// Ribbons sit on the same two swells as Glasswater. Drops use true world
// heights and turn in view space, so their narrow edges never wink out.
const vertex=`
uniform float clock;
uniform vec2 origin;
attribute vec4 paint;
varying vec4 mark;
void main(){
  float tide=.015*sin(.92*clock);
  if(cameraPosition.y<tide){
    gl_Position=vec4(2.,2.,2.,1.);
    return;
  }
  mark=paint;
  vec3 p=position;
  vec2 sea=p.xz+origin;
  if(paint.w<1.5){
    p.y+=tide+.014+.017*sin(.87*sea.x-.43*sea.y-.78*clock)
                   +.009*sin(2.2*sea.x+.9*sea.y+1.83*clock);
  }
  vec4 v=viewMatrix*vec4(p,1.);
  if(paint.w>1.5)v.xy+=paint.xy*vec2(.83,1.26)*(paint.w-2.);
  gl_Position=projectionMatrix*v;
}`

const fragment=`
${atmosphere}
varying vec4 mark;
void main(){
  vec3 paper=vec3(.955,.993,.856);
  vec3 wash=vec3(.055,.688,.642);
  vec3 color;
  float alpha=mark.z;
  if(mark.w>1.5){
    vec2 uv=mark.xy;
    uv.x*=1.+.33*uv.y;
    float d=dot(uv,uv);
    alpha*=1.-smoothstep(.54,1.,d);
    color=mix(paper,vec3(.39,.874,.898),smoothstep(.46,.79,d-.24*uv.y));
  }else if(mark.w>.5){
    // A clear root, saturated middle, nearly white cap and scalloped lip.
    float y=mark.x+.068*sin(mark.y*16.)+.048*sin(mark.y*27.);
    float foam=smoothstep(.67,.78,y);
    float curl=1.-smoothstep(.02,.085,abs(y-.37+.11*cos(mark.y*8.)));
    float lacuna=sin(14.*mark.y+3.*y)+.77*cos(9.*mark.y-5.*y)+.5*sin(25.*mark.y+13.*y);
    float gaps=smoothstep(1.14,1.4,lacuna)*smoothstep(.47,.86,y);
    color=mix(wash,paper,.09+.91*foam+.37*curl);
    alpha*=(.23+.57*foam+.33*curl+.11*smoothstep(.07,.26,y))*(1.-gaps);
  }else{
    float q=mark.y;
    float w=sin(4.*q)+.58*cos(9.*q)+.32*sin(17.*q);
    float d=mark.x-.14*w;
    float px=min(.42,.68*fwidth(d));
    float line=1.-smoothstep(.175,.265+px,abs(d-.17));
    float flecks=(1.-smoothstep(.06,.15+px,abs(d+.42)))*smoothstep(.19,.87,w);
    float foam=max(line,flecks)*smoothstep(-1.4,.05,w);
    color=mix(wash,paper,smoothstep(.06,.64,foam));
    alpha*=.31*(1.-smoothstep(.08,.98,abs(mark.x)))+.72*foam;
    if(mark.w<-.5){
      float edge=1.-smoothstep(-.72,-.23,mark.x);
      color=mix(color,vec3(.019,.183,.215),edge);
      alpha=max(alpha,edge*.8*mark.z);
    }
  }
  color*=mix(vec3(1.),vec3(1.,.72,.49),sunsetAmount());
  color*=mix(vec3(1.),vec3(.21,.58,.77),nightAmount());
  gl_FragColor=vec4(color,min(1.,alpha));
  #include <colorspace_fragment>
}`

/** One transparent batch, hidden outside the take. Store each impact in
 * ocean space so it ripples out from the contact even as the head lifts. */
export function keySplash(root:T.Group){
  const capacity=1280
  const data=new Float32Array(capacity*7),indices=new Uint16Array(capacity*4)
  const brush=new T.InterleavedBuffer(data,7).setUsage(T.DynamicDrawUsage)
  const index=new T.BufferAttribute(indices,1).setUsage(T.DynamicDrawUsage)
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.InterleavedBufferAttribute(brush,3,0))
  geo.setAttribute('paint',new T.InterleavedBufferAttribute(brush,4,3))
  geo.setIndex(index)
  geo.setDrawRange(0,0)
  const bounds=geo.boundingSphere=new T.Sphere(new T.Vector3(),7)
  const clock={value:0}
  const mesh=new T.Mesh(geo,new T.ShaderMaterial({
    uniforms:{clock,origin:tideOrigin,uHour:skyPhase},vertexShader:vertex,fragmentShader:fragment,
    transparent:true,depthWrite:false,side:T.DoubleSide,forceSinglePass:true
  }))
  mesh.name='Brass key · falling water'
  mesh.visible=false
  root.add(mesh)
  const stamps=beats.map(()=>new T.Vector3())
  const last=new T.Vector3(),now=new T.Vector3()
  let prior=-1,vertices=0,used=0
  function put(x:number,y:number,z:number,u:number,v:number,opacity:number,kind:number){
    const i=vertices++*7
    data[i]=x;data[i+1]=y;data[i+2]=z;data[i+3]=u;data[i+4]=v;data[i+5]=clamp(opacity);data[i+6]=kind
  }
  function join(i=vertices-4,row=2){
    indices[used++]=i;indices[used++]=i+1;indices[used++]=i+row
    indices[used++]=i+1;indices[used++]=i+row+1;indices[used++]=i+row
  }
  function bead(x:number,y:number,z:number,r:number,fade:number){
    put(x,y,z,-1,-1,fade,2+r);put(x,y,z,1,-1,fade,2+r)
    put(x,y,z,-1,1,fade,2+r);put(x,y,z,1,1,fade,2+r)
    join()
  }
  function ring(x:number,z:number,r:number,w:number,alpha:number,phase:number,kind=0){
    if(alpha<.01)return
    const n=w<.04?20:48
    for(let j=0;j<=n;j++){
      const a=TAU*j/n,s=sin(a),c=cos(a),q=a+phase
      const d=r+w*(.34*sin(3*q)+.16*sin(7*q)+.075*sin(11*q))
      const fade=alpha*(.77+.21*sin(5*q+.19))
      put(x+s*(d-w),0,z+c*(d-w),-1,q,fade,kind)
      put(x+s*(d+w),0,z+c*(d+w),1,q,fade,kind)
      if(j)join()
    }
  }
  function splash(x:number,z:number,t:number,force:number,phase:number){
    // A short scalloped sheet breaks into individual ballistic beads.
    const k=t/(.42+.24*force)
    if(k<1){
      const arc=4*k*(1-k)*force
      const alpha=smooth(0,.06,k)*smooth(1,.67,k)*force
      for(let j=0;j<=72;j++){
        const a=TAU*j/72,s=sin(a),c=cos(a),q=a+phase
        const lip=.51+.24*sin(4*q)+.19*cos(7*q)+.046*sin(13*q)
        const base=.215+.41*k+.048*cos(5*q)
        const r=base+arc*(.15+.24*lip),mid=mix(base,r,.35)
        const h=arc*(.051+.48*smooth(.19,.95,lip))
        const sweep=.096*arc*sin(3*q)
        put(x+s*base,0,z+c*base,0,q,alpha,1)
        put(x+s*mid,h*.75,z+c*mid,.48,q,alpha*(.41+.76*lip),1)
        put(x+s*r+c*sweep,h,z+c*r-s*sweep,1,q,alpha*(.09+1.26*lip),1)
        if(j){
          join(vertices-6,3)
          join(vertices-5,3)
        }
      }
    }
    for(let j=0;j<22;j++){
      const a=j*2.4+phase,age=t-.047*(1+sin(5*a))
      const span=(.62+.19*sin(9*a))*sqrt(force)
      if(age<0||age>=span)continue
      const r=.31+age*(.84+.47*cos(3*a))
      const h=4.905*age*(span-age)
      bead(x+sin(a)*r,h,z+cos(a)*r,.017+.011*(1+sin(4*a)),force*smooth(0,.04,age)*smooth(span,.8*span,age))
    }
  }

  // Optional throat is the live waterline contact, in the same world frame
  // as the snout. The narrow wash follows it while the wider rings drift free.
  return (time:number,progress:number,snout:T.Vector3,reduce:boolean,throat?:T.Vector3)=>{
    if(!(progress>0&&progress<1)){
      prior=-1
      mesh.visible=false
      geo.setDrawRange(0,0)
      return
    }
    const offset=tideOrigin.value
    now.set(snout.x+offset.x,snout.y,snout.z+offset.y)
    if(progress<prior||now.distanceToSquared(last)>9)prior=-1
    bounds.center.set(snout.x,0,snout.z)
    clock.value=time
    vertices=used=0
    if(throat&&snout.y<0){
      const gain=smooth(0,-.52,snout.y)*(reduce?.36:.92)
      ring(throat.x,throat.z,.38,.17,gain,progress*9,-1)
    }
    for(let i=0;i<beats.length;i++){
      const start=beats[i]
      if(progress<start)break
      const mark=stamps[i]
      if(prior<start){
        const k=prior<0?1:clamp((start-prior)/(progress-prior))
        mark.lerpVectors(last,now,k)
      }
      const age=(progress-start)*diveTime
      const x=mark.x-offset.x,z=mark.z-offset.y
      if(i<pressure.length){
        const force=pressure[i],life=1.15+1.18*force
        if(age>life)continue
        const phase=i*1.77+age*.23
        const gain=smooth(0,.09,age)*smooth(life,.28,age)*force*(reduce?.48:1)
        ring(x,z,.21+age*(reduce?.55:1.03),.068+.084*force,gain,phase)
        if(!reduce){
          if(age>.17)ring(x,z,.08+.86*age,.083,gain*.73*smooth(.17,.27,age),phase+2.3)
          splash(x,z,age,force,i*1.77)
        }
      }else if(!reduce){
        const h=mark.y-(i%2?.39:.08)
        if(h<=0)continue
        const duration=sqrt(h/4.905)
        const a=2.4*i,drift=i%2?.027:.23
        const dx=sin(a)*drift,dz=cos(a)*drift
        if(age<duration){
          bead(x+dx,h-4.905*age*age,z+dz,.021+.008*cos(a),smooth(0,.039,age))
        }else{
          const t=age-duration
          ring(x+dx,z+dz,.048+.53*t,.036,.65*smooth(0,.04,t)*smooth(.67,.12,t),a)
        }
      }
    }
    prior=progress
    last.copy(now)
    mesh.visible=used>0
    geo.setDrawRange(0,used)
    if(used)brush.needsUpdate=index.needsUpdate=true
  }
}
