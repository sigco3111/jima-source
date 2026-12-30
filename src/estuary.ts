import {V,col,tint,type Draw,type Hue} from './shape.ts'
import {smooth,mix,clamp,TAU} from './math.ts'
import type {Vector3} from 'three'
import type {Jacket,Sleeve} from './expedition.ts'
import {sleeveFold} from './sleeve-fold.ts'
import type {Influence} from './people.ts'

/** The estuary keeper. A mantle of pressed sailfins, pearl shirt and sash.
 * Units in metres. Torso from the pelvis, sleeves from each wrist. */
const {sin,cos,abs,PI,min,max,exp,pow}=Math
const indigo=0x25425d,ink=0x162f44,coral=0xc34b45,copper=0x9e542c,
  brass=0xd88e3e,glint=0xf5ca7f,foam=0x9fdac0
const bell=(t:number)=>exp(-t*t)
const dist=(a:number,b:number)=>Math.acos(clamp(cos(a-b),-1,1))
type Dye=(a:number,v:number)=>Hue
type Cloth=(a:number,v:number,lift?:number)=>Vector3
type Row=[number,number,number,number,number]
function field(rows:Row[],t:number,c:number){
  let j=1
  while(j<rows.length-1 && rows[j][0]<t)j++
  const a=rows[max(0,j-2)],b=rows[j-1],d=rows[j],e=rows[min(rows.length-1,j+1)]
  const span=d[0]-b[0],u=clamp((t-b[0])/span)
  return mix(b[c],d[c],u*u*(3-2*u))+span*u*(1-u)*
    ((1-u)*(d[c]-a[c])/(d[0]-a[0])-u*(e[c]-b[c])/(e[0]-b[0]))
}
function lathe(d:Draw,n:number,m:number,place:Cloth,dye:Dye){
  const base=d.count
  for(let j=0;j<=m;j++)for(let i=0;i<n;i++){
    const a=i*TAU/n,v=j/m
    d.add(place(a,v),dye(a,v),i/n,v)
    if(j){
      const b=base+(j-1)*n,l=b+i,r=b+(i+1)%n
      d.quad(l,r,r+n,l+n)
    }
  }
}
function stitch(d:Draw,fn:(t:number)=>Vector3,n:number,gauge:number,tone:Hue,side=5){
  const path=Array.from({length:n+1},(_,i)=>fn(i/n))
  d.stroke(path,gauge,tone,side,n,1,path[0].distanceToSquared(path[n])>1e-14)
}

export function estuary(spec:Jacket){
  const {g,f,hip,chest,neck,ribs,sleeves}=spec
  const k=f.scale,H=(f.head-f.hip)/k,W=f.waist/k-.03,X=f.chest/k
  const point=(x:number,y:number,z:number)=>V(x,y+(H-.56)*smooth(.218,.56,y),z).multiplyScalar(k)
  const dress:Influence=(x,y,z)=>{
    const p=y/k
    if(p<.265)return [hip,chest,smooth(.055,.265,p)]
    const carry=.39+.226*smooth(X-.035,X+.02,abs(x)/k)
    const cap=carry*smooth(.244,H-.096,p)*smooth(.55,1.1,abs(x)/f.chest)*(1-smooth(.06,.153,abs(z)/k))
    return [chest,ribs,(1-cap)*smooth(.265,.324,p),sleeves[x>0?1:0].cap,cap]
  }
  const body:Row[]=[
    [.145,W+.005,.081,0,.62],[.164,W+.007,.082,0,.71],[.19,W+.01,.086,0,.98],
    [.205,W+.02,.098,.001,1.01],[.234,W+.017,.097,.001,.92],[.284,W+.022,.106,.003,1],
    [.338,X-.024,.116,.008,1],[.38,X-.016,.119,.011,1],[.425,X-.008,.114,.01,.98],
    [.461,X-.004,.105,.006,.97],[.477,X-.005,.101,.006,.93],[.487,X-.011,.093,.005,.9],
    [.497,X-.027,.083,.004,.87],[.506,.119,.077,0,.78],
    [.522,.061,.059,-.002,.69]
  ]
  const shirt:Cloth=(a,v,h=0)=>{
    const y=mix(.145,.522,v),p=y-.214+.014*sin(3*a+.7)
    const r=h+(.0047*sin(9*a+.63)+.0027*sin(14*a+y*7.5))*bell((y-.219)/.064)
      +.0024*bell((p-.04)/.023)-.0037*bell((p-.003)/.013)
    const head=smooth(.37,.475,y)*smooth(.528,.468,y)*abs(sin(a))**5
    return point((field(body,y,1)+r+.015*head)*sin(a),y+.009*head,(field(body,y,2)+r+.017*head)*cos(a)+field(body,y,3))
  }
  g.stock('skin').piece(hip,d=>{
    lathe(d,32,12,(a,v)=>{
      const r=.043+.014*(1-v)**3+.01*v**3
      return point(r*sin(a),.503+.134*v,-.004+cos(a)*(r+.003))
    },(a,v)=>tint(f.skin,.66+.278*bell((v-.47)/.28)-.058*max(0,-cos(a))))
  },(_x,y)=>[chest,neck,smooth(H-.03,H+.058,y/k)])
  g.stock('cloth').piece(hip,d=>{
    const course=(v:number)=>1-(1-v)**1.36
    lathe(d,64,37,(a,v)=>shirt(a,course(v)),(a,v)=>tint(f.scarf,field(body,mix(.145,.522,course(v)),4)*
      (1-.278*smooth(.35,.9,course(v))-.119*abs(sin(a))**3)))
  },dress)
  const sash:Cloth=(a,v,h=0)=>point((W+.017+h)*sin(a),.125+v*.065,(.094+h)*cos(a))
  mantle(spec,point,dress,shirt,sash)
  g.stock('cloth')
}

