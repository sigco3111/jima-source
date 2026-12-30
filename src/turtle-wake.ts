import {tideOrigin} from './offshore.ts'
import * as T from 'three'
import {atmosphere, skyPhase} from './atmosphere.ts'
import {clamp, mix, smooth} from './math.ts'

// Follow the two swells and tide used by Glasswater. A centimetre of
// clearance covers interpolation error across the sea's .55 x .65 m grid.
const vertex=`
uniform float clock;
uniform vec2 uOrigin;
attribute vec4 paint;
varying vec4 mark;
varying vec2 coast;
void main(){
  vec3 p=position;
  float tide=.015*sin(.92*clock);
  if(cameraPosition.y<tide){
    // The reflection camera must not see a second set of whitecaps.
    gl_Position=vec4(2.,2.,2.,1.);
    return;
  }
  coast=p.xz+uOrigin;
  p.y+=tide+.010+.017*sin(.87*coast.x-.43*coast.y-.78*clock)+.009*sin(2.2*coast.x+.9*coast.y+1.83*clock);
  mark=paint;
  mark.z*=1.-smoothstep(16.,38.,distance(cameraPosition,p));
  gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
}`

const fragment=`
${atmosphere}
uniform float clock;
varying vec4 mark;
varying vec2 coast;
float ink(float x,float radius){
  float px=max(.044,.65*fwidth(x));
  return smoothstep(-px,px,x+radius)-smoothstep(-px,px,x-radius);
}
void main(){
  vec3 paper=vec3(.92,.995,.942);
  vec3 c;
  float alpha;
  if(mark.w>2.5){
    // Mint pinpricks in a wider blue-green stain, flat on the swell.
    float r=length(mark.xy),aa=max(.035,.55*fwidth(r));
    float pearl=1.-smoothstep(.14-aa,.22+aa,r);
    float veil=max(0.,1.-r);
    c=mix(vec3(.016,.96,.85),vec3(.68,1.,.91),pearl);
    alpha=min(1.,.71*pearl+.62*veil*veil);
  }else if(mark.w>1.5){
    float d=dot(mark.xy,mark.xy);
    alpha=1.-smoothstep(.54,.97+fwidth(d),d);
    c=paper;
  }else{
    // A ragged leading edge, slivers of broken foam on the inside, and
    // a broad wash of turquoise. Grains stay on the water through a turn.
    vec2 p=coast+vec2(.048,-.067)*clock;
    float a=sin(dot(p,vec2(3.1,4.4)))+cos(dot(p,vec2(5.3,-3.1)));
    float grain=sin(dot(p,vec2(-16.,13.))+.63*a)+cos(dot(p,vec2(22.,19.))-.9*a);
    float u=mark.x-.067*a-.042*grain;
    float stripe=ink(u-.16,.139+.039*a);
    float threads=ink(u+.36+.061*a,.088)*smoothstep(-.21,.62,grain);
    float wash=1.-smoothstep(.12,1.,abs(mark.x));
    float crest=max(stripe,threads*.8)*(.38+.62*smoothstep(-.73,.33,a+.45*grain));
    float flecks=smoothstep(1.08,1.83,grain)*wash;
    float foam=max(crest,flecks);
    c=mix(vec3(.036,.70,.659),paper,smoothstep(.02,.56,foam));
    alpha=.28*wash+foam*.72;
    // A small, dark compression against the shell keeps the waterline
    // grounded even where the sun has turned the whole sea to silver.
    float rim=mark.w*ink(u+.59,.35)*(1.-smoothstep(.7,1.,abs(mark.x)));
    c=mix(c,vec3(.013,.151,.164),rim);
    alpha=max(alpha,.83*rim);
  }
  if(mark.w<2.5){
    c*=mix(vec3(1.),vec3(1.,.668,.434),sunsetAmount());
    c*=mix(vec3(1.),vec3(.154,.527,.674),nightAmount());
  }
  gl_FragColor=vec4(c,alpha*mark.z);
  #include <colorspace_fragment>
}`

const {sin,cos,max,min,abs,hypot}=Math
const count=72,step=1/24,life=count*step

