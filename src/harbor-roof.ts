import type {Vector3} from 'three'
import {Draw,V,col,tint,type Hue} from './shape.ts'
import {mix,random,smooth} from './math.ts'
import {washPane} from './harbor-glass.ts'
import {balconies,upperLevel} from './home-plan.ts'

// Both roof slopes, the plaster infill and the roof fixtures are set out
// from the same section. All distances are in the home's own sill frame.
const {abs,cos,PI,sin}=Math
const oak=0x533f34, ash=0x866044, straw=0xaf865a
const front=V(0,0,1),up=V(0,1,0)
const half=4.47, run=5.36
const pitches=[
  {edge:3.98,rise:2.57,tile:0x4e6166,trim:0x58604b}, // Shell workshop
  {edge:4.12,rise:1.95,tile:0x4a5563,trim:0x495560}, // Low under the lantern
  {edge:4.03,rise:1.88,tile:0x526761,trim:0x52634d}, // Low under the dome
  {edge:5.64,rise:2.47,tile:0x60615b,trim:0x745040}  // High drying room
]
type Shop={wood:Draw,paint:Draw,lamp:Draw}
const offset=(p:Vector3,x=0,y=0,z=0)=>V(p.x+x,p.y+y,p.z+z)

// Square-cut smallwork. Leave the full chamfered beams for the door and
// porch at eye height. A roof has hundreds of these short sawn pieces.
export function joist(batch:Draw,a:Vector3,b:Vector3,width:number,depth:number,hue:Hue,n=up) {
  const t=b.clone().sub(a)
  const length=t.length()
  if(length<1e-6)return
  t.multiplyScalar(1/length)
  const axis=abs(n.dot(t))>.995?(abs(t.y)<.9?up:front):n
  const x=V().crossVectors(axis,t).normalize()
  const y=V().crossVectors(t,x).multiplyScalar(.5*depth)
  x.multiplyScalar(.5*width)
  const face=(p:Vector3)=>[p.clone().sub(x).sub(y),p.clone().add(x).sub(y),
    p.clone().add(x).add(y),p.clone().sub(x).add(y)]
  const start=face(a),end=face(b),dye=col(hue)
  const u=(a.x*4.31+a.y*.31+a.z*.53)%1,v=u+.32*length
  for(let i=0;i<4;i++){
    const j=(i+1)%4,s=.31*i+u,r=s+.64*(i%2?depth:width)
    batch.quad(batch.add(start[i],dye,u,s),batch.add(start[j],dye,u,r),
      batch.add(end[j],dye,v,r),batch.add(end[i],dye,v,s))
  }
  const cut=tint(dye,.82)
  for(const f of [start.reverse(),end]){
    batch.quad(batch.add(f[0],cut,0,0),batch.add(f[1],cut,width,0),
      batch.add(f[2],cut,width,depth),batch.add(f[3],cut,0,depth))
  }
}

// A common mitre at each turn keeps adjoining fascias from lying over
// one another in the same plane. All points lie in a plane normal to n.
function fascia(batch:Draw,path:Vector3[],n:Vector3,width:number,depth:number,hue:Hue){
  const sides=path.slice(1).map((p,i)=>V().crossVectors(n,p.clone().sub(path[i])).normalize())
  const y=n.clone().multiplyScalar(depth*.5)
  let run=0
  const sections=path.map((p,i)=>{
    const a=sides[Math.max(0,i-1)],b=sides[Math.min(i,sides.length-1)]
    const x=a.clone().add(b).multiplyScalar(width*.5/(1+a.dot(b)))
    if(i)run+=p.distanceTo(path[i-1])*.32
    return {run,corners:[p.clone().sub(x).sub(y),p.clone().add(x).sub(y),
      p.clone().add(x).add(y),p.clone().sub(x).add(y)]}
  })
  for(let i=0;i<sides.length;i++){
    const a=sections[i],b=sections[i+1]
    for(let j=0;j<4;j++){
      const k=(j+1)%4,v=j*.31,w=v+.64*(j%2?depth:width)
      batch.quad(batch.add(a.corners[j],hue,a.run,v),batch.add(a.corners[k],hue,a.run,w),
        batch.add(b.corners[k],hue,b.run,w),batch.add(b.corners[j],hue,b.run,v))
    }
  }
  for(const cap of [sections[0].corners.reverse(),sections[sides.length].corners]){
    const end=tint(hue,.82)
    batch.quad(batch.add(cap[0],end,0,0),batch.add(cap[1],end,width,0),
      batch.add(cap[2],end,width,depth),batch.add(cap[3],end,0,depth))
  }
}

