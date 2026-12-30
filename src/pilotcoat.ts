import * as T from 'three'
import {V,col,tint,type Draw,type Hue,type Tone} from './shape.ts'
import {TAU,clamp,mix,smooth} from './math.ts'
import type {Influence,Joint,Surface,Tailor} from './people.ts'
import type {Jacket,Sleeve} from './expedition.ts'
import {sleeveFold} from './sleeve-fold.ts'

const {abs,cos,sin,max,min,PI,exp,floor}=Math
const fog=0xc2d5ce,thread=0xdbe4d7,socket=0x132032,zinc=0x81929a
const bell=(p:number,c:number,r:number)=>exp(-(((p-c)/r)**2))
type Path=(t:number,lift?:number)=>T.Vector3
type Patch=(u:number,v:number,lift?:number)=>T.Vector3
type Piece=ReturnType<typeof pattern>

// Draw on a metre pattern before fitting. A seam, its button and the cloth
// underneath all inherit the same continuous skin field.
function pattern(g:Tailor,root:Joint,k:number,skin:Influence){
  return (stock:Surface,work:(d:Draw)=>void)=>{
    g.stock(stock).piece(root,d=>{
      const start=d.pos.length
      work(d)
      for(let i=start;i<d.pos.length;i++)d.pos[i]*=k
    },skin)
  }
}
function row(table:number[][],v:number){
  const h=table.length-1,x=clamp(v,0,h),i=min(h-1,floor(x)),t=x-i
  const a=table[max(0,i-1)],b=table[i],c=table[i+1],e=table[min(i+2,h)]
  return b.map((p,j)=>p+.5*t*(c[j]-a[j]+t*(2*a[j]-5*p+4*c[j]-e[j]+t*(3*(p-c[j])+e[j]-a[j]))))
}
function pipe(d:Draw,path:Path,r:number,dye:Hue,n=30){
  const points=Array.from({length:n+1},(_,i)=>path(i/n))
  d.stroke(points,r,dye,r>.0014?6:4,n,1,points[0].distanceToSquared(points[n])>1e-14)
}
// On a tapering panel the same diagonal cannot follow both corners.
// Prefer the short connection as the rows approach or leave an armhole.
function panel(d:Draw,a:number,b:number,c:number,e:number){
  const p=d.pos
  const dist=(u:number,v:number)=>(p[3*u]-p[3*v])**2+
    (p[3*u+1]-p[3*v+1])**2+(p[3*u+2]-p[3*v+2])**2
  if(dist(a,c)<dist(b,e))d.quad(b,c,e,a)
  else d.quad(a,b,c,e)
}
function rings(d:Draw,n:number,m:number,p:Patch,dye:Tone){
  for(let y=0;y<=m;y++)for(let x=0;x<n;x++){
    const a=TAU*x/n,v=y/m,pt=p(a,v)
    const i=d.add(pt,typeof dye==='function'?dye(a,v,pt):dye,x/n,v)
    if(y){
      const j=x===n-1?i-n+1:i+1
      d.quad(i-n,j-n,j,i)
    }
  }
}
// A raised ridge between two entry points for each length of thread.
function stitches(d:Draw,path:Path,dye:Hue,count:number,r=.00056){
  const dark=tint(dye,.58)
  for(let i=0;i<count;i++){
    const t=(i+.5)/count,h=.34/count
    const a=path(t-h),b=path(t+h),c=path(t)
    const out=path(t,.001).sub(c).normalize()
    const edge=V().crossVectors(out,b.clone().sub(a)).normalize()
    a.addScaledVector(out,-.00114)
    b.addScaledVector(out,-.00114)
    const l=d.add(a,dark),p=d.add(c.clone().addScaledVector(edge,-r),dark)
    const m=d.add(c.clone().addScaledVector(out,r*1.54),dye)
    const q=d.add(c.clone().addScaledVector(edge,r),dark),end=d.add(b,dark)
    d.indices.push(l,p,m,m,p,end,l,m,q,q,m,end)
  }
}
// A pressed stud with a dark gasket, turned metal bevel and recessed face.
function fastener(d:Draw,centre:T.Vector3,normal:T.Vector3,r:number,cap:Hue=zinc){
  const n=normal.normalize(),u=V().crossVectors(V(0,1,0),n).normalize()
  const v=V().crossVectors(n,u),N=16
  const rings:[number,number,Hue][]=[
    [1.10,-.0019,socket],[1.10,.0008,socket],[.96,.0016,0x495564],
    [.88,.0023,0x9aa9aa],[.68,.00256,cap],[.56,.0021,cap]
  ]
  for(let j=0;j<rings.length;j++){
    const [rad,y,dye]=rings[j]
    for(let i=0;i<N;i++){
      const a=TAU*i/N,p=centre.clone().addScaledVector(n,y)
        .addScaledVector(u,cos(a)*r*rad).addScaledVector(v,sin(a)*r*rad)
      const k=d.add(p,dye)
      if(j){
        const l=i+1===N?k+1-N:k+1
        d.quad(k-N,l-N,l,k)
      }
    }
  }
  const k=d.add(centre.clone().addScaledVector(n,.0022),cap)
  for(let i=0;i<N;i++)d.indices.push(k-N+i,k-N+(i+1)%N,k)
}
// Close all four cut edges at their exact sample positions, including
// tight curves and corners when looking up at the back of a flap.
function turned(d:Draw,p:Patch,n:number,m:number,sign:number,dye:Tone,edge:Hue,h=.0025){
  d.sheet(n,m,p,dye,undefined,sign<0)
  d.sheet(n,m,(u,v)=>p(u,v,-h),edge,undefined,sign>0)
  for(const side of [0,1]){
    d.sheet(1,m,(u,v)=>p(side,v,-u*h),edge,undefined,(side?sign:-sign)<0)
    d.sheet(n,1,(u,v)=>p(u,side,-v*h),edge,undefined,(side?-sign:sign)<0)
  }
}

