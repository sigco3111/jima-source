import * as T from 'three'
import {Draw,V,col,tint,at,material,type Hue} from './shape.ts'
import {oval,rosette} from './botany.ts'
import {TAU,random,clamp,smooth,mix} from './math.ts'
import {mount} from './settlement-craft.ts'
import type {Cue} from './world.ts'

const {sin,cos,exp,sqrt,PI,min,max}=Math
const up=V(0,1,0),face=V(0,0,1),top=.882
const ink=0x512630,bronze=0xb95628,ochre=0xf09a32,brass=0xffcb61,flax=0xffefbf
const teal=0x287b79,jade=0x155b57,rose=0xe44335,indigo=0x345788
const offset=(p:T.Vector3,x=0,y=0,z=0)=>V(x+p.x,y+p.y,z+p.z)
const orbit=(p:T.Vector3,a:number,r:number,h=0)=>offset(p,r*sin(a),h,r*cos(a))
// Local bearing surfaces for the wash below each stationary article.
export type Footprint={at:T.Vector3,rx:number,rz?:number}
interface Tool{
  feet:Footprint[]
  cue:Cue
  target:T.Vector3
  use:(still:boolean)=>void
  reset:()=>void
  tick:(t:number,dt:number,focus:number,still:boolean,night:number)=>void
  warmth?:()=>number
}

// Turn the foot, belly, shoulder and neck in one profile. The two runs
// of slip follow the pot's profile, so neither can lift off at a tangent.
function jar(d:Draw,p:T.Vector3,r:number,h:number,dye:number){
  const seed=p.x*7.8+p.z*4
  const short=h<r*1.7
  const rows=[
    [0,.68,.38],[.051,.68,.59],[.078,.712,.66],[.135,.79,.72],
    [.28,.956,.86],[.33,.992,.94],[.365,1.011,.99],[.4,1.028,1],
    [.48,1.046,1.06],[.54,1.043,1.14],[.576,1.039,1.19],[.611,1.03,1.17],
    [.668,1.007,1.14],[.764,.934,1.08],[.87,.742,.86],[.928,.69,.68],[1,.71,.8]
  ]
  function band(first:number,last:number,glaze=dye){
    const n=last-first
    d.sheet(32,n,(u,v)=>{
      const [t,k]=rows[first+Math.round(v*n)],a=TAU*u
      const wave=.027*sin(5*a+seed)*smooth(.13,.32,t)*(1-smooth(.61,.83,t))
      return orbit(p,a,r*(k+(short?.14:0)*sin(PI*t)*(.68-t)),h*(t+wave))
    },(u,v)=>{
      const row=first+Math.round(v*n),a=u*TAU
      const shade=rows[row][2]*(1+.06*cos(3*a+seed)+.03*cos(7*a))
      return tint(glaze,shade)
    })
  }
  band(0,5);band(5,6,flax);band(6,9);band(9,10,flax);band(10,16)
  // Small gilded seed stamps between the two undulating lines.
  for(let i=0;i<10;i++){
    const a=i*TAU/10+seed
    const radius=r*(1.045+(short?.031:0))
    const y=h*(.464+.027*sin(5*a+seed))
    const k=d.count
    for(const [w,t] of [[0,-1],[1,0],[0,1],[-1,0]]){
      d.add(orbit(p,a+.076*w,radius+.002,y+.053*h*t),t===1?flax:brass)
    }
    d.quad(k,k+1,k+2,k+3)
  }
  const lip=offset(p,0,h)
  d.ring(lip,up,.72*r,.075*r,brass,24,6)
  d.ring(offset(p,0,h*.047),up,.699*r,.039*r,ochre,24,5)
  d.egg(lip,[.699*r,.014,.699*r],ink,18,4)
  return lip
}

