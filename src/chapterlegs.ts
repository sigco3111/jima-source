import type { Vector3 } from 'three'
import { V, col, tint, type Draw } from './shape.ts'
import { clamp, mix, smooth, TAU } from './math.ts'
import type { Boot } from './expedition.ts'
import type { Joint, Influence } from './people.ts'
import { patternTools, type Row } from './fieldlegs.ts'

const {abs,sin,cos,max,min,pow,PI}=Math
const {thread,rings,turning,join,bell,section,power,binding,outline}=patternTools
const violet=0x633e69,fig=0x392c4a,orchid=0xb56684,marigold=0xf0b261
const espresso=0x412b3a,port=0x804743,brass=0xd99c52,oak=0x302032
const reed=0x277578,shoal=0x427379,sea=0x96c7bc,reef=0x224951
const cloud=0xfff4d8,foam=0xcceddb,peach=0xf3956e
const skirt=(b:Boot)=>b.style===8
const hem=(b:Boot)=>skirt(b)?-.177:-.183
const lengthOf=(b:Boot)=>(b.f.hip-b.knee.rest.y)/b.f.scale

// Set the stocking and the uncovered part of the knee on the same leg.
// All dimensions below are relative to the patella in the fitted body.
function shins(b:Boot){
  const {f,knee,thigh,foot,s,g}=b,k=f.scale
  const ink=skirt(b)
  const at=(foot.rest.y-knee.rest.y)/k
  const calf=(v:number)=>mix(at+.058,-.078,v)
  const end=ink?-.038:calf(.797),top=lengthOf(b)+hem(b)
  const arc:Row[]=[
    [-.061,.041,.045,-.002,.978],[-.041,.041,.043,.004,.987],
    [-.016,.044,.046,.008,1.016],[.008,.046,.049,.007,1.024],
    [.028,.047,.051,.004,1.016],[.053,.049,.054,.002,1],
    [.084,.053,.058,-.002,1],[mix(.084,top-.03,.58),.059,.063,-.004,1],
  ]
  const tintAt=col(f.skin).multiply(col(0xffacac))
  const posture=(p:Vector3,a:number)=>{
    const h=p.y,x=sin(a)*s,z=cos(a)
    const front=max(0,z)**5
    p.z+=front*(.0048*bell(h/.033)-.0018*bell((h+.033)/.014))
    p.x+=s*(.0032*bell((h-calf(.657))/.053)-.0044*bell(h/.073)+.0017*bell((h-.135)/.084))
    p.x+=sin(a)*(.0036*bell((h-.048)/.036)*max(0,-x)+.003*bell((h-calf(.791)+.016*x)/.057))
    p.z-=.0028*bell((h+.011)/.024)*min(0,z)
  }
  const seat:Row[]=[
    [top-.03,.065,.071,-.004,.992],[top-.009,.068,.073,-.004,.916],
    [top+.01,.068,.074,-.004,.711],[top+.031,.065,.07,-.004,.49],[top+.045,.057,.061,-.004,.396],
  ]
  const skin:Row[]=[...arc,...seat]
  if(!ink)skin.unshift(
    [end-.03,.041,.045,-.011,.631],[end-.009,.046,.05,-.011,.842],
    [end+.012,.048,.052,-.009,.979],[mix(end,-.061,.56),.046,.05,-.007,1])
  const weight:Influence=(_,y,z)=>{
    const h=y/k
    if(h<at+.152)return [foot,knee,smooth(.001,.144,h-at)]
    const arc=mix(.088,.079,smooth(-.037,.045,z/k))
    return [knee,thigh,smooth(-arc,arc,h)]
  }
  g.stock('skin').piece(knee,d=>{
    turning(d,skin,f.skin,32,k,3,posture,(a,t)=>{
      const y=section(skin,t,0)
      return col(f.skin).lerp(tintAt,.301*bell((y-.003)/.039)*max(0,cos(a))**2+.045)
    })
  },weight)
  const ribs:Row[]=ink?[
    [at+.009,.036,.041,-.003,.61],[at+.035,.039,.042,-.004,.771],
    [at+.054,.044,.046,-.004,.97],[at+.062,.042,.046,-.005,.941],
    [calf(.104),.039,.044,-.005,1.023],[calf(.314),.04,.045,-.006,1],
    [calf(.526),.046,.052,-.007,1],[calf(.754),.054,.058,-.012,1.022],
    [calf(.906),.052,.054,-.007,1.023],[-.093,.048,.052,-.006,1],
    [-.088,.049,.052,-.005,.873],[-.082,.052,.055,-.005,1.038],
    [-.073,.052,.055,-.004,1.036],[-.069,.051,.054,-.003,1],
    [-.064,.051,.054,-.003,1.036],[-.054,.05,.052,-.001,1],
    [end-.006,.049,.051,.003,1.028],[end-.003,.049,.051,.003,1.042],
    [end,.047,.049,.004,.956],[end-.002,.042,.045,.004,.814],[end-.012,.038,.041,.002,.583],
  ]:[]
  if(!ink){
    // A loose gather sits over the trainer. The next two folds travel up
    // the shin at different angles. Their height scales with the leg.
    const profile=[
      [.0,.036,.043,.704],[.074,.039,.045,.851],[.133,.044,.048,.904],
      [.177,.052,.055,1.032],[.213,.054,.057,1.062],[.246,.051,.054,.924],
      [.276,.045,.049,.684],[.312,.051,.055,.911],[.387,.059,.062,1.057],
      [.424,.059,.062,1.061],[.503,.051,.054,.964],[.537,.047,.051,.731],
      [.587,.052,.057,.991],[.669,.057,.062,1.025],[.746,.055,.059,1],
      [.814,.053,.057,.897],[.831,.057,.061,.961],[.866,.059,.063,1.018],
      [.942,.058,.062,1.047],[.986,.058,.063,1.06],[1,.056,.061,1.036],
      [.996,.051,.055,.881],[.936,.048,.051,.662],
    ]
    for(const [t,x,z,value] of profile)ribs.push([mix(at+.008,end,t),x,z,-.004-.006*t,value])
  }
  const rib=(a:number,t:number)=>pow(.5+.5*cos(16*a+.72*sin(a*3+t*.29)),2)
  const shape=(p:Vector3,a:number,t:number)=>{
    posture(p,a)
    const groove=1-(ink?.014:.037)*rib(a,t)
    p.x*=groove;p.z*=groove
    if(ink){
      p.y+=.004*cos(a-1.57*s)*smooth(-.155,-.048,p.y)
    }else{
      p.y+=.0081*sin(a*2+s*t*.413)*smooth(.038,.102,p.y-at)*smooth(end,end-.051,p.y)
      p.y+=.0038*sin(a+.223*t)
    }
  }
  g.stock('knit').piece(knee,d=>{
    // Dye lives on the curved knit itself. The scalloped border stays
    // registered as the calf bends, including between the gathers.
    const dye=(a:number,t:number)=>{
      const pull=.963-.111*rib(a,t)
      if(ink){
        const chevron=abs((a*8/PI+8)%2-1)
        const y=t-1.3*chevron
        const wool=t<10.5?fig:t<12?reed:t<16?violet:t<17?marigold:fig
        return tint(col(wool).lerp(col(0xe7ae84),.815*bell((y-12.93)/.539)),pull)
      }
      const tide=t+.721*sin(3*a+.958*s)-.451*sin(5*a+1.19*s)
      const layer=col(reef).lerp(col(shoal),smooth(2,4,t))
        .lerp(col(sea),smooth(5.6,6.8,tide))
        .lerp(col(cloud),smooth(8.31,9.04,tide))
        .lerp(col(peach),smooth(9.51,10.34,tide))
        .lerp(col(foam),smooth(11.48,12.81,tide))
        .lerp(col(sea),smooth(15.04,16.01,t))
        .lerp(col(reef),smooth(17.35,18.11,t))
        .lerp(col(foam),smooth(18.62,19.24,t))
      return tint(layer,pull+.05)
    }
    turning(d,ribs,fig,64,k,2,shape,dye)
  },weight)
}
type Pair=[Boot,Boot]
type Surface=(a:number,h:number,lift?:number)=>Vector3
const seam=-.013

