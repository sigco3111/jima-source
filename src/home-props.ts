import * as T from 'three'
import {Draw,V,at,col,tint,lance,type Hue,type Point} from './shape.ts'
import {clamp,mix,random,smooth,TAU} from './math.ts'
import {skyPhase} from './atmosphere.ts'
import {dewBower,soundings,watchLight} from './home-instruments.ts'
import {cuttings} from './home-cuttings.ts'
import {miniatureMomo} from './home-momo.ts'
import type {World,Action} from './world.ts'

const {PI,sin,cos,abs,exp}=Math
const axis=V(0,1,0),ink=0x482735,gold=0xefad57,cream=0xffebba
// Dark wool, main skein, seafoam, edge binding and the family's signal dye.
const skeins=[
  [0x123e50,0x157478,0x9ceac5,0xffd274,0xe95535],
  [0x213053,0x3b5b96,0xafd8ef,0xffc664,0xbd4933],
  [0x20494b,0x388058,0xd7ed94,0xffad44,0xc24956],
  [0x462942,0x447c79,0xffbc8e,0xffdd89,0xe56943]
]

function pigmentMap(width:number,height:number,pixel:(u:number,v:number)=>T.Color){
  const bytes=new Uint8Array(width*height*4)
  for(let j=0;j<height;j++)for(let i=0;i<width;i++){
    const c=pixel((i+.5)/width,(j+.5)/height),k=4*(i+j*width)
    bytes[k]=255*clamp(c.r);bytes[k+1]=255*clamp(c.g);bytes[k+2]=255*clamp(c.b);bytes[k+3]=255
  }
  const map=new T.DataTexture(bytes,width,height)
  map.wrapS=map.wrapT=T.RepeatWrapping
  map.magFilter=T.LinearFilter;map.minFilter=T.LinearMipmapLinearFilter
  map.anisotropy=4;map.generateMipmaps=true;map.needsUpdate=true
  return map
}

function pigment(size:number,pixel:(u:number,v:number)=>T.Color){
  const map=pigmentMap(size,size,pixel)
  const mat=new T.MeshLambertMaterial({map,side:T.DoubleSide,vertexColors:true})
  mat.name='paint'
  return mat
}

// Knit the house mark into the warp. Every loop bends with the duvet, foot
// binding and spare blankets. The smallest stitches filter out with distance.
function seaWool(id:number){
  const [deep,wool,pale,sun,dye]=skeins[id].map(col),foam=col(cream)
  const c=col(0)
  return pigment(256,(u,v)=>{
    const x=abs(u-.5)*2,y=v-.453,a=cos(TAU*u),wave=.73-.075*a
    const arch=abs(y-.03+.09*a)
    c.copy(wool).lerp(deep,.188+.087*cos(2*TAU*v)+.138*a)
    if(v<.14||v>wave)c.copy(deep)
    if(abs(v-.143)<.011||abs(v-wave)<.015)c.copy(sun)
    if(abs(v-wave-.047)<.012)c.copy(pale)
    if(abs(v-.922)<.039)c.copy(dye)
    if(abs(v-.923)<.026&&cos(TAU*8*u)>.13)c.copy(foam)
    if(v<.072&&abs(v-.045)<.016&&cos(TAU*12*u)>.21)c.copy(pale)
    // A navigator's star, a watch fire, a pair of leaflets, or a diamond sail.
    if(id===0&&Math.pow(x/.51,.68)+Math.pow(abs(y)/.195,.68)<1)c.copy(foam)
    if(id===1&&x<.58&&abs(y+.071*x)<.083*(1+x))c.copy(pale)
    if(id===2&&x<.6&&abs(y+.32*x-.081)<.087*sin(PI*x/.6))c.copy(pale)
    if(id===3&&x<.54&&y>.53*x-.193&&y<.149-.094*x)c.copy(x<.18?sun:foam)
    if(x+.91*abs(y)<.22&&abs(y)+x*.42<.081)c.copy(sun)
    if(id!==3&&x+.91*abs(y)<.11&&abs(y)+x*.37<.035)c.copy(dye)
    if(x>.53&&x<.91&&arch<.108*sin(PI*(x-.53)/.38))c.copy(pale)
    if(abs(x-.44)+3*abs(y+.162)<.071)c.copy(foam)
    const loop=abs((u*24)%1-.5),curl=TAU*(v*26-.67*loop)
    return c.multiplyScalar(.959+.095*cos(curl)+.063*cos(loop*TAU)+.052*sin(curl+TAU*loop))
  })
}

/** Each piece is assembled in its own frame, then its fixed parts are
 * combined by material. Only the articulated pieces need separate meshes. */
export class Fittings {
  wood=new Draw()
  paint=new Draw()
  cloth=new Draw()
  shade=new Draw()
  palette:number[]
  group:T.Group
  constructor(parent:T.Group,id:number,position:Point,angle=0){
    this.group=at(parent,position,angle)
    this.palette=skeins[id]
  }
  contact(x:number,y:number,z:number,a:number,b:number,strength=.46){
    this.shade.sheet(20,4,(u,v)=>[x+a*sin(u*TAU)*v,y+.002,z+b*cos(u*TAU)*v],
      (_,v)=>col(0xffffff).lerp(col(0x391e35),strength*(1-smooth(.24,1,v))))
  }
  finish(master:Fittings){
    this.group.updateMatrix()
    for(const k of ['wood','paint','cloth','shade'] as const){
      const from=this[k],into=master[k],offset=into.count,p=V()
      for(let i=0;i<from.pos.length;i+=3){
        p.fromArray(from.pos,i).applyMatrix4(this.group.matrix)
        into.pos.push(p.x,p.y,p.z)
      }
      for(const n of from.uv)into.uv.push(n)
      for(const c of from.colors)into.colors.push(c)
      for(const i of from.indices)into.indices.push(offset+i)
    }
  }
  build(id:number,source:T.Vector3){
    const furniture=this.wood.build(this.group,'wood')
    const objects=this.paint.build(this.group,'paint')
    this.cloth.build(this.group,seaWool(id))
    this.shade.build(this.group,new T.MeshBasicMaterial({
      side:T.DoubleSide,vertexColors:true,transparent:true,blending:T.MultiplyBlending,
      depthWrite:false,forceSinglePass:true,premultipliedAlpha:true
    }),false,false)
    // Freeze the lamp's geometric falloff in UV1 for stationary fittings.
    // The standard emissive path survives the island's painted light pass.
    // A two-texel ramp lets the switch dim every nearby surface in one go.
    const ramp=new T.DataTexture(new Uint8Array([0,0,0,255,255,255,255,255]),2,1)
    ramp.channel=1;ramp.magFilter=ramp.minFilter=T.LinearFilter;ramp.needsUpdate=true
    const warm=col(0xff9450),to=V(),n=V()
    const surfaces=[furniture,objects].map(mesh=>{
      const g=mesh.geometry,material=mesh.material as T.MeshLambertMaterial
      const p=g.getAttribute('position'),normal=g.getAttribute('normal'),uv=new Float32Array(2*p.count)
      for(let i=0;i<p.count;i++){
        to.fromBufferAttribute(p,i).sub(source)
        const d=to.length(),dot=-n.fromBufferAttribute(normal,i).dot(to)/Math.max(d,.001)
        const intensity=(.21+.79*clamp(dot))*smooth(1.92,.14,d)/(1+1.5*d*d)
        uv[2*i]=.25+.5*intensity;uv[2*i+1]=.5
      }
      g.setAttribute('uv1',new T.BufferAttribute(uv,2))
      material.emissiveMap=ramp
      return material
    })
    return (power:number)=>{
      const energy=power*(.106+.68*smooth(.42,.97,skyPhase.value))
      for(const surface of surfaces)surface.emissive.copy(warm).multiplyScalar(energy)
    }
  }
}

