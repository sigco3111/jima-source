import * as T from 'three'
import {Draw,V,at,col,material,tint,vec,type Hue,type Point} from './shape.ts'
import {TRANSFORM} from './map.ts'
import {random,smooth,TAU} from './math.ts'
import {skyPhase} from './atmosphere.ts'
import {distanceFade} from './visibility.ts'
import {LitSkyline} from './haven-distance.ts'
import type {Boundaries} from './walk.ts'
import type {Cue,Update,World} from './world.ts'

export type P=T.Vector3
export const up=V(0,1,0),face=V(0,0,1)
export const shell=0xffedbf,straw=0xf7ca80,honey=0xfab645,rose=0xe54f45,plum=0x552d3a
export const tide=0x238280,deep=0x205364,foam=0x89d7bb,clay=0xb45538,oak=0x76403a,cedar=0xce753c
const {cos,sin,PI,abs,ceil,max}=Math
export const shift=(p:P,x=0,y=0,z=0)=>V(p.x+x,p.y+y,p.z+z)
export const polar=(p:P,a:number,r:number,y=0)=>shift(p,r*sin(a),y,r*cos(a))
export const arc=(n:number,path:(u:number)=>P)=>Array.from({length:n+1},(_,i)=>path(i/n))

// Follow an already sampled edge exactly. No spline overhang at a lip,
// a rope eye or the end of a sewing needle. The UV advances in metres.
export function line(d:Draw,path:Point[],r:number,c:Hue,sides=r<.022?3:r<.045?4:6){
  const points=path.map(vec),end=points.length-1,start=d.count
  const across=V(),axis=V(),along=V(),q=V()
  let length=0
  for(let j=0;j<=end;j++){
    const p=points[j]
    along.subVectors(points[Math.min(end,j+1)],points[max(0,j-1)]).normalize()
    if(!j)across.crossVectors(along,abs(along.y)>.94?face:up).normalize()
    else{
      length+=p.distanceTo(points[j-1])
      across.addScaledVector(along,-along.dot(across)).normalize()
    }
    axis.crossVectors(along,across)
    for(let i=0;i<sides;i++){
      const a=TAU*i/sides
      q.copy(p).addScaledVector(across,cos(a)*r).addScaledVector(axis,sin(a)*r)
      const k=d.add(q,c,length*.36,i/sides),next=i===sides-1?k+1-sides:k+1
      if(j)d.quad(k-sides,next-sides,next,k)
    }
  }
  const last=start+sides*end
  for(let i=1;i<sides-1;i++)d.indices.push(start,start+i+1,start+i,last,last+i,last+i+1)
}

export function mount(parent:T.Object3D,d:Draw,finish:Parameters<Draw['build']>[1],name:string,cast=true,receive=true){
  // Folded tips and lathes share vertices at a pole. Keep the UV seam,
  // discarding the collapsed triangle before computing the normals.
  const p=d.pos,index=d.indices
  const same=(a:number,b:number)=>abs(p[a]-p[b])+abs(p[a+1]-p[b+1])+abs(p[a+2]-p[b+2])<1e-8
  let k=0
  for(let i=0;i<index.length;i+=3){
    const a=index[i],b=index[i+1],c=index[i+2]
    if(same(a*3,b*3)||same(b*3,c*3)||same(c*3,a*3))continue
    index[k++]=a;index[k++]=b;index[k++]=c
  }
  index.length=k
  const mesh=d.build(parent,finish,cast,receive)
  mesh.name=name
  d.pos.length=d.colors.length=d.uv.length=d.indices.length=0
  return mesh
}

