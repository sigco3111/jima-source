import type {Vector3} from 'three'
import {Draw,V,col,tint} from './shape.ts'
import {joist} from './harbor-roof.ts'
import {random,mix} from './math.ts'
import {fanlight,washPane} from './harbor-glass.ts'
import {balconies,upperLevel} from './home-plan.ts'

type House={wood:Draw,paint:Draw,lamp:Draw,cloth:Draw}
const {PI,sin,cos}=Math,front=V(0,0,1)
const cedar=0x815237, ash=0x936744, oak=0x50382e, iron=0x3a3832, brass=0xaa7845

// Planed and chamfered at the bench, then fitted over the original pocket
// casing. All the moving hardware stays behind the 4.72 m weather line.
function reveals(h:House,id:number,s:number){
  if(id===2)return // Keep the vein inlays on the glasshouse.
  const seed=random(id*207+83*s+714)
  const cut=(x:number,y:number,d=0)=>V(s*x,y,4.788+d)
  const stain=[0x825438,0x4f5046,0x5b6552,0x905836][id]
  const count=id===1?7:id===3?4:5
  const step=.816/count
  const upper=id===1?1.163:2.615
  for(let i=0;i<count;i++){
    const x=1.185+i*step,c=tint(stain,.81+.38*seed()),swirl=.006*seed()
    h.wood.sheet(3,5,(u,v)=>cut(x+u*step,mix(.024,upper,v),.016*sin(PI*u)+swirl*sin(17*v)),
      (u,v)=>tint(c,(.71+.37*sin(PI*u))*(.51+.57*sin(PI*v)**.47)),(u,v)=>[v*.907+i*.232,.33*i+.124*u])
    if(i)joist(h.wood,cut(x,.13,.014),cut(x,upper,.014),.019,.024,oak,front)
    const weather=.045+seed()*.235
    h.paint.sheet(1,2,(u,v)=>cut(x+.047+u*.013*(1-v*.93),.222+v*weather,.023),tint(c,1.18))
  }
  for(const [x,w] of [[1.187,.081],[2.041,.16]]){
    h.wood.beam(cut(x,-.104),cut(x,2.757),w,.184,oak,front,.23,.014)
    joist(h.wood,cut(x,.014,.012),cut(x,.358,.012),w+.038,.213,0x484239,front)
  }
  // Tenoned rails with a peg at either end. Different room uses leave
  // different openings: the sail loft carries the weight of a balcony.
  const top=id===3?2.289:id===1?upper:1.827
  for(const y of [.186,.868,top,2.562]){
    h.wood.beam(cut(1.159,y,.056),cut(2.122,y,.056),y===top?.117:.091,.132,y===top?oak:cedar,front)
    for(const x of [1.234,2.017]){
      h.paint.stroke([cut(x,y,.119),cut(x,y,.137)],.024,iron,7,1)
      h.paint.stroke([cut(x,y,.137),cut(x,y,.139)],.013,brass,6,1)
    }
  }
  if(id===1){
    h.paint.sheet(5,5,(u,v)=>cut(1.186+.844*u,mix(upper,2.561,v),.016),
      (u,v)=>tint(0xe1d1ae,.728+.21*sin(PI*u)+.114*sin(PI*v)))
    joist(h.wood,cut(1.206,2.029,.069),cut(1.797,2.598,.069),.109,.122,oak,front)
  }else if(id===3){
    joist(h.wood,cut(1.181,.89,.079),cut(2.048,2.217,.079),.124,.096,ash,front)
  }else{
    // A shallow exterior vent above the inactive leaf casing.
    const high=2.512,bottom=top+.062,span=high-bottom
    h.paint.sheet(1,1,(u,v)=>cut(1.228+.731*u,bottom+span*v,.048),0x352d24)
    const n=5
    for(let j=0;j<n;j++){
      const y=bottom+span*(j+.5)/n
      h.wood.sheet(1,2,(u,v)=>cut(1.228+.732*u,y+span/n*(v-.5),.128-.073*v),
        (_,v)=>tint(stain,(.49+1.192*(1-v))*(.89+.099*cos(j))), (u,v)=>[.337*u+.28*j,.143*v])
      joist(h.wood,cut(1.218,y-span/(2*n),.123),cut(1.971,y-span/(2*n),.123),.017,.019,ash,front)
    }
  }
}

