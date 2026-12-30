import * as T from 'three'
import {weaver} from './weaver.ts'
import {groveHorizon} from './grove-horizon.ts'
import {distanceFade} from './visibility.ts'
import {at,col,Draw,lance,material,tint,V,type Hue} from './shape.ts'
import {oval,rosette} from './botany.ts'
import {clamp,mix,random,smooth,TAU} from './math.ts'
import type {Boundaries} from './walk.ts'
import type {World,Update} from './world.ts'

const {abs,cos,sin,PI,hypot,max}=Math
const hubX=32.65,hubZ=-46.45
const up=V(0,1,0),across=V(1,0,0)
const cream=0xffedc3,silk=0xfff5da,amber=0xf7b04c,clay=0xc65031,rust=0x9e3f28
const pine=0x155956,jade=0x35ac94,indigo=0x25335a,bark=0x763c2b
const curve=(n:number,fn:(v:number)=>T.Vector3)=>Array.from({length:n+1},(_,i)=>fn(i/n))
const add=(a:T.Vector3,x:number,y:number,z:number)=>a.clone().add(V(x,y,z))
const grad=(a:Hue,b:Hue,v:number)=>col(a).lerp(col(b),clamp(v))
const rot=(a:number,b:number,c:number)=>new T.Quaternion().setFromEuler(new T.Euler(a,b,c,'YXZ'))
type Plant={root:T.Vector3,size:number,turn:number,phase:number,lean:number,tip:T.Vector3}
type Yard={w:World,b:Boundaries,root:T.Group,soil:Draw,posts:Draw,trim:Draw,under:Draw,
  crops:Plant[],hem:T.Vector3[],seed:()=>number}

// Each plot is one continuous bank. The roots, shoulders and woven edge
// use the same surface as the soil, even at the tapered ends of the bed.
function bed(yard:Yard,x:number,z:number,a:number,length:number,width:number,swell:number){
  const {w,b,posts,soil,under,crops,seed}=yard
  const ca=cos(a),sa=sin(a)
  const at=(u:number,v:number,off=0)=>{
    const r2=u*u+v*v
    const side=width*v+swell*(1-u*u)
    const px=x+length*u*ca-side*sa,pz=z+length*u*sa+side*ca
    return V(px,w.ground(px,pz)+off+.068+.226*max(0,1-r2),pz)
  }
  const edge=(a:number,r:number,off=0)=>at(cos(a)*r,sin(a)*r,off)
  const margin=Math.ceil(9*length)
  for(let i=0;i<margin;i++)yard.hem.push(edge(i*TAU/margin,1.132))
  // Keep the skirt vertical beyond the planted lip. Letting the outer
  // planting ring run down to the ground exposes roots at the forks.
  soil.sheet(52,8,(u,v)=>edge(u*TAU,v===1?1.012:v*8/7,v===1?-.169:0),
    (u,v)=>tint(grad(0x985540,0x573339,v),.94+.071*sin(61*u+7*v)))
  // Two osiers slip in and out of the uprights.
  const forks=2*Math.round(3*(width+length))
  for(const s of [-1,1]){
    const atRim=(u:number)=>edge(TAU*u,.985+s*.027*cos(forks*PI*u),.042+s*.031)
    posts.stroke(curve(2*forks,atRim),.046,s<0?bark:0xd08646,6,3*forks,1,false)
  }
  for(let i=0;i<forks;i++){
    const f=i*TAU/forks
    posts.stroke([edge(f,.996,-.119),edge(f,.989,.172+.032*seed())],[.041,.034],0xac6038,6,1)
  }
  const count=Math.ceil(2*length/.705)
  for(let i=0;i<count;i++){
    const u=(i+.5)*2/count-1,vmax=Math.sqrt(1-u*u)
    const n=max(1,Math.round(width*vmax*2/.638))
    for(let j=0;j<n;j++){
      const v=((j+.5)*2/n-1)*vmax
      const p=at(u+.032*(seed()-.5),v+.084*(seed()-.5),-.061)
      const size=.64+.49*seed()+.2*(1-u*u-v*v)
      crops.push({root:p,size,turn:TAU*seed(),phase:seed()*TAU,lean:.142*(seed()-.5),tip:V()})
      rosette(under,seed,p,.373*size,6,seed()<.47?0xacc957:0x60b75a,0x215b55,.216,3)
    }
  }
  const n=Math.ceil(length*2/(width*.831))
  for(let i=0;i<n;i++){
    const u=(i+.5)*2/n-1,p=at(u,0)
    b.block(p.x,p.z,width*Math.sqrt(1-u*u)+.04)
  }
}

