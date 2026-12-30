import * as T from 'three'
import {Draw,at,col,tint,V,vec,type Point,type Hue,type Finish} from './shape.ts'
import {TAU,smooth,mix,clamp,random} from './math.ts'
import {HOME} from './map.ts'
import {stairAt,treadCount,treadRun,type Boundaries} from './walk.ts'
import {makeHelm} from './helm.ts'
import type {Gait} from './gait.ts'
import {finery} from './finery.ts'
import {growMantle} from './mantle.ts'
import {createNest} from './nest.ts'
import {lightShell,tendLight,dressLamps,chimeLight,type Course,type Lining} from './hearth.ts'
import {inlay,mullion,tideLine} from './cabincraft.ts'
import {seedcloth} from './seedcloth.ts'
import {firedWare} from './ware.ts'
import {shoreDetail} from './shore-detail.ts'
import type {World,Update} from './world.ts'

const {sin,cos,PI,abs,max,min,sqrt,exp,floor}=Math
const bark=0x71332a, beam=0x9c4b2d, cedar=0xca7037, edge=0xfcb467, rope=0xffce82
const umber=0x642e27,heart=0xb7542f,honey=0xf39c49,sap=0xffcf79,brass=0xf7b745
const boards=[0xd77c42,0xe49352,0xd88446,0xc66d37,0xd87c42,0xbf693a,0xe08a49]
const slate=[0x3b9286,0x479e8c,0x308685,0x56aa92,0x69a679,0x62b098,0x629c7c,0x3b8477,0x2e7d74]
const top=V(0,1,0),front=V(0,0,1)
const {end,deck,half}=HOME
type Knot=[number,number,number,number]
const peak=(v:number,x:number,w:number)=>exp(-((v-x)**2)/(w*w))

// Many shell surfaces close at a tip. Discard their empty half quads
// before Three builds normals, including the poles of the metal rivets.
function finish(d:Draw,parent:T.Group,material:Finish,name:string,cast=true){
  let kept=0
  const p=d.pos,index=d.indices
  for(let j=0;j<index.length;j+=3){
    const a=3*index[j],b=3*index[j+1],c=3*index[j+2]
    const ux=p[b]-p[a],uy=p[b+1]-p[a+1],uz=p[b+2]-p[a+2]
    const vx=p[c]-p[a],vy=p[c+1]-p[a+1],vz=p[c+2]-p[a+2]
    const x=uy*vz-uz*vy,y=uz*vx-ux*vz,z=ux*vy-uy*vx
    if(x*x+y*y+z*z<1e-16)continue
    index[kept++]=a/3
    index[kept++]=b/3
    index[kept++]=c/3
  }
  index.length=kept
  const mesh=d.build(parent,material,cast)
  mesh.name=name
  return mesh
}

// A raised line of spring growth occupies the two facets either side of
// a rib. Sampling their actual edges keeps the bright line seated when
// the underlying wood turns sharply or changes thickness.
function bast(g:Draw,lip:Draw,start:number,n:number,m:number,k:number,
  width:(t:number)=>number,hue:Hue,depth=.008){
  const row=(j:number)=>start+j*(n+1)+k
  const read=(i:number)=>V().fromArray(g.pos,i*3)
  for(let j=0;j<=m;j++){
    const i=row(j),c=read(i),t=j/m
    const left=read(i-1),right=read(i+1)
    const toward=read(row(min(m,j+1))).sub(read(row(max(0,j-1))))
    const normal=right.clone().sub(left).cross(toward).normalize()
    const w=width(t)
    const lift=min(depth,.191*left.distanceTo(right))*min(1,w*11)
    // Bed both margins inside the timber. The crown alone stands proud
    // of the rib, eliminating the daylight slit along a grazing view.
    const a=lip.add(c.clone().lerp(left,w).addScaledVector(normal,-.149*lift),tint(hue,.56))
    lip.add(c.addScaledVector(normal,lift),hue)
    lip.add(read(i).lerp(right,w).addScaledVector(normal,-.149*lift),tint(hue,.91))
    if(j){
      lip.quad(a-3,a-2,a+1,a)
      lip.quad(a-2,a-1,a+2,a+1)
    }
  }
}

// Sweep a fluted, flattening section through each branch. The cambium
// lies on the outer face while the foot spreads into older shellwood.
function bough(g:Draw,lip:Draw,path:Knot[],out:Point,tone:Hue,depth=.774,n=12,vein=true){
  const spline=new T.CatmullRomCurve3(path.map(([x,y,z])=>V(x,y,z)))
  const count=path.length-1,m=count*4,base=col(tone),face=vec(out).normalize()
  const last=V(),rib=V(),cross=V(),p=V(),dir=V(),q=V()
  const phase=path[0][1]*1.237+path[count][2]*1.721
  const start=g.count
  let along=0
  for(let j=0;j<=m;j++){
    const t=j/m,stage=j/4,k=min(floor(stage),count-1)
    spline.getPoint(t,p)
    spline.getTangent(t,dir)
    if(j)along+=p.distanceTo(last)
    last.copy(p)
    const f=stage-k,r=mix(path[k][3],path[k+1][3],f*(1+.55*(1-f)*(2*f-1)))
    const primary=face.clone().addScaledVector(dir,-face.dot(dir))
    if(j){
      rib.addScaledVector(dir,-dir.dot(rib)).normalize()
      if(primary.dot(rib)<0)primary.negate()
      rib.lerp(primary,.264).normalize()
    }else rib.copy(primary).normalize()
    cross.crossVectors(dir,rib)
    for(let i=0;i<=n;i++){
      const a=(i-2)/n*TAU+.196*sin(6*t+phase)+.111*cos(t*3)
      const furrow=.097*cos(4*a-.537*sin(PI*t*2))+.031*cos(7*a+phase+3*t)
      const x=sin(a)*(1+furrow),z=cos(a)*(1+furrow)
      q.copy(p).addScaledVector(rib,r*z*depth).addScaledVector(cross,r*x)
      const light=.93+1.06*furrow+.11*cos(a)+.061*sin(6*t+phase)
      const id=g.add(q,tint(base,light),along*.33+.103*phase,i/n+.031*sin(5*t+phase))
      if(i*j)g.quad(id-n-2,id-n-1,id,id-1)
    }
  }
  for(let j=1;j<n-1;j++){
    const end=start+(n+1)*m
    g.indices.push(start,start+j+1,start+j,end,end+j,end+j+1)
  }
  if(vein)bast(g,lip,start,n,m,2,t=>.013+.282*sin(PI*t)**.74,sap,.011)
}

// The saddle between two shoots is old, dense heartwood. A concave
// fan fills the fork and carries two fine rays up to the split.
function saddle(g:Draw,lip:Draw,left:Point[],right:Point[],out:Point,scoop:number,depth:number){
  const l=new T.CatmullRomCurve3(left.map(vec)),r=new T.CatmullRomCurve3(right.map(vec))
  const face=vec(out).normalize(),n=12,m=11
  const flip=r.getPoint(.5).sub(l.getPoint(.5)).cross(l.getTangent(.5)).dot(face)<0
  const point=(u:number,v:number,sign:number)=>{
    const width=sin(PI*u)
    const t=v-scoop*v*v*width
    const fold=.818+.124*cos(6*PI*u)+.059*cos(12*PI*u)
    const height=width*(.24*v+.868*sin(PI*v)**.623)*fold
    return l.getPoint(t).lerp(r.getPoint(t),flip?1-u:u).addScaledVector(face,
      depth*(sign*height+.167*width))
  }
  for(const sign of [1,-.489]){
    const start=g.sheet(n,m,(u,v)=>point(u,v,sign),
      (u,v)=>tint(sign>0?heart:bark,.85+.189*cos(u*PI*6)+.085*v),
      (u,v)=>[v*.503,u*(.183+.454*v)+.16*sin(u*PI)*v],sign<0)
    if(sign>0)for(const k of [4,8]){
      bast(g,lip,start,n,m,k,t=>.026+.176*sin(PI*t)**.79,honey)
    }
  }
  g.sheet(n,2,(u,v)=>point(u,1,1-1.489*v),(u,v)=>tint(cedar,1-.547*v))
}

