import * as T from 'three'
import { Draw, V, at, col, material, tint, type Hue } from './shape.ts'
import { clamp, mix, smooth, TAU } from './math.ts'
import { skyPhase } from './atmosphere.ts'
import { landSurface } from './land.ts'
import type { World, Update } from './world.ts'
import type { Boundaries } from './walk.ts'

// A tide cradle. Each young sailfin dries its gills in a folded leaf.
// When it lifts off, the palm springs up and catches the fresh droplets.
const { sin, cos, abs, PI, sqrt, pow, exp, min, max, atan2, hypot }=Math
const px=-19.005,pz=16.97,yaw=-.59
const ink=0x18253d,deep=0x155068,sea=0x19817b,light=0x85d177
const ivory=0xfff2ca,gold=0xffcb4e,orange=0xf17639,red=0xbf3c39,blue=0x2779a5
const blend=(a:Hue,b:Hue,t:number)=>col(a).lerp(col(b),clamp(t))
const stroke=(v:number)=>.5+.5*cos(TAU*v)
const pulse=(t:number)=>smooth(0,.22,t)*smooth(1,.33,t)

// One skinned batch. Rest coordinates are relative to each pivot, even
// for parts like the eyes and gills riding a breathing, hopping animal.
class Pivot extends T.Bone {
  readonly rest:T.Vector3
  readonly slot:number
  readonly offset:T.Vector3
  constructor(slot:number,name:string,parent:Pivot|null,offset:T.Vector3){
    super()
    this.slot=slot
    this.offset=offset
    this.name=name
    this.rest=offset.clone()
    this.position.copy(offset)
    if(parent){
      parent.add(this)
      this.rest.add(parent.rest)
    }
  }
}

// Sample every other row and column beyond the beach. Keep the same
// outline ends and share the original skin weights and painted vertices.
class Brush extends Draw {
  distant:number[]=[]
  detail=false
  private keep(start:number){
    for(let i=start;i<this.indices.length;i++)this.distant.push(this.indices[i])
  }
  // Keep the support surface fixed through the distance switch. Even
  // a small change to these chords would cut through the eggs.
  contact(...args:Parameters<Draw['sheet']>){
    const first=this.indices.length
    super.sheet(...args)
    this.keep(first)
  }
  override sheet(...args:Parameters<Draw['sheet']>){
    const vertex=super.sheet(...args)
    if(this.detail)return vertex
    const [n,m,,,,flip]=args,dx=n>=8?2:1,dy=m>=5?2:1
    for(let j=0;j<m;j+=dy)for(let i=0;i<n;i+=dx){
      const a=vertex+j*(n+1)+i,b=a+min(n-i,dx),row=min(m-j,dy)*(n+1)
      if(flip)this.distant.push(a,a+row,b,a+row,b+row,b)
      else this.distant.push(a,b,a+row,b,b+row,a+row)
    }
    return vertex
  }
  override stroke(...args:Parameters<Draw['stroke']>){
    const start=this.indices.length
    super.stroke(...args)
    if(!this.detail)this.keep(start)
  }
}