// One waxy crop repeated across the terrace. The white fibres swell out
// of a ridged orange seed jacket. Both the husk and its silk ride the
// same root pivot so a gust cannot separate the head from the stem.
function bud(level:number){
  const distant=level===2
  const d=new Draw(),points=[V(),V(.063,.36,0),V(-.031,.694,.048),V(0,1,0)]
  const stem=new T.CatmullRomCurve3(points)
  d.stroke(points,[.035,.026,.017],0x55904a,distant?4:6,distant?3:8)
  for(let i=0;i<5;i++){
    const a=i*2.39
    const p=stem.getPoint(.174+.107*i)
    const q=add(p,.342*cos(a),.115+.058*i,.342*sin(a))
    if(level)oval(d,p,q,.094,up,.146,0x23685b,i%2?0xcbd553:0x85c456,distant?2:4)
    else lance(d,p,q,.087,V(.031,.146,0),up,0x23685b,i%2?0xcbd553:0x85c456,6)
  }
  const pod=V(0,.989,0)
  d.egg(pod,V(.141,.19,.141),(u,v)=>{
    const wave=sin(u*TAU*6+v)
    return tint(grad(0xe89141,silk,smooth(.001,.56,v)),.889+.117*wave+.074*v)
  },[24,12,7][level],[11,8,5][level],undefined,(p,u,v)=>{
    const swell=.983+.133*sin(u*TAU*6+v)+.137*v
    p.x=p.x*swell+.046*v*v;p.z*=swell;p.y+=.085*v**6
  })
  for(let i=0;i<5;i++){
    const a=i*TAU/5
    const q=V(.185*cos(a),1.01,.185*sin(a))
    oval(d,stem.getPoint(.758),q,.078,V(-cos(a),.24,-sin(a)),-.074,0xb83931,0xffba42,[6,4,2][level])
  }
  if(!distant)d.stroke([V(.031,1.17,0),V(.072,1.266,-.011),V(.112,1.298,.01)],[.028,.017,.002],cream,5,3)
  return d.geometry()
}

function fields(yard:Yard){
  const {root,crops,seed}=yard
  for(const side of [-1,1]){
    bed(yard,hubX+3.4*side,-40.59,PI*.5+side*.133,3.55,1.124,.368*side)
    bed(yard,hubX+5.92*side,-45.23,PI*.5-side*.148,4.39,.925,-.311*side)
  }
  bed(yard,47.47,-45.33,0,6.25,.935,.221)
  // Compose three contiguous batches per frame. Geometry changes only for
  // individual plants, with a half-metre hysteresis on either boundary.
  const skin=material('paint')
  const tiers=[0,1,2].map(level=>{
    const nodes=new T.InstancedMesh(bud(level),skin,crops.length)
    nodes.name='Cradle fibre · rooted rosettes'
    nodes.instanceMatrix.setUsage(T.DynamicDrawUsage)
    nodes.setColorAt(0,col(0xffffff))
    nodes.instanceColor!.setUsage(T.DynamicDrawUsage)
    nodes.receiveShadow=true
    nodes.castShadow=level<2
    nodes.boundingSphere=new T.Sphere()
    root.add(nodes)
    return {nodes,box:new T.Box3()}
  })
  const spindle=V(hubX,0,hubZ+.5)
  const roots=crops.map(p=>{
    const dye=tint(seed()>.5?0xffe9d6:0xf6ffdc,.89+.231*seed())
    const delta=p.root.clone().sub(spindle).setY(0)
    const distance=delta.length(),direction=delta.normalize()
    return {p,dye,distance,direction,level:2}
  })
  const tips=[-1,1].flatMap(s=>roots.filter(r=>s*r.direction.x>0&&r.direction.z>.458)
    .sort((a,b)=>a.distance-b.distance).slice(0,2).map(r=>r.p.tip))
  const frame=new T.Object3D()
  const wind=(time:number,eye:T.Vector3,gust:number,quiet:boolean)=>{
    for(const {nodes,box} of tiers){
      nodes.count=0
      box.makeEmpty()
    }
    for(const r of roots){
      const {p,dye,distance,direction}=r
      const {x,z}=p.root,dx=x-eye.x,dz=z-eye.z
      const d=hypot(dx,dz)
      r.level=d<(r.level===0?4.1:3.6)?0:d<(r.level===2?8.5:9)?1:2
      const {nodes,box}=tiers[r.level],id=nodes.count++
      box.expandByPoint(p.root)
      nodes.setColorAt(id,dye)
      const pressure=quiet?0:1-smooth(.16,.861,d)
      const worldX=x+yard.w.root.position.x
      const front=.74*worldX-.24*z+time*2.07+sin(z*.86-time*.49)
      const sway=quiet?0:.061*sin(front)+.023*sin(time*3.12+1.73*worldX+.84*z)+.011*sin(1.38*time+p.phase)
      const ripple=quiet?0:gust*.22*sin(7.2*time-1.23*distance)*smooth(14,2,distance)
      frame.position.copy(p.root)
      frame.rotation.set(p.lean+sway*.35+ripple*direction.z+pressure*dz*.65,
        p.turn,.034+sway-ripple*direction.x-pressure*dx*.65,'ZXY')
      frame.scale.setScalar(p.size)
      frame.updateMatrix()
      nodes.setMatrixAt(id,frame.matrix)
      p.tip.set(.061,1.239,0).applyMatrix4(frame.matrix)
    }
    for(const {nodes,box} of tiers){
      nodes.visible=nodes.count>0
      if(!nodes.visible)continue
      box.expandByScalar(2).getBoundingSphere(nodes.boundingSphere!)
      nodes.instanceMatrix.needsUpdate=true
      nodes.instanceColor!.needsUpdate=true
    }
  }
  wind(0,V(),0,true)
  return {wind,tips}
}


