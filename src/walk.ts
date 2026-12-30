import {pierFloor,pierOpen} from './turtle-route.ts'
import {outerSea} from './bluewater.ts'
import {leafWalk} from './leaf-stair-path.ts'
import {springAngle,springFloor,springOpen} from './hall-stairs.ts'
import {galleryFloor,galleryOpen} from './arbor-path.ts'
import {folkAngle,folkClear,folkOpen,passingRoom} from './folk-floor.ts'
import {porchFloor,doors,deckLevel} from './thresholds.ts'
import {ground,inPool,guardian,home,HOME} from './map.ts'
import {clamp,mix,smooth} from './math.ts'
import {leavingPerson} from './passing-words.ts'

type Disc={x:number,z:number,r:number,fixed?:true,hall?:boolean,pedestrian?:boolean,walker?:import("./folk-pass.ts").Walker}
const meets=(d:Disc,x:number,z:number,r:number)=>(x-d.x)**2+(z-d.z)**2<(d.r+r)**2
const {half,deck,end}=HOME
const stairLane=half-.22
// Preserve the step's walkable width and the clearance along its outside.
// The handrail curves over the last post, 11.3 cm past the lowest tread.
const railAxis=(stairLane+half+.2)*.5, railRadius=railAxis-stairLane
const railTip=end-.07+.183
export const stairAt=(z:number)=>HOME.y-2.26*clamp((z-deck)/(end-deck))
export const treadCount=10
export const treadRun=(end-deck)/treadCount
// Physical top faces for shoes. The eye follows a continuous line just
// above the same steps, absorbing those 22 cm rises without snapping.
export function treadAt(v:number){
  const n=clamp(Math.floor((v-deck)/treadRun),0,treadCount-1)
  return stairAt(deck+(n+.5)*treadRun)+.008
}
export function cabinLevel(u:number,v:number){
  return v>=-2.2 && v<=deck && Math.abs(u)<2.7 || v>=deck && v<=end && Math.abs(u)<half
}
export function floor(x:number,z:number) {
  const deckY=pierFloor(x,z)
  if(deckY!==undefined)return deckY
  const step=leafWalk.floor(x,z)
  if(step!==undefined)return step
  const [u,v]=home.local(x,z)
  if(!cabinLevel(u,v)) return porchFloor(x,z)
  if(v<=deck) return HOME.y
  return treadAt(v)
}
export function bodyDistance(x:number,z:number,shoulders=false){
  const [u,v]=guardian.local(x,z)
  // Keep visitors out of the narrow pockets that close between the
  // shoulders as Momo rises. Placement checks use the body alone.
  return (Math.hypot(u/(shoulders?4.52:3.22),(v-.23)/4.77)-1)*3.22
}