class Palm {
  private draw=new Brush()
  private bones:Pivot[]=[]
  private slots:number[]=[]
  private weights:number[]=[]
  private lamps:{first:number,end:number,delay:number,duration:number,night:number,power:number,warm:number,travel?:Float32Array}[]=[]
  readonly root=this.joint(null,'Rhizome')
  joint(parent:Pivot|null,name:string,offset=V()){
    const j=new Pivot(this.bones.length,name,parent,offset)
    this.bones.push(j)
    return j
  }
  part(j:Pivot,build:(d:Brush)=>void,detail=false,base?:Pivot,weight?:(y:number)=>number){
    const d=this.draw,start=d.count
    d.detail=detail
    build(d)
    for(let n=start;n<d.count;n++){
      const k=n*3
      d.pos[k]+=j.rest.x;d.pos[k+1]+=j.rest.y;d.pos[k+2]+=j.rest.z
      const a=weight?weight(d.pos[k+1]):1
      this.slots.push(j.slot,base?.slot??0,0,0)
      this.weights.push(a,1-a,0,0)
    }
  }
  // Amber from the fins runs along each branch to the eggs. Keep the
  // highlights in the same skin, so they cannot slip off a rocking leaf.
  light(first:number,delay:number,duration:number,night:number,power:number,warm=0,along?:(x:number,y:number)=>number){
    const d=this.draw,travel=along?new Float32Array(d.count-first):undefined
    if(along&&travel)for(let i=first;i<d.count;i++){
      travel[i-first]=along(d.pos[i*3],d.pos[i*3+1])/duration
    }
    this.lamps.push({first:first*3,end:d.count*3,delay,duration,night,power,warm,travel})
  }
  finish(parent:T.Group){
    const geo=this.draw.geometry()
    geo.setAttribute('skinIndex',new T.Uint16BufferAttribute(this.slots,4))
    geo.setAttribute('skinWeight',new T.Float32BufferAttribute(this.weights,4))
    const near=this.draw.indices.length,far=this.draw.distant.length
    geo.setIndex([...this.draw.indices,...this.draw.distant])
    geo.setDrawRange(0,near)
    const mesh=new T.SkinnedMesh(geo,material('paint'))
    mesh.name='Tide cradle and sailfins'
    mesh.add(this.root)
    mesh.bind(new T.Skeleton(this.bones))
    mesh.castShadow=mesh.receiveShadow=true
    mesh.boundingSphere=new T.Sphere(V(0,.696,0),1.223)
    geo.addEventListener('dispose',()=>mesh.skeleton.dispose())
    parent.add(mesh)
    const paint=geo.attributes.color as T.BufferAttribute
    paint.setUsage(T.DynamicDrawUsage)
    const base=paint.array.slice(),lamps=this.lamps
    let dusk=-1,elapsed=-1
    return {
      detail:(small:boolean)=>geo.setDrawRange(small?near:0,small?far:near),
      expose:(age:number)=>{
        const night=smooth(.51,.984,skyPhase.value)
        const active=min(3.62,age)
        if(night===dusk&&elapsed===active)return
        elapsed=active
        dusk=night
        // Clear only before a full refresh. During a series of game
        // steps without a draw, the next upload still gets every lamp.
        paint.clearUpdateRanges()
        for(const lamp of lamps){
          const t=(age-lamp.delay)/lamp.duration
          const power=lamp.power*(1+night*6.4),still=night*lamp.night
          const common=still+power*pulse(t)
          // Night light is very blue. Restore the red in amber pigments
          // while the hatchling's sails and each bead stay cool.
          const amber=night*lamp.warm
          const red=1+3.14*amber,green=1+amber,blue=1-.45*amber
          for(let i=lamp.first,j=0;i<lamp.end;i+=3,j++){
            const gain=lamp.travel?still+power*pulse(t-lamp.travel[j]):common
            paint.array[i]=base[i]*(1+gain*red)
            paint.array[i+1]=base[i+1]*(1+gain*green)
            paint.array[i+2]=base[i+2]*(1+gain*blue)
          }
          paint.addUpdateRange(lamp.first,lamp.end-lamp.first)
        }
        paint.needsUpdate=true
      }
    }
  }
}

// The same cupped surface places the animal, the golden trim and the
// landing points for the water it shakes off. +Z faces the footpath.
const depth=(v:number)=>v<0?.273:.242
const halfSpan=16,halfFold=10
function cup(x:number,v:number){
  const a=x*x,w=pow(max(0,1-a),.58),q=v*v
  const edge=.205*a*a+.019*a+.016*x*a
  const fold=.032*q+(v<0?.142:.036)*q*q
  return V(.432*x,edge+w*fold,depth(v)*w*v)
}
// A drop sits on the drawn triangle as it dwindles. The analytic cup
// curves just underneath its chords near the curled outer lip.
function seat(x:number,v:number){
  const u=x*halfSpan,w=v*halfFold
  const i=Math.floor(u),j=Math.floor(w),f=u-i,g=w-j
  const flip=f+g>1?1:0
  const point=(a:number,b:number)=>cup((i+a)/halfSpan,(j+b)/halfFold)
  const end=point(flip,flip)
  const dx=point(1-flip,flip).sub(end),dz=point(flip,1-flip).sub(end)
  end.addScaledVector(dx,abs(f-flip)).addScaledVector(dz,abs(g-flip))
  return {end,normal:dz.cross(dx).normalize()}
}
function pearl(d:Draw,p:T.Vector3,r:number,hue=0x92eeec){
  d.egg(p,[r,r*.91,r],(u,v)=>blend(0x237a96,hue,.21+.81*v).multiplyScalar(1.46),11,7)
  d.egg(p.clone().addScaledVector(V(-.39,.53,.63),r),[.27*r,.22*r,.26*r],tint(0xfffeed,2.1),6,4)
}
function hammock(rig:Palm,leaf:Pivot,delay:number){
  rig.part(leaf,d=>{
    d.contact(2*halfSpan,2*halfFold,(u,v)=>cup(2*u-1,2*v-1),(u,v)=>{
      const x=abs(2*u-1),q=abs(2*v-1)
      const rib=pow(stroke(5*x-.77*q),5)
      const tone=blend(0x135366,0x3eb089,.08+.69*q+.31*x)
      tone.lerp(col(0xbfd75b),.6*smooth(.64,1,x)+.25*rib)
      if(q>.99)tone.lerp(col(0xffc946),.72)
      return tone.multiplyScalar((.54+.56*smooth(.24,.77,x+q))*(1-.14*cos(v*TAU*5)))
    },undefined,true)
  })
  rig.part(leaf,d=>{
    const lip=d.count
    for(const s of [-1,1]){
      const rim=Array.from({length:23},(_,i)=>cup((i-11)/11,s))
      d.stroke(rim,t=>.003+.005*sin(PI*t),(u,v)=>blend(gold,orange,.33+.32*cos(8*PI*v)).multiplyScalar(1.35),5,24)
      for(let k=0;k<4;k++){
        const x=(.39+.142*k)*s
        const p=cup(x,-.83)
        pearl(d,p,.011+.006*stroke(.31*k))
      }
      const prong=cup(s,0)
      const tip=prong.clone().add(V(.018*s,.043,-.014))
      d.stroke([prong.clone().add(V(-s*.01,-.02,0)),prong,prong.clone().add(V(.023*s,.025,-.009)),tip],
        [.013,.009,.005,.002],gold,6,9)
      d.egg(tip,[.012,.017,.011],tint(orange,1.2),8,4)
    }
    rig.light(lip,delay,.78,3.81,2.24,.82,x=>.36*abs(x))
    // Thin fan veins on the shaded outside. The narrow central rib flows
    // into the stalk, so there is no hard join beneath the hammock.
    const radius=(t:number)=>.004+.014*sin(PI*t)
    const spine=Array.from({length:23},(_,i)=>cup((i-11)/11,0).add(V(0,-radius(i/22),0)))
    d.stroke(spine,radius,0x288575,6,22)
    for(const s of [-1,1])for(let k=0;k<3;k++){
      const x=.096+.236*k
      d.stroke([cup(x*s,0),cup((x+.103)*s,.4),cup((x+.19)*s,.72),cup((x+.213)*s,.96)]
        .map((p,j)=>p.add(V(0,-.005+.0013*j,0))),[.005,.004,.003,.001],0x9ccb64,4,6)
    }
  },true)
}