// A knot is the oval end of a growing shoot. Its heart, russet rim
// and pale curl share a surface with the stem that carries it.
function knot(g:Draw,lip:Draw,centre:Point,out:Point,axis:Point,w:number,h:number,depth:number,sign:number){
  const c=vec(centre),front=vec(out).normalize(),side=vec(axis).cross(front).normalize()
  const up=front.clone().cross(side)
  const point=(a:number,r:number,raise=0)=>{
    const x=r*sin(a),y=r*cos(a)
    const z=.84-.379*r*r+.116*cos(PI*3.233*r)-.92*r**7
    return c.clone().addScaledVector(side,w*(x*(1-.262*y)+.133*y*y))
      .addScaledVector(up,h*(y+.192*y*y)).addScaledVector(front,depth*z+raise)
  }
  g.sheet(28,10,(u,v)=>point(TAU*u,v),(u,v)=>tint(
    v>.914?bark:v>.819?cedar:v>.742?edge:v>.631?beam:umber,1+.132*sin(TAU*u*3)))
  const spiral=Array.from({length:29},(_,j)=>{
    const t=j/28
    return point(sign*(t*TAU*1.347+.882),.016+.642*t,depth*.009)
  })
  lip.stroke(spiral,u=>w*(.029+.061*sin(PI*u)**.68),sap,6,30)
}

// Join two rows around the last spoke too, sharing its shading normal.
function postLoop(g:Draw,n:number){
  const row=g.count-n
  for(let j=0;j<n;j++){
    const a=row+j,b=row+(j+1)%n
    g.quad(a-n,b-n,b,a)
  }
}

// A dry cut across a young shoot. The lip turns under the shaft, and the
// rings follow an off-centre pith. A round cap with the shaft's unwrapped
// UVs would instead pull every longitudinal fibre to a single point.
function postCut(g:Draw,trim:Draw,x:number,y:number,z:number,r:number){
  const n=r>.08?20:r>.06?14:12,phase=x*3.26+z*5.19
  const rings=[
    [.848,-.005,beam],[1.14,-.005,cedar],[1.23,.001,honey],[1.173,.024,cedar],
    [1.109,.031,edge],[.994,.034,sap],[.917,.034,honey],[.664,.036,edge],
    [.473,.037,cedar],[.344,.036,honey],[.189,.036,beam]
  ]
  const ox=.104*sin(phase),oz=.093*cos(phase*1.7),u=.32+.17*cos(phase)
  const start=g.count
  for(const [radius,dy,tone] of rings){
    const row=g.count
    for(let j=0;j<n;j++){
      const a=TAU*j/n,age=min(1,radius)
      const width=radius*(1+.018*sin(3*a+phase)+.012*cos(5*a-phase))
      const dx=sin(a)*width+ox*(1-age),dz=cos(a)*width+oz*(1-age)
      g.add(V(x+dx*r,y+dy,z+dz*r),tint(tone,.947+.05*sin(2*a+phase)),
        u+dx*.069,.076+.226*width+.023*dz)
    }
    if(row>start)postLoop(g,n)
  }
  const pith=g.add(V(x+ox*r,y+.036,z+oz*r),cedar,u,.076)
  for(let j=0;j<n;j++)g.indices.push(pith-n+j,pith-n+(j+1)%n,pith)

  // Three snug turns share the creases where they press together. Tuck
  // the underside of the wrap into the post just below the cut.
  for(let i=0;i<=14;i++){
    const turn=clamp((i-1)*.25,0,3),rise=abs(sin(PI*turn))
    const wrap=i===0||i===14?.827*r:r+.003+.016*rise
    for(let j=0;j<n;j++){
      const a=TAU*j/n,twist=cos((n===12?5:6)*a-5*turn+phase)
      const h=y-.1365+.031*turn+.002*sin(2*a+.74*turn+phase)
      const dye=tint(rope,.513+rise*(.475+.083*twist)+.046*turn)
      trim.add(V(x+sin(a)*wrap,h,z+cos(a)*wrap),dye)
    }
    if(i)postLoop(trim,n)
  }
}

// Bronze shoes bed the posts into their own boards. A rolled lip seats
// the wider newels and a jade glaze turns up around the securing pin.
function postShoe(g:Draw,x:number,y:number,z:number,r:number){
  const n=r>.08?16:12
  const rows=[
    [-.012,1.09,bark],[.007,1.18,umber],[.018,1.18,brass],[.024,1.11,honey],
    [.033,1.04,0x135052],[.074,1.01,0x278e88],[.081,1.065,0x154d54],
    [.089,1.08,brass],[.097,.987,sap],[.094,.78,beam]
  ]
  const start=g.count
  for(const [h,width,dye] of rows){
    for(let i=0;i<n;i++){
      const a=TAU*i/n
      const rise=smooth(.029,.086,h)*.021*cos(a*4)
      g.add(V(x+r*width*sin(a),y+(h+rise)*r*10,z+r*width*cos(a)),tint(dye,.90+.19*cos(a*3)))
    }
    if(g.count>start+n)postLoop(g,n)
  }
  if(r>.08)g.egg([x,y+r*.59,z+r*1.01],[.021,.022,.012],sap,8,4)
}

// The two threshold boards carry the wave from the bow curtain. Keep
// the enamel below the bevel so the polished top remains bare underfoot.
function treadWave(g:Draw,y:number,z:number){
  const width=.861
  g.sheet(3,4,(u,v)=>{
    const end=u===0||u===1
    const x=(width-.058*abs(2*v-1)-(end?0:.012))*Math.sign(u-.5)
    return [x,y+.083*(v-.5),z+(end||v===0||v===1?-.002:.006)]
  },
    (_,v)=>[honey,0x124359,0x267f80,0x14475b,sap][Math.round(v*4)])
  for(const s of [-1,1]){
    g.sheet(36,2,(u,v)=>{
      const curl=cos(PI*u*6)
      return [s*(.049+.759*u),y+.016*curl+(v-.5)*.016,z+.009-.008*abs(v-.5)]
    },(_,v)=>v===.5?sap:honey,undefined,s<0)
    for(let j=0;j<3;j++){
      const x=.176+j*.253
      g.sheet(4,1,(u,v)=>[s*(x+.052*(u-.5)),y+.012+(v-.5)*.027*sin(PI*u),z+.008],sap,undefined,s<0)
    }
  }
  g.egg([0,y,z+.006],[.038,.033,.012],brass,10,4)
  g.egg([0,y,z+.013],[.024,.022,.012],0xffedbd,10,4)
}

