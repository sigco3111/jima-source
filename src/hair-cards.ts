/** Read one offline GroomData v1 in portrait millimetres. The card mesh is
 * rebuilt as a sealed curved section, retaining the guide width, colour
 * and transported roll at every station. */
import * as T from 'three'
import {mix,smooth} from './math.ts'
import type {Card,Deck} from './hair-guide.ts'
import {ebbSilk} from './recipe.ts'
import type {HairDetail} from './stormhair.ts'
import type {GroomData} from './groom/types.ts'
import {fitGroom} from './groom-fit.ts'

const {abs,max,min,round,sin}=Math
const clamp=(x:number,a=0,b=1)=>max(a,min(b,x))
const vec=()=>new T.Vector3()
const extent=(g:Card)=>g.points.slice(1).reduce((n,p,i)=>{
  const a=g.points[i]
  return n+Math.hypot(p[0]-a[0],p[1]-a[1],p[2]-a[2])
},0)

type Draw=Parameters<HairDetail>[0]
const library=new Map<number,Deck>()
const front=(card:Card)=>card.region==='fringe'||card.region==='cheek'
export function hasGroom(hair:number){return (typeof __PAGES__==='undefined'||!__PAGES__)&&hair===14||library.has(hair)}

/** 15–22 are local journal slots. 23 is replaced as the preview changes.
 * Registration is atomic, and clearing a slot leaves existing actors intact. */
export function registerGroom(hair:number,data:GroomData|null):void{
  if(!Number.isInteger(hair)||hair<15||hair>23)throw RangeError('Hair slot must be 15–23')
  if(data===null)library.delete(hair)
  else library.set(hair,fitGroom(data))
}

/** Retain a per-actor snapshot. Borrowed fringe guides keep their own
 * spring references, even when their chain numbers overlap the back. */
export function wornGroom(cut:number,bangs:number):Deck|undefined{
  const back=cut>=14?library.get(cut):undefined
  const top=bangs>=14?library.get(bangs):undefined
  if(top===back)return back
  const offset=back?.chains.length??0
  return {
    guides:[...(back?.guides.filter(g=>!front(g))??[]),
      ...(top?.guides.filter(front).map(g=>g.chain<0?g:{...g,chain:g.chain+offset})??[])],
    chains:[...(back?.chains??[]),...(top?.chains??[])]
  }
}

// Two overlapping arcs run along the front hairline. Their tips relax
// in the temple hollow. Thinner points lift over the ears in a gust.
export function featheredPart(draw:Draw){
  for(const s of [-1,1]){
    const f=s>0?1:0
    draw('part',[[s*5,239,83,0],[s*7,250,118,17],[s*27,249,135,21],
      [s*48,246-f*6,133,21],[s*76,236,118,22],[s*103,224,99,18],
      [s*114,214,75,13],[s*119,204,45,7],[s*107,190,21,0]],
      {normal:[s*.38,.319,.959],turn:-s*.48,depth:.379,bend:.185,wind:.028,light:.971})
    draw('fringe',[[s*3,243,82,0],[s*7,263,119,12],[s*25,266,142,19],
      [s*45,257+f*5,153,16],[s*66,242+f*5,144,13],[s*91,232,122,11],
      [s*111,226-f*4,94,8],[s*125,214-f*6,64,4],[s*124,211-f*11,41,0]],
      {normal:[s*.375,.38,.891],turn:-s*.355,depth:.374,bend:.148,wind:.146,light:1.092,grain:.423})
    draw('fringe',[[s*16,251,89,0],[s*28,254,136,7],[s*51,246,149,7],
      [s*68,232+f*5,143,6],[s*81,227,127,3],[s*98,229-f*5,117,0]],
      {normal:[s*.312,.2,.955],turn:-s*.51,depth:.362,bend:.103,wind:.151,light:1.17,grain:.331,fine:true})
    draw('cheek',[[s*65,217,35,0],[s*104,224,80,7],[s*122,201,73,12],
      [s*128,171,65,10],[s*121,149,64,7],[s*116,134,66,5],
      [s*114,121+f*5,69,3],[s*120,112+f*4,71,0]],
      {normal:[s*.89,.287,.52],turn:s*.748,depth:.381,bend:.207,wind:.215,light:.935,grain:.352})
    draw('cheek',[[s*84,209,33,0],[s*110,216,75,4],[s*119,191,80,6],
      [s*122,168,76,5],[s*118,146,70,3],[s*112,136,76,1.5],[s*109,123,81,0]],
      {normal:[s*.788,.224,.72],turn:s*.591,depth:.39,bend:.193,wind:.256,light:1.144,grain:.437,fine:true})
    draw('cheek',[[s*76,215,34,0],[s*114,226,78,4],[s*126,207,79,6],
      [s*135,177,73,7],[s*134,145,71,5],[s*127,116,68,3],[s*129,101+f*5,69,2],
      [s*144,88+f*9,72,0]],
      {normal:[s*.83,.32,.65],turn:-s*.51,depth:.296,bend:.172,wind:.398,light:1.083,grain:.517,fine:true})
    draw('cheek',[[s*77,220,48,0],[s*106,229,83,3],[s*121,208,95,4],
      [s*126,183,88,3],[s*121,151,87,2.1],[s*118,123,82,1.4],
      [s*124,109+f*6,82,.9],[s*135,104+f*5,85,0]],
      {normal:[s*.86,.25,.72],turn:s*.437,depth:.37,bend:.16,wind:.307,light:1.128,grain:.518,fine:true})
  }
}