function rosette(rig:Palm,height:(x:number,z:number)=>number,base:number){
  const fan=[
    [-1.64,.55,.209,.118],[-1.04,.507,.252,.133],[-.37,.463,.293,.131],
    [.42,.422,.326,.119],[.811,.491,.341,.097],[2.03,.581,.385,.109],
    [2.58,.56,.586,.083],[2.94,.551,.449,.127],[3.52,.58,.696,.112],[4.04,.51,.472,.126],
  ]
  const bed=rig.joint(rig.root,'Catch leaves',V(0,.049,0))
  rig.part(rig.root,d=>{
    d.egg([0,.038,0],[.201,.204,.165],(u,v)=>blend(0x194d50,0x83bb4a,v)
      .multiplyScalar(.64+.29*stroke(u*8)),32,14,undefined,(p,u,v)=>{
        const rib=1+.071*cos(8*TAU*u)*sin(PI*v)
        p.x*=rib;p.z*=rib
      })
  })
  rig.part(rig.root,d=>{
    // Knotted toes disappear beneath the actual sand triangles. The
    // slope is steeper on the shoreward side of the bulb.
    for(let i=0;i<8;i++){
      const a=TAU*i/8,bend=.174*sin(3.74*i)
      const root=(r:number,lift:number,k=1)=>{
        const x=sin(a+bend*k)*r,z=cos(a+bend*k)*r
        const y=height(px+cos(yaw)*x+sin(yaw)*z,pz-sin(yaw)*x+cos(yaw)*z)
        return V(x,y-base+lift,z)
      }
      d.stroke([V(.067*sin(a),.157,.067*cos(a)),root(.15,.068,.51),
        root(.224,.029),root(.28+.039*cos(2.18*i),-.047)],
        [.042,.029,.018,.004],(u,v)=>blend(0x70984b,0x455038,v)
          .multiplyScalar(.81+.21*stroke(3*u)),6,9)
    }
  },true)
  // The low scales shed the tide. Each rounded tip curls down to the
  // local sand instead of leaving a flat, cut-off ring on the slope.
  rig.part(rig.root,d=>{
    for(let i=0;i<8;i++){
      const a=TAU*(i+.46)/8,r=.296+.038*sin(i*2.11)
      const y=height(px+r*sin(a+yaw),pz+r*cos(a+yaw))-base
      d.sheet(8,10,(u,v)=>{
        const q=2*u-1,t=sin(PI*v)
        const w=.071*q*pow(t,.68)
        const length=mix(.111,r,v)+.027*t
        const arch=.026*t*(1-q*q)+.015*sin(TAU*v)*q
        const h=mix(.153,y+.009,v*v)+arch
        return V(length*sin(a)+w*cos(a),h,length*cos(a)-w*sin(a))
      },(u,v)=>{
        const k=abs(2*u-1)
        const c=blend(0x135367,0x83c658,v*.8+.21*k)
        c.lerp(col(0xe6cf61),.39*smooth(.64,.99,v)*stroke(3*u))
        return c.multiplyScalar((.61+.38*v)*(k===0?1.64:.99-.14*cos(TAU*3*u)))
      })
    }
  },true)
  for(const [i,[a,l,h,w]] of fan.entries()){
    const blade=(u:number,v:number)=>{
      const t=2*u-1,f=sin(PI*v)
      const width=w*t*pow(f,.78)*(1+.042*cos(11*PI*v))
      const r=.021+l*v,theta=a+.147*f*sin(i*1.8)
      const py=.04+h*(v+.43*f)+width*t*.33+.018*width*sin(5*PI*v)
      return V(r*sin(theta)+width*cos(theta),py,r*cos(theta)-width*sin(theta))
    }
    rig.part(bed,d=>{
      d.sheet(6,12,blade,(u,v)=>{
        const k=abs(2*u-1)
        const c=blend(0x114753,i%3?0x42a874:0x9cc841,v+.12*sin(a*2))
        const splash=smooth(.32,.8,stroke(5.3*v-.41*k+.3*i))
        return c.lerp(col(light),k===0?.5:.45*splash*k).multiplyScalar(.57+.79*v+.24*u)
      })
    })
    rig.part(bed,d=>{
      const vein=d.count
      d.stroke(Array.from({length:7},(_,j)=>blade(.5,j/6)),[.009,.005,.002],0xb3cf59,4,9)
      if(i>=1&&i<=4){
        const descending=i===2||i===3
        rig.light(vein,descending?.747:i===1?.987:1.12,.47,.08,2.51,.89,
          (_x,y)=>.244*(descending?1-y/h:y/h))
      }
      if(i%3===1)pearl(d,blade(.63,.73).add(V(0,.009,0)),.018)
    },true)
  }
  return bed
}

