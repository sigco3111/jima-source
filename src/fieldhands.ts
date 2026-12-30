import * as T from 'three'
import type {Joint,Fit,Tailor,Influence} from './people.ts'
import type {FieldPose,Uniform} from './expedition.ts'
import {V,col} from './shape.ts'
import {mix,smooth,TAU} from './math.ts'
import {fingerCurl,replyArc,replyHand,replySpread,replyCup,thumbCounterpose} from './hand-motion.ts'
import {carpalSpan} from './wristflow.ts'

/**
 * Build a single hand cage in millimetres. The fingers are four extrusions
 * of the palm, sharing web edges. The thumb emerges from a second opening
 * on its radial edge. Mirror only at the last step so both hands use the
 * same topology, colour fields and smoothed influences.
 */
const {abs,sin,cos,max,min,PI}=Math
type Triple=[number,number,number]
type Sample={p:T.Vector3,w:number[],warm:number,value:number}
type Cage={points:Sample[],faces:number[][]}
type Chain={name:string,base:Triple,lengths:Triple,radius:number,pitch:number}
const anatomy:Chain[]=[
  {name:'Index',base:[.9,-69.4,28.65],lengths:[35,21,18],radius:9.51,pitch:0},
  {name:'Middle',base:[1.3,-72,9.53],lengths:[38,24,19],radius:9.92,pitch:0},
  {name:'Ring',base:[.82,-68.3,-9.86],lengths:[36,23,18.7],radius:9.37,pitch:0},
  {name:'Little',base:[-.65,-60.5,-27.43],lengths:[29.5,18.6,16.7],radius:8.46,pitch:0},
  {name:'Thumb',base:[-4.6,-30.4,28],lengths:[25,24,18.6],radius:11.6,pitch:-.846}
]
const empty=()=>({p:V(),w:Array(16).fill(0) as number[],warm:0,value:0})
function sum(out:Sample,x:Sample,t:number){
  out.p.addScaledVector(x.p,t)
  for(let k=0;k<16;k++)out.w[k]+=x.w[k]*t
  out.warm+=x.warm*t
  out.value+=x.value*t
  return out
}
// One Catmull–Clark step. Each edge belongs to two faces even in the webs.
function refine({points:pts,faces}:Cage):Cage{
  const n=pts.length, groups=pts.map(()=>[] as number[]), edges=pts.map(()=>[] as number[])
  const vertices=pts.map(()=>empty())
  const edgeIDs=new Map<number,number>()
  function edge(a:number,b:number){
    const key=min(a,b)*n+max(a,b)
    let index=edgeIDs.get(key)
    if(index===undefined){
      index=vertices.length
      edgeIDs.set(key,index)
      vertices.push(sum(sum(empty(),pts[a],.25),pts[b],.25))
      edges[a].push(b)
      edges[b].push(a)
    }
    return index
  }
  const result:number[][]=[]
  for(const face of faces){
    const count=face.length,center=empty(),index=vertices.push(center)-1
    for(const id of face){sum(center,pts[id],1/count); groups[id].push(index)}
    for(let i=0;i<count;i++){
      const id=face[i],e=edge(id,face[(i+1)%count])
      sum(vertices[e],center,.25)
      result.push([id,e,index,edge(id,face[(i+count-1)%count])])
    }
  }
  for(let i=0;i<n;i++){
    const m=edges[i].length,weight=1/(m*m),v=vertices[i]
    sum(v,pts[i],1-2/m)
    for(const j of groups[i])sum(v,vertices[j],weight)
    for(const j of edges[i])sum(v,pts[j],weight)
  }
  return {points:vertices,faces:result}
}
function skinCage():Cage{
  const points:Sample[]=[],faces:number[][]=[]
  function point(p:T.Vector3,warm=.15,value=1,a=0,b=a,t=0){
    const v=empty()
    v.p.copy(p);v.warm=warm;v.value=value
    v.w[a]=1-t;v.w[b]+=t
    return points.push(v)-1
  }
  function link(first:number[],last:number[],cut=false){
    const n=first.length
    for(let j=0;j<n;j++){
      if(cut&&(j===8||j===9))continue
      const k=(j+1)%n
      faces.push([first[j],first[k],last[k],last[j]])
    }
  }
  const rows=[
    [12,21.2,24.3,0],[8,21.5,25.5,0],[3,21.6,25.51,0],[0,21.6,25.4,0],
    [-8,21.34,26.88,.03],[-17,21.5,31.8,.21],[-33.6,21.1,37.55,.45],
    [-49.2,18.51,41.69,.76],[-60.8,16.96,42.2,.91]
  ]
  const ring:number[][]=[]
  for(const [k,[y,rx,rz,inset]] of rows.entries()){
    const loop:number[]=[]
    for(let j=0;j<20;j++){
      if(k===6&&j===9){loop.push(-1);continue}
      const a=TAU*(j-4)/20,dir=cos(a),depth=sin(a)
      const across=(j<=9?j-4:14-j)/4.5
      const z=mix(depth,max(-1,min(1,across)),inset)
      const rose=smooth(-10,-38,y)*smooth(-.8,.74,z)*smooth(.44,-.22,dir)
      const cup=sin(PI*smooth(-11,-82,y))
      const vol=1-inset*.534
      const x=Math.sign(dir)*(abs(dir)**vol)*rx + cup*(3.45*max(-dir,0)*(1-z*z)
        -5.1*rose-3.1*smooth(-.28,-.94,z))+.84*dir*inset*cos(across*PI*4.5+PI)
      const xyz=V(x,y+8.45*inset*smooth(-.19,-.89,z),rz*z+.56*rose)
      const support=.72*smooth(9,43,xyz.z)*(1-smooth(10,22,abs(x+3)))*(1-smooth(11,34,abs(xyz.y+32)))
      loop.push(point(xyz,.06+.37*rose+.13*cup,1.007-.073*rose,0,13,support))
    }
    if(k===0)faces.push(loop.slice().reverse())
    else link(ring[k-1],loop,k===6||k===7)
    ring.push(loop)
  }

  // Five borders between the metacarpals, including both outside edges.
  // The three middle borders are shared by adjacent finger loops.
  const edges=[-36.46,-19.1,-.31,19.28,38.73]
  const end=[-67.5,-71.6,-76.9,-78.4,-76.9]
  const front:number[]=[],back:number[]=[],web:number[]=[]
  for(let i=0;i<9;i++){
    const j=i>>1
    const mid=(i%2)===1, cut=!mid&&j>0&&j<4
    const z=mid?anatomy[3-j].base[2]:edges[j]
    const y=mid?anatomy[3-j].base[1]-8.73:end[j]
    const height=mid?14.9:cut?10:8.5
    const x=-2.26*smooth(-9,-35,z)
    const w=mid?1+(3-j)*3:0
    front.push(point(V(height+x,y,z),mid?.51:.29,mid?1.03:.97,0,w,mid?.428:0))
    back.push(point(V(x-height*.934,y-.8,z),.46,cut?.893:.99,0,w,mid?.319:0))
    if(!mid){
      web.push(point(V(x,y-(cut?1.67:.28),cut?z:z+Math.sign(z)*2.3),.48,cut?.613:.98))
      // Carry each web across both neighbouring knuckles. Concentrating
      // flexion on the first ring would pinch the inside of a tight grip.
      for(const id of [front[i],back[i],web[j]]){
        const weights=points[id].w
        const amount=id===web[j]?.65:.43
        weights[0]=1-amount
        if(j>0)weights[1+3*(4-j)]=cut?amount*.5:amount
        if(j<4)weights[1+3*(3-j)]=cut?amount*.5:amount
      }
    }
  }
  link(ring[8],[...front,web[4],...back.slice().reverse(),web[0]])
  for(let i=0;i<5;i++){
    const thumb=i===4,j=(3-i)*2
    let loop=thumb?
      [ring[6][8],ring[5][8],ring[5][9],ring[5][10],ring[6][10],ring[7][10],ring[7][9],ring[7][8]]:
      [front[j+1],front[j+2],web[j/2+1],back[j+2],back[j+1],back[j],web[j/2],front[j]]
    const chain=anatomy[i],r=chain.radius,a=chain.lengths[0],b=a+chain.lengths[1],l=b+chain.lengths[2]
    const q=new T.Quaternion().setFromAxisAngle(V(1,0,0),chain.pitch)
    const root=V(...chain.base),bind=1+3*i
    const sections:number[][]=[
      ...(thumb?[[19.4,1.324],[23.2,1.225]]:[[14.2,1.026],[19.08,.962],[a-6.73,.975],[a-2.1,1.049]]),
      [a+1.28,1.036],[a+4.12,.962],[a+8.1,.93],[b-5.03,.92],[b-1.9,.976],
      [b+.96,.971],[b+3.22,.886],[l-11.49,.891],[l-9,.875],[l-6.56,.86],
      [l-4.36,.804],[l-2.25,.685],[l-.72,.483],[l-.08,.207],
    ]
    for(const [t,radius] of sections){
      const next:number[]=[]
      const tip=l-t
      const warm=.24+.46*smooth(15,0,tip)+.27*(1-smooth(.52,6,min(abs(t-a),abs(t-b))))
      const crease=1-smooth(.35,2.1,min(abs(t-a-1),abs(t-b-1)))
      for(let h=0;h<8;h++){
        const u=TAU*h/8, x=cos(u),z=sin(u)
        const arc=smooth(14,4,tip)
        const palm=max(-x,0), dorsal=max(x,0)
        const px=(x*(1+.15*palm*arc)-.106*arc)*radius*r*1.08
          +crease*1.05*palm+.64*dorsal*arc
        const p=V(px,-t-.61*arc*palm,z*radius*r*1.036).applyQuaternion(q).add(root)
        if(thumb&&z<0)p.z=max(p.z,43.6+.357*(t-19.4)-abs(x)*3.1)
        const a0=thumb?smooth(-2,28,t):1
        const a1=smooth(-14,14,t-a)
        const a2=smooth(-12,12,t-b)
        const hinge=min(abs(t-a),abs(t-b))
        const cap=dorsal*smooth(8.4,1.6,hinge)
        const value=1-.244*crease*palm-.05*arc+.076*cap
        const id=point(p,warm+.251*cap,value)
        const w=points[id].w
        w[0]=1-a0;w[bind]=a0-a1;w[bind+1]=a1-a2;w[bind+2]=a2
        next.push(id)
      }
      link(loop,next)
      loop=next
    }
    faces.push(loop)
  }
  return {points,faces}
}