/** A sloping gangway tied to the shell, a raised porch and a cedar-lined floor. */
function entry(room:T.Group):Lining{
  const rng=random(4050)
  const wood=new Draw(),trim=new Draw()
  const plank=()=>boards[Math.floor(rng()*boards.length)]
  // Decking, including the planks beneath the mossy eaves.
  for(let i=0;i<21;i++){
    const z=-2.38+i*.28
    const wide=z<2.49?2.733:2.61-(z-2.5)*.58
    wood.beam([-wide,-.089,z],[wide,-.089,z],.276,.173,plank(),top,.082,rng()*.006)
    for(const s of [-1,1]){
      trim.egg([s*(wide-.172),-.0005,z],[.017,.004,.018],beam,6,3)
    }
  }
  const boardsEnd=wood.count
  for(const sign of [-1,1]){
    wood.beam([sign*1.91,-.204,-2.57],[sign*1.91,-.204,3.09],.235,.188,bark)
    wood.beam([sign*1.06,-.238,-2.57],[sign*1.06,-.238,3.46],.277,.232,bark)
  }
  wood.beam([-1.219,-.19,3.37],[1.219,-.19,3.37],.21,.26,beam)
  wood.beam([-2.85,-.21,-2.35],[2.85,-.21,-2.35],.251,.26,beam)
  const n=treadCount,run=treadRun
  const step=(z:number)=>stairAt(z)-HOME.y
  for(let i=0;i<n;i++){
    const z=deck+run*(i+.5),y=step(z)
    const dye=plank(),rise=.013*rng(),marked=i===0||i===n-1
    wood.beam([-half-.061,y-.048,z],[half+.06,y-.048,z],run+.036,.112,
      (_,v,p)=>tint(dye,.87+.19*sin(PI*v)+.22*smooth(y-.036,y+.008,p.y)),top,.19,marked?0:rise)
    if(marked)treadWave(trim,y-.048,z+run*.5+.018)
    wood.beam([-half,y-.136,z+run*.28],[half,y-.136,z+run*.28],.093,.172,beam)
    for(const s of [-1,1]){
      trim.egg([s*(half-.212),y+.012,z],[.021,.007,.023],bark,7,3)
    }
  }
  function post(x:number,y:number,z:number,h:number,thick:number) {
    const end=y+h
    const s=Math.sign(x)
    const lean=s*min(.047,thick*.349)
    // A little flex at midspan, straight and snug at both bindings.
    wood.stroke([[x,y-.055,z],[x,y+.125,z],[x-lean,y+h*.506,z+.011],
      [x,end-.179,z],[x,end,z]],u=>thick*(.927+.035*cos(PI*u*2)),cedar,thick>.08?16:12,10)
    postCut(wood,trim,x,end,z,thick)
    postShoe(trim,x,y,z,thick)
  }
  for(const s of [-1,1]){
    const x=(half-.057)*s
    const e=end-.07
    // Follow the tread pitch exactly. The stringer bears against the
    // underside of each board without breaking through its upper face.
    const toe=end-.091
    wood.beam([x,-.228,deck],[x,step(toe)-.228,toe],.18,.17,bark)
    const cord:Point[]=[]
    let pin=V(x,.451,deck-.084)
    post(x,0,pin.z,.883,.097)
    cord.push(pin)
    for(const [i,r] of [[2,.064],[4,.097],[7,.064],[n-1,.097]]){
      const z=deck+run*(i+.5),y=step(z)
      post(x,y+.009,z,.874,r)
      // A short sag in each bay, through the bowed middle of each post.
      const next=V(x-.349*r*s,y+.451,z+.011)
      const mid=pin.clone().lerp(next,.5)
      mid.y-=.054
      cord.push(mid,next)
      pin=next
    }
    // The rail is a younger, polished shoot. It slips through the
    // rope bindings and turns up at the foot of the stair.
    bough(wood,trim,[[x,.592,deck-.105,.056],[x,.727,deck-.176,.072],[x,.82,deck,.079],
      [x,step(deck+.73)+.781,deck+.73,.062],[x,step(deck+1.39)+.771,deck+1.39,.069],
      [x,step(deck+2.045)+.787,deck+2.045,.066],[x,step(e)+.82,e,.072],
      [x,step(e)+.846,e+.097,.066],[x,.867+step(e),e+.151,.049],
      [x,.872+step(e),e+.183,.017]],[s*.491,1,.233],edge,.886)
    trim.stroke(cord,.028,(u,v)=>tint(rope,.84+.31*cos(TAU*(3*u-18*v))),8,64)
    for(let i=1;i<=4;i++)post((1+i*.274)*s,.0,3.28,.605,i===4?.09:.047)
    bough(wood,trim,[[s*.972,.604,3.235,.065],[s*1.257,.628,3.281,.072],
      [s*1.653,.596,3.279,.056],[s*1.982,.621,3.282,.068],[s*2.132,.588,3.241,.09],
      [s*2.277,.576,2.949,.072],[s*2.349,.601,2.783,.066],
      [s*2.428,.649,2.531,.128],[s*2.531,.79,2.427,.076]],[.14*s,1,.614],edge,.793)
    post(2.34*s,0,2.768,.624,.057)
    bough(wood,trim,[[s*2.033,-.114,3.259,.116],[s*2.199,.195,3.254,.101],
      [s*2.306,.497,2.978,.048],[s*2.359,.589,2.754,.034]],[.86*s,.08,1],cedar,.794,10)
  }
  const landing=finish(wood,room,'wood','Landing and steps')
  finish(trim,room,'paint','Bindings and stair grain')
  return {board:landing,side:4,courses:[[0,boardsEnd]]}
}
// An asymmetric ridge, pinched center and lifted eaves. Tiles, fascia,
// skylights and gables all follow this one profile.
function crest(z:number) { return .15+.13*sin(.8*z)+.325*smooth(1,3.2,z) }
const eave=(s:number,z:number)=>s*(3.45+.14*sin(z*1.22+.5*s)+.082*z)
function height(x:number,z:number){
  const center=crest(z),s=x<center?-1:1
  const a=clamp((x-center)/(eave(s,z)-center),0,1.1)
  const lift=.69*smooth(1.21,3.31,z)+.22*smooth(-1.78,-3.25,z)
  return 2.358+1.919*Math.pow(max(0,1-a*.96),1.48)+.172*Math.pow(a,6)+.086*cos(.91*z-.17)+.125*sin(PI*a*1.35+s*.1)
    +lift*(1.12-.76*a)+.057*s
}
// The two windward tips curl up just enough for the chime yokes to rock.
function upturn(s:number,z:number,u:number){
  return (s<0?.168:.064)*smooth(.779,1,u)*smooth(2.144,3.016,z)
}