// Pearly spotted capsules and the last two unfurled nursery bracts.
function clutch(rig:Palm,leaf:Pivot){
  rig.part(leaf,d=>{
    // Each capsule touches a different slope. Offsets measured against
    // the triangles under the curved shell leave ~0.1 mm at final scale.
    const nest=[[-.127,-.044,.103,.0004],[.119,-.064,.107,.00084],[.002,.116,.077,.00183]]
    for(const [i,[x,z,r,seat]] of nest.entries()){
      const start=d.count,side=x/.432
      const base=cup(side,z/(depth(z)*pow(1-side*side,.58))).y+seat
      d.egg([x,base+1.24*r,z],[r,1.24*r,r],(u,v)=>{
        const dot=stroke(5*u+v)*stroke(3*v)
        return blend(0x20867a,0xffe7a6,smooth(.26,.694,v)).lerp(col(0xfd8542),.91*smooth(.56,.8,dot)).multiplyScalar(1.32)
      },24,16)
      d.egg([x-.32*r,base+2.18*r,z+.52*r],[.141*r,.165*r,.128*r],tint(ivory,1.4),6,4)
      rig.light(start,1.58+.178*i,1.64,1.04,1.18,.96)
    }
    for(const s of [-1,1])d.sheet(6,11,(u,v)=>{
      const q=2*u-1
      const foot=cup(s*.71,0)
      return foot.add(V(s*(.079*sin(PI*v)-.24*v*v),.348*v,.198*q*pow(sin(PI*v),.62)))
    },(u,v)=>blend(sea,0xc6d757,v).multiplyScalar(u===.5?1.24:.814+.151*cos(u*TAU*3)))
  })
}