// Bits hold a change from the original arrangement. A new house always
// records zero even though the pearl starts lit. The order of actions can
// change as visitors and additional interaction points come and go.
const fittingBits={activity:1,pearl:2,chest:4,shade:8}
export const allFittings=Object.values(fittingBits).reduce((bits,bit)=>bits|bit,0)
type FittingSwitch=Action&{readFlag():number;restoreFlag(bits:number):void}
export const isFittingSwitch=(action:Action):action is FittingSwitch=>
  'readFlag' in action&&'restoreFlag' in action

// Damped flex with a closed form solution. A second touch mid-stroke changes
// the load without teleporting the lid, shuttle, or hand on a dial.
export function lever(w:World,parent:T.Group,point:Point,labels:[string,string],cue:Parameters<World['sound']>[0],
    speed:number,slot:keyof typeof fittingBits='activity',reach=2.38){
  const bit=fittingBits[slot],initial=slot==='pearl'?1:0
  let value=initial,velocity=0,target=initial
  const anchor=at(parent,point)
  const action:FittingSwitch={
    anchor,label:labels[target],radius:.26,reach,
    readFlag:()=>target===initial?0:bit,
    restoreFlag(bits){
      target=value=(bits&bit)===0?initial:1-initial
      velocity=0
      action.label=labels[target]
    },
    use(){
      target=1-target
      action.label=labels[target]
      w.sound(cue,anchor.getWorldPosition(V()))
    }
  }
  w.addAction(action)
  return (dt:number)=>{
    if(abs(value-target)<1e-5&&abs(velocity)<1e-5){value=target;velocity=0;return value}
    const t=Math.max(0,dt),a=speed*t,b=value-target,d=velocity/speed+b*1.18
    const loss=exp(-1.18*a),c=cos(a),s=sin(a)
    const offset=(b*c+d*s)*loss
    value=target+offset
    velocity=speed*((d*c-b*s)*loss-1.18*offset)
    return clamp(value)
  }
}

export function pot(d:Draw,x:number,y:number,z:number,r:number,h:number,body:Hue,edge:Hue,n=r>.175?32:20){
  d.stroke([[x,y,z],[x,y+h,z]],[.65*r,.95*r,r,.9*r,.73*r,.71*r],
    (u,v)=>tint(body,.67+.31*v+.15*cos(TAU*(u-.21))),n,10)
  d.ring([x,y+h,z],axis,.71*r,.088*r,edge,n,6)
  d.stroke([[x,y+h,z],[x,y+h+.001,z]],.66*r,ink,n,1)
  d.ring([x,y+.607*h,z],axis,.9*r,.045*r,edge,n,5)
}

export function ledger(d:Draw,x:number,y:number,z:number,dye:Hue,w=.38,h=.086){
  const f=.72*w
  d.beam([x-.48*w,y+h*.5,z],[x+.48*w,y+h*.5,z],f*.89,h*.89,cream)
  // Recess the underside into the next volume so two covers never
  // share a plane at the edge of a pile.
  for(const yy of [y+.07*h-.001,y+.93*h])
    d.beam([x-.5*w,yy,z],[x+.5*w,yy,z],f,.14*h,dye)
  d.beam([x-.5*w,y+h*.5,z+f*.457],[x+.5*w,y+h*.5,z+f*.457],.045,h*.955,dye)
  for(const i of [-.38,-.31,.373])d.beam([x+w*i,y+.5*h,z+f*.457],[x+w*i+.014,y+.5*h,z+f*.457],.049,h*.991,gold)
}

export function scroll(d:Draw,x:number,y:number,z:number,len:number,r:number,dye:Hue,edge:Hue,wrap?:Draw){
  // A pair of bindings compresses the roll. Share the same edge loops
  // between cloth and paper so the trim never hovers over the shoulders.
  const sides=len>.45?12:16 // slimmer rolls beneath the window seat
  const phase=13*z+7*x,lip=col(dye).lerp(col(cream),.53)
  const point=(a:number,dx:number,size:number)=>{
    const down=sin(a),bulge=1-smooth(.25,.92,down)
    const fold=bulge*(.025*sin(a*3+phase)+.017*cos(a*5-phase+dx*8))
    const reach=size*(1+fold)
    return V(x+dx,y+r*(1-Math.min(1,reach*down)),z+r*reach*cos(a))
  }
  const middle=(u:number,v:number)=>point(TAU*u,len*(v-.5)*.47,.889+.128*sin(PI*v))
  const light=(u:number,v:number)=>.702-.35*sin(TAU*u)+.096*cos(TAU*3*u+phase)+.224*sin(PI*v)
  if(wrap)wrap.sheet(sides,4,middle,(u,v)=>tint(0xffffff,light(u,v)),(u,v)=>[v,.5-.5*cos(TAU*u)])
  else d.sheet(sides,4,middle,(u,v)=>tint(dye,light(u,v)))
  for(const s of [-1,1]){
    const end=s*len*.5,tie=s*len*.235
    const width=.31*r
    const hem=(a:number)=>end+s*r*.044*cos(3*a+phase)
    const radius=[.889,.947,.959,.947,.896,1,1.015,1,.94]
    const tone=[ink,edge,gold,edge,ink,dye,dye,edge,lip]
    const position=[tie,tie,tie+s*width*.5,tie+s*width,tie+s*width,end-s*r*.41,end-s*r*.22,end-s*r*.106,end]
    d.sheet(sides,8,(u,v)=>{
      const i=v*8,a=TAU*u
      return point(a,position[i]+(hem(a)-end)*smooth(4,8,i),radius[i])
    },(u,v)=>tint(tone[v*8],.88-.33*sin(TAU*u)),undefined,s<0)
    // A shallow hollow at the centre, with the cut edge curling up from it.
    const curl=(a:number,t:number,lift=0)=>point(a,mix(end-s*r*.16,hem(a),t)+s*r*lift,.94*t)
    const centre=d.add(curl(0,0),ink,.5,.5)
    d.sheet(sides,1,(u,v)=>curl(TAU*u,.5+.5*v),(_,v)=>col(ink).lerp(lip,.7+.3*v),undefined,s>0)
    for(let i=centre+1;i<=centre+sides;i++){
      if(s>0)d.indices.push(centre,i,i+1)
      else d.indices.push(centre,i+1,i)
    }
    d.sheet(32,1,(u,v)=>curl(s*TAU*2.4*u+phase,.1+.795*u+.086*v,.024),
      (_,v)=>tint(dye,.23+.3*v),undefined,true)
  }
}

