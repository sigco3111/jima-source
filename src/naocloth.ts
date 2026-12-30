import {Quaternion,Euler,type Vector3} from 'three'
import {V,col,tint,type Hue,type Draw} from './shape.ts'
import {clamp,mix,smooth,TAU} from './math.ts'
import {stitching,type Row,type Patch} from './lime.ts'
import type {Jacket,Sleeve,Boot} from './expedition.ts'
import type {Joint,Influence} from './people.ts'

/** The shell keeper's outfit uses one draw call for the figure. Small
 * hardware, stitching and wrapped cords share the garment's skinning
 * surface so they stay with its folds as she walks and kneels. */
const {read,rings,turn,pipe}=stitching
const {sin,cos,exp,PI,abs,min,max}=Math
const bell=(x:number)=>exp(-x*x)
const rotate=(x:number,y:number,z=0)=>new Quaternion().setFromEuler(new Euler(x,y,z,'YXZ'))
const linen=0xffe8bc,cream=0xffedcc,brass=0xe9a84d,russet=0x87442c,twine=0x315250

// Nao's clothes share the figure's skeleton. Measure the apron from the
// hip, tailoring the blouse from the shoulders and the shoes from the sole.
function levels(rows:Row[],step:number){
  const y:number[]=[]
  for(let i=1;i<rows.length;i++){
    const lo=rows[i-1][0],hi=rows[i][0],n=Math.ceil((hi-lo)/step)
    for(let j=0;j<n;j++)y.push(mix(lo,hi,j/n))
  }
  y.push(rows[rows.length-1][0])
  return {count:y.length-1,at:(v:number)=>y[Math.round(v*(y.length-1))]}
}

// Small polished objects have a single vertex at each pole.
function oval(d:Draw,p:Vector3,x:Vector3,y:Vector3,z:Vector3,c:Hue,n=12,m=7){
  const start=d.count
  rings(d,n,m-2,(a,v)=>{
    const b=PI*((1+v*(m-2))/m-.5)
    return p.clone().addScaledVector(x,sin(a)*cos(b)).addScaledVector(y,sin(b))
      .addScaledVector(z,cos(a)*cos(b))
  },(_a,v)=>tint(c,.78+.281*v))
  const base=d.add(p.clone().sub(y),tint(c,.67)),top=d.add(p.clone().add(y),tint(c,1.072))
  for(let i=0;i<n;i++){
    const j=(i+1)%n
    d.indices.push(base,start+j,start+i,top,base-n+i,base-n+j)
  }
}
function pin(d:Draw,p:Patch,u:number,v:number,h:number,r:number,pearl=false){
  const centre=p(u,v,h)
  const x=p(u+.002,v,h).sub(p(u-.002,v,h)).normalize()
  const y=p(u,v+.002,h).sub(p(u,v-.002,h)).normalize()
  const z=V().crossVectors(x,y).normalize()
  if(z.dot(p(u,v,h+.001).sub(centre))<0)z.negate()
  y.crossVectors(z,x).normalize()
  oval(d,centre,x.clone().multiplyScalar(r),y.clone().multiplyScalar(r),
    z.clone().multiplyScalar(.497*r),brass,14,6)
  if(pearl){
    oval(d,centre.addScaledVector(z,.39*r),x.multiplyScalar(.731*r),y.multiplyScalar(.731*r),
      z.multiplyScalar(.467*r),0xe2f2d4,13,6)
  }
}

