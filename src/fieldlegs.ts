import { type Vector3 } from 'three'
import { V, col, tint, type Draw, type Hue } from './shape.ts'
import { clamp, mix, smooth, TAU } from './math.ts'
import type { Influence, Joint } from './people.ts'
import type { Boot } from './expedition.ts'

const {sin,cos,abs,min,max,pow,exp,PI} = Math
const brass=0xe9ae52,berry=0xb64037
const bell=(u:number)=>exp(-u*u)
const power=(u:number,n:number)=>Math.sign(u)*pow(abs(u),n)
const thread=(d:Draw,p:(t:number)=>Vector3,c:Hue,r:number,n=14,sides=5)=>{
  d.stroke(Array.from({length:n+1},(_,i)=>p(i/n)),r,c,sides,n)
}

export type Row=[height:number,radiusX:number,radiusZ:number,offsetZ:number,tone:number]
type Pigment=Hue|((a:number,t:number)=>Hue)
// Centreline lofts use continuous angular normals. The last sector shares
// a vertex with the first, including at the bottom of the toe box.
function join(d:Draw,bottom:number[],top:number[],reverse=false){
  for(let i=0;i<bottom.length;i++){
    const j=(i+1)%bottom.length
    if(reverse)d.quad(bottom[i],top[i],top[j],bottom[j])
    else d.quad(bottom[i],bottom[j],top[j],top[i])
  }
}
function rings(d:Draw,n:number,m:number,p:(a:number,j:number)=>Vector3,c:Pigment,flip=false){
  let last:number[]=[]
  for(let j=0;j<=m;j++){
    const row:number[]=[]
    for(let i=0;i<n;i++){
      const a=TAU*i/n
      row.push(d.add(p(a,j),typeof c==='function'?c(a,j):c,i/n,j/m))
    }
    if(j)join(d,last,row,flip)
    last=row
  }
}
// Read a continuous tailoring section. Monotone Hermite tangents stop
// narrow lips rolling through adjacent bands even when radii change fast.
function section(keys:Row[],t:number,col:number){
  const end=keys.length-1,i=clamp(Math.floor(t),0,end-1),v=clamp(t-i)
  const a=keys[max(i-1,0)][col],b=keys[i][col],c=keys[i+1][col],e=keys[min(end,i+2)][col]
  const tan=(x:number,y:number)=>x*y>0?2*x*y/(x+y):0
  return mix(b,c,v*v*(3-2*v))+v*(1-v)*((1-v)*tan(b-a,c-b)-v*tan(c-b,e-c))
}
function turning(d:Draw,keys:Row[],hue:Hue,n:number,k:number,steps=2,
  drape?:(p:Vector3,a:number,t:number)=>void, dye?:(a:number,t:number)=>Hue){
  rings(d,n,(keys.length-1)*steps,(a,j)=>{
    const t=j/steps
    const p=V(section(keys,t,1)*sin(a),section(keys,t,0),section(keys,t,2)*cos(a)+section(keys,t,3))
    drape?.(p,a,t)
    return p.multiplyScalar(k)
  },(a,j)=>tint(dye?dye(a,j/steps):hue,section(keys,j/steps,4)))
}

function binding(data:Boot):Influence{
  const {knee,foot}=data, k=data.f.scale
  return (_x,y,z)=>[foot,knee,smooth(.001,.144+.044*smooth(.069,.128,z/k),y/k)]
}

