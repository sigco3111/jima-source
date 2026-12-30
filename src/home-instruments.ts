import {Draw,V,at,col,lance,tint,vec,type Hue,type Point} from './shape.ts'
import {mix,smooth,TAU} from './math.ts'
import type {Fittings} from './home-props.ts'

const {sin,cos,PI}=Math
const up=V(0,1,0),front=V(0,0,1)
const brass=0xcf7833,honey=0xffbf59,cream=0xffedb0,bronze=0x77382b

// A cast of Momo's fluted shell. The small flat dial is for close work.
// Its big repeater can be seen from the far side of the map table.
export function soundings(f:Fittings){
  const d=f.paint,[deep,lagoon,foam,edge,coral]=f.palette
  const base=.085,back=-.464,span=1.11,flutes=11
  f.wood.beam([-.47,.038,back],[.47,.038,back],.101,.076,bronze,up,.32)
  d.beam([-.431,.082,back],[.431,.082,back],.084,.018,honey)
  for(const s of [-1,1]){
    d.stroke([[.37*s,.079,back],[.43*s,.208,back],[.526*s,.298,back]],
      [.043,.027,.048],deep,10,7)
    d.egg([.375*s,.096,back+.021],[.033,.032,.025],honey,10,6)
  }
  function valve(u:number,v:number){
    const a=(u*2-1)*span,r=.09+v*(.788-.175*a*a-.044*cos(u*TAU*flutes))
    return V(sin(a)*r,base+cos(a)*r,back+v*(.05-.031*cos(u*TAU*flutes)))
  }
  const row=(v:number)=>Array.from({length:111},(_,i)=>valve(i/110,v))
  const pearl=col(0xfff2c3),sunset=col(0xff8659),surf=col(foam)
  d.sheet(110,13,valve,(u,v)=>pearl.clone()
    .lerp(sunset,.143+.63*smooth(.686,1,v)).lerp(surf,1-smooth(.33,.746,v))
    .multiplyScalar(.94-.216*cos(u*TAU*flutes)+.053*sin(v*62)))
  d.stroke(row(1),.016,brass,6,110)
  d.stroke(row(.927),.008,cream,5,110)
  for(let i=0;i<=flutes;i++){
    const u=i/flutes
    d.stroke([valve(u,0),valve(u,1)],[.017,.01,.008],honey,6,1)
    if(i===flutes)continue
    const p=valve((i+.5)/flutes,.866)
    d.egg(p,[.019,.024,.014],lagoon,8,5)
    d.egg(p.add(V(-.004,.007,.01)),[.008,.008,.006],cream,7,4)
  }
  const bearing=(angle:number,r:number,z=-.359)=>V(r*sin(angle),base+r*cos(angle),z)
  const rail=(r:number)=>Array.from({length:35},(_,i)=>bearing((i/17-1)*span,r))
  d.sheet(44,2,(u,v)=>bearing(span*(2*u-1),.36+.113*v,-.365),deep)
  for(const r of [.36,.473])d.stroke(rail(r),.012,honey,7,35)
  for(let i=-10;i<=10;i++){
    const angle=i*.108
    d.stroke([bearing(angle,i%2?.422:.394),bearing(angle,.457)],
      i%2?.004:.008,i%2?foam:edge,5,1)
  }
  for(const s of [-1,1]){
    const p=bearing(.872*s,.537,-.362)
    d.egg(p,[.042,.042,.027],s<0?lagoon:coral,12,7)
    d.ring(p,front,.043,.008,edge,14,6)
  }
  d.stroke([[0,base,back],[0,base,-.297]],[.082,.071,.076,.063],deep,20,6)
  d.egg([0,base,-.29],[.052,.052,.023],edge,16,8)
  const hand=new Draw()
  hand.stroke([[0,0,0],[0,.42,0],[0,.534,0]],[.029,.014,.019],brass,8,5)
  lance(hand,[0,.306,0],[0,.551,0],.044,[0,0,.013],front,coral,honey)
  hand.ring([0,.537,0],front,.056,.009,honey,18,6)
  const pointer=hand.build(at(f.group,[0,base,-.33]))
  pointer.name='Soundings · shell hand'
  return (t:number)=>{pointer.rotation.z=mix(.872,-.872,t)}
}

