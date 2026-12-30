import * as T from 'three'
import {skyPhase} from './atmosphere.ts'
import {goldAwake} from './tide-key.ts'
import {random,smooth,TAU} from './math.ts'
import type {World,Update} from './world.ts'

type Point={x:number,z:number}
const {sin,cos,hypot,sqrt}=Math

// The two pairs of wings hinge independently. Their veins are painted in
// span/chord coordinates so that a bank or a fold carries the drawing too.
function glasswing(){
  const points:number[]=[],marks:number[]=[],faces:number[]=[]
  function dot(x:number,y:number,z:number,u:number,v:number,kind:number){
    marks.push(u,v,kind)
    return points.push(x,y,z)/3-1
  }
  function stitch(i:number,n:number){
    faces.push(i-n-1,i-n,i,i,i-1,i-n-1)
  }
  for(const side of [-1,1]){
    for(const wing of [1,2]){
      for(let i=0;i<=16;i++){
        const u=i/16,arc=sqrt(Math.max(0,sin(u*Math.PI)))
        const x=wing===1?.018+.37*u:.013+.296*u-.144*u**4
        const front=wing===1?.036+u*.284-u*u*.139:-.006-.12*u-.222*u**3
        const width=arc*(wing===1?.103+.103*u:.13+.037*u-.13*smooth(.47,.92,u))
        const turn=wing===1?0:1.93*u*u
        for(let j=0;j<=4;j++){
          const v=j/4
          const chord=width*v*(1+.073*smooth(.45,1,u)*v*sin(27*u))
          const y=arc*(.018*sin(Math.PI*v)-.015*v)+.024*u*u
          const k=dot(side*(x-chord*sin(turn)),y,front-chord*cos(turn),u,v,wing)
          if(i&&j)stitch(k,5)
        }
      }
    }
    // A slim brush flourish growing from each side of the brow.
    for(let i=0;i<=7;i++){
      const u=i/7
      for(const edge of [-1,1]){
        const k=dot(side*(.009+.048*u+.002*edge),.01+.032*sin(2.15*u),
          .062+.081*u-.022*u**4,u,0,-1)
        if(i&&edge>0)stitch(k,2)
      }
    }
  }
  // Fluted lantern, bronze collar, thorax, head.
  const rings=[[-.163,.001],[-.14,.025],[-.103,.043],[-.067,.042],[-.044,.028],
    [-.038,.016],[-.03,.024],[.014,.032],[.041,.019],[.06,.027],[.084,.01],[.086,.001]]
  for(const [i,[z,r]] of rings.entries())for(let j=0;j<=8;j++){
    const a=TAU*j/8
    const k=dot(r*cos(a),r*sin(a)+.08*z,z,j,i,0)
    if(i&&j)stitch(k,9)
  }
  return new T.InstancedBufferGeometry().setIndex(faces)
    .setAttribute('position',new T.Float32BufferAttribute(points,3))
    .setAttribute('mark',new T.Float32BufferAttribute(marks,3))
}