export function pavilionPoint(id:number,x:number,z:number){
  const {edge,rise}=pitches[id]
  const t=abs(x)/half
  // The rafter is steepest near the ridge. Sweep only the last couple
  // of tile courses outwards, keeping the space between homes open.
  const turn=smooth(.72,1,t)
  const y=edge+rise*(1-t)*(1-.21*t)+.083*turn+.039*cos(.77*z+id)*
    t+.137*smooth(.71,1,abs(z)/run)*(.78+t*t)
  return V(x,y,z)
}

const hipRun=2.258
// Lift the entire roof assembly, including its wind-driven devices.
// The double-gabled loft was already high enough for a second storey.
export const eaveRaise=[2.128,1.972,2.132,0]
export function roofPoint(id:number,x:number,z:number){
  const t=abs(x)/half,e=abs(z)/run
  const lift=.124*smooth(.71,1,e)*(.73+t*t)
  if(id===0){
    const fall=Math.max(t,(abs(z)-hipRun)/(run-hipRun))
    const y=4.149+2.631*(1-fall)*(1-.249*fall)+.054*t+
      .237*smooth(.666,1,e)*smooth(.484,1,t)
    return V(x,y+eaveRaise[id],z)
  }
  if(id===1){
    // A short leaded cap above the steep, bell-cast sides of the watch.
    const roof=t<.5?6.854-1.418*t:4.197+1.948*Math.max(0,(1-t)*2)**1.42
    return V(x,roof+lift+eaveRaise[id],z)
  }
  if(id===2){
    // A segmental arch, steep enough at the spring to shed the rain.
    const arc=(Math.sqrt(Math.max(.036,1-.938*t*t))-.249)/.751
    return V(x,4.024+2.18*arc+.14*lift+eaveRaise[id],z)
  }
  // Twin drying rooms. A lead valley along their shared post receives
  // the water and carries the old derrick high above the central doors.
  const y=t<.5?7.348+2.41*t:5.627+2.926*Math.max(0,(1-t)*2)**1.108
  return V(x,y+lift,z)
}

// The cliff pavilions keep the simpler pitched section. The houses on
// the quay share the carpenter's details but have different cross sections.
export function slateRoof(h:Shop,id:number){
  return gableRoof(h,id,(x,z)=>pavilionPoint(id,x,z))
}

export function houseRoof(h:Shop,id:number){
  const deck=(x:number,z:number)=>roofPoint(id,x,z)
  if(id===0)hipRoof(h,deck)
  else if(id===2)glassVault(h,deck)
  else gableRoof(h,id,deck,id===3)
  return deck
}

// Broad clay hips on the workshop. Each of the four sets of shingles
// ends on the same swept hip rafter, even where the eaves kick upwards.
function hipRoof(h:Shop,deck:(x:number,z:number)=>Vector3){
  const {wood,paint}=h,seed=random(7913)
  const tile=0x815041,shadow=0x59382e
  for(const s of [-1,1]){
    for(const end of [false,true]){
      const point=(u:number,v:number)=>{
        const z=mix(hipRun,run,v)
        return end?deck(half*(u*2-1)*v,s*z):deck(s*half*v,z*(2*u-1))
      }
      const rows=end?9:12,flip=end?s>0:s<0
      wood.sheet(12,rows,(u,v)=>point(u,Math.max(v,.001)),
        (u,v)=>tint(oak,.458+.129*sin(PI*v)+.21*v+.043*cos(6*u)),(u,v)=>[u*3.53,v*1.64],flip)
      for(let j=0;j<rows;j++){
        const cols=Math.round((end?1+18*(j+1)/rows:11+11*(j+1)/rows))
        const shift=.5*(j%2)
        for(let i=0;i<cols+shift;i++){
          const left=Math.max(0,(i-shift)/cols),right=Math.min(1,(i+1-shift)/cols)
          const hue=col(tile).lerp(col(seed()<.41?0x584241:0xc4815b),.545*seed())
          const tail=.046+.051*seed(),dry=.813+.27*seed()
          const at=(u:number,v:number)=>offset(point(mix(left+.00073,right-.00073,u),
            Math.max(.001,(j+v*(1+tail+.019*u))/rows)),0,.023+.034*v)
          paint.sheet(1,1,at,(u,v)=>tint(hue,dry*(.44+.73*v+.125*u)),undefined,flip)
          paint.sheet(1,1,(u,v)=>offset(at(u,1),0,-.041*v),(_,v)=>tint(hue,.694-.47*v),undefined,flip)
          if(seed()>.71)paint.sheet(1,1,(u,v)=>offset(at(.174+.747*u,.927+.047*v),0,.004),tint(hue,1.68),undefined,flip)
        }
      }
      const axis=end?front:V(1,0,0)
      const edge=Array.from({length:13},(_,i)=>offset(point(i/12,1),0,-.104))
      fascia(wood,edge,axis,.217,.19,oak)
      fascia(wood,edge.map(p=>offset(p,0,.067).addScaledVector(axis,.105*s)),axis,.043,.028,straw)
      for(let j=0;j<12;j++){
        const toe=offset(point((j+.5)/12,1),0,-.175)
        joist(wood,offset(point((j+.5)/12,.684),0,-.119),toe,.118,.139,ash)
      }
    }
    for(const f of [-1,1]){
      const at=(v:number)=>deck(half*s*v,mix(hipRun,run,v)*f)
      for(let j=0;j<9;j++){
        const a=at(j/9),b=at((j+1)/9)
        joist(wood,offset(a,0,-.095),offset(b,0,-.095),.238,.277,oak)
        joist(paint,offset(a,0,.052),offset(b,0,.052),.235,.179,shadow)
        joist(paint,offset(a,0,.145),offset(b,0,.145),.108,.052,0xbe805f)
      }
    }
  }
  ridgeCap(h,0,hipRun,deck,shadow)
}

