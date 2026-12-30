import * as T from 'three'
import {Fabric} from './fabric.ts'
import {localForce} from './dynamics.ts'
import {Draw,at,col,tint,V,vec,type Point} from './shape.ts'
import {TAU,smooth,mix,clamp,random} from './math.ts'
import {HOME,home} from './map.ts'
import {skyPhase,atmosphere} from './atmosphere.ts'
import type {World,Update} from './world.ts'

const {sin,cos,PI,abs,sqrt,exp}=Math
const cedar=0x914532,rind=0x672e24,umber=0x51282b,brass=0xffb845,peel=0xffebac,red=0xf63b2e
const top=V(0,1,0),front=V(0,0,1)
const flagpole=V(1.858,3.553,-2.127), chimney=V(.995,4.712,-.612)

function crown(g:Draw,trim:Draw,light:Draw){
  const foot=flagpole.clone().add(V(0,-.57,0))
  const head=flagpole.clone().add(V(0,1.219,0))
  g.stroke([foot,flagpole,head],[.105,.068,.041],cedar,11,7)
  for(const f of [.16,.62,.92,.96]){
    const p=foot.clone().lerp(head,f)
    trim.ring(p,top,.082,.027,brass,12,6)
  }
  trim.egg(head,[.096,.126,.093],brass,12,8)
  light.egg(head.clone().add(V(0,.119,0)),[.036,.061,.033],peel,7,5)

  // A fluted breathing tube. The edge is made of overlapping shell
  // segments instead of masonry. Glowing pollen gathers inside at dusk.
  const place=(t:number)=>chimney.clone().add(V(.171*(1-t),-1.475*(1-t),.079*sin(t*PI)))
  g.stroke([place(0),place(.59),place(1)],[.554,.398,.319,.369],rind,19,9)
  for(let j=0;j<4;j++){
    const n=7+j%2
    for(let i=0;i<n;i++){
      const a=(i+.45*(j%2))*TAU/n
      const p=place(.305+j*.178)
      const r=.351+.061*cos(.88*j)
      g.sheet(6,6,(u,v)=>{
        const t=a+TAU/n*(u-.5)*1.014-.119*v
        const d=r+.032*sin(PI*v)+.058*sin(PI*u)
        return p.clone().add(V(d*cos(t),.317*v-.149+.046*sin(t*3.),d*sin(t)))
      },(u,v)=>col(j%2?0xb66433:0xa4512c).lerp(col(0xffdc86),v*.65+.146*sin(PI*u)))
    }
  }
  g.ring(place(.947),top,.376,.082,rind,24,9)
  trim.ring(place(.993),top,.439,.083,0xd08036,26,9)
  trim.ring(place(1.038),top,.44,.041,brass,30,8)
  light.egg(chimney,[.296,.054,.295],0xffc567,18,6)
}

// Cut the pennant to fit the mast. Wind acts along the cloth while the
// pole stays rigid. The leeward edge clears the raised shell.
function pennant(room:T.Group){
  const rest=(u:number,v:number)=>V(.052+1.98*u-.16*u**4*(1-Math.abs(2*v-1)),.502*v*(1-.372*u)-.305*u,-.887*u+.063*u*sin(11.8*u))
  const flag=new Fabric(room,23,7,rest,(u,v)=>u===0,(u,v)=>{
    const band=(v===0||v===1||u<.031||u>.98)
    const color=col(band?0xffbf47:red)
    if(u<.19&&u>.079&&v>.28&&v<.72&&abs(u-.124)*5+abs(v-.5)<.285)color.setHex(peel)
    return color.multiplyScalar(.87+.16*cos(v*PI*3.113-.647))
  })
  flag.mesh.name='Breeze pennant'
  flag.mesh.position.copy(flagpole).add(V(0,.473,0))
  const contact=(p:T.Vector3,u:number,v:number)=>{
    if(u===0)return
    p.y=Math.max(p.y,-.802-u*.48)
    p.x=Math.max(.079+u*.618,p.x)
  }
  return (t:number,dt:number)=>{
    const a=localForce(flagpole.x,flagpole.z)
    const c=cos(HOME.angle),s=sin(HOME.angle)
    const wind=26+6*sin(t*1.04)
    const across=clamp(10*(-s+.22*c),-7,7)
    flag.advance(t,dt,(f,u,v,clock)=>{
      const gust=clock*4.5-11*u+.63*v
      f.set(a.x+wind+.39*across,a.y+4+9.7*sin(gust)+4.73*sin(gust*.63+2),
        a.z-12+across+21.2*sin(gust+1.8)+7.19*cos(gust*.42+4.6))
    },contact)
  }
}
// The vent exhales successive soft banks. Each curl remembers its launch
// point while the house walks on. One draw, four small lobes per bank.
function exhale(w:World){
  const banks=19
  const puffs=new T.InstancedMesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({
    transparent:true,depthWrite:false,
    uniforms:{uHour:skyPhase},
    vertexShader:`
      varying vec2 puff; varying float age;
      void main(){
        vec4 centre=viewMatrix*vec4(instanceMatrix[3].xyz,1.);
        centre.xy+=position.xy*vec2(instanceMatrix[0][0],instanceMatrix[1][1]);
        puff=position.xy;
        age=instanceMatrix[2][2];
        gl_Position=projectionMatrix*centre;
      }`,
    fragmentShader:`
      ${atmosphere}
      varying vec2 puff; varying float age;
      void main(){
        float r=length(puff)+.039*cos(11.3*puff.y+42.*age)+.061*sin(8.*puff.x-18.*age+2.*sin(5.*puff.y));
        float edge=1.-smoothstep(.78,.949,r);
        float glow=.57*puff.y-.36*puff.x+.7*(1.-r);
        float n=nightAmount();
        vec3 c=mix(vec3(.714,.573,.466),vec3(1.,.976,.887),smoothstep(-.04,.055,glow));
        c=mix(c,vec3(.32,.599,.927),n*.71);
        gl_FragColor=vec4(c,edge*.454*(1.-smoothstep(.134,.879,age)));
        #include <colorspace_fragment>
      }`
  }),banks*4)
  puffs.frustumCulled=false
  puffs.name='The breath of the house'
  w.root.add(puffs)
  const shells=Array.from({length:banks},()=>({launch:V(),k:-5}))
  const matrix=new T.Matrix4()
  return (t:number)=>{
    const [x,z]=home.global(chimney.x,chimney.z),y=HOME.y+chimney.y
    for(let i=0;i<banks;i++){
      const p=t*.211+i/banks,k=Math.floor(p),age=p-k
      const shell=shells[i]
      if(k!==shell.k){
        shell.k=k
        shell.launch.set(x,y,z)
      }
      const turn=2.35*(i+k*.77)+age*7.3
      const r=(.258+.537*age)*smooth(0,.07,age)
      const dx=age*(-2.76+.39*sin(turn))+.19*sin(14*age+t*.89)*smooth(0,.29,age)
      const dy=age*3.95+.16*age*cos(turn)
      const dz=age*(.379*cos(turn)+.509)
      for(let j=0;j<4;j++){
        const f=j*1.77+turn*.7,s=j===0?r:r*.668
        matrix.makeScale(s,.953*s,age)
        matrix.setPosition(shell.launch.x+dx+.579*r*sin(f),shell.launch.y+dy+.489*r*cos(f),shell.launch.z+dz+.566*r*cos(2*f))
        puffs.setMatrixAt(i*4+j,matrix)
      }
    }
    puffs.instanceMatrix.needsUpdate=true
  }
}