export class Boundaries {
  // Each district keeps its own spatial index. Never scan every door or
  // tree on every substep. A rule returns true for an unobstructed disc.
  private districts:((x:number,z:number,r:number)=>boolean)[]=[]
  extend(clear:(x:number,z:number,r:number)=>boolean){this.districts.push(clear)}
  private northBank=false
  get usesFolk(){return this.northBank}
  enableFolk(){
    if(this.northBank)return
    this.northBank=true
    this.extend(folkClear)
  }
  districtClear(x:number,z:number,r:number){
    for(const free of this.districts)if(!free(x,z,r))return false
    return true
  }
  legs:Disc[]=[]
  rocks:Disc[]=[]
  reefs:Disc[]=[]
  outside:Disc[]=[]
  inside:Disc[]=[]
  rock=(x:number,z:number,r:number)=>this.rocks.some(d=>meets(d,x,z,r))
  swimBlock=(x:number,z:number,r:number)=>this.rock(x,z,r)||this.reefs.some(d=>meets(d,x,z,r))
  /** The helm can take thousands of soundings in a single planning step.
   * Refresh once per synchronous batch, leaving the ordinary collision
   * lists untouched. Copy coordinates so a moved or replaced disc cannot
   * silently migrate between cells or leave a phantom obstacle. */
  sailingGrid(){
    const cell=(a:number)=>Math.floor((a+outerSea)/16),pitch=cell(outerSea)+1
    const margin=6 // the pilot checks a 5.68 m swept radius
    let cells:(Disc[]|undefined)[]|undefined
    let fixedRocks:Disc[]|undefined,fixedReefs:Disc[]|undefined
    const survey:Disc[]=[]
    function matches(list:Disc[],start:number){
      for(let i=0;i<list.length;i++){
        const a=list[i],b=survey[start+i]
        if(a.x!==b.x||a.z!==b.z||a.r!==b.r)return false
      }
      return true
    }
    const refresh=()=>{
      const {rocks,reefs}=this
      if(cells&&survey.length===rocks.length+reefs.length&&
        (rocks===fixedRocks||matches(rocks,0))&&(reefs===fixedReefs||matches(reefs,rocks.length)))return false
      const changed=!!cells
      fixedRocks=Object.isFrozen(rocks)&&rocks.every(Object.isFrozen)?rocks:undefined
      fixedReefs=Object.isFrozen(reefs)&&reefs.every(Object.isFrozen)?reefs:undefined
      cells=new Array(pitch*pitch)
      survey.length=0
      for(const list of [rocks,reefs])for(const {x,z,r} of list){
        const disc={x,z,r},reach=Math.abs(r)+margin
        survey.push(disc)
        const left=Math.max(0,cell(x-reach)),right=Math.min(pitch-1,cell(x+reach))
        const near=Math.max(0,cell(z-reach)),far=Math.min(pitch-1,cell(z+reach))
        for(let j=near;j<=far;j++)for(let i=left;i<=right;i++)
          (cells[j*pitch+i]??=[]).push(disc)
      }
      return changed
    }
    const blocked=(x:number,z:number,r:number)=>{
      if(!cells||Math.abs(r)>margin||Math.abs(x)>outerSea||Math.abs(z)>outerSea)return this.swimBlock(x,z,r)
      const bucket=cells[cell(z)*pitch+cell(x)]
      if(bucket)for(let i=0;i<bucket.length;i++)if(meets(bucket[i],x,z,r))return true
      return false
    }
    return {refresh,blocked}
  }
  clear=(x:number,z:number,r:number)=>{
    const [u,v]=home.local(x,z)
    return ground(x,z)>.11 && leafWalk.clear(x,z,r) && (v<-2.72-r||v>end+r||Math.abs(u)>3+r)&&bodyDistance(x,z)>r &&
      this.districtClear(x,z,r)&&!this.rock(x,z,r)&&!this.legs.some(d=>meets(d,x,z,r))&&!this.outside.some(d=>meets(d,x,z,r))
  }
  // Scenery is fixed. Actors, animals and the courier append their own
  // moving discs, which must never invalidate a saved street position.
  block=(x:number,z:number,r:number)=>{this.outside.push({x,z,r,fixed:true})}
  fixedAt(x:number,z:number,r:number){return this.outside.some(d=>d.fixed&&meets(d,x,z,r))}
  furnish=(x:number,z:number,r:number)=>{this.inside.push({x,z,r})}

  open(x:number,z:number,inside:boolean,foot=0,slip?:object,fromX=x,fromZ=z) {
    function blocks(d:Disc,r:number){
      if(!meets(d,x,z,r))return false
      if(!d.pedestrian)return true
      if(slip&&d.walker===slip)return false
      return (x===fromX&&z===fromZ)||!leavingPerson(d,r,fromX,fromZ,x-fromX,z-fromZ)
    }
    if(this.northBank){
      const bank=folkOpen(x,z,foot)
      // Furniture and walls are local to each floor. Live actors publish
      // their discs only on the same level as the player.
      if(bank!==undefined)return bank&&!this.outside.some(d=>
        !d.fixed&&meets(d,x,z,.222)&&blocks(d,passingRoom(x,z)))
    }
    const planks=pierOpen(x,z)
    if(planks!==undefined)return planks
    const path=galleryOpen(x,z,foot)??springOpen(x,z,foot)
    if(path!==undefined)return path&&!this.outside.some(d=>d.hall&&blocks(d,.21))
    if(!leafWalk.open(x,z,foot))return false
    const [u,v]=home.local(x,z)
    const a=Math.abs(u)
    if(cabinLevel(u,v)){
      if(!inside&&(v<end-.18||foot<treadAt(end)-.008)) return false
      if(v< -1.92||a>2.27)return false
      if(v>=deck-.15) return a<stairLane
      if(v>1.89 && v<2.64 && a>.725)return false
      if(v>2.45 && a>1.65 || v>deck-.29 && a>.86)return false
      return !this.inside.some(d=>meets(d,u,v,.205))
    }
    if(inside&&(v<end || a>half-.21))return false
    if(v> -2.9&&v<deck+.19&&a<3.01)return false
    if(v>deck&&(a-railAxis)**2+Math.max(0,v-railTip)**2<railRadius**2)return false
    // A raised bottom step is at eye height. Keep the beach approach clear
    // when moored, and let a departing visitor pass above the lifted edge.
    if(!inside&&a<half&&v>=end&&v<end+.232){
      const lip=treadAt(end)
      if(foot<lip-.008 && v-end<.232*smooth(.915,1.27,lip-ground(x,z)))return false
    }
    return this.districtClear(x,z,.222) && (inPool(x,z)||ground(x,z)>.044) && bodyDistance(x,z,true)>.2 && !this.rock(x,z,.211) && !this.legs.some(d=>meets(d,x,z,.222)) && !this.outside.some(d=>blocks(d,.222))
  }