// An arched conservatory. A lead channel at every joint makes the warm
// reflected band continuous along the crown and falls away to deep green
// in the shadow of the end trusses. One enamel batch, no sorting glass.
function glassVault(h:Shop,deck:(x:number,z:number)=>Vector3){
  const {wood,paint}=h,seed=random(8557)
  const bronze=0x8e734e,teal=0x344d43
  const ribs=10,bays=12
  for(const s of [-1,1]){
    const point=(u:number,v:number)=>deck(half*s*sin(u*1.206)/sin(1.206),run*(v*2-1))
    for(let j=0;j<bays;j++){
      const pane=(u:number,v:number)=>point(u,(j+v)/bays)
      for(let i=0;i<ribs;i++){
        const hue=col(0x426960).lerp(col(0x759fa4),.84*seed())
        const at=(u:number,v:number)=>pane((i+u)/ribs,v)
        paint.sheet(2,3,at,(u,v)=>tint(hue,.458+.358*sin(u*PI)+.552*(1-i/ribs)+.24*sin(v*PI)),undefined,s>0)
        if(i===1||i===6&&j%4!==1){
          paint.sheet(1,1,(u,v)=>offset(at(.18+.24*u+.462*v,v),0,.015),
            (u,v)=>tint(0xbcd5cd,.719+.225*cos(j+.72*v)),undefined,s>0)
        }
        paint.sheet(1,1,(u,v)=>offset(pane((i+.108*u)/ribs,v),0,.015),teal,undefined,s>0)
      }
    }
    for(let j=0;j<=bays;j++){
      const end=j===0||j===bays
      const arch=(u:number)=>point(u,j/bays)
      const n=end?.142:.067
      for(const d of [-1,1])paint.sheet(ribs,1,(u,v)=>
        offset(arch(u),0,.057-.174*v,d*n),(_,v)=>v?teal:bronze,undefined,d===s)
      paint.sheet(ribs,1,(u,v)=>offset(arch(u),0,.06,(2*v-1)*n),(u,v)=>tint(teal,.91+.48*v),undefined,s>0)
      if(end||j%3===0)fascia(wood,Array.from({length:ribs+1},(_,i)=>offset(arch(i/ribs),0,-.153)),
        front,end?.218:.154,end?.266:.159,teal)
    }
    const a=offset(point(1,0),0,-.081),b=offset(point(1,1),0,-.081)
    joist(wood,a,b,.208,.221,teal)
    joist(paint,offset(a,.106*s,.067),offset(b,.106*s,.067),.048,.044,bronze)
  }
  ridgeCap(h,0,run,deck,teal)
}