// Dyed sashes on the croft drying rail.
function pigment(){
  const size=512,bytes=new Uint8Array(size*size*4)
  for(let j=0;j<size;j++){
    const v=(j+.5)/size
    for(let i=0;i<size;i++){
      const u=(i+.5)/size
      let tone=0xffffff,light=1
      const f=(u*4)%1
      const cloth=[0xc8452c,0x177975,0xe39635,0x26476e][Math.floor(4*u)]
      const rim=Math.min(f,1-f,v,1-v)
      const diamond=abs(f-.5)*1.74+abs(v-.489)*3.42
      const crest=(f-.5)**2*3.74+(v-.485)**2*13.97
      const scallop=abs(sin(TAU*3*f))*.037
      tone=cloth
      if(rim<.029||abs(rim-.067)<.009||abs(v-.83-scallop)<.016)tone=cream
      if(abs(rim-.051)<.006||abs(v-.859-scallop)<.007)tone=amber
      if(diamond<.641&&diamond>.589||diamond<.519)tone=cream
      if(crest<.147)tone=pine
      if(crest<.086)tone=amber
      if(crest<.042)tone=indigo
      if((f-.55)**2+(v-.468)**2*3.9<.000944)tone=silk
      light=.959+.036*cos(u*371)+.027*cos(v*549)
      const start=(i+j*size)*4
      if(i<8&&j<8)tone=0xffffff
      for(let k=0;k<3;k++)bytes[start+k]=Math.min(255,light*((tone>>(16-k*8))&255))
      bytes[start+3]=255
    }
  }
  const data=new T.DataTexture(bytes,size,size,T.RGBAFormat)
  data.magFilter=T.LinearFilter
  data.minFilter=T.LinearMipmapLinearFilter
  data.colorSpace=T.SRGBColorSpace
  data.generateMipmaps=true
  data.needsUpdate=true
  data.anisotropy=4
  const paint=material('paint')
  paint.map=data
  return paint
}

// Two springy palps curl under the finished hank. Each tip follows the
// knot on the moving bundle, then lets go once it has settled in the tray.
function feelers(heart:T.Group){
  const d=new Draw(),steps=26,sides=7
  for(const s of [-1,1]){
    const start=d.count,tip=start+steps*(sides+1)
    d.sheet(sides,steps,(u,v)=>V(s,1,v),
      (u,v)=>grad(0x8c432c,0xffcc71,.54+.186*cos(34*v)+.183*sin(TAU*u)+.059*v))
    for(let j=1;j<sides-1;j++){
      d.indices.push(tip,tip+j,tip+j+1,start,start+j+1,start+j)
    }
  }
  const mesh=d.build(heart,'paint')
  mesh.name='Spindle moth · silk combs'
  const pos=mesh.geometry.getAttribute('position') as T.BufferAttribute
  pos.setUsage(T.DynamicDrawUsage)
  mesh.geometry.boundingSphere=new T.Sphere(V(.64,1.16,1.25),2.86)
  const p=V(),normal=V(),binormal=V(),tangent=V()
  let last=-1
  return (transfer:number,bundle?:T.Mesh)=>{
    if(transfer===last)return
    last=transfer
    const grab=smooth(0,.126,transfer)
    const release=clamp((transfer-.729)/.271)
    const grip=grab*(1-smooth(0,1,release))
    let i=0
    for(const s of [-1,1]){
      const base=V(.586*s,1.218,.431),rest=V(.544*s,1.499,1.553)
      if(bundle&&grip>0){
        const knot=V(.051*s,.118,.083-.049*s).multiply(bundle.scale)
          .applyQuaternion(bundle.quaternion).add(bundle.position)
        knot.x+=.047*s*(1-bundle.scale.x)
        knot.y+=.012*(1-bundle.scale.y)
        // Lift clear of the rim before folding back over the flanges.
        const lift=mix(knot.y,1.834,smooth(0,.38,release))
        const target=mix(lift,rest.y,smooth(.59,1,release))
        rest.y=mix(rest.y,target,grab)
        rest.x=mix(rest.x,knot.x,grab*(1-smooth(.189,.849,release)))
        rest.z=mix(rest.z,knot.z-.083*s*sin(PI*release),grab*(1-smooth(.294,.927,release)))
      }
      // The shoulder passes beneath the collar, between the crank and
      // its fork. Only the flexible end reaches across the moving parts.
      const elbow=V(.739*s,1.512,1.379)
      const arm=new T.CubicBezierCurve3(base,V(.944*s,1.118,.804),V(.907*s,1.544,1.237),elbow)
      const joint=V(.271*s+.672*rest.x,1.531+.156*grip+.58*max(0,1.43-rest.y),1.432+.524*grip)
      // Stagger the two sweeps. The short comb folds behind the knot,
      // leaving a separate path in front for the one reaching across.
      const reach=smooth(.43,1.21,rest.x)
      if(s>0)joint.x+=.443*reach
      joint.y-=s*.126*reach
      joint.z+=(s<0?.25:-.604)*reach
      const stem=new T.CubicBezierCurve3(elbow,V(.654*s,1.496,1.45),joint,rest)
      for(let j=0;j<=steps;j++){
        const t=j/steps,r=.041+.017*cos(PI*t)+.018*smooth(.852,.986,t)
        const segment=j<11?arm:stem,f=j<11?j/11:(j-11)/(steps-11)
        segment.getPoint(f,p)
        segment.getTangent(f,tangent)
        if(j===0)normal.crossVectors(across,tangent).normalize()
        else normal.addScaledVector(tangent,-normal.dot(tangent)).normalize()
        binormal.crossVectors(normal,tangent)
        for(let a=0;a<=sides;a++){
          const h=r*cos(TAU*a/sides),w=r*sin(TAU*a/sides)
          pos.setXYZ(i++,p.x+h*normal.x+w*binormal.x,p.y+h*normal.y+w*binormal.y,p.z+h*normal.z+w*binormal.z)
        }
      }
    }
    pos.needsUpdate=true
    mesh.geometry.computeVertexNormals()
  }
}

