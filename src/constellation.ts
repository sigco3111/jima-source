import * as T from 'three'
import {TAU, clamp, mix, random, smooth} from './math.ts'
import {EXPANSE} from './map.ts'
import {bellLaunch,bellPoints} from './plaza.ts'
import type {Update, World} from './world.ts'

// The final note in Haven. Pollen from three flowers sketches the shape of
// the animal in the broadcast, swims over the nursery and dives past the pier.
const {PI, sin, cos, sqrt, abs, exp, max, min} = Math
const v = () => new T.Vector3()
const color = (hex:number) => new T.Color(hex)
const pearl=color(0xfff8d7), gold=color(0xffb349), coral=color(0xff8263)
const sky=color(0x6eebee), opal=color(0xb8fff2), jade=color(0x1396ab)
const dusk=color(0x6055b2), ink=color(0x193965)
const notes=[coral,opal,gold]
const edges=[0,.146,.802,.963], thickness=[.043,.014,.023,.037], ripple=[0,.032,.084,0]
const flanks=[-1,1]
const touchdown=11.4, end=18.4
const launch=new T.Vector3(bellLaunch.x+EXPANSE,bellLaunch.y,bellLaunch.z), pool=new T.Vector3(35.15+EXPANSE,0,37.3)

function stream(count:number, width:number){
  return new T.BufferAttribute(new Float32Array(count*width),width).setUsage(T.DynamicDrawUsage)
}
function refresh(buffer:T.BufferAttribute, n:number){
  buffer.clearUpdateRanges()
  buffer.addUpdateRange(0,n*buffer.itemSize)
  buffer.needsUpdate=true
}

// Fine strokes, the curved mantle and trailing fins are strips in one mesh.
// Colours are linear. No depth writes from luminous, translucent brushwork.
function strokes(parent:T.Group){
  const count=4608
  const positions=stream(count,3), colors=stream(count,4)
  const triangles=new T.BufferAttribute(new Uint16Array(count*3),1).setUsage(T.DynamicDrawUsage)
  const geometry=new T.BufferGeometry()
    .setAttribute('position',positions).setAttribute('color',colors).setIndex(triangles)
  const mesh=new T.Mesh(geometry,new T.MeshBasicMaterial({
    vertexColors:true,transparent:true,depthWrite:false,side:T.DoubleSide,forceSinglePass:true
  }))
  mesh.name='The last note · silk'
  mesh.renderOrder=5
  parent.add(mesh)
  let n=0,index=0
  const pair=(first:boolean, a:T.Vector3,b:T.Vector3, c:T.Color,d:T.Color, alpha:number,beta=alpha)=>{
    positions.setXYZ(n,a.x,a.y,a.z)
    positions.setXYZ(n+1,b.x,b.y,b.z)
    colors.setXYZW(n,c.r,c.g,c.b,alpha)
    colors.setXYZW(n+1,d.r,d.g,d.b,beta)
    if(!first){
      triangles.setXYZ(index,n-2,n-1,n)
      triangles.setXYZ(index+3,n,n-1,n+1)
      index+=6
    }
    n+=2
  }
  return {
    pair,geometry,
    begin(){n=index=0},
    end(){
      mesh.visible=index>0
      geometry.setDrawRange(0,index)
      if(index){
        refresh(positions,n);refresh(colors,n);refresh(triangles,index)
      }
    }
  }
}

