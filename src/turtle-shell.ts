import * as T from 'three'
import {Draw, material, tint, V} from './shape.ts'
import {clamp, mix, random, smooth, TAU} from './math.ts'
import {compassFoot,deckCompass} from './turtle-compass.ts'

const panels = 20
const pitch = TAU / panels
// Shared growth surface. End plates narrow rapidly above the neck and tail.
// The plastron is fuller lengthwise to meet the roots of all four flippers.
function hull(a:number, t:number, relief=0){
  const c=Math.cos(a), s=Math.sin(a), u=1-t
  const rise=.466*c**14 + .024*Math.sin(4*a)**2 - .021
  const x=1.294*(1-.145*c*c-.34*c**8)*Math.sqrt(1-u**2.65)
  // The sheer flares at the ends so the rolled tips project over the tail.
  const z=(2.846-.42*(1-t*t)*c**6)*Math.sqrt(1-u**3.75)
  return V((x+relief)*s,-.65+1.63*t+rise*t*t-relief*u,(z+relief)*c)
}
function angle(index:number){
  const a=index*pitch
  return a+.11*Math.sin(2*a)
}

// The scroll turns away from the passenger. Give its inside face a carved
// scallop with raised flutes, a shadowed cut edge and a single fixing pin.
function scallop(paint:Draw,end:number){
  const levels=[0,.16,.49,.78,.91,.96,1,1]
  const face=(u:number,v:number,back=false)=>{
    const a=(2*u-1)*1.06,flute=Math.sin(7*Math.PI*u)**2
    const reach=.231+.008*flute
    const r=.033+v*(reach-.033)
    const x=.67*r*Math.sin(a),y=1.294+r*Math.cos(a)
    const z=back?2.69+.23*Math.abs(x):2.646+3.28*x*x-.018*Math.sin(v*Math.PI)-.012*flute*v
    return V(x,y,end*z)
  }
  const bands=[0x6e3425,0xb9602f,0xde8739,0xeba249,0xffca6c,0xffdf8e,0x9d542d,0x723823]
  paint.sheet(42,7,(u,v)=>face(u,levels[Math.round(v*7)],v===1),
    (u,v)=>tint(bands[Math.round(v*7)],.66+.42*Math.sin(7*Math.PI*u)**2+.08*Math.sin(TAU*u)),undefined,end>0)
  for(const u of [0,1]){
    paint.sheet(6,1,(v,b)=>face(u,levels[Math.round(v*6)],b===1),0x8b4329)
  }
  paint.sheet(42,1,(u,v)=>face(u,v,true),0xa4522e)
  paint.sheet(42,1,(u,b)=>face(u,0,b===1),0x743525)
  paint.egg([0,1.318,end*2.685],[.037,.029,.061],0x79402b,8,4)
  paint.egg([0,1.32,end*2.626],[.022,.021,.011],0xf8bb58,8,5)
}

function railCuff(paint:Draw,angle:number){
  const centre=hull(angle,1,-.03)
  const along=hull(angle+.01,1,-.03).sub(hull(angle-.01,1,-.03)).normalize()
  const across=V(0,1,0).cross(along).normalize(),up=along.clone().cross(across)
  const radii=[.079,.097,.101,.101,.097,.097,.101,.101,.097,.079]
  const bronze=[0x6b3926,0xb26032,0xffdf8a,0xf4b455,0x803f2a,0x995331,0xffcc71,0xffda7a,0xb26032,0x6b3926]
  paint.sheet(16,9,(u,v)=>{
    const r=radii[Math.round(v*9)],a=TAU*u
    return centre.clone().addScaledVector(along,(v-.5)*.117)
      .addScaledVector(up,Math.cos(a)*r).addScaledVector(across,Math.sin(a)*r)
  },(u,v)=>tint(bronze[Math.round(v*9)],.89+.23*Math.cos(TAU*u)))
  for(const a of [-.95,.12,1.19]){
    const pin=centre.clone().addScaledVector(up,.098*Math.cos(a)).addScaledVector(across,.098*Math.sin(a))
    paint.egg(pin,[.011,.011,.011],0xffd37b,6,3)
  }
}