export function keepsakes(f:Fittings,id:number){
  const [dark,main,light,band,dye]=f.palette,d=f.paint
  if(id===0){
    for(let i=0;i<3;i++)scroll(d,.393+.021*sin(i*4),.355,-.172+i*.159,.409,.075,cream,i===1?dye:main,f.cloth)
    f.contact(.39,.355,-.012,.312,.346,.69)
  }else if(id===1){
    for(let i=0;i<3;i++)ledger(d,.403,.355+i*.068,.017,[main,dark,dye][i],.346,.068)
  }else if(id===2){
    for(let i=0;i<2;i++)pot(d,.4,.355,-.135+.269*i,.112,.144,i===0?main:dye,band)
  }else{
    for(let i=0;i<2;i++)scroll(d,.411-.036*i,.355,-.117+i*.231,.423,.101,i===0?main:light,band,f.cloth)
    f.contact(.396,.355,0,.318,.333,.7)
  }
}

// Nao’s ink wash survey. Contour marks and the interrupted boat route live
// on the paper itself, so the entire chart can curl around its end rollers.
function chart(){
  const sea=col(0x94d1c2),sand=col(0xffdc8e),land=col(0x66a76e),shoal=col(0xe7ffda)
  const coast=col(0x407c79),pen=col(0x774536),path=col(0xdd4d2e),c=col(0)
  const circles=[[.24,.25,.103],[.37,.298,.057],[.82,.636,.148],[.854,.36,.066],[.241,.73,.155],[.132,.661,.095]]
  return pigment(384,(u,v)=>{
    let shore=2
    for(const [a,b,r] of circles)shore=Math.min(shore,Math.hypot(u-a,(v-b)*.72)-r)
    shore+=.008*cos(u*52+v*22)+.006*cos(u*62-v*54)+.004*sin(u*151+v*33)
    const rim=Math.min(u,1-u,v,1-v)
    c.copy(sea).lerp(coast,.2+.05*sin(41*u-30*v)+.07*sin(58*v+12*u))
    if(cos(TAU*u*12)>.997||cos(TAU*v*8)>.997)c.lerp(shore>0?coast:pen,.42)
    if(shore<.034)c.copy(shoal)
    if(shore<.012)c.copy(coast)
    if(shore<.006)c.copy(sand)
    if(shore<-.012)c.copy(land).lerp(coast,.451+.22*cos(45*u+v*29))
    if(shore<-.02&&cos(145*shore)>.888)c.lerp(shoal,.52)
    if(abs(shore-.058)<.002)c.copy(shoal)
    const trail=.48+.183*sin(TAU*(u-.46))+.078*sin(2*TAU*u)
    if(u>.205&&u<.829&&abs(v-trail)<.008&&sin(161*u)>.14)c.copy(path)
    if(rim<.052)c.copy(sand)
    if(abs(rim-.039)<.003||abs(rim-.019)<.002)c.copy(pen)
    return c.multiplyScalar(.965+.047*sin(v*496)+.032*sin(u*389+v*520))
  })
}

function survey(w:World,f:Fittings){
  const d=f.paint,[dark,main,light,band,dye]=f.palette,sheet=new Draw()
  const bearing=soundings(f)
  sheet.sheet(40,4,(u,v)=>[mix(-.683,.683,u),.005+.052*Math.pow(2*u-1,14),mix(.391,-.391,v)],
    u=>tint(0xffffff,1-.23*Math.pow(2*u-1,10)))
  sheet.build(f.group,chart(),false).name='Reef survey'
  for(const s of [-1,1]){
    d.stroke([[s*.703,.058,.433],[s*.703,.058,-.433]],.057,cream,20,2)
    d.ring([s*.703,.058,.433],[0,0,1],.045,.007,0xbc6e3c,18,6)
    d.stroke([[s*.703,.058,.432],[s*.703,.058,.435]],.03,ink,12,1)
    f.contact(s*.69,0,0,.093,.486)
  }
  for(let i=0;i<2;i++)scroll(d,-1.029,0,-.266+.19*i,.417,.087,cream,i===1?dye:main)
  scroll(d,-1.055,.143,-.171,.413,.085,cream,dark)
  f.contact(-1.029,0,-.171,.292,.254,.62)
  // A raised brass compass with painted cardinal leaves and a free pointer.
  const dial=at(f.group,[0,.006,-.012]),face=new Draw()
  face.stroke([[0,0,0],[0,.087,0]],[.255,.257,.24,.25],dark,56,4)
  face.ring([0,.083,0],axis,.24,.013,band,52,7)
  face.ring([0,.087,0],axis,.142,.004,light,48,5)
  for(let i=0;i<24;i++){
    const a=i*TAU/24,mark=(r:number)=>V(sin(a)*r,.092,cos(a)*r)
    face.stroke([mark(i%3===0?.159:.201),mark(.22)],i%3===0?.008:.004,gold,5,1)
    if(i%3===0)lance(face,mark(.026),mark(.144),.022,[0,.004,0],axis,main,cream,4)
  }
  face.build(dial).name='Tide finder'
  const needle=new Draw()
  for(const s of [-1,1]){
    lance(needle,[0,.117,0],[0,.115,s*.212],.036,[0,.014,0],axis,s>0?dye:cream,s>0?0xff9b46:light)
  }
  needle.egg([0,.112,0],[.04,.032,.04],gold,16,7)
  needle.egg([0,.137,0],[.019,.016,.019],light,12,7)
  const pin=needle.build(dial)
  pin.name='Navigator’s hand'
  const turn=lever(w,dial,[0,.11,0],['Find the inlet','Find the reef'],'chime',5.1)
  return (dt:number)=>{
    const t=turn(dt)
    pin.rotation.y=-.88+2.75*t
    bearing(t)
  }
}

