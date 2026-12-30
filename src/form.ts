import type * as T from 'three'
import {V,col} from './shape.ts'
import {TAU,mix,smooth,clamp} from './math.ts'
import type {Joint,Fit,Tailor,Influence} from './people.ts'
import {contour} from './anatomy.ts'
import {blendSeat} from './hipfold.ts'
import {footCage} from './footcage.ts'
import {palmCage} from './palmcage.ts'

const {sin,cos,abs,PI,max,min}=Math
export type Weight=[Joint,number]
type Face=[number,number,number,number]
type Skin=Weight[]
type Ring=number[]
type Leg={s:number,thigh:Joint,knee:Joint,foot:Joint}
type Arm={s:number,shoulder:Joint,elbow:Joint,wrist:Joint,cap:Joint,root:Ring}
type Graph={edges:{a:number,b:number,faces:number[]}[],corner:number[][],adj:number[][],link:number[][]}

export const threadPalette:Record<string,number>={
  skin:0xffc8a7,nail:0xffdbc3,basalt:0x25354a,jade:0x299793,honey:0xf5aa47,
  cuff:0x1c263e,sock:0xf8e3c5,ivory:0xfff1d9,seal:0xcd6447
}
// Keep topology stable through down-selection of weights. Prune only
// after accumulating shared neighbours, never at a join in the cage.
function weigh(rows:Skin[]){
  // Each neighbour contributes at most four joints. Accumulate in the new
  // vertex's own row, leaving all of the source pairs untouched.
  const chosen:Skin=[]
  for(const row of rows)for(const [j,w] of row)if(w>0){
    let i=0
    while(i<chosen.length&&chosen[i][0]!==j)i++
    if(i===chosen.length)chosen.push([j,w])
    else chosen[i][1]+=w
  }
  chosen.sort((a,b)=>b[1]-a[1]||a[0].slot-b[0].slot)
  if(chosen.length>4)chosen.length=4
  const sum=chosen.reduce((n,p)=>n+p[1],0)
  for(const pair of chosen)pair[1]/=sum
  return chosen
}
const duo=(j:Joint,k:Joint,t:number):Skin=>[[j,1-t],[k,t]]
const blend=(form:Influence,x:number,y:number,z:number):Skin=>{
  const [j,k,w,o,a=0,p,b=0]=form(x,y,z)
  const bag=duo(j,k,w)
  bag[0][1]-=a+b
  if(o&&a>0)bag.push([o,a])
  if(p&&b>0)bag.push([p,b])
  return bag
}

/** Original subdivision topology. The UV seams in the render mesh never
 * alter this source. The neutral head mounts at the enclosed neck plug. */
