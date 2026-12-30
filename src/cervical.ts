import type * as T from 'three'
import {smooth,mix} from './math.ts'
import {curve} from './surface.ts'

const {exp,abs}=Math
const bell=(d:number)=>exp(-d*d)
const spot=(u:number,v:number)=>exp(-u*u-v*v)

// Cross-slope offsets. The coordinate is a projection on an inclined
// plane, monotone through the turn from neck into shoulder. Sliding
// along the other axis leaves the order of the rows intact.
const lateral=[
  [-70,0],[-51,0],[-37,-2.34],[-28,-5.49],[-18,-6.64],
  [-9,-6.08],[-3,-5.42],[3,-4.63],[8,-2.76],
  [11,-1.63],[14,-1.28],[19,-2.33],[26,-3.11],
  [34,-2.82],[45,-.37],[61,0],[73,0]
]
const strong=[
  [-71,0],[-49,0],[-37,-.61],[-22,-3.77],[-12,-5.85],
  [-4,-6.42],[7,-6.01],[12,-4.81],[19,-3.53],[29,-2.46],
  [38,-1.16],[53,0],[84,0]
]
// The long extensor should turn gradually below the occiput. A sharp
// break here reads as a separate skull balanced on a cylinder.
const rear=[
  [-111,0],[-94,.17],[-81,-1.2],[-70,-1.84],[-59,.05],
  [-48,2.26],[-34,3.37],[-23,3.18],[-16,1.88],[-9,-.46],
  [1,-3.62],[15,-6.26],[27,-7.69],[39,-6.88],[65,-2.83],[107,0]
]

// A second, neck-specific lattice over both the facial and torso charts.
// All dimensions are local millimetres before posture or joint rotation.
export function cervical(p:T.BufferAttribute, scale:number, broad:boolean){
  const unit=.001*scale/.843
  const B=+broad,spread=broad?1.31:1,chart=broad?strong:lateral
  let points:Int32Array|undefined
  // One input/output pair per neck vertex, private to the live figure.
  // A dial affecting only the legs leaves this expensive section intact.
  let last:Float32Array|undefined,prior=NaN
  return function shape(h:number){
    if(!points){
      const ids:number[]=[]
      for(let i=0;i<p.count;i++){
        const y=(h-p.getY(i))/unit
        if(y< -116||y>128||abs(p.getX(i))>(broad?282:196)*unit)continue
        if(y< -64&&p.getZ(i)>unit*40)continue
        ids.push(i)
      }
      points=Int32Array.from(ids)
    }
    const xyz=p.array
    const reuse=prior===h
    prior=h
    const memo=last??=new Float32Array(points.length*6)
    for(let row=0;row<points.length;row++){
      const key=3*points[row],base=row*6
      if(reuse&&memo[base]===xyz[key]&&memo[base+1]===xyz[key+1]&&memo[base+2]===xyz[key+2]){
        xyz[key]=memo[base+3]
        xyz[key+1]=memo[base+4]
        xyz[key+2]=memo[base+5]
        continue
      }
      memo[base]=xyz[key];memo[base+1]=xyz[key+1];memo[base+2]=xyz[key+2]
      const side=xyz[key]<0?-1:1,x=abs(xyz[key])/unit
      const y=(h-xyz[key+1])/unit,z=xyz[key+2]/unit
      if(y>=121||x>=189||(y<=-32&&z>=39)){
        memo[base+3]=xyz[key];memo[base+4]=xyz[key+1];memo[base+5]=xyz[key+2]
        continue
      }
      const a=x/spread
      const t=y+.5*(x-spread*42)
      const lateralZ=z+6+4.3*B
      const mask=bell(lateralZ/(41+5.6*B))*smooth(0,39,a)
        *smooth(-57,-26,y)*smooth(61,32,y)
      const sweep=curve(chart,t)*mask
      const neck=smooth(-48,-13,y)*smooth(87,39,y)
      const front=smooth(3,34,z)*neck
      const back=smooth(-5,-39,z)
      const trachea=spot(a/12,(y+2)/14)
      const cordX=27.8-.323*y
      const tendon=spot((a-cordX)/7.2,(y-2)/40)
      const fossa=spot(a/10,(y-52)/12)
      const sideBack=spot((a-26)/19,(y-7)/46)
      let dx=sweep
      let dy=-.5*sweep
      let dz=front*((1.61+1.49*B)*trachea+(2.63+.49*B)*tendon-1.64*fossa)
      // Carry the throat into the clavicles instead of ending at a ring.
      dz+=front*bell(a/44)*(1.72-1.78*bell((y-24)/16)+1.26*bell((y-51)/15))
      dx+=front*(.94*tendon-1.62*spot((a-24)/18,(y+9)/29))
      dz+=back*bell(a/62)*(curve(rear,y)*(1-.25*B)-sideBack*1.23)
      const attachment=spot((a-74)/50,(y-34)/45)
      dz-=(1-B)*smooth(8,49,x)*smooth(-6,32,y)*spot((x-133)/69,(y-63)/59)*6.12
      dy+=.82*attachment*mask
      const chin=smooth(-32,-7,y)
      const eligible=mix(1,chin,smooth(0,39,z))
      const gain=unit*eligible*smooth(121,92,y)*smooth(189,152,x)
      xyz[key]+=gain*side*dx*smooth(0,13,a)
      xyz[key+1]-=gain*dy
      xyz[key+2]+=gain*dz
      memo[base+3]=xyz[key];memo[base+4]=xyz[key+1];memo[base+5]=xyz[key+2]
    }
  }
}


