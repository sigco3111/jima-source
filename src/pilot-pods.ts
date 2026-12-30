import * as T from 'three'
import {clamp,mix,smooth,TAU} from './math.ts'
import {wharf} from './turtle-route.ts'
import {keyWater} from './tide-key.ts'
import {atmosphere,skyPhase} from './atmosphere.ts'
import {tideOrigin} from './offshore.ts'
import {featherPilot} from './feather-pilot.ts'
import type {Update,World} from './world.ts'

type Point={x:number,z:number}
type Escort={at:Point,drift:Point,speed:number,angle:number,stage:string}
const {sin,cos,abs,hypot,min,max,atan2,exp}=Math
const angle=(a:number)=>atan2(sin(a),cos(a))
function water(x:number,z:number,t:number){
  return .015*sin(.92*t)+.017*sin(.87*x-.43*z-.78*t)+.009*sin(2.2*x+.9*z+1.83*t)
}

// A single draw for both wakes. Each short stroke stays in tide space
// after release, even across an ocean fold. The GPU ages the droplets.
function salt(small:boolean){
  const count=small?256:512,buf=new Float32Array(count*8)
  const g=new T.InstancedBufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute([-1,-1,0,1,-1,0,-1,1,0,1,1,0],3))
  g.setIndex([0,1,2,2,1,3])
  const data=new T.InstancedInterleavedBuffer(buf,8).setUsage(T.DynamicDrawUsage)
  g.setAttribute('stroke',new T.InterleavedBufferAttribute(data,4,0))
  g.setAttribute('drift',new T.InterleavedBufferAttribute(data,4,4))
  const clock={value:0}
  const mesh=new T.Mesh(g,new T.ShaderMaterial({
    uniforms:{clock,uHour:skyPhase,uOrigin:tideOrigin},transparent:true,depthWrite:false,
    side:T.DoubleSide,forceSinglePass:true,
    vertexShader:`
      attribute vec4 stroke,drift;
      uniform float clock;
      uniform vec2 uOrigin;
      varying vec2 st;
      varying float power;
      varying float crest;
      void main(){
        float age=clock-stroke.z;
        float k=age/drift.z;
        if(k>=1. || k<0. || cameraPosition.y<.015*sin(.92*clock)){
          gl_Position=vec4(2.,2.,2.,1.);
          return;
        }
        vec2 p=stroke.xy+drift.xy*age;
        vec2 axis=vec2(sin(stroke.w),cos(stroke.w));
        st=position.xy;
        // Positive speed releases a bead. A negative value raises a
        // curved lip of foam, then flattens it into the trailing wash.
        float h=0.;
        crest=drift.w<0.?1.+sin(stroke.z*23.+stroke.w)*.8:0.;
        if(drift.w< -1.){
          crest=-crest;
          p+=st*(.35+(-drift.w-1.)*sqrt(k));
        }else if(drift.w<0.){
          float lift=(1.+st.y)*.5;
          p+=axis*st.x*(.37+.31*k)+vec2(axis.y,-axis.x)*lift*(.086+.48*k);
          h=-drift.w*lift*smoothstep(0.,.15,k)*(1.-smoothstep(.16,.72,k));
        }else if(drift.w==0.){
          p+=(axis*st.x*3.2+vec2(axis.y,-axis.x)*st.y)*(.072+.057*k);
        }else h=max(0.,age*(drift.w-4.9*age));
        float y=.015*sin(.92*clock)+.017*sin(.87*p.x-.43*p.y-.78*clock)
          +.009*sin(2.2*p.x+.9*p.y+1.83*clock)+.015+h;
        power=(1.-smoothstep(.13,1.,k))*smoothstep(0.,.07,k);
        vec4 eye=viewMatrix*vec4(p.x-uOrigin.x,y,p.y-uOrigin.y,1.);
        if(drift.w>0.){
          vec2 v=(mat3(viewMatrix)*vec3(drift.x,drift.w-9.8*age,drift.y)).xy;
          float speed=length(v);
          vec2 along=speed>.001?v/speed:vec2(0.,1.);
          float r=.021+.009*sin(stroke.w*7.)+.005*k;
          eye.xy+=vec2(along.y,-along.x)*r*st.x+along*(r+.011*speed)*st.y;
        }
        gl_Position=projectionMatrix*eye;
      }`,
    fragmentShader:`
      ${atmosphere}
      varying vec2 st;
      varying float power;
      varying float crest;
      void main(){
        float d=dot(st,st);
        vec3 c=mix(vec3(.9,.99,.96),vec3(.078,.69,.66),smoothstep(.09,.8,d));
        float a=1.-smoothstep(.02,1.,d);
        if(crest<0.){
          float r=length(st)+.038*sin(17.*st.x+8.*st.y+crest*4.)+.025*sin(21.*st.y-6.*st.x);
          float lace=sin(13.*st.x-21.*st.y+crest)*sin(17.*st.y+6.*st.x);
          float rim=(1.-smoothstep(.009,.062,abs(r-.79)))*smoothstep(-.7,.08,lace);
          float foam=1.-smoothstep(.05,.25,abs(r-.58+.082*lace));
          a=.72*rim+.39*foam;
          c=mix(vec3(.07,.68,.71),vec3(.85,1.,.94),max(rim,foam*lace));
        }else if(crest>0.){
          float v=.5+.5*st.y;
          float rim=(1.-st.x*st.x)*(.71+.14*sin(5.*st.x+3.*crest)+.064*sin(16.*st.x-crest));
          float edge=rim-v;
          a=smoothstep(0.,.15,edge)*smoothstep(0.,.39,v);
          c=mix(vec3(.035,.48,.57),vec3(.85,1.,.94),1.-smoothstep(.1,.49,edge));
        }
        c*=mix(vec3(1.),vec3(1.,.68,.44),sunsetAmount());
        c*=mix(vec3(1.),vec3(.15,.53,.67),nightAmount());
        gl_FragColor=vec4(c,power*a);
        #include <colorspace_fragment>
      }`
  }))
  mesh.name='Pilot wash'
  mesh.renderOrder=-1
  mesh.frustumCulled=false
  let head=0,last=-Infinity
  g.instanceCount=0
  function emit(t:number,x:number,z:number,a:number,vx:number,vz:number,up:number){
    const i=head*8
    buf[i]=x;buf[i+1]=z;buf[i+2]=t;buf[i+3]=a
    buf[i+4]=vx;buf[i+5]=vz;buf[i+6]=up< -1?1.08:up<0?.66:up?up/4.9:1.17;buf[i+7]=up
    head=(head+1)%count
    g.instanceCount=min(count,g.instanceCount+1)
    last=t
  }
  function tick(t:number,clear=false){
    if(clear){head=g.instanceCount=0;last=-Infinity}
    clock.value=t
    if(last===t)data.needsUpdate=true
    mesh.visible=t-last<1.2
  }
  // Reserve values below -1 for an expanding ring. Smaller negative
  // strokes describe the foam height in metres, positive ones a jet.
  function ring(t:number,x:number,z:number,radius:number){
    emit(t,x,z,0,0,0,-1-radius)
  }
  return {mesh,tick,emit,ring}
}