const sleeveN=48
// Round the underside of the raised sleeve through the back of the
// armhole. Both cuts use the same return so the seam closes at every size.
function roundUnderarm(p:T.Vector3,s:number,x:number,z:number,ease:number){
  const turn=ease*smooth(-.06,.76,-x)*smooth(-.16,.69,-z)
  p.x-=s*.018*turn
  p.y-=.008*turn
  return p
}

// Shared raglan boundary in shoulder coordinates. The underarm is cut
// narrower and a little higher to clear the side when the arm comes down.
function drop(s:number,a:number,lift=0,blend=1){
  const x=s*sin(a),z=cos(a),pit=smooth(-.15,-1,x)
  // Bias the opening toward the breast at the front of the armpit.
  // The sleeve and yoke both sample this edge even during full reach.
  const gusset=max(0,z)**2*smooth(.03,.57,-x)
  // Draw in the outer raglan and move its centre back over the humerus.
  // Both the yoke and the last sleeve row share this sloping edge.
  const p=V(s*((.060+lift)*x+.002+.008*pit-.011*gusset+.0025*smooth(.0,.91,x)),
    -.145-.006*x+.004*z,(.062+lift)*z+.001-.0045*smooth(-.937,-.726,x)-.007*gusset-.006*max(0,z)**3*smooth(-.1,.59,x))
  return roundUnderarm(p,s,x,z,blend)
}