// Both lasts share a curved perimeter but differ in height and girth.
// Travel outside the contact patch rises faster than the maximum toe or
// heel roll in footSample. The bed of the sole can never dig into the floor.
function outline({style,s}:Boot){
  const keeper=style===6
  const toe=keeper?.195:.188,rear=keeper?-.081:-.082
  const centre=.5*(toe+rear),extent=.5*(toe-rear)
  const rise=(z:number)=>{
    const ahead=max(0,z-.161),behind=max(0,-.072-z)
    return ahead*(.306+ahead*3.25)+behind*(.148+behind*7)
  }
  const width=(t:number)=>.058+.006*t+.008*bell((t-.52)/.43)-.005*bell((t+.111)/.23)
  const bow=(t:number)=>s*(.0048*bell((t+.04)/.37)-.007*bell((t-.87)/.26))
  const edge=(a:number,inflate:number,y:number)=>{
    const t=power(cos(a),.834)
    const z=centre+extent*t*inflate
    return V(bow(t)+width(t)*power(sin(a),.724)*inflate,y+rise(z),z)
  }
  return {rise,width,bow,edge,extent,centre}
}
function sole(data:Boot){
  const {g,f,foot}=data,k=f.scale, keeper=data.style===6
  const {rise,width,bow,edge,extent,centre}=outline(data)
  const belt:Row[]=keeper?[
    [-.079,.951,0,0,.65],[-.078,.977,0,0,.76],[-.074,.991,0,0,.93],[-.064,.987,0,0,1],
    [-.063,.977,0,0,.71],[-.061,.963,0,0,.82],[-.059,.998,0,0,1],[-.054,1.009,0,0,1.08],
    [-.05,.996,0,0,1],[-.049,.954,0,0,.835]
  ]:[
    [-.078,.957,0,0,.731],[-.077,.986,0,0,.869],[-.071,1,0,0,.878],[-.062,1,0,0,1],
    [-.059,.981,0,0,1],[-.058,.968,0,0,.83],[-.056,.994,0,0,.96],[-.052,.998,0,0,1.03],
    [-.049,.971,0,0,1],[-.048,.952,0,0,.889]
  ]
  const base=keeper?0x393040:0x362f35
  const arch=(z:number)=>keeper?.004*bell((z-.027)/.038):.011*bell((z-.004)/.032)
  g.stock('rubber').piece(foot,d=>{
    const solePoint=(a:number,t:number)=>{
      const p=edge(a,section(belt,t,1),section(belt,t,0))
      const ramp=smooth(0,5,t)
      p.y+=mix(arch(p.z),keeper?.0045*bell((p.z+.043)/.044):.0024*bell((p.z-.01)/.04),ramp)
      return p.multiplyScalar(k)
    }
    const n=48
    const first=d.count
    // Turn the top in to meet the bottom of the leather. This closes
    // the gap behind the welt when seen from a steep angle.
    rings(d,n,19,(a,j)=>j===19?edge(a,.923,keeper?-.055:-.054).multiplyScalar(k):solePoint(a,.5*j),(a,j)=>{
      if(j===19)return tint(base,.617)
      const cap=keeper?0x9d5740:0x926241
      const tones=col(base).lerp(col(cap),smooth(9,11,j))
      if(keeper)tones.lerp(col(0xd69055),.55*smooth(12,15,j))
      return tint(tones,section(belt,j*.5,4))
    })
    // Join the bed across the shoe so its underside follows the arch.
    for(let i=0;i<n/2;i++){
      const l=first+i,r=first+(n-i)%n,q=first+n-1-i
      if(i)d.indices.push(l,r,q)
      if(i+1<n/2)d.indices.push(l,q,l+1)
    }
    // Each lug is a rounded, offset wedge cut to the last. The two
    // separate lengths of rail leave a real arch gap behind the ball.
    const tread=(z0:number,z1:number,right:number,left:number)=>{
      const n=16
      const h=[[-.087,.88],[-.086,.97],[-.082,1],[-.077,1],[-.074,.962]]
      const start=d.count
      rings(d,n,h.length-1,(a,j)=>{
        const u=mix(left,right,.5+.5*h[j][1]*power(sin(a),.4))
        const z=mix(z0,z1,.5+.5*h[j][1]*power(cos(a),.31))
        const t=(z-centre)/extent
        const w=width(t)*pow(max(.0001,1-abs(t)**(2/.834)),.724/2)
        const x=bow(t)+w*u
        return V(x,h[j][0]+rise(z)+arch(z)*smooth(1,4,j),z).multiplyScalar(k)
      },(_,j)=>tint(base,[.74,.95,1.04,.8,.67][j]))
      const z=(z0+z1)*.5,t=(z-centre)/extent
      const mid=d.add(V(bow(t)+width(t)*.5*(left+right),-.087,z).multiplyScalar(k),tint(base,.65))
      for(let i=0;i<n;i++)d.indices.push(mid,start+(i+1)%n,start+i)
    }
    const intervals=keeper?[[-.076,-.048],[-.043,-.014],[-.009,.018],[.031,.062],[.067,.098],[.103,.134],[.139,.176]]:
      [[-.073,-.061],[-.058,-.044],[-.041,-.026],[-.023,-.011],[.026,.041],[.044,.061],[.064,.081],[.084,.101],[.104,.121],[.124,.141],[.144,.169]]
    // Place the outermost vertices of the flat tread on the two roll axes.
    // The 88% inset at the bottom leaves 6% on either end of each lug.
    intervals[0][0]=(-.072-.06*intervals[0][1])/.94
    const last=intervals[intervals.length-1]
    last[1]=(.161-.06*last[0])/.94
    for(const [z0,z1] of intervals){
      if(keeper){tread(z0,z1,-.033,-.986);tread(z0,z1,.986,.033)}
      else tread(z0,z1,.963,-.963)
    }
    // Waxed linen welt above the outsole. Use a separate row of short
    // lockstitches on the keeper's heavier shoe.
    thread(d,t=>solePoint(t*TAU,7.52),keeper?0xe2aa68:0xb6845b,.00132*k,64,6)
    if(keeper)for(let n=0;n<42;n++){
      const a=TAU*n/42
      thread(d,t=>solePoint(a+t*.079,6.64),0xb67749,.00074*k,2,4)
    }
  })
}

// Keep the indigo weight and the two values of leather when a player
// changes either dye. Pick up some of the coat hue along the seams.
function palette({style,f}:Boot){
  const keeper=style===6
  const wool=col(keeper?0x314368:0x746c60).lerp(tint(f.coat,keeper?.36:.8),keeper?.21:.18)
  const braid=col(keeper?0x1a6b68:0x8d7659).lerp(col(f.coat),keeper?.52:.13)
  const flax=col(0xe6bc84).lerp(col(f.scarf),.53)
  const leather=col(keeper?0x883f33:0x613d30).lerp(tint(f.coat,.094),.13)
  return {keeper,wool,braid,flax,leather}
}

const lengths=(b:Boot)=>{
  const knee=(b.knee.rest.y-b.f.hip)/b.f.scale
  const ankle=(b.foot.rest.y-b.f.hip)/b.f.scale,shin=knee-ankle
  const hem=b.style===6?knee-min(.103,.252*shin):ankle+.084
  return {knee,ankle,hem,height:hem-ankle}
}