// A turned edge is part of the same garment. Tiny returns on both faces
// round the highlight without introducing a second floating trim shell.
function panel(d:Draw,n:number,m:number,p:Cloth,shade:Dye,lining:Dye,h:number,reverse=false){
  const path:number[]=[]
  for(let i=0;i<n;i++)path.push(i)
  for(let i=0;i<m;i++)path.push(i*(n+1)+n)
  for(let i=n;i>0;i--)path.push(m*(n+1)+i)
  for(let i=m;i>0;i--)path.push(i*(n+1))
  const face=(front:boolean)=>{
    const base=d.sheet(n,m,(u,v)=>p(u,v,front?h:0),front?shade:lining,undefined,front===reverse)
    return path.map(i=>i+base)
  }
  const under=face(false),outer=face(true)
  for(let i=0;i<path.length;i++){
    const j=(i+1)%path.length
    if(reverse)d.quad(outer[i],outer[j],under[j],under[i])
    else d.quad(under[i],under[j],outer[j],outer[i])
  }
}

// The shoulder line sits high under a folded collar. At the hem the lower
// two leaf tips turn away from the chest. Their ribs widen with each breath.
type Position=(x:number,y:number,z:number)=>Vector3
function mantle(spec:Jacket,point:Position,dress:Influence,shirt:Cloth,sash:Cloth){
  const {g,f,hip,sleeves,ribs,chest}=spec
  const k=f.scale,H=(f.head-f.hip)/k,X=f.chest/k
  const lagoon=col(f.coat),pearl=col(f.scarf)
  const deep=col(lagoon).lerp(col(ink),.64),blade=col(lagoon).lerp(col(foam),.12)
  const seam=col(lagoon).lerp(col(foam),.54)
  const backtone=col(pearl).lerp(col(lagoon),.48)
  // Stay close to the blouse at the armhole. Blending each layer through
  // the same clavicle field keeps the linings together when the arm lifts.
  const stitchwork:Influence=(x,y,z)=>{
    const side=sleeves[x>0?1:0],out=abs(x)/k
    const share=smooth(.55,1.1,out/X)*(1-smooth(.06,.153,abs(z)/k))
    const reach=smooth(H+.026,H-.17,y/k)
    const lift=.389*share*smooth(.244,H-.096,y/k)
    const sleeve=min(lift,.037*share*(.38+.62*reach))
    const fold=lift-sleeve
    const rest=1-sleeve-fold
    return [chest,ribs,rest*.955,side.cap,fold,side.shoulder,sleeve]
  }
  // A shaped shoulder dart, open above the sleeve head. Follow the
  // collar bone from the stand down towards each armhole. The bias lies
  // closer to the shirt as it turns around the back of the shoulder.
  const drape:Row[]=[
    [.2,X-.017,.115,.002,.91],[.27,X-.011,.124,.003,.97],
    [.337,X-.002,.133,.006,1],[.388,X-.004,.135,.01,1],
    [.436,X+.004,.129,.008,.97],[.476,X+.008,.117,.006,.93],
    [.501,X+.004,.105,.003,.89],[.522,X-.018,.094,0,.8],
    [.537,X-.047,.081,-.001,.69],[.546,.098,.068,-.002,.57],[.55,.066,.062,-.004,.44]
  ]
  const flare=(a:number,y:number,h=0)=>{
    const low=smooth(.49,.302,y)
    const t=a+.69*(y-.451)
    const nip=bell(dist(t,-.692)/.111)+bell(dist(t,-2.684)/.15)+bell(dist(t,1.035)/.128)
    const wave=.0033*sin(7*t+1.2)+.0015*sin(13*t-.4)-.0056*nip
    const lift=smooth(.421,.544,y)
    const r=.55*h*(1-.63*lift)+wave*(.23+.861*low)
    const w=field(drape,y,1)+r,z=field(drape,y,2)+r
    const start=.011*smooth(.464,.55,y)+.004*smooth(.365,.513,y)*abs(sin(a))**2
    return point(w*sin(a),y-start+.42*h*lift,z*cos(a)+field(drape,y,3))
  }
  const scye=(a:number)=>.534-.228*cos(a)**4
  const drop=(a:number)=>{
    const back=bell(dist(a,-2.8)/.72)
    const bias=.432+.018*sin(a+.013)-.136*back-.136*bell(dist(a,-.483)/.582)
        +.009*sin(a*4+.577)-.039*bell(dist(a,1.295)/.57)
    return (bias+scye(a)+Math.hypot(bias-scye(a),.023))*.5
  }
  const lap:Cloth=(u,v,h=0)=>{
    const a=mix(-3.599+.182*v,.487+.197*v,u)
    const scallop=.009*sin(PI*u*8)*sin(PI*u)**2*cos(a)**2
    const end=drop(a)+scallop+.014*pow(u,11)
    return flare(a,mix(end,.55,v),h)
  }
  const short:Cloth=(u,v,h=0)=>{
    const a=mix(.267+.177*v,2.919+.239*v,u)
    return flare(a,mix(drop(a)+.004+.009*pow(u,8)-.014*bell((u-.704)/.135),.55,v),h-.0079)
  }
  const capeColour=(u:number,v:number)=>{
    const fold=.963+.053*sin(26*u+v*2)-.079*bell((v-.066)/.036)
    return tint(deep.clone().lerp(lagoon,smooth(0,.873,v)),fold*(1.046-.173*v**16))
  }
  const lining=(u:number,v:number)=>tint(backtone,.742-.138*v+.061*cos(13*u+v))
  for(const [shape,n] of [[short,40],[lap,64]] as const){
    g.stock('cloth').piece(hip,d=>{
      panel(d,n,23,shape,capeColour,lining,.0054)
    },stitchwork)
  }
  // At a distance each fin reads as a single value. The small chevrons
  // emerge only at the second vein, just inside the sun-bleached margins.
  const fin=(layer:number):Cloth=>(u,v,h=0)=>{
    const other=layer===1
    const a=mix(other?-3.182:-2.331,.384+.221*v,u)+.134*(1-v)*sin(PI*u)
    const pointAt=other?.471:.506
    const spread=Math.sqrt(.013+((u-pointAt)*2)**2)
    const y=(other?.456:.418)+.078*spread-(other?.07:.112)*bell((u-pointAt)*3.41)
      -(other?.004*smooth(.89,1,u):0)
    const bend=.009*bell((v-.392)/.314)*sin(PI*u)+.0013*sin(19*u+v*4.4)
    return flare(a,mix(max(y,.531+.005*layer-.198*cos(a)**4),.546,v),.011+.013*layer+h+.39*bend+.002*smooth(.66,1,v))
  }
  for(const index of [0,1]){
    const shape=fin(index),n=index?54:48
    g.stock('cloth').piece(hip,d=>{
      const c=(u:number,v:number)=>tint((index?blade:lagoon),(.77+.35*smooth(.008,.274,v))*
        (1-.11*bell((u-.441)*11)+.038*sin(21*u+v*2)))
      panel(d,n,16,shape,c,(u,v)=>tint(pearl,.73+.147*v),.0052)
    },stitchwork)
  }
  // Bind the painted veins to the piecewise-linear shell. The seam follows
  // the original diagonal even when a panel folds sharply at the shoulder.
  function surface(fn:Cloth,n:number,m:number,height:number):Cloth{
    const grid=Array.from({length:(n+1)*(m+1)},(_,i)=>{
      const u=i%(n+1)/n,v=Math.floor(i/(n+1))/m
      const p=fn(u,v,height)
      const off=fn(u,v,height+.01).sub(p).multiplyScalar(100)
      return (h:number)=>p.clone().addScaledVector(off,h)
    })
    return (u,v,h=0)=>{
      const a=clamp(u)*n,b=clamp(v)*m,i=min(n-1,Math.floor(a)),j=min(m-1,Math.floor(b))
      const q=i+(n+1)*j,x=a-i,y=b-j
      const z=x+y<=1
      const p=grid[z?q:q+n+2](h).multiplyScalar(abs(1-x-y))
      p.addScaledVector(grid[q+1](h),z?x:1-y)
      return p.addScaledVector(grid[q+n+1](h),z?y:1-x)
    }
  }
  const upper=surface(fin(1),54,16,.0052)
  const under=surface(lap,64,23,.0054)
  const fair=surface(short,40,23,.0054)
  const line=col(f.coat).lerp(col(foam),.31)
  for(const [shape,steps] of [[under,64],[fair,40],[surface(fin(0),48,16,.0052),48],[upper,54]] as const){
    g.stock('cloth').piece(hip,d=>{
      const hem=(u:number,v:number)=>shape(u,.009+.038*v,.00112)
      d.sheet(steps*2,2,hem,(u,v)=>tint(v<.3?pearl:seam,.872+.152*v))
      stitch(d,t=>shape(t,shape===under?.014:.009,-.00019),steps,.00232*k,pearl,7)
      stitch(d,t=>shape(t,.079,.00058),steps*2,.00081*k,line)
      for(const end of [0,1])stitch(d,t=>shape(end,.013+.758*t,-.00074),17,.00168*k,line)
    },stitchwork)
  }
  // Shorecraft sign. The longest filament is the stem. Smaller translucent
  // sails sprout in alternating pairs and taper to individual pigment tips.
  const embroider=(d:Draw,p:Cloth,start:number,end:number,low:number,high:number,count:number)=>{
    const u=(x:number)=>mix(start,end,x)
    const v=(x:number)=>mix(low,high,x)+.085*sin(x*PI*1.23)
    const thread=col(line).lerp(col(glint),.396)
    const vein=(t:number)=>p(u(t),v(t),.00038)
    stitch(d,vein,Math.round(92*abs(end-start)),.00118*k,thread)
    for(let i=0;i<count;i++){
      const root=(i+.4)/(count+1)
      for(const side of [-1,1]){
        const fall=side===1?1:.64
        const shift=root+.058*side
        const bend=fall*(.217+.058*sin(i*2.37))
        const dye=side===1?line:col(lagoon).lerp(col(foam),.228)
        d.sheet(13,4,(t,b)=>{
          const w=(b-.5)*sin(.046+t*(PI-.083))**.8
          const tx=shift+.182*t+.035*sin(t*PI)-.104*w
          const ty=side*(bend*t**1.52+.042*t+.083*w)
          return p(u(tx),v(tx)+ty,.00076+.00053*sin(PI*b))
        },(t,b)=>tint(dye,.926+.091*t+.117*sin(PI*b)),undefined,side*(end-start)<0)
      }
    }
  }
  g.stock('cloth').piece(hip,d=>{
    embroider(d,upper,.868,.456,.181,.367,4)
    embroider(d,under,.137,.355,.239,.392,3)
    embroider(d,fair,.724,.481,.231,.344,2)
  },stitchwork)
  g.stock('metal').piece(hip,d=>{
    for(const [u,v,s] of [[.582,.202,.0027],[.616,.164,.0022],[.668,.143,.00177],
        [.791,.595,.00285],[.774,.633,.00225],[.735,.638,.00186]]){
      stud(d,upper,u,v,.00031,s*k,glint,8)
    }
  },stitchwork)
  collar(spec,point,dress)
  clasp(spec,dress,flare,shirt)
  apron(spec,dress,shirt,sash)
}

