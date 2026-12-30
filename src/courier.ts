import * as T from 'three'
import {Draw, V, at, col, lance, material, vec, type Point} from './shape.ts'
import {clamp, mix, smooth, TAU} from './math.ts'
import {skyPhase} from './atmosphere.ts'
import {distanceFade} from './visibility.ts'
import {courierBends,courierRadius} from './courier-survey.ts'
import type {World,Update} from './world.ts'
import type {Boundaries} from './walk.ts'

const {sin,cos,PI,abs,max,min,hypot,atan2,sqrt}=Math
const rust=0xad431f, honey=0xf09227, sun=0xffcf54, gold=0xffb338, linen=0xffe7ab
const pine=0x154c56, teal=0x278585, ink=0x3e2330, umber=0x713428, ochre=0xbd6134
const link=.824,tongue=.926,rim=.274,hub=.39
const down=V(0,-1,0), ahead=V(0,0,1)
const euler=(x:number,y:number,z:number)=>new T.Quaternion().setFromEuler(new T.Euler(x,y,z,'YXZ'))

// Every link has its own pivot. Build the articulated beetle, load and
// carriage into just two skinned meshes, including the small moving parts.
function rig(root:T.Group){
  const bones:T.Bone[]=[]
  const layers=['paint','sun'].map(kind=>({kind,d:new Draw(),joints:[] as number[],weights:[] as number[]}))
  function joint(name:string,parent:T.Object3D=root,x=0,y=0,z=0){
    const b=new T.Bone()
    b.name=name
    b.position.set(x,y,z)
    parent.add(b)
    bones.push(b)
    return b
  }
  function draw(bone:T.Bone,fn:(d:Draw)=>void,lit=false){
    const {d,joints,weights}=layers[+lit],start=d.count,id=bones.indexOf(bone)
    fn(d)
    for(let k=start;k<d.count;k++){joints.push(id,0,0,0);weights.push(1,0,0,0)}
  }
  function finish(){
    const skeleton=new T.Skeleton(bones,bones.map(()=>new T.Matrix4()))
    for(const {d,joints,weights,kind} of layers){
      const g=d.geometry()
      g.setAttribute('skinIndex',new T.Uint16BufferAttribute(joints,4))
      g.setAttribute('skinWeight',new T.Float32BufferAttribute(weights,4))
      const mesh=new T.SkinnedMesh(g,material(kind==='paint'?'paint':'sun'))
      mesh.bind(skeleton,new T.Matrix4())
      mesh.name=kind==='paint'?'Lantern carrier':'Firelight and eye lights'
      mesh.boundingSphere=new T.Sphere(V(0,.546,0),2.79)
      mesh.castShadow=mesh.receiveShadow=kind==='paint'
      root.add(mesh)
    }
  }
  return {draw,joint,finish}
}
type Rig=ReturnType<typeof rig>