// The living outer wall swells into the reveals. Each board grows more
// slowly beside a window and flows round the knots of its neighbours.
// Both sides of a seam sample the same field, including at the lintel.
function growthWall(g:Draw,side:number,a:number,b:number,upper:boolean,
  crown:(x:number)=>number,r:number,ry:number,cy:number,color:number,seed:number){
  const door=side===0,bow=side===2
  if(door&&!upper&&abs(a+b)<2*r)return
  const cols=[0,.078,.163,.347,.574,.81,.936,1]
  const rows=upper?11:7,n=cols.length-1
  for(let j=0;j<=rows;j++){
    const v=j/rows
    for(let i=0;i<=n;i++){
      const u=cols[i],s=mix(a,b,u)
      const rise=ry*sqrt(max(0,1-s*s/(r*r)))
      const y=upper?mix(cy+rise,crown(s),v):mix(-.021,door?cy:cy-rise,v)
      const height=y-cy,q=s/r
      const dist=sqrt(q*q+height*height/(ry*ry))-1
      const bend=sin(3.721*s+.678*side+y*2.019)
      const whorl=.035*bend+.014*sin(6.472*s-y*3.977+side)
      const stretch=q*(.131+.034*sin(3.912*s))*(bow?.527:1)
      const shift=whorl+stretch*peak(dist,.379,.528)
      const width=door||bow?2.683:2.3
      const quiet=smooth(0,.259,y)*smooth(0,.473,crown(s)-y)*smooth(0,.584,width-abs(s))
      const x=s+shift*quiet*smooth(.06,.366,dist)
      const ridge=(.521+.479*cos(6.381*s+side+.761*y))*peak(dist,.543,.357)
      const bevel=sin(PI*u)**.456
      const z=.061+bevel*(.027+.012*seed+.011*bend+.014*cos(u*13+y*1.62+seed*5))
        +.113*ridge*quiet+.036*peak(y,.079,.338)
      const stain=.753+.21*seed+.104*sin(3.172*y+.541*s)+.114*ridge
      const shade=i===0||i===n?.232:i===1?.599:i===n-1?.84:i===2?1.134:1
      const id=g.add(V(x,y,z),tint(color,shade*stain),y*.315+seed,
        seed+.193*u+.087*sin(3.079*s+1.637*y)+.341*shift)
      if(i*j)g.quad(id-n-2,id-n-1,id,id-1)
    }
  }
}

// A split in the left jamb has two fitted keys. Pale scar tissue is
// beginning to wrap one end of the older repair. Subdivide the jamb
// itself so the grain and repair move as a single surface.
function mend(g:Draw,start:number,stride:number){
  // Six rows along the opening, two facets across its thickness.
  const xs=[-1,-.86,-.74,-.66,-.25,-.073,0,.073,.25,.66,.74,.86,1]
  const rows=[-1.5,-1.07,-.5,-.376,-.30,-.16,0,.18,.30,.376,.5,1.04,1.5]
  const grid=Array.from({length:7},(_,j)=>[0,1,2].map(i=>{
    const id=start+j*stride+i
    const p=V().fromArray(g.pos,3*id),c=col(0).fromArray(g.colors,3*id)
    return {id,p,c,uv:new T.Vector2().fromArray(g.uv,2*id)}
  }))
  const sample=(u:number,v:number)=>{
    const i=u<0?0:1,j=floor(v),s=1+u-i,f=v-j
    const across=(k:number)=>{
      const l=grid[k][i],r=grid[k][i+1]
      return {p:l.p.clone().lerp(r.p,s),c:l.c.clone().lerp(r.c,s),uv:l.uv.clone().lerp(r.uv,s)}
    }
    const a=across(j),b=across(j+1)
    return {p:a.p.lerp(b.p,f),c:a.c.lerp(b.c,f),uv:a.uv.lerp(b.uv,f)}
  }
  let prev:number[]=[]
  for(const old of [false,true])for(const t of rows){
    if(old&&t===-1.5)continue
    const y=(old?4.5:1.5)+t
    const row=xs.map(x=>{
      const a=abs(x),j=Math.round(y)
      if(a===1||y===0||y===6)return grid[j][a===1?1+x:1].id
      // Pinch the middle of each key while the split wanders between them.
      const key=abs(t)<.5,bend=.104*sin(y*3.297+.2)+.032*sin(y*8.245)
      const crescent=old?clamp(x*2)*(.18*t-.084*t*t)*peak(t,0,.77):0
      const u=x*(old?.81:.96)+bend*(1-a)*(key?.16:1)+crescent
      const v=key?y+t*(.8*a**1.52-.47)+x*(old?.053:-.042):y
      const {p,c,uv}=sample(u,v)
      const lip=peak(a,.073,.07),cut=peak(a,0,.033)
      let height=.003*lip-.003*cut
      c.lerp(col(0xf2a15a),lip*.82).lerp(col(umber),cut*.91)
      if(key){
        const ring=max(a/.74,abs(t)/.376)
        const inset=ring<.94
        c.lerp(col(inset?(old?0xc77c3e:sap):umber),ring>1?.035:.91)
        c.multiplyScalar(inset?(.965-.33*t+.13*x):.873)
        height=inset?.0027:-.0008
      }
      const curl=old?peak(x,.74,.085)*peak(t,-.202,.69):0
      c.lerp(col(sap),curl)
      p.x+=height+.0072*curl
      p.z+=height*.36+curl*.001
      // Reuse the five original interior vertices along the split.
      const id=x===0&&y===j?grid[j][1].id:g.count
      p.toArray(g.pos,3*id)
      c.toArray(g.colors,3*id)
      uv.toArray(g.uv,2*id)
      return id
    })
    if(prev.length)for(let i=1;i<row.length;i++)g.quad(prev[i-1],prev[i],row[i],row[i-1])
    prev=row
  }
}

// One continuous rolled shell section, split into a pale inner ring,
// an iron red trough and a broader outer fan. The fan grows large enough
// above the door to take the ends of the two branches off the hind legs.
function reveal(g:Draw,lip:Draw,side:number,r:number,ry:number,cy:number){
  const door=side===0,bow=side===2
  const steps=door?70:bow?84:56
  const n=20,base=g.count,first=steps-16
  const inner=[-.109,-.121,-.101,-.048,.009,.042,.071]
  const profile=[-.098,.034,.147,.219,.256,.243,.211,.201,.231,.263,.291,
    .286,.259,.237,.251,.215,.187,.168,.171,.145,.032]
  const dye=[bark,beam,heart,cedar,edge,cedar,bark,umber,bark,beam,heart,
    cedar,heart,beam,cedar,heart,beam,bark,beam,beam,umber]
  const full=PI*r+2*cy
  for(let j=0;j<=steps;j++){
    const t=j/steps,axial=t*full-cy
    const angle=door?clamp(axial/r,0,PI):t*TAU
    const x=r*cos(angle),arch=cy+ry*sin(angle)
    const y=door?min(arch+.009,t*full-.013,(1-t)*full-.013):arch
    const normal=V(ry*cos(angle),r*sin(angle),0).normalize()
    const flare=door?peak(angle,.964,.368)+peak(angle,PI-.964,.368):0
    const shoulder=door?.246+.37*flare+.063*peak(x,.04,.386)+.101*peak(y,.113,.543):
      bow?.168+.139*cos(angle)**2+.074*peak(x,0,.773):
      .186+.176*cos(angle)**2-.049*sin(angle)+.046*sin(3*angle)
    const rib=door?.054*flare:.061*cos(angle)**2
    for(let i=0;i<=n;i++){
      const v=i/n
      const w=inner[i]??(.071+(i-6)/(n-6)*shoulder)
      const rise=smooth(.19,.489,v)*smooth(1,.713,v)
      const wave=.017*sin(4.221*x+2.918*y+.183*side+v*5)
      const z=profile[i]+rise*(rib+wave+.036*(door?peak(y,.227,.529):1))
      const tone=tint(dye[i],.959+.094*cos(y*3.13+x*2.346+v))
      const id=g.add(V(x+normal.x*w,y+normal.y*w,z),tone,
        t*(door?2.09:bow?3.37:1.82),v*.891+rise*.18*wave)
      if(i*j && !(door&&i>=2&&i<=3&&j>first&&j<=first+6))g.quad(id-n-2,id-n-1,id,id-1)
    }
  }
  if(door)mend(g,base+first*(n+1)+1,n+1)
  bast(g,lip,base,n,steps,4,t=>.406+.158*cos(TAU*4*t),sap,.011)
  bast(g,lip,base,n,steps,10,t=>.109+.281*cos(TAU*3*t)**4,honey)
  bast(g,lip,base,n,steps,14,t=>.041+.172*sin(TAU*4*t)**2,edge,.009)
  if(!door)for(let j=0;j<12;j++){
    const theta=j/12*TAU
    lip.egg([r*cos(theta),cy+ry*sin(theta),.254],[.031,.031,.014],
      (u,v)=>tint(brass,.61+.66*v+.24*cos(u*TAU)),12,6)
  }
}