function chimes(room:T.Group,fixing:Draw){
  const pos:Point[]=[[-3.849,2.259,-2.828],[3.748,2.279,-2.824],[.91,4.813,3.812],[-3.61,2.427,3.116],[3.67,2.441,3.118]]
  const hanging=pos.map((a,k)=>{
    const charm=at(room,a)
    const d=new Draw()
    const point=vec(a)
    fixing.stroke([point.clone().add(V(0,.172,.0)),point],.059,brass,9,3)
    d.stroke([[-.152,0,0],[0,-.021,0],[.152,0,0]],.025,brass,8,6)
    for(let i=0;i<3;i++){
      const length=.432+.486*abs(i-1)+.093*sin(k+4.7*i)
      const start=V((i-1)*.11,0,0),end=V((i-1)*.314,-length,.061*sin(2*i))
      d.stroke([start,end],.014,0x844327,5,1)
      d.egg(end,[.061,.067,.061],red,8,6)
      d.ring(end,top,.057,.011,brass,9,5)
      const r=i===1?.127:.182
      d.sheet(30,7,(u,v)=>{
        const a=u*TAU
        const width=r*(.084+.83*sin(v*1.51)+.094*cos(a*9))
        return end.clone().add(V(width*cos(a),-v*r*1.32,width*sin(a)))
      },(u,v)=>col(0xf9854b).lerp(col(0xffefbe),.42+.38*v+.17*cos(u*TAU*9)))
      d.egg(end.clone().add(V(0,-r*1.424,0)),[.049,.079,.053],0xfac864,9,6)
    }
    d.build(charm,'paint',false)
    return {charm,u:0,v:0}
  })
  return (t:number,dt:number)=>{
    const count=Math.ceil(dt*96),h=count?dt/count:0
    for(let i=0;i<hanging.length;i++){
      const m=hanging[i],r=m.charm.rotation
      const a=localForce(m.charm.position.x,m.charm.position.z)
      // A constrained fork hung from a single joint. Gravity, gust,
      // damping and the acceleration of the roof all act on the bells.
      for(let j=0;j<count;j++){
        const k=t-dt+h*j
        const wind=.816+.91*sin(2.1*k+i)+.545*sin(3.63*k+.913*i)
        m.u+=h*((a.y*sin(r.x)-(a.z-.386*wind)*cos(r.x))/.871-1.472*m.u)
        m.v+=h*((a.y*sin(r.z)+(a.x+wind)*cos(r.z))/.877-1.364*m.v)
        r.x=clamp(r.x+h*m.u,-.261,.273)
        r.z=clamp(r.z+h*m.v,-.37,.395)
      }
    }
  }
}
export function finery(w:World,room:T.Group):Update{
  const g=new Draw(),trim=new Draw(),light=new Draw()
  crown(g,trim,light)
  const swing=chimes(room,trim)
  g.build(room,'wood')
  trim.build(room,'paint',false)
  light.build(room,'sun',false)
  const wave=pennant(room),drift=exhale(w)
  return (t,dt)=>{wave(t,dt);drift(t);swing(t,dt)}
}