export class Cage {
  positions:T.Vector3[]=[]
  weights:Skin[]=[]
  quads:Face[]=[]
  region:string[]=[]
  plug?:[number,number]
  seat?:[Joint,Joint,Joint]
  loops:Record<string,Ring>={}
  vertex(p:T.Vector3,...weights:Skin[]){
    this.weights.push(weigh(weights))
    return this.positions.push(p)-1
  }
  quad(a:number,b:number,c:number,d:number,region='skin'){
    this.quads.push([a,b,c,d])
    this.region.push(region)
  }
  band(a:Ring,b:Ring,region='skin'){
    if(a.length!==b.length)throw Error('Incompatible edge count')
    for(let i=0;i<a.length;i++){
      const j=(i+1)%a.length
      this.quad(a[i],a[j],b[j],b[i],region)
    }
  }
  name(label:string,loop:Ring){
    this.loops[label]=loop.slice()
    return loop
  }
  /** Trim the temporary samples inside each armhole. */
  compact(){
    const indices=new Int32Array(this.positions.length).fill(-1)
    for(const q of this.quads)for(const i of q)indices[i]=0
    let n=0
    for(let i=0;i<indices.length;i++)if(indices[i]===0){
      this.positions[n]=this.positions[i]
      this.weights[n]=this.weights[i]
      indices[i]=n++
    }
    this.positions.length=this.weights.length=n
    for(const q of this.quads)for(let k=0;k<4;k++)q[k]=indices[q[k]]
    for(const key of Object.keys(this.loops)){
      this.loops[key]=this.loops[key].map(i=>indices[i]).filter(i=>i>=0)
    }
    return this
  }
  private graph(){
    const n=this.positions.length
    const pairs=new Map<number,number>()
    const edges:Graph['edges']=[]
    const adj=this.positions.map(()=>[] as number[])
    const link=this.positions.map(()=>[] as number[])
    const corner=this.quads.map((q,f)=>q.map((a,k)=>{
      const b=q[(k+1)%4]
      const key=n*min(a,b)+max(a,b)
      let e=pairs.get(key)
      if(e===undefined){
        e=edges.push({a,b,faces:[]})-1
        pairs.set(key,e)
        adj[a].push(e)
        adj[b].push(e)
      }
      link[a].push(f)
      edges[e].faces.push(f)
      return e
    }))
    return {edges,corner,adj,link}
  }
  /** Establish a single consistently oriented closed two-manifold, including
   * mirrored appendages. Each edge has exactly two oppositely oriented faces. */
  orient(){
    if(this.positions.some(p=>!Number.isFinite(p.x+p.y+p.z)))throw Error('Invalid body point')
    for(const q of this.quads)if(new Set(q).size!==4)throw Error('Degenerate face in body')
    const {edges,corner}=this.graph()
    for(const edge of edges)if(edge.faces.length!==2)
      throw Error('Base has an open edge at '+[edge.a,edge.b])
    if(this.positions.length-edges.length+this.quads.length!==2)
      throw Error('Base has an unexpected handle')
    const queue=[0],direction=new Int8Array(this.quads.length)
    direction[0]=1
    for(let i=0;i<queue.length;i++){
      const f=queue[i]
      for(let j=0;j<4;j++){
        const edge=corner[f][j],pair=edges[edge].faces
        const g=pair[0]===f?pair[1]:pair[0]
        const dir=(this.quads[f][j]===this.quads[g][corner[g].indexOf(edge)]?-1:1)*direction[f]
        if(!direction[g]){queue.push(g);direction[g]=dir}
        if(direction[g]!==dir)throw Error('Inconsistent face winding')
      }
    }
    if(queue.length!==this.quads.length)throw Error('Disconnected base geometry')
    let volume=0
    const p=this.positions,normal=V()
    this.quads.forEach(([a,b,c,d],i)=>{
      volume+=direction[i]*p[a].dot(normal.crossVectors(p[b],p[c]))
      volume+=direction[i]*p[a].dot(normal.crossVectors(p[c],p[d]))
    })
    this.quads.forEach((q,i)=>{if(volume*direction[i]<0)q.reverse()})
    return this
  }
  /** Catmull–Clark stencil with deterministic offsets for shape targets. */
  refine(){
    const {edges,corner,adj,link}=this.graph()
    const dest=new Cage()
    const p=this.positions
    const n=p.length,m=edges.length
    const centres=this.quads.map(([a,b,c,d])=>p[a].clone().add(p[b]).add(p[c]).add(p[d]).multiplyScalar(.25))
    p.forEach((v,i)=>{
      const k=adj[i].length
      const t=v.clone().multiplyScalar(k*(k-2))
      for(const f of link[i])t.add(centres[f])
      for(const e of adj[i]){
        const {a,b}=edges[e]
        t.add(p[a===i?b:a])
      }
      dest.vertex(t.multiplyScalar(1/(k*k)),this.weights[i])
    })
    edges.forEach(({a,b,faces:[c,d]})=>{
      dest.vertex(p[a].clone().add(p[b]).add(centres[c]).add(centres[d]).multiplyScalar(.25),
        this.weights[a],this.weights[b])
    })
    centres.forEach((v,i)=>{
      const [a,b,c,d]=this.quads[i]
      dest.vertex(v,this.weights[a],this.weights[b],this.weights[c],this.weights[d])
    })
    this.quads.forEach((q,i)=>{
      for(let j=0;j<4;j++){
        dest.quad(q[j],n+corner[i][j],n+m+i,n+corner[i][(j+3)%4],this.region[i])
      }
    })
    return dest
  }
}

// Cap a ring with a square grid instead of a high-valence fan.
function close(c:Cage,ring:Ring,w:Skin,region:string,adjust:(p:T.Vector3,t:number)=>void){
  const n=ring.length/4
  const nodes:number[]=[]
  const read=(i:number)=>ring[(i+ring.length)%ring.length]
  for(let y=0;y<=n;y++)for(let x=0;x<=n;x++){
    let a=y===0?read(x):x===n?read(n+y):y===n?read(3*n-x):x===0?read(-y):-1
    if(a<0){
      const p=c.positions
      const u=x/n,v=y/n
      const t=p[read(x)].clone().lerp(p[read(3*n-x)],v)
      t.lerp(p[read(-y)].clone().lerp(p[read(n+y)],u),.5)
      adjust(t,16*v*(1-v)*u*(1-u))
      a=c.vertex(t,w)
    }
    const i=nodes.push(a)-1
    if(x&&y)c.quad(nodes[i-n-2],nodes[i-n-1],a,nodes[i-1],region)
  }
}
const indices=(n:number,fn:(t:number,i:number)=>number)=>Array.from({length:n},(_,i)=>fn(TAU*i/n,i))

