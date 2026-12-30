import * as T from 'three'
import {V,col,tint,type Draw,type Hue,type Tone} from './shape.ts'
import {clamp,mix,smooth,TAU} from './math.ts'
import type {Influence,Joint,Surface,Tailor} from './people.ts'
import type {Jacket,Sleeve} from './expedition.ts'

const {sin,cos,abs,max,min,sqrt,PI,exp,floor}=Math
const ink=0x35292d,web=0x40343a,selvedge=0x675355,under=0x38272a
const metal=0x847579,steel=0xb9a49a,tooth=0xedd6b0,tee=0x334650
const bell=(x:number,o:number,w:number)=>exp(-(((x-o)/w)**2))
const up=V(0,1,0),forward=V(0,0,1)
type SurfacePoint=(u:number,v:number)=>T.Vector3
type Line=(t:number)=>T.Vector3

// Pattern measurements use metres on the unit frame. Decorations are placed
// before fitting so skin weights follow exactly the same material underneath.
function tailor(g:Tailor,origin:Joint,k:number,weights:Influence){
  return (material:Surface,make:(d:Draw)=>void)=>{
    g.stock(material)
    g.piece(origin,d=>{
      const first=3*d.count
      make(d)
      for(let i=first;i<d.pos.length;i++)d.pos[i]*=k
    },weights)
  }
}
function fabric(d:Draw,n:number,m:number,fn:SurfacePoint,dye:Tone,s=1){
  d.sheet(n,m,fn,dye,undefined,s<0)
}
function seam(d:Draw,fn:Line,r:number,c:Hue,n=22){
  const p=Array.from({length:n+1},(_,i)=>fn(i/n))
  d.stroke(p,r,c,r>.00165?5:4,n)
}
// One common ring at the underarm. There is no doubled vertex or hard
// normal along the longitudinal seam where a cuff rolls into its lining.
function round(d:Draw,n:number,m:number,fn:SurfacePoint,dye:Tone){
  for(let j=0;j<=m;j++)for(let i=0;i<n;i++){
    const u=i/n,v=j/m,p=fn(u*TAU,v)
    const id=d.add(p,typeof dye==='function'?dye(u*TAU,v,p):dye,u,v)
    if(j){
      const next=i===n-1?id-n+1:id+1
      d.quad(id-n,next-n,next,id)
    }
  }
}
// Smooth cross-sections. Index the pattern rows instead of arc length to
// retain dense sampling round a turned hem and thinner sampling on flats.
function curve(rows:number[][],v:number){
  const f=clamp(v)*(rows.length-1),i=min(rows.length-2,floor(f)),t=f-i
  const a=rows[max(0,i-1)],b=rows[i],c=rows[i+1],d=rows[min(i+2,rows.length-1)]
  return b.map((y,k)=>y+.5*t*(c[k]-a[k]+t*(2*a[k]-5*y+4*c[k]-d[k]+t*(3*(y-c[k])+d[k]-a[k]))))
}
// Each bead and press stud has a single vertex at each pole. A collapsed
// latitude creates bad normals in the highlights of these tiny parts.
function stud(d:Draw,p:T.Vector3,r:[number,number,number],tone:Tone,n:number,m:number,q?:T.Quaternion){
  const vertex=(a:number,b:number)=>{
    const u=a/n,v=b/m,t=PI*(v-.5)
    const pos=V(sin(TAU*u)*cos(t)*r[0],sin(t)*r[1],cos(TAU*u)*cos(t)*r[2])
    if(q)pos.applyQuaternion(q)
    pos.add(p)
    return d.add(pos,typeof tone==='function'?tone(u,v,pos):tone,u,v)
  }
  const base=vertex(0,0),top=vertex(0,m)
  for(let j=1;j<m;j++)for(let i=0;i<n;i++){
    const k=vertex(i,j),l=i===n-1?k-n+1:k+1
    if(j===1)d.indices.push(base,l,k)
    else d.quad(k-n,l-n,l,k)
    if(j===m-1)d.indices.push(k,l,top)
  }
}
function popper(d:Draw,p:T.Vector3,n:T.Vector3,r=.007){
  n.normalize()
  const q=new T.Quaternion().setFromUnitVectors(forward,n)
  stud(d,p,[r*1.14,r*1.14,.0022],ink,14,5,q)
  stud(d,p.clone().addScaledVector(n,.0016),[r,r,.0024],steel,16,6,q)
  stud(d,p.clone().addScaledVector(n,.003),[r*.62,r*.62,.0015],metal,12,4,q)
}