export function pilotSleeve(spec:Sleeve){
  const {g,f,s,wrist,elbow,shoulder,rig}=spec
  const k=f.scale,full=f.arm/k,fore=(elbow.rest.y-wrist.rest.y)/k
  const indigo=f.coat,ochre=f.scarf
  const cut=pattern(g,wrist,k,sleeveFold(spec,(x,y,z)=>{
    // Spread flexion over the elbow dart. Keep the strap on the forearm
    // while the palm turns underneath the cuff.
    // End the dart before the lowest point on the raglan. The entire
    // sleeve edge must follow the same joint as its matching coat edge.
    const h=y/k-fore,u=h/(h<0?.117:min(.117,full-fore-.158))
    if(u<=-1)return rig.jacket(x,y,z)
    if(u>=1)return [elbow,shoulder,1]
    const t=u*(1.5-.5*u*u)
    const hinge=.5*(1-t*t)
    return [rig.hinge,elbow,(1-hinge)*(.5-.5*t),shoulder,(1-hinge)*(.5+.5*t)]
  }))
  pattern(g,wrist,k,rig.skin)('skin',d=>{
    const base=col(f.skin).multiply(new T.Color(1.009,.996,.999))
    // Match the shallow taper 5.5 mm into the hand's subdivided wrist.
    // The forearm swells only after this overlap, beneath the open cuff.
    rings(d,40,8,(a,v)=>V((.021205-.00108*v+.00465*v*v)*sin(a),
      .0055+.0615*v,(.025083-.00167*v+.0052*v*v)*cos(a)),
      (_a,v)=>tint(base,1-.46*smooth(.16,.69,v)))
  })

  // Radial section through the cuff return, stitched band and elbow.
  // Each row gives height above wrist, radii, rise on the front and value.
  // Follow the length of each bone. Fixed intervals near the hinge
  // squeezed two rows almost flat on the pilot's shorter patterns.
  const lower=(t:number)=>mix(.145,fore,t)
  const upper=(t:number)=>mix(fore,full-.145,t)
  // Shallow cuff return. Spread the ease above it along the forearm,
  // then pull it back at the hinge before opening into the upper sleeve.
  const table=[
    [.048,.021,.024,.001,.36],[.032,.0245,.0285,.001,.47],
    [.025,.028,.032,.001,.65],[.026,.0305,.034,.001,.99],
    [.032,.031,.0345,.001,1.08],[.053,.032,.035,.001,.99],
    [.067,.033,.036,.002,1.02],[.07,.033,.036,.002,.85],
    [.072,.0325,.0355,.002,.68],[.079,.0335,.0365,.002,.86],
    [.094,.035,.038,.004,1.04],[.11,.0365,.039,.005,1],
    [.127,.0385,.041,.006,.98],[.145,.042,.045,.006,1.02],
    [lower(.24),.045,.049,.005,.98],[lower(.47),.047,.051,.004,1.01],
    [lower(.69),.0475,.051,.002,.98],[lower(.88),.048,.051,0,.94],
    [fore+.006,.048,.052,-.002,1],[upper(.26),.051,.055,-.005,1.04],
    [upper(.464),.054,.057,-.005,.99],[upper(.64),.055,.058,-.004,.96],
    [upper(.783),.055,.058,-.002,1.02],[upper(.9),.057,.06,.001,.99],
    [upper(1),.061,.062,.004,.92]
  ]
  const last=table.length-1
  const wrinkle=(a:number,y:number)=>{
    const x=s*sin(a),z=cos(a),elbowDistance=y-fore
    const high=elbowDistance+.032*x-.011*z+.006*s
    const low=y-.158+.049*x+.011*z
    const crease=.005*bell(high,.043,.023)-.0074*bell(high,.019,.017)
      +.0046*bell(low,-.021,.019)-.0047*bell(low,.0,.015)
    const twist=.0021*sin(4*a+s*.85+22*y)+.0015*cos(7*a-19*y)
    return crease*(.414+.12*z)+.63*twist+.00147*bell(elbowDistance+.038*z,-.008,.012)
  }
  const cloth=(a:number,t:number,h=0)=>{
    const [y,w,b,lean]=row(table,t),x=s*sin(a),z=cos(a)
    const gather=smooth(7.8,10,t)*(1-smooth(last-4,last,t))
    // Distribute the extra cloth around the inner fold, keeping the
    // front edge of the forearm flush with the cuff on a bent arm.
    const fold=smooth(-.03,.89,z+.43*x)
    const r=h+wrinkle(a,y)*gather+fold*(.002*bell(y,.15,.021)-.003*bell(y,.119,.023))
    const close=smooth(.093,.198,y)
    const pinch=.0032*smooth(-.16,-.98,x)*close
    const side=.0026*smooth(.084,.158,y)+.00085*sin(5*a+s*.3+16*y)*gather
      +(.004+.002*bell(y,fore+.016,.068))*close*smooth(.49,-.91,x)
    const p=V(s*((w+r-pinch)*x+side),y+lean*z+.0021*gather*sin(2*a+17*y+s),
      (b+r)*z-.0026*gather)
    // Ease the sleeve head into the front of the shoulder bridge.
    const bias=bell(y,upper(.858),.032)*fold
    p.x-=s*.005*bias
    p.z-=.004*bias
    // A diagonal dart removes surplus cloth under the inner biceps.
    // Fade its return into the raglan as the arm turns forward.
    const inner=bell(t,21.2,2.16)*smooth(-.07,.69,-x)*smooth(.05,.78,z)
    p.z-=.0085*inner
    // A small forward sweep at the biceps lets the sleeve fall straight
    // into the crook. Leave the inside edge clear of the rib cage.
    const biceps=.008*bell(t,20.35,2.1)
    p.x+=s*biceps*smooth(-.95,-.18,x)
    p.z+=biceps
    roundUnderarm(p,s,x,z,smooth(upper(.30),upper(.92),y))
    // Preserve course spacing as the sleeve meets the sloping seam.
    return p.lerp(drop(s,a,h).add(V(0,full+y-table[last][0],0)),smooth(last-3,last,t))
  }
  cut('cloth',d=>{
    rings(d,sleeveN,last*3,(a,v)=>cloth(a,last*v),(a,v)=>{
      const t=v*last,[y,,,,shade]=row(table,t)
      const fold=wrinkle(a,y)*smooth(7.8,10,t)*(1-smooth(last-4,last,t))
      const shadow=smooth(-.11,-.98,s*sin(a))*smooth(.11,.29,y)
      const base=t<8?tint(indigo,.68):col(indigo)
      return base.multiplyScalar(shade*(1.11+fold*23-.29*shadow+.045*cos(3*a-8*y)))
    })
    for(const t of [3.82,6.12,8.2,23.89])pipe(d,u=>cloth(TAU*u,t,.00062),
      .00105,tint(indigo,t===3.82?1.44:t>23?.86:.58),sleeveN)
    pipe(d,t=>cloth(s*(1.89+.15*cos(t*3)),mix(9,last,t),.00078),.00108,tint(indigo,.58),56)
    stitches(d,(t,h=0)=>cloth(s*(1.81+.15*cos(t*3)),mix(10,last-.5,t),.00092+h),tint(indigo,2.1),39)
  })
  const tab:Patch=(u,v,h=0)=>{
    const a=s*(.197+2.12*u+.066*abs(v*2-1)**4*(.91-u))
    const t=mix(4.16+.071*abs(2*u-1)**5,5.71-.071*abs(2*u-1)**5,v)
    return cloth(a,t,.0031+.00054*sin(PI*u)+h)
  }
  cut('webbing',d=>{
    const tabDye=s>0?ochre:tint(indigo,1.52)
    turned(d,tab,22,5,s,tabDye,tint(tabDye,.56),.0035)
    for(const v of [.137,.863])stitches(d,(u,h=0)=>tab(.036+.931*u,v,.00036+h),tint(tabDye,1.42),13)
    // Inset the reflective tabs from the cut edges. The return on each
    // tab seats into the strap without duplicating its vertical faces.
    if(s<0)for(const x of [.55,.68]){
      const tape:Patch=(u,v,h=0)=>tab(x+.046*u,mix(.033,.967,v),.00074+h)
      turned(d,tape,2,5,s,x>.6?fog:ochre,socket,.00108)
    }else{
      const keeper:Patch=(u,v,h=0)=>tab(.69+.116*u,mix(.033,.967,v),.0011+.001*sin(u*PI)+h)
      turned(d,keeper,4,6,s,socket,socket,.00225)
    }
  })
  cut('metal',d=>fastener(d,tab(.162,.5,.00034),V(.53*s,0,.848),.0057))
  g.stock('cloth')
}

// All surface details use the same two pattern coordinates. The centre
// opens from the zip stop to the neck. At the sides, an oval slit in the
// front and back becomes the sleeve socket.
const join=.57,stop=.634
const opening=(v:number)=>.563*smooth(stop,.956,v)
function span(v:number){
  const z=clamp((v-join)/(1-join))
  return PI/2-.711*sin(PI*z)**.746
}
function crease(a:number,v:number){
  const side=abs(sin(a)),x=sin(a),z=cos(a)
  const waist=smooth(.029,.184,v)*(1-smooth(.29,.557,v))
  const diagonal=v+.084*sin(2*a-.22)+.063*cos(4*a-1.4*v)
  const tuck=.0078*bell(diagonal,.223,.045)-.006*bell(diagonal,.287,.024)
  const fold=v+.096*x+.029*sin(5*a+.76)
  const drag=(.006*bell(fold,.344,.046)-.0048*bell(fold,.293,.029))*smooth(.951,.291,x)
  const turn=.0035*sin(8*a+7*v)+.0033*cos(5*a-3*v+.617)+.0019*sin(13*a+4*v)
  const dart=.0048*bell(side,.83+.061*x*v,.057)-.0067*bell(side,.753+.056*x*v,.05)
  const pull=v+.051*x+.062*sin(3*a)
  const arm=.005*bell(pull,.642,.046)-.0043*bell(pull,.688,.031)
  return (turn*(.43+waist)+tuck*waist+drag+dart*bell(v,.485,.169)+arm*side**2)
    *(.51+.25*smooth(.12,.55,side)-.107*z)*(1-smooth(.742,.981,v))
}