type Motion=(time:number,calm:boolean,dusk:number)=>void
type ActionTime={id:string,start:number}
export class Court {
  root:T.Group
  detail:T.Group
  w:World
  bounds:Boundaries
  frame:ReturnType<typeof TRANSFORM>
  seed:()=>number
  time=0
  lightLift=0
  wood=new Draw()
  paint=new Draw()
  leaf=new Draw()
  fine=new Draw()
  flame=new Draw()
  halo=new Draw()
  distant=new LitSkyline()
  motion:Motion[]=[]
  timers:ActionTime[]=[]
  constructor(w:World,b:Boundaries,name:string,x:number,z:number,angle:number){
    this.w=w
    this.bounds=b
    this.frame=TRANSFORM({x,z,angle})
    this.seed=random(Math.round(x*157-z*781))
    this.root=at(w.root,[x,w.ground(x,z),z],angle)
    this.root.name=name
    this.detail=at(this.root)
  }
  block(x:number,z:number,r:number){
    this.bounds.block(...this.frame.global(x,z),r)
  }
  rail(x1:number,z1:number,x2:number,z2:number,r:number){
    const n=Math.max(1,ceil(Math.hypot(x2-x1,z2-z1)/(1.5*r)))
    for(let i=0;i<=n;i++)this.block(x1+(x2-x1)*i/n,z1+(z2-z1)*i/n,r)
  }
  // The rows of lanterns and cup lights are navigation cues at dusk.
  // Keep each one in the silhouette draw, with an eight-face crystal.
  glimmer(p:P,r:number,half:number,power:number){
    const d=this.distant
    const top=d.add(shift(p,0,half),honey),foot=d.add(shift(p,0,-half),clay)
    for(let i=0;i<4;i++)d.add(polar(p,i*PI*.5,r),straw)
    for(let i=0;i<4;i++){
      const a=foot+1+i,b=foot+1+(i+1)%4
      d.indices.push(top,a,b,foot,b,a)
    }
    d.light(top,power)
  }
  // Interactions are clocked like a bell's recoil. Returning to an
  // earlier point in the voyage also releases a latched handle.
  action(id:string,label:string,p:Point,cue:Cue,lock:number,radius=.41,reach=2.52,frontOnly=false):ActionTime{
    const anchor=at(this.root,p)
    anchor.name=label
    const state={id,start:-Infinity}
    this.timers.push(state)
    // The camera stays in the global frame. A rack behind a workbench
    // screens its tools from visitors approaching along the back wall.
    const normal=face.clone().applyQuaternion(this.root.quaternion)
    const point=anchor.getWorldPosition(V())
    this.w.addAction({anchor,label,radius,reach,
      enabled:()=>this.time-state.start>=lock&&(!frontOnly||this.w.camera.position.dot(normal)>point.dot(normal)),
      use:()=>{
        if(this.time-state.start<lock)return
        state.start=this.time
        this.w.sound(cue,point)
      }})
    this.motion.push(t=>{if(t<state.start)state.start=-Infinity})
    return state
  }
  finish(reduce:()=>boolean):Update{
    const shine=material('sun'),haze=material('sun')
    const {root,wood,paint,detail,fine,leaf,halo,flame}=this
    if(wood.count)mount(root,wood,'wood','Joined cedar')
    if(paint.count)mount(root,paint,'paint','Enamel and sailcloth')
    if(fine.count)mount(detail,fine,'paint','Beadwork and stitching',false)
    if(leaf.count)mount(root,leaf,'leaves','Folded leaves')
    if(flame.count)mount(root,flame,shine,'Firefruit',false,false)
    if(halo.count){
      haze.depthWrite=false
      haze.transparent=haze.forceSinglePass=true
      haze.blending=T.AdditiveBlending
      mount(detail,halo,haze,'Lantern warmth',false,false).renderOrder=3
    }
    const trim=distanceFade(detail,30,43)
    return (t,_dt,eye)=>{
      this.time=t
      const distance=eye.distanceTo(root.position)
      trim(distance)
      if(distance>65)return
      const dusk=smooth(.34,.91,skyPhase.value),calm=reduce()
      for(const move of this.motion)move(t,calm,dusk)
      shine.color.setScalar(.86+.14*dusk+this.lightLift+(calm?0:.015*cos(t*3.3+root.position.x)))
      haze.opacity=.083+.62*dusk+this.lightLift
    }
  }
}