// The ridged surface also sets the four contact points for incoming silk.
const reelRadius=(v:number)=>.292+.022*sin(PI*v)+.01*sin(94*v)
// A turned capstan and side crank. The flanges spin on an axle that
// remains captive between two grown forks. The bulking yarn is separate.
function loom(heart:T.Group){
  const frame=new Draw(),wheel=new Draw(),wool=new Draw()
  const carry=feelers(heart)
  const origin=V(0,1.006,1.374),spindle=at(heart,origin)
  spindle.name='Reel · pull the cradle fibres'
  const nest=(u:number,v:number,h=0)=>V(1.68*cos(TAU*u)*v,.079+.112*(1-v*v)+h,1.787*sin(TAU*u)*v)
  frame.sheet(60,6,(u,v)=>nest(u,v,v===1?-.178:0),(u,v)=>tint(0x935337,.793+.11*sin(v*23)))
  for(let j=0;j<3;j++)frame.stroke(curve(56,u=>nest(u,1,.067*j)),.052,
    [bark,0xbd7740,0xa96339][j],6,56,1,false)
  for(let j=0;j<24;j++){
    const u=j/24
    frame.stroke([nest(u,.97,-.084),nest(u,1.03,.167),nest(u,.959,.197)],.018,amber,5,4)
  }
  const caps=(a:number,r:number,x:number)=>V(x,r*cos(a),r*sin(a))
  for(const s of [-1,1]){
    const fork=V(s*.721,1.006,1.374)
    frame.stroke([V(s*.61,.064,1.565),V(s*.831,.532,1.434),fork,add(fork,-s*.03,.198,.042)],
      [.127,.108,.092,.046],(u,v)=>grad(0x753c27,0xc87036,v),10,11)
    frame.stroke([V(s*.814,.146,.62),V(s*.837,.562,1.13),fork],[.117,.098,.093],bark,11,9)
    frame.egg(fork,[.119,.183,.183],pine,17,11)
    frame.ring(add(fork,s*.12,0,0),across,.113,.027,amber,16,6)
    frame.egg(V(s*.732,.179,1.459),[.167,.143,.16],pine,15,8)
    wheel.stroke([V(.456*s,0,0),V(.507*s,0,0)],.382,0x8c3421,30,1)
    wheel.ring(V(.496*s,0,0),across,.369,.037,amber,32,7)
    wheel.ring(V(.523*s,0,0),across,.284,.039,pine,30,7)
    for(let j=0;j<8;j++){
      const a=TAU*j/8
      wheel.stroke([caps(a,.075,s*.524),caps(a+.262,.248,s*.525)],[.04,.028],0xe19841,6,2)
      wheel.egg(caps(a,.309,s*.554),V(.012,.025,.025),cream,9,5)
    }
    wheel.egg([s*.543,0,0],[.078,.114,.114],amber,13,7)
  }
  frame.beam([-.806,.401,1.5],[.806,.401,1.5],.118,.128,pine,[0,1,0],.15,.047)
  for(let j=-3;j<=3;j++){
    const c=V(j*.147,.438+.021*cos(.538*j),1.571)
    frame.egg(c,V(.039,.062,.025),amber,11,6)
    frame.egg(add(c,0,.007,.019),V(.023,.037,.016),jade,11,6)
  }
  wheel.stroke([V(-.932,0,0),V(1.013,0,0)],.074,bark,16,1)
  wheel.stroke([V(-.464,0,0),V(.464,0,0)],.133,0xaa6532,24,1)
  wheel.beam([.986,-.093,0],[.986,.293,0],.078,.079,0xc16a38,[1,0,0],.2)
  wheel.stroke([V(.941,.264,0),V(1.228,.264,0)],[.043,.057],0x284053,12,3)
  wheel.egg([1.191,.264,0],[.094,.069,.068],amber,11,7)
  frame.build(heart,'paint').name='Spindle rests'
  wheel.build(spindle,'paint').name='Cradle axle'
  const thread=(u:number,v:number,r=0)=>caps(u*TAU,reelRadius(v)+r,.913*(v-.5))
  wool.sheet(24,49,(u,v)=>thread(u,v),(u,v)=>tint(grad(0xf8b773,cream,.496+.357*cos(TAU*3*v)),
    .941+.128*cos(109*v+u*6.28)))
  for(let i=0;i<4;i++)wool.stroke(curve(60,t=>thread(i*.25+t*3.4,t,.008)),.006,silk,5,67,1,false)
  const core=wool.build(spindle,'paint')
  core.name='Freshly drawn fibre'
  const catchlight=new Draw()
  catchlight.egg([0,.46,1.609],[.024,.039,.012],0xfff6ce,10,6)
  const glint=catchlight.build(heart,'sun',false,false)
  const basket=V(2.053,.047,1.419)
  const crate=new Draw(),bolt=new Draw()
  const rim=(u:number,v:number,r=0)=>add(basket,cos(TAU*u)*(.54+.102*v+r),v*.628,sin(TAU*u)*(.448+.102*v+r))
  crate.sheet(48,17,(u,v)=>rim(u,v),(u,v)=>tint(0xb0753e,.716+.265*v+.183*cos(v*TAU*7)))
  crate.egg(basket,[.533,.042,.455],0x4b3129,20,7)
  for(let i=0;i<19;i++){
    const u=i/19
    crate.stroke(curve(8,v=>rim(u,v,.013+.019*cos(TAU*4*v))),.023,0xf2ba6e,5,9)
  }
  for(const v of [.023,.133,.937,1])crate.stroke(curve(32,u=>rim(u,v)),.043,
    v>.9?0xc96235:0x8f4a28,7,32,1,false)
  crate.build(heart,'wood').name='Gathering basket'
  for(let i=0;i<7;i++){
    const a=i*.044-.132,phase=i*.562
    bolt.stroke(curve(36,u=>{
      const x=cos(TAU*u),rise=sin(TAU*u),loose=smooth(.093,.626,abs(x))
      const y=(.079+.068*loose)*rise*cos(a*7)+.012*cos(6*PI*u+phase)
      const z=(.057+.047*loose)*rise*sin(a*8)+a*(.684+.389*loose)
      return V((.382+.026*sin(phase))*x,y,z)
    }),.052,tint(cream,.735+.056*i),7,36,1,false)
  }
  for(let j=0;j<5;j++)bolt.ring([.021*j-.042,0,0],across,.152,.016,j%2?rust:clay,19,6)
  const skein=bolt.geometry(),satin=material()
  const bolts=Array.from({length:3},(_,i)=>{
    const mesh=new T.Mesh(skein,satin)
    mesh.name='Spun hank '+(i+1)
    mesh.castShadow=mesh.receiveShadow=true
    mesh.visible=false
    heart.add(mesh)
    return mesh
  })
  return (amount:number,spin:number,focus:number,delivered:number,transfer:number)=>{
    spindle.rotation.x=spin
    const r=.552+.447*amount
    core.scale.set(1,r,r)
    glint.visible=focus>.01
    const stack=delivered
    const move=clamp((transfer-.09)/.636)
    for(let i=0;i<3;i++){
      const item=bolts[i],travel=i===stack&&transfer>0&&transfer<1
      item.visible=travel||i<delivered
      if(!item.visible)continue
      const end=add(basket,i%2?-.022:.018,[.211,.524,.847][i],(1-i)*.029)
      item.position.copy(end)
      item.rotation.set(.071*i,.136*(i-1),.024*(1-i))
      item.scale.setScalar(travel?.012+.961*smooth(0,.272,move):.973)
      if(travel){
        // Take the hank off the upper side of the spindle, carry over
        // the crank, then lower it vertically into the open basket.
        const lift=smooth(0,.33,move),slide=smooth(.202,.761,move)
        const start=origin.y+.306*r+.151*item.scale.y
        const arch=mix(start,1.637+.091*sin(PI*slide),lift)
        item.position.set(end.x*slide,mix(arch,end.y,smooth(.687,1,move)),
          mix(mix(origin.z+.06,1.943,lift),end.z,smooth(.349,.71,move)))
        item.rotation.x+=.218*sin(PI*move)
      }
    }
    carry(transfer,bolts[stack])
  }
}


