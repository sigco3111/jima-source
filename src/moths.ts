import * as T from 'three'
import { lightDirection,skyPhase } from './atmosphere.ts'
import { nacre,vane } from './silk-wing.ts'
import { silkPigment } from './silk-pigment.ts'
import { mix, random, smooth, TAU } from './math.ts'
import { Draw, V } from './shape.ts'
import type { Update, World } from './world.ts'

// The opals keep their small horizontal bodies and milk-glass colours.
// Rotate the same wing drawing into their flight plane. Mark each of the
// four vanes separately so the lobes can follow the shoulder with a lag.
function opal(near:boolean) {
  const d = new Draw()
  const parts: number[] = []
  function tag(part: number) { while(parts.length < d.count)parts.push(part) }
  d.egg([0,0,.004],[.009,.008,.027],0x713d46,near?9:5,near?5:3)
  d.egg([0,.002,-.017],[.012,.011,.015],0xffe39c,near?13:6,near?8:4)
  for(const s of [-1,1]){
    const stalk=[V(s*.004,.008,-.025),V(s*.013,.021,-.033),V(s*.03,.024,-.036),V(s*.035,.02,-.039)]
    d.stroke(stalk,[.0013,.0009,.0002],0xaa5829,3,near?7:4)
    if(!near)continue
    const spine=new T.CatmullRomCurve3(stalk)
    for(let j=0;j<4;j++){
      const p=spine.getPoint(.231+.153*j)
      d.stroke([p,p.clone().add(V(s*.005,-.001,0)),p.clone().add(V(s*.006,-.008,0))],
        [.0007,.00092,.00015],0xffca73,3,3)
    }
    for(let j=0;j<3;j++){
      d.stroke([[s*.006,.003,-.013+.006*j],[s*(.014+.0015*j),-.008,-.015+.007*j],
        [s*.012,-.012,-.024+.009*j]],[.001,.00067,.0002],0x492a42,3,2)
    }
  }
  tag(0)
  for(const s of [-1,1])d.egg([s*.006,.004,-.028],[.0036,.004,.003],0x2c2845,near?9:4,near?6:3)
  tag(4)
  d.egg([0,-.003,.032],[.008,.008,.016],0xffda72,near?8:5,near?5:3)
  tag(3)
  const flare=new T.Color(1,1,1)
  for(const s of [-1,1]){
    const g=vane(s,near?2:3)
    const base=d.count
    for(let i=0;i<g.count;i++){
      const u=g.uv[2*i],v=g.uv[2*i+1],k=v>.363
      const x=g.pos[3*i],y=g.pos[3*i+1],z=g.pos[3*i+2]
      const p=V(.007*s+x*.0316,z*.013+(k?0:.0021),(k?.006:-.009)-y*(k?.029:.047))
      d.add(p,flare,u,v)
      parts.push(k?2:1)
    }
    for(const idx of g.indices)d.indices.push(idx+base)
  }
  const geo=d.geometry()
  geo.setAttribute('part',new T.Float32BufferAttribute(parts,1))
  return geo
}

const wingShader = {
  vertexShader: `
    attribute float part;
    attribute vec3 flight;
    varying vec3 paint;
    varying vec3 wing;
    varying float opal;
    varying vec3 P,N;
    varying float pulse;
    void main(){
      vec3 p=position;
      vec3 n=normal;
      if(part==1. || part==2.){
        float signX=sign(p.x);
        // The back of the sail follows the shoulder a fraction of a beat later.
        float r=clamp((abs(p.x)-.007)/.097,0.,1.);
        float lag=r*(.68+.39*uv.y+.18*(part-1.));
        float a=signX*(.36+flight.y*sin(flight.x-lag));
        mat2 hinge=mat2(cos(a),sin(a),-sin(a),cos(a));
        p.x-=signX*.007;
        p.xy=hinge*p.xy;
        p.x+=signX*.007;
        n.xy=hinge*n.xy;
      }
      vec4 world=modelMatrix*instanceMatrix*vec4(p,1.);
      P=world.xyz;
      N=mat3(modelMatrix*instanceMatrix)*n;
      N*=inversesqrt(max(dot(N,N),1e-10));
      opal=abs(dot(N,normalize(cameraPosition-world.xyz)));
      paint=color*(.76+.24*N.y);
      pulse=flight.z;
      wing=vec3(uv,part);
      gl_Position=projectionMatrix*viewMatrix*world;
    }
  `,
  fragmentShader: `
    #define OPAL
    ${nacre}
    varying vec3 paint;
    varying vec3 wing;
    varying vec3 P,N;
    varying float opal;
    varying float pulse;
    void main(){
      vec3 c=paint;
      if(wing.z>.5 && wing.z<2.5){
        c=silk(wing.xy,P,normalize(N),.4,pulse).rgb;
      }else{
        c*=mix(vec3(1.),vec3(1.08,.72,.535),sunsetAmount());
        c*=mix(vec3(1.),vec3(.26,.44,.72),nightAmount());
        if(wing.z>3.5) c+=vec3(.96,.98,1.)*smoothstep(.83,.975,opal);
        else if(wing.z>2.5)c+=vec3(1.,.74,.14)*pulse;
      }
      gl_FragColor=vec4(c,1.);
      #include <colorspace_fragment>
    }
  `
}