const Q=()=>new T.Quaternion()
const xaxis=V(1,0,0)
const mk=(x=0,y=0,z=0)=>Q().setFromEuler(new T.Euler(x,y,z,'YXZ'))
const palm=(s:number,d:T.Vector3,n:T.Vector3)=>{
  const y=d.normalize().negate()
  const z=n.multiplyScalar(-s).cross(y).normalize()
  return Q().setFromRotationMatrix(new T.Matrix4().makeBasis(y.clone().cross(z),y,z))
}
// Broad creases, the pad below the thumb, and four back-of-hand ridges
// follow each vertex through skinning. The line widths are in millimetres.
function pigment(v:Sample){
  const {x,y,z}=v.p
  if(y>=-10||y<=-89)return
  const t=-y
  const back=smooth(3,12,x)*smooth(17,54,t)*smooth(88,68,t)
  const ridge=cos((z-9.53)*TAU/19.15)
  const cushion=smooth(.08,.91,ridge)
  v.value*=1+back*(.066*ridge-.019)
  v.warm+=back*cushion*.341*smooth(41,67,t)
  const palm=smooth(-2,-11,x)
  const thumb=1-smooth(.45,4.3,abs(z+5-.0107*(t-16)**2))
  const bridge=1-smooth(.36,4.1,abs(t-61.6-.11*z+.0076*z*z))
  const fold=1-smooth(.54,3.4,abs(t-48.7-.279*z))
  const lines=palm*(thumb*smooth(14,27,t)*smooth(59,49,t)
    +bridge*smooth(-36,-27,z)*smooth(24,8,z)+fold*smooth(-21,3,z)*smooth(34,21,z))
  v.warm+=.43*lines
  v.value*=1-.145*lines
}
let cache:ReturnType<typeof bake>|undefined
// The thumb turns out of the palm obliquely. Measure distance along its
// rest axis after subdivision so skin on either side of the short web
// follows the same rotation, independently of the neighbouring ring sizes.
// Keep the distal pad fixed. The saddle redistributes only the combined
// weight of the wrist and the two lowest thumb joints.
function webWeight(v:Sample,axis:T.Vector3){
  const {y,z}=v.p
  const a=.88*smooth(18,47,z)*smooth(-68,-48,y)*smooth(-29,-48,y)
  if(!a)return
  const w=v.w,sum=w[0]+w[13]+w[14]
  const depth=(y-anatomy[4].base[1])*axis.y+(z-anatomy[4].base[2])*axis.z
  const s=smooth(-15,37,depth),t=smooth(6,49,depth)
  w[0]=mix(w[0],sum*(1-s),a)
  w[13]=mix(w[13],sum*(s-t),a)
  w[14]=mix(w[14],sum*t,a)
}
function bake(){
  const {points,faces}=refine(refine(skinCage()))
  let pole=V(0,1,0)
  const local=V()
  const nails=anatomy.map(chain=>({
    root:V(...chain.base),
    inv:Q().setFromAxisAngle(xaxis,-chain.pitch),
    radius:chain.radius,
    length:chain.lengths[0]+chain.lengths[1]+chain.lengths[2]
  }))
  const thumbAxis=V(0,-1,0).applyAxisAngle(xaxis,anatomy[4].pitch)
  const skin=points.map(v=>{
    webWeight(v,thumbAxis)
    pigment(v)
    const w=v.w.map((a,i)=>[a,i]).filter(([a])=>a>1e-6).sort((a,b)=>b[0]-a[0]).slice(0,4)
    const closest=w[0][1]
    let nailDye=0
    // Define the cuticle and free edge on the subdivided fingertip.
    // Their colour and relief travel through the same skin weights.
    if(closest>0&&closest%3===0){
      const nail=nails[closest/3-1]
      local.subVectors(v.p,nail.root).applyQuaternion(nail.inv)
      if(local.x>.19*nail.radius){
        const tip=nail.length+local.y
        const u=(tip-1.5)/(.529*nail.radius)-1
        const z=local.z/(.475*nail.radius)
        const d=(abs(u)**3+abs(z)**3)**(1/3)
        const bed=smooth(1.13,.79,d)
        const edge=smooth(3.57,2.14,tip)
        const crease=smooth(.733,.984,d)*smooth(1.32,1.06,d)
        nailDye=bed*(.526+.432*edge)
        v.value*=1-.314*crease+.041*bed
        v.warm+=.62*crease-.318*bed
        v.p.x+=.244*bed-.179*crease
      }
    }
    if(closest===3&&v.p.y<pole.y)pole=v.p
    const total=w.reduce((s,[a])=>s+a,0)
    return {p:v.p,warm:v.warm,value:v.value,nail:nailDye,
      bones:w.map(([,i])=>i),weights:w.map(([a])=>a/total)}
  })
  return {skin,faces,pole}
}

