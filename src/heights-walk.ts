import {CatmullRomCurve3,type Texture} from 'three'
import {Draw,V,at,col,lance,tint} from './shape.ts'
import {TAU,clamp,mix,random,smooth} from './math.ts'
import {line,mount,arc,shift,straw,oak,type P} from './settlement-craft.ts'
import {stairRoutes,teaDeck,bookDeck,verandaRail,plankTop,bellSill,bookSection} from './heights-ground.ts'
import {hillTrees} from './heights-canopy.ts'
import {isHavenCoast} from './map.ts'
import type {World} from './world.ts'
import type {Boundaries} from './walk.ts'

const {sin,cos,PI,ceil,min,max}=Math
const basalt=0x7b8796, ash=0x583736, rope=0xd9aa62
type Survey={w:World,bounds:Boundaries,stone:Draw,wood:Draw,leaf:Draw,seed:()=>number}

function post({wood,bounds}:Survey,p:P,level:number){
  const top=V(p.x,level+.968,p.z)
  const rim=shift(top,0,-.13)
  wood.beam(V(p.x,min(p.y,level)-.24,p.z),top,.128,.133,oak)
  line(wood,[shift(top,0,-.053),shift(top,0,.019)],.108,ash,8)
  line(wood,[shift(rim,0,-.041),shift(rim,0,.044)],.103,rope,8)
  bounds.block(p.x,p.z,.115)
  return rim
}

function rail({wood,bounds}:Survey,rims:P[]){
  for(let i=1;i<rims.length;i++){
    const from=rims[i-1],rim=rims[i],span=from.distanceTo(rim)
    const sag=arc(4,t=>shift(from.clone().lerp(rim,t),0,-.057*span*sin(t*PI)))
    line(wood,sag,.038,straw,6)
    const n=ceil(span/.41)
    for(let k=1;k<n;k++){
      const q=from.clone().lerp(rim,k/n)
      bounds.block(q.x,q.z,.105)
    }
  }
}