// Wrist-local Y increases towards the shoulder. The loose cuff, elbow
// pleats and sleeve head are one turned surface across the armature hinge.
export function rainSleeve({g,s,f,shoulder,elbow,wrist,rig}:Sleeve){
  const k=f.scale,fore=(elbow.rest.y-wrist.rest.y)/k,full=f.arm/k
  const skin=tailor(g,wrist,k,(x,y,z)=>y>.178*k?[elbow,elbow,0]:rig.skin(x,y,z))
  // Share the elbow fold over the full roll. The short skin crease
  // alone would crush the much larger cloth section on the inside bend.
  const fold=rig.hinge
  const cloth=tailor(g,wrist,k,(x,y,z)=>{
    const dy=y/k-fore
    if(dy>.134)return rig.sleeve(x,y-full*k,z)
    return dy<0?[elbow,fold,clamp(1+dy/.118)]:[fold,shoulder,clamp(dy/.134)]
  })
  const arm=[
    [.001,.02088,.02463],[.004,.02105,.02484],[.007,.02127,.02517],[.012,.02147,.02532],[.03,.0227,.0255],[.053,.024,.027],
    [.091,.0272,.031],[.143,.0344,.037],[.188,.038,.041],[fore-.032,.039,.042],
    [fore-.012,.039,.04],
  ]
  skin('skin',d=>{
    round(d,40,22,(a,v)=>{
      const [y,x,z]=curve(arm,v)
      const palm=smooth(.012,.108,y),flesh=bell(y,.177,.079)*smooth(.009,.045,y)
      const r=1+.043*flesh*cos(3*a+s*.55)+.038*palm*cos(2*a+s*1.2)
      return V(s*.002*flesh+r*x*sin(a),y,r*z*cos(a)-.001*flesh)
    },(a,v,p)=>{
      const shade=1-.44*smooth(fore-.101,fore-.022,p.y)-.09*smooth(-.3,.94,-cos(a))
      const wristTone=col(f.skin).multiply(new T.Color(1.009,.996,.999))
      const tone=tint(f.skin,shade).multiply(col(0xffffff).lerp(col(0xe99776),.29*bell(p.y,fore-.031,.076)))
      return wristTone.lerp(tone,smooth(.008,.045,p.y))
    })
  })
  if(s>0){
    // The jade cord sits on the left wrist. The radius joint follows the
    // forearm's twist independently of the fingers on the camera.
    skin('glass',d=>{
      const p=(a:number)=>V(.0299*sin(a),.047+.0013*sin(2*a+.44),.0329*cos(a))
      seam(d,t=>p(TAU*t),.0017,0x385553,28)
      const shades=[0x5fa599,0x43968c,0x71b6a4,0x578a83,0x69b6ac]
      for(let i=0;i<17;i++){
        const a=TAU*i/17,q=new T.Quaternion().setFromAxisAngle(up,a)
        const base=shades[(i+i*i+floor(i/3))%5]
        stud(d,p(a),[.00571,.0061+.00053*sin(i*12.7),.00581],
          (u,v)=>tint(base,.82+.48*v+.091*sin(u*14+v*5+i)),11,7,q)
      }
    })
  }

  // Y, width, depth, section tilt, dye value. The tucked lip has a
  // separate return underneath, seated against the exposed arm.
  const folds=[
    [fore-.018,.032,.034,.003,.41],[fore-.047,.045,.045,.006,.45],
    [fore-.062,.052,.054,.008,.68],[fore-.064,.065,.066,.008,.93],
    [fore-.056,.073,.075,.011,1.07],[fore-.036,.072,.076,.015,.86],
    [fore-.028,.067,.072,.018,.58],[fore-.031,.079,.086,.021,.9],
    [fore-.016,.088,.093,.023,1.1],[fore+.001,.084,.088,.022,.98],
    [fore+.018,.069,.077,.017,.59],[fore+.029,.077,.083,.011,.85],
    [fore+.045,.084,.087,.002,1.04],[fore+.064,.077,.083,-.008,1.01],
    [fore+.092,.068,.075,-.017,.69],[fore+.106,.071,.077,-.012,.94],
    [fore+.129,.082,.088,-.008,1.04],[fore+.154,.081,.085,.006,.97],
    [full-.085,.076,.077,.015,.86],[full-.048,.078,.081,.011,.99],
    [full-.013,.078,.076,.009,1],[full+.018,.068,.064,.006,1.03],
    [full+.039,.05,.05,.004,1],[full+.053,.023,.024,.001,.95],
    [full+.054,.002,.002,0,.93],
  ]
  const last=folds.length-1
  const crease=(a:number,v:number)=>{
    const lobe=sin(s*a-.58),returning=cos(s*a*2+.27)
    const u=v+.048*lobe+.013*returning
    const q=v-.016*lobe+.035*cos(s*a-.447)
    const top=v-.063*cos(s*a+1.42)
    const r=.124*bell(u,.531,.037)-.136*bell(u,.576,.028)
      +.073*bell(q,.468,.029)-.113*bell(q,.503,.021)
      -.094*bell(top,.69,.037)+.05*bell(top,.724,.052)
    const pinch=v+.063*sin(s*a-.918)+.059*cos(2*a+s*.87)
    return r+.084*bell(pinch,.641,.032)-.119*bell(pinch,.678,.023)
      -.057*bell(u,.361,.025)+.061*bell(u,.328,.029)
  }
  const shape=(a:number,v:number,lift=0)=>{
    const [y,x,z,tilt]=curve(folds,v)
    const cap=smooth(full-.074,full+.054,y)
    const t=(y-fore)/.17,underarm=smooth(-.29,-.97,s*sin(a))
    const roll=smooth(.019,.27,v)*(1-cap)
    const crush=cos(3*a+t*3.71-.81*s)+.512*sin(5*a-2.318*t)+.312*cos(8*a+1.912*t)
    const bend=smooth(.107,.396,v)*smooth(.84,.38,v)
    const r=1-.103*roll+.079*crush*roll-.127*underarm*roll+.053*sin(a*2+t*8)*bend+crease(a,v)
    const flare=s*.007*roll*(.63+.37*sin(t*8))
    const leeward=.0077*sin(2*a+3*t+s*.79)*roll
    return V((x*r+lift)*sin(a)-s*.032*cap+flare,
      y+tilt*cos(a+s*.96)+leeward,(z*r+lift)*cos(a)-.004*roll)
  }
  cloth('cloth',d=>{
    // Give the compression ridges between rows 10 and 16 an extra
    // sample each while keeping the cuff and shoulder rings aligned.
    const count=last*3+6
    const row=(u:number)=>{
      const j=u*count
      return (j<30?j/3:j<54?10+(j-30)/4:16+(j-54)/3)/last
    }
    round(d,56,count,(a,u)=>shape(a,row(u)),(a,u)=>{
      const v=row(u)
      const [y,,,,light]=curve(folds,v)
      const tension=(sin(a*3.09+s*1.3+(y-fore)*28)-.7*cos(a*5-(y-fore)*11))*.042
      const compression=.405*bell(v,.639+.071*sin(s*a+.8),.049)
      const rolled=.308*bell(v,.319-.041*cos(2*a+.37),.05)+.297*bell(v,.104,.038)
      const occlusion=1+tension-.369*smooth(-.15,-.94,s*sin(a))+crease(a,v)*2.73-compression-rolled
      const c=tint(v<.268?0xc8a780:f.coat,light*clamp(occlusion,.212,1.27))
      return c.multiply(col(0xffffff).lerp(col(0xcc8958),.41*smooth(.786,.384,light*occlusion)))
    })
    for(const [row,c] of [[4.15,.81],[7.47,1.09],[19.35,.738],[19.55,1.105]]){
      seam(d,t=>shape(t*TAU,row/last,.00064),.00091,tint(row<6?0x93603f:f.coat,c),56)
    }
    seam(d,t=>shape(s*1.61+.15*sin(t*4+s),mix(10,19.35,t)/last,.00039),.00084,tint(f.coat,.736),32)
  })
  g.stock('cloth')
}


