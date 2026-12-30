import {V,col,tint,type Draw,type Hue} from './shape.ts'
import {smooth,mix,clamp,TAU} from './math.ts'
import type {Vector3} from 'three'
import type {Jacket,Sleeve} from './expedition.ts'
import type {Influence} from './people.ts'

/** The expedition coverall. Distances are in metres. Pattern coordinates
 * start at the hip on the suit, at the wrist on the two gathered sleeves.
 * All sewing lines evaluate the same surface as their parent garment. */
const {sin,cos,abs,PI,min,max,exp,pow,sqrt}=Math
const navy=0x293b5c,night=0x15233a,binding=0x314567,brass=0xeeb250
const bell=(x:number)=>exp(-x*x)
type Dye=Hue|((u:number,v:number)=>Hue)
export type Patch=(u:number,v:number,out:number)=>Vector3
const pigment=(c:Dye,u:number,v:number)=>typeof c==='function'?c(u,v):c
const quad=(d:Draw,a:number,b:number,c:number,e:number,flip=false)=>{
  if(flip)d.quad(e,c,b,a)
  else d.quad(a,b,c,e)
}

// Save the cost of split UV poles in a closed ring. Shared vertex normals
// carry a continuous highlight around the cuff, collar and belt.
function rings(d:Draw,n:number,rows:number,fn:(a:number,v:number)=>Vector3,tone:Dye){
  const base=d.count
  for(let j=0;j<=rows;j++)for(let i=0;i<n;i++){
    const a=i*TAU/n,v=j/rows
    d.add(fn(a,v),pigment(tone,a,v),i/n,v)
    if(j){
      const b=base+n*(j-1),l=b+i,r=b+(i+1)%n
      d.quad(l,r,r+n,l+n)
    }
  }
}

// Similar to a paper pattern with four hems. Sew all four sides to a pair
// of sampled faces through two turned edges. A rounded corner has the same
// vertex order and skin influence on the return as on the outside.
function turn(d:Draw,place:Patch,c:Dye,n:number,m:number,h:number,
  rx=.14,ry=.14,flip=false,lining?:Hue){
  const outline:number[]=[]
  for(let i=0;i<n;i++)outline.push(i)
  for(let j=0;j<m;j++)outline.push((n+1)*j+n)
  for(let i=n;i>0;i--)outline.push((n+1)*m+i)
  for(let j=m;j>0;j--)outline.push((n+1)*j)
  const xy=(i:number,level:number)=>{
    let u=(i%(n+1))/n,v=Math.floor(i/(n+1))/m
    if(rx>0&&ry>0){
      const x=clamp(u,rx,1-rx),y=clamp(v,ry,1-ry)
      const r=Math.max(1,sqrt(((u-x)/rx)**2+((v-y)/ry)**2))
      u=x+(u-x)/r;v=y+(v-y)/r
    }
    return [mix(u,.5,rx*level),mix(v,.5,ry*level)]
  }
  const face=(lower:boolean)=>{
    const base=d.count
    for(let j=0;j<=m;j++)for(let i=0;i<=n;i++){
      const [u,v]=xy(i+j*(n+1),.46)
      const dye=pigment(c,u,v)
      const k=d.add(place(u,v,lower?0:h),lower?tint(lining??dye,.69):dye,u,v)
      if(i&&j)quad(d,k-n-2,k-n-1,k,k-1,flip!==lower)
    }
    return outline.map(i=>base+i)
  }
  let old=face(true)
  for(let j=0;j<3;j++){
    const fresh=j===2?face(false):outline.map(i=>{
      const [u,v]=xy(i,0)
      return d.add(place(u,v,h*(j?.789:.198)),tint(pigment(c,u,v),j?1.071:.747),u,v)
    })
    for(let i=0;i<old.length;i++){
      const k=(i+1)%old.length
      quad(d,old[i],old[k],fresh[k],fresh[i],flip)
    }
    old=fresh
  }
}

function pipe(d:Draw,fn:(t:number)=>Vector3,n:number,r:number,c:Hue,sides=5,caps=true){
  d.stroke(Array.from({length:n+1},(_,i)=>fn(i/n)),r,c,sides,n+1,1,caps)
}
// A single continuous wire frame for each adjuster. Cast the rounded
// corners and glints into the same geometry so they survive a low view.
function hoop(d:Draw,place:Patch,w:number,h:number,r:number,gauge:number,flip=false){
  const base=d.count,around=8
  for(let i=0;i<20;i++){
    const q=Math.floor(i/5),a=(q+(i%5)/4)*PI/2
    const x=(w*.5-r)*(q===0||q===3?1:-1),y=(h*.5-r)*(q<2?1:-1)
    for(let j=0;j<around;j++){
      const t=((j+.5)/around)*TAU,g=r+gauge*cos(t)
      const p=place(x+cos(a)*g,y+sin(a)*g,gauge*sin(t))
      d.add(p,tint(brass,.694+.217*sin(t)),i/20,j/around)
      const l=base+i*around,b=base+(i+1)%20*around,k=(j+1)%around
      quad(d,l+j,b+j,b+k,l+k,flip)
    }
  }
}

