import {fitNormals} from './fit-normals.ts'
import {cardRows,drawCards,cardFrame,paintCard,featheredPart,escapingLocks,wornGroom,hasGroom} from './hair-cards.ts'
import type {Card} from './hair-guide.ts'
import * as T from 'three'
import {Draw, material, V} from './shape.ts'
import {clamp, smooth, TAU, mix} from './math.ts'
import {lightDirection, skyPhase} from './atmosphere.ts'
import {adjustableHair} from './recipe.ts'


/** Signed controls, from minus one to one. Zero preserves the original cut.
 * A zero fringe selector follows the chosen haircut. */
export type HairShape = {
  fringe?:number
  length?:number
  sweep?:number
  wave?:number
  bangs?:number
  outfit?:number
  accessory?:number
  body?:number
  build?:number
  shoulders?:number
}

type Point = [number,number,number]
type Brush = {
  face?:Point
  twist?:number
  bias?:number
  light?:number
  wind?:number
  fine?:boolean
  ribbon?:number
  pony?:number
  pin?:boolean
  tilt?:number
}
const {sin,cos,pow,exp,abs,max,min,sqrt} = Math
const centre = V(0,176,-10)

// Bake proximity once in portrait space. Each section deposits soft balls
// just inside its surface. Sampling beyond the surface darkens the valley
// where one lock rolls over the next. No screen-space noise or lookup texture.
class Cover {
  // Accommodate even a long pony at full sweep. The outer two cells
  // are unused border, so interpolation at the crop stays continuous.
  static readonly W=120
  static readonly H=92
  static readonly L=96
  static readonly D=Cover.W*Cover.H
  private data=new Uint8Array(Cover.D*Cover.L)

  add(x:number,y:number,z:number,r:number){
    const {W,D}=Cover
    if(r<3)return
    x=x/8+57
    y=y/8+31
    z=z/8+65
    r=r/8
    const h=r+1.5
    const loX=max(0,Math.ceil(x-h)),hiX=min(W-1,x+h)
    const loY=max(0,Math.ceil(y-h)),hiY=min(Cover.H-1,y+h)
    for(let k=max(0,Math.ceil(z-h));k<=min(Cover.L-1,z+h);k++){
      const dz=(k-z)*(k-z)
      for(let j=loY;j<=hiY;j++){
        const dy=(j-y)*(j-y)+dz
        for(let i=loX;i<=hiX;i++){
          const v=1-(sqrt((i-x)*(i-x)+dy)-r+.43)*.58
          const a=k*D+j*W+i
          this.data[a]=max(this.data[a],min(255,v*255))
        }
      }
    }
  }

  private sample(x:number,y:number,z:number){
    const {W,D}=Cover
    x=clamp(x/8+57,0,W-1.01)
    y=clamp(y/8+31,0,Cover.H-1.01)
    z=clamp(z/8+65,0,Cover.L-1.01)
    const i=x|0,j=y|0,k=z|0,a=i+j*W+k*D
    const u=x-i,v=y-j,w=z-k,s=this.data
    return mix(
      mix(mix(s[a],s[a+1],u),mix(s[a+W],s[a+W+1],u),v),
      mix(mix(s[a+D],s[a+D+1],u),mix(s[a+D+W],s[a+D+W+1],u),v),w)/255
  }

  shade(g:T.BufferGeometry,values:number[]){
    const p=g.attributes.position,n=g.attributes.normal
    for(let i=0;i<p.count;i++){
      const x=p.getX(i),y=p.getY(i),z=p.getZ(i),a=n.getX(i),b=n.getY(i),c=n.getZ(i)
      const near=this.sample(x+a*6,y+b*6,z+c*6)
      const ambient=this.sample(x+a*17,y+b*17,z+c*17)
      const top=this.sample(x+a*13,y+b*13+17,z+c*13)
      values[i*4+2]=1-.45*near-.32*ambient-.23*top
    }
  }
}

// All guides live in the millimetre space of the portrait. The width and roll
// of a lock are independent of its path. A transported frame avoids sudden
// rotations where the loose tips turn back towards the parting.
class Pattern {
  readonly cut:number
  readonly bangs:number
  readonly settings:HairShape
  readonly browOffset:number
  fringeMode=false
  constructor(cut:number,shape:HairShape,faceID:number){
    this.settings=shape
    this.cut=cut
    this.bangs=shape.bangs && (adjustableHair.includes(shape.bangs)||hasGroom(shape.bangs))?shape.bangs:cut
    this.browOffset=faceID===1?9:faceID===5?4:faceID===3?3:0
  }

  // Move guide centres before remeshing. The lock's normal, tangent and
  // contact shading therefore follow the new bend. The first point
  // and tie remain pinned. A single movement is shared across the hem.
  private guide(points:Point[],opts:Brush):T.Vector3[]{
    const {fringe=0,length=0,wave=0,sweep=0}=this.settings
    const f=clamp(fringe,-1,1),l=clamp(length,-1,1),s=clamp(sweep,-1,1),w=clamp(wave,-1,1)
    const [tipX,tipY,tipZ]=points[points.length-1]
    const fringeLock=this.fringeMode && tipZ>50 && abs(tipX)<147 && tipY<270
    const free=this.cut===8 && tipZ< -190 && tipY<297
    const jaw=tipZ>25 && abs(tipX)<138 && tipY<155
    const theta=Math.atan2(tipX,-tipZ)
    const seed=sin(theta*7.+tipY*.009)
    const strength=clamp((opts.wind??.48)*1.5,.27,1)
    return points.map(([x,y,z],i)=>{
      const p=V(x,y,z)
      if(!i||opts.pin)return p
      const t=i/(points.length-1),fall=smooth(.19,1,t)
      if(fringeLock||jaw){
        const bend=jaw?.61:.96
        const shift=fall*bend
        const lift=f*(jaw?23:f<0?34:24)
        p.y-=shift*lift
        p.z+=shift*(this.browOffset+max(0,f)*6+9*w*sin(t*8.4+seed))
        p.x+=shift*(s*(jaw?6:23)+w*11*sin(t*7+seed*1.1))
        if(jaw){
          const edge=abs(x)
          p.x+=Math.sign(x)*shift*max(0.,104-edge+this.browOffset)
          p.z+=shift*8.
          const ear=smooth(63,102,abs(p.x))*smooth(192,143,p.y)*smooth(46,111,p.y)
          p.z+=ear*max(0.,55-p.z)
        }
        return p
      }
      const swing=fall*strength
      const lift=smooth(259,105,tipY)
      const flare=lift*fall*(free?19:l>0?35:23)*l
      const tilt=sin(theta*1.5)+.6*seed
      p.x+=flare*sin(theta)
      p.z-=flare*cos(theta)
      p.y-=lift*fall*l*(l>0?(free?143:24):free?105:62)
      if(free)p.z-=fall*(17+32*max(l,0))
      p.x+=swing*(s*(free?92:48)+w*17*sin(8.8*t+tilt))
      p.z+=swing*(s*x*.113+w*15*sin(8*t+seed*2))
      p.y+=swing*(s*x*.075+w*(21.*(1.-lift)+13.*sin(8*t+tilt)))
      return p
    })
  }

  trace(points:Point[],opts:Brush,rows:number,
        emit:(j:number,u:number,p:T.Vector3,tangent:T.Vector3,side:T.Vector3,facing:T.Vector3)=>void){
    const {face,twist=0}=opts
    const curve=new T.CatmullRomCurve3(this.guide(points,opts))
    curve.arcLengthDivisions=70
    const tangent=V(),facing=V(),side=V(),previous=V()
    const arc=new T.Quaternion()
    for(let j=0;j<=rows;j++){
      const u=j/rows
      const p=curve.getPointAt(u)
      curve.getTangentAt(u,tangent)
      if(j===0){
        facing.copy(face?V(...face):p.clone().sub(centre)).normalize()
        side.crossVectors(tangent,facing)
        if(side.lengthSq()<.01)side.crossVectors(tangent,V(1,0,0))
        side.normalize()
      }else{
        side.applyQuaternion(arc.setFromUnitVectors(previous,tangent))
        side.applyAxisAngle(tangent,twist/rows)
      }
      previous.copy(tangent)
      facing.crossVectors(side,tangent).normalize()
      emit(j,u,p,tangent,side,facing)
    }
  }

  clearance(x:number,y:number,z:number){
    if(y>100)return 100
    const r=Math.hypot(x,z)
    const edge=this.settings.outfit===7?55:18
    const hood=edge*smooth(94,151,r)
    return y-hood+max(0,r-238)*.87+smooth(-215,-264,z)*236
  }
}

function raise(distance:number){
  return distance>43?0:(sqrt(distance*distance+152)-distance)*.5*smooth(43,13,distance)
}

type Stroke = {
  points:Point[]
  opts:Brush
  n:number
  rows:number
  start:number
  fringe:boolean
  radius:Float32Array
}

// Keep only control polygons and the two transverse radii for dragging.
// This refits the actual triangle mesh, reusing previous ambient values.
// The editor reconstructs ambient contact and wind weights on release.
function adjust(strokes:Stroke[],panels:Leaf[],g:T.BufferGeometry,cut:number,faceID:number,socket:HairShape,refit=false){
  const {outfit,body,build,shoulders}=socket
  const position=g.attributes.position,direction=g.attributes.direction
  return (look:HairShape)=>{
    const fit=new Pattern(cut,{body,build,shoulders,...look,outfit},faceID)
    if(cut===11){
      let index=0
      canopy(fit,(p,d)=>{
        position.setXYZ(index,p.x*.001,p.y*.001,p.z*.001)
        direction.setXYZ(index,d.x,d.y,d.z)
        index++
      })
    }
    for(const {points,opts,n,rows,start,fringe,radius} of strokes){
      if(opts.pin)continue
      fit.fringeMode=fringe
      let index=start
      fit.trace(points,opts,rows,(j,_u,p,tangent,side,facing)=>{
        const count=j===0||j===rows?1:n
        for(let i=0;i<count;i++,index++){
          const offset=(index-start)*2,a=radius[offset],b=radius[offset+1]
          const x=p.x+side.x*a+facing.x*b
          let y=p.y+side.y*a+facing.y*b
          const z=p.z+side.z*a+facing.z*b
          y+=raise(fit.clearance(x,y,z))
          position.setXYZ(index,.001*x,.001*y,.001*z)
          direction.setXYZ(index,tangent.x,tangent.y,tangent.z)
        }
      })
    }
    for(const leaf of panels){
      const {profile,rows,n}=leaf
      if(!profile)continue
      let index=leaf.start,k=0
      lay(leaf,fit,(p,d,w,f,j)=>{
        const count=!j||j===rows?1:n
        for(let i=0;i<count;i++,index++){
          const x=profile[k++],z=profile[k++]
          position.setXYZ(index,
            .001*(p.x+w.x*x+f.x*z),
            .001*(p.y+w.y*x+f.y*z),
            .001*(p.z+w.z*x+f.z*z))
          direction.setXYZ(index,d.x,d.y,d.z)
        }
      })
    }
    position.needsUpdate=true
    direction.needsUpdate=true
    // The second socket fits the sculpted skull before updating normals.
    if(!refit)fitNormals(g)
  }
}

class Groom extends Pattern {
  readonly deck=wornGroom(this.cut,this.bangs)
  detail=false
  world=false
  d=new Draw()
  cover=new Cover()
  fibre:number[]=[]
  meta:number[]=[]
  curl:number[]=[]
  flick:number[]=[]
  tail:number[]=[]
  private relief:number[]=[]
  strokes:Stroke[]=[]

  // A standing collar pushes loose hair up within its annulus. At a
  // backwards tilt, the relief morph raises just the ends below the ears.
  private collar(){
    const a=this.d.pos
    for(let i=0;i<a.length;i+=3){
      const x=a[i],z=a[i+2],y=a[i+1]
      if(abs(this.meta[(i/3)*4+1])>=1000){
        this.relief.push(0,0,0)
        continue
      }
      const d=this.clearance(x,y,z)
      a[i+1]+=raise(d)
      const weight=smooth(142,49,a[i+1])*smooth(-44,-122,z)
      const guard=smooth(53,4,d)
      for (const mode of [this.curl,this.flick,this.tail]) mode[i+1]*=1-.78*guard
      this.relief.push(0,-z*.00109*weight,min(0,y)*.00105*weight)
    }
  }

  private section=0
  private vertex(p:T.Vector3, t:T.Vector3, rgb:T.Color, across:number, above:number, u:number, id:number,
                 flex=0, delay=0, occlusion=1, ring=0){
    const i=this.d.add(p,rgb,across,above)
    this.fibre.push(t.x,t.y,t.z)
    this.meta.push(u,id,occlusion,ring)
    const x=p.x*.004,z=p.z*.004
    const sa=sin(delay),ca=cos(delay)
    // Pinned roots, a loose translation and two phases of a rolling curl.
    // The morphs also drive the depth pass. A displaced mesh casts its own shadow.
    this.curl.push(flex*(.018-.012*z),flex*(.004+.009*x),flex*(-.026*x))
    this.flick.push(.012*flex*ca,.009*flex*sa,.011*flex*ca)
    this.tail.push(.012*flex*sa,-.009*flex*ca,.011*flex*sa)
    return i
  }
  private link(previous:number,current:number,n:number){
    for(let j=0;j<n;j++){
      const k=(j+1)%n
      this.d.quad(previous+j,previous+k,current+k,current+j)
    }
  }
  private seal(start:number,pole:number,n:number,flip=false){
    for(let j=0;j<n;j++){
      const a=start+j,b=start+(j+1)%n
      this.d.indices.push(pole,flip?b:a,flip?a:b)
    }
  }

  // A base following the skull. The two cutaways leave enough space for
  // the shell of the ear. Close the pole explicitly for smooth light.
  foundation(){
    if(this.cut===5||this.cut===6||this.cut>=10){
      const dye=new T.Color()
      canopy(this,(p,flow,x,u,light,flex)=>{
        this.vertex(p,flow,dye.setScalar(light),x,1,u,1000,.27*flex,-3*u,1,23)
      })
      for(let j=1;j<combRows;j++)this.link((j-1)*combN,j*combN,combN)
      const pole=this.vertex(V(this.cut===11?-17:0,this.cut===11?329:327,-11),
        V(0,0,1),dye.setScalar(.59),0,1,0,1000,0,0,1,19)
      this.seal(combN*(combRows-1),pole,combN)
      const inside=this.vertex(V(0,174,-9),V(0,0,-1),dye.setScalar(.43),0,1,1,1000)
      this.seal(0,inside,combN,true)
      return
    }
    const n=72,rows=18,start=this.d.count
    for(let j=0;j<rows;j++){
      const q=j/rows
      for(let i=0;i<n;i++){
        const a=i/n*TAU,f=cos(a),x=sin(a)
        const ear=exp(-pow((f-.10)/.21,2))
        const line=72+166*smooth(-.52,.94,f)+19*ear+5.6*sin(5*a)+26*smooth(.61,.98,f)
        const b=mix(Math.asin((line-176)/152),TAU*.25,q),s=sin(b),c=cos(b)
        const r=c*(1+.018*sin(11*a-1.4*b)-(.105+.063*ear)*(1-smooth(0,.14,q)))
        const p=V(124*x*r,176+152*s,-10+(f>0?150:148)*r*f)
        const flow=V(x*s,-c,f*s).normalize()
        const fill=new T.Color().setScalar(.63+.21*q)
        this.vertex(p,flow,fill,0,1,q,0)
      }
      if(j)this.link(start+(j-1)*n,start+j*n,n)
    }
    const pole=this.vertex(V(0,328,-10),V(0,0,1),new T.Color().setScalar(.65),0,1,1,0)
    this.seal(start+n*(rows-1),pole,n)
    const inner=this.vertex(V(0,174,-9),V(0,0,-1),new T.Color().setScalar(.43),0,1,0,0)
    this.seal(start,inner,n,true)
  }