function carapace(wood:Draw, paint:Draw){
  const rand=random(511)
  const colors=[0xb36634,0x594036,0x876047,0xa47a56]
  // Staggered hexagons meet along the same sampled edges. Three bevel bands
  // give each scute a recessed seam, a sunlit lip and a darker cut end.
  const edge=[[.5,.5],[0,1],[-.5,.5],[-.5,-.5],[0,-1],[.5,-.5]]
  for(let row=0;row<4;row++)for(let j=0;j<panels;j++){
    const i=j+.5*(row%2), h=.873-.267*row
    const base=tint(colors[row],.82+.36*rand())
    const rings=[0,.53,.87,.926,.964,1]
    const tones=[tint(base,.82),base,tint(base,1.1),tint(base,.68),tint(0xd49857,row===0?.96:.58),tint(0x492b22,.85)]
    const bump=[.041,.04,.03,.019,.018,0]
    const n=3*edge.length
    const u=(rand()-.5)*.03,v=(rand()-.5)*.01
    const width=(rand()<.5?-1:1)*(.265+rand()*.084), depth=.108+rand()*.024
    const center=wood.add(hull(angle(i),h,bump[0]),tones[0],u,v)
    for(let r=1;r<rings.length;r++){
      const start=wood.count
      for(let k=0;k<n;k++){
        const a=Math.floor(k/3), b=(a+1)%edge.length, f=(k%3)/3
        const dx=mix(edge[a][0],edge[b][0],f)*rings[r]
        const dy=mix(edge[a][1],edge[b][1],f)*rings[r]
        const level=clamp(h+.178*dy)
        const p=hull(angle(i+dx),level,bump[r]*clamp(level*16))
        wood.add(p,tones[r],u+width*dx-.02*dy,v+depth*dy+width*.19*dx)
      }
      for(let k=0;k<n;k++){
        const a=start+k,b=start+(k+1)%n
        if(r===1)wood.indices.push(center,a,b)
        else wood.quad(a-n,a,b,b-n)
      }
    }
  }
  // The same plates continue inside above the floor, with darkened laps.
  for(let j=0;j<panels;j++){
    const c=tint(0x8d5132,.86+.2*rand())
    wood.sheet(8,6,(u,v)=>hull(angle(j+u-.5),.53+.47*v,-.092-.006*Math.sin(u*Math.PI)),
      (u,v)=>tint(c,(.5+.5*v)*(u===0||u===1?.52:1)),(u,v)=>[v+.3,u*.48+j*.08],true)
  }
  paint.sheet(120,2,(u,v)=>hull(u*TAU,1,mix(-.092,.02,v)),0x603620)
  // Gilded, rolled gunwale with a thin shadow rebate under its lip.
  const points=Array.from({length:121},(_,i)=>hull(TAU*i/120,1,-.03))
  paint.stroke(points.map(p=>p.clone().add(V(0,-.045,0))),.077,0x663722,10,120,1,false)
  paint.stroke(points,.087,(u,v)=>tint(0xe8a451,.84+.55*Math.cos(u*TAU)**2+.1*Math.sin(76*v)),12,120,1,false)
  paint.stroke(points.map(p=>p.clone().add(V(0,.078,0))),.016,0xffdc88,6,120,1,false)
  for(const s of [-1,1]){
    const curl=Array.from({length:26},(_,i)=>{
      const t=i/25, a=t*1.45*Math.PI, r=.134-.069*t
      return V(0,1.393+r*Math.sin(a),s*(2.81+r*Math.cos(a)))
    })
    paint.stroke(curl,[.054,.076,.06,.043],0xebaa56,9,26)
    for(const x of [-.058,.058]){
      paint.stroke(curl.map(p=>p.clone().add(V(x,.012,0))),.012,0xffdd8e,5,26)
    }
    scallop(paint,s)
    railCuff(paint,s*.591)
    railCuff(paint,Math.PI+s*.591)
  }
  for(let i=0;i<85;i++){
    const a=TAU*rand(),b=a+.004+.025*rand(),tilt=.13+1.11*rand()
    const nick=(f:number)=>hull(f,1,.089*Math.sin(tilt)-.03).add(V(0,.089*Math.cos(tilt),0))
    paint.stroke([nick(a),nick(b)],[.003,.009,.002],i%3===1?0xb4692d:0xffe3a4,4,2)
  }
}