function wall(room:T.Group,side:number,glint:T.Color):Lining{
  const lining:Course[]=[]
  const facade=side===0, gable=side%2===0, bow=side===2
  const angle=side*PI*.5, width=gable?2.683:2.3, z=gable?2.26:2.61
  const frame=at(room,[sin(angle)*z,0,cos(angle)*z],angle)
  const wood=new Draw(),braces=new Draw()
  const rng=random(885+side)
  const r=facade?.978:bow?1.967:.787,yc=facade?1.288:bow?1.591:1.505,ry=bow?1.097:r
  const num=gable?22:18
  const crown=(x:number)=>{
    const X=sin(angle)*z+cos(angle)*x,Z=cos(angle)*z-sin(angle)*x
    return height(X,Z)+.04
  }
  for(let i=0;i<num;i++){
    const l=mix(-width,width,i/num),h=mix(-width,width,(i+1)/num)
    const color=boards[Math.floor(rng()*boards.length)]
    const yOffset=.036*rng()-.013,phase=rng(),depth=.062+yOffset*.46
    for(const s of [-1,1]){
      growthWall(wood,side,l,h,s>0,crown,r,ry,yc,color,phase)
      const band=(u:number,v:number):Point=>{
        const x=mix(l,h,u),inCircle=abs(x)<r
        const rise=ry/r*sqrt(max(0,r*r-x*x))
        let y=s<0?mix(-.027,yc-rise,v):mix(yc+rise,crown(x),v)
        if(facade&&inCircle&&s<0)y=-.02
        return [x,y,depth]
      }
      if(facade&&s<0&&h<=r&&l>=-r)continue
      const inside=wood.count
      wood.sheet(9,1,(u,v)=>{
        const [x,y]=band(u,v) as number[]
        return [x,y,-depth]
      },u=>tint(color,1.24*(.88+.12*sin(PI*u))), (u,v)=>[(band(u,v) as number[])[1]*.34,phase+u*.172],true)
      if(abs(l)>r||s>0||!facade){
        const a=band(0,0) as number[],b=band(0,1) as number[]
        wood.beam([l,a[1],-depth],[l,b[1],-depth],.028,.028,0x714232,front,.14)
      }
      lining.push([inside,wood.count])
    }
  }
  reveal(wood,braces,side,r,ry,yc)
  // The sheltered interior retains the same hand-fitted trim.
  {
    const s=-1
    const path:Point[]=[]
    if(facade)path.push([-r,-.086,s*.104],[-r,yc,s*.104])
    const count=facade?23:46
    for(let i=facade?1:0;i<=count;i++){
      const a=i/23*PI
      path.push([-r*cos(a),yc+ry*sin(a),s*.104])
    }
    if(facade)path.push([r,-.047,s*.104])
    wood.stroke(path,.122,cedar,12,count*2+4)
    const trim=path.map(v=>{const [x,y]=v as number[];return V(x,y,s*.207)})
    braces.stroke(trim,.036,0xffcc76,8,count*2+4)
    if(!facade) {
      if(!bow)wood.ring([0,yc,s*.078],front,r+.126,.061,0x6e3f29,52,7)
    }
  }
  if(!facade){
    for(const s of [-1,1]){
      const x=s*(bow?1.629:.506)
      const post:Point[]=[[x,yc-(bow?.686:.526),0],[x*(bow?.941:.834),yc,0],[x,yc+(bow?.712:.54),0]]
      wood.stroke(post,.028,cedar,10,16)
      mullion(braces,post,bow)
    }
    if(!bow)wood.beam([-.78,yc+.21,0],[.78,yc+.21,0],.051,.054,edge,top,.19,.028)
  }
  for(const sign of [-1,1]){
    const x=sign*(width-.12)
    wood.stroke([[x,-.05,0],[x*.969,1.16,.079],[x,crown(x),.02]],.139,bark,10,12)
  }
  if(gable){
    for(const s of [-1,1]){
      const path=Array.from({length:20},(_,i)=>{
        const x=(i/19-.5)*width*2
        return V(x,crown(x)-.153,s*.135)
      })
      if(s<0){
        wood.stroke(path,.134,bark,10,32)
        braces.stroke(path.map(v=>v.clone().add(V(0,-.099,s*.083))),.028,edge,6,30)
      }else{
        bough(wood,braces,path.map(p=>[p.x,p.y,p.z,
          .076+.089*smooth(width,width-.583,abs(p.x))]),V(0,-.694,1),beam,.942,12)
      }
    }
  }
  inlay(wood,braces,side,r,ry,yc)
  if(bow){
    const tide=new Draw()
    tideLine(braces,tide,r,ry,yc)
    const vein=finish(tide,frame,'sun','Root light',false)
    if(vein.material instanceof T.MeshBasicMaterial)vein.material.color=glint
  }
  const timber=finish(wood,frame,'wood','Shellwood wall '+side)
  finish(braces,frame,'paint','Springwood reveal '+side)
  return {board:timber,side,courses:lining}
}
function roof(room:T.Group,ribs:Draw){
  const wood=new Draw(),tiles=new Draw(),band=new Draw()
  const rng=random(7319)
  const point=(s:number,u:number,z:number,lift=0)=>{
    const x=mix(crest(z),eave(s,z),u)
    return V(x,height(x,z)+lift+upturn(s,z,u),z)
  }
  for(const s of [-1,1]){
    wood.sheet(16,34,(u,v)=>point(s,u,mix(-2.29,3.126,v)),0x875438,(u,v)=>[u*1.5,v*4])
    tiles.sheet(16,34,(u,v)=>point(s,u,mix(-2.3,3.13,v),.066),0x143e43)
    // Courses start at the eave. The exposed rims have solid thickness,
    // alternating butt joints, and a curved dark lip beneath each glaze.
    const rows=9,steps=14
    for(let row=0;row<rows;row++){
      const offset=(row%2)*.5
      for(let j=0;j<steps+offset;j++){
        const index=Math.floor(rng()*slate.length)
        const color=col(slate[index]).multiplyScalar(1+.072*cos(j*1.67+row*.35))
        const up=rng()*.032,wide=.994+.033*rng(),curl=.13+rng()*.127
        const centre=j-offset+.5
        const a=clamp(.5-centre/wide),b=clamp(.5+(steps-centre)/wide)
        const tile=(u:number,v:number)=>{
          u=mix(a,b,u)
          const z=mix(-2.317,3.139,clamp((centre+wide*(u-.5))/steps))
          const lip=(1-4*(u-.5)**2)*curl
          const along=clamp((row+1.022*v+lip*v)/rows,0,1.046)
          return point(s,along,z,.081+up+.076*v+.029*sin(u*PI))
        }
        // Put the dry-brushed streak in the glaze itself. Narrow support
        // rows follow the lip, including the two half tiles at the gables.
        const streak=rng()<.87,st=streak?.13+rng()*.28:0,sw=streak?.21+rng()*.28:1
        const along=(v:number)=>v<.52?v*1.5:v<.75?.947:v<.99?.983:1
        tiles.sheet(6,6,(u,v)=>tile(u,along(v)),(u,t)=>{
          const v=along(t)
          const polish=streak&&t===5/6?.79*peak(u,st+sw*.5,.42*sw):0
          return color.clone().lerp(col(0xbcdc80),.048*v+.106*(1-row/rows))
            .multiplyScalar(.76+.25*sin(PI*u)+.082*v+polish)
        },(u,v)=>[u,along(v)])
        tiles.sheet(6,1,(u,v)=>tile(u,1).add(V(-.028*s*v,-.077*v,0)),(u,v)=>color.clone().multiplyScalar(mix(.44,.17,v)))
        if(a>0||b<1){
          const end=a>0?0:1
          tiles.sheet(1,4,(u,v)=>tile(end,v).add(V(-.022*s*u*v,-.087*u,(1-end*2)*u*.017)),0x1d5251)
        }
      }
    }
    for(let j=0;j<12;j++){
      const z=mix(-2.18,2.97,j/11)
      const pts=Array.from({length:17},(_,i)=>point(s,i/16,z,-.091))
      wood.stroke(pts,.086,j===0||j===11?beam:0xb27547,8,20)
    }
    for(const z of [-2.22,3.115]){
      const centre=Array.from({length:24},(_,i)=>point(s,i/23,z,-.04))
      wood.stroke(centre,.158,bark,10,35)
      const m=Math.sign(z)
      const sweep=Array.from({length:10},(_,i):Knot=>{
        const u=i/9,p=point(s,u,z,-.041)
        return [p.x,p.y,z+m*.111,.11+.038*cos(PI*u)**4+.009*sin(8*u)]
      })
      bough(wood,band,sweep,[0,.193,m],cedar,.868)
    }
    const outer=Array.from({length:12},(_,i):Knot=>{
      const u=i/11,q=point(s,1,mix(-2.32,3.19,u),-.067)
      return [q.x,q.y,q.z,.149+.043*cos(3*PI*u)**2+.016*peak(u,.19,.13)]
    })
    bough(wood,band,outer,[s,.136,0],heart,.951,14)
    for(const end of [-1,1]){
      const g=point(s,1,end===1?3.19:-2.32,-.067)
      wood.egg(g,[.18,.186,.147],cedar,14,7)
      if(end>0)knot(wood,band,g.clone().add(V(0,0,.149)),front,[.051*s,1,0],.134,.136,.07,s)
    }
  }
  const spine=Array.from({length:30},(_,i)=>point(1,0,mix(-2.26,3.214,i/29),.058))
  wood.stroke(spine,.179,beam,12,42)
  const hook=spine[29]
  const scroll=[spine[25],spine[28],hook,hook.clone().add(V(.134,.112,.347)),hook.clone().add(V(.314,.061,.548)),hook.clone().add(V(.393,-.154,.62)),hook.clone().add(V(.297,-.263,.685)),hook.clone().add(V(.218,-.189,.705))]
  wood.stroke(scroll,[.177,.17,.165,.153,.119,.087,.071,.014],cedar,12,30)
  band.stroke(scroll.map(v=>v.clone().add(V(.011,.096,.006))),[.099,.076,.083,.064,.04,.01,.005],0x62a978,10,30)
  for(let i=0;i<21;i++){
    const z=mix(-2.13,3.04,i/20)
    const a=point(1,0,z-.174,.113),b=point(1,0,z+.17,.105)
    tiles.stroke([a,b],[.179,.184,.199],tint(0x3f9277,.83+rng()*.32),12,2)
  }
  // Shell ribs keep the vaulted ceiling clear of the walkable chamber.
  for(const z of [-1.86,-.76,.56,1.79]){
    const frame:Point[]=[]
    for(let i=0;i<=22;i++){
      const x=(i-11)*.236
      frame.push([x,height(x,z)-.186,z])
    }
    ribs.stroke(frame,.101,0xbf8654,9,33)
    ribs.beam([-2.655,2.419,z],[2.655,2.419,z],.138,.161,0xaa6942,top,.23,.098)
  }
  finish(wood,room,'wood','Sculpted eaves')
  finish(tiles,room,'paint','Sea-glazed scales')
  finish(ribs,room,'wood','Ceiling ribs')
  finish(band,room,'paint','Polished eave ends',false)
}
// A continuous cup, folded into overlapping-looking scutes. All the
// ridges start buried in the soft belly and open out beneath the deck.
function cup(g:Draw,lip:Draw){
  const ribs=24,n=8,m=13
  const point=(a:number,u:number,t:number)=>{
    const curl=.271*sin(2*a-.467)*(1-t)**1.337
    const angle=a+curl+.036*sin(3*t+.726)*sin(5*a)
    const edge=sin(PI*u)**.571
    const swell=(.48+.52*sin(1.396*t)**.674)
    const radius=swell+.047*edge*sin(t*2.587)**.718+.013*edge*sin(PI*t)*cos(3*u*PI)
    const x=cos(angle),z=sin(angle)
    const y=-1.512+1.36*t+.174*sin(3*a+.419)*(1-t)+.071*cos(5*a)*sin(PI*t)
    // Draw inwards over the two rear hinges, leaving space beneath
    // each socket for the bowed upper limb as the feet lift.
    const Z=2.989*radius*Math.sign(z)*abs(z)**.714
    const seat=1-.577*smooth(.935,.314,t)*smooth(-1.178,-.397,Z)
    return V(2.84*radius*seat*Math.sign(x)*abs(x)**.714,y,Z)
  }
  for(let j=0;j<ribs;j++){
    const shell=(u:number,t:number)=>point(TAU*(j+u)/ribs,u,t)
    const dye=col(j%3===0?0xd27843:0xbd6138)
    // Reverse the angular direction so the flank faces outward.
    const start=g.sheet(n,m,(u,v)=>shell(1-u,v),(u,v)=>{
      const tone=col(0x7e412d).lerp(dye,smooth(.03,.73,v))
      const ridge=sin(PI*u)**.414
      return tone.multiplyScalar((.376+.654*ridge)*(.919+.133*cos(3*PI*u+v)))
    },(u,v)=>[v*.597,u*.371+j*.298])
    bast(g,lip,start,n,m,3,t=>.013+.247*sin(PI*t)**.777,honey)
    g.sheet(n,2,(u,v)=>{
      const q=shell(u,1)
      return V(q.x*(1-v*.237),-.152+.081*sin(PI*v)-.04*v,q.z*(1-.241*v))
    },bark)
  }
}