  lock(points:Point[],width:number,thickness:number,opts:Brush={}){
    const {wind=.48,light=1,bias=.38,fine=false,tilt=0}=opts
    const id=++this.section, seed=id*43.271
    const fabric=opts.ribbon
    if(fabric&&this.settings.outfit===5)return
    const n=this.world?(fine?6:width>27?12:10):
      this.detail?(fine?10:width>27?24:18):(fine?8:width>27?16:12)
    const steps=this.world?4:this.detail?(fine?7:8):(fine?5.75:4.78)
    const rows=Math.max(9,Math.ceil((points.length-1)*steps))
    const phase=sin(seed)*.69+cos(seed*.308)*.46
    let first=0,last=0
    const start=this.d.count
    const radius=new Float32Array(2*(2+(rows-1)*n))
    if(!opts.pin||this.detail)
      this.strokes.push({points,opts,n,rows,start,fringe:this.fringeMode,radius})
    this.trace(points,opts,rows,(j,u,p,tangent,side,facing)=>{
      const size=u<bias?.092+.908*pow(sin(.25*TAU*u/bias),.91):
          pow(cos((u-bias)*.25*TAU/(1-bias)),fine?1.3:1.43)
      const fold=.138*sin(4.52*u+1.7*phase)+.023*sin(12*u+3*phase)
      const windScale=this.cut===8?1+.7*smooth(-201,-345,p.z):1
      const wave=windScale*wind*pow(smooth(.18,1,u),1.23)
      const delay=.92*phase-3.68*u+sin(p.x*.007)*.38
      const value=light*(.715+.285*smooth(.02,.315,u))*(1-.145*smooth(.67,1,u))
      const tone=new T.Color().setScalar(value)
      if(j===0||j===rows){
        const pole=this.vertex(p,tangent,fabric?new T.Color(fabric):tone,0,0,u,fabric?-id:id,wave,delay)
        if(j===0)first=pole
        else this.seal(last,pole,n)
        return
      }
      const step=this.d.count
      const major=width*size,minor=thickness*pow(size,.81)
      const w=max(major,minor),h=min(major,minor)
      const axis=major>minor?side:facing
      const k=w-h*.64
      this.cover.add(p.x,p.y,p.z,h*.978)
      for(const sign of [-1,1]){
        this.cover.add(p.x+axis.x*k*sign,p.y+axis.y*k*sign,p.z+axis.z*k*sign,h*.647)
      }
      for(let i=0;i<n;i++){
        const a=TAU*i/n
        const x=sin(a),z=cos(a)
        const surface=x+fold+.066*cos(seed*.641+u*5.6)
        const crest=fine?1:
          1-.137*exp(-pow((surface-.317-.18*phase)*6.9,2))
              -.082*exp(-pow((surface+.534+.11*phase)*7,2))+.025*sin(7*surface+seed)
        const scale=pow(size,.838)*(1-.16*smooth(.31,.92,u))
        const offset=(this.d.count-start)*2
        const across=radius[offset]=x*width*size*(1+tilt*z+.14*phase*x)
        const above=radius[offset+1]=thickness*scale*z*crest
        const point=p.clone().addScaledVector(side,across).addScaledVector(facing,above)
        const pigment=fabric?new T.Color(fabric).multiplyScalar(.7+.32*max(z,0)):tone
        this.vertex(point,tangent,pigment,x,z,u,fabric?-id:id,wave,delay,1.,width*size)
      }
      if(j===1)this.seal(step,first,n,true)
      else this.link(last,step,n)
      last=step
    })
  }
  leaves:Leaf[]=[]
  panel(family:Family,guide:Station[],options:Style={}){
    const seed=++this.section+1000
    if(family==='bow'&&this.settings.outfit===5)return
    const facial=hairline(family)
    // Distant cuts retain all guides and the same pattern, including
    // pinned controls. Spend the extra rings on close facial features.
    const fine=options.fine,knot=family==='bow'
    // Many shorter locks in this cut. Broad tucked roots sit entirely
    // under the loose ridges, so they don't need a portrait's density.
    const cove=this.cut===6,under=family==='part'&&(cove||options.under)
    const veil=this.cut>=13
    const n=options.plait?(this.world?fine?6:8:fine?8:14):veil?(this.world?(fine?6:facial?12:family==='part'?6:8):fine?10:facial?22:family==='part'?14:16):
      under?(this.world?8:12):cove&&this.world?(fine?6:facial?12:8):
      cove&&this.detail?(fine?10:facial?24:18):
      this.world?(fine?6:facial?14:knot?8:10):
      this.detail?(fine?10:facial?28:knot?16:20):(fine?8:facial?20:12)
    const steps=options.plait?(this.world?3:5):veil?(this.world?(facial?5:family==='veil'?3:4):fine?7:facial?9:family==='part'?7:6):
      under?(this.world?3:5):cove&&this.world?(facial&&!fine?5:4):
      cove&&this.detail?(fine?7:facial?9:8):this.world?(fine?4:facial?6:4):
      this.detail?(fine?8:family==='twin'?7:facial?10:knot?7:8):
      (fine?6:family==='twin'?4:facial?8:5)
    const rows=options.card?cardRows(options.card,this.world,facial):(guide.length-1)*steps
    const start=this.d.count
    const leaf:Leaf={family,guide,options,n,rows,start,seed}
    // Match the roll per guide interval at both sampling rates.
    if(this.detail)leaf.steer=1-pow(.659,(fine?9:family==='twin'?7:facial?13:10)/steps)
    if(family!=='part'&&family!=='bow')leaf.profile=new Float32Array(2*(2+n*(rows-1)))
    this.leaves.push(leaf)
    const {wind=.35,light=1,trim}=options
    const colour=trim?new T.Color(trim):new T.Color(1,1,1)
    const tone=new T.Color()
    const paint=options.card&&paintCard(options.card)
    const phase=sin(seed*1.14)
    stamp(leaf,this,(p,d,x,z,j,u,r)=>{
      const shade=(.724+.276*smooth(.034,.28,u))*(1.-.179*abs(x)**3)
      const gain=light*(trim?.82+.18*z:shade)
      const sail=family==='twin'?1+1.13*smooth(-37,-673,p.y):family==='veil'?1+.42*smooth(-37,-294,p.y):1
      const loose=family==='sprig'||family==='fringe'||family==='cheek'
      const flutter=loose&&this.detail?1+.14*cos(4.91*phase)+.27*smooth(.56,.96,u):1
      const wave=wind*sail*flutter*pow(smooth(.125,1,u),1.49)
      const delay=(drapes(family)?.24:.71)*phase-3.14*u+.002*p.x-
        (loose&&this.detail?.89*u*u*(1+.61*sin(seed*3.36)):0)
      this.vertex(p,d,tone.copy(paint?paint(u):colour).multiplyScalar(gain),x,z,u,trim?-seed:seed,wave,delay,1,r)
    },this.cover)
    this.seal(start+1,start,n,true)
    for(let j=1;j<rows-1;j++)this.link(start+1+(j-1)*n,start+1+j*n,n)
    this.seal(start+1+(rows-2)*n,this.d.count-1,n)
  }

  // A red folded ribbon fastens the gathered hair above the ponytail.
  // Each wrap is a sealed torus in the same mesh and colour pass.
  tie(){
    if(this.settings.outfit===5){this.section+=3;return}
    const n=48,m=12
    const axis=V(.233,.22,-1).normalize()
    const side=V().crossVectors(V(0,1,0),axis).normalize()
    const up=V().crossVectors(axis,side).normalize()
    const crown=V(23,299,-146)
    for(const [offset,r,thick,tint] of [[0,43,11,0xc83c30],[-10,46,3.7,0xffbd54],[11,44,5.4,0xf66037]]){
      const id=++this.section,start=this.d.count
      for(let j=0;j<n;j++){
        const a=TAU*j/n,A=cos(a),B=sin(a)
        const tangent=up.clone().multiplyScalar(A).addScaledVector(side,-B)
        for(let i=0;i<m;i++){
          const b=TAU*i/m,c=cos(b),s=sin(b)
          const radius=r+thick*c+1.5*sin(3*a+.5)
          const p=crown.clone().addScaledVector(side,A*radius)
            .addScaledVector(up,B*radius*1.019).addScaledVector(axis,offset+s*thick*1.4)
          const dye=new T.Color(tint).multiplyScalar(.78+.19*c+.06*B)
          this.vertex(p,tangent,dye,s,c,j/n,-id)
        }
        if(j)this.link(start+(j-1)*m,start+j*m,m)
      }
      this.link(start+(n-1)*m,start,m)
    }
  }

  finish(){
    this.collar()
    const g=this.d.geometry()
    this.cover.shade(g,this.meta)
    g.scale(.001,.001,.001)
    g.setAttribute('direction',new T.Float32BufferAttribute(this.fibre,3))
    g.setAttribute('lockInfo',new T.Float32BufferAttribute(this.meta,4))
    // The bounding sphere also encloses the extreme positions during drag.
    g.boundingSphere=new T.Sphere(V(0,.14,-.087),this.cut>=10?1.41:this.cut===8?.66:.54)
    g.morphTargetsRelative=true
    g.morphAttributes.position=[this.curl,this.flick,this.tail,this.relief].map(v=>new T.Float32BufferAttribute(v,3))
    return g
  }
}

/** The smoother cuts are sheets with a separately drawn width profile.
 * A guide lists millimetre X, Y, Z and half-width at each station.
 * Curvature across the sheet is independent of its physical thickness. */
type Station=[number,number,number,number]
type Family='part'|'fringe'|'cheek'|'bob'|'veil'|'over'|'twin'|'bow'|'sprig'
type Style={
  card?:Card
  plait?:[number,number]
  under?:boolean
  normal?:Point
  angle?:number
  depth?:number
  bend?:number
  turn?:number
  light?:number
  wind?:number
  trim?:number
  arc?:number
  grain?:number
  loft?:number
  fine?:boolean
}
type Leaf={
  family:Family
  guide:Station[]
  options:Style
  n:number
  rows:number
  start:number
  seed:number
  steer?:number
  profile?:Float32Array
}

function hairline(family:Family){
  return family==='fringe'||family==='cheek'
}
function drapes(family:Family){
  return family==='veil'||family==='over'||family==='twin'
}

// Independent movement for the forelocks, shoulder sections and free tails.
// Limit sweep near the collar. It opens up again at the ends.
function restCurve(leaf:Leaf,fit:Pattern){
  const {family,guide,options}=leaf
  const {length=0,fringe=0,sweep=0,wave=0,outfit}=fit.settings
  const long=clamp(length,-1,1),side=clamp(sweep,-1,1),flow=clamp(wave,-1,1)
  const hem=clamp(fringe,-1,1)
  const [tipX,tipY]=guide[guide.length-1]
  const sign=tipX<0?-1:1
  const phase=tipX*.018+tipY*.008
  const coat=outfit===7||outfit===6
  const scale=options.grain??1
  const shape=guide.map(([x,y,z],j)=>{
    const s=j/(guide.length-1),k=smooth(.16,1,s)
    const p=V(x,y,z)
    if(j===0||family==='bow'||family==='part')return p
    if(hairline(family)){
      const near=family==='cheek',t=k*scale
      p.x+=t*((near?8:20)*side+10*flow*sin(6*s+phase))
      p.y-=t*hem*(hem>0?22:34)
      p.z+=t*(fit.browOffset+max(0,hem)*3+5*flow*cos(s*6+phase))
      if(near){
        const guard=smooth(213,143,y)*smooth(46,108,y)
        p.z+=guard*max(0,49-p.z)
      }
    }else if(family==='sprig'){
      // Hold the roots against the cut. Only the returning ends loosen.
      const swing=k*scale
      p.x+=swing*(side*27+11*flow*sin(7*s+phase))
      p.y-=swing*long*(long>0?28:38)
      p.z+=swing*13*flow*cos(6*s+phase)
      const clearance=outfit===7?59:outfit===6?32:7
      p.y+=raise(p.y-clearance)
    }else if(family==='veil'&&fit.cut>=13){
      // Follow the upper back below the standing collar.
      const drop=smooth(44,-275,y),lash=smooth(97,-217,y)
      p.y-=drop*long*(long<0?93:81)
      const d=p.y,stock=fit.settings
      const back=smooth(130,8,d),down=smooth(22,-97,d)
      const lift=smooth(-94,-272,d),swing=smooth(99,-279,d)
      const full=clamp(stock.build??0),broad=clamp(stock.shoulders??0)
      const extra=stock.body===1?35:stock.body===2?5:0
      const support=outfit===6?67*back+27*down+23*lift-24*exp(-pow((d-15)/68,2)):
        outfit===9?152*back+28*down-96*lift:outfit===7?67*back+30*down:
        outfit===5&&fit.cut>=14?-14*back-7*down-16*lift-13*exp(-pow((d-14)/63,2)):
        outfit===5?-4*down-12*lift-8*exp(-pow((d-14)/61,2)):
        outfit===3?113*smooth(139,27,d)-34*down:outfit===2?53*back+24*down:54*back
      const hook=smooth(-202,-273,y)*smooth(-78,-135,z)*15
      p.z-=hook+support+down*(extra+15*full+7*broad)
      p.x*=1.-.11*smooth(60,-127,d)
      p.x+=swing*(side*35+flow*13*scale*sin(7.9*s+phase))
      p.z+=flow*scale*lash*(5+5*drop)*cos(s*7.4+phase)
      if(outfit===1){
        // The neckerchief streams behind the right shoulder. Gather
        // the length on the opposite side before it reaches that knot.
        const gather=smooth(112,-6,d)*(1-.58*smooth(-69,-195,d))
        p.x-=gather*(32+.38*(p.x+sqrt(p.x*p.x+1351)))
      }
    }else if(family==='bob'){
      const weight=smooth(284,24,y)*scale
      p.y-=weight*long*(long>0?39:56)
      p.x+=weight*(side*38+flow*17*sin(8*s+phase))
      p.z+=weight*flow*14*cos(7*s+phase)
      p.y+=weight*(25-42*clamp(x/136,-1,1))
      const floor=outfit===7?52:outfit===6?17:-7
      p.y+=raise(p.y-floor)
    }else{
      const twin=family==='twin',front=family==='over'
      const q=smooth(146,-225,y),free=smooth(8,twin?-615:-228,y)
      const phase2=phase*.34+(twin?1.7:.5)
      const bias=flow*scale*sin(8*s+phase2)
      p.x+=free*((twin?89:front?25:61)*side+(twin?46:front?19:28)*bias)
      p.y-=long*free*(twin?183:front?91:118)
      p.z+=free*scale*flow*(twin?68:front?18:34)*cos(s*7+phase2)
      if(twin){
        p.x+=q*sign*(long*14+flow*28)
        p.z-=smooth(124,-81,y)*(coat?49:0)
        // As a wrist swings behind the torso it passes through the tail's
        // original plane. Bend the middle back, leaving both ends loose.
        const arm=smooth(-49,-296,p.y)*smooth(-812,-586,p.y)
        const wrist=smooth(164,277,abs(p.x))
        p.z-=arm*(41+wrist*max(0,180+.72*p.z))
        if(outfit===9){
          const hood=smooth(273,162,abs(p.x))*smooth(39,-95,p.y)*smooth(-796,-621,p.y)
          p.z-=hood*max(0,193+.822*p.z)
        }
      }else if(front){
        const shoulder=smooth(84,-73,p.y),chest=smooth(-80,-179,p.y)
        // The ribbed sweater projects farther near the sternum. Keep
        // a narrow curl clear of both the cloth and the swinging chain.
        const inside=smooth(119,59,abs(p.x))
        const fitting=outfit===5
        let limit=outfit===8?93+(27+26*inside)*chest:coat?185+38*chest:137+21*chest
        if(fitting){
          const frame=fit.settings.body===1?1:0
          const fullness=clamp(fit.settings.build??0)
          const broad=clamp(fit.settings.shoulders??0)
          // Turn the loose end back over the ribs, clear of the elbow
          // as the unencumbered arm reaches across the body.
          const turn=smooth(-106,-219,p.y)*smooth(87,172,abs(p.x))
          p.x-=sign*turn*63
          const inner=smooth(155,61,abs(p.x)-7*broad)
          limit=56+16*frame+13*fullness+6*broad+12*turn+
            (39+57*inner+22*fullness)*smooth(-13,-179,p.y)
        }
        p.x+=sign*shoulder*(coat?7:0)
        p.z+=shoulder*(coat?74:outfit===8?-16:fitting?-38:26)
        // A rounded return keeps the three overlapping sheets apart
        // over the shoulder instead of flattening them into one plane.
        const d=limit-p.z
        p.z+=shoulder*.5*(d+sqrt(d*d+225))
        p.z+=shoulder*(options.loft??0)*smooth(-216,-121,p.y)
      }else{
        const shoulder=smooth(119,-27,p.y)
        const offset=outfit===7?73:outfit===6?88:outfit===9?79:0
        p.z-=shoulder*offset
        p.z-=shoulder*max(0.,p.z+126+offset)
        const arm=smooth(-111,-286,p.y)
        p.z-=arm*max(0,.862*(p.z+188+offset))
      }
    }
    return p
  })
  return new T.CatmullRomCurve3(shape)
}

// Cubic Hermite widths preserve plateaus across two consecutive stations.
function breadth(profile:Station[],at:number){
  const i=min(profile.length-2,Math.floor(at))
  const a=profile[max(0,i-1)][3],b=profile[i][3],c=profile[i+1][3],d=profile[min(profile.length-1,i+2)][3]
  const s=at-i
  const m=(b-a)*(c-b)<=0?0:.5*(c-a)
  const n=i===profile.length-2?c-b:(d-c)*(c-b)<=0?0:.5*(d-b)
  return max(.018,mix(b,c,s*s*(3-2*s))+s*(1-s)*(m*(1-s)-n*s))
}

function lay(leaf:Leaf,fit:Pattern,
    row:(p:T.Vector3,d:T.Vector3,w:T.Vector3,f:T.Vector3,j:number,u:number,r:number)=>void){
  const {guide,rows,options:{angle=0,turn=0,normal}}=leaf
  const path=restCurve(leaf,fit)
  const p=V(),flow=V(),width=V(),facing=V(),previous=V(),ref=V()
  const rotation=new T.Quaternion()
  const axis=normal?V(...normal).normalize():null
  const card=leaf.options.card&&cardFrame(leaf.options.card)
  for(let j=0;j<=rows;j++){
    const u=j/rows
    path.getPoint(u,p)
    path.getTangent(u,flow)
    if(card){
      card(flow,width,u,p)
      facing.crossVectors(width,flow).normalize()
      row(p,flow,width,facing,j,u,breadth(guide,u*(guide.length-1)))
      continue
    }
    const a=angle+turn*smooth(.12,.96,u)
    if(axis){
      ref.crossVectors(flow,axis)
      if(turn)ref.applyAxisAngle(flow,turn*u)
    }else{
      ref.set(-cos(a),0,sin(a))
      ref.addScaledVector(flow,-ref.dot(flow))
    }
    const align=ref.length()
    if(align>.001)ref.multiplyScalar(1/align)
    if(!j){
      width.copy(ref)
      if(align<.17)width.crossVectors(flow,V(sin(a),.54,cos(a))).normalize()
    }else{
      width.applyQuaternion(rotation.setFromUnitVectors(previous,flow))
      if(width.dot(ref)<0)ref.negate()
      width.lerp(ref,(leaf.steer??.341)*smooth(.226,.815,align)).normalize()
    }
    previous.copy(flow)
    facing.crossVectors(width,flow).normalize()
    row(p,flow,width,facing,j,u,breadth(guide,u*(guide.length-1)))
  }
}

function stamp(leaf:Leaf,fit:Pattern,
    emit:(p:T.Vector3,flow:T.Vector3,x:number,z:number,j:number,u:number,r:number)=>void,
    shade?:Cover){
  const {family,seed,n,rows,options:{depth=.223,bend=.191,arc=0,fine=false}}=leaf
  const point=V()
  let entry=2
  lay(leaf,fit,(p,d,w,f,j,u,r)=>{
    const k=depth*r
    const arch=bend*r*(.89+.11*sin(seed+u*8))
    const section=arc*sin(u*6+seed)*r
    if(shade&&k>2.5)for(const sign of [-.63,0,.63]){
      const a=sign*r,b=arch*(.22-sign*sign)+section
      shade.add(p.x+w.x*a+f.x*b,p.y+w.y*a+f.y*b,p.z+w.z*a+f.z*b,k*.94)
    }
    if(!j||j===rows){
      emit(p,d,0,0,j,u,.0)
      return
    }
    const phase=sin(seed*5.718)
    for(let i=0;i<n;i++){
      const a=TAU*i/n,x=sin(a),z=cos(a)
      const z2=z*(.73+.27*abs(z))
      const valley=fine||family==='bow'?0:.077*cos(9*x+2.3*u+phase)+.051*cos(14*x-1.7*u+seed)
      const offset=k*z2*(1.-valley)+arch*(.22-x*x)+section
      const pointEnd=hairline(family)?1-.471*smooth(.61,.966,u):1
      const lateral=r*x*(1.+phase*.073*x)*pointEnd
      if(leaf.profile){
        leaf.profile[entry++]=lateral
        leaf.profile[entry++]=offset
      }
      point.copy(p).addScaledVector(w,lateral).addScaledVector(f,offset)
      emit(point,d,x,z,j,u,r)
    }
  })
}