// Paired wing cases. Longitudinal lines, scutes, spiral inlay and painted
// highlights all use the same coordinates, including along the rolled lip.
function carapace(d:Draw){
  d.egg([0,.014,-.082],[.327,.222,.537],0x512e33,20,10)
  for(let i=0;i<4;i++){
    const r=1-.055*i
    d.egg([0,.012,-.127*i],[.331*r,.199*r,.161],i%2?umber:0x713635,15,8)
  }
  const shell=(s:number,u:number,v:number,raise=0)=>{
    const a=u*PI,p=v*PI*.5
    const r=max(0,sin(a))**.861
    const y=.023+.026*sin(PI*u)+.069*u-.026*cos(a*2)
    return V(s*(.005+(.396*r+raise)*cos(p)),y+(.397*r+raise)*sin(p),-.187-.534*cos(a))
  }
  const amber=col(0xe27417),straw=col(0xffbe37),copper=col(0xb43b19)
  const back=(u:number)=>shell(1,u,1)
  d.stroke(Array.from({length:17},(_,j)=>back(j/16)),.012,umber,6,26)
  for(const s of [-1,1]){
    d.sheet(33,18,(u,v)=>shell(s,u,v),(u,v)=>{
      const tone=.26+.55*v+.21*sin(u*19+v*6)*sin(v*13)
      return amber.clone().lerp(straw,tone).lerp(copper,.61*(1-v)**4+.093*cos(37*u+7*v))
    },undefined,s>0)
    for(const [a,b,c] of [[-.096,-.035,ink],[-.035,.004,umber],[.004,.058,sun],[.058,.081,rust]]){
      d.sheet(32,1,(u,v)=>shell(s,u,mix(a,b,v),.005),c)
    }
    for(let j=0;j<4;j++){
      const edge=(u:number)=>.766+.062*j+.056*sin(u*PI*1.54+.31*j)
      d.sheet(24,1,(u,v)=>{
        const t=.084+u*(.775-j*.032)
        return shell(s,t,edge(t)+v*.015*sin(PI*u),.004)
      },j%2?0xe38728:0xffcb62)
    }
    // Two turns of sapwood grain, darker under the broad brush mark.
    for(const [shade,width,offset] of [[0xb24e1c,.087,.006],[0xffbc42,.061,.012],[0xffdc75,.028,.016]]){
      d.sheet(59,2,(u,v)=>{
        const a=TAU*1.76*u+.8,r=.024+.968*u+width*(2*v-1)*sin(PI*u)**.54
        return shell(s,.495+.188*r*cos(a),.394+.32*r*sin(a),offset)
      },shade)
    }
    for(let j=0;j<5;j++){
      d.sheet(12,2,(u,v)=>shell(s,.253+j*.071+u*.13,
        .816+.061*sin(3.75*u+.8*j)+.027*sin(PI*u)*(2*v-1),.011),j%2?0xffdc79:linen)
    }
    for(const [u,v,r] of [[.218,.364,.025],[.23,.467,.014],[.195,.461,.008],[.709,.281,.018],[.711,.361,.009]]){
      const p=shell(s,u,v,.005)
      d.egg(p,[r*.57,r,r],sun,7,4)
    }
  }
  // A stitched harness fits over the front of both plates. The paired
  // traces meet at a single pivot, leaving room for the rear legs.
  const belt=(u:number,v:number)=>{
    const z=.132+.094*(v-.5)+.023*sin(PI*u)
    const t=Math.acos(-(z+.187)/.534)/PI
    return shell(u<.5?-1:1,t,1-abs(2*u-1)*1.023,.018)
  }
  d.sheet(28,3,belt,(u,v)=>v<.2||v>.83?pine:teal)
  for(const v of [0,1])d.stroke(Array.from({length:15},(_,i)=>belt(i/14,v)),.009,umber,5,21)
  for(let j=0;j<14;j++){
    const stitch=(t:number)=>belt((j+t)/14,.28).add(V(-cos((j+t)*PI/14)*.004,sin((j+t)*PI/14)*.003,0))
    d.stroke([stitch(.22),stitch(.68)],.0039,linen,4,1)
  }
  for(const s of [-1,1]){
    const ring=V(.367*s,.075,.131)
    d.egg(ring,[.038,.083,.093],pine,9,6)
    d.ring([s*.394,.075,.131],[1,0,0],.067,.01,gold,18,5)
    d.egg([.401*s,.075,.131],[.014,.032,.032],sun,8,5)
    const trace:Point[]=[[.39*s,.066,.12],[.424*s,.045,-.151],[.361*s,.031,-.53],[.214*s,.038,-.737],[0,.026,-link]]
    d.stroke(trace,[.029,.023,.019,.022],pine,7,17)
    d.stroke(trace.map(p=>vec(p).add(V(0,.016,0))),.008,linen,5,16)
    for(const z of [-.426,-.45])d.ring([.39*s,.037,z],[s*.37,0,1],.024,.006,gold,9,4)
  }
  d.egg([0,.026,-link],[.041,.044,.041],gold,11,7)
}

function leafEar(d:Draw,s:number){
  const root:Point=[0,.239,.039]
  d.stroke([[0,-.01,0],[s*.007,.104,.031],root],[.018,.012,.01],umber,7,9)
  d.egg(root,[.021,.024,.022],0xb6c438,7,4)
  const leaf=(u:number,v:number)=>{
    const half=.112*sin(u**.868*PI)**.78
    return V(s*(.341*u+.017*sin(PI*u)),.242+.056*u+.084*sin(PI*u)+half*(.62*v-.226*abs(v)),
      .039-.064*u+half*v*.836)
  }
  const green=col(0x71af26),tip=col(0xe6f55a)
  d.sheet(13,6,(u,v)=>leaf(u,2*v-1),(u,v)=>green.clone().lerp(tip,.29+.64*u).multiplyScalar(.79+.41*v),undefined,s<0)
  d.stroke(Array.from({length:9},(_,i)=>leaf(i/8,0)),[.009,.006,.001],0xe5df68,5,14)
  for(const sign of [-1,1])for(const q of [.133,.316,.51,.678]){
    const vein=[0,.28,.57,.85].map(v=>leaf(q+.213*v,sign*v))
    d.stroke(vein,[.0037,.001],0xacbf46,3,3)
  }
}