// Each form follows the original rest frames. The frame stays at its
// IK landmark while offset rails describe the curved silhouettes round it.
// A slope changes sign at a local extremum only. This keeps the very
// short carpal, rib and ankle transitions free of interpolation overshoot.
const falloff=(x:number)=>Math.exp(-x*x)
type Rail=[number,number,number,number,number]
function section(rows:Rail[],t:number){
  let i=1
  while(i<rows.length-1&&rows[i][0]<t)i++
  const a=rows[max(0,i-2)],b=rows[i-1],c=rows[i],d=rows[min(rows.length-1,i+1)]
  const l=c[0]-b[0],q=clamp((t-b[0])/l)
  const slope=(x:number,y:number)=>x*y>0?2*x*y/(x+y):0
  const at=(j:number)=>{
    const x=b[j],y=c[j],m=(y-x)/l
    const r=a===b?m:(x-a[j])/(b[0]-a[0])
    const s=d===c?m:(d[j]-y)/(d[0]-c[0])
    return mix(x,y,q*q*(3-2*q))+l*q*(1-q)*((1-q)*slope(r,m)-q*slope(m,s))
  }
  return [at(1),at(2),at(3),at(4)]
}

// Dimensionless stations from wrist to elbow to shoulder. The two
// centre offsets locate the radius, ulna and biceps independently of girth.
// Values are millimetres per unit of the existing armature scale.
const armProfile:Rail[]=[
  [0,16.4,24.3,0,.2],[.056,16.9,24.6,.1,.1],[.103,16,23.9,-.4,.2],
  [.27,18.7,25.4,-1,1.11],[.44,22.3,27.8,-1.7,1.86],[.64,26.9,31.9,-1.1,1.1],
  [.754,28.4,33.1,.35,-1.1],[.867,27.6,32,-.51,-3.2],[.956,26,30.6,-.83,-4.7],
  [1,26.3,30.2,-.74,-5.1],[1.081,25.3,29.8,-.82,-3.3],[1.164,26.3,31.4,-.73,-.4],
  [1.31,30.4,35.2,.6,1.06],[1.51,32.3,36.8,1.5,1.57],[1.658,33.9,37.3,3.2,.46],
  [1.798,36.9,39.4,6.45,-.32],[1.93,40.9,44.1,7.41,-.78]
]

function shapeArm(p:T.Vector3,station:number,a:number,side:number,broad:number,join:number){
  const [w,d,x,z]=section(armProfile,station)
  const u=sin(a),v=cos(a),back=max(0,-v),front=max(0,v)
  const thick=mix(1,1.006+.117*smooth(.323,.779,station),broad)
  const taper=.986+.084*smooth(.086,.414,station)-.081*smooth(1.38,1.768,station)
  const apex=falloff((station-1.862)/.21)
  const deltoid=falloff((station-1.769+.11*v)/.168)*max(0,u)**2
  const ridge=falloff((station-.707+.137*u)/.182)*max(0,.671*v+.743*u)**2
  const triceps=falloff((station-1.491-.086*u)/.297)*back**2
  const biceps=falloff((station-1.476+.063*u)/.224)*front**2
  const elbow=falloff((station-1.008-.01*u)/.048)
  const styloid=falloff((station-.061-.022*v)/.037)*back**2
  const fossa=falloff((station-1.043)/.057)*front**3
  const innerElbow=falloff((station-1.007)/.129)
  const cut=falloff((station-1.553)/.099)*max(0,u)**2
  const pt=(w+3.21*deltoid+1.72*ridge+1.29*elbow+1.14*styloid-1.33*cut-2.53*innerElbow)*u*thick*taper
  const pullIn=(.74+1.71*broad)*falloff((station-1.462)/.261)
  const depth=(d+2.17*triceps+2.1*biceps+1.96*ridge-pullIn-1.27*innerElbow)*v*thick*taper+1.62*styloid*v
  const pull=broad*(2.17*smooth(.08,.982,station)+9.4*smooth(1.02,1.85,station))
  const axilla=(3.56+7.85*broad)*max(0,-u)**1.63*smooth(1.44,1.886,station)
  p.x=.001*side*(x-pull+pt+.41*ridge+2.48*apex*max(0,u)+axilla)
  p.z=.001*(z+depth-3.32*elbow*back**4-2.27*fossa)
  p.y+=.001*(2.44*styloid-3.6*elbow*back**3+4.21*join*max(0,-u))
}