// The sweater ribbing and the shorts move together where they overlap.
// The front of a full pocket describes a longer arc than the seat when
// crouching. Spread that bend up to the ribs so the fabric cannot double
// back into the moving thighs. The lower bindings stay on their own leg.
export function weatherDrape(hip:Joint,legs:{thigh:Joint}[],chest:Joint,k:number,knit=false):Influence{
  return (x,y,z)=>{
    const h=y/k
    // The single knitted band bridges both moving thighs. A narrow handoff
    // sized for separate short legs stretches its centre stitches on a step.
    const span=knit?.097:mix(.021,.044,smooth(-.167,seam-.017,h))
    const side=smooth(-span,span,x/k)
    const front=smooth(-.016,.084,z/k)*smooth(-.159,-.091,h)
    const pull=mix(1-smooth(-.121,.089,h),(.224-h)/.384,front)
    const torso=smooth(.063,.224,h)*(1-pull)
    return [hip,legs[0].thigh,pull*(1-side),legs[1].thigh,pull*side,chest,torso]
  }
}

// A split leaf panel flares over each side seam on the weather shorts.
function shorts(pair:Pair){
  const [{f,g,hip}]=pair,k=f.scale
  const ink=skirt(pair[0]),bottom=hem(pair[0]),r=f.leg/k
  const material=ink?0x38243f:0x2d4a56
  const chest=g.joints.find(b=>b.name==='Spine')!
  const top=ink?.021:.015
  const bind:Influence=!ink?weatherDrape(hip,pair,chest,k):(x,y)=>{
    const h=y/k
    // The centre seam shares tension across the pelvis, but the turned
    // hem on each side must travel with its own leg on a narrow build.
    const span=mix(.021,.044,smooth(bottom+.016,seam-.017,h))
    const side=smooth(-span,span,x/k)
    const pull=1-smooth(-.121,.089,h)
    return [hip,pair[0].thigh,pull*(1-side),pair[1].thigh,pull*side,chest,smooth(.055,.265,h)]
  }
  const waist:Surface=(a,h,lift=0)=>{
    const taper=smooth(seam,ink?.093:.022,h)
    const rx=mix(r*2+(ink?-.024:-.016),f.waist/k+(ink?.004:-.009),taper)
    const rz=mix(ink?.086:.098,ink?.094:.081,taper)
    const tuck=.0012*sin(8*a+19*h)
    return V((rx+tuck+lift)*sin(a),h,-.004+(rz+tuck+lift)*cos(a)).multiplyScalar(k)
  }
  const front=24,inside=12,m=16,turn=.59
  const heading=(i:number)=>i<front?mix(-turn,PI+turn,i/front):mix(PI+turn,TAU-turn,(i-front)/inside)
  g.stock('cloth').piece(hip,d=>{
    const belt:number[]=[],shared:number[]=[]
    for(const {s} of pair){
      const leg:Surface=(a,h,lift=0)=>{
        const x=sin(a),z=cos(a),di=h-bottom,t=clamp(di/(seam-bottom))
        const rise=ink?.002*x:.017*max(0,x)**5-.004*x+.003*cos(4*a)
        const stress=bell((di-.059-.026*x)/.012)-.63*bell((di-.075-.026*x)/.012)
        const fold=sin(t*PI)*(.00169*sin(4*a+s+h*8)-.0045*stress*max(0,z))
        const inside=ink?smooth(.023,.081,di):0
        const flare=ink?0:.006*(1-smooth(.008,.135,di))
        const width=(ink?.0775:.075)+.007*smooth(.004,.08,di)+fold+lift-.012*inside+flare*max(0,x)
        const deep=.082+.008*smooth(.003,.101,di)+fold+lift-.012*inside+.67*flare
        const p=V(s*(r+x*width),h+rise*(1-smooth(.0,.087,di)),z*deep-.004)
        const bind=smooth(bottom+.036,seam,h)
        if(bind>0){
          const part=(a+turn)/(PI+2*turn)
          const aim=waist(s*clamp(part)*PI,seam,lift).multiplyScalar(1/k)
          if(part>1){
            const v=(a-PI-turn)/(PI-2*turn)
            aim.x=0
            const radius=ink?.086:.098
            aim.z=-.004+mix(-radius,radius,mix(v,smooth(0,1,v),.492))
            aim.y=seam-.057*sin(PI*v)
          }
          p.x=mix(p.x,aim.x,bind);p.z=mix(p.z,aim.z,bind)
          p.y+=(aim.y-seam)*smooth(bottom+.016,seam,h)
        }
        return p.multiplyScalar(k)
      }
      let last:number[]=[]
      for(let j=0;j<=m;j++){
        const y=mix(bottom,seam,j/m)
        const row:number[]=[]
        for(let i=0;i<front+inside;i++){
          const a=heading(i),ridge=i===0||i>=front,q=i===0?inside:i-front
          let id=j===m&&ridge?shared[q]:undefined
          if(id===undefined){
            const colour=tint(material,(1-.228*max(0,-sin(a))**4)*mix(.796,1,smooth(0,2,j)))
            id=d.add(leg(a,y),colour)
          }
          if(j===m){
            if(ridge)shared[q]=id
            if(i<=front)belt[(s>0?i:2*front-i)%(2*front)]=id
          }
          row.push(id)
        }
        if(j)join(d,last,row,s<0)
        last=row
      }
      // Turn the binding around the hem and close the underside back
      // inside the opaque cloth. No single-sided edge at a low camera.
      const lip:Row[]=[
        [.013,-.004,0,0,.576],[.002,-.004,0,0,.66],[-.001,-.003,0,0,.778],
        [-.001,.0001,0,0,1],[.001,.0021,0,0,1.088],
        [.009,.0021,0,0,1.03],[.01,-.001,0,0,.897],
      ]
      const welt=ink?fig:sea
      rings(d,front+inside,lip.length-1,(a,i)=>{
        const h=bottom+lip[i][0]
        // Use the same angular interval as the leg's shared inside seam.
        return leg(heading(Math.round(a*(front+inside)/TAU)),h,lip[i][1])
      },(_,i)=>tint(!ink&&i===4?cloud:welt,lip[i][4]),s<0)
      if(!ink){
        const flap=(u:number,v:number,back=0)=>{
          const a=1.386+.773*(u-.5)*(1-.21*v)+.061*v
          const y=mix(bottom+.012+.011*u+.021*abs(2*u-1),bottom+.115,v)
          return leg(a,y,.0029+.0021*sin(PI*u)-.0063*back)
        }
        panel(d,8,9,flap,shoal,s<0)
        thread(d,t=>flap(t,.049),cloud,.00132*k,11)
        thread(d,t=>flap(t,.121),peach,.00108*k,11)
        thread(d,t=>flap(.49,.132+.15*t),cloud,.00175*k,5)
      }
    }
    let last=belt
    for(let j=1;j<=7;j++){
      const row:number[]=[]
      for(let i=0;i<front*2;i++)row.push(d.add(waist(TAU*i/(front*2),mix(seam,top,j/7)),material))
      join(d,last,row)
      last=row
    }
  },bind)
}