export function raincoat({g,f,hip,neck,ribs,panels,sleeves}:Jacket){
  const k=f.scale,H=(f.head-f.hip)/k,W=f.chest/k,A=f.waist/k
  const tail=max(W+.022,.211),chest=W+.01,waist=max(A-.004,.166)
  const oldGold=tint(f.coat,.592)
  const draw=tailor(g,hip,k,(dx,dy,dz)=>{
    const x=dx/k,y=dy/k,z=dz/k
    if(y<.067){
      // Both thighs pull the hem, with a shared area across the back.
      const side=smooth(-.079,.079,x)
      const amount=(1-smooth(-.109,.067,y))*(.56+.44*smooth(-.131,.123,z))
      return [hip,panels[0],amount*(1-side),panels[1],amount*side]
    }
    const shoulder=smooth(H-.22,H-.076,y)*smooth(W*.635,W*1.139,abs(x))
    if(shoulder>0)return [ribs,sleeves[x>0?1:0].cap,.64*shoulder]
    return [hip,ribs,smooth(.073,.242,y)]
  })
  const throat=tailor(g,hip,k,(_x,dy)=>[ribs,neck,smooth(H-.068,H+.065,dy/k)])
  const neckline=(a:number)=>H-.063-.033*cos(a)-.007*cos(2*a-.29)
  throat('skin',d=>{
    const section=[
      [H-.139,.094,.066,.002],[H-.096,.071,.059,-.004],[H-.063,.057,.055,-.002],
      [H-.016,.046,.046,-.006],[H+.028,.044,.047,-.008],[H+.078,.044,.046,-.008]
    ]
    round(d,48,30,(a,t)=>{
      const [y,x,z,bias]=curve(section,t)
      const tendon=.0033*bell(abs(Math.atan2(sin(a),cos(a))),.26+1.5*t,.246)*sin(PI*t)
      return V((x+tendon)*sin(a),y,(z+tendon)*cos(a)+bias)
    },(a,v,p)=>{
      // The jaw projects more on the chin side. Keep a narrow warm
      // shadow against it and a quieter value around the neckband.
      const front=smooth(-.64,.63,cos(a))
      const ridge=H-.006-.018*front+.01*sin(2*a-.26)
      const cast=smooth(ridge-.012,ridge+.005,p.y)
      const tendon=bell(a,1.06,.37)*bell(p.y,H-.037,.036)
      const c=tint(f.skin,.996-.247*smooth(H-.057,H-.103,p.y)-.09*(1-cos(a))-.145*tendon)
      return c.multiply(col(0xffffff).lerp(col(0xbb845f),cast*(.645+.355*front)))
    })
  })
  draw('knit',d=>{
    const shirt=[
      [.047,waist-.008,.114,.006,.58],[.021,waist-.002,.121,.006,.72],
      [.018,waist+.004,.124,.006,.97],[.027,waist+.006,.124,.006,1.013],
      [.067,waist-.001,.118,.004,.968],[.115,waist-.013,.113,.007,.934],
      [.163,waist-.02,.112,.003,.927],[min(.222,H-.252),W-.022,.114,.004,.901],
      [min(.298,H-.208),W-.012,.115,.009,.992],[H-.157,W,.111,.01,1.031],
      [H-.109,W-.003,.101,.003,.999],[H-.072,.136,.083,.002,.951],
      [H-.049,.078,.068,.001,.806]
    ]
    const bunch=(a:number,y:number)=>{
      const w=y+.018*sin(a*2.1-.4)+.024*sin(a*1.23+9*y)
      return (.0083*sin(w*78)+.0071*cos(127*w+.8*a)+.0031*sin(w*191-1.37*a))*smooth(.021,.048,y)*smooth(.218,.123,y)
    }
    round(d,50,48,(a,v)=>{
      const [y,x,z,bias]=curve(shirt,v),q=bunch(a,y),t=smooth(.701,1,v)
      const neck=bell(y,H-.071-.027*cos(a+.14),.011)*cos(a)**2
      return V((x+q)*sin(a),y+t*(neckline(a)-H+.049)+.0053*sin(3*a+.44)*(1-t),(z+q-.005*neck)*cos(a)+bias)
    },(a,v,p)=>tint(tee,clamp(curve(shirt,v)[4]+bunch(a,p.y)*31+.067*sin(2*a+.05),.37,1.26)))
    const neckFold=[[0,.082,.072,.67],[.003,.084,.073,.983],[.011,.081,.072,1.034],
      [.017,.078,.07,1.12],[.021,.075,.068,1.13],[.02,.069,.059,.66],[.007,.054,.052,.41]]
    round(d,56,12,(a,v)=>{
      const [off,x,z]=curve(neckFold,v)
      return V(x*sin(a),neckline(a)+off-.002,z*cos(a)-.001)
    },(a,v)=>tint(tee,curve(neckFold,v)[3]*(.92+.088*cos(2*a))))
    seam(d,t=>V(.0832*sin(t*TAU),neckline(t*TAU)+.002,.0734*cos(t*TAU)-.001),.00107,tint(tee,.61),52)
  })


  // The front and back hem lengths, pocket placement, zipper and placket
  // share a single cut. Angles run from the opening to the spine.
  const opening=(y:number)=>.202+.434*smooth(.163,-.078,y)+.741*smooth(H-.22,H-.092,y)
  const hem=(a:number)=>-.102+.051*cos(a)+.007*sin(2*a+.12)
  const coat=(s:number,a:number,y:number,out=0)=>{
    const spread=smooth(.172,-.099,y),top=smooth(H-.136,H-.053,y)
    const belly=smooth(.132,.315,y)
    const ax=mix(mix(waist+.015,chest,belly),tail+.016,spread)-.035*top
    const az=mix(mix(.133,.139,belly),.17,spread)-.048*top
    const pleat=(.0036+.007*spread)*(.84*sin(7*a+3.57*y+s*.36)+.45*cos(11*a-8*y)+.311*sin(14*a+9.75*y))
    const tucked=.009*bell(y,.162+.034*sin(a*3.05+s),.021)*smooth(.674,1.52,a)
    const lift=bell(y,.132-.045*cos(2.1*a*s)-.06*sin(a*2),.033)
    const key=bell(y,.085-.063*cos(2*a+s),.019)
    const hipFold=(.008*sin(y*43+1.58*sin(a*4))+.0033*sin(y*91-2*a))*spread+.012*lift-.0064*key
    const ripple=(pleat+hipFold-tucked)*smooth(0,.74,a)*(1-.78*top)*smooth(PI,PI-.34,a)
    return V(s*(ax+ripple+out)*sin(a),y,(az+ripple+out)*cos(a)+.005*belly)
  }
  const edge=(s:number,y:number,o=0,q=0)=>coat(s,opening(y)+q,y,o)
  const skirtY=hem(opening(-.062))
  for(const s of [-1,1]){
    const side=(u:number,v:number,lift=0)=>{
      const a=mix(opening(mix(skirtY,H-.056,v)),PI,u)
      const y=mix(hem(a),H-.055-.018*cos(a),v)
      return coat(s,mix(opening(y),PI,u),y,lift)
    }
    draw('cloth',d=>{
      fabric(d,48,43,side,(u,v,p)=>{
        const q=sin(18*u+v*4+s*.36)*.06+.036*cos(29*u-5*v)
        const dark=.183*bell(p.y,.154+.033*sin(u*7+s),.016)*smooth(.21,.37,u)
        const cell=smooth(.64,.49,u)*smooth(.097,.153,p.y)
        const gather=bell(p.y,.081-.066*cos(5*u+s),.026)
        return tint(f.coat,.987+q*smooth(1,.882,u)-dark-.164*cell-.146*gather-.124*smooth(.195,.377,p.y))
      },s)
      // Darker return, visible when looking up at the hem.
      fabric(d,42,9,(u,v)=>{
        const [rise,lift]=curve([[0,0],[-.001,-.003],[.003,-.006],[.016,-.007],[.058,-.009],[.121,-.012]],v)
        return side(u,rise/(H-.055-hem(mix(opening(skirtY),PI,u))),lift)
      },(u,v)=>tint(f.coat,.98-.633*smooth(.04,.49,v)),-s)
      for(const [v,col] of [[.017,.747],[.02,1.138]])seam(d,t=>side(t,v,.0006),.00081,tint(f.coat,col),62)
      seam(d,t=>side(.49+.026*t,t,.0003),.0011,tint(f.coat,.62),48)
      const shade=s>0?.677:1.07
      seam(d,t=>side(s>0?1:.991,t*.474,.0008),.0012,tint(f.coat,shade),24)
      const fly=(v:number,w:number)=>{
        const y=mix(skirtY,H-.218,v)
        const [fold,raise]=curve([[.06,-.004],[-.018,-.006],[-.036,.0],[-.031,.006],[.005,.008],[.126,.005],[.156,.002]],w)
        return edge(s,y,raise,fold)
      }
      fabric(d,12,30,(u,v)=>fly(v,u),(u,v)=>tint(f.coat,.57+.451*smooth(.201,.58,u)),s)
      seam(d,t=>fly(t,.801),.00093,oldGold,43)
    })
    pocket(s,coat,draw,f.coat)
    zipper(s,y=>edge(s,y,.008,-.023),skirtY,H-.213,draw,f.coat)
  }
  vest(H,W,draw,f.scarf,coat)
  hood(H,draw,f.coat)
  g.stock('cloth')
}