export function skinArm(c:Cage,g:Tailor,f:Fit,s:number,shoulder:Joint,elbow:Joint,wrist:Joint,skin:Influence){
  const k=f.scale
  const tall=(shoulder.rest.y-elbow.rest.y)/k
  const low=(elbow.rest.y-wrist.rest.y)/k
  const athletic=+(f.name==='Isao')
  // Sample weights on the original control sections before the sculpt.
  // A changed shoulder silhouette must not shift its clavicle influence.
  const rows:[number,number,number,number,number,string?][]=[
    [low+tall-.022,.048,.058,.008,0,'Deltoid'],
    [low+tall-.06,.047,.053,.004,-.001],
    [low+tall-.106,.046,.054,.004,0,'Armhole'],
    [low+.138,.045,.052,.002,.001],
    [low+.082,.042,.048,.001,.001,'Biceps'],
    [low+.049,.038,.043,.001,.001],
    [low+.025,.036,.039,.001,.001],
    [low+.007,.036,.039,.001,-.002],
    [low,.036,.041,.001,-.004,'Elbow'],
    [low-.018,.036,.041,0,-.003],
    [low-.037,.037,.042,0,-.002],
    [low-.068,.037,.044,0,0,'Brachioradialis'],
    [low-.104,.035,.042,-.001,.002],
    [.114,.03,.038,-.002,.003],
    [.078,.026,.034,-.002,.002,'Forearm'],
    [.042,.023,.031,-.001,0],
    [.024,.022,.031,0,0],
    [.014,.022,.032,0,0],
    [0,.023,.033,0,0,'Wrist']
  ]
  let ring:Ring=[],root:Ring=[]
  rows.forEach(([ty,rx,rz,dx,dz,label],j)=>{
    const next=indices(16,a=>{
      const proximal=max(0,1-j*.34)
      const inside=max(0,-sin(a))
      const scale=mix(.899,.832,smooth(.019,.155,ty))
      const gain=mix(scale,1+.068*smooth(.044,.131,ty),athletic)*(1-.056*inside*proximal)
      const x=s*(dx+rx*sin(a)*gain+proximal*.004+.002*smooth(low+.01,low+.09,ty))
      const y=ty-(.052*inside+.0037)*proximal
      const z=dz+rz*cos(a)*gain
      const p=V(x,y,z)
      const weights=blend(skin,p.x*k,p.y*k,p.z*k)
      const station=ty>low?1+(ty-low)/tall:ty/low
      shapeArm(p,station,a,s,athletic,proximal)
      return c.vertex(p.multiplyScalar(k).add(wrist.rest),weights)
    })
    if(j===0)root=next
    else c.band(ring,next)
    if(label)c.name(label+' '+s,next)
    ring=next
  })
  const start=c.positions.length
  const palm=palmCage(c,g,f,s,wrist,ring,skin)
  // Bring the heel of the palm gently into the wrist. No change to finger
  // lengths, contact pads, carpal weights or the skeleton used by the IK.
  for(let j=start;j<c.positions.length;j++){
    const p=c.positions[j],dy=1000*(wrist.rest.y-p.y)/k
    const ease=smooth(74,4,dy)
    p.x=mix(wrist.rest.x,p.x,1-(.05+.099*smooth(5,39,dy)-.016*athletic)*ease)
    p.z*=1-(.082+.061*smooth(5,39,dy)-.012*athletic)*ease
  }
  return {root,...palm}
}

/** Negative stations run from the knee down to the ankle. Positive ones
 * follow the femur up towards the seat. Section follows the outer and
 * medial calf heads separately, shifting the axis towards the tibia. */
const legProfile:Rail[]=[
  [-1,26.6,34.1,1,-2.4],[-.955,26.4,34.2,.57,-3.7],[-.921,24.2,32.9,-.09,-4.06],
  [-.862,22.9,32.2,-1.13,-5.53],[-.793,23.56,32.9,-2.1,-7.21],[-.706,26.46,33.2,-3.62,-8.8],
  [-.572,33.4,39.7,-5.91,-12.3],[-.443,41,47.4,-6.79,-15.9],
  [-.339,44,50,-6.17,-16],[-.251,42.2,49,-5.21,-11.7],[-.168,39.1,45,-6.1,-4.11],
  [-.098,36.6,42.3,-7.1,2.12],[-.045,36.2,43.8,-7.81,4.29],[0,38.46,45.6,-8,6.75],
  [.041,39,46.6,-8.3,8.11],[.092,38.74,46.9,-8.67,9.4],[.149,39.7,47.7,-9.17,10.11],
  [.21,44.1,51.2,-9.26,9.7],[.308,50.8,58.1,-8.6,7.51],[.417,58.2,65.38,-7.4,4.28],
  [.532,64.3,71.2,-6.8,2.34],[.656,70.3,77.1,-6.93,-1.31],[.736,73.87,81.54,-7.1,-4.61],
  [.793,75.25,84,-7.83,-7.94]
]