// One inclined section from the mastoid to the deltoid.
const cape=[
  [0,0],[27,0],[35,1.1],[43,4.46],[50,8.26],[60,13.48],
  [70,13.74],[82,11.34],[96,8.85],[111,4.9],[129,-2.48],
  [146,-8.81],[161,-10.53],[176,-9.08],[191,-6.26],
  [208,-3.49],[223,-1.06],[246,0],[282,0]
]
const mantle=[
  [0,0],[37,0],[52,1.56],[66,5.31],[77,7.11],[96,8.72],
  [116,8.54],[135,6.85],[154,3.74],[177,-1.84],[199,-5.98],
  [219,-6.45],[234,-4.16],[267,0],[304,0]
]
export function shoulderShelf(p:T.BufferAttribute,h:number,mm:number,broad:boolean){
  const chart=broad?mantle:cape,raw=p.array
  for(let i=0;i<p.count;i++){
    const j=3*i,y=(h-raw[j+1])/mm
    if(y>149||y< -18)continue
    const x=abs(raw[j])/mm,z=raw[j+2]/mm
    if(x>238||z>88||z< -113)continue
    const shoulder=smooth(58,137,x)
    const depth=z+12+3*+broad
    const gain=smooth(16,39,x)*smooth(-18,3,y)*smooth(149,73,y)
      *smooth(88,23,z)*smooth(-113,-41,z)
    const tracing=x+.76*y
    const reach=bell(depth/(52+13*shoulder))
    const shift=curve(chart,tracing)*gain*(.46+.54*reach)
    const round=spot((x-(broad?179:131))/42,(y-62)/43)
    const edge=smooth(25,86,x)*smooth(115,37,y)*smooth(-15,8,y)
    const dx=shift*-.76
    const dz=edge*(round*3.52*Math.tanh(depth/24)+
      2.41*bell((x-98)/32)*smooth(0,27,z))
    raw[j]+=mm*Math.sign(raw[j])*dx
    raw[j+1]-=mm*shift
    raw[j+2]+=mm*dz
  }
}