// Each side carries the same three generations of wood. A low spur
// scoops up the landing, the eldest fork carries the roof and the inner
// shoot divides again along the opening and the little lantern eye.
function forks(g:Draw,lip:Draw,s:number){
  const limb=(knots:Knot[],face:Point,dye:Hue,squash=.727,steps=12,stripe=true)=>{
    bough(g,lip,knots.map(([x,y,z,r])=>[s*x,y,z,r]),face,dye,squash,steps,stripe)
  }
  const back=V(.327*s,.008,1),side=V(s,0,.121),nose=V(.363*s,.058,-1)
  const rear=eave(s,3.074)*s
  const fan=(left:Point[],right:Point[],face:Point,notch:number,d:number)=>{
    const mirror=(p:Point)=>vec(p).multiply(V(s,1,1))
    saddle(g,lip,left.map(mirror),right.map(mirror),face,notch,d)
  }
  // Hind spur. Its return turns the blunt end of the carapace into a
  // long curving tip, then tapers into the older wood of the belly.
  limb([[1.127,-1.289,1.561,.034],[1.55,-1.324,2.238,.137],[1.913,-1.386,2.784,.183],
    [2.255,-1.312,2.946,.215],[2.477,-1.016,2.856,.218],[2.552,-.566,2.523,.164],
    [2.847,-.19,2.234,.084]],back,beam,.912)
  limb([[1.273,-1.149,1.91,.053],[1.644,-.849,2.472,.195],[1.712,-.433,2.937,.182],
    [1.623,-.198,3.247,.176],[1.23,-.167,3.376,.109],[1.048,-.161,3.346,.042]],
    V(.863*s,-.45,.43),heart,.871)
  limb([[.987,-.201,3.361,.074],[1.26,-.187,3.378,.158],[1.738,-.169,3.398,.187],
    [2.141,-.17,3.332,.201],[2.367,-.029,3.047,.181],[2.513,.277,2.535,.182],
    [2.662,.695,2.312,.131]],
    back,cedar,.813)
  fan([[2.164,-1.365,2.732],[1.831,-1.044,2.453],[1.683,-.611,2.761],[1.639,-.226,3.305]],
    [[2.213,-1.344,2.791],[2.411,-.988,2.756],[2.49,-.516,2.607],[2.316,-.124,3.058]],
    [.061*s,-.147,1],.006,.332)
  // The rear and forward hips each divide beneath the eave. The long
  // face follows the wall, its smaller branch takes the load of the curl.
  limb([[2.527,-.541,2.531,.102],[2.729,-.269,2.326,.273],[2.697,.433,2.306,.283],
    [2.638,1.202,2.342,.26],[2.771,1.868,2.456,.213],[3.206,2.264,2.839,.177],
    [rear,height(s*rear,3.074)+upturn(s,3.074,1)-.063,3.074,.122]],V(.76*s,.08,.737),heart,.871,16)
  limb([[2.687,1.179,2.348,.163],[2.482,1.855,2.357,.227],[2.178,2.412,2.391,.176],
    [1.716,2.914,2.393,.128],[1.174,height(s*1.174,2.26)-.161,2.359,.091]],
    back,beam,.792)
  limb([[2.675,1.628,2.326,.129],[2.813,2.051,2.536,.115],[3.084,2.438,2.738,.093],
    [3.227,height(3.227*s,2.723)-.092,2.723,.036]],back,cedar,.702,10,false)
  fan([[2.606,1.254,2.277],[2.474,1.884,2.361],[2.171,2.431,2.371],[1.919,2.688,2.391]],
    [[2.649,1.254,2.324],[2.769,1.873,2.444],[3.164,2.238,2.799],[rear-.119,2.424,3.037]],
    back,.286,.194)
  limb([[2.739,-.354,-2.702,.134],[2.706,.677,-2.376,.297],[2.657,1.408,-2.299,.253],
    [2.913,1.984,-2.409,.221],[3.317,2.218,-2.613,.17],[3.731,2.437,-2.797,.112]],
    V(.801*s,.18,-.761),heart,.892,16)
  limb([[2.878,.765,-2.216,.144],[2.81,1.138,-1.701,.185],[2.866,1.793,-1.345,.191],
    [3.041,2.189,-1.494,.137],[eave(s,-1.649)*s,height(eave(s,-1.649),-1.649)-.089,-1.649,.103]],
    side,beam)
  // The old shoulder plates close into the armoured tendril below the port.
  limb([[2.791,-.713,-.993,.071],[2.934,-.539,-1.013,.173],[2.993,-.343,-1.011,.17],
    [3.119,-.131,-.851,.141],[3.079,.042,-.546,.104],[3.021,.116,-.268,.04]],side,beam,.786)
  // A seam of sapwood rises from each cheek, curls over the windscreen
  // and vanishes into the shaded underside of the scaly hood.
  limb([[2.509,.611,-2.614,.169],[2.432,1.529,-2.368,.216],[2.164,2.026,-2.523,.207],
    [1.823,2.416,-2.626,.131],[1.401,2.712,-2.726,.107],[.94,2.948,-2.668,.058],
    [.671,3.227,-2.59,.021]],nose,cedar,.821)
  limb([[2.172,1.873,-2.479,.144],[2.388,2.244,-2.523,.131],[2.732,2.436,-2.492,.093],
    [3.031,2.495,-2.427,.038]],nose,beam,.737,10)
  fan([[2.651,.911,-2.316],[2.39,1.549,-2.376],[2.147,2.032,-2.491],[1.859,2.385,-2.612]],
    [[2.71,.906,-2.343],[2.715,1.548,-2.281],[2.916,1.992,-2.441],[3.433,2.192,-2.674]],
    nose,.158,.283)
  knot(g,lip,[s*2.618,1.781,-2.538],[s*.52,.118,-1],[.351*s,1,.112],.191,.272,.124,s)
  // Tuck a young curling tip over each of the two horns of the hood.
  const tip=3.997+s*.117*sin(3*s+1),rise=2.614+1.055*exp(-5.6)+.092*sin(6.4*s+.344)
  const join=height(3.13*s,-2.15)+.113
  const ledge=(z:number,d:number):Knot=>[s*eave(s,z),height(eave(s,z),z)-.026,z,d]
  limb([ledge(-.947,.057),ledge(-1.454,.111),[3.156,join,-1.922,.18],
    [3.251,join-.116,-2.136,.162],[3.476,2.327,-2.498,.082]],side,cedar,.917)
  limb([[tip+.032,rise-.068,-2.887,.077],[tip,rise,-2.906,.079],
    [tip-.079,rise+.065,-2.891,.066],[tip-.174,rise+.102,-2.863,.039],
    [tip-.193,rise+.159,-2.85,.009]],nose,cedar,.92,10)
  // The side window is a hollow in the branch. Forks nest in the
  // flutes of the reveal instead of ending against a flat pane.
  limb([[2.913,.328,1.846,.093],[2.777,.97,1.372,.196],[2.893,1.443,1.029,.148],
    [2.933,1.845,.949,.097],[2.841,2.25,.571,.061]],side,heart,.68)
  limb([[2.914,1.548,1.042,.102],[2.865,1.918,1.378,.121],[3.035,2.186,1.738,.103],
    [eave(s,1.982)*s,height(eave(s,1.982),1.982)-.113,1.982,.088]],side,cedar,.739)
  limb([[3.1,.153,-1.508,.079],[2.961,.504,-1.173,.212],[2.787,.938,-.876,.184],
    [2.919,1.292,-.957,.117],[2.913,1.64,-.984,.053]],side,beam,.645)
  // Silvered wood at the arch splits around the off-centre skylight.
  const eye=.192*s
  limb([[1.894,1.532,2.464,.057],[1.639,1.924,2.451,.125],[1.239,2.184,2.456,.132],
    [.858+.344*eye,2.45,2.482,.131],[.681+eye,2.898,2.491,.133],
    [.631+eye,3.296,2.45,.11],[.752+eye,3.71,2.393,.072],
    [1.052+eye,height(s*(1.052+eye),2.26)-.139,2.362,.039]],back,cedar,.78,14)
  limb([[1.149,2.222,2.453,.073],[1.21,2.558,2.408,.088],[1.483,2.947,2.403,.063],
    [1.767,3.041,2.337,.017]],back,heart,.69,10)
  fan([[1.712,1.891,2.472],[1.264,2.157,2.48],[.826+.344*eye,2.479,2.533],[.681+eye,2.929,2.472]],
    [[1.738,1.899,2.479],[1.422,2.17,2.482],[1.206,2.569,2.414],[1.494,2.946,2.406]],
    back,.167,.106)
  limb([[1.138,.056,2.434,.071],[1.402,.133,2.407,.124],[1.773,.309,2.396,.139],
    [2.048,.678,2.444,.136],[2.253,1.189,2.487,.061]],back,beam,.72)
}