type Maker=ReturnType<typeof tailor>
type Cut=(s:number,a:number,y:number,out?:number)=>T.Vector3


function pocket(s:number,coat:Cut,draw:Maker,gold:Hue){
  const pouch=(u:number,v:number,o=0)=>{
    const a=.752+.686*u+.057*(.5-v)
    const y=mix(-.034-.014*u+.012*abs(2*u-1)**7,.106+.006*u,v)
    const swell=(1-(2*u-1)**8)*(1-(2*v-1)**10)
    return coat(s,a,y,o+.002+.014*swell+.003*sin(u*6+v*4)*swell)
  }
  const flap=(u:number,v:number,o=0)=>{
    const a=.722+.741*u+.009*v-.026*abs(2*v-1)**5*(u-.5)
    const y=mix(.049+.011*abs(2*u-1)**2+.007*abs(2*u-1)**7+.004*u,.107+.009*u-.003*abs(2*u-1)**6,v)
    return coat(s,a,y,o+.027*(1-v**2.4)+.005+.004*sin(5*u+v*2))
  }
  draw('cloth',d=>{
    fabric(d,20,17,pouch,(u,v)=>tint(gold,.761+.234*sin(u*PI)**.5-.26*smooth(.59,.724,v)),s)
    for(const u of [.055,.945])seam(d,v=>pouch(u,mix(.036,.742,v),.00049),.0009,tint(gold,1.114))
    seam(d,u=>pouch(mix(.055,.945,u),.036,.00061),.00086,tint(gold,.751))
    fabric(d,26,7,flap,(u,v)=>tint(gold,.954+.132*v+.034*cos(u*7)),s)
    // The flap turns under itself. Tie the outer edge down at its button.
    fabric(d,26,3,(u,v)=>flap(u,v,-.0031),tint(gold,.57),-s)
    for(const u of [0,1])fabric(d,1,9,(w,v)=>flap(u,v,-.0031*w),tint(gold,.773),u?s:-s)
    seam(d,t=>flap(t,0,-.0014),.0018,tint(gold,.927))
    seam(d,t=>flap(t,.101,.0008),.00076,tint(gold,.656))
    seam(d,t=>flap(t,.911,.00074),.00078,tint(gold,1.17))
  })
  draw('metal',d=>popper(d,flap(.447,.32,.001),V(s*.817,0,.508),.0073))
}

