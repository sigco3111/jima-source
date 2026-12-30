import * as T from 'three'
import {fitNormals} from './fit-normals.ts'
import {visibleSurface} from './visible-surface.ts'
import {distanceFade} from './visibility.ts'
import {EXPANSE,TRANSFORM} from './map.ts'
import {at,Draw,V,tint,type Hue} from './shape.ts'
import {random,TAU,mix,smooth} from './math.ts'
import {landSurface} from './land.ts'
import {skyPhase} from './atmosphere.ts'
import {weigh,spin,light,stallLamp,type Footprint} from './market-props.ts'
import {marketSites} from './plaza.ts'
import {villagePaint} from './village-paint.ts'
import {mount} from './settlement-craft.ts'
import type {Boundaries} from './walk.ts'
import type {World,Update} from './world.ts'

const {sin,cos,PI,abs,exp}=Math
const cedar=0xc66939,ink=0x6e3330,honey=0xf9ae51,cream=0xffedbd
const up=V(0,1,0)
const stalls=[
  {...marketSites[0],name:'Weigh the salt bulbs',dye:0xbf482e,build:weigh},
  {...marketSites[1],name:'Spin the cradle fibre',dye:0x355288,build:spin},
  {...marketSites[2],name:'Light the firefruit',dye:0x24766f,build:light}
]
// Haven draws in the local frame. Residents walk in world coordinates.
export const market:{x:number,z:number,yaw:number,work?:()=>void}[]=stalls.map(({x,z,angle})=>({
  x:x+EXPANSE+1.16*sin(angle),z:z+1.16*cos(angle),yaw:angle+(angle<0?PI:-PI)
}))

// Stencilled linen. The first three blocks are the makers' marks. The
// lower row is cut into lengths for the scalloped valances and the roof.
function linen(){
  const m=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide})
  if(typeof document==='undefined')return m
  const sheet=document.createElement('canvas')
  sheet.width=1024;sheet.height=512
  const c=sheet.getContext('2d')!,seed=random(34491)
  const flour='#ffecc1',gold='#ffbd54',wash='#793732'
  c.lineCap=c.lineJoin='round'
  function line(path:string,colour:string,r:number){
    c.lineWidth=r;c.strokeStyle=colour;c.stroke(new Path2D(path))
  }
  function print(path:string,colour:string){
    c.fillStyle=colour;c.fill(new Path2D(path))
  }
  function disc(x:number,y:number,r:number,colour:string,width=0){
    c.beginPath();c.arc(x,y,r,0,TAU)
    if(width){c.lineWidth=width;c.strokeStyle=colour;c.stroke()}
    else {c.fillStyle=colour;c.fill()}
  }
  for(let i=0;i<8;i++){
    c.save()
    c.translate((i%4)*256,i>=4?256:0)
    c.fillStyle=['#dc5837','#345785','#338279','#fff7de','#ffb632','#356990','#dc4b3b','#fff7de'][i]
    c.fillRect(0,0,256,256)
    // Dyed selvage, double chain stitch and a narrow unbleached hem.
    if(i!==3&&i!==7){
      for(const [y,width,shade] of [[221,9,flour],[235,3,gold],[243,7,wash]] as const){
        c.fillStyle=shade;c.fillRect(0,y,256,width)
      }
      c.setLineDash([9,8]);line('M0 213 H256',flour,2.5);c.setLineDash([])
      for(const x of [12,244])line('M'+x+' 0 v220',i<3?gold:flour,4)
    }
    if(i<3){
      disc(128,111,82,flour)
      disc(128,111,89,gold,3)
      for(const x of [27,229])for(const y of [39,173])disc(x,y,5,flour)
    }
    if(i===0){
      print('M123 67 C104 32 53 55 67 58 Q84 81 123 67 M128 73 Q151 23 194 58 Q161 87 128 73','#3a8460')
      line('M125 99 Q133 59 109 43',wash,8)
      print('M123 83 C176 49 209 136 134 178 Q125 185 111 174 C59 144 66 58 123 83','#d6482d')
      print('M124 84 Q83 108 123 169 Q157 119 124 84',gold)
      line('M93 113 Q95 99 103 96',flour,6)
    }else if(i===1){
      disc(128,111,62,'#218583',8)
      c.save();c.translate(128,111)
      for(let k=0;k<8;k++){
        print('M0 0 Q-29 -42 0 -61 Q21 -37 0 0','#355282')
        line('M0 -16 L0 -47',flour,2)
        c.rotate(PI/4)
      }
      c.restore();disc(128,111,16,gold);disc(128,111,6,wash)
    }else if(i===2){
      print('M127 44 C152 78 190 86 176 125 Q170 150 127 176 Q74 145 77 111 Q79 89 127 44','#c94335')
      print('M127 61 Q77 130 127 159 Q169 133 127 61',gold)
      line('M106 52 H147 M113 169 H141',wash,8)
      disc(125,125,13,flour)
    }else if(i>=4&&i<=6){
      c.save();c.translate(128,125)
      const count=i===4?6:i===5?4:8
      for(let j=0;j<count;j++){
        print(i===5?'M0 -4 Q-44 -32 0 -67 Q43 -32 0 -4':'M0 -5 Q-26 -41 0 -62 Q28 -45 0 -5',flour)
        c.rotate(TAU/count)
      }
      disc(0,0,12,i===4?wash:gold);c.restore()
    }
    // Interrupted threads, with little dark ridges along the weft.
    for(let j=0;j<1100;j++){
      const x=seed()*236,y=seed()*236,len=2+seed()*18
      c.fillStyle=j%3?'rgba(82,35,34,.058)':'rgba(255,253,205,.14)'
      c.fillRect(x,y,j%2?len:1.3,j%2?1.3:len)
    }
    c.restore()
  }
  const map=new T.CanvasTexture(sheet)
  map.colorSpace=T.SRGBColorSpace
  map.anisotropy=4
  map.name='Haven · resist-dyed linen'
  m.map=map
  return m
}

