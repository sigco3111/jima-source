import * as T from 'three'
import { inertia, localForce } from './dynamics.ts'
import type { World } from './world.ts'

const { PI, sin, cos, max, min, abs, exp, sqrt } = Math
const turn = PI * 2
const clamp = (n:number, lo:number, hi:number) => min(hi,max(lo,n))

// The physical support, quilted seat mesh and draped scarf share this surface.
export const sofa = {x:-1.8, width:.454, length:1.107, rail:.504, end:1.169}
export function mattress(x:number,z:number) {
  const dx=(x-sofa.x)/sofa.width, dz=z/sofa.length
  const r=dx*dx+dz*dz
  return .535-.029*r-.082*r*r*r
}

// The pinned surface in chaise() and its inverse here share the exact
// same fold. The hanging fringe never supports a cushion.
export const tidecloth={
  start:-.886, width:.438, left:sofa.x-.023,
  edge:(z:number)=>sofa.x+sofa.width*sqrt(1-(z/sofa.length)**2)*.953,
  crest:(u:number,v:number)=>.012+.006*sin(turn*(3*u+.11*v))
}

const sectors=18, samples=4, columns=samples*sectors, rings=24
const step=1/120, gap=.0018
const direction=Array.from({length:columns},(_,i)=>({
  x:cos(i*turn/columns), z:sin(i*turn/columns),
  pleat:cos(9*i*turn/columns), j:Math.floor(i/samples), k:(Math.floor(i/samples)+1)%sectors, w:i%samples/samples
}))

// Monotone compression against a solid. The contact patch can spread across
// the surface, but a tight crease still keeps its two faces in order.
function above(x:number, floor:number, softness:number) {
  const h=x-floor
  return h>=softness ? x : floor+softness*softness/(2*softness-h)
}

type Pattern={
  name:string, dye:number, braid:number, x:number, z:number, angle:number,
  radius:number, depth:number
}
const patterns:Pattern[]=[
  {name:'Persimmon',dye:0xf45139,braid:0xffe0a8,x:-1.936,z:-.554,angle:1.044,radius:.325,depth:.141},
  {name:'Honey',dye:0xffc55a,braid:0xb94435,x:-1.699,z:.002,angle:.176,radius:.254,depth:.123},
  {name:'Lagoon',dye:0x267d78,braid:0xffbc4d,x:-1.958,z:.562,angle:1.118,radius:.328,depth:.136}
]

// One half-lobe of embroidery. Mirrored coordinates on the cloth follow
// every fold, including the paired needle holes and thread of the knot.
function embroidery(p:Pattern) {
  const w=96,h=288,data=new Uint8Array(w*h*4)
  for(let j=0;j<h;j++)for(let i=0;i<w;i++) {
    const u=(i+.5)/w,v=(j+.5)/h
    let color=p.dye
    if(v<.195) {
      const r=v*12,a=u*PI*.5
      const dx=r*cos(a),dz=r*sin(a)
      color=r>1.71?0xd78d35:0xffca62
      if((dx-.638)**2+dz*dz<.122)color=0x9e4a28
      if(dx<.692&&dz<.147)color=0xffefbb
    } else if(v>.87) {
      color=p.braid
    } else {
      // A feather of tiny stitches, a seed and a running stitch at the hem.
      const leaf=(v-.619)/.069
      const eye=(u-.32-.114*leaf)/.087
      const petal=leaf*leaf+eye*eye<1
      const seed=(v-.712)**2+(u*.22)**2<.00044
      const stitch=abs(v-.802-.016*cos(PI*u))<.0075&&cos(turn*3*u)>-.464
      if(petal||seed||stitch)color=p.braid
    }
    const k=(j*w+i)*4
    data[k]=color>>16;data[k+1]=(color>>8)&255;data[k+2]=color&255;data[k+3]=255
  }
  const map=new T.DataTexture(data,w,h)
  map.magFilter=T.LinearFilter
  map.generateMipmaps=true
  map.minFilter=T.LinearMipmapLinearFilter
  map.colorSpace=T.SRGBColorSpace
  map.needsUpdate=true
  return map
}

// A reduced membrane with a centre knot and two rings of stuffing linked by
// radial and tangential springs. The surface interpolates the normal strain
// of these nodes in the frame of a rocking cushion.
class Pillow {
  private readonly strain=new Float64Array(2*sectors+1)
  private readonly speed=new Float64Array(this.strain.length)
  private readonly pressure=new Float64Array(this.strain.length)
  readonly anchor=new T.Object3D()
  readonly mesh:T.Mesh<T.BufferGeometry,T.MeshLambertMaterial>
  private readonly pos:T.BufferAttribute
  private readonly tint:T.BufferAttribute
  private readonly tone:number[]=[]
  private readonly rows:{r:number,h:number,flute:number}[]=[]
  private pushing=0
  private aimed=false
  private x:number
  private y:number
  z:number
  private angle:number
  private vx=0
  private vy=0
  vz=0
  private spin=0
  private bias=0
  lo=0
  hi=0
  left=-1.096
  right=1.096
  private swell=0
  private settling=0