// The forehead band and cheek spots follow the profile, so all angles
// carry the same pattern. A slightly broad lower pole rests on the fold.
const belly=.00055,H=.178
function bodyPoint(a:number,t:number){
  const r=sqrt(max(0,1-t*t))
  return V(.224*(1-.131*t)*r*sin(a),belly+H*pow(1+t,t<0?1.14:1),.188*(1-.091*t)*r*cos(a))
}
function faceAt(x:number,y:number){
  const b=(y-belly)/H,t=(b>1?b:pow(b,1/1.14))-1
  const u=x/(.224*(1-.131*t))
  return V(x,y,.188*(1-.091*t)*sqrt(max(0,1-t*t-u*u)))
}
function head(rig:Palm,body:Pivot,young:boolean){
  const crown=young?0x38a799:0x255784
  const echo=young?.382:0
  rig.part(body,d=>{
    const skin=d.count
    const rows=28
    d.sheet(56,rows,(u,v)=>{
      const a=TAU*(u-.5),j=Math.round(v*rows)
      const brow=-.249+.986*smooth(-.25,.74,cos(a))-.138*exp(-12*a*a)+.047*cos(6*a)
      const t=j<18?mix(-1,brow-.018,1-cos(j/17*PI*.5)):mix(brow,1,sin((j-18)/10*PI*.5))
      return bodyPoint(a,t)
    },(u,v,p)=>{
      const j=Math.round(v*rows),a=TAU*(u-.5)
      const tone=j<18?blend(0xf0b678,ivory,smooth(.019,.153,p.y)):blend(deep,crown,smooth(.14,.34,p.y))
      if(j===18)tone.lerp(col(young?light:blue),.47)
      if(j<18){
        const blush=((abs(p.x)-.143)/.031)**2+((p.y-.172)/.021)**2
        if(p.z>.035)tone.lerp(col(0xf07755),.88*exp(-blush))
        tone.multiplyScalar((.64+.69*smooth(.026,.127,p.y))*(.89+.15*cos(a)))
      }else tone.multiplyScalar(.97+.114*cos(8*a)+.128*cos(4*a+2*p.y))
      return tone
    })
    rig.light(skin,.28+echo,.75,1.35,.133,.24)
    for(const s of [-1,1]){
      const lid=[-.023,-.014,0,.014,.023].map(x=>faceAt(.094*s+x,.214-.006*(1-(x/.023)**2)).add(V(0,0,.0012)))
      d.stroke(lid,[.0018,.0037,.004,.0037,.0018],ink,5,8)
      // Tiny bronze gill bars taper back towards the frill.
      for(let j=0;j<3;j++){
        const t=.069+.089*j,a=s*(1.48+.055*j)
        d.stroke([bodyPoint(a,t),bodyPoint(a+.12*s,t-.054),bodyPoint(a+.24*s,t-.076)],
          [.0038,.006,.001],j===2?gold:orange,5,5)
      }
    }
    const lip=[[-.037,.158],[-.018,.152],[0,.157],[.018,.152],[.037,.158]]
    d.stroke(lip.map(([x,y])=>faceAt(x,y).add(V(0,0,.0016))),[.0016,.0037,.0035,.0037,.0016],ink,6,12)
  })
  rig.part(body,d=>{
    // A crown of drops in the same arc as the parent plant's seeds.
    const glints=d.count
    for(const s of [-1,1])for(let j=0;j<4;j++){
      const p=bodyPoint(s*(.78+j*.391),.81-.086*j+.061*sin(j*2))
      const r=.006+.005*stroke(j*.31)
      d.egg(p,[r,r,r],j%2?ivory:gold,7,4)
    }
    for(const s of [-1,1])for(let i=0;i<3;i++){
      const p=faceAt(s*(.14+.013*i),.167+.007*sin(i*2))
      d.egg(p,[.0045,.0035,.0047],tint(0xffb047,1.24),6,3)
    }
    const spot=bodyPoint(0,.789)
    d.egg(spot,[.014,.017,.013],tint(gold,1.35),10,6)
    rig.light(glints,.096+echo,.97,3.52,1.86,.94)
  },true)
  const eyes:Pivot[]=[]
  for(const s of [-1,1]){
    const e=faceAt(s*.094,.216)
    const eye=rig.joint(body,'Lid',e)
    eyes.push(eye)
    const normal=V(.41*s,.24,.881).normalize()
    const q=new T.Quaternion().setFromUnitVectors(V(0,0,1),normal)
    rig.part(eye,d=>{
      d.egg([0,0,0],[.029,.035,.014],(_,v)=>blend(0x255d6d,ink,smooth(.14,.482,v)),20,12,q)
      const dots=d.count
      d.egg(V(-.006,.012,.013).applyQuaternion(q),[.009,.009,.0038],tint(0xfffeed,2.08),8,5,q)
      d.egg(V(.009,-.012,.012).applyQuaternion(q),[.0041,.0041,.0023],tint(0xb8eeee,1.51),6,3,q)
      rig.light(dots,.051+echo,.624,6.91,.78)
    })
  }
  const voice=rig.joint(body,'Chirp',faceAt(0,.147))
  rig.part(voice,d=>{
    // The upper lip stays put. A rounded syllable opens beneath it and
    // the pink edge catches light only at the height of the call.
    d.egg([0,0,0],[.022,.019,.0058],(u,v)=>blend(ink,0xef755e,
      smooth(.045,.18,v)*smooth(.44,.29,v)*smooth(.14,.55,cos(TAU*u))),16,10)
  })
  return {eyes,voice}
}

