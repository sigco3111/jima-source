import {V,Draw,col,tint} from './shape.ts'
import {bookDeck,teaDeck,onFooting,verandaRail,plankTop} from './heights-ground.ts'
import {Court,lantern,type P} from './settlement-craft.ts'
import {mix,random} from './math.ts'
import {slateRoof,joist} from './harbor-roof.ts'
import {villagePaint} from './village-paint.ts'
import {clerestory,openBays} from './heights-eaves.ts'
import {hillWalk} from './heights-walk.ts'
import {pavilionDistance} from './haven-distance.ts'
import {windowBoxes} from './heights-canopy.ts'
import {teaCounter,readingTable} from './heights-room.ts'
import type {Texture} from 'three'
import type {World,Update} from './world.ts'
import {Boundaries} from './walk.ts'

const {abs,ceil}=Math
const tar=0x553533, ash=0x804536,cedar=0xb86d3b,straw=0xd89e5a
const linen=0xffedc5

// Both pavilions have a single tall room. Open ties leave the high sash,
// the gable vent and the stained glass visible from the worktables.
function rafters(h:Court,tea:boolean){
  const id=tea?3:0
  const sx=tea?.684:.733,sz=tea?.66:.554,sy=tea?.81:.867
  const wood=new Draw(),paint=new Draw()
  slateRoof({wood,paint,lamp:new Draw()},id)
  // The long gable over the tea veranda faces east, along the steps.
  // Use Haven's slate courses, rafters and end details at a lighter gauge.
  for(const [from,to] of [[wood,h.wood],[paint,h.paint]]){
    const first=to.count
    for(let j=0;j<from.count;j++){
      const x=sx*from.pos[3*j],y=sy*from.pos[3*j+1],z=sz*from.pos[3*j+2]
      to.pos.push(tea?z:x,y,tea?-x:z)
      to.colors.push(from.colors[3*j],from.colors[3*j+1],from.colors[3*j+2])
      to.uv.push(from.uv[2*j],from.uv[2*j+1])
    }
    for(const i of from.indices)to.indices.push(first+i)
  }
  const a=tea?2.18:1.95,b=tea?1.85:1.74
  const post=tea?4.88:3.93
  clerestory(h,tea,sx,sy,sz)
  for(const x of [-a,a])for(const z of [-b,b]){
    h.block(x,z,.175)
    h.wood.beam([x,-.13,z],[x,post+.1,z],.209,.197,ash)
    h.paint.beam([x,.007,z],[x,.27,z],.302,.29,0x64656b)
    joist(h.wood,V(x,.312,z),V(x,.356,z),.249,.247,straw)
  }
  openBays(h,a,b,tea)
  for(const side of [-1,1]){
    const x=a*side,z=b*side
    for(const [i,c] of [[2.8,tar],[2.94,cedar]]){
      h.wood.beam([-a-.23,i,z],[a+.23,i,z],.184,.15,c)
      h.wood.beam([x,i-.062,-b-.21],[x,i-.062,b+.21],.18,.145,c)
    }
  }
  for(const x of [-a+.34,a-.34])lantern(h,V(x,2.77,b+.13),.5,.134,tea?0xaf492e:0x35747b)
}