// Two short flights, each with level nosings. Only the ends of the
// stones change in plan as the stairs bend towards the next landing.
function readingSteps(survey:Survey,palette:ReturnType<typeof tint>[]){
  const {stone,bounds}=survey
  const {x,y,z,half,back,east,eye,tie,foot,head}=bellSill
  const north=z-half,south=z+half,west=x+back
  const door=bookDeck.z+bookDeck.halfZ
  function block(a:number,b:number,l:number,r:number,h:number,dye:ReturnType<typeof tint>){
    const edge=(s:number,u:number)=>{
      const {left,right}=bookSection(s)
      return V(u<0?left-back:u>1?right+.23:mix(left,right,u),h,s)
    }
    const ring=[edge(a,l),edge(a,r),edge(b,r),edge(b,l)]
    const top=stone.count
    for(const [i,p] of ring.entries()){
      // The last flagstone butts squarely against the veranda planks.
      // Bevel only the exposed edges so there is no trough at the sill.
      const inset=b===door&&i>=2?0:.009
      const along=ring[3-i].clone().sub(p).setLength(inset)
      stone.add(shift(p,i===1||i===2?-inset:inset).add(along),tint(dye,i<2?1.045:.963))
    }
    stone.quad(top,top+1,top+2,top+3)
    for(let i=0;i<4;i++){
      const j=(i+1)%4,p=ring[i],q=ring[j]
      const k=stone.add(shift(p,0,-.014),tint(dye,.78))
      stone.add(shift(q,0,-.014),tint(dye,.78))
      stone.quad(top+j,top+i,k,k+1)
      // Only the front and the two exposed ends carry a riser.
      if(i===2||i===1&&r<=1||i===3&&l>=0)continue
      const base=stone.add(shift(p,0,-.014),tint(dye,.81))
      stone.add(shift(q,0,-.014),tint(dye,.81))
      stone.add(shift(q,0,-.245),tint(basalt,.72))
      stone.add(shift(p,0,-.245),tint(basalt,.72))
      stone.quad(base+1,base,base+3,base+2)
    }
  }
  // Carry the ropes on darker stones. These extend right to the
  // outside of the posts and end flush with the oak bridge threshold.
  const coping=(i:number)=>tint(0x94755e,1+.085*sin(3.73*i))
  let row=0
  function run(a:number,b:number,count:number){
    for(let i=0;i<count;i++){
      const from=mix(a,b,i/count),to=mix(a,b,(i+1)/count)
      const h=bookSection(to).level+.026,dye=palette[row++%palette.length]
      const cuts=i%2?[0,.305,.758,1]:[0,.503,1]
      for(let j=1;j<cuts.length;j++)block(from,to,cuts[j-1],cuts[j],h,tint(dye,j===2?.94:1))
      block(from,to,-1,0,h,coping(row))
      block(from,to,1,2,h,coping(row+1))
    }
  }
  run(foot,south,6)
  run(north,head,9)
  block(head,door,0,1,bookDeck.y+plankTop,palette[0])
  block(head,door,-1,0,bookDeck.y+plankTop,coping(1))
  block(head,door,1,2,bookDeck.y+plankTop,coping(2))
  // A course of contrasting stone frames the broad turning square.
  const cols=[0,.092,.37,.63,.908,1],rows=[0,.104,.362,.638,.896,1]
  for(let i=1;i<rows.length;i++)for(let j=1;j<cols.length;j++){
    const rim=i===1||i===5||j===1||j===5
    const dye=rim?tint(0x95735b,1+.07*sin(3*i+j)):palette[(4*i+j)%palette.length]
    block(mix(south,north,rows[i-1]),mix(south,north,rows[i]),cols[j-1],cols[j],y+.026,dye)
  }
  for(let i=0;i<4;i++)block(mix(south,north,i/4),mix(south,north,(i+1)/4),1,2,y+.026,coping(i))
  // A small glazed wind rose picks up the brass and turquoise of the
  // bridge. It sits entirely within the centre flagstone.
  const inset=(angle:number,r:number)=>V((west+east)/2+r*sin(angle),y+.03,z+r*cos(angle))
  for(let i=0;i<8;i++){
    const a=i*TAU/8,r=i%2?.144:.218
    const k=stone.add(inset(a,.028),0xffda8c)
    stone.add(inset(a-.37,.089),0x215659)
    stone.add(inset(a,r),i%2?0xb46442:0x25655d)
    stone.add(inset(a+.37,.089),i%2?0xedb570:0x53a795)
    stone.quad(k,k+1,k+2,k+3)
  }
  const stake=(s:number,left=false)=>{
    const p=bookSection(s)
    return post(survey,V(left?p.left:p.right,p.level,s),p.level)
  }
  const hitch=(side:number)=>{
    bounds.block(x,z+side*half,.105)
    return V(x,y+tie,z+side*(half+eye))
  }
  const veranda=(side:number)=>V(bookDeck.x+bookDeck.opening[side],bookDeck.y+verandaRail.y,door-verandaRail.z)
  rail(survey,[stake(foot,true),stake(-38.37,true),hitch(1)])
  rail(survey,[hitch(-1),stake(-42.25,true),stake(-43.24,true),veranda(0)])
  rail(survey,[stake(foot),stake(-38.37),stake(south),stake(z),stake(north),stake(-42.25),stake(-43.24),veranda(1)])
}

