import {Ray,type Bone,type Vector3} from 'three'
import {Draw,V,col,tint,type Hue} from './shape.ts'
import {smooth,TAU} from './math.ts'
import {loft,type WolfRig} from './lunar-wolf-sculpt.ts'

const {PI,sin,cos,abs}=Math
const fleece=0xfff7e6,silver=0xc7d6e8,ash=0x8699b4,slate=0x525c7b

// Two poles and welded intervening rings. Sharing the angular seam keeps
// moonlight continuous around the ears as they turn towards a sound.
function oval(d:Draw,n:number,m:number,point:(u:number,v:number)=>Vector3,tone:(u:number,v:number,p:Vector3)=>Hue,flip=false){
  const sample=(i:number,j:number)=>{
    const u=(flip?1-i/n:i/n),v=j/m,p=point(u,v)
    return d.add(p,tone(u,v,p),u,v)
  }
  const root=sample(0,0)
  for(let j=1;j<m;j++){
    const first=d.count
    for(let i=0;i<n;i++)sample(i,j)
    for(let i=0;i<n;i++){
      const a=first+i,b=first+(i+1)%n
      if(j===1)d.indices.push(root,b,a)
      else d.quad(a-n,b-n,b,a)
    }
  }
  const tip=sample(0,m)
  for(let i=0;i<n;i++)d.indices.push(tip-n+i,tip-n+(i+1)%n,tip)
}

function ear(rig:WolfRig,head:Bone,s:number){
  const b=rig.joint('Ear '+s,[s*.106,1.244,.631],head)
  const pinna=new Draw()
  // Folded pinna. A curved inner cup and a rounded rim share the same
  // cross section right through the tip, including when an ear swivels.
  oval(pinna,40,19,(u,t)=>{
    const a=TAU*(u-.5),x=sin(a),z=cos(a)
    const span=(1-t**2.58)**.665*smooth(0,.16,t)
    const w=span*(.077-.021*t+.013*sin(t*PI))*(.46+.54*smooth(0,.29,t))
    const cup=smooth(.03,.44,z)*(1-.61*t)*smooth(0,.23,t)
    const fold=.006*sin(13*x+5*t)*(1-t)*smooth(.25,.8,z)
    return V(s*(.093+.067*t-.014*t**4+x*w),1.161+.273*t+.016*x*span,
      .656-.045*t-.037*x*span+(.048*z-.015-.057*cup*z**4+fold)*span)
  },(u,t)=>{
    const a=TAU*(u-.5),x=sin(a),z=cos(a)
    const rim=smooth(.83,.36,z-.051*sin(20*t)-.074*t)
    const tufts=t+.079*x+.07*sin(15*x+4*t)+.031*cos(31*x+2*t)
    const fold=smooth(.18,.33,z)*smooth(.679,.435,tufts)
    const fringe=smooth(.815,.217,z)*smooth(-.035,.23,z)
    return col(0x352f3b).lerp(col(0xb88577),.81*smooth(.39,.805,t))
      .lerp(col(silver),.88*fold).lerp(col(fleece),.77*rim)
      .lerp(col(ash),smooth(.04,-.3,z)).lerp(col(slate),.87*smooth(.686,.97,t))
      .lerp(col(fleece),.71*fringe).lerp(col(0x414256),.65*smooth(.90,1,t))
  },s<0)
  rig.skin(b,pinna)
  return b
}