function expression(g:Rig,body:T.Bone){
  const head=g.joint('Look',body,0,.142,.382)
  const charm=g.joint('Bell',body,0,-.015,.431)
  g.draw(body,d=>{
    d.egg([0,.159,.271],[.302,.259,.263],(u,v)=>v>.29?honey:rust,20,11)
    d.ring([0,.145,.383],[0,0,1],.242,.042,pine,24,7)
    d.ring([0,.145,.4],[0,0,1],.25,.022,teal,24,6)
  })
  g.draw(charm,d=>{
    d.ring([0,-.026,0],[0,0,1],.032,.008,gold,11,5)
    d.egg([0,-.091,0],[.051,.052,.051],sun,10,7)
    d.ring([0,-.091,0],[0,1,0],.052,.006,ochre,13,4)
    d.egg([0,-.114,.044],[.013,.012,.006],umber,6,4)
  })
  g.draw(head,d=>{
    const apricot=col(0xf3962d),peach=col(0xffce6d)
    d.egg([0,.035,.083],[.279,.234,.267],(u,v)=>apricot.clone().lerp(peach,.34+.31*cos(PI*2*v)),26,15,
      undefined,p=>{p.x*=1-.167*p.y;p.z-=.136*p.y})
    d.egg([0,-.047,.266],[.173,.098,.104],0xffc36a,18,9)
    d.stroke([[-.057,-.045,.363],[0,-.068,.367],[.057,-.045,.363]],[.004,.008,.004],ink,6,11)
    for(const s of [-1,1]){
      const q=euler(.065,s*.721,0)
      d.egg([s*.184,-.041,.278],[.052,.022,.011],0xe26b36,10,5,q)
      for(let i=0;i<3;i++)d.egg([s*(.167+.018*i),-.038+.007*(i%2),.31-.017*i],[.005,.005,.005],linen,6,4)
      d.egg([s*.107,.184,.266],[.03,.013,.009],sun,8,4,euler(-.45,.39*s,.08*s))
      d.egg([s*.041,-.01,.359],[.007,.006,.006],ochre,6,3)
    }
  })
  const ears=[-1,1].map(s=>{
    const leaf=g.joint('Sprout',head,s*.099,.239,.031)
    const socket=g.joint('Socket',head,s*.171,.087,.267)
    socket.rotation.y=s*.624
    const eye=g.joint('Button eye',socket)
    const lid=g.joint('Lid',socket)
    g.draw(leaf,d=>leafEar(d,s))
    g.draw(lid,d=>{
      d.stroke([[-.078,-.019,.01],[-.051,.008,.022],[0,.03,.031],[.051,.008,.022],[.078,-.019,.01]],
        [.006,.011,.014,.011,.006],ink,7,10)
    })
    g.draw(eye,d=>{
      d.egg([0,0,-.024],[.106,.124,.053],0xe88b26,16,9)
      d.egg([0,.002,0],[.093,.114,.054],0x251928,20,12)
      d.egg([0,-.021,.011],[.082,.085,.048],(u,v)=>v<.39?0x815548:0x302239,16,10)
      d.egg([0,.009,.03],[.065,.081,.039],0x131528,16,10)
    })
    g.draw(eye,d=>{
      d.egg([-.021,.044,.063],[.024,.031,.008],0xfffdf2,11,7)
      d.egg([.031,.002,.066],[.011,.012,.004],0xffebb7,8,4)
      d.egg([.017,-.065,.052],[.019,.007,.005],0xffc973,8,4)
    },true)
    return {s,leaf,eye,lid}
  })
  return {head,charm,ears}
}

// Soft shoes with a split toe, glossy knees and hard upper leg covers.
function legs(g:Rig){
  const result=[]
  for(let i=0;i<3;i++)for(const s of [-1,1]){
    const upper=g.joint('Thigh'),lower=g.joint('Shin'),foot=g.joint('Cloven toe')
    g.draw(upper,d=>{
      d.egg([0,0,0],[.071,.071,.071],ink,8,5)
      d.stroke([[0,0,0],[0,-.132,0],[0,-.288,0]],[.048,.061,.054,.029],
        (u,v)=>v>.75?umber:v<.13?ink:v>.59?gold:ochre,9,10)
    })
    g.draw(lower,d=>{
      d.egg([0,0,0],[.047,.049,.048],ink,9,6)
      d.stroke([[0,-.02,0],[0,-.18,0],[0,-.334,0]],[.035,.04,.051,.026,.021],
        (u,v)=>v<.12||v>.7?ink:v<.58?umber:gold,8,9)
    })
    g.draw(foot,d=>{
      d.egg([0,-.019,.015],[.047,.034,.057],ink,8,5)
      for(const q of [-1,1]){
        d.stroke([[q*.012,-.013,.025],[q*.031,-.028,.071],[q*.044,-.045,.094]],[.026,.019,.004],umber,6,4)
      }
    })
    const span=1-i
    result.push({s,upper,lower,foot,hip:V(s*(i===1?.269:.205),-.061,.282*span-.05),
      x:(i===1?.478:.408)*s,z:span*.456-.024,phase:((s>0?i:i+1)%2)*.5+.039*i})
  }
  return result
}