function snap(d:Draw,p:Patch,u:number,v:number,h:number,r:number){
  // Orient each rivet to its parent fabric, including the rolled collar.
  const pos=p(u,v,h),out=p(u,v,h+.001).sub(pos)
  const x=p(u+.001,v,h).sub(p(u-.001,v,h)).normalize()
  const N=V().crossVectors(x,p(u,v+.001,h).sub(p(u,v-.001,h))).normalize()
  if(N.dot(out)<0)N.negate()
  const y=N.clone().cross(x)
  const profile=[[.95,-.23,.634],[1,.143,.782],[.94,.33,1.129],[.731,.4,1.02],
    [.482,.34,.64],[.235,.28,.796],[.173,.407,.972]]
  rings(d,14,profile.length-1,(a,t)=>{
    const [w,j]=profile[Math.round(t*(profile.length-1))]
    return pos.clone().addScaledVector(x,-r*w*sin(a)).addScaledVector(y,r*w*cos(a)).addScaledVector(N,r*j)
  },(a,t)=>tint(brass,profile[Math.round(t*(profile.length-1))][2]))
  const centre=d.add(pos.addScaledVector(N,r*.44),0xe6ab4b)
  for(let i=0;i<14;i++)d.indices.push(centre-14+i,centre-14+(i+1)%14,centre)
}

// Smooth non-uniform section interpolation. Never extrapolate through a cuff.
export type Row=[number,number,number,number?,number?]
function read(rows:Row[],v:number,field:number,def=0){
  let j=1
  while(j<rows.length-1&&v>rows[j][0])j++
  const a=rows[max(0,j-2)],b=rows[j-1],c=rows[j],e=rows[min(j+1,rows.length-1)]
  const span=c[0]-b[0],u=clamp((v-b[0])/span)
  const r=b[field]??def,s=c[field]??def
  return mix(r,s,u*u*(3-2*u))+u*(1-u)*span*(
    (1-u)*(s-(a[field]??def))/(c[0]-a[0])-u*((e[field]??def)-r)/(e[0]-b[0]))
}

// Pattern primitives shared by the field shell and the observer's fleece.
export const stitching={read,rings,turn,pipe}

const ribs:Row[]=[
  [.181,.158,.104,0,.63],[.2,.161,.111,0,.81],[.225,.159,.107,.001,.79],
  [.241,.157,.112,0,.947],[.266,.153,.112,.003,1],[.294,.155,.117,.004,1.008],
  [.333,.165,.123,.009,1],[.366,.171,.127,.011,1],[.397,.174,.125,.013,1.037],
  [.427,.174,.119,.01],[.455,.176,.106,.006],[.479,.173,.088,.003],
  [.495,.145,.076,.001],[.504,.114,.065,-.001],[.516,.069,.058,-.002,.79]
]