// Project onto the actual triangles once, in bind pose. The brow is viewed
// from +Z. At the lip the ray follows the radius of each transverse section.
function surface(d:Draw){
  const brow=new Map<number,number[]>(),lip=new Map<number,number[]>()
  const bin=(x:number)=>Math.floor(50*x)
  const insert=(cells:Map<number,number[]>,k:number,i:number)=>{
    const cell=cells.get(k)
    if(cell)cell.push(i)
    else cells.set(k,[i])
  }
  const a=V(),b=V(),c=V(),hit=V(),ray=new Ray()
  function read(i:number){
    a.fromArray(d.pos,3*d.indices[i])
    b.fromArray(d.pos,3*d.indices[i+1])
    c.fromArray(d.pos,3*d.indices[i+2])
  }
  for(let i=0;i<d.indices.length;i+=3){
    read(i)
    const high=Math.max(a.y,b.y,c.y),far=Math.max(a.z,b.z,c.z)
    if(high<1||far<.58)continue
    const low=Math.min(a.y,b.y,c.y),near=Math.min(a.z,b.z,c.z)
    if(high>=1.135||far>.981)for(let j=bin(low);j<=bin(high);j++){
      for(let k=bin(Math.min(a.x,b.x,c.x));k<=bin(Math.max(a.x,b.x,c.x));k++)
        insert(brow,j*64+k,i)
    }
    if(low<=1.14&&far>=.821)for(let j=bin(near);j<=bin(far);j++)insert(lip,j,i)
  }
  function first(cell:number[]|undefined){
    let t=Infinity
    if(cell)for(const i of cell){
      read(i)
      if(ray.intersectTriangle(a,b,c,false,hit))t=Math.min(t,ray.origin.distanceToSquared(hit))
    }
    return Number.isFinite(t)?Math.sqrt(t):0
  }
  return {
    front(x:number,y:number){
      ray.origin.set(x,y,1.2);ray.direction.set(0,0,-1)
      const t=first(brow.get(bin(y)*64+bin(x)))
      return t?1.2-t:0
    },
    side(p:Vector3,mid:number){
      ray.direction.set(-p.x,mid-p.y,0).normalize()
      ray.origin.copy(p).addScaledVector(ray.direction,-.042)
      const t=first(lip.get(bin(p.z)))
      return t?ray.at(t,p):p
    }
  }
}

// The two lids turn over a fixed cornea. Outer vertices taper into the
// face, with the tear duct and the outer canthus planted through a blink.
function eye(rig:WolfRig,head:Bone,s:number,depth:ReturnType<typeof surface>['front']){
  const center=V(s*.086,1.19,depth(s*.086,1.19))
  const normal=V(s*.694,.36,1).normalize()
  const across=V(1,s*.24,-s*(.694+.24*.36)).normalize()
  const up=V().crossVectors(normal,across).normalize()
  const radius=.046,half=.032,apex=.0124
  const axis=center.clone().addScaledVector(normal,apex-radius)
  const gaze=rig.joint('Gaze '+s,center,head)
  const orbit=(x:number)=>Math.sqrt(radius*radius-x*x)+.0044*smooth(.42,1,abs(x)/half)
  function lens(x:number,angle:number,offset=0){
    const r=orbit(x)+offset
    return axis.clone().addScaledVector(across,x*s)
      .addScaledVector(up,r*sin(angle)).addScaledVector(normal,r*cos(angle))
  }
  const arch=(q:number)=>Math.max(0,1-q*q)**.848
  const upper=(q:number)=>.214*arch(q)*(1+.07*q)
  const lower=(q:number)=>-.259*arch(q)*(1+.095*q)
  const iris=new Draw()
  const aperture=(u:number,v:number)=>{
    const q=2*u-1
    return lower(q)*(1-v)+upper(q)*v+(v-.5)*.049
  }
  iris.sheet(38,21,(u,v)=>lens(half*(2*u-1),aperture(u,v)),(u,v)=>{
    // Cut the disc with the lid shape. The limbal ring sits in shadow
    // above and transmits a thin crescent of honey light below.
    const sx=half*(2*u-1)
    const x=sx+.0053,y=orbit(sx)*sin(aperture(u,v))-.0011
    const d=Math.hypot(x,y),a=Math.atan2(y,x),r=d/.0185
    const rays=.09*sin(a*21+2*r)+.076*sin(41*a+.3*sin(14*a))
    const light=smooth(.012,-.009,y)
    const pigment=col(0x623721).lerp(col(0xf5b75b),.1+.89*light+rays)
      .lerp(col(0x774116),.66*smooth(.79,.43,r))
      .lerp(col(0x382325),smooth(.84,.997,r))
      .lerp(col(0x827270),.59*smooth(1.04,1.6,r)*sin(PI*v))
      .lerp(col(0x23191b),smooth(.75,1,v)*.65)
      .lerp(col(0x160f15),smooth(.536,.43,r))
    const glint=Math.hypot((x*s+.0055)/.0031,(y-.0044)/.0024)
    const sky=Math.hypot((x*s+.002)/.012,(y-.005)/.005)
    return pigment.lerp(col(0x99b2c3),.39*smooth(1,.34,sky))
      .lerp(col(0xfff4cf),smooth(1.23,.38,glint))
  })
  rig.skin(gaze,iris,'light')
  function eyelid(top:boolean){
    const bone=rig.joint((top?'Sleeping lid ':'Lower lid ')+s,axis,head)
    const arc=top?upper:lower,sign=top?1:-1,angle=arc(0)+.056+sign*.009
    const section=(u:number,v:number)=>{
      const q=2*u-1,x=half*q
      const at=arc(q)+sign*(.477-.299*q*q)*v
      const edge=lens(x,at,.00106+.00136*sin(PI*v))
      const anchor=lens(x*(1.201-.065*q*q),at)
      anchor.z=depth(anchor.x,anchor.y)-.0008
      return edge.lerp(anchor,smooth(.19,1,v+.23*smooth(.59,1,abs(q))*v))
    }
    function layer(start:number,end:number,detail:number,edge:boolean){
      const d=new Draw()
      d.sheet(28,detail,(u,v)=>section(u,start+(end-start)*v),(u,v,p)=>{
        if(edge)return col(0x241615).lerp(col(0x916650),.69*v).lerp(col(0x150e14),.52*sin(v*PI))
        return col(top?0x5e5056:0x6d5550)
          .lerp(col(top?0x776e72:0xada4a1),smooth(.05,.57,v))
          .lerp(skullTone(0,0,p),smooth(.04,.58,v+.24*abs(2*u-1)))
      },undefined,top?s<0:s>0)
      rig.skin(head,d,edge?'ink':'dust',undefined,(_x,_y,_z,i)=>{
        const q=(i%29)/14-1,v=start+(end-start)*Math.floor(i/29)/detail
        const gain=((arc(q)+.056*arch(q)+sign*.009)/angle)*(1-smooth(.16,.9,v))
        const w=Math.min(1,Math.max(0,gain))
        return [[bone,w],[head,1-w]]
      })
    }
    const trim=top ? .17 : .105
    layer(0,trim,2,true)
    layer(trim,1,7,false)
    return (close:number)=>bone.quaternion.setFromAxisAngle(across,close*angle)
  }
  const raise=eyelid(false),fall=eyelid(true)
  return {blink(close:number){raise(close);fall(close)}}
}