const lacquer={
  vertexShader:`
    attribute vec3 mark;
    attribute vec4 mount,across,lift,pattern;
    varying vec3 brush;
    varying vec4 dye;
    void main(){
      vec3 p=position;
      if(mark.z>.5){
        float bend=mix(across.w,lift.w,step(1.5,mark.z))-pattern.w*mark.x*mark.x;
        float c=cos(bend),s=sin(bend)*sign(p.x);
        p.xy=mat2(c,s,-s,c)*p.xy;
      }
      mat3 frame=mat3(across.xyz,lift.xyz,cross(across.xyz,lift.xyz));
      vec3 world=mount.xyz+mount.w*frame*p;
      brush=mark;
      dye=vec4(pattern.xyz,abs(dot(lift.xyz,normalize(cameraPosition-world))));
      gl_Position=projectionMatrix*modelViewMatrix*vec4(world,1.);
    }`,
  fragmentShader:`
    uniform float uHour;
    varying vec3 brush;
    varying vec4 dye;
    float nib(float d,float w){
      float aa=max(.002,fwidth(d)*.55);
      return 1.-smoothstep(w-aa,w+aa,abs(d));
    }
    void main(){
      float u=brush.x,v=brush.y,royal=dye.x;
      float dark=smoothstep(.46,.98,uHour);
      vec3 ink=mix(vec3(.018,.094,.15),vec3(.155,.032,.016),royal);
      vec3 copper=mix(vec3(.95,.38,.068),vec3(1.,.27,.012),royal);
      vec3 wax=mix(vec3(.47,1.,.91),vec3(1.,.928,.45),royal);
      vec3 paint;
      if(brush.z>.5){
        float aft=step(1.5,brush.z);
        float scale=max(fwidth(u),fwidth(v));
        float detail=1.-smoothstep(.07,.33,scale);
        float iris=.5+.5*sin(6.*u-3.*v+2.*dye.w+.84*dye.y);
        vec3 sea=mix(vec3(.018,.34,.46),vec3(.27,.96,.79),iris);
        vec3 honey=mix(vec3(.94,.135,.014),vec3(1.,.861,.235),iris);
        paint=mix(sea,honey,royal);
        float margin=min(v,1.-v);
        float spine=v-.51+.194*sin(u*3.95+.47*aft);
        float rib=u-.18*abs(spine)-.21*spine*spine+.04*aft;
        float veins=nib(sin(19.7*rib),.135)*smoothstep(.04,.145,abs(spine));
        float eye=length(vec2((u-.75)*4.6,(v-.55)*2.4));
        float stripe=max(nib(spine,.036),veins*.69);
        vec3 drawing=mix(paint,ink,stripe*.78);
        drawing=mix(drawing,wax,nib(spine,.014));
        drawing=mix(drawing,vec3(.012,.109,.146),1.-smoothstep(.3,.38,eye));
        drawing=mix(drawing,wax,max(nib(eye-.4,.068),nib(eye-.07,.063)));
        drawing=mix(drawing,wax,nib(margin-.144,.023));
        paint=mix(paint,drawing,detail);
        paint=mix(paint,copper,nib(margin,.103));
        paint=mix(paint,ink,nib(margin,.040)*detail);
        paint*=.8+.19*dye.w+.16*dye.z;
        paint+=wax*(.18+.25*dye.z)*(1.-detail);
        paint*=1.-dark*mix(.45,.19,royal);
      }else if(brush.z<-.5){
        paint=copper;
      }else{
        float shell=nib(v-4.,.28)+nib(v-6.,.28)+nib(v-8.,.2);
        float light=1.-smoothstep(3.7,4.06,v);
        paint=mix(ink,copper,clamp(shell,0.,1.));
        float pupil=length(vec2((abs(u-4.)-2.)*1.9,(v-9.)*2.3));
        paint=mix(paint,vec3(.006,.024,.037),1.-smoothstep(.6,1.4,pupil));
        paint=mix(paint,wax,nib(pupil-.18,.113));
        paint=mix(paint,wax*(.97+.62*dye.z),light*(1.-.42*nib(sin(3.14159*u),.24)));
      }
      gl_FragColor=vec4(paint,1.);
      #include <colorspace_fragment>
    }`
}

// View-facing flecks need a separate projection for the reflection.
const glimmer={
  vertexShader:`
    attribute vec4 mote,light;
    varying vec4 spark;
    varying vec2 uvLight;
    void main(){
      vec4 p=modelViewMatrix*vec4(mote.xyz,1.);
      float a=light.z;
      uvLight=mat2(cos(a),sin(a),-sin(a),cos(a))*position.xy;
      spark=light;
      spark.y*=smoothstep(.28,1.65,-p.z);
      // The last glint sits on the water beneath a low amber wing.
      // Keep it horizontal through the deck camera and its reflection.
      if(light.w<0.)p+=modelViewMatrix*vec4(position.x,0.,-position.y,0.)*mote.w;
      else p.xy+=position.xy*mote.w;
      gl_Position=projectionMatrix*p;
    }`,
  fragmentShader:`
    varying vec4 spark;
    varying vec2 uvLight;
    void main(){
      vec2 p=abs(uvLight);
      float d=length(p),k=max(fwidth(d)*.56,.025);
      float radial=max(1.-d,0.);
      float core=1.-smoothstep(.108-k,.164+k,d);
      float ray=1.-smoothstep(.013-k,.025+k,min(p.x,p.y));
      float glow=.44*radial*radial*radial+.79*core+spark.w*ray*radial;
      vec3 hue=mix(vec3(.26,.95,.93),vec3(1.,.55,.068),spark.x);
      vec3 paint=mix(hue,vec3(1.11,1.05,.71),core);
      if(spark.w<0.){
        float ring=abs(d-.63+.033*sin(9.*uvLight.x+4.*uvLight.y));
        float arc=1.-smoothstep(.015,.047+k,ring);
        float brush=smoothstep(.06,.54,abs(uvLight.x+.17*uvLight.y));
        glow=radial*radial*.86+arc*brush*.83;
        paint=mix(hue,vec3(1.,.87,.42),arc);
      }
      gl_FragColor=vec4(paint,clamp(glow*spark.y,0.,1.));
      #include <colorspace_fragment>
    }`
}