export function lime({g,f,hip,chest,ribs:rib,neck,sleeves}:Jacket){
  const k=f.scale,H=f.head-f.hip
  const size=(y:number)=>mix(mix((f.waist+.012*k)/.161,f.chest/.177,smooth(.21,.38,y)),k,smooth(.46,.525,y))
  const P=(x:number,y:number,z:number)=>V(x*size(y),y*k+(H-.56*k)*smooth(.234,.56,y),z*k)
  const bind:Influence=(x,y,z)=>{
    const u=y/k
    if(u<.265)return [hip,chest,smooth(.055,.265,u)]
    const underarm=smooth(.293,.458,u)*smooth(.53,1.08,abs(x)/f.chest)
    const amount=.386*underarm*(1-smooth(.086,.181,abs(z)/k))
    return [chest,rib,smooth(.265,.331,u)*(1-amount),sleeves[x>0?1:0].cap,amount]
  }
  function body(a:number,y:number,raise=0){
    const X=read(ribs,y,1),Z=read(ribs,y,2),C=read(ribs,y,3)
    const u=sin(a),v=cos(a),p=abs(u)
    const pocket=bell((p-.6)/.27)*smooth(.38,.78,v)
    const crease=y-.276+.025*u+.016*sin(a*3)
    const ridges=.0029*bell(crease/.012)-.0038*bell((crease+.016)/.009)
    const tuck=(.0022*sin(7*a+y*10.2)+.0014*sin(14*a-y*6.1))*bell((y-.246)/.054)
    const fold=raise+tuck+ridges*(.4+.6*pocket)
    const dart=.0044*bell((p-.408)/.229)*bell((y-.377)/.062)*max(0,v)
    return P((X+fold)*u,y,(Z+fold+dart)*v+C)
  }
  const coat=col(f.scarf).multiply(col(0xedddee))
  const apricot=col(f.scarf).lerp(col(0xffb23d),.62)
  // The top of the skin disappears inside the head socket. Support it
  // with neck and chest influences to let a turned cheek clear the collar.
  g.stock('skin').piece(hip,d=>{
    rings(d,34,11,(a,v)=>{
      const r=.043+.008*(1-v)**3+.009*v**4-.0012*bell((sin(a)-.37)/.19)
      return P(r*sin(a),.503+.135*v,-.004+cos(a)*(r+.002))
    },(a,v)=>{
      const shade=smooth(.382,.719,v)*smooth(-.49,.756,cos(a))
      return tint(f.skin,.667+.31*bell((v-.423)/.254))
        .multiply(col(0xffffff).lerp(col(0xc3907d),shade))
    })
  },(_x,y)=>[chest,neck,smooth(H-.027*k,H+.051*k,y)])
  const collar=(a:number,v:number,r=0)=>{
    const crimp=.0014*sin(a*3+v*3.2)
    const x=.073-.006*bell((v-.528)/.371)+.009*(1-v)**3+crimp
    return P((x+r)*sin(a),.497+v*(.064+.005*cos(a+.72)),(x*.914+r)*cos(a)-.002)
  }
  g.stock('cloth').piece(hip,d=>{
    rings(d,60,33,(a,t)=>body(a,.181+.335*t),(a,t)=>{
      const y=.181+.335*t
      const shade=read(ribs,y,4,1)*(.641+.359*max(0,cos(a)))
      const seam=bell(sin(a)*9.4)*max(0,cos(a))
      const tape=.567+.044*smooth(.287,.398,y)+.126*smooth(.39,.441,y)
      const press=bell((Math.acos(cos(a))-tape)/.124)
      const lower=.196*bell((y-.238)/.016)
      return tint(navy,shade*(1.063-.45*seam-.378*press-lower))
    })
    rings(d,48,8,(a,v)=>collar(a,v),(a,v)=>tint(navy,.88-.19*bell(v/.28)))
    rings(d,48,4,(a,v)=>collar(a,1+.019*sin(v*PI),-.0052*v),tint(navy,.8))
    rings(d,48,3,(a,v)=>collar(-a,1-v*.596,-.0052),night)
    for(const s of [-1,1]){
      pipe(d,v=>body(s*(.633+.27*v),.225+v*.243,.00086),16,.00097,night)
      pipe(d,v=>body(s*(.108+.57*v),.411+.022*v,.00096),14,.00097,tint(binding,.947))
      pipe(d,v=>body(s*(.108+.57*v),.414+.022*v,.00087),14,.0007,tint(binding,1.49))
    }
  },bind)

  // The zipper, throat stop and brass pull follow the same front seam.
  const zip=(x:number,y:number,lift=0)=>{
    const bc=body(Math.asin(clamp(x/read(ribs,y,1),-.93,.93)),y)
    const q=collar(Math.asin(clamp(x/.071,-.93,.93)),clamp((y-.497)/.069,-.237,1))
    return bc.lerp(q,smooth(.481,.501,y)).add(V(0,0,lift*k))
  }
  const zipper:Patch=(u,v,z)=>zip((u-.5)*.038,mix(.219,.563,v),z+.001)
  g.stock('webbing').piece(hip,d=>{
    turn(d,zipper,tint(night,.719),3,43,.0032,.112,.018)
    for(const s of [-1,1]){
      const tape:Patch=(u,v,h)=>zip(s*(.005+.009*u),.233+v*.331,h+.004)
      turn(d,tape,tint(binding,.79),2,43,.0019,.08,.008,s<0)
      pipe(d,v=>zip(s*.015,.234+.323*v,.0051),43,.00059,0xbd6e39)
    }
    for(const y of [.292,.375]){
      const facing:Patch=(u,v,h)=>zip(.06*(u-.5),y+(v-.5)*.017,h+.0014)
      turn(d,facing,tint(navy,.684),8,3,.0042,.124,.27)
    }
  },bind)
  g.stock('metal').piece(hip,d=>{
    for(const s of [-1,1]){
      // Ridged teeth on one strip. Three columns across each tape retain two
      // longitudinal highlights when individual teeth drop below one pixel.
      d.sheet(3,184,(u,v)=>{
        const y=.23+.332*v
        const tooth=cos(92*v*TAU+PI*(.5*s+.5))
        return zip(s*(.00083+.0032*u-.000795*tooth*(1-u)),y,.0057+.00095*sin(u*PI)+.00021*tooth)
      },(_u,v)=>tint(0xcf9044,.626+.196*cos(92*v*TAU+PI*(.5*s+.5))),undefined,s<0)
      pipe(d,v=>zip(s*.005,.232+.31*v,.0061),41,.00068,0xd28f3f)
    }
    for(const y of [.292,.375]){
      const w=y<.32?.045:.024
      const tab:Patch=(u,v,h)=>zip(w*(u-.5),y+.016*(v-.5),h+.0083)
      turn(d,tab,brass,7,4,.0048,.149,.236)
      for(const s of [-1,1]){
        const edge:Patch=(u,v,h)=>tab(.5+s*.438+.104*(u-.5),-.034+v*1.068,h+.0038)
        turn(d,edge,tint(brass,1.04),2,3,.0022)
      }
    }
    const pull:Patch=(u,v,h)=>zip(.012*(u-.5)+.002*v,.411-.033*v,.009+.006*v+h)
    turn(d,pull,brass,4,8,.0043,.3,.141,true)
    snap(d,pull,.5,.686,.004,.0028)
    const pin:Patch=(u,v,h)=>zip(-.022+.004*(u-.5),.53+.008*(v-.5),h+.003)
    snap(d,pin,.5,.5,0,.004)
  },bind)

  // The strap goes through the buckle. The end has a separate raised keeper.
  const belt=(a:number,y:number,h=0)=>{
    const rise=.0016*sin(3*a+.69)
    return P((.164+h)*sin(a),y+rise,cos(a)*(.116+h))
  }
  g.stock('webbing').piece(hip,d=>{
    const roll:Row[]=[
      [.171,-.003,.62],[.169,.002,.66],[.17,.006,.79],
      [.173,.009,.974],[.178,.0103,1.013],[.197,.011,1],
      [.219,.0102,.98],[.224,.008,1.011],[.226,.004,.96],[.224,-.008,.71]
    ]
    rings(d,66,roll.length-1,(a,v)=>{
      const [y,h]=roll[Math.round(v*(roll.length-1))]
      return belt(a,y,h)
    },(a,v)=>tint(binding,roll[Math.round(v*(roll.length-1))][2]*(.85+.15*cos(a))))
    for(const y of [.176,.22]){
      pipe(d,t=>belt(TAU*t,y,.010),58,.00095,tint(binding,1.41))
    }
    pipe(d,t=>belt(mix(-1.44,1.44,t),.228,.0009),42,.0014,tint(coat,.686))
  },bind)
  const clasp=(x:number,y:number,depth:number)=>belt(Math.asin(x/.174),y,depth)
  g.stock('metal').piece(hip,d=>{
    hoop(d,(x,y,h)=>clasp(.004+x,.198+y,.015+h),.057,.062,.0047,.0036)
    // The crosspiece disappears beneath the thick end of the belt.
    turn(d,(u,v,h)=>clasp(.003+.0052*u,.167+.062*v,.011+h),brass,3,5,.006)
  },bind)
  g.stock('webbing').piece(hip,d=>{
    const tip:Patch=(u,v,h)=>clasp(-.064+.093*u,.198+.049*(v-.5),
      .0142+.0056*smooth(.05,.413,u)+.0014*sin(PI*v)+h)
    turn(d,tip,tint(binding,1.197),13,6,.0069,.056,.089)
    turn(d,(u,v,h)=>tip(.151+.111*u,-.11+1.22*v,h+.0054),tint(binding,1.218),3,7,.004,.14,.049)
    for(const t of [.068,.932])pipe(d,v=>tip(.285+.668*v,t,.0069),12,.00064,tint(binding,1.658))
    pipe(d,v=>tip(.951,.123+.737*v,.0067),5,.00064,tint(binding,1.52))
    for(const a of [-2.5,2.5,1.32,-1.32]){
      turn(d,(u,v,h)=>belt(a+.216*(u-.5),.198+.076*(v-.5),.01+h-.016*smooth(.19,0,min(v,1-v))),navy,6,12,.006,.122,.06)
    }
  },bind)

  // One webbing strip turns from the front casing over the shoulder to
  // the inside of the back panel. A fitted gusset follows the same curve.
  const strapLine=(s:number,offset:number,y:number,z=0)=>{
    const cut=min(.441,y)
    const a=s*(.567+.044*smooth(.287,.398,cut)+.126*smooth(.39,.441,cut)+offset)
    const p=body(a,cut,.0084+z)
    if(y>.441){
      const arc=(y-.441)/.22*PI,up=sin(arc)
      p.x+=s*k*up*.011
      p.y=P(0,.441+(.057+z)*up,0).y
      p.z=(p.z-.008*k)*cos(arc)*(1-.057*up)+.008*k
    }else p.lerp(belt(a,y,.016+z),1-smooth(.209,.291,y))
    return p
  }
  for(const s of [-1,1]){
    const strap=(offset:number,y:number,z=0)=>strapLine(s,offset,y,z)
    const cotton:Patch=(u,v,h)=>strap((u-.5)*.154,.148+.513*v,h-.0064*bell(v/.079))
    g.stock('webbing').piece(hip,d=>{
      turn(d,cotton,tint(binding,1.094),4,47,.005,.098,.008,s<0)
      for(const edge of [.05,.95]){
        pipe(d,v=>cotton(edge,v,.005),42,.00098,tint(coat,.891))
      }
      const loop:Patch=(u,v,h)=>strap((u-.5)*.207,.164+.075*v,h+.0066)
      turn(d,loop,tint(binding,1.21),4,10,.0045,.15,.049,s<0)
      for(const edge of [.083,.917]){
        pipe(d,v=>loop(v,edge,.0043),7,.00069,night)
      }
    },bind)
    g.stock('metal').piece(hip,d=>{
      for(const [y,r] of [[.259,.024],[.296,.021]]){
        // The frame spans a softened change of slope over the belt.
        // Interpolate its four corners so the brass rails stay straight.
        const anchor=(q:number,t:number)=>strap(.102*(2*q-1),y+r*(t-.5),.0076)
        const ll=anchor(0,0),lr=anchor(1,0),ul=anchor(0,1),ur=anchor(1,1)
        const n=V().crossVectors(lr.clone().sub(ll),ul.clone().sub(ll)).normalize()
        const rim:Patch=(x,dy,h)=>{
          const u=x/.031+.5,v=dy/r+.5
          return ll.clone().lerp(lr,u).lerp(ul.clone().lerp(ur,u),v).addScaledVector(n,s*k*h)
        }
        hoop(d,rim,.031,r,.0041,.00194,s<0)
      }
    },bind)
    g.stock('webbing').piece(hip,d=>{
      for(const [y,r] of [[.259,.024],[.296,.021]]){
        // A doubled-over end threads the lower half of the adjuster.
        const tuck:Patch=(u,v,h)=>strap(.136*(u-.5),y-.061*r-r*(1-v)*.678,
          .0032+.0016*bell((v-.418)/.38)+h)
        turn(d,tuck,(u,v)=>tint(binding,1.173-.36*v),4,5,.00273,.147,.158,s<0)
      }
    },bind)
  }

  // Open sleeveless shell. Leave a crescent between the two panels for
  // the arm to turn through. Join them with a separate arced shoulder seam.
  const shell:Row[]=[
    [.045,.218,.158,-.009],[.084,.212,.156,-.009],[.155,.198,.153,-.014],
    [.226,.187,.147,-.01],[.293,.183,.15,-.004],[.361,.199,.168,.006],
    [.406,.21,.165,.002],[.444,.208,.141,.004]
  ]
  const open=(y:number)=>1.024-.253*smooth(.055,.171,y)-.123*smooth(.171,.437,y)
  const pit=(y:number)=>PI/2-.513*smooth(.236,.403,y)+.046*smooth(.416,.472,y)
  const section=(s:number,a:number,y:number,h:number)=>{
    // The wearer has hitched up one vent to leave the hip pocket clear.
    // Shape a rising curve around the elbow while keeping the warp threads
    // vertical. A longer torso brings the cuff higher against this seam.
    const side=s*(sin(a)>0?1:-1)
    a=Math.acos(cos(a))
    const long=1-(f.rise??0)
    const rear=smooth(.305,-.806,cos(a)),flap=1-smooth(.062,.284,y)
    const hem=flap*flap*(.061*rear+.005-.006*cos(a*2-1.7))
    const vent=side<0?smooth(2.504,1.952,a):0
    const waist=(.081+.081*smooth(.786,1.384,a)+.019*long)*smooth(.426,.047,y)
    const broad=smooth(.154,.185,f.waist/k)
    const arch=smooth(.847,1.394,a)*smooth(2.589,1.937,a)
    const lift=side>0?arch*(.062*long+.022*broad)*smooth(.317,.047,y):0
    y+=mix(hem,waist,vent)+lift
    const puff=.0034*sin(6.12*a+5.2*y)*bell((y-.254)/.13)
    const ripple=bell((y-.213)/.086)
    const fold=a-2.21+.94*y
    const tuck=a-2.567-.05*y
    const pleat=(.0065*bell((fold-.14)/.137)-.0091*bell(fold/.106))*ripple
    const seam=.0022*bell((tuck-.051)/.074)-.0036*bell((tuck+.017)/.039)
    const rim=h+puff+pleat+seam+.002*sin(9*a-.54*y)
    // Bring the loose side of the jacket back over the hip. The elbows
    // need more room when the waist is broad or the sleeves sit low.
    const slack=bell((a-1.596)/.762)*smooth(.19,.083,y)
    const skirt=mix(2*f.leg+.015*k,f.waist+.012*k,smooth(.003,.186,y))
    const room=max(0,read(shell,y,1)-(skirt+.012*k)/size(y))
    const ease=.032*long*smooth(.191,.057,y)+slack*(.017+.019*broad)
    const step=side>0?min(ease,room):0
    const x=sin(a)*(read(shell,y,1)+rim-step)
    const z=cos(a)*(read(shell,y,2)+rim)+read(shell,y,3)
    return P(side*x,y,z)
  }
  const dark=tint(coat,.526)
  const rear:Patch=(u,v,h)=>{
    const y=.047+.394*v
    return section(1,-PI-(2*u-1)*(pit(y)+.006),y,h)
  }
  g.stock('cloth').piece(hip,d=>{
    turn(d,rear,(u,v)=>{
      const under=smooth(.529,.832,v)*bell((u-.5)/.51)
      return tint(coat,.886+.066*v-.452*under-.121*bell(v/.076))
    },40,31,.009,.005,.017,true,tint(apricot,.817))
    turn(d,(u,v,h)=>rear(u,.002+.079*v,h+.007),tint(coat,.971),37,3,.004,.006,.06,true)
    for(const r of [.012,.068])pipe(d,v=>rear(v,r,.011),41,.00119,tint(coat,1.217))
    for(const s of [-1,1]){
      const line=(v:number,t:number,h:number)=>{
        const y=.068+.304*v
        return section(s,2.558+.05*y+t,y,h)
      }
      pipe(d,v=>line(v,0,.0106),25,.00158,tint(coat,.698))
      pipe(d,v=>line(v,.025,.0107),25,.00095,tint(coat,1.206))
      pipe(d,v=>section(s,PI-pit(.251+.19*v),.251+.19*v,.005),22,.0038,coat,7)
      pipe(d,v=>section(s,PI-pit(.251+.19*v)+.048,.251+.19*v,.009),22,.00094,tint(coat,1.25))
    }
  },bind)

  for(const s of [-1,1]){
    const front:Patch=(u,v,h)=>{
      const y=.047+.394*v
      const angle=s<0?mix(.845,open(y),smooth(.047,.19,y)):open(y)
      return section(s,mix(angle,pit(y)+.006,u),y,h+.0027*sin(u*PI))
    }
    const arch:Patch=(u,v,h)=>{
      const start=front(u,1,h)
      const end=section(s,PI-mix(open(.441),pit(.441)+.006,u),.441,h)
      const a=PI*v,curve=sin(a)
      const q=start.lerp(end,.5-.5*cos(a))
      q.x+=s*k*curve*(.027*u-.012)
      // Seat the yoke on the clavicle. Its height stays constant when the
      // fitted torso shortens to accommodate a longer stride.
      q.y=mix(q.y,H-.105*k+k*(.056+.014*smooth(.018,.54,u)-.004*u+h),curve)
      return q
    }
    const welt:Patch=(u,v,h)=>front(.288*u,v,h+.008)
    const settings=s<0?[.148,.469,.797]:[.146,.371,.756]
    g.stock('cloth').piece(hip,d=>{
      // The return of the sleeveless shell covers the join on the outside
      // of each shoulder. The inner edge is caught beneath the webbing.
      d.sheet(4,44,(u,v)=>{
        const t=v*2,y=t<=1?.217+.224*t:.441+.22*(t-1)
        const start=strapLine(s,.031,y,-.011)
        const rim=t<=1?front(.124,(y-.047)/.394,.002):arch(.124,t-1,.002)
        return start.lerp(rim,u)
      },(u,v)=>tint(navy,.71-.217*u-.116*bell((v-.47)/.341)),undefined,s<0)
      turn(d,front,(u,v)=>tint(coat,.973-.217*u-.119*bell((v-.808)/.255)),10,35,.009,.051,.011,s<0,dark)
      turn(d,arch,(u,v)=>tint(coat,.85+.17*u),9,18,.009,.056,.023,s<0,dark)
      turn(d,welt,tint(coat,1.059),3,25,.004,.127,.014,s<0)
      for(const i of [0,1]){
        pipe(d,v=>front(.024+.956*i,v,.006),31,i?.0037:.005,tint(coat,i?1.032:.939),7)
        pipe(d,v=>arch(.024+.956*i,v,.005),23,.0049,coat,7)
        pipe(d,v=>arch(.064+.862*i,v,.0094),19,.00091,tint(coat,1.42))
      }
      pipe(d,v=>welt(.163,v,.0042),25,.00093,tint(coat,1.56))
      pipe(d,v=>welt(1,v,.0027),26,.00085,tint(coat,.646))
      turn(d,(u,v,h)=>front(u,.008+.067*v,h+.0088),tint(coat,.967),7,4,.0035,.063,.074,s<0)
      for(const y of settings){
        turn(d,(u,v,h)=>front(.57*u,y+.047*(v-.5),h+.0113),tint(coat,1.118),5,4,.007,.174,.25,s<0)
      }
    },bind)
    g.stock('metal').piece(hip,d=>{
      for(const v of settings)snap(d,front,.33,v,.018,.0057)
    },bind)
  }

  // A folded stand collar and a saffron rain hood share the yoke. The
  // lower saddle of the hood rests against the shell, below the hair.
  const orange=col(apricot).lerp(col(0xffbb2f),.58)
  const hood:Patch=(u,v,h)=>{
    const a=(u-.5)*PI*(.872+.256*smooth(.021,.475,v)),edge=sin(a),full=cos(a)
    const roll=bell(min(u,1-u)/.067)*smooth(.02,.691,v)
    const w=.176+.064*v+.009*sin(PI*v)+h-.031*roll
    const start=.317+.136*edge**2
    const y=mix(start,.564+.005*full-.012*edge**2+.012*roll,v)
    const crease=v-.354-.279*edge**2
    const tie=abs(edge)+.249*v-.836
    const fold=.007*bell((crease-.063)/.143)-.0052*bell((crease+.066)/.099)
    const gather=.005*bell((tie-.071)/.118)-.0034*bell((tie+.031)/.073)
    const dent=fold+gather+.0029*bell(edge/.081)
    const lift=.037+.054*sin(v*PI*.718)-.021*bell(v/.241)
    const x=edge*(w+gather)
    const z=-.068-(.09+lift+dent+h)*full-.023*sin(v*PI)+.039*roll
    const fit=P(x,y,z)
    if(v<.274){
      const a=PI-Math.asin(clamp(abs(x)/read(shell,y,1),0,.964))
      fit.lerp(section(x<0?-1:1,a,y,.007+h),.974*smooth(.274,0,v))
    }
    return fit
  }
  const lapel:Patch=(u,v,h)=>{
    const a=mix(.712,TAU-.712,u),curve=sin(v*PI)
    const wing=bell(min(u,1-u)/.095)
    const w=.158+.023*v+.011*curve+h
    const x=sin(a)*w+Math.sign(sin(a))*wing*(.023+.025*v-.006*curve)
    const y=.477+.088*v-.044*wing*(1-.986*v)
    const z=(.132+.01*v+h)*cos(a)+wing*(.019+.011*v+.01*curve)
    return P(x,y,z)
  }
  g.stock('cloth').piece(hip,d=>{
    turn(d,lapel,(u,v)=>tint(coat,.749+.251*v),34,9,.009,.021,.087,false,tint(coat,.739))
    pipe(d,u=>lapel(u,.969,.005),39,.0037,tint(coat,1.241),7)
    pipe(d,u=>lapel(u,.901,.009),32,.0008,tint(coat,1.57))
    for(const s of [0,1]){
      pipe(d,v=>lapel(s,.029+.919*v,.0049),12,.0051,coat,8)
      pipe(d,v=>lapel(.011+s*.978,.049+.892*v,.009),11,.00086,tint(coat,1.369))
    }
    turn(d,hood,(u,v)=>tint(orange,.793+.177*v+.065*sin(u*PI)-.119*bell((v-.301-.262*sin((u-.5)*PI*1.128)**2)/.088)),36,17,.011,.042,.092,true,tint(orange,1.225))
    pipe(d,u=>hood(.015+.97*u,.975,.007),34,.0051,tint(orange,1.18),8)
    pipe(d,u=>hood(.014+.972*u,.943,.011),34,.0013,tint(orange,.63))
    for(const side of [.004,.996]){
      pipe(d,v=>hood(side,.062+.849*v,.0055),11,.0045,tint(orange,1.088),7)
    }
    pipe(d,v=>hood(.5,v,.0109),17,.00165,tint(orange,.691))
    for(const s of [-1,1])pipe(d,v=>hood(.5+s*.01,v,.011),15,.00096,tint(orange,1.212))
  },bind)
  g.stock('metal').piece(hip,d=>{
    for(const s of [0,1]){
      snap(d,lapel,.021+.958*s,.816,.008,.0072)
      snap(d,hood,.025+.95*s,.781,.0108,.0074)
    }
  },bind)
  g.stock('cloth')
}

