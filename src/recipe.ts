/** A saveable adult portrait. Dimensions live on the outer character
 * frame. Anatomical shape, expression and cloth are independent. */
export interface Look {
  body:number
  width:number
  height:number
  /** Leg proportion, 0–1. Earlier recipes use the original balance. */
  rise?:number
  /** Signed adjustments to the fitted body, neutral at zero. */
  build?:number
  fullness?:number
  muscle?:number
  shoulders?:number
  slope?:number
  ribcage?:number
  pelvis?:number
  arms?:number
  waist?:number
  deltoid?:number
  upperArm?:number
  forearm?:number
  thigh?:number
  calf?:number
  skin:number
  face:number
  /** Signed soft-tissue controls, independent of weight and expression. */
  cheek?:number
  jaw?:number
  chin?:number
  nose?:number
  nostrils?:number
  lips?:number
  chinWidth?:number
  hair:number
  /** Front section can follow the cut (0) or use another adjustable cut. */
  bangs?:number
  /** Signed hair controls in the range −1 to +1. */
  fringe?:number
  length?:number
  sweep?:number
  wave?:number
  hairColor:number
  eyes:number
  accessory:number
  outfit:number
  cloth:number
  trim:number
}
export const baseLook:Look={
  body:0,width:1,height:1,skin:0xffcfaa,face:0,hair:0,hairColor:0x974128,
  eyes:0x684129,accessory:2,outfit:0,cloth:0xc7492a,trim:0x127b80
}

/** Outfit IDs are stable in old journals. The fitting layer is only for
 * inspecting the rig and cannot be equipped in either wardrobe. */
export const fittingLayer=5
export const soundingVeil={hair:13,hairColor:0x271f29} as const
export const ebbSilk={hair:14,hairColor:0x443636} as const
export const adjustableHair:readonly number[]=[5,6,8,9,10,11,12,soundingVeil.hair,ebbSilk.hair]
// Slot numbers are trusted only after this browser has fitted the guide packet.
const localCuts=new Set<number>()
export function allowLocalCut(slot:number){
  if(Number.isInteger(slot)&&slot>=15&&slot<=22)localCuts.add(slot)
}
export const canSculptHair=(hair:number)=>adjustableHair.includes(hair)||localCuts.has(hair)
export const outdoorCuts:readonly number[]=[0,1,2,3,4,6,7,8,9]
// Two adult construction studies. Identity, wardrobe and the fitting
// surface stay independent. The first two share the rig but no garment.
export const baseA:Look={
  body:0,width:1,height:1,rise:.84,skin:0xe4a174,face:4,hair:5,hairColor:0x54322f,
  eyes:0x686638,accessory:0,outfit:6,cloth:0x1d7978,trim:0xfff0c2,
}
export const baseB:Look={
  body:1,width:1,height:1,rise:.58,skin:0xe7a377,face:5,hair:6,hairColor:0x3b3035,
  eyes:0x714529,accessory:0,outfit:7,cloth:0x263956,trim:0xe49b45,
}
// Compatibility for the offline rig tools.
export const limeExplorer=baseA, photographer=baseB
export const cartographer:Look={
  body:0,width:1,height:1,rise:.76,shoulders:-.14,skin:0xd7986d,face:6,hair:10,hairColor:0x272139,
  eyes:0x9bb265,accessory:0,outfit:8,cloth:0x54447a,trim:0x254459,
}
export const weatherObserver:Look={
  body:0,width:1,height:1,rise:.68,skin:0xffd0a7,face:7,hair:12,hairColor:0xba6839,
  eyes:0x7c3f2b,accessory:0,outfit:9,cloth:0x96c7bc,trim:0xfff4d8,
}
export const bayRunner:Look={
  ...weatherObserver,hair:11,hairColor:0x563340,outfit:4,cloth:0xe8e5c8,trim:0x2a6f7e,
}