function veranda(h:Court,tea:boolean){
  const {halfX:w,halfZ:d,opening:[left,right]}=tea?teaDeck:bookDeck
  // Stone footings key the deck into the cliff. Stop at each opening so
  // the top tread and threshold remain flush across the whole landing.
  const seed=random(tea?9281:44593)
  const ledge=(p:(u:number,y:number,d:number)=>P,start:number,end:number)=>{
    const n=ceil((end-start)/.692)
    joist(h.wood,p(start,.006,.055),p(end,.006,.055),.144,.035,tar)
    for(let i=0;i<n;i++){
      const a=mix(start,end,i/n)+.004,b=mix(start,end,(i+1)/n)-.004
      // Keep the stone crown under the timber cap through the full
      // variation in stone height, including the return at each corner.
      const y=-.232+seed()*.024,depth=.146+.036*seed()
      const hue=col(0x746d74).lerp(col(0xb79c83),seed())
      h.paint.beam(p(a,y,depth),p(b,y,depth),.321,.424,tint(hue,.814+seed()*.297),[0,1,0],.312)
    }
  }
  for(const s of [-1,1]){
    const end=(u:number,y:number,dz:number)=>V(u,y,s*(d-.01+dz))
    const side=(u:number,y:number,dx:number)=>V(s*(w-.01+dx),y,u)
    if(!tea&&s>0){ledge(end,-w,left);ledge(end,right,w)}
    else ledge(end,-w,w)
    if(tea&&s>0){ledge(side,-d,left);ledge(side,right,d)}
    else ledge(side,-d,d)
  }
  const n=ceil(d*7.9)
  for(let i=0;i<n;i++){
    const z=d*((i+.5)*2/n-1)
    joist(h.wood,V(-w,plankTop-.064,z),V(w,plankTop-.064,z),2*d/n-.006,.128,tint(cedar,.91+h.seed()*.22))
  }
  function rail(x:number,z:number,X:number,Z:number){
    const count=ceil(Math.hypot(x-X,z-Z)/1.67)
    for(let i=0;i<=count;i++){
      const u=i/count,p=x+(X-x)*u,q=z+(Z-z)*u
      if(x===X||abs(p)<w-.117){
        h.wood.beam([p,-.12,q],[p,1.01,q],.131,.127,tar)
        joist(h.paint,V(p,.93,q),V(p,.984,q),.153,.151,straw)
      }
      if(i>0){
        const u=(X-x)/count,v=(Z-z)/count
        for(let k=1;k<4;k++){
          const a=p-u*k/4,b=q-v*k/4
          joist(h.wood,V(a,.202,b),V(a,.84,b),.063,.058,ash)
        }
      }
    }
    for(const y of [.197,verandaRail.y])
      h.wood.beam([x,y,z],[X,y,Z],y>.5?.17:.102,.099,y>.5?cedar:ash)
    // The game adds each visitor's own radius to these rail samples.
    const countBlocks=ceil(Math.hypot(x-X,z-Z)/.425)
    for(let i=0;i<=countBlocks;i++)h.block(x+(X-x)*i/countBlocks,z+(Z-z)*i/countBlocks,.129)
  }
  const x=w-verandaRail.x,z=d-verandaRail.z
  rail(-x,-z,-x,z)
  rail(-x,-z,x,-z)
  if(tea){
    rail(-x,z,x,z)
    rail(x,-z,x,left)
    rail(x,right,x,z)
  }else{
    rail(x,-z,x,z)
    rail(-x,z,left,z)
    rail(right,z,x,z)
  }
  // A single windward wall leaves two sides and the approach open.
  const a=tea?2.18:1.95,b=tea?1.85:1.74
  h.paint.sheet(8,4,(u,v)=>V(a*(u*2-1),v*2.82,-b),(_u,v)=>tint(linen,1-.14*abs(v-.44)))
  h.rail(-a,-b,a,-b,.171)
  for(const y of [.31,1.07,2.52])
    h.wood.beam([-a,y,-b],[a,y,-b],.154,.095,ash)
  for(const x of [-a/2,0,a/2])h.wood.beam([x,0,-b],[x,2.81,-b],.109,.122,ash)
}

export function villageHeights(w:World,bounds:Boundaries,reduce:()=>boolean,crown?:Texture):Update{
  // Keep the short rail samples out of the per-frame moving collection.
  // None of the valley road or its pedestrian passing lanes enters here.
  const spur=new Boundaries()
  const make=(tea:boolean)=>{
    const {x,z}=tea?teaDeck:bookDeck
    const h=new Court(w,spur,tea?'Wind tea veranda':'Cove reading room',x,z,0)
    veranda(h,tea)
    rafters(h,tea)
    windowBoxes(h,tea)
    if(tea)teaCounter(h)
    else readingTable(h)
    const update=h.finish(reduce)
    villagePaint(h.root)
    return {update,root:h.root}
  }
  const tea=make(true),books=make(false)
  const show=pavilionDistance(tea.root,books.root)
  hillWalk(w,spur,crown)
  bounds.reefs.push(...spur.reefs)
  const discs=spur.outside
  const x0=Math.min(...discs.map(p=>p.x-p.r)),x1=Math.max(...discs.map(p=>p.x+p.r))
  const z0=Math.min(...discs.map(p=>p.z-p.r)),z1=Math.max(...discs.map(p=>p.z+p.r))
  bounds.extend((x,z,r)=>{
    if(x+r>=x0&&x-r<=x1&&z+r>=z0&&z-r<=z1){
      for(const p of discs){
        const d=r+p.r
        if(abs(z-p.z)<d&&(x-p.x)**2+(z-p.z)**2<d*d)return false
      }
    }
    return onFooting(x,z,w.ground)
  })
  return (t,dt,eye)=>{
    if(show(eye)){
      tea.update(t,dt,eye)
      books.update(t,dt,eye)
    }
  }
}