function wheel(d:Draw,s:number){
  const normal=V(1,0,0)
  d.ring([0,0,0],normal,rim-.02,.02,ink,26,6)
  d.ring([0,0,0],normal,rim-.054,.027,ochre,26,7)
  d.ring([.026*s,0,0],normal,rim-.045,.008,gold,24,4)
  for(let i=0;i<10;i++){
    const a=TAU*i/10,y=cos(a),z=sin(a)
    d.stroke([[0,0,0],[0,.19*y,.19*z],[0,.226*y,.226*z]],[.024,.014,.019],i%2?0xde8d49:0xf6b363,6,3)
    d.egg([s*.032,.217*y,.217*z],[.006,.01,.01],ink,5,3)
  }
  d.stroke([[-.044,0,0],[.044,0,0]],.072,teal,13,1)
  d.egg([s*.044,0,0],[.028,.057,.057],gold,9,6)
  d.egg([s*.069,0,0],[.013,.022,.022],umber,7,4)
}

function bed(d:Draw){
  d.stroke([[-.437,0,0],[.437,0,0]],.046,ink,8,2)
  for(const s of [-1,1]){
    d.beam([.22*s,.029,-.424],[.22*s,.029,.385],.065,.068,umber)
    for(const z of [-.409,.367]){
      d.beam([s*.294,.066,z],[s*.363,.417,z],.042,.045,ochre)
      d.egg([s*.363,.422,z],[.035,.033,.034],gold,7,4)
    }
    for(let j=0;j<3;j++){
      const y=.16+.089*j,x=(.291+.018*j)*s
      d.beam([x,y,-.446],[x,y,.397],.034,.079,[0x9d492b,0xcb7431,0xe49543][j])
      for(const z of [-.406,.371]){
        d.egg([x+.048*s,y,z],[.009,.011,.011],umber,6,3)
      }
    }
    d.beam([.337*s,.385,-.442],[.337*s,.385,.404],.046,.029,pine)
    for(const z of [-.371,.329])for(let j=0;j<3;j++)
      d.ring([.355*s,.367+j*.018,z],[.17*s,1,0],.035,.009,linen,9,4)
  }
  for(let i=-2;i<=2;i++)d.beam([i*.113,.091,-.43],[i*.113,.091,.377],.11,.043,i%2?0xd87c39:ochre)
  for(const z of [-.419,.369]){
    for(let j=0;j<3;j++){
      const y=.16+.089*j,x=.288+.018*j
      d.beam([-x,y,z],[x,y,z],.034,.078,j===2?teal:0xbc6135)
    }
  }
  // Small leaf maker's mark carved into the tailgate.
  for(const s of [-1,1])lance(d,[0,.29,-.446],[.109*s,.37,-.447],.033,[0,.01,-.006],[0,0,1],gold,linen,5)
}

function produce(d:Draw){
  const basket=V(-.129,.123,-.157)
  d.stroke([basket,[-.129,.415,-.157]],[.124,.176,.168],0xa44b25,14,4)
  for(let j=0;j<7;j++){
    d.ring([-.129,.182+.04*j,-.157],[0,1,0],.141+.025*sin(PI*j/8),.014,j%2?0xfcc571:0xdf9145,15,4)
  }
  for(let j=0;j<12;j++){
    const x=sin(TAU*j/12),z=cos(TAU*j/12)
    d.stroke([[-.129+x*.14,.166,-.157+z*.14],[-.129+x*.169,.358,-.157+z*.169],[-.129+x*.166,.417,-.157+z*.165]],
      .01,linen,4,4)
  }
  // Rosy orchard bulbs with three folded, blue-green calyx leaves.
  for(let j=0;j<9;j++){
    const a=j*TAU/5+(j<5?0:.583),r=j<5?.116:j===8?0:.072
    const p=V(-.129+r*sin(a),j<5?.444:j===8?.607:.532,-.157+r*cos(a))
    d.egg(p,[.073,.085,.071],(u,v)=>v>.56?0xff8b46:0xe64633,9,7,undefined,
      p=>{p.x*=1-p.y;p.z*=1-p.y})
    for(let k=0;k<3;k++){
      const t=a+TAU*k/3
      lance(d,p.clone().add(V(0,.071,0)),p.clone().add(V(.07*sin(t),.064,.079*cos(t))),
        .024,[0,.033,0],[0,1,0],pine,0xa2cc44,3)
    }
    d.egg(p.clone().add(V(0,.081,0)),[.013,.025,.011],umber,5,4)
  }
  // A seedling for the glass garden, nested in a bound clay jar.
  d.stroke([[.121,.123,.162],[.121,.324,.162],[.121,.46,.162]],[.102,.162,.158,.132],0xc4562a,14,6)
  d.ring([.121,.459,.162],[0,1,0],.133,.02,0xf49b52,15,6)
  d.egg([.121,.452,.162],[.128,.031,.124],umber,11,4)
  // Two wrapped packets and a sealed letter tied in a red delivery sash.
  for(let j=0;j<2;j++){
    const y=.242+j*.194
    d.beam([.185,y,-.343],[.185,y,-.045],.202,.184,j?linen:teal,[0,1,0],.26)
    d.beam([.185,y,-.348],[.185,y,-.04],.032,.193,j?rust:linen)
    d.beam([.078,y,-.186],[.292,y,-.186],.029,.196,j?rust:linen)
  }
  d.egg([.185,.538,-.182],[.038,.021,.037],rust,9,4)
  d.egg([.185,.557,-.182],[.017,.005,.015],gold,7,4)
  // A little rolled blanket at the front corner, with a bright cuff.
  for(const z of [.106,.243]){
    d.stroke([[-.255,.144,z],[-.179,.544,z]],[.058,.067,.071],z>.2?0x578bb4:pine,10,6)
    d.ring([-.189,.466,z],[.191,1,0],.071,.013,linen,11,5)
    d.ring([-.179,.543,z],[.191,1,0],.043,.011,gold,11,5)
  }
}