  constructor(readonly pattern:Pattern, parent:T.Group, w:World, enabled:()=>boolean, wake:()=>void) {
    const p=pattern
    this.x=p.x;this.z=p.z;this.angle=p.angle
    this.y=this.restHeight()-9.81/375
    const uv:number[]=[],index:number[]=[]
    // Knot, inset stitching and piping are contiguous rows of the same
    // closed surface. Each pole has exactly one vertex.
    for(let row=0;row<=rings;row++) {
      const d=min(row,rings-row), equator=abs(row-rings/2)
      const button=d<=2
      const theta=d<=3 ? [0,.088,.123,.14][d] :
        equator<=2 ? PI/2-[0,.062,.109][equator] : .141+(d-3)*.185
      const r=sin(theta)*(equator===0 ? 1.023 : 1)
      const h=button ? [.8,.783,.716][d] :
        cos(theta)*(1-.36*exp(-14*r*r))*(equator===1 ? 1.22 : 1)
      this.rows.push({r,h:row>rings/2?-h:h,flute:button?0:r*r})
      const count=d===0 ? 1 : columns
      for(let i=0;i<count;i++) {
        const a=direction[i]
        const tone=button ? 1 : equator<2 ? (equator===0?1.099:.826) :
          (.677+.322*min(1,d/6))*(.93+.168*a.pleat)*(d===3 ? .58 : 1)
        const height=sin(p.angle)*r*a.x
        const light=tone*(1-.34*T.MathUtils.smoothstep(height,.561,.914))
        this.tone.push(light)
        uv.push(Math.acos(button ? cos(2*turn*i/columns) : a.pleat)/PI,d/(rings/2))
      }
    }
    for(let i=0;i<columns;i++) {
      const j=(i+1)%columns,last=1+columns*(rings-2)
      index.push(0,1+j,1+i,last+i,last+j,last+columns)
      for(let row=0;row<rings-2;row++) {
        const a=1+row*columns+i,b=1+row*columns+j
        index.push(a,b,a+columns,b,b+columns,a+columns)
      }
    }
    const g=new T.BufferGeometry()
    const attribute=()=>new T.BufferAttribute(new Float32Array(3*this.tone.length),3).setUsage(T.DynamicDrawUsage)
    this.pos=attribute()
    this.tint=attribute()
    g.setAttribute('position',this.pos)
    g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
    g.setAttribute('color',this.tint)
    g.setAttribute('normal',attribute())
    g.setIndex(index)
    g.boundingSphere=new T.Sphere(new T.Vector3(p.x,this.y,p.z),.59)
    const fabric=new T.MeshLambertMaterial({vertexColors:true,map:embroidery(p)})
    fabric.name='paint'
    this.mesh=new T.Mesh(g,fabric)
    this.mesh.name=p.name+' cushion'
    this.mesh.receiveShadow=true
    this.anchor.name='Press the '+p.name.toLowerCase()+' cushion'
    parent.add(this.mesh,this.anchor)
    const origin=new T.Vector3(),ray=new T.Vector3(),inverse=new T.Matrix4()
    w.addAction({
      anchor:this.anchor,enabled,radius:.181,reach:2.275,
      focus:value=>{ if(this.aimed!==value)wake();this.aimed=value },
      use:()=>{
        if(this.pushing>.135)return
        // Project the gaze onto the quilt. A hit near the braid makes an
        // asymmetric dent, so the opposite side momentarily billows out.
        inverse.copy(parent.matrixWorld).invert()
        origin.copy(w.camera.position).applyMatrix4(inverse).sub(this.anchor.position)
        w.camera.getWorldDirection(ray).transformDirection(inverse)
        const s=sin(this.angle),c=cos(this.angle)
        const t=-(origin.x*s+origin.y*c)/min(-.15,ray.x*s+ray.y*c)
        origin.addScaledVector(ray,max(0,t))
        const u=clamp((origin.x*c-origin.y*s)/p.radius,-.55,.55)
        const v=clamp(origin.z/p.radius,-.55,.55)
        this.bias=v
        for(let i=0;i<this.pressure.length;i++) {
          const r=i===0 ? 0 : i<=sectors ? .512 : 1, a=turn*(i-1)/sectors
          const dx=r*cos(a)-u,dz=r*sin(a)-v
          this.pressure[i]=.222+.778*exp(-3.25*(dx*dx+dz*dz))
        }
        this.pushing=.28
        wake()
        w.sound('flutter',this.anchor.getWorldPosition(origin))
      }
    })
    this.extents()
    this.updateAnchor()
  }