// The orchard's six salt chambers wind up to a dry neck. Share each
// seam and close each pole once to keep the light continuous on the skin.
function bulb(d:Draw,p:T.Vector3,r:number,phase:number,warm=true){
  const seed=phase+17*p.x+28*p.z,turn=phase+.37*sin(seed)
  const root=col(warm?0xa41d44:0xb9391b),blush=col(warm?0xff4837:0xff9d23)
  const peel=col(warm?0xffb350:0xffed63)
  const rows=[
    [-.931,.404],[-.672,.767],[-.25,.958],[.133,.939],
    [.472,.798],[.718,.529],[.883,.233]
  ]
  const base=d.add(offset(p,0,-r),root),n=24
  const height=warm?1:.929
  const neck=orbit(p,turn,r*.122,1.056*r*height)
  const tip=d.add(neck,ochre),start=d.count
  for(let j=0;j<rows.length;j++){
    const [y,w]=rows[j],v=(y+1)*.5
    const center=orbit(p,turn,.122*r*v*v,y*r*(y>0?height:1))
    for(let i=0;i<n;i++){
      const u=i/n,a=u*TAU+turn+.53*v
      const fold=cos(6*TAU*u),depth=.082*fold+.021*sin(3*a+seed)
      const skin=root.clone().lerp(blush,smooth(-.8,.13,y))
        .lerp(peel,smooth(.014,.881,y)*(.71+.22*cos(2*a+seed)))
      // Pale streaks follow the ribs, strongest just under the calyx.
      skin.lerp(col(flax),max(0,fold)*v*v*.49)
        .multiplyScalar(.49+.58*v+.124*fold+.084*cos(a+seed))
      const k=d.add(orbit(center,a,r*w*(1+depth)),skin,u,v)
      const b=i===n-1?k-n+1:k+1
      if(j===0)d.indices.push(base,b,k)
      else d.quad(k-n,b-n,b,k)
      if(j===rows.length-1)d.indices.push(k,b,tip)
    }
  }
  // Short cuts of light on a single shoulder. Interpolate the actual
  // triangle so the glint cannot drift off the silhouette as the pan tips.
  const a=Math.round((-.91-turn+.15*cos(seed))*n/TAU)
  const vertex=(row:number,ix:number)=>V().fromArray(d.pos,3*(start+row*n+ix%n))
  for(let i=0;i<(cos(seed)>.15?2:1);i++){
    const k=((a+i)%n+n)%n
    const b=vertex(4,k),u=vertex(4,k+1).sub(b),v=vertex(5,k).sub(b)
    b.addScaledVector(V().crossVectors(u,v).normalize(),.0008)
    const first=d.count,s=i?.42:.88+.12*sin(seed)
    for(const [x,y] of [[.097,.26],[.373,.069],[.576,.113],[.476,.341],[.19,.609],[.067,.522]]){
      d.add(b.clone().addScaledVector(u,x*s).addScaledVector(v,y*s),i?brass:flax)
    }
    for(let j=1;j<=4;j++)d.indices.push(first,first+j,first+j+1)
  }
  const stem=offset(neck,0,-r*.096)
  d.stroke([stem,orbit(stem,seed,.14*r,.342*r)],[.102*r,.046*r],ink,5,1)
  for(let k=0;k<4;k++){
    const a=turn+k*TAU/4
    oval(d,stem,orbit(stem,a,(.69+.146*sin(a))*r,r*(.203+.237*cos(a+seed))),
      r*.264,up,r*.267,jade,0xc4df48,4)
  }
}

function trug(d:Draw,p:T.Vector3,seed:()=>number,warm:boolean){
  const rim=offset(p,0,.196)
  // Over-under crossings reverse with every course.
  const at=(a:number,t:number)=>orbit(p,a,.171+.068*t+.019*sin(PI*t),t*.196)
  d.sheet(32,12,(u,v)=>at(TAU*u,v),(u,v)=>tint(0xe29545,
    .761+.216*cos(PI*v*12)+.182*cos(TAU*u*16+v*PI*12)))
  // Wrap the eight ribs where they meet the hoop. Widen each exposed
  // reed between bindings instead of placing a second skin over it.
  const wrap=warm?teal:rose
  for(let i=0;i<8;i++){
    const angle=i*TAU/8
    const rod=(a:number,v:number,k:number)=>orbit(rim,a,.241+k*cos(TAU*v),k*sin(TAU*v))
    d.sheet(5,5,(u,v)=>rod(angle+.067+u*(TAU/8-.134),v,.018),
      (u,v)=>tint(0xffcd78,.815+.264*cos(TAU*(2*u-v))))
    d.sheet(4,5,(u,v)=>rod(angle+.134*(u-.5),v,.018+.004*sin(PI*u)),
      u=>u===.5?brass:wrap)
  }
  d.ring(offset(rim,0,-.034),up,.234,.009,bronze,18,3)
  // Salt leaves line the woven trug. Their outer tips curl over the
  // bound edge, leaving the middle low enough to carry the first layer.
  const bed=d.add(offset(rim,0,-.035),0x173734)
  for(let i=0;i<24;i++){
    const k=d.add(orbit(rim,i*TAU/24,.237,-.016),0x446438)
    d.indices.push(bed,k,i===23?bed+1:k+1)
  }
  for(let i=0;i<6;i++){
    // Bring each leaf up through a gap between two bulbs.
    const a=(i+.5)*TAU/6
    d.sheet(4,6,(u,v)=>{
      const fold=sin(PI*v),t=2*u-1
      const radius=.108+.18*v+.008*cos(i)*v
      const h=-.024+.052*smooth(.16,.724,v)-.051*v**9+.016*fold*(1-Math.abs(t))
      return orbit(rim,a+.172*t*fold**.63+.031*sin(6*v+i),radius,h)
    },(u,v)=>tint(col(jade).lerp(col(i%2?0xa9cb43:0x81b73e),v*v),u===.5?1.27:.698+.25*u),undefined,true)
  }
  for(let i=0;i<8;i++){
    const angle=TAU*i/8
    d.stroke([at(angle,0),at(angle,.5),at(angle,1)],.01,brass,4,3)
  }
  for(let k=0;k<9;k++){
    const a=TAU*k/6,r=k<6?.156:.083
    bulb(d,orbit(rim,k<6?a:2*a+.49,r,(k<6?.046:.168)+seed()*.013),.071+.008*seed(),a,warm)
  }
}