function carriage(g:Rig){
  const cart=g.joint('Axle'),bar=g.joint('Drawbar')
  const lamp=g.joint('Firefruit lantern',cart,-.302,.583,-.501)
  const plant=g.joint('Star lily',cart,.121,.466,.162)
  g.draw(cart,d=>{
    bed(d)
    produce(d)
    d.stroke([[-.343,.341,-.416],[-.329,.572,-.419],[-.302,.611,-.46],[-.302,.583,-.502]],
      .018,umber,6,8)
  })
  g.draw(plant,d=>{
    for(let j=0;j<8;j++){
      const a=j*2.395
      const tip=V(.197*cos(a),.046+.061*sin(2*a),.167*sin(a))
      lance(d,V(),tip,.064,[0,.15,0],[0,1,0],0x1b684a,0xbbda43,7)
    }
    const bud=V(.055,.294,.061)
    d.stroke([V(),[-.016,.144,.012],bud],[.012,.011,.008],0x437645,6,9)
    for(let j=0;j<6;j++){
      const a=j*TAU/6,p=bud.clone().add(V(.116*sin(a),.061+.018*sin(a*3),.13*cos(a)))
      lance(d,bud,p,.054,[0,.056,0],[0,1,0],0xed3441,0xffb293,5)
    }
    d.egg(bud.clone().add(V(0,.074,0)),[.043,.032,.043],gold,10,5)
    for(let j=0;j<5;j++){
      const a=TAU*j/5,p=bud.clone().add(V(.034*sin(a),.125,.035*cos(a)))
      d.stroke([bud,p],.004,linen,4,1)
      d.egg(p,[.009,.014,.009],sun,6,4)
    }
  })
  const wheels=[-1,1].map(s=>{
    const wheelBone=g.joint('Spoked wheel',cart,s*hub,0,0)
    g.draw(wheelBone,d=>wheel(d,s))
    return {bone:wheelBone,s}
  })
  g.draw(bar,d=>{
    for(const s of [-1,1]){
      d.stroke([[.238*s,0,.185],[.219*s,.007,.418],[.056*s,.004,.804],[0,0,tongue]],
        [.034,.028,.024,.019],ochre,7,9)
      for(const z of [.412,.444])d.ring([s*(.403-.45*z),.001,z],[s*-.4,0,1],.031,.009,pine,9,4)
    }
    d.beam([-.189,0,.524],[.189,0,.524],.029,.051,umber)
    d.ring([0,0,tongue],[0,1,0],.041,.014,teal,10,5)
  })
  g.draw(lamp,d=>{
    d.ring([0,-.036,0],[0,0,1],.036,.009,ochre,11,4)
    d.ring([0,-.17,0],[0,0,1],.104,.013,umber,18,5)
    const spiral=Array.from({length:24},(_,j)=>{
      const a=TAU*1.61*j/23,r=.009+.097*j/23
      return V(r*cos(a),-.17+r*sin(a),-.079*sqrt(max(0,1-(r/.109)**2)))
    })
    d.stroke(spiral,.007,ochre,5,26)
    for(let j=0;j<9;j++){
      const a=j*TAU/9,x=.112*cos(a),y=.112*sin(a)
      d.stroke([[x,-.17+y,0],[x*.922,-.17+y*.922,-.036],[x*.797,-.17+y*.797,-.047]],.006,ochre,4,4)
    }
    d.egg([0,-.289,0],[.022,.026,.022],gold,7,4)
    d.stroke([[0,-.302,0],[0,-.371,0]],[.017,.039,.034],0xe24932,7,4)
  })
  g.draw(lamp,d=>d.egg([0,-.17,0],[.103,.103,.076],(u,v)=>v>.42?0xffdb62:0xff9e29,15,10),true)
  return {cart,bar,wheels,lamp,plant}
}