// The crease at the back of a loose knee closes faster than the fabric
// over the patella. Ease into a longer constant-rate blend over the back
// panel. The boot uses the very same law where it reaches this zone.
function legBinding(b:Boot):Influence{
  const ankleBinding=binding(b),{knee,ankle}=lengths(b)
  const scale=b.f.scale
  return (x,y,z)=>{
    const h=y/scale+ankle-knee
    if(h<-.139)return ankleBinding(x,y,z)
    const back=smooth(.046,-.034,z/scale)
    const lo=mix(-.096,-.139,back),hi=min(-knee-.183,mix(.139,.196,back))
    const v=clamp((h-lo)/(hi-lo)),ease=mix(.384,.081,back)
    const u=min(v,1-v)
    const w=(u<ease?u*u/(2*ease):u-ease*.5)/(1-ease)
    return [b.knee,b.thigh,v<.5?w:1-w]
  }
}

// Measure all heights at the ankle, then reuse the same 48 points on
// the trousers. An open rim and a coincident inner sock can show slivers
// of sky in a high step. Both patterns instead continue through the rim.
const sectors=48
const opening=(keeper:boolean)=>keeper?[.057,.061,-.006]:[.049,.054,-.004]
function shoe(data:Boot){
  const {g,f,s,foot}=data,k=f.scale,bind=binding(data)
  const {keeper,leather,flax}=palette(data)
  const {edge}=outline(data)
  const [rx,rz,dz]=opening(keeper)
  const last:Row[]=keeper?[
    [-.055,.059,.13,.054,.568],[-.045,.059,.128,.054,.827],
    [-.03,.06,.127,.054,1],[-.016,.059,.115,.044,1.058],
    [-.003,.054,.092,.029,1.137],[.011,.051,.073,.014,1.08],
    [.027,.05,.065,.004,.943],[.046,.051,.06,-.001,.968],
    [.057,.053,.06,-.003,.973],[.06,.054,.059,-.003,1.164],
    [.063,.052,.058,-.003,1.032],[.067,.049,.054,-.004,.647],
    [.069,.046,.051,-.004,.658]
  ]:[
    [-.054,.057,.124,.051,.53],[-.042,.058,.125,.052,.833],
    [-.025,.059,.123,.051,1],[-.01,.058,.108,.039,1.079],
    [.004,.055,.089,.023,1.053],[.018,.053,.074,.01,.972],
    [.033,.052,.067,.001,.959],[.048,.052,.062,-.003,1.069],
    [.061,.053,.061,-.004,1.02],[.073,.055,.062,-.005,.981],
    [.079,.056,.062,-.005,1.07],[.083,.054,.06,-.005,1.124],
    [.084,rx,rz,dz,.581]
  ]
  const raw=(a:number,t:number)=>{
    const bias=section(last,t,3), w=section(last,t,1), d=section(last,t,2)
    const box=1-smooth(2,6.5,t)
    const side=power(sin(a),1-.276*box),tip=power(cos(a),1-.166*box)
    const flex=smooth(2,4,t)*smooth(8,6,t)
    const wrinkle=(u:number)=>bell(u-.972)*.61-bell(u)
    const roll=(t-5.051+.247*s*sin(a)+.17*sin(a*3))/.507
    const bunch=flex*(.00239*wrinkle(roll)+.00169*wrinkle(roll-2.09*tip))*(.42+.58*max(0,tip))
    const toeBias=s*box*(.0048*bell((tip+.04)/.37)-.007*bell((tip-.87)/.26))
    const angle=max(0,tip)**3
    const p=V(toeBias+side*(w*(1+box*(.096*tip+.122*bell((tip-.47)/.45)-.084*bell((tip+.1)/.23)))+bunch),
      section(last,t,0)+angle*box*(.007+.004*bell((t-2)/1.65)),bias+(d+bunch)*tip)
    if(t<1.84)p.lerp(edge(a,.923,keeper?-.055:-.054),1-smooth(0,1.84,t))
    return p.multiplyScalar(k)
  }
  // Trim uses the same triangulation as the leather. Sample
  // the same triangles as the upper, including where its slope reverses.
  const steps=3
  const rows=(last.length-1)*steps
  const lattice=Array.from({length:rows+1},(_,r)=>
    Array.from({length:sectors},(_,i)=>raw(i*TAU/sectors,r/steps)))
  const at=(a:number,t:number,out=0)=>{
    const x=(a/TAU+2)%1*sectors,y=clamp(t*steps,0,rows)
    const i=Math.floor(x)%sectors,j=min(rows-1,Math.floor(y))
    const u=x-Math.floor(x),v=y-j,next=(i+1)%sectors
    const A=lattice[j][i],B=lattice[j][next],C=lattice[j+1][next],D=lattice[j+1][i]
    const p=u+v<=1?A.clone().multiplyScalar(1-u-v).addScaledVector(B,u).addScaledVector(D,v):
      C.clone().multiplyScalar(u+v-1).addScaledVector(B,1-v).addScaledVector(D,1-u)
    if(out===0)return p
    const tangent=B.clone().sub(A).lerp(C.clone().sub(D),v)
    const up=D.clone().sub(A).lerp(C.clone().sub(B),u)
    return p.addScaledVector(tangent.cross(up).normalize(),out*k)
  }

  g.stock('leather').piece(foot,d=>{
    rings(d,sectors,rows,(a,j)=>lattice[j][Math.round(a/TAU*sectors)],(a,j)=>{
      const t=j/steps
      const polished=col(leather).lerp(col(0xb6613f),max(0,cos(a))**3*.289*bell((t-3)/1.7))
      return tint(polished,section(last,t,4)*(1+.04*sin(3*a+sin(t))))
    })
    // A curved heel counter bends forward and tapers into the welt.
    const facing=(u:number,v:number)=>{
      const edge=pow(sin(PI*u),.881), arch=.179+edge*(keeper?4.11:3.42)
      return at(mix(1.78,TAU-1.78,u),.471+v*arch,.00037+.00241*sin(PI*v)*edge)
    }
    d.sheet(24,7,facing,(u,v)=>tint(leather,.572+.216*v+.166*sin(PI*u)))
    thread(d,t=>facing(t,1),tint(leather,1.161),.00158*k,28)
    thread(d,t=>facing(.051+.898*t,.828),keeper?0xb87349:0x986043,.00073*k,29)
    // Sweep a half-moon seam over the toe joint, below the flex line.
    const crescent=(t:number,v:number)=>at((2*t-1)*1.36,.407+2.99*sin(PI*t)**.868+v,.00055)
    thread(d,t=>crescent(t,0),tint(leather,.51),.00154*k,39)
    thread(d,t=>crescent(t,-.169),keeper?0xd68d55:0x945c39,.00087*k,37)
    if(keeper){
      // Two stitched straps meet beneath a horn button. The heelward
      // edges turn back over themselves into narrow braided seams.
      for(const side of [-1,1]){
        const panel=(u:number,v:number)=>{
          const a=side*mix(.159+.07*v,1.744+.37*v-.101*sin(PI*v),u)
          const t=mix(4.91,.57,u)+v*(1.538+4.74*u)
          return at(a,t,.00096+.0041*sin(PI*v)*smooth(1,.738,u))
        }
        d.sheet(25,9,panel,(u,v)=>tint(0xb65e37,.756+.341*sin(PI*v)),undefined,side<0)
        thread(d,t=>panel(t,.883),0xe5a663,.00091*k,27)
        thread(d,t=>panel(1,t),0x8c4731,.00161*k,19)
        thread(d,t=>panel(.934,t),0xdd8e54,.00086*k,18)
        thread(d,t=>panel(t,.021),tint(leather,.655),.00132*k,27)
        thread(d,t=>panel(.001,t),0xcc894a,.00182*k,8)
      }
      thread(d,t=>at((2*t-1)*.228,5.53,.0052-.0031*cos(TAU*t)),tint(flax,.81),.0034*k,14,7)
      thread(d,t=>at(TAU*t,9.02,.00041),0xc8773f,.00185*k,48)
    }else{
      // Pull-on boots have a reinforced back and two elastic side gores.
      const tab=(u:number,v:number)=>at(PI+(u-.5)*.382,mix(3.74,10.33,v),
        .0012+(.0021+.0092*smooth(.45,.96,v))*sin(PI*v))
      d.sheet(5,15,tab,(u,v)=>tint(leather,.86+.442*sin(PI*u)))
      for(const u of [.152,.848])thread(d,t=>tab(u,t),0xb78151,.00075*k,17)
      thread(d,t=>at(TAU*t,10.084,.00049),0x6e4334,.00194*k,48)
    }
  },bind)
  if(!keeper){
    g.stock('knit').piece(foot,d=>{
      for(const side of [-1,1]){
        const gore=(u:number,v:number)=>{
          const low=4.517+1.034*(2*u-1)**4+.36*(1-u)
          return at(side*(1.462+(u-.5)*(.907+.32*v)-.098*v),mix(low,9.76,v),
            .00104+.00149*sin(PI*u)*sin(PI*v))
        }
        d.sheet(20,11,gore,(u,v)=>tint(0x352c35,.87+.124*cos(TAU*10*u)),undefined,side<0)
        for(const u of [0,1])thread(d,t=>gore(u,t),0x92583a,.00155*k,15)
        thread(d,t=>gore(t,0),0x965d3e,.00166*k,20)
        thread(d,t=>gore(t,.121),0x47383a,.00082*k,18)
      }
    },bind)
    return
  }
  g.stock('metal').piece(foot,d=>{
    const p=at(0,5.53,.0099)
    const up=at(0,5.53,.01).sub(at(0,5.53)).normalize()
    d.ring(p,up,.0067*k,.00245*k,brass,16,7)
    d.stroke([at(0,5.53,.0083),at(0,5.53,.0118)],.00446*k,0x338888,12,3)
  },bind)
  windings(data)
}