// Small batches of individually blown glass, with a dark top shadow and a
// reflected line of daylight at the angle of the lane. Only one row glows.
export function streetGlass(h:House,id:number,x:number,base:number,height:number,width:number){
  const count=id===2?4:3,seed=random(377+id*215+x*37)
  const step=width/count,at=(u:number,y:number,d=0)=>V(x+u,base+y,4.589+d)
  for(let i=0;i<count;i++){
    const ox=i*step-width/2
    const bay=(u:number,v:number,d=0)=>at(ox+step*u,v*height,d)
    washPane(h,id,bay,i,count,seed(),i!==1)
    fanlight(h,id,bay,i)
    if(i)joist(h.wood,at(ox,0,.039),at(ox,height,.039),.038,.074,cedar,front)
  }
  for(const y of [0,.321,.768,1]){
    const edge=y===0||y===1
    joist(h.wood,at(-width/2-.063,y*height,.058),at(width/2+.063,y*height,.058),
      edge?.104:.036,edge?.197:.103,edge?oak:cedar,front)
  }
  for(const s of [-1,1])joist(h.wood,at(width*s/2,-.051,.041),at(width*s/2,height+.051,.041),.081,.164,oak,front)
  h.wood.beam(at(-width/2-.116,-.076,.08),at(width/2+.116,-.076,.08),.087,.353,ash,front)
}

function slates(h:House,wide:number,slope:(x:number,t:number)=>Vector3){
  const seed=random(421),courses=4,span=22
  for(let j=0;j<courses;j++){
    const skip=j%2*.5
    for(let i=0;i<span+skip;i++){
      const x=(u:number)=>mix(-wide,wide,Math.min(1,Math.max(0,(u+i-skip)/span)))
      const dye=col(0x45515d).lerp(col(0x808980),seed()*.58)
      const tail=.082+.036*seed()
      const tile=(u:number,v:number)=>slope(x(u),(j+v*(1+tail))/courses).add(V(0,.039+v*.031,0))
      h.paint.sheet(1,1,tile,(u,v)=>tint(dye,.48+.58*v+.09*u))
      h.paint.sheet(1,1,(u,v)=>tile(u,1).sub(V(0,.035*v,0)),(_,v)=>tint(dye,.79-.51*v))
    }
  }
}