type Flight=Point&{gold:number,rate:number,span:number,phase:number,beat:number,lag:number,offset:number,lane:number}

function grounds(w:World,blocked:(x:number,z:number,r:number)=>boolean,small:boolean,key:Point){
  const rng=random(82161),groups:Flight[][]=[]
  function settle(x:number,z:number,gold=0){
    const gap=gold?10:8
    if(blocked(x,z,gap)||w.ground(x,z)>-.21)return
    for(let i=0;i<8;i++)if(w.ground(x+gap*cos(i*TAU/8),z+gap*sin(i*TAU/8))>-.2)return
    const count=gold?(small?16:27):(small?7:12)
    const rate=gold?.31:.34+.091*rng(),first=TAU*rng()
    const pocket:Flight[]=[]
    for(let i=0;i<count;i++){
      const offset=i/count,lane=Math.floor(i/(1+gold))%3-1
      pocket.push({x,z,gold,rate,offset,lane,span:.68+.36*rng()+.26*gold,
        phase:TAU*rng(),beat:13+5*rng(),lag:first+offset*2.49+(i%2)*Math.PI*gold})
    }
    groups.push(pocket)
  }
  settle(key.x,key.z,1)
  // Two feeding grounds just past the pier, then scattered open-water
  // schools. Keep a quiet circle around the returning horizon.
  settle(80,60)
  settle(111,87)
  for(const r of [103,174,238]){
    const n=Math.round(r/13)
    for(let i=0;i<n;i++){
      const a=(i+r*.012)*TAU/n,x=cos(a)*r,z=sin(a)*r
      if(hypot(x-key.x,z-key.z)>57&&hypot(x-95,z-74)>52)settle(x,z)
    }
  }
  return groups
}

// Sample the same travelling arc for the insect, its heading and the
// short stream of light it leaves behind. No history to bridge a reload.
function flight(v:T.Vector3,f:Flight,t:number,boat?:Point){
  const curl=.68*t+f.lag,flit=.77*t+f.phase
  const a=f.rate*t+f.lag+.18*sin(curl)+.038*sin(flit)
  const swell=.5+.5*sin(.68*t+f.lag*1.47)
  const r=3.77+2.75*f.gold+.99*f.lane+.33*sin(flit)+.36*cos(curl)
  const x=f.x+r*cos(a)+.48*sin(a*2.2)
  const z=f.z+r*sin(a)+.47*cos(curl)
  const startle=boat?smooth(8.9,3.65,hypot(x-boat.x,z-boat.z)):0
  const y=.88+1.89*swell*swell+.63*f.offset+.28*cos(t*1.17+f.phase)+4.2*startle
  return v.set(x,y,z)
}

