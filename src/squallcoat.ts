import {V,col,tint,type Hue} from './shape.ts'
import {mix,smooth,clamp,TAU} from './math.ts'
import {stitching,type Row,type Patch} from './lime.ts'
import type {Jacket,Sleeve} from './expedition.ts'
import {sleeveFold} from './sleeve-fold.ts'
import {weatherDrape} from './chapterlegs.ts'
import type {Influence} from './people.ts'
const {pipe,turn,rings,read}=stitching
const {sin,cos,exp,abs,min,max,PI}=Math
const bell=(x:number)=>exp(-x*x)

// The weather observer's sweater. Sections use metres above the hip on a
// neutral pattern. Rear and front meet at the same ribbing and side folds.
export function squallCoat({g,f,hip,chest,ribs,neck,legs,sleeves}:Jacket){
  const k=f.scale,H=(f.head-f.hip)/k
  // Fit over the shorts rather than adding a second full ease allowance
  // to the hips. The hem and front pocket share this same pattern.
  const seat=f.leg*1.72/k+.041,shoulder=f.chest/k
  const rose=col(f.coat),pearl=col(f.scarf)
  const thread=rose.clone().lerp(pearl,.31)
  const seam=rose.clone().multiply(col(0xd3aebc))
  const fold=rose.clone().multiply(col(0xc892a5))
  const Y=(y:number)=>y+(H-.522)*smooth(.089,.399,y)
  const P=(x:number,y:number,z:number)=>V(x*k,Y(y)*k,z*k)
  const drape=weatherDrape(hip,legs,chest,k,true)
  const torso:Influence=(x,y,z)=>{
    const h=y/k
    if(h<.224)return drape(x,y,z)
    const cap=smooth(.233,H-.053,h)*smooth(.57,1.19,abs(x)/f.chest)*
      (1-smooth(.086,.141,abs(z)/k))*.427
    return [chest,ribs,(1-cap)*smooth(.224,.339,h),sleeves[x>0?1:0].cap,cap]
  }
  const body:Row[]=[
    [-.053,seat-.005,.127,-.001,.61],[-.045,seat-.001,.128,0,.674],
    [-.032,seat+.008,.134,.001,.837],[-.012,seat+.009,.136,.002,.937],
    [.017,seat+.003,.135,.004,1],[.049,seat-.004,.131,.004,1.017],
    [.097,seat-.016,.125,.002,1],[.158,seat-.032,.12,.001,1],
    [.228,max(.154,seat-.041),.121,0,1],[.283,shoulder-.014,.128,.004,1],
    [.339,shoulder-.004,.135,.004,1],[.398,shoulder+.004,.126,.002,1],
    [.432,shoulder+.007,.111,.002,.97],[.454,shoulder-.003,.096,.001,.91],
    [.469,shoulder-.018,.085,0,.864],[.482,.132,.069,-.002,.83],
    [.491,.089,.058,0,.746],[.492,.065,.052,.001,.61],[.493,.044,.043,0,.53]
  ]
  const lift=(a:number)=>.0058*sin(a)**2-.0015*sin(3*a)
  const room=(a:number)=>.021*bell((abs(sin(a))-.742)/.372)
  // Keep the pocket and back full. Take in the two side seams through
  // the ribbing so a low forearm can swing past the waist.
  const sideDart=(u:number,y:number)=>.015*smooth(.65,.974,abs(u))*smooth(.117,.016,y)
  const knit=(a:number,y:number,h=0)=>{
    const u=sin(a),z=cos(a),q=abs(u)
    const hem=bell((y-.002)/.069)*smooth(-.042,-.009,y)
    const gather=.003*sin(9*a+5*y)+.002*sin(15*a-.76-6*y)
    // Two broad folds travel from under the arm toward the pocket opening.
    const crease=(q-.824)+.42*(y-.264)+.046*sin(6*y+u)
    const fall=bell((y-.287)/.144)
    const pleat=.0074*bell((crease-.086)/.085)-.0098*bell(crease/.057)
    const dart=.0036*bell((y-.085+.041*u+.019*cos(4*a))/.021)
    const rim=h+hem*gather+fall*pleat+dart-.003*hem*bell((y+.009*sin(4*a))/.008)
    const x=u*(read(body,y,1)+rim-sideDart(u,y))
    const n=z*(read(body,y,2)+rim+room(a)*smooth(.137,-.028,y))+read(body,y,3)
    const drop=.071*max(0,z)**4*smooth(.374,.494,y)
    const slope=.036*smooth(.066,.205,abs(x))*smooth(.343,.462,y)
    return P(x,y-drop-slope+lift(a)*smooth(.068,-.04,y),n)
  }
  const front=(x:number,y:number,h=0)=>{
    const a=Math.asin(clamp(x/read(body,y,1),-.997,.997))
    const p=knit(a,y)
    p.x=x*k;p.z+=h*k
    return p
  }
  g.stock('skin').piece(hip,d=>{
    const throat:Row[]=[
      [.388,.111,.081],[.417,.095,.073],[.441,.077,.064],
      [.457,.063,.058],[.481,.048,.05],[.522,.045,.047],
      [.545,.048,.05],[.599,.061,.059]
    ]
    rings(d,32,18,(a,t)=>{
      const y=.388+.211*t
      return P(sin(a)*read(throat,y,1),y,cos(a)*read(throat,y,2)-.002)
    },(a,v)=>{
      const shade=.77+.226*bell((v-.56)/.281)
      const chin=smooth(.573,.801,v)*smooth(-.581,.806,cos(a))
      return tint(f.skin,shade).multiply(col(0xffffff).lerp(col(0xba8877),chin))
    })
  },(_x,y)=>[chest,neck,smooth((H-.027)*k,(H+.051)*k,y)])
  g.stock('cloth').piece(hip,d=>{
    const rows=Array.from({length:48},(_,i)=>-.053+.532*i/47)
    // Closely spaced turns take the neckline under the skin at the nape.
    rows.push(.482,.486,.489,.491,.492,.493)
    const row=(v:number)=>rows[Math.round(v*(rows.length-1))]
    rings(d,72,rows.length-1,(a,v)=>knit(a,row(v)),(a,v)=>{
      const y=row(v)
      const q=abs(sin(a)),r=cos(a)
      const arm=.28*smooth(.797,.966,q)*smooth(.132,.322,y)*(1-smooth(.35,.46,y))
      const hood=.32*smooth(.24,-.804,r)*smooth(.226,.428,y)
      const tucked=.178*bell((y-.358+.068*q)/.063)*smooth(.681,.946,q)
      const pocket=.203*bell((y-.054)/.125)*smooth(.361,.611,r)
      const cord=.124*bell((q-.25)/.054)*bell((y-.352)/.113)*smooth(.741,1,r)
      return tint(rose,read(body,y,4,1)*(1-arm-hood-tucked-pocket-cord))
    })
    for(const s of [-1,1]){
      const line=(t:number,h:number,bias:number)=>knit(
        PI+s*(1.361+.038*sin(t*PI)+bias),-.035+.378*t,h)
      pipe(d,t=>line(t,.00079,0),24,.0012,tint(seam,.93))
      pipe(d,t=>line(t,.0007,.019),24,.00082,thread)
    }
  },torso)

  // A doubled rib-knit hem curves upward at the sides. Each side rides the
  // nearest thigh through the stride so the cuff can pass the shorts.
  g.stock('knit').piece(hip,d=>{
    const band:Row[]=[
      [-.089,-.005,-.008],[-.095,-.004,-.007],[-.097,-.002,-.003],
      [-.094,-.0005,0],[-.091,.001,.001],[-.074,.001,.002],
      [-.055,.002,.003],[-.048,.004,.004],[-.044,.002,.003],
      [-.043,-.006,-.007]
    ]
    const hem=(a:number,j:number,h=0)=>{
      const [y,x,z]=band[j]
      const u=sin(a),pull=.0012*sin(6*a+y*1.1)
      return P(u*(seat+x+h+pull-sideDart(u,y)),y+lift(a),cos(a)*(.133+z+h+pull+room(a)))
    }
    rings(d,64,band.length-1,(a,v)=>hem(a,Math.round(v*(band.length-1))),
      (a,v)=>tint(rose,(.652+.343*smooth(.13,.446,v))*(1-.244*smooth(.68,.968,v))))
    pipe(d,v=>hem(v*TAU,4,.0004),64,.00112,tint(thread,.923))
    pipe(d,v=>hem(v*TAU,7,.0001),64,.00142,seam)
  },torso)
  const pocket:Patch=(u,v,h)=>{
    const angular=smooth(.323,.983,v)
    const width=.132+.005*sin(v*PI)-.047*angular
    const x=(2*u-1)*width
    const y=-.029+.184*v+.002*sin(u*PI)*(1-v)
    const fold=.0047*sin(v*PI)*sin(2.4*PI*u+1.36)
    const crease=v-.212+.17*u-.061*sin(3.49*u-.91)
    const drape=.0086*sin(v*PI)*sin(u*PI)+.0046*bell((crease-.039)/.103)
    return front(x,y,.00062+h+fold+drape)
  }
  g.stock('cloth').piece(hip,d=>{
    turn(d,pocket,(u,v)=>tint(rose,.793+.229*smooth(.034,.267,v)
      -.093*bell((v-.483)/.19)*smooth(.782,.954,abs(2*u-1))),
      24,16,.0056,.029,.039,false,seam)
    for(const s of [0,1]){
      const lip:Patch=(u,v,h)=>pocket(mix(s,1-s,.011+.032*u),.339+.63*v,.004+h)
      turn(d,lip,tint(rose,.981),3,13,.0035,.142,.052,s===1)
      pipe(d,v=>pocket(s,.082+.888*v,.0032),23,.00231,tint(seam,.847))
      pipe(d,v=>lip(.776,.071+.857*v,.0034),13,.00079,thread)
      pipe(d,v=>pocket(mix(s,1-s,.019),.026+.287*v,.0055),9,.00082,thread)
    }
    pipe(d,u=>pocket(.015+.97*u,.978,.0054),22,.00123,seam)
    pipe(d,u=>pocket(.026+.948*u,.96,.0056),22,.00082,thread)
    pipe(d,u=>pocket(.019+.962*u,.027,.0058),22,.0011,tint(rose,.793))
  },torso)
  // Double cloth at the throat. A dropped front makes room for the chin.
  // The inside shares the rolled edge with the brighter outer binding.
  const collar=(a:number,t:number,h=0)=>{
    const r=cos(a),u=sin(a),fold=.0025*sin(2.38*t+a)*u
    const v=max(0,r)
    const top=.499-.035*v**3-.02*v**16+.013*max(-r,0)
    const lower=.443+.011*max(-r,0)-.044*v**3
    const y=mix(lower,top,t)+fold
    const ease=.003*sin(t*PI)+.0014*sin(a*3+.13)
    const x=mix(.115,.073,t)+ease+h
    const z=mix(.101,.066,t)+ease+.013*v**3+h
    return P(x*u,y,z*r-.006)
  }
  g.stock('cloth').piece(hip,d=>{
    // Close the return on the same vertices. Both lines of binding are
    // knitted courses, so there are no capped threads crossing at the V.
    const start=d.count
    const profile:Row[]=[
      [.016,-.013,.59],[.001,-.006,.62],[.015,0,.758],
      [.056,.002,.873],[.14,.003,1],[.28,.003,1.035],
      [.464,.001,.987],[.656,0,.984],[.802,.001,1],
      [.918,.003,.991],[.986,.003,1.062],[1,.001,1.087],
      [1,-.003,1.056],[.973,-.007,1],[.777,-.009,.872],
      [.569,-.01,.729],[.325,-.012,.636],[.122,-.012,.599]
    ]
    rings(d,72,profile.length-1,(a,v)=>{
      const [t,h]=profile[Math.round(v*(profile.length-1))]
      return collar(a,t,h)
    },(a,v)=>{
      const [, ,shade]=profile[Math.round(v*(profile.length-1))]
      return tint(v>.69?seam:rose,shade)
    })
    const end=d.count-72
    for(let i=0;i<72;i++){
      const j=(i+1)%72
      d.quad(end+i,end+j,start+j,start+i)
    }
    for(const [t,h,r,tone] of [[.903,.0027,.022,tint(rose,.822)],[.849,.0019,.016,tint(thread,1.026)]] as const){
      rings(d,72,4,(a,v)=>collar(a,t+r*(2*v-1),h+.0017*sin(PI*v)-.0005),tone)
    }
    for(const s of [-1,1]){
      pipe(d,v=>collar(s*(.106+.433*v),.067+.067*sin(PI*v),.0036),13,.0011,seam)
    }
  },torso)
  const hood:Patch=(u,v,h)=>{
    const a=(2*u-1)*1.271,edge=sin(a),centre=cos(a)
    const width=.104+.021*smooth(.082,.711,v)-.036*smooth(.543,1,v)
    const x=edge*width
    const y=mix(.281+.104*edge*edge,.477-.023*centre+.004*sin(3*a),v)
    const crease=v-.489-.218*edge*edge
    const curl=.008*bell((crease-.163)/.129)-.007*bell(crease/.118)
    const roll=.0055*bell((edge+.18-.307*v)/.359)
    const fold=.029*sin(.993*PI*v)+.007*sin(PI*v)-.016*smooth(.787,1,v)
    const z=-.055-(.073+fold+curl+roll)*centre+.039*smooth(.567,1,v)*edge**4
    const p=P(x,y,z)
    const cut=Math.asin(clamp(x/read(body,y,1),-.972,.972))
    p.lerp(knit(PI-cut,y,.001),smooth(.31,.004,v))
    p.x+=k*h*edge*.647
    p.z-=k*h*(.562+.438*centre)
    return p
  }
  g.stock('cloth').piece(hip,d=>{
    turn(d,hood,(u,v)=>{
      const crease=v-.489-.218*sin((2*u-1)*1.271)**2
      return tint(rose,.881+.132*v-.127*bell(crease/.116))
    },34,17,.0082,.042,.061,true,seam)
    pipe(d,u=>hood(.024+.952*u,.957,.0064),33,.0033,thread,7)
    pipe(d,u=>hood(.028+.944*u,.921,.0085),31,.00121,seam)
    pipe(d,v=>hood(.5,.021+.926*v,.0084),22,.00124,seam)
    for(const s of [-1,1])pipe(d,v=>hood(.5+s*.009,.026+.902*v,.0084),22,.0008,thread)
  },torso)
  // A young sailfin, embroidered in relief. Its fins and eyes sample the
  // fleece underneath, so the badge follows the same breathing folds.
  g.stock('knit').piece(hip,d=>{
    const cloud=(a:number)=>{
      const u=-sin(a),v=cos(a),fin=bell((v-.164)/.193)
      const tip=.009*bell((u+.19)/.231)*max(0,v)
      return [(.0305+.0117*fin)*u,.025*v+.006*fin+tip]
    }
    function stitch(at:(a:number)=>number[],x:number,y:number,h:number,c:Hue,n=12){
      const edge=[[1,-.001,.697],[.993,.0004,.86],[.902,.0011,1.05],[.62,.00174,1],[.292,.002,1]]
      rings(d,n,4,(a,v)=>{
        const [w,z]=edge[Math.round(v*4)], [u,t]=at(a)
        return front(x+w*u,y+w*t,h+z)
      },(a,v)=>tint(c,edge[Math.round(v*4)][2]))
      const tip=d.add(front(x,y,h+.00218),c)
      for(let i=0;i<n;i++)d.indices.push(tip-n+i,tip-n+(i+1)%n,tip)
    }
    const point=(rx:number,ry:number)=>(a:number)=>[-rx*sin(a),ry*cos(a)]
    const badge=.324
    stitch(cloud,0,badge,.0011,pearl,42)
    pipe(d,t=>{
      const [x,y]=cloud(t*TAU)
      return front(x,badge+y,.001)
    },43,.00095,tint(seam,.916))
    for(const s of [-1,1]){
      stitch(point(.0023,.00328),.0098*s,badge-.001,.00339,0x60435b)
      stitch(point(.0035,.0019),.0168*s,badge-.005,.00314,tint(rose,.974))
    }
  },torso)
  for(const s of [-1,1]){
    const a=s*.395,t=.572
    const eye=collar(a,t,.0043)
    const normal=V().crossVectors(collar(a+.01,t).sub(collar(a-.01,t)),
      collar(a,t+.01).sub(collar(a,t-.01))).normalize()
    const cord=(v:number)=>{
      const lift=.0085+.0038*sin(v*PI)
      const y=.425-(s<0?.211:.202)*v
      const x=s*(.043+.013*sin(1.896*v))+.0015*sin(5*v)
      const p=front(x,y,lift)
      p.z=max(p.z,eye.z+k*(.006-.022*v))
      return p.lerp(eye,smooth(.136,0,v))
    }
    // Increasing the weight of the pelvis towards the tip lets the cord
    // trail a turn. A small clavicle influence lifts it with a greeting.
    const sway:Influence=(_x,y)=>{
      const v=smooth(H-.105,.206,y/k)
      const swing=.171*v,cap=.041*v*v
      const rib=(1-swing-cap)*smooth(.224,.339,y/k)
      return [chest,ribs,rib,hip,swing,sleeves[s>0?1:0].cap,cap]
    }
    g.stock('metal').piece(hip,d=>{
      d.ring(eye,normal,.0086*k,.0019*k,0xc59b7d,22,7)
      d.ring(eye,normal,.0062*k,.0011*k,tint(fold,.716),18,6)
    },torso)
    g.stock('knit').piece(hip,d=>{
      pipe(d,cord,28,.0053*k,tint(pearl,.932),11)
      pipe(d,v=>cord(v).add(V(.0029*k,0,.00425*k)),25,.0007*k,tint(pearl,1.081))
    },sway)
    g.stock('metal').piece(hip,d=>{
      const end=cord(1)
      const cap=[
        [-.016,.0017,.623],[-.015,.005,.727],[-.013,.0054,.879],
        [-.003,.0057,.91],[.001,.0065,1.02],[.0023,.0061,.896],[.0026,.0048,.82]
      ]
      rings(d,16,cap.length-1,(a,v)=>{
        const [y,r]=cap[Math.round(v*(cap.length-1))]
        return V(sin(a)*r,y,cos(a)*r).multiplyScalar(k).add(end)
      },(a,v)=>tint(0xc49f83,cap[Math.round(v*(cap.length-1))][2]))
    },sway)
  }
  g.stock('cloth')
}