// After a push the beam and the suspended shells settle at different
// rates. Solve the damped spring exactly, including a second push in flight.
function pivot(frequency:number,drag:number,limit:number){
  let angle=0,speed=0
  return {
    reset(){angle=speed=0},
    push:(kick:number)=>{speed=clamp(speed+kick,-limit*frequency,limit*frequency)},
    step(dt:number){
      const c=cos(dt*frequency),s=sin(dt*frequency)/frequency,k=exp(-drag*dt)
      const next=k*(angle*c+(speed+angle*drag)*s)
      speed=k*(speed*c-(drag*speed+(frequency**2+drag**2)*angle)*s)
      angle=clamp(next,-limit,limit)
      if(next!==angle)speed=-speed*.27
      return angle
    }
  }
}

export function weigh(root:T.Group,paint:Draw,wood:Draw):Tool{
  const seed=random(753),feet:Footprint[]=[]
  for(const side of [-1,1]){
    const basket=V(.779*side,top,.145),pot=V(.629*side,top,-.21)
    feet.push({at:basket,rx:.171},{at:pot,rx:.104})
    trug(paint,basket,seed,side===1)
    const p=jar(paint,pot,.153,.405,side>0?teal:rose)
    rosette(paint,seed,p,.228,8,0xbadd51,jade,.12,4)
    bulb(paint,offset(p,0,.086),.104,side,side<0)
  }
  // The fulcrum sits behind the pans. A little enamel needle moves
  // with the beam while a scale on the pillar stays fixed.
  const pin=V(0,1.658,.106)
  const base=V(0,top,-.031)
  // Seat the dial pedestal below the timber. Its shoulder has a separate
  // normal so a buried end cap cannot pull light down the whole side.
  paint.stroke([offset(base,0,-.008),offset(base,0,.114)],[.199,.164,.097],jade,19,4,1,false)
  paint.sheet(19,1,(u,v)=>orbit(base,TAU*u+PI*.5,.097-.045*v,.114+.006*v),jade)
  paint.ring(offset(base,0,.049),up,.174,.017,brass,16,4)
  wood.stroke([offset(base,0,.083),offset(pin,0,.146,-.137)],[.073,.043,.048],bronze,10,6)
  paint.stroke([offset(pin,0,.129,-.14),offset(pin,0,.129,-.075)],.029,bronze,7,1)
  paint.stroke([offset(pin,0,0,-.151),pin],.047,brass,9,1)
  const dial=(a:number,r:number)=>offset(pin,r*sin(a),r*cos(a),-.073)
  paint.sheet(16,2,(u,v)=>dial((u-.5)*1.42,.081+.134*v),flax)
  paint.stroke(Array.from({length:13},(_,k)=>dial((k/12-.5)*1.42,.215)),.009,ochre,6,12)
  for(let i=-4;i<=4;i++)paint.stroke([dial(i*.148,i%2?.17:.149),dial(i*.148,.207)],.005,i?ink:rose,4,1)
  const lever=at(root,pin),beam=new Draw()
  lever.name='Shell balance'
  beam.beam([-.362,0,0],[.362,0,0],.047,.044,ochre)
  beam.beam([-.315,0,.024],[.315,0,.024],.008,.009,brass,face)
  beam.stroke([[0,0,0],[0,.201,0]],[.018,.004],rose,6,1)
  beam.ring([0,0,.013],face,.064,.012,brass,24,5)
  beam.egg([0,0,.014],[.059,.059,.047],teal,16,8)
  beam.egg([0,0,.055],[.028,.028,.022],brass,12,6)
  for(const side of [-1,1]){
    const cuff=V(.272*side,0,0)
    beam.ring(cuff,V(1,0,0),.029,.007,bronze,10,4)
    beam.stroke([[.052*side,.006,0],[.144*side,.018,0],[.216*side,.061,0],[.282*side,.018,0]],
      [.017,.011,.009],brass,5,9)
  }
  const pans=[-1,1].map(s=>{
    const joint=V(s*.329,0,0)
    beam.ring(joint,face,.037,.011,brass,11,4)
    const pan=at(lever,joint),d=new Draw()
    const c=V(0,-.421,0),r=.147
    const bowl=(a:number,u:number)=>orbit(c,a,r*u,.077*u*u+.006*u*sin(9*a))
    d.sheet(36,5,(u,v)=>bowl(u*TAU,v),u=>tint(0xfea346,.891+.227*cos(u*TAU*9)))
    d.ring(offset(c,0,.078),up,r,.011,flax,27,5)
    for(let k=0;k<3;k++){
      const a=TAU*k/3+.46
      d.stroke([V(),bowl(a,1)],.0059,bronze,5,1)
      d.egg(bowl(a,1),[.014,.017,.014],teal,7,4)
    }
    if(s>0)bulb(d,offset(c,0,.092),.091,1)
    else{
      d.stroke([offset(c,0,.002),offset(c,0,.136)],[.017,.074,.066,.045],indigo,13,6)
      d.ring(offset(c,0,.096),up,.061,.008,brass,12,4)
      d.ring(offset(c,0,.162),face,.032,.012,ochre,12,4)
    }
    mount(pan,d,'paint',s>0?'Salt bulb':'Counterweight',false)
    return {pan,pendulum:pivot(s<0?5.23:5.64,1.26,.177)}
  })
  mount(lever,beam,'paint','Balance arm',false)
  const spring=pivot(7.1,1.91,.348)
  return {
    feet:[...feet,{at:base,rx:.199}],target:offset(pin,0,-.143),cue:'chime',
    reset(){spring.reset();for(const {pendulum} of pans)pendulum.reset()},
    use(still){
      spring.push(still?-.827:-2.47)
      for(const {pendulum} of pans)pendulum.push(still?.108:.678)
    },
    tick(t,dt,focus,still){
      const tilt=spring.step(dt)-.026-.034*focus
      lever.rotation.z=tilt
      for(const {pan,pendulum} of pans)pan.rotation.z=-tilt+pendulum.step(dt)+(still?0:.013*sin(t*2.12))
    }
  }
}