export function naoLeg({g,f,s,thigh,knee,foot}:Omit<Boot,'style'>){
  const k=f.scale,calf=(knee.rest.y-foot.rest.y)/k
  const rise=(thigh.rest.y-knee.rest.y)/k
  const hem=-.108-.068*smooth(.37,.51,calf)
  const top=.153+.045*smooth(.364,.51,calf)
  const p=(x:number,y:number,z:number)=>V(x*k,y*k,z*k)
  const boot:Influence=(_x,y)=>{
    const w=clamp((y/k-.037)/(top-.023))
    return [foot,knee,w]
  }
  const skin=col(f.skin).multiply(col(0xfff9ef))
  g.stock('skin').piece(knee,d=>{
    const lo=top-calf-.029
    rings(d,26,14,(a,v)=>{
      const r=.032+.0129*smooth(.093,.779,v)+.0016*sin(v*PI)
      return p(r*sin(a),mix(lo,hem+.059,v),(r+.003)*cos(a)-.003-.0056*sin(v*PI))
    },(a,v)=>tint(skin,.64+.357*smooth(.048,.273,v)-.283*smooth(.479,.73,v)))
  })
  g.stock('knit').piece(foot,d=>{
    const rows=[
      [-.039,.042],[-.021,.048],[-.006,.051],[.008,.048],
      [.019,.046],[.024,.047],[.028,.045],[.03,.041],[.024,.034]
    ]
    rings(d,36,rows.length-1,(a,v)=>{
      const [h,w]=rows[Math.round(v*(rows.length-1))]
      const q=w+.0007*cos(12*a)
      return p(q*sin(a),top+h+.0019*sin(3*a+.428*v),(q+.0018)*cos(a)-.004)
    },(a,v)=>tint(f.sock,.86+.133*sin(v*PI)+.042*cos(a*12)))
  },boot)

  // The outside of each gathered leg hangs from the thigh. The knee and
  // thigh share a long blend, slowing the fold where she kneels.
  const bind:Influence=(_x,y)=>{
    const a=clamp((y/k-hem+.026)/(.235-hem))
    return [knee,thigh,mix(a,smooth(0,1,a),.052)]
  }
  const rows:Row[]=[
    [hem+.005,.051,.052,-.002,.569],[hem+.025,.067,.069,-.002,.691],
    [hem+.041,.082,.083,-.004,.824],[hem+.058,.095,.094,-.01,.989],
    [hem+.079,.098,.102,-.008,.97],[hem+.093,.096,.104,-.004,.914],
    [hem+.113,.101,.105,.001,.989],[.043,.104,.109,.005,1.014],
    [.089,.099,.106,.004,1],[.151,.082,.085,.001,.963],
    [rise-.175,.065,.07,-.003,.746],[rise-.122,.055,.06,-.002,.673],
    [rise-.069,.049,.061,0,.653],[rise-.055,.009,.007,0,.543]
  ]
  const cut=levels(rows,.0098)
  const fold=(a:number,y:number)=>{
    const u=sin(a),z=cos(a),t=y-hem
    const phase=7*a+5.58*y+.58*s+.388*sin(3*a+4*t)
    const pinch=.0047*sin(phase)+.0028*sin(13*a-13*y+.39*s)
    const elbow=t-.094+.028*u-.016*z+.011*sin(2*a)
    const slack=.0049*bell((elbow-.023)/.019)-.0066*bell(elbow/.014)
    return (pinch*bell((t-.055)/.055)+slack*(.64+.341*z)
      +.0027*sin(5*a-3*y)*bell((y-.132)/.123))
  }
  const leg=(a:number,y:number,r=0)=>{
    const u=sin(a),z=cos(a),t=y-hem
    const puff=bell((y-.039)/.153)
    const radius=fold(a,y)+r-.0095*bell((t-.028)/.016)
    const x=(read(rows,y,1)+radius)*u+.014*puff+.003
    const pleat=.0061*sin(3*a+8*t)*bell((t-.068)/.054)+.018*sin(a+.83)*puff
    const z0=read(rows,y,3)
    return p(x*s,y+pleat,(read(rows,y,2)+radius)*z+z0)
  }
  g.stock('cloth').piece(knee,d=>{
    rings(d,48,cut.count,(a,v)=>leg(a*s,cut.at(v)),(a,v)=>{
      const y=cut.at(v),side=s*sin(a)
      const low=.156*smooth(-.01,-.95,side)
      const tinting=.185*bell((y-.014)/.145)*smooth(.117,-.861,cos(a))
      return tint(f.trouser,read(rows,y,4,1)*(1-low-tinting+12*fold(a*s,y)))
    })
    for(const j of [0,1])pipe(d,t=>leg(1.463+.038*t+j*.035,mix(hem+.044,rise-.146,t),
      .0006),29,.00121*k,tint(f.trouser,j?1.31:.661))
  },bind)
  g.stock('cloth').piece(knee,d=>{
    const band=[[-.001,.048],[-.004,.061],[.003,.066],[.009,.067],[.024,.069],
      [.031,.071],[.034,.068],[.028,.06]]
    const line=(a:number,i:number,h=0)=>{
      const [y,r]=band[i],w=r+h+.0019*cos(8*a+.621*i/8)
      return p(sin(a)*w+s*.004,hem+y+.0024*sin(2*a+.19*s),cos(a)*(w+.004)-.003)
    }
    rings(d,36,band.length-1,(a,v)=>line(a,Math.round(v*(band.length-1))),
      (a,v)=>tint(f.trouser,(.628+.37*bell((v-.563)/.317))*(1+.057*cos(8*a))))
    pipe(d,q=>line(TAU*q,3,.00061),32,.00119*k,tint(f.trouser,1.42))
  },bind)

  // One last from heel to ankle. The leather quarter and the instep
  // are sampled on that surface, including the kick up under the toe.
  const sole:Row[]=[
    [-.087,.061,.119,.043,.659],[-.084,.066,.124,.044,.812],
    [-.079,.068,.125,.044,.978],[-.064,.069,.125,.044,1],
    [-.059,.067,.124,.044,1.14],[-.056,.063,.122,.044,.921]
  ]
  const upper:Row[]=[
    [-.061,.065,.122,.044,.82],[-.056,.067,.124,.044,.93],
    [-.046,.068,.124,.044,.973],[-.027,.068,.121,.044,1],
    [-.012,.066,.115,.043,1.034],[0,.064,.103,.036,1.02],
    [.016,.058,.081,.017,.985],[.031,.055,.069,.009,1],
    [.048,.054,.064,.003,.989],[.069,.055,.061,0,.94],
    [.085,.054,.06,-.002,.829],[.104,.058,.061,-.003,.96],
    [top-.02,.063,.064,-.004,1],[top,.065,.068,-.004,1],
    [top+.005,.061,.064,-.004,.832],[top+.0061,.046,.049,-.004,.659]
  ]
  // The last two rows turn towards the stocking.
  const shoe=(rows:Row[],a:number,y:number,h=0)=>{
    const q=sin(a),u=cos(a)
    const turn=.011*max(0,u)**5+.0023*max(0,-u)**4
    const shape=.948+.094*u+.037*bell((u-.57)/.46)
    const crease=y-.052+.011*q-.009*cos(3*a)
    const fold=(.003*bell((crease-.019)/.013)-.0036*bell(crease/.011))*(.75-.25*u)
    const add=h+fold
    const x=(read(rows,y,1)+add)*q*shape
    const z=(read(rows,y,2)+add)*u+read(rows,y,3)
    return V(x,y+turn*smooth(.037,-.017,y),z)
  }
  const last=(a:number,y:number,h=0)=>shoe(upper,a,y,h)
  const unit=(v:Vector3)=>v.multiplyScalar(k)
  const saddle=(a:number,y:number,h=0)=>{
    const t=last(a+.004,y).sub(last(a-.004,y))
    const u=last(a,y+.0004).sub(last(a,y-.0004))
    return unit(last(a,y).addScaledVector(t.cross(u).normalize(),h))
  }
  g.stock('rubber').piece(foot,d=>{
    rings(d,34,sole.length-1,(a,v)=>unit(shoe(sole,a,sole[Math.round(v*5)][0])),
      (_a,v)=>tint(0x402b37,sole[Math.round(v*5)][4]!))
    const floor=d.add(p(0,-.087,.044),0x30202a)
    for(let i=0;i<34;i++)d.indices.push(floor,(i+1)%34+floor-204,i+floor-204)
    pipe(d,v=>unit(shoe(sole,TAU*v,-.064,.0003)),35,.00115*k,0x573640)
  })
  const copper=col(f.hide).lerp(col(0xf4b572),.191)
  const boss=tint(copper,.724)
  const slices=levels(upper,.0091)
  g.stock('leather').piece(foot,d=>{
    rings(d,40,slices.count,(a,v)=>unit(last(a,slices.at(v))),(a,v)=>{
      const y=slices.at(v)
      const lace=smooth(.858,.964,cos(a))*bell((y-.017)/.047)
      return tint(copper,read(upper,y,4,1)*(1-.346*lace-.167*bell((y-.095)/.04)))
    })
    pipe(d,t=>unit(last(TAU*t,-.055,.0009)),38,.0024*k,0xb16a37)
    const tongue:Patch=(u,v,h)=>saddle(1.284*(u-.5),-.021+.088*v,h+.00062)
    turn(d,tongue,russet,11,16,.00297,.152,.076,false,tint(copper,.585))
    for(const side of [0,1]){
      pipe(d,v=>tongue(.051+.898*side,.063+.87*v,.00294),15,.00091*k,0xe1a45f)
      const edge=(t:number,q:number)=>{
        const a=mix(.586,1.996,t)*(2*side-1)
        return saddle(a,.051-.099*t+.012*sin(PI*t)+q,.00104)
      }
      pipe(d,t=>edge(t,0),14,.00162*k,boss)
      pipe(d,t=>edge(t,.0044),14,.00079*k,0xf2cb86)
    }
    for(const i of [0,1]){
      pipe(d,t=>saddle(2.34*(t-.5),-.031+.007*sin(t*PI)+.0039*i,.00093),
        21,(i?.00081:.00162)*k,i?0xf7cc8d:russet)
    }
    const roll:Row[]=[
      [-.042,.061,.065,-.004,.648],[-.038,.067,.071,-.004,.772],
      [-.032,.069,.073,-.004,.897],[-.019,.07,.073,-.004,1],
      [-.004,.072,.075,-.004,1.021],[.001,.071,.074,-.004,1],
      [.004,.067,.071,-.004,.947],[.002,.061,.064,-.004,.879]
    ]
    const cuff=(a:number,i:number,add=0)=>{
      const [y,x,z,off=0]=roll[i]
      return p((x+add)*sin(a),top+y+.0025*sin(3*a+.53),(z+add)*cos(a)+off)
    }
    rings(d,34,roll.length-1,(a,v)=>cuff(a,Math.round(v*7)),
      (_a,v)=>tint(f.hide,roll[Math.round(v*7)][4]!))
    pipe(d,t=>cuff(TAU*t,2,.0004),34,.001*k,0xe2a96a)
  },boot)
  const holes=[-.014,.003,.019,.044]
  const sideAngle=(y:number)=>.449+.055*smooth(.015,.044,y)
  g.stock('metal').piece(foot,d=>{
    for(const side of [-1,1])for(const y of holes){
      const a=sideAngle(y)*side,cp=saddle(a,y,.00471)
      const n=saddle(a,y,.00551).sub(cp).normalize()
      d.ring(cp,n,.0056*k,.00166*k,brass,11,5)
    }
  },boot)
  g.stock('webbing').piece(foot,d=>{
    // Keep a full cord diameter between opposing strands at every crossing.
    for(const side of [-1,1])for(let i=0;i<holes.length-1;i++){
      const y0=holes[i],y1=holes[i+1]
      pipe(d,t=>{
        const a=side*mix(sideAngle(y0),-sideAngle(y1),t)
        const y=mix(y0,y1,t)
        const lift=.00473+.00341*(1-cos(t*PI)**26)+(side>0?.0059:.0003)*sin(t*PI)
        return saddle(a,y,lift)
      },11,.00249*k,cream,7)
    }
    for(const b of [-1,1]){
      const band:Patch=(u,v,h)=>{
        const a=TAU*v
        const y=.086+b*.0125*cos(a-.24)+.0077*(u-.5)
        return unit(last(a,y,.00079+.00179*(b+1)+h))
      }
      d.sheet(3,40,(u,v)=>band(u,v,.00162*sin(PI*u)),
        u=>tint(twine,.726+.364*sin(u*PI)),undefined,true)
      pipe(d,t=>band(.88,t,.00071),38,.00103*k,tint(twine,1.46))
    }
    const tie=(x:number,y:number,z:number)=>p(s*(.063+z),.086+y,.008+x)
    for(const b of [-1,1]){
      d.stroke([tie(0,0,0),tie(.021*b,.013,.003),tie(.038*b,.008,.004),
        tie(.035*b,-.001,.004),tie(.018*b,-.004,.006),tie(0,.001,.004)],.0034*k,twine,6,15)
      d.stroke([tie(.004*b,-.001,.004),tie(.014*b,-.024,.01),tie(.024*b,-.038-.007*b,.012)],
        .0031*k,tint(twine,.914),6,7)
    }
    oval(d,tie(0,0,.004),p(.008,0,0),p(0,.008,0),p(0,0,.009),tint(twine,1.148))
  },boot)
  g.stock('cloth')
}