// Four-point wind rose shared by the brass closure and the trainer labels.
function compass(d:Draw,point:(u:number,v:number,back:number)=>Vector3,lit:number,edge:number){
  const centre=d.add(point(0,0,0),lit)
  const corners:number[]=[],sides:number[]=[]
  for(let i=0;i<8;i++){
    const t=i*PI/4,r=i%2?.334:i===2?1.152:1
    const u=r*cos(t),v=r*sin(t)
    corners.push(d.add(point(u,v,0),edge))
    sides.push(d.add(point(u,v,0),tint(edge,.76)))
    d.add(point(u,v,1),tint(edge,.61))
  }
  for(let i=0;i<8;i++){
    const j=(i+1)%8
    d.indices.push(centre,corners[i],corners[j])
    d.quad(sides[i],sides[i]+1,sides[j]+1,sides[j])
  }
}

const moving=new WeakMap<Joint,(time:number)=>void>()
export function chapterMotion(hip:Joint,time:number){moving.get(hip)?.(time)}

function pleats(pair:Pair){
  const [{hip,g,f}]=pair,k=f.scale,waist=f.waist/k
  const spine=g.joints.find(j=>j.name==='Spine')!
  // The front pleats bridge the leading thigh. The back of the wrap
  // follows the trailing leg. Side pleats still belong to their own leg.
  const helpers=[1,-1].map(side=>g.joint(side>0?'Skort front':'Skort back',hip.rest.clone()))
  const angle=V(1,0,0),swing=hip.quaternion.clone(),inv=hip.quaternion.clone(),axis=V()
  const lead=({thigh,knee}:Boot)=>{
    axis.subVectors(knee.position,thigh.position).applyQuaternion(inv)
    return Math.atan2(axis.z,-axis.y)
  }
  moving.set(hip,time=>{
    inv.copy(hip.quaternion).invert()
    const a=lead(pair[0]),b=lead(pair[1])
    // Round the handover as the knees pass. Outside this small arc each
    // helper follows its leading knee exactly. Motion is independent of fps.
    const split=.5*abs(a-b),span=split+max(0,.03-split)**2/.06
    for(let i=0;i<2;i++){
      const side=i?-1:1
      const swingAngle=.5*(a+b)+side*span
      const step=i?min(.024,swingAngle):max(-.024,swingAngle)
      const wind=.011*sin(2.23*time+.65*side)
      swing.setFromAxisAngle(angle,-.846*step+wind).premultiply(hip.quaternion)
      helpers[i].put(hip.position,swing)
    }
  })
  const bind:Influence=(x,y,z)=>{
    const h=y/k
    if(h>.049)return [hip,spine,smooth(.055,.265,h)]
    const share=smooth(-.121,.121,x/k),t=smooth(.049,-.158,h)
    // Weight around the wrap. An X threshold pulls neighbouring folds
    // apart when their depths differ, especially on a narrow fit.
    const across=Math.atan2(abs(x),abs(z))/(PI*.5)
    const centre=1-mix(across,smooth(0,1,across),.28)
    const pull=t*(1-centre)
    return [hip,pair[0].thigh,pull*(1-share),pair[1].thigh,pull*share,helpers[z>0?0:1],t*centre]
  }
  const width=(t:number)=>mix(waist+.013,.216,t**.548)
  const start=(a:number)=>.084+.01*cos(a)
  const beltDepth=(a:number)=>.048+.009*cos(a-.39)
  const depth=(t:number)=>mix(.109,.166,t**.633)+.0033*sin(PI*t)
  const count=16
  // Each fold has a long face, a narrow returned edge and a shaded valley.
  // Open the pleats gradually from the seam into the turned hem.
  const cut=(a:number,v:number,extra=0)=>{
    const y0=start(a)-beltDepth(a)+.002
    const opening=smooth(.012,.644,v)
    const phi=count*a+.411*sin(a-.72)+v*(.269+.121*sin(a*3))
    const q=sin(phi),c=cos(phi)
    const shade=(.0056*q-.0039*cos(2*phi)+.0024*sin(3*phi))*opening
    const turn=a+(.021*c+.006*sin(2*phi))*opening
    const loose=(.0019*sin(5*a-.54*v)+.0011*cos(7*a+v))*v
    const hem=-.222+.012*cos(a)-.012*sin(a-.37)+.004*cos(phi)
    const x=sin(turn),z=cos(turn)
    const r=shade+loose+extra
    return V((width(v)+r)*x,mix(y0,hem,v),-.005*v+(depth(v)+r)*z*(1+.189*x*x)).multiplyScalar(k)
  }
  const band=(a:number,v:number,lift=0)=>{
    const r=lift+.00236*sin(PI*v)+.00086*sin(3*PI*v+.6*sin(3*a))
    return V((waist+.015-.009*v+r)*sin(a),start(a)-beltDepth(a)*(1-v),
      (.11-.008*v+r)*cos(a)).multiplyScalar(k)
  }
  g.stock('cloth').piece(hip,d=>{
    const n=count*10
    const rows=[1,.999,.989,.972,.967,.96,.953,.936,.821,.687,.548,.412,.291,.187,.108,.054,.021,0]
    rings(d,n,rows.length-1,(a,j)=>cut(a,rows[j],j===0?-.0023:j===1?.00058:0),(a,j)=>{
      const v=rows[j]
      const angle=a*count+.411*sin(a-.72)+v*.269
      const shade=1+.14*sin(angle)-.269*pow(max(0,cos(angle-.093)),9)*smooth(.136,.723,v)
      const petal=col(violet).lerp(col(0x8c476d),smooth(.25,.98,v)*(.53+.25*sin(3*a+.86)))
      const pigment=j===1?orchid:j===4?marigold:j===5?orchid:petal
      return tint(pigment,shade*(j===0?.58:.864+.143*smooth(0,.371,v)))
    })
    // An inner facing follows every fold. Keep its edge turned inside.
    rings(d,n,2,(a,j)=>cut(a,[.939,.994,1][j],[-.006,-.0049,-.0023][j]),tint(violet,.49))
  },bind)
  g.stock('cloth').piece(hip,d=>{
    // The sash wraps back over itself and is held at the right hip
    // by the weaver's brass wind rose. Follow the skirt's own folds
    // down the two loose ends, right through the moving side seam.
    rings(d,72,8,(a,j)=>band(a,j/8),(a,j)=>tint(j===0||j===8?reef:reed,
      .896+.192*sin(j*.866+a*.33)+.051*sin(15*a)))
    for(const v of [.096,.926])thread(d,t=>band(TAU*t,v,.00084),sea,.00101*k,72,4)
    const cross=(u:number,v:number,back=0)=>band(-1.612+2.262*u,
      .231+.407*u-.154*sin(PI*u)+.269*(v-.5),.0029+.00187*sin(v*PI)-.0048*back)
    panel(d,36,5,cross,0x379590)
    thread(d,u=>cross(u,.167),0xf0be7a,.00108*k,36,4)
    for(const side of [-1,1]){
      const ribbon=(u:number,v:number,back=0)=>{
        const longer=side<0
        const a=.648+(u-.5)*(longer?.261:.211)+side*(.281*v+.069*sin(PI*v))
        const out=(longer?.009:.0057)+.0013*sin(PI*u)-.0034*back
        const low=(longer?.421:.257)+.069*(1-abs(2*u-1))
        const base=band(a,mix(.572,0,smooth(0,.195,v)),out)
        const flap=cut(a,low*smooth(.117,1,v),out+.0014)
        return base.lerp(flap,smooth(.116,.229,v))
      }
      panel(d,10,17,ribbon,side<0?0x258685:0x205e67,true,true)
      for(const u of [.083,.917])thread(d,v=>ribbon(u,v),sea,.00118*k,18,4)
      for(const v of [.834,.924])thread(d,u=>ribbon(u,v),v>.9?marigold:peach,.00122*k,12,4)
    }
  },bind)
  g.stock('metal').piece(hip,d=>{
    const a=.648,point=band(a,.529,.012)
    const n=V(.11*sin(a),.03,waist*cos(a)).normalize()
    const x=V(n.z,0,-n.x).normalize(),y=n.clone().cross(x)
    const at=(u:number,v:number,r:number)=>point.clone().addScaledVector(x,u*k).addScaledVector(y,v*k).addScaledVector(n,r*k)
    d.ring(point,n,.019*k,.00198*k,brass,24,6)
    d.beam(at(0,0,-.014),at(0,0,.00028),.036*k,.036*k,0x263447,V(0,1,0),.57)
    const petal=(u:number,v:number,back:number)=>at((u-v)*.0092,(u+v)*.0092,(u===0&&v===0?.00152:.00077)-.00112*back)
    compass(d,petal,0xfbc680,0xc6783e)
    compass(d,(u,v,back)=>at(.0158*u,.0157*v,(u===0&&v===0?.00312:.00194)-.00236*back),0xffedb6,0xffcf79)
    d.ring(at(0,0,.00307),n,.00387*k,.0014*k,0x83e1c7,15,5)
  },bind)
}
function underfoot(b:Boot){
  const {g,f,foot}=b,k=f.scale,ink=skirt(b)
  const {edge,centre,extent,rise,width,bow}=outline(b)
  const arch=(z:number)=>ink?.015*bell((z+.004)/.038):.003*bell((z-.016)/.042)
  const rubber=ink?oak:0x26474c
  g.stock('rubber').piece(foot,d=>{
    // Contact blocks meet footSample's heel and toe pivots. Leave the
    // space below the arch open and raise the ends above the roll line.
    const rail=ink?[[-.072,-.046],[-.041,-.019],[.027,.061],[.065,.096],[.1,.131],[.135,.161]]:
      [[-.072,-.044],[-.041,-.011],[-.008,.023],[.026,.053],[.056,.09],[.094,.127],[.13,.161]]
    for(const [low,high] of rail){
      const begin=d.count,n=14,mid=(low+high)*.5
      rings(d,n,3,(a,j)=>{
        const z=mid+power(cos(a),.362)*.5*(high-low)*[1,1.043,1.044,.908][j]
        const q=(z-centre)/extent
        const w=width(q)*pow(max(.001,1-abs(q)**(2/.834)),.724/2)
        const x=.902*(bow(q)+w*power(sin(a),.36)*(j===0?.881:.987))
        const y=[-.087,-.085,-.078,-.072][j]+rise(z)+smooth(1,3,j)*arch(z)
        return V(x,y,z).multiplyScalar(k)
      },(_,j)=>tint(rubber,.786+.084*j))
      const p=d.add(V(0,-.087,mid).multiplyScalar(k),tint(rubber,.772))
      for(let i=0;i<n;i++)d.indices.push(p,begin+(i+1)%n,begin+i)
    }
    const heights=ink?[-.08,-.079,-.076,-.061,-.058,-.057,-.055,-.052,-.049,-.047]:
      [-.08,-.079,-.075,-.069,-.067,-.065,-.059,-.051,-.045,-.043]
    const widths=[.921,.963,.996,1,.984,.973,1.014,1.008,.981,.932]
    const base=d.count,n=ink?44:64
    // The two rubber guards are moulded into the sole. Move one column
    // of vertices along either side of each colour change for a crisp edge.
    const footbed=(a:number,j:number)=>{
      if(ink)return a
      const rear=cos(a)<0,limit=rear?6:4
      const distance=Math.round(Math.acos(abs(cos(a)))*n/TAU)
      const span=(rear?.739:.491)*(1-.342*smooth(0,8,j))
      const x=distance<=limit?span*distance/limit:
        mix(span+.008,PI*.5,(distance-limit-1)/(n/4-limit-1))
      return (sin(a)<0?-1:1)*(rear?PI-x:x)
    }
    const guard=(a:number)=>Math.round(Math.acos(abs(cos(a)))*n/TAU)<=(cos(a)<0?6:4)
    const rim=(a:number,j:number,out=0)=>{
      const p=edge(a,widths[j]+out,heights[j])
      p.x*=.922
      const lip=smooth(0,8,j)
      p.y+=mix(arch(p.z),.003*bell((p.z+.043)/.071),lip)
      if(!ink)p.y+=lip*(.0047*bell((p.z+.03)/.049)+.006*max(cos(a),0)**7)
      return p.multiplyScalar(k)
    }
    rings(d,n,9,(a,j)=>rim(footbed(a,j),j,!ink&&guard(a)?.017*sin(j/9*PI):0),(a,j)=>{
      const sole=ink?0x36232a:0x507f7d,welt=ink?0x764439:cloud
      const shade=[.641,.81,.976,1,.792,.736,.944,1.03,1.112,.801][j]
      return tint(!ink&&guard(a)&&j<8?peach:j<5?sole:welt,shade)
    })
    for(let i=0;i<n/2;i++){
      const left=base+i,right=base+(n-i)%n,next=base+n-1-i
      if(i)d.indices.push(left,right,next)
      if(i+1<n/2)d.indices.push(left,next,left+1)
    }
    if(ink)thread(d,t=>rim(TAU*t,8,.001),0xad7354,.00101*k,44,4)
  })
}