export function pilotPods(w:World,blocked:(x:number,z:number,r:number)=>boolean,small:boolean,
  reduce=()=>false,escort:()=>Escort|undefined=()=>undefined):Update{
  const group=new T.Group()
  group.name='Feather pilots'
  group.visible=false
  w.root.add(group)
  const wash=salt(small)
  group.add(wash.mesh)
  const pair=[-1,1].map((side,i)=>{
    const fish=featherPilot(small)
    fish.root.scale.multiplyScalar(i?.89:1)
    group.add(fish.root)
    return {fish,side,x:0,z:0,heading:0,bank:0,speed:0,turns:0,stroke:0,last:-Infinity,
      open:0,phase:i*1.53,stern:-2,prow:-2,wings:[NaN,NaN]}
  })

  // Check the full body, wings and tail. Start the dive well before the
  // centre reaches a reef. The tide turtle has a swept radius of 5.56 m.
  function deep(x:number,z:number){
    if(hypot(x-keyWater.x,z-keyWater.z)<23)return false
    if(z<wharf.end+5&&z>wharf.start-5&&abs(x-wharf.x)<wharf.half+5)return false
    if(blocked(x,z,7.3))return false
    if(x< -57||x>137||z< -83||z>63)return true
    return w.ground(x,z)<-1.9&&w.ground(x+3,z)<-1.3&&w.ground(x-3,z)<-1.3&&
      w.ground(x,z+3)<-1.3&&w.ground(x,z-3)<-1.3
  }
  let bearing=0,previous=-Infinity,originX=0,originZ=0,launch=0,patrol=0,aboard=false,turn=0
  return (t,dt,eye)=>{
    const boat=escort(),at=boat?.at??wharf.mooring
    if(!boat&&(eye.x-at.x)**2+(eye.z-at.z)**2>48**2){
      group.visible=false
      previous=-Infinity
      return
    }
    group.visible=true
    const calm=reduce(),h=t===previous?0:clamp(dt,0,.25)
    const cut=t<previous||t-previous>.5
    const ox=boat?.drift.x??0,oz=boat?.drift.z??0
    const cx=at.x+ox,cz=at.z+oz
    const reset=cut||hypot(cx-originX,cz-originZ)>2
    if(reset){bearing=boat?.angle??t*.28;turn=0;launch=0}
    if(boat&&(!aboard||reset)){
      patrol=launch
      launch=boat.stage==='boarding'?t:t-3
    }
    aboard=!!boat
    previous=t;originX=cx;originZ=cz
    const age=boat?.stage==='boarding'&&t-launch<.43?t-patrol:t-launch
    // During boarding both pilots pass below the keel. Align their
    // next swim with the channel before either returns to the surface.
    if(boat?.stage==='boarding'&&t-launch>=.43){bearing=boat.angle;turn=0}
    const pace=boat?.speed??0
    // Cruise in two arcs. When the turtle stops they continue their
    // patrol instead of swivelling with the visitor's camera.
    const cruise=boat?.stage==='boarding'||boat?.stage==='launch'?1:smooth(.1,1.56,abs(pace))
    const goal=(boat?.angle??0)+(pace<0?Math.PI:0)
    const steering=clamp(angle(goal-bearing)*1.7,-.62,.62)
    turn=mix(turn,mix(.315,steering,cruise),1-exp(-4*h))
    bearing=angle(bearing+h*turn)
    const s=sin(bearing),c=cos(bearing)
    for(const p of pair){
      const {side,phase,fish}=p
      const a=age*.63+phase
      const period=side<0?10.6:12.35
      const cycle=(age-(side<0?3.7:4.96))/period*TAU
      const u=angle(cycle),breathe=cos(2*cycle+.13*sin(a))
      const lead=9.1+1.22*sin(a)+.87*sin(2*u)
      const wing=side*(5.15+.8*cos(a*.875)-(calm?0:1.7*sin(2*u)))
      const x=at.x+s*lead+c*wing,z=at.z+c*lead-s*wing
      const vx=x+ox-p.x,vz=z+oz-p.z
      p.x=x+ox;p.z=z+oz
      const speed=reset||!h?abs(pace):hypot(vx,vz)/h
      const facing=reset?bearing:atan2(vx,vz)
      const bend=angle(facing-p.heading)
      if(reset){
        p.heading=facing;p.speed=speed;p.open=0;p.bank=0;p.last=-Infinity
        p.stroke=t*5.4+phase
      }else if(h){
        p.heading=angle(p.heading+clamp(bend*(1-exp(-11*h)),-3.6*h,3.6*h)*smooth(.05,.75,speed))
        p.bank=mix(p.bank,clamp(-bend,-.35,.35),1-exp(-5*h))
        p.speed=mix(p.speed,speed,1-exp(-6*h))
      }
      const clear=deep(x,z)
      const safe=clear&&(boat?t-launch>1.4&&boat.stage!=='landing':hypot(eye.x-at.x,eye.z-at.z)<42)
      p.open=clamp(p.open+h*(safe?1.52:-3.04))
      const intoWater=smooth(0,1,p.open)
      // Both pilots fall at the same rate despite breathing on different
      // cycles. Time the leap in seconds either side of the crest.
      const flight=u*period/TAU,elapsed=abs(flight)
      const space=calm?0:smooth(23,34,hypot(x-keyWater.x,z-keyWater.z))
      const leap=space*smooth(2.2,1,elapsed)
      const swim=calm?-.26+.24*breathe:-.38+.545*breathe+.087*sin(4*a)
      let y=swim,pitch=(calm?.055:.17)*sin(2*cycle)
      if(leap){
        // The nose enters first. As the breast reaches the surface,
        // buoyancy brakes the dive to a level glide one metre down.
        const gravity=9.81,contact=.51
        const arc=min(1,elapsed),brake=max(0,arc-contact)
        const height=1.55-.5*gravity*(arc*arc-brake*brake/(1-contact))
        const descent=gravity*(arc-brake/(1-contact))*Math.sign(flight)
        y=mix(swim,height,leap)
        pitch=mix(pitch,atan2(descent,max(3.5,p.speed)),leap)
      }
      const level=mix(-2,y,intoWater)
      const root=fish.root
      root.visible=level> -1.78&&(clear||(!blocked(x,z,2.25)&&w.ground(x,z)<-1.8&&
        (abs(x-wharf.x)>wharf.half+2.25||z>wharf.end+2.25||z<wharf.start-2.25)&&
        hypot(x-keyWater.x,z-keyWater.z)>17))
      root.position.set(x,level,z)
      root.rotation.set(pitch,p.heading,calm?0:p.bank,'YXZ')
      const drive=clamp(p.speed/7)
      p.turns+=h*(5.5+15*drive)
      p.stroke+=h*(4.4+5.5*drive)*(1+.045*side)*(calm?.7:1)
      if(!root.visible){p.stern=p.prow=0;p.wings.fill(NaN);continue}
      const arch=space*smooth(.91,.08,elapsed)
      fish.pose(t,p.speed,calm?0:p.bank,arch,p.turns,p.stroke,clamp(flight/.83,-1,1),calm)
      if(level>-.21)w.spot?.('pilot',root.position)
      const {hub,nose,tips}=fish
      const stern=hub.y-water(hub.x+ox,hub.z+oz,t),prow=nose.y-water(nose.x+ox,nose.z+oz,t)
      if(calm||reset)p.wings.fill(NaN)
      else if(h){
        const fx=sin(p.heading),fz=cos(p.heading)
        const entry=p.prow>0&&prow<=0&&pitch>.27
        const lift=p.stern<0&&stern>=0&&pitch<-.27
        if(p.prow<0&&prow>=0&&pitch<-.27)wash.ring(t,nose.x+ox,nose.z+oz,1.24)
        if(entry||lift){
          const impact=entry?nose:hub
          wash.ring(t,impact.x+ox,impact.z+oz,1.75)
          for(let k=0;k<(small?17:36);k++){
            const q=k*2.4,v=1.25+.9*sin(k*3.89),jet=lift?.47*p.speed:0
            wash.emit(t,impact.x+ox,impact.z+oz,q,v*sin(q)+jet*fx,v*cos(q)+jet*fz,
              3.32+1.95*cos(k*1.23))
          }
          if(entry&&aboard)w.sound('splash',nose)
        }
        // Each outer quill cuts its own furrow. Beads leave with a
        // fraction of the rising wing's speed and fall back under gravity.
        for(let i=0;i<2;i++){
          const tip=tips[i],tx=tip.x+ox,tz=tip.z+oz,d=i?1:-1
          const depth=tip.y-water(tx,tz,t),prior=p.wings[i]
          p.wings[i]=depth
          if(!(prior<0&&depth>=0||prior>0&&depth<=0))continue
          const speed=clamp(abs((depth-prior)/h),.4,5)
          wash.ring(t,tx,tz,.72)
          const drops=small?5:10
          for(let k=0;k<drops;k++){
            const out=d*(.55+.64*sin(k*2.38)),jet=p.speed*(depth>0?.54:.17)*(1+.32*sin(k*5.11))
            wash.emit(t,tx,tz,k,fx*jet+fz*out,fz*jet-fx*out,.65+speed*(.54+.27*cos(k*1.43)))
          }
        }
        if(t-p.last>(small?.072:.038)){
          p.last=t
          if(abs(stern)<.38){
            wash.emit(t,hub.x+ox,hub.z+oz,p.heading,-fx,-fz,0)
            const churn=.7*sin(38*t)
            wash.emit(t,hub.x+ox,hub.z+oz,p.heading,-fx+churn*fz,-fz-churn*fx,1.7+.54*cos(t*18))
          }
          // Follow the intersection from beak to breast to tail instead
          // of waiting for the middle of the animal to touch the sea.
          const depth=level-water(p.x,p.z,t)
          const front=depth*prow<0,end=front?nose:hub,other=front?prow:stern
          const span=depth*other<0?depth/(depth-other):0
          if(span||abs(depth)<.33)for(const d of [-1,1]){
            const r=root.scale.x*mix(.27,.065,span)
            const x=mix(p.x,end.x+ox,span)+d*fz*r,z=mix(p.z,end.z+oz,span)-d*fx*r
            const crest=(.14+.26*abs(pitch)+.042*sin(t*21+d))*(1-.36*span)
            wash.emit(t,x,z,p.heading-.26*d+(d<0?Math.PI:0),.87*d*fz,-.87*d*fx,-crest)
          }
        }
      }
      p.stern=stern;p.prow=prow
    }
    wash.tick(t,reset||calm)
  }
}
