import {Draw,V,col,tint,lance} from './shape.ts'
import {mix,sample,smooth,TAU} from './math.ts'
import type {Fittings} from './home-props.ts'

const {sin,cos,abs,PI,sqrt}=Math
const ink=0x492332,bark=0x79382b,cedar=0xc46531,apricot=0xff913c,cream=0xffecad
const gold=0xffbd49,teal=0x197a6c,pine=0x103e45
const centre=-.359,turn=-.392

// The front of the carving turns towards the visitor. Longitude zero
// passes between the eyes. Keep the smile and the inlays on this surface.
function shell(a:number,b:number,depth=0){
  const latitude=cos(b)**.89
  const r=latitude*(1+.022*cos(12*a)*smooth(-.15,-.76,b))
  return V(centre+(.47*r+depth)*sin(a+turn),.279+.236*sin(b),
    (.286*r+depth)*cos(a+turn))
}

function face(d:Draw){
  d.sheet(60,30,(u,v)=>shell(TAU*(u-.5),PI*(v-.5)),(u,v)=>{
    const a=TAU*(u-.5),line=v-.529-.007*cos(11*a)+.018*sin(3*a)
    const c=col(0xbc562e).lerp(col(cream),smooth(.11,.5,v))
    const back=col(0xffac46).lerp(col(0xe35123),smooth(.56,.89,v))
    back.lerp(col(0xffce63),.38*smooth(1.2,.23,abs(a)))
    return c.lerp(back,smooth(-.018,.016,line)).multiplyScalar(.98+.044*sin(26*a+6*v))
  })
  // Follow the grooves of the pale birch belly around the lower lip.
  for(let j=0;j<3;j++){
    const line=Array.from({length:18},(_,i)=>shell(i*.112-.89,-.23-.198*j-.049*cos(.55*i),.001))
    d.stroke(line,[.001,.0027,.001],0xdf9556,4,20)
  }
  for(let j=-2;j<=2;j++){
    const line=Array.from({length:8},(_,i)=>shell(.313*j+.043*sin(i*.47+j),-.235-.093*i,.001))
    d.stroke(line,[.001,.0026,.001],0xcf8140,4,8)
  }
  const grin=Array.from({length:13},(_,i)=>{
    const a=(i-6)/6
    return shell(.157*a,-.04+.105*a*a+.012*a,.003)
  })
  d.stroke(grin,[.004,.006,.005,.007],ink,7,16)
  d.egg(grin[12],[.008,.008,.006],ink,8,5)
  for(const s of [-1,1]){
    const eye=(x:number,y:number,glaze=0)=>shell(s*.319+x*.124,.361+y*.25,.002+.024*(1-x*x-y*y)+glaze)
    d.sheet(24,12,(u,v)=>{
      const r=.0001+.9999*v
      return eye(r*cos(u*TAU),r*sin(u*TAU))
    },(u,v)=>{
      if(v>.9)return 0x9d4328
      const glint=smooth(.44,.66,-v*sin(u*TAU)+.24*v*v)
      return col(0x251733).lerp(col(0x86505a),glint*.76)
    })
    for(const [x,y,r] of [[-.28,.318,.283],[.363,-.444,.119]]){
      d.sheet(14,2,(u,v)=>eye(x+r*v*cos(TAU*u),y+r*v*sin(TAU*u),.0014+.001*(1-v*v)),
        r>.2?tint(0xfff9e0,1.8):cream)
    }
    const brow=Array.from({length:8},(_,i)=>shell(s*.319+(i-3.5)*.0285,.689+.055*sin(PI*i/7),.003))
    d.stroke(brow,[.002,.006,.003],cream,6,9)
    const red=0xe66239
    for(const [x,y,r,c] of [[.22,.112,.006,red],[.33,.096,.009,0xffc468],
      [.41,.143,.007,red],[.476,.176,.005,cream],[.37,.034,.005,0xb9522b],[.52,.114,.009,red]]){
      d.egg(shell(s*x,y,.002),[r,r*.78,r*.53],c,7,4)
    }
    // The curved feelers end in two little fans of folded palm leaves.
    const start=shell(s<0?-.503:.527,.718)
    const tip=V(centre+(s<0?-.402:.164),.581+.016*s,.287)
    const mid=V(start.x+.031*s,.528,.251)
    d.stroke([start,mid,tip],[.015,.012,.009],(u,v)=>col(cedar).lerp(col(gold),v),9,9)
    d.egg(tip,[.021,.014,.016],gold,9,5)
    const fan=[[.079,-.119],[.138,-.079],[.182,-.037],[.161,.024],[.113,.067],[.049,.096],[-.021,.075]]
    for(const [i,[reach,rise]] of fan.entries()){
      const end=tip.clone().add(V(s*reach,rise+.008*sin(s*i),.042*cos(4*i)))
      const bow=V(s*.011,.047-.005*i,.012*sin(i))
      lance(d,tip,end,.019,bow,[0,.13,1],i%2?0x256340:0x61842c,i%2?0xc5ec5a:0xf7e459)
      const rib=tip.clone().lerp(end,.5).add(bow).add(V(0,0,.007))
      d.stroke([tip,rib,end],[.0005,.0015,.0004],0xe9d65c,4,7)
    }
  }
}