type Surface=(u:number,v:number)=>T.Vector3
function sailcloth(root:T.Group,m:T.Material,angle:number){
  const cloth=new Draw(),slack:number[]=[]
  function panel(tile:number,n:number,rows:number,shape:Surface,dye:Hue,free:(u:number,v:number)=>number){
    cloth.sheet(n,rows,shape,(u,v)=>{
      slack.push(free(u,v))
      return tint(dye,.94+.12*sin(PI*u)-.095*cos(PI*6*u+v*.84))
    },(u,v)=>[(tile%4+.022+.956*u)/4,1-((tile>>2)+.022+.956*v)/2])
  }
  function finish(){
    const sheet=cloth.build(root,m),g=sheet.geometry
    const p=g.getAttribute('position') as T.BufferAttribute,rest=p.array.slice()
    p.setUsage(T.DynamicDrawUsage)
    g.computeBoundingSphere();g.boundingSphere!.radius+=.126
    const c=cos(angle),s=sin(angle),x=root.position.x+EXPANSE,z=root.position.z
    const phase=new Float32Array(p.count)
    for(let i=0;i<p.count;i++)phase[i]=p.getX(i)*3.4-.75*p.getY(i)+p.getZ(i)*1.7
    let breezeScale=1
    const sample=visibleSurface(sheet,t=>{
      const breeze=x*.74-z*.24+t*2.07+sin(.86*z-.49*t)
      const gust=sin(breeze),wave=.55*gust+.24*sin(x*1.73+z*.84+t*3.12)
      const wind=breezeScale*(.53+.31*wave)
      for(let i=0;i<p.count;i++){
        if(!slack[i])continue
        const pull=wind*slack[i],fold=sin(phase[i]+breeze*1.71)
        const dx=(-.064-.033*fold)*pull,dz=(.032+.052*fold)*pull
        p.setXYZ(i,rest[3*i]+c*dx-s*dz,rest[3*i+1]+pull*(.015+.032*fold),rest[3*i+2]+s*dx+c*dz)
      }
      p.needsUpdate=true
      fitNormals(g)
    })
    return (t:number,reduced:boolean,distance:number)=>{
      // A resting awning is the distant silhouette. Settle it before
      // suspending normal updates so a sudden gust cannot pop on return.
      const scale=(reduced?.14:1)*smooth(54,38,distance)
      const changed=breezeScale!==scale
      breezeScale=scale
      sample(scale?t:0,changed)
    }
  }
  return {panel,finish}
}