// A tautening line always starts on a real growing tip and terminates
// on the cylinder. One small dynamic batch carries the four silk pulls.
function threads(yard:Yard,tips:T.Vector3[],base:number){
  const d=new Draw(),steps=38
  for(const tip of tips)d.sheet(4,steps,(u,v)=>tip,(u,v)=>grad(amber,silk,.5+.5*cos(TAU*u)))
  const net=d.build(yard.root,'sun',false,false)
  const pos=net.geometry.getAttribute('position') as T.BufferAttribute
  pos.setUsage(T.DynamicDrawUsage)
  net.name='Silk draft'
  net.frustumCulled=false
  net.visible=false
  const at=V()
  return (p:number,amount:number,quiet:boolean)=>{
    net.visible=p>0&&p<1
    if(!net.visible)return
    let id=0
    for(let k=0;k<tips.length;k++){
      const tip=tips[k],side=k<2?-1:1
      const spread=.148+.069*(quiet?0:sin(TAU*p*3+k*.27))
      const contact=side*(spread+.038*(k%2))
      const radius=reelRadius(.5+contact/.913)*(.552+.447*amount)+.004
      const length=smooth(.02,.334,p-.017*k)
      const withdraw=smooth(.841,1,p)
      for(let i=0;i<=steps;i++){
        const u=mix(withdraw,1,length*i/steps)
        at.set(hubX+contact,base+1.006+radius,hubZ+1.374)
        at.lerp(tip,1-u)
        const loop=sin(PI*u)
        const offset=abs(at.x-hubX)
        const guide=smooth(.261,.454,offset)*(1-smooth(.577,1.136,offset))
        at.y+=.067*guide+loop*(.249+.146*k+.19*(1-length))
        at.z+=.111*guide+loop*(.583+.154*(k%2)+.077*(quiet?0:sin(17*u-TAU*5*p)))
        const w=.0091*smooth(0,.08,p)*(1-smooth(.94,1,p))*(quiet?1:1+.308*cos(41*u-56*p))
        if(offset<.456){
          const outer=reelRadius(.5+(at.x-hubX)/.913)*(.552+.447*amount)+.76*w
          const dz=at.z-hubZ-1.374
          if(abs(dz)<outer)at.y=max(at.y,base+1.006+Math.sqrt(outer*outer-dz*dz))
        }
        for(let j=0;j<=4;j++)pos.setXYZ(id++,at.x,at.y+w*cos(PI*j*.5),at.z+w*sin(PI*j*.5))
      }
    }
    pos.needsUpdate=true
  }
}


