import * as T from 'three'
import {Draw,V,at,col,tint} from './shape.ts'
import {TAU,clamp,mix,smooth,noise,random} from './math.ts'
import {acornKey} from './turtle-key.ts'
import {turtleShell} from './turtle-shell.ts'

const {sin,cos,abs,PI,sqrt,max}=Math

// Lay out the scales once in the animal's own coordinates. Staggered centres
// are mirrored at the seam. A narrow raised edge takes a second wash of ochre.
function parchment(face:boolean){
  const n=face?16:14,m=face?9:16,w=512,h=384
  const sites:{x:number,y:number,t:number}[]=[],rng=random(face?12:978)
  for(let j=0;j<m+2;j++)for(let i=0;i<n;i++){
    sites.push({x:i+.26+(j%2)*.5+(rng()-.5)*.53,y:j-.5+(rng()-.5)*.51,t:rng()})
  }
  const data=new Uint8Array(w*h*4)
  for(let j=0;j<h;j++)for(let i=0;i<w;i++){
    const u=(i+.5)/w,v=(j+.5)/h,a=(u-.5)*TAU,b=(v-.5)*PI
    const ca=cos(a),sa=sin(a),sb=sin(b)
    const x=n*u+.11*sin(v*28+a*2)+.024*sin(v*90+a*9)
    const y=m*v+.17*cos(a*4+v*10)+.018*cos(a*19-v*55)
    const ix=Math.floor(x),iy=clamp(Math.floor(y),0,m-1)
    let near=100,next=100,plate=0
    for(let y0=iy;y0<=iy+2;y0++)for(let x0=ix-1;x0<=ix+1;x0++){
      const k=(x0+n)%n,c=sites[k+y0*n]
      const dx=c.x+x0-k-x,dy=c.y-y,d=dx*dx+dy*dy
      if(d<near){next=near;near=d;plate=c.t}
      else if(d<next)next=d
    }
    const gap=sqrt(next)-sqrt(near)
    const crack=1-smooth(.026,.084,gap)
    const tooth=noise(u*98,v*85)*.64+noise(u*223,v*171)*.36
    const grit=tooth*24+noise(u*33,v*30)*12+12*(rng()-.5)
    const cream=face?
      max(smooth(-.08,-.32,sb-.08*ca),smooth(.53,.68,ca-.18*abs(sa)-1.08*max(0,sb))) :
      smooth(.37,-.13,ca+.21*tooth+.093*sin(v*30+a))
    const bone=face?smooth(.52,.86,ca-.14*abs(sa)-.74*max(0,sb)) : 0
    const fold=face?0:smooth(.67,.07,v)*cos(v*94-1.7*sa-2*cos(a*3))
    const ripple=face?0:sin(a*4+v*26)*8
    const stain=grit+(plate-.5)*25-14*near+ripple
    const ink=1-smooth(.05,.135,gap)
    const dark=61+stain+crack*162-ink*17
    const pale=214+grit*.62+6*plate-crack*28-ink*9+fold*19
    const r=mix(mix(dark,pale,cream),241+grit*.35,bone)
    const g=mix(mix(dark-4-crack*22,pale-37,cream),204+grit*.5,bone)
    const blue=mix(mix(dark+3-crack*61,pale-79,cream),152+grit*.62,bone)
    const p=4*(j*w+i)
    data[p]=clamp(r,0,255);data[p+1]=clamp(g,0,255);data[p+2]=clamp(blue,0,255);data[p+3]=255
  }
  const map=new T.DataTexture(data,w,h)
  map.wrapS=T.RepeatWrapping
  map.magFilter=T.LinearFilter
  map.minFilter=T.LinearMipmapLinearFilter
  map.generateMipmaps=true
  map.colorSpace=T.SRGBColorSpace
  map.needsUpdate=true
  const mtl=new T.MeshLambertMaterial({map,side:T.DoubleSide,vertexColors:true})
  mtl.name='turtleskin'
  return mtl
}