// A saved visitor never rewrites a story resident.
export const islanders:readonly Look[]=[
  { // Nao
    body:0,width:1,height:1.02,rise:0.84,face:4,hair:10,bangs:12,outfit:6,accessory:0,
    skin:0xe4a174,hairColor:0x873e29,eyes:0x36656b,cloth:0xbb482e,trim:0x176967,
    build:-0.08,fullness:0.045,muscle:0.19,shoulders:0.025,pelvis:0.02,
    arms:0.08,
    fringe:0.635,length:1,sweep:0.39,wave:0.68
  },
  { // Isao
    body:1,width:0.94,height:0.952,rise:0.32,face:5,hair:9,bangs:0,outfit:7,accessory:0,
    skin:0xd2935f,hairColor:0x352930,eyes:0x4a3122,cloth:0x223e63,trim:0xee9d36,
    build:-0.77,fullness:-0.595,muscle:-0.15,shoulders:-0.635,pelvis:0.19,ribcage:0.26,waist:-0.12,
    arms:-0.565,deltoid:0.345,upperArm:0.44,forearm:0.605,thigh:-0.5,calf:0.27,
    cheek:-0.495,jaw:-0.12,chin:0.035,chinWidth:0.185,nose:0.755,nostrils:0.805,lips:-0.49,
    fringe:0.47,length:0.32,sweep:0.515,wave:0.485
  },
  { // Rin
    body:2,width:0.9,height:0.907,rise:0.73,face:6,hair:8,bangs:11,outfit:8,accessory:0,
    skin:0xb97653,hairColor:0x252134,eyes:0x97552b,cloth:0x35775e,trim:0xf1ac3c,
    build:-1,fullness:-1,muscle:-1,shoulders:-0.225,slope:-0.805,pelvis:-0.555,ribcage:-0.595,waist:-0.255,
    arms:-0.49,deltoid:0.17,upperArm:-0.81,forearm:-0.905,thigh:-0.925,calf:-0.855,
    cheek:-0.235,jaw:0.65,chin:0.33,chinWidth:-0.4,nose:-0.59,nostrils:-0.295,lips:-0.705,
    fringe:0.45,length:0.7,sweep:-0.92,wave:-0.595
  },
  { // Kei
    body:1,width:1.02,height:1.056,rise:0.93,face:7,hair:7,bangs:0,outfit:9,accessory:0,
    skin:0x955942,hairColor:0x553734,eyes:0x382428,cloth:0xc4833e,trim:0x25495d,
    build:0,fullness:0.185,muscle:0.22,shoulders:0.165,slope:-0.7,pelvis:0.41,ribcage:0.105,waist:0.67,
    arms:0.785,deltoid:-0.69,upperArm:0.695,forearm:0.8,thigh:0.28,calf:0.72,
    cheek:0.33,jaw:0.055,chin:0.39,chinWidth:0.51,nose:-0.525,nostrils:-0.85,lips:0.17
  }
]
export const islandNames=['Nao','Isao','Rin','Kei'] as const