function flight(survey:Survey,route:number){
  const {w,stone,seed}=survey
  const path=new CatmullRomCurve3(stairRoutes[route].map(([x,z])=>V(x,0,z)))
  const length=path.getLength()
  // The new flights meet at the old inlay. Stop the rails short of it
  // and splay the approaches to leave a landing clear for turning.
  const first=1.08,last=length-.08
  function onPath(s:number,offset:number){
    const p=path.getPointAt(s/length)
    const a=path.getPointAt(clamp((s-.735)/length))
    const tangent=path.getPointAt(clamp((s+.735)/length)).sub(a).normalize()
    p.x-=tangent.z*offset
    p.z+=tangent.x*offset
    p.y=w.ground(p.x,p.z)
    return p
  }
  // Fit each coping to the actual bank. Keep the crown of each step
  // within a few cm of the continuous walking surface even on the bends.
  const steps=ceil((last-first)/.337)
  const course=arc(steps,u=>onPath(mix(first,last,u),0))
  const width=1.76
  // A normal to the last bend leaves one corner of the tread under
  // the floor and exposes soil at the other. End on the sill itself.
  const tea=route===1,deck=tea?teaDeck:bookDeck
  // Keep the colour sequence of the neighbouring cape independent of
  // how the reading steps are divided up around the bridge.
  const palette=Array.from({length:steps},()=>tint(0xc8ab85,.86+.31*seed()))
  if(!tea&&isHavenCoast())return readingSteps(survey,palette)
  const sill=(u:number,inset=0)=>{
    const along=mix(deck.opening[0],deck.opening[1],tea?1-u:u)
    return tea?V(deck.x+deck.halfX-inset,deck.y,deck.z+along)
      :V(deck.x+along,deck.y,deck.z+deck.halfZ-inset)
  }
  const grid=course.map((_,i)=>{
    const s=mix(first,last,i/steps)
    // A level threshold covers the sharply rising lip of the bank.
    if(i>=steps-1)return arc(6,u=>sill(u,i===steps?0:-.245))
    return arc(6,u=>onPath(s,width*(u-.5)))
  })
  for(let i=0;i<steps;i++){
    const dye=palette[i]
    // Leave a finger of clearance over the terrain facets just below
    // each landing. The bank flattens faster than the sloping tread.
    const lift=min(.091,max(i>=steps-2?.041:.027,.422*(course[i+1].y-course[i].y)))
    const rise=i===steps-1?plankTop:i===steps-2?.025:.015
    for(let j=0;j<6;j++){
      const start=grid[i],end=grid[i+1]
      const top=[shift(start[j],0,lift),shift(start[j+1],0,lift),shift(end[j+1],0,rise),shift(end[j],0,rise)]
      const [a,b,c,d]=top
      let k=stone.add(a,tint(dye,.93))
      stone.add(b,dye); stone.add(c,dye); stone.add(d,dye)
      stone.quad(k,k+1,k+2,k+3)
      for(const edge of [0,1,3]){
        if(edge===1&&j!==5||edge===3&&j!==0)continue
        const p=top[edge],q=top[(edge+1)%4]
        k=stone.add(q,tint(dye,.86))
        stone.add(p,tint(dye,.93))
        stone.add(shift(p,0,-.23),basalt); stone.add(shift(q,0,-.23),basalt)
        stone.quad(k,k+1,k+2,k+3)
      }
    }
  }
  // Each rope meets the collars of two adjacent posts. A swept line of
  // small collision discs protects the open side even between the posts.
  for(const side of [-1,1]){
    const a=first+.14,b=last-.135,posts=ceil((b-a)/1.45)
    // The outer rail turns sharply at the reading room. A short final
    // span keeps the rope and its collision discs outside the stair.
    const end=!tea&&side<0?posts+1:posts
    const rims:P[]=[]
    for(let i=0;i<=end;i++){
      let rim:P
      if(i===end){
        // Tie the last span to the veranda's own post and collider.
        rim=shift(sill(side<0?0:1,tea?verandaRail.x:verandaRail.z),0,verandaRail.y)
      }else{
        const s=i===posts?last-.36:mix(a,b,i/posts)
        const p=onPath(s,side*(.894+.12*smooth(a+1.12,a,s)))
        // The backfill rises sharply outside some turns. Set the top to
        // the level just inside the curb and embed the post in the slope.
        const level=onPath(s,.65*side).y
        rim=post(survey,p,level)
      }
      rims.push(rim)
    }
    rail(survey,rims)
  }
}