// The neck is drawn straight from the breast to the back of the skull.
// Bend by integrating the tangent over fixed-length vertebrae, so turning
// towards the pier never stretches the scutes or slides the head off its seat.
function longNeck(root:T.Group,skin:T.Material,head:T.Group){
  const count=24,step=4.27/count,draw=new Draw()
  const joints:number[]=[],weights:number[]=[]
  draw.sheet(44,count*4,(u,v)=>{
    const id=Math.min(count-1,Math.floor(count*v)),f=v*count-id
    joints.push(id,id+1,0,0)
    weights.push(1-f,f,0,0)
    const a=TAU*(u-.5),broad=1-smooth(.01,.29,v)
    const ring=sin(93*v+1.61*cos(3*a)-1.7*cos(a)+.31*sin(7*a+v*11))
    const nape=smooth(.865,.985,v)
    const r=.407-.135*smooth(.14,.76,v)+.111*nape+ring*.009*sin(PI*v)-.079*smooth(.965,1,v)
    const height=cos(a)>0?.71+.32*smooth(.11,.29,v):1.04+.13*broad
    return V(sin(a)*(r+.488*broad),cos(a)*r*height*(1-.262*nape)+.04*nape,-.64*broad*sin(a)**2+v*count*step)
  },(u,v)=>{
    const a=TAU*(u-.5),throat=smooth(.18,-.65,cos(a))
    const cheek=.117*sin(93*v+1.61*cos(3*a)-1.7*cos(a))
    const fold=cos(96*v+4.8*abs(sin(a))+.29*sin(9*a))
    const wash=.095+.166*fold-.27*max(0,-fold)**5
    return tint(0xffffff,.81+.18*smooth(.14,.65,v)+mix(cheek,wash,throat))
  },undefined,true)
  const geo=draw.geometry()
  geo.setAttribute('skinIndex',new T.Uint16BufferAttribute(joints,4))
  geo.setAttribute('skinWeight',new T.Float32BufferAttribute(weights,4))
  const mesh=new T.SkinnedMesh(geo,skin)
  mesh.name='Tide turtle · neck'
  mesh.castShadow=mesh.receiveShadow=true
  const bones=Array.from({length:count+1},(_,i)=>{
    const bone=new T.Bone()
    bone.position.z=i*step
    mesh.add(bone)
    return bone
  })
  mesh.bind(new T.Skeleton(bones))
  mesh.boundingSphere=new T.Sphere(V(0,.83,3.85),3.57)
  geo.addEventListener('dispose',()=>mesh.skeleton.dispose())
  root.add(mesh)
  const start=V(0,.01,2.09),tangent=V(),last=V()
  let moored=1,pace=0,lean=0,notice=0,regard=0,follow=0
  function pose(time:number,dt:number,speed:number,turn:number,calm:boolean,pierAttention:number,dive:number){
    // Fast attention, slower head turn, then the shoulders catch up. All three
    // can reverse mid-gesture if the visitor steps away or boards early.
    notice=mix(notice,calm?clamp(pierAttention):0,1-Math.exp(-dt*3.65))
    regard=mix(regard,notice,1-Math.exp(-dt*2.85))
    follow=mix(follow,regard,1-Math.exp(-dt*2.95))
    const glance=.65*regard+.35*follow
    const curiosity=max(0,notice-follow)

    moored=mix(moored,calm?1:follow,1-Math.exp(-dt*1.59))
    pace=mix(pace,speed,1-Math.exp(-dt*2.08))
    lean=mix(lean,turn,1-Math.exp(-dt*1.65))
    const cruising=1-moored
    const focus=time-.6
    const nod=smooth(.89,1,cos(.482*focus-2.59))
    const pitch=.08+.09*moored+.04*sin(focus*1.34)+.23*nod
    const yaw=.99*moored+.275*lean+.115*sin(focus*.78)
    head.rotation.set(mix(pitch,.012+.026*sin(focus*1.34)+.052*nod,glance)-.102*curiosity,
      mix(yaw,2.66+.038*sin(focus*.78),glance),
      .056*sin(focus*.86)-.059*lean-.19*curiosity-.058*glance,'YXZ')
    // Stretch forward, search by touch, then hold up the catch. The shape
    // is a function of film time so the take can also be scrubbed backwards.
    const performing=smooth(0,.11,dive)*(1-smooth(.87,1,dive))
    const plunge=smooth(.106,.307,dive)*(1-smooth(.427,.662,dive))
    const search=smooth(.23,.32,dive)*(1-smooth(.434,.529,dive))
    const proudly=smooth(.48,.693,dive)
    const rummage=sin((dive-.314)*41)*search
    const tip=sin((dive-.654)*TAU*4.5)*smooth(.644,.68,dive)*(1-smooth(.68,.85,dive))
    if(performing){
      const bow=.87*plunge+.21*smooth(.065,.18,dive)-.34*proudly+.087*search*cos(63*dive)
      const aim=.28+.53*rummage+.6*proudly
      head.rotation.set(mix(head.rotation.x,bow-.067*tip,performing),
        mix(head.rotation.y,aim,performing),
        mix(head.rotation.z,.13*rummage-.107*proudly+.068*tip,performing),'YXZ')
    }
    bones[0].position.copy(start)
    for(let i=0;i<=count;i++){
      const v=i/count,bone=bones[i],t=time-.56*v
      const upper=smooth(.245,.55,v),crest=smooth(.59,.98,v)
      const nod=smooth(.89,1,cos(.482*t-2.59))*(.105+.158*moored)*(1-.88*follow)
      const spine=.108+1.60*smooth(.145,.546,v)+upper*(.033*sin(1.34*t)-.045*pace)
      const pitch=mix(spine,-head.rotation.x,smooth(.643,.993,v))-nod*sin(PI*crest)*.41
      // Distribute the turn around the upright portion while letting the
      // upper arc continue towards the visitor. Keep the breast anchored.
      const greeting=follow*smooth(.30,.948,v)
      const yaw=crest*(.56*moored+.13*lean+.09*cruising+.07*sin(.78*t))+1.81*greeting
      const roll=upper*(1-crest)*(.154+.312*cruising+.061*lean+.046*sin(t*1.06)+.085*follow-.78*follow*(1-follow))
      // Let the nape follow the jaw through the last few sections.
      const jaw=smooth(.73,.97,v)
      // The base stays planted. The crest rises last, drawing the beak
      // through the surface instead of translating the skull vertically.
      const curl=smooth(.13,.43,v),reach=smooth(.33,.81,v)
      const deep=mix(.108+.39*curl,-head.rotation.x,reach)+.085*search*sin(v*10+dive*38)
      const arc=mix(.108+1.59*smooth(.145,.546,v),-head.rotation.x,smooth(.64,.992,v))
      const bend=mix(pitch,mix(arc,deep,plunge),performing)
      const aim=mix(yaw,reach*(.23+.49*rummage+.49*proudly),performing)
      const tilt=mix(roll,upper*(1-crest)*(.18+.12*plunge+.13*rummage),performing)
      bone.rotation.set(-bend,mix(aim,head.rotation.y,jaw),mix(-tilt,head.rotation.z,jaw),'YZX')
      tangent.set(0,0,1).applyQuaternion(bone.quaternion)
      if(i)bone.position.copy(bones[i-1].position).addScaledVector(last,step*.5).addScaledVector(tangent,step*.5)
      last.copy(tangent)
    }
    head.position.copy(bones[count].position).addScaledVector(tangent,.161)
    // Trigger the blink only during an active turn toward the visitor.
    return smooth(.0,.16,abs(regard-.38))+(1-smooth(.15,.29,notice-follow))
  }
  // The immersed tip sweeps well ahead of the neck. Follow the actual
  // contact up the spine after the boat's world matrices have been updated.
  const contact=V(),end=V()
  function waterline(snout:T.Object3D){
    let a=snout.matrixWorld.elements
    if(a[13]>=0)return
    for(let i=count+1;i>=0;i--){
      const b=(i>count?head:bones[i]).matrixWorld.elements
      if(b[13]>0)return contact.set(a[12],0,a[14]).lerp(end.set(b[12],0,b[14]),-a[13]/(b[13]-a[13]))
      a=b
    }
  }
  return {pose,waterline}
}