// Two loose lengths lift clear of the shoulder, one returning sooner
// to the veil. Their roll turns the broad face away at the tip.
export function escapingLocks(draw:Draw){
  draw('veil',[[-65,237,-23,0],[-110,248,-26,5],[-134,207,-27,10],
    [-143,166,-37,11],[-155,121,-53,12],[-163,88,-71,11],
    [-160,62,-86,9],[-150,37,-102,7],[-145,17,-116,4],
    [-145,-2,-122,2.2],[-145,-19,-124,1.1],[-150,-32,-132,0]],
    {normal:[-.92,.37,.237],turn:.497,depth:.503,bend:.126,wind:.195,grain:.532,fine:true,light:1.088})
  draw('veil',[[77,228,-17,0],[129,226,-29,7],[146,184,-35,9],
    [153,141,-49,8],[160,109,-67,9],[163,86,-84,8],
    [161,64,-104,5],[154,44,-118,2.8],[146,28,-127,1],[143,11,-136,0]],
    {normal:[.89,.42,.29],turn:-.52,depth:.429,bend:.171,wind:.197,grain:.491,fine:true,light:1.064})
}

export function drawCards(draw:Draw,deck:Deck,fringe:boolean){
  const long=deck.guides.some(g=>g.region==='veil')
  for(const card of deck.guides){
    const family=card.region
    const face=family==='fringe'||family==='cheek',pinned=family==='part'
    if(fringe!==face)continue
    const fine=card.width<9.4,depth=clamp(card.thickness/card.width,.065,.81)
    const wind=pinned?.05:face?.186:card.chain<0?.21:.102
    const shortReturn=family==='sprig'&&long
    // A portion of the generated fringe sometimes folds back through
    // the cheek instead of following the side of the skull. Keep its
    // root and first arc. Comb the return over the temple before the
    // transported frames and the motion profiles are sampled.
    const [X,Y,Z]=card.points.at(-1)!
    const temple=family==='fringe'&&Y>100&&Y<190&&Z<79&&Z>-14&&abs(X)>34&&abs(X)<112
    const side=Math.sign(X)
    draw(temple?'cheek':family,card.points.map(([x,y,z],i)=>{
      const u=i/(card.points.length-1)
      if(temple&&u>.5){
        // Short inward loops sit above the brow. Longer ones pass
        // down in front of the ear, using the cheek's motion limits.
        const high=Z<15,t=smooth(.5,.92,u),k=2*u-1
        const curl=sin(k*Math.PI)
        const reach=high?91+3*side:114+1.5*side
        const drop=high?37:clamp(252-Y,87,116)
        const Xt=side*(mix(53,reach,k)+curl*(high?7:21))
        const Yt=249-drop*k*k+5*curl-3*side
        const Zt=mix(146,high?119:48,k*k)+2*curl
        return [mix(x,Xt,t),mix(y,Yt,t),mix(z,Zt,t),card.widths[i]*(1-smooth(.88,1,u))]
      }
      if(!shortReturn||u<.48)return [x,y,z,card.widths[i]]
      // Let close terminal stations sweep away from the back of the
      // ear. This prevents a blunt edge against the longer lengths.
      const t=(u-.48)/.52,s=t*t*(3-2*t)
      const fall=clamp((149-y)/80)
      return [x+Math.sign(x)*(6*sin(Math.PI*s)-13*s),y+fall*(14-22*s),z-23*s,card.widths[i]*(1-.45*s)]
    }),{
      normal:card.face,turn:card.twist,depth,card,
      bend:face?.162:.194,wind,fine,grain:face?.67:.62
    })
  }
}