// The keeper's fastener is a whorl from a tiny tide shell. Seven
// scallops fold around a pomegranate pearl. A rib continues down into a
// pierced keeper and a pair of plaited ends. These are all solid surfaces.
function clasp({g,f,hip}:Jacket,dress:Influence,flare:Cloth,shirt:Cloth){
  const k=f.scale,a=.268,y=.451
  const pin=flare(a,y,.022)
  const x=flare(a+.009,y).sub(flare(a-.009,y)).normalize()
  const n=x.clone().cross(flare(a,y+.004).sub(flare(a,y-.004))).normalize()
  if(n.z<0)n.negate()
  const up=n.clone().cross(x)
  const local:Cloth=(u,v,h=0)=>pin.clone().addScaledVector(x,k*u)
    .addScaledVector(up,k*v).addScaledVector(n,k*h)
  const whirl=(theta:number,v:number,h=0)=>{
    const b=theta+v*.383
    const r=.013+v*(.028+.0026*cos(7*theta+.49)-.005*sin(theta-.8))
    const ridge=.0023*cos(7*theta+.49)*sin(v*PI)
    return local(r*cos(b),r*sin(b),.017-.009*v+ridge+h)
  }
  g.stock('metal').piece(hip,d=>{
    const stages=[[-.009,.014],[-.007,.017],[-.004,.022],[.004,.028],[.008,.033],[.011,.031]]
    lathe(d,28,5,(t,v)=>{
      const [lift,r]=stages[Math.round(v*5)]
      return local(r*cos(t),r*sin(t),lift)
    },(t,v)=>tint(copper,.63+.271*v+.082*sin(t)))
    // The spiral ribs are embossed into the flange.
    lathe(d,70,8,whirl,(t,v)=>{
      const g=.43+.57*cos(7*t+.49)
      return tint(g>.32?brass:copper,.98+.21*g+.164*sin(v*PI))
    })
    lathe(d,70,4,(t,v)=>whirl(t,1-.526*(1-v),-.0085*(1-v)),(t,v)=>tint(copper,.557+.316*v))
    stitch(d,t=>whirl(t*TAU,.984,.0007),83,.0017*k,glint,6)
    for(let j=0;j<7;j++)stitch(d,t=>whirl((j*TAU-.49)/7,.188+.63*t,.0008),6,.00118*k,glint)
    d.ring(local(0,0,.021),n,.018*k,.0031*k,ink,26,7)
    stud(d,local,0,0,.021,.0167*k,coral,25)
    d.ring(local(.008,-.038,.008),n,.0113*k,.0026*k,brass,15,7)
  },dress)
  // Each plait falls from the ring to a different point on the blouse.
  // The brass tips follow the chest fit even on a deep or narrow torso.
  const ends=[shirt(.31,(.31-.145)/.377,.018),shirt(.56,(.28-.145)/.377,.018)]
  const anchor=(s:number,t:number)=>local(.008+s*.003,-.047,.008)
    .lerp(ends[s<0?0:1],t).addScaledVector(x,s*.011*k*sin(PI*t)+.004*k*sin(TAU*t))
    .addScaledVector(n,.011*k*sin(PI*t))
  g.stock('webbing').piece(hip,d=>{
    for(const s of [-1,1]){
      stitch(d,t=>anchor(s,t),17,.0036*k,coral,7)
      stitch(d,t=>anchor(s,t).addScaledVector(n,.0031*k),17,.00094*k,tint(coral,1.53))
    }
    d.ring(local(.009,-.053,.007),up,.0061*k,.0024*k,coral,14,6)
  },dress)
  g.stock('metal').piece(hip,d=>{
    for(const s of [-1,1]){
      const b=anchor(s,1),path=anchor(s,.903).sub(b).normalize(),dir=path.clone().cross(x).normalize()
      const bead=[[.002,-.009],[.006,-.006],[.007,-.002],[.005,.003],[.007,.008],[.0055,.012]]
      lathe(d,14,5,(t,v)=>{
        const [r,h]=bead[Math.round(v*5)]
        return b.clone().addScaledVector(dir,k*r*sin(t)).addScaledVector(x,k*r*cos(t)).addScaledVector(path,h*k)
      },(a,v)=>v<.395?brass:v<.641?copper:glint)
    }
  },dress)
}