export function pilotCoat({g,f,hip,neck,ribs,panels,sleeves}:Jacket){
  const k=f.scale,H=(f.head-f.hip)/k,W=f.chest/k
  const indigo=f.coat,ochre=f.scarf
  const hem=2*f.leg/k+.0075,waist=max(.178,f.waist/k+.003)
  // The underarm corner belongs partly to the bodice and partly to the
  // sleeve. Share a sliding support through their common rim. Keeping it
  // entirely on the ribs makes a false second elbow when the arm lifts.
  const gussets=sleeves.map(({s})=>g.joint('Armhole '+s,ribs.rest.clone()))
  const q=new T.Quaternion(),axis=V()
  function settle(){
    for(let side=0;side<2;side++){
      const {s,shoulder,elbow,cap}=sleeves[side],anchor=gussets[side]
      axis.subVectors(elbow.position,shoulder.position).normalize().applyQuaternion(q.copy(ribs.quaternion).invert())
      // Measure sideways lift in chest space. The cap already handles
      // an overhead reach, so release the support near horizontal.
      const lift=smooth(.47,.78,s*axis.x)*smooth(.998,.48,-axis.y)*smooth(.06,-.37,axis.y)*k
      anchor.scale.copy(ribs.scale)
      anchor.put(ribs.position,ribs.quaternion)
      if(lift){
        anchor.position.addScaledVector(axis.set(s*.001,.080,.011).applyQuaternion(ribs.quaternion),lift)
        cap.position.addScaledVector(axis.set(s*.006,.041,.013).applyQuaternion(ribs.quaternion),lift)
      }
    }
  }
  // Prepared geometry still needs both armhole joints and their pose callback.
  if(g.fitted)return settle
  const openingWeight=(x:number,y:number,z:number)=>
    .70*smooth(.05,.137,abs(x))*smooth(.42,.229,H-y)*smooth(.039,.184,H-y)*smooth(.14,.03,abs(z))
  const bind:Influence=(x,y,z)=>{
    const h=y/k
    if(h<.056){
      const ratio=smooth(-.083,.083,x/k),swing=.37*(1-smooth(-.024,.056,h))
      return [hip,panels[0],(1-ratio)*swing,panels[1],ratio*swing]
    }
    const torso=smooth(.055,.265,h),up=torso*openingWeight(x/k,h,z/k)
    return [hip,ribs,torso-up,gussets[x>0?1:0],up]
  }
  const make=pattern(g,hip,k,bind)
  const throat=pattern(g,hip,k,(_x,y)=>[ribs,neck,smooth(H-.07,H+.055,y/k)])
  const shell:Patch=(a,v,lift=0)=>{
    const x=sin(a),z=cos(a),side=abs(x)
    const low=1-smooth(.002,.321,v),high=smooth(.28,.654,v),neck=smooth(.834,1,v)
    const y=v<join?mix(.024,H-.213,v/join):mix(H-.213,H-.051,(v-join)/(1-join))
    // Fade the waist darts before the shared raglan. Even small changes to
    // that curve affect the short-arm fit when the pilot reaches forward.
    const dart=1-smooth(.26,join,v)
    const w=mix(mix(mix(waist-.017*dart,W+.006,high),hem,low),.078,neck)
    const hollow=side**5*(.049*bell(v,join,v<join?.14:.19)+.0057*bell(v,.334,.121)+.004*bell(v,.146,.067))
    const b=mix(.132+.015*low,.062,smooth(.649,1,v))
      -.006*(1-low)*(1-smooth(.65,.834,v))-.018*dart
    const back=.006*high-.006*low-.012*neck
    const edge=low*(.012*side**3+.009*z+.0057*sin(3*a+.311))
    const fold=crease(a,v)+lift
    return V((w+fold-hollow)*x,y+edge-.013*neck*z+.0031*sin(a*2+.65)*neck,(b+fold)*z+back)
  }

  // The shoulder bridge shares vertices with the torso. Its final ring
  // matches the sleeve edge exactly and carries the same arm weight.
  const overrides:ReturnType<Influence>[]=[]
  let vertex=0
  pattern(g,hip,k,(x,y,z)=>overrides[vertex++]??bind(x,y,z))('cloth',d=>{
    const base=d.count,steps=36,half=sleeveN/2,res=26
    const edge:number[][]=[[],[],[],[]]
    let prev:number[][]=[]
    for(let j=-steps;j<=half;j++){
      const v=j<0?join*(1+j/steps):join+(1-join)*(.31*j/half+.345*(1-cos(PI*j/half)))
      const course:number[][]=[[],[],[],[]]
      for(let b=0;b<4;b++){
        const s=b%2?1:-1,rear=b>=2
        for(let i=0;i<=res;i++){
          if(!i&&s>0&&(rear||v<=stop)){
            course[b].push(course[b-1][0]);continue
          }
          if(i===res&&rear&&(j<=0||j===half)){
            course[b].push(course[b-2][res]);continue
          }
          const a=s*(rear?PI-span(v)*i/res:mix(opening(v),span(v),i/res))
          const shadow=.32*abs(sin(a))**5*bell(v,.539,.177)
          const facing=1+.129*cos(a)+.084*sin(3*a-v*4)
          const dye=tint(indigo,max(.35,facing+31*crease(a,v)-shadow-.297*smooth(.775,1,v)))
          const id=d.add(shell(a,v),dye,i/res,v)
          course[b].push(id)
        }
        if(prev.length){
          const u=prev[b],w=course[b]
          for(let i=0;i<res;i++){
            if(rear===(s<0))panel(d,u[i],u[i+1],w[i+1],w[i])
            else panel(d,u[i+1],u[i],w[i],w[i+1])
          }
        }
        if(j>=0)edge[b].push(course[b][res])
      }
      prev=course
    }

    for(const side of [0,1]){
      const {shoulder,cap,s}=sleeves[side]
      const rim=edge[side].concat(edge[side+2].slice(1,-1).reverse())
      let before=rim
      for(let j=1;j<=17;j++){
        const t=j/17,q=1-t,course:number[]=[]
        for(let i=0;i<sleeveN;i++){
          const a=TAU*i/sleeveN,phase=s*(a-PI/2),z=sin(a)
          const over=smooth(-.03,-.965,cos(a)),pit=smooth(.13,.935,cos(a))
          const v=rim[i]*3
          const p=V(d.pos[v],d.pos[v+1],d.pos[v+2])
          const carry=mix(openingWeight(p.x,p.y,p.z),smooth(-.64,.69,cos(a)),smooth(.12,.58,t))
          // Leave the rear gusset free to unfold on a reach. The return
          // first pulls in under the arm in the last few shoulder rows.
          const end=drop(s,phase,0,t**8).add(V(s*W,H-.105,0))
          const b=p.clone().add(V(s*(.047+.026*over-.035*pit),-.011-.006*over,-.004*z))
          const c=end.clone().add(V(s*(-.003+.017*over),.084+.132*over-.068*pit,.008*z))
          const point=p.multiplyScalar(q**3).addScaledVector(b,3*q*q*t)
            .addScaledVector(c,3*q*t*t).addScaledVector(end,t**3)
          const dart=(.0036*bell(t,.42+.28*z,.129)-.0031*bell(t,.548+.28*z,.096))*sin(PI*t)
          // Give the front of the armhole 3 mm of ease. This keeps the
          // broad cut from buckling on a backward glance.
          point.x+=s*(.003*max(0,z)**5*sin(PI*t)+.008*over*bell(t,.825,.15)*smooth(1,.89,t))
          point.z+=z*dart+(.015*z**5+.003*max(0,-z)**4+.003*over*max(0,z)**2)*sin(PI*t)
          // Cut a bias gusset into the lower bridge. In a forward reach
          // the rear edge needs room to turn as the hand extends.
          // The two seam rings and the top of the sleeve stay fixed.
          const fan=j===17?0:pit*sin(PI*t),along=2*t-1
          // Quadratic offsets in millimetres, fitted to the dressed
          // shoulder through lift, extension and return. z runs back to front.
          const ease=.001*fan,release=smooth(.3,.9,t)
          // Leave room on the inside front of the sleeve at full reach.
          point.x+=s*ease*(8+5*z-5*z*z-9*release*max(0,z)**2+along*(10+4*z-3*along))
          point.y+=ease*(-5+10*z+z*z+along*(-21-7*z+15*along))
          point.z+=ease*(-10+10*z+7*z*z+along*(1-4*z-2*along))
          const under=.39*pit+.17*smooth(-.74,-.98,z)
          const value=1.039-under+21*dart+.074*over-.086*bell(t,.864,.046)
          const dye=new T.Color(d.colors[v],d.colors[v+1],d.colors[v+2])
          const h=d.add(point,dye.lerp(tint(indigo,value),smooth(0,.26,t)),i/sleeveN,t)
          // Leave the first courses with the collarbone. The side panels
          // turn sooner with the arm so the back stays round and the
          // underarm can unfold without flattening the upper sleeve.
          const turn=t**(1.18-.24*over*smooth(.23,.67,t)-.36*z**4)
          const cover=(.54+(.24-.32*smooth(.26,.7,t))*over)*(1-turn)*smooth(0,.42,t)
          const folded=turn-.005*fan*(31-z+23*z*z+along*(12+27*z-7*along))
          // Spread the pull through the inner bridge. The first rows
          // still unfold with the gusset, and the sewn edge follows
          // the sleeve exactly. Otherwise a reach loads the last stitch.
          const arm=mix(folded,t,.6*release*smooth(0,.6,cos(a)))
          const take=max(0,1-arm-cover)*carry
          overrides[h-base]=[ribs,cap,cover,shoulder,arm,gussets[side],take]
          course.push(h)
        }
        for(let i=0;i<sleeveN;i++){
          const n=(i+1)%sleeveN
          if(s>0)panel(d,before[i],course[i],course[n],before[n])
          else panel(d,before[n],course[n],course[i],before[i])
        }
        before=course
      }
    }
  })
  collar(throat,make,H,shell,f.skin,indigo,ochre)
  weatherproof(make,shell,indigo,ochre)
  for(const s of [-1,1])pocket(make,shell,s,indigo,ochre)
  g.stock('cloth')
  return settle
}