function quills(f:Fittings){
  const d=f.paint,[dark,main,light,band,dye]=f.palette
  pot(d,.996,0,-.214,.13,.21,main,band)
  f.contact(.996,0,-.214,.227,.23)
  for(let i=0;i<3;i++){
    const a=V(.949+.045*i,.211,-.201+.016*i),b=a.clone().add(V((i-1)*.123,.256+.045*i,.062*sin(5*i)))
    d.stroke([a,b],.013,i===1?cream:gold,7,1)
    const p=b.clone().lerp(a,.18),tip=b.clone().lerp(a,-.54)
    lance(d,p,tip,.038,[-.014,.016,.02],[0,0,1],dark,[light,cream,dye][i])
    d.stroke([p,b,tip],[.005,.003,.001],gold,5,4)
  }
  pot(d,.986,0,.152,.09,.119,dark,band)
  f.contact(.986,0,.152,.147,.16)
}

// Isao grouped one season per leaf. Tally sets, the direction of the
// watch, seals and a tide trace are printed into the page, never hovering
// geometry. Four separate leaves occupy the quarters of this ink atlas.
function watchBook(){
  const paper=col(0xffebba),line=col(0xb68b65),red=col(0xa53923),indigo=col(0x47374b),blue=col(0x396776)
  const c=col(0)
  const mat=pigment(512,(s,t)=>{
    const u=s*2%1,v=t*2%1,k=Math.floor(s*2)+Math.floor(t*2)*2
    const rim=Math.min(u,1-u,(1-v)*1.24,v*1.24)
    c.copy(paper).lerp(line,.13+.27*smooth(.074,.0,rim)+.029*sin(v*371)+.013*sin(u*208))
    if(abs(rim-.056)<.004||abs(rim-.041)<.002)c.copy(line)
    if(rim<.061)return c
    const x=u-.28,y=(v-.778)*1.279,r=Math.hypot(x,y),a=Math.atan2(y,x)
    if(abs(r-.163)<.005||abs(r-.151)<.002||abs(r-.052)<.003)c.copy(blue)
    if(r<.155&&cos(32*a)>.83&&r>.125)c.copy(indigo)
    if(r<.112&&r<.028+.079*Math.pow(cos(4*a),6))c.copy(blue)
    if(r<.14&&abs(sin(a+k*1.19))<.14)c.copy(red)
    if(v>.592&&u>.493&&u<.898){
      const crest=.716+.058*sin(u*34+k*2)+.024*cos(113*u+1.7*k)
      if(abs(v-.716)<.003||abs(v-.644)<.003||abs(v-.82)<.003)c.copy(line)
      if(abs(v-crest)<.006)c.copy(blue)
      if(v>.85&&v<.897&&cos(u*94+k)>.17)c.copy(red)
    }
    const q=(v-.076)*18,j=Math.floor(q),h=q-j
    if(j>=0&&j<9){
      if(h<.045||abs(u-.214)<.004||abs(u-.625)<.004||abs(u-.778)<.004)c.copy(line)
      if(u>.119&&u<.176&&abs(h-.48-.25*sin(u*247+j+k))<.092)c.copy(red)
      if(u>.262&&u<.587+.045*sin(j*7+k)&&h>.179&&h<.793){
        const x=(u-.262)*6.19,p=x%1
        if(p<.672&&cos(p*38.2)>.64||p<.714&&abs(p-.369+(h-.5))<.053)c.copy(indigo)
      }
      if(u>.658&&u<.744&&abs(h-.516-.21*sin(89*u+j*3+k))<.091)c.copy(blue)
      if(j>1&&u>.819&&u<.884&&abs(h-.51-.181*sin(u*112-j+k))<.091)c.copy(indigo)
      const seal=Math.hypot(u-.856,(v-.138)*1.24)
      if(abs(seal-.059)<.006||seal<.032&&cos(252*u)>.13)c.copy(red)
    }
    return c
  })
  mat.side=T.FrontSide
  return mat
}

function watch(w:World,f:Fittings){
  const d=f.paint,[dark,main,,,dye]=f.palette
  const lens=watchLight(f)
  for(let k=0;k<3;k++)ledger(d,[-1.019,-.984,-1][k],.084*k,[-.06,-.101,-.086][k],[main,dye,dark][k],.42,.084)
  f.contact(-1,0,-.086,.408,.365)
  d.beam([-.567,.025,0],[.567,.025,0],.752,.05,dye)
  d.beam([-.534,.094,0],[.534,.094,0],.707,.088,0xffdb92)
  for(let i=0;i<3;i++){
    d.beam([-.528,.065+.022*i,.354],[.528,.065+.022*i,.354],.002,.003,0xa45e37)
  }
  const stock=new Draw(),leaf=new Draw(),flex:number[]=[]
  const paper=watchBook()
  for(const s of [-1,1]){
    const left=s===-1?0:1
    stock.sheet(12,2,(u,v)=>[s*u*.527,.139,.69*(.5-v)],
      u=>tint(0xffffff,.67+.33*smooth(0,.123,u)),
      (u,v)=>[(s<0?1-u:u)*.496+left*.5+.002,.496*v+.002],s<0)
    leaf.sheet(18,8,(u,v)=>{
      flex.push(-.012*u*u,.064*sin(u*PI)+.026*u*u*v,.007*sin(u*PI))
      return [u*.527,s*.0014,.69*(.5-v)]
    },u=>tint(0xffffff,.614+.393*smooth(0,.126,u)),
      (u,v)=>[(s<0?1-u:u)*.496+left*.5+.002,.496*v+.502],s<0)
  }
  stock.build(f.group,paper,false)
  d.stroke([[0,.141,-.354],[0,.141,.354]],.008,0xbe793e,9,1)
  for(const x of [-.191,.29]){
    const end=x<0?.419:.47
    d.sheet(5,9,(u,v)=>[x+.044*(u-.5),.104-.092*v*v+.002*sin(u*PI),
      .349+(end-.349)*v+.013*sin(v*PI)],(_,v)=>v>.76&&v<.91?gold:x<0?main:dye)
  }
  for(const side of [-1,1]){
    d.beam([side*.489,.026,.376],[side*.569,.026,.376],.009,.049,gold)
    d.egg([side*.514,.03,.381],[.007,.007,.003],ink,7,4)
  }
  const pivot=at(f.group,[0,.142,0]),book=leaf.build(pivot,paper)
  book.name='Watch register'
  book.geometry.morphTargetsRelative=true
  book.geometry.morphAttributes.position=[new T.Float32BufferAttribute(flex,3)]
  book.updateMorphTargets()
  const turn=lever(w,pivot,[0,0,.065],['Turn the watch page','Turn back'],'flutter',4.91)
  // The keeper's spectacles sit folded over the stack.
  for(const s of [-1,1]){
    d.ring([-1+s*.095,.262,-.064],axis,.078,.008,ink,24,6)
    d.stroke([[-1+s*.172,.262,-.065],[-1+s*.078,.281,-.102],[-1-s*.122,.284+.007*s,-.131+s*.019]],.006,gold,6,6)
  }
  d.stroke([[-1.02,.262,-.064],[-1,.274,-.064],[-.98,.262,-.064]],.006,gold,6,6)
  return (dt:number)=>{
    const t=turn(dt)
    pivot.rotation.z=PI*t
    book.morphTargetInfluences![0]=sin(pivot.rotation.z)
    lens(smooth(.075,.972,t))
  }
}