function collar(spec:Jacket,point:Position,dress:Influence){
  const {g,f,hip}=spec,k=f.scale
  const lip=(a:number)=>.579-.009*sin(a)-.036*max(0,cos(a))-.008*max(0,-cos(a))
  const shell:Cloth=(a,v,h=0)=>{
    const r=.0575+.009*(1-v)**2+(.010-.002*cos(a))*v**2+.0014*cos(3*a+.43)+h
    return point(r*sin(a),mix(.523,lip(a),v),r*cos(a)-.002)
  }
  const storm:Cloth=(u,v,h=0)=>{
    const a=mix(-2.528+.119*v,.722+.093*v,u)
    const end=lip(a)-.003-.005*pow(u,8)
    const crimp=.0037*sin(u*6+.13)
    const r=.074+.004*v+.007*bell((v-.211)/.31)-.004*cos(a)+crimp+h
    const y=mix(.523-.014*pow(u,6),end+.008*bell((u-.241)/.321),v)
    return point(r*sin(a),y,r*cos(a))
  }
  const sea=col(f.coat).lerp(col(ink),.417)
  g.stock('cloth').piece(hip,d=>{
    lathe(d,58,11,shell,(a,v)=>tint(indigo,.781+.189*v))
    lathe(d,58,7,(a,v)=>shell(-a,.083+.917*v,-.005),(a,v)=>tint(f.scarf,.526+.242*v))
    lathe(d,58,4,(a,v)=>shell(a,1,-.005*v).add(V(0,.0023*k*sin(v*PI),0)),
      (a,v)=>tint(f.scarf,.816+.338*sin(v*PI)))
    panel(d,45,11,storm,(u,v)=>tint(sea,.754+.33*v),(u,v)=>tint(f.scarf,.85-.272*v),.004)
    // Turn the facing back into the stand. Seen from above the lining
    // spans the fold, concealing the ends of the four sailfin panels.
    d.sheet(45,5,(u,t)=>{
      const a=mix(-2.409,.815,u)
      const p=storm(u,.978,.0007).lerp(shell(a,.879,.0011),t)
      p.y-=k*.005*sin(PI*t)
      return p
    },(u,t)=>tint(indigo,.84-.28*sin(PI*t)))
    stitch(d,t=>storm(t,.963,.0041),52,.0026*k,coral,7)
    stitch(d,t=>storm(t,.864,.0044),52,.00091*k,brass)
  },dress)
}