  private restHeight() {
    const a=sin(this.angle), b=cos(this.angle), p=this.pattern
    const height=sqrt((p.radius*a)**2+(p.depth*b)**2)
    return mattress(this.x+.056*a,this.z)+height*(1+this.swell*.14)
  }

  tick() {
    const p=this.pattern,s=this.strain,h=step
    this.pushing=max(0,this.pushing-h)
    const force=this.pushing>0 ? 302*min(1,this.pushing/.106,(.28-this.pushing)/.062) : 0
    const local=localForce(this.x,this.z)
    const fx=clamp(local.x,-10,10),fz=clamp(local.z,-10,10),fy=clamp(local.y,-18,-1.81)
    const lean=sin(this.angle),up=cos(this.angle)
    const gapY=this.restHeight()-this.y
    const load=max(0,375*gapY+990*max(0,gapY-.046)-14*this.vy)
    const push=force/14
    this.vx+=h*(fx-128*(this.x-p.x)-13*this.vx-push*lean*.55)
    this.vy+=h*(fy+load-3*this.vy-push*(.26+.583*up))
    this.vz+=h*(fz-109*(this.z-p.z)-10*this.vz-this.bias*push*.57)
    this.spin+=h*(.628*fx-.36*fz-98*(this.angle-p.angle)-9*this.spin-push*.56)
    this.x=clamp(this.x+this.vx*h,p.x-.062,p.x+.052)
    this.y=clamp(this.y+this.vy*h,.51,1.06)
    this.z=clamp(this.z+this.vz*h,p.z-.084,p.z+.084)
    this.angle=clamp(this.angle+this.spin*h,p.angle-.208,p.angle+.208)
    let total=0
    for(let i=0;i<sectors;i++)total+=s[1+i]
    const centre=2.9*(load-9.81)+force*this.pressure[0]+(this.aimed?8:0)
    this.speed[0]+=h*(centre-354*s[0]-17*this.speed[0]+118*(total/sectors-s[0]))
    for(let i=0;i<2*sectors;i++) {
      const k=i+1, j=i%sectors,inner=i<sectors
      const l=j===0?k+sectors-1:k-1, r=j===sectors-1?k+1-sectors:k+1
      const cross=inner ? s[0]+s[k+sectors]-2*s[k] : s[k-sectors]-s[k]
      const normal=fx*lean+(fy+9.81)*up
      const accel=(.58+.68*direction[samples*j].x)*load-.54*normal
      this.speed[k]+=h*(force*this.pressure[k]+accel-345*s[k]-17*this.speed[k]+
        128*(s[l]+s[r]-2*s[k])+94*cross)
    }
    total=0
    for(let i=0;i<s.length;i++) {
      s[i]=clamp(s[i]+h*this.speed[i],-.245,.711)
      total+=s[i]
    }
    this.swell=total/s.length
    this.extents()
    this.updateAnchor()
  }

  private extents() {
    let lo=this.z,hi=this.z
    for(let i=0;i<columns;i++) {
      const a=direction[i]
      const z=this.z+this.pattern.radius*1.023*(.975+.025*a.pleat)*a.z*this.stretch(i)
      lo=min(lo,z); hi=max(hi,z)
    }
    this.lo=lo; this.hi=hi
  }

  private stretch(i:number) {
    const {j,k,w}=direction[i],s=this.strain
    // Lateral bulge from displaced stuffing. The local contribution ripples
    // around the seam while the mean pressure acts on the whole envelope.
    return 1+.29*this.swell+.073*((1-w)*s[j+1+sectors]+w*s[k+1+sectors])
  }

  private updateAnchor() {
    const d=this.pattern.depth*.58
    this.anchor.position.set(this.x+sin(this.angle)*d,this.y-this.settling+cos(this.angle)*d,this.z)
  }