// The torso frame rotates progressively through eight joints. This keeps
// the broad drape from collapsing when the head turns to look back.
function wear(g:T.BufferGeometry,ink:T.Material,parts:Leaf[],parent:T.Object3D,shoulder=false){
  const steps=8,count=g.attributes.position.count
  const joints=Array.from({length:steps+1},(_,i)=>{
    const bone=new T.Bone()
    bone.name='Silk turn '+i
    return bone
  })
  const skeleton=new T.Skeleton(joints)
  // Worker-fitted hair keeps its original weights from before nape settling.
  if(!g.hasAttribute('skinWeight')){
    const ids=new Uint16Array(count*4),weights=new Float32Array(count*4)
    for(let i=0;i<count;i++)weights[i*4]=1
    for(const {start,n,rows,family} of parts)if(drapes(family)){
      const end=start+2+n*(rows-1)
      for(let i=start;i<end;i++){
        const y=g.attributes.position.getY(i)
        const q=steps*(shoulder?smooth(.166,.021,y):family==='twin'?smooth(.158,-.073,y):smooth(.135,-.021,y))
        const k=min(steps-1,Math.floor(q))
        ids[4*i]=k
        ids[4*i+1]=k+1
        weights[4*i]=1-q+k
        weights[4*i+1]=q-k
      }
    }
    g.setAttribute('skinIndex',new T.BufferAttribute(ids,4))
    g.setAttribute('skinWeight',new T.BufferAttribute(weights,4))
  }
  const mesh=new T.SkinnedMesh(g,ink)
  mesh.bind(skeleton,new T.Matrix4())
  mesh.add(...joints)
  g.addEventListener('dispose',()=>skeleton.dispose())
  mesh.boundingSphere=new T.Sphere(V(0,-.16,-.079),1.34)
  const relative=new T.Quaternion(),base=new T.Quaternion()
  function turn(torso?:T.Quaternion){
    relative.identity()
    if(parent.parent)relative.copy(parent.parent.quaternion)
    relative.multiply(parent.quaternion).invert()
    if(torso)relative.multiply(torso)
    for(let i=1;i<=steps;i++)
      joints[i].quaternion.slerpQuaternions(base,relative,i/steps)
  }
  return {mesh,turn}
}

// A single combed canopy bridges the part to the nape. At the hem the bob
// curves inward under the ears. The lower edge and all loose locks respond
// to the same signed controls.
const combN=112,combRows=34
function canopy(fit:Pattern,emit:(p:T.Vector3,dir:T.Vector3,x:number,u:number,light:number,flex:number)=>void){
  const {length=0,sweep=0,wave=0,outfit}=fit.settings
  const bob=fit.cut===11
  const p=V(),dir=V()
  for(let j=0;j<combRows;j++){
    const q=j/combRows,lift=sin(q*TAU*.25)
    for(let i=0;i<combN;i++){
      const a=i*TAU/combN,c=cos(a),s=sin(a)
      const low=bob?1-smooth(-.14,.05,c):0
      const halo=exp(-pow((c-.061)/.197,2))
      const fringe=81+91*smooth(-.69,.106,c)+77*smooth(.152,.97,c)+14*halo
        +12*exp(-pow(s/.19,2))*smooth(.85,.98,c)+2.4*sin(28*a)*smooth(.41,1,c)
      const comb=a*21+1.34*q+.62*sin(3*a+2*q)
      const fold=sin(comb)+.41*sin(comb*2+1.47-2*q)+.33*sin(9*a-q*.7)
      const bottom=mix(fringe,32+3*fold,low)
      const k=1-smooth(0,.093,q)
      const baseline=mix(bottom,bob?333:331,lift)
      const u=clamp((baseline-176)/(bob?157:155),-1,1)
      const crown=sqrt(max(0,1-u*u))
      const bell=exp(-pow((baseline-99)/64,2))
      const hem=smooth(61,11,baseline)
      const shape=low*(1.-smooth(126,229,baseline))
      const bun=fit.cut===10?4:0
      const edge=(1.-.096*k)*(1+.005*fold)
      const side=mix(125*crown,123+7*bell-13*hem,shape)
      const rear=mix((c>0?143:151+bun)*crown,139+6*bell-12*hem,shape)
      const pin=1.-smooth(.26,.92,crown)
      const x=s*side*edge+pin*(bob?-17.:0.)
      const z=c*rear*edge-11
      const part=smooth(250,307,baseline)*smooth(-127,-40,z)
      const gap=(x+(bob?17:0)-.007*z)/5
      const dip=part*exp(-gap*gap)
      let y=baseline-4*dip-.55*k
      const weight=low*smooth(284,24,baseline)
      y-=weight*length*(length>0?39:56)
      if(bob)y+=weight*(25-42*clamp(x/136,-1,1))
      if(bob)y+=raise(y-(outfit===7?52:outfit===6?17:-7))
      p.set(x+weight*(sweep*38+wave*12*sin(8*(1-q)+1.84*s)),y,z+weight*wave*10*cos(7*(1-q)+1.84*s))
      dir.set(s*u+.04*sin(comb),-max(crown,.163),c*u).normalize()
      const brightness=(.946+.045*fold-.091*k)*(1-.44*dip)
      emit(p,dir,.51*sin(comb+q*.13),1-q,brightness,weight)
    }
  }
}

// The middle part is tucked behind the ears. One loose fork hangs
// lower across the near brow. The opposite side lifts with the breeze.
function soundingPart(g:Groom){
  const draw=g.panel.bind(g)
  for(const s of [-1,1]){
    const r=s>0?1:0,N:Point=[s*.387,.33,.931]
    // A soft receding hairline beneath the two rolls. The temples
    // leave room for an earring or the arms of the field glasses.
    draw('part',[[s*2,229,92,0],[s,253,118,14],[s*21,260,124,22],
      [s*47,251,123,24],[s*78,236,106,30],[s*99,221,80,24],
      [s*114,196,54,16],[s*120,187,18,6],[s*107,182,6,0]],
      {normal:N,turn:-s*.58,depth:.49,bend:.193,wind:.024,light:.783})
    draw('fringe',[[s*2,254,58,0],[s*5,286,83,11],[s*26,299,102,19],
      [s*47,284,135,24],[s*69,262-r*7,136,20],[s*96,231-r*4,111,15],
      [s*118,218-r*4,89,9],[s*129,201,68,5],[s*128,185,62,0]],
      {normal:[s*.318,.488,.92],turn:-s*.476,depth:.416,bend:.211,wind:.201,grain:.69,light:1.046})
    draw('fringe',[[s*38,243,73,0],[s*62,246,106,11],[s*83,228,108,12],
      [s*96,218,96,12],[s*118,213,71,11],[s*123,208,51,7],[s*120,186,36,0]],
      {normal:[s*.649,.198,.85],turn:-s*.366,depth:.416,bend:.15,wind:.234,grain:.652,light:1.024})
    draw('cheek',[[s*81,215,48,0],[s*103,211,71,11],[s*112,195,57,13],
      [s*117,173,52,10],[s*111,154,60,7],[s*112,145,61,5],[s*108,136,61,0]],
      {normal:[s*.848,.173,.6],turn:s*.392,depth:.428,bend:.223,wind:.181,grain:.38,light:.912})
    draw('cheek',[[s*93,216,38,0],[s*115,211,68,6],[s*126,193,61,8],
      [s*124,169,64,6],[s*116,142,72,4],[s*113,122,71,2.5],
      [s*(118-11*r),105-r*6,74,1.6],[s*(127-16*r),97-r*17,82,0]],
      {normal:[s*.854,.247,.766],turn:s*.58,depth:.39,bend:.167,wind:.266,grain:.549,fine:true,light:1.075})
  }
  draw('part',[[5,237,101,0],[3,257,110,17],[2,272,113,24],[2,293,99,22],
    [2,310,83,19],[2,314,37,12],[0,291,26,0]],
    {normal:[.028,.681,.79],turn:.112,depth:.384,bend:.13,light:.943,wind:.034})
  draw('fringe',[[2,243,96,0],[-5,258,118,10],[-18,272,148,15],
    [-33,264,162,15],[-43,238,164,12],[-37,217,156,8],
    [-25,202,148,4],[-11,191,142,0]],
    {normal:[-.239,.317,.988],turn:.587,depth:.387,bend:.214,wind:.314,grain:.773,light:1.072})
  draw('fringe',[[2,245,97,0],[-5,257,118,6],[-19,273,149,6],
    [-34,264,165,5],[-43,244,167,4],[-43,233,163,2],[-40,226,158,0]],
    {normal:[-.211,.367,.96],turn:.221,depth:.383,bend:.154,wind:.147,grain:.416,fine:true,light:1.088})
  draw('fringe',[[-13,276,68,0],[-42,289,117,8],[-58,266,137,11],[-64,244,136,9],
    [-81,225,129,8],[-105,219,113,4],[-119,222,95,0]],
    {normal:[-.47,.451,.847],turn:.553,depth:.366,bend:.213,wind:.283,grain:.644,light:.931})
  draw('fringe',[[-4,250,93,0],[4,271,121,15],[26,279,137,23],[45,254,144,18],
    [64,230,136,13],[82,213,123,8],[97,206,113,4],[110,190,99,0]],
    {normal:[.396,.39,.882],turn:-.596,depth:.417,bend:.186,wind:.324,grain:.716,light:.989})
  draw('fringe',[[2,273,67,0],[-10,287,101,5],[-30,299,133,8],[-53,283,146,6],
    [-65,251,148,5],[-84,230,136,3],[-103,224,121,2],[-122,224,113,0]],
    {normal:[-.381,.549,.818],turn:.446,depth:.347,bend:.196,wind:.32,grain:.729,fine:true,light:1.121})
}

// The outer arcs turn along the part, sweep above the ear and settle
// onto the back. The wave is broadest at the shoulder blades.
function soundingVeil(g:Groom){
  const draw=g.panel.bind(g)
  for(let i=-4;i<=4;i++){
    const a=i*.311,x=sin(a),c=cos(a),m=sin(i*2.414+.8),h=cos(i*1.414)
    const rest=22*x*x+8*m+8*h
    const side=15*sin(i*.94+.33)
    draw('veil',[[x*29-3,275,27,0],[x*63,315-14*x*x,-24,20],
      [x*82+7*h,314-32*x*x,-87*c-18,27],[x*112+7*h,276-32*x*x,-119*c-26,32],
      [x*125,222,-122*c-48,33],[x*127,174,-106*c-62,32],
      [x*127,127,-82*c-73,32],[x*122,81,-62*c-73,29],
      [x*111,32,-26*c-98,26],[x*112,-14,-115-14*c,24],
      [x*116+5,-61,-117-25*c,23],[x*109+side*.45,-111,-121-17*c,22],
      [x*93+side*.42,-161,-121-5*c,20],[x*92-5*h,-208+rest*.6,-114-6*c,17],
      [x*83-7*h,-239+rest,-97-21*c,10],[x*61-9*m,-253+rest,-96-19*c,0]],
      {normal:[x*.91,.143,-c-.31],turn:-.254*x+.15*m,depth:.455,bend:.24,
       wind:.173+.017*h,grain:.6,light:.821+.081*m})
  }
  for(const s of [-1,1]){
    const r=s>0?1:0
    const plane:Point=[s,.37,.08]
    // A close underturn follows the helix. It disappears below the
    // longer section before that section leaves the head.
    draw('part',[[s*66,232,28,0],[s*108,216,55,16],[s*123,199,32,22],
      [s*124,191,-11,20],[s*128,172,-46,21],[s*121,158,-82,22],
      [s*112,129,-95,19],[s*105,110,-116,0]],
      {normal:plane,turn:s*.428,depth:.436,bend:.192,wind:.044,light:.828})
    draw('part',[[s*78,218,38,0],[s*113,200,45,13],[s*121,187,23,17],
      [s*118,181,-13,17],[s*124,157,-43,13],[s*118,134,-68,9],[s*109,119,-84,0]],
      {normal:[s,.312,.177],turn:s*.39,depth:.426,bend:.173,light:.928,wind:.053})
    draw('part',[[s*8,269,-16,0],[s*17,317,-7,17],[s*33,339,23,24],
      [s*72,320,26,30],[s*105,287,14,33],[s*126,240,-21,32],
      [s*134,200,-53,24],[s*126,167,-91,13],[s*110,144,-107,0]],
      {normal:[s*.76,.794,.147],turn:s*.528,depth:.565,bend:.227,wind:.046,light:.977})
    draw('part',[[s*10,276,-8,0],[s*17,315,-53,19],[s*38,331,-49,27],
      [s*73,314,-55,32],[s*106,291,-73,29],[s*123,252,-86,31],
      [s*129,204,-95,23],[s*114,155,-117,16],[s*110,128,-127,0]],
      {normal:[s*.688,.71,-.43],turn:s*.581,depth:.487,bend:.183,wind:.028,light:.974})
    // Model the full return into the rear wave. Avoid a horizontal
    // cut where a short sheet would terminate behind the ear.
    draw('veil',[[s*14,270,45,0],[s*13,302,79,8],[s*39,313,97,19],
      [s*70,302,114,24],[s*97,268,103,24],[s*117,243,80,22],
      [s*132,231,38,22],[s*138,214,-7,20],[s*137,187,-46,19],
      [s*137,153,-82,20],[s*137,115,-99,18],[s*123,78,-107,18],
      [s*118,28,-112,17],[s*111,-21,-120,16],[s*117,-71,-135,14],
      [s*110,-119,-143,12],[s*99,-158,-137,10],[s*95,-187,-126,6],[s*103,-206,-117,0]],
      {normal:[s*.83,.48,.17],turn:s*.921,depth:.418,bend:.218,wind:.264,grain:.588,light:1.04})
    draw('veil',[[s*62,243,38,0],[s*114,240,66,16],[s*132,223,29,17],
      [s*133,208,1,22],[s*134,184,-33,20],[s*131,148,-67,20],
      [s*123,107,-86,20],[s*114,69,-93,19],[s*112,28,-102,19],
      [s*108,-16,-111,17],[s*112,-61,-121,14],[s*113,-111,-125,11],
      [s*103,-139,-116,9],[s*91,-161,-112,6],[s*85,-176,-115,0]],
      {normal:[s,.11,-.151],turn:s*.678,depth:.397,bend:.177,wind:.242,grain:.52,light:.974})
    draw('veil',[[s*17,279,17,0],[s*38,324,53,14],[s*81,326,38,22],
      [s*114,296,8,24],[s*132,253,-32,25],[s*141,208,-66,24],
      [s*143,159,-91,24],[s*138,103,-108,24],
      [s*124,54,-127,22],[s*120,10,-137,22],[s*126,-39,-145,19],
      [s*123,-85,-142,18],[s*115,-134,-143,15],[s*101,-169,-131,12],
      [s*(90-7*r),-201+10*r,-122,9],[s*(76-6*r),-226+23*r,-126,5],
      [s*(68-17*r),-242+23*r,-129,0]],
      {normal:[s,.14,-.199],turn:s*.72,depth:.433,bend:.189,wind:.284,grain:.591,light:1.081})
  }
  // A continuous second layer of rounded sections carries the reflected
  // band of sky across the back. Alternate the phase but keep the centre
  // of each wave close enough to move as a single body of hair.
  for(let i=-4;i<=4;i++){
    const a=i*.299,s=sin(a),c=cos(a),u=sin(2.63*i+.233),k=cos(1.76*i+.824),w=sin(i*.948+1.32)
    const fringe=37*s*s+12*k+13*u
    const wave=18*sin(i*.928+.4)
    draw('veil',[[s*6,265,13,0],[s*11,309,-11,10],[s*30,339-4*s*s,-37,21],
      [s*61+3*k,328-8*s*s,-57-44*c,23],[s*94+4*k,292-7*s*s,-83-55*c,28],
      [s*116+8*u,244,-89-82*c,29],[s*131+6*u,181,-82-101*c,29],
      [s*129+5*w,119,-93-83*c,26],[s*117+9*u,61,-103-48*c,24],
      [s*113+10*w,9,-114-45*c,23],[s*114+12*w,-53,-124-41*c,24],
      [s*109+wave,-117,-121-39*c,23],[s*98+wave*.44,-160,-127-23*c,22],
      [s*89+5*k,-199+fringe*.31,-124-28*c,20],
      [s*88+13*k,-238+fringe*.69,-129-22*c,15],
      [s*73+15*k,-259+fringe*.78,-127-5*c,9],[s*54+14*k,-274+fringe,-125+11*k,0]],
      {normal:[s*.92,.227,-c-.2],turn:-s*.31+.16*k,depth:.397,bend:.186,
       wind:.263+.064*u,grain:.72,light:1.015+.076*k})
  }
  bangs(g)
}

function bangs(g:Groom){
  g.fringeMode=true
  if(g.bangs===5)breezePart(g)
  else if(g.bangs===8)willow(g)
  else if(g.bangs===9)reed(g)
  else if(g.bangs===10)centrePart(g)
  else if(g.bangs===11)bronze(g)
  else if(g.bangs===12)flutter(g)
  else if(g.bangs===13)soundingPart(g)
  else if(g.bangs>=14&&g.deck){
    drawCards(g.panel.bind(g),g.deck,true)
    if(g.bangs===14)featheredPart(g.panel.bind(g))
  }
  else tidePart(g)
  // Dark support behind the parted fringe prevents slivers of exposed
  // scalp between overlapping sections as the head turns.
  if(g.bangs===6||g.bangs===10)g.panel('part',[[-81,236,45,0],
    [-58,243,94,17],[-26,251,114,22],[4,253,119,24],[34,251,110,22],
    [65,242,92,16],[92,221,53,0]],
    {normal:[.06,.23,1],depth:.31,bend:.27,light:.735,wind:0})
  if(g.bangs===6)g.panel('part',[[-53,209,21,0],[-65,233,92,17],
    [-81,244,79,21],[-96,241,68,20],[-113,224,33,6],[-112,204,8,0]],
    {normal:[-.68,.28,.94],depth:.386,bend:.152,light:.771,wind:0})
  g.fringeMode=false
}