function winding(d:Draw,p:T.Vector3,r:number,h:number,dye:Hue,standing=false){
  const seed=11*p.x+17*h
  const pack=(v:number)=>r*(.84+.168*sin(PI*v))
  d.stroke([p,offset(p,0,h)],pack,(u,v)=>
    tint(dye,.647+.233*sin(PI*v)+.158*cos(TAU*9*v)+.087*sin(6*PI*u+seed+v)),14,18,1,false)
  // Turn a pair of shallow wooden cups around an open spindle hole.
  // The painted petals on the outer face pick up the spinning wheel.
  const rings=[
    [.84,0,ink],[1.015,0,bronze],[1.055,.004,ochre],[1.055,.014,bronze],
    [.981,.018,brass],[.889,.018,brass],[.839,.016,ink],[.47,.011,bronze],
    [.39,.015,ochre],[.35,.02,brass],[.251,.02,flax],[.204,.016,bronze],[.204,0,ink]
  ]
  const n=rings.length-1
  // The standing spools rest on the plank. Only the spindle on the
  // drive belt shows both painted faces.
  if(standing){
    d.sheet(18,3,(u,v)=>{
      const [radius,lip]=rings[Math.round(v*3)]
      return orbit(p,TAU*u,radius*r,-lip*.018/.014)
    },(u,v)=>rings[Math.round(v*3)][2],undefined,true)
  }
  for(const s of standing?[1]:[-1,1]){
    const end=offset(p,0,s>0?h:0)
    d.sheet(18,n,(u,v)=>{
      const [radius,lip]=rings[Math.round(v*n)]
      return orbit(end,TAU*u,radius*r,s*lip)
    },(u,v)=>tint(rings[Math.round(v*n)][2],.938+.148*cos(3*u*TAU)),undefined,s<0)
    for(let i=0;i<9;i++){
      const a=i*TAU/9+seed,k=d.count
      for(const [da,size] of [[0,.788],[.167,.665],[0,.498],[-.167,.665]]){
        d.add(orbit(end,a+s*da,size*r,s*(.007+.012*size)),size>.65?flax:ochre)
      }
      d.quad(k,k+1,k+2,k+3)
    }
  }
  d.sheet(18,1,(u,v)=>orbit(p,u*TAU,.204*r,v*h),ink,undefined,true)
  const knot=.47+.103*cos(seed)
  d.ring(offset(p,0,h*knot),up,pack(knot),.006,flax,14,4)
  // The loose end crosses the pack and tucks under its own tie.
  d.stroke(Array.from({length:11},(_,i)=>{
    const t=i/10,v=mix(.94,knot,t)
    return orbit(p,1.68-2.65*t+.54*cos(seed),pack(v),h*v)
  }),.0036,col(dye).lerp(col(flax),.365),4,10)
  return orbit(p,-.81,pack(knot),h*knot)
}