// The fins open like hand fans. Their ribs, scallops and spots repeat
// the marking of the outer leaves. The membrane is a curved 3D surface.
function sailPoint(s:number,u:number,v:number){
  const a=.394+1.084*u
  const r=v*(.171+.169*u+.054*pow(abs(sin(4*PI*u)),.79))
  return V(s*(r*cos(a)+.046*u*v*v),r*sin(a),-.093*v+.031*v*cos(4*TAU*u)+.029*sin(v*PI))
}
function gills(rig:Palm,body:Pivot,s:number,young:boolean){
  const fan=rig.joint(body,'Drying sail',V(.157*s,.224,-.025))
  rig.part(fan,d=>{
    const fanbase=d.count
    d.sheet(48,12,(u,v)=>sailPoint(s,u,v),(u,v)=>{
      const flute=stroke(4*u)
      const tone=blend(young?blue:red,young?0x48cdcb:orange,smooth(.15,.64,v))
      tone.lerp(col(young?ivory:gold),.91*smooth(.3,.91,v)*(.55+.45*flute))
      if(v>=.99)tone.lerp(col(young?deep:red),.83)
      if(v>.624&&v<.772&&flute<.145)tone.lerp(col(0xfffeed),.87)
      return tone.multiplyScalar((.84+1.082*v)*(.88+.18*flute))
    },undefined,s<0)
    rig.light(fanbase,young?.571:.189,.861,young?1.92:1.6,.541,young?.08:.84)
  })
  rig.part(fan,d=>{
    for(let i=0;i<=4;i++){
      const u=i/4
      const end=sailPoint(s,u,1)
      d.stroke([sailPoint(s,u,.17),sailPoint(s,u,.48),sailPoint(s,u,.75),end],[.006,.004,.0028,.0021],
        i===4||i===0?(young?deep:red):gold,4,6)
      if(i===4)d.egg(end,[.011,.013,.009],tint(gold,1.45),7,4)
    }
  },true)
  const paddle=rig.joint(body,'Paddle',V(s*.177,.152,.053))
  rig.part(paddle,d=>{
    d.sheet(12,5,(u,v)=>{
      const a=.826*(u-.47),r=(.086+.01*sin(PI*u*5))*v
      return V(s*r*cos(a),r*sin(a)-.007*v,.052*v+.012*sin(v*PI))
    },(u,v)=>blend(orange,gold,v).multiplyScalar(1.34+.28*cos(6*PI*u)),undefined,s<0)
  })
  return {s,fan,paddle}
}

function rudder(rig:Palm,body:Pivot){
  const tail=rig.joint(body,'Rudder',V(0,.251,-.112))
  rig.part(tail,d=>{
    d.stroke([[0,0,0],[.016,.029,-.06],[.046,.062,-.123],[.051,.077,-.196]],
      [.059,.052,.029,.014],(_,v)=>blend(deep,sea,v),12,12)
    for(const s of [-1,1])d.sheet(24,8,(u,v)=>{
      const rib=stroke(u*3),a=1.156*u+.102
      const r=.149*v*(.713+.39*sin(u*PI)+.136*(1-rib))
      return V(.051+r*s*cos(a),.077+r*sin(a)*.536+.017*v*rib,-.196-.095*v-.032*sin(PI*u)*v)
    },(u,v)=>{
      const rib=stroke(3*u)
      const tint=blend(deep,sea,smooth(.09,.53,v))
      tint.lerp(col(gold),smooth(.64,.98,v)*(.681+.319*rib))
      if(v===.75&&rib<.052)tint.lerp(col(ivory),.84)
      return tint.multiplyScalar(.89+.53*rib)
    },undefined,s<0)
  })
  return tail
}

