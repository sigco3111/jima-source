import * as T from 'three'
import {smooth,mix,clamp,TAU} from './math.ts'
import {fall,smoothJoin} from './groom-fall.ts'
import type {HairDetail,HairShape,stormHair} from './stormhair.ts'

type Draw=Parameters<HairDetail>[0]
type Knot=[number,number,number,number]
type Cut=ReturnType<typeof stormHair>
const {sin,cos,min}=Math
const vec=()=>new T.Vector3()

// Fold three locks around the same gathered length. Across the width,
// each strand describes one wave. Its depth has twice the frequency,
// alternating the upper and lower pass wherever two strands cross.
// These stations are already on the fitted skull, in millimetres.
export function reedPlait(draw:Draw,look:HairShape){
  const cape=look.outfit===6,fitting=look.outfit===5
  const layer=look.outfit===9?137:cape?69:look.outfit===7?74:fitting?0:43
  const size=look.body===1?30:0
  function section(a:number,b:number,count:number,light:number,depth:number,
      lock:(u:number,t:number)=>[number,number,number],fine=false){
    const knots:Knot[]=[]
    for(let i=0;i<=count;i++){
      const t=i/count,u=mix(a,b,t)
      const [left,back,width]=lock(u,t)
      const turn=smooth(0,.246,u),drop=smooth(.09,.63,u)
      const x=-92-25*turn+29*drop+8*sin(6.1*u+.23)-18*smooth(.887,1,u)
      const z=-(cape?151:135)-(cape?2:7)*turn-layer*smooth(.019,.327,u)-size*turn
        -(53+12*clamp(look.build??0))*drop+11*smooth(.73,1,u)
      const gather=.165+.835*smooth(.006,.204,u)
      knots.push([x+left*gather,139-u*433,z-back*gather,i>0&&i<count?width*gather:0])
    }
    draw('part',knots,{normal:[-.19,.06,-1],plait:[a,b],bend:.092,depth,
      turn:.21*cos(6*a+3*light),light,fine,wind:fine?.12:.036})
  }
  section(0,.958,22,.74,.71,(_u,t)=>[0,0,(21-10*t)*(1-.86*smooth(.86,1,t))])
  for(let i=0;i<3;i++){
    const phase=TAU*i/3-.47
    section(0,.849,30,1.042-.058*i,.72,(u,t)=>{
      const f=phase+TAU*(1.716*t+.21*t*t)
      const size=(1.28-.46*t)*(1-.57*smooth(.88,1,t))
      return [size*20*sin(f),size*12.8*sin(2*f),size*(18.7+2.19*cos(f*2.02))]
    })
  }
  // A fine outer ridge wraps around two crossings then slips back into
  // the plait. Both the dark underside and the lit edge share the rig.
  for(const d of [-1,1])section(.123,.739+.054*d,17,1.19,.41,(_u,t)=>[
    d*29*sin(5.9*t+.9),23*sin(6.28*t+.1*d)+5,3.5-1.8*t],true)
  // The end is secured by a lock wound around itself. The last few tips
  // divide below the tuck, so there is no exposed elastic or ornament.
  section(.768,.862,11,1.047,.75,(_u,t)=>[13*sin(t*TAU-.19),-11*cos(t*TAU-.19),8.5])
  for(const d of [-1,0,1])
    section(.803,d===0?.98:.957+.042*d,10,1+.064*d,.67,(_u,t)=>[
      d*(1+11*sin(t*2.25))+14*sin(t*3.2)-8*t*t,
      4*d+7*sin(t*3+d)+2,(13-3*d*d)*(1-.96*smooth(.39,1,t))])
  for(const d of [-1,1]){
    section(.05,.56+.094*d,10,1.16,.52,(_u,t)=>[
      d*(17+26*sin(t*3.6))+(5+2*d)*sin(t*8.5),
      18*sin(t*4.3+d),2.31+1.22*sin(t*6.1+d)],true)
    section(.811,.983+.012*d,8,1.21,.56,(_u,t)=>[
      d*(6+21*sin(t*3.06))+13*sin(t*4.09),10*cos(4.2*t+d)+1,2.12-1.58*t],true)
  }
}

type Row={n:number,rows:number,start:number}