// Optional two-handed instrument rig. The operating hand presses a control
// while the other hand cradles the housing. Socket offsets are in millimetres.
// Keys give YXZ radians for the three hinges, fitted to each hand scale.
type Grip={p:Triple,q:[number,number,number,number],angles:number[][]}
const press:Grip[]=[
  {p:[-96.608,-35.686,-40.29],q:[.848208,-.030923,-.036207,-.527519],angles:[
    [-.5881,.0477,.2355,-.1485,.0143,.8375,-.0948,.0512,.5891],
    [.0837,.0349,.3074,.0105,-.0016,1.0063,.0037,-.0056,.4162],
    [.0743,.0485,.374,.0112,.0018,1.038,.0046,-.0047,.4461],
    [.1208,.0522,.3703,.0113,.0019,.8399,.0051,-.0039,.5165],
    [-.7114,-.2244,1.0702,.0327,.2962,.5615,.0486,.3009,.2752],
  ]},
  {p:[-99.679,-37.628,-49.27],q:[.833293,-.026282,-.050321,-.549909],angles:[
    [-.5615,.0018,.2304,-.1617,.0014,1.0884,-.0995,.0632,.5591],
    [.0491,.0283,.3056,.0098,-.0002,1.1291,.0037,-.0049,.4772],
    [.0465,.0111,.3158,.0103,-.0015,1.1557,.0036,-.0055,.4825],
    [.0718,-.0325,.2396,.0073,-.0064,.9968,.0017,-.0055,.5595],
    [-.7007,-.1317,1.0611,-.0196,.2823,.6272,.0377,.3111,.3073],
  ]},
  {p:[-95.641,-34.605,-37.509],q:[.852813,-.032301,-.033256,-.520154],angles:[
    [-.5982,.0769,.2405,-.1427,.0221,.7259,-.0923,.048,.5942],
    [.1009,.0425,.2887,.0107,-.0016,.9725,.0038,-.0055,.3845],
    [.0965,.0686,.3654,.0113,.0025,1.0069,.0047,-.0044,.4201],
    [.1406,.0842,.3746,.012,.0046,.8244,.0056,-.0032,.4998],
    [-.7205,-.2979,1.0713,.0576,.3116,.5997,.0579,.3016,.2548],
  ]},
]
const cradle:Grip[]=[
  {p:[93.279,-84.032,47.492],q:[.165711,.107149,.736156,-.647405],angles:[
    [-.0959,.2967,-.2015,.0001,.0414,-.2323,-.0025,.0209,-.257],
    [-.0436,.2229,-.1303,-.0054,.017,-.6274,-.0023,.0068,-.3329],
    [-.0284,.1488,-.1954,-.0053,.0183,-.6283,-.0029,.0075,-.2807],
    [.0941,.1093,-.306,-.001,.0129,-.4519,-.001,.0069,-.2102],
    [-1.1082,-.4515,-1.0126,.0156,-.3607,-.0871,.1358,-.2043,.1027],
  ]},
  {p:[102.18,-90.448,41.905],q:[.191176,.101788,.723841,-.655092],angles:[
    [-.0724,.2704,-.2722,.0043,.0396,-.2386,-.0004,.0238,-.2891],
    [-.0778,.2424,-.1139,-.0114,.0192,-.7954,-.008,.004,-.3482],
    [-.0466,.1968,-.2244,-.0052,.0239,-.745,-.0041,.009,-.2893],
    [.0446,.1837,-.3296,-.0063,.0204,-.5659,-.0041,.0088,-.216],
    [-1.0705,-.5059,-.9396,.0436,-.3583,-.1055,.1435,-.2016,.0949],
  ]},
  {p:[89.811,-81.737,48.667],q:[.159955,.106693,.739163,-.645499],angles:[
    [-.1076,.2939,-.1745,-.0019,.039,-.231,-.0031,.0216,-.2459],
    [-.0434,.2162,-.131,-.0061,.0158,-.5737,-.0023,.0065,-.3239],
    [-.0174,.1313,-.1907,-.0047,.0161,-.5856,-.0023,.0069,-.2755],
    [.1168,.0837,-.3022,.0014,.0105,-.4198,.0001,.0063,-.2075],
    [-1.118,-.4177,-1.0383,.0049,-.3603,-.0847,.1329,-.2052,.1013],
  ]},
]
function keyFor(s:number,k:number){
  return (s<0?press:cradle)[k>1.06?1:k<.98?2:0]
}
function instrumentTarget(s:number,k:number){
  const key=keyFor(s,k)
  return {q:Q().set(...key.q).normalize(),p:V(...key.p).multiplyScalar(.001)}
}
function preset(i:number,k:number,s:number){
  const values=keyFor(s,k).angles[i]
  const angles=[0,3,6].map(j=>mk(values[j],values[j+1],values[j+2]))
  const flat=i===4?[mk(-.165,-.14,.683),mk(.33,-.06,.19),mk(.22,0,.18)]:
    [mk((i-1.56)*.032,0,.038),mk(0,0,.085),mk(0,0,.066)]
  return {grasp:angles,flat}
}
export function fieldHand(g:Tailor,wrist:Joint,s:number,f:Fit,skinBlend?:Influence){
  const k=f.scale,unit=.001*k
  const fit=(v:T.Vector3)=>V(v.x*s,v.y,v.z).multiplyScalar(unit)
  const bones=[wrist]
  const fingers=anatomy.map((a,i)=>{
    const q=Q().setFromAxisAngle(xaxis,a.pitch),inv=q.clone().invert()
    const root=fit(V(...a.base)).add(wrist.rest)
    const nodes=a.lengths.map((len,j)=>{
      const joint=g.joint(a.name+' '+s+' '+j,root.clone())
      bones.push(joint)
      root.add(V(0,-len*unit,0).applyQuaternion(q))
      return joint
    })
    return {q,inv,nodes,...preset(i,k,s)}
  })
  const {skin,faces,pole}=cache??=bake()
  const tone=col(f.skin),white=tone.clone().lerp(col(0xffeada),.784)
  const color=new T.Color()
  let idx=0
  g.stock('skin').piece(wrist,d=>{
    const start=d.count
    for(const v of skin){
      const h=v.warm
      color.copy(tone)
      color.r*=1+.035*h
      color.g*=1-.18*h
      color.b*=1-.14*h
      color.multiplyScalar(v.value).lerp(white,v.nail)
      d.add(fit(v.p),color,v.p.x*.008,v.p.y*.008)
    }
    for(const q of faces){
      const [a,b,c,e]=q
      if(s>0)d.quad(start+a,start+b,start+c,start+e)
      else d.quad(start+a,start+e,start+c,start+b)
    }
  },(x,y,z)=>{
    const {bones:ids,weights:w}=skin[idx++]
    if(skinBlend&&ids.length<=3&&y> -carpalSpan*k){
      // The wrist may no longer be the strongest influence at the saddle.
      // Two thumb joints occur beyond the three-frame carpal transition.
      const j=ids.indexOf(0)
      if(j!==-1){
        const [a,b,t,c,r=0]=skinBlend(x,y,z)
        const first=j===0?1:0,second=j===2?1:2
        const thumb=bones[ids[first]??0],share=w[first]??0
        if(c&&ids.length<3)return [a,b,t*w[j],c,r*w[j],thumb,share]
        return [a,b,t*w[j],thumb,share,bones[ids[second]??0],w[second]??0]
      }
    }
    return [bones[ids[0]],bones[ids[1]??0],w[1]??0,
      bones[ids[2]??0],w[2]??0,bones[ids[3]??0],w[3]??0]
  })

  g.stock('cloth')
  const current=Array.from({length:15},Q),rot=new T.Euler(0,0,0,'YXZ')
  const axis=V(),turn=Q()
  function pose(){
    for(const [i,chain] of fingers.entries()){
      let parent=wrist
      for(let j=0;j<3;j++){
        const bone=chain.nodes[j]
        axis.subVectors(bone.rest,parent.rest).applyQuaternion(parent.quaternion)
        bone.position.copy(parent.position).add(axis)
        // Each write to a Bone quaternion also recomputes its Euler angles.
        // Publish just the finished joint, in the same multiplication order.
        turn.copy(parent.quaternion).multiply(chain.q).multiply(current[3*i+j]).multiply(chain.inv)
        bone.quaternion.copy(turn)
        parent=bone
      }
    }
  }
  function set(j:number,x:number,y:number,z:number){
    current[j].setFromEuler(rot.set(x,y,z))
  }
  const fans=[-.204,-.06,.032,.212]
  function flex(curl:number,fan:number,point:number,pinch:number,_display=0,digits?:readonly number[],weight=0,travel=0){
    const wave=replyHand(weight)
    for(let i=0;i<4;i++){
      const bend=(i===0?1-.89*point:1)*fingerCurl(curl,i,digits,weight,travel)
      const start=i*3
      const spread=mix((i-1.41)*.021,fans[i],fan)
      set(start,replySpread(spread,i,wave,fan,bend),s*(1.58-i)*.034,
        -s*(replyArc(.014+bend*(.548+.126*i),bend,0,wave,fan)+replyCup(i,wave,bend)))
      set(start+1,0,0,-s*replyArc(bend*(.998+.157*i),bend,1,wave,fan))
      set(start+2,0,0,-s*replyArc(bend*(.516+.124*i),bend,2,wave,fan))
    }
    // Authored opposition keeps the thumb clear as the fingers fold.
    const open=mix(smooth(.293,.025,curl)*(1-.81*pinch)*(.71+.36*fan),.66+thumbCounterpose(curl,fan),wave)
    const thumb=wave*wave
    set(12,-.069-.21*pinch-.124*open+.232*thumb,-.32*s,-s*(.423+pinch*.52-.182*open+.102*thumb))
    set(13,.367+.12*pinch-.174*open-.074*thumb,-.217*s,-s*(.133+.49*pinch-.038*open))
    set(14,.284-.116*open-.111*thumb,-.438*s,-s*(.103+.264*pinch))
    pose()
  }
  function grip(amount:number,style:Uniform){
    for(const [i,chain] of fingers.entries()){
      const angles=style===7?chain.grasp:chain.flat
      for(let j=0;j<3;j++)current[3*i+j].slerp(angles[j],amount)
    }
    pose()
  }
  const last=fingers[0].nodes[2]
  const local=fit(pole).add(wrist.rest).sub(last.rest)
  const fingertip=(out:T.Vector3)=>out.copy(local).applyQuaternion(last.quaternion).add(last.position)
  return {fingers:flex,grip,fingertip}
}

