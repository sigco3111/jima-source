import type {Bone} from 'three'
import {Draw,V,tint,col} from './shape.ts'
import {TAU,clamp,mix} from './math.ts'
import type {BearRig} from './latchback-rig.ts'
import {drawJadeLeaf} from './village-story-boat.ts'

const {sin,cos,PI}=Math
const gold=0xffcb68

function mapRoll(d:Draw){
  // Roll lifted diagonally behind the produce. Twist the outer edge
  // away from the map and expose a darker spiral of parchment inside.
  const p=(u:number,t:number,r=.137)=>{
    const a=TAU*u,f=r*mix(.57,1,clamp(t*2.5)),x=f*sin(a),y=.933*t-.472
    return V(.138+.928*x+.373*y,-.014+.928*y-.373*x,.089+f*cos(a))
  }
  const paper=(u:number,t:number)=>p(u-.5,t+.004*sin(TAU*(u*4+t)),.134+.008*u)
  d.sheet(20,9,paper,(u,t)=>tint(0xf7ca82,.83+.085*sin(33*u+19*t)+.07*cos(61*u-16*t)))
  for(const t of [.049,.083,.88,.907]){
    d.stroke(Array.from({length:18},(_,i)=>paper(i/17,t)),.0036,0x906036,3,15)
  }
  d.sheet(40,1,(u,v)=>p(u*2,.997,v*(.137-.056*u)+.004),0x996834)
  d.stroke(Array.from({length:36},(_,i)=>p(i/18,1,.142-.055*i/36)),.0048,0xffdd99,4,29)
  const coast=[[0,.583],[.059,.59],[.083,.626],[.146,.653],[.13,.726],[.093,.724],[.081,.804],[.023,.762],[0,.756],[-.032,.795],[-.057,.767],[-.12,.801],[-.145,.742],[-.102,.702],[-.081,.61],[-.042,.638],[0,.583]]
  const chart=coast.map(([u,t])=>p(u,t,.141))
  d.stroke(chart,.0024,0x985031,3,26)
  const map=(u:number,v:number)=>p(u,v,.143)
  d.stroke(coast.slice(4,14).map(([u,t])=>map(u,t-.011)),.004,0xaf9a55,3,11)
  for(let j=0;j<4;j++){
    const a=j*.045-.083,b=.682+.024*sin(j*2)
    d.stroke([map(a-.021,b),map(a,b+.04),map(a+.024,b)],.0034,0x958648,4,3)
    d.stroke([map(a,b+.04),map(a+.009,b+.008)],.003,0xbaa24f,3,1)
  }
  d.stroke([map(.02,.719),map(.028,.681),map(-.012,.649),map(.012,.574)],.0029,0x649997,4,9)
  for(let i=0;i<8;i++){
    const t=.523+.016*i,a=.041+.058*sin(i*.39)
    d.stroke([map(a,t),map(a+.004,t+.006)],.0032,0x985031,3,1)
  }
  for(const s of [-1,1])d.stroke([map(.069+s*.016,.643),map(.069-s*.016,.669)],.003,0xa34220,4,2)
  for(const t of [.435,.472]){
    d.stroke(Array.from({length:21},(_,i)=>p(i/20,t+.008*sin(i*3.1),.149)),.019,0x9a5525,5,16)
  }
  d.egg(p(0,.454,.159),[.042,.037,.026],0xb3682b,8,5)
  for(const s of [-1,1])d.stroke([p(0,.46,.162),p(s*.044,.418,.153),p(s*.079,.299,.171)],.012,0xaa5a28,5,6)
}

function apple(d:Draw){
  const x=.244,z=.349
  d.egg([x,-.321,z],[.177,.169,.168],(u,v)=>col(0x891413).lerp(col(0xff7331),
    clamp(.19+.53*v*v+.116*sin(20*TAU*u+4*v)+.126*sin(11*TAU*u-3*v))),32,12,undefined,(p,u,v)=>{
    const f=1+.144*sin((v-.5)*PI)+.027*cos(5*TAU*u)
    p.x*=f;p.z*=f
    p.y+=-.035*v**13+.01*cos(TAU*5*u)*sin(PI*v)*v+.008*(1-v)**9
  })
  d.stroke([[x,-.191,z],[x+.018,-.135,z],[x+.016,-.085,z]],.009,0x794011,6,4)
  const leaf=(u:number,w:number)=>{
    const k=2*w-1,h=sin(PI*u)
    return V(x+.014+.17*u,-.133+.036*u+h*(.029+.039*k),z+.059*u+.015*h*(1-k*k))
  }
  d.sheet(8,4,leaf,(u,v)=>tint(0x94a233,.7+.49*v))
  d.stroke([leaf(0,.5),leaf(.47,.5),leaf(1,.5)],.0047,0xdbba52,4,6)
  for(const f of [.26,.46,.622])for(const s of [.14,.86]){
    d.stroke([leaf(f,.5),leaf(f+.163,s).add(V(0,0,.002))],.0019,0xc4b64e,3,1)
  }
  d.egg([x-.064,-.201,z+.106],[.017,.011,.011],0xffca7c,7,4)
}