// Follow the contour by length so the spacing stays even on the flared hem.
function teeth(d:Draw,p:Line,s:number,n:number){
  const path=new T.CatmullRomCurve3(Array.from({length:29},(_,i)=>p(i/28)))
  const count=n||Math.round(path.getLength()/.0064)
  for(let i=1;i<=count;i++){
    const t=(i-.541)/count,a=path.getPointAt(t),dir=path.getTangentAt(t)
    const axis=V().crossVectors(dir,forward).normalize().multiplyScalar(s)
    const eb=.00271
    d.beam(a.clone().addScaledVector(axis,-eb),a.clone().addScaledVector(axis,eb),
      .00296,.00258,i%3?0xc39976:0x836954,forward,.19)
  }
}
function zipper(s:number,line:Line,low:number,high:number,draw:Maker,gold:Hue){
  const start=line(low+.009)
  const points=(v:number)=>line(mix(low+.012,high,v))
  draw('cloth',d=>{
    seam(d,points,.00428,0x844426,36)
    if(s>0)seam(d,v=>line(mix(low+.016,.168,v)),.0052,gold,26)
  })
  draw('metal',d=>{
    if(s<0)teeth(d,v=>points(v).add(V(-.0006,0,.00361)),s,0)
    else for(const y of [.027,.126])popper(d,line(y).add(V(.008,0,.001)),V(.46,0,.88),.006)
    d.beam(start.clone().add(V(0,-.006,.003)),start.clone().add(V(-s*.007,.012,.002)),
      .012,.008,metal,forward,.328)
    stud(d,start.clone().add(V(0,0,.008)),[.004,.006,.003],tooth,10,5)
    seam(d,t=>start.clone().add(V(s*.005*t,-.025*t,.006+.004*sin(PI*t))),.00168,steel,9)
  })
  draw('rubber',d=>{
    const p=start.clone().add(V(s*.005,-.022,.006))
    d.stroke([p,p.clone().add(V(s*.001,-.009,.002)),p.clone().add(V(s*.002,-.014,.002))],
      [.0029,.003,.0045],gold,10,5)
  })
}