// Each course turns over the one below it. The ridges, recesses and
// ochre selvedges live on a single surface, even behind the ankle.
function windings(data:Boot){
  const {s,g,f,foot}=data,k=f.scale
  const {flax,braid}=palette(data)
  const {height}=lengths(data), span=height-.069
  const bind=legBinding(data)
  const [rx,rz,dz]=opening(true)
  const edge=1-.037/span
  const turns=clamp(Math.round((span-.042)/.048),3,5)
  const shaft=(a:number,v:number,off=0,lift=0)=>{
    const t=smooth(0,.962,v),back=.004*bell((v-.72)/.25)*smooth(1,.858,v)*smooth(0,.14,v)
    const x=mix(.046,rx,t)+.0035*bell((v-.146)/.149)*smooth(0,.135,v)
    const z=mix(.051,rz,t)+back
    const centre=mix(-.004,dz,t)-back
    const pitch=.023*sin(a+.587)*s+.0073*cos(2*a+.426)
    const slack=sin(PI*clamp(v/edge))**.922
    const liftY=v*span+(pitch+.0017*cos(a-21*v))*slack
    const wrinkle=(.00192*sin(2*a+6*v)+.00131*cos(4*a-17*v))*slack
    return V((x+off+wrinkle)*sin(a),.069+liftY+lift,centre+(z+off+wrinkle)*cos(a)).multiplyScalar(k)
  }
  const clasp=s*.848
  const tie=(a:number,u:number)=>{
    const scallop=.0046*cos(a-clasp)*sin(PI*u)
    const relief=.0017*(1-u)+.0052*sin(PI*u)**.642
    return shaft(a,mix(edge,1,u),relief,scallop)
  }
  g.stock('cloth').piece(foot,d=>{
    const courses:Row[]=[[0,0,0,0,.71],[.014,.0021,0,0,.842]]
    for(let j=0;j<turns;j++){
      const place=(t:number)=>.019+(edge-.019)*(j+t)/turns
      const dye=1-.079*(j%2)
      courses.push(
        [place(.0),.0017,0,0,.618*dye],
        [place(.13),.0031,0,0,.79*dye],
        [place(.29),.0042,0,0,.936*dye],
        [place(.674),.0059,0,0,1.002*dye],
        [place(.828),.0065,0,0,1.069*dye],
        [place(.911),.0061,0,0,.93*dye],
        [place(.981),.0031,0,0,.652*dye])
    }
    // The band continues from the last wrap, then turns in towards the
    // breeches. The join has no second layer to poke through in motion.
    courses.push([edge,.0017,0,0,.597])
    const start=courses.length-1
    for(let i=1;i<=8;i++)courses.push([0,0,0,0,[.794,.988,1.047,.963,.949,.934,.972,.612][i-1]])
    rings(d,sectors,courses.length-1,(a,j)=>j>=start?tie(a,(j-start)/8):shaft(a,courses[j][0],courses[j][1]),
      (_,j)=>tint(j>start?braid:flax,courses[j][4]))
    // The selvedge of the lowest wrap is stitched into the boot top.
    const stitch=courses[6]
    thread(d,t=>shaft(t*TAU,stitch[0],stitch[1]),tint(flax,.701),.00143*k,57)
    for(const n of [0,1]){
      const at=(t:number)=>{
        const a=t*TAU
        return tie(a,(n?.771:.269)+(n?-.161:.162)*cos(a-clasp))
      }
      thread(d,at,n?0xf4bb58:0x20505a,(n?.0017:.0022)*k,56,6)
    }
  },bind)
  const centre=tie(clasp,.493)
  const out=V(sin(clasp),0,cos(clasp)),across=V(cos(clasp),0,-sin(clasp))
  const at=(u:number,v:number,off:number)=>centre.clone().addScaledVector(across,s*u*k)
    .addScaledVector(out,off*k).addScaledVector(V(0,1,0),v*k)
  g.stock('webbing').piece(foot,d=>{
    for(const side of [-1,1]){
      // Each loop folds back into the central eye. The longer tail travels
      // along the outside of the leg, clear of the other boot in a stride.
      thread(d,t=>at(side*(.009+.024*sin(PI*t)),.001+.0069*sin(TAU*t),
        .002-.0051*sin(PI*t)+.0036*t),berry,.00387*k,18,7)
      const end=side>0?.093:.065
      const tail=(t:number)=>at(side*(.004+.011*t+.0053*sin(t*PI)),.003-t*end,
        .006+.0044*sin(PI*t)+.0015*t)
      // Each aglet is the end of its strand, with a rolled gold lip.
      // Two overlapping caps would leave a red pinprick at the tip.
      d.stroke(Array.from({length:17},(_,i)=>tail(i/16)),
        t=>k*(.00337+.00083*smooth(.807,.856,t)+.00041*bell((t-.892)/.06)),
        (_,v)=>v>.813?brass:berry,7,22)
    }
  },bind)
  // The brass lip and glazed riverstone share the same local axis. A
  // triangle fan at each pole keeps the normals finite on a tight zoom.
  g.stock('metal').piece(foot,d=>{
    d.ring(at(0,0,.008),out,.0137*k,.0039*k,brass,22,8)
  },bind)
  g.stock('glass').piece(foot,d=>{
    const start=d.count,n=18,m=7
    const dye=col(0x12bbba).lerp(braid,.223)
    rings(d,n,m-1,(a,j)=>{
      const t=PI*((j+1)/(m+1)-.5)
      return at(.0128*sin(a)*cos(t),.0128*sin(t),.009+.0082*cos(t)*cos(a))
    },(a,j)=>tint(dye,.643+.291*cos(a)+.327*j/(m-1)),s<0)
    const bottom=d.add(at(0,-.0128,.009),tint(dye,.61)), top=d.add(at(0,.0128,.009),dye)
    for(let i=0;i<n;i++){
      const a=start+i,b=start+(i+1)%n
      const u=s>0?a:b,v=s>0?b:a
      d.indices.push(bottom,v,u,top,u+n*(m-1),v+n*(m-1))
    }
  },bind)
}