function legShape(p:T.Vector3,t:number,a:number,s:number,b:number,x:number,k:number){
  const [w,d,drift,depth]=section(legProfile,t)
  const u=sin(a),v=cos(a),front=max(0,v),back=max(0,-v)
  const outside=max(0,u),inward=max(0,-u)
  const ankle=falloff((t+.938+.039*u)/.034)
  const heel=falloff((t+.839)/.154)*back**4
  const calf=falloff((t+.342-.06*u)/.158)*back
  const calfPart=falloff((u+.094)/.229)
  const tibia=falloff((u+.17)/.243)*front*falloff((t+.38)/.348)
  const patella=falloff((t-.006)/.076)*front**6
  const popliteal=falloff((t+.034-.021*u)/.046)*back**3
  const condyle=falloff((t-.018+.015*u)/.048)
  const medial=falloff((t-.118-.051*v)/.072)*inward**3
  const lateralis=falloff((t-.42-.113*v)/.214)*outside**2
  const quad=falloff((t-.373-.092*u)/.261)*front**3
  // The male form carries more volume through the gastrocnemius but
  // less over the outer hip. Keep the inner thigh and seat on one line.
  const gain=1+b*(.052+.053*falloff((t+.017)/.424)-.111*smooth(.312,.732,t))
  const ax=drift-9.76*b*smooth(.327,.746,t)-3.04*falloff((t+.769)/.301)
  const wide=w*gain+2.65*ankle*abs(u)**4+1.69*condyle*abs(u)**3+2.78*medial+
    1.87*lateralis+3.69*calf*abs(u)**2-1.64*heel
  const girth=d*(gain-.026*b)+4.48*patella+2.24*quad+1.9*tibia+
    calf*(3.7-3.05*calfPart)-2.43*popliteal
  p.x=s*(x+(ax+wide*u)*k*.001)
  p.z=(depth+girth*v)*k*.001
  p.y+=k*.001*(19.7*b*smooth(.273,.784,t)-1.94*ankle*u)
}
function limb(c:Cage,f:Fit,hip:Joint,{s,thigh,knee,foot}:Leg,top:Ring){
  const k=f.scale
  const ath=+(f.name==='Isao')
  const upper=thigh.rest.y-knee.rest.y, lower=knee.rest.y-foot.rest.y
  const x=f.leg
  const rows:[number,string,string?][]=[
    [.793,'basalt','Seat'],
    [.766,'basalt'],
    [.74,'basalt'],
    [.73,'ivory','Leg binding'],
    [.717,'cuff'],
    [.691,'skin'],
    [.582,'skin','Thigh'],
    [.501,'skin'],
    [.409,'skin'],
    [.293,'skin'],
    [.202,'skin','Quadriceps'],
    [.134,'skin'],
    [.102,'skin'],
    [.064,'skin'],
    [.039,'skin'],
    [0,'skin','Knee'],
    [-.033,'skin'],
    [-.104,'skin'],
    [-.176,'skin'],
    [-.271,'skin','Calf'],
    [-.365,'skin'],
    [-.479,'skin'],
    [-.584,'skin'],
    [-.694,'skin','Achilles'],
    [-.788,'skin'],
    [-.852,'skin'],
    [-.902,'skin','Malleolus'],
    [-.938,'skin'],
    [-.984,'skin','Ankle']
  ]
  let current=top
  rows.forEach(([t,finish,label],j)=>{
    const ring=indices(16,a=>{
      const lat=sin(a),v=cos(a)
      const welt=(.013*lat-.0037*v)*(.48+.52*smooth(0,2,j))*(1-smooth(4,8,j))
      const y=knee.rest.y+t*(t>0?upper:lower)+welt*k
      const p=V(0,y,0)
      const fold=.159+.247*max(0,-v)
      const seat=smooth(.355,1.001,t)
      const joint=t>.41?duo(thigh,hip,seat*(.376+.135*v-.126*lat)):t<-.63?
        duo(knee,foot,smooth(.826,1.052,-t)):duo(knee,thigh,smooth(-fold,fold,t+.012*v))
      legShape(p,t,a,s,ath,x,k)
      return c.vertex(p,joint)
    })
    if(label)c.name(label+' '+s,ring)
    for(let i=0;i<16;i++){
      const next=(i+1)%16
      const type=finish==='basalt'&&i===4?'cuff':finish
      c.quad(current[i],current[next],ring[next],ring[i],type)
    }
    current=ring
  })
  const start=c.positions.length
  footCage(c,f,s,foot,current)
  for(let i=start;i<c.positions.length;i++){
    const p=c.positions[i]
    const high=smooth(.028,.09,p.y/k)
    const fore=smooth(.02,.139,p.z/k)
    const medial=max(0,-(p.x-foot.rest.x)*s/(.049*k))
    const arch=falloff((p.z/k-.046)/.052)
    const flex=smooth(.011,.04,p.y/k)
    p.x=mix(foot.rest.x,p.x,.917-.069*high-.024*medial*arch-(.033-.011*ath)*fore)
    p.z*=.915+.019*ath+.029*high-.039*fore
    p.y+=k*flex*(.00231*medial*arch-.00179*fore)
  }
}