// Measured from the same landing as the stairs. The deck bears on the
// door sill, and the rail posts sit on the physical limits of the walk.
function balcony(h:House,id:number){
  const {half,front:edge}=balconies[id],depth=edge-4.4
  const at=(x:number,y:number,z=0)=>V(x,upperLevel+y,edge+z)
  const frame=[oak,0x324254,0x365449,oak][id]
  const strip=[ash,0x956b42,0xad7750,ash][id]
  const bays=[4,4,6,6][id],pitch=half*2/bays
  const floorCount=Math.ceil(depth/.193)
  // Recess the shadow board below the seams. Even millimetre-wide
  // overlaps on the top planks sparkle when viewed from the landing.
  joist(h.wood,at(-half-.143,-.044,-depth/2),at(half+.143,-.044,-depth/2),depth-.018,.046,oak)
  for(let i=0;i<floorCount;i++){
    const z=(i+.5)*depth/floorCount-depth
    joist(h.wood,at(-half-.146,-.039,z),at(half+.146,-.039,z),depth/floorCount-.005,.078,
      i%3===0?ash:cedar)
  }
  for(let i=0;i<=bays;i++){
    const x=-half+i*pitch
    joist(h.wood,at(x,-.159,-depth+.067),at(x,-.159,.148),.134,.174,frame)
    if(x!==0&&Math.abs(x)>1.163){
      h.wood.beam(at(x,-.767,.112-depth),at(x,-.205,-.267),.112,.141,cedar,front,.157,-.014)
    }
    joist(h.wood,at(x,-.072),at(x,1.021),.112,.106,frame,front)
    if(i===bays)continue
    if(id===0||id===1){
      for(const side of [-1,1]){
        const low=side<0?.086:pitch-.086,high=pitch-low
        joist(h.wood,at(x+low,.165,.024*side),at(x+high,.894,.024*side),.068,.043,frame,front)
      }
      if(id===1)joist(h.paint,at(x+pitch*.5-.057,.528,.059),at(x+pitch*.5+.057,.528,.059),.11,.04,brass,front)
    }else if(id===2){
      for(const s of [-1,1]){
        const rib=(t:number)=>at(x+pitch*(.5+.46*s*t),.16+.731*t,.014+.017*sin(t*PI))
        h.wood.sheet(5,1,(u,v)=>rib(u).add(V(.112*s*sin(PI*u)+.053*(v-.5),0,0)),
          (_,v)=>tint(frame,v?1.32:.89),(u,v)=>[u*.37,v*.041])
      }
      joist(h.wood,at(x+pitch*.5,.143),at(x+pitch*.5,.913),.039,.041,frame,front)
    }else{
      for(let j=1;j<=5;j++){
        const post=x+j*pitch/6
        joist(h.wood,at(post,.134),at(post,.951),.041,.057,cedar,front)
      }
    }
  }
  for(const [y,width,thick] of [[-.089,.172,.125],[.137,.065,.084],[.921,.094,.126],[.993,.047,.146]]){
    const z=y<0?.114:0
    joist(h.wood,at(-half-.088,y,z),at(half+.088,y,z),width,thick,y>.957?strip:frame,front)
  }
  for(const s of [-1,1]){
    // Finish on a post tenoned into the deck. A rail run back to the
    // wall would pierce Rin's glazing and cross the workshop's sash.
    const x=s*half,run=edge-4.821
    joist(h.wood,at(x,-.072,-run),at(x,1.021,-run),.112,.106,frame,front)
    for(const y of [.137,.921,.993]){
      joist(h.wood,at(x,y,-.026),at(x,y,-run+.027),.093,y>.96?.034:.076,y>.96?strip:frame)
    }
    const count=Math.ceil(run/.221)
    for(let i=1;i<count;i++){
      const z=-run*i/count
      joist(h.wood,at(x,.139,z),at(x,.932,z),.043,.05,frame)
    }
  }
  if(id!==3)return
  // Hang each length from two pegs on the outside of the guard, away
  // from the walking surface and the clear view down from the threshold.
  for(const [x,w,len,dye] of [[-2.48,.964,.849,0xc6a778],[-1.561,.689,.701,0x45667a],[1.984,1.18,.799,0x8c4931]]){
    const fold=(u:number,v:number)=>at(x+w*(u-.5),1.036-len*v-.058*sin(PI*u)*v,
      .099+.024*sin(8*PI*u)+.122*v*v)
    h.cloth.sheet(18,8,fold,(u,v)=>tint(dye,.81+.151*cos(8*PI*u)+.14*v),
      (u,v)=>[u+x,.383*v*v])
    h.cloth.sheet(18,2,(u,v)=>fold(u,0).sub(V(0,.013*v,.177*v)),dye,(u)=>[u+x,0])
    for(const t of [.848,.927]){
      h.cloth.sheet(18,1,(u,v)=>fold(u,t+.026*v).add(V(0,0,.011)),
        u=>tint(0xd6b783,.714+.158*cos(8*PI*u)),(u,v)=>[u+x,.383*(t+.026*v)**2])
    }
    for(const s of [-1,1]){
      const p=at(x+s*.361*w,1.036)
      joist(h.wood,p.clone().add(V(0,.047,-.103)),p.clone().add(V(0,-.027,.147)),.036,.046,ash)
    }
  }
}

// Transom shutters keep the upper wall under the eaves in shadow. The
// seam of warm glass behind them follows the light over the front bench.
function transom(h:House,id:number){
  const at=(x:number,y:number,d=0)=>V(x,2.857+y,4.656+d)
  const top=.442
  const count=[8,10,12,9][id]
  const width=id===3?1.13:1.873
  h.paint.sheet(count*2,2,(u,v)=>at((u*2-1)*width,v*top),
    (u,v)=>tint(id===2?0x6c8c7b:0x665037,.461+.188*sin(u*PI*count)**2+.359*(1-v)))
  for(let i=0;i<count;i++){
    const left=width*(i*2/count-1)
    const right=left+width*2/count
    if(i)joist(h.wood,at(left,0,.056),at(left,top,.056),.033,.053,oak,front)
    if(id===1||id===3)joist(h.wood,at(left,0,.019),at(right,top,.019),.021,.033,ash,front)
    else if(i%3!==0)h.lamp.sheet(2,1,(u,v)=>at(mix(left+.023,right-.023,u),.051+.082*v,.008),
      (u,v)=>tint(0xf3b45a,.29+.151*sin(PI*u)+.14*(1-v)))
  }
  for(const y of [.016,.149,top])joist(h.wood,at(-width,y,.063),at(width,y,.063),.045,.061,cedar,front)
}