// A blue work shirt peeks through the unfastened throat. Its pointed
// collar leaves room for the jaw and turns back inside the storm collar.
function collar(throat:Piece,make:Piece,H:number,shell:Patch,skin:Hue,indigo:Hue,ochre:Hue){
  const neck=[
    [-.143,.074,.066,.003],[-.098,.058,.052,-.003],
    [-.047,.046,.045,-.007],[-.012,.042,.043,-.008],
    [.035,.043,.045,-.008],[.078,.044,.046,-.007]
  ]
  throat('skin',d=>rings(d,48,25,(a,v)=>{
    const [y,x,z,bias]=row(neck,v*(neck.length-1))
    const tendon=.0024*bell(abs(Math.atan2(sin(a),cos(a))),.45+v,.167)*sin(PI*v)
    return V((x+tendon)*sin(a),H+y,(z+tendon)*cos(a)+bias)
  },(a,_v,p)=>{
    const cast=smooth(-.034,-.008,p.y-H+.014*cos(a))
    return tint(skin,.91+.067*cos(a)-.31*smooth(-.043,-.104,p.y-H))
      .multiply(col(0xffffff).lerp(col(0xba825c),cast*.83))
  }))

  const shirt:Patch=(u,v,h=0)=>{
    const a=.784*(2*u-1),t=mix(.603,1,v)
    const p=shell(a,t,-.011+h)
    p.z+=.009*smooth(.712,.933,t)*cos(a)
    return p
  }
  make('knit',d=>{
    d.sheet(32,26,shirt,(u,v)=>tint(0x89acb5,.67+.42*v-.28*abs(2*u-1)**2))
    // The shirt continues across both clavicles. Without this return
    // the neck was visible through the shoulders when viewed from above.
    d.sheet(52,7,(u,v)=>{
      const a=mix(.582,TAU-.582,u)
      const p=shell(a,.961,-.006-.004*sin(a)**4)
      p.y-=.009*sin(a)**4
      const y=H-.025-.036*smooth(.071,.987,cos(a))
      return p.lerp(V(.053*sin(a),y,.05*cos(a)-.005),v)
    },(_u,v)=>tint(0x89acb5,.57+.21*v))
    const tab:Patch=(u,v,h=0)=>shirt(.5+(.042+.047*v**3)*(2*u-1),v,.0032+h)
    d.sheet(6,26,tab,tint(fog,.647))
    pipe(d,t=>tab(.862,t,.0004),.00084,tint(fog,.41))
  })
  make('rubber',d=>{
    for(const v of [.505,.864])fastener(d,shirt(.5,v,.004),V(0,.53,.847),.0046,thread)
  })
  // The collar stand forms a complete ring under both folded points. Leave
  // the turn visible between the jaw and the storm collar in a high shot.
  throat('knit',d=>{
    const fold=[[-.025,.062,.056,.63],[-.011,.058,.054,.748],
      [.001,.056,.051,1.09],[.001,.051,.049,.906],[-.004,.047,.045,.618],[-.017,.041,.04,.491]]
    rings(d,52,15,(a,v)=>{
      const [height,x,z]=row(fold,v*5)
      const y=H-.02-.036*smooth(.071,.987,cos(a))
      return V(x*sin(a),y+height,z*cos(a)-.005)
    },(a,v)=>tint(fog,row(fold,v*5)[3]*(.806+.14*cos(a))))
  })
  // Roll the storm collar in towards the nape and lower both tips.
  // The shirt points stay visible without a second flared rim.
  const rim=(a:number,v:number,h=0)=>{
    const [height,x,z,shade]=row([
      [-.065,.075,.063,.681],[-.052,.076,.065,.827],
      [-.036,.074,.064,1.167],[-.022,.071,.062,1.28],
      [-.019,.068,.06,1.038],[-.022,.064,.057,.681],
      [-.035,.061,.054,.542],[-.055,.048,.045,.38],
      [-.089,.044,.041,.29]
    ],v*8)
    const bend=.0021*sin(3*a+.649)*sin(v*PI)
    const lip=smooth(1.091,1.697,abs(Math.atan2(sin(a),cos(a))))
    const p=V((x+h+bend)*sin(a),H+height-(.004+.003*lip)*cos(a)-.023*(1-lip),
      (z+h+bend)*cos(a)-.008)
    return {p,shade}
  }
  const arc=(t:number)=>mix(1.093,TAU-1.093,t)
  make('cloth',d=>{
    d.sheet(66,24,(u,v)=>rim(arc(u),v).p,(u,v)=>tint(indigo,rim(arc(u),v).shade))
    pipe(d,t=>rim(arc(t),.319,.00045).p,.00194,ochre,69)
    pipe(d,t=>rim(arc(t),.234,.00024).p,.0008,tint(indigo,.57),69)
    for(const a of [arc(0),arc(1)]){
      const p=rim(a,.215).p.lerp(rim(a,.826).p,.5)
      const root=d.add(p,tint(indigo,.698))
      for(let j=0;j<=24;j++){
        const id=d.add(rim(a,j/24).p,tint(indigo,.938))
        if(j)d.indices.push(root,a<PI?id:id-1,a<PI?id-1:id)
      }
      d.indices.push(root,a<PI?root+1:root+25,a<PI?root+25:root+1)
    }
  })
  for(const s of [-1,1]){
    const tip=shell(s*(opening(.805)+.018),.805,.006)
    const leaf:Patch=(u,v,h=0)=>{
      const [x,y,z,xx,yy,zz]=row([
        [abs(tip.x),tip.y-H,tip.z,.01,-.057,.056],
        [.057,-.115,.102,.021,-.044,.054],
        [.063,-.092,.084,.034,-.033,.047],
        [.063,-.07,.063,.046,-.025,.038],
        [.062,-.054,.039,.051,-.022,.026],
        [.058,-.043,.019,.055,-.02,.012],
        [.052,-.044,-.012,.051,-.021,-.011]
      ],u*6)
      const curl=sin(PI*v)*(.004+.006*sin(PI*u))
      return V(s*(mix(x,xx,v)+.001*sin(u*PI)+h*u),H+mix(y,yy,v)+.128*curl,
        mix(z,zz,v)+curl+h*(1-u))
    }
    make('knit',d=>{
      turned(d,leaf,24,12,s,(u,v)=>tint(fog,1.096-.294*u+.065*sin(v*PI)),0x587282,.0035)
      pipe(d,t=>leaf(t,0,.00021),.00136,tint(fog,.714),29)
      stitches(d,(t,h=0)=>leaf(t,.079,.00021+h),thread,21)
    })
    make('cloth',d=>{
      // Roll the dark outer lapel over the cut edge and under the shirt.
      const facing:Patch=(u,v,h=0)=>{
        const y=mix(stop,1,v)
        const a=opening(y)+mix(.008,.102+.069*v,u)
        const p=shell(s*a,y,.0012+.0031*sin(PI*u)+h)
        p.y+=.014*smooth(.72,1,v)
        return p
      }
      turned(d,facing,6,34,s,(u,v)=>tint(indigo,.881+.43*sin(PI*u)+.229*v),socket,.0046)
      pipe(d,t=>facing(0,t,.0015),.00232,socket,36)
      pipe(d,t=>facing(.72,t,.00115),.00115,ochre,36)
      const turn:Patch=(u,v,h=0)=>{
        const a=s*arc(0)
        const p=facing(u,1).lerp(rim(a,mix(.399,.096,u)).p,v)
        p.y-=.0024*sin(v*PI)
        p.z+=h
        return p
      }
      d.sheet(6,8,turn,(u,v)=>tint(indigo,.743+.17*v-.169*u),undefined,s<0)
    })
  }
}

