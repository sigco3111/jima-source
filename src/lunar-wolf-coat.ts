import type {Bone,Vector3} from 'three'
import {Draw,V,col} from './shape.ts'
import {clamp,smooth} from './math.ts'
import type {WolfRig} from './lunar-wolf-sculpt.ts'
import {skullTone} from './lunar-wolf-portrait.ts'
import {bodyData,bodyCount,brushCount,mantleData} from './lunar-wolf-form.ts'

const {abs,sin,max,floor}=Math
const silver=col(0xc7d6e8),pearl=col(0xfff7e6),slate=col(0x535f7d),blue=col(0x879cbb)
const brushLength=(y:number,z:number)=>(.875-y)*.671-(.6+z)*.741
const tailMask=(y:number,z:number,i:number)=>{
  // Across the exposed brush use the baked surface connectivity. Fade to
  // the sacrum along the blended root, before that partition ends.
  const base=smooth(-.622,-.844,z)
  return base+((i<brushCount?1:0)-base)*smooth(.645,.495,y)
}

// Pigment follows the same continuous bind surface as the dust relief.
// The light of the ruff sweeps up under the cheeks, across the scapula,
// and down the foreleg. A dark ridge continues into the brush.
function colour(p:Vector3,i:number){
  const {y,z}=p,x=abs(p.x)
  const ripple=.009*sin(33*z-29*y)+.006*sin(69*z-16*y)+.005*sin(22*z+59*y)
  const belly=.752-.087*smooth(-.23,.19,z)+.045*sin(z*6+2)+ripple
  const rise=smooth(.01,.56,z)
  const shadow=y-belly-.344*rise*rise
  const ridge=smooth(.825,1.02,y-.39*rise+ripple+.15*z)
  const tint=pearl.clone().lerp(silver,smooth(-.118,.034,shadow))
    .lerp(blue,smooth(.026,.147,shadow)).lerp(slate,.86*ridge)
  const bib=smooth(.335,.61,z-.45*x+ripple)
  const cut=abs(y-.638-.91*z-.08*x+ripple)
  tint.lerp(pearl,max(bib,.75*smooth(.079,.007,cut)*smooth(-.06,.28,z)*smooth(.62,.42,z)))
  const leg=smooth(.689,.393,y)
  const socks=smooth(.13,.42,y+.033*sin(32*x)+ripple)
  tint.lerp(pearl.clone().lerp(blue,.66*socks).lerp(silver,.49*smooth(.11,.19,x)),leg)
  const t=brushLength(y,z),up=(y-.875)*.741-(z+.6)*.671
  const tail=slate.clone().lerp(blue,smooth(-.016,-.14,up+ripple))
    .lerp(silver,smooth(.63,.863,t+ripple-.49*up)).lerp(pearl,smooth(.862,1.036,t+ripple))
  tint.lerp(tail,tailMask(y,z,i))
  if(z>.52&&y>.933)tint.lerp(skullTone(0,0,p),smooth(.52,.71,z)*smooth(.933,1.072,y))
  return tint
}

// The white temple and collar share one continuous surface. Lift three
// ridges of guard hair from that skin, carrying the eye stripe back above
// them and combing the lower lock down towards the chest.
function ruff(p:Vector3,paint:typeof silver){
  const x=abs(p.x),{y,z}=p
  const side=smooth(.12,.245,x)*smooth(.809,.669,z)*smooth(.323,.495,z)
  const t=.788-z
  const flow=y-.078*(x-.186)
  const dark=flow-1.197+.46*t-.59*t*t
  const upper=flow-1.153+.47*t-.45*t*t
  const middle=flow-1.124+.64*t-.27*t*t
  const low=flow-1.109+.94*t+.09*t*t
  const ridge=(a:number,w:number)=>smooth(w,.002,abs(a))
  const peak=ridge(upper,.043),comb=ridge(middle,.054),bib=ridge(low,.057)
  const edge=ridge(upper+.028,.035)+ridge(middle+.044,.039)+ridge(low+.049,.036)
  const crown=ridge(dark,.04)
  const lift=.01*crown+.025*peak+.031*comb+.022*bib-.008*edge
  p.x+=Math.sign(p.x)*lift*side
  paint.lerp(slate,.96*side*max(crown,edge))
    .lerp(pearl,side*peak).lerp(silver,side*max(comb,bib))
  return side*max(peak,comb,bib)
}