type Beat=(time:number,age:number,attention:number,bearing:number,motion:number,wind:number)=>void
type Actor={beat:Beat,source:Pivot}
function sailor(rig:Palm,leaf:Pivot,young:boolean):Actor {
  const body=rig.joint(leaf,young?'Sailfin hatchling':'Sailfin')
  const {eyes,voice}=head(rig,body,young),tail=rudder(rig,body)
  const fins=[-1,1].map(s=>gills(rig,body,s,young))
  const drops=fins.flatMap(({s,fan})=>[0,1].map(i=>{
    const drop=rig.joint(leaf,'Dew')
    const radius=i?.011:.016
    rig.part(drop,d=>{
      const glint=d.count
      pearl(d,V(),radius)
      rig.light(glint,young?.592:.21,.754,3.43,1.58)
    },true)
    const {end,normal}=seat(s*(i?.827:.734),.48)
    const tip=sailPoint(s,.36+i*.26,.945)
    const onFin=(p:T.Vector3)=>p.copy(tip).multiply(fan.scale).applyQuaternion(fan.quaternion)
      .add(fan.position).multiply(body.scale).applyQuaternion(body.quaternion).add(body.position)
    return {drop,s,i,start:V(),release:.241+.057*i+.019*s,onFin,end,normal,radius}
  }))
  function pose(time:number,age:number,attention:number,bearing:number,motion:number){
    const a=young?time*3.295+3.19:time*2.72
    const breath=sin(a)+.21*sin(a*2)
    const rise=smooth(.032,.18,age)-smooth(.18,.237,age)
    const flight=clamp((age-.205)/.39),air=4*flight*(1-flight)*motion
    const landing=smooth(.59,.645,age)-smooth(.645,.801,age)
    const flare=smooth(.13,.325,age)-smooth(.69,1.71,age)
    const stretch=.025*breath+.077*attention+.144*air-motion*(.165*rise+.141*landing)
    body.position.y=air*(young?.095:.146)
    // Hold volume as the belly compresses and the launch stretches it.
    const girth=1/sqrt(1+stretch)
    body.scale.set(girth,1+stretch,girth)
    body.rotation.y=attention*bearing+.044*sin(.71*a)+.053*air
    const blink=pow(max(0,cos(time*(young?1.554:1.267)+(young?1.4:2.16))),196)
    const lid=young?.079+.921*attention:.89+.11*attention
    for(const eye of eyes){
      const aperture=lid*(1-.97*max(blink,rise,landing))
      const follow=eye.offset.x+.009*bearing*attention
      const target=faceAt(follow,eye.offset.y)
      eye.position.set(follow,target.y,target.z-.029*smooth(.37,.127,aperture))
      eye.scale.y=max(.051,aperture)
    }
    const note=smooth(.233,.343,age)*smooth(.563,.427,age)
    voice.scale.set(.75+.25*note,max(.001,note),1)
    voice.position.z=voice.offset.z-.009+.0083*note
    tail.rotation.y=.212*sin(a+.87)+.33*flare*sin(18.71*age)*motion
    tail.rotation.x=-.083+.123*sin(a-.51)+.181*flare
    for(const {fan,paddle,s} of fins){
      const f=clamp(.43+.277*attention+.568*flare+.08*sin(a+.51*s)-.27*motion*(rise+landing))
      fan.rotation.set(-.276+.164*f,s*(.674-.551*f),s*(.101-.242*f+.044*sin(a+s)+.07*flare*sin(age*21)*motion), 'YXZ')
      fan.scale.set(.71+.29*f,.67+.33*f,1)
      paddle.rotation.z=s*(.071*sin(2.23*a)+.18*flare*sin(18*age)*motion)
    }
  }
  let last=20,prior=0,angle=0
  const beat:Beat=(time,age,attention,bearing,motion)=>{
    // The spring and sail change quickly during launch. Evaluate the same
    // pose at the exact release time so a slow frame cannot steal the arc.
    if(last<=.317&&age>.222)for(const q of drops){
      if(last>q.release||age<=q.release)continue
      const t=(q.release-last)/(age-last)
      pose(time-age+q.release,q.release,mix(prior,attention,t),mix(angle,bearing,t),motion)
      q.onFin(q.start)
    }
    last=age;prior=attention;angle=bearing
    pose(time,age,attention,bearing,motion)
    for(const q of drops){
      const k=(age-q.release)/.432
      const p=q.drop.position
      const settle=smooth(1,1.29,k)
      const size=max(.0001,k<1.37?1-settle:smooth(2.95,6.7,k))
      if(k>0&&k<1.37){
        const t=clamp(k),arc=4*t*(1-t)
        p.lerpVectors(q.start,q.end,t).addScaledVector(q.normal,t*q.radius*size)
        p.y+=(.29+.71*motion)*(9.81*.432*.432/8)*arc
        p.x+=q.s*(.053-.017*q.i)*arc*motion
      }else q.onFin(p)
      q.drop.scale.setScalar(size)
    }
  }
  return {beat,source:voice}
}

function stalk(rig:Palm,i:number,x:number,h:number,z:number,size:number):Actor {
  const hinge=rig.joint(rig.root,'Spring stalk',V(x,h,z))
  const leaf=rig.joint(hinge,'Folded bract')
  const reach=hinge.rest
  rig.part(hinge,d=>{
    const first=d.count
    // Route the outboard stem under the low leaves before it turns up.
    const elbow=i===2?V(.159,.143,.016):V(x*.29,h*.298,i?-.068:0)
    const stem=[V(0,.062,0),elbow,V(x*.863-.042,h*.572,z-.052),
      V(x-.041,h*.786,z+.016),V(x,h-.018,z)].map(p=>p.sub(reach))
    d.stroke(stem,[.055,.039,.023,.019,.033],(u,v)=>blend(0x124458,0x7db149,v)
      .multiplyScalar(.89+.17*cos(8*PI*u+.61*sin(PI*v))),9,14)
    d.egg([0,-.024,0],[.068,.03,.057],(u,v)=>blend(sea,light,v),12,6)
    rig.light(first,[.602,.887,1.106][i],.519,.14,.733,.92,(_x,y)=>.36*(i?1+y/h:-y/h))
  },false,rig.root,y=>smooth(.083,h-.072,y))
  hammock(rig,leaf,[.645,1.027,1.461][i])
  if(i===2)clutch(rig,leaf)
  const animate=i<2?sailor(rig,leaf,i===1):null
  const beat:Beat=(time,age,attention,bearing,motion,wind)=>{
    leaf.scale.setScalar(size)
    leaf.rotation.y=i===1?.192:i===2?-.19:0
    const t=age-.382*i,bend=.61*sin(time*1.51+i*1.183)+.39*wind
    const flight=clamp((t-.205)/.39),free=i===2?0:4*flight*(1-flight)
    const press=smooth(.032,.18,t)-smooth(.18,.235,t)
    const recoil=t<.595?0:exp(-6*(t-.595))*sin(22*(t-.595))
    const spring=(i===2?.009*recoil:.054*free-.027*press-.053*recoil)*motion
    hinge.position.set(x+.031*h*bend,h+size*spring+.008*h*sin(time*2.7+i),z+.029*h*cos(.961*time+i))
    hinge.rotation.z=.029*bend+.048*spring
    animate?.beat(time,t,attention,bearing,motion,wind)
  }
  return {beat,source:animate?.source??leaf}
}