// An actual 3D position for every mote. Construct the quad in view space so
// its image in the water also faces the reflection camera. Thin rays fade to
// one smooth bead below a pixel instead of sparkling at the sampling rate.
function lights(parent:T.Group){
  const count=384
  const geometry=new T.InstancedBufferGeometry()
  geometry.setIndex([0,1,2,2,3,0])
  geometry.setAttribute('position',new T.Float32BufferAttribute([-1,-1,0,1,-1,0,1,1,0,-1,1,0],3))
  const attribute=(name:string,width:number)=>{
    const attr=new T.InstancedBufferAttribute(new Float32Array(count*width),width).setUsage(T.DynamicDrawUsage)
    geometry.setAttribute(name,attr)
    return attr
  }
  const centre=attribute('centre',3), tint=attribute('tint',4), style=attribute('style',3)
  const mesh=new T.Mesh(geometry,new T.ShaderMaterial({
    transparent:true,depthWrite:false,
    vertexShader:`
      attribute vec3 centre,style;
      attribute vec4 tint;
      varying vec2 uvLight;
      varying vec4 pigment;
      varying float kind;
      void main(){
        vec4 p=modelViewMatrix*vec4(centre,1.);
        float a=style.z, s=sin(a), c=cos(a);
        uvLight=mat2(c,-s,s,c)*position.xy;
        pigment=tint;
        pigment.a*=smoothstep(.18,.84,-p.z);
        kind=style.y;
        p.xy+=position.xy*style.x;
        gl_Position=projectionMatrix*p;
      }`,
    fragmentShader:`
      varying vec2 uvLight;
      varying vec4 pigment;
      varying float kind;
      void main(){
        vec2 p=abs(uvLight);
        float r=length(p), aa=clamp(fwidth(r)*.55,.009,.34);
        float core=1.-smoothstep(.116-aa,.234+aa,r);
        vec3 color=pigment.rgb;
        float opacity;
        if(kind<1.5){
          float halo=pow(max(0.,1.-r),2.7);
          float ray=pow(max(0.,1.-max(p.x,p.y)),1.65);
          ray*=1.-smoothstep(.007,.047+aa,min(p.x,p.y));
          ray*=1.-smoothstep(.024,.14,aa);
          opacity=clamp(core+halo*.84+ray*kind,0.,1.);
          color=mix(color,vec3(1.,.996,.78),max(core,.85*ray*kind));
        }else{
          // A dark glass bead with a single off-centre catch light.
          opacity=1.-smoothstep(.78-aa,.86+aa,r);
          color+=vec3(.045,.168,.19)*smoothstep(-.25,.73,-uvLight.y);
          color=mix(color,vec3(1.,.963,.77),1.-smoothstep(.132-aa,.24+aa,length(uvLight-vec2(-.19,.26))));
        }
        gl_FragColor=vec4(color,pigment.a*opacity);
        #include <colorspace_fragment>
      }`
  }))
  mesh.name='The last note · pearl pollen'
  mesh.renderOrder=6
  parent.add(mesh)
  let n=0
  function add(p:T.Vector3,size:number,hue:T.Color,alpha:number,kind=0,angle=0){
    if(alpha<.003||size<.0002)return
    centre.setXYZ(n,p.x,p.y,p.z)
    tint.setXYZW(n,hue.r,hue.g,hue.b,min(alpha,1))
    style.setXYZ(n,size,kind,angle)
    n++
  }
  return {
    add,geometry,
    begin(){n=0},
    end(){
      mesh.visible=n>0
      geometry.instanceCount=n
      if(n){refresh(centre,n);refresh(tint,n);refresh(style,n)}
    }
  }
}