// Blouse fastens down the bias. Its three little frogs emerge from the
// same moving placket. The sash above the breeches has an actual top fold.
function apron({g,f,hip}:Jacket,dress:Influence,shirt:Cloth,sash:Cloth){
  const k=f.scale,cream=col(f.scarf),sea=col(f.coat)
  const bisque=cream.clone().multiply(col(0xd8c4a0))
  const binding=sea.clone().lerp(col(indigo),.43)
  const overlap:Cloth=(u,v,h=0)=>{
    const a=.013+.325*v**1.32+.042*sin(v*5.6)+.167*(u-.5)
    return shirt(a,.121+.652*v,h+.0011)
  }
  g.stock('cloth').piece(hip,d=>{
    panel(d,6,29,overlap,(u,v)=>tint(cream,.922+.107*sin(PI*u)),()=>bisque,.0028)
    for(const s of [0,1]){
      stitch(d,t=>overlap(s,.016+.859*t,.0032),36,.0015*k,bisque)
      stitch(d,t=>overlap(.079+.842*s,.01+.682*t,.0032),32,.00077*k,tint(cream,1.112))
    }
    for(const s of [-1,1]){
      const dart=(t:number)=>shirt(PI+s*(.522+.385*t-.113*sin(PI*t)),.11+.679*t,.00111)
      stitch(d,dart,31,.00128*k,bisque)
      stitch(d,t=>shirt(s*(.823-.113*sin(PI*t)),.112+.611*t,.00066),31,.00098*k,bisque)
    }
  },dress)
  // The buttons are attached to the deep side of each loop. A separate
  // raised silk eye weaves under them to catch the moving highlight.
  const closures=[.182,.323,.46]
  g.stock('webbing').piece(hip,d=>{
    for(const v of closures){
      stitch(d,t=>overlap(.44-.72*sin(t*PI),v+.023*cos(t*PI),.0046),13,.00191*k,binding,6)
      stitch(d,t=>overlap(.42+.712*t,v,.0049),7,.0022*k,binding)
    }
  },dress)
  g.stock('metal').piece(hip,d=>{
    for(const v of closures)stud(d,overlap,.538,v,.0055,.0066*k,indigo)
  },dress)
  const roll:Cloth=(a,v,h=0)=>sash(a,.013+.97*v,.0014+h+.0017*sin(v*PI*3+.4*sin(2*a)))
  g.stock('cloth').piece(hip,d=>{
    lathe(d,70,18,roll,(a,v)=>tint(indigo,.716+.218*sin(v*10+.4*sin(a*2))+.089*cos(a)))
    for(const j of [0,1]){
      lathe(d,70,5,(a,v)=>sash(j?a:-a,j,.0023-.02*v).add(V(0,k*(j?1:-1)*.0029*sin(v*PI),0)),
        (a,v)=>tint(binding,.859-.375*v))
      stitch(d,t=>sash(t*TAU,j,.00156),79,.0028*k,binding,7)
      stitch(d,t=>roll(t*TAU,.074+.852*j,.00073),80,.0011*k,glint)
    }
  },dress)
  const tie:Cloth=(a,v,h=0)=>{
    const knot=bell(dist(a,-.315)/.361)
    const y=.47+.071*sin(3*a+.94)+.073*cos(2*a)+.32*(v-.5)*(1-.417*knot)
    return roll(a,y,h+.0028+.0013*sin(v*PI))
  }
  g.stock('webbing').piece(hip,d=>{
    lathe(d,90,8,tie,(a,v)=>tint(coral,.899+.132*sin(a*3+.19)+.164*sin(v*PI)))
    for(const v of [.096,.91])stitch(d,t=>tie(t*TAU,v,.00064),96,.0012*k,tint(coral,1.272),5)
    stitch(d,t=>tie(t*TAU,.537+.134*sin(t*TAU*22),.00064),164,.00083*k,copper)
  },dress)
  const clasp:Cloth=(u,v,h=0)=>sash(-.311+.122*u,.506+.322*v,h+.0081)
  g.stock('webbing').piece(hip,d=>{
    for(const s of [1,-1]){
      stitch(d,t=>clasp(s*(.097+1.652*sin(PI*t)**2),.452*sin(TAU*t)+s*.052+.126*cos(PI*t),
        .003+.002*sin(t*PI)),24,.00462*k,coral,7)
      stitch(d,t=>clasp(s*(.052+1.033*sin(PI*t)**2),.249*sin(TAU*t)+s*.069+.107*cos(PI*t),
        .0058+.0021*sin(t*PI)),22,.00238*k,tint(coral,1.239),6)
    }
  },dress)
  g.stock('metal').piece(hip,d=>{
    stitch(d,t=>clasp(.185*cos(PI*t),1.169*(t*2-1),.0073),13,.0036*k,brass,8)
    stud(d,clasp,0,0,.008,.0107*k,sea)
    for(const s of [-1,1])stud(d,clasp,-s*.185,1.05*s,.0067,.0049*k,brass,10)
  },dress)
}