// The surveyor's part starts over one eyebrow. The forelocks turn across
// the forehead before they separate, like the barbs on a curved feather.
function breezePart(g:Groom){
  const leaf=g.panel.bind(g)
  const face:Point=[0,.2,1]
  const fall={normal:face,depth:.221,bend:.164,wind:.26}
  leaf('fringe',[[26,268,31,0],[17,295,70,18],[-19,278,105,30],[-48,251,119,34],
    [-81,223,109,27],[-104,211,79,20],[-120,196,54,11],[-123,182,27,0]],
    {...fall,normal:[-.36,.27,1],turn:.28,wind:.218,light:.916})
  leaf('fringe',[[23,279,38,0],[38,304,79,14],[19,284,129,21],
    [-12,247,149,23],[-41,226,145,21],[-70,218,125,12],[-87,209,113,5],[-96,194,104,0]],
    {...fall,turn:.43,light:1.072})
  leaf('fringe',[[29,271,57,0],[35,287,98,8],[34,263,143,16],[16,233,148,16],
    [-8,217,153,11],[-32,209,146,6],[-48,199,134,0]],
    {...fall,depth:.179,light:.975,wind:.292})
  leaf('fringe',[[31,265,56,0],[36,260,143,5],[29,234,155,6],[6,214,155,5],
    [-14,202,147,3],[-22,190,140,0]],{...fall,depth:.171,light:1.14,wind:.35,fine:true})
  leaf('fringe',[[34,273,40,0],[24,306,85,13],[-2,295,125,17],[-25,261,147,17],
    [-63,234,131,14],[-97,224,103,7],[-127,195,63,0]],
    {...fall,depth:.186,normal:[-.21,.3,1],turn:.33,wind:.237,light:1.172})
  leaf('fringe',[[27,268,29,0],[3,313,86,19],[-39,303,109,30],[-79,267,115,25],
    [-112,228,81,21],[-127,207,41,9],[-127,192,9,0]],
    {...fall,normal:[-.61,.38,.87],turn:.42,light:1.045})
  leaf('fringe',[[26,271,42,0],[13,297,85,5],[-6,285,131,6],[-34,259,153,7],
    [-61,237,145,5],[-95,224,119,0]],
    {...fall,normal:[-.45,.36,1],fine:true,light:1.177,wind:.266})
  // Shorter side of the part. One strand turns back towards the bridge.
  leaf('fringe',[[29,278,31,0],[47,301,79,16],[62,273,117,28],
    [79,248,114,24],[105,225,83,18],[117,202,58,8],[111,177,44,0]],
    {...fall,normal:[.58,.41,1],turn:-.27,light:.988,wind:.211})
  leaf('fringe',[[38,274,52,0],[41,286,102,11],[50,262,132,15],
    [71,235,129,14],[94,221,112,9],[105,209,98,0]],
    {...fall,normal:[.4,.31,1],turn:-.27,light:1.131,wind:.273})
  leaf('fringe',[[29,258,57,0],[38,278,107,8],[36,251,136,9],
    [42,229,141,6],[56,218,131,0]],
    {...fall,normal:[.31,.26,1],light:1.004,wind:.251})
  leaf('fringe',[[38,259,39,0],[59,302,84,8],[88,273,108,15],
    [119,238,78,13],[130,217,47,9],[149,218,12,0]],
    {...fall,normal:[.84,.38,.47],turn:-.38,light:1.139})
  // One longer crescent at the cheek, balanced by a short lifted curl.
  for(const s of [-1,1]){
    const ear:Point=[s*.68,0,.78]
    leaf('cheek',[[s*76,226,43,0],[s*100,226,80,15],[s*119,187,66,18],
      [s*119,157,51,13],[s*109,134,61,8],[s*101,114,63,0]],
      {normal:ear,depth:.34,bend:.16,turn:s*.41,wind:.172,light:.798,grain:.43})
  }
  leaf('cheek',[[-74,244,52,0],[-102,222,61,13],[-118,195,66,18],[-128,161,56,16],
    [-129,124,62,12],[-117,93,78,10],[-98,77,78,6],[-88,58,81,0]],
    {normal:[-.63,.14,1],depth:.275,bend:.15,turn:.73,wind:.427,light:1.043,grain:.71})
  leaf('cheek',[[-91,228,42,0],[-114,210,58,4],[-121,173,66,3],[-128,136,66,5],
    [-131,111,81,5],[-115,87,83,4],[-104,67,83,0]],
    {normal:[-.71,.08,.89],depth:.28,turn:.69,wind:.534,light:1.115,grain:.77,fine:true})
  leaf('cheek',[[78,228,54,0],[104,228,87,10],[122,195,66,12],[124,160,58,11],
    [120,132,64,9],[126,108,74,7],[137,96,76,4],[150,97,67,0]],
    {normal:[.76,0,.81],depth:.29,bend:.14,turn:-.5,wind:.56,light:1.071,grain:.86})
}


function reedKnot(g:Groom){
  const leaf=g.panel.bind(g)
  // Arcs meeting an off-centre knot on the nape.
  for(let i=-5;i<=5;i++){
    const a=i*.284,s=sin(a),c=cos(a),h=sin(3.58*i)
    const sweep=15*sin(1.13*i+.4),bend=8*cos(1.33*i+1.09)
    leaf('part',[
      [28,283,29,0],[24+26*s,318+7*h,34-42*c,15],
      [78*s+8+sweep*.37,292+7*h,-74*c-18,27],
      [124*s+sweep*.63,247+8*h,-123*c-13+bend*.36,31],
      [134*s-11+sweep,191+4*h,-146*c-33+bend*.84,34],
      [103*s-11+sweep,134+8*h,-112*c-77+bend*.7,34],
      [65*s-42+sweep*.43,102+8*h,-57*c-118,25],
      [-68+19*s,99+18*s,-149,0]
    ],{angle:-a,normal:[s*.8,.41,-c-.13],depth:.35,bend:.16,wind:.016,light:.957+.06*h})
  }
  leaf('part',[[37,268,36,0],[24,313,64,18],[-23,322,53,28],
    [-76,305,44,32],[-118,253,29,28],[-137,211,-7,21],
    [-145,184,-39,12],[-137,169,-75,0]],
    {normal:[-.32,.822,.37],turn:.53,depth:.31,bend:.223,wind:.029,light:1.092})
  // The temple is tucked into the nape. Keep an opening at the ear.
  for(const s of [-1,1]){
    const crown:Point=[s*.5,1,.17]
    leaf('part',[[31,276,14,0],[34,309,67,12],[s*30+22,315,60,20],[s*81,278,66,27],
      [s*121,232,43,22],[s*134,204,9,21],[s*135,181,-33,15],[s*131,152,-65,0]],
      {normal:crown,depth:.27,turn:s*.79,bend:.2,wind:.035,light:1.057})
    leaf('part',[[s*55,223,37,0],[s*99,233,61,15],[s*121,209,40,18],[s*127,191,9,19],
      [s*135,173,-41,16],[s*116,118,-101,7],[s*93,95,-112,0]],
      {normal:[s,.14,.26],depth:.35,turn:-s*.32,wind:.069,light:.919})
    leaf('part',[[s*67,221,48,0],[s*107,220,66,13],[s*119,189,44,13],[s*128,175,10,11],
      [s*139,160,-31,11],[s*134,146,-77,9],[s*110,123,-115,0]],
      {normal:[s,.19,.22],depth:.32,bend:.127,wind:.076,light:1.068})
    leaf('part',[[s*79,217,27,0],[s*121,189,39,8],[s*128,169,4,7],[s*133,154,-46,8],
      [s*126,135,-78,8],[s*103,101,-121,0]],
      {normal:[s,.05,.14],depth:.33,bend:.141,wind:.07,light:.785})
    leaf('sprig',[[s*81,162,-24,0],[s*116,163,-59,14],[s*118,119,-68,19],
      [s*112,86,-80,18],[s*101,59,-93,15],[s*71,43,-106,11],[s*45,39,-109,0]],
      {normal:[s,.08,-.37],turn:s*.18,depth:.384,wind:.316,grain:.65,light:.79})
  }
  leaf('part',[[49,292,23,0],[99,272,-16,15],[132,224,-54,24],[130,169,-95,29],
    [102,131,-137,32],[31,97,-159,31],[-33,88,-151,24],[-97,110,-153,0]],
    {normal:[.6,.13,-1],turn:.43,depth:.386,wind:.057,light:1.031})
  leaf('part',[[79,203,21,0],[133,186,-19,11],[138,166,-73,14],
    [116,136,-127,16],[63,109,-162,13],[-8,93,-174,12],[-69,101,-167,0]],
    {normal:[.64,.12,-1],depth:.34,bend:.15,wind:.041,light:1.138})
  leaf('part',[[76,179,-31,0],[102,143,-97,19],[86,97,-124,26],
    [57,78,-143,25],[8,69,-145,27],[-36,64,-137,21],[-78,84,-135,0]],
    {normal:[.38,0,-1],depth:.47,wind:.066,light:.822})
  // A soft loop gathered into an indigo cord loosely wound twice.
  leaf('part',[[-36,116,-109,0],[-69,109,-131,38],[-88,101,-149,52],
    [-101,100,-177,57],[-108,98,-203,42],[-114,98,-220,0]],
    {angle:-.31,depth:.87,bend:.08,wind:0,light:.735})
  const axis:Point=[-.53,.07,-1]
  for(let i=0;i<7;i++){
    const a=i*TAU/7+.112*sin(2.38*i)
    const fullness=sin(1.931*i+.7),tip=cos(4.363*i-1.1)
    const spiral:Station[]=[]
    for(const [angle,r,offset,width] of [[-1.21,17,-11,0],[-.81,42,-9,15],[-.39,57,1,20],
                                        [.14,59,19,22],[.57,47,39,18],[.99,29,51,12],[1.34,11,49,6],[1.47,1,35,0]]){
      const twist=angle+.187*fullness*sin(2.31*angle)+.27*tip*smooth(.56,1.46,angle)
      const R=r*(1+.087*fullness+.053*tip*cos(angle*2.742))
      const u=R*cos(a+twist),v=R*sin(a+twist)
      const h=offset+4*tip+3*fullness*sin(1.613*angle)
      spiral.push([-101+.893*u-.45*h,100+v-.091*u,-164-.45*u-.893*h,width*(1+.154*tip)])
    }
    leaf('part',spiral,{normal:axis,depth:.467,bend:.18+.067*tip,turn:.33*fullness,wind:.049,light:.963+.085*sin(i*3.847)})
  }
  for(let j=0;j<2;j++){
    const cord:Station[]=[]
    for(let i=0;i<=16;i++){
      const a=i*TAU/16+.49,c=cos(a),s=sin(a),k=6*s+j*7
      cord.push([-78+42*c-.38*k,106+51*s,-129-19*c-k,!i||i===16?0:j?4:10])
    }
    leaf('bow',cord,{normal:[-.4,.08,-1],depth:j?.84:.49,bend:.19,wind:0,trim:j?0xb89363:0x344062})
  }
  // Two indigo tabs and a pale comb carved in a split shell shape.
  leaf('bow',[[-97,143,-107,0],[-128,133,-116,8],[-156,112,-125,12],[-161,81,-123,10],
    [-153,53,-118,8],[-158,34,-104,9],[-169,29,-93,0]],
    {normal:[-.82,0,.55],turn:.68,depth:.23,bend:.22,wind:.379,trim:0x314163})
  leaf('bow',[[-91,136,-108,0],[-135,140,-108,8],[-159,127,-114,9],[-175,105,-121,9],
    [-179,91,-117,8],[-175,71,-105,0]],
    {normal:[-.77,.01,.79],turn:-.53,depth:.26,bend:.25,wind:.484,trim:0x455580})
  for(let i=0;i<3;i++){
    const a=(i-1)*.49-.51,x=sin(a),y=cos(a),r=i===1?44:35
    leaf('bow',[[-111,122,-106,0],[-137,132,-108,5],[-152+12*x,136+11*y,-103,7],
      [-155+.68*r*x,134+.75*r*y,-109+4*i,8],[-154+r*x,134+r*y,-107+4*i,0]],
      {normal:[-.67,.05,.92],depth:.38,bend:.24,wind:.037,trim:i===1?0xffdfaa:0xe8b876})
  }
  leaf('sprig',[[-95,169,-55,0],[-134,159,-71,11],[-148,119,-83,12],
    [-142,83,-87,10],[-119,55,-99,6],[-112,34,-117,4],[-121,23,-126,0]],
    {normal:[-.88,-.13,.43],depth:.32,bend:.184,wind:.392,light:1.087})
  leaf('sprig',[[82,197,-36,0],[125,178,-56,11],[140,134,-88,12],
    [134,91,-97,10],[143,66,-93,8],[164,63,-88,5],[179,77,-88,0]],
    {normal:[.88,-.12,.41],depth:.33,bend:.137,wind:.63,light:1.095})
  leaf('sprig',[[79,156,-23,0],[118,142,-48,7],[124,103,-57,8],
    [110,61,-68,6],[108,36,-79,4],[121,22,-85,0]],
    {normal:[.81,-.07,.41],depth:.32,bend:.132,wind:.522,light:.89})
  bangs(g)
}

// A broad curl over the brow rolls back into the short temple section.
// A wind-lifted part opens above the left brow. Stagger the roots
// under the crest, run each section across the forehead, then let
// the tapered ends fan back or turn towards the cheek.
function tidePart(g:Groom){
  const draw=g.panel.bind(g)
  const front:Point=[.12,.49,.91],west:Point=[-.57,.37,.81]
  draw('fringe',[[-31,266,47,0],[-34,279,97,18],[-13,267,122,24],[19,252,134,26],
    [43,229,133,20],[65,212,127,13],[89,205,109,7],[111,207,92,0]],
    {normal:front,depth:.52,bend:.19,turn:-.37,wind:.205,grain:.72,light:.86})
  draw('fringe',[[-17,257,43,0],[-26,268,103,15],[-39,250,123,19],[-66,228,117,22],
    [-96,211,91,16],[-115,191,70,9],[-118,169,58,0]],
    {normal:west,turn:.46,depth:.55,bend:.12,wind:.218,grain:.68,light:.855})
  draw('fringe',[[-27,257,59,0],[7,275,111,18],[49,268,126,25],
    [79,241,109,25],[99,216,91,21],[121,193,65,13],[133,176,34,7],[129,159,24,0]],
    {normal:[.49,.28,.82],turn:-.64,depth:.59,bend:.187,wind:.263,grain:.48,light:.94})
  draw('fringe',[[-58,275,22,0],[-44,312,74,14],[-11,320,113,25],
    [24,294,139,27],[38,259,148,25],[63,238,146,22],[92,224,127,13],
    [114,221,115,7],[128,208,111,0]],
    {normal:[.31,.41,.9],turn:-.28,depth:.473,bend:.22,wind:.383,grain:.72,light:1.03})
  draw('fringe',[[-43,279,39,0],[-41,290,95,13],[-34,274,133,21],[-20,249,146,19],
    [-4,229,149,16],[11,216,147,10],[20,200,146,5],[18,183,148,0]],
    {normal:[-.07,.359,.91],depth:.49,bend:.192,turn:-.61,wind:.274,grain:.72,light:1.026})
  draw('fringe',[[-31,274,61,0],[-26,304,110,9],[-9,289,144,16],
    [6,260,157,17],[35,247,157,14],[62,230,149,9],[82,213,135,4],[84,197,131,0]],
    {normal:[.09,.39,.86],depth:.407,bend:.173,turn:-.33,wind:.323,grain:.84,light:1.072})
  draw('fringe',[[-8,275,63,0],[29,310,96,19],[69,300,114,25],
    [92,273,116,24],[114,248,104,22],[144,234,81,16],[164,238,61,9],[178,251,45,0]],
    {normal:[.49,.576,.76],depth:.55,bend:.183,turn:-.52,wind:.359,grain:.66,light:1.03})
  draw('fringe',[[11,274,49,0],[53,316,78,13],[77,304,112,17],
    [85,275,129,16],[103,251,122,13],[128,235,109,9],[144,222,88,5],[146,205,78,0]],
    {normal:[.51,.426,.81],depth:.454,bend:.202,turn:-.756,wind:.395,grain:.67,light:1.045})
  draw('fringe',[[-18,281,53,0],[-47,301,101,14],[-71,282,119,22],
    [-77,253,126,23],[-90,222,112,18],[-94,202,102,11],[-87,177,102,0]],
    {normal:west,depth:.499,bend:.21,turn:.58,wind:.322,light:1.045})
  draw('fringe',[[-16,267,52,0],[-48,318,69,21],[-86,305,88,28],
    [-108,277,76,25],[-122,241,75,21],[-137,211,57,14],[-151,191,34,8],[-171,185,29,0]],
    {normal:[-.73,.491,.616],turn:.7,depth:.513,bend:.214,wind:.342,grain:.681,light:1.017})
  draw('fringe',[[-24,285,50,0],[-67,310,95,8],[-95,287,98,15],
    [-114,258,92,16],[-122,227,76,12],[-133,211,68,8],[-145,210,66,4],[-162,215,68,0]],
    {normal:west,turn:.57,depth:.463,bend:.17,light:1.097,wind:.372,grain:.768})
  draw('fringe',[[-24,247,67,0],[-48,280,115,9],[-48,260,144,13],
    [-57,230,146,12],[-71,216,134,8],[-86,211,124,3],[-101,217,119,0]],
    {normal:[-.219,.331,.91],turn:.5,depth:.451,bend:.209,light:1.064,wind:.278,grain:.829})
  for(const s of [-1,1]){
    const q=s>0?1:0
    draw('cheek',[[s*81,230,31,0],[s*101,215,63,18],[s*117,190,62,21],
      [s*117,168,61,15],[s*111,147,61,10],[s*(111+q*5),131+5*q,57,5],[s*(116+q*5),120+9*q,55,0]],
      {normal:[s*.9,.141,.58],turn:s*.25,depth:.551,bend:.175,wind:.181,grain:.52,light:.921})
    draw('cheek',[[s*79,220,33,0],[s*112,223,57,11],[s*125,207,62,16],
      [s*131,181,52,14],[s*128,162,48,10],[s*(121-2*q),153-2*q,51,5],[s*114,137-q*2,59,0]],
      {normal:[s,.24,.446],turn:s*.36,depth:.44,bend:.199,wind:.203,grain:.38,light:1.031})
  }
  // Inside the part a single filled arch keeps the roots planted
  // while the loose wings of the fringe part above the temples.
  for(const s of [-1,1]){
    draw('part',[[s*13,264,41,0],[s*17,293,76,25],[s*33,279,108,31],
      [s*58,254,116,32],[s*81,234,103,29],[s*113,220,68,26],
      [s*123,211,28,20],[s*118,194,1,0]],
      {normal:[s*.61,.49,.8],depth:.526,bend:.247,turn:-s*.42,wind:.044,light:.793})
    draw('part',[[s*19,269,41,0],[s*31,316,54,23],[s*64,304,48,30],
      [s*97,275,45,29],[s*116,249,26,31],[s*120,214,19,0]],
      {normal:[s*.77,.63,.45],depth:.62,bend:.177,turn:-s*.58,wind:.041,light:.78})
  }
}