// A second batch holds all soft lights. View-space expansion keeps the
// radiance centred in both the player's view and the reflected camera.
function glowMaterial() {
  return new T.ShaderMaterial({
    transparent:true, blending:T.AdditiveBlending, depthWrite:false,
    vertexShader:`
      varying vec2 disc;
      varying vec3 tint;
      void main(){
        vec4 p=modelViewMatrix*instanceMatrix*vec4(0.,0.,0.,1.);
        disc=position.xy;
        tint=instanceColor;
        p.xy+=disc*instanceMatrix[0].x;
        gl_Position=projectionMatrix*p;
      }`,
    fragmentShader:`
      varying vec2 disc;
      varying vec3 tint;
      void main(){
        float r=length(disc);
        float glow=.35*pow(max(0.,1.-r),3.)+1.-smoothstep(.043,.145,r);
        gl_FragColor=vec4(tint*glow,1.);
        #include <colorspace_fragment>
      }`
  })
}

export function createMoths(w: World, patches: [number,number][]): Update {
  if (!patches.length) return () => {}
  const rand = random(21373)
  const flowers = patches.map(([x,z])=>V(x,w.ground(x,z),z))
  const flock = flowers.flatMap((at,i)=>Array.from({length:i%3===1 ? 2 : 1},(_,sibling)=>({
    at, sibling, scale:(sibling ? .59 : .83)+rand()*.16, speed:.83+rand()*.26,
    phase:rand()*TAU, near:0
  }))).slice(0,10)
  const flight = new T.InstancedBufferAttribute(new Float32Array(flock.length*3),3)
  flight.setUsage(T.DynamicDrawUsage)
  const near=opal(true),far=opal(false)
  near.setAttribute('flight',flight)
  far.setAttribute('flight',flight)
  const wings=new T.InstancedMesh(far,new T.ShaderMaterial({
    ...wingShader,uniforms:{uHour:skyPhase,uSun:{value:lightDirection},scales:{value:silkPigment()}},
    vertexColors:true,side:T.DoubleSide
  }),flock.length)
  wings.name='Opal moths'
  const lights = new T.InstancedMesh(new T.PlaneGeometry(2,2),glowMaterial(),flock.length+flowers.length*4)
  lights.name='Lampseeds'
  const bounds = new T.Sphere().setFromPoints(flowers)
  bounds.radius+=3.6
  wings.boundingSphere=lights.boundingSphere=bounds
  w.root.add(wings,lights)

  const pose=new T.Object3D(), matrix=new T.Matrix4(), p=V(), leader=V(), tint=new T.Color()
  // The glow shader needs instanceColor even when compiled before dusk.
  lights.setColorAt(0,tint)
  function glow(radius:number,light:number,green:number) {
    matrix.makeScale(radius,radius,radius).setPosition(p)
    lights.setMatrixAt(lights.count,matrix)
    tint.setRGB(1-.44*green,.63+.37*green,.124+.3*green).multiplyScalar(light)
    lights.setColorAt(lights.count++,tint)
  }
  const update: Update = (time,dt,eye,poseTime=time) => {
    const dusk=smooth(.18,.8,skyPhase.value)
    lights.count=0
    // In daylight the only draw is the wings. Once even the nearest
    // point of the orbit is beyond their cutoff, the fright response
    // still decays, but no matrix, wing phase or glow can be seen.
    if(dusk===0 && eye.distanceToSquared(bounds.center)>(49+bounds.radius)**2){
      const decay=dt===0?1:1-Math.exp(-dt*1.4)
      for(const m of flock)m.near=mix(m.near,0,decay)
      wings.geometry=far
      wings.visible=lights.visible=false
      return
    }
    let closest=Infinity
    for (let i=0;i<flock.length;i++) {
      const m=flock[i],{at,phase,speed,sibling}=m
      const t=time*speed+phase
      const distance=Math.hypot(at.x-eye.x,at.y+1.34-eye.y,at.z-eye.z)
      const alert=1-smooth(.6,2.15,distance)
      m.near=mix(m.near,alert,dt===0 ? 1 : 1-Math.exp(-dt*(alert>m.near ? 9 : 1.4)))
      // Slow beside the bells, then loop outward. The small companion takes
      // a higher orbit and changes its rhythm independently.
      const sip=smooth(.19,.96,Math.sin(.81*t+phase))*(1-m.near)
      const a=t+.64*Math.cos(.81*t+phase)+.28*Math.sin(t*1.8)+m.near
      const r=.35+.49*(1-sip)+.13*Math.sin(t*2.73)+.29*m.near
      const x=at.x+r*Math.cos(a),z=at.z+r*Math.sin(a)
      const y=at.y+1.26+.18*(1-sip)+.32*sibling+.095*Math.cos(3*t)+.054*Math.sin(t*5.3)
      p.set(x,y+.38*m.near,z)
      const escape=1-smooth(.05,.94,eye.distanceTo(p))
      p.y+=.52*escape
      if (sibling) {
        const crossing=1-smooth(.21,.52,Math.hypot(x-leader.x,z-leader.z))
        p.y+=Math.max(0,leader.y+.22-p.y)*crossing
      } else leader.copy(p)
      const proximity=p.distanceTo(eye)
      closest=Math.min(closest,proximity)
      const scale=Math.max(.0001,m.scale*smooth(.16,.66,proximity))
      const pulse=dusk*(.55+.45*Math.cos(t*3.4))
      pose.position.copy(p)
      pose.rotation.set(.18+.17*Math.sin(3*t)-.52*sip,Math.PI-a-1.49*sip,
        .26*Math.sin(2*t+phase),'YXZ')
      pose.scale.setScalar(scale)
      pose.updateMatrix()
      wings.setMatrixAt(i,pose.matrix)
      // Hold the four hinges together while the orbit and glow travel.
      const wing=poseTime*speed+phase
      const fold=smooth(.19,.96,Math.sin(.81*wing+phase))*(1-m.near)
      flight.setXYZ(i,(32*wing+2.6*Math.sin(wing*2.2))%TAU,.68+.19*m.near-.2*fold,pulse)
      if (dusk>0) {
        p.set(0,-.003,.032).applyMatrix4(pose.matrix)
        glow(.139*scale,.71*pulse,.18)
      }
    }
    if (dusk>0) for (let i=0;i<flowers.length*4;i++) {
      const at=flowers[i>>2],t=time*(.43+.12*Math.sin(i*17))+i*7.53
      const pulse=smooth(-.35,1,Math.sin(t*3.8))
      if (pulse<.015) continue
      p.set(at.x+1.29*Math.cos(t)+.34*Math.sin(4*t),at.y+.91+.49*Math.sin(2*t),
        at.z+1.34*Math.sin(t)+.35*Math.cos(3*t))
      const size=smooth(.22,.84,p.distanceTo(eye))
      glow((.071+.047*pulse)*size,dusk*pulse,i%3===0 ? .85 : 0)
    }
    // Keep one instanced call and one phase stream at either resolution.
    wings.geometry=closest<(wings.geometry===near?3.8:3.2)?near:far
    wings.visible=closest<49
    flight.needsUpdate=wings.instanceMatrix.needsUpdate=true
    lights.visible=lights.count>0
    if (lights.visible) lights.instanceMatrix.needsUpdate=lights.instanceColor!.needsUpdate=true
  }
  update(0,0,w.camera.position)
  return update
}