// Reinforce the centre of the pony and braid with a single eight-link
// skeleton. The first ring sits completely inside the tie. Secondary
// wisps keep their independent curl on top of the motion of the bundle.
export function tiedFall(cut:Cut,style:number,settings:HairShape){
  const mesh=cut.mesh
  if((style!==5&&style!==8)||!(mesh instanceof T.SkinnedMesh))return
  const braid=style===5
  const g=mesh.geometry
  const {position,skinIndex,skinWeight,lockInfo}=g.attributes
  const n=mesh.skeleton.bones.length-1
  const path=mesh.skeleton.bones.map((bone,j)=>{
    bone.name=(braid?'Reed plait ':'Tide knot ')+j
    return {bone,rest:vec(),pattern:vec(),goal:vec(),pos:vec(),speed:vec(),
      frame:new T.Quaternion(),depth:0,u:j/n}
  })
  const strokes=cut.strokes.filter(s=>s.opts.pony)
  const layers=cut.panels.filter(s=>s.options.plait)
  const line:Row[]=braid?layers.slice(0,1):strokes.filter(s=>s.opts.pony===1)
  if(!line.length)return
  const pin=braid?.009:.113
  function bind(row:Row,[start,end]:[number,number]){
    const last=row.start+2+(row.rows-1)*row.n
    const moves=g.morphAttributes.position!
    for(let i=row.start;i<last;i++){
      const u=mix(start,end,lockInfo.getX(i))
      const f=n*clamp((u-pin)/(1-pin))
      const k=min(n-1,Math.floor(f))
      skinIndex.setXY(i,k,k+1)
      skinWeight.setXY(i,1-f+k,f-k)
      // Keep the existing fitted collar shape on the root. The falling
      // section has its own moving contact surface below this point.
      for(let j=0;j<4;j++){
        const field=moves[j]
        const weight=j===3?0:braid?.53:.194*smooth(pin,.5,u)
        field.setXYZ(i,field.getX(i)*weight,field.getY(i)*weight,field.getZ(i)*weight)
      }
    }
  }
  for(const row of layers)bind(row,row.options.plait!)
  for(const row of strokes)bind(row,[0,row.opts.pony!])
  const rig=fall(mesh,settings,[{n,back:true,path,omega:braid?20:18.2,drag:braid?25:19.4,
    gravity:9.81,phase:braid?3:1,gathered:braid?'plait':'knot'}])
  const a=vec(),b=vec(),other=vec()
  function sample(v:T.Vector3,r:Row,i:number){
    if(i===0)return v.fromBufferAttribute(position,r.start)
    const j=r.start+1+(i-1)*r.n
    v.fromBufferAttribute(position,j)
    if(i!==r.rows)v.lerp(other.fromBufferAttribute(position,j+r.n/2),.5)
    return v
  }
  function refit({length=0,wave=0,sweep=0}:HairShape){
    for(const station of path){
      const {rest,pattern,u}=station
      const t=mix(pin,1,u)
      rest.set(0,0,0)
      for(const r of line){
        const f=(braid?min(1,t/.958):t)*r.rows,j=min(r.rows-1,Math.floor(f))
        rest.add(sample(a,r,j).lerp(sample(b,r,j+1),f-j))
      }
      rest.multiplyScalar(1/line.length)
      if(braid&&t>.958)rest.y-=.433*(t-.958)
      pattern.copy(rest)
      if(braid){
        const free=smooth(.12,.99,u)
        pattern.x+=(.058*sweep+.031*wave*sin(7.1*u))*free
        pattern.y-=length*free*.092
        pattern.z-=wave*.013*cos(8*u)*free
      }
      // The thick middle crossing rides over the mantle's raised lip
      // as a crouching shoulder rolls forward. The lower tip is narrower.
      const lip=settings.outfit===6?.006*smooth(.13,.358,u)*smooth(.673,.396,u):0
      station.depth=braid?.04-.018*u+(settings.outfit===5?.016*u:lip):.078-.031*u
    }
    rig.reset()
  }
  // Fibre construction first interpolates the linear station coordinate.
  // Apply the identical smooth weights to the fine and broad layers once
  // both have been attached. The exposed knot and buried root stay pinned.
  function smoothSkin(){
    for(const piece of [mesh,...mesh.children])if(piece instanceof T.SkinnedMesh){
      const {skinIndex:ids,skinWeight:w}=piece.geometry.attributes
      for(let i=0;i<ids.count;i++){
        const f=ids.getX(i)+w.getY(i)
        if(f>0)smoothJoin(ids,w,i,0,f,n)
      }
    }
  }
  refit(settings)
  return {tick:rig.tick,refit,smoothSkin}
}