// At sea level, detached slabs resting against the cape break the waterline.
// Their long axes follow the turn of the headland. The lowest ring is under
// water, the last one folds into a cap. All share the existing stone batch.
function scree(stone:Draw,leaf:Draw){
  const rnd=random(19761)
  const courses=[1,.98,.83,.79,.68,.47,0]
  for(const [x,z,top,rx,rz] of [
    [10.33,-26.7,2.16,.84,1.61],[10.11,-28.5,4.2,1.07,1.47],
    [9.92,-30.4,2.79,.87,1.65],[10.74,-31.65,5.64,1.35,1.89],
    [10.09,-32.1,1.25,1.28,1.53],[11.56,-33.24,3.07,1.26,1.44],
    [11.15,-34.05,.91,.92,1.08],[12.74,-33.67,4.95,1.36,1.64],
    [13.62,-34.46,3.48,1.45,1.57],[13.81,-35.49,1.46,1.11,1.62],
    [12.91,-35.64,.47,.76,.62],[14.36,-36.63,.76,.91,1.18],
    [15.21,-43.06,1.73,1.03,1.84],[15.16,-45.48,2.82,.99,2.15],
    [15.13,-47.58,1.12,.77,1.15],[15.31,-49.27,3.2,1.12,1.57],
    [15.99,-50.58,1.04,1.29,1.18],[17.3,-51.28,2.61,1.74,1.05],
    [18.48,-51.68,.82,1.56,1.01],[20.09,-51.5,1.3,1.12,.97],
    [14.96,-36.24,2.69,1.01,1.37]
  ]){
    const phase=TAU*rnd(),hue=col(0x506987).lerp(col(0xab997d),rnd()*.53)
    const lean=.34+.27*rnd(),pitch=.43*sin(phase)
    const level=[-.89,.01,.29*top,.69*top,.86*top,.94*top,top]
    const point=(u:number,v:number)=>{
      const i=Math.round(v*6),a=TAU*u+.15*v+phase
      const k=courses[i]*(1+.108*cos(3*a+phase)+.082*sin(5*a+v*4))
      return V(x+rx*(k*sin(a)+lean*v),level[i]+k*min(.35,.22*top)*cos(a+phase),z+rz*(k*cos(a)+pitch*v))
    }
    const moss=top>1&&(rnd()>.28||z> -37)
    stone.sheet(9,6,point,(u,v,p)=>{
      const c=col(0x344758).lerp(hue,smooth(-.14,.64,p.y))
      if(moss)c.lerp(col(0x9fb955),smooth(.67,.93,v+.093*sin(TAU*3*u+phase)))
      return c.multiplyScalar(.73+.14*sin(TAU*4*u+phase)+.18*v+.16*cos(19*v+phase))
    })
    if(!moss)continue
    const foot=point(.5,1)
    for(let j=0;j<5;j++){
      const a=j*2.4+phase,l=.32+rnd()*.38
      lance(leaf,shift(foot,0,-.073),shift(foot,sin(a)*l,.06+rnd()*.16,cos(a)*l),.096,
        V(0,.148,0),V(0,1,0),0x35664c,j%3?0x89ab45:0xc4ce62,2)
    }
  }
}

// Sailing uses a turning circle. Chart the two exposed edges from the
// rendered rock itself, including the low toes that stand clear of land.
// One metre bins need 6.4 cm of overlap for a two metre inward setback.
function chartCape(bounds:Boundaries,stone:Draw,first:number){
  const west=new Map<number,number>(),north=new Map<number,number>()
  for(let i=first;i<stone.pos.length;i+=3){
    const x=stone.pos[i],y=stone.pos[i+1],z=stone.pos[i+2]
    if(y<-.65||y>3.5||z> -25)continue
    const row=Math.round(z),post=Math.round(x)
    if(x<17)west.set(row,min(x,west.get(row)??Infinity))
    if(z< -49&&x>=16)north.set(post,min(z,north.get(post)??Infinity))
  }
  for(const [z,x] of west)bounds.reefs.push({x:x+2,z,r:2.065})
  for(const [x,z] of north)bounds.reefs.push({x,z:z+2,r:2.065})
}