const sleeveCut:Row[]=[
  [.052,.038,.04,0,.63],[.056,.045,.048,0,.698],[.067,.052,.056,0,.831],
  [.083,.055,.059,-.001,.957],[.124,.057,.062,-.003,.998],
  [.169,.058,.064,-.004,1],[.214,.057,.061,-.005,.979],
  [.248,.055,.06,-.003,.886],[.267,.056,.061,-.002,.968],
  [.305,.057,.063,-.002,1.012],[.355,.057,.064,0,.998],
  [.426,.057,.066,0,1],[.487,.059,.068,.001,1],
  [.532,.061,.069,.001,.982],[.569,.059,.066,.001,.968],
  [.593,.054,.059,0,.916],[.613,.043,.046,-.002,.865],
  [.626,.026,.028,-.002,.813],[.631,.009,.011,-.003,.792]
]
export function squallSleeve(spec:Sleeve){
  const {g,f,s,rig,wrist,elbow,shoulder}=spec
  const k=f.scale,scale=f.arm/.567
  const rose=col(f.coat),pearl=col(f.scarf)
  const seam=rose.clone().multiply(col(0xd3a7b4))
  const sleeve=sleeveFold(spec,(x,y,z)=>{
    const v=(y/scale-.266)/.134
    if(abs(v)>=1){
      // Let the arm carry the crown as it lifts past the hood. Equal
      // opposing twists would flatten the shoulder on narrow frames.
      const weights=rig.jacket(x,y,z)
      if(weights[1]===rig.cap)weights[2]*=.68
      // Allow the wrist to turn inside the loose knit. The piping then
      // follows the forearm without winding back across the cuff.
      if(weights[1]===elbow)weights[2]+=.625*(1-weights[2])
      return weights
    }
    const t=v*(1.076-.076*v**2),loft=.017*(1-t*t)**2
    return [rig.hinge,elbow,(1-t)**2*.25-loft,shoulder,(1+t)**2*.25-loft]
  })
  const fabric=(a:number,t:number,h=0)=>{
    const u=sin(a),z=cos(a),near=bell((t-.079)/.061)
    const pull=.0026*sin(8*a+12*t)+.0016*sin(12*a-9*t)
    const fold=t-.252+.032*u-.014*z
    const tuck=bell((t-.284)/.089)*(.0031*bell((fold-.041)/.029)
      -.0053*bell(fold/.021))*(.69+.31*z)
    const twist=.0027*bell((t-.184)/.128)*cos(3*a+14*t+s*.267)
    const grain=.0023*bell((t-.418)/.148)*sin(4*a+.472*sin(21*t))
    // Fleece bunches against the ribbed cuff. One diagonal fold opens
    // towards the inner elbow while a shorter one falls over the wrist.
    const diagonal=t-.149-.047*u+.004*s-.012*z
    const ridge=(.71+.24*z-.048*u)*(.0052*bell((diagonal-.037)/.035)
      -.0064*bell(diagonal/.023))
    const pleat=t-.319-.045*u+.028*z
    const dart=(.58+.42*z)*(.0034*bell((pleat-.024)/.023)-.0048*bell(pleat/.017))
    const r=h+near*pull+tuck+twist+grain+ridge+dart
    // Flatten the inner fleece between cuff and elbow. The outer stripe
    // stays on the original sleeve line and the wrist opening stays round.
    const press=.018*bell((t-.155)/.091)*smooth(.058,.1,t)*((1-u)*.5)**1.4
    // Start turning the cap at the piping instead of kinking one row
    // above it. Leave enough cloth over the joint for an overhead reach.
    const crown=.012*bell((t-.573)/.07)*smooth(.631,.58,t)
    const x=(read(sleeveCut,t,1)+r)*u+press+.002-.011*smooth(.35,.525,t)-.035*smooth(.49,.631,t)+crown
    const dy=.0031*sin(5*a-.371)*near+.023*sin(a-1.37)*bell((t-.253)/.074)
    const y=t+dy+.015*u*bell((t-.165)/.093)-.010*u*smooth(.43,.573,t)*(1-smooth(.583,.631,t))
    return V(s*k*x,scale*(y-.015*smooth(.46,.63,t)),k*((read(sleeveCut,t,2)+r)*z+read(sleeveCut,t,3)))
  }
  g.stock('skin').piece(wrist,d=>{
    rings(d,24,5,(a,v)=>V((.021+.005*v)*sin(a),.003+.081*v,
      (.025+.004*v)*cos(a)).multiplyScalar(k),(a,v)=>{
      const palm=col(f.skin)
      palm.r*=1.009;palm.g*=.996;palm.b*=.999
      return palm.lerp(tint(f.skin,.51),smooth(.073,.494,v))
    })
  },rig.skin)
  g.stock('cloth').piece(wrist,d=>{
    const y:number[]=[]
    for(let j=1;j<sleeveCut.length;j++){
      const p=sleeveCut[j-1][0],q=sleeveCut[j][0]
      const count=1+Math.floor((q-p)/.0136)
      for(let i=0;i<count;i++)y.push(mix(p,q,i/count))
    }
    y.push(.631)
    const row=(v:number)=>y[Math.round(v*(y.length-1))]
    rings(d,40,y.length-1,(a,v)=>fabric(a*s,row(v)),(a,v)=>{
      const t=row(v),u=sin(a)*s
      const inner=.236*smooth(.147,.315,t)*smooth(.235,-.89,u)
      const fold=.115*bell((t-.249+.032*u-.014*cos(a))/.022)
      const turn=.085*bell((t-.149-.047*u+.004*s-.012*cos(a))/.022)
      return tint(rose,read(sleeveCut,t,4,1)*(1-inner-fold-turn))
    })
    const top=d.add(V(s*k*(-.044),scale*.6175,-.003*k),tint(rose,.792))
    for(let i=0;i<40;i++)d.indices.push(top-40+i,top-40+(i+1)%40,top)
    for(const b of [0,.008]){
      pipe(d,v=>fabric(v*TAU,.483+b+.018*sin(v*TAU+.42),.00066),
        40,.001,b?tint(rose,1.062):seam)
    }
    // Use the same row intervals across the stripe as on the woven cloth.
    // This keeps the narrow trim seated through the steep wrist gather.
    const stripe=y.filter(t=>t<.489)
    d.sheet(4,stripe.length,(u,v)=>{
      // Sew the stripe down the side, clear of the elbow crease.
      const a=1.73+.11*(u-.5)
      const upper=.483+.018*sin(a+.42)
      const h=.00093+.00082*sin(u*PI)
      return fabric(a,v===1?upper:stripe[Math.round(v*stripe.length)],h)
    },(u,v)=>tint(pearl,.819+.141*sin(u*PI)),undefined,s<0)
  },sleeve)
  g.stock('knit').piece(wrist,d=>{
    const band=[
      [.028,.028,.032,.62],[.009,.031,.037,.573],[.007,.035,.041,.714],
      [.008,.038,.045,.814],[.012,.039,.046,.916],[.042,.042,.048,.978],
      [.057,.043,.048,.849],[.062,.044,.047,.694],[.065,.039,.04,.638]
    ]
    const rib=(a:number,v:number,h=0)=>{
      const [y,x,z]=band[v],ridge=.00051*cos(28*a)
      return V((x+h+ridge)*sin(a),y,(z+h+ridge)*cos(a)).multiplyScalar(k)
    }
    rings(d,84,band.length-1,(a,v)=>rib(a,Math.round(v*(band.length-1))),
      (a,v)=>tint(rose,band[Math.round(v*(band.length-1))][3]*(.981+.036*cos(28*a))))
    pipe(d,v=>rib(TAU*v,4,.00014),36,.00098,tint(rose,1.074))
  },sleeve)
  g.stock('cloth')
}