// the animation pipeline uses these sections when baking the continuous
// skin. Each row gives the centre in metres and the two radii in XY.
export const skullRows:Parameters<typeof loft>[2]=[
  [0,1.163,.484,.036,.074],[0,1.174,.553,.149,.14],
  [0,1.158,.644,.196,.178],[0,1.16,.71,.188,.166],
  [0,1.152,.782,.166,.141],[0,1.141,.828,.139,.119],
  [0,1.12,.871,.106,.089],[0,1.105,.927,.092,.076],
  [0,1.092,.989,.084,.069],[0,1.087,1.026,.068,.056],[0,1.079,1.047,.012,.023]
]

export function skullTone(_u:number,_v:number,p:Vector3){
  const x=abs(p.x),y=p.y,z=p.z
  // Paired guard-hair sweeps cross the crown and break into the temple.
  // The brown undercoat comes through at each inner corner and follows
  // the tear duct towards the bridge, leaving a pale cheek underneath.
  const comb=.004*sin(94*x+51*z)+.003*sin(99*z-57*y)+.002*sin(41*x-89*y)
  const bridge=smooth(.87,.968,z)
  const edge=1.19+.24*(x-.086)
  const peak=1.123+.059*smooth(.024,.073,x)*smooth(.227,.119,x)-.034*bridge
  const mantle=smooth(peak-.023,peak+.013,y+comb)
  const crest=smooth(.06,.014,x-.33*(y-1.255)-comb)
  const roof=smooth(1.129,1.265,y)*smooth(1.365,1.251,y)*smooth(1.01,.834,z)
  const side=smooth(.089,.169,x)
  const depth=smooth(.617,.804,z)
  const orbit=Math.hypot((x-.086)/.069,(y-edge)/.042)
  const canthus=smooth(.025,.006,abs(x-.055-.228*(y-1.178)+comb))
    *smooth(1.104,1.17,y)*smooth(1.189,1.174,y)
  const brow=smooth(1,.13,Math.hypot((x-.092)/.063,(y-1.231+.142*(x-.095)+comb)/.021))
  const blaze=smooth(.036,.007,x-.44*abs(y-1.223)*smooth(1.222,1.325,y)+comb)
  const cheek=smooth(.038,.011,abs(y-1.141-.29*(.778-z)+comb))
    *smooth(.56,.71,z)*smooth(.905,.835,z)*side
  const temple=smooth(.033,.008,abs(y-1.207-.186*(.8-z)+comb))
    *smooth(.58,.666,z)*smooth(.839,.769,z)*side
  const fleck=smooth(.011,.001,abs(y-1.146-.559*(.792-z)+comb))*side*smooth(.61,.724,z)
  const muzzle=smooth(1.057,1.127,y+comb)*bridge
  const whisker=smooth(.021,.001,abs(y-1.089+.22*(z-.987)+comb))*smooth(.898,.936,z)
  const cleft=smooth(.016,.003,x)*smooth(1.032,1.04,z)*smooth(1.086,1.058,y)
  return col(fleece).lerp(col(silver),mantle)
    .lerp(col(0x657a99),mantle*(.87-.57*crest))
    .lerp(col(0x43506a),roof*(.4+.24*side))
    .lerp(col(0x998d81),muzzle*.53)
    .lerp(col(0x958071),.26*whisker).lerp(col(0x836c64),.68*cleft)
    .lerp(col(0xe5decf),.61*blaze*depth)
    .lerp(col(0x384666),.72*temple).lerp(col(fleece),.85*cheek)
    .lerp(col(0xfff5d4),.53*fleck).lerp(col(0xe4decd),.79*brow*depth)
    .lerp(col(0x4b3940),depth*.71*canthus)
    .lerp(col(0x3d3638),depth*.86*smooth(1.17,.36,orbit))
}