// Gentle curvature flow across both ends of the collar. Inverse
// length weights preserve straight meridians with unequal spacing.
export function collarSurface(p:T.BufferAttribute,faces:readonly (readonly number[])[],scale:number,broad=false){
  const unit=.001*scale/.843,near=new Map<number,number[]>()
  let ids:Int32Array|undefined,rows:Int32Array,neighbors:Int32Array,active:Int32Array
  let amount:Float32Array,out:Float64Array,weights:Float32Array
  let samples:Int32Array,prior:Float32Array,height=NaN,count=0
  function prepare(h:number){
    for(let i=0;i<p.count;i++){
      const d=(h-p.getY(i))/unit
      if(d< -88||d>91||abs(p.getX(i))>(broad?232:148)*unit||p.getZ(i)>100*unit)continue
      if(d< -30&&p.getZ(i)>15*unit)continue
      near.set(i,[])
    }
    for(const face of faces){
      for(let j=0;j<face.length;j++){
        near.get(face[j])?.push(face[(j+1)%face.length])
      }
    }
    ids=Int32Array.from(near.keys())
    amount=new Float32Array(ids.length)
    active=new Int32Array(ids.length)
    out=new Float64Array(ids.length*3)
    rows=new Int32Array(ids.length+1)
    const indices:number[]=[]
    let j=0
    for(const list of near.values()){
      indices.push(...list)
      rows[++j]=indices.length
    }
    near.clear()
    neighbors=Int32Array.from(indices)
    weights=new Float32Array(indices.length)
    // The flow reads the collar and its complete one-ring boundary.
    // A changed boundary vertex must invalidate the whole relaxation.
    const region=new Set(ids)
    for(const id of neighbors)region.add(id)
    samples=Int32Array.from(region,id=>id*3)
    prior=new Float32Array(samples.length*3)
  }
  function apply(table:Int32Array,raw:T.TypedArray){
    for(let i=0;i<count;i++){
      const n=active[i],k=3*table[n]
      raw[k]=out[3*n];raw[k+1]=out[3*n+1];raw[k+2]=out[3*n+2]
    }
  }
  return function finish(h:number){
    if(!ids)prepare(h)
    const table=ids!,raw=p.array
    let same=height===h
    for(let i=0,j=0;i<samples.length;i++,j+=3){
      const k=samples[i]
      if(prior[j]!==raw[k]||prior[j+1]!==raw[k+1]||prior[j+2]!==raw[k+2])same=false
      prior[j]=raw[k];prior[j+1]=raw[k+1];prior[j+2]=raw[k+2]
    }
    if(same)return apply(table,raw)
    height=h
    count=0
    for(let n=0;n<table.length;n++){
      const i=table[n],base=i*3,X=raw[base],Y=raw[base+1],Z=raw[base+2]
      const x=abs(X)/unit,y=(h-Y)/unit,z=Z/unit
      if(x>=130||y>=81||y<=-81||z>=67&&y<=34)continue
      const back=smooth(9,-24,z)
      const trap=spot((x-47)/38,(y-11)/23)
      const neck=spot(x/84,(y-3)/28)
      const rim=smooth(130,83,x)*smooth(81,36,y)*smooth(-81,-46,y)
      const keep=1.-smooth(32,67,z)*smooth(65,34,y)
      const under=smooth(-29,-7,y)
      const strength=back*.415+(.412*trap+.281*neck)*mix(under,1,back)
      amount[n]=rim*keep*Math.min(.54,strength)
      if(!amount[n])continue
      active[count++]=n
      let sum=0
      for(let j=rows[n];j<rows[n+1];j++){
        const other=3*neighbors[j]
        const a=raw[other]-X,b=raw[other+1]-Y,c=raw[other+2]-Z
        const inv=1/Math.sqrt(a*a+b*b+c*c+1e-11)
        weights[j]=inv;sum+=inv
      }
      for(let j=rows[n];j<rows[n+1];j++)weights[j]/=sum
    }
    for(let pass=0;pass<15;pass++){
      for(let i=0;i<count;i++){
        const n=active[i],k=table[n]*3,x=raw[k],y=raw[k+1],z=raw[k+2]
        let a=0,b=0,c=0
        for(let j=rows[n];j<rows[n+1];j++){
          const o=neighbors[j]*3,w=weights[j]
          a+=w*(raw[o]-x);b+=w*(raw[o+1]-y);c+=w*(raw[o+2]-z)
        }
        out[3*n]=x+a*amount[n]
        out[3*n+1]=y+b*amount[n]
        out[3*n+2]=z+c*amount[n]
      }
      apply(table,raw)
    }
  }
}