// The sail room's two west lights sit above its long sash windows. Let
// each eyebrow run back into the slate, never through the opposing ridge.
function loftLights({wood,paint,lamp}:Shop,deck:(x:number,z:number)=>Vector3){
  const face=-4.12,normal=V(-1,0,0),copper=0xbf7236,ink=0x482931
  for(const z of [-2.22,2.22]){
    const foot=deck(face,z).y+.12
    const p=(w:number,y:number,out=0)=>V(face-out,foot+y,z+w)
    const crest=(w:number)=>1.03+.77*Math.exp(-2.25*w*w)+.099*w**6
    const brow=(u:number,v:number)=>{
      const w=2*u-1
      return p(w*1.16,crest(w)+.178*v-.077*sin(PI*v),.294-2.11*v)
    }
    // The cheeks disappear into the slope. Small projections above
    // the sill shed the rain and frame the light when seen obliquely.
    for(const s of [-1,1]){
      wood.sheet(1,1,(u,v)=>p(s*.856,mix(-.194,crest(.738)-.054,v),-1.42*u),
        (u,v)=>tint(0x924f35,.46+.33*v-.15*u),undefined,s<0)
      joist(wood,p(.846*s,-.05,.03),p(.846*s,1.179,.03),.111,.131,ink,normal)
    }
    wood.sheet(8,1,(u,v)=>p(.862*(u*2-1),mix(-.085,crest(.744*(u*2-1))-.049,v)),
      (u,v)=>tint(0xa55334,.81+.14*cos(23*u)-.25*v))
    joist(wood,p(-1.009,0,.059),p(1.009,0,.059),.131,.385,oak,normal)
    joist(paint,p(-.965,.043,.258),p(.965,.043,.258),.045,.021,copper,normal)
    const edge=Array.from({length:13},(_,i)=>offset(brow(i/12,0),0,-.062))
    paint.sheet(12,3,brow,(u,v)=>tint(0x407b76,.71+.34*cos(PI*2*(u-.5))+.29*cos(PI*3*v)))
    fascia(wood,edge,normal,.178,.156,ink)
    for(const side of [0,1])wood.sheet(3,1,(u,v)=>offset(brow(side,u),0,-.118*v),
      (_,v)=>v?ink:ash,undefined,!!side)
    paint.sheet(12,1,(u,v)=>offset(brow(u,0),-.083,-.087+.046*v),(_,v)=>v?0xffc869:copper)
    // A glazed ship's light with a broad turned cedar rim. Use the
    // house's existing lamp layer for light behind the lower panes.
    const ring=(u:number,r:number,out:number)=>p(r*cos(2*PI*u),.764+r*sin(2*PI*u),out)
    wood.sheet(16,2,(u,v)=>ring(u,.679-.184*v,.025+.106*sin(v*PI)+.031*v),
      (_,v)=>v===.5?0xb56139:ink)
    paint.sheet(16,1,(u,v)=>ring(u,.535-.055*v,.116-.04*v),(_,v)=>v?copper:0xfad075)
    paint.sheet(16,1,(u,v)=>ring(u,.489-.48*v,.056),(u,v)=>
      tint(0x61b1c2,.49+.36*v+.223*sin(2*PI*u)))
    // Short strokes of sky split across the two upper panes.
    for(const side of [-1,1])paint.sheet(1,1,(u,v)=>{
      const w=.223*side+.284*(u-.5)
      return p(w,.976+w*.26+.031*v,.067)
    },(u,v)=>tint(0xcce8ee,.67+.31*u-.19*v))
    lamp.sheet(8,1,(u,v)=>ring(.5+.5*u,.472-.46*v,.064),
      (u,v)=>tint(0xffb257,.49+.65*v+.116*sin(PI*u)))
    for(const [x,y] of [[.512,0],[0,.512]])
      joist(wood,p(-x,.764-y,.118),p(x,.764+y,.118),.064,.079,oak,normal)
  }
}