function deck(wood:Draw, paint:Draw){
  // Trim the ends of each board against the curved inner walls.
  const edge=(x:number)=>{
    let a=0,b=Math.PI/2
    for(let i=0;i<12;i++){
      const m=(a+b)/2
      if(hull(m,.625,-.082).x<Math.abs(x))a=m
      else b=m
    }
    return hull(a,.625,-.082).z
  }
  const rand=random(813)
  for(let i=0;i<10;i++){
    const x0=(i-5)*.231
    const color=tint(0xbe8048,.84+.27*rand())
    const ends=Array.from({length:9},(_,j)=>edge(x0+.231*j/8))
    wood.sheet(8,12,(u,v)=>V(x0+u*.231,.36-(u===0||u===1?.009:0),ends[Math.round(u*8)]*(1-2*v)),
      (u,v)=>tint(color,(u===0||u===1?.36:1)*(.60+.40*Math.sin(v*Math.PI))),
      (u,v)=>[(v-.5)*5.4+i*.37,(u-.5)*.231+i*.29])
  }
  for(const z of [-.965,.965]){
    for(const s of [-1,1]){
      paint.beam([s*1.04,.424,z],[s*.903,.74,z],.21,.088,0x774328)
      paint.beam([s*.84,.699,z],[s*1.073,.699,z],.36,.056,0x7e4827)
    }
    // Worn seat with eased edges and paired bronze plugs.
    const first=wood.count
    wood.beam([-1.095,.771,z],[1.095,.771,z],.46,.098,
      (_,v)=>tint(0xe6a765,.75+.26*Math.sin(Math.PI*v)),[0,1,0],.38)
    for(let i=first;i<wood.count;i++){
      wood.uv[2*i]=wood.pos[3*i]+.33*z
      wood.uv[2*i+1]=wood.pos[3*i+2]-z
    }
    for(const x of [-.98,.98])for(const d of [-.146,.146]){
      paint.egg([x,.818,z+d],[.022,.005,.022],0x764729,8,4)
      paint.egg([x,.821,z+d],[.014,.006,.014],0xeeb567,7,4)
    }
  }
  // A small raised foredeck bridges the moving neck, like a boat's breasthook.
  const nose=(u:number,v:number)=>{
    const angle=(2*u-1)*.862
    const end=hull(angle,.87,-.071)
    return V(end.x,.772+.145*v*v,mix(1.73,end.z,v))
  }
  wood.sheet(32,10,nose,(u,v,p)=>{
    const shade=mix(.46,1,smooth(.1,.265,Math.hypot(p.x-compassFoot.x,p.z-compassFoot.z)))
    return tint(0xb57642,(1-.47*v)*(u*8%1===0?.63:1)*shade)
  },
    (u,v)=>[v+.5,u*1.64],true)
  wood.sheet(32,4,(u,v)=>nose(u,0).setY(mix(.341,.772,v)),
    (u,v)=>tint(0x95603c,(.5+v*.5)*(u*8%1===0?.53:1)),(u,v)=>[v*.48+1,u*1.64])
  paint.beam([-.843,.756,1.723],[.843,.756,1.723],.07,.059,0xdd9551)
}