// An offset storm placket keeps spray out of the zipper. The little
// rubber pull feeds through an open metal link at the top of the fly.
function weatherproof(make:Piece,shell:Patch,indigo:Hue,ochre:Hue){
  const dark=tint(indigo,.52),edge=tint(indigo,1.62)
  const fly:Patch=(u,v,h=0)=>{
    const a=mix(-.074,.11,u)+.013*sin(PI*v)-.021*v**6
    return shell(a,mix(.009,stop,v),.0042+h+.0011*sin(PI*u))
  }
  make('cloth',d=>{
    // Turn the tail back inside the jacket. Carry a double stitch along
    // its hem and a concealed channel on either side of the body.
    const rows=[[0,0],[.001,-.0033],[.007,-.0062],[.029,-.0077],[.119,-.0089]]
    d.sheet(104,8,(u,v)=>{
      const [height,h]=row(rows,4*v)
      return shell(u*TAU,height,h)
    },(_u,v)=>tint(indigo,1-.618*v),undefined,true)
    for(const v of [.022,.036])pipe(d,t=>shell(t*TAU,v,.00075),.00092,v<.03?dark:edge,104)
    for(const s of [-1,1]){
      pipe(d,t=>shell(s*(1.37+.12*t),mix(.036,.57,t),.00061),.00123,dark,38)
      const dart=(t:number,r:number,h=0)=>{
        const v=join+.5*(1-join)*(1-cos(PI*(.016+.977*t)))
        return shell(s*(span(v)-r),v,.00094+h)
      }
      pipe(d,t=>dart(t,.022),.00119,dark,48)
      stitches(d,(t,h=0)=>dart(t,.053,h),edge,36)
      const slit:Patch=(u,v,h=0)=>{
        const a=mix(.897,1.235,v)+.097*(u-.5)
        return shell(s*a,mix(.106,.356,v)+.016*u,.00136+h+.0018*sin(PI*u))
      }
      turned(d,slit,5,24,s,(u)=>tint(indigo,1.2-.78*smooth(.523,.876,u)),socket,.0031)
      stitches(d,(v,h=0)=>slit(.203,v,.00037+h),edge,14)
      for(const v of [0,1])pipe(d,t=>slit(t,v,.00014),.00123,ochre,5)
    }
    turned(d,fly,8,48,1,(u,v)=>tint(indigo,1.13+.134*sin(u*PI)-.227*v),dark,.0052)
    for(const u of [.117,.877])stitches(d,(v,h=0)=>fly(u,v,.00044+h),edge,38)
    pipe(d,t=>fly(.989,t,.00014),.00124,dark,45)

    // Storm yoke across the shoulder blades, with a raised vent edge and
    // a pale return that is only visible below the vent.
    const vent:Patch=(u,v,h=0)=>{
      const a=PI+(2*u-1)*(.825-.091*v)
      const lower=.589+.103*(2*u-1)**2
      const rise=mix(lower,.943,v)
      return shell(a,rise,.0021+.0047*(1-v)**3+h)
    }
    turned(d,vent,44,19,1,(u,v)=>tint(indigo,1.129+.428*(1-v)+.076*sin(14*u+5*v)),dark,.0027)
    pipe(d,t=>vent(t,0,-.00051),.00177,dark,48)
    pipe(d,t=>vent(t,.068,.00047),.00139,tint(fog,.649),48)
    stitches(d,(t,h=0)=>vent(t,.124,.0007+h),edge,41)
    for(const u of [0,1])pipe(d,t=>vent(u,t,.00036),.00107,dark,21)
  })
  make('webbing',d=>{
    const lug:Patch=(u,v,h=0)=>fly(mix(.319,.696,u),mix(.781,.955,v),
      .0063+.0031*sin(PI*v)+h+.0013*sin(PI*u))
    turned(d,lug,6,14,1,(u,v)=>tint(ochre,.773+.238*sin(PI*u)+.184*v),tint(ochre,.55),.0037)
    for(const v of [.154,.246])pipe(d,t=>lug(t,v,.00019),.00084,socket,5)
  })
  make('metal',d=>{
    for(const v of [.103,.346,.598])fastener(d,fly(.512,v,.0006),V(0,.058,1),.00599,0x35455a)
    for(const v of [.931,.98])pipe(d,t=>fly(mix(.228,.798,t),v,.005),.00196,zinc,6)
    for(const u of [.228,.798])pipe(d,t=>fly(u,mix(.931,.98,t),.005),.00195,zinc,6)
    fastener(d,fly(.51,.979,.001),V(0,.01,1),.0046,0x756457)
  })
}