function cradle(room:T.Group,fittings:T.Group){
  const hull=new Draw(),bands=new Draw()
  cup(hull,bands)
  for(const s of [-1,1])forks(hull,bands,s)
  knot(hull,bands,[.072,2.532,2.565],front,[.326,1,0],.129,.146,.095,1)
  // Nao's two windward chimes need to swing clear of the hood. Extend
  // their brass sockets out on short crooks and hang each mobile from
  // its new tip. The original wind and inertia integrator owns the pivots.
  for(const bell of fittings.children){
    const {x,y,z}=bell.position
    if(!(bell instanceof T.Group)||z>0||abs(x)<3)continue
    const s=Math.sign(x),X=x+.171*s,Z=z-.298
    bough(hull,bands,[[x-.068*s,y+.116,z+.047,.091],[x,y+.061,z,.086],
      [x+.069*s,y+.112,z-.153,.064],[X,y+.114,Z,.06],
      [X+.042*s,y+.185,Z-.047,.019]],[s,.271,0],cedar,.855,10)
    bands.stroke([[X,y+.118,Z],[X,y-.061,Z]],.027,brass,8,1)
    bands.ring([X,y+.046,Z],top,.032,.012,sap,10,5)
    bell.position.set(X,y-.061,Z)
  }
  finish(hull,room,'wood','Mantle forks')
  finish(bands,room,'paint','Lines of new growth',false)
}