function readSculpt(){
  const draw=new Draw(),raw=atob(bodyData),mantle=atob(mantleData),p=V()
  let offset=0,idx=0
  const coordinate=()=>((raw.charCodeAt(offset++)|raw.charCodeAt(offset++)<<8)<<16>>16)/22500
  for(let j=0;j<bodyCount;j++){
    p.set(coordinate(),coordinate(),coordinate())
    const k=2*(j-brushCount)
    const c=colour(p,j)
    const tuft=p.y>.61&&p.z>.323&&p.z<.81&&abs(p.x)>.12?ruff(p,c):0
    if(k<0||k>=mantle.length){draw.add(p,c);continue}
    const root=mantle.charCodeAt(k)/255,tip=mantle.charCodeAt(k+1)/255
    // Negative U marks the ruff's own light coordinates. The other face
    // and ear surfaces keep their regular UVs in this material batch.
    draw.add(p,c,-2-max(root,tuft),max(tip,tuft*.89))
  }
  while(offset<raw.length){
    let shift=0,n=0,v
    do{
      v=raw.charCodeAt(offset++)
      n|=(v&127)<<shift
      shift+=7
    }while(v&128)
    idx+=(n>>>1)^-(n&1)
    draw.indices.push(idx)
  }
  return draw
}

// A near-linear roll across several vertebrae. Cubic ease at the two
// ends of a short interval gave the long ruff a singular fold over the
// nape during the upward note. Only ease the first/last seventh instead.
function roll(start:number,end:number,u:number){
  const t=clamp((u-start)/(end-start)),e=.14
  const d=t<.5?t:1-t
  const f=(d<e?d*d/(2*e):d-e*.5)/(1-e)
  return t<.5?f:1-f
}

export function coat(rig:WolfRig,hips:Bone,chest:Bone,neck:Bone,head:Bone){
  const draw=readSculpt(),tail:Bone[]=[]
  for(const [t,x,h] of [[0,0,0],[.2,-.015,.012],[.4,-.036,-.043],[.6,-.064,-.113],[.8,-.083,-.119]]){
    tail.push(rig.joint('Brush '+tail.length,[x,.875-.671*t+.741*h,-.6-.741*t-.671*h],tail.at(-1)??hips))
  }
  const ground=rig.joint('Planted paws',[0,0,0])
  const feet=[-1,1].flatMap(s=>[.385+.057*s,-.611-.071*s].map((z,i)=>{
    const paw=rig.joint((i?'Hindpaw ':'Forepaw ')+s,[.142*s,0,z],ground)
    const bend=rig.joint((i?'Hock ':'Wrist ')+s,[.142*s,.31,z-.06],ground)
    return {paw,bend,sole:paw.position.clone(),joint:bend.position.clone()}
  }))
  rig.skin(hips,draw,'dust',undefined,(x,y,z,i)=>{
    const brush=tailMask(y,z,i)
    if(brush>0){
      const pos=clamp(5*brushLength(y,z)-.53,0,4),j=Math.min(3,floor(pos)),f=pos-j
      return [[hips,1-brush],[tail[j],brush*(1-f)],[tail[j+1],brush*f]]
    }
    const rib=smooth(-.476,.03,z)
    const {paw,bend}=feet[(x<0?0:2)+(z>0?0:1)]
    const plant=smooth(.73,.233,y)
    const pivot=(z-.36)*.73+(y-.92)*.68
    const nape=smooth(-.17,.226,(y-.92)*.73-(z-.36)*.68)
    const skull=roll(-.159+.195*nape,.383+.009*nape,pivot)
    const ruff=max(skull,roll(-.50+.02*nape,.375-.24*nape,pivot)*smooth(-.395,.016,z)*smooth(.24,.56,y))
    // The metacarpus and hock can fold on the swing without distorting
    // the toes. Retain the lower edge of the ruff on the forelegs.
    if(y>.115&&y<.302){
      const flex=smooth(.115,.302,y),leg=plant*(1-ruff)
      return [[bend,leg*flex],[paw,leg*(1-flex)],[z>0?chest:hips,(1-plant)*(1-ruff)],[neck,ruff]]
    }
    const ankle=y<.302?paw:bend
    if(skull>0){
      return [[head,skull],[neck,ruff-skull],[chest,(1-plant)*(1-ruff)],
        [ankle,plant*(1-ruff)]]
    }
    return [[neck,ruff],[ankle,plant*(1-ruff)],[hips,(1-plant)*(1-rib)*(1-ruff)],[chest,(1-plant)*rib*(1-ruff)]]
  })
  return {tail,draw,feet}
}