function coveSweep(g:Groom){
  const draw=g.panel.bind(g)
  // Short undercoat. Narrow inward as the direction of growth turns
  // towards the neck so a passing breeze never exposes the scalp.
  for(let i=-5;i<=5;i++){
    const angle=i*.272,s=sin(angle),c=cos(angle)
    const fold=sin(4.79*i+1),eddy=cos(2.16*i+.9),height=11*fold+4*eddy+15*s*s
    const side=17*sin(.96*i+1.42)
    draw('part',[[s*49,248,18,0],[s*65,300-21*s*s,45-36*c,21],
      [s*86-5,319-51*s*s,-18-27*c,27],[s*114+9*fold,277-38*s*s,-46-63*c,35],
      [s*125+9*fold,222-26*s*s,-42-116*c,33],[s*122+13*eddy,166-21*s*s,-39-122*c,32],
      [s*112+side,125+5*fold,-30-119*c,24],[s*89+side,105+height,-49-95*c,18],
      [s*67+side+4*fold,97+height,-59-64*c,9],[s*54+side+9*fold,91+height,-52-51*c,0]],
      {normal:[s,.25,-c],turn:.49*s-.11*fold,depth:.528,bend:.264,light:.894+.079*fold,wind:.076})
    if(i%2!==0)continue
    draw('sprig',[[s*37,224,-72,0],[s*80+3,214,-55-71*c,21],[s*115+11,178,-42-111*c,28],
      [s*111+19*eddy,127,-52-117*c,26],[s*103+19*eddy,108+8*fold,-52-94*c,22],
      [s*93+side,94+height,-66-71*c,15],[s*77+side+9*fold,82+height,-78-52*c,6],
      [s*71+side+16*fold,68+height,-83-55*c,0]],
      {normal:[s,.16,-c],turn:.48*s+.31*eddy,depth:.473,bend:.161,light:.926+.061*fold,wind:.28,grain:.59})
  }
  for(const s of [-1,1]){
    const r=s>0?1:0,n:Point=[s,.27,-.21]
    const d=r*12
    // Follow the back of the ear before rounding in towards the jaw.
    draw('part',[[s*73,235,26,0],[s*102,207,43,16],[s*124,190,16,24],
      [s*123,175,-23,22],[s*126,159,-57,23],[s*119,125,-78,21],
      [s*110,112,-88,14],[s*89,89,-91,0]],
      {normal:n,turn:s*.12,depth:.46,bend:.233,wind:.054,light:.856})
    draw('part',[[s*69,215,31,0],[s*103,206,51,16],[s*116,183,32,19],
      [s*117,183,-16,16],[s*122,153,-45,13],[s*119,124,-59,11],
      [s*113,105,-70,6],[s*98,94,-72,0]],
      {normal:n,turn:s*.284,depth:.392,bend:.214,wind:.078,light:.913})
    draw('sprig',[[s*79,184,-29,0],[s*119,173,-54,13],[s*129,147,-72,18],
      [s*122,115,-92,18],[s*107,97,-99,16],[s*(99+7*r),81+d,-99,11],
      [s*(96+16*r),71+d,-96-18*r,5],[s*(99+21*r),60+13*r,-93-39*r,0]],
      {normal:[s*.9,.31,-.57],turn:s*.411,depth:.521,bend:.208,wind:.31,grain:.61,light:.923})
    draw('sprig',[[s*70,206,-51,0],[s*112,185,-81,15],[s*130,156,-101,22],
      [s*(131+4*r),127+d*.5,-106,21],[s*(120+7*r),101+d,-114,18],[s*(119+13*r),83+d,-133,13],
      [s*(124+14*r),71+d,-146,8],[s*(136+9*r),65+d,-148,4],[s*(152-3*r),68-7*r,-141+16*r,0]],
      {normal:[s*.78,.21,-.76],turn:s*.45,depth:.482,bend:.208,wind:.336,grain:.72,light:.98})
    draw('sprig',[[s*83,218,38,0],[s*114,222,59,17],[s*134,209,34,21],
      [s*143,193,4,19],[s*143,180-d*.5,-32,19],[s*147,164-d,-67,16],
      [s*(148-9*r),152-d,-86,9],[s*(140-11*r),141-26*r,-105,0]],
      {normal:[s,.27,.06],turn:s*.58,depth:.5,bend:.181,wind:.328,grain:.59,light:.969})
    draw('sprig',[[s*87,229,28,0],[s*119,240,43,14],[s*138,226,14,21],
      [s*151,210+d*.5,-13,24],[s*154,188+d,-49,22],
      [s*153,164+d,-84,17],[s*158,157+d,-113,11],[s*174,164+d,-131,6],[s*183,182+d,-131,0]],
      {normal:[s,.36,.19],turn:s*.51,depth:.51,bend:.16,wind:.367,grain:.71,light:1.008})
    draw('sprig',[[s*79,211,29,0],[s*120,214,51,9],[s*141,196,31,13],
      [s*147,186,10,12],[s*143,180,-18,10],[s*143,176,-39,6],[s*148,176,-63,0]],
      {normal:n,turn:s*.31,depth:.39,bend:.184,wind:.232,grain:.38,light:1.047})
    // Long sweep with a curled end above the ear, set against two
    // shorter outward turns. The two sides break at different heights.
    draw('sprig',[[s*47,273,43,0],[s*95,275,61,16],[s*124,269,53,25],
      [s*144,247+d*.5,28,28],[s*150,233+d,-11,25],[s*148,226+d,-57,23],
      [s*(158-9*r),210+d,-90,17],[s*(173-16*r),218+d,-119,11],
      [s*(183-15*r),234-5*r,-138,6],[s*(181-3*r),253-39*r,-136-28*r,0]],
      {normal:[s,.46,.05],turn:s*.57,depth:.532,bend:.197,wind:.317,grain:.72,light:1.02})
    draw('sprig',[[s*56,247,43,0],[s*94,262,61,14],[s*122,260,68,21],
      [s*144,244,58,20],[s*153,226-d,42,19],[s*155,206-d,15,14],
      [s*(165+4*r),202-d,-15,7],[s*(179+2*r),213-18*r,-35,0]],
      {normal:[s,.47,.4],turn:s*.52,depth:.42,bend:.157,wind:.345,grain:.64,light:1.09})
    draw('sprig',[[s*71,273,26,0],[s*104,267,33,19],[s*129,246,-6,26],
      [s*140,236,-39,24],[s*148,209-d*.56,-67,24],[s*156,187-d,-98,18],
      [s*157,161-d,-117,13],[s*145,148-d,-130,7],[s*123,139-d,-143,0]],
      {normal:[s,.16,-.14],turn:s*.43,depth:.49,bend:.185,wind:.38,grain:.68,light:1.051})
  }
  // The rear crown turns into the nape on a loose spiral. Larger
  // raised sections alternate with small, independently animated ends.
  for(let i=-4;i<=4;i++){
    const a=i*.308,s=sin(a),c=cos(a),k=sin(3.845*i+1.5)
    const fall=cos(2.49*i+.59),turn=sin(1.86*i+1.1),side=23*sin(.78*i+.467)
    draw('sprig',[[s*27-17,269,44,0],[s*42-16,307-13*s*s,26,16],
      [s*69-7+7*k,337-24*s*s+6*turn,-36,25],[s*91+6*turn,318-26*s*s+7*k,-58*c-39,29],
      [s*115+side*.61,283-12*s*s+6*k,-79*c-59,29],[s*132+side,231+6*fall,-112*c-61,28],
      [s*143+12*k,197+11*turn,-122*c-62,28],[s*129+12*k,154+13*fall,-136*c-61,23],
      [s*118+21*turn,129+16*fall,-119*c-69,17],[s*106+21*turn+13*fall,109+17*turn,-108*c-78,11],
      [s*89+21*k+14*fall,92+19*turn,-89*c-89+12*k,6],[s*94+18*k+11*fall,83+26*turn,-80*c-83+16*turn,0]],
      {normal:[s,.43,-c],turn:.26+turn*.41,depth:.48,bend:.215,wind:.36+.034*k,grain:.72,light:1.019+.079*k})
  }
  bangs(g)
}

function willow(g:Groom){
  const lock=g.lock.bind(g)
  const front:Point=[0,.61,1]
  // Exposed forehead and a pair of long cheek wisps. The heavier side
  // sweeps across the temple, tapering to a separate wing behind the ear.
  lock([[-32,268,78],[-72,281,98],[-102,249,86],[-116,209,67],[-126,193,36],[-139,187,6]],
    28,16,{face:[-.68,.61,.87],wind:.23,light:.932,bias:.44,twist:-.6})
  lock([[1,274,79],[-54,286,126],[-84,256,113],[-103,203,93],[-122,179,73],[-129,145,61],[-121,106,74]],
    19,12,{face:front,wind:.29,bias:.56,twist:.82,light:1.098})
  lock([[-79,216,48],[-107,189,54],[-116,142,47],[-119,119,52],[-110,90,49],[-121,73,36]],
    16,10,{face:[-.66,.33,1],light:.86,bias:.38,wind:.32,twist:-.58})
  lock([[-23,267,71],[-46,292,115],[-79,270,119],[-95,220,115],[-92,195,123],[-83,184,117]],
    13,8,{face:front,bias:.44,light:1.153,wind:.37,twist:-.81})
  lock([[-48,244,64],[-31,286,118],[21,280,128],[73,262,114],[113,246,78],[134,258,32]],
    29,17,{face:front,light:1.14,wind:.28,bias:.45,twist:.56})
  lock([[-56,245,58],[-26,277,121],[3,261,135],[45,239,131],[83,234,105],[112,242,81]],
    18,11,{face:front,light:1.09,bias:.56,wind:.41,twist:-.42})
  lock([[-39,243,69],[-23,273,127],[4,247,139],[5,208,147],[-7,188,136]],
    11,7,{face:front,wind:.25,bias:.46,light:1.14})
  lock([[-45,246,78],[-30,274,125],[-41,245,139],[-55,212,133],[-52,193,136]],
    8,6,{face:front,wind:.33,bias:.59,light:.97})
  lock([[12,245,86],[71,252,111],[109,216,87],[121,182,48],[118,157,43],[108,125,49]],
    23,14,{face:[.43,.36,.94],wind:.24,bias:.53,twist:.58})
  lock([[54,243,75],[95,229,108],[119,194,83],[117,149,76],[127,110,65],[136,79,44],[129,58,33]],
    16,11,{face:front,wind:.39,bias:.42,twist:-1.06,light:1.19})
  lock([[67,236,63],[112,208,69],[126,166,66],[147,124,52],[172,126,24]],
    9,6,{face:front,light:1.12,bias:.42,wind:.54})
  lock([[-21,283,74],[24,288,132],[73,273,131],[123,279,96],[149,305,53]],
    7,5,{face:front,light:1.26,wind:.63,bias:.437,fine:true})
  lock([[-84,225,55],[-114,197,86],[-124,151,81],[-114,127,87],[-98,113,91]],
    4,2.6,{face:front,light:1.167,wind:.46,fine:true,bias:.373})
}

function tideKnot(g:Groom){
  const lock=g.lock.bind(g)
  const gather={pin:true,wind:0}
  // There are two flows here. Over the parietal bone the comb strokes
  // travel backwards. Beneath the occiput they turn upwards to the tie.
  for(let i=-5;i<=5;i++){
    const a=i*.273,s=sin(a),c=cos(a),b=abs(s),k=sin(i*3.741)
    lock([
      [s*67,83+36*b,-91*c-11],[s*103,98+33*b,-115*c-18],
      [s*121,148+23*b,-136*c-26],[s*120+6,208+5*b,-135*c-22],
      [s*93+13,251+10*b,-119*c-41],[s*39+22,280+5*k,-139],
      [22+s*15,305,-153]
    ],28+5*k,18+3*k,{...gather,face:[s+.09,.43,-c],twist:.41*k,light:.845+.08*k,bias:.45})
    if(i%2===0)lock([
      [s*68,132+22*b,-88*c-6],[s*92-6,108+23*b,-112*c-23],
      [s*83-8,91+19*b,-94*c-28],[s*84-5,72+16*b,-87*c-29],[s*75+5,61+16*b,-82*c-12]
    ],17,11,{face:[s,.08,-c],wind:.27,light:.72,bias:.47,twist:.36*s})
  }
  for(let i=-6;i<=6;i++){
    const a=i*.225,s=sin(a),c=cos(a),q=s*s,k=sin(i*7.16-.7)
    lock([
      [s*78,256-42*q,78*c-5],[s*103,275-55*q,94*c-1],
      [s*123+2,311-74*q+4*k,63*c+4],[s*128+5,325-95*q+5*k,6-24*q],
      [s*117+6,320-86*q+4*k,-71-13*q],[s*87+16,315-58*q,-112-14*q],
      [s*40+18,304-30*q,-138],[s*15+23,298,-159]
    ],28+3*k,17+2*k,{...gather,face:[s,.8,c],light:1+.083*k,twist:.46*k,bias:.47})
    if(abs(i)>=3){
      lock([
        [s*93,227-19*q,56*c+12],[s*119,232-24*q,84*c-5],[s*145,228-28*q,30*c-13],
        [s*128+6,247-26*q,-76],[s*82+17,283-27*q,-126],[s*19+23,299,-156]
      ],25,14,{...gather,face:[s,.73,.27],light:.86+.11*k,twist:.57*k,bias:.44})
    }
  }
  for(const s of [-1,1]){
    lock([[s*84,188,-24],[s*117,165,-52],[s*122,118,-41],[s*109,89,-26],[s*121,76,-19]],
      13,9,{face:[s,.2,.48],wind:.29,light:.89,twist:.48*s})
    lock([[s*78,225,18],[s*133,205,32],[s*141,174,-12],[s*126,150,-59],[s*139,127,-77]],
      11,8,{face:[s,.31,.76],wind:.36,bias:.53,light:1.14})
  }
  lock([[7,267,78],[34,320,91],[78,348,57],[131,316,21],[156,319,-7]],
    9,5,{face:[0,1,.55],wind:.76,light:1.19,twist:-.62})
  lock([[-19,269,36],[-41,327,67],[-38,358,37],[-17,371,22],[9,367,12]],
    5,3.4,{face:[0,1,.66],wind:.88,light:1.35,fine:true})

  // The short down below the tie closes the seam where the two flows
  // part around the ear. Roots are buried under the gathered layers.
  for(let i=-5;i<=5;i++){
    const a=.269*i,s=sin(a),c=cos(a),k=cos(i*6.97+.92)
    lock([
      [s*81+5,228,-c*104-19],[s*107+11,184+6*k,-c*118-17],
      [s*111+3,139+6*k,-c*118-18],[s*99-2,94+26*s*s+7*k,-c*111-21],
      [s*85-3,68+18*s*s+7*k,-c*93-21],[s*73+7,59+18*s*s+5*k,-c*71-19]
    ],24+4*k,11+2*k,{face:[s,.31,-c],wind:.16,light:.746+.083*k,bias:.56,twist:.27*k})
    if(i%2===1||i%2===-1)lock([
      [s*71,96+25*s*s,-c*93-13],[s*102-4,110+15*s*s+5*k,-c*128-14],
      [s*121-9,156+11*k,-c*139-24],[s*127,213-5*k,-c*139-32],
      [s*107+16,263+4*k,-c*116-52],[s*22+26,294,-149]
    ],17+2*k,11+2*k,{...gather,face:[s,.29,-c],bias:.55,twist:.32*s,light:.956+.041*k})
  }
  // Anchor the pony below the wrap, then arc up and away from the neck.
  for(let i=-4;i<=4;i++){
    const a=i*.729,s=sin(a),c=cos(a),k=sin(i*4.12)
    lock([
      [19+s*16,294+c*17,-133],[33+s*21,314+c*24,-173],
      [58+s*37,335+c*31+8*k,-216],[97+s*49,299+c*46+8*k,-261],
      [125+s*58,229+26*k,-291-c*54],[111+s*65,160+32*k,-298-c*62],
      [83+s*72,89+35*k,-286-c*53],[109+s*62,35+26*k,-259-c*47],
      [159+s*65,13+31*k,-251-c*42]
    ],36+5*k,28+3*k,{pony:1,face:[s,.51*c,-c],wind:.74+.16*k,bias:.57,light:.94+.147*k,twist:.57*c})
  }
  lock([[25,293,-139],[31,344,-175],[53,382,-219],[105,374,-287],[148,314,-316],[175,222,-311],[170,143,-269],[193,81,-237],[234,63,-231],[257,94,-228]],
    31,23,{pony:0.94,face:[.32,1,-.37],wind:.94,bias:.47,light:1.127,twist:.87})
  lock([[7,286,-142],[-2,320,-190],[-11,340,-249],[-7,310,-311],[27,259,-334],[16,174,-361],[-21,131,-342],[-42,109,-307]],
    25,16,{pony:0.81,face:[-.58,.82,-.56],light:1.1,wind:.92,bias:.54,twist:-.63})
  lock([[34,296,-141],[72,325,-168],[143,305,-218],[211,231,-252],[221,159,-283],[203,87,-314],[214,46,-324],[263,21,-301]],
    24,16,{pony:0.97,face:[.49,.83,-.37],wind:.92,twist:.7,bias:.41,light:1.13})
  lock([[20,300,-134],[38,337,-181],[86,376,-229],[145,346,-279],[190,298,-287],[219,279,-248],[231,296,-207]],
    14,10,{pony:0.516,face:[.29,.96,-.61],light:1.19,wind:.82,bias:.51,twist:.81})
  lock([[28,303,-137],[46,354,-184],[87,389,-230],[161,361,-248],[224,267,-282],[253,227,-247],[267,247,-221]],
    5,4,{pony:0.55,face:[.46,1,-.33],wind:1.08,light:1.28,fine:true})
  lock([[25,291,-142],[39,290,-181],[58,267,-218],[73,224,-237],[66,193,-247],[53,171,-239],[41,168,-228]],
    17,9,{pony:0.64,face:[.42,1,-.11],wind:.53,light:1.08,bias:.43,twist:.59})
  lock([[21,293,-136],[79,321,-177],[130,302,-203],[193,247,-236],[227,155,-263],[257,74,-289],[290,65,-278]],
    12,8,{pony:0.94,face:[.46,1,-.31],wind:1.03,bias:.53,twist:.42,light:1.14})
  lock([[21,297,-132],[16,339,-192],[58,361,-251],[118,323,-303],[148,245,-347],[133,169,-369],[95,129,-365],[84,96,-348],[97,57,-325]],
    20,14,{pony:0.99,face:[-.28,.84,-.47],wind:.964,light:1.05,twist:-.43,bias:.527})
  g.tie()
  // Split ends of the short red wrap fall outside the dark pony.
  for(const s of [-1,1]){
    lock([[s*26+19,315,-146],[s*45+26,304,-155],[s*49+30,285,-161],[s*42+31,271,-188],[s*48+36,236,-209],[s*54+39,219,-233]],
      14,4.6,{face:[s,.147,-.29],ribbon:0xe0492c,pin:true,bias:.48,wind:.34,twist:.82*s})
    lock([[s*23+19,296,-151],[s*43+22,286,-154],[s*35+27,264,-173],[s*32+31,243,-178]],
      11,4.7,{face:[s,.17,-.37],ribbon:0xff8b38,pin:true,bias:.44,wind:.34,twist:-.63*s})
  }
  bangs(g)
}