  // Resolve a leg gently nudging a stationary visitor. Prefer the nearest
  // free spot, with a small bias toward the direction of travel.
  push(x:number,z:number,dx:number,dz:number,foot=0) {
    if(this.open(x,z,false,foot))return [x,z]
    const theta=Math.atan2(dz,dx)
    for(let r=.016;r<4.4;r+=Math.min(.05,r*.5)){
      for(let i=0;i<24;i++){
        const a=theta+.262*(i%2?-1:1)*Math.ceil(i/2)
        const px=x+Math.cos(a)*r,pz=z+Math.sin(a)*r
        if(this.open(px,pz,false,foot))return [px,pz]
      }
    }
    return [x,z]
  }

  // Short sweeps with a local tangent on the inclined walk. Input velocity
  // along a wall survives contact even when the house is rotated.
  move(x:number,z:number,dx:number,dz:number,foot=0,passage=false,slip?:object){
    const n=Math.ceil(Math.hypot(dx,dz)/.054)
    if(n===0)return [x,z]
    dx/=n; dz/=n
    for(let i=0;i<n;i++){
      const [u,v]=home.local(x,z)
      const inside=cabinLevel(u,v)
      // A line across the stair keeps passengers aboard until kneeling
      // finishes. Resolve only the outward component, in the shell frame.
      if(passage&&inside&&v>deck-.36){
        const c=Math.cos(HOME.angle),s=Math.sin(HOME.angle)
        const excess=dx*s+dz*c-Math.max(0,deck-.22-v)
        if(excess>0){dx-=s*excess;dz-=c*excess}
      }
      if(this.open(x+dx,z+dz,inside,foot,slip,x,z)){ x+=dx; z+=dz; continue }
      const angle=inside||Math.abs(u)<1.55&&v>deck&&v<end+.36?HOME.angle:
        (this.northBank?folkAngle(x,z):undefined)??springAngle(x,z,foot)??0
      const c=Math.cos(angle),s=Math.sin(angle)
      const a=dx*c-dz*s,b=dx*s+dz*c
      if(this.open(x+a*c,z-a*s,inside,foot,slip,x,z)){x+=a*c; z-=a*s}
      if(this.open(x+b*s,z+b*c,inside,foot,slip,x,z)){x+=b*s; z+=b*c}
    }
    return [x,z]
  }
}
/** Integrate feet separately from the camera. Entry uses actual clearance
 * over the first tread. A descending visitor falls back down to the beach. */
export class Footing {
  y=0
  vy=0
  onGround=true
  buffer=0
  grace=0
  reset(x:number,z:number,support?:number){
    this.y=support??floor(x,z);this.vy=0;this.onGround=true;this.buffer=0;this.grace=0
  }
  takeoff(dt:number,jump:boolean){
    this.buffer=jump?.14:Math.max(0,this.buffer-dt)
    this.grace=this.onGround?.082:Math.max(0,this.grace-dt)
    if(this.buffer>0&&this.grace>0){
      this.vy=6.03
      this.onGround=false
      this.buffer=this.grace=0
    }
    if(!this.onGround){
      this.y+=this.vy*dt-10.1*dt*dt
      this.vy-=20.2*dt
    }
  }
  settle(x:number,z:number,support?:number){
    // An upper path shares its footprint with a street or another room.
    // Keep the selected support independent of jump height.
    support??=galleryFloor(x,z,this.y)??springFloor(x,z,this.y)
    const target=support??floor(x,z)
    const [u,v]=home.local(x,z)
    let ceiling=Math.abs(u)<2.6&&v<3.3&&v> -2.25?HOME.y+(v>1.88?Math.min(.344,.813-Math.abs(u)*.9):.63):Infinity
    if(support!==undefined)ceiling=support+.35
    else if(x>70)for(const door of doors){
      const [a,b]=door.local(x,z)
      if(Math.abs(a)<3.6&&b>=-4.4&&b<4.87)ceiling=deckLevel+.35
    }
    if(this.y>ceiling){this.y=ceiling;this.vy=Math.min(this.vy,0)}
    if(support===undefined&&this.onGround&&this.y-target>.246)this.onGround=false
    if(this.onGround||this.y<=target){
      const thud=this.vy< -1.5
      this.y=target
      this.vy=0
      this.onGround=true
      return thud
    }
    return false
  }
}