export function sprig(d:Draw,x:number,y:number,z:number,size:number,seed:number,blossom:Hue){
  const rand=random(seed)
  for(let j=0;j<9;j++){
    const a=j*2.399+seed,h=size*(.34+.62*rand()),r=size*(.17+.38*rand())
    const tip=V(x+sin(a)*r,y+h,z+cos(a)*r)
    lance(d,[x,y,z],tip,size*(.054+rand()*.068),[.038*size*sin(a),size*.194,.038*size*cos(a)],
      [sin(a),-.11,cos(a)],0x174c4b,[0xa2cf76,0x61b286,0xe0de66][j%3])
  }
  const stem:Point=[x+.037*size,y+size,z+.063*size]
  d.stroke([[x,y,z],[x-.073*size,y+size*.47,z],stem],size*.021,0x53915b,7,6)
  for(let i=0;i<6;i++){
    const a=TAU*i/6+seed
    const dx=sin(a)*size,dz=cos(a)*size,reach=i%2?.119:.208
    const h=(i%2?.162:.041)*size
    lance(d,stem,[stem[0]+dx*reach,stem[1]+h,stem[2]+dz*reach],size*.087,
      [dx*.051,size*.041,dz*.051],axis,blossom,i%2?cream:0xffb344)
  }
  d.egg(stem,[size*.077,size*.091,size*.077],(_,v)=>tint(blossom,.648+.72*v),12,7)
  d.egg([stem[0],stem[1]+.087*size,stem[2]],[size*.046,size*.065,size*.046],0xffed91,10,6)
}

function seedlings(w:World,f:Fittings){
  const d=f.paint,[dark,main,light,band,dye]=f.palette
  d.beam([-.721,.064,0],[.721,.064,0],.722,.127,0x48282a,axis,.46)
  for(const s of [-1,1]){
    f.wood.beam([-.75,.094,s*.341],[.75,.094,s*.341],.072,.182,0xa35a36)
    f.wood.beam([.713*s,.094,-.313],[.713*s,.094,.313],.066,.182,0xc77a3a)
  }
  const shoots:T.Group[]=[],rand=random(249)
  for(let row=0;row<2;row++)for(let j=0;j<4;j++){
    const x=(j-1.5)*.331,z=(row-.5)*.306
    d.egg([x,.137,z],[.168,.049,.162],(u,v)=>tint(0x754232,.45+v*.53+.167*cos(31*u+19*v)),16,7)
    for(let i=0;i<8;i++){
      const a=TAU*rand(),r=.37+.46*rand()
      d.egg([x+r*.165*sin(a),.135+.049*Math.sqrt(1-r*r),z+r*.162*cos(a)],
        [.014,.011,.008],i%3?0x9a5940:0xe1a458,6,4)
    }
    const shoot=at(f.group,[x,.18,z]),stem=new Draw()
    sprig(stem,0,0,0,.248+.06*sin(j*1.51+row*2),301+j*11+row,[0xfd7538,0xffe675,dye][(row+j)%3])
    stem.build(shoot).name='Dewflower'
    shoots.push(shoot)
  }
  pot(d,-.996,0,-.124,.228,.312,0x23485a,gold)
  f.contact(-.996,0,-.124,.329,.311)
  d.stroke([[-.996,.208,.059],[-.996,.24,.18],[-.996,.423,.31]],[.077,.041,.059],main,12,9)
  d.ring([-.996,.43,.31],[0,.81,.59],.056,.008,gold,16,5)
  d.stroke([[-.996,.423,.31],[-.996,.43,.315]],.047,dark,16,1)
  for(const s of [-1,1]){
    d.egg([s*.645,.099,.382],[.027,.028,.012],band,10,7)
    d.beam([s*.534,.064,.383],[s*.111,.064,.383],.011,.013,dark)
    d.beam([s*.534,.093,.383],[s*.111,.093,.383],.011,.008,light)
  }
  d.egg([0,.096,.384],[.071,.07,.016],main,15,8)
  for(const s of [-1,1])lance(d,[0,.047,.401],[s*.039,.132,.401],.017,[0,.019,.002],[0,0,1],band,light,4)
  d.stroke([[-1.162,.207,-.124],[-1.173,.439,-.124],[-.996,.51,-.124],[-.82,.439,-.124],[-.834,.207,-.124]],.018,gold,8,18)
  for(const s of [-1,1]){
    pot(d,1,0,s*.19,.158,.223,s===1?dye:main,light)
    if(s===1)sprig(d,1,.223,s*.19,.303,48+s,band)
    f.contact(1,0,s*.19,.217,.217)
  }
  const dew=dewBower(f)
  const raise=lever(w,f.group,[0,.278,0],['Wake the dewflowers','Settle the flowers'],'seed',4.12)
  return (dt:number)=>{
    const t=raise(dt)
    dew(t)
    for(let i=0;i<shoots.length;i++){
      const delay=.406+.079*abs((i%4)-1.5)+.033*Math.floor(i/4)
      const lift=smooth(delay,delay+.435,t)
      shoots[i].scale.set(.521+.479*lift,.196+.804*lift,.521+.479*lift)
      shoots[i].rotation.z=.163*sin(PI*lift)*cos(i*13)
    }
  }
}

function spool(f:Fittings,x:number,z:number,h:number,dye:Hue){
  for(const y of [.014,h-.014])f.wood.stroke([[x,y-.014,z],[x,y+.014,z]],.139,0xd28746,16,1)
  f.paint.stroke([[x,.025,z],[x,h-.025,z]],.12,(_,v)=>tint(dye,.962+.136*cos(16*PI*v)),18,18)
  f.paint.ring([x,h,z],axis,.031,.009,gold,14,5)
  f.contact(x,0,z,.217,.217)
}