function lantern(lamp:T.Bone){
  const d=new Draw(),m=material('sun')
  d.sheet(15,6,(u,v)=>[v*.32*sin(TAU*u),v*.32*cos(TAU*u),0],
    (u,v)=>col(0xff9c35).multiplyScalar((1-v)**2.61))
  m.transparent=true
  m.depthWrite=false
  m.blending=T.AdditiveBlending
  m.forceSinglePass=true
  const glow=d.build(lamp,m,false,false)
  glow.name='Hearthlight'
  glow.position.y=-.17
  return (t:number,eye:T.Vector3)=>{
    const night=smooth(.41,.89,skyPhase.value)
    glow.visible=night>.01
    if(!glow.visible)return
    m.opacity=night*(.55+.024*sin(t*4.11)+.011*sin(t*6.24))
    glow.lookAt(eye)
  }
}

// Rehearse the turn with a non-steering axle before the courier sets out.
// Pull the old axle toward the next hitch, keeping the drawbar rigid. Two
// warm-up laps close the seam. Signed wheel travel includes the turn radius.
function patrol(){
  // West past the market, then east along the reedling paddock.
  const [west,east]=courierBends,knots:T.Vector3[]=[]
  for(const side of [-1,1]){
    const start=side<0?east:west,end=side<0?west:east
    for(let i=0;i<4;i++)knots.push(V(mix(start.x,end.x,i/4),0,start.z+side*courierRadius))
    for(let i=0;i<6;i++){
      const angle=PI*i/6
      knots.push(V(end.x+side*courierRadius*sin(angle),0,end.z+side*courierRadius*cos(angle)))
    }
  }
  const path=new T.CatmullRomCurve3(knots,true)
  path.arcLengthDivisions=900
  const n=480,points=path.getSpacedPoints(n),length=path.getLength()
  const samples:{x:number,z:number,fx:number,fz:number,ax:number,az:number,dx:number,dz:number,travel:number,spin:number}[]=[]
  let ax=0,az=0,dx=0,dz=0,travel=0,spin=0
  for(let j=0;j<=n*3;j++){
    const i=j%n,{x,z}=points[i]
    const direction=points[(i+1)%n].clone().sub(points[(i+n-1)%n]).normalize()
    const fx=direction.x,fz=direction.z,tx=x-link*fx,tz=z-link*fz
    const v=hypot(tx-ax,tz-az),px=(tx-ax)/v,pz=(tz-az)/v
    if(j>2*n){
      travel+=v-tongue
      spin+=atan2(px*dz-pz*dx,px*dx+pz*dz)
    }
    dx=px;dz=pz
    ax=tx-dx*tongue;az=tz-dz*tongue
    if(j>=n*2)samples.push({x,z,fx,fz,ax,az,dx,dz,travel,spin})
  }
  function sample(distance:number){
    const laps=Math.floor(distance/length),f=(distance/length-laps)*n,i=min(n-1,Math.floor(f))
    const a=samples[i],b=samples[i+1],u=f-i
    return {x:mix(a.x,b.x,u),z:mix(a.z,b.z,u),fx:mix(a.fx,b.fx,u),fz:mix(a.fz,b.fz,u),
      ax:mix(a.ax,b.ax,u),az:mix(a.az,b.az,u),dx:mix(a.dx,b.dx,u),dz:mix(a.dz,b.dz,u),
      travel:mix(a.travel,b.travel,u)+travel*laps,spin:mix(a.spin,b.spin,u)+spin*laps}
  }
  return {length,sample,firstStop:east.x-west.x}
}
type Route=ReturnType<typeof patrol>
type Pose=ReturnType<Route['sample']>
type Disc={x:number,z:number,r:number}