export function trunk(c:Cage,f:Fit,hip:Joint,ribs:Joint,neck:Joint,legs:Leg[],arms:Arm[]){
  const k=f.scale,h=(f.head-f.hip)/k
  const b=+(f.name==='Isao')
  const width=f.chest/k*(.989-.027*b)
  const seated=f.leg/k*mix(1.619,1.462,b)
  const line=mix(f.name==='Rin'?.097:.093,.108,b)
  const waistStart=h-.249
  type Band=[number,number,number,number,string,string?]
  // Adult practice garments are painted regions on the editable skin.
  // The neck keeps the same pivot as every jacket. Rows track palpable
  // anatomy so a profile reads clearly even with a neutral clay material.
  const shoulders:Band[]=[
    [h+.067,.042+.006*b,.045,.006,'skin','Neck socket'],
    [h+.043,.041+.006*b,.045,.004,'skin'],
    [h+.026,.039+.007*b,.043,.003,'skin','Nape'],
    [h+.004,.0402+.007*b,.0425,0,'skin'],
    [h-.008,.0438+.006*b,.0444,-.001,'skin','Neckline'],
    [h-.016,.052+.006*b,.0478,-.002,'skin'],
    [h-.023,.063+.006*b,.051,-.003,'skin'],
    [h-.029,.076+.006*b,.055,-.003,'skin'],
    [h-.035,width*.703,.061,-.004,'skin','Clavicles']
  ]
  const start=shoulders.length
  const thorax:Band[]=[
    [h-.049,width*.937,.069+.006*b,-.005,'ivory','Acromion'],
    [h-.071,width*.959,.078+.009*b,-.004,'basalt'],
    [h-.099,width*.941,.084+.011*b,-.003,'basalt','Chest'],
    [h-.138,width*.921,.089+.009*b,.002,'basalt'],
    [h-.172,width*.902,.09+.009*b,.004,'basalt','Armhole base'],
    [h-.209,width*.846,.091+.009*b,.005,'basalt','Ribs'],
    [h-.225,width*.848,.089+.008*b,.004,'basalt'],
    [h-.236,width*.829,.087+.008*b,.003,'basalt'],
    [waistStart,width*.789,.084+.009*b,.002,'basalt'],
    [waistStart-.007,width*.793,.086+.009*b,.002,'ivory'],
    [waistStart-.014,width*.786,.085+.008*b,.002,'cuff','Lower rib'],
    [waistStart-.02,width*.762,.082+.009*b,.002,'skin']
  ]
  const mid=h-.269
  const pants:Band[]=[
    [mix(mid,.079,.192),line*1.028,.081+.01*b,.002,'skin'],
    [mix(mid,.079,.38),line*.998,.08+.01*b,0,'skin','Natural waist'],
    [mix(mid,.079,.53),line*1.031,.082+.009*b,.001,'skin'],
    [mix(mid,.079,.735),mix(line,seated,.165),.086+.009*b,.002,'skin','Navel'],
    [mix(mid,.079,.91),mix(line,seated,.288),.093+.009*b,.001,'skin'],
    [.079,mix(line,seated,.402),.097+.008*b,0,'skin','Belt'],
    [.075,mix(line,seated,.498),.1+.007*b,0,'cuff'],
    [.069,mix(line,seated,.531),.102+.007*b,0,'ivory'],
    [.061,mix(line,seated,.61),.105+.006*b,0,'basalt','Iliac crest'],
    [.042,mix(line,seated,.77),.109+.004*b,-.002,'basalt'],
    [.015,mix(line,seated,.967),.115+.002*b,-.005,'basalt'],
    [-.008,seated*1.034,.119,-.009,'basalt','Pelvis'],
    [-.029,seated*1.053,.116,-.012,'basalt'],
    [-.054,seated*1.061,.114,-.012,'basalt','Leg bridge']
  ]
  const bands=[...shoulders,...thorax,...pants]
  const rings:Ring[]=[]
  const crown=c.quads.length
  bands.forEach(([t,rx,rz,z,region,label],j)=>{
    if(j===5)c.plug=[crown,c.quads.length]
    const hip0=bands.length-1
    const points=indices(24,(a,i)=>{
      const side=sin(a),v=cos(a),q=abs(side)
      const n=+(side>0)
      const cowl=smooth(.23,.946,q)*(1-smooth(0,.065,abs(t-h+.053)))
      const hem=smooth(.6,.92,q)*smooth(hip0-2,hip0,j)
      const lift=j===start+4?.016:j===start+3?.01:j===start+2?.003:j===start+5?.009:0
      const neckline=smooth(.002,.036,h-t)*smooth(.104,.062,h-t)
      const band=j>=hip0-8?.016*max(v,0)**3*smooth(-.003,.061,t):0
      const height=t-.026*neckline*max(v,0)**3+.006*hem+.005*cowl-band+lift*smooth(.599,.978,q)
      const shape=smooth(h-.261,h-.193,t)*(1-smooth(h-.17,h-.096,t))
      const front=1-smooth(.12,.965,q)
      const bodice=shape*max(0,v)*(.008+.013*front+.031*Math.exp(-((q-.502)**2)*8.7))*(1-.697*b)
      const fold=.0034*max(0,v)*Math.exp(-((q-.645)**2)*36.-((t-(h-.09))**2)*2400.)
      const back=.005*max(0,-v)**9*smooth(.05,.15,t)
      const navel=j===hip0-10?.0017*max(0,v)**24:0
      const cleft=max(0,-v)**26*.012*smooth(hip0-4,hip0,j)
      const up=smooth(h-.056,h+.028,t)
      const arch=(j===hip0?.049:j===hip0-1?.01:0)*(1-smooth(.03,.354,q))
      // Quiet S curve from pelvis to neck. A waist landmark on the
      // fitted body keeps this independent from the leg-length control.
      const depth=h-t
      const lumbar=mix(mid,.079,.397)
      const hollow=falloff((t-lumbar)/.113)
      const trochanter=falloff((t+.016)/.079)
      const neckward=falloff((depth-.067)/.076)
      const spine=(.0186-.0029*b)*hollow-.008*trochanter-.005*neckward
      const keel=.0035*max(0,-v)**8*falloff((t-lumbar+.028)/.119)
      // A shallow collarbone, a soft pocket behind it and a pair of
      // blade planes. Each relief fades before crossing the arm seam.
      const clavicle=h-height-.064+.028*q+.0047*falloff((q-.577)/.194)
      const flare=smooth(.041,.285,q)*smooth(.963,.735,q)
      const collar=flare*max(0,v)*(.0079*falloff(clavicle/.0131)-.0031*falloff((clavicle+.017)/.012))
      const tendons=falloff((q-.176-.653*smooth(.052,-.022,depth))/.214)*falloff((depth-.012)/.073)
      const throat=.0047*max(0,v)*tendons-.0049*max(0,v)**9*falloff((depth-.043)/.012)
      const blades=falloff((depth-.138)/.077)*falloff((q-.534)/.371)*max(0,-v)**2
      const flank=falloff((t-lumbar+.058)/.053)*q**3
      const seatDepth=falloff((t+.003)/.091)
      const bulk=1-.086*smooth(.023,.122,depth)-(.101+.034*b)*seatDepth-.018*b
      // The broad vest falls in an unbroken plane from the lower ribs.
      // Ease the small binding roll designed for the shorter top.
      const lowVest=.94*smooth(.115,.19,depth)*smooth(.33,.267,depth)*b
      const sectionDepth=mix(rz,.113-.092*depth,lowVest)
      const clearance=.0037*q**4*falloff((depth-.191)/.042)
      const vest=mix(rx,width*(1.059-1.216*depth),lowVest)
      const reduction=b*(.003*falloff((depth-.197)/.085)+.0036*trochanter)
      const breadth=vest-.00231*flank+.0013*trochanter*q-clearance-reduction
      const liftHip=b*.0197*(1-smooth(.139,.276,t))
      const sternum=fold+collar+throat+bodice*.961+back+cleft-arch*v*.744-navel
      const seat=.0042*max(0,-v)*falloff((q-.397)/.479)*falloff((t+.034)/.066)
      const p=V(breadth*side,height+liftHip,z+bulk*sectionDepth*v+sternum+spine+keel-.005*blades-seat).multiplyScalar(k)
      if(b){
        // A heavier neck flares into the muscle across the shoulder.
        // Add most of the depth behind the airway to clear the jaw.
        const nuchal=smooth(.086,.006,depth)
        const flare=smooth(.103,.041,depth)*smooth(.002,.032,depth)
        p.x+=side*k*(.0073*nuchal+.0049*flare)
        p.z+=k*nuchal*(.0084*v-.0064)
        p.y+=k*(.0011*flare+.0017*falloff((q-.741)/.21)*falloff((depth-.048)/.04))
      }
      p.y+=f.hip
      const joint=t>h-.078?duo(ribs,neck,up):duo(hip,ribs,smooth(.055,.242,t))
      const shoulder=smooth(.47,.98,q)*(1-smooth(.024,.107,abs(t-(h-.068))))*.625*smooth(.006,.060,h-t)
      const leg=smooth(-.169,.093,-t)*smooth(.035,.51,q)*(.821-.232*max(0,v))
      const weight=max(shoulder,leg)
      joint[0][1]*=1-weight;joint[1][1]*=1-weight
      if(weight>0)joint.push([leg>0?legs[n].thigh:arms[n].cap,weight])
      return c.vertex(p,joint)
    })
    if(label)c.name(label,points)
    rings.push(points)
    if(j===0){close(c,points,[[neck,1]],region,(v,t)=>{v.y+=.005*t});return}
    const prev=rings[j-1]
    const cut=j>start&&j<=start+4
    for(let i=0;i<24;i++){
      if(cut&&(i%12)>=4&&(i%12)<8)continue
      const l=(i+1)%24
      const side=i<12?i:23-i
      const outer=side>=4&&side<=7
      const trim=(side===3||side===8)&&j>=start-1&&j<start+6
      const strap=(side===2||side===9)&&j>=start-2&&j<=start+1
      let finish=strap?'basalt':trim?'ivory':region
      if(outer&&j>=start&&j<=start+4)finish='skin'
      if(side===5&&j>=hip0-4)finish='cuff'
      if(j>=start+10&&j<hip0-8)finish='skin'
      c.quad(prev[i],prev[l],points[l],points[i],finish)
    }
  })
  for(const arm of arms){
    const {s,root}=arm
    const socket=(j:number,i:number)=>rings[start+j][(24+s*i)%24]
    const rim=[
      socket(2,4),socket(1,4),socket(0,4),socket(0,5),socket(0,6),socket(0,7),
      socket(0,8),socket(1,8),socket(2,8),socket(3,8),socket(4,8),socket(4,7),
      socket(4,6),socket(4,5),socket(4,4),socket(3,4)
    ]
    c.name('Shoulder border '+s,rim)
    const mid=indices(16,(a,i)=>{
      const u=sin(a),v=cos(a)
      const p=c.positions[rim[i]].clone().lerp(c.positions[root[i]],.51)
      const cap=max(0,u)
      p.x+=s*(.0022+.0074*cap+.0014*v+.0018*max(0,-u))*k
      p.z+=v*(.0072+.0024*cap)*k
      p.y+=(cap*.0171-.0044*max(0,-u))*k
      const under=max(0,-u)
      return c.vertex(p,[[ribs,.081+.42*under],[arm.cap,.635-.296*under],
        [arm.shoulder,.284-.124*under]])
    })
    c.band(rim,mid,'skin')
    c.band(mid,root)
  }
  const last=rings[rings.length-1]
  // A single four-edge bridge shared by the two legs. The weld has
  // identical weights on both sides of the midline during a long stride.
  const path=c.name('Inseam',[
    last[12],
    c.vertex(V(0,f.hip-(.063-.0197*b)*k,-.047*k),[[hip,1]]),
    c.vertex(V(0,f.hip-(.068-.0197*b)*k,-.012*k),[[hip,1]]),
    c.vertex(V(0,f.hip-(.064-.0197*b)*k,.018*k),[[hip,1]]),
    last[0]
  ])
  for(const leg of legs){
    const s=leg.s
    const end=indices(16,(_,i)=>{
      const j=(i+2)%16
      return j<=12?last[(24+s*j)%24]:path[j-12]
    })
    c.name('Seat join '+s,end)
    limb(c,f,hip,leg,end)
  }
  c.seat=[hip,legs[0].thigh,legs[1].thigh]
  return c.compact().orient()
}