// Five paired feet, each with a brass spiral pin in the bent knee.
// The pale band and vertical cuts share the taper of the wooden toe.
function feet(f:Fittings){
  const d=f.paint
  for(const s of [-1,1])for(let i=0;i<5;i++){
    const a=turn+s*[.965,1.456,1.937,2.425,2.917][i]
    const size=i===0?1.05:i===4?.82:.93
    const x=centre+.557*sin(a),z=.33*cos(a),y=.271+.024*cos(i*1.78)
    const point=(w:number,h:number,r:number)=>V(x+cos(a)*w+sin(a)*r,y+h,z-sin(a)*w+cos(a)*r)
    const joint=point(0,.012,0),start=shell(a-turn,.015)
    const arm=point(-s*.039,.054,-.087)
    d.stroke([start.lerp(V(centre,.29,0),.17),arm,joint,point(0,-.041,.002)],
      [.049,.086,.079,.064],(u,v,p)=>col(bark).lerp(col(apricot),smooth(y-.075,y+.082,p.y))
        .lerp(col(0xffca65),smooth(.072,.132,p.y-y)*.86)
        .multiplyScalar(.93+.12*sin(TAU*u*4+v)),11,9)
    const toe=(u:number,v:number,extra=0)=>{
      const width=sample([.014,.037,.059,.073,.079,.084,.083,.081,.066],v)*size
      const ridge=.003*cos(7*TAU*u+.314*i+2*v)
      const w=(width+extra+ridge)*sin(TAU*u)-s*.024*(1-v)**2
      const r=(.63*width+extra+ridge)*cos(TAU*u)+.033*sin(PI*v)
      return point(w,(v-1)*y,r)
    }
    d.sheet(14,14,toe,(u,v)=>{
      const band=v+.035*sin(19*u+i)+.028*cos(38*u)
      const wood=col(0x7f2d24).lerp(col(0xf5792d),smooth(0,.65,v))
      if(v>.85)wood.lerp(col(bark),smooth(.85,1,v))
      return wood.lerp(col(cream),smooth(.4,.467,band)*smooth(.773,.69,band))
        .multiplyScalar(.92+.106*cos(5*TAU*u+2*v))
    })
    for(const line of [-.156,-.072,.017,.144]){
      d.sheet(1,6,(u,v)=>toe(line+.022*sin(4*v)+u*.011,.106+v*.256,.002),line<-.1?bark:gold)
    }
    d.sheet(14,1,(u,v)=>toe(u,.738+.019*v-.032*cos(2*TAU*u),.001),gold)
    const heel=toe(0,0)
    f.contact(heel.x,0,heel.z,.066,.052,.81)
    const axis=i===0?a*.5:a
    const outward=V(sin(axis),0,cos(axis))
    const stud=point(0,.026,0).addScaledVector(outward,.087)
    d.stroke([stud.clone().addScaledVector(outward,-.044),stud],[.045,.037],bark,16,2)
    d.sheet(1,26,(u,v)=>{
      const theta=10*v,r=.004+.023*v+.007*u
      return stud.clone().addScaledVector(outward,.0015)
        .add(V(r*cos(theta)*cos(axis),r*sin(theta),-r*cos(theta)*sin(axis)))
    },(_,v)=>tint(gold,.8+.55*v))
    d.ring(stud,outward,.038,.0025,0xe98532,14,4)
  }
}