function clearance(bounds:Boundaries){
  const discs=[.317,.429,.239,.472,.361,.361].map(r=>({x:0,z:0,r}))
  const probes=discs.map(d=>({...d})),own=new Set(discs)
  bounds.outside.push(...discs)
  function set(d:Disc[],p:Pose){
    for(let j=0;j<3;j++){
      const z=j===0?.478:j===1?-.097:-.679
      d[j].x=p.x+z*p.fx
      d[j].z=p.z+z*p.fz
      const end=j===0?0:j===1?.261:-.31
      d[j+3].x=p.ax+end*p.dx
      d[j+3].z=p.az+end*p.dz
    }
  }
  function probe(p:Pose,visitor:T.Vector3,solids=false){
    set(probes,p)
    let clearance=20
    for(const {x,z,r} of probes){
      clearance=min(clearance,hypot(x-visitor.x,z-visitor.z)-r)
      if(!solids)continue
      if(bounds.rock(x,z,r))return 0
      for(const other of bounds.outside){
        if(abs(x-other.x)>r+other.r||own.has(other))continue
        if((x-other.x)**2+(z-other.z)**2<(r+other.r)**2)return 0
      }
      for(const other of bounds.legs)if((x-other.x)**2+(z-other.z)**2<(r+other.r)**2)return 0
    }
    return clearance
  }
  return {probe,place:(p:Pose)=>set(discs,p)}
}

function tread(w:World,g:Rig,body:T.Bone,root:T.Group,route:Route){
  const joints=legs(g)
  const axis=V(),pole=V(),origin=V(),knee=V(),from=V(),to=V()
  function linkBone(b:T.Bone,p:T.Vector3,q:T.Vector3,l:number){
    b.position.copy(p)
    axis.subVectors(q,p)
    b.scale.y=axis.length()/l
    b.quaternion.setFromUnitVectors(down,axis.normalize())
  }
  function spot(target:T.Vector3,d:number,x:number,z:number){
    const p=route.sample(d)
    target.set(p.x+z*p.fx+x*p.fz,0,p.z+z*p.fz-x*p.fx)
    return p
  }
  return (stride:number,motion:number,yaw:number)=>{
    for(const leg of joints){
      const {s,x,z,phase,upper,lower,foot}=leg
      // Alternate tripods. Both footholds are sampled in the fixed world
      // frame so a planted foot stays put through turns, stops and nods.
      const a=stride+phase,k=Math.floor(a),swing=smooth(.571,1,a-k)
      const mark=(k-phase+.2855)*.426
      const start=spot(from,mark,x,z),end=spot(to,mark+.426,x,z)
      const lift=sin(PI*swing)*motion
      const ankle=foot.position.lerpVectors(from,to,swing)
      ankle.x+=s*.039*lift*cos(yaw)
      ankle.z-=s*.039*lift*sin(yaw)
      const y=w.ground(ankle.x,ankle.z)
      const heading=atan2(mix(start.fx,end.fx,swing),mix(start.fz,end.fz,swing))+s*(1.017-z*1.45)
      const slope=w.ground(ankle.x+.088*sin(heading),ankle.z+.088*cos(heading))-y
      ankle.y=y+.048+.106*lift
      ankle.sub(root.position)
      foot.rotation.set(.213*lift-atan2(slope,.088),heading,s*.088*lift,'YXZ')
      origin.copy(leg.hip).applyQuaternion(body.quaternion).add(body.position)
      axis.subVectors(ankle,origin)
      const dist=max(.001,axis.length()),reach=min(.616,dist)
      axis.divideScalar(dist)
      pole.set(s,.31,z*.57).applyQuaternion(body.quaternion)
      pole.addScaledVector(axis,-pole.dot(axis)).normalize()
      const along=(.288**2-.334**2+reach**2)/(2*reach)
      knee.copy(origin).addScaledVector(axis,along*dist/reach).addScaledVector(pole,sqrt(max(.001,.288**2-along**2)))
      linkBone(upper,origin,knee,.288)
      linkBone(lower,knee,ankle,.334)
    }
  }
}