// A shallow boat shuttle, set down halfway through winding a new pirn.
// Its curved channel leaves the spindle and a few wraps of sea silk visible.
function shuttle(d:Draw,p:T.Vector3,silk:Hue,knot:T.Vector3){
  const point=(x:number,y:number,z:number)=>offset(p,x+.124*z,y,z-.124*x)
  const shell=[
    [0,.001,ink],[.04,.001,bronze],[.06,.021,ochre],[.063,.042,ink],
    [.064,.049,jade],[.063,.056,teal],[.062,.061,brass],[.053,.066,flax],
    [.042,.063,ochre],[.036,.058,bronze],[.033,.019,ink],[0,.013,ink]
  ]
  const steps=shell.length-1
  // Keep the tips below the crank, including the brass cap at the
  // bottom of its sweep.
  const lip=(x:number)=>.019*x**6
  for(const side of [-1,1]){
    d.sheet(26,steps,(u,v)=>{
      const x=2*u-1,[width,y]=shell[Math.round(v*steps)]
      return point(.285*x,y+lip(x),side*width*(1-x**4)**.65)
    },(u,v)=>tint(shell[Math.round(v*steps)][2],.85+.13*sin(12*u)),undefined,side<0)
    d.egg(point(.278*side,.052,0),[.014,.027,.017],brass,8,5)
    // The axle drops into two dark end cheeks.
    d.egg(point(.171*side,.039,0),[.023,.032,.035],bronze,9,6)
    for(let i=0;i<6;i++){
      const a=i*PI/3
      d.stroke([point(.155*side,.049,0),point(.155*side,.049+.026*cos(a),.026*sin(a))],
        [.006,.002],brass,4,1)
    }
  }
  d.stroke([point(-.171,.049,0),point(.171,.049,0)],.009,brass,8,1)
  d.stroke([point(-.136,.049,0),point(.136,.049,0)],
    [.014,.024,.029,.03,.023,.016],(u,v)=>tint(silk,.92+.25*cos(TAU*14*v)+.16*sin(TAU*u)),12,28)
  // The free end runs over the lip, then settles on the board.
  d.stroke([point(.104,.068,0),point(.117,.069,.055),point(.142,.019,.075),
    point(.19,.006,.096),point(.246,.005,.11),point(.29,.005,.103),
    point(.336,.006,.062),point(.387,.015,.031),point(.453,.057,.057),
    knot],.004,col(silk).lerp(col(flax),.28),5,30)
}

// Five pale strands survive the drying process. The veins follow the
// same fold as the blade, right out to the curved tips.
function dryingFan(d:Draw,x:number){
  for(let k=-1;k<=1;k++){
    const reach=.532+.066*k*Math.sign(x)
    const leaf=(u:number,v:number)=>{
      const f=sin(PI*v),w=f**.687
      const spread=k*(.031+.151*v)+.027*sin(TAU*v+k)*w
      return V(x+spread+.082*w*u,2.057-reach*v+.032*u*k*w,
        -.297+.097*v+(.113-.042*k*k)*f+.035*w*(1-Math.abs(u)))
    }
    d.sheet(6,11,(u,v)=>leaf(2*u-1,v),(u,v)=>{
      const dry=sin(v*PI*.73)
      const shade=col(k===0?0x19616a:0x12525a).lerp(col(k===0?0xbee967:0x8ecc52),v**1.28)
      return tint(shade,u===.5?1.34:.72+.29*u+.093*cos(22*v+5*u)+.23*dry)
    },undefined,true)
    const vein=(u:number,v:number)=>offset(leaf(u,v),0,0,.002)
    d.sheet(1,10,(u,v)=>vein((u-.5)*(.164-.135*v),.067+.882*v),0xffdf82,undefined,true)
    for(let i=0;i<4;i++){
      const t=.286+.112*i,s=i%2===0?1:-1
      d.sheet(1,3,(u,v)=>vein(s*.802*v,t+.159*v+.024*u*(1-.837*v)),0xf0ce62,undefined,s<0)
    }
  }
  d.stroke([[x,2.063,-.297],[x,1.997,-.291]],.064,rose,10,1)
  d.ring([x,2.103,-.295],face,.051,.012,brass,12,4)
  for(const y of [2.052,2.011])d.ring([x,y,-.294],up,.064,.006,brass,10,4)
}