// Carve the two archways in relief. The upper one forms the dormer,
// and the lower one has a half moon of honey glass above a planked door.
function arch(d:Draw,x:number,y:number,z:number,r:number,door=false){
  const rise=door?.118:.018
  const arc=(a:number,h:number)=>V(x-r*cos(a),y+rise+r*sin(a),z+h)
  d.sheet(20,2,(u,v)=>[x-r*cos(PI*u),y+v*(rise+r*sin(PI*u)),z],(u,v)=>
    door&&v<.7?tint(cedar,.84+.211*cos(u*TAU*6)):tint(0xffd961,1.04+.31*sin(PI*u)))
  const frame=[V(x-r,y,z),...Array.from({length:15},(_,i)=>arc(i*PI/14,0)),V(x+r,y,z)]
  d.stroke(frame,.014,bark,8,19)
  d.stroke(frame.map(p=>p.clone().add(V(0,0,.011))),.005,gold,5,19)
  const base=y+rise
  d.beam([x-r-.021,y,z],[x+r+.021,y,z],.045,.018,cedar)
  d.beam([x,base,z+.006],[x,base+r,z+.006],.009,.009,bark,[0,0,1])
  d.beam([x-r,base+.036,z+.006],[x+r,base+.036,z+.006],.009,.009,bark,[0,0,1])
  if(!door)return
  for(let j=-2;j<=2;j++){
    const a=x+j*r*.36
    d.beam([a,y,z+.007],[a,base,z+.007],r*.357,.021,tint(cedar,1+.19*cos(j*2)),[0,0,1])
  }
  d.beam([x-r,base,z+.016],[x+r,base,z+.016],.016,.013,bark)
  d.egg([x+r*.53,y+.061,z+.024],[.013,.013,.011],cream,8,6)
}