function gableRoof(h:Shop,id:number,deck:(x:number,z:number)=>Vector3,twin=false){
  const {wood,paint}=h
  const {tile}=pitches[id]
  const seed=random(7957+id)
  const courses=12
  // Stagger each course by half a tile. Keep the lapped middle of the
  // drying roof to one face per slate and spend the extra cuts on the
  // curled tails over the lane. The lip shadow is baked into the stone.
  for(const s of [-1,1]){
    const slope=(u:number,v:number)=>deck(half*v*s,run*(2*u-1))
    wood.sheet(14,courses,slope,(u,v)=>tint(oak,.51+.28*v+.056*cos(23*u)),
      (u,v)=>[u*3.53,v*1.64],s<0)
    for(let row=0;row<courses;row++){
      const shift=(row%2)*.5
      // Inner courses must shed into the centre valley from the ridge.
      // Continuing across the peak would clip through the bed below.
      const inner=twin&&row<courses/2,flip=inner?s>0:s<0
      const slates=twin?(inner?12:16):23
      for(let i=0;i<slates+shift;i++){
        const lo=Math.max(0,(i-shift)/slates),hi=Math.min(1,(i-shift+1)/slates)
        const hue=twin?col(0x2e5368).lerp(col(seed()<.39?0x488379:0x7291a7),seed()*.84)
          :col(tile).lerp(col(seed()<.27?0x89967b:0x879aa9),seed()*.31)
        const tail=(row===courses-1?.036:.079)+.057*seed(),lift=seed()*.009
        const at=(u:number,v:number)=>{
          const belly=twin&&!inner?sin(u*PI):0
          const q=(row+v*(1+tail+.019*u+.173*belly))/courses
          if(inner&&q>.5)return offset(slope(mix(lo+.00029,hi-.00029,u),0),0,.042)
          return offset(slope(mix(lo+.00029,hi-.00029,u),inner?.5-q:q),0,.021+(.032+lift+.033*belly)*v)
        }
        const light=.84+.31*seed()
        const cuts=twin&&!inner?2:1
        paint.sheet(cuts,1,at,(u,v)=>tint(hue,light*(.49+.61*v+.08*u+(cuts===2?.24*sin(PI*u):0))),undefined,flip)
        if(inner)continue
        paint.sheet(cuts,1,(u,v)=>offset(at(u,1),0,-(twin?.072:.036)*v),
          (_,v)=>tint(hue,.64-.41*v),undefined,flip)
        if(!twin&&seed()<.27)paint.sheet(1,1,(u,v)=>offset(at(.07+.68*u,.913+.052*v),0,.005),tint(hue,1.36),undefined,flip)
      }
    }
    const eave=(z:number)=>offset(deck(s*half,z),0,-.092)
    // The outside arris of the wall plate must stay under the steep
    // sail-room slope across its full width.
    const beam=(z:number)=>offset(deck(s*3.855,z),0,twin?-.294:-.163)
    // Eave and all short rafters terminate on a wall plate. Leave the
    // square sawn ends visible under the shadow line of the last tile.
    const cuts=Array.from({length:11},(_,i)=>run*(.2*i-1))
    const side=V(1,0,0)
    fascia(wood,cuts.map(eave),side,.18,.145,oak)
    fascia(wood,cuts.map(beam),side,.251,.22,ash)
    for(let i=0;i<10;i++){
      const z=cuts[i]
      for(const x of [z+.24,z+.77]){
        joist(wood,offset(deck(s*3.8,x),0,-.134),offset(eave(x),s*.055,-.053),.092,.135,ash)
      }
    }
  }
  for(const f of [-1,1]){
    const edge=(t:number)=>offset(deck(half*t,f*run),0,-.117)
    const strip=Array.from({length:17},(_,i)=>edge(i/8-1))
    fascia(wood,strip,front,.242,.189,oak)
    fascia(paint,strip.map(p=>offset(p,0,.153,f*.011)),front,.047,.192,tint(tile,.76))
    fascia(wood,strip.map(p=>offset(p,0,-.056,f*.106)),front,.027,.031,straw)
    for(const s of [-1,1])for(const t of [.42,.74,.949]){
      const a=offset(edge(s*t),0,-.193,.15*f)
      joist(wood,offset(a,0,-.106,-1.34*f),a,.173,.199,oak)
    }
  }
  for(const x of twin?[-half/2,half/2]:[0])ridgeCap(h,x,run,deck,twin?0x325461:tile)
  if(twin)joist(wood,offset(deck(0,-run),0,-.161),offset(deck(0,run),0,-.161),.27,.252,oak)
  if(twin)loftLights(h,deck)
  return deck
}

function ridgeCap(h:Shop,x:number,length:number,deck:(x:number,z:number)=>Vector3,tile:number){
  const {wood,paint}=h
  const seed=random(233+x*109)
  const ridge=(t:number)=>offset(deck(x,length*(2*t-1)),0,.049)
  fascia(wood,Array.from({length:23},(_,i)=>offset(ridge(i/22),0,-.103)),V(1,0,0),.181,.224,oak)
  for(let j=0;j<22;j++){
    const a=ridge(j/22),b=ridge((j+1)/22)
    const hue=tint(tile,.66+.27*seed())
    paint.sheet(6,1,(u,v)=>offset(a.clone().lerp(b,v),.159*cos(u*PI),.237*sin(u*PI)-.097),
      (u,v)=>tint(hue,(.53+.97*sin(PI*u))*(.883+.17*v)))
  }
  for(const f of [-1,1]){
    const q=offset(ridge(f>0?1:0),0,-.027,.064*f)
    joist(wood,offset(q,0,-.067,-f*.63),offset(q,0,-.067),.258,.176,oak)
    paint.stroke([offset(q,0,0,-f*.138),offset(q,0,0,f*.038)],.171,tile,9,1)
    paint.stroke([offset(q,0,0,f*.039),offset(q,0,0,f*.064)],.092,straw,8,1)
  }
}