type Overlay=(u:number,v:number,back?:number)=>Vector3
// Edge turns join the raised panel to the shoe. Keep the outer edge sharp
// and allow the tongue to have a cloth backing above the top of the shoe.
function panel(d:Draw,n:number,m:number,p:Overlay,hue:number,flip=false,lining=false){
  const welt=tint(hue,.767)
  d.sheet(n,m,p,hue,undefined,flip)
  for(const edge of [0,1]){
    d.sheet(n,1,(u,v)=>p(u,edge,1-v),welt,undefined,flip!==(edge===1))
    d.sheet(m,1,(u,v)=>p(edge,u,1-v),welt,undefined,flip!==(edge===0))
  }
  if(lining)d.sheet(n,m,(u,v)=>p(u,v,1),welt,undefined,!flip)
}

// Both cuts use a low athletic last. The darker leather derby has a
// longer instep and separate cap. The trainer has a padded collar.
function footwear(b:Boot){
  const {g,f,s,foot}=b,k=f.scale,ink=skirt(b)
  const bind=binding(b)
  const {edge}=outline(b)
  const last:Row[]=[
    [ink?-.053:-.049,.053,.126,.051,.891],[-.038,.053,.124,.049,.958],
    [-.029,.052,.121,.047,1.01],[-.016,.051,.113,.043,1.071],
    [-.006,.049,.093,.029,1.02],[.006,.048,.078,.016,1],
    [.021,.048,.065,.006,.972],[.032,ink?.049:.046,ink?.057:.054,.002,1.074],
    [ink?.047:.04,ink?.05:.043,ink?.056:.051,-.001,1],
    [ink?.05:.044,ink?.047:.04,ink?.054:.047,-.001,1.013],
    [.039,.036,.043,-.002,.741],[.019,.033,.039,-.002,.552],
  ]
  const shell=(a:number,t:number,out=0)=>{
    const front=1-smooth(2,6.6,t)
    const x=power(sin(a),1-.279*front),z=power(cos(a),1-.164*front)
    const curve=max(z,0)**3
    const wide=1+front*(.122*z+.088*bell((z-.524)/.409)-.083*bell((z+.127)/.338))
    const bend=front*s*(.004*bell(z/.422)-.007*bell((z-.858)/.29))
    const p=V(x*section(last,t,1)*wide+bend,
      section(last,t,0)+curve*front*(.006+.0068*bell((t-2.08)/1.21)),
      section(last,t,3)+z*section(last,t,2))
    if(t<1.74){
      const rim=edge(a,.929,last[0][0])
      rim.x*=.922
      p.lerp(rim,1-smooth(0,1.74,t))
    }
    const rise=smooth(.87,3.43,t)*smooth(6.56,4,t)
    const n=V(sin(a),rise*curve*1.61,cos(a)*(1-.62*rise)).normalize()
    return p.addScaledVector(n,out).multiplyScalar(k)
  }
  const base=ink?espresso:sea,trim=ink?port:0x28595c
  g.stock(ink?'leather':'cloth').piece(foot,d=>{
    rings(d,40,22,(a,j)=>shell(a,.5*j),(a,j)=>tint(base,section(last,.5*j,4)))
    const cap=(u:number,v:number,back=0)=>shell(2.224*(u-.5),.311+v*(.555+2.644*sin(PI*u)**.776),
      .00152+.000973*sin(PI*v)-.0037*back)
    panel(d,22,8,cap,ink?0x563236:cloud)
    thread(d,t=>cap(t,.993),ink?0x2b1920:reed,.00144*k,25,5)
    thread(d,t=>cap(t,.912),ink?0xbe805c:peach,.00074*k,23,4)
    const heel=(u:number,v:number,back=0)=>shell(PI+2.282*(u-.5),.463+v*(.713+4.77*sin(PI*u)**.88),.00191-.0031*back)
    panel(d,18,8,heel,ink?0x402838:shoal)
    thread(d,t=>heel(t,.963),ink?0x945942:foam,.00148*k,22)
    for(const sign of [-1,1]){
      const lace=(u:number,v:number,back=0)=>{
        const a=mix(.397,1.018,u)-.062*v
        return shell(sign*a,mix(3.51-1.28*u,7.50-.319*u,v),.00178+.00219*sin(u*PI)-.0052*back)
      }
      panel(d,7,11,lace,trim,sign<0)
      thread(d,v=>lace(.981,.019+.962*v,.33*smooth(.867,1,v)),ink?0xcf7b54:0xfdd985,.00133*k,14)
      if(!ink){
        // Three flared ribs fan out from the instep to protect the side.
        for(let i=0;i<3;i++){
          const fan=(u:number,v:number,back=0)=>{
            const q=sin(PI*v)
            const a=1.24+.327*i+.176*(i-1)*v+.124*cos(PI*v)+(u-.5)*(.173+.123*q)
            const h=.197+v*(3.55+i*.721-.108*abs(2*u-1))
            return shell(sign*a,h,.00226+.00187*sin(PI*u)+.00081*q-.0062*back)
          }
          panel(d,4,11,fan,i===1?peach:foam,sign<0)
          thread(d,t=>fan(.5,t),i===1?cloud:sea,.00106*k,11)
        }
      }
    }
    const tongue=(u:number,v:number,back=0)=>{
      const p=shell((u-.5)*.976,3.616+4.41*v,.00251+.00244*sin(PI*u)-.0066*back)
      p.y+=pow(v,5)*(.018+.006*sin(PI*u))*k
      p.z+=pow(v,4)*(.006-.0038*back)*k
      return p
    }
    panel(d,10,13,tongue,ink?espresso:reef,false,true)
    thread(d,t=>tongue(t,.994,.24),ink?0x72423c:sea,.00243*k,16)
    if(!ink){
      const badge=(u:number,v:number,back=0)=>{
        const p=tongue(.269+.462*u,.817+.123*v)
        p.z+=(.00148-.003*back)*k
        return p
      }
      panel(d,6,4,badge,peach)
      compass(d,(u,v,back)=>badge(.5+.286*u,.481+.37*v,-.275+.422*back),0xfff9f4,cloud)
    }
  },bind)

  g.stock('leather').piece(foot,d=>{
    const point=(u:number,v:number,back=0)=>{
      const a=mix(.636,TAU-.636,u)
      return shell(a,6.43+3.67*v,.00156+(ink?.0018:.0039)*sin(PI*v)-.0059*back)
    }
    panel(d,28,8,point,ink?0x412439:reef)
    thread(d,t=>point(t,.572),ink?0xf1a16b:foam,.00147*k,32)
  },bind)
  if(!ink){
    // Wide straps cross the tongue at opposing angles. Their ends tuck
    // beneath the side guard. A short coral tab makes each buckle legible.
    g.stock('webbing').piece(foot,d=>{
      for(const i of [0,1]){
        const strap=(u:number,v:number,back=0)=>{
          const pad=sin(PI*u)
          const h=4.112+1.774*i+(2*i-1)*(.764*(u-.5)+.139*pad)+.811*(v-.5)
          return shell(s*(u-.5)*1.89,h,.00297+.00691*pad+.00141*sin(PI*v)-.0042*back)
        }
        panel(d,18,5,strap,i===0?foam:cloud,s<0,true)
        for(const t of [.117,.861])thread(d,u=>strap(u,t),i?peach:reed,.00116*k,20,5)
        const loop=(u:number,v:number,back=0)=>strap(.76+.132*u,-.016+1.032*v,back-.433)
        panel(d,4,6,loop,peach,s<0)
        thread(d,t=>loop(.55,t),marigold,.00163*k,6)
      }
    },bind)
    return
  }
  const holes=[3.831,4.735,5.723,6.813]
  g.stock('metal').piece(foot,d=>{
    for(const h of holes)for(const side of [-1,1]){
      const p=shell(.532*side,h,.0052)
      d.ring(p,p.clone().sub(shell(.532*side,h)).normalize(),.00386*k,.0014*k,brass,9,4)
    }
  },bind)
  g.stock('webbing').piece(foot,d=>{
    const colour=0xeda765
    const radius=.00251*k
    for(let j=0;j<holes.length-1;j++)for(const side of [-1,1]){
      const lift=side>0?.0112:.00501
      thread(d,t=>shell(.532*(2*t-1)*side,mix(holes[j],holes[j+1],t),.0067+lift*sin(PI*t)),colour,radius,9,6)
    }
    thread(d,t=>shell(.532*(2*t-1),holes[0],.0064),colour,radius,9,6)
    const knot=shell(.132*s,holes.at(-1)!+.232,.0114)
    const p=(x:number,y:number,z:number)=>knot.clone().addScaledVector(V(s*x,y,z),k)
    for(const dir of [-1,1]){
      const eye=shell(.532*dir,holes.at(-1)!, .00619)
      d.stroke([eye,eye.clone().lerp(knot,.51).addScaledVector(V(0,.004,.007),k),knot],radius,colour,6,6)
      d.stroke([knot,p(.018*dir,.011,0),p(.037*dir,.014,-.008),p(.041*dir,.006,-.009),
        p(.029*dir,0,-.005),p(.014*dir,-.003,.002),knot],radius,colour,6,18)
      const tail=p(.046*dir,-.028,-.011)
      const bend=p(.034*dir,-.01,.001)
      d.stroke([p(.001*dir,-.001,.002),p(.016*dir,-.003,.007),bend,tail],
        t=>radius*(1+.106*smooth(.807,.893,t)),(_,v)=>v>.847?reed:colour,6,13)
    }
    thread(d,t=>p(.004*cos(TAU*t),.003*sin(TAU*t),.0031),colour,.00346*k,10,6)
  },bind)
}

const waiting=new WeakMap<Joint,Boot>()
export function chapterLeg(data:Boot){
  const other=waiting.get(data.hip)
  if(other){
    waiting.delete(data.hip)
    const pair:Pair=data.s<0?[data,other]:[other,data]
    shorts(pair)
    if(skirt(data))pleats(pair)
  }else waiting.set(data.hip,data)
  shins(data)
  underfoot(data)
  footwear(data)
  data.g.stock('cloth')
}