// The last row is already being air-dried. Each arch is a coppiced
// runner bowed into its neighbour, wrapped in strip bark at the join.
function dryingRow({w,b,posts,trim,under,seed,root}:Yard){
  const linen=new Draw()
  const z=-49.759
  const point=(x:number,h:number,off=0)=>V(x,w.ground(x,z+off)+h,z+off)
  const joints:T.Vector3[]=[]
  for(let i=0;i<5;i++){
    const x=41.919+i*3.05,y=2.8+.231*sin(i*1.86)
    const root=point(x,-.162),joint=point(x,y,.138)
    joints.push(joint)
    posts.stroke([root,point(x+.199,1.37),joint,point(x-.35,y+.475,.213)],
      [.26,.179,.101,.027],(u,v)=>grad(0x683829,0xc16635,v),12,16)
    b.block(x,z,.314)
    for(let j=0;j<5;j++){
      const a=TAU*seed()
      posts.stroke([point(x,.571),point(x+.28*sin(a),.219,.23*cos(a)),point(x+.702*sin(a),-.057,.55*cos(a))],
        [.173,.128,.033],0x874629,6,5)
    }
    for(const h of [.049,.108,.159]){
      trim.ring(add(joint,0,-h,0),up,.139,.032,h>.15?pine:amber,15,6)
    }
    rosette(under,seed,add(joint,-.3,.42,.071),.686,11,0xa8c955,0x316d58,.184,4)
    rosette(under,seed,point(x,.069),.841,11,0x79ae37,0x3e7657,.232,4)
    if(!i)continue
    const left=joints[i-1],top=(u:number)=>left.clone().lerp(joint,u).addScaledVector(up,.376*sin(u*PI))
    posts.stroke(curve(10,top),v=>.074+.091*abs(v-.5),0xb06741,10,18)
    for(let s=0;s<2;s++){
      const from=.109+.413*s
      const face=(u:number,v:number)=>{
        const p=top(from+.364*u)
        const wave=sin(u*8.82+v*3.335+5*s)
        const air=.172*sin(v*PI)+wave*.089*v
        return add(p,.153*v*v,-.033-v*(1.71+.43*s)+.057*v*wave,.12+air)
      }
      const motif=(i+s)%4
      linen.sheet(14,11,face,(u,v)=>tint(0xffffff,.927+.118*cos(u*8.82+v*3.335+5*s)),
        (u,v)=>[(motif+.003+.994*u)/4,v])
      for(let j=0;j<=5;j++){
        const u=j*.2
        const p=top(from+.364*u)
        posts.stroke([add(p,0,-.051,-.104),add(p,0,.114,0),add(face(u,0),0,-.072,.008)],
          .018,0xeab074,5,5)
        const fringe=face(u,1)
        trim.stroke([fringe,add(fringe,.033,-.095,.021),add(fringe,.049,-.155,.076)],
          [.017,.03,.006],cream,5,4)
      }
    }
    // Young vines climbing the shaded back side.
    for(let j=0;j<7;j++){
      const p=top((j+.2)/7)
      rosette(under,seed,add(p,0,.023,-.038),.316+.136*seed(),6,0xc4d562,0x477d4f,.238,3)
    }
  }
  const cloth=linen.build(root,pigment())
  cloth.name='Moth-eye silk'
  return cloth
}


// Groundcover is deliberately patchy. Nectar flowers sit outside the
// alkaline husk beds. Their low rosettes hold the brushed soil in place.
function margins({w,root,hem}:Yard){
  const green=new Draw(),flower=new Draw(),seed=random(8117)
  rosette(green,seed,V(),.249,6,0xa8c736,0x235947,.004,2)
  const q=V(-.039,.288,.016)
  flower.stroke([V(),V(.026,.148,0),q],.012,0x406538,4,3)
  for(let i=0;i<6;i++){
    const a=i*TAU/6
    oval(flower,q,add(q,.103*cos(a),.093+.018*sin(i*17),.103*sin(a)),.047,up,.027,amber,0xffb686,2)
  }
  flower.egg(q,V(.051,.067,.049),amber,6,3)
  for(let i=0;i<53;i++){
    const a=i*TAU/52
    if(sin(a)>.71)continue
    const r=1.836+.294*seed()
    const x=r*cos(a),z=r*sin(a)
    if(hypot(x-2.053,z-1.419)>.897)hem.push(V(hubX+x,0,hubZ+z))
  }
  for(let i=0;i<74;i++)hem.push(V(41.549+.183*i,0,-49.752+.138*cos(i*.762)))
  for(let i=0;i<29;i++)for(const s of [-1,1]){
    hem.push(V(hubX+s*(1.511+.339*seed()),0,-43.317+6.536*seed()))
  }
  const count=hem.length
  const carpet=new T.InstancedMesh(green.geometry(),material(),count)
  const pollen=new T.InstancedMesh(flower.geometry(),material(),count)
  carpet.name='Salt fern fringe'
  pollen.name='Nectar stars'
  let blooms=0
  const pose=new T.Object3D()
  for(let i=0;i<count;i++){
    const p=hem[i],x=p.x+.221*(seed()-.5),z=p.z+.21*(seed()-.5)
    pose.position.set(x,w.ground(x,z)-.017,z)
    pose.rotation.y=seed()*TAU
    const size=.67+.91*seed()
    pose.scale.setScalar(size)
    pose.updateMatrix()
    carpet.setMatrixAt(i,pose.matrix)
    carpet.setColorAt(i,tint(seed()>.43?0xf8ffbe:0xaef8f7,.749+.499*seed()))
    if(seed()>.43+.17*sin(x*.734+z*1.814)&&size>.831){
      pose.scale.setScalar(size*.912)
      pose.updateMatrix()
      pollen.setMatrixAt(blooms,pose.matrix)
      pollen.setColorAt(blooms++,col(seed()<.447?0xff6557:0xffefaf))
    }
  }
  pollen.count=blooms
  root.add(carpet,pollen)
  carpet.receiveShadow=pollen.receiveShadow=true
  const stems=distanceFade(carpet,21,29),stars=distanceFade(pollen,24,32)
  return (d:number)=>{stems(d);stars(d)}
}