  render() {
    const p=this.pattern,s=this.strain,a=sin(this.angle),b=cos(this.angle)
    let v=0,clearance=Infinity
    for(const row of this.rows) {
      const n=row.r===0 ? 1 : columns
      for(let i=0;i<n;i++) {
        const q=direction[i],{j,k,w}=q
        const inner=(1-w)*s[1+j]+w*s[1+k]
        const outer=(1-w)*s[1+sectors+j]+w*s[1+sectors+k]
        const strain=row.r<=.5 ? s[0]+(inner-s[0])*2*row.r : inner+(outer-inner)*(2*row.r-1)
        const r=p.radius*row.r*(1+.025*(q.pleat-1)*row.flute)*this.stretch(i)
        const height=p.depth*(row.h*(1+.125*q.pleat*row.flute)*(1-.549*strain)-.457*strain)
        let z=this.z+r*q.z
        z=above(z,this.left,.019)
        z=-above(-z,-this.right,.019)
        const y0=this.y-a*r*q.x+b*height
        const side=.416*sqrt(max(.028,1-(z/1.091)**2))+.206*T.MathUtils.smoothstep(y0,.58,.775)
        let x=this.x+b*r*q.x+a*height
        x=above(x,sofa.x-side,.038)
        x=-above(-x,-sofa.x-side,.035)
        const floor=mattress(x,z)
        let sheet=0,rest=floor
        const dz=z-tidecloth.start,dx=x-tidecloth.left
        if(y0-floor<.12&&dx>-.124&&dz>-.094&&dz<tidecloth.width+.094) {
          const u=dz/tidecloth.width,v=.5*clamp(dx/(tidecloth.edge(z)-tidecloth.left),0,1)
          const crest=tidecloth.crest(u,v)
          // The stuffing bridges troughs. Keep a half-cell overlap past the
          // raised hem so triangles straddling it still clear the fabric.
          const weight=T.MathUtils.smoothstep(dx,-.124,-.011)*
            T.MathUtils.smoothstep(min(dz,tidecloth.width-dz),-.094,-.012)
          rest+=weight*(.005+.75*crest)
          // Extra allowance for the chords across the sinusoidal ridges.
          if(weight===1)sheet=crest+.00055
        }
        const y=above(y0,rest,.016+.029*max(0,this.swell))
        if(y-floor<.058)clearance=min(clearance,y-floor-sheet)
        // The thin contact shadow follows the moving lower seam.
        const light=this.tone[v]*(.34+.66*T.MathUtils.smoothstep(y-rest,.01,.089))
        this.tint.setXYZ(v,light,light,light)
        this.pos.setXYZ(v++,x,y,z)
      }
    }
    // Smooth compression leaves a positive gap everywhere. Seat the whole
    // envelope on its lowest patch without flattening neighbouring folds.
    // Reserve a millimetre for the triangles between surface samples.
    this.settling=clamp(clearance-.0012,0,.016)
    for(let i=1;i<this.pos.array.length;i+=3)this.pos.array[i]-=this.settling
    this.updateAnchor()
    this.pos.needsUpdate=true
    this.tint.needsUpdate=true
    this.mesh.geometry.computeVertexNormals()
  }
}

export function softCushions(w:World, parent:T.Group, enabled:()=>boolean) {
  let elapsed=0,remaining=1.4,dirty=false
  const wake=()=>{remaining=1.8}
  const bodies=patterns.map(p=>new Pillow(p,parent,w,enabled,wake))
  const separate=(dt:number)=>{
    for(let j=1;j<bodies.length;j++) {
      const a=bodies[j-1],b=bodies[j]
      const overlap=a.hi-b.lo+2*gap
      // Exchange momentum and resolve residual deformation against the
      // shared separating plane, including the initial frame.
      if(overlap>0) {
        const impulse=max(0,overlap*159+6*(a.vz-b.vz))*dt
        a.vz-=impulse; b.vz+=impulse
      }
      const plane=(a.hi+b.lo)*.5
      a.right=plane-gap; b.left=plane+gap
    }
  }
  separate(0)
  for(const pillow of bodies)pillow.render()
  const visible=new T.Frustum(),clip=new T.Matrix4()
  const bounds=new T.Sphere(new T.Vector3(sofa.x,.846,0),1.231)
  return (dt:number,active:boolean)=>{
    if(!active)return
    if(abs(inertia.x)+abs(inertia.y)+abs(inertia.z)+abs(inertia.yaw)>.001)wake()
    if(remaining<=0&&!dirty)return
    if(remaining>0)elapsed+=clamp(dt,0,.1)
    while(elapsed>=step) {
      dirty=true
      elapsed-=step
      for(const pillow of bodies)pillow.tick()
      separate(step)
    }
    remaining=max(0,remaining-dt)
    if(!dirty)return
    // Keep the low-dimensional motion and interaction targets live when
    // looking away. Deform the high resolution fabric only if it can show.
    clip.multiplyMatrices(w.camera.projectionMatrix,w.camera.matrixWorldInverse).multiply(parent.matrixWorld)
    if(!visible.setFromProjectionMatrix(clip).intersectsSphere(bounds))return
    for(const pillow of bodies)pillow.render()
    dirty=false
  }
}