// Projecting timber lattice. Warm lower panes reflect the market, the
// high panes catch blue from the sky. At dusk the paper lamps shine
// through selected panels, leaving the other bays in quiet shadow.
function sash(h:Shop,p:Vector3,n:Vector3,w:number,height:number,count:number,lit:number){
  const axis=V().crossVectors(up,n)
  const at=(x:number,y:number,d=0)=>p.clone().addScaledVector(axis,x).addScaledVector(up,y).addScaledVector(n,d)
  const step=w/count
  for(let i=0;i<count;i++){
    const x=step*i-w/2
    const pane=(u:number,v:number,d=0)=>at(x+step*u,v*height,d)
    washPane(h,lit,pane,i,count,.497+.383*sin(2.3*i),(i+lit)%3!==0)
    if(i)joist(h.wood,at(x,0,.026),at(x,height,.026),i%3?.034:.068,.071,ash,n)
  }
  for(const s of [-1,1])joist(h.wood,at(s*w/2,-.065,.037),at(s*w/2,height+.083,.037),.123,.16,oak,n)
  for(const v of [0,.32,.768,1]){
    const edge=v===0||v===1
    joist(h.wood,at(-w/2+.032,v*height,.041),at(w/2-.032,v*height,.041),edge?.107:.042,edge?.21:.086,edge?oak:ash,n)
  }
}

// Ashen lime over the old kiln flue. Salvaged red bricks are exposed at
// the shoulder where the rain cap was replaced. Both pots are open.
function kiln(h:Shop){
  const at=(x:number,y:number,z:number)=>V(x-2.347,y+eaveRaise[0],z+.785)
  const seed=random(721)
  joist(h.paint,at(0,4.641,0),at(0,6.831,0),1.088,.693,0xbba280,front)
  for(const [y,w,d,hue] of [[6.496,1.153,.766,0x71513e],[6.873,1.21,.823,0x885644],[6.977,1.249,.872,0x69584d]]){
    joist(h.paint,at(0,y-.05,0),at(0,y+.05,0),w,d,hue,front)
  }
  for(const s of [-1,1]){
    for(let i=0;i<7;i++){
      const t=6.527-i*.167
      for(let j=0;j<3;j++){
        if(i>=2&&seed()>.34)continue
        const x=(j-1)*.349
        joist(h.paint,at(x-.169,t,.334*s),at(x+.17,t,.334*s),.148,.048,tint(0xa26045,.61+.41*seed()),front)
      }
    }
    const top=s>0?7.466:7.297
    const base=at(.254*s,7,0)
    const rim=at(.254*s,top,0)
    h.paint.stroke([base,rim],[.174,.156,.148,.171],0x985c3e,12,4,1,false)
    h.paint.ring(rim,up,.161,.034,0x70462e,12,5)
    h.paint.stroke([offset(rim,0,-.121),offset(rim,0,-.013)],.132,0x302625,12,1)
  }
}

// Light for Nao's workbench enters through a continuous low band under
// the hip. Its two halves meet behind the old shell above the door.
function shellLights(h:Shop,z:number,f:number){
  const n=V(0,0,f)
  for(const s of [-1,1]){
    const q=(x:number,y:number,d:number)=>V(x*s,y+2.313,z+f*d)
    const span=f>0?1.691:1.352
    sash(h,q(span,3.568,.165),n,f>0?2.273:2.544,.467,5,0)
    for(const x of [span-1.218,span+1.218]){
      joist(h.wood,q(x,3.507,.091),q(x,4.173,.091),.13,.249,oak,n)
      joist(h.wood,q(x,3.585,.167),q(x,3.964,.713),.086,.118,ash)
    }
    joist(h.wood,q(.071,4.093,.472),q(3.713,4.15,.472),.157,.172,oak,n)
    joist(h.wood,q(2.953,3.516,.056),q(3.718,4.121,.056),.103,.114,ash,n)
  }
}