// Grow bending stalks through the two beds. The fork protects the seed
// basket from salt gusts and repeats the curl of the moth's feelers.
function boughs({w,trim,under,posts,seed,b}:Yard){
  for(const [x,z,s,h] of [[29.181,-38.263,-1,2.711],[36.059,-38.277,1,2.239],
    [27.95,-49.433,-1,2.282],[53.505,-45.458,1,2.338]]){
    const origin=V(x,w.ground(x,z)-.097,z)
    const limb=[origin,add(origin,.071*s,.738,.061),add(origin,.249*s,h*.644,-.11),
      add(origin,.157*s,h*.899,-.122),add(origin,-.337*s,h,.034),
      add(origin,-.731*s,h-.104,.179),add(origin,-.761*s,h-.242,.154)]
    const arc=new T.CatmullRomCurve3(limb)
    posts.stroke(limb,[.118,.093,.083,.045,.022],(u,v)=>grad(0x7b3e2a,0xe58135,v),10,19)
    b.block(x,z,.154)
    for(let i=0;i<3;i++){
      const p=arc.getPoint(.381+i*.027)
      trim.ring(p,up,.107,.024,i===1?amber:pine,14,5)
    }
    // The canopy leans away from the central lane.
    const branch=arc.getPoint(.468)
    const leaf=add(branch,s*.392,.487,-.105)
    posts.stroke([branch,add(branch,.295*s,.211,-.009),leaf],[.053,.023],0xba6a24,8,8)
    rosette(under,seed,leaf,.48,9,0xcada5c,0x246451,.184,5)
    rosette(under,seed,limb[4],.428,10,0xd5d74b,0x2d7054,.116,5)
    const top=limb[6],p=add(top,0,-.394,0)
    trim.stroke([top,p],.015,bark,6,4)
    trim.egg(p,V(.16,.244,.16),(u,v)=>grad(0xcf3628,0xffbd48,.14+.577*sin(v*PI)+.25*sin(7*TAU*u)),14,9,
      undefined,(p,u,v)=>{const r=.959+.101*sin(7*TAU*u+v);p.x*=r;p.z*=r})
    for(const s of [-1,1])trim.ring(add(p,0,.197*s,0),up,.085,.021,pine,14,5)
    for(const side of [-1,1]){
      const q=add(p,side*.043,-.218,0)
      under.sheet(3,8,(u,v)=>add(q,(u-.5)*.079+.114*side*v,-.425*v,.174*sin(v*PI)*side+.095*v),
        (u,v)=>v>.833?cream:u===0?0xf6c652:clay)
    }
  }
}

function paths({w,soil,trim,seed}:Yard){
  const stone=(x:number,z:number,r:number,s:number,a:number)=>{
    const y=w.ground(x,z)
    const l=seed()*TAU
    const shade=seed()>.5?0xceac80:0xb99c74
    soil.egg([x,y-.028,z],[r,.066,s],(u,v)=>tint(shade,.689+.392*v),r<.16?7:13,r<.16?3:5,
      rot(0,a,0),(p,u,v)=>{p.x*=1+.103*sin(u*TAU*3+l);p.z*=1+.087*sin(u*TAU*4+l)})
  }
  for(let i=0;i<11;i++){
    const z=-36.682-.672*i
    const direction=i%2?1:-1
    stone(hubX+.31*direction,z,.538,.366,.173*direction)
    stone(hubX-.631*direction,z+.103,.258,.213,.114)
    for(let j=0;j<6;j++)stone(hubX+(1+seed()*.645)*direction,z+seed()*.615,.043+.055*seed(),.069,0)
  }
  for(let i=0;i<19;i++){
    const x=40.557+i*.743,z=-47.493+.216*sin(i*.83)
    stone(x,z,.399,.56,seed()*.342)
    stone(x+.111,z-.763,.184,.218,-.13)
  }
  // Sun-bleached shell chips give the turn into each path a dry edge.
  for(let i=0;i<109;i++){
    const x=hubX+(i%2?1:-1)*(1.271+seed()*.467),z=-37.11-seed()*5.72
    trim.egg([x,w.ground(x,z)+.006,z],[.036,.012,.016],seed()>.5?cream:0xce8351,5,2,rot(0,seed()*PI,0))
  }
}

