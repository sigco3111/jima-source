import {DynamicDrawUsage,type Group} from 'three'
import {Draw,V,material,col,tint} from './shape.ts'
import {clamp,smooth} from './math.ts'
import {arc,line} from './settlement-craft.ts'
import {crownleaf,pitch} from './leaf-stair-path.ts'

const {sin,cos,abs,PI}=Math
const {steps,start,rise}=crownleaf
const unfolding=.72,interval=.17
export const growTime=unfolding+interval*(steps-1)

// Two rounded lobes join at a petiole. Between the faint side creases
// the lamina is the flat, weight-bearing surface used by LeafWalk.
function leaf(d:Draw,glow:Draw,i:number){
  const a=start+pitch*(i+.5),h=(i+1)*rise,end=4.79+.083*sin(i*2.34),length=end-1.54
  const at=(u:number,v:number,lip=0)=>{
    const r=1.54+length*u
    const w=(.681+.115*sin(PI*u)+.066*cos(u*12+i)+.027*sin(14*u+v*4+i))*
      (.08+.92*smooth(0,.28,u))*(1-.974*smooth(.837,1,u))
    const curve=.054*sin(i*4+u*9)+.296*smooth(.804,1,u)*cos(i)
    // The leading edge follows the change in footing. Let the trailing
    // lobe run under its neighbour so the two overlap without a hole.
    const lipWidth=(.517+curve)*smooth(0,.28,u)*(1-.974*smooth(.837,1,u))
    const f=a+pitch*((v<0?lipWidth:w)*v+curve)
    const y=h-.155*(1-smooth(.043,.299,u))-.018*smooth(.801,1,abs(v))+
      .084*smooth(.83,1,u)*sin(i+.3)+lip
    return V(r*sin(f),y,-r*cos(f))
  }
  const base=col(i%3===0?0x2d8053:0x247c5b)
  const wash=col(i%3===0?0xdbe849:0xd2d952)
  d.sheet(16,8,(u,v)=>at(u,v*2-1),(u,v)=>{
    const edge=Math.abs(2*v-1)
    const pool=Math.pow(Math.max(0,cos(4.83*u+v*.75+i*.311)),6)
    return base.clone().lerp(wash,.069+.392*edge+.336*pool+.115*u)
      .multiplyScalar(.78+.36*u+.12*cos(17*v+i+12*u))
  },undefined,true)
  d.sheet(12,4,(u,v)=>at(u,v*2-1,-.086+.063*Math.abs(2*v-1)),
    (u,v)=>col(0x347034).lerp(col(0xb2cd55),.72*u+.24*v))
  for(const s of [-1,1]){
    line(d,arc(16,u=>at(u,s,-.01)),.027,0xeb9838,5)
    line(glow,arc(16,u=>at(u,s,.012)),.016,0xffdb67,4)
    for(let i=0;i<6;i++){
      const t=.186+i*.107
      const branch=arc(5,v=>at(t+.154*(v*.35+.65*v*v),s*v*.951,.007))
      line(d,branch,.0085,0xffdc61)
    }
    // Small crescent highlights in the lip of the leaf.
    for(let j=0;j<2;j++){
      const pos=.284+.376*j+.033*cos(i*7+s)
      glow.sheet(5,2,(u,v)=>at(pos+u*.067,s*(.878-.049*sin(PI*u)*(v+.08)),.006),0xfff6c5)
    }
  }
  line(d,arc(15,u=>at(u,0,.002)),.017,0xffcf51,4)
  const p=at(.084,0,-.061),q=at(.423,0,-.131),r=at(.793,0,-.087)
  d.stroke([V(p.x*.63,h-1.31,p.z*.63),p.clone().add(V(0,-.31,0)),q,r],
    [.205,.151,.074,.024],(u,v)=>tint(0x98982c,.61+.32*v+.21*cos(18*u)),6,7)
}

// One draw for all 28 leaves. Only the four or five rolling blades at
// the leading edge update their vertices. The resting mesh is immutable.
export function livingStair(parent:Group){
  const d=new Draw(),glow=new Draw(),distant=new Draw()
  const segments:{first:number,end:number,indices:number,lights:number,a:number,h:number}[]=[]
  for(let i=0;i<steps;i++){
    const first=d.count
    leaf(d,glow,i)
    const a=start+pitch*(i+.5),h=(i+1)*rise
    segments.push({first,end:d.count,indices:d.indices.length,lights:glow.indices.length,a,h})
    distant.sheet(5,2,(u,v)=>{
      const r=1.64+u*3.18,b=a+pitch*(v-.5)*sin(u*PI)*1.42
      return [r*sin(b),h,-r*cos(b)]
    },(u,v)=>v===.5?0x689735:0xf1bd4f)
  }
  const finish=material('paint')
  if('emissive' in finish)finish.emissive.setHex(0x1c2305)
  const mesh=d.build(parent,finish,false,true)
  const light=glow.build(parent,'sun',false,false)
  light.name='Crownleaf · light in the veins'
  const far=distant.build(parent,finish,false,false)
  far.name='Crownleaf · silhouette'
  far.visible=false
  const show=(near:boolean)=>{
    const active=mesh.geometry.drawRange.count>0
    mesh.visible=active&&near
    light.visible=light.geometry.drawRange.count>0&&near
    far.visible=active&&!near
  }
  mesh.name='Crownleaf · glass steps'
  const geo=mesh.geometry,p=geo.getAttribute('position')
  geo.computeBoundingSphere()
  if('setUsage' in p)p.setUsage(DynamicDrawUsage)
  const original=p.array.slice(),prior=new Float32Array(steps).fill(1)
  function grow(elapsed:number){
    let count=0,n=0,lo=Infinity,hi=0
    for(let i=0;i<steps;i++){
      const f=elapsed>=growTime?1:clamp((elapsed-interval*i)/unfolding)
      if(f===0)break
      if(f===1)count++
      const {first,end,indices,a,h}=segments[i]
      n=indices
      if(prior[i]===f)continue
      prior[i]=f
      lo=Math.min(lo,first*3);hi=end*3
      if(f===1){
        p.array.set(original.subarray(first*3,hi),first*3)
        continue
      }
      const sx=sin(a),cz=-cos(a)
      for(let j=first*3;j<hi;j+=3){
        const x=original[j],y=original[j+1],z=original[j+2]
        const r=x*sx+z*cz,span=z*sx-x*cz
        const t=clamp((r-1.49)/3.4)
        const k=smooth(0,1,f*(1.93-.93*t))
        const roll=sin(PI*k)*t
        const length=1.43+(r-1.43)*k-.49*roll
        p.array[j]=sx*length-cz*span*k
        p.array[j+1]=h-.49+k*(y-h+.49)+.78*roll
        p.array[j+2]=cz*length+sx*span*k
      }
    }
    if(hi){
      // Keep unflushed ranges if the visitor looks away mid-growth.
      if('addUpdateRange' in p)p.addUpdateRange(lo,hi-lo)
      p.needsUpdate=true
    }
    geo.setDrawRange(0,n)
    mesh.visible=n>0
    light.geometry.setDrawRange(0,count?segments[count-1].lights:0)
    light.visible=count>0
    far.geometry.setDrawRange(0,count*60)
    return count
  }
  return {grow,show}
}