export function prepareBody(source:Cage,f:Fit,level=2){
  let c=source
  for(let i=0;i<level;i++)c=c.refine()
  if(level>0)contour(c,f)
  if(level>0&&source.seat)blendSeat(c,f,...source.seat,level)
  const palette={...threadPalette,training:0x202c38,skin:f.skin,
    nail:col(f.skin).lerp(col(0xffddd1),.236).getHex()}
  // One lookup table per material in this build. Zero means unseen, so
  // store one-based IDs and avoid string keys for every face corner.
  const ids=new Map<string,Uint32Array>()
  // Duplicate only at material boundaries. Keep the shared index so
  // smoothing across binding and printed stripes survives a live refit.
  const idsToCage:number[]=[],surface:string[]=[]
  const faces=c.quads.map((q,i)=>{
    const first=c.positions[q[0]]
    const h=(f.head-first.y)/f.scale
    // Keep the original moving edge of the vest as the broad waist rises.
    const upper=h<.262 || (f.name==='Isao'&&first.y>=f.hip+.0967*f.scale)
    const torso=upper&&c.weights[q[0]].every(([j])=>!/(Shoulder|Elbow|Wrist|Radius)/.test(j.name))
    const name=torso?'training':c.region[i]
    let table=ids.get(name)
    if(!table)ids.set(name,table=new Uint32Array(c.positions.length))
    return q.map(v=>{
      if(!table[v]){
        table[v]=idsToCage.push(v)
        surface.push(name)
      }
      return table[v]-1
    }) as Face
  })
  return {c,idsToCage,surface,faces,palette:palette as Record<string,number>}
}