// Beaten shell. Build the pin and flared rim about the local cloth tangent,
// then close the top with a single fan. The axis enters the fabric below.
function stud(d:Draw,p:Cloth,u:number,v:number,h:number,r:number,glass:Hue=glint,res=14){
  const seat=p(u,v,h)
  const along=p(u+.001,v,h).sub(p(u-.001,v,h)).normalize()
  const axis=V().crossVectors(along,p(u,v+.001,h).sub(p(u,v-.001,h)))
  axis.normalize()
  if(axis.dot(p(u,v,h+.001).sub(seat))<0)axis.negate()
  const cross=axis.clone().cross(along).normalize()
  const profile:[number,number,Hue][]=[
    [.57,-.28,copper],[.951,.08,brass],[1,.19,glint],[.91,.29,brass],
    [.69,.32,copper],[.59,.32,glass],[.49,.415,glass],[.272,.489,tint(glass,1.25)]
  ]
  const make=(x:number,y:number,z:number)=>seat.clone().addScaledVector(along,x*r)
    .addScaledVector(cross,y*r).addScaledVector(axis,z*r)
  lathe(d,res,profile.length-1,(a,v)=>{
    const [w,z]=profile[Math.round(v*(profile.length-1))]
    return make(w*cos(a),w*sin(a),z)
  },(a,v)=>profile[Math.round(v*(profile.length-1))][2])
  const i=d.add(make(0,0,.527),tint(glass,1.47),.5,.5)
  for(let j=0;j<res;j++)d.indices.push(i-res+j,i-res+(j+1)%res,i)
}

