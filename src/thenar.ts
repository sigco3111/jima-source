import * as T from 'three'
import {clamp,mix,smooth} from './math.ts'

const {abs,exp,max,min}=Math
const spot=(t:number)=>exp(-t*t)
const digits=['Index','Middle','Ring','Little','Thumb']
const toes=['Hallux','Toe 2','Toe 3','Toe 4','Toe 5']

/** A fine wash in the bind pose. Follow the named sections of each
 * digit, including the opposing thumb. The colour travels with the skin,
 * leaving the nail, crease and warm pad in register as the hand closes. */
export function tintDigits(g:T.BufferGeometry,position:T.BufferAttribute,use:number[],scale:number){
  const {loops,regions,faces,bodyFaces}=g.userData
  const {skinIndex,skinWeight,pigment:paint}=g.attributes
  const at=(i:number)=>new T.Vector3().fromBufferAttribute(position,use[i]).multiplyScalar(1000/scale)
  const ring=(name:string)=>loops[name] as number[]
  const center=(ids:number[])=>at(ids[0]).lerp(at(ids[4]),.5)
  const nail=new Uint8Array(use.length)
  for(let i=0;i<bodyFaces;i++){
    if(regions[i]==='nail')for(const j of faces[i])nail[j]=1
  }

  // Collect skinning slots from the landmarks instead of assuming a
  // particular joint order, height or left/right vertex numbering.
  const area:number[]=[]
  const parts=[-1,1,-1,1].map((s,k)=>{
    const foot=k>1,post=ring((foot?'Metatarsals ':'Wrist ')+s)
    const origin=at(post[0]).lerp(at(post[post.length/2]),.5)
    function mark(row:number[]){
      for(const id of row)for(let j=0;j<4;j++){
        if(skinWeight.getComponent(id,j)>.03)area[skinIndex.getComponent(id,j)]=k
      }
    }
    mark(post)
    if(!foot)mark(ring('Metacarpals '+s))
    const rays=(foot?toes:digits).map(name=>{
      const label=name+' '+s
      const mid=ring(label+(foot?' joint':' middle'))
      const distal=foot?mid:ring(label+' distal')
      const top=foot?mid:ring(label+' nail')
      mark(mid);mark(distal);mark(top)
      const middle=center(mid),end=center(distal)
      const lateral=at(top[2]).sub(at(top[6])).normalize()
      const back=at(top[0]).sub(at(top[4])).normalize()
      const axis=new T.Vector3().crossVectors(back,lateral).normalize().multiplyScalar(foot?-s:s)
      const root=at(top[0])
      return {middle,end,lateral,back,axis,root,
        left:Infinity,right:-Infinity,cut:Infinity,tip:-Infinity,
        plate:[] as [number,number,number][]}
    })
    return {s,origin,foot,rays}
  })
  const p=new T.Vector3(),v=new T.Vector3()
  for(let i=0;i<use.length;i++){
    const part=parts[area[skinIndex.getX(i)]]
    if(!part)continue
    const {origin,s,rays,foot}=part
    p.fromBufferAttribute(position,use[i]).multiplyScalar(1000/scale)
    const y=origin.y-p.y,z=p.z-origin.z
    if(foot?z<0:y<0)continue
    // The thumb crosses the palm during opposition. The bind-pose
    // web still separates the ray cleanly at its radial edge.
    let ray=rays[0]
    if(foot){
      for(let j=1;j<5;j++)if(abs(rays[j].middle.x-p.x)<abs(ray.middle.x-p.x))ray=rays[j]
    }else{
      ray=rays[z>36?4:z>18.4?0:z>0?1:z>-17.3?2:3]
    }
    const {middle,end,lateral,back,axis,root}=ray
    const a=v.subVectors(p,middle).dot(axis),b=v.subVectors(p,end).dot(axis)
    const u=v.subVectors(p,root).dot(lateral),t=v.dot(axis),h=v.dot(back)
    if(nail[i]){
      ray.plate.push([i,u,t])
      ray.left=min(ray.left,u);ray.right=max(ray.right,u)
      ray.cut=min(ray.cut,t);ray.tip=max(ray.tip,t)
    }
    const heel=smooth(-5.3,-12.4,h)*smooth(-34,-12,a)
    const joint=spot((a+1.9)/5.27)+(foot?0:.63*spot((b+1.1)/4.37))
    let warmth=.439*joint+.672*smooth(foot?-4:-1,foot?9:8,t)
    let lift=.107*heel
    let accent=.362*spot((a-.16)/1.34)*heel
    if(!foot){
      const inward=smooth(2,-11,(p.x-origin.x)*s)
      const base=69.7+.14*z-.013*z*z
      const pad=spot((y-37)/23)*spot((z-20)/17)
      const edge=spot((y-39)/25)*spot((z+23)/12)
      warmth+=.53*spot((y-base-5.81)/10.7)*smooth(39,31,z)
      warmth+=inward*(.67*pad+.55*edge)
      lift+=inward*.85*spot((y-45)/31)*spot(z/28)
      accent+=inward*(.65*spot((y-base+7.6)/1.84)*spot(z/25)+
        .68*spot((z-1.7-.014*(y-32)**2)/2.2)*spot((y-38)/23))
      accent+=.36*spot((b-.36)/1.24)*heel
      accent+=.37*spot((y-7.2-.13*z)/1.82)*inward
    }
    const r=paint.getX(i),green=paint.getY(i),blue=paint.getZ(i)
    paint.setXYZ(i,
      clamp(r*(1-.064*accent)+(.036+.061*(1-r))*warmth+.046*lift),
      clamp(green*(1-.076*warmth-.126*accent)+.053*lift),
      clamp(blue*(1-.039*warmth-.095*accent)+.04*lift))
  }
  // Short rounded beds, a pale crescent and a brighter free edge.
  // Use the extents of each actual nail patch to account for taper.
  for(const {rays,foot} of parts)for(const ray of rays){
    if(ray.right<=ray.left||ray.tip<=ray.cut)continue
    for(const [i,u,t] of ray.plate){
      const x=2*(u-ray.left)/(ray.right-ray.left)-1
      const y=(t-ray.cut)/(ray.tip-ray.cut)
      const d=(abs(x)**3.6+abs(2*y-1)**3.25)**.3
      const bed=smooth(1.047,.767,d)
      const lip=smooth(.81,.93,y)
      const moon=spot((y-.083)/.127)*spot(x/.56)
      const glaze=.092*spot((x+.28)/.195)*spot((y-.51)/.39)
      const line=spot((d-.999)/.129)
      const amount=bed*(foot?.281:.407)
      const tone=.294*lip+.153*moon+glaze
      const r=paint.getX(i),green=paint.getY(i),blue=paint.getZ(i)
      paint.setXYZ(i,
        clamp(mix(r,1,amount)+bed*(.038+glaze*.44)-.034*line),
        clamp(mix(green,.752+tone,amount)-.057*line),
        clamp(mix(blue,.706+tone,amount)-.039*line))
    }
  }
}