// Rolled dark binding, pressure seam and quilting on the flotation cells.
// The shoulders arc all the way around to the two straps on the back.
function vest(H:number,W:number,draw:Maker,orange:Hue,coat:Cut){
  const pad=(s:number,u:number,v:number,o=0)=>{
    const iu=abs(2*u-1),iv=abs(2*v-1),top=smooth(.57,1,v)
    const a=.046+.043*top+.004*cos(v*4)
    const b=W-.011-.013*top+.007*sin(v*PI)
    const x=mix(a,b,u)-.009*(2*u-1)*iv**7
    const y=mix(.154+.012*iu**6,H-.058-.017*u,v)
    const bulge=.013*(1-iu**6)*(1-iv**8)
    const crease=-.0026*bell(v,.657+.008*sin(PI*u),.012)
    const z=.151*sqrt(max(0,1-(x/(W+.028))**2))+.022+bulge+crease-.047*smooth(.624,1,v)
    return V(s*x,y,z+o)
  }
  const back=(u:number,v:number,o=0)=>{
    const t=2*u-1,a=abs(t),b=abs(2*v-1)
    const x=t*(.139+.019*smooth(.413,.84,v)-.011*b**6)
    const y=mix(.134+.013*a**5,H-.079-.011*a,v)
    const z=-.137*sqrt(1-(x/.238)**2)-.021-.011*(1-a**7)*(1-b**7)+.004*bell(v,.209+.061*cos(u*8),.028)
    return V(x,y,z-o)
  }
  const cell=(fn:(u:number,v:number,o?:number)=>T.Vector3,s:number,rear=false)=>{
    const n=rear?27:17
    draw('cloth',d=>{
      fabric(d,n,28,fn,(u,v)=>{
        const crease=bell(v,rear?.68:.666,.013)
        const foot=bell(v,.039+.058*cos(u*5.1),.029)
        const q=.967-.212*abs(2*u-1)**6-.286*crease+.042*sin(13*u+v*9)-.113*foot-.25*smooth(.773,.95,v)
        return tint(orange,q)
      },s)
      fabric(d,n,9,(u,v)=>fn(u,v,-.023),under,-s)
      for(const a of [0,1]){
        fabric(d,3,27,(u,v)=>fn(a,v,-u*.023),tint(orange,.723),s*(a?1:-1))
        fabric(d,n,3,(u,v)=>fn(u,a,-v*.023),tint(orange,.715),s*(a?-1:1))
        seam(d,t=>fn(mix(.047,.953,t),a?.968:.031,.00063),.00103,tint(orange,.68),n+6)
        seam(d,t=>fn(a?.959:.041,mix(.027,.979,t),.00061),.00096,tint(orange,.673),34)
      }
      seam(d,t=>fn(t,(rear?.683:.66)+.006*sin(t*PI),.00058),.00108,tint(orange,.544),n+6)
    })
    draw('rubber',d=>{
      for(const a of [0,1]){
        seam(d,t=>fn(a,t,-.017),.00683,under,30)
        seam(d,t=>fn(t,a,-.017),.0075,under,n+4)
      }
    })
  }
  cell(back,-1,true)
  for(const s of [-1,1]){
    const front=(u:number,v:number,o=0)=>pad(s,u,v,o)
    cell(front,s)
    const shoulder=(u:number,v:number,o=0)=>{
      const p=front(u,1),q=back(.5+s*(.241+.23*u),1)
      const arc=sin(PI*v),turn=bell(v,.34,.254)
      const x=mix(p.x,q.x,v)+s*(.009+.05*u)*arc*(1-.53*smooth(.561,.804,v))
      const y=mix(p.y,q.y,v)+(.034-.004*u)*arc-.006*cos(u*PI*2)
      return V(x,y+o,mix(p.z,q.z,v)+.014*turn)
    }
    draw('cloth',d=>{
      fabric(d,14,18,shoulder,(u,v)=>tint(orange,.997-.234*abs(u*2-1)**5-.332*bell(v,.64,.113)),s)
      seam(d,t=>shoulder(.925,t,.00081),.00103,tint(orange,.708))
      seam(d,t=>shoulder(t,.03,.00091),.00108,tint(orange,.664))
    })
    draw('rubber',d=>{
      fabric(d,8,16,(u,v)=>shoulder(u,v,-.0095),under,-s)
      for(const u of [0,1])seam(d,t=>shoulder(u,t,-.0055),.00697,under)
    })
    // Sewn flotation pockets and cream signalling patches follow the
    // curved air cells instead of floating on a flat chest plane.
    const patch=(u:number,v:number,o=0)=>front(.174+.686*u,.526+.117*v,.002+o)
    const flap=(u:number,v:number,o=0)=>front(.117+.77*u,.317+.105*v+.017*(2*u-1)**6,
      .004+.006*(1-v)+.002*sin(u*PI)+o)
    draw('cloth',d=>{
      fabric(d,10,4,patch,0xf9dfb1,s)
      fabric(d,10,5,flap,(u,v)=>tint(orange,.71+.36*sin(v*PI)),s)
      for(const u of [0,1]){
        seam(d,t=>patch(u,t),.0016,under,6)
        seam(d,t=>flap(u,t),.0016,under,6)
      }
      for(const v of [0,1]){
        seam(d,t=>patch(t,v),.0016,under,12)
        seam(d,t=>flap(t,v),.0017,under,12)
      }
      seam(d,t=>flap(t,.096,.0004),.00094,tooth,11)
      stud(d,flap(.5,.394,.002),[.0044,.0044,.0026],steel,12,4)
    })
    const strap=(u:number,v:number,o=0)=>front(.018+.964*u,.119+.078*v,.0054+o)
    const backBelt=(u:number,v:number,o=0)=>back(.5+s*(.327+.092*u),v,.0054+o)
    draw('webbing',d=>{
      fabric(d,16,4,strap,(u,v)=>tint(web,.868+.183*cos(v*PI)),s)
      fabric(d,3,26,backBelt,web,s)
      for(const u of [.05,.95]){
        seam(d,t=>strap(t,u,.00041),.00073,selvedge,16)
        seam(d,t=>backBelt(u,t,.00051),.00069,selvedge,29)
      }
      // The stitched box takes the strain where each back strap ends.
      const tie=(u:number,v:number)=>backBelt(-.21+1.42*u,.597+.095*v,.00261)
      fabric(d,5,4,tie,ink,s)
      for(const a of [0,1])seam(d,t=>tie(.074+t*.854,mix(a?.067:.931,a?.931:.067,t)),.00081,selvedge,7)
    })
    draw('metal',d=>{
      const ends=[.524,.698],rows=[-.157,1.157]
      for(const u of ends)d.beam(strap(u,rows[0],.002),strap(u,rows[1],.002),.0046,.005,steel,forward,.447)
      for(const v of rows)d.beam(strap(ends[0],v,.002),strap(ends[1],v,.002),.0045,.0053,steel,forward,.392)
      d.beam(strap(.612,rows[0],.0024),strap(.612,rows[1],.0024),.006,.006,ink,forward,.28)
    })
  }
  belts(draw,coat)
}