// Bias-cut sleeves. Gentle transverse folds grow deeper towards the wrist,
// with narrow gathers held under a pair of folded cuffs.
const arms:Row[]=[
  [.074,.029,.034,.000,.54],[.093,.036,.04,.001,.74],[.099,.038,.043,.001,.84],
  [.111,.04,.042,-.001,.948],[.135,.043,.045,-.002,.995],[.153,.047,.05,-.001,.979],
  [.171,.052,.054,-.003,.912],[.178,.052,.054,-.003,.931],[.192,.056,.058,-.003,1.009],
  [.213,.056,.058,-.002,.971],[.237,.05,.053,-.002,.811],[.244,.05,.053,-.001,.866],
  [.258,.054,.057,-.001,1.012],[.293,.053,.056,-.001,.914],[.325,.057,.061,-.001,.976],
  [.363,.057,.062,.002,1],[.451,.064,.066,0,1],[.519,.065,.067,0,.967],
  [.54,.062,.068,0,.96],[.55,.059,.067,0,.984],[.554,.057,.068,0,.747],
  [.558,.056,.068,0,.96],[.575,.047,.067,.001,.939],[.591,.035,.058,.002,.91],
  [.608,.02,.045,.004,.82],[.619,.008,.033,.005,.71]
]
export function estuarySleeve(spec:Sleeve){
  const {g,f,s,wrist,shoulder,elbow,rig}=spec
  const k=f.scale,arm=f.arm/.567
  const ivory=col(f.scarf), lagoon=col(f.coat)
  const crease=ivory.clone().multiply(col(0xe7dbd2))
  const tailor=sleeveFold(spec,(x,y,z)=>{
    const t=(y/arm-.266)/.128
    if(t<=-1)return rig.jacket(x,y,z)
    if(t>=1){
      // Carry the outside of the sleeve with the lifted arm, easing the
      // inside into the slower shoulder cap a little earlier.
      const over=smooth(.396,.589+.13*s*x/k,y/arm)
      return [shoulder,rig.cap,.46*over]
    }
    const edge=t*(1.092-.092*t*t)
    const cushion=.018*(1-edge*edge)**2
    return [rig.hinge,elbow,(1-edge)**2*.25-cushion,shoulder,(1+edge)**2*.25-cushion]
  })
  // Place the release of each gather at the same height as the
  // sloping cuff, including on a shorter forearm. The trim and its
  // lining follow this edge while the loose silk falls over the seam.
  const cuffRise=(a:number)=>.0036*sin(a)*s+.0025*cos(2*a-.33)
  const silk:Cloth=(a,y,h=0)=>{
    const x=sin(a),z=cos(a)
    // The three rows at the inset hold a raised lip and its narrow shadow.
    // Slant them together so the seam follows the crown as the arm lifts.
    if(y>.4){
      const course=y-.554
      y+=(.017*s*x-.004*z)*bell(course/.044)
      h+=.0015*bell((course+.004)/.003)-.001*bell(course/.003)
    }
    const elbow=bell((y-.264)/.09)
    // Ease the silk along the bias above the band, letting the fuller
    // fold return at the elbow without a second puff over the wrist.
    const ease=smooth(.137,.171,y)
    const shifts=(.023*x-.011*z+.009*cos(2*a+.12*s))*(.48+.52*ease)
    const ruck=(.0031*sin(8*a+y*14+s*.39)+.0024*cos(13*a-y*3))*(.17+.83*ease)
    const crease=y-.312-.028*z+.012*x
    const drape=.0021*sin(4*a+7*y)*bell((y-.32)/.21)
      +(.0037*bell((crease-.015)/.017)-.006*bell(crease/.013))*max(0,z)
    const dy=shifts*bell((y-.178)/.044)+elbow*(.018*z+.011*sin(2*a-.4)-.013*x)
      +(.0007+.0019*ease)*sin(6*a-.415)*bell((y-.114)/.042)
    const bias=y-.164-.014*x+s*.007*z
    const fold=h+drape+ruck*bell((y-.118)/.066)
      +(.0018*bell((bias-.014)/.018)-.0015*bell(bias/.012))*(1-ease)
    const slip=smooth(.099,.14,y)
    const X=field(arms,y,1)+fold*slip,Z=field(arms,y,2)+fold*slip
    const inner=.008*bell((y-.237)/.104)*smooth(.04,-.89,s*x)
    // Ease over the upper arm, then turn the sleeve head under the shirt.
    const inset=.026*smooth(.514,.619,y)-.002*smooth(.348,.436,y)*smooth(.525,.436,y)
    const rise=.005*smooth(.493,.579,y)+.009*bell((y-.589)/.026)-.014*smooth(.461,.619,y)*(1-s*x)
    const join=(.091+cuffRise(a))*k
    const height=mix(join+(y-.099)*arm,(y+dy+rise)*arm,slip)
    return V(k*(X*x+s*(.002+inner-inset)*slip),
      height,k*(Z*z+field(arms,y,3)*slip))
  }
  g.stock('skin').piece(wrist,d=>{
    lathe(d,30,6,(a,v)=>V((.0208+.006*v)*sin(a),.0065+.071*v,(.0246+.007*v)*cos(a)).multiplyScalar(k),
      (a,v)=>tint(f.skin,1.005-.44*smooth(.12,.51,v)))
  },rig.skin)
  g.stock('cloth').piece(wrist,d=>{
    const rows:number[]=[]
    for(let i=1;i<arms.length;i++){
      const a=arms[i-1][0],b=arms[i][0],n=Math.ceil((b-a)/.012)
      for(let j=0;j<n;j++)rows.push(mix(a,b,j/n))
    }
    rows.push(.619)
    const time=(v:number)=>rows[Math.round(v*(rows.length-1))]
    lathe(d,44,rows.length-1,(a,v)=>silk(a,time(v)),(a,v)=>{
      const y=time(v),t=field(arms,y,4)
      const cool=.168*smooth(.18,-.77,s*sin(a))+.091*smooth(.14,-.49,cos(a))
      const pull=(.048+.082*smooth(.155,.231,y))*bell((y-.108)/.046)*(.5+.5*sin(8*a+y*14+s*.39))
      return tint(crease.clone().lerp(ivory,smooth(.8,1.03,t)),t*(1.014-cool-pull))
    })
    stitch(d,u=>silk(PI+.142*sin(u*6),.112+.388*u,.00069),44,.00103*k,tint(crease,.86))
  },tailor)
  // The lower lip turns inside to the skin. A woven band has a shallow
  // curve aligned to the outside of the wrist, away from the palm pad.
  const cuff:Cloth=(a,v,h=0)=>{
    const y=.024+.067*v+cuffRise(a)
    const roll=.0017*bell((v-.911)/.12)+.0016*bell((v-.064)/.074)
    return V((.033+.007*v+roll+h)*sin(a),y,(.037+.008*v+roll+h)*cos(a)).multiplyScalar(k)
  }
  g.stock('knit').piece(wrist,d=>{
    lathe(d,48,15,cuff,(a,v)=>tint(indigo,.893+.124*cos(v*PI*5)-.148*cos(a*2)))
    lathe(d,48,4,(a,v)=>cuff(a,0,-.015*(1-v)-.0014*sin(PI*v)).add(V(0,-.0019*k*sin(PI*v),0)),
      (a,v)=>tint(ink,.617+.243*v))
    lathe(d,48,3,(a,v)=>cuff(a,v*.606,-.015+.0013*v),(a,v)=>tint(ink,.84-.243*v))
  },tailor)
  const band:Cloth=(a,v,h=0)=>cuff(a,.154+.603*v+.069*cos(2*a-s*.25),.0013+h)
  const bead:Cloth=(u,v,h=0)=>band(.94*s+.649*(u-.5),v,.002+h)
  g.stock('cloth').piece(wrist,d=>{
    lathe(d,48,5,band,(a,v)=>tint(lagoon,.822+.148*sin(PI*v)+.128*s*sin(a)))
    for(const v of [0,1])stitch(d,t=>band(t*TAU,v,.00058),40,.00125*k,glint)
    panel(d,7,8,bead,(u,v)=>tint(coral,.87+.138*sin(v*PI)),()=>copper,.0017)
  },tailor)
  g.stock('metal').piece(wrist,d=>stud(d,bead,.5,.5,.0014,.0112*k,ivory),tailor)
  g.stock('cloth')
}