export function spin(root:T.Group,paint:Draw,wood:Draw):Tool{
  // Cradle fibres on broad bobbins. Salvaged fan leaves dry on the
  // dowel before the loose fibre is drawn through the brass eye.
  const feet:Footprint[]=[]
  const colours=[0xb65058,0x416483,0xffbc39,0x4caf94,0xe57c38,0xffedbd]
  for(let i=0;i<6;i++){
    const s=i<3?-1:1,k=i%3
    const spool=V(s*(.56+k*.182),top+.018,.251-.018*k)
    feet.push({at:spool,rx:.088})
    const knot=winding(paint,spool,.083,.173+.052*k,colours[i],true)
    if(i===3){
      const boat=V(-.018,top,.286)
      shuttle(paint,boat,colours[i],knot)
      feet.push({at:boat,rx:.221,rz:.048})
    }
  }
  wood.beam([-.968,2.113,-.299],[.971,2.113,-.299],.043,.043,bronze)
  for(const x of [-.743,.747])dryingFan(paint,x)
  const axle=V(-.125,1.375,.09),driven=offset(axle,.72,.037)
  for(const p of [axle,driven]){
    const foot=V(p.x,top+.042,-.095)
    feet.push({at:foot,rx:.21,rz:.172})
    wood.stroke([foot,offset(p,0,.071,-.185)],[.071,.036,.051],bronze,8,4)
    paint.stroke([offset(p,0,0,-.192),p],.032,brass,9,1)
    wood.beam([foot.x-.21,top+.038,foot.z],[foot.x+.21,top+.038,foot.z],.344,.096,bronze)
  }
  const wheel=at(root,axle),rim=new Draw(),large=.359,small=.091
  wheel.name='Cradle spinning wheel'
  rim.ring(V(),face,large,.035,bronze,36,7)
  rim.ring([0,0,.023],face,large-.012,.011,brass,36,4)
  rim.ring([0,0,.019],face,large+.021,.009,teal,36,4)
  for(let j=0;j<8;j++){
    const a=j*TAU/8,p=V(large*cos(a),large*sin(a),0)
    rim.stroke([V(),p],[.022,.012,.021],brass,5,2,1,false)
    const q=V(.303*cos(a+.267),.303*sin(a+.267),0)
    oval(rim,V(),q,.054,face,.013,j%2?indigo:jade,j%2?0x68abc1:0x7bc98a,8)
    const leaf=(v:number,h:number)=>V(q.x*v,q.y*v,h)
    rim.stroke([leaf(.11,.011),leaf(.56,.037),leaf(.95,.012)],[.007,.004,.002],flax,4,6)
    for(const side of [1,-1]){
      const tip=leaf(.673,.021).add(V(-q.y*side*.119,q.x*side*.119,0))
      rim.stroke([leaf(.49,.035),tip],[.005,.001],brass,4,2)
    }
    rim.egg(offset(p,0,0,.035),[.018,.018,.013],flax,10,5)
  }
  rim.egg([0,0,.013],[.097,.097,.052],indigo,24,9)
  rim.ring([0,0,.046],face,.074,.009,brass,28,6)
  rim.egg([0,0,.06],[.039,.039,.03],flax,16,7)
  rim.egg([0,0,.086],[.019,.019,.014],teal,12,6)
  rim.stroke([[large,0,0],[large,0,.149]],[.017,.023,.032,.027],rose,8,4)
  rim.egg([large,0,.153],[.028,.028,.017],brass,8,4)
  mount(wheel,rim,'paint','Spinning wheel')

  const bobbin=at(root,driven),thread=new Draw()
  winding(thread,V(0,-.058,0),.084,.198,0xe35743)
  thread.ring([0,-.021,0],up,small,.01,bronze,18,4)
  const reel=mount(bobbin,thread,'paint','Wound fibre',false)
  reel.rotation.x=PI*.5

  const delta=driven.clone().sub(axle)
  const drive=large+.031,takeup=small+.011
  const start=Math.atan2(delta.y,delta.x),span=Math.acos((drive-takeup)/delta.length())
  const tangent=(p:T.Vector3,r:number,a:number)=>offset(p,cos(a)*r,sin(a)*r,-.019)
  for(const a of [start-span,start+span]){
    paint.stroke([tangent(axle,drive,a),tangent(driven,takeup,a)],.008,flax,5,1)
  }
  let speed=0,turn=0
  return {
    feet,target:offset(axle,.133,0,.07),cue:'flutter',
    reset(){speed=turn=0},
    use(still){speed=min(still?1.12:9.18,speed+(still?1.12:7.31))},
    tick(_t,dt,focus,still){
      // Integrate the drag over the frame so a fast wheel turns just as
      // far on the light rendering setting. The crank stops where it lands.
      const friction=still?1.93:1.09
      const next=speed*exp(-friction*dt)
      turn+=(speed-next)/friction
      speed=next<.001?0:next
      wheel.rotation.z=-turn-.122*focus
      bobbin.rotation.z=wheel.rotation.z*drive/takeup
    }
  }
}