function turtleHead(root:T.Group,skin:T.Material){
  const head=at(root),neck=longNeck(root,skin,head)
  head.name='Tide turtle · head'
  const face=new Draw(),horn=new Draw()
  // The lower mandible tucks behind the cutting edge of the beak.
  const surface=(a:number,b:number)=>{
    const lat=cos(b),front=cos(a),s=sin(b)
    const bill=smooth(.48,1,front)*smooth(-.37,-.204,s)*(1-smooth(-.18,.75,s))
    const w=lat*(1-.16*smooth(.4,1,front)+.04*s)
    const cheek=smooth(.42,1.21,abs(a))*smooth(1.6,1.28,abs(a))*smooth(.36,.18,abs(s))
    return V(.463*w*sin(a),.365*s+.021-.042*front*lat-.027*bill-.017*lat*cos(7*a)*bill+.038*cheek,
      .545*lat*front+.082*bill-.065*max(0,-s)*front)
  }
  face.sheet(84,48,(u,v)=>surface((u-.5)*TAU,(v-.5)*PI),(_u,v)=>tint(0xffffff,.77+.23*smooth(.09,.52,v)))
  face.build(head,parchment(true))
  const lip=(a:number)=>surface(a,-PI/16).addScaledVector(V(sin(a),0,cos(a)),.007)
  const mouth=Array.from({length:43},(_,i)=>lip((i/21-1)*1.21))
  horn.stroke(mouth,t=>.002+.008*sin(t*PI)**.47,0x43232a,7,56)
  const blinks:T.Group[]=[]
  for(const sign of [-1,1]){
    const hole=surface(sign*.137,.29)
    const nostril=new T.Quaternion().setFromEuler(new T.Euler(-.46,.32*sign,.32*sign))
    horn.egg(hole,[.021,.029,.014],0xba8050,10,8,nostril)
    horn.egg(hole.clone().add(V(0,.004,.009)),[.012,.019,.012],0x46272a,10,8,nostril)
    const a=sign*.768,b=.232
    const center=surface(a,b),normal=surface(a+.01,b).sub(center).cross(surface(a,b+.01).sub(center)).normalize()
    const q=new T.Quaternion().setFromUnitVectors(V(0,0,1),normal)
    const P=(x:number,y:number,z:number)=>V(sign*x,y,z).applyQuaternion(q).add(center)
    const far=P(0,0,-.014)
    horn.egg(far,[.126,.101,.041],0x735444,30,16,q)
    const blink=at(head,far)
    blink.quaternion.copy(q)
    blinks.push(blink)
    const eye=new Draw()
    eye.egg([0,0,.03],[.1,.081,.041],0x2a1b23,22,14)
    // Paint the iris from the pupil out, with broken rays of amber
    // on the lower rim and the shadow of the lid across the top.
    eye.sheet(40,9,(u,v)=>V(.079*sin(TAU*u)*v,.07*cos(TAU*u)*v,.046+.033*sqrt(1-v*v)),(u,v)=>{
      const a=TAU*u,lit=smooth(.4,-.95,cos(a))
      const ray=.5+.28*cos(11*a)+.22*sin(17*a)
      return col(0x482337).lerp(col(0xf49a36),lit)
        .lerp(col(0xffdc87),lit*ray*smooth(.46,.84,v)).lerp(col(0x411e2b),smooth(.81,1,v))
    })
    eye.egg([-.014*sign,.001,.066],[.052,.052,.018],(_u,v)=>
      col(0x180e20).lerp(col(0x4c4874),smooth(.43,.8,v)),20,12)
    eye.egg([-.023,.031,.079],[.015,.013,.007],0xfff7da,9,6)
    eye.egg([.002,.039,.078],[.005,.005,.004],0xbbecff,7,4)
    eye.egg([.01*sign,-.024,.081],[.007,.006,.005],0xffd781,7,5)
    eye.build(blink,'ink',false,false)
    for(const lower of [-1,1]){
      const curve=Array.from({length:13},(_,i)=>{
        const t=i/12,r=sin(PI*t)
        return P((t-.5)*.223,lower*(lower<0?.081:.078)*r+.041*(t-.5),.033*r+.007)
      })
      horn.stroke(curve,[.002,.018,.019,.016,.003],lower>0?0x38242a:0xc49769,8,17)
      if(lower>0)horn.stroke(curve.map(p=>p.clone().add(V(0,.026,0))),[.009,.026,.022,.018,.004],0x9c7757,8,16)
    }
    for(let i=0;i<3;i++){
      horn.stroke(Array.from({length:7},(_,j)=>{
        const t=j/6,angle=.91+i*.071+t*.78
        return surface(sign*angle,-.43-i*.119+.203*t+.031*sin(6*t)).multiplyScalar(1.013)
      }),[.001,.005,.004,.001],0x956b4b,5,9)
    }
  }
  horn.build(head)
  const snout=at(head,lip(0))
  snout.name='Tide turtle · beak'
  return {neck,blinks,snout}
}