function sailcloth(w:World,f:Fittings){
  const d=f.paint,[dark,main,pale,band,dye]=f.palette
  const spine=.936
  for(const s of [-1,1]){
    const x=s*.643
    f.wood.beam([x,.051,-.393],[x,.051,.317],.117,.102,0x904231)
    f.wood.stroke([[x,.063,-.04],[x,.681,-.092],[x,spine,-.168],[x*1.177,1.104,-.164]],
      [.062,.044,.036,.068,.019],0xc2733d,10,11)
    d.egg([x*1.177,1.104,-.164],[.029,.034,.029],band,11,7)
    d.stroke([[x,.117,-.002],[x,.538,-.043],[x,.906,-.113]],[.007,.014,.008],band,6,9)
    d.stroke([[x,.075,.267],[x,.368,.021],[x,.538,-.068]],[.022,.017,.022],dark,8,7)
  }
  // Hand loom with two rollers, separated warp sheds and a sliding boat.
  for(const [y,z] of [[.133,-.038],[spine,-.168]]){
    f.wood.stroke([[-.746,y,z],[.746,y,z]],.056,0x89452e,14,2)
    for(const s of [-1,1])d.ring([.71*s,y,z],[1,0,0],.058,.011,gold,14,5)
  }
  // The skein on the top beam feeds the split, leaving an open shed
  // on both sides of the rail throughout the full stroke of the boat.
  d.stroke([[-.55,spine,-.168],[.55,spine,-.168]],.089,(_,v)=>tint(cream,.947+.136*cos(v*TAU*14)),14,42)
  for(const s of [-1,1])for(const x of [.419,.455,.542]){
    d.ring([s*x,spine,-.168],[1,0,0],.09,.012,x===.455?band:dye,16,5)
  }
  const wheel=V(.818,spine,-.168)
  d.stroke([[.742,spine,-.168],wheel],.035,gold,10,1)
  d.ring(wheel,[1,0,0],.146,.017,band,20,6)
  for(let i=0;i<6;i++){
    const p=wheel.clone().add(V(0,.147*sin(i*TAU/6),.147*cos(i*TAU/6)))
    d.stroke([wheel,p],.011,dark,6,1)
    if(!i)d.stroke([p,p.clone().add(V(.115,0,0))],[.017,.024,.014],gold,8,4)
  }
  for(let i=0;i<=26;i++){
    const x=(i-13)*.039,z=i%2===0?-.145:.101
    d.stroke([[x,.353,.034],[x,.438,z],[x,.591,z],[x,spine,-.08]],.005,i%4?cream:band,5,10)
  }
  // A finished section follows the lower roller out onto the desk.
  // Leave loom wood visible beyond the turned border of the cloth.
  const cloth=(u:number,v:number)=>V((u-.5)*1.052,
    .013+.337*v*v+.003*v+.014*sin(u*19+v*3)**2*(1-v),
    .034+.444*(1-v)**3+.015*sin(u*16)*v*(1-v))
  f.cloth.sheet(42,21,cloth,(u,v)=>tint(0xffffff,.828+.231*v+.107*sin(u*19+v*3)),(u,v)=>[u*2,v])
  for(const s of [0,1])d.stroke(Array.from({length:14},(_,i)=>cloth(s,i/13)),.006,dye,5,14)
  for(let j=0;j<19;j++){
    const start=cloth((j+.5)/19,0)
    d.stroke([start,start.clone().add(V(.005,-.007,.036))],[.009,.005],j%2?band:cream,5,1)
  }
  f.contact(0,0,.321,.766,.205)
  const shaft=new Draw()
  shaft.stroke([[-.23,0,0],[.23,0,0]],[.009,.061,.067,.061,.009],0xb86a3a,12,9,.73)
  shaft.stroke([[-.116,.034,.021],[.116,.034,.021]],.041,(_,v)=>tint(dye,1+.16*cos(v*TAU*9)),10,22)
  for(const s of [-1,1]){
    shaft.ring([.136*s,0,0],[1,0,0],.057,.006,gold,14,5)
    shaft.egg([.183*s,.008,.035],[.018,.018,.008],band,9,5)
  }
  shaft.stroke([[-.13,-.013,.061],[.13,-.013,.061]],.008,dark,5,1)
  // The wheeled shuttle rides a thin polished cross rail.
  f.wood.beam([-.643,.449,-.025],[.643,.449,-.025],.074,.043,0x8f4e31)
  const shuttle=shaft.build(f.group)
  shuttle.name='Boat shuttle'
  const yarn=new Draw()
  yarn.stroke([[0,0,0],[1,0,0]],.006,dye,6,1)
  const weft=yarn.build(f.group,'paint',false,true)
  weft.name='Sail thread'
  weft.position.set(-.583,.526,-.025)
  d.stroke([[-.643,.526,-.083],[-.583,.526,-.025]],.014,gold,8,1)
  for(const s of [-1,1]){
    spool(f,.974,s*.191,.313+.085*s,s===1?main:dye)
    scroll(d,-.997+s*.016,0,s*.16,.434,.126,s===1?dye:dark,band,f.cloth)
    f.contact(-.997+s*.016,0,s*.16,.287,.182,.63)
  }
  const pull=lever(w,f.group,[0,.526,0],['Pass the shuttle','Return the shuttle'],'flutter',6.72)
  return (dt:number)=>{
    const x=mix(-.352,.352,pull(dt))
    shuttle.position.set(x,.522,-.025)
    weft.scale.x=x+.365
  }
}


// Shelf of records, corked samples and cuttings on the entry side of
// the divider. Its shallow brackets sit flush against the plaster.
export function archive(f:Fittings,id:number){
  const d=f.paint,t=f.wood,[dark,main,pale,band,dye]=f.palette
  t.beam([-.744,-.037,0],[.744,-.037,0],.321,.074,0xae6536)
  for(const x of [-.579,.579]){
    t.stroke([[x,-.072,.078],[x,-.113,-.074],[x,-.248,-.144]],
      [.039,.021,.036],0x743428,8,7)
    d.egg([x,-.037,.159],[.022,.022,.013],gold,9,6)
  }
  const rand=random(512+id)
  for(let i=0;i<6;i++){
    const x=.198+i*.081,h=.31+.141*rand()
    d.beam([x,0,0],[x,h,0],.078,.239,[main,dye,dark,0x9a643b][(i+id)%4])
    for(const q of [.16,.78])d.beam([x-.037,h*q,.119],[x+.037,h*q,.119],.009,.012,band)
    d.egg([x,h*.51,.12],[.016,.022,.006],cream,7,5)
  }
  const height=.252+id*.014
  cuttings(d,-.473,0,0,.13,height,.32,f.palette,dye)
  pot(d,-.112,0,.017,.093,.151,dye,pale)
  d.stroke([[-.112,.151,.017],[-.112,.194,.017]],.052,gold,12,2)
  d.ring([-.112,.144,.017],axis,.061,.006,dark,14,5)
  f.contact(-.473,0,0,.169,.16)
  f.contact(-.112,0,.017,.129,.13)
}