// Ribbed husks on a cord. Each gourd is pinched at the neck and closes
// with a loop at the crown, a stem and a cut silk tail at the bottom.
function husk(d:Draw,glow:Draw,p:T.Vector3,r:number,dye:Hue){
  const at=(u:number,v:number)=>{
    const a=u*TAU,w=r*(.22+.756*max(0,sin(PI*v))**.607)*(.934+.064*cos(8*a))
    return orbit(p,a,w,r*2.47*(v-.5))
  }
  glow.sheet(32,12,at,(u,v)=>col(dye).lerp(col(flax),.87*sin(PI*v))
    .multiplyScalar(.86+.157*cos(8*TAU*u)))
  for(let k=0;k<8;k++){
    d.stroke(Array.from({length:9},(_,j)=>at(k/8,j/8)),.044*r,k%2?bronze:ochre,5,9)
  }
  for(const s of [-1,1]){
    const a=offset(p,0,s*r*1.204)
    d.stroke([a,offset(a,0,s*.148*r)],[r*.412,r*.313],jade,11,1)
    d.ring(a,up,.374*r,.062*r,brass,13,4)
  }
  if(r>.18){
    // At the base of the large fruit, the dye wicks upward between
    // the bronze ribs. Its leaf-shaped windows still read when lit.
    for(let k=0;k<8;k++){
      const axis=(k+.5)/8
      const spot=(x:number,y:number)=>{
        const u=axis+.042*x*sin(PI*y)**.72,v=.104+.328*y
        return orbit(at(u,v),u*TAU,.012)
      }
      d.sheet(6,8,(u,v)=>spot(u*2-1,v),(u,v)=>col(jade).lerp(col(teal),v*.7+.3*sin(PI*u)))
      d.stroke(Array.from({length:9},(_,j)=>orbit(spot(0,j/8),axis*TAU,.002)),[.006,.002],brass,4,8)
    }
    return
  }
  const tail=offset(p,0,-r*1.37)
  d.egg(tail,[.149*r,.2*r,.149*r],brass,8,5)
  d.stroke([tail,offset(tail,0,-r*.476)],[r*.065,r*.213],rose,8,2)
}

// At dusk the last two stalls hang a test lantern under the eaves.
// A single shared wash of amber keeps the wares readable by its light.
export function stallLamp(root:T.Group,paint:Draw,wood:Draw,id:number){
  const x=id===0?-.643:.339
  const y=id===0?2.271:2.113
  if(!id)wood.beam([-.989,y,-.298],[.989,y,-.298],.054,.061,bronze)
  const hook=V(x,y,-.298),p=offset(hook,0,-.241)
  const glow=new Draw()
  paint.ring(hook,V(1,0,0),.041,.009,brass,12,4)
  paint.stroke([hook,offset(p,0,.124)],.009,bronze,5,1)
  husk(paint,glow,p,.094,id===0?rose:ochre)
  glow.build(root,'sun',false,false)
}

// The ripe lantern grows its own shade. The six bracts pivot on the
// neck without sliding along the skin. They open to reveal a seed.
function flower(root:T.Group,p:T.Vector3,glow:Draw){
  const bracts=new Draw()
  const leaves=Array.from({length:6},(_,i)=>{
    const a=i*TAU/6+.28
    const hinge=orbit(p,a,.052)
    const blade=(u:number,v:number)=>{
      const w=.058*sin(PI*v)**.68
      // Keep the tip moving along the blade as the cross section closes.
      // Curling the last ring back through its neighbour flips the light
      // when the lantern opens.
      const local=orbit(hinge,a,.094*v+.011*sin(PI*v),.149*v-.044*v*v)
      return local.addScaledVector(V(cos(a),0,-sin(a)),w*(u*2-1))
        .addScaledVector(up,w*.226*(1-Math.abs(u*2-1)))
    }
    const start=bracts.count
    bracts.sheet(4,8,blade,(u,v)=>tint(col(jade).lerp(col(i%2?0xb7cf49:0xf3d555),v),
      u===.5?1.46:.88+.13*sin(PI*u)))
    return {a,start,end:bracts.count,axis:V(cos(a),0,-sin(a)),hinge}
  })
  glow.egg(offset(p,0,.038),[.054,.071,.054],(_,v)=>col(ochre).lerp(col(flax),v),14,8)
  const mesh=mount(root,bracts,'paint','Firefruit petals',false),g=mesh.geometry
  const pos=g.getAttribute('position') as T.BufferAttribute,rest=pos.array.slice()
  const point=V(),rotation=new T.Quaternion()
  pos.setUsage(T.DynamicDrawUsage)
  g.computeBoundingSphere();g.boundingSphere!.radius+=.183
  let previous=-1
  return (amount:number)=>{
    if(Math.abs(previous-amount)<.0004)return
    previous=amount
    for(const {start,end,axis,hinge,a} of leaves){
      rotation.setFromAxisAngle(axis,-.61+amount*(1.31+.116*cos(3*a)))
      for(let i=start;i<end;i++){
        point.fromArray(rest,i*3).sub(hinge).applyQuaternion(rotation).add(hinge)
        pos.setXYZ(i,point.x,point.y,point.z)
      }
    }
    pos.needsUpdate=true
    g.computeVertexNormals()
  }
}