// An elbow crease never travels down an arm. The cut begins with two slack
// folds below the hinge. The shoulder supports the pocket and the full
// gathered volume is stitched into the narrower ribbing at the wrist.
const drape:Row[]=[
  [.036,.041,.043,-.003,.57],[.043,.056,.055,-.002,.74],
  [.051,.069,.068,-.002,.92],[.068,.079,.076,-.003,.98],
  [.096,.085,.082,-.004,1],[.127,.082,.081,-.005,1.025],
  [.154,.076,.074,-.004,.973],[.17,.066,.068,-.004,.769],
  [.179,.067,.069,-.003,.921],[.194,.078,.079,-.006,.98],
  [.216,.081,.081,-.006,1.027],[.238,.074,.074,-.004,.971],
  [.253,.068,.067,-.004,.843],[.264,.073,.07,-.002,.983],
  [.288,.081,.078,-.001,1.024],[.319,.074,.071,-.002,.983],
  [.353,.074,.073,0,1],[.407,.071,.072,.001,1],
  [.466,.071,.074,0,1],[.534,.076,.082,0,.96],
  [.565,.077,.082,.001,.94],[.592,.072,.075,.002,.927],
  [.615,.061,.059,.003,.913],[.633,.037,.036,.004,.876],
  [.641,.013,.013,.004,.849],[.642,.005,.005,.004,.82]
]
export function limeSleeve({g,f,s,rig,wrist,elbow,shoulder}:Sleeve){
  const k=f.scale,scale=f.arm/.567
  // A linear ramp over the anatomical joint pinches the inside of a thick
  // sleeve. A quadratic blend shares this longer crease across three joints.
  const drapeSkin:Influence=(x,y,z)=>{
    const ratio=(y/scale-.266)/.134
    // Spread a raised shoulder across the upper sleeve too. The piping at
    // the front of the armhole would otherwise collapse in the lookout pose.
    if(ratio>=1)return [shoulder,rig.cap,
      smooth(.404,.663,y/scale)*(.806+.194*smooth(-.055,.033,-s*x/k))]
    if(ratio<=-1)return rig.jacket(x,y,z)
    const t=ratio*(1.078-.078*ratio**2),loft=.019*(1-t*t)**2
    return [rig.hinge,elbow,(1-t)**2*.25-loft,shoulder,(1+t)**2*.25-loft]
  }
  const lime=col(f.coat)
  lime.r*=.797;lime.g*=1.079
  const welt=col(lime).lerp(col(0xffdf58),.246)
  const match=(a:number,t:number,h=0)=>{
    const ox=sin(a),oz=cos(a)
    const fall=bell((t-.073)/.049)
    const dart=bell((t-.167)/.062)
    const elbow=bell((t-.253)/.071)
    const phase=s*.29
    const gathers=fall*(.0024*sin(11*a+1.4*t+phase)+.0028*cos(7*a+.13+.9*t))
    const cross=.021*ox-.021*oz+.009*sin(2*a+.26+phase)
    const twist=.012*cos(2*a-.75)+.023*oz-.007*ox
    const warp=.013*sin(4*a+1.8)*fall+.0013*sin(6*a+4*t)
    const dy=.014*bell((t-.31)/.061)*ox+cross*dart+twist*elbow+warp*.177
    const bend=t-.317+ox*.041-.026*oz
    const slack=bell((t-.32)/.085)*smooth(-.5,.71,oz)
    const fold=slack*(.0031*bell((bend-.029)/.037)-.0042*bell(bend/.022))
    const r=h+fold+gathers+warp*.121+.0026*sin(4*a+t*11+phase)*bell((t-.343)/.231)
    const top=smooth(.504,.64,t)
    const X=read(drape,t,1)+r,Z=read(drape,t,2)+r
    // Draw the sleeve head back into the armhole below the webbing.
    const ease=.012+.008*smooth(.154,.185,f.waist/k)
    const side=s>0?ease*bell((t-.224)/.119)*smooth(.21,-.74,ox):0
    const x=X*ox-.009*top+.003+side
    const inner=smooth(.551,.626,t)*smooth(.011,-.044,x)
    return V(s*k*x,scale*(t+dy-.037*inner-.0086*smooth(.552,.637,t)),k*(Z*oz+read(drape,t,3)))
  }
  g.stock('skin').piece(wrist,d=>{
    rings(d,24,5,(a,v)=>{
      const y=.003+.059*v
      return V(k*(.021+.004*v)*sin(a),y*k,k*(.025+.004*v)*cos(a))
    },(a,v)=>{
      const palm=col(f.skin)
      palm.r*=1.009;palm.g*=.996;palm.b*=.999
      return palm.lerp(tint(f.skin,.93-.36*v),smooth(.008,.032,.003+.059*v))
    })
  },rig.skin)
  g.stock('cloth').piece(wrist,d=>{
    const offsets:number[]=[]
    for(let j=1;j<drape.length;j++){
      const lo=drape[j-1][0],hi=drape[j][0],steps=1+Math.floor((hi-lo)/.0122)
      for(let i=0;i<steps;i++)offsets.push(mix(lo,hi,i/steps))
    }
    offsets.push(drape[drape.length-1][0])
    rings(d,40,offsets.length-1,(a,v)=>match(s*a,offsets[Math.round(v*(offsets.length-1))]),
      (a,v)=>{
        const t=offsets[Math.round(v*(offsets.length-1))]
        const shade=.346*bell((t-.426)/.072)*bell(Math.acos(cos(s*a-1.133))/.645)
        const armhole=.49*smooth(.475,.617,t)*smooth(.684,-.053,sin(a)*s)
        const inside=.156*smooth(.131,.341,t)*smooth(.21,-.78,sin(a)*s)
        return tint(lime,read(drape,t,4,1)*(1-shade-armhole-inside))
      })
    pipe(d,v=>match(v*TAU,.526+.021*cos(v*TAU),.00032),35,.00103,tint(lime,.803))
    pipe(d,v=>match(v*TAU,.530+.021*cos(v*TAU),.00048),35,.00069,tint(lime,1.178))
    pipe(d,v=>match(PI+.06*sin(6*v),.079+v*.426,.00113),43,.00096,tint(lime,.791))
  },drapeSkin)

  g.stock('knit').piece(wrist,d=>{
    const cuff:Row[]=[
      [.014,.036,.042,0,.57],[.011,.037,.043,0,.72],[.012,.04,.047],
      [.014,.043,.048],[.021,.043,.048],[.041,.044,.048],
      [.05,.044,.049],[.053,.041,.046,0,.72],[.057,.028,.031,0,.63]
    ]
    const stripe=(a:number)=>.00102*cos(29*a)
    rings(d,87,cuff.length-1,(a,v)=>{
      const [y,x,z]=cuff[Math.round(v*(cuff.length-1))]
      return V((x+stripe(a))*sin(a),y,(z+stripe(a))*cos(a)).multiplyScalar(k)
    },(a,v)=>tint(lime,(cuff[Math.round(v*(cuff.length-1))][4]??1)*(.811+stripe(a)*83)))
  },drapeSkin)
  g.stock('webbing').piece(wrist,d=>{
    const cuff:Row[]=[
      [.026,.023,.027],[.008,.028,.035],[.005,.033,.039],
      [.005,.037,.043],[.007,.038,.044],[.011,.038,.044],[.014,.036,.042]
    ]
    rings(d,31,cuff.length-1,(a,v)=>{
      const [y,x,z]=cuff[Math.round(v*(cuff.length-1))]
      return V(x*sin(a),y,z*cos(a)).multiplyScalar(k)
    },(a,v)=>tint(binding,.527+.537*v))
  },drapeSkin)

  // A shallow gusset projects out from the sleeve. The flap rolls over
  // that edge and snaps down at its centre.
  const pouch:Patch=(u,v,h)=>{
    const a=.637+.994*u, y=.374+.111*v
    const top=smooth(-.009,.012,h)
    const p=match(a,y,h-.005*(1-top))
    const r=cos((u-.5)*PI)
    p.x-=s*k*top*((r-.48)*.006+.003)
    return p
  }
  const flap:Patch=(u,v,h)=>{
    const drop=bell((u-.5)*5.91)
    return pouch(.048+.904*u,mix(.65-.127*drop,.947,v),
      .0183+h+.0013*sin(v*PI)-.0012*drop*(1-v))
  }
  g.stock('cloth').piece(wrist,d=>{
    turn(d,pouch,(u,v)=>tint(welt,.864+.167*v),9,9,.018,.135,.092,s<0)
    turn(d,flap,welt,10,5,.0044,.119,.121,s<0)
    pipe(d,v=>flap(v,.054,.0041),18,.00095,tint(welt,.747))
    for(const edge of [.089,.911]){
      // The thread dives back into the flap at either end.
      pipe(d,v=>pouch(edge,.091+.821*v,.0181-.0021*pow(2*v-1,10)),
        11,.00086,tint(welt,1.406),5,false)
    }
    pipe(d,v=>pouch(.113+.774*v,.069,.018),9,.00084,tint(welt,1.416))
  },drapeSkin)
  g.stock('metal').piece(wrist,d=>snap(d,flap,.5,.473,.0039,.0094),drapeSkin)
  g.stock('cloth')
}