// Different trades need different shelter. Nao works beneath repaired
// canvas, the beacon has a slate rain hood and Rin keeps the light.
export function shelter(h:House,id:number,hang:(hook:Vector3)=>void){
  for(const s of [-1,1])reveals(h,id,s)
  transom(h,id)
  balcony(h,id)
  if(id===3){
    hang(V(2.462,upperLevel-.198,5.643))
    return
  }
  const wide=[3.803,3.977,2.474][id],depth=[1.325,1.003,.946][id]
  const slope=(x:number,t:number)=>V(x,3.428-.425*t-.049*sin(PI*t)+.026*(x/wide)**2,4.571+depth*t)
  for(const x of [-3.741,-2.139,2.139,3.741]){
    if(Math.abs(x)>wide)continue
    const tip=slope(x,1).sub(V(0,.102,-.117))
    h.wood.beam(slope(x,0).sub(V(0,.102,.046)),tip,.128,.139,oak,front)
    h.wood.beam(V(x,2.4,4.669),slope(x,.804).sub(V(0,.116,0)),.092,.113,cedar,front,.143,-.027)
    h.paint.stroke([tip,tip.clone().add(V(0,0,.032))],.039,iron,6,1)
    if(id===0?x===-2.139:x===2.139)hang(tip)
  }
  const edge=(v:number)=>slope(wide,v).sub(V(0,.066,0))
  for(const v of [0,1]){
    const a=edge(v),b=a.clone().setX(-wide)
    joist(h.wood,a,b,.089,.103,oak,front)
  }
  if(id===0){
    const canvas=(u:number,v:number)=>slope(wide*(2*u-1),v)
      .add(V(0,.023*cos(30*PI*u)-.064*sin(PI*v)*sin(PI*u),0))
    for(let i=0;i<15;i++){
      const dye=i===3||i===11?0xc58b52:i===0||i===14?0x763527:0xaf5133
      const uv=(u:number,v:number):[number,number]=>[(i+u)/12,.881*v*(1-v)]
      h.cloth.sheet(6,5,(u,v)=>canvas((i+u)/15,v),
        (u,v)=>tint(u===0?0x8d4730:dye,.65+.176*sin(PI*u)+.26*v),uv)
      h.cloth.sheet(6,5,(u,v)=>canvas((i+u)/15,1).add(V(0,-v*(.163+.026*sin(PI*u)),.026*v)),
        (u,v)=>tint(v===.8?0xe2b878:dye,.711+.14*sin(PI*u)+.154*v),(u,v)=>[(i+u)/12,.374*v])
    }
  }else if(id===1){
    h.wood.sheet(12,4,(u,v)=>slope(wide*(2*u-1),v),oak)
    slates(h,wide,slope)
    for(let i=-6;i<=6;i++){
      const x=i*.621
      joist(h.wood,slope(x,0).sub(V(0,.108,0)),slope(x,1).sub(V(0,.108,-.065)),.064,.098,ash)
    }
  }else{
    for(let j=0;j<=12;j++){
      const x=wide*(j/6-1)
      joist(h.wood,slope(x,0),slope(x,1),.067,.109,0x49604d)
      if(j===12)continue
      h.paint.sheet(3,3,(u,v)=>slope(x+u*wide/6,v),
        (u,v)=>col(0x5b766e).lerp(col(0xa5b9a9),v*.481+.221*sin(PI*u)))
    }
    joist(h.wood,slope(-wide-.035,1),slope(wide+.035,1),.086,.109,0x516550)
    for(const x of [-1.971,-1.748,1.922]){
      h.cloth.sheet(4,6,(u,v)=>slope(x+.174*u,1).add(V(.028*sin(6*v),-.517*v,.055+.017*cos(4*v))),
        (_,v)=>v===1?0xe29c55:0x557354,(u,v)=>[x+.38*u,v])
    }
  }
}