export function light(root:T.Group,paint:Draw,wood:Draw):Tool{
  const seed=random(157),vessel=jar(paint,V(0,top,.119),.232,.218,teal)
  const feet:Footprint[]=[{at:vessel,rx:.158}]
  const fruit=offset(vessel,0,.282)
  const body=new Draw(),lit=new Draw()
  husk(paint,body,fruit,.195,rose)
  const bloom=flower(root,offset(fruit,0,.257),body)
  const bud=material('sun'),lamps=material('sun')
  mount(root,body,bud,'Lantern heart',false,false)
  const canopy=at(root,[0,2.221,-.197])
  canopy.name='Firefruit line'
  wood.beam([-.991,2.221,-.197],[.991,2.221,-.197],.054,.064,bronze)
  const shell=new Draw()
  for(const s of [-1,1]){
    wood.beam([s*.969,2.221,-.34],[s*.969,2.221,-.157],.067,.068,bronze)
    // The bronze cradle carries the weight through a pair of ears.
    const elbow=offset(vessel,s*.204,.064)
    paint.stroke([offset(vessel,.167*s,-.092),elbow,offset(fruit,s*.203)],.018,ochre,7,7)
    paint.egg(offset(fruit,s*.203),[.026,.029,.024],brass,7,4)
    const pos=V(.717*s,top,.172)
    feet.push({at:pos,rx:.116})
    const bowl=jar(paint,pos,.171,s>0?.258:.348,s>0?rose:indigo)
    rosette(paint,seed,bowl,.251,11,0xbdd54f,jade,.17,4)
    for(let j=0;j<3;j++){
      const a=TAU*j/3,stem=orbit(bowl,a,.129,.132+seed()*.113)
      paint.stroke([bowl,stem],.009,jade,5,1)
      bulb(paint,stem,.067,a,s>0)
      // Keep the outer gourds clear of the posts on the full backswing.
      const x=s*(.292+j*.253)
      const r=j===1?.143:j===0?.083:.097
      const c=V(x,-(.221+.147*j+(s<0&&j<2?.126:0)),0)
      shell.stroke([[x,0,0],offset(c,0,1.34*r)],.009,brass,5,1)
      shell.ring([x,0,0],V(1,0,0),.046,.009,brass,8,4)
      husk(shell,lit,c,r,j===1?0xe75724:j===0?0xfbba47:0x57bbe0)
    }
  }
  mount(canopy,shell,'paint','Hanging fruit',false)
  lit.build(canopy,lamps,false,false)
  const spring=pivot(4.46,1.32,.195)
  let level=0,afterglow=0,remaining=0
  return {
    feet,target:fruit,cue:'seed',
    warmth:()=>level,
    reset(){remaining=level=afterglow=0;spring.reset()},
    use(still){
      remaining=5.4
      spring.push(still?.121:.825)
    },
    tick(t,dt,focus,still,night){
      remaining=max(0,remaining-dt)
      level=mix(level,smooth(0,1.72,remaining),1-exp(-dt*10))
      afterglow=mix(afterglow,level,1-exp(-dt*2.65))
      const pulse=still?0:.023*sin(4.716*t)+.013*cos(7.2*t)
      const heat=.409+.271*night+.172*focus+level*(1.18+pulse)
      const shine=.537+.239*night+afterglow*(.91+pulse)
      bud.color.setRGB(heat,heat*(.514+.391*level),heat*(.32+.55*level))
      lamps.color.setRGB(shine,.86*shine,.68*shine)
      bloom((still?0:.047*focus)+.933*afterglow)
      canopy.rotation.x=spring.step(dt)+(still?0:.042*sin(2.23*t))
    }
  }
}
