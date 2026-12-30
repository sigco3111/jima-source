import {V,col,tint} from './shape.ts'
import {mix} from './math.ts'
import {line,lantern,type Court} from './settlement-craft.ts'
import {hallPlan,hallRun,hallTread} from './hall-stairs.ts'

const {flight,steps,width,end,top,turn,deck,east,west}=hallPlan
const {sin,cos,PI}=Math
const ink=0x402931,cedar=0x874329,honey=0xd48a4f,brown=0x713725
const sea=0x215568,brass=0xe8ae5a,cream=0xffdb9a

// An enclosed stair off the clock side of the lane. Its first tread and
// its head are sampled by the same survey used for walking and saving.
export function stairWing(h:Court){
  const {wood,paint,fine}=h
  const base=hallTread(0)-h.root.position.y
  const rise=(deck-base)/steps,depth=top-1.5
  const tread=(i:number)=>hallTread(i)-h.root.position.y
  const v=(i:number)=>end-i*hallRun
  const wall=width*.5
  for(let i=0;i<steps;i++){
    const y=tread(i+1),colour=tint(cedar,.87+.19*sin(i*2))
    // Share the bevel and the exact leading edge. The stair box hides
    // the other four faces that a full block would draw on each step.
    const profile=[[0,-rise],[0,-.038],[.012,0],[.047,0],[hallRun,0]]
    wood.sheet(1,4,(u,vv)=>{
      const [z,dy]=profile[vv*4]
      return V(flight+mix(-wall,wall,u),y+dy,v(i)-z)
    },(_,w)=>[ink,colour,0xffc16b,honey,colour][w*4],(u,w)=>[.72*u+.29*i,w*.197])
    if(i%4===0){
      for(const d of [-1,1]){
        const x=flight+d*.484
        line(fine,[[x,y-.009,v(i)-.12],[x,y+.004,v(i)-.12]],.029,brass,6)
      }
    }
  }
  const lip=flight-wall-.056
  wood.sheet(1,1,(u,v)=>V(mix(lip,-2.891,u),deck-.0052,mix(depth,top,v)),ink)
  for(let j=0;j<6;j++){
    const z=top-.125-.25*j
    wood.beam([lip,deck-.064,z],[-2.891,deck-.064,z],.247,.128,tint(0xa2512f,.948+.08*sin(5*j)),[0,1,0],.07)
  }
  for(const side of [-1,1]){
    const x=flight+wall*side
    wood.sheet(1,3,(u,w)=>V(x,mix(-.188,mix(base,deck,u)+.149,w),mix(end,top,u)),
      (_,v)=>tint(0xffdfa2,.348+.628*sin(v*PI)),(u,v)=>[u*1.81,v])
    for(const up of [0,.86,2.415]){
      wood.beam([x,base+up,end],[x,deck+up,top],up===.86?.094:.137,.113,up===.86?honey:brown)
    }
    for(let i=0;i<=steps;i+=4){
      const y=tread(i),z=v(i)
      wood.beam([x,-.177,z],[x,y+2.519,z],.111,.136,cedar)
      line(paint,[[x,y+.76,z],[x,y+.901,z]],.11,sea,4)
      if(i===steps)continue
      // Short knee braces follow the pitch, leaving a window beside
      // every fifth tread. The lower rail doubles as the window ledge.
      const p=[x,y+1.924,z] as [number,number,number]
      line(wood,[p,[x,y+2.71,z-.412]],.065,brown,4)
      for(const j of [1,2,3]){
        const b=v(i+j),a=tread(i+j)
        line(fine,[[x,a-.018,b],[x,a+.866,b]],.026,cedar,4)
      }
    }
  }
  const at=(u:number,w:number,y=0)=>V(flight+.91*(2*u-1),
    mix(base,deck,w)+2.52+.251*sin(PI*u)+y,mix(end+.226,top,w))
  wood.sheet(8,1,(u,w)=>at(u,w,-.1),ink)
  paint.sheet(8,10,(u,w)=>at(u,w),(_,w)=>tint(sea,.854+.16*cos(w*PI*10)))
  for(const u of [0,.5,1])line(wood,[at(u,0,-.051),at(u,1,-.051)],.07,honey,6)
  for(let i=0;i<=10;i++){
    const path=Array.from({length:9},(_,j)=>at(j/8,i/10))
    line(i?paint:wood,path,i?.028:.096,i?0x427276:cedar,i?3:5)
  }
  wood.beam([lip+.042,deck-.246,depth],[-2.448,deck-.246,depth],.153,.284,brown)
  wood.beam([lip,-.145,depth],[lip,deck+2.48,depth],.152,.152,cedar)
  wood.beam([lip,deck+.867,depth],[-2.552,deck+.867,depth],.114,.092,honey)
  for(let j=0;j<7;j++){
    const x=lip+j*.239
    line(fine,[[x,deck-.017,depth],[x,deck+.87,depth]],.042,brown,5)
  }
  wood.sheet(2,1,(u,w)=>V(mix(lip,-2.82,u),deck+2.44,mix(depth,top,w)),ink)
  paint.sheet(8,3,(u,w)=>V(mix(lip-.118,-2.785,u),deck+2.515+.241*sin(PI*u),mix(depth-.19,top,w)),sea)
  wood.beam([lip,-.138,depth],[lip,deck,top],.098,.119,cedar)
  // Keep the stair box solid to street traffic. Upstairs travel uses
  // the actual landing and treads, above the street-level blockers.
  for(let i=0;i<10;i++)h.block(flight,mix(end-.904,depth+.483,i/9),.618)
}