function reed(g:Groom){
  const lock=g.lock.bind(g)
  const front:Point=[0,.56,1]
  // High side part. The long blades turn away from the eye before
  // narrowing into tips. Shorter breaks cross them at the temple.
  lock([[-53,252,53],[-43,286,104],[2,275,135],[49,256,131],[99,246,95],[128,260,61]],
    30,21,{face:front,bias:.51,light:1.12,wind:.39,twist:.62})
  lock([[-65,251,51],[-52,275,113],[-24,254,145],[19,227,151],[67,204,133],[87,189,116]],
    23,15,{face:front,bias:.48,wind:.36,light:1.107,twist:-.64})
  lock([[-24,249,84],[5,271,127],[34,247,148],[76,229,136],[103,228,116],[115,233,104]],
    15,11,{face:front,bias:.57,light:1.17,wind:.41,twist:.5})
  lock([[-41,260,71],[-46,270,115],[-34,242,136],[-10,212,149],[19,194,143]],
    15,9,{face:front,bias:.43,wind:.32,light:1.04})
  lock([[-34,241,81],[-68,257,108],[-87,231,111],[-97,200,95],[-113,185,57]],
    22,14,{face:[-.34,.42,.98],bias:.47,wind:.24,twist:-.67,light:.962})
  lock([[-52,244,55],[-57,268,117],[-68,243,125],[-72,214,117],[-62,202,119]],
    13,8,{face:front,bias:.42,wind:.32,light:1.14})
  lock([[-44,248,72],[-85,265,93],[-115,240,69],[-132,217,57],[-154,218,37]],
    16,11,{face:front,bias:.47,wind:.41,twist:.58})
  lock([[46,239,67],[79,243,107],[108,216,86],[124,179,67],[129,141,57]],
    19,11,{face:[.6,.45,.88],light:.86,bias:.48,wind:.21})
  lock([[9,267,82],[62,271,117],[104,235,111],[128,198,82],[156,188,45]],
    22,13,{face:front,light:1.11,bias:.43,wind:.48,twist:.55})
  lock([[9,254,83],[51,279,133],[99,264,101],[139,244,89],[154,254,74]],
    11,7,{face:front,bias:.46,light:1.16,wind:.71})
  lock([[-57,237,67],[-23,267,131],[17,247,153],[45,209,143],[49,188,137]],
    5,3.1,{face:front,bias:.41,light:1.24,wind:.37,fine:true})
}

function skylark(g:Groom){
  const lock=g.lock.bind(g)
  // Feathered undercut. The lower row runs close to the occiput while
  // the second row sweeps upward behind the exposed ears.
  for(let i=-5;i<=5;i++){
    const a=i*.284,s=sin(a),c=cos(a),k=sin(7.51*i+.39)
    lock([
      [s*94,208,-c*94-9],[s*117+4,186,-c*128-17],
      [s*116+10,137+8*k,-c*128-17],[s*108+9,102+9*k,-c*109-23],
      [s*96+11,62+12*k,-c*92-23]
    ],27+3*k,16,{face:[s,.076,-c],wind:.19,twist:.41*k,light:.81+.10*k,bias:.52})
    lock([
      [s*61,261,-57*c-14],[s*108+2,244,-114*c-17],
      [s*125+4,192-12*k,-126*c-23],[s*124+17,148+13*k,-131*c-17],
      [s*127+16,119+8*k,-128*c-22],[s*120+31,81+19*k,-130*c-27]
    ],29+2*k,15+3*k,{face:[s,.67,-c],wind:.31,twist:.47*k,bias:.54,light:.91+.076*k})
  }
  for(let i=-6;i<=6;i++){
    const a=.249*i,c=cos(a),s=sin(a),k=cos(4.313*i)
    lock([
      [-51+s*32,264,37],[-49+s*53,305,19-39*c],
      [s*91-20,307+6*k,-83*c-12],[s*121+2,269+7*k,-113*c-15],
      [s*138+2,215+17*k,-143*c-22],[s*144+16,166+16*k,-149*c-23],
      [s*149+39,121+26*k,-146*c-21]
    ],32+4*k,21+5*k,{face:[s*.23,1,-c*.56],wind:.48+.1*k,twist:.63*s,light:1+.117*k,bias:.51})
    if(i%2!==0)lock([
      [s*37-46,252,25],[s*51-32,306,-48*c],[s*95+8,303+6*k,-86*c-11],
      [s*132+34,253+14*k,-130*c-21],[s*142+58,218+19*k,-146*c-36],
      [s*133+75,226+19*k,-151*c-29]
    ],19,13,{face:[s*.31,1,-c*.57],wind:.64,twist:.56*c,light:1.087,bias:.495})
  }
  for(const s of [-1,1]){
    lock([[s*91,202,39],[s*112,187,42],[s*115,161,39],[s*109,127,46]],
      17,10,{face:[s,.41,.88],light:.71,wind:.11,bias:.4})
    lock([[s*61,243,51],[s*112,235,59],[s*129,204,25],[s*134,176,-13],[s*142,173,-43]],
      23,16,{face:[s,.47,.79],light:.85,bias:.47,wind:.22,twist:-s*.58})
    lock([[s*53,257,48],[s*92,269,71],[s*123,241,59],[s*148,221,24],[s*162,236,-21]],
      18,13,{face:[s,.64,.63],light:.997,bias:.46,wind:.44,twist:s*.64})
    lock([[s*83,221,-26],[s*125,180,-41],[s*132,141,-56],[s*141,120,-76],[s*164,130,-102]],
      16,11,{face:[s,.46,-.42],light:.93,wind:.39,bias:.37,twist:s*.46})
    lock([[s*80,253,26],[s*119,253,13],[s*153,226,-9],[s*161,202,-33],[s*177,185,-53]],
      8,5,{face:[s,.63,.36],wind:.54,light:1.11,fine:true})
  }
  const front:Point=[0,.69,1]
  lock([[-62,254,29],[-62,291,74],[-18,311,105],[42,293,113],[91,270,87],[119,240,51]],
    30,19,{face:front,wind:.37,light:1.147,twist:-.51,bias:.41})
  lock([[-63,252,37],[-40,306,83],[18,334,84],[88,321,71],[142,282,51],[163,259,26],[187,251,-3]],
    30,21,{face:front,wind:.51,bias:.51,light:1.093,twist:.68})
  lock([[-39,282,34],[-5,326,37],[58,326,42],[121,300,19],[158,305,3],[182,327,-14]],
    22,16,{face:front,wind:.69,bias:.45,light:1.17,twist:.56})
  lock([[-50,257,48],[-101,271,67],[-134,245,28],[-147,217,-8],[-160,209,-32]],
    16,12,{face:front,light:1.12,wind:.43})
  lock([[-50,252,56],[-63,294,78],[-100,301,61],[-129,283,31],[-142,256,14]],
    15,11,{face:front,bias:.42,wind:.46,light:1.057})
  lock([[-37,269,37],[-43,313,67],[-9,342,85],[53,354,82],[102,357,73],[127,375,44]],
    12,9,{face:front,bias:.49,wind:.74,light:1.228,twist:-.38})
  lock([[12,277,34],[57,306,59],[108,306,83],[163,275,49],[189,279,26],[204,289,13]],
    9,5,{face:front,wind:.72,light:1.187,bias:.51,fine:true})
  lock([[-68,266,58],[-92,304,77],[-104,326,44],[-92,345,34],[-79,347,25]],
    6,4,{face:front,bias:.4,wind:.66,light:1.24,fine:true})
  lock([[-48,274,18],[-97,289,-44],[-119,249,-105],[-121,198,-137],[-93,146,-145],[-84,119,-137]],
    26,15,{face:[-.48,.95,-.52],wind:.49,light:1.11,bias:.55,twist:.59})
  lock([[-52,267,15],[-109,279,-17],[-127,248,-72],[-142,218,-86],[-167,204,-79]],
    22,13,{face:[-.62,1,-.48],wind:.47,light:1.14,twist:.47})
  lock([[-37,272,24],[-65,318,-31],[-95,282,-92],[-117,243,-125],[-152,232,-144]],
    18,11,{face:[-.52,.93,-.53],wind:.51,light:1.148,bias:.49,twist:-.52})
  lock([[42,275,58],[87,294,31],[136,274,31],[160,239,6],[168,208,-37],[189,187,-67],[201,186,-92]],
    19,14,{face:[.42,.87,.65],light:1.152,bias:.47,wind:.49,twist:.53})
  bangs(g)
}

// The long style divides at a low point on the left. A wide section
// sweeps past one temple while two fine hooks break across the other.
function centrePart(g:Groom){
  const leaf=g.panel.bind(g)
  for(const s of [-1,1]){
    const k=s<0?1:0
    const stem:Point=[s*.38,.22,.937]
    const shape={normal:stem,turn:s*-.28,depth:.24,bend:.173,light:1.012,wind:.237}
    leaf('fringe',[[-27,271,38,0],[-25+12*s,298,83,18],[-19+33*s,279,122-6*k,26],
      [-16+59*s,243,134-13*k,29],[-10+86*s,218+11*k,111-9*k,24],
      [s*102,210,83,16],[s*128,201,51,9],[s*132,183,22,0]],shape)
    leaf('fringe',[[-23,273,38,0],[-26+23*s,302,77,19],[-13+s*56,288,109,27],
      [-7+88*s,257,105,26],[s*111,225,78,16],[s*129,218,49,9],[s*142,226,21,0]],
      {...shape,normal:[s*.68,.31,.81],light:.906})
    leaf('fringe',[[-19,276,47,0],[-22+s*8,301,98,7],[-15+s*41,269,132-7*k,9],
      [-6+s*74,240+9*k,129-13*k,7],[93*s,218+7*k,103,6],[s*118,202,84,0]],
      {...shape,light:1.116,wind:.33})
    leaf('cheek',[[s*74,213,34,0],[s*101,218,77,14],[s*113,181,55,16],
      [s*114,149,51,12],[s*110,126,67,8],[s*103,101,73,0]],
      {normal:[s*.74,.2,.87],turn:s*.26,wind:.176,depth:.29,bend:.15,light:.836})
    leaf('cheek',[[s*81,232,46,0],[s*114,220,79,8],[s*123,181,71,10],
      [s*127,138,66,8],[s*116,96,82,6],[s*122,64-23*k,91,3],[s*132,58-36*k,94,0]],
      {normal:[s*.63,.17,.79],turn:-s*.43,wind:.384,depth:.22,light:1.062,grain:.71})
  }
  leaf('part',[[-14,264,33,0],[-26,282,77,20],[-20,263,114,23],
    [-8,235,126,20],[3,219,121,15],[9,205,106,0]],
    {normal:[.07,.16,1],depth:.323,bend:.166,wind:0,light:.71})
  leaf('fringe',[[-21,261,53,0],[-24,273,113,12],[-18,249,138,19],
    [7,227,147,22],[36,215,143,19],[65,217,129,11],[88,208,112,4],[97,198,106,0]],
    {normal:[0,.3,1],turn:-.37,depth:.241,bend:.147,light:1.082,wind:.237})
  leaf('fringe',[[-19,245,83,0],[-23,261,119,9],[-19,243,141,12],[-5,213,145,10],
    [15,197,141,6],[28,196,140,3],[34,201,139,0]],
    {normal:[.04,.29,1],turn:-.21,depth:.284,bend:.17,light:1.016,wind:.304})
  leaf('fringe',[[-24,269,56,0],[-25,280,119,7],[-13,249,148,7],
    [13,228,152,6],[44,220,144,3],[66,220,131,0]],
    {normal:[.11,.31,1],depth:.249,bend:.18,fine:true,light:1.21,wind:.29})
  leaf('fringe',[[-22,265,59,0],[-33,278,113,7],[-44,251,136,12],[-50,222,138,11],
    [-49,195,135,6],[-39,185,132,4],[-33,178,126,0]],
    {angle:-.31,depth:.281,bend:.168,light:1.137,wind:.306})
}

function gathered(g:Groom,high:boolean){
  const sheet=g.panel.bind(g)
  for(const s of [-1,1]){
    sheet('part',[
      [s*3,298,28,0],[s*18,319,43,10],[s*63,298,47,20],
      [s*99,266,49,24],[s*115,245,15,16],[s*115,244,-22,13],[s*123,252,-54,0]
    ],{angle:s*1.49,depth:.17,bend:.131,wind:0,light:.947})
    sheet('part',[
      [s*3,306,8,0],[s*28,322,11,6],[s*75,300,13,10],
      [s*103,268,5,8],[s*115,261,-23,6],[s*128,263,-42,0]
    ],{angle:s*1.42,depth:.17,bend:.11,wind:.08,light:1.086})
    sheet('part',[
      [s*76,226,31,0],[s*103,232,56,15],[s*114,212,32,19],
      [s*118,211,10,14],[s*130,224,-17,11],[s*123,246,-51,0]
    ],{angle:s*1.54,depth:.218,bend:.134,wind:0,light:.847})
    sheet('part',[
      [s*91,208,21,0],[s*114,201,39,9],[s*112,193,29,8],
      [s*123,199,5,13],[s*124,221,-29,8],[s*121,243,-53,0]
    ],{angle:s*1.51,depth:.219,bend:.12,wind:0,light:.803})
    if(high)sheet('part',[
      [s*91,135,-47,0],[s*122,146,-49,13],[s*125,179,-53,18],
      [s*123,229,-55,17],[s*128,251,-51,0]
    ],{angle:s*1.79,depth:.26,bend:.166,wind:0,light:.85})
  }
}

