import {V,col,tint} from './shape.ts'
import {hallPlan} from './hall-stairs.ts'
import {mix,smooth} from './math.ts'
import {arc,face,line,shift,type Court} from './settlement-craft.ts'

const {PI,sin,cos,abs}=Math
const ink=0x3b2831,cedar=0x80432a,washed=0xb77344,clay=0x91482c
const slate=[0x406171,0x55757c,0x648c92,0x305264,0x3a5765,0x486973,0x59747e]
const sea=0x28505c,flax=0xd79b59,verdigris=0x427674
const span=3.31
const {front,back,west,east}=hallPlan
const roofFront=front+.399,roofBack=back-.403

// The market side is sheltered by a long continuous drip edge. Roof
// courses bow slightly between the gables, then kick up over each pier.
function crown(t:number,v:number){
  return 8.012-3.39*t+1.471*t*t+.391*t**9+.197*(2*v-1)**4
}
function plaster(u:number,v:number){
  // Age gathers underneath the bargeboards. Keep a clear warm shape
  // either side of the vent to separate it from the roof's dark edge.
  const k=v+.029*sin(12*u)-.016*sin(31*u)
  const bleed=.088*cos(23*u+v*3)+.041*sin(52*u-3*v)
  const tone=col(0xffeabe).lerp(col(0xb47951),.24+bleed+.4*(1-sin(u*PI)))
  return tone.lerp(col(0x795451),.82*smooth(.62,.83,k)).multiplyScalar(.77+.271*sin(v*PI))
}

// The vent is an apricot flower in fired clay. The recess between
// petals lets the warm paper inside show without lighting the timber.
function rose(h:Court,y:number,z:number,s:number){
  const {paint,flame}=h
  const center=V(0,y,z)
  const at=(a:number,r:number,d:number)=>shift(center,r*sin(a),r*cos(a),d*s)
  line(paint,[center,at(0,0,.126)],.529,ink,24)
  paint.sheet(36,4,(u,v)=>at(2*PI*u,.527-v*.121,.111+.058*sin(v*PI)),
    (_,v)=>[cedar,0xcb8453,0x995531,0xf0bd79,sea][v*4])
  paint.ring(shift(center,0,0,.13*s),face,.385,.026,verdigris,23,5)
  for(let j=0;j<5;j++){
    const a=PI*2*j/5+.116
    flame.sheet(4,5,(u,v)=>{
      const w=(u-.5)*(.697+.192*v)*sin(v*PI)**.46
      const r=.045+.31*v-.039*sin(PI*u)**4*v**4
      return at(a+w,r,.145+.027*sin(PI*u)*sin(PI*v))
    },(u,v)=>col(0xd9672b).lerp(col(0xffeda1),.181+.558*v+.21*sin(u*PI)))
    paint.sheet(2,3,(u,v)=>at(a+PI/5+(u-.5)*.287*sin(v*PI)**.72,.106+.222*v,.153),
      (u,v)=>tint(0x6e9e92,.613+.55*(1-u)+.24*v))
  }
  paint.egg(at(0,0,.151),[.083,.083,.049],0xd69a46,9,5)
}

// Two open passages to the galleries. Silk is held back beside the
// jambs so visitors can cross the whole upper room from pier to pier.
function passage(h:Court,z:number,s:number){
  const {paint,fine,wood}=h
  const at=(x:number,y:number,d:number)=>V(x,y,z+s*d)
  for(const a of [-1,1]){
    const silk=(u:number,v:number)=>{
      const gather=.103*sin(v*PI)**1.59
      return at(a*(.609-u*(.182-gather-.022*(1-v))),
        3.991+1.845*v+.068*u*(1-v),.145+.023*cos(11*u+1.023*v)+.079*gather)
    }
    paint.sheet(8,8,silk,(u,v)=>col(0xffcc87).lerp(col(0xc1683a),.48*v)
      .multiplyScalar((.934+.363*cos(11*u+1.023*v))*(1-.44*v**3)))
    // The cord crosses the folds on their outside. Sending its spine
    // down into each pleat makes the inner edge turn back through itself.
    const tie=silk(0,.509)
    line(fine,arc(5,u=>V(tie.x-.114*a*u,tie.y+.031*u,z+s*(.169+.021*sin(u*PI)))),.017,sea)
    line(fine,arc(8,v=>silk(.995,v)),.011,0xe58e43)
  }
  wood.beam(at(-.556,5.884,.109),at(.556,5.884,.109),.161,.152,cedar)
}