export function cradle(w:World,bounds:Boundaries,reduced=()=>false):Update {
  const height=w.root.getObjectByName('Cape and shallows')?landSurface(w).height:w.ground
  const y=height(px,pz),root=at(w.root,[px,y,pz],yaw)
  root.name='Sailfin nursery'
  const rig=new Palm(),bed=rosette(rig,height,y)
  const actors=[stalk(rig,0,0,.877,0,1),stalk(rig,1,-.531,.426,.126,.561),stalk(rig,2,.405,.64,.065,.554)]
  const {detail,expose}=rig.finish(root)
  // The high leaves are solid at walking height. The low, soft ends can
  // brush a visitor's shins without putting a barrier across the sand.
  for(const [x,z,r] of [[0,0,.488],[-.531,.126,.285],[.405,.065,.278]]){
    bounds.block(px+cos(yaw)*x+sin(yaw)*z,pz-sin(yaw)*x+cos(yaw)*z,r)
  }
  const anchor=at(root,[0,1.031,.043])
  anchor.name='Whistle softly'
  const soundAt=V()
  let present=false,age=20,attention=0,look=0,small=false,waiting=false
  let last=-1,young=0,alert=0
  w.addAction({
    anchor,reach:2.567,radius:.32,
    enabled:()=>!waiting&&age>3.77,
    use:()=>{if(!waiting&&age>3.77)waiting=true}
  })
  return (time,dt,eye)=>{
    // Calls are momentary. On a save jump the creatures settle and wait
    // for a fresh whistle. The paused pose and its cue clock stay still.
    const cut=time<last||time-last>dt+.25
    last=time
    const x=eye.x-px,z=eye.z-pz,d=hypot(x,z,eye.y-y-.95)
    root.visible=d<32
    if(cut||!root.visible){
      present=waiting=false;age=20;attention=look=young=alert=0
      if(!root.visible)return
    }
    if(small?d<8.13:d>8.82){small=!small;detail(small)}
    if(!present&&d<2.97){present=true;alert=0}
    else if(present&&d>3.67)present=false
    if(waiting&&dt>0){
      waiting=false
      age=0
      w.sound('call',eye)
    }
    const before=age
    if(age<4)age+=dt
    if(present)alert+=dt
    const bearing=atan2(cos(yaw)*x-sin(yaw)*z,sin(yaw)*x+cos(yaw)*z)
    const watching=(present?1:0)*smooth(2.64,1.207,abs(bearing))
    attention+=(watching-attention)*(1-exp(-dt*(watching>.5?7:2.12)))
    const awaken=max(smooth(.27,.83,alert)*watching,smooth(.04,.42,age)*smooth(2.7,1.42,age))
    young+=(awaken-young)*(1-exp(-dt*(awaken>.5?8:2.827)))
    look+=(clamp(bearing,-.51,.51)-look)*(1-exp(-dt*5.1))
    const wind=sin(.74*px-.24*pz+2.07*time+sin(pz*.86-.49*time))
    bed.rotation.z=.022*sin(time*1.894)+.02*wind
    const motion=reduced()?.291:1
    for(let i=0;i<actors.length;i++)actors[i].beat(time,age,i===1?young:attention,look,motion,wind)
    // Pan from this frame's lifted mouths and folded leaf. The visitor's
    // target stays steady while the sounds follow the animals.
    if(before<.269&&age>=.269)w.sound('flutter',actors[0].source.getWorldPosition(soundAt))
    if(before<.802&&age>=.802)w.sound('call',actors[1].source.getWorldPosition(soundAt))
    if(before<1.61&&age>=1.61)w.sound('seed',actors[2].source.localToWorld(soundAt.set(0,.15,0)))
    expose(age)
  }
}