// Carved shell relief above the opposite workbench. Read the household
// from across the room by the silhouette against its little enamel sky.
export function relief(f:Fittings,id:number){
  const d=f.paint,[dark,main,pale,band,dye]=f.palette
  const n=V(0,0,1)
  const loop=(z:number,rx:number,ry:number)=>Array.from({length:49},(_,i)=>V(rx*cos(i*TAU/48),ry*sin(i*TAU/48),z))
  d.stroke([[0,0,-.002],[0,0,.067]],.712,dark,48,1,.476)
  d.stroke(loop(.071,.642,.292),.015,band,6,54,1,false)
  d.stroke(loop(.069,.602,.251),.007,pale,6,54,1,false)
  // Dawn, wind and three shoals. The waves are inlaid at three depths.
  const sunX=id===1?.24:-.32
  d.egg([sunX,.067,.069],[.084,.084,.016],dye,22,8)
  for(let i=0;i<3;i++){
    const z=.069+i*.004
    d.sheet(24,1,(u,v)=>{
      const a=PI*u
      const h=.069+.048*i
      return [(u-.5)*(1.057-.11*i),-h+(v-.4)*(.028+.058*sin(a))*sin(a)+.014*sin(5*a+i),z]
    },v=>tint(i===1?main:pale,.73+.21*v))
  }
  if(id===0){
    d.stroke([[.404,.073,.071],[.329,.112,.071],[.249,.062,.071]],
      [.003,.014,.008],cream,6,5)
    for(let i=0;i<8;i++){
      const a=TAU*i/8,r=i%2?.121:.177
      lance(d,[0,.031,.07],[r*sin(a),.031+r*cos(a),.07],.029,[0,0,.014],n,i%2?pale:band,cream)
    }
  }else if(id===1){
    d.beam([-.091,-.102,.086],[-.091,.118,.086],.137,.042,cream)
    d.beam([-.091,.002,.106],[-.091,.082,.106],.144,.016,dye)
    d.beam([-.198,.118,.091],[.016,.118,.091],.043,.023,band)
    for(const s of [-1,1])lance(d,[-.091,.149,.071],[-.091+s*.289,.131,.071],.036,[0,.024,0],n,band,cream)
  }else if(id===2){
    for(let i=0;i<7;i++){
      const a=TAU*i/7
      lance(d,[.058,.026,.068],[.058+.211*sin(a),.026+.164*cos(a),.068],.048,[0,0,.042],n,dye,pale)
    }
  }else{
    for(const s of [-1,1])d.sheet(1,1,(u,v)=>[s*(.006+(.163+s*.027)*u*(1-v)),.185*v-.044*(1-v),.082],s>0?cream:pale)
    d.stroke([[-.213,-.05,.071],[0,-.128,.087],[.241,-.046,.071]],[.005,.039,.005],band,7,9)
  }
  if(id<3)d.egg([id===2?.058:id===1?-.09:0,id===1?.146:.027,.092],[.037,.037,.021],gold,12,7)
  for(const s of [-1,1])d.egg([s*.643,0,.058],[.029,.029,.022],dye,10,6)
}

export function grove(f:Fittings,id:number){
  const [dark,main,pale,band,dye]=f.palette,d=f.paint
  pot(d,0,0,0,.291,.47,main,band)
  f.contact(0,0,0,.418,.418,.57)
  for(let i=0;i<3;i++){
    const x=(i-1)*.103
    sprig(d,x,.465,0,.51+(i===1?.264:.017*i),787+id*13+i,[pale,dye,0xffd962][i])
  }
  d.ring([0,.061,0],axis,.239,.017,dark,22,6)
  for(let i=0;i<9;i++){
    const a=TAU*i/9
    d.egg([.292*sin(a),.193,.292*cos(a)],[.016,.044,.016],pale,8,5)
  }
}

export function workbench(w:World,id:number,f:Fittings){
  if(id===0)quills(f)
  return [survey,watch,seedlings,sailcloth][id](w,f)
}

// A retired spyglass, the first flower in a family of cuttings, and two
// carved models. Each rests on the same narrow windowside cabinet.
function model(f:Fittings,id:number){
  const d=f.paint,[dark,main,light,band,dye]=f.palette
  if(id===0)return miniatureMomo(f)
  if(id===1){
    const a=V(-.849,.885,.067),b=V(.199,.553,-.045),n=a.clone().sub(b).normalize()
    const ref=(v:number)=>a.clone().lerp(b,v)
    for(let i=0;i<3;i++){
      const p=i*TAU/3
      d.stroke([[-.328+.313*sin(p),.012,.312*cos(p)],[-.328,.578,0]],[.019,.039],0x834331,8,2)
      const x=-.328+.313*sin(p),z=.312*cos(p)
      d.stroke([[x,0,z],[x,.04,z]],[.034,.026],band,9,1)
    }
    d.egg([-.328,.596,0],[.123,.133,.109],gold,14,8)
    d.stroke([a,b],[.166,.145,.113,.098,.071,.067],dark,24,9)
    for(const v of [0,.084,.39,.58,.916,1])d.ring(ref(v),n,.066+.098*(1-v),.018,band,20,6)
    d.stroke([a,ref(-.018)],.133,main,22,1)
    d.ring(ref(-.017),n,.121,.006,light,20,5)
    d.egg(ref(-.018).add(V(.016,.042,.035)),[.012,.044,.036],light,10,5)
    d.egg([-.329,.603,.103],[.052,.052,.024],dark,14,8)
    d.egg([-.329,.603,.125],[.026,.026,.014],light,10,6)
    d.stroke([[-.601,.786,-.018],[-.543,.938,-.019]],.014,band,7,1)
    d.stroke([[-.699,.985,-.019],[-.33,.866,-.019]],[.033,.024,.022],main,10,3)
  }else if(id===2){
    pot(d,-.34,0,0,.354,.417,dark,band)
    for(let i=0;i<3;i++)sprig(d,-.513+i*.178,.415,0,.519+(i===1?.345:.119*i),11+i*27,[dye,0xf7ac44,light][i])
  }else{
    d.egg([-.342,.122,0],[.504,.122,.173],dark,24,10)
    d.stroke([[-.976,.284,0],[-.73,.185,0],[-.331,.143,0],[.163,.199,0],[.324,.267,0]],
      [.014,.147,.205,.103,.023],0xbd6836,12,15,.59)
    d.stroke([[-.45,.186,0],[-.45,1.044,0]],[.026,.011],gold,8,3)
    for(const s of [-1,1]){
      const tip=s<0?.415:.603,height=s<0?.596:.712
      d.sheet(10,10,(u,v)=>[-.45+s*(.013+u*tip*(1-v)),.269+v*height+.037*u,
        .123*sin(PI*u)*(1-v)],(_,v)=>v<.145?dye:s<0?light:cream)
      d.stroke([[-.45,.271,0],[-.45+s*(tip+.03),.303,0]],.012,gold,7,1)
      d.stroke([[-.45,.976,0],[-.45+s*(tip+.092),.227,0]],.004,main,5,1)
      d.stroke([[-.913,.247,.055*s],[-.71,.212,.158*s],[-.337,.185,.193*s],[.083,.203,.134*s],[.263,.245,.056*s]],.011,band,6,14)
    }
    lance(d,[-.449,1.025,0],[-.766,1.016,.017],.049,[0,.05,.014],[0,0,1],dye,band)
  }
}