function lattice(h:Court,z:number,s:number,i:number){
  const {paint,wood,fine,flame}=h
  const x=i*1.014,end=abs(i)===2
  const y0=end?4.241:4.013,y1=5.606,width=end?.751:.863
  const at=(dx:number,y:number,d=0)=>V(x+dx,y,z+s*d)
  const tone=col(end?0x537e86:0x41768a)
  for(let j=0;j<3;j++){
    // Align the reflection across the neighbouring lights rather than
    // sampling an unrelated pattern on every little square.
    const paneX=(u:number)=>width*((j+u)/3-.5)
    const wash=.717+.179*sin(4.23*i+j*2)
    paint.sheet(3,7,(u,v)=>at(paneX(u),mix(y0,y1,v),-.081),
      (u,v)=>tone.clone().lerp(col(0xe7a35e),wash*(1-v)**2.63)
        .multiplyScalar((.34+.82*sin(PI*v)**.71)*(.581+.492*sin(PI*u))))
    for(const [y,hue] of [[.439,0x83b9a6],[.621,0xcadbba]]){
      paint.sheet(1,2,(u,v)=>{
        const slope=.144*paneX(u)+.069*sin(x*.88)
        return at(paneX(u),mix(y0,y1,y+slope+v*(y>.5?.053:.156)),-.069)
      },(u,v)=>tint(hue,(.924+.199*u-.104*v)*wash))
    }
    // Several screens are still drawn on the market side. Keep some
    // of the panes unlit so the room has a single centre of warmth.
    if(!end||i===-2&&j!==2)flame.sheet(2,3,(u,v)=>at(paneX(.061+.878*u),
      y0+.034+.295*v,-.052),(u,v)=>tint(0xffaa51,(end?.319:.865)*(.46+.37*v+.169*sin(u*PI))))
    if(j<2)line(fine,[at(paneX(1),y0,-.022),at(paneX(1),y1,-.022)],.023,ink,4)
  }
  for(const k of [-1,1]){
    const a=k*width*.5
    wood.beam(at(a,y0-.067),at(a,y1+.045),.074,.205,k===1?ink:cedar)
  }
  for(const y of [y0+.342,y1-.387])line(paint,[at(-width*.5,y),at(width*.5,y)],.031,ink,4)
  wood.beam(at(-width*.5-.071,y0,.031),at(width*.5+.071,y0,.031),.245,.114,washed)
  wood.beam(at(-width*.5-.048,y1,.029),at(width*.5+.048,y1,.029),.177,.12,ink)
}

// A shallow hood keeps rain off the sliding screens. One curved crease of
// pale morning light along its edge needn't repeat at every tile joint.
function rainHood(h:Court,z:number,s:number){
  const {paint,wood}=h
  const top=(u:number,v:number,dy=0)=>{
    const q=2*u-1
    return V(q*2.821,6.087-.159*v+.122*q**6+.037*v*v+dy,z+(.056+1.216*v)*s)
  }
  paint.sheet(12,2,top,(u,v)=>tint(slate[1],.767+.209*v+.073*sin(39*u)))
  wood.sheet(12,1,(u,v)=>top(u,v,-.113),0x432932,(u,v)=>[u*1.92,v*.181])
  wood.sheet(12,3,(u,v)=>top(u,1,-v*.119),(_,v)=>[0xb47546,0x864831,0x4b2d2c,0x422b35][3*v],
    (u,v)=>[u*2.061,v*.16])
  for(const a of [0,1]){
    wood.sheet(1,2,(u,v)=>top(a,u,-v*.119),cedar)
  }
  line(paint,arc(22,u=>top(u,1)),.031,0x69928e,5)
  for(const i of [-5,-3,-1,1,3,5]){
    const a=.5+i*.09
    wood.beam(top(a,.035,-.127),top(a,1,-.131),.102,.108,cedar)
  }
}

export function hallGable(h:Court,s:number){
  const {paint,wood}=h,z=s>0?west:east
  const at=(x:number,y:number,d=0)=>V(x,y,z+d*s)
  for(const k of [-1,1]){
    // Butt plaster panels together behind the mullions. Any overlapping
    // area here would be visible on the inside of both window walls.
    for(const [x0,x1,y0,y1] of [[.461,2.539,3.747,4.021],[1.434,2.539,4.021,4.24],
      [.461,2.539,5.586,6.103],[.461,.602,4.021,5.586],[1.434,1.666,4.24,5.586],[2.389,2.539,4.24,5.586]]){
      paint.sheet(2,2,(u,v)=>at(k*mix(x0,x1,u),mix(y0,y1,v),-.071),
        (u,v)=>tint(0xffdda2,(.69+.13*sin(u*PI))*(.65+.425*sin(v*PI))))
    }
    for(const i of [1,2]){
      const a=k*i*1.014,w=i===1?.863:.751,y=i===1?4.013:4.241
      for(const d of [-1,1]){
        const x=a+d*w/6
        line(h.fine,[at(x,y,-.104),at(x,5.618,-.104)],.024,cedar,4)
      }
      for(const b of [y+.342,5.219]){
        line(h.fine,[at(a-w*.5,b,-.11),at(a+w*.5,b,-.11)],.033,cedar,4)
      }
    }
    for(const j of [1,2])lattice(h,z,s,k*j)
  }
  passage(h,z,s)
  for(const j of [-2,-1,0,1,2,3]){
    const x=(j-.5)*1.014
    wood.beam(at(x,3.716,.029),at(x,6.186,.029),abs(j-.5)>2?.159:.124,.197,
      (_,v)=>tint(cedar,.58+.473*sin(PI*v)))
  }
  paint.sheet(26,7,(u,v)=>{
    const x=(u-.5)*5.246
    return at(x,mix(5.963,crown(abs(x)/span,.5)-.103,v),-.099)
  },plaster)
  wood.beam(at(-2.792,6.011,.036),at(2.792,6.011,.036),.242,.219,clay)
  for(const x of [-1.902,-1.216,0,1.216,1.902]){
    wood.beam(at(x,5.994),at(x,crown(abs(x)/span,.5)-.07),.128,.134,cedar)
  }
  rose(h,6.763,z+.091*s,s)
  rainHood(h,z,s)
}