// Above the watch is a faceted pilot's bay with panes facing three
// directions. Its deep sill and lean-to roof tie into the tower flank.
function pilotBay(h:Shop,z:number){
  const low=6.24,high=7.374,dark=0x334353
  const rim=[[-2.21,.02],[-1.37,1.284],[1.37,1.284],[2.21,.02]]
  const eave=rim.map(([x,d])=>V(x*1.073,high+.108,z+.27+d))
  fascia(h.wood,eave,up,.187,.147,oak)
  fascia(h.paint,eave.map(p=>offset(p,0,.081)),up,.211,.052,straw)
  for(let k=0;k<3;k++){
    const [x,d]=rim[k],[b,e]=rim[k+1]
    const axis=V(b-x,0,e-d).normalize(),n=V(-axis.z,0,axis.x)
    const point=(u:number,y:number,depth=0)=>V(mix(x,b,u),y,z+mix(d,e,u)).addScaledVector(n,depth)
    const center=point(.5,low,.069)
    const w=Math.hypot(b-x,e-d)
    sash(h,center,n,w,high-low,k===1?6:3,1)
    h.wood.sheet(3,2,(u,v)=>point(u,mix(low-.247,low,v),.104*v),
      (u,v)=>tint(dark,.53+.376*v+.11*sin(PI*u)),(u,v)=>[u,.093*v])
    h.wood.sheet(1,1,(u,v)=>V(mix(x,b,u),low-.247,z+mix(d,e,u)*v),oak)
    const cap=(u:number,v:number)=>V(mix(x,b,u)*(1+.073*v),high+.368-.26*v,z-.12+(.39+mix(d,e,u))*v)
    h.paint.sheet(6,3,cap,(u,v)=>tint(dark,.587+.398*v+.142*sin(PI*u*4)))
    for(const v of [.2,.66])joist(h.wood,point(v,low-.211,-.409),point(v,low-.16,.07),.102,.117,ash)
    for(const y of [low-.19,low-.069,low+.71,high-.049]){
      joist(h.wood,point(.025,y,.094),point(.975,y,.094),.095,.137,dark,n)
    }
  }
  for(const [x,d] of rim){
    const q=V(x,low-.245,z+d+.031)
    joist(h.wood,q,V(q.x,high+.133,q.z),.157,.178,dark,front)
    joist(h.wood,offset(q,0,.032,-d),q,.141,.152,ash)
    joist(h.wood,offset(q,0,-.206,-d),offset(q,0,.019,-.091),.108,.108,oak,front)
  }
}

// Ring ribs and radial muntins repeat the botanical dome's glass cut.
// A bowed wall sits behind them, tracing the exact roof spring above.
function winterGarden(h:Shop,z:number,f:number){
  const bronze=0x986c40,teal=0x385345,n=V(0,0,f)
  const x0=3.735,panes=16,low=6.012
  const point=(u:number,v:number,d=0)=>{
    const x=(2*u-1)*x0
    return V(x,mix(low,roofPoint(2,x,z).y-.209,v),z+f*(.079+.319*sin(u*PI)+d))
  }
  for(let i=0;i<panes;i++){
    const pane=(u:number,v:number,d:number)=>point((i+u)/panes,v,d)
    washPane(h,2,pane,i,panes,.57+.274*cos(i*4.5),i%4===1)
    for(const v of [0,.296,.968]){
      joist(h.wood,pane(0,v,.048),pane(1,v,.048),v===.296?.042:.146,.141,teal,n)
    }
    if(i===0||i===panes-1){
      const side=i===0?0:1
      h.paint.sheet(1,2,(u,v)=>pane(side,v,-.084*u),teal)
    }
    for(const side of i===panes-1?[0,1]:[0]){
      const heavy=(i+side)%4===0
      joist(h.wood,pane(side,0,.021),pane(side,1,.021),heavy?.106:.049,.128,teal,n)
    }
  }
  // A basket handle in the shaded gap between the glazing and the vault.
  for(const s of [-1,1]){
    const sweep=(u:number,y:number)=>point(.5+.47*s*u,.204+.655*(1-u*u),y)
    h.paint.sheet(14,1,(u,v)=>offset(sweep(u,.151),0,.061*v),bronze)
    for(let i=1;i<=4;i++){
      const t=.5+.125*i*s
      joist(h.wood,point(t,.047,.067),point(t,.266,.102),.068,.093,teal,n)
    }
  }
}