function halfTied(g:Groom){
  const sheet=g.panel.bind(g)
  for(let i=-5;i<=5;i++){
    const a=i*.269,s=sin(a),c=cos(a),k=sin(i*4.01),sign=s<0?-1:1
    sheet('veil',[
      [s*46,290,-38*c+8,0],[s*75,299+11*k,-91*c-8,25],
      [s*114,252,-124*c-21,33],[s*126,175,-138*c-25,32],
      [s*137,78,-107*c-72,35],[s*154,-18,-49*c-121,39],
      [s*169,-117,-64*c-116,41],[s*185+12*k,-201+13*k,-86*c-125,39],
      [s*214+3*k,-268+11*k,-64*c-118,30],[s*203-11*k,-321+11*k,-63*c-124,14],
      [s*181+21*k,-361-18*k,-74*c-118,6],[s*170+31*k,-377+15*k,-111*c-111,0]
    ],{angle:Math.PI-a,turn:a*.59,wind:.87+.159*k,depth:.273,bend:.169,light:.76+.084*k})
    if(i%2===0||abs(i)===5)sheet('veil',[
      [s*44,278,-51*c-22,0],[s*113,254,-111*c-53,26],
      [s*139,164,-124*c-57,33],[s*153,77,-94*c-108,32],
      [s*181,-42,-71*c-123,30],[s*196,-161,-85*c-124,32],
      [s*220+16*k,-239+18*k,-89*c-146,25],[s*199,-312+34*k,-87*c-137,16],
      [s*206,-360+19*k,-71*c-118,7],[s*230+sign*17,-374+13*k,-81*c-102,0]
    ],{angle:Math.PI-a,turn:a*.38,depth:.212,bend:.137,wind:1+.17*k,light:.916+.036*k})
  }
  gathered(g,false)
  for(const s of [-1,1]){
    const bias=s<0?7:-7
    const frame={angle:s*1.02,turn:-s*.89,depth:.286,bend:.142,wind:.68}
    if(s<0){
      sheet('over',[
      [s*101,242,-46,0],[s*130,265,-49,22],[s*159,244,-51,27],
      [s*168,180,-42,29],[s*165,99,-18,29],[s*155,26,29,25],
      [s*146,-34,74,26],[s*131,-87,112,28],[s*101,-134+bias,137,22],
      [s*87,-178+bias,149,14],[s*98,-211+bias,151,8],[s*116,-227+bias,147,3],
      [s*137,-228+bias,131,0]
    ],frame)
    sheet('over',[
      [s*113,261,-48,0],[s*137,260,-33,14],[s*153,219,-22,20],
      [s*155,133,-16,22],[s*146,54,13,22],[s*134,-11,66,19],
      [s*125,-47,90,17],[s*96,-88,121,16],[s*77,-127,139,12],
      [s*76,-170,154,7],[s*90,-196,155,3],[s*108,-201,142,0]
    ],{...frame,turn:-s*1.32,depth:.184,light:.87,wind:.55})
    sheet('over',[
      [s*119,261,-44,0],[s*150,262,-48,19],[s*177,228,-44,23],
      [s*185,149,-36,20],[s*183,84,-16,15],[s*170,13,36,15],
      [s*157,-56,87,18],[s*143,-110,123,17],[s*114,-157,143,11],
      [s*101,-193,155,6],[s*118,-227,153,4],[s*144,-248,144,2],
      [s*162,-244,129,0]
    ],{...frame,depth:.235,light:1.106,wind:.707,loft:13})
    sheet('over',[
      [s*122,230,-33,0],[s*157,212,-28,4],[s*172,140,-12,5],[s*166,63,8,4],
      [s*140,-11,62,3.3],[s*115,-57,113,4.2],[s*86,-109,141,5],
      [s*70,-168,147,4],[s*56,-206,143,3],[s*57,-230,155,1.7],
      [s*74,-240,141,0]
    ],{...frame,fine:true,wind:.79,light:1.177,loft:11})
    sheet('over',[
      [s*108,241,-39,0],[s*148,219,-9,1.7],[s*162,167,13,2],
      [s*160,81,32,2.2],[s*146,14,55,1.8],[s*129,-16,92,1.1],[s*126,-45,114,0]
    ],{...frame,fine:true,wind:.67,light:1.09,loft:8})
    }else{
      for(let i=-1;i<=1;i++){
        sheet('veil',[[88,237,-21,0],[123,260,-35,19],[142,217,-35+11*i,21],
          [157,166,-56+16*i,21],[151+16*i,89,-79+13*i,22],
          [173+14*i,8,-108+17*i,21],[174+9*i,-71,-132+13*i,22],
          [194+19*i,-138,-129+18*i,19],[218+19*i,-179,-145+13*i,14],
          [243+13*i,-194,-172,8],[262+9*i,-181,-199,0]],
          {normal:[.84,.1,.41],turn:.37,depth:.37,wind:.651+.111*i,light:1.04-.07*i})
      }
    }
    sheet('veil',[
      [s*107,250,-57,0],[s*135,243,-64,21],[s*157,215,-82,28],
      [s*165,151,-112,27],[s*165,47,-147,24],[s*182,-66,-148,23],
      [s*210,-145,-133,18],[s*242,-199,-153,17],[s*259,-251,-178,10],
      [s*238,-284,-182,4],[s*225,-307,-165,0]
    ],{...frame,angle:s*1.77,turn:s*.41,wind:1.14,light:1.088})
    sheet('veil',[
      [s*91,223,-36,0],[s*133,220,-74,4],[s*161,161,-96,4.5],
      [s*183,84,-125,3],[s*188,13,-153,2.4],[s*205,-39,-155,2],[s*197,-92,-149,0]
    ],{...frame,angle:s*1.77,turn:s*.41,fine:true,wind:1.13,light:1.25})
  }
  // A cord woven along one temple, ending in a seed of pale brass.
  for(let i=0;i<3;i++){
    const braid:Station[]=[]
    for(let j=0;j<=18;j++){
      const t=j/18,a=j*1.04+i*TAU/3
      const x=-97-75*sin(1.59*t)-9*sin(a)
      const y=260-87*t+17*sin(t*3.14)+8*cos(a)
      const z=13-71*t+6*sin(a)-29*exp(-t*28)
      braid.push([x,y,z,j&&j!==18?8:0])
    }
    sheet('bow',braid,{normal:[-.891,.23,.61],depth:.76,bend:.18,trim:[0x436675,0x274655,0xba8444][i],wind:0})
  }
  sheet('bow',[[-130,184,-73,0],[-160,181,-51,12],[-174,179,-56,15],[-182,172,-47,12],[-181,160,-40,0]],
    {normal:[-.92,.23,.44],depth:.7,trim:0xdbab59,wind:.024})
  for(const i of [-1,1])sheet('bow',[[-151,192,-56,0],[-173,178,-51,8],[-192,137,-65,10],
    [-196+i*8,86,-71,11],[-191+i*16,47,-81,9],[-173+i*18,13,-79,7],[-176+i*19,-17,-81,0]],
    {normal:[-.94,.1,.53],turn:.87*i,depth:.143,bend:.263,trim:i<0?0x28506a:0xa97848,wind:.36+.07*i})
  bangs(g)
}

// A short stepped fringe with one extended cheek section. The cut arcs
// upward on the same side as the shorter hem of the bob.
function bronze(g:Groom){
  const leaf=g.panel.bind(g)
  for(let i=-4;i<=4;i++){
    const f=i*.25,h=sin(i*3.05+.7),r=abs(f)
    const x=f*113,y=207-5*h-13*f*r-8*r
    const z=133-55*f*f
    leaf('fringe',[[-22+32*f,270,32,0],[-17+56*f,310-r*r*16,75-23*f*f,14],
      [-11+81*f,287,116-31*f*f,23],[-3+102*f,258-12*r,135-42*f*f,22],
      [x-2,y+19,z+7,20],[x+1,y+8,z+5,18],[x+7,y,z,11],[x+13,y+3,z-12,0]],
      {normal:[f*.77,.16,1],turn:f*.32,depth:.296,bend:.169,arc:.035,wind:.174+.026*h,
       light:.973+.058*h})
    if(i%2===0)leaf('fringe',[[-14+37*f,276,51,0],[-17+68*f,295,111-27*r,6],
      [-4+93*f,261,136-35*f*f,8],[x-8,y+18,z+13,7],[x+4,y+2,z+9,5],
      [x+14,y-5,z-6,0]],{normal:[f*.7,.11,1],depth:.222,bend:.155,light:1.15,wind:.264})
  }
  leaf('cheek',[[76,245,38,0],[108,226,71,22],[123,167,54,24],[118,116,68,22],
    [103,65,87,16],[85,38,95,12],[78,15,93,7],[81,0,87,0]],
    {normal:[.84,.17,.66],turn:-.6,wind:.31,depth:.353,bend:.185,light:1.025})
  leaf('cheek',[[-85,215,46,0],[-106,200,63,10],[-110,167,48,10],
    [-104,139,54,7],[-96,122,66,0]],{angle:-.82,depth:.245,wind:.19,light:.904})
}

function roundBob(g:Groom){
  const leaf=g.panel.bind(g)
  // A close, almost continuous drape. Neighbouring sheets overlap at
  // the widest station. Change where each tip turns under the jaw.
  for(let i=-6;i<=6;i++){
    const a=i*.28,s=sin(a),c=cos(a)
    const k=cos(i*7.12+.9),j=sin(i*4.35+.83)
    const startX=-16+13*s
    leaf('bob',[
      [startX,286,-c*37+15,0],[s*43-11,316+7*k,-c*66-11,21],
      [s*86-8,289+6*j,-c*113-14,27],[s*118-4,239+7*j,-c*143-12,29],
      [s*132+2,177+5*k,-c*149-15,29],[s*139+4,113+7*k,-c*141-27,29],
      [s*144+4,66+6*k,-c*139-25,26],[s*134+5,29+9*k,-c*114-31,22],
      [s*117+9,11+6*j,-c*90-25,12],[s*98+8*j,4+5*k,-c*71-16,0]
    ],{angle:Math.PI-a,wind:.466+.071*k,bend:.158,depth:.321,light:.871+.085*j})
    if(i%2===0||abs(i)===5)leaf('bob',[
      [startX,274,17,0],[s*63-8,315+7*k,-c*81-13,17],
      [s*101-4,276,-c*128-17,21],[s*126,201,-c*145-26,24],
      [s*145+6,121+8*k,-c*151-30,23],[s*151+7,74+8*j,-c*147-32,19],
      [s*145+6,36+5*k,-c*132-29,11],[s*126+9*k,13+11*j,-c*109-24,6],
      [s*113+7*k,2+6*j,-c*93-15,0]
    ],{angle:Math.PI-a-.029,wind:.533+.071*k,bend:.172,depth:.243,light:1+.056*k})
  }
  for(const s of [-1,1]){
    leaf('bob',[[-14,272,23,0],[s*36-12,313,53,24],[s*84-7,291,58,28],
      [s*119,249,44,30],[s*136,195,10,21],[s*140,132,-8,21],[s*144,78,15,24],
      [s*131,44,41,21],[s*108,26,59,13],[s*86,23,61,6],[s*73,27,59,0]],
      {angle:s*1.26,turn:-s*.84,wind:.41,depth:.243,bend:.188,light:1.039})
    leaf('bob',[[-18,273,29,0],[s*29-9,316,43,21],[s*81-7,306,36,25],
      [s*119,255,34,25],[s*141,201,22,20],[s*148,144,8,19],
      [s*154,79,19,18],[s*144,40,41,12],[s*126,16,55,6],[s*108,9,53,0]],
      {angle:s*1.18,turn:-s*.67,wind:.49,depth:.221,bend:.178,light:1.105})
    leaf('bob',[[s*12,284,28,0],[s*71,322,9,17],[s*114,288,5,17],
       [s*136,224,8,18],[s*151,173,1,15],[s*166,103,14,13],[s*162,68,36,8],
       [s*143,35,55,5],[s*119,24,68,0]],
       {angle:s*1.41,turn:-s*.61,wind:.58,depth:.289,light:1.152})
    // When shortened and swept inwards this wisp lies directly over
    // the helix. Let it move with its backing sheet during a gust.
    leaf('bob',[[s*91,249,-11,0],[s*135,228,3,3.4],[s*153,161,-3,5.7],
       [s*167,109,-18,5],[s*176,71,-35,3.7],[s*166,39,-59,3],
       [s*145,26,-76,1.6],[s*124,27,-91,0]],
       {angle:s*1.01,fine:true,wind:.36,light:1.184})
    leaf('bob',[[s*63,254,36,0],[s*112,213,39,4],[s*148,148,15,4],[s*151,101,34,5],
       [s*139,46,55,4],[s*117,23,72,3],[s*89,26,78,0]],
       {angle:s*.61,fine:true,wind:.63,light:1.136})
    leaf('bob',[[s*79,224,29,0],[s*120,189,31,6],[s*132,141,25,6],
       [s*149,78,32,5],[s*168,47,42,3],[s*187,46,53,0]],
       {angle:s*.58,fine:true,wind:.67,light:1.139})
  }
  // Slender leaf-shaped pins hold the shorter side.
  for(let i=0;i<2;i++){
    const h=i*16
    leaf('bow',[[-87,241+h,32,0],[-109,236+h,67,6],[-129,226+h,67,6.5],
      [-141,211+h,47,5],[-147,206+h,29,0]],
      {normal:[-.79,.2,.89],depth:.52,bend:.18,wind:0,trim:i?0xebc36e:0x397466})
  }
  bangs(g)
}

// A curled fringe opens over the eyes like the two valves of a seed.
function flutter(g:Groom){
  const sheet=g.panel.bind(g)
  for(const s of [-1,1]){
    const h=s===1?11:0
    const light:Point=[s*.52,.27,.96]
    sheet('fringe',[[s*8,261,31,0],[s*21,308,76,17],[s*53,282,111,33],
      [s*75,245,114,31],[s*103,205,92,25],[s*129,187,64,18],
      [s*152,190,43,11],[s*166,209,27,0]],
      {normal:light,depth:.296,bend:.185,turn:s*-.52,wind:.34,light:.973})
    sheet('fringe',[[s*14,266,55,0],[s*17,300,96,16],[s*34,268,137,29],
      [s*55,228+h,137,26],[s*81,209+h,121,18],[s*112,201+h,97,11],
      [s*127,202+h,73,6],[s*133,216+h,62,0]],
      {normal:light,turn:s*-.49,depth:.272,bend:.164,light:1.115,wind:.339})
    sheet('fringe',[[s*6,264,48,0],[s*2,292,109,14],[s*10,261,142,20],
      [s*25,231+h,146,18],[s*45,211+h,141,12],[s*69,207+h,125,7],
      [s*79,214+h,109,0]],{angle:s*.19,turn:s*.33,depth:.239,wind:.31,light:.982})
    sheet('fringe',[[s*7,279,67,0],[s*24,297,109,5],[s*44,266,145,7],
      [s*65,229+h,137,8],[s*91,212+h,117,5],[s*122,210+h,89,0]],
      {normal:light,turn:s*-.49,depth:.21,bend:.139,fine:true,light:1.189,wind:.36})
    sheet('cheek',[[s*78,230,51,0],[s*103,220,79,14],[s*116,184,64,17],
      [s*111,149,61,14],[s*107,115,71,12],[s*116,96,76,9],[s*133,93,72,6],[s*147,102,62,0]],
      {normal:[s*.7,.17,.79],depth:.334,bend:.166,turn:s*.326,wind:.439})
  }
  sheet('fringe',[[1,272,71,0],[9,287,117,8],[3,260,151,12],[-6,227,149,8],
    [-1,206,145,6],[16,199,136,0]],{angle:0,depth:.302,bend:.1,wind:.38,light:1.091})
}

// The dancer gathers the hair below the ears. The tips turn outward
// from a seed-shaped loop, each one following a different length of arc.
function twinTails(g:Groom){
  const leaf=g.panel.bind(g)
  for(let i=-5;i<=5;i++){
    const a=i*.292,x=sin(a),z=cos(a),k=cos(i*3.56),s=i<0?-1:1
    leaf('part',[[x*19,277,53,0],[x*46,316+4*k,30-27*z,16],
      [x*91,295-9*x*x,-72*z-22,25],[x*119,243,-128*z-18,28],
      [x*136,192,-134*z-36,34],[x*96+s*45,149,-86*z-72,32],
      [x*53+s*85,118,-64*z-73,27],[s*133,113,-104,0]],
      {angle:-a,depth:.39,bend:.21,wind:.095,light:.987+.054*k})
  }
  for(const s of [-1,1]){
    const side:Point=[s,.14,.22]
    leaf('part',[[s*19,263,24,0],[s*39,295,79,26],[s*69,274,90,29],
      [s*96,243,77,29],[s*114,223,46,25],[s*133,205,14,21],[s*133,182,-37,0]],
      {normal:[s*.61,.41,.63],turn:-s*.66,depth:.41,bend:.18,wind:.082,light:.841})
    leaf('part',[[s*15,276,29,0],[s*38,308,67,21],[s*78,293,57,29],[s*112,251,29,27],
      [s*133,205,-5,24],[s*137,168,-41,19],[s*133,133,-89,0]],
      {normal:[s*.73,.72,.17],turn:s*.61,depth:.296,bend:.18,wind:.057})
    leaf('part',[[s*77,225,34,0],[s*108,214,62,16],[s*124,191,34,23],
      [s*132,183,-9,20],[s*144,163,-57,17],[s*145,123,-82,0]],
      {normal:side,turn:s*.24,depth:.287,wind:.041,light:1.092})
    leaf('part',[[s*48,119,-61,0],[s*65,99,-107,20],[s*99,91,-109,22],
      [s*116,103,-89,17],[s*139,118,-81,0]],
      {normal:[s,.04,-.55],depth:.33,wind:.075,light:.818})
    for(let i=0;i<7;i++){
      const a=i*TAU/7,r=sin(a),z=cos(a),k=sin(4.09*i+s),extra=s<0?0:61
      leaf('twin',[[s*87,159,-71,0],[s*135,128,-107,18],[s*(168+9*r),103,-117+z*19,23],
        [s*(203+17*r),81+17*k,-121+z*28,31],[s*(246+32*r),38+21*k,-138+z*36,38],
        [s*(272+44*r),-44+26*k,-157+z*43,42],[s*(253+51*r),-158+11*k,-172+z*52,48],
        [s*(221+46*r),-253-extra*.31,-166+z*45,44],[s*(217+45*r),-361-extra*.71,-169+z*43,36],
        [s*(245+39*r),-437+25*k-extra,-162+z*45,29],[s*(286+45*r),-459+39*k-extra,-163+z*42,19],
        [s*(325+56*r),-443+48*k-extra,-173+z*51,8],[s*(343+63*r),-417+51*k-extra,-201+z*64,0]],
        {angle:a*s,turn:-s*.62,depth:.281,bend:.163,wind:.91+.176*k,light:1+.096*k})
    }
    leaf('twin',[[s*91,160,-54,0],[s*133,122,-78,11],[s*161,113,-75,14],
      [s*223,116,-87,21],[s*278,81,-93,22],[s*303,5,-103,23],
      [s*286,-99,-141,21],[s*271,-188,-157,17],[s*286,-254,-152,12],
      [s*317,-279,-134,9],[s*356,-266,-127,4],[s*367,-232,-116,0]],
      {angle:s*.27,depth:.204,bend:.189,wind:1.146,light:1.149})
    leaf('twin',[[s*102,149,-46,0],[s*142,124,-90,15],[s*217,74,-77,16],
      [s*261,11,-91,23],[s*249,-87,-102,23],[s*204,-193,-107,27],
      [s*164,-306,-101,28],[s*162,-417,-126,23],[s*194,-519,-150,17],
      [s*232,-560,-139,11],[s*270,-555,-119,7],[s*291,-534,-99,0]],
      {angle:-s*.32,turn:s*.4,depth:.278,bend:.224,wind:1.21,light:1.058})
    leaf('twin',[[s*115,133,-69,0],[s*154,131,-81,7],[s*211,131,-91,7],[s*272,101,-104,9],
      [s*303,43,-112,10],[s*335,-33,-131,8],[s*356,-106,-158,5],
      [s*341,-164,-147,3],[s*311,-182,-136,0]],
      {angle:-s*.31,depth:.336,wind:1.243,light:1.136})

    // An overlapping rosette of sea-green blades with a brass heart.
    for(let i=0;i<5;i++){
      const a=i*TAU/5+.29,u=sin(a)*s,v=cos(a)
      leaf('bow',[[s*109,130,-61,0],[s*141,124,-68,9],
        [s*154+14*u,126+17*v,-49,13],[s*157+32*u,124+33*v,-45,12],
        [s*153+44*u,126+45*v,-39,0]],
        {normal:[s*.61,.17,.89],turn:.15,depth:.43,bend:.33,wind:.019,
          trim:i%2===1?0x2b6266:0x639388})
    }
    leaf('bow',[[s*139,116,-78,0],[s*156,113,-45,8],[s*161,127,-38,13],
      [s*159,134,-39,9],[s*145,141,-67,0]],
      {normal:[s*.53,.15,.85],depth:.89,bend:.15,wind:.013,trim:0xffcf74})
    leaf('bow',[[s*147,136,-74,0],[s*159,111,-55,9],[s*172,79,-77,10],[s*177,50,-81,11],
      [s*194,21,-85,8],[s*218,2,-93,0]],
      {normal:[s*.5,.05,.89],turn:s*.51,depth:.184,bend:.169,wind:.366,trim:0x315e6a})
  }
  bangs(g)
}