function paddle(root:T.Group,skin:T.Material,side:number,rear:boolean){
  const fin=at(root,[side*(rear?.49:.565),rear?-.052:.099,rear?-1.44:1.65])
  const draw=new Draw(),tip=V()
  const shape=(u:number,v:number)=>{
    v=1-(1-v)**1.55
    const a=TAU*(u-.5),span=sin(v*PI)
    const arc=sqrt(max(0,1-v**4))
    const w=(rear?.34+.154*span:.36+.24*span)*arc
    const h=(rear?.15:.23)*arc*(1-.61*v)+.022*span
    const chord=sin(a)*w
    const x=rear?1.244*v+.79*chord:2.64*v+.52*v*chord
    // Thin, deep-set roots keep the inner edge clear of the deck on even the
    // strongest recovery. Most of the arc comes from the shoulder outside.
    const clear=smooth(.08,.43,v)
    const y=h*cos(a)*(.69+.31*clear)+.16*span*clear-(rear?.132:.39)*v*v-.09*chord-(rear?.055:.087)*(1-clear)
    const z=rear?-1.91*v+.52*chord:-1.10*v*v+.39*span+chord
    return V(x*side,y,z)
  }
  draw.sheet(32,36,shape,(u,v)=>tint(0xffffff,.75+.25*smooth(0,.3,v)-.07*cos(22*u+v*5)),
     (u,v)=>[u,.08+.704*(1-(1-v)**1.41)],side<0)
  const mesh=draw.build(fin,skin)
  const flex=mesh.geometry.attributes.position.clone()
  for(let i=0;i<flex.count;i++){
    const v=mesh.geometry.attributes.uv.getY(i)
    flex.setY(i,flex.getY(i)+(rear?.067:.232)*v*v*v)
  }
  mesh.geometry.morphAttributes.position=[flex]
  mesh.updateMorphTargets()
  const end=shape(.5,1)
  return {tip,stroke(phase:number,effort:number,turn:number){
    // The wrist lags the shoulder through the pull and recovers edge-on.
    const pull=sin(phase),sweep=cos(phase)
    fin.rotation.set((rear?.09:.15)*effort*sweep,
      side*(rear?.15:.19)*effort*sweep+turn*(rear?.24:.09),
      side*(rear?.103:.214)*pull*effort,'YZX')
    const bend=-.76*sweep*effort
    mesh.morphTargetInfluences![0]=bend
    tip.copy(end)
    tip.y+=bend*(rear?.067:.232)
    tip.applyQuaternion(fin.quaternion).add(fin.position)
  }}
}