// A rolled honey edge catches the light on each board. Bake the cool
// contact wash into the wood once, using the actual resting points of
// the goods. No decals, shadow planes or animated texture lookups.
function counter(wood:Draw,feet:Footprint[]){
  for(const side of [-1,1])feet.push({at:V(.965*side,0,-.303),rx:.068})
  for(let j=-2;j<=2;j++){
    const center=j*.176,dye=j%2?0xf0a155:0xd3824c
    const plank=(u:number,v:number)=>V((u-.5)*2.13,.882,center+(.5-v)*.152)
    const wash=(x:number,z:number)=>{
      let value=1
      for(const {at,rx,rz=rx} of feet){
        const radius=Math.hypot((x-at.x)/rx,(z-at.z)/rz)
        value=Math.min(value,smooth(.91,1.71,radius))
      }
      return tint(dye,.24+.76*value)
    }
    wood.sheet(38,4,plank,(_,__,p)=>wash(p.x,p.z), (u,v)=>[u*.685+j*.26,j*.37+v*.09])
    const ends=[plank(0,0),plank(1,0),plank(1,1),plank(0,1)]
    for(let k=0;k<4;k++){
      const a=ends[k],b=ends[(k+1)%4],width=a.distanceTo(b)
      // Keep a crisp normal at each turn of the bevel.
      const edge=(u:number,lip:number,y:number)=>{
        const p=a.clone().lerp(b,u)
        return V(p.x*(1+lip/1.065),y,p.z+(p.z-center)*lip/.076)
      }
      wood.sheet(k%2?4:38,1,(u,v)=>edge(u,.010*v,.882-.012*v),
        (u,v,p)=>wash(p.x,p.z).multiplyScalar(1.22-.23*v),(u,v)=>[u*width*.32,j*.37+v*.009],true)
      wood.sheet(1,1,(u,v)=>edge(u,.010,.87-.081*v),
        (u,v)=>tint(dye,(k%2?.83:1)-v*.25),(u,v)=>[u*width*.32,j*.37+.053*v],true)
    }
    wood.sheet(1,1,(u,v)=>V((u-.5)*2.15,.789,center+(v-.5)*.172),tint(dye,.67))
  }
}