function creel(p:Draw){
  const x=-.064, z=-2.067
  const radius=(t:number)=>.20+.068*Math.sin((t+.045)*Math.PI)
  const revolve=(a:number,h:number,r:number)=>V(x+Math.sin(a)*r,h,z+Math.cos(a)*r)
  const wall=(a:number,t:number,offset=0)=>revolve(a,.352+.49*t,radius(t)+offset)
  p.sheet(36,10,(u,v)=>wall(TAU*u,v,-.01),0x653820)
  // Flat cane bands weave under and over each of the twenty-four uprights.
  for(let j=0;j<12;j++){
    p.sheet(48,2,(u,v)=>wall(TAU*u,(j+.08+.84*v)/12,
      .009*Math.cos(TAU*12*u+j*Math.PI)+.003*Math.sin(Math.PI*v)),
      (u,v)=>tint(j%3===0?0xd6974a:0xd9a35c,(v===0?.65:1)*(.9+.15*Math.cos(TAU*12*u+j*Math.PI))))
  }
  for(let i=0;i<24;i++){
    const a=TAU*i/24
    p.stroke(Array.from({length:13},(_,j)=>wall(a,j/12)),.009,i%3?0xa06430:0xedb967,4,12)
  }
  p.egg([x,.846,z],[.206,.037,.206],0x9f632e,30,6)
  for(let i=0;i<6;i++){
    const r=.015+i*.032
    p.ring([x,.88-r*.112,z],[0,1,0],r,.016,i%2?0xda9e4e:0xc28c4c,28,5)
  }
  for(const h of [.807,.854])p.ring([x,h,z],[0,1,0],.213,.018,0x75401d,32,6)
  for(let i=0;i<16;i++){
    const a=TAU*i/16
    p.stroke([revolve(a,.86,.005),revolve(a,.875,.09),revolve(a,.856,.19)],.004,0xf4bf70,4,3)
  }
  for(const s of [-1,1]){
    const tie=(a:number,h:number,r:number)=>revolve(-1.3+s*a,h,r)
    p.stroke([tie(0,.824,.232),tie(.28,.74,.258),tie(.31,.673,.297),tie(.15,.716,.295),
      tie(0,.824,.232),tie(.03,.71,.298),tie(.17,.565,.288)],.011,0xffc66a,5,16)
  }
}

function tackle(p:Draw){
  creel(p)
  const line=Array.from({length:90},(_,i)=>{
    const a=i*.273,r=.116+.00181*i
    return V(-.394+Math.sin(a)*r,.383+.001*Math.sin(13*a),-1.518+Math.cos(a)*r)
  })
  p.stroke(line,.024,(u,t)=>Math.cos((u*3+t*65)*TAU)>.18?0xe1b568:0xb98041,8,180)
  // A bamboo ferrule behind the aft bench, keeping the gangway clear.
  const rod=new T.CatmullRomCurve3([
    V(.528,.346,-1.51),V(.578,.734,-1.62),V(.62,1.15,-1.82),
    V(.63,1.564,-2.12),V(.58,1.834,-2.417),V(.51,1.977,-2.74)
  ])
  const grip=rod.getPoint(.2),along=rod.getTangent(.2)
  p.stroke([rod.getPoint(0),grip],.081,0x905127,10,3)
  p.ring(grip,along,.068,.016,0xe8b15d,16,6)
  p.stroke(rod.points,t=>.032-.021*t,0xd39242,8,28)
  const knot=grip.clone().add(V(0,along.z,-along.y).multiplyScalar(.082))
  p.egg(knot,[.012,.013,.012],0x684425,8,4)
  const eyes=[knot]
  for(const t of [.305,.47,.644,.81,.986]){
    const axis=rod.getTangent(t),center=rod.getPoint(t)
    p.stroke([rod.getPoint(t-.011),rod.getPoint(t+.011)],.041-.023*t,0x573126,7,2)
    p.ring(center,axis,.036-.021*t,.006,0xf9c764,9,5)
    const eye=center.clone().add(V(0,axis.z,-axis.y).multiplyScalar(.059-.027*t))
    eyes.push(eye)
    // Thread the guides along the cane. Tip the last one into the drop.
    if(t>.98)axis.add(V(0,-1,0)).normalize()
    p.ring(eye,axis,.016,.005,0x684425,10,4)
  }
  for(let i=1;i<eyes.length;i++)p.stroke([eyes[i-1],eyes[i]],.0034,0x604330,4,1)
  return eyes[eyes.length-1]
}