export function courier(w:World,bounds:Boundaries):Update {
  const root=at(w.root)
  root.name='Orchard courier'
  const g=rig(root),body=g.joint('Honey shell')
  g.draw(body,carapace)
  const {head,charm,ears}=expression(g,body)
  const {cart,wheels,lamp,bar,plant}=carriage(g)
  const glow=lantern(lamp)
  const route=patrol(),area=clearance(bounds),step=tread(w,g,body,root,route)
  g.finish()
  const fade=distanceFade(root,36,51,false,true)

  let distance=.331,speed=0,rest=0,stop=route.firstStop,market=true
  let pet=0,focused=false,gaze=0,lift=0
  const hitch=V(),offset=V(),spark=V()
  w.addAction({
    anchor:head,reach:2.76,radius:.309,
    focus:on=>{focused=on},
    use:()=>{
      if(pet>1.1)return
      pet=1.869
      w.sound('pet',head.getWorldPosition(spark))
    }
  })
  function update(t:number,dt:number,eye:T.Vector3){
    dt=clamp(dt,0,.084)
    pet=max(0,pet-dt)
    rest=max(0,rest-dt)
    const here=route.sample(distance)
    const gap=min(area.probe(here,eye),area.probe(route.sample(distance+.322),eye,true))
    const steer=abs(here.dx*here.fz-here.dz*here.fx)
    const cruise=.774-.211*steer+.032*sin(t*2.26)
    const target=pet>.16||rest>0?0:min(cruise,sqrt(2.8*max(0,stop-distance)))*smooth(.483,.979,gap)
    speed+=clamp(target-speed,-dt*2.13,dt*1.14)
    const progress=min(speed*dt,stop-distance)
    if(area.probe(route.sample(distance+progress),eye,true)>.228)distance+=progress
    else speed=0
    if(distance>=stop-.00001){
      speed=0
      rest=market?2.84:1.51
      stop+=route.length*.5
      market=!market
    }
    const p=route.sample(distance)
    area.place(p)
    const {x,z,fx,fz,ax,az,dx,dz}=p
    root.position.set(x,w.ground(x,z),z)
    const deltaX=eye.x-x,deltaZ=eye.z-z
    const far=hypot(deltaX,deltaZ)
    if(!fade(far))return
    const yaw=atan2(fx,fz),stride=distance/.426,motion=smooth(.011,.559,speed)
    const cycle=TAU*stride,breath=sin(2.87*t)
    const bounce=sin(cycle*2-.72)*motion
    const joy=smooth(0,.32,pet)*smooth(1.869,1.64,pet)
    const fore=w.ground(x+.344*fx,z+.344*fz),aft=w.ground(x-.344*fx,z-.344*fz)
    const right=w.ground(x+.281*fz,z-.281*fx),left=w.ground(x-.281*fz,z+.281*fx)
    const slope=-atan2(fore-aft,.688),tilt=atan2(right-left,.562)
    body.position.y=.391+.011*bounce+.009*breath+.014*joy*sin(11*t)
    body.rotation.set(slope+.033*motion*sin(cycle*2),yaw+.024*sin(cycle)*motion,
      tilt+.048*motion*cos(cycle-.36),'YXZ')
    step(stride,motion,yaw)

    const attention=smooth(4.4,1.42,far)
    const bearing=atan2(deltaX*fz-deltaZ*fx,deltaX*fx+deltaZ*fz)
    const response=1-Math.exp(-6.4*dt)
    gaze+=(clamp(bearing,-.619,.619)*attention*smooth(-1,-.419,cos(bearing))-gaze)*response
    lift+=((attention*.257+(focused?.084:0)+joy*.134)-lift)*response
    head.rotation.set(-lift-.042*bounce+.036*breath+.128*joy*sin(t*9),
      gaze+.046*sin(1.54*t),-.116*gaze+.105*joy*sin(5*t),'YXZ')
    charm.rotation.set(.22+.29*motion*sin(cycle*2+.45),0,.19*sin(cycle)*motion+.33*joy*cos(14*t))
    const blink=min(smooth(.013,.108,abs(t%4.372-1.16)),smooth(.021,.106,abs(t%7.712-5.65)))
    for(const {s,eye,leaf,lid} of ears){
      const open=blink*(1-joy)
      eye.scale.set(.58+.42*open,.01+.99*open,.243+.757*open)
      eye.position.z=(open-1)*.042
      lid.scale.setScalar(.001+.999*smooth(.52,.16,open))
      const flick=sin(t*3.24+s)+.67*sin(t*6.35+s*.718)
      leaf.rotation.set(-.23-.239*motion+.105*flick+.31*joy*sin(11*t+s),
        s*.112+.128*cos(t*4.36+s),s*(-.137+.064*flick-.06*attention+.096*bounce+.16*joy-.19*joy*cos(9*t)))
    }

    const l=w.ground(ax-hub*dz,az+hub*dx),r=w.ground(ax+hub*dz,az-hub*dx)
    cart.position.set(ax-x,(l+r)*.5+rim-.008-root.position.y,az-z)
    cart.rotation.set(0,atan2(dx,dz),Math.asin(clamp((r-l)/(2*hub),-.6,.6)),'YXZ')
    for(const {s,bone} of wheels)bone.rotation.x=(p.travel-s*hub*p.spin)/rim
    bar.position.copy(cart.position).add(offset.set(0,.047,0).applyQuaternion(cart.quaternion))
    hitch.set(0,.026,-link).applyQuaternion(body.quaternion).add(body.position).sub(bar.position)
    bar.scale.z=hitch.length()/tongue
    bar.quaternion.setFromUnitVectors(ahead,hitch.normalize())
    lamp.rotation.set(-.171+.129*motion*sin(cycle*.79),.143*sin(t*1.68),.066*sin(t*2.24)+.201*motion*sin(cycle*.5))
    plant.rotation.set(.088*sin(3.84*t)+.127*motion*cos(cycle),0,.05*sin(4.24*t+.36)+.109*motion*sin(cycle))
    glow(t,eye)
  }
  update(0,0,w.camera.position)
  return update
}