// Density follows geometric length. A dense interchange file need not
// multiply the tessellation cost of a human-authored control polygon.
export function cardRows(card:Card,world:boolean,face:boolean){
  const span=extent(card)
  const density=world?(face?.126:.065):(face?.222:.118)
  return round(clamp(max(card.points.length-1,span*density),world?12:19,world?67:113))
}

// The reference frame is rotation-minimising. Interpolating *unwrapped*
// rolls avoids discontinuities when a lock twists past either +/-pi.
export function cardFrame(card:Card){
  let last=0
  const target=vec(),axis=vec()
  const previous=vec(),rot=new T.Quaternion(),normal=vec().fromArray(card.face)
  return (flow:T.Vector3,width:T.Vector3,u:number,p:T.Vector3)=>{
    const a=u*(card.rolls.length-1),i=min(Math.floor(a),card.rolls.length-2)
    const roll=T.MathUtils.lerp(card.rolls[i],card.rolls[i+1],a-i)
    if(u===0){
      width.crossVectors(flow,normal)
      if(width.lengthSq()<1e-8)width.crossVectors(flow,abs(flow.x)<.85?new T.Vector3(1,0,0):new T.Vector3(0,1,0))
      width.normalize()
    }else width.applyQuaternion(rot.setFromUnitVectors(previous,flow))
    // Ease the transported section towards the head and upper back
    // to compensate for changing the shoulder envelope and root angle.
    axis.set(p.x*.93,max(0,p.y-176),p.z+10)
    if(p.y<145)axis.lerp(target.set(.24*p.x,5,-155),clamp((145-p.y)/137))
    target.crossVectors(flow,axis.normalize())
    const k=target.length()
    if(k>.018){
      target.multiplyScalar(1/k)
      if(width.dot(target)<0)target.negate()
      width.lerp(target,clamp((k-.018)*.31)).normalize()
    }
    width.applyAxisAngle(flow,roll-last)
    previous.copy(flow)
    last=roll
  }
}

// Interpolate in linear colour. Guide colours come into the browser
// packed as sRGB, the same convention as the character recipe.
export function paintCard(card:Card){
  const dye=new T.Color(ebbSilk.hairColor)
  const colors=card.colors.map(rgb=>{
    const c=new T.Color(rgb)
    return c.setRGB(clamp(c.r/dye.r,.29,2),clamp(c.g/dye.g,.29,2),clamp(c.b/dye.b,.29,2))
  })
  const shade=new T.Color()
  return (u:number)=>{
    const a=u*(colors.length-1),i=min(Math.floor(a),colors.length-2)
    return shade.copy(colors[i]).lerp(colors[i+1],a-i)
  }
}

export type Panel={seed:number,start:number,n:number,rows:number,options:{card?:Card},family:string}
export type {Deck} from './hair-guide.ts'