function loftTrusses(h:Shop,z:number,f:number){
  const n=V(0,0,f)
  for(const s of [-1,1]){
    const x=s*half/2
    const peak=roofPoint(3,x,z).y
    const timber=(x1:number,y1:number,x2:number,y2:number,width:number,d=.12)=>
      joist(h.wood,V(x1*s,y1,z+f*d),V(x2*s,y2,z+f*d),width,.146,oak,n)
    // Set the tie beam behind the post. The two braces are tenoned in
    // from the back so none of their broad faces share a depth plane.
    fascia(h.wood,[V(.081*s,7.07,z+f*.108),V(x,peak-.217,z+f*.108),V(3.821*s,6.064,z+f*.108)],
      n,.176,.146,oak)
    timber(.02,6.254,3.84,6.254,.213,.134)
    timber(half/2,5.816,half/2,peak-.127,.231,.172)
    timber(.491,6.28,1.343,7.587,.106,.067)
    timber(2.492,6.302,3.046,7.107,.106,.067)
    const width=1.541,p=V(s*1.959,6.489,z+f*.264)
    sash(h,p,n,width,.716,4,3)
    joist(h.wood,offset(p,-.95,-.127),offset(p,.95,-.127),.135,.686,ash,n)
    h.paint.sheet(1,1,(u,v)=>offset(p,(u-.5)*1.914,.923-.166*v,f*(.467*v-.26)),0x4c5757)
  }
}

// Timber hoist on the sail floor. Its rope runs clear of the projecting
// rail and returns to the cleat, keeping the street below unobstructed.
function hoist(h:Shop){
  const edge=balconies[3].front+.277,cleat=V(.95,upperLevel+.73,edge-.151)
  joist(h.wood,V(0,6.979,4.457),V(0,6.979,edge+.184),.202,.238,oak)
  joist(h.wood,V(0,6.249,4.541),V(0,6.888,5.626),.115,.138,ash)
  const axis=V(1,0,0)
  const wheel=V(0,6.758,edge)
  h.wood.stroke([offset(wheel,-.056),offset(wheel,.056)],.177,0x77513b,16,1)
  h.paint.ring(wheel,axis,.165,.027,0xb38856,16,5)
  for(const s of [-1,1]){
    joist(h.paint,offset(wheel,.094*s),offset(wheel,.094*s,.332),.078,.041,0x584a3d,axis)
    h.paint.stroke([offset(wheel,.1*s),offset(wheel,.14*s)],.041,straw,7,1)
  }
  h.paint.stroke([offset(wheel,0,0,.154),V(.231,5.671,edge),offset(cleat,0,.172)],.019,straw,5,10)
  h.paint.stroke([offset(wheel,0,0,-.154),V(.402,5.989,edge-.124),offset(cleat,0,.172)],.023,straw,5,10)
  joist(h.wood,offset(cleat,0,.155,-.151),offset(cleat,0,.155,.058),.071,.072,ash)
  for(let i=0;i<4;i++)h.paint.ring(offset(cleat,.018*i,0,.021),front,.183-i*.009,.018,straw,12,4)
}

export function attic(h:Shop,id:number){
  const {wood}=h
  if(id===0)kiln(h)
  if(id===3)hoist(h)
  for(const f of [-1,1]){
    const n=V(0,0,f),z=f===1?4.51:-4.70
    const at=(x:number,y:number,d=0)=>V(x,y,z+f*d)
    joist(wood,at(-3.917,5.898,.072),at(3.917,5.898,.072),.148,.199,oak,n)
    if(id===0)shellLights(h,z,f)
    else if(id===2)winterGarden(h,z,f)
    else if(id===3)loftTrusses(h,z,f)
    else if(f>0)pilotBay(h,z)
    else{
      // The light keeper's rear cross braces flank the stair window.
      sash(h,at(0,6.208,.132),n,2.876,1.06,6,id)
      joist(wood,at(-1.653,6.101,.134),at(1.653,6.101,.134),.144,.471,ash,n)
      joist(wood,at(-1.633,7.349,.058),at(1.633,7.349,.058),.134,.368,oak,n)
      for(const s of [-1,1]){
        const x=s*1.604
        joist(wood,at(x,5.887,.063),at(x,roofPoint(id,x,z).y-.088,.063),.154,.181,oak,n)
        joist(wood,at(x,5.94,.057),at(x+s*1.284,7.305,.057),.127,.144,ash,n)
      }
    }
  }
  for(const s of [-1,1]){
    const normal=V(s,0,0)
    const at=(z:number,y:number,d=0)=>V(s*(3.9+d),y,z)
    joist(wood,at(-4.769,5.863,.053),at(4.592,5.863,.053),.169,.177,oak,normal)
  }
}