function fishingCork(shell:T.Group,eye:T.Vector3,finish:T.Material){
  // The eye is the pivot. The stem, cork and brass shot share one taut line.
  const drop=.453,d=new Draw()
  d.stroke([[0,0,0],[0,-drop-.113,0]],.0048,0x493325,5,1)
  d.stroke([[0,.142-drop,0],[0,.069-drop,0]],.01,(_,v)=>v<.34?0xcc4927:0xe6a343,8,5)
  d.egg([0,-drop,0],[.052,.084,.052],(_,v)=>tint(v<.5?0xc5532d:0xffdfa3,.79+.32*v),14,12)
  d.ring([0,-drop,0],[0,1,0],.051,.006,0x733424,14,5)
  d.ring([0,.012-drop,0],[0,1,0],.051,.003,0xe9a546,14,4)
  d.egg([0,-drop-.108,0],[.016,.021,.016],(_,v)=>v<.6?0x653b28:0xe9a546,8,5)
  const cork=d.build(shell,finish,false)
  cork.name='Tide turtle · fishing cork'
  cork.position.copy(eye)

  const tilt=cork.rotation
  let vx=0,vz=0,pace=0,steer=0,last=0
  return (time:number,dt:number,boat:T.Group,speed:number,turn:number,calm:boolean)=>{
    if(dt<=0&&time===last)return
    // Seek vertical in the pitched, rolling boat. The stern rides the swell
    // even at the pier. Reduced motion already stills the hull in voyage.
    const gain=calm?.1:1
    const swell=clamp(boat.position.y,-.037,.037)
    const x=-boat.rotation.x+.55*swell+gain*(.044*speed+.063*turn*turn)
    const z=-boat.rotation.z-gain*.19*speed*turn
    if(dt<=0||dt>.25||Math.abs(time-last-dt)>.25){
      // Start at equilibrium after a cut or a return from beyond drawing distance.
      tilt.set(x,0,z)
      vx=vz=0
    }else{
      // Acceleration pulls aft. As a turn starts the stern sweeps sideways
      // before the cork settles to the outside of the bend.
      vx+=gain*.86*(speed-pace)
      vz+=gain*.62*(turn-steer)
      const drag=calm?3.75:1.66,k=9.81/drop,w=Math.sqrt(k-drag*drag)
      const decay=Math.exp(-drag*dt),c=decay*Math.cos(w*dt),s=decay*Math.sin(w*dt)/w
      const dx=tilt.x-x,dz=tilt.z-z
      tilt.set(x+dx*(c+drag*s)+vx*s,0,z+dz*(c+drag*s)+vz*s)
      vx=vx*(c-drag*s)-k*dx*s
      vz=vz*(c-drag*s)-k*dz*s
    }
    pace=speed
    steer=turn
    last=time
  }
}

function barnacles(p:Draw){
  const rand=random(998)
  for(const sign of [-1,1])for(const a of [1.29,2.12,2.54]){
    for(const [da,dt,r] of [[0,0,.067],[.049,-.047,.043],[-.047,.032,.047],[.029,.066,.052],[-.026,-.063,.029]]){
      const angle=sign*(a+da), level=(a===1.29?.534:.63)+dt
      const normal=V(Math.sin(angle),level-.96,Math.cos(angle)*.55).normalize()
      const x=V(0,1,0).cross(normal).normalize(),y=normal.clone().cross(x)
      const c=hull(angle,level,.031)
      const phase=TAU*rand()
      const section=[[1,-.42,0x64402a],[1.04,.06,0xbd7941],[.73,.55,0xf4cc8d],[.46,.68,0xffe8ac],[.39,.33,0x67422e],[0,.27,0x352626]]
      p.sheet(12,5,(u,v)=>{
        const [width,height]=section[Math.round(v*5)]
        const t=u*TAU+phase,w=r*width*(1+.087*Math.cos(t*6))
        return c.clone().addScaledVector(x,Math.cos(t)*w).addScaledVector(y,Math.sin(t)*w)
          .addScaledVector(normal,(height+.088*Math.sin(5*t))*r)
      },(u,v)=>tint(section[Math.round(v*5)][2],.89+.21*Math.cos(6*TAU*u)))
    }
  }
}

export function turtleShell(){
  const shell=new T.Group(), wood=new Draw(), paint=new Draw()
  shell.name='Tide turtle · carapace'
  carapace(wood,paint)
  deck(wood,paint)
  const compass=deckCompass(paint,shell)
  const eye=tackle(paint)
  barnacles(paint)
  const grain=material('paint')
  grain.name='latchwood'
  wood.build(shell,grain)
  const trim=paint.build(shell)
  const swing=fishingCork(shell,eye,trim.material)
  return Object.assign(shell,{swing,compass})
}