export function readingRoom(h:Court){
  const {wood,paint}=h
  for(const z of [turn-.682,turn+.682]){
    wood.beam([-2.531,deck-.024,z],[-2.531,6.148,z],.151,.17,brown)
  }
  for(const [v0,v1] of [[east,turn-.682],[turn+.682,west]]){
    paint.sheet(2,2,(u,v)=>V(-2.53,mix(deck,6.171,v),mix(v0,v1,u)),cream)
  }
  wood.beam([-2.524,6.017,east],[-2.524,6.017,west],.238,.22,brown)
  wood.sheet(12,2,(u,v)=>V(mix(-2.534,2.534,u),6.132,mix(east,west,v)),ink)
  for(const x of [-1.628,1.85]){
    wood.beam([x,6.04,east],[x,6.04,west],.147,.151,cedar)
    lantern(h,V(x,6.092,x<0?-.462:-1.08),.348,.102,sea)
  }
  seaScroll(h)
  inkTable(h)
}

// An old silk painting of the stacks outside the east window. The wash
// fades towards the hem and the actual sticks hold up the rolled edges.
function seaScroll(h:Court){
  const {wood,paint,fine}=h
  const page=(u:number,v:number,d=0)=>V(2.429-d,4.681+1.069*v,-1.15+(u-.5)*1.395)
  wood.sheet(6,5,(u,v)=>page(1.146*u-.073,1.17*v-.086,-.019),sea)
  for(const dy of [-.081,1.081])line(wood,[page(-.113,dy),page(1.113,dy)],.031,honey,6)
  paint.sheet(7,6,(u,v)=>page(u,v),(_,v)=>col(cream).lerp(col(0x70a5ac),v**2))
  const sun=page(.718,.68,.005)
  for(let j=0;j<16;j++){
    const p=(i:number)=>V(sun.x,sun.y+.124*cos(PI*i/8),sun.z+.124*sin(PI*i/8))
    fine.indices.push(fine.add(sun,0xffb25e),fine.add(p(j),0xe16945),fine.add(p(j+1),0xe16945))
  }
  for(const [base,height,x,w] of [[.265,.328,.47,.55],[.248,.373,.731,.257],[.24,.555,.304,.182]]){
    paint.sheet(12,2,(u,v)=>{
      const t=u===1?0:sin(u*PI)**.46*(.904+.083*sin(12*u+x)+.043*sin(27*u))
      return page(x+(u-.5)*w,base+v*height*t,.038-.078*base)
    },(u,v)=>col(0x3f7280).lerp(col(0x94b497),v*(.59+.302*sin(8*u))))
  }
  paint.sheet(8,2,(u,v)=>page(u,v*.257+.012*sin(13*u),.024),
    (u,v)=>col(0x1b5a68).lerp(col(0x77adab),.71*v+.173*sin(15*u)))
  for(let i=0;i<8;i++){
    const x=.411+.306*cos(2*i),y=.044+.023*i
    line(fine,[page(x,y,.028),page(x+.123,y+.005,.028)],.004,cream,3)
  }
}