// Adult costume studies. These are starting points for the player, not
// named members of the cast. The cut and colour pair on the comparison
// side carry through the same face, height, build and hair.
export const studies:ReadonlyArray<{
  title:string, look:Look, second:number
}>=[
  {title:'Estuary keeper',look:baseA,second:7},
  {title:'Research pilot',look:baseB,second:6},
  {title:'Kite weaver',look:cartographer,second:2},
  {title:'Weather reader',look:weatherObserver,second:4},
  {title:'Bay runner',look:bayRunner,second:9},
  {
    title:'Solo pilot',second:1,
    look:{body:1,width:.95,height:1,skin:0xe6a476,face:3,hair:3,hairColor:0x342636,
      eyes:0x613b2b,accessory:0,outfit:3,cloth:0xf3bc42,trim:0xe6642d},
  },
  {
    title:'Shell tailor',second:4,
    look:{body:0,width:1,height:1,skin:0xffcfaa,face:0,hair:0,hairColor:0x974128,
      eyes:0x70804a,accessory:2,outfit:0,cloth:0xc7492a,trim:0x127b80},
  },
  {
    title:'Reed keeper',second:3,
    look:{body:1,width:1.05,height:1.05,skin:0xbe7858,face:1,hair:1,hairColor:0xbab6b5,
      eyes:0xaa610f,accessory:1,outfit:1,cloth:0x305e94,trim:0xe2a23f},
  },
  {
    title:'Tide scribe',second:4,
    look:{body:2,width:.95,height:1,skin:0x85523f,face:2,hair:2,hairColor:0x22243b,
      eyes:0x468b89,accessory:3,outfit:2,cloth:0xffda77,trim:0x427969},
  },
  {
    title:'Rain courier',second:2,
    look:{body:0,width:1,height:1.05,skin:0xf4c3a4,face:2,hair:4,hairColor:0x75482b,
      eyes:0x325c93,accessory:0,outfit:4,cloth:0xe8e5c8,trim:0x2a6f7e},
  },
  ...islanders.map((look,id)=>({title:islandNames[id],look,second:[7,6,9,8][id]}))
]

// Stature is the only root transform. Width is a saved frame measurement
// used locally by the sculptor, so it never stretches a skull or a prop.
export const heightRange=[.85,1.15] as const
export function bodyScale({height:y}:Pick<Look,'height'|'width'>){
  return {x:y,y,z:y}
}
export const frameBuild=({width}:Pick<Look,'width'>)=>Math.max(-1,Math.min(1,((width??1)-1)*10))
export const bodyShapes=['build','shoulders','slope','ribcage','pelvis','arms','fullness','muscle','waist','deltoid','upperArm','forearm','thigh','calf'] as const
export const faceShapes=['cheek','jaw','chin','chinWidth','nose','nostrils','lips'] as const
export const hairShapes=['fringe','length','sweep','wave'] as const
type ShapeKey=typeof bodyShapes[number]|typeof hairShapes[number]|typeof faceShapes[number]
export type DialKey='height'|'width'|'rise'|ShapeKey
const signed:readonly (keyof Look)[]=[...bodyShapes,...hairShapes,...faceShapes]
const lookKeys:readonly (keyof Look)[]=[...Object.keys(baseA) as (keyof Look)[],...signed,'bangs']
export const sameLook=(a:Look,b:Look)=>lookKeys.every(k=>(a[k]??0)===(b[k]??0))

/** Only outdoor cuts can be saved. The opaque tailoring layer is a
 * preview switch and never replaces the clothing in the journal. */
export function readLook(value:unknown):Look{
  if(!value||typeof value!=='object'||Array.isArray(value))return {...baseA}
  const raw=value as Partial<Look>
  const result:Partial<Look>={}
  for(const key of lookKeys){
    if(!Object.hasOwn(raw,key))continue
    const n=raw[key]
    if(typeof n!=='number'||!Number.isFinite(n))continue
    if(key==='height'){
      if(n>=heightRange[0]&&n<=heightRange[1])result.height=n
    }else if(key==='width'){
      if(n>=.9&&n<=1.1)result.width=n
    }else if(key==='rise'){
      if(n>=0&&n<=1)result.rise=n
    }else if(signed.includes(key)){
      if(n>=-1&&n<=1)result[key]=n
    }else if(key==='hair'&&localCuts.has(n)){
      result.hair=n
    }else if(key==='bangs'){
      if(!n||canSculptHair(n))result.bangs=n
    }else if(key==='outfit'){
      if(outdoorCuts.includes(n))result.outfit=n
    }else{
      const bound=key==='body'?2:key==='face'?7:key==='hair'?ebbSilk.hair:key==='accessory'?3:0xffffff
      if(Number.isInteger(n)&&n>=0&&n<=bound)result[key]=n
    }
  }
  if(!Object.keys(result).length)return {...baseA}
  const look={...baseA,...result}
  // Preserve the original proportions and the exact shape of old records.
  if(result.rise===undefined)delete look.rise
  return look
}