// The blouse gathers between the sleeve head and the turned cuffs.
// Shape the inner bend before skinning rather than extending a flat hem.
export function naoSleeve({g,f,s,wrist,rig,elbow,shoulder}:Omit<Sleeve,'style'>){
  const k=f.scale,scale=f.arm/.567
  const p=(x:number,y:number,z:number)=>V(x*k,y*scale,z*k)
  const arm:Influence=(x,y,z)=>{
    const h=y/scale,t=(h-.266)/.138
    if(t<=-1)return rig.skin(x,y,z)
    if(t>=1)return [shoulder,rig.cap,
      smooth(.392,.657,h)*(.826+.167*smooth(-.042,.021,-s*x/k))]
    const loft=.021*(1-t*t)**2
    return [rig.hinge,elbow,.25*(1-t)**2-loft,shoulder,.25*(1+t)**2-loft]
  }
  const skin:Row[]=[
    [.003,.021,.025],[.021,.023,.026],[.063,.026,.029,-.001],
    [.112,.032,.036,-.003],[.156,.039,.042,-.004],
    [.201,.043,.046,-.004],[.229,.041,.043,-.004],
    [.258,.038,.041,-.003],[.271,.038,.041,-.003],
    [.295,.04,.043,-.001],[.327,.045,.047],[.364,.048,.05],[.411,.05,.054]
  ]
  const skinRows=levels(skin,.012)
  g.stock('skin').piece(wrist,d=>{
    rings(d,28,skinRows.count,(a,v)=>{
      const y=skinRows.at(v),bend=bell((y-.263)/.022)
      const out=.0024*sin(PI*y/.281)
      const z=cos(a)*read(skin,y,2)+read(skin,y,3)-.0022*bend
      return p(read(skin,y,1)*sin(a)+s*out,y,z)
    },(a,v)=>{
      const y=skinRows.at(v),joint=bell((y-.262)/.049)
      const shade=.346*smooth(.285,.334,y)+(s>0?.294*bell((y-.047)/.021):0)
      const tone=tint(f.skin,1-shade)
      tone.r*=1.009+.046*joint
      tone.g*=.996-.119*joint
      tone.b*=.999-.091*joint
      return tone
    })
  },arm)
  if(s>0){
    const cuff:Row[]=[
      [.029,.022,.024],[.027,.028,.029],[.031,.031,.032],[.038,.031,.033],
      [.061,.033,.036],[.066,.031,.035],[.067,.026,.03]
    ]
    const strap=(a:number,j:number,gap=0)=>{
      const [y,x,z]=cuff[j]
      return p((x+gap)*sin(a)+.0011,y,(z+gap)*cos(a)-.001)
    }
    const stay:Influence=()=>rig.skin(0,.047*k,0)
    g.stock('leather').piece(wrist,d=>{
      rings(d,28,cuff.length-1,(a,v)=>strap(a,Math.round(v*6)),(_a,v)=>tint(russet,.83+.174*sin(v*PI)))
      pipe(d,t=>strap(t*TAU,4,.00013),26,.00114*k,0xd39357)
    },stay)
    g.stock('metal').piece(wrist,d=>{
      pipe(d,t=>strap(t*TAU,3,.0001),26,.00244*k,brass,6)
      const plate:Patch=(u,v,h)=>strap(.84+.923*u,3,h).lerp(strap(.84+.923*u,4,h),v)
      pin(d,plate,.5,.569,.001,.0092*k,true)
    },stay)
  }
  const section:Row[]=[
    [.312,.051,.055,0,.585],[.336,.068,.069,0,.837],
    [.365,.071,.071,-.002,.85],[.393,.078,.079,-.003,.967],
    [.416,.081,.08,-.003,1.012],[.446,.076,.077,-.001,.98],
    [.503,.074,.078,.001,1],[.548,.075,.076,.002,1],
    [.573,.074,.074,.002,.982],[.596,.065,.066,.002,.953],
    [.615,.046,.051,0,.937],[.627,.025,.025,0,.917],
    [.632,.008,.009,0,.91]
  ]
  const steps=levels(section,.00693)
  const gather=(a:number,y:number)=>{
    const u=sin(a),z=cos(a)
    const change=y-.434+.039*u-.022*z
    const flow=a-.31+1.63*(y-.399)*s
    const rolls=bell((y-.395)/.063)*(.0044*sin(6*flow)+.0021*cos(11*flow))
    const tuck=(.71+.269*z)*(.0046*bell((change-.03)/.027)-.0061*bell(change/.019))
    const dart=.00263*sin(4*a-4*y+.28*s)*bell((y-.501)/.086)
    return rolls+tuck+dart
  }
  const shirt=(a:number,y:number,h=0)=>{
    const u=sin(a),z=cos(a)
    const lift=h+gather(a,y)-.0065*bell((y-.373)/.023)
    const x=(read(section,y,1)+lift)*u-.023*smooth(.487,.632,y)
    const turn=.012*sin(a+.193*s)*bell((y-.407)/.061)
    const shoulder=.019*smooth(.544,.627,y)*smooth(.018,-.039,x)
    return p(s*x,y+turn-shoulder,(read(section,y,2)+lift)*z+read(section,y,3))
  }
  g.stock('cloth').piece(wrist,d=>{
    rings(d,48,steps.count,(a,v)=>shirt(s*a,steps.at(v)),(a,v)=>{
      const y=steps.at(v),inner=.246*smooth(.096,-.77,s*sin(a))
      const shade=read(section,y,4,1)-.184*bell((y-.378)/.022)
      return tint(linen,shade*(1-inner+13*gather(s*a,y)))
    })
    const crown=V()
    for(let i=0;i<48;i++)crown.add(shirt(i*TAU/48,.632))
    crown.multiplyScalar(1/48).y+=.0013*k
    const tip=d.add(crown,linen)
    for(let i=0;i<48;i++)d.indices.push(tip-48+i,tip-48+(i+1)%48,tip)
    for(const b of [0,1]){
      pipe(d,q=>shirt(PI-.684+.048*q+.043*b,.352+q*.193,.00081),16,
        (b?.00088:.00132)*k,b?cream:tint(linen,.669))
    }
    const roll:Row[]=[
      [.339,.047,.05,0,.53],[.32,.05,.051,0,.678],[.318,.056,.058,0,.786],
      [.317,.068,.07,0,.838],[.321,.075,.078,0,.962],[.327,.078,.08,0,1],
      [.34,.078,.08,0,1.039],[.349,.077,.079,0,.981],[.353,.074,.076,0,.753],
      [.357,.079,.081,0,.938],[.364,.082,.083,0,1.028],[.375,.081,.081,-.001,.976],
      [.378,.077,.079,-.001,.839],[.375,.065,.067,-.001,.677]
    ]
    const folded=(a:number,j:number,h=0)=>{
      const [y,x,z,c=0]=roll[j]
      const dent=.00194*sin(4*a+1.47)+.0016*cos(7*a+.17*j)
      const turn=.0066*sin(a-.37)-.0074*cos(a+.42)+.0025*sin(3*a+.132*j)
      return p((x+h+dent)*sin(a),y+turn,(z+h+dent)*cos(a)+c)
    }
    rings(d,42,roll.length-1,(a,v)=>folded(a,Math.round(v*13)),
      (_a,v)=>tint(cream,roll[Math.round(v*13)][4]!))
    for(const j of [5,10]){
      pipe(d,t=>folded(TAU*t,j,.0003),43,.00096*k,tint(linen,j===10?1.06:.831))
    }
  },arm)
  g.stock('cloth')
}