export function makeConstellation(w:World,reduced:()=>boolean=()=>false){
  const root=new T.Group()
  root.name='The last note'
  root.visible=false
  w.root.add(root)
  const silk=strokes(root), light=lights(root)
  const bounds=new T.Sphere()
  silk.geometry.boundingSphere=light.geometry.boundingSphere=bounds
  const from=launch.clone(), to=pool.clone()
  const start=[v(),v(),v()]
  const centre=v(),front=v(),right=v(),up=v(),side=v(),high=v()
  const a=v(),b=v(),p=v(),q=v(),axis=v()
  const wash=color(0),tint=color(0)
  const rng=random(22917)
  const pollen=Array.from({length:204},(_,i)=>({
    angle:rng()*TAU, height:rng(), ph:rng(), distance:.24+.76*rng(), note:i%3
  }))
  let now=0, born=0, elapsed=-1, motion=1, span=0, beat=0

  // Evaluate the same continuous curve for the creature and every point of
  // its wake. A paused tab or a different update frequency leaves no gaps.
  function flight(out:T.Vector3,t:number){
    // Start at rest but carry speed through the waterline. Drag brings
    // the ray to a glide about two metres down, clear of the seabed.
    const air=min(t,touchdown),depth=1-exp(-max(0,t-touchdown)/.41)
    const u=clamp((air-3.27)/(touchdown-3.27))
    const swim=u*u*(2-u)+.41*depth/(touchdown-3.27)
    const fall=clamp((air-9.08)/(touchdown-9.08))
    const dive=fall*fall*(1.45-.45*fall)
    const arc=smooth(4.33,8.38,air)*smooth(touchdown,8.38,air)
    out.lerpVectors(from,to,swim)
    out.x+=motion*(.181*sin(1.87*air)*smooth(0,2,t)*(1-swim)-1.24*sin(swim*TAU))+4.62*arc
    out.z+=2.85*smooth(.12,2.88,t)*(1-swim)
    out.y=mix(from.y,to.y,dive)+(1-dive)*(
      .84*smooth(0,2.8,t)+4.53*smooth(3.46,9.08,t)+.152*motion*sin(2.25*t))-2.14*depth
    return out
  }
  function place(out:T.Vector3,x:number,y:number,z:number){
    return out.copy(centre).addScaledVector(right,x*span).addScaledVector(up,y*span)
      .addScaledVector(front,z*span)
  }

  // u runs from left to right. s runs from the leading edge to the trailing
  // edge. Two successive bends pass through the shoulder and the wing tip.
  function fin(out:T.Vector3,u:number,s:number){
    const f=abs(u), f2=f*f, curve=f2*(2-f)
    const chord=sqrt(max(0,1-f2))*(.476+.554*exp(-9*f2))
    const z=.492-.786*curve+.069*sin(f*TAU)-s*chord
    const lag=mix(.45,s,sqrt(max(0,1-f2)))
    const hinge=sin(beat-1.43*lag-f*2.64)
    const wave=.32*motion*hinge*f2+.074*f2+.061*motion*sin(beat-.3-2*f)*f
    const y=wave+.101*sin(PI*s)*(1-f2)-.045*(1-lag)
    return place(out,u*(1-.027*hinge*hinge*f2),y,z)
  }
  function tintFin(out:T.Color,u:number,s:number){
    const f=abs(u), spine=exp(-27*f*f)
    out.copy(jade).lerp(dusk,.97*s).lerp(opal,max(0,.42*spine+.125*sin(f*18+s*4)))
    if(s<.14)out.lerp(pearl,smooth(.14,.012,s))
    if(s>.73)out.lerp(sky,smooth(.73,.98,s))
    if(f>.77)out.lerp(gold,smooth(.77,1,f))
    return out
  }
  function body(out:T.Vector3,s:number,c:number,h:number){
    const r=sqrt(max(0,4*s*(1-s)))*(1.46-s)
    const spine=.026+.057*sin(beat-4*s)*s*s*motion
    return place(out,c*.176*r,spine+h*.126*r,.65-1.48*s)
  }
  function face(alive:number){
    // A cream belly and a turquoise back bridge both fins. The eyes and smile
    // sit on the rounded nose, fading away when seen through the transparent back.
    const look=q.subVectors(w.camera.position,centre).normalize()
    const x=look.dot(right),y=look.dot(up),z=look.dot(front)
    // Reduce opacity on the unseen side. A naive pair of transparent halves
    // would put the belly on top of the back for half the turn.
    const slope=(s:number)=>{
      const r=sqrt(max(.00001,4*s*(1-s)))
      return ((2-4*s)/r*(1.46-s)-r)*.126/1.48
    }
    for(let j=0;j<18;j++){
      const s=.5-.5*cos(PI*j/18), e=.5-.5*cos(PI*(j+1)/18)
      const begin=z*slope(s), end=z*slope(e)
      for(let k=0;k<=24;k++){
        const u=TAU*k/24,c=cos(u),h=sin(u)
        body(a,s,c,h);body(b,e,c,h)
        wash.copy(pearl).lerp(sky,smooth(-.41,.06,h))
        wash.lerp(jade,smooth(.05,.33,h))
        wash.lerp(opal,.79*smooth(.8,1,h))
        if(h<-.1)wash.lerp(gold,.23+.13*sin(s*53))
        const n=c*.716*x+h*y
        silk.pair(k===0,a,b,wash,wash,.9*alive*smooth(-.27,.09,n+begin),.9*alive*smooth(-.27,.09,n+end))
      }
    }
    const gaze=alive*smooth(-.15,.73,look.dot(front))
    if(gaze<.001)return
    for(const flank of flanks){
      body(p,.074,.94*flank,-.34)
      light.add(p,span*.043,ink,gaze*smooth(-.52,.14,flank*x),2)
      for(let k=0;k<3;k++){
        body(p,.119+k*.036,.774*flank,-.631)
        light.add(p,span*(.025-k*.003),coral,gaze)
      }
    }
    for(let j=0;j<=12;j++){
      const s=j/6-1,c=.334*s,h=-sqrt(1-c*c)
      body(a,.095-.019*s*s,c,h)
      body(b,.104-.019*s*s,c,h)
      silk.pair(j===0,a,b,ink,ink,gaze*.97*smooth(.26,-.21,y))
    }
  }
  function ray(t:number){
    const alive=smooth(1.84,2.78,t)*smooth(touchdown+1.83,touchdown+.85,t)
    if(alive<=0)return
    const unfold=smooth(1.87,3.64,t)
    const turn=smooth(4.28,7.49,t)
    span=(.083+1.36*unfold+2.13*smooth(4.3,8.42,t))*(1-.13*smooth(10.62,11.84,t))
    const yaw=PI+.105*sin(t*1.84)*motion-turn*2.96-.67*smooth(8.14,10,t)+.31*smooth(10,11.73,t)
    const pitch=.254+.105*motion*cos(1.79*t)-.294*turn-.82*smooth(9.08,11.37,t)+.68*smooth(11.59,12.68,t)
    const bank=motion*(.12*sin(2.37*t)+.51*sin(PI*turn)+.43*smooth(8,9.5,t)*smooth(11.54,9.82,t))
    front.set(sin(yaw)*cos(pitch),sin(pitch),cos(yaw)*cos(pitch))
    side.set(cos(yaw),0,-sin(yaw))
    high.crossVectors(front,side)
    right.copy(side).multiplyScalar(cos(bank)).addScaledVector(high,sin(bank))
    up.copy(high).multiplyScalar(cos(bank)).addScaledVector(side,-sin(bank))
    beat=t*2.63

    // Three transparent, calligraphic streamers taper away from the mantle.
    for(let i=-1;i<=1;i++){
      const x=i*.167, len=i===0?2.15:1.74
      fin(axis,x,1)
      for(let j=0;j<=34;j++){
        const s=j/34, phase=beat-s*5+i
        p.copy(axis).addScaledVector(front,-len*span*s)
          .addScaledVector(right,(.175*sin(phase)*motion+.206*i)*s*span)
          .addScaledVector(up,(-.17*s+.153*motion*sin(phase+1.3))*s*span)
        p.lerp(flight(q,t-1.89*s),smooth(4.12,6.71,t)*s*.57)
        const width=.035*span*(1-s)*(.72+.24*cos(phase))
        a.copy(p).addScaledVector(right,width)
        b.copy(p).addScaledVector(right,-width)
        silk.pair(j===0,a,b,notes[i+1],pearl,alive*(1-s*s),alive*.52)
        if(j%7===5)light.add(p,span*.047,notes[i+1],alive*(1-s),1)
      }
    }
    // Broad mineral blue, with thin painted fillets on both edges.
    const columns=42
    for(let row=0;row<13;row++){
      const s=row/13, end=(row+1)/13
      for(let j=0;j<=columns;j++){
        const u=sin(PI*(j/columns-.5))
        fin(a,u,s);fin(b,u,end)
        tintFin(wash,u,s);tintFin(tint,u,end)
        const opacity=alive*(.77+.18*(1-u*u))
        silk.pair(j===0,a,b,wash,tint,opacity,opacity)
      }
    }
    for(let row=0;row<4;row++){
      const k=edges[row]
      for(let j=0;j<=columns;j++){
        const u=sin(PI*(j/columns-.5))
        const s=k+sin(abs(u)*4*PI)*ripple[row]
        fin(a,u,s);fin(b,u,s+thickness[row])
        silk.pair(j===0,a,b,row<2?pearl:sky,row<2?gold:opal,alive*.9)
      }
    }
    for(const i of flanks){
      // Flowing ribs and pearls share the exact surface evaluated above.
      for(let j=0;j<5;j++){
        for(let k=0;k<=16;k++){
          const s=k/16
          const u=(.12+j*.134+.14*sin(s*2.9)+.112*s)*i
          fin(a,u,s);fin(b,u+i*.009*(1-s),s)
          silk.pair(k===0,a,b,opal,sky,alive*.47,0)
        }
      }
      for(let j=0;j<=17;j++){
        const f=.092+j*.048
        const s=.4+.106*sin(f*14)+.12*(j%2)
        fin(p,i*f,s)
        light.add(p,span*(j%4===0?.099:.042),j%3?opal:gold,alive*.96,1,.5)
      }
      fin(p,i*.987,.42)
      light.add(p,span*.152,gold,alive,1,.34*t)
    }
    face(alive)
    body(p,.38,0,-1)
    light.add(p,span*.102,gold,alive,1,.24*t)
  }

  function gather(t:number){
    const fade=smooth(4.36,2.44,t)
    if(!fade)return
    for(let k=0;k<3;k++){
      for(let i=0;i<=58;i++){
        const u=i/58, s=smooth(0,1.87,t-.063*k)*u
        const angle=k*TAU/3+4.6*s+t*1.57*motion
        const r=sin(PI*s)*(.41+.052*sin(k+t))
        p.lerpVectors(start[k],centre,s)
        p.x+=r*cos(angle)
        p.y+=r*.7*sin(angle)
        p.z+=.07*r*sin(angle)
        const h=.018*(.3+sin(PI*u))*(.4+.6*motion)
        a.copy(p).addScaledVector(axis.set(cos(angle),sin(angle),0),h)
        b.copy(p).addScaledVector(axis,-h)
        const alpha=fade*smooth(0,.41,t)*smooth(0,.25,u)
        silk.pair(i===0,a,b,notes[k],pearl,alpha,alpha*.55)
        if(i%5===3||i===58)light.add(p,i===58?.19:.058,notes[k],alpha,1,t*.41)
      }
    }
    const pulse=smooth(0,.96,t)*fade
    light.add(centre,.294+.094*sin(t*4.18)*motion,gold,pulse,1,.6*t)
  }
  function wake(t:number){
    const power=smooth(3.44,5.74,t)*smooth(14.28,11.02,t)
    if(!power)return
    for(let i=-1;i<=1;i++){
      for(let j=0;j<=64;j++){
        const u=j/64, age=t-u*3.68
        flight(p,max(1.4,age))
        const width=.048+.038*sin(PI*u)
        const angle=age*1.76+i*2.12
        const r=(.17+.67*u)*(1-smooth(.69,1,u))*(.4+.6*motion)
        p.x+=r*cos(angle)
        p.y+=.59*r*sin(angle)
        a.copy(p).addScaledVector(axis.set(cos(angle),sin(angle),0),width)
        b.copy(p).addScaledVector(axis,-width)
        const fade=power*smooth(1,.37,u)*smooth(touchdown+.12,touchdown-.23,age)*smooth(2.96,4.21,age)
        silk.pair(j===0,a,b,notes[i+1],pearl,fade*.72,0)
        if(j%5===2)light.add(p,.136,notes[i+1],fade*.76,1,angle*.07)
      }
    }
  }
  function dust(t:number){
    for(const seed of pollen){
      if(motion<1&&seed.height<.45)continue
      const age=t-(.24+3.83*seed.distance)*seed.ph
      if(age<=0||age>touchdown)continue
      const f=smooth(0,4,age)
      const fade=smooth(0,1.37,age)*smooth(11.4,9.4,age)*(.68*motion+.19)
      const lift=smooth(1.94,3.51,t)
      const angle=seed.angle+age*.87*motion
      flight(p,age)
      const r=(.15+1.58*f)*seed.distance
      p.x+=r*cos(angle)
      p.y+=r*(sin(angle)+seed.height-.2)
      p.z+=r*cos(angle*1.91)
      const shimmer=1+motion*.33*sin(4.42*t+seed.angle*3)
      const size=(.041+.087*f)*shimmer*seed.height
      const clear=mix(1,.11+.89*smooth(.25,1.49,t-age),lift)
      light.add(p,size,notes[seed.note],fade*clear,seed.height>.86?1:0,angle)
    }
  }
  // The bill cuts the water just before the centre reaches it. A short
  // crown folds out from that cut, widest at the two wing contacts.
  function splash(age:number){
    const hit=age+.27
    if(hit<=0||hit>1.72)return
    const force=.28+.72*motion
    for(let k=0;k<2;k++){
      for(let i=0;i<=76;i++){
        const theta=TAU*i/76,x=cos(theta),z=sin(theta)
        const life=clamp((hit-.18*x*x-.078*k-.041*(1+cos(7*theta)))/1.4)
        const surge=4*life*(1-life)
        const lace=.12*cos(9*theta)+.085*sin(17*theta+3*k)+.052*sin(31*theta)
        const curl=.5+.5*sin(11*theta+1.4*sin(5*theta)+3*life)
        const r=.22+2.64*sqrt(life)+(.95+lace)*x*x*surge-.16*k
        const width=surge*(.23+.68*life+lace)
        const y=force*surge*(.48+.29*x*x+lace+.61*curl)*smooth(1,.41,life)
        const edge=k===0?0:.7+.19*curl
        a.set(x*(r+edge*width),.04+edge*y,z*(r+edge*width)*.77+.58*life).add(to)
        b.set(x*(r+width),.05+y,z*(r+width)*.77+.58*life).add(to)
        const alpha=surge*(.47+.38*curl+.48*lace)
        silk.pair(i===0,a,b,k===0?jade:opal,pearl,alpha*(k===0?.32:.71),alpha)
      }
    }
    for(let i=0;i<32;i++){
      const seed=pollen[i],x=cos(seed.angle),z=sin(seed.angle)
      if(motion<1&&i%2)continue
      const s=hit-.088-.34*seed.ph
      const speed=force*(3.07+3.5*seed.height)
      const h=s*(speed-4.905*s)
      if(h<=0)continue
      const r=1.12+.89*x*x+s*(1.27+1.72*seed.distance)
      p.set(x*r,h,z*r*.71+.57*s).add(to)
      const alpha=smooth(0,.19,h)
      light.add(p,.115+.109*seed.distance,pearl,alpha,0)
      if(motion===1){
        p.add(axis.set(-x*.117,-.12-h*.08,-z*.11))
        light.add(p,.084+.041*seed.height,i%3?opal:gold,alpha,0)
      }
    }
  }
  function surface(age:number){
    splash(age)
    if(age<0)return
    const fade=smooth(0,.35,age)*smooth(end-touchdown,3.1,age)
    for(let j=0;j<3;j++){
      const life=clamp((age-.29*j)/3.48)
      if(!life||life>=1)continue
      const r=.082+4.45*(1-(1-life)**2)
      for(let i=0;i<=96;i++){
        const angle=TAU*i/96
        const lobe=.5+.5*cos(angle*7-age*.41)
        const f=r*(1-.084*lobe)
        const width=.026+.11*lobe
        a.copy(to).add(axis.set(1.08*f*cos(angle),.06+j*.014,f*sin(angle)+.54*life))
        b.copy(a).add(axis.set(width*cos(angle),0,width*sin(angle)))
        silk.pair(i===0,a,b,pearl,notes[j],fade*sin(PI*life),0)
        if(i%9===3)light.add(a,.21*life,notes[j],fade*.92,1)
      }
    }
    for(const seed of pollen){
      if(motion<1&&seed.height<.45)continue
      const life=clamp((age-.36-seed.ph*1.65)/4.5)
      if(!life||life>=1)continue
      const angle=seed.angle+life*1.72*motion
      const r=(.078+seed.distance*1.81)*sin(life*PI*.87)
      p.copy(to).add(axis.set(r*cos(angle),life*(2.48+seed.height*4.19),r*sin(angle)))
      light.add(p,.037+seed.height*.208,notes[seed.note],fade*sin(PI*life),1,angle)
    }
  }
  const tick:Update=(time)=>{
    now=time
    if(elapsed<0)return
    elapsed=max(0,time-born)
    root.visible=elapsed<end
    if(!root.visible)return
    motion=reduced()?.29:1
    silk.begin();light.begin()
    flight(centre,elapsed)
    gather(elapsed);wake(elapsed);ray(elapsed);dust(elapsed);surface(elapsed-touchdown)
    silk.end();light.end()
  }
  return {
    tick,touchdown,
    // Copy into caller-owned storage. A gaze target shifts down to the pool
    // as the ray dives, so the residents can anticipate the arrival.
    lookAt(out:T.Vector3,lead=0){
      if(elapsed<0||elapsed>=end)return false
      // The witnesses watch the pool of light once the ray is under.
      flight(out,clamp(elapsed+lead,0,touchdown))
      return true
    },
    get elapsed(){return elapsed},
    reset(){elapsed=-1;root.visible=false},
    release(origin=launch,target=pool,since?:number){
      from.copy(origin);to.copy(target)
      for(let i=0;i<3;i++){
        start[i].copy(from)
        start[i].x+=bellPoints[i].x-bellLaunch.x
        start[i].z+=bellPoints[i].z-bellLaunch.z
      }
      bounds.center.lerpVectors(from,to,.5)
      bounds.radius=from.distanceTo(to)*.5+9
      born=since??now
      elapsed=max(0,now-born)
    }
  }
}