// Tall flowers of hammered tin around spun glass. The two opposing
// petals stay open, leaving the light visible from the supper table.
export function lantern(h:Court,p:P,length:number,r:number,dye=rose){
  const base=shift(p,0,-length),at=(f:number)=>shift(base,0,r*f)
  if(h.distant.count)h.glimmer(base,r*1.12,r*1.46,.77)
  line(h.paint,[p,at(1.36)],.015,straw)
  const bulb=(a:number,v:number)=>polar(base,a,r*(.27+.73*sin(PI*v)**.65)*(1+.045*cos(6*a)),r*2.68*(v-.5))
  h.flame.sheet(12,6,(u,v)=>bulb(TAU*u,v),(_,v)=>col(0xf5732f).lerp(col(0xffefac),sin(PI*v)))
  for(const s of [-1,1]){
    h.paint.stroke([at(s*1.53),at(s*1.22)],[r*.2,r*.72],deep,8,1)
    h.paint.ring(at(s*1.22),up,.67*r,.076*r,honey,10,4)
    for(let j=0;j<6;j++){
      h.paint.sheet(2,3,(u,v)=>bulb(TAU*(j+u*(1-v*.92)+.46*v)/6,.5+s*(.457-v*.217)),
        (u,v)=>tint(v===1?honey:dye,.78+.21*sin(PI*u)))
    }
  }
  for(let i=0;i<6;i++)line(h.fine,arc(6,v=>bulb(i*TAU/6,v)),.008,clay)
  h.halo.sheet(12,4,(u,v)=>shift(base,3*r*v*sin(TAU*u),3*r*v*cos(TAU*u),r*.89),
    (_,v)=>tint(0xffa543,(1-v)**2))
}

export function post(h:Court,x:number,z:number,height:number,accent:number){
  const base=V(x,0,z),p=(v:number)=>shift(base,0,v)
  h.block(x,z,.214)
  line(h.distant,[p(-.08),p(height)],.146,cedar,5)
  h.wood.stroke([p(-.08),p(height*.18),p(height*.75),p(height)],[.178,.138,.121,.177],cedar,10,5)
  for(const [y,r,dy,dye] of [[.025,.228,.17,oak],[.18,.192,.18,accent],[.306,.161,.086,honey],
    [height-.34,.166,.12,accent],[height-.235,.161,.072,honey],[height-.086,.192,.154,clay]]){
    line(h.paint,[p(y-dy*.5),p(y+dy*.5)],r,dye,10)
  }
  for(let i=0;i<4;i++){
    const a=i*PI*.5
    h.fine.sheet(4,6,(u,v)=>polar(base,a+(u-.5)*.994*sin(PI*v)**.68,.145-.013*v,.34+.461*v),
      u=>u<.5?honey:straw)
  }
}

export function bench(h:Court,x:number,z:number,width:number,height:number,colour:number){
  const end=width*.5-.135
  h.rail(x-end,z,x+end,z,.226)
  for(const s of [-1,1]){
    const a=x+end*s
    for(const t of [-1,1]){
      const b=z+t*.123
      h.wood.beam([a+s*.051,-.017,b+t*.041],[a,height-.08,b],.084,.083,oak)
    }
    h.wood.beam([a,height-.103,z-.207],[a,height-.103,z+.207],.113,.1,cedar)
    h.wood.beam([x-width*.5,height-.044,z+s*.1],[x+width*.5,height-.044,z+s*.1],.196,.087,cedar)
  }
  h.wood.beam([x-end,height*.397,z],[x+end,height*.397,z],.063,.078,clay)
  h.paint.beam([x-end,height+.032,z],[x+end,height+.032,z],.35,.075,colour,up,.54)
  for(const s of [-1,1]){
    const a=x+s*(end-.087)
    h.fine.beam([a-.019,height+.034,z],[a+.019,height+.034,z],.36,.081,straw,up,.76)
  }
}