// Hana and the turtle keep separate watches. The shell stamps lead the
// sun marks by a fraction of a tide. Work in metres across and up the page.
function tideBook({paint,fine}:Court){
  const vermilion=0xb73e27,lagoon=0x126568
  const fold=-1.16,half=.317
  const swell=(x:number)=>.024*sin(PI*Math.abs(x)/half)
  const page=(x:number,y:number,lift=0)=>V(1.803+y,4.554+swell(x)+lift,fold+x)
  paint.beam([1.999,4.534,fold-.332],[1.999,4.534,fold+.332],.415,.015,0x892f25)
  for(const side of [-1,1]){
    const x=(u:number)=>half*side*u
    paint.sheet(12,1,(u,v)=>page(x(u),.393*v),
      u=>tint(0xffe4ac,.77+.21*sin(PI*u)+.08*u),undefined,side<0)
    for(const end of [0,.393]){
      paint.sheet(12,2,(u,v)=>page(x(u),end,-(.013+swell(x(u)))*(1-v)),
        (_,v)=>[0x9c5935,0xdfab69,cream][2*v])
    }
    paint.sheet(1,1,(u,v)=>page(side*half,.393*u,-.013*(1-v)),0xd39958)
  }
  // Flat ink follows the camber of both leaves, split at the gutter.
  function spot(x:number,y:number,w:number,r:number,colour:number,tilt=0,lift=.002){
    const centre=fine.add(page(x,y,lift),colour)
    for(let i=0;i<12;i++){
      const a=PI*i/6,u=w*cos(a),v=r*sin(a)
      fine.add(page(x+u*cos(tilt)-v*sin(tilt),y+u*sin(tilt)+v*cos(tilt),lift),colour)
      fine.indices.push(centre,centre+i+1,centre+(i+1)%12+1)
    }
  }
  for(const sign of [-1,1]){
    const run=(t:number)=>sign<0?-.172*(1-t):.282*t
    for(const y of [.032,.361]){
      fine.sheet(11,1,(u,v)=>page(sign*.29*u,y+.003*v,.0015),0xb77b49)
    }
    for(const index of [0,1]){
      const hue=index?lagoon:vermilion,mid=index ? .113 : .268
      const height=(x:number)=>{
        const a=(x+.16+.019*index)*PI*10
        return mid+.032*sin(a)+.007*sin(a*2-.6)
      }
      fine.sheet(20,1,(u,v)=>{
        const x=run(u)
        return page(x,mix(mid-.053,height(x),v),.001)
      },(_,v)=>col(cream).lerp(col(hue),v*.53))
      fine.sheet(20,1,(u,v)=>{
        const x=run(u)
        return page(x,height(x)+(.006+.002*cos(x*60))*(v-.5),.0024)
      },hue)
      for(const x of sign<0?[-.116,-.028]:[.076,.163,.257]){
        const mark=x-.019*index
        spot(mark,height(mark),.008,.009,hue,0,.0033)
      }
    }
  }
  const seal=-.237
  spot(seal,.268,.023,.023,vermilion)
  for(let i=0;i<8;i++){
    const a=PI*i/4
    spot(seal+.037*cos(a),.268+.037*sin(a),.009,.0035,vermilion,a)
  }
  spot(seal,.112,.023,.029,lagoon)
  spot(seal,.145,.009,.012,lagoon)
  spot(seal,.112,.014,.018,0x8ac1a3,0,.003)
  for(const side of [-1,1]){
    spot(seal+side*.030,.126,.008,.021,lagoon,.95*side,.0025)
    spot(seal+side*.019,.087,.006,.012,lagoon,.66*side)
  }
}

// Short cedar writing desk with an open folio, brush and inkwell.
function inkTable(h:Court){
  const {wood,paint,fine}=h
  for(const z of [-1.879,-.432]){
    wood.beam([1.781,4.109,z],[2.387,4.109,z],.074,.613,brown)
    wood.beam([1.697,3.839,z],[2.471,3.839,z],.123,.068,honey)
  }
  wood.beam([2.09,4.466,-2.029],[2.09,4.466,-.282],.791,.105,cedar)
  paint.beam([2.014,4.522,-1.911],[2.014,4.522,-.409],.568,.009,sea)
  tideBook(h)
  const pot=V(2.127,4.526,-1.68)
  paint.sheet(10,4,(u,v)=>{
    const r=[.046,.092,.082,.048,.056][4*v]
    return V(pot.x+r*sin(2*u*PI),pot.y+.131*v,pot.z+r*cos(2*u*PI))
  },(_,v)=>[ink,0x224f60,0x578278,sea,brass][4*v])
  line(fine,[[pot.x,pot.y+.118,pot.z],[pot.x,pot.y+.122,pot.z]],.047,ink,8)
  fine.ring([pot.x,pot.y+.132,pot.z],[0,1,0],.054,.006,brass,14,5)
  const brush=(t:number)=>V(2.127-.117*t,4.605+.34*t,-1.68-.053*t)
  line(wood,[brush(0),brush(1)],.011,honey,7)
  line(fine,[brush(.77),brush(.99)],.012,0xac381d,7)
  for(const t of [.77,.8,.99])line(fine,[brush(t-.006),brush(t+.006)],.0135,brass,7)
  fine.egg(brush(1),[.011,.011,.011],ink,7,4)
}