function purse(d:Draw){
  // Gather the linen with radial pleats at the cord and flare the hem.
  const section=[[-.482,.115],[-.452,.189],[-.398,.221],[-.308,.225],[-.196,.204],
    [-.083,.163],[.009,.094],[.042,.071],[.078,.083],[.15,.138],[.181,.139]]
  const pos=(a:number,y:number,r:number)=>V(-.208+r*sin(a)-.042*(y+.342),y,.348+.739*r*cos(a))
  const radius=(a:number,v:number,r:number)=>r+(.003+.016*v)*cos(8*a+v*1.36)
  d.sheet(26,section.length-1,(u,v)=>{
    const a=u*TAU,[y,r]=section[Math.round(v*(section.length-1))]
    return pos(a,y+.017*sin(7*a)*v**5,radius(a,v,r))
  },(u,v)=>tint(0x88833e,.84+.18*cos(8*TAU*u+v)+.15*v))
  d.egg([-.23,.167,.348],[.125,.015,.096],0x554126,12,4)
  for(const i of [-1,1]){
    d.stroke(Array.from({length:25},(_,j)=>pos(j*TAU/24,.038+i*.008*sin(j*PI/3),.092+i*.009*cos(j*PI/3))),.011,i>0?0xdc9940:0xb47121,4,18)
  }
  const tie=[pos(0,.044,.101),pos(-.394,-.045,.16),pos(-.52,-.21,.236),pos(-.48,-.263,.246)]
  d.egg(tie[0],[.034,.031,.028],gold,8,4)
  d.stroke(tie,.012,0xd99637,5,8)
  d.egg(tie[3],[.033,.048,.028],0xe8a536,8,6)
  // Six embroidered seeds on a curling shoot tally the current load.
  const stitch=(t:number,spread=0)=>{
    const y=-.385+.245*t
    const a=.05+.451*t+.094*sin(t*TAU)+spread
    const j=section.findIndex(([h])=>h>y)
    const [h,r]=section[j-1],[H,R]=section[j],u=(y-h)/(H-h)
    return pos(a,y,radius(a,(j-1+u)/(section.length-1),mix(r,R,u)+.004))
  }
  d.stroke(Array.from({length:12},(_,i)=>stitch(i/11)),.005,gold,5,11)
  return Array.from({length:6},(_,i)=>{
    const t=.144+.147*i,s=i%2?1:-1
    d.stroke([stitch(t-.082),stitch(t-.022,.068*s),stitch(t,.147*s)],.004,gold,4,2)
    return stitch(t,.158*s)
  })
}

// Hang the very same dial that fits the terrace boat. The hook remains
// when the traveller lifts it out, so the empty space reads as intentional.
function keepsake(rig:BearRig,base:Bone){
  const x=-.054,y=.146,z=.537
  const hook=new Draw()
  const hanger=rig.joint(base,'Keepsake hook',[x,.63,z-.04])
  // Local to the pin so the polished tip goes through the ring and
  // swings freely below the top of the cupboard when unloaded.
  hook.egg([0,0,0],[.043,.022,.041],0xd99838,10,4)
  hook.ring([0,-.01,0],[0,1,0],.034,.005,gold,12,5)
  hook.stroke([[0,.02,0],[0,-.049,0],[0,-.087,.008],[0,-.094,.04],
    [0,-.092,.074],[0,-.073,.09]],.011,(u,v)=>tint(0xe88f32,1+.52*sin(TAU*u)+.25*v),8,14)
  hook.egg([0,-.073,.089],[.016,.017,.015],gold,8,5)
  rig.bind(hanger,hook,'gold')
  const leaf=rig.joint(base,'Cabinet jade leaf',[x,y,z])
  const dial=new Draw(),wire=new Draw(),brass=new Draw()
  drawJadeLeaf(dial,wire)
  brass.ring([0,0,-.019],[0,0,1],.354,.014,0xedac45,44,6)
  brass.ring([0,0,-.003],[0,0,1],.342,.006,gold,44,4)
  brass.ring([0,0,.008],[0,0,1],.336,.0028,0xfed38b,44,4)
  brass.ring([.387,0,0],[0,0,1],.032,.008,0xd89538,14,5)
  for(const side of [-1,1]){
    brass.egg([.353,side*.018,0],[.016,.011,.013],0xdb8b31,8,4)
    brass.egg([.35,side*.018,.011],[.005,.005,.004],gold,6,3)
  }
  for(let k=0;k<9;k++){
    const a=TAU*(k+.5)/9
    brass.egg([.348*cos(a),.348*sin(a),.004],[.012,.012,.009],gold,7,4)
    // The cabinet has no backlight. Set shell flecks between the tips
    // so the brass rim and dark enamel still separate in the shade.
    const b=a+.46
    brass.sheet(4,2,(u,v)=>{
      const h=.015*(1-Math.abs(2*v-1))*(2*u-1),r=.25+v*.058
      return V(r*cos(b)-h*sin(b),r*sin(b)+h*cos(b),.009+.005*sin(PI*u))
    },u=>u<.5?0x2c8c89:0x9fe9bc,undefined,true)
  }
  leaf.rotation.z=PI*.5
  rig.bind(leaf,dial,'jade');rig.bind(leaf,wire,'jade');rig.bind(leaf,brass,'inlay')
  return {leaf,hanger}
}

export function treasures(rig:BearRig,base:Bone,showLeaf?:()=>boolean){
  const d=new Draw()
  mapRoll(d);apple(d)
  const seeds=purse(d)
  const dial=showLeaf&&keepsake(rig,base)
  rig.bind(base,d)
  const bundles=seeds.map((p,i)=>{
    const b=rig.joint(base,'Bundle '+i,p),seed=new Draw()
    seed.egg([0,0,0],[.026,.013,.011],gold,6,4)
    b.rotation.z=i%2?.796:-.77
    rig.bind(b,seed,'gold')
    return b
  })
  return (units:number,sway:number)=>{
    for(let i=0;i<bundles.length;i++)bundles[i].scale.setScalar(.001+.999*clamp(units-i))
    if(dial){
      const mounted=showLeaf?.()
      dial.leaf.scale.setScalar(mounted?1:.0001)
      dial.hanger.rotation.z=mounted?0:sway
    }
  }
}