/** The keeper tests a current with an upturned palm. The pilot points out
 * a bearing. Walking, greetings, speech and the helm use the shared rig. */
export function fieldPose(ctx:FieldPose){
  const {s,f,style,hip,chest,base,target,pole,t,walk,wave,talk,work}=ctx
  if(style!==6&&style!==7)return
  const k=f.scale,keeper=style===6
  if(ctx.prop&&!keeper){
    const {p,q}=instrumentTarget(s,k)
    target.copy(p).applyQuaternion(ctx.prop.quaternion).add(ctx.prop.position)
    ctx.orient=q.premultiply(ctx.prop.quaternion)
    ctx.aim=ctx.grip=1
    pole.set(s*.62,-.94,-.32)
    return
  }

  const breath=sin(1.704*t+.54*s)+.18*sin(3.42*t)
  const sway=sin(1.139*t-.73*s)
  const offer=keeper&&s>0,lead=!keeper&&s<0
  // The cuff clears both the waist and the moving side seam. Recompute
  // the fall of the arm after each body edit to preserve its slack.
  const wider=keeper?smooth(.154,.185,f.waist/k):0
  const stock=max(0,f.build??0),broad=smooth(.093,.115,f.leg/k)
  const growth=.55*stock+.45*broad
  const short=1-smooth(.491,.563,f.arm/k)
  const tight=growth*(1-smooth(.154,.201,f.chest/k))
  const clearance=keeper?max(f.leg+.211*k,2*f.leg+.122*k,f.waist+.133*k)+.047*k*wider+.041*k*growth:
    max(f.leg+.193*k,2*f.leg+.103*k,f.waist+.098*k)+.048*k*growth
  const x=hip.position.x+s*(clearance+k*(.006*sway+(offer?.009:0)))
  const z=base.z+k*((offer?.217:keeper?.048:lead?.217:.068)+.013*breath)
  const span=f.arm-(offer?.039:lead?.029:.009)*k
  const y=base.y-Math.sqrt(max(.04,span*span-(x-base.x)**2-(z-base.z)**2))
  const rest=V(x,y,z),restPole=V(s*((offer?.513:keeper?.593:lead?.58:.647)+.273*wider),-.281,-1)
  const direction=offer?V(.081,-.649,.765):lead?V(-.074,-.863,.526):V(.148*s,-.984,.168)
  const face=offer?V(-.881,.462,.344):lead?V(.912,-.243,-.338):V(-s*.935,-.126,.294)
  const attitude=palm(s,direction,face).premultiply(hip.quaternion)
  const curl=(offer?.233:keeper?.281:lead?.311:.243)+.024*breath
  const fan=offer?.377:lead?.266:keeper?.213:.241
  // Keep the hand on an existing helm gesture. Crossfade the survey
  // and greeting arcs so a small residual work weight cannot reset a wave.
  const hold=smooth(0,1,max(0,ctx.aim-max(talk,work)))
  const quiet=(1-hold)*mix((1-walk)*(s<0?1-wave:1)*(1-talk),1,smooth(0,.36,work))
  target.lerp(rest,quiet)
  pole.lerp(restPole,quiet)
  if(ctx.orient)ctx.orient.slerp(attitude,quiet)
  else ctx.orient=attitude
  ctx.aim=mix(ctx.aim,.947,quiet)
  ctx.curl=mix(ctx.curl,curl,quiet)
  ctx.fan=mix(ctx.fan,fan,quiet)
  ctx.point*=1-quiet
  ctx.pinch*=1-quiet

  if(work){
    const act=smooth(.055,.962,work)*(1-hold)
    const lift=keeper&&s<0
    const trace=!keeper&&s>0
    const scan=sin(.962*t)
    const shoulderY=f.head-f.hip-.27*k
    // Short arms tuck the palm in toward the chest. Turn the elbow
    // outward as the waist widens to keep the cuff above the belt.
    const spot=lift?V(
        -.236+.018*scan-.036*wider-.041*growth-.051*tight-.056*wider*growth,
        -.159+.011*breath-.035*wider-.039*short,
        .411-.031*wider-.066*short+.018*wider*growth):
      trace?V(.194+.036*scan,.031+.043*cos(t*.976+.39),.473):
      keeper?V(.157+.077*wider+.081*growth,-.236+.011*breath,.336+.016*wider):
      V(-clearance/k-.009,-f.arm/k+.023,.106+.019*breath)
    spot.multiplyScalar(k).y+=shoulderY
    const action=chest.at(spot)
    if(lead)action.y=rest.y-(.046-.021*growth)*k
    const path=sin(act*PI)
    target.lerp(action,act)
    target.x+=s*.076*k*path
    target.z+=.104*k*path
    // On a broad frame with short arms, let the pointing shoulder
    // glide forward. Keep the old straight-arm wrist position as the
    // target so the elbow can open out without moving the bearing.
    if(trace&&work>.716){
      const glide=smooth(.186,.218,f.chest/k)*smooth(.49,.452,f.arm/k)*smooth(.716,.886,work)*act
      if(glide>0){
        const distance=target.distanceTo(base),limit=f.arm-.0006
        const lock=mix(smooth(0,.38,glide),1,smooth(.9,1,work))
        if(distance>limit)target.lerp(base,(1-limit/distance)*lock*smooth(.759,.85,work))
        base.z+=.021*k*glide
      }
    }
    const bend=lift?V(-.925-.19*wider,-.948,-1.153-.278*wider-.711*short):
      trace?V(.769,-.993,-.21):lead?V(-.548,-.216,-1):V(.827,-.566,-.83)
    pole.lerp(bend,act)
    const aim=lift?palm(s,V(.325,.194+.069*sway,.953),V(.334,.973,-.102)):
      trace?palm(s,V(.133+.077*scan,.112+.067*breath,1),V(-.704,-.757,.058)):
      keeper?palm(s,V(-.523,-.11,.936),V(-.918,.365,.026)):
      palm(s,V(-.034,-.975,.162),V(.872,-.103,.224))
    ctx.orient.slerp(aim.premultiply(chest.quaternion),act)
    ctx.aim=mix(ctx.aim,.992,act)
    ctx.curl=mix(ctx.curl,(lift?.295:trace?.622:keeper?.329:.35)+.031*breath,act)
    ctx.fan=mix(ctx.fan,lift?.531:trace?.219:.241,act)
    ctx.point=mix(ctx.point,lift?.242:trace?.98:.069,act)
    ctx.pinch=mix(ctx.pinch,trace?.296:.081,act)
  }

  // Keep the low arc outside the trouser seam. A bent elbow leads a wave
  // out and up, clearing the sleeve before the fingertips fan open.
  const low=1-smooth(.18,.282,Math.abs(target.z-hip.position.z)/k)
  const border=hip.position.x+s*clearance
  if(s*(target.x-border)<0)target.x=mix(target.x,border,low)
  pole.x+=s*(.528*wider*walk+.82*growth+.21*tight)
  if(growth){
    const lean=(1-smooth(.158,.332,Math.abs(target.z-hip.position.z)/k))*growth
    target.x+=s*.036*k*lean*walk
    target.y+=k*lean*(walk*.023+(.044*walk+.021)*tight*wider)
  }
  if(s>0&&wave)target.x+=.029*k*wave
  if(s<0&&wave){
    target.x-=.112*k*sin(PI*wave)
    const line=target.clone().sub(base)
    const reach=f.arm*(.535+.094*stock)
    if(line.lengthSq()<reach*reach)target.copy(base).add(line.setLength(reach))
  }
}