function shelter(id:number,wood:Draw,paint:Draw,panel:ReturnType<typeof sailcloth>['panel'],
  height:(x:number,z:number)=>number){
  const {dye}=stalls[id]
  // The counter is level. The feet follow the four different ground
  // heights beneath its corners. A buried end keeps each ferrule seated.
  for(const side of [-1,1]){
    const x=side*.965
    for(const z of [-.3,.3]){
      const y=height(x,z)
      wood.beam([x,y-.04,z],[x,.849,z],.118,.115,cedar)
      paint.stroke([[x,y-.027,z],[x,y+.136,z]],[.114,.094],dye,8,1)
      paint.ring([x,y+.106,z],up,.101,.014,honey,10,4)
    }
    for(let i=0;i<4;i++){
      const y=.27+.144*i
      wood.beam([x,y,-.389],[x,y,.389],.087,.137,i%2?0xd57b44:0xab582f)
      wood.beam([-.949,y,.334*side],[.949,y,.334*side],.066,.138,i===3?ink:i%2?0xcd793e:0xb6623a)
      for(const q of [-1,1])paint.egg([x,y,.37*q],[.018,.018,.011],ink,6,3)
    }
    paint.beam([-1.012,.759,.378*side],[1.012,.759,.378*side],.043,.082,dye)
  }
  for(let j=-2;j<=2;j++){
    for(const s of [-1,1])paint.egg([s*.943,.881,j*.176],[.011,.004,.011],ink,5,3)
  }
  paint.stroke([[-.455,.78,.421],[.455,.78,.421]],.016,honey,7,1)
  for(const s of [-1,1]){
    paint.stroke([[s*.427,.765,.366],[s*.427,.778,.421]],.015,ink,5,1)
    paint.egg([s*.455,.78,.421],[.021,.024,.024],honey,8,4)
    // Split reed inlay follows the two small drawers under the till.
    const x=s*.667
    paint.beam([x-.181,.565,.386],[x+.181,.565,.386],.158,.036,dye,V(0,0,1))
    paint.beam([x-.165,.565,.406],[x+.165,.565,.406],.128,.017,0xca743c,V(0,0,1))
    paint.egg([x,.589,.421],[.032,.021,.018],ink,8,4)
    paint.ring([x,.559,.435],V(0,0,1),.039,.008,honey,12,4)
    for(const side of [-1,1])paint.egg([x+.133*side,.561,.419],[.011,.011,.004],cream,6,3)
  }
  panel(id,16,8,(u,v)=>V((u-.5)*.742,.799-v*(.537+.033*sin(u*PI)),
    .438+.031*v+.019*sin(u*PI*6+.46*v)*v),0xffffff,(_,v)=>v*v*.49)

  const roof=(u:number,v:number)=>{
    const x=2*u-1
    const bow=id===0?.12*x*x:id===1?.293*(1-x*x):.477*(1-abs(x))**1.58
    const depth=id===0?.539*(1-v)-.147*sin(v*PI):id===1?.29*sin(PI*v):.129*sin(v*PI)
    // Tuck the four tips in over the posts. Even a full gust must
    // leave room for the camera at the top of a jump beside a corner.
    return V(x*1.135,2.332+bow+depth+.038*x,(.482-.031*x**6)*(2*v-1))
  }
  const line=(fn:(t:number)=>T.Vector3,n=12)=>Array.from({length:n+1},(_,i)=>fn(i/n))
  for(const side of [-1,1]){
    const u=(1+.85*side)/2,x=side*.965
    const rib=(v:number)=>roof(u,v).add(V(0,-.036,0)),peak=rib(.22)
    wood.stroke([[x,.806,-.303],[x+.024*side,1.75,-.304],peak],[.069,.056,.049],cedar,8,7)
    for(const y of [.964,1.991]){
      for(const h of [-.021,0,.021])paint.ring([x+.016*side,y+h,-.302],up,.066,.012,h?cream:dye,10,4)
    }
    wood.stroke([[x,1.867,-.306],rib(.895)],.036,ink,6,1)
    wood.stroke(line(rib),.039,ink,7,12)
    paint.egg(peak,[.078,.044,.076],honey,8,5)
  }
  for(const edge of [0,1]){
    wood.stroke(line(t=>roof(t,edge)),.031,ink,7,16)
    paint.stroke(line(t=>roof(t,edge).add(V(0,.023,.013*(edge*2-1)))),.014,honey,6,16)
  }
  // The indigo samples are pegged to a second rail inside the shelter.
  // A gap at the foot leaves space behind the drive belt.
  if(id===1){
    wood.beam([-.966,1.564,-.34],[.972,1.564,-.34],.047,.052,ink)
    for(const [j,hue] of [0xc84832,0xf6b53c,0x307681,0x515496,0x885487].entries()){
      const x=-.773+.226*j,r=.191
      panel(3,6,8,(u,v)=>V(x+(u-.5)*r,1.59-(.413+.081*sin(j*2.39)+.021*sin(u*PI))*v,
        -.305+.023*v*sin(4*PI*u+v)),hue,(_,v)=>.61*v*v)
      for(const s of [-1,1])paint.beam([x+.063*s,1.536,-.291],[x+.063*s,1.61,-.291],.021,.041,honey)
    }
  }
  const length=id===2?8:6
  for(let i=0;i<length;i++){
    const dye=id===0?(i%2?0xffb036:0xffda7a):id===1?(i%2?0x356d95:0x368b91):(i%2?0xbe4331:0xec6d39)
    panel(3,5,8,(u,v)=>roof((i+u)/length,v).add(V(0,.028+.029*sin(PI*u)*sin(v*PI))),
      dye,(u,v)=>sin(v*PI)*sin(PI*u)*.44)
    for(const edge of [0,1]){
      const d=edge?1:-1
      panel(4+id,8,6,(u,v)=>{
        const depth=id===2?.154+.124*sin(PI*u):.174+.069*sin(PI*u)
        return roof((i+u)/length,edge).add(V(0,-.014-v*depth,d*(.027+v*.017*sin(PI*u))))
      },i%2?0xffebd1:0xffffff,(u,v)=>v*(.856-.49*(2*(i+u)/length-1)**6))
    }
  }
}