export function seaLanterns(w:World,blocked:(x:number,z:number,r:number)=>boolean,small:boolean,
  reduce:()=>boolean,key:Point,boat:()=>Point|undefined=()=>undefined):Update{
  const groups=grounds(w,blocked,small,key),count=groups.reduce((n,g)=>n+g.length,0)
  const tails=small?2:4
  const glints=groups.reduce((n,g)=>n+(g[0].gold?g.length:0),0)
  const wings=glasswing()
  const dust=new T.InstancedBufferGeometry().setIndex([0,1,2,2,3,0])
    .setAttribute('position',new T.Float32BufferAttribute([-1,-1,0,1,-1,0,1,1,0,-1,1,0],3))
  function attr(g:T.InstancedBufferGeometry,name:string){
    const a=new T.InstancedBufferAttribute(new Float32Array(4*(g===wings?count:count*tails+glints)),4)
    g.setAttribute(name,a.setUsage(T.DynamicDrawUsage))
    return a
  }
  const mount=attr(wings,'mount'),across=attr(wings,'across'),lift=attr(wings,'lift'),pattern=attr(wings,'pattern')
  const mote=attr(dust,'mote'),light=attr(dust,'light')
  const flies=new T.Mesh(wings,new T.ShaderMaterial({...lacquer,uniforms:{uHour:skyPhase},side:T.DoubleSide}))
  const sparks=new T.Mesh(dust,new T.ShaderMaterial({...glimmer,transparent:true,depthWrite:false}))
  flies.name='Sea lanterns · glasswings'
  sparks.name='Sea lanterns · pollen'
  sparks.renderOrder=3
  flies.visible=sparks.visible=false
  w.root.add(flies,sparks)
  const p=new T.Vector3(),q=new T.Vector3(),forward=new T.Vector3(),right=new T.Vector3(),up=new T.Vector3()
  const bounds=new T.Box3(),sphere=new T.Sphere()
  wings.boundingSphere=dust.boundingSphere=sphere
  let clock=0,rate=reduce()?.41:1
  function upload(a:T.InstancedBufferAttribute,n:number){
    a.clearUpdateRanges()
    a.addUpdateRange(0,n*4)
    a.needsUpdate=true
  }
  return (time,_dt,eye)=>{
    let n=0,m=0
    const calm=reduce(),speed=calm?.41:1
    if(speed!==rate){clock+=time*(rate-speed);rate=speed}
    const shore=smooth(48,70,hypot(eye.x,eye.z-15))
    if(!shore){
      flies.visible=sparks.visible=false
      wings.instanceCount=dust.instanceCount=0
      return
    }
    const t=clock+time*rate,hull=boat(),night=goldAwake()
    bounds.makeEmpty()
    for(const pocket of groups){
      if(pocket[0].gold&&!night)continue
      const g=pocket[0],d=hypot(eye.x-g.x,eye.z-g.z)
      const cover=shore*(g.gold?smooth(118,71,d):smooth(53,34,d))
      if(!cover)continue
      const haze=smooth(13,64,d)
      for(const f of pocket){
        flight(p,f,t,hull)
        const visible=cover*smooth(1.8,3.85,p.distanceTo(eye))
        if(!visible)continue
        if(visible>.65)w.spot?.('lantern',p)
        bounds.expandByPoint(p)
        flight(q,f,t+.05,hull)
        forward.subVectors(q,p)
        forward.y*=.43
        forward.normalize()
        right.set(forward.z,0,-forward.x).normalize()
        right.applyAxisAngle(forward,.24+.31*sin(t*.97+f.lag))
        up.crossVectors(forward,right)
        const pulse=t*f.beat+f.phase,song=.5+.5*cos(t*1.63+f.lag)
        const beat=(calm?.26:.79)*(.32+.68*song)
        // A far glint can widen to survive a pixel, but the lowest
        // passing wing still has to clear the maximum swell at .045 m.
        const size=Math.min(f.span*visible*(1+.52*haze),(p.y-.052)*2.25)
        mount.setXYZW(n,p.x,p.y,p.z,size)
        across.setXYZW(n,right.x,right.y,right.z,.29+beat*sin(pulse))
        lift.setXYZW(n,up.x,up.y,up.z,.13+beat*.74*sin(pulse-.73))
        pattern.setXYZW(n++,f.gold,f.phase,song,.28*beat*cos(pulse))
        const sparkle=calm?0:song**5
        const alpha=visible*(.87+.42*song+.32*skyPhase.value)
        mote.setXYZW(m,p.x-.1*size*forward.x,p.y-.1*size*forward.y,p.z-.1*size*forward.z,size*(.23+.52*haze))
        light.setXYZW(m++,f.gold,alpha,.21*t+f.phase,sparkle)
        if(calm||d>36)continue
        if(f.gold&&p.y<2.86){
          const reflection=visible*smooth(36,18,d)*smooth(2.86,.46,p.y)
          mote.setXYZW(m,p.x,.052,p.z,.55+.37*song)
          light.setXYZW(m++,1,reflection,f.lag+t*.44,-1)
          bounds.expandByPoint(q.set(p.x,.052,p.z))
        }
        for(let i=1;i<tails;i++){
          const u=(i+.32*sin(t*2.2+f.phase+i))/tails
          flight(q,f,t-.52*u,hull)
          mote.setXYZW(m,q.x,q.y-.13*u,q.z,size*(.133-.065*u))
          light.setXYZW(m++,f.gold,alpha*(1-u)*smooth(36,22,d),f.phase+t,.81)
        }
      }
    }
    flies.visible=sparks.visible=n>0
    wings.instanceCount=n
    dust.instanceCount=m
    if(!n)return
    bounds.getBoundingSphere(sphere)
    sphere.radius+=4
    upload(mount,n);upload(across,n);upload(lift,n);upload(pattern,n)
    upload(mote,m);upload(light,m)
  }
}