const signals=`
varying vec3 groomN,groomFlow,groomView,groomScalp,localHead;
varying vec4 groomUV;
varying vec2 groomGain;
`

const vertex=`
#ifdef USE_SKINNING
  groomN=transformNormalByInverseViewMatrix(normalMatrix*objectNormal,viewMatrix);
  groomFlow=normalize(mat3(modelMatrix)*mat3(skinMatrix)*direction);
#else
  groomN=transformNormalByInverseViewMatrix(normalMatrix*normal,viewMatrix);
  groomFlow=normalize(mat3(modelMatrix)*direction);
#endif
groomView=cameraPosition-(modelMatrix*vec4(transformed,1.)).xyz;
groomScalp=transformNormalByInverseViewMatrix(normalMatrix*((position-vec3(0.,.176,-.01))*vec3(1.16,.86,1.)),viewMatrix);
localHead=position;
groomUV=vec4(uv,lockInfo.xy);
groomGain=lockInfo.zw;
`

const colour=`
uniform vec3 uDaySun,uDye;
uniform float uHour;

float sampleTuft(float i){
  float x=fract(i*.10311);
  x*=x+33.37;
  return fract(x*(x+x))-.5;
}
float tuft(float u,float width){
  float i=floor(u),s=fract(u);
  s=s*s*(3.-2.*s);
  return mix(sampleTuft(i),sampleTuft(i+1.),s)*(1.-smoothstep(.31,1.14,width));
}
vec3 windswept(vec3 pigment) {
  vec3 n=normalize(groomN);
  vec3 v=normalize(groomView);
  if(dot(n,v)<0.)n=-n;
  vec3 l=normalize(uDaySun);
  vec3 h=normalize(v+l+vec3(.0001,0.,0.));
  vec3 skull=normalize(groomScalp);
  vec3 f=normalize(groomFlow);
  float tilt=dot(n,l),open=dot(skull,l);
  float edge=1.-max(0.,dot(n,v));
  float head=1.-max(0.,dot(skull,v));
  float key=smoothstep(-.43,.91,mix(open,tilt,.49));
  float sunset=smoothstep(.065,.51,uHour);
  float night=smoothstep(.52,.99,uHour);
  float back=pow(max(0.,dot(normalize(l-v*.46),n)),2.8);
  float rim=edge*(.23+.77*edge)*(.058+.942*head);
  float sky=smoothstep(-.097,.61,dot(normalize(l-v*.73),skull));
  float x=groomUV.x,face=groomUV.y,t=groomUV.z,seed=groomUV.w;
  float flow=sin(seed*2.718)*.51;
  float bias=.111*sin(5.*t+flow*3.)+.051*sin(9.*t+seed);
  float strand=atan(x,face+.00001)+bias;
  float group=sin(4.*strand+flow*3.14);
  float ridge=sin(9.*strand+.617*group+seed)*.5+.5;
  // Differentiate the circular coordinate before the phase wrap. A direct
  // fwidth of atan would wash a moving stripe across the back of each lock.
  vec2 xy=vec2(x,face);
  vec2 slope=vec2(face,-x)/max(.0001,dot(xy,xy));
  float filterWidth=abs(dot(dFdx(xy),slope)+dFdx(bias))+abs(dot(dFdy(xy),slope)+dFdy(bias));
  float coarse=sin(strand*31.+seed*7.+group*2.8)*sin(13.*strand+seed);
  float fine=sin(strand*91.+seed+1.6*sin(strand*28.+t*3.));
  float streaks=coarse*(1.-smoothstep(.03,.125,filterWidth))+.57*fine*(1.-smoothstep(.006,.036,filterWidth));
  if(seed< -999.){
    pigment*=mix(vec3(.61,.58,.72),vec3(1.04,.97,1.),key)*(.56+.44*groomGain.x);
    pigment+=vec3(.053,.05,.068)*pow(max(0.,dot(n,h)),12.);
    pigment+=vec3(.071,.084,.112)*rim;
  }else if(seed<-.5){
    pigment*=mix(vec3(.66,.45,.54),vec3(1.17,.97,.84),key)*(.61+.39*groomGain.x);
    pigment+=vec3(.15,.079,.03)*smoothstep(.73,.97,dot(n,h));
    float binding=smoothstep(.68,.95,abs(x));
    float satin=sin(t*1068.+x*29.)*(1.-smoothstep(.001,.005,fwidth(t)));
    pigment*=1.+.056*satin-.161*binding;
    pigment+=vec3(.91,.34,.081)*(rim*.71+.37*sky*head);
  }else if(seed>999.){
    // The broad light follows the head as a whole. Broken brush marks
    // repeat on each sheet and disappear below their screen footprint.
    vec3 p=localHead;
    float tint=dot(uDye,vec3(.34,.52,.14));
    float dark=1.-smoothstep(.021,.099,tint);
    float pale=smoothstep(.132,.51,tint);
    float cap=smoothstep(.106,.253,p.y);
    float free=1.-smoothstep(.127,.242,p.y);
    float facing=clamp(dot(n,v),0.,1.);
    float tip=smoothstep(.7,.996,t);
    float gain=clamp(groomGain.x,0.,1.);
    float surface=smoothstep(.08,.66,dot(n,skull))*smoothstep(.09,.53,facing);
    vec3 dome=normalize(mix(n,skull,cap*.68)+vec3(.001));
    float light=smoothstep(-.45,.93,dot(dome,l));
    float soft=smoothstep(-.49,.89,open);
    float keyLight=mix(.68*light+.32*key,soft,.47*cap);
    float skylight=smoothstep(-.67,.72,dome.y);
    // A few large swirls disrupt much finer marks. Each field stays on
    // its lock and fades away before the grain gets smaller than a pixel.
    float id=floor(seed+.5)-997.;
    float arc=x+.097*sin(5.2*t+id)+.036*sin(7.*x+id+4.*t);
    float pixel=fwidth(arc);
    float drift=tuft(3.26*arc+id*3.99,pixel*3.26);
    float comb=arc*7.14+id*4.6;
    float breaks=tuft(comb+drift,pixel*7.14);
    float split=tuft(3.47*comb+1.7*breaks,pixel*26.);
    float silk=tuft(9.37*comb+1.81*drift+1.1*split,pixel*74.);
    float brush=.73*drift+.44*breaks+.33*split+.22*silk;
    float gate=mix(.36,1.,surface);
    float tiltBand=dot(skull,h)-.81;
    float crescent=.251+.019*tiltBand-.025*smoothstep(.051,.157,abs(p.x));
    float line=(p.y-crescent)+.0104*brush+.0027*silk-.008*sin(17.*p.x);
    float power=exp2(-pow(abs(line)/.037,2.));
    float stroke=exp2(-pow(abs(line-.0075*breaks)/.009,2.));
    float axis=dot(f,h);
    float offset=axis+.11+.084*drift+.029*breaks;
    float combSpec=exp2(-23.*offset*offset);
    float scatter=exp2(-6.3*axis*axis);
    float keySpec=smoothstep(-.11,.83,dot(dome,h));
    float headSpec=smoothstep(-.19,.721,dot(skull,h));
    float suncloud=smoothstep(-.28,.91,open);
    float longLight=.13+.87*suncloud*suncloud;
    float spark=exp2(-pow(abs(line+.006*drift-.013)/.017,2.));
    float ribbon=(.75*power+.47*stroke+.43*spark*smoothstep(-.27,.41,breaks))*cap*longLight;
    ribbon*=.23+.77*headSpec;
    float lobe=mix(.46*scatter+.353*combSpec,.21*scatter+.24*combSpec,cap);
    float enamel=(.07+.93*keySpec)*lobe*gate;
    float fur=tuft(12.31*comb+1.29*drift+.03*silk,pixel*96.);
    float fibre=1.+(.409*drift+.261*breaks+.293*split+.231*silk+.266*fur)*surface;
    float live=mix(.33,1.,smoothstep(.09,.76,gain));
    float strandLight=(ribbon+enamel)*(.32+.68*keyLight)*live;
    vec3 morning=mix(vec3(.272,.158,.092),vec3(.072,.055,.097),dark);
    morning+=pale*vec3(.13,.098,.11);
    vec3 base=mix(vec3(.309,.241,.304),vec3(.873,.796,.754),keyLight);
    float shade=.639+.311*keyLight+.079*skylight;
    vec3 dye=uDye*base*shade*(1.+.129*brush*gate);
    dye+=vec3(.004,.003,.009)*(.63+.41*free);
    dye+=morning*strandLight*fibre;
    // Glancing light runs along the outer silhouette. Leave the
    // interior edges close to their neighbours in value.
    float halo=smoothstep(.29,.96,head)*(.21+.79*sky);
    float flare=smoothstep(.31,.99,head)*smoothstep(.28,.87,sky);
    float reflected=halo*(.072+.237*edge+.09*tip)+.057*back+.29*flare;
    vec3 glint=mix(vec3(.091,.082,.143),vec3(.61,.304,.142),sky);
    dye+=glint*reflected*(.78+.22*gain)*(1.+.14*split);
    float cavity=mix(.56,.276,cap);
    dye*=1.-cavity*(1.-gain);
    dye*=1.-mix(.13,.067,cap)*smoothstep(.69,1.,abs(x));
    pigment=mix(pigment,vec3(.969),.25+.46*cap)*dye;
  }else{
    // The broad highlight follows the groom's volume. The second soft lobe
    // follows each lock. Separate these frequencies to suppress plastic glints.
    float bare=smoothstep(0.,.5,seed);
    float width=smoothstep(.47,14.,groomGain.y);
    float taper=smoothstep(.61,.985,t);
    float comb=dot(f,h);
    float primary=comb+.155+.071*group+.049*ridge;
    float secondary=comb-.255+.026*streaks;
    float band=exp2(-12.*primary*primary)+.43*exp2(-43.*secondary*secondary);
    float lit=smoothstep(-.35,.85,tilt);
    float shine=band*lit*(.22+.78*key)*(.31+.69*width)*bare;
    float sheen=mix(.019,.051,width);
    float local=localHead.y-.258+.026*smoothstep(.04,.135,abs(localHead.x));
    float brush=local-.006*group+.003*sin(7.*strand+seed)+.0016*streaks;
    float bar=exp2(-pow(abs(brush)/sheen,2.));
    float crest=exp2(-pow(abs(brush+.009)*78.,2.))*smoothstep(.08,.56,ridge)*pow(abs(ridge),1.2);
    float broad=bar*(.66+.38*streaks)+.58*crest;
    broad*=smoothstep(-.29,.62,dot(skull,n))*smoothstep(.05,.54,dot(n,v));
    broad*=bare*(.13+.87*key)*(.3+.7*width);
    float grain=bare*(.75+.24*ridge+.183*streaks);
    float shadow=mix(.49,1.,smoothstep(-.54,.65,dot(n,skull)));
    vec3 dye=uDye*mix(vec3(.425,.433,.51),vec3(1.36,1.31,1.34),key);
    dye+=vec3(.008,.005,.01)*smoothstep(-.55,1.,open)+vec3(.003,.002,.004);
    dye+=vec3(.035,.022,.032)*shine*grain;
    dye+=vec3(.024,.018,.027)*broad;
    vec3 rimColour=mix(vec3(.164,.111,.159),vec3(1.57,.551,.201),sky);
    float veil=.073*back+.142*back*head+rim*(.418+.62*key)+.087*taper*head;
    float silk=smoothstep(.14,.85,head)*sky*sky;
    veil+=silk*(.12+.47*rim)*max(.06,dot(n,skull));
    float broken=sin(strand*144.+.41*streaks+seed)*(1.-smoothstep(.0024,.021,filterWidth));
    float shadowComb=sin(strand*66.+seed+.331*coarse+14.*t)*sin(strand*31.-seed);
    shadowComb*=1.-smoothstep(.026,.079,filterWidth);
    float linear=sin(strand*192.+6.*t+3.*group)*(1.-smoothstep(.003,.026,filterWidth));
    dye*=1.+.078*broken+.073*linear+.093*shadowComb;
    float crests=smoothstep(-.28,.92,open)*pow(lit,1.98)*pow(max(0.,dot(v,n)),.48);
    dye+=vec3(.012,.006,.008)*crests*(1.+.26*streaks);
    float pen=1.-smoothstep(.001,.058+filterWidth,abs(x+.183+.12*sin(t*5.+seed)));
    dye+=vec3(.107,.073,.069)*pen*(.24+.76*shine)*bare*width*key*(1.-smoothstep(.022,.108,filterWidth));
    dye+=vec3(.078,.032,.023)*(1.-width)*head*key*bare;
    float ribbon=1.-smoothstep(.003,.013+filterWidth,abs(sin(strand*4.+seed+1.23))*0.25);
    dye+=vec3(.076,.047,.035)*ribbon*width*bare*(.14+.86*shine)*(1.-smoothstep(.043,.148,filterWidth));
    dye+=rimColour*veil*(1.+.138*streaks)*bare;
    float valley=bare*smoothstep(.61,.96,ridge)*(.61+.39*group);
    valley+=.2*bare*smoothstep(.12,.61,group);
    pigment*=dye*shadow*(1.+.094*streaks-.204*valley)*(.209+.791*groomGain.x);
  }
  pigment*=mix(vec3(1.),mix(vec3(.75,.493,.66),vec3(1.14,.762,.561),key),sunset);
  return mix(pigment,pigment*mix(vec3(.185,.272,.54),vec3(.325,.509,.815),key)+vec3(.003,.007,.02),night);
}
`

function finish(base:T.Color){
  const ink=material('ink')
  ink.name='Storm hair'
  ink.customProgramCacheKey=()=> 'jima-storm-groom'
  ink.onBeforeCompile=shader=>{
    Object.assign(shader.uniforms,{uDye:{value:base},uDaySun:{value:lightDirection},uHour:skyPhase})
    shader.vertexShader='attribute vec3 direction; attribute vec4 lockInfo;\n'+signals+shader.vertexShader
      .replace('#include <skinning_vertex>','#include <skinning_vertex>\n'+vertex)
    shader.fragmentShader=signals+colour+shader.fragmentShader
      .replace('#include <color_fragment>','#include <color_fragment>\ndiffuseColor.rgb=windswept(diffuseColor.rgb);')
  }
  return ink
}

export type HairDetail=(draw:Groom['panel'])=>void

/** A single indexed drawing per haircut. The eye and ear landmarks of all
 * face variants occupy the same character socket. */
export function stormHair(parent:T.Object3D,cut:number,base:T.Color,faceID:number,look:HairShape={},
                          studyMaterial?:T.Material,detail?:HairDetail,budget:'hero'|'world'='hero'){
  if(cut>14&&!hasGroom(cut))cut=14
  if(look.bangs&&look.bangs>14&&!hasGroom(look.bangs))look={...look,bangs:14}
  const g=new Groom(cut,look,faceID)
  g.detail=!!studyMaterial
  g.world=g.detail&&budget==='world'
  g.foundation()
  if(cut===5)reedKnot(g)
  else if(cut===8)tideKnot(g)
  else if(cut===9)skylark(g)
  else if(cut===10)halfTied(g)
  else if(cut===11)roundBob(g)
  else if(cut===12)twinTails(g)
  else if(cut===13)soundingVeil(g)
  else if(cut>=14&&g.deck){
    drawCards(g.panel.bind(g),g.deck,false)
    bangs(g)
    if(cut===14)escapingLocks(g.panel.bind(g))
  }
  else coveSweep(g)
  detail?.(g.panel.bind(g))
  const geo=g.finish(),ink=studyMaterial??finish(base)
  return {...attachGroom(parent,cut,geo,ink,g.leaves,g.detail,g.deck?.guides.length),
    panels:g.leaves,strokes:g.strokes,deck:g.deck,
    preview:adjust(g.strokes,g.leaves,geo,cut,faceID,look,g.detail)}
}

// The same drape joints and inertial response attach to newly sculpted cuts
// and to pre-fitted neighbourhood portraits arriving from the worker.
export function attachGroom(parent:T.Object3D,cut:number,geo:T.BufferGeometry,ink:T.Material,
                            parts:Leaf[],detail:boolean,guideCount?:number){
  const tied=detail&&(cut===5||cut===8)
  const drape=cut===10||cut>=12
  const suit=tied||drape?wear(geo,ink,parts,parent,cut>=13):undefined
  const mesh=suit?.mesh??new T.Mesh(geo,ink)
  mesh.name=cut===14?'Ebb silk':cut===13?'Sounding veil':cut===10?'Ink ribbons':cut===11?'Chestnut bob':cut===12?'Petal tails':cut===5?'Reed knot':cut===8?'Tide knot':cut===9?'Skylark':'Cove sweep'
  if(cut>14)mesh.name='Custom cut '+(cut-14)
  mesh.castShadow=true
  parent.add(mesh)
  const weights=mesh.morphTargetInfluences!
  // Moving a preview into a journal slot must preserve the wind phase.
  const phaseSeed=cut>14&&guideCount!==undefined?guideCount:cut
  let run=false,angle=0,drift=0,velocity=0
  function tick(t:number,dt:number,wind:number,yaw=0,pitch=0,torso?:T.Quaternion){
    if(drape)suit?.turn(torso)
    const a=yaw+.31*pitch
    if(!run){angle=a;run=true}
    // A damped spring in angle space. Exact under-damped integration for
    // constant input avoids an Euler kick on a dropped frame.
    const delta=clamp(a-angle,-.17,.17)
    angle=a
    if(dt>0){
      const omega=drape?8:13,damping=drape?4.86:8
      const decay=exp(-damping*dt),s=sin(dt*omega),c=cos(dt*omega)
      const x=drift-delta*1.61,v=(velocity+damping*x)/omega
      drift=clamp((x*c+v*s)*decay,-.67,.67)
      velocity=(v*c-x*s)*omega*decay-damping*drift
    }
    const phase=(drape?2.46:3.67)*t+.71*sin(t*1.96)+.59*phaseSeed
    weights[0]=clamp(.81*drift+wind*(.43+.294*sin(2.05*t)+.146*sin(t*4.31)),-.79,1.04)
    weights[1]=wind*sin(phase)
    weights[2]=wind*cos(phase)
    weights[3]=clamp(-pitch,0,.52)
  }
  return {mesh,tick}
}