// A rush mat spreads the load at the spinning stall. Sample the
// triangulated ground at each woven course and along the loose ends.
function mat(paint:Draw,height:(x:number,z:number)=>number){
  const point=(u:number,v:number)=>{
    const x=(u-.5)*1.66+.023*sin(8*v),z=.282+v*1.071+.014*sin(7*u)
    return V(x,height(x,z)+.012,z)
  }
  paint.sheet(36,30,point,(u,v)=>{
    const i=Math.round(36*u),j=Math.round(30*v)
    const band=Math.min(i,36-i,j,30-j)
    const shade=band===0?0x4f3843:band===1?0x29626a:band===2?cream:band===3?0x278184:0xdba259
    return tint(shade,.868+.093*cos(j*PI)+.073*cos((i+j)*PI))
  })
  for(let i=0;i<25;i++){
    const p=point((i+.45)/25,1),q=point((i+.721)/25,1.047+.013*sin(27*i))
    paint.stroke([p,q],[.012,.007],i%3?cream:0x29626a,4,1)
  }
}

// A broken double course of old shell blocks ties the three awnings into
// one curve. The tops are almost flush. At either end the cart wheels
// have ground them down until only a few bright shoulders break the clay.
function marketEdge(w:World,soil?:(x:number,z:number)=>number){
  const stone=new Draw(),rng=random(34893)
  const chalk=[0xd5b48e,0xe4c69b,0xd9ba8a,0xcfa67b,0xe3caad,0xd8b48a]
  const edge=[[.07,0],[0,.15],[0,.84],[.08,1],[.91,1],[1,.89],[1,.12],[.93,0]]
  const at=(x:number,z:number,h:number)=>V(x,(soil?soil(x+EXPANSE,z):w.ground(x,z))+h,z)
  const x=(stalls[0].x+stalls[2].x)*.5,z=stalls[1].z
  for(let row=0;row<2;row++){
    let a=-6.24+.145*row
    while(a<5.94){
      const b=a+.343+.297*rng()
      const point=(u:number,v:number,h:number)=>{
        const dx=mix(a,b,u)
        return at(x+dx,z-2.189-.024*dx*dx+.033*sin(dx*3.6)+.313*(row+v),h)
      }
      const worn=smooth(3.83,6.2,abs(a))+.23*(1-row)
      const lip=.019-.015*worn+.007*rng()
      const color=chalk[Math.floor(rng()*chalk.length)]
      if(rng()>.42*worn){
        const top=stone.add(point(.5,.5,lip+.004),tint(color,1.054))
        const first=stone.count
        for(const [u,v] of edge){
          const bevel=.071+.107*rng()
          stone.add(point(mix(u,.5,bevel),mix(v,.5,bevel),lip),tint(color,.876+.137*rng()))
          stone.add(point(u,v,-.014),tint(color,.592))
        }
        for(let i=0;i<edge.length;i++){
          const p=first+2*i,q=first+2*((i+1)%edge.length)
          stone.indices.push(top,p,q)
          stone.quad(p,p+1,q+1,q)
        }
      }
      a=b
    }
  }
  // Wind catches the blossom against the stone. A few loose petals
  // cross the side path, leaving the open middle quiet for the courier.
  for(let i=0;i<67;i++){
    const t=rng(),px=x+5.54-2.15*t+.41*(rng()-rng())
    const pz=z-5.99+3.05*(1-(1-t)**3)+.38*(rng()-rng())
    const r=.023+.039*rng(),a=TAU*rng(),c=cos(a)*r,s=sin(a)*r
    const petal=stone.count
    for(const [u,v,h] of [[-1,0,0],[.33,.52,.013],[1,.24,.02],[.27,-.48,.009]]){
      stone.add(at(px+u*c-v*s,pz+u*s+v*c,.009+h),u<0?0xdd7d60:h>.01?0xffead1:0xffab91)
    }
    stone.quad(petal,petal+1,petal+2,petal+3)
  }
  return stone.build(w.root,'stone',false)
}