// Isao's register has two watches per spread. The keeper swings a shutter
// through half a turn, from the amber lantern to its blue night lens.
export function watchLight(f:Fittings){
  const d=f.paint,[navy,indigo,glass,band,rust]=f.palette
  const x=.899,z=-.075,k=.754,start=d.pos.length
  const p=(h:number)=>V(x,h,z)
  f.contact(x,0,z,.298,.291,.72)
  d.stroke([p(0),p(.323)],[.27,.288,.215,.207,.154,.148,.168,.145,.178,.209],navy,32,13)
  for(const [y,r] of [[.034,.274],[.117,.196],[.194,.151],[.317,.21]]){
    d.ring(p(y),up,r,.014,y<.19?brass:band,28,6)
  }
  for(let i=0;i<14;i++){
    const a=i*TAU/14
    d.stroke([[x+.151*sin(a),.184,z+.151*cos(a)],[x+.164*sin(a),.276,z+.164*cos(a)]],
      [.011,.018,.008],i%2?bronze:honey,6,2)
  }
  d.stroke([p(.317),p(.382)],[.24,.263,.252],bronze,30,3)
  d.ring(p(.364),up,.261,.012,band,32,6)
  d.stroke([p(.372),p(.863)],.174,0x1d3048,30,2)
  for(const s of [-1,1]){
    // Clear the swept radius of the convex glass as it turns.
    const post=(y:number)=>V(x+s*.291,y,z)
    d.stroke([post(.344),post(.459),post(.732),post(.884)],[.032,.018,.015,.021,.037],brass,10,9)
    for(const y of [.389,.813])d.egg(post(y),[.03,.044,.031],honey,10,6)
    d.stroke([post(.366),[x+s*.19,.352,z]],.027,bronze,8,1)
  }
  // Concentric, individually bevelled bands catch the window light.
  const lens=new Draw()
  for(const s of [-1,1]){
    const light=col(s===1?0xffec9a:0xb8ffef),edge=col(s===1?0xf37735:0x327a9e)
    const centre=V(0,0,.155*s)
    lens.stroke([[0,0,.068*s],[0,0,.157*s]],[.178,.205,.2],navy,28,3)
    lens.ring(centre,front,.192,.016,brass,32,7)
    lens.ring([0,0,.173*s],front,.177,.009,cream,32,5)
    for(let j=0;j<5;j++){
      const r=.034*j
      lens.sheet(32,4,(u,v)=>{
        const a=TAU*u,t=r+.034*v
        return [sin(a)*t,cos(a)*t,s*(.213-.223*t+.011*sin(PI*v))]
      },(u,v)=>light.clone().lerp(edge,.071+.171*j+.176*cos(TAU*v))
        .multiplyScalar(1.37+.286*cos(TAU*(u-.42))+.247*sin(v*PI)))
    }
    lens.egg([-.052,.074,.208*s],[.021,.031,.008],0xffffd7,10,5)
  }
  const focus=lens.build(at(f.group,[x,.605*k,z]))
  focus.scale.setScalar(k)
  focus.name='Watch light · tide lenses'
  d.stroke([p(.841),p(1.106)],[.291,.283,.199,.108,.067,.049,.024],
    (u,v)=>tint(v<.125?navy:rust,.9+.138*sin(u*TAU*10)),40,10)
  d.ring(p(.853),up,.292,.014,band,34,6)
  d.ring(p(1.041),up,.07,.009,brass,16,5)
  d.egg(p(1.099),[.046,.049,.046],band,12,6)
  d.ring(p(1.178),front,.063,.011,brass,20,6)
  for(let i=0;i<8;i++){
    const a=i*TAU/8
    d.stroke([[x+.276*sin(a),.884,z+.276*cos(a)],[x+.129*sin(a),.978,z+.129*cos(a)],
      [x+.056*sin(a),1.057,z+.056*cos(a)]],[.012,.007,.005],honey,5,5)
  }
  // Bake desk scale into the single stationary paint batch.
  for(let i=start;i<d.pos.length;i+=3){
    d.pos[i]=mix(x,d.pos[i],k)
    d.pos[i+1]*=k
    d.pos[i+2]=mix(z,d.pos[i+2],k)
  }
  // A ruled nib left to dry in the groove of its pen rest.
  d.beam([.681,.019,.34],[1.116,.019,.34],.089,.038,indigo)
  d.stroke([[.633,.043,.345],[1.139,.049,.335]],[.003,.023,.018,.023],bronze,9,6)
  d.stroke([[.626,.043,.345],[.711,.044,.343]],[.002,.013,.016],glass,8,3)
  return (t:number)=>{focus.rotation.y=mix(-.185,PI+.14,t)}
}