function belts(draw:Maker,coat:Cut){
  // The front part of the webbing dives under each cell. Around the back
  // it runs over both vertical straps, interrupted by the second buckle.
  const belt=(u:number,v:number,o=0)=>{
    const a=u*TAU,x=sin(a),z=cos(a)
    const back=smooth(.03,-.56,z)
    const radius=.209-.018*back+.015*smooth(.08,.81,-z)
    const depth=mix(.161,.183,back)
    const y=.178+.03*v-.005*z
    const p=coat(x<0?-1:1,Math.acos(z),y,.004)
    const ax=mix(abs(p.x),max(abs(p.x),abs(x*radius)),smooth(.13,.756,abs(z)))
    return V((x<0?-1:1)*ax+o*x,y,(depth+o)*z)
  }
  draw('webbing',d=>{
    fabric(d,84,4,belt,web)
    for(const v of [0,1])seam(d,t=>belt(t,v,.0003),.00105,selvedge,78)
  })
  for(const s of [-1,1]){
    const p=(x:number,y:number,z:number)=>V(x,.193-.005*s+y,s*((s>0?.161:.183)+z))
    draw('rubber',d=>{
      // The housing stands 0.1 mm proud of each side rail so their
      // horizontal faces stay distinct in both buckles.
      d.beam(p(-.022,0,.003),p(.019,0,.003),.0362,.011,ink,forward,.429)
      for(const sign of [-1,1]){
        const x=.029*sign
        for(const y of [-.016,.016])d.beam(p(.015*sign,y,.004),p(.03*sign,y,.003),.004,.007,selvedge,forward,.368)
        d.beam(p(x,-.016,.004),p(x,.016,.004),.0046,.007,ink,forward,.4)
      }
      d.beam(p(-.015,0,.009),p(.006,0,.009),.03,.004,0x58484b,forward,.47)
      d.beam(p(.009,-.012,.009),p(.009,.012,.009),.003,.002,0x251d24,forward,.42)
    })
  }
}