type TrouserSurface=(angle:number,y:number,lift?:number)=>Vector3
type Yoke=(s:number,a:number,y:number,lift?:number)=>Vector3
const crotch=-.012
const outer=34,inner=sectors-outer,turn=5*TAU/sectors
const mount=(a:number)=>(a+turn)/(PI+2*turn)

// The saddle shares one line of vertices from centre front to centre
// back. The narrow end of each leg is an exact continuation of the boot.
function pattern(pair:Boot[]){
  const {g,hip,f}=pair[0], k=f.scale
  const {keeper,wool}=palette(pair[0])
  const chest=g.joints.find(j=>j.name==='Spine')!
  const {knee:kneeY,hem,ankle}=lengths(pair[0]),r=f.leg/k
  const [rx,rz,dz]=opening(keeper)
  const top=keeper?.154:.104
  const bindings=pair.map(legBinding)
  const fit:Influence=(x,y,z)=>{
    const h=y/k
    const spine=smooth(.055,.265,h)
    if(h>=.116)return [hip,chest,spine]
    const side=x<0?0:1
    if(h<-.183)return bindings[side](x,y-ankle*k,z)
    // Share the stride across more rows of the inner thigh. Return to
    // the original seat weights before the stitching on the back pockets.
    const saddle=.048-.047*max(0,(-.053-h)/.13)**3
    const width=mix(.001+.047*smooth(-.181,-.053,h),saddle,smooth(-.082,-.15,h))
    const right=smooth(-width,width,x/k)
    const drag=1-smooth(-.183,.116,h)
    return [hip,pair[0].thigh,drag*(1-right),pair[1].thigh,drag*right,chest,spine]
  }
  const waist:Yoke=(s,a,y,lift=0)=>{
    const band=keeper?smooth(.003,.128,y):smooth(-.012,.081,y)
    // Cut the outer hips to the saddle, then taper the two waist darts
    // into the shirt or jacket. Keep the inner rise shared across the stride.
    const x=mix(2*r+(keeper?-.008:.002),keeper?f.waist/k-.026:.154,band)
    const z=mix(.111,keeper?.085:.095,band)
    const rear=mix(-.006,0,smooth(.003,keeper?.113:.096,y))
    // Pressed darts start narrow under the sash and spread toward the
    // fullest part of the seat. Blend them out before the waistband.
    const seam=(a-.474+.796*y)/.074
    const tuck=bell(seam-1.12)*.0036-.0041*bell(seam)
    const fold=(tuck+.0019*sin(7*a+11*y)-.00113*cos(4*a+y*8))*smooth(top-.031,.005,y)*smooth(.0,.211,a)
    return V(s*(x+fold+lift)*sin(a),y,rear+(z+fold+lift)*cos(a)).multiplyScalar(k)
  }
  const legs:[number,TrouserSurface][]=[]
  for(const {s} of pair){
    const leg:TrouserSurface=(a,y,lift=0)=>{
      const u=sin(a),v=cos(a),front=max(0,v),inside=max(0,-u)
      const roll=y-hem,dy=y-kneeY
      const swell=smooth(.008,keeper?.067:.069,roll)
      const ankleRoll=smooth(.0,.013,roll)*smooth(.044,.022,roll)
      const thigh=smooth(-.038,.204,dy)
      const bloom=bell((dy-.046)/.148)
      const tube=keeper?.061+.021*thigh+.0054*bloom:.059+.021*thigh+.0029*bell((roll-.093)/.08)
      const thickness=keeper?.068+.03*thigh+.0058*bloom:.069+.023*thigh+.0028*bell((roll-.093)/.08)
      // A compression fold has a narrow shadow, a broad crest and a
      // vanishing end. Alternate the bias around the knee, using longer
      // folds over the pilot's shin and gathering the keeper's higher.
      const pinch=(h:number,width:number,slope:number)=>{
        const t=(h+slope*(sin(a+.183*s)+.173*cos(2*a)))/width
        return .714*bell((t-1.16)*.84)-1.06*bell(t)
      }
      const breaks=keeper?
        .0072*pinch(roll-.077,.0134,.017)+.0088*pinch(dy-.014,.018,-.047)*(.272+.728*front)
          +.0078*pinch(dy-.066,.022,.043)*(.934-.591*front)+.0056*pinch(y+.166,.025,-.069)*inside:
        .0089*pinch(roll-.079,.014,.016)+.0077*pinch(roll-.142,.021,-.047)*(.217+.783*front)
          +.0049*pinch(dy+.038,.017,.028)+.0067*pinch(dy-.025,.021,-.033)*(.481+.519*front)
          +.0056*pinch(dy-.073,.023,.021)*(.93-.72*front)+.0049*pinch(y+.118,.023,.058)
      const fall=sin(5*a+3.83*y+.18*s)*.571+.291*cos(7*a+3.4*y-.17*s)+.219*sin(3*a-6.3*y)
      const pleat=sin(9*a+4.48*roll+.474*s)+.471*cos(6*a-8.22*roll)
      const gather=pleat*bell((roll-.066)/.043)
      // A pair of long darts from inside the pocket pull the cloth up.
      // Each dart has a tight return on the inner face. Stop the dart at
      // the turn of the knee so it does not read as a straight pipe.
      const sweep=bell((dy-.193)/.163)*front**2
      const tuck=(u-.292+.421*dy+.292*sin(y*9.27+.374*s))/.164
      const knife=(.768*bell(tuck-1.37)-1.063*bell(tuck))*sweep
      const diagonal=pinch(y+.178+.036*s,.021,.091)*front
      const waves=.82*breaks+(keeper?.0048:.0038)*fall+(keeper?.0056:.0046)*gather+
        (keeper?.0095:.0069)*knife+(keeper?.0048:.0045)*diagonal
      const fold=waves*smooth(.016,.054,roll)*smooth(crotch,-.082,y)
      const side=mix(rx,tube,swell)+ankleRoll*.0037+lift+fold*(1-.858*inside**2)
      const hollow=.0092*max(0,-v)**2*bell((dy-.007)/.121)*swell
      const depth=mix(rz,thickness,swell)+ankleRoll*.0047+lift+fold-hollow
      const forward=mix(dz,.009*bell((dy+.007)/.089)-.003*thigh,swell)
      const widen=keeper?.004:.003
      const x=r+u*side+swell*(.0038+.006*inside**4+widen*max(0,u)**3)
      const point=V(s*x,y,depth*v+forward)
      const t=smooth(-.158,crotch,y),q=mount(a)
      if(t>0){
        const target=waist(s,clamp(q)*PI,crotch,lift).multiplyScalar(1/k)
        if(q>1){
          const along=(a-PI-turn)/(PI-2*turn)
          const soft=mix(along,smooth(0,1,along),.419)
          target.x=0
          target.z=mix(waist(1,PI,crotch).z,waist(1,0,crotch).z,soft)/k
          target.y-=.044*max(0,sin(PI*along))**.83
        }
        point.x=mix(point.x,target.x,t)
        point.z=mix(point.z,target.z,t)
        point.y+=(target.y-crotch)*t
      }
      return point.multiplyScalar(k)
    }
    legs.push([s,leg])
  }

  const lowerRows=keeper?66:84
  g.stock('cloth').piece(hip,d=>{
    const shared:number[]=[],bridge:number[]=[]
    const charts:number[][][]=[[],[]]
    for(const [s,leg] of legs){
      let last:number[]=[]
      for(let j=0;j<=lowerRows;j++){
        const p=j/lowerRows
        const row:number[]=[]
        const y=mix(hem,crotch,p*(.534+.466*p))
        for(let i=0;i<sectors;i++){
          const a=i*TAU/sectors-turn
          const atTop=j===lowerRows, inseam=i>=outer||i===0
          const ix=i===0?inner:i-outer
          const shadow=1-.278*pow(max(0,-sin(a)),4)*smooth(hem,crotch,y)
          const tuck=.04*cos(6*a+y*9)*sin(PI*p)
          let index=atTop&&inseam?bridge[ix]:undefined
          if(index===undefined){
            const pos=leg(a,y)
            const rim=smooth(.018,.051,y-hem)
            const outerPanel=smooth(.78,.973,sin(a))*smooth(.029,.116,y-hem)*smooth(-.039,-.165,y)
            index=d.add(pos,tint(wool,shadow*(1+tuck+.146*outerPanel)*mix(.57,1,rim)),i/sectors,p)
          }
          if(atTop){
            if(inseam)bridge[ix]=index
            if(i<=outer)shared[(s>0?i:2*outer-i)%(2*outer)]=index
          }
          row.push(index)
        }
        if(j)join(d,last,row,s<0)
        charts[s<0?0:1].push(row)
        last=row
      }
    }
    let base=shared
    for(let j=1;j<=18;j++){
      const y=mix(crotch,top,j/18)
      const row:number[]=[]
      for(let i=0;i<outer*2;i++){
        const s=i<outer?1:-1,a=PI*(1-abs(1-i/outer))
        const shade=1-.153*smooth(top-.063,top-.018,y)
        row.push(d.add(waist(s,a,y),tint(wool,shade),i/(2*outer),j/18))
      }
      join(d,base,row)
      charts[0].push([row[0],...row.slice(outer).reverse()])
      charts[1].push(row.slice(0,outer+1))
      base=row
    }
    const fly=(u:number)=>{
      const t=clamp(u/.251)*PI*.5
      const y=u<.251?-.006+.031*(1-cos(t)):mix(.025,top-.039,(u-.251)/.749)
      return waist(1,.009+.151*sin(t),y,.00176)
    }
    thread(d,t=>waist(1,0,mix(crotch,top-.026,t),.0011),tint(wool,.618),.0016*k,19)
    thread(d,fly,tint(wool,1.482),.00104*k,21)
    thread(d,t=>waist(1,PI,mix(crotch,top-.03,t),.0011),tint(wool,.641),.00132*k,19)
    for(const [i,b] of pair.entries())finish(d,b,charts[i],lowerRows,hem,top)
  },fit)
}