// One translucent panel repeated between the six ribs. Project latitude
// back onto the height between the collars so the painted roundels don't
// stretch into ovals. The paper, foil and coloured dye dim together.
function pearlPaper(id:number){
  const [deep,sea,opal,sun,dye]=skeins[id].map(col)
  const paper=col(0xfff8db),goldLeaf=col(0xe79947),edge=col(0x9d482a)
  const c=col(0),rand=random(472+id)
  const map=pigmentMap(192,448,(u,v)=>{
    const h=.5+.616*sin(PI*(v-.5)),x=2*u-1,w=abs(x),y=(h-.524)*3.82
    const r=Math.hypot(x,y),a=Math.atan2(x,y)
    c.copy(paper).lerp(sun,.42*(w**3+.58*y*y))
    // Overlapping scales along the foot, with a second fine gilt line
    // turning up into a scalloped valance under the cap.
    const wave=h-.154-.041*cos(TAU*(2*u+.5))
    const crown=.841+.071*sin(PI*u)-h
    const seam=Math.min(wave,crown)
    if(seam<0)c.copy(sea).lerp(deep,.35+.36*cos(6*TAU*u))
    if(seam<-.058)c.copy(deep)
    c.lerp(sun,Math.max(smooth(.018,.009,abs(seam)),smooth(.011,.002,abs(seam+.056))))
    c.lerp(edge,smooth(.009,.001,Math.min(abs(seam-.017),abs(seam-.043))))
    if(abs(w-.78)+abs(y)*.372<.081)c.copy(goldLeaf)
    if(r<.736){
      c.lerp(goldLeaf,smooth(.034,.01,abs(r-.674)))
      if(r<.597)c.copy(opal).lerp(paper,.61)
      if(r<.574)c.copy(sea).lerp(deep,.33+.38*r+.14*cos(9*a)).lerp(opal,smooth(.55,.574,r))
      if(id===0){
        // Nao's fan of shell ribs radiates from a red hinge.
        const angle=Math.atan2(x,y+.29),flute=cos(18*angle)
        const rim=Math.hypot(x,y+.29)+.207*angle**2
        if(abs(angle)<1.19&&rim<.671+.036*flute)c.copy(opal).lerp(paper,.58+.36*flute)
        if(abs(angle)<1.19&&rim<.597&&flute<-.81)c.copy(goldLeaf)
        if(w+.92*abs(y+.27)<.15)c.copy(dye)
      }else if(id===1){
        // Two compass roses, offset by half a point.
        if(r*(1+1.84*abs(cos(2*a)))<.446)c.copy(opal)
        if(r*(1+1.78*abs(sin(2*a)))<.522)c.copy(x*y>0?sun:paper)
        if(r<.113)c.copy(dye)
      }else if(id===2){
        const petal=cos(5*a)
        if(r<.355-.094*petal)c.copy(opal)
        if(r<.333+.143*petal)c.copy(dye).lerp(paper,.026+.61*r*r)
        if(r<.119)c.copy(sun)
      }else{
        // A lateen sail over the two bands of Kei's woven wave mark.
        if(y>-.128&&y<.439-1.38*w&&w>.024)c.copy(x<0?dye:paper)
        if(abs(y+.221+.036*cos(9*x))<.042&&w<.41)c.copy(sun)
        if(abs(y+.341+.036*cos(9*x))<.022&&w<.297)c.copy(opal)
      }
    }
    return c.multiplyScalar((.94+.105*rand()+.027*sin(187*v+13*u))*(1-.14*w**4))
  })
  map.repeat.x=6
  map.offset.x=.5
  map.wrapT=T.ClampToEdgeWrapping
  return map
}

export function windowLamp(w:World,id:number,f:Fittings){
  const d=f.paint,[dark,main,light,band]=f.palette,x=.777
  model(f,id)
  f.contact(-.341,0,0,.806,.405,.51)
  // Yolk of a pearl lantern wrapped in six bronze petals. A local pool
  // illuminates the polished top without another global light or shadow map.
  f.contact(x,0,0,.308,.312)
  d.stroke([[x,0,0],[x,.265,0]],[.192,.191,.124,.089,.103,.169],dark,24,11)
  for(const y of [.044,.264,.711])d.ring([x,y,0],axis,y<.1?.191:.163,.015,gold,24,6)
  const crystal=new Draw()
  crystal.egg([x,.485,0],[.226,.274,.226],(u,v)=>tint(0xffffff,.783+.243*sin(v*PI)+.088*cos(6*TAU*u)),36,14)
  const lightMat=new T.MeshBasicMaterial({vertexColors:true,map:pearlPaper(id)})
  crystal.build(f.group,lightMat,false,false).name='Harbour pearl'
  for(let i=0;i<6;i++){
    const a=TAU*(i+.5)/6,p=(r:number,y:number)=>V(x+r*sin(a),y,r*cos(a))
    d.stroke([p(.149,.266),p(.212,.393),p(.225,.497),p(.208,.602),p(.146,.709)],.0095,band,6,9)
    d.egg(p(.222,.526),[.022,.029,.022],main,8,5)
    d.stroke([p(.237,.526),p(.248,.526)],.011,band,6,1)
  }
  d.stroke([[x,.71,0],[x,.863,0]],[.181,.18,.099,.061,.023],
    (u,v)=>tint(main,.83+.233*cos(6*TAU*u)+.15*v),24,7)
  d.egg([x,.866,0],[.051,.062,.051],light,12,7)
  const pool=new Draw()
  pool.sheet(32,6,(u,v)=>[x+sin(u*TAU)*.419*v,.004,cos(u*TAU)*.364*v],
    (_,v)=>tint(0xff7b23,.469*(1-smooth(.21,1,v))),undefined,true)
  pool.sheet(32,8,(u,v)=>[.601+sin(u*TAU)*.894*v,-.781,cos(u*TAU)*.761*v+.442],
    (_,v)=>tint(0xff9d4f,.133*(1-smooth(.22,1,v))),undefined,true)
  const spot=new T.MeshBasicMaterial({
    vertexColors:true,transparent:true,blending:T.AdditiveBlending,depthWrite:false
  })
  pool.build(f.group,spot,false,false)
  const off=col(0x737887),on=col(0xffefa7)
  const glow=lever(w,f.group,[x,.495,0],['Light the pearl','Dim the pearl'],'chime',7.32,'pearl')
  f.group.updateMatrix()
  const source=V(x,.485,0).applyMatrix4(f.group.matrix)
  return {source,update(dt:number){
    const power=glow(dt)
    lightMat.color.copy(off).lerp(on,power)
    spot.opacity=power
    return power
  }}
}