export function tideTurtle(){
  const root=new T.Group()
  root.name='Tide turtle'
  const shell=turtleShell()
  root.add(shell)
  const skin=parchment(false)
  const {neck,blinks,snout}=turtleHead(root,skin)
  const carry=acornKey(snout)
  const fins=[paddle(root,skin,-1,false),paddle(root,skin,1,false),
    paddle(root,skin,-1,true),paddle(root,skin,1,true)]
  const tail=at(root,[0,.034,-2.44])
  const tailSkin=new Draw()
  tailSkin.sheet(16,20,(u,v)=>{
    const a=(u-.5)*TAU,w=(1-v)**.71
    return V(sin(a)*.19*w,.143*w*cos(a)-.054*sin(v*PI),-1.16*v)
  },0xf4dfbf,(u,v)=>[u,.67*v])
  tailSkin.build(tail,skin)
  let angle=.25,energy=.23,steer=0
  function tick(time:number,dt:number,speed:number,turn:number,calm:boolean,pierAttention=0,dive=0){
    const rate=clamp(abs(speed))
    energy=mix(energy,(calm?.11:.22)+.78*rate,1-Math.exp(-dt*3.5))
    steer=mix(steer,turn,1-Math.exp(-dt*3))
    angle+=dt*(.68+2.65*rate)*(speed<-.06?-1:1)
    shell.swing(time,dt,root,speed,turn,calm)
    const reaction=neck.pose(time,dt,rate,steer,calm,pierAttention,dive)
    carry(dive)
    tail.rotation.y=.133*sin(angle-.52)-.28*steer
    tail.rotation.x=.056*sin(angle*.77)
    const diving=smooth(.215,.243,dive)*(1-smooth(.26,.31,dive))
    const blink=smooth(.0,.133,abs((time+.14)%5.81-2.1))
    const shut=Math.min(reaction,1-diving,mix(blink,1,smooth(.5,.645,dive)*(1-smooth(.848,.958,dive))))
    for(const lid of blinks)lid.scale.set(1,.011+.989*shut,.56+.44*shut)
    // Linger in the recovery, then accelerate through the power stroke.
    const stroke=angle-.37*sin(angle)
    for(let i=0;i<4;i++){
      const side=i%2===0?-1:1
      fins[i].stroke(stroke+(i<2?0:1.8)+.057*side,clamp(energy+.22*side*steer),steer)
    }
  }
  tick(0,0,0,0,false)
  return {root,tick,snout,compass:shell.compass,get throat(){return neck.waterline(snout)},finTips:fins.map(f=>f.tip)}
}