/** Pockets and seams use the actual triangles of their panel. The two
 * legs have opposite winding below the waist. Above it the indexed yoke
 * runs clockwise all the way round, changing the diagonal on one side. */
function finish(d:Draw,data:Boot,chart:number[][],lower:number,hem:number,top:number){
  const s=data.s,k=data.f.scale
  const {wool,keeper,flax,braid}=palette(data)
  const rowAt=(h:number)=>{
    if(h>=crotch)return lower+18*(h-crotch)/(top-crotch)
    const t=clamp((h-hem)/(crotch-hem))
    return lower*(Math.sqrt(.534**2+1.864*t)-.534)/.932
  }
  const vertex=(i:number,j:number)=>V().fromArray(d.pos,chart[j][i]*3)
  const cloth=(a:number,row:number,lift:number)=>{
    const x=a*outer/PI,y=clamp(row,0,chart.length-1)
    const i=min(outer-1,Math.floor(x)),j=min(chart.length-2,Math.floor(y))
    const reverse=s<0&&j>=lower
    const l=reverse?i+1:i,r=reverse?i:i+1
    const A=vertex(l,j),B=vertex(r,j),C=vertex(r,j+1),D=vertex(l,j+1)
    const u=reverse?1+i-x:x-i,v=y-j
    const p=u+v<=1?A.clone().multiplyScalar(1-u-v).addScaledVector(B,u).addScaledVector(D,v):
      C.clone().multiplyScalar(u+v-1).addScaledVector(B,1-v).addScaledVector(D,1-u)
    const across=B.clone().sub(A).lerp(C.clone().sub(D),v)
    const up=D.clone().sub(A).lerp(C.clone().sub(B),u)
    return p.addScaledVector(across.cross(up).normalize(),(reverse?1:s)*lift*k)
  }
  const surface=(a:number,h:number,lift:number)=>cloth(a,rowAt(h),lift)
  // A single pressed welt, tapered at each tack. The twin edges give the
  // mouth a little depth without leaving a gap under an outstretched hand.
  const welt=(u:number,v:number)=>{
    const taper=1-.532*(2*v-1)**6
    const a=1.321-.656*v-.077*sin(PI*v)+(u-.5)*.166*taper
    const y=mix(-.068,keeper?.093:.057,v)+.009*(u-.5)
    return surface(a,y,.00037+.00434*sin(PI*u)*(.43+.57*sin(PI*v)))
  }
  d.sheet(8,22,welt,(u,v)=>tint(wool,.471+.815*sin(PI*u)+.044*v),undefined,s<0)
  thread(d,t=>welt(.866,t),tint(wool,.395),.00193*k,25)
  thread(d,t=>welt(.424,t),keeper?0xb29463:tint(wool,1.582),.00099*k,25)
  for(const v of [.012,.988]){
    thread(d,t=>welt(.076+.843*t,v),keeper?0xdfaa58:col(wool).lerp(flax,.386),.00148*k,6)
  }
  // A low rolled seam follows every row of the cut, including the two
  // bulges over the ankle. It sinks into the binding at either end.
  const size=chart.length-3
  d.sheet(6,size,(u,v)=>{
    const a=PI*.5+(u-.5)*.084
    const lift=.00013+.00181*sin(PI*u)*smooth(0,.036,v)*smooth(1,.958,v)
    return cloth(a,1+size*v,lift)
  },(u,v)=>tint(wool,.922+.455*bell((u-.346)/.17)-.412*bell((u-.789)/.212)),undefined,s<0)
  // Back pockets turn round a softly chamfered lower corner. Bring their
  // stitching back into the welt instead of leaving two loose ends.
  const back=(u:number,v:number,lift=0)=>{
    const a=mix(2.047,2.864,u)+.034*(1-v)
    const y=mix(-.129+.034*(2*u-1)**4,-.018-.009*u,v)
    return surface(a,y,.00037+.0027*sin(PI*u)*sin(PI*v)+lift)
  }
  d.sheet(17,14,(u,v)=>back(u,v),(u,v)=>tint(wool,.939+.089*v),undefined,s<0)
  for(const u of [0,1])thread(d,t=>back(u,t,.00018),tint(wool,.765),.00141*k,17)
  thread(d,t=>back(t,0,.00018),tint(wool,.765),.00141*k,21)
  thread(d,t=>back(t,1,.00084),tint(wool,.626),.00223*k,19)
  thread(d,t=>back(t,.923,.00071),tint(wool,1.272),.00101*k,19)
  if(!keeper)return
  // The double tip of the keeper's sailfin is repeated in a woven panel
  // from pocket to knee. A long inner arc and a short crossing stroke,
  // like two small fins. The darker tip disappears into the gather.
  const motif=(u:number,v:number)=>{
    const y=mix(hem+.076,-.066,v)
    const shape=sin(PI*v)**.742
    const width=.043+.289*shape
    const a=1.353-.346*sin(PI*v)+width*(u-.5)
    return surface(a,y,.00058+.00106*sin(PI*u))
  }
  const blue=col(wool).lerp(braid,.39)
  d.sheet(6,52,motif,(u,v)=>tint(blue,.798+.377*sin(PI*u)+.079*v),undefined,s<0)
  thread(d,t=>motif(.082,t),tint(blue,1.799),.00113*k,59)
  const inlay=col(0xbe8247).lerp(flax,.173)
  for(const i of [0,1]){
    const y=-.121+i*.022
    thread(d,t=>surface(1.382-.224*t,y+.012*sin(PI*t)+.0189*t,.0021),inlay,.00186*k,12)
  }
}

const waiting=new WeakMap<Joint,Boot>()
export function fieldLeg(data:Boot){
  const first=waiting.get(data.hip)
  if(!first)waiting.set(data.hip,data)
  else{
    waiting.delete(data.hip)
    pattern(first.s<0?[first,data]:[data,first])
  }
  sole(data)
  shoe(data)
  data.g.stock('cloth')
}

export const patternTools={rings,turning,section,join,thread,bell,power,binding,outline}