export function orchards(w:World,b:Boundaries,reduce:()=>boolean){
  const root=at(w.root)
  root.name='Cradle fibre croft'
  const yard:Yard={w,b,root,soil:new Draw(),posts:new Draw(),trim:new Draw(),under:new Draw(),
    crops:[],hem:[],seed:random(7173)}
  const base=w.ground(hubX,hubZ)
  const heart=at(root,[hubX,base,hubZ])
  heart.name='The spindle moth'
  b.block(hubX,hubZ,1.794)
  b.block(hubX+2.053,hubZ+1.419,.644)
  // Clear the complete delivery arc even if a visitor walks in while
  // silk is in transit. These overlaps connect the forks to the basket.
  b.block(hubX+.281,hubZ+1.531,.727)
  b.block(hubX+1.261,hubZ+1.486,.615)
  for(const s of [-1,1]){
    b.block(hubX+.818*s,hubZ+1.396,.372)
    // Leave space for the sweep under the lower wings.
    b.block(hubX+2.045*s,hubZ-.966,.827)
    b.block(hubX+2.818*s,hubZ-1.065,.751)
  }
  const flowers=fields(yard)
  const cloth=dryingRow(yard)
  paths(yard)
  boughs(yard)
  const scatter=margins(yard)
  yard.soil.build(root,'paint',false).name='Crescent beds'
  yard.posts.build(root,'wood').name='Bound osiers'
  yard.trim.build(root,'paint').name='Drying cloth'
  const leaves=yard.under.build(root,'leaves',false)
  leaves.name='Skirt leaves'
  // Keep the pigmented vanes live all the way out to sea. Their vertex
  // colours encode the pleat, rim and tail flex, not a visible dye.
  const silk=at(root)
  silk.add(cloth)
  const breathe=weaver(heart,at(silk,heart.position))
  const turn=loom(heart)
  const pull=threads(yard,flowers.tips,base)
  const view=groveHorizon(root,35,47,m=>{
    if(m.name==='Crescent beds')return .391
    if(m.name==='Bound osiers'||m.name==='Drying cloth')return .216
    if(m.name==='Cradle fibre · rooted rosettes')return .264
    if(m.name==='Spindle rests'||m.name==='Cradle axle')return .192
    if(m.name.startsWith('Spindle moth · ')&&m.name!=='Spindle moth · silk combs')return .14
    return 0
  },silk)
  const skirts=distanceFade(leaves,25,34)
  const target=at(heart,[0,1.028,1.613])
  target.name='Spin cradle fibre'
  let mode:'rest'|'spin'|'full'|'lift'='rest'
  let elapsed=0,delivered=0,focus=0,attending=false,yaw=0,front=false
  const sound=(cue:'seed'|'flutter'|'pet'|'chime')=>w.sound(cue,target.getWorldPosition(V()))
  const ready=()=>front&&root.visible&&delivered<3&&(mode==='rest'||mode==='full')
  const action={
    anchor:target,label:target.name,radius:.536,reach:4.18,enabled:ready,
    focus:(value:boolean)=>{attending=value},
    use:()=>{
      if(!ready())return
      mode=mode==='rest'?'spin':'lift'
      sound(mode==='spin'?'flutter':'seed')
      attending=false
      elapsed=0
    }
  }
  w.addAction(action)
  function prompt(){
    target.name=action.label=delivered===3?'Cradle basket · full':
      mode==='full'||mode==='lift'?'Bundle the silk':'Spin cradle fibre'
  }
  // Store progress as a fraction of one motion. Changing reduced motion
  // between sessions changes its speed without repeating a delivery.
  const record=()=>({mode,elapsed,delivered})
  function restore(data?:unknown){
    const s=data as ReturnType<typeof record>|undefined
    mode='rest'
    elapsed=delivered=focus=yaw=0
    attending=front=false
    if(s&&['rest','spin','full','lift'].includes(s.mode)&&
      Number.isInteger(s.delivered)&&s.delivered>=0&&s.delivered<=(s.mode==='rest'?3:2)&&
      Number.isFinite(s.elapsed)&&s.elapsed>=0&&s.elapsed<1&&
      (s.elapsed===0||s.mode==='spin'||s.mode==='lift')){
      mode=s.mode;elapsed=s.elapsed;delivered=s.delivered
    }
    prompt()
  }
  // Work advances on simulation time, including while the player is
  // beyond the visible rows. Pausing cannot repeat a hand-off or chime.
  const tick:Update=(t,dt,eye)=>{
    const quiet=reduce()
    const dx=eye.x-hubX,dz=eye.z-hubZ,d=hypot(dx,dz)
    const distance=hypot(eye.x-40,eye.z+44)
    view(distance)
    front=dz>.69
    if(mode==='spin'||mode==='lift'){
      elapsed+=dt/(mode==='spin'?(quiet?1.72:4.55):(quiet?.83:1.536))
      if(elapsed>=1){
        if(mode==='spin'){
          mode='full'
          if(d<12)sound('chime')
        }else{
          delivered++
          mode='rest'
          if(d<12)sound('pet')
        }
        elapsed=0
        prompt()
      }
    }
    if(!root.visible){
      breathe(t,0,0,0,0,quiet,d)
      return
    }
    skirts(distance)
    scatter(distance)
    const spin=mode==='spin'?elapsed:0
    const transfer=mode==='lift'?smooth(0,1,elapsed):0
    const fill=mode==='rest'?0:mode==='spin'?smooth(.197,.975,spin):1-transfer
    const pumping=smooth(0,.14,spin)*(1-smooth(.846,1,spin))
    const pulse=quiet?0:pumping*sin(TAU*3.89*spin)
    const gesture=quiet?0:1-Math.exp(-7.41*dt)
    focus=mix(focus,+attending,quiet?1:gesture)
    yaw=mix(yaw,clamp(dx*.345,-1,1)*smooth(7,3,d),quiet?0:gesture)
    breathe(t,pumping,pulse,focus,yaw,quiet,d)
    // Six full turns. A cycloid gives zero velocity at both stops and
    // keeps the crank winding forward under the moth's pulsing wings.
    const crank=6*(TAU*spin-sin(TAU*spin))
    turn(fill,quiet?0:crank,focus,delivered,transfer)
    flowers.wind(t,eye,pumping,quiet)
    pull(spin,fill,quiet)
  }
  return {tick,record,restore}
}