export function makeMarket(w:World,b:Boundaries,calm=()=>false):Update{
  const fabric=linen()
  const island=w.root.parent
  const soil=island?.getObjectByName('Cape and shallows')?
    landSurface({...w,root:island as T.Group}).height:undefined
  const edge=marketEdge(w,soil)
  edge.name='Haven · worn market paving'
  const fadePaving=distanceFade(edge,32,48)
  const shops=stalls.map((stall,id)=>{
    const {x,z,angle,name}=stall
    const {global}=TRANSFORM(stall)
    for(let i=-2;i<=2;i++)b.block(...global(.326*i,0),.467)
    for(const x of [-.963,.963])for(const z of [-.30,.30])b.block(...global(x,z),.166)
    const y=w.ground(x,z)
    const height=(u:number,v:number)=>{
      const [px,pz]=global(u,v)
      return (soil?soil(EXPANSE+px,pz):w.ground(px,pz))-y
    }
    const root=at(w.root,[x,y,z],angle)
    root.name='Haven · '+name
    // Keep the actual canopy and timber frame rather than a second
    // approximate stall. The finer work disappears under them first.
    const goods=at(root)
    goods.name='Counter wares'
    const wood=new Draw(),paint=new Draw(),cloth=sailcloth(root,fabric,angle)
    shelter(id,wood,paint,cloth.panel,height)
    if(id===1)mat(paint,height)
    const prop=stall.build(goods,paint,wood)
    counter(wood,prop.feet)
    if(id!==2)stallLamp(goods,paint,wood,id)
    wood.build(root,'wood')
    mount(goods,paint,'paint','Glazed wares')
    villagePaint(root)
    const underLamp:T.MeshLambertMaterial[]=[]
    root.traverse(mesh=>{
      if(mesh instanceof T.Mesh&&mesh.material instanceof T.MeshLambertMaterial)underLamp.push(mesh.material)
    })
    const flutter=cloth.finish()
    const fadeGoods=distanceFade(goods,41,56)
    const fadeShelter=distanceFade(root,81,107)
    const anchor=at(root,prop.target)
    anchor.name=name
    let aimed=false,focus=0,last=-1
    const p=V()
    market[id].work=()=>prop.use(calm())
    w.addAction({anchor,radius:.297,reach:2.22,focus:value=>aimed=value,use(){
      prop.use(calm())
      w.sound(prop.cue,anchor.getWorldPosition(p))
    }})
    return {root,tick:(t:number,dt:number,still:boolean,night:number,distance:number)=>{
      if(!fadeShelter(distance))return
      const close=fadeGoods(distance)
      // A turn of the crank is temporary. A pause holds its pose, while
      // a load or a return from the far coast starts at rest.
      if(last>=0&&(!close||t<last||t-last>.45)){
        prop.reset()
        focus=0
      }
      if(close){
        last=t
        focus=mix(focus,+aimed,1-exp(-13*dt))
        prop.tick(t,dt,focus,still,night)
      }else last=-1
      const light=close?prop.warmth?.()??0:0
      // The paint pass uses a single key. Local bounce is a material
      // tint on the counter and goods below the shade, in linear light.
      const amber=night*(.74+.58*light)+.086*light
      for(const m of underLamp){
        m.color.setRGB(1+4.6*amber,1+1.27*amber,1-.163*amber)
        m.emissive.setRGB(.031*amber,.008*amber,.001*amber)
      }
      flutter(t,still,distance)
    }}
  })
  return (time,dt,eye)=>{
    fadePaving(shops[1].root.position.distanceTo(eye))
    const night=smooth(.39,.94,skyPhase.value),still=calm()
    fabric.color.setRGB(1+2.67*night,1+.69*night,1-.172*night)
    for(const shop of shops)shop.tick(time,dt,still,night,eye.distanceTo(shop.root.position))
  }
}