export function portrait(rig:WolfRig,head:Bone,skin:Draw){
  const ink=new Draw(),light=new Draw()
  const {front,side}=surface(skin)
  // The nose is one broad wedge, pinched at the central groove. Both
  // nostril wells and the curl above each wing share its continuous skin.
  const nostril=(x:number,y:number)=>Math.hypot((x-.032)/.015,(y-.001+.32*(x-.032))/.009)
  const box=(t:number)=>Math.sign(t)*abs(t)**.78
  // Concentrate the rings around the nostril rims and let them spread
  // out again across the rounded back buried in the snout.
  oval(ink,50,24,(u,v)=>{
    const a=TAU*u-.52*sin(TAU*u),b=PI*(v-.5)+.245*sin(TAU*v),w=box(cos(b))
    const p=V(box(sin(a))*w*.065*(.53+.72*v),box(sin(b))*.039,box(cos(a))*w*.042)
    const x=abs(p.x),f=smooth(.001,.022,p.z)
    p.y-=.004*smooth(.017,.035,p.y)*smooth(.041,.007,x)
    p.y+=.005*smooth(.016,.05,x)*smooth(-.01,-.039,p.y)
    p.z-=f*(.014*smooth(1.23,.36,nostril(x,p.y))+.003*smooth(.006,0,x))
    return p.add(V(0,1.106,1.038))
  },(_u,v,p)=>{
    const x=abs(p.x),y=p.y-1.106,r=nostril(x,y),f=smooth(1.04,1.061,p.z)
    return col(0x24212b).lerp(col(0x8290a2),.87*v*v)
      .lerp(col(0xa6b1bd),.86*f*smooth(.54,0,abs(r-1.35))*smooth(-.004,.014,y))
      .lerp(col(0x130f17),.65*f*smooth(.004,0,x))
      .lerp(col(0x080711),f*smooth(1.22,.64,r))
  })
  // Two uneven rows of whisker roots follow the slope of each pad.
  // Project at bind time in exactly the same radial frame as the lip.
  for(const s of [-1,1]){
    for(const [z,angle,size] of [[1.026,.27,.003],[1.009,.21,.0036],[.988,.13,.0038],[.966,.06,.0027],
      [1.016,.47,.0022],[.995,.41,.0031],[.976,.33,.0025]]){
      const dot=(u:number,v:number)=>{
        const a=angle+v*size*sin(TAU*u)/.062,d=z+v*size*1.28*cos(TAU*u)
        const mid=1.092-.18*(d-.989),axis=V(s*cos(a),-sin(a),0)
        return side(V(0,mid,d).addScaledVector(axis,.077),mid).addScaledVector(axis,.00065)
      }
      const center=ink.add(dot(0,0),0x71636a)
      for(let i=0;i<6;i++)ink.add(dot(i*s/6,1),0xb8adb1)
      for(let i=0;i<6;i++)ink.indices.push(center,center+1+i,center+1+(i+1)%6)
    }
  }
  // A worn, asymmetric silver crescent nestled into the pale guard hairs.
  light.sheet(24,4,(u,v)=>{
    const a=2*u-1,x=.021*a-.0015*sin(PI*u)
    const y=1.241+.0148*a*a+.0027*a+.0058*v*(1-.23*a)*(1-.987*a*a)
    return V(x,y,front(x,y)+.0014+.0007*sin(PI*v))
  },(u,v)=>col(0xd69d51).lerp(col(0xffefbd),.13+.71*sin(PI*u-.62*v)+.1*v))
  const jaw=rig.joint('Jaw',[0,1.088,.794],head),chin=new Draw(),lip=new Draw()
  loft(chin,'z',[
    [0,1.068,.737,.038,.038],[0,1.053,.776,.063,.038],
    [0,1.041,.829,.062,.031],[0,1.032,.875,.057,.029],
    [0,1.027,.931,.055,.028],[0,1.025,.988,.049,.025],
    [0,1.031,1.02,.035,.017],[0,1.037,1.034,.011,.01]
  ],(u,v)=>col(silver).lerp(col(fleece),smooth(.13,.65,v))
    .lerp(col(0x786966),.95*smooth(.305,.195,abs(.5-u))*smooth(.285,.545,v)),24,3)
  loft(lip,'z',[
    [0,1.057,.851,.034,.012],[0,1.05,.898,.048,.014],
    [0,1.042,.965,.047,.014],[0,1.044,1.009,.033,.011],[0,1.045,1.022,.013,.007]
  ],0x352331,14,2)
  lip.egg([0,1.056,.946],[.041,.011,.07],(u,v,p)=>col(0x6f354b).lerp(col(0xbc6f70),smooth(.897,1.013,p.z)),16,7)
  // The lip turns under the muzzle, into the palate. A shallow taper at
  // each corner and a warm feathered rim keep the mouth at rest.
  ink.sheet(28,24,(u,v)=>{
    const z=.836+.2035*v,mid=1.08+.048*((1.044-z)/.198)**1.5
    const span=(.623+.388*v-.081*v*v-.045*smooth(0,.38,v))*Math.sqrt(1-.99997*v**11)
    const t=2*u-1,a=Math.sign(t)*(1-(1-abs(t))**1.74)*span
    const radius=V(sin(a),-cos(a),0)
    const p=side(V(0,mid,z).addScaledVector(radius,.096-.044*v),mid)
    const fade=smooth(.71,.999,abs(t))
    return p.addScaledVector(radius,.0024-.0036*fade+.0005*sin(PI*v)+.0014*v**7-.005*smooth(.13,0,v))
  },(u,v)=>col(0x493841).lerp(col(0x693e4a),v*sin(PI*u))
    .lerp(col(0x997a76),smooth(.65,1,abs(2*u-1))))
  // The back of the mouth spans both bones. Its top stays with the
  // palate while its bottom follows the jaw as it opens for the call.
  const throat=new Draw()
  throat.sheet(12,4,(u,v)=>{
    const a=PI*(u-.5)
    return V(.047*sin(a)*(1-.13*v),1.058-.023*v,.928-.053*cos(a))
  },(u,v)=>tint(0x422438,.7+.33*cos(TAU*u)))
  rig.skin(head,throat,'ink',(_x,y)=>[jaw,(1.058-y)/.023])
  for(const s of [-1,1]){
    ink.stroke([[s*.041,1.043,.993],[s*.04,1.028,.99],[s*.039,1.014,.985]],
      [.007,.0054,.0008],(u,v)=>col(0xa29999).lerp(col(0xfff8e4),v),8,6)
  }
  rig.skin(head,ink,'ink');rig.skin(head,light,'light')
  rig.skin(jaw,chin,'dust',(_x,_y,z)=>[head,smooth(.894,.791,z)])
  rig.skin(jaw,lip,'ink')
  const ears=[-1,1].map(s=>ear(rig,head,s))
  const eyes=[-1,1].map(s=>eye(rig,head,s,front))
  const mouth=rig.joint('Moon call',[0,1.032,1.034],head)
  return {ears,eyes,jaw,mouth}
}