// Trace the hood from the back panel, up over the rolled rim and down its
// shaded inner face. The two darts at the back follow the whole drape.
function hood(H:number,draw:Maker,gold:Hue){
  const hoodRows=[
    [-.124,.116,.12,-.012,.465],[-.154,.157,.15,-.025,.62],
    [-.163,.174,.164,-.039,.775],[-.142,.183,.177,-.056,.893],
    [-.109,.194,.184,-.055,.97],[-.087,.195,.185,-.042,.91],
    [-.076,.185,.181,-.036,.666],[-.067,.195,.187,-.038,.91],
    [-.041,.208,.174,-.036,1.013],[-.003,.198,.169,-.034,1.03],
    [.031,.194,.168,-.032,1.04],[.042,.19,.161,-.031,1.09],
    [.045,.185,.153,-.032,1.142],[.043,.179,.148,-.03,.802],
    [-.021,.156,.137,-.025,.624],[-.064,.149,.132,-.022,.517],
    [-.074,.141,.139,-.02,.411],[-.092,.143,.129,-.016,.621],
    [-.152,.101,.102,-.016,.53]
  ]
  const point=(u:number,v:number,lift=0)=>{
    const a=mix(.849,TAU-.849,u),[y,x,z,bias]=curve(hoodRows,v)
    const side=max(0,(1+cos(a))*.58)
    const seam=(.007*sin(3*a-.963+v*2)+.0041*sin(8*a+v*5.415))
    const gather=.005*(sin(5*a+7*v)+cos(9*a-4.408*v))
    const w=smooth(.15,.004,min(u,1-u))
    const p=V((x+lift+gather-.03*w)*sin(a),
      H+y+side*mix(.094,-.028,smooth(.088,.51,v))+seam-.024*w,
      (z+lift+gather)*cos(a)+bias+.025*w)
    // Gather the front corner into the collar, with the folded return
    // clear of the throat even as the shoulders climb.
    const end=V((u<.5?1:-1)*(.117+.013*cos(v*PI)),H-.068+.031*sin(v*PI),.052-.006*cos(v*TAU))
    return p.lerp(end,.91*w)
  }
  draw('cloth',d=>{
    fabric(d,64,38,point,(u,v)=>tint(gold,curve(hoodRows,v)[4]*(.925+.11*sin(15*u+5*v)-.296*smooth(.638,.796,v))))
    for(const u of [0,1]){
      fabric(d,3,22,(w,v)=>point(u,.647*v).lerp(point(u,1-.309*v),w),tint(gold,.704),u?1:-1)
    }
    for(const a of [.451,.549]){
      seam(d,v=>point(a,.628*v,.001),.000964,tint(gold,.671),43)
      seam(d,v=>point(a+.0036,.628*v,.0013),.000736,tint(gold,1.13),43)
    }
    seam(d,t=>point(t,.586,.0014),.00106,tint(gold,.807),72)
  })
  for(const s of [-1,1]){
    // Inner collar, then the folded outer flap and its two metal snaps.
    const facing=[
      [.102,-.061,.124,.004,.007],[.095,-.064,.107,.018,.032],
      [.096,-.063,.086,.024,.037],[.097,-.057,.059,.025,.039],
      [.103,-.052,.026,.026,.043],[.106,-.054,-.033,.025,.046],
      [.089,-.071,-.087,.023,.039],[.064,-.084,-.109,.007,.018]
    ]
    const roll=(u:number,v:number)=>{
      const [x,y,z,w,h]=curve(facing,v)
      return V(s*(x+w*sin(u*TAU)),H+y+h*cos(u*TAU),z)
    }
    draw('cloth',d=>{
      fabric(d,22,23,roll,(u,v)=>tint(gold,.692+.169*cos(TAU*u)+.191*cos(3*v)),s)
      seam(d,t=>roll(.869,t),.00126,tint(gold,.75),21)
    })
    const edgeRows=[
      [.039,-.223,.151],[.04,-.198,.163],[.046,-.161,.178],
      [.059,-.137,.172],[.08,-.11,.162],[.107,-.084,.143],
      [.137,-.069,.123],[.166,-.064,.104]
    ]
    const outerRows=[
      [.044,-.224,.148],[.055,-.189,.167],[.072,-.157,.174],
      [.096,-.132,.16],[.133,-.106,.15],[.166,-.097,.128],
      [.177,-.089,.118],[.178,-.077,.102]
    ]
    const lipRows=[
      [.041,-.224,.146],[.044,-.176,.143],[.049,-.126,.149],
      [.057,-.088,.143],[.069,-.062,.13],[.078,-.039,.127],
      [.094,-.032,.125],[.122,-.028,.109]
    ]
    const inner=(v:number,o=0)=>{
      const [x,y,z]=curve(edgeRows,v)
      return V(s*x,H+y,z+o)
    }
    const lapel=(u:number,v:number,o=0)=>{
      const [x,y,z]=curve(outerRows,v)
      const p=inner(v).lerp(V(s*x,H+y,z),u)
      p.z+=o+.008*sin(PI*u)*sin(PI*v)
      return p
    }
    const lining=(u:number,v:number)=>{
      const p=inner(v,-.004)
      const [x,y,z]=curve(lipRows,v)
      const b=V(s*x,H+y,z)
      p.lerp(b,u)
      p.y+=.006*sin(PI*u)*v
      p.z+=.008*sin(PI*u)
      return p
    }
    draw('cloth',d=>{
      fabric(d,11,29,lining,(u,v)=>tint(gold,.991-.097*u+.125*v),-s)
      // A second return carries the collar down into the throat opening.
      fabric(d,8,18,(u,v)=>{
        const t=lining(1,v)
        const p=V(s*(.036+.072*v),H-.217+.165*v,.107-.092*v*v)
        const q=t.lerp(p,u)
        q.y+=.009*sin(u*PI)*v
        return q
      },(u,v)=>tint(gold,.867-.485*u+.09*v),-s)
      fabric(d,8,10,(u,v)=>{
        const p=lining(u,1)
        const b=V(s*(.163-.064*u),H-.061-.006*u,.041)
        const q=p.lerp(b,v)
        q.y+=.005*sin(PI*v)
        return q
      },(u,v)=>tint(gold,.983-.33*v),s)
      fabric(d,12,33,lapel,(u,v)=>tint(gold,1.02-.09*cos(u*9+v*.7)),s)
      fabric(d,4,19,(u,v)=>lapel(u,v,-.005),tint(gold,.517),-s)
      seam(d,t=>inner(t,.0003),.00379,0x875329,36)
      seam(d,t=>lapel(1,t,-.002),.00297,tint(gold,1.02),36)
      seam(d,t=>lapel(.875,t,.0011),.000961,tint(gold,.762),36)
      seam(d,t=>lining(1,t),.00307,tint(gold,.941),33)
      seam(d,t=>{
        const p=lining(1,1).lerp(V(s*.099,H-.067,.041),t)
        p.y+=.005*sin(PI*t)
        return p
      },.00304,tint(gold,.923),13)
      seam(d,t=>lining(.851,t),.00091,tint(gold,.748),33)
    })
    draw('metal',d=>{
      teeth(d,t=>inner(t,.00383),s,0)
      for(const v of [.493,.799])popper(d,lapel(.554,v,.001),V(.51*s,.22,.83),.00671)
    })
  }
}