function verge(h:Court,s:number,v:number){
  const {wood,paint}=h
  const end=v===1?1:-1
  const edge=(u:number,y:number,d:number)=>V(u*s*span,crown(u,v)+y,(v===1?roofFront:roofBack)+d*end)
  const layers=[[-.309,-.022],[-.245,.039],[-.107,.043],[-.071,.018],[.024,.021]]
  const hues=[ink,0x975335,0xaf6f3f,0xeab060,0x593831]
  wood.sheet(20,4,(u,b)=>{
    const [dy,d]=layers[4*b]
    return edge(u,dy,d)
  },(u,b)=>tint(hues[4*b],.785+.235*u+.107*sin(17*u)),(u,b)=>[u*1.478,b*.232])
  line(paint,arc(20,u=>edge(u,-.229,.041)),.023,0x8e603e,5)
  line(paint,arc(20,u=>edge(u,.021,.027)),.068,sea,6)
  line(paint,arc(20,u=>edge(u,.069,.057)),.016,0x9aa997,4)
  const cap=edge(1,-.052,.019)
  line(paint,[shift(cap,0,0,-.213*end),shift(cap,0,0,.113*end)],.152,verdigris,10)
  paint.ring(shift(cap,0,0,.117*end),face,.114,.018,flax,12,4)
  line(paint,[shift(cap,0,0,.118*end),shift(cap,0,0,.138*end)],.067,ink,7)
}

export function hallRoof(h:Court){
  const {wood,paint,fine}=h
  for(const s of [-1,1]){
    const at=(r:number,v:number,y=0)=>V(s*r*span,crown(r,v)+y,mix(roofBack,roofFront,v))
    wood.sheet(16,6,(r,v)=>at(r,v,-.193),0x402534,(r,v)=>[v*1.184,r*1.541])
    for(let i=0;i<10;i++){
      const r0=i*.1,r1=r0+.112
      for(let j=0;j<11;j++){
        const shade=slate[Math.floor(h.seed()*slate.length)]
        paint.sheet(2,2,(u,v)=>at(mix(r0,r1-.012*abs(u-.5),v),(j+u)/11,v*.039+.037*sin(u*PI)),
          (u,v)=>tint(shade,.639+.272*v+.169*sin(u*PI)))
      }
    }
    for(const v of [0,1])verge(h,s,v)
    for(let j=0;j<=10;j++){
      const v=j/10
      line(wood,arc(11,r=>at(r,v,-.216)),j%3===0?.079:.054,j%3===0?clay:cedar,4)
    }
    line(wood,arc(14,v=>at(1,v,-.119)),.144,cedar,6)
    line(paint,arc(14,v=>at(1,v,.019)),.054,sea,5)
    if(s<0)continue
    const x=s*2.53
    paint.sheet(4,5,(u,v)=>V(x,mix(3.794,6.169,v),mix(east,west,u)),plaster)
    for(const z of [-1.17,-1.959,-.282])line(fine,[[x,4.209,z],[x,5.75,z]],.058,cedar,4)
    for(const y of [4.21,5.77,6.02])line(wood,[[x,y,east-.18],[x,y,west+.18]],.07,ink,5)
  }
  line(paint,arc(15,v=>V(0,crown(0,v)+.034,mix(roofBack-.147,roofFront+.152,v))),.134,sea,10)
  for(const s of [-1,1]){
    const p=V(0,crown(0,.999)+.032,s>0?roofFront+.155:roofBack-.151)
    line(paint,[shift(p,0,0,-.199*s),shift(p,0,0,.037*s)],.175,verdigris,12)
    paint.ring(shift(p,0,0,.039*s),face,.141,.017,flax,13,4)
    paint.egg(shift(p,0,0,.043*s),[.079,.079,.037],flax,7,4)
  }
}