function pocket(make:Piece,shell:Patch,s:number,indigo:Hue,ochre:Hue){
  const deep=tint(indigo,.53),fine=tint(indigo,2.072)
  const pouch:Patch=(u,v,h=0)=>{
    const edge=2*u-1,t=abs(edge)
    const a=.184+.63*u-.032*edge*abs(v*2-1)**6+.023*(1-v)
    const y=mix(.368+.038*t**6,.617+.005*u,v)
    const wide=(1-t**7)*(1-abs(2*v-1)**6)
    const crease=.003*bell(u,.839-.073*v,.056)-.0024*bell(u,.76-.073*v,.051)
    return shell(s*a,y,.00236+h+wide*(.008+crease+.00124*cos(u*8+v*5)))
  }
  const flap:Patch=(u,v,h=0)=>{
    const x=2*u-1
    const a=.164+.683*u-.021*x*abs(2*v-1)**6
    const y=mix(.541+.015*x*x+.004*u,.644+.01*u,v)
    const bend=.0148*(1-smooth(.451,.986,v))+.0027*sin(PI*v)
    return shell(s*a,y,.0036+h+bend*(1-.27*x*x)+.0021*sin(PI*u))
  }
  make('cloth',d=>{
    turned(d,pouch,21,18,s,(u,v)=>tint(indigo,
      1.098+.137*sin(PI*u)-.382*smooth(.559,.792,v)-.219*bell(u,.769-.073*v,.057)),deep,.0031)
    for(const u of [.067,.937])stitches(d,(t,h=0)=>pouch(u,mix(.053,.751,t),.00054+h),fine,12)
    stitches(d,(t,h=0)=>pouch(mix(.063,.933,t),.05,.00054+h),fine,17)
    turned(d,flap,25,9,s,(u,v)=>tint(indigo,1.124+.166*v+.036*cos(7*u)),deep,.0035)
    pipe(d,t=>flap(t,.026,-.00088),.00173,deep,24)
    pipe(d,t=>flap(t,.872,.00044),.00104,deep,24)
    stitches(d,(t,h=0)=>flap(t,.151,.00042+h),fine,19)
    for(const u of [.041,.96])stitches(d,(t,h=0)=>flap(u,.12+.698*t,.00045+h),fine,5)
    if(s<0){
      // A narrow pencil channel folded into the outer side of the bag.
      const loop:Patch=(u,v,h=0)=>pouch(.646+.211*u,.058+.689*v,
        .0011+.0063*sin(PI*u)+h)
      turned(d,loop,12,18,s,tint(indigo,.928),deep,.0018)
      pipe(d,t=>loop(t,.809,.00047),.00113,tint(fog,.727),13)
      turned(d,(u,v,h=0)=>loop(mix(.033,.967,u),(7+4*v)/18,.00074+h),12,4,s,ochre,deep,.00108)
    }
  })
  make('metal',d=>{
    const p=flap(.47,.43)
    const n=V().crossVectors(flap(.48,.43).sub(p),flap(.47,.44).sub(p)).multiplyScalar(s).normalize()
    fastener(d,p,n,.00657,0x435266)
  })
  if(s>0)make('webbing',d=>crest(d,pouch,ochre))
}

