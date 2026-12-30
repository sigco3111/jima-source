import type * as T from 'three'
import {smooth} from './math.ts'

const {abs,exp}=Math
const bell=(x:number)=>exp(-x*x)
type Panel=readonly number[]

/** Fair the helical columns of the throat along each anatomical
 * meridian without shrinking the whole ring toward the spine. */
export function carriage(
  positions:T.BufferAttribute,faces:Panel[],bands:number[][],
  bodyCount:number,headCount:number,headScale:number,broad:boolean
){
  const hi=bands[0],lo=bands[6],rim=new Set(lo)
  const next=new Map<number,number>()
  for(const q of faces){
    for(let j=0;j<q.length;j++){
      const a=q[j]
      if(a>=bodyCount||!rim.has(a))continue
      const b=q[(j+1)%q.length],c=q[(j+q.length-1)%q.length]
      if(b<bodyCount&&!rim.has(b))next.set(a,b)
      if(c<bodyCount&&!rim.has(c))next.set(a,c)
    }
    if(next.size===lo.length)break
  }
  // Interpolate to virtual midpoints in the five-valence reduction band.
  const columns=hi.map((edge,i)=>{
    const seq=Array.from({length:34},(_,k)=>[edge-(33-k)*192])
    for(const row of bands.slice(1)){
      if(row.length===hi.length)seq.push([row[i]])
      else if(i%2===0)seq.push([row[i>>1]])
      else seq.push([row[i>>1],row[((i>>1)+1)%lo.length]])
    }
    seq.push(seq[seq.length-1].map(id=>next.get(id)!))
    return seq
  })
  const x=new Float64Array(41),y=x.slice(),z=x.slice()
  const factor=x.slice(),fractions=x.slice(),blend=x.slice()
  for(let j=0;j<41;j++)factor[j]=smooth(4,13,j)*.411
  const p=positions
  const rear:number[]=[]
  const unit=headScale/.843
  const wide=broad?1.115:1
  let sampled=false
  return function fair(h:number){
    if(!sampled){
      sampled=true
      for(let id=bodyCount;id<bodyCount+headCount;id++){
        const d=(p.getY(id)-h)/unit
        if(d>.041&&d<.136&&p.getZ(id)<-.009)rear.push(id)
      }
    }
    // Round the base of the occipital ridge.
    for(const id of rear){
      const r=(p.getY(id)-h)/unit
      const center=smooth(-.009,-.048,p.getZ(id))
      // Distribute the change in slope over the occiput. A single
      // narrow ridge produced a dark transverse crease between the ears.
      const r0=r-(broad?.0023:0)
      const depth=.00346*bell((r0-.086)/.0131)
        +.00138*bell((r0-.0775)/.0099)-.00122*bell((r0-.0906)/.0096)
        -.000528*Math.tanh((r0-.08339)/.00297)*bell((r0-.08339)/.0104)
      p.setZ(id,p.getZ(id)-unit*center*depth)
    }
    for(const chain of columns){
      for(let j=0;j<41;j++){
        const ids=chain[j],a=ids[0],b=ids[1]??a
        x[j]=(p.getX(a)+p.getX(b))*.5
        y[j]=(p.getY(a)+p.getY(b))*.5-h
        z[j]=(p.getZ(a)+p.getZ(b))*.5
      }
      // The meridian heights are fixed throughout relaxation. Only
      // folded segments need their arc lengths remeasured each pass.
      for(let j=5;j<40;j++){
        const top=y[j-1]-y[j],bottom=y[j]-y[j+1]
        const arc=smooth(.00049,.00004,Math.min(top,bottom))
        blend[j]=arc
        fractions[j]=arc===1?.5:top/(top+bottom)
      }
      for(let t=0;t<21;t++){
        // Read the original left-hand sample before replacing it.
        // Rows zero to four have zero weight.
        let prevX=x[4],prevZ=z[4]
        for(let j=5;j<40;j++){
          const arc=blend[j],X=x[j],Z=z[j]
          let u=fractions[j]
          if(arc>0){
            const a=Math.hypot(y[j-1]-y[j],X-prevX,Z-prevZ)
            const b=Math.hypot(y[j]-y[j+1],x[j+1]-X,z[j+1]-Z)
            u=u*(1-arc)+arc*a/Math.max(.000001,a+b)
          }
          x[j]=X+factor[j]*((prevX-X)*(1-u)+(x[j+1]-X)*u)
          z[j]=Z+factor[j]*((prevZ-Z)*(1-u)+(z[j+1]-Z)*u)
          prevX=X;prevZ=Z
        }
      }
      for(let j=1;j<40;j++){
        if(chain[j].length!==1)continue
        const id=chain[j][0],u=abs(x[j])/wide,d=y[j]/unit
        const t=smooth(.007,.045,d)*smooth(.084,.054,d)
        const mastoid=smooth(3,12,j)*bell((u-.028-.234*d)/.0092)*smooth(.001,.021,z[j])*t
        p.setX(id,x[j]*(1+.027*mastoid))
        p.setZ(id,z[j]+.0023*mastoid)
      }
    }
  }
}