export function naoCloth({g,f,hip,chest,ribs,neck,panels,sleeves}:Omit<Jacket,'style'>){
  const k=f.scale,H=(f.head-f.hip)/k,waist=f.waist/k,width=f.chest/k
  const red=col(f.coat),fold=col(f.fold),edge=red.clone().lerp(col(f.lining),.433)
  const hem=-.174,band=.168
  const Y=(y:number)=>y+(H-.56)*smooth(.153,.496,y)
  const P=(x:number,y:number,z:number)=>V(x*k,Y(y)*k,z*k)
  const bind:Influence=(x,y,z)=>{
    const h=y/k
    if(h<.064){
      const side=smooth(-.098,.098,x/k)
      const leg=smooth(.064,-.228,h)*(.837+.163*smooth(-.070,.082,z/k))
      return [hip,panels[0],leg*(1-side),panels[1],leg*side]
    }
    const shoulder=smooth(H-.219,H-.076,h)*smooth(.556,1.099,abs(x)/f.chest)
    const cap=.481*shoulder*smooth(.151,.061,abs(z)/k)
    return [hip,ribs,(1-cap)*smooth(.064,.407,h),sleeves[x>0?1:0].cap,cap]
  }
  const cut:Row[]=[
    [hem,.228,.173,.004,.847],[-.148,.223,.172,.004,.958],
    [-.104,.218,.164,.002,.994],[-.049,.214,.153,.001,1],
    [.016,.209,.148,-.002,.989],[.064,.204,.143,-.003,1],
    [.104,max(.182,waist+.015),.136,-.001,.968],
    [.134,waist+.019,.128,-.001,.829],[.17,waist+.011,.12,0,.806],
    [.207,waist+.016,.12,.001,.914],
    [.236,waist+.019,.126,.004,.992],[.281,waist+.015,.13,.006,1],
    [.33,width-.008,.134,.011,1.021],[.371,width-.002,.138,.011,1.038],
    [.404,width+.003,.131,.008,1.026],[.438,width+.003,.117,.004,1.007],
    [.466,width-.002,.103,.001,.957],[.489,width-.017,.084,-.001,.953],
    [.505,.127,.074,-.001,.91],[.515,.093,.065,-.002,.867],
    [.52,.065,.058,-.003,.747],[.522,.047,.046,-.003,.646]
  ]
  const cloth=(a:number,y:number,h=0)=>{
    const x=sin(a),z=cos(a),q=abs(x)
    const flare=smooth(.137,hem,y)
    const lift=flare*flare*(.012*sin(4*a+.21)+.014*z+.003*cos(7*a))
    const wide=.0063*sin(7*a+5.8*y)+.0045*sin(11*a-3.34*y+.26)
    const land=bell((y-.116)/.116)
    const tuck=sin(12*a-7*y)*.0036+cos(7*a+13*y)*.0031
    // The bib takes tension from each strap. The first fold heads for
    // the waist, the second opens along the side, both in the cut itself.
    const angle=y-.235-.057*x
    const press=.0052*bell((angle+.013)/.018)-.0056*bell(angle/.013)
    const left=x+.516-2.47*(y-.239)
    const right=x-.49-.95*(y-.241)
    const lobe=(u:number)=>.0061*bell((u+.104)/.13)-.0069*bell(u/.103)
    const fall=.83*lobe(left)*bell((y-.286)/.054)+.67*lobe(right)*bell((y-.267)/.049)
    const fold=(press*bell((x+.043)/.45)+fall)*(.32+.68*max(z,0))
    const hemfold=.006*bell((q-.212+.193*y)/.138)*flare
    const pitch=y-.361-.055*q
    const gather=bell(x/.236)*max(0,z)*(.0027*bell((pitch+.015)/.022)-.0046*bell(pitch/.012))
    const body=wide*flare+land*tuck+fold+hemfold+gather+h
    const drop=(.031+.028*smooth(.914,1,z))*max(0,z)**3*smooth(.382,.522,y)
    const hand=.013*smooth(.712,.896,x)*bell((y-.063)/.057)
    return P((read(cut,y,1)+body)*x-hand,y+lift-drop,
      (read(cut,y,2)+body)*z+read(cut,y,3))
  }
  g.stock('skin').piece(hip,d=>{
    const throat:Row[]=[
      [.418,.092,.067,-.003,.65],[.447,.083,.071,-.003,.86],
      [.47,.078,.067,-.003,.927],[.497,.057,.055,-.003,1],
      [.524,.048,.048,-.004,.963],[.548,.046,.047,-.004,.879],
      [.569,.049,.049,-.005,.782],[.604,.051,.05,-.005,.691],
      [.639,.048,.046,-.005,.62],[.651,.037,.038,-.005,.569]
    ]
    const rows=levels(throat,.0093)
    rings(d,36,rows.count,(a,v)=>{
      const y=rows.at(v)
      return P(sin(a)*read(throat,y,1),y,cos(a)*read(throat,y,2)+read(throat,y,3))
    },(a,v)=>{
      const y=rows.at(v),chin=smooth(.511,.555,y)*smooth(-.41,.62,cos(a))
      const tone=tint(f.skin,read(throat,y,4,1)).multiply(col(0xfff4e8))
      return tone.multiply(col(0xffffff).lerp(col(0xbe8775),chin))
    })
  },(_x,y)=>[chest,neck,smooth((H-.026)*k,(H+.044)*k,y)])
  g.stock('cloth').piece(hip,d=>{
    const body=levels(cut.filter(row=>row[0]>=.207),.0098)
    const dye=(a:number,v:number)=>{
      const y=body.at(v),q=abs(sin(a))
      const pit=.308*smooth(.709,.982,q)*smooth(.485,.351,y)
      const strap=.196*bell((q-.683)/.139)
      return tint(linen,read(cut,y,4,1)*(1-pit-strap))
    }
    rings(d,68,body.count,(a,v)=>cloth(a,body.at(v),-.004),dye)
    // A doubled linen collar follows the cut at the neck. The folded
    // edge turns back into the same V instead of stretching over the skin.
    const placket:Patch=(u,v,h)=>P((u-.5)*.032+.004*v,.403+.046*v,
      .129-.021*v+.002*sin(PI*u)+h)
    turn(d,placket,linen,5,7,.004,.157,.111)
    pipe(d,v=>placket(.126,v,.0033),9,.00102*k,0xc8965e)
    for(const s of [-1,1]){
      const lapel:Patch=(u,v,h)=>{
        const a=mix(.013,PI+.013,v)
        const x=sin(a),z=cos(a),facing=max(0,z)
        const opening=facing**4
        const edge=.003+.0038*sin(PI*u)+h
        const width=.059+.043*u+edge
        const y=.541-.034*u-.011*max(0,-z)
          -(.094-.015*u)*opening+.006*sin(PI*u)+.621*h
        const reach=.057+.023*u+.043*opening+edge
        return P(s*(x*width+.002*facing),y,z*reach-.004)
      }
      turn(d,lapel,cream,6,34,.0053,.109,.034,s<0,tint(linen,.715))
      pipe(d,v=>lapel(.901,.014+.974*v,.00542),35,.00111*k,0xd9ad78)
      pipe(d,v=>lapel(.823,.02+.964*v,.00543),35,.00079*k,tint(cream,1.049))
    }
  },bind)
  // A single warp round the skirt. The two high points stay on the
  // chest and shoulder blades. Linen shows through both low armholes.
  const apronTop=(a:number)=>{
    const v=cos(a),u=abs(sin(a))
    const bib=.421-.021*max(0,-v)+.011*u*u-.01*max(0,v)**8
    return mix(bib,.263+.013*v,smooth(.654,.978,u))
  }
  const apron=(a:number,y:number,h=0)=>cloth(a,y,h+.0037*smooth(.16,.415,y))
  const skirt=(a:number,v:number,h=0)=>{
    const y=v<=.664?mix(hem,.212,v/.664):mix(.212,apronTop(a),(v-.664)/.336)
    return apron(a,y,h)
  }
  g.stock('cloth').piece(hip,d=>{
    rings(d,84,56,(a,v)=>skirt(a,v),(a,v)=>{
      const y=v<=.664?mix(hem,.212,v/.664):mix(.212,apronTop(a),(v-.664)/.336)
      const side=.233*smooth(.74,.983,abs(sin(a)))*smooth(.146,.283,y)
      const basket=.267*bell((a-(TAU-.706))/.384)*bell((y-.019)/.171)
      const strap=.257*bell((abs(sin(a))-.563)/.117)*smooth(.357,.417,y)
      const pinch=.211*max(0,cos(a))*bell(sin(a)/.234)*bell((y-.361-.055*abs(sin(a)))/.013)
      const crease=.169*max(0,cos(a))*bell((y-.235-.057*sin(a))/.014)*bell((sin(a)+.043)/.45)
      return tint(red,read(cut,y,4,1)*(1-side-basket-strap-pinch-crease))
    })
    const facing:Patch=(u,v,h)=>apron(TAU*u,apronTop(TAU*u)-.014+.015*v,h)
    const seam=[[.11,-.001,.71],[-.017,.0012,.84],[.059,.0039,.998],
      [.263,.0047,1.051],[.833,.0045,1.023],[1,.0031,.96],[1.028,.0002,.778],[.88,-.0017,.631]]
    rings(d,96,seam.length-1,(a,v)=>{
      const [y,h]=seam[Math.round(v*(seam.length-1))]
      return facing(a/TAU,y,h)
    },(_a,v)=>tint(red,seam[Math.round(v*(seam.length-1))][2]))
    for(const j of [0,1]){
      pipe(d,u=>facing(u,.122+.741*j,.00446),83,(j?.00122:.0014)*k,j?edge:fold)
    }
    // A rolled hem on the skirt and a short overlap at the centre.
    const edgeAt=(a:number,y:number,h=0)=>apron(a,hem+y,h)
    rings(d,76,6,(a,v)=>{
      const [y,h]=[[.031,-.017],[.012,-.015],[.003,-.008],[-.001,-.002],
        [.0001,.002],[.009,.0038],[.027,.003]][Math.round(v*6)]
      return edgeAt(a,y,h)
    },(a,v)=>tint(fold,.72+.346*v))
    pipe(d,v=>edgeAt(TAU*v,.031,.00174),73,.0022*k,f.lining)
    pipe(d,v=>edgeAt(TAU*v,.036,.00078),73,.00088*k,edge)
    rings(d,50,4,(a,v)=>P(.021*sin(a),.022,.015*cos(a)).lerp(
      edgeAt(a,.022,-.015),v),(_a,v)=>tint(fold,.319+.362*v))
    const placket:Patch=(u,v,h)=>apron(-.106+.142*u,mix(hem+.002,.145,v),h+.0028)
    turn(d,placket,tint(red,.942),3,24,.0043,.13,.017,false,fold)
    pipe(d,t=>placket(.85,t,.0043),24,.00149*k,f.lining)
    pipe(d,t=>placket(.094,t,.0042),25,.0011*k,tint(fold,1.168))
    // Small contrasting lockstitches sit proud of the return seam.
    for(let j=0;j<20;j++){
      pipe(d,t=>placket(.667,.031+.046*j+.023*t,.00471),2,.00091*k,0xe6a261,4)
    }
    for(const s of [-1,1]){
      for(const b of [0,1]){
        const seam=(v:number)=>apron(s*(1.329+.024*b+.026*sin(v*PI)),mix(hem+.035,.247,v),.00088)
        pipe(d,seam,34,.00102*k,b?edge:tint(fold,1.146))
      }
    }
  },bind)

  const angle=(y:number)=>.545+.104*smooth(.404,.465,y)+.237*smooth(.455,.503,y)
  for(const s of [-1,1]){
    const strap:Patch=(u,v,h)=>{
      const t=v*3,y=mix(.379,.488,min(1,t,3-t))
      const a=angle(y)+(.231+.059*smooth(.417,.485,y))*(u-.5)
      const A=cloth(s*a,y,h+.0064)
      const B=cloth(s*(PI-a),y,h+.0064)
      const w=clamp(t-1),turn=sin(w*PI)
      A.lerp(B,.5-.5*cos(w*PI))
      A.y+=k*turn*(.009+.005*(1-u)+h)
      A.x+=s*k*turn*(.003+.006*u)
      return A
    }
    g.stock('webbing').piece(hip,d=>{
      turn(d,strap,tint(red,.927),5,53,.006,.127,.023,s<0,fold)
      for(const b of [0,1]){
        pipe(d,t=>strap(.087+.826*b,.025+.948*t,.00616),56,.00102*k,b?edge:tint(fold,1.19))
      }
      const tab:Patch=(u,v,h)=>strap(.111+.778*u,.014+.103*v,.0048+h+.002*sin(PI*v))
      turn(d,tab,red,4,6,.00421,.162,.132,s<0)
    },bind)
    g.stock('metal').piece(hip,d=>{
      const frame=(u:number,v:number)=>strap(u,v,.0096)
      const base=d.count
      // Rounded mitres keep the small brass rail from folding back at a
      // sharp bend, even when a gesture rotates the whole shoulder.
      for(let i=0;i<20;i++){
        const j=Math.floor(i/5),q=(j+(i%5)*.25)*PI*.5
        const u=(j===0||j===3?.968:.032)+.142*cos(q)
        const v=(j<2?.175:.139)+.016*sin(q)
        const centre=frame(u,v)
        const along=frame(u+.008,v).sub(frame(u-.008,v)).normalize()
        const across=frame(u,v+.003).sub(frame(u,v-.003)).normalize()
        const n=V().crossVectors(along,across).normalize().multiplyScalar(s)
        const out=along.multiplyScalar(cos(q)).addScaledVector(across,sin(q)).normalize()
        for(let m=0;m<7;m++){
          const a=TAU*m/7
          d.add(centre.clone().addScaledVector(n,.0028*k*sin(a)).addScaledVector(out,.0028*k*cos(a)),
            tint(brass,.839+.163*sin(a)))
          const b=base+i*7,c=base+((i+1)%20)*7,r=(m+1)%7
          if(s>0)d.quad(b+m,c+m,c+r,b+r)
          else d.quad(b+r,c+r,c+m,b+m)
        }
      }
      pin(d,strap,.5,.061,.011,.0114*k,true)
    },bind)
  }
  // The six turning seeds on Nao's back are stitched over the weave.
  g.stock('knit').piece(hip,d=>{
    const height=(Y(.393)-Y(.261))/.128
    const motif=(x:number,y:number,h=0)=>apron(PI+x*height/width,.323+y*1.036,.00196+h)
    pipe(d,t=>motif(.058*sin(TAU*t),.058*cos(TAU*t)),45,.00234*k,0xf8af5d)
    pipe(d,t=>motif(.0124*sin(TAU*t),.0124*cos(TAU*t),.0003),22,.00318*k,cream)
    for(let j=0;j<6;j++){
      const seed:Patch=(u,v,h)=>{
        const r=.018+.03*v
        const a=(j+.196*v+.41*(u-.5)*sin(PI*(.015+.97*v)))*TAU/6
        return motif(r*sin(a),r*cos(a),h+.0025*sin(u*PI)*sin(v*PI))
      }
      d.sheet(4,9,(u,v)=>seed(u,v,0),(u,v)=>tint(j%2?0xf8b167:linen,.793+.261*u),undefined,true)
    }
  },bind)
  const pocket:Patch=(u,v,h)=>{
    const a=.413+.576*u+.069*(1-v)
    const y=-.111+.144*v+.012*sin(u*PI)*v-.005*sin(PI*u)
    const press=.0036*bell((u-.493+.126*v)/.196)-.0021*bell((u-.31)/.176)
    return apron(a,y,h+.0016+sin(PI*v)*(.011*sin(PI*u)+press))
  }
  g.stock('cloth').piece(hip,d=>{
    turn(d,pocket,tint(red,.895),11,14,.0062,.097,.096,false,fold)
    const roll:Patch=(u,v,h)=>pocket(u,.808+.195*v,.0051+h)
    turn(d,roll,edge,10,3,.00329,.091,.123)
    for(const u of [.044,.927]){
      pipe(d,t=>pocket(u,.052+.879*t,.0068),15,.00162*k,0xf5b46a)
    }
    pipe(d,t=>pocket(.081+.838*t,.048,.0067),10,.00154*k,0xf5b46a)
    for(let j=0;j<8;j++){
      const x=.092+.102*j
      pipe(d,t=>pocket(x+.063*t,.88,.0089),2,.00098*k,cream,4)
    }
  },bind)
  g.stock('metal').piece(hip,d=>pin(d,pocket,.5,.878,.0092,.0093*k,true),bind)
  const blue=f.scarf,dark=f.sash
  const sash=(a:number,y:number,h=0)=>apron(a,band-.014*sin(a)+y,.009+h)
  g.stock('cloth').piece(hip,d=>{
    const profile=[
      [-.038,-.009,.723],[-.04,-.001,.821],[-.037,.004,.954],[-.032,.007,1],
      [-.022,.009,.984],[-.009,.005,.925],[-.002,.001,.71],[.001,.005,.827],
      [.008,.009,1.026],[.021,.007,.986],[.028,.003,.803],[.032,.007,.952],
      [.041,.004,.968],[.043,-.003,.853],[.039,-.009,.754]
    ]
    const winding=(a:number,i:number,h=0)=>{
      const [y,j]=profile[i]
      const drift=.0047*sin(2*a+.37*i)+.0032*cos(a*3-.079*i)
      return sash(a,y+drift,j+h)
    }
    rings(d,74,profile.length-1,(a,v)=>winding(a,Math.round(v*14)),
      (a,v)=>tint(col(dark).lerp(col(blue),.245+.591*v),profile[Math.round(v*14)][2]))
    for(const i of [3,12])pipe(d,v=>winding(TAU*v,i,.00041),66,.00108*k,tint(blue,1.148))
    for(const s of [-1,1]){
      const loop:Patch=(u,v,h)=>sash(s*(2.268+.134*u),-.048+.098*v,
        .011+h-.024*(2*v-1)**4)
      turn(d,loop,tint(red,.791),3,11,.005,.104,.037,s<0)
    }
  },bind)
  const join=sash(.294,-.002,.024)
  g.stock('cloth').piece(hip,d=>{
    const dir=V(.875,-.018,-.42),up=V(.015,.995,-.027)
    const out=dir.clone().cross(up).normalize()
    oval(d,join,dir.clone().multiplyScalar(.044*k),up.clone().multiplyScalar(.034*k),
      out.clone().multiplyScalar(.026*k),tint(blue,.869),20,12)
    const ribbon:Patch=(u,v,h)=>{
      const a=v*PI-.5*PI,w=(u-.5)*.032+.026*sin(a)
      return join.clone().addScaledVector(dir,w*k)
        .addScaledVector(up,.033*k*sin(a)).addScaledVector(out,(.0252+h)*cos(a)*k+.0014*k)
    }
    d.sheet(6,13,(u,v)=>ribbon(u,v,.003*sin(u*PI)),u=>tint(blue,.78+.277*sin(u*PI)))
    pipe(d,t=>ribbon(.05,t,.0012),15,.00138*k,dark)
  },bind)
  const fringe:Joint[]=[]
  for(const j of [0,1]){
    const end=g.joint('Scarf tip '+j,hip.rest.clone().add(apron(.069+.451*j,-.047-.052*j,.047)))
    fringe.push(end)
    g.stock('cloth').piece(hip,d=>{
      const tail:Patch=(u,v,h)=>{
        const a=.294+(j-.5)*(.102+.349*v)+(.175+.099*v)*(u-.5)
        const y=band-.008-(.206+.053*j)*v+.009*v**5*(u-.41)
        const billow=.011*sin(PI*v)+.0043*cos(u*TAU+1.347*j)+.009*v**3
        return apron(a,y,.032+h+billow)
      }
      turn(d,tail,tint(blue,j===0?.957:.843),6,18,.0047,.119,.028,true,dark)
      for(const u of [.089,.916])pipe(d,v=>tail(u,.039+.934*v,.0045),20,.00096*k,dark)
    },(x,y,z)=>{
      const [a,b,w,c,r=0]=bind(x,y,z)
      const loose=.097*smooth(band,-.059,y/k)
      return [a,b,w*(1-loose),c,r*(1-loose),end,loose]
    })
  }
  const clothEnd=g.count
  const baseAngle=-.588
  const bagPoint=(angle:number,offset=0)=>apron(angle,band-.179,.091+offset)
  const loopPoint=(angle:number)=>sash(angle,.012,-.002)
  const bucket=bagPoint(baseAngle)
  const holder=g.joint('Reed holder',hip.rest.clone().add(bucket))
  const loops=g.joint('Reed holder loops',hip.rest.clone().add(loopPoint(baseAngle)))
  // A basket knitted from two sets of reed. The vertical stakes cross
  // alternate picks, leaving the opening and tool handles visible above.
  const warp=(x:number,y:number,z:number)=>V(k*(x*cos(baseAngle)+z*sin(baseAngle)),
    k*y,k*(z*cos(baseAngle)-x*sin(baseAngle)))
  const around=(x:number,y:number,z:number)=>warp(x,y,z).add(bucket)
  const hang:Influence=(_x,y)=>[holder,loops,smooth(.052,.165,y/k)]
  for(const s of [-1,1]){
    const sling:Patch=(u,v,h)=>{
      const x=s*.049+(u-.5)*.024
      const low=around(x,.024,-.033+h)
      const top=sash(baseAngle+.247*s+.148*(u-.5),.014,h-.004)
      const bow=.012*sin(v*PI)
      return low.lerp(top,v).add(warp(0,0,bow))
    }
    g.stock('leather').piece(hip,d=>{
      turn(d,sling,russet,3,10,.0055,.124,.059,false,tint(russet,.736))
      for(const j of [.111,.889])pipe(d,t=>sling(j,.111+.742*t,.00539),9,.00093*k,0xe5ab6b)
    },hang)
    g.stock('metal').piece(hip,d=>pin(d,sling,.5,.331,.005,.0059*k),hang)
  }
  const reed=0xe3a553,straw=0xf8bd68,root=0x97532e
  const woven=(a:number,y:number,h=0)=>{
    const width=.077+.0054*smooth(-.09,.053,y)
    const z=.041+.0021*sin(3*y)
    return warp((width+h)*sin(a),y,(z+h)*cos(a))
  }
  g.stock('webbing').piece(holder,d=>{
    const shell:Row[]=[
      [-.098,.016,.009,0,.748],[-.096,.054,.024,0,.821],
      [-.089,.072,.037,0,.927],[-.078,.076,.04,0,1],
      [.041,.081,.041,0,1],[.049,.077,.034,0,.89],
      [.032,.061,.028,0,.497],[.004,.058,.029,0,.274],[-.007,.011,.005,0,.243]
    ]
    rings(d,34,shell.length-1,(a,v)=>{
      const [y,x,z]=shell[Math.round(v*8)]
      return warp(sin(a)*x,y,cos(a)*z)
    },(_a,v)=>tint(root,shell[Math.round(v*8)][4]!))
    for(let i=0;i<18;i++){
      const a=TAU*i/18
      d.sheet(3,16,(u,v)=>woven(a+.139*(u-.5),-.074+.117*v,.001+.0018*sin(u*PI)),
        u=>tint(0xb57737,.829+.207*sin(PI*u)))
    }
    for(let j=0;j<8;j++){
      const y=-.072+.014*j
      rings(d,72,3,(a,v)=>{
        const h=.0027+.0025*cos(a*9+j*PI)+.0012*sin(PI*v)
        return woven(a,y+.0126*v,h)
      },(a,v)=>tint(j%2?reed:0xe6a35a,.819+.184*sin(v*PI)+.068*cos(a*9+j*PI)))
    }
    for(const y of [-.077,.041]){
      const welt:Row[]=[[-.009,-.002,.681],[-.007,.005,.812],[-.004,.008,.988],
        [.004,.008,1.051],[.008,.005,1],[.009,-.001,.928],[.004,-.006,.716]]
      rings(d,40,6,(a,v)=>{
        const [d,h]=welt[Math.round(v*6)]
        return woven(a,y+d,h)
      },(a,v)=>tint(straw,welt[Math.round(v*6)][2]))
      pipe(d,v=>woven(TAU*v,y-.005,.0075),38,.00114*k,tint(root,1.316))
    }
    for(const j of [-1,1]){
      const q=(x:number,y:number)=>woven(.221+j*x,y,.0063)
      d.stroke([q(0,-.078),q(.216,-.067),q(.297,-.075),q(.14,-.08),q(0,-.078)],
        .00242*k,straw,5,11)
      d.stroke([q(0,-.078),q(.114,-.095),q(.174,-.113+.005*j)],
        .00213*k,straw,5,7)
    }
  })
  // Four expedition tools. Each shaft slips down into the dark mouth.
  g.stock('leather').piece(holder,d=>{
    for(let i=0;i<4;i++){
      const x=(i-1.5)*.034,reach=.102+.009*sin(3.83*i)
      const axis=(t:number)=>warp(x*(1+.106*t),.002+reach*t,.009*t*cos(2*i))
      d.stroke([axis(0),axis(1)],t=>k*(.0088+.0034*t),
        i===1?0xc67d39:i===2?0x464651:russet,10,3)
      d.stroke([axis(.552),axis(.714)],.0121*k,i===3?0x4f7969:0xd59853,10,2)
      if(i>=2)oval(d,axis(.931),warp(i===2?.017:.014,0,0),
        warp(0,i===2?.031:.019,0),warp(0,0,.014),i===2?0x203b4b:0xc0e5bf)
    }
  })
  g.stock('metal').piece(holder,d=>{
    d.ring(warp(-.019,.108,.002),warp(.342,0,1).normalize(),.016*k,.0043*k,brass,17,7)
  })

  const tick=(t:number,walk:number,weight:number,bend:number)=>{
    for(const [j,end] of fringe.entries()){
      const ripple=.176*sin(t*3.6+j*1.4)+.08*cos(t*5+j)
      const contact=panels[1],q=hip.quaternion
      const impulse=(.044+.077*walk)*(1-.53*bend)
      const sway=sin(2.7*t+j-.76)+.31*cos(5.1*t+j)
      end.put(hip.carry(end).lerp(contact.carry(end),.82).add(V(0,.0025*abs(sway),.016+.008*sway)),
        rotate(.063*sway,.079*ripple,impulse*sway).premultiply(q.clone().slerp(contact.quaternion,.82)))
    }
    // Keep the basket inside the reaching forearm until her elbow is
    // beyond the tools. The two suspension straps then glide round the sash.
    const tuck=smooth(.014,.198,bend)*(1-smooth(.782,.979,bend))
    const shift=smooth(.713,1,bend)
    const angle=baseAngle+.381*tuck-1.374*shift+.234*walk
    const arc=bell((bend-.85)/.082)
    const clearance=(.059+.039*smooth(.42,.717,bend))*tuck+.086*arc
    const step=.013+.049*smooth(.014,.225,-panels[0].quaternion.x)
    const p=bagPoint(angle,-.007*shift+step*walk+clearance)
    holder.put(hip.at(p),rotate(.043*walk*weight-.405*tuck,angle-baseAngle,-.056*walk*weight).premultiply(hip.quaternion))
    const top=loopPoint(angle)
    const q=hip.quaternion.clone().slerp(chest.quaternion,.53)
    loops.put(hip.at(top).lerp(chest.at(top.clone().sub(chest.rest).add(hip.rest)),.53),
      rotate(0,angle-baseAngle).premultiply(q))
  }
  g.stock('cloth')
  return Object.assign(tick,{clothEnd})
}