// Train trailing growth over the curved lips, keeping each rooted tuft
// in place. The dark green stalks are batched with the mantle timber.
// Bend them with their leaves, reserving space for wind at the tips.
function trainGarden(room:T.Group){
  const X=1.324,Z=1.719,anchor=height(X,Z)+.116
  const slope=V(height(X-.04,Z)-height(X+.04,Z),.08,height(X,Z-.04)-height(X,Z+.04)).normalize()
  const tilt=new T.Quaternion().setFromUnitVectors(top,slope)
  const branch=V()
  for(const part of room.children){
    if(!(part instanceof T.Mesh))continue
    const foliage=part.name==='Garden of the carapace'
    if(!foliage&&(part.name!=='Living carapace'||part.material.name!=='wood'))continue
    const g=part.geometry as T.BufferGeometry
    const p=g.attributes.position,color=g.attributes.color
    for(let j=0;j<p.count;j++){
      if(!foliage&&color.getY(j)<=color.getX(j))continue
      const x=p.getX(j),y=p.getY(j),z=p.getZ(j)
      if(z< -2.43&&y>2){
        // The two tufts beside the lantern spread along the hood.
        // Tendrils turn toward the sea instead of dangling through it.
        const west=x<-.68,root=west?2.824:3.035
        const inward=smooth(-3.282,-2.912,z)
        const low=smooth(root+.041,root-.235,y)
        const lift=west?0:.103
        p.setXYZ(j,x,y+.118*inward+.137*low+lift,z-.165*inward-.156*low-.653*lift)
      }else if(abs(x)>2.807&&abs(z+.38)<.98&&y<.488){
        p.setX(j,x+Math.sign(x)*.337*smooth(.488,.103,y))
      }else if(y>3.659&&z>.867&&abs(x)<1.67){
        // The ridge cap is much taller than the sloping tiles. Train
        // this whole cluster down the sunny pitch. The shared sockets
        // start inside a tile, and each stalk takes its own leaves and
        // petals with it, preserving the shape of the flower in the wind.
        branch.set(x-.507,y-4.136,z-1.719)
        const shoot=foliage?1:smooth(.039,.143,branch.length())
        branch.applyQuaternion(tilt)
        p.setXYZ(j,X+branch.x,anchor+.364*shoot+branch.y,Z+branch.z)
      }else if(abs(x)>2.7&&y>2.13&&z>0&&z<1.411){
        const root=Math.sign(x)*3.145
        const shoot=foliage?1:smooth(.039,.105,Math.hypot(x-root,y-2.678,z-.716))
        p.setY(j,y-2.678+height(root,.716)+.083+.263*shoot)
      }else if(abs(x)>2.7&&y>2.327&&z>1.41){
        // Both trailing clusters hang beneath the turned-up rear eave.
        const fold=smooth(2.327,2.788,y)*smooth(2.781,1.864,z)
        p.setXYZ(j,x,y-.283*fold,z+.072*fold)
      }
    }
    g.computeVertexNormals()
  }
}

// A braided guard slides on the two existing stair posts during Nao's trip.
function passengerLine(room:T.Group){
  const d=new Draw(),span=half-.045
  for(const s of [-1,1]){
    const braid:Point[]=[]
    for(let i=0;i<=72;i++){
      const t=i/36-1,a=TAU*6*t
      braid.push([span*t,-.115*(1-t*t)+s*.011*sin(a),s*.011*cos(a)])
    }
    d.stroke(braid,.014,s<0?rope:heart,6,96)
    d.ring([s*span,0,0],top,.111,.018,brass,14,6)
  }
  d.ring([0,-.14,0],front,.041,.01,brass,12,5)
  d.egg([0,-.216,0],[.059,.065,.036],0x238684,12,6)
  d.ring([0,-.216,0],front,.06,.009,brass,16,6)
  d.egg([0,-.213,-.035],[.02,.023,.009],sap,8,4)
  return finish(d,room,'paint','Passage braid')
}

export function createCabin(w:World,bounds:Boundaries,gait?:Gait,onPassage=()=>false):Update{
  const room=at(w.root,[HOME.x,HOME.y,HOME.z],HOME.angle)
  room.name='The spiral house'
  const boards=[entry(room)]
  const braid=passengerLine(room)
  const glint=col(0xdf973a)
  for(let side=0;side<4;side++)boards.push(wall(room,side,glint))
  const glow=lightShell(boards)
  const shades=seedcloth(room,gait)
  roof(room,shades.rail)
  const fittings=new T.Group()
  const flourish=finery(w,fittings)
  cradle(room,fittings)
  chimeLight(fittings,glow)
  room.add(fittings)
  const mantle=growMantle(w,room,height)
  trainGarden(room)
  const helm=gait?makeHelm(w,room,bounds,gait):null
  const nest=createNest(w,room,bounds.furnish)
  dressLamps(room)
  firedWare(room)
  const profile=shoreDetail(room,'shell')
  let awake=0
  return (t,dt,eye)=>{
    room.position.set(HOME.x,HOME.y,HOME.z)
    room.rotation.y=HOME.angle
    braid.visible=onPassage()
    if(braid.visible)braid.position.set(0,mix(-.06,.746,smooth(0,.23,gait?.pilot.rise??0)),deck)
    profile(room.position.distanceTo(eye))
    tendLight(glow,t)
    awake=mix(awake,gait?.pilot.active?1:0,1-exp(-dt*4.36))
    const pulse=.94+.051*sin(t*1.773)
    glint.setRGB(.795-.66*awake,.397+.58*awake,.064+.823*awake).multiplyScalar(pulse)
    shades.update(t,dt)
    flourish(t,dt,eye)
    mantle(t,dt,eye)
    helm?.(t,dt,eye)
    nest(t,dt,eye)
  }
}