function cottage(f:Fittings){
  const d=f.paint,w=f.wood,x=centre+.097
  // Layer the clapboards into the mantle and carry the ledge across
  // the door. The warm stripe on the sill curls back into a scroll.
  for(let j=0;j<6;j++){
    const y=.446+j*.049,h=.303-.003*j
    w.beam([x-h,y,-.033],[x+h,y,-.033],.39,.052,tint(cedar,1.09+.19*sin(2*j)),[0,1,0],.22)
  }
  for(const s of [-1,1]){
    d.beam([x+s*.284,.413,.155],[x+s*.274,.722,.155],.032,.038,bark)
    d.beam([x+s*.289,.431,.173],[x+s*.278,.719,.173],.01,.008,apricot)
  }
  w.beam([x-.329,.465,.115],[x+.35,.465,.115],.209,.049,bark)
  d.stroke([[x-.319,.469,.218],[x-.126,.46,.222],[x+.069,.475,.222],[x+.244,.456,.222],
    [x+.325,.49,.214],[x+.3,.514,.213],[x+.269,.493,.214]],[.004,.008,.006,.003],gold,6,23)
  arch(d,x-.097,.493,.178,.087,true)
  arch(d,x+.193,.551,.171,.061)
  for(const s of [-1,1]){
    const pot=s<0?x-.259:x+.292
    d.stroke([[pot,.482,.193],[pot,.536,.193]],[.022,.033,.031,.036],teal,11,5)
    d.ring([pot,.533,.193],[0,1,0],.033,.004,gold,12,4)
    for(let i=-2;i<=2;i++){
      lance(d,[pot,.53,.194],[pot+.021*i,.611-.009*i*i,.202+.025*sin(i*2.4)],
        .014,[.003,.006,.008],[0,0,1],i%2?0x52983e:0x97c939,0xf3df60,4)
    }
  }
  const door=x-.097
  // Sweep the eaves up at each corner. Each row of shingles projects
  // over the one below it, with a round skirt and a line of copper.
  const roof=(u:number,t:number,depth=0)=>{
    const a=2*u-1,b=2*t-1
    const arch=.048*Math.exp(-((a+.26)**2)*12)*smooth(.47,1,b)
    return V(x+.397*a,.884-.168*abs(b)**1.41+.064*a**4-.018*a+arch+depth,
      -.038+b*(.261-.014*a*a))
  }
  d.sheet(28,16,(u,v)=>roof(u,v,.002),pine)
  d.sheet(28,16,(u,v)=>roof(u,v,-.028),bark)
  // Close the gables under the raised corners, including the narrow
  // fascia visible between the shingles and the underside of the roof.
  for(const s of [-1,1]){
    d.sheet(20,2,(u,v)=>{
      const p=roof(.5+.35*s,.126+.748*u,-.018)
      p.y=mix(.692,p.y,v)
      return p
    },bark)
    d.sheet(24,2,(u,v)=>roof(u,s>0?1:0,mix(-.03,.003,v)),cedar)
    d.sheet(16,2,(u,v)=>roof(s>0?1:0,u,mix(-.03,.003,v)),bark)
    d.sheet(24,2,(u,v)=>{
      const p=roof(.15+.7*u,.5+.37*s,-.018)
      p.y=mix(.692,p.y,v)
      return p
    },cedar)
    for(const edge of [0,1]){
      const p=Array.from({length:17},(_,i)=>edge?roof(s>0?1:0,i/16):roof(i/16,s>0?1:0))
      d.stroke(p.map(v=>v.clone().add(V(0,-.017,0))),.022,cedar,8,21)
      d.stroke(p,.007,gold,6,21)
    }
    for(let j=0;j<4;j++){
      const count=9+j%2
      for(let i=0;i<count;i++){
        const tone=col(teal).lerp(col(0x4bc48f),.21+.19*sin(i*2.7+j*5))
        d.sheet(5,4,(u,v)=>{
          const t=(j+v-.082*(1-v)+.121*sin(u*PI)*v)/4
          return roof((i+u)/count,.5+.5*s*t,.007+.009*v+.002*sin(u*PI)-.0006*j)
        },(u,v)=>v===1?tint(pine,1.3):tone.clone().multiplyScalar(.71+.43*v+.2*sin(u*PI)))
      }
    }
  }
  d.stroke(Array.from({length:13},(_,i)=>roof(i/12,.5,.011)),.023,pine,9,18)
  // The hood over the attic light caps the front slope.
  arch(d,door,.762,.238,.079)
  const hood=(u:number,v:number)=>V(door+.121*(2*u-1),
    .783+.125*sin(PI*u)**.69+.028*(1-v),.244-.19*(1-v))
  d.sheet(20,2,(u,v)=>{
    const p=hood(u,1)
    return [p.x,mix(.75,p.y,v),.229]
  },cedar)
  for(const s of [0,1])d.sheet(6,1,(u,v)=>{
    const p=hood(s,u)
    p.y=mix(.734,p.y,v)
    return p
  },bark)
  d.sheet(20,6,hood,(u,v)=>tint(teal,.83+.36*sin(PI*u)+.1*cos(6*PI*v)))
  const edge=Array.from({length:17},(_,i)=>hood(i/16,1))
  d.stroke(edge,.012,pine,7,20)
  d.stroke(edge.map(p=>p.clone().add(V(0,-.004,.009))),.005,cream,5,20)
  // A salt-darkened chimney, brass bells beneath the lee eave and a
  // turned finial on the little flagstaff give the roof its silhouette.
  const pipe=x+.189
  w.beam([pipe,.775,-.102],[pipe,.978,-.102],.079,.081,bark,[0,0,1])
  d.beam([pipe,.952,-.102],[pipe,.984,-.102],.097,.099,cedar,[0,0,1])
  d.beam([pipe,.979,-.102],[pipe,.986,-.102],.078,.079,ink,[0,0,1])
  const pole=x-.322
  d.stroke([[pole,.736,.116],[pole-.029,.992,.116]],.009,bark,8,2)
  d.egg([pole-.029,.994,.116],[.017,.018,.017],gold,10,6)
  d.sheet(12,5,(u,v)=>[pole-.027-.213*u,.967-.062*u+(v-1)*(.063-.061*u*u)+.016*sin(TAU*u),
    .116+.02*sin(8*u+.58*v)],(u,v)=>v===.4?gold:v===0?0xb33129:0xf65827)
  for(let i=0;i<3;i++){
    const hanger=roof(.986,.84-.2*i,-.015)
    const {x:a,z}=hanger
    const y=.633+.058*sin(i*1.87)
    d.stroke([[a,y,z],hanger],.003,bark,4,1)
    d.stroke([[a,y,z],[a,y+.046,z]],[.026,.02,.015,.012,.003],gold,10,6)
    d.egg([a,y-.006,z],[.007,.009,.007],cedar,7,4)
  }
}

/** Nao's painted likeness of the shorekeeper, in cabinet coordinates.
 * The feet, shell and cottage stay in the two existing lamp-lit batches. */
export function miniatureMomo(f:Fittings){
  face(f.paint)
  feet(f)
  cottage(f)
}