// A low sun between two curling breakers. The tapered crests are raised
// satin stitching that follows the swell of the pocket, including its dart.
function crest(d:Draw,pouch:Patch,ochre:Hue){
  const place:Patch=(u,v,h=0)=>pouch(.167+.568*u,.151+.407*v,.00124+h)
  const sun=d.add(place(.565,.727,.0004),ochre),n=28
  for(let i=0;i<n;i++){
    const a=i*TAU/n,x=.132*cos(a),y=.183*sin(a)
    const id=d.add(place(.565+.63*x,.727+.63*y,.00034),tint(ochre,1.03+.118*sin(a)))
    d.add(place(.565+x,.727+y),tint(ochre,.954+.133*sin(a)))
    d.add(place(.565+x,.727+y,-.0019),tint(ochre,.561))
    const next=i===n-1?sun+1:id+3
    d.indices.push(sun,id,next)
    d.quad(id,id+1,next+1,next)
    d.quad(id+1,id+2,next+2,next+1)
  }
  for(const k of [0,1]){
    const curl:Patch=(u,v,h=0)=>{
      const x=k?.1+.788*u:u
      const a=.182*sin(x*5.941-.476)+.046*sin(12*x-1.5)
      const y=.412-.213*k+a*(1-.431*k)
      const width=.182*(1-.968*abs(2*u-1)**2)*(1-.22*k)
      return place(x,y+(v-.5)*width,.00067+h+.00091*sin(PI*v))
    }
    const dye=k?0x7eb7c6:thread
    turned(d,curl,28,4,1,(_u,v)=>tint(dye,.79+.26*sin(v*PI)),tint(dye,.66),.00335)
  }
}