// The inland columns rise behind the veranda. Seaward, the cape breaks
// along tilted bedding planes and broadens towards the surf.
function bluff({stone,leaf,seed,bounds}:Survey){
  const first=stone.pos.length
  const foliage=leaf.pos.length
  // The old projecting stacks had open water below the tea house. Where
  // the lane now rounds the hill, cut back the lower strata, retaining
  // the irregular edges and the overhanging crown of the old cliff.
  const bank=isHavenCoast()
  const face=(x:number,z:number)=>bank&&x<14.66&&z> -35
    ?x+.463*(14.66-x)*clamp((z+35)/3.3):x
  const detail=random(18791)
  const beds=[0,.083,.128,.219,.273,.327,.454,.492,.551,.674,.71,.762,.865,.916,.959,1]
  const shelf=[1.51,1.44,1.36,1.32,1.39,1.15,1.08,1.19,.93,.96,1.076,.87,.84,.92,.77,.58]
  const outcrop=(x:number,z:number,foot:number,height:number,r:number,dx:number,dz:number)=>{
    const seedAngle=TAU*seed(),scale=.76+seed()*.52
    const marine=x<13&&z< -25||x<20.5&&z< -42
    const center=(v:number)=>{
      const c=V(x+v*dx,foot+(height-foot)*v,z+v*dz)
      if(marine){
        const brace=x<13?.45*(1-v):x<17?.42+.43*sin(PI*v):.18*(1-v)
        c.x+=.128*sin(v*11+seedAngle)-brace
        c.z+=.238*sin(v*5.5+seedAngle)-.27*(1-v)
      }
      return c
    }
    const stoneHue=col(0x616579).lerp(col(0xab9486),seed())
    if(marine)stoneHue.lerp(col(0x475e7d),.73)
    const fluted=(u:number,v:number)=>{
      const a=u*TAU,p=center(v)
      if(marine){
        // The roots above the corner descend into the last two broad shelves.
        const i=max(1,beds.findIndex(h=>h>=v))
        const width=mix(shelf[i-1],shelf[i],(v-beds[i-1])/(beds[i]-beds[i-1]))
        const split=.123*cos(3*a+seedAngle+2*v)+.081*sin(5*a+3.6*v+2*seedAngle)
        const rr=r*(width+split+.067*sin(18*v+2*a+seedAngle))
        p.x+=sin(a)*rr
        p.z+=cos(a)*rr
        p.y+=r*(.224*cos(a+seedAngle)+.114*sin(3*a+v*4)-.23)
          +sin(v*PI)*(.27*sin(7*v+seedAngle)+.5*cos(a+2*seedAngle))
        return p
      }
      const rough=.126*cos(a*4+seedAngle+v)+.124*sin(a*6+2*seedAngle-v*3.3)
      const rr=r*(1+rough-.16*v-.24*v**12+.072*cos(v*19+seedAngle+a))
      p.x+=sin(a)*rr
      p.z+=cos(a)*rr
      p.y+=r*(.24*cos(a+seedAngle)+.11*sin(3*a+v*4)-.21)
      return p
    }
    // Keep the upper four rock courses close together for the vines,
    // then double the spacing where the rock dives into the hillside.
    const course=(t:number)=>marine?beds[Math.round((beds.length-1)*t)]:Math.min(1.4*t,.3+.7*t)
    stone.sheet(12,marine?beds.length-1:7,(u,t)=>fluted(u,course(t)),(u,t,p)=>{
      const v=course(t)
      if(marine){
        const bed=sin(17*v+seedAngle+1.13*cos(TAU*u))
        const mineral=stoneHue.clone().lerp(col(0xb6a288),.17+.138*bed)
        const c=col(0x314653).lerp(mineral,smooth(-.1,.87,p.y))
        return c.multiplyScalar(.78+.16*v+.18*bed+.106*sin(TAU*u*4+v*5+seedAngle))
      }
      return tint(stoneHue,scale*(.71+.39*v+.119*sin(TAU*u*7+v*4)+.063*sin(v*19+seedAngle)))
    })
    stone.sheet(12,1,(u,v)=>v?center(1):fluted(u,1),tint(stoneHue,1.05))
    const cap=center(.978)
    const moss=shift(center(1),0,.061*r)
    leaf.sheet(12,3,(u,v)=>{
      const a=TAU*u,s=sin(a*3+seedAngle)
      if(v===1)return moss
      const rim=fluted(u,1),dir=V(sin(a),0,cos(a))
      if(!v)return rim.addScaledVector(dir,-.045*r).add(V(0,-(.184+s*.127)*r,0))
      if(v<.6)return rim.addScaledVector(dir,(.103+s*.052)*r).add(V(0,.044*r,0))
      return rim.lerp(moss,.267).add(V(0,(.136+s*.054)*r,0))
    },(u,v)=>col(0x2e6851).lerp(col(0xb4bc3e),v).multiplyScalar(.915+.208*sin(5*TAU*u)))
    // A runner follows one of the actual flutes down the face. Sample
    // the same rings as the stone so the stem stays tucked into a seam.
    if(height>5.25){
      const a=Math.round(12*(z> -26?0:x<16||marine?-.25:.25)+2*(detail()-.5))/12
      const length=min(4,ceil(1.12+detail()*(height-foot)*.38))
      const sprig=[cap]
      for(let i=0;i<=length;i++){
        const drift=i?.044*sin(i*1.95+seedAngle):0
        const ray=V(sin(TAU*(a+drift)),0,cos(TAU*(a+drift)))
        const p=fluted(a+drift,1-i*.1).addScaledVector(ray,.037)
        sprig.push(p)
        const n=i<1?4:2
        for(let j=0;j<n;j++){
          const t=TAU*(a+drift)+1.277*sin(j*2.4+i+seedAngle)
          const tip=shift(p,.42*sin(t),j===0&&i===0?(height>12?.109:.51):-.24-.441*detail(),.42*cos(t))
          lance(leaf,p,tip,.096+.068*detail(),V(.062*ray.x,.093,.062*ray.z),ray,0x266944,j%2?0x8bc43d:0xcbd139,2)
        }
      }
      line(leaf,sprig,.028,0x567541,4)
    }
    const left=face(x-r*.958,z)
    const right=face(x+r*.958,z)
    bounds.block((left+right)/2,z,(right-left)/2)
    // The cap is beneath the veranda, behind its own rail. Only the
    // exposed portion of the leaning face can block a walker.
    if(Math.hypot(dx,dz)>r*.74)bounds.block(x+.52*dx,z+.52*dz,r*.741)
  }
  for(let i=0;i<8;i++){
    const x=12.91+i*1.21,r=.912+seed()*.23
    const high=12.49-.194*(x-16.6)**2+.53*seed()
    outcrop(x,-24.45-.28*seed(),1.23,high,r,-.311,-.93)
    outcrop(x-.12,-23.863-.28*seed(),2.5,4.82+seed()*3,r*.79,.2,-.46)
  }
  for(const [x,z,low,h,r,dx,dz] of [
    [12.13,-26.04,-1,12.02,1.28,.67,-.424],[12.02,-28.01,-1,12.96,1.48,.792,.376],
    [11.92,-30.14,-1,11.95,1.31,.65,.391],[12.62,-32.28,-1,11.89,1.37,.622,.273],
    [21.24,-24.81,2.57,11.21,1.174,-.69,-.916],[21.96,-25.56,2.73,10.67,1.05,-.41,-.25],
    [22.61,-25.19,2.56,8.06,.858,-.426,-.52],[23.76,-26.33,2.66,8.34,1.08,-.75,-.228],
    [24.61,-27.85,2.66,10.22,.998,-.63,.44],[24.91,-29.26,2.31,10.12,.926,-.423,.224],
    [24.82,-30.58,2.12,9.36,.942,-.438,.162],[24.73,-31.95,2.67,7.88,.929,-.492,.32],
    [24.94,-32.99,2.72,5.94,.656,-.216,.41],[23.26,-32.95,2.76,8.15,.681,.051,.427],
    [23.87,-44.34,2.36,6.84,.826,-.29,-.188],[23.83,-45.61,2.18,7.44,.886,-.45,-.12],
    [24.14,-47.04,2.08,7.67,.9,-.502,-.33],[24.19,-48.66,2.02,7.61,.991,-.516,.28],
    [23.54,-50.06,.2,6.56,.913,-.238,.532],[21.89,-50.31,.6,7.052,1.08,-.142,.622],
    [19.99,-50.39,-.24,7.14,1.22,-.18,.651],[18.1,-50.36,-.511,7.041,1.11,-.069,.628],
    [16.69,-49.28,-1.23,6.23,1.06,.298,.319],[16.51,-47.39,-1.16,7.01,1.28,.37,-.127],
    [16.46,-45.38,-1.04,7.061,1.16,.493,.092],[16.62,-43.32,-1.02,5.96,1.13,.399,-.615]
  ])outcrop(x,z,low,h,r,dx,dz)
  scree(stone,leaf)
  if(bank)for(const d of [stone,leaf])for(let i=d===stone?first:foliage;i<d.pos.length;i+=3){
    const x=d.pos[i],y=d.pos[i+1],z=d.pos[i+2]
    d.pos[i]=mix(face(x,z),x,clamp((y-6.45)/4.8))
  }
  chartCape(bounds,stone,first)
}

export function hillWalk(w:World,bounds:Boundaries,crown?:Texture){
  const root=at(w.root),stone=new Draw(),wood=new Draw(),leaf=new Draw(),seed=random(891717)
  root.name='Steps above the cove'
  const survey={w,bounds,stone,wood,leaf,seed}
  flight(survey,1)
  flight(survey,2)
  bluff(survey)
  hillTrees(root,wood,leaf,bounds,crown)
  mount(root,stone,'stone','Basalt and worn treads')
  mount(root,wood,'wood','Rope and weathered cedar')
  mount(root,leaf,'leaves','Spur canopy')
}