export function turtleWake(finTips?:readonly T.Vector3[]){
  const root=new T.Group()
  root.name='Turtle · salt and eddies'
  // The ribbons, curls and spray use at most 1628 vertices. One dab per
  // outer wake sample and sixteen per curl add at most 1088 in this pass.
  const capacity=3072
  const data=new Float32Array(capacity*7),indices=new Uint16Array(capacity*3)
  const brush=new T.InterleavedBuffer(data,7).setUsage(T.DynamicDrawUsage)
  const index=new T.BufferAttribute(indices,1).setUsage(T.DynamicDrawUsage)
  const geometry=new T.BufferGeometry()
  geometry.setAttribute('position',new T.InterleavedBufferAttribute(brush,3,0))
  geometry.setAttribute('paint',new T.InterleavedBufferAttribute(brush,4,3))
  geometry.setIndex(index)
  geometry.setDrawRange(0,0)
  const bounds=geometry.boundingSphere=new T.Sphere(new T.Vector3(),28)
  const clock={value:0}
  const mesh=new T.Mesh(geometry,new T.ShaderMaterial({
    uniforms:{clock,uOrigin:tideOrigin,uHour:skyPhase},vertexShader:vertex,fragmentShader:fragment,
    transparent:true,depthWrite:false,side:T.DoubleSide,forceSinglePass:true
  }))
  mesh.renderOrder=-1
  root.add(mesh)

  let vertices=0,used=0,previous=0
  function put(x:number,y:number,z:number,u:number,v:number,opacity:number,kind:number){
    const i=vertices++*7
    data[i]=x;data[i+1]=y;data[i+2]=z;data[i+3]=u;data[i+4]=v;data[i+5]=opacity;data[i+6]=kind
  }
  function join(a=vertices-4){
    const b=vertices-2
    indices[used++]=a;indices[used++]=a+1;indices[used++]=b
    indices[used++]=a+1;indices[used++]=b+1;indices[used++]=b
  }
  function stroke(first:boolean,x:number,z:number,nx:number,nz:number,opacity:number,contact=0){
    put(x-nx,0,z-nz,-1,0,opacity,contact)
    put(x+nx,0,z+nz,1,0,opacity,contact)
    // A plankton dab can sit between successive pairs of ribbon vertices.
    if(!first)join(previous)
    previous=vertices-2
  }
  function drop(x:number,y:number,z:number,w:number,alpha:number,kind=2){
    put(x-w,y,z-w,-1,-1,alpha,kind);put(x+w,y,z-w,1,-1,alpha,kind)
    put(x-w,y,z+w,-1,1,alpha,kind);put(x+w,y,z+w,1,1,alpha,kind)
    join()
  }

  // A short fixed-rate history rather than geometry parented to the boat.
  // Each crest keeps moving out from the heading at which it was emitted.
  const path=Array.from({length:count},()=>({x:0,z:0,fx:0,fz:1,t:-9,power:0,bend:0}))
  const tips=new Float32Array(4)
  const curls=Array.from({length:8},()=>({x:0,z:0,fx:0,fz:1,t:-9,power:0,side:1}))
  let px=0,pz=0,fx=0,fz=1,power=0,dir=1,last=-Infinity,head=0,stamp=0,turn=0,swirl=0
  function tick(time:number,dt:number,x:number,z:number,heading:number,speed:number,calm:boolean){
    const nx=sin(heading),nz=cos(heading),distance=hypot(x-px,z-pz)
    const relocate=time<last||time-last>.45||distance>max(.8,dt*9)||dt>.45
    const direction=abs(speed)>.15?Math.sign(speed):dir
    if(relocate||direction!==dir){
      for(const p of path)p.t=-Infinity
      for(const c of curls)c.t=-Infinity
      stamp=last=time;px=x;pz=z;fx=nx;fz=nz;turn=power=0;dir=direction
      tips.fill(-1)
    }
    bounds.center.set(x,0,z)
    clock.value=time
    const plankton=calm?0:smooth(.64,.97,skyPhase.value)
    const pace=clamp(abs(speed)/6.2)
    const drive=calm?0:dt<=0?power:Math.sqrt(smooth(.018,.94,min(pace,distance/(dt*6.2))))
    if(distance>.001)turn=mix(turn,(nx*fz-nz*fx)/distance,1-Math.exp(-7*dt))
    while(stamp+step<=time){
      stamp+=step
      const p=path[head],h=clamp((stamp-last)/max(.0001,time-last))
      head=(head+1)%count
      p.x=mix(px,x,h);p.z=mix(pz,z,h);p.fx=mix(fx,nx,h)*dir;p.fz=mix(fz,nz,h)*dir
      p.t=stamp;p.power=mix(power,drive,h);p.bend=turn
    }
    last=time;power=drive;px=x;pz=z;fx=nx;fz=nz
    used=vertices=0
    // Leave a quiet scalloped waterline at rest. The leading edge carries
    // a higher, brighter pressure ridge when swimming in either direction.
    for(let side=-1;side<=1;side+=2){
      for(let i=0;i<=34;i++){
        const a=.08+i*.086,s=sin(a),c=cos(a),lift=sin(5*a-time*1.17+.47*side)
        const beam=side*s*(1.48+.074*lift+.18*drive),along=c*(2.87+.09*lift)*dir
        const w=.27+.044*lift+drive*.103
        const fade=smooth(0,5,i)*smooth(34,29,i)
        stroke(i===0,x+nz*beam+nx*along,z-nx*beam+nz*along,
          w*(nz*s*side+.7*nx*c*dir),w*(-nx*s*side+.7*nz*c*dir),
          fade*((calm?.34:.39)+drive*(.29+.22*c)),1)
      }
      for(let band=0;band<2;band++){
        let first=true
        for(let j=1;j<=count;j++){
          const p=path[(head+count-j)%count],age=time-p.t
          if(age>=life)break
          if(p.power<.01){first=true;continue}
          const f=age/life
          const phase=p.t*4.63+side*.92+band
          const along=band?-2.54:-.83
          const beam=(band?.78:1.57)+age*(band?.36:.77)*(.44+p.power)
            +.16*sin(phase+.8*age)+.075*sin(phase*2.4+age)
          const gain=smooth(0,.24,age)*smooth(1,.39,f)*p.power*(calm?.46:1)
            *(1-smooth(.45,.9,side*p.bend*beam))
          const tuft=smooth(-.68,.42,sin(phase*1.77)+.58*sin(phase*3.36))
          const w=(band?.24:.46)*(.43+p.power*.38+.47*tuft)*(1-.4*f)
          const dx=side*p.fz,dz=-side*p.fx
          const sx=p.x+p.fx*along+dx*beam,sz=p.z+p.fz*along+dz*beam
          stroke(first,sx,sz,dx*w,dz*w,gain*(band?.73:1)*(.26+.74*tuft))
          // Seed each patch at emission. The wake bends away from the
          // shell, carrying the same scattered grains after a turn or wrap.
          if(plankton&&!band&&tuft>.1){
            const offset=.53*sin(phase*19.2)+.24*cos(phase*7.6)
            const size=.156+.066*cos(phase*10.7)
            const light=plankton*gain*tuft*smooth(.07,.29,age+.12*sin(phase*17.6))
            drop(sx+dx*offset,0,sz+dz*offset,size,light,3)
          }
          first=false
        }
      }
    }
    // Release eddies at the moving tips as they enter the water. Those
    // eddies and their short ballistic flecks stay behind during a turn.
    for(let i=0;i<4;i++){
      const side=i%2===0?-1:1,front=i<2,tip=finTips?.[i]
      const phase=time*(.68+2.65*pace)+(front?0:1.8)+.057*side
      const y=tip?.y??sin(phase)*.3
      const contact=front?-.06:-.07
      if(!calm&&drive>.09&&tips[i]>contact&&y<=contact){
        const c=curls[swirl++%curls.length]
        const lateral=tip?.x??side*(front?3.15:1.7),along=tip?.z??(front?.63:-3.4)
        c.x=x+nz*lateral+nx*along;c.z=z-nx*lateral+nz*along
        c.fx=nx*dir;c.fz=nz*dir;c.t=time;c.side=side*dir;c.power=drive*(front?1:.71)
      }
      tips[i]=y
    }
    for(const c of curls){
      if(calm){c.t=-Infinity;continue}
      const age=time-c.t
      if(age>2.23)continue
      const radius=.22+.72*age
      const gain=c.power*smooth(0,.14,age)*smooth(2.23,.46,age)
      for(let j=0;j<=32;j++){
        const t=j/32,a=t*8.66-2.65-age*.75
        const dx=c.fx*cos(a)+c.side*c.fz*sin(a),dz=c.fz*cos(a)-c.side*c.fx*sin(a)
        const r=radius*(1-.82*t)+.032*sin(a*3.2+c.side),w=.154*(1-.71*t)
        const drift=.88*age*(1-t)*(1-t)
        const sx=c.x+dx*r-c.fx*drift,sz=c.z+dz*r-c.fz*drift
        const foam=gain*smooth(0,.13,t)*smooth(1,.62,t)
        stroke(j===0,sx,sz,dx*w,dz*w,foam)
        if(plankton&&j%2){
          const seed=c.t*7.8+c.side+j*2.4,offset=.135*sin(seed)
          drop(sx+dx*offset,0,sz+dz*offset,.19+.08*cos(seed*2.7),
            plankton*foam*smooth(.03,.32,age-.14*t),3)
        }
      }
      if(age<.46)for(let j=0;j<12;j++){
        const t=age/(.31+.14*sin(j*3.77))
        if(t>=1)continue
        const a=j*2.4+c.side,spread=t*(.44+.23*cos(j*4.76))
        drop(c.x+spread*sin(a),.82*t*(1-t)*c.power,c.z+spread*cos(a),
          .029+.011*cos(j*3.8),c.power*smooth(1,.69,t))
      }
    }
    geometry.setDrawRange(0,used)
    brush.clearUpdateRanges();brush.addUpdateRange(0,vertices*7);brush.needsUpdate=true
    index.clearUpdateRanges();index.addUpdateRange(0,used);index.needsUpdate=true
  }
  function rebase(dx:number,dz:number){
    px+=dx;pz+=dz
    for(const wave of path){wave.x+=dx;wave.z+=dz}
    for(const curl of curls){curl.x+=dx;curl.z+=dz}
  }
  return {root,tick,rebase}
}