// One mature cutting shelters eight new ones. Condensation runs down the
// undersides of the bracts into a seed cup just above the middle row.
export function dewBower(f:Fittings){
  const d=f.paint,[dark,green,pale,band]=f.palette
  const vein=0xdfbd5b,leaf=0x57a675
  const bell=V(.018,.81,-.032)
  const stem:Point[]=[[1,.205,-.19],[.943,.453,-.204],[.997,.728,-.271],
    [.836,.91,-.264],[.47,.946,-.16],[.145,.899,-.107],bell]
  d.stroke(stem,[.053,.032,.038,.035,.023,.023,.017],(u,v)=>tint(green,.924+.303*v+.19*sin(TAU*u)),11,20)
  // Replaceable bamboo splint, with a double lashing just under the fork.
  f.wood.stroke([[1.061,.182,-.19],[1.055,.753,-.241]],[.03,.022],0xbe7538,8,2)
  for(const h of [.586,.611]){
    d.stroke([[.958,h,-.257],[1.078,h,-.233],[1.055,h,-.186],[.938,h,-.193],[.932,h,-.235],[.958,h,-.257]],
      .011,band,6,12)
  }
  const blade=(p:Point,q:Point,r:number,camber:number,roll:number,shade:Hue)=>{
    const a=vec(p),b=vec(q)
    const side=b.clone().sub(a).cross(front).normalize()
    const surface=(u:number,v:number)=>{
      const l=2*u-1,w=Math.pow(Math.max(0,sin(PI*v)),.68)
      const pt=a.clone().lerp(b,v).addScaledVector(side,l*r*w)
      pt.y+=camber*sin(PI*v)
      pt.z+=r*w*(.66-.64*Math.abs(l)+roll*l)
      return pt
    }
    const base=col(dark),tip=col(shade)
    d.sheet(6,11,surface,(u,v)=>base.clone().lerp(tip,smooth(-.14,.78,v))
      .multiplyScalar((u<.5?.96:1.11)+.066*sin(v*34+Math.abs(u-.5)*6)))
    d.stroke(Array.from({length:10},(_,i)=>surface(.5,i/9)),[.008,.004,.001],vein,5,10)
    for(let j=1;j<=3;j++)for(const s of [-1,1]){
      const v=j*.186
      d.stroke([surface(.5,v),surface(.5+.203*s,v+.084),surface(.5+.431*s,v+.158)],
        [.003,.002,.001],pale,4,4)
    }
  }
  blade([.995,.38,-.195],[.741,.625,.061],.112,.071,.61,leaf)
  blade([.992,.69,-.25],[1.235,.856,-.145],.091,.05,.26,pale)
  blade([.901,.872,-.265],[.751,.447,-.077],.128,.014,.45,0x95bd4f)
  blade([.815,.912,-.256],[.293,.742,-.029],.142,.097,-.11,leaf)
  blade([.708,.942,-.217],[.175,.87,-.295],.112,.091,.26,pale)
  blade([.447,.946,-.149],[-.307,.762,-.149],.106,.086,-.52,0xa2ca58)
  // Bell and petals stay attached to the bending stem. The bead moves
  // independently so the tray remains readable through the whole pour.
  d.stroke([bell,[0,.699,-.01]],[.047,.076,.061,.094],0xf39a35,16,7)
  for(let j=0;j<7;j++){
    const a=j*TAU/7,l=sin(a),m=cos(a)
    lance(d,bell,[.148*l,.684-.042*(j%2),.126*m],.061,
      [.022*l,-.037,.026*m],[l,.12,m],0xcc4123,0xffdb77)
  }
  d.ring([0,.693,-.01],up,.062,.009,cream,14,6)
  const bead=new Draw()
  bead.stroke([[0,-.073,0],[0,.101,0]],t=>.067*Math.pow(Math.max(.0001,sin(PI*Math.pow(t,.683))),.689),
    (u,v)=>tint(v<.34?0x83ffe4:0x389db9,.74+.24*cos(TAU*u)+.13*sin(TAU*v)),14,12)
  bead.egg([-.023,.002,.053],[.012,.022,.009],cream,9,5)
  bead.egg([.029,-.039,.043],[.009,.007,.008],0xd1ffee,8,5)
  const drop=bead.build(f.group,'paint',false,false)
  drop.name='Dew · first drop'
  let prev=0,falling=false
  return (t:number)=>{
    // On reset a fresh drop forms at the flower. Never play water uphill.
    if(t!==prev)falling=t>prev
    const release=falling?smooth(.03,.48,t):0
    const scale=falling?1-smooth(.35,.5,t):1-smooth(.015,.65,t)
    drop.visible=scale>.001
    drop.scale.setScalar(Math.max(.001,scale))
    drop.position.set(0,.693-.096*scale-.511*release*release,-.01)
    prev=t
  }
}
