import * as T from 'three'
import type { World, Update } from './world.ts'
import { mattress, sofa, softCushions, tidecloth } from './cushions.ts'
import { localForce } from './dynamics.ts'
import { cabinHarvest } from './cabin-harvest.ts'
import { curlfinShell, curlfinBody } from './cabin-curlfin.ts'

export type { Craft }

type Point = [number, number, number]
type Surface = (u: number, v: number) => Point
type Block = (x: number, z: number, radius: number) => void
type Level = (far: boolean) => void
type Plant = (x:number,y:number,z:number,size:number,variety:number,rim:number) => void
const { sin, cos, PI, pow, abs, sqrt } = Math
const turn = PI * 2
const bark = 0x703d35, wood = 0xaa5e39, amber = 0xe2964c, honey = 0xffbd55
const ivory = 0xffe2a3, cream = 0xfff2d2, ember = 0x992f30, coral = 0xf2573b
const deep = 0x193d4c, jade = 0x167373, tide = 0x32b1a2, foam = 0xa0eed1
const sconces:Point[] = [[-1.997,1.97,-1.308],[2.01,1.987,-1.326]]

// Build directly into indexed batches so a hundred little knots can share
// one draw with the furniture. All coordinates below are in cabin space.
class Craft {
  private xyz: number[] = []
  private rgb: number[] = []
  private uv: number[] = []
  private indices: number[] = []
  private distant: number[] = []

  constructor(private levels?: Level[]) {}

  surface(n: number, m: number, color: number | ((u:number,v:number)=>number), point: Surface,
          value?: (u: number, v: number) => number, wrap = false, detail = false, keep = 0) {
    const tint = new T.Color(typeof color === 'number' ? color : 0)
    const origin = this.xyz.length / 3
    const stride = wrap ? n : n + 1
    for (let j = 0; j <= m; j++) {
      for (let i = 0; i < stride; i++) {
        const u = i / n, v = j / m, light = value ? value(u, v) : 1
        this.xyz.push(...point(u, v))
        this.uv.push(u,v)
        if(typeof color === 'function') tint.setHex(color(u,v))
        this.rgb.push(tint.r * light, tint.g * light, tint.b * light)
        if (j < m && i < n) {
          const a = origin + j * stride + i
          const b = origin + j * stride + (i + 1) % stride
          this.indices.push(a, b, a + stride, b, b + stride, a + stride)
        }
      }
    }
    // From the beach, re-use the same vertices at a wider spacing. Keep
    // boundary rows so seams remain closed even when a side count is odd.
    if (this.levels && !detail) {
      const du = n<6 ? 1 : Math.max(2,Math.round(n/17))
      const dv = m<4 ? 1 : Math.max(2,Math.round(m/9))
      for(let j=0;j<m;) {
        // Keep the rolled rim and inner return of hollow profiles. A
        // missing row here would draw a lid through the fruit at a distance.
        const step=Math.min(dv,Math.max(1,m-j-keep))
        for(let i=0;i<n;i+=du) {
          const a = origin+j*stride+i
          const b = origin+j*stride+Math.min(n,i+du)%stride
          const dy = step*stride
          this.distant.push(a,b,a+dy,b,b+dy,a+dy)
        }
        j+=step
      }
    }
  }

  seed(x: number, y: number, z: number, rx: number, ry: number, rz: number,
       color: number, sides = 10, tilt = 0) {
    this.surface(sides, Math.max(3, Math.floor(sides / 2)), color, (u, v) => {
      const r = sin(v * PI), a = r * sin(turn * u) * rx, b = -cos(v * PI) * ry
      return [x + a * cos(tilt) + b * sin(tilt), y + b * cos(tilt) - a * sin(tilt), z + r * cos(turn * u) * rz]
    }, (_, v) => .64 + .44 * v, true, Math.max(rx,ry,rz)<.039)
  }

  // A swept, tapering cord. Transport the frame to avoid a twist at the crest.
  cord(points: Point[], radius: number, color: number | ((u:number,v:number)=>number),
       end = 1, steps = points.length * 2, sides = 5) {
    const path = new T.CatmullRomCurve3(points.map(p => new T.Vector3(...p)))
    path.arcLengthDivisions = Math.max(steps*2,8)
    const frame = path.computeFrenetFrames(steps, false)
    const center = path.getSpacedPoints(steps)
    this.surface(sides, steps, color, (u, v) => {
      const j = Math.round(v * steps), r = radius * (1 + (end - 1) * v)
      const a = r * cos(u * turn), b = r * sin(u * turn)
      const p = center[j], n = frame.normals[j], t = frame.binormals[j]
      return [p.x + a*n.x + b*t.x, p.y + a*n.y + b*t.y, p.z + a*n.z + b*t.z]
    }, undefined, true, radius<.011 && end<.5)
  }

  // Ribbed profiles run from foot to mouth. The optional last rows turn
  // under the lip and back down to form a hollow interior.
  vessel(x: number, y: number, z: number, rx: number, h: number, rz: number,
         profile: [number, number][], color: number, ribs = 0, depth = .046) {
    const m = profile.length - 1
    this.surface(Math.max(18, 4 * ribs), m, color, (u, v) => {
      const [dy, scale] = profile[Math.round(v * m)]
      const a = u * turn, r = scale * (1 + depth * cos(ribs * a) * (ribs ? 1 : 0))
      return [x + rx * r * sin(a), y + h * dy, z + rz * r * cos(a)]
    }, (u, v) => (.55 + .47 * profile[Math.round(v * m)][0]) * (ribs ? .91 + .12*cos(turn*ribs*u) : 1), true)
  }

  finish(parent: T.Object3D, name: string, glow = false) {
    const geo = new T.BufferGeometry()
    geo.setAttribute('position', new T.Float32BufferAttribute(this.xyz, 3))
    geo.setAttribute('color', new T.Float32BufferAttribute(this.rgb, 3))
    geo.setAttribute('uv', new T.Float32BufferAttribute(this.uv,2))
    const nearCount=this.indices.length, farCount=this.distant.length
    geo.setIndex(this.indices)
    geo.computeVertexNormals()
    if(this.levels) {
      geo.setIndex([...this.indices,...this.distant])
      geo.setDrawRange(0,nearCount)
      this.levels.push(far=>geo.setDrawRange(far ? nearCount : 0, far ? farCount : nearCount))
    }
    const opts = { vertexColors: true, side: T.DoubleSide }
    const mat = glow ? new T.MeshBasicMaterial(opts) : new T.MeshLambertMaterial(opts)
    mat.name = glow ? 'sun' : 'paint'
    const mesh = new T.Mesh(geo, mat)
    mesh.name = name
    mesh.receiveShadow = !glow
    parent.add(mesh)
    return mesh
  }
}

function sprout(b: Craft, x: number, y: number, z: number, size: number, variety: number, rim: number) {
  const colors = [0x32755b, 0x9ac647, 0x60a448, 0x118576, 0xc4d754]
  const blossom = [0xff7051, 0xffdc73, 0xfff6db, 0xff6552][variety]
  const hanging = variety === 3
  for (let i = 0; i < 19; i++) {
    const a = i * 2.4 + variety, length = size * (.68 + .25 * cos(a * 3.2))
    const reach = (.26 + .024 * i) * length, rise = (.95 - .062 * i) * length
    const leaf: Surface = (u, v) => {
      const w = u * 2 - 1, width = size * w * (hanging ? .085 : .104) * pow(sin(PI * v), .81)
      const r = v*v*reach + width*w*.285, angle = a + .44 * v
      const curl = length * (.324 + .057 * w) * sin(PI * v)
      const distance=Math.hypot(r,width)
      const over=T.MathUtils.smoothstep(distance/rim,.18,.384)
      const lip=over*(.046+.044*size-.697*Math.max(0,distance-.723*rim))
      return [x + r * sin(angle) + width * cos(angle), y + Math.max(lip,rise * v + curl),
        z + r * cos(angle) - width * sin(angle)]
    }
    b.surface(3, 8, colors[(i+variety) % colors.length], leaf, (u, v) =>
      (.19 + .78*v + .17*u) * (u>.5 ? 1.18 : .72))
    if(i%2===0) b.cord([leaf(.5,.04),leaf(.5,.33),leaf(.5,.55),leaf(.5,.89)], .0045, 0xc4d873, .08, 7, 3)
  }
  for (let i = 0; i < (hanging ? 5 : 9); i++) {
    const a = i * 2.4 - variety, r = size * (.12 + .31 * abs(sin(i * 4)))
    const xx = x + r * sin(a), zz = z + r * cos(a), yy = y + size * (.83 + .19 * cos(i * 3.5))
    const point=(t:number,height:number):Point=>[x+(xx-x)*t,yy+height*size,z+(zz-z)*t]
    const stem:Point[] = [[x,y+.003,z],[x+(xx-x)*.27,(yy+y)*.5,z+(zz-z)*.275]]
    if(hanging) stem.push(point(.38,.085),point(.59,.21),point(.85,.203),point(.99,.118))
    else stem.push(point(.56,-.16))
    b.cord([...stem,[xx,yy,zz]], size*.009,0x95b446,.64,hanging ? 17 : 7,3)
    if(hanging) {
      b.vessel(xx,yy-.146*size,zz,.067*size,.15*size,.067*size,
        [[0,.89],[.22,.78],[.645,1],[.9,.66],[1,.072]],blossom,5,.12)
      b.seed(xx,yy-.152*size,zz,.048*size,.067*size,.048*size,ivory,8)
      b.seed(xx,yy,zz,.034*size,.025*size,.034*size,0xacc435,8)
      continue
    }
    const t = a*.46, scale=size*(.083+.015*cos(a))
    // The face of each flower tilts toward a different open window.
    b.surface(20,2,blossom,(u,v)=>{
      const theta=turn*u, radius=scale*v*(.8-.27*cos(5*theta))
      const f = radius*sin(theta), g = radius*cos(theta), h = scale*.34*v*v
      return [xx+f*cos(t)+h*sin(t),yy+g*.86+h*.58,zz-f*sin(t)+h*cos(t)-g*.43]
    },(_,v)=>.74+.59*v,true)
    b.seed(xx,yy,zz,size*.027,size*.029,size*.027,honey,6)
  }
}

function jar(b: Craft, x: number, y: number, z: number, r: number, h: number, color: number, accent: number,
             plant?: Plant, size=0, variety=0) {
  // Slip-trailed glaze and the rolled edge are part of the fired profile.
  const rows=[
    [0,.6],[.08,.7],[.15,.74],[.35,.97],[.458,.986],[.47,1.019],[.507,1.029],[.529,1.018],
    [.544,.998],[.628,.987],[.77,.85],[.89,.53],[.936,.52],[.959,.601],[.966,.637],
    [.993,.663],[1.021,.62],[1.014,.492]]
  if(plant) {
    rows.push([.981,.444],[.98,.42],[.98,.331],[.98,0])
    plant(x,y+.98*h+.0015,z,size,variety,r)
  } else rows.push([.955,.429],[.83,.411],[.62,.63],[.61,0])
  b.surface(42,rows.length-1,(_,v)=>{
    const i=Math.round(v*(rows.length-1))
    if(plant&&i>=19)return 0x464537
    return (i>=5&&i<=7)||(i>=14&&i<=17) ? accent:color
  },(u,v)=>{
    const i=Math.round(v*(rows.length-1)),a=turn*u
    const [rise,f]=rows[i]
    const wave=i>=4&&i<=8?.063*sin(7*a):0
    const d=r*f*(1+(i<13?.046:.016)*cos(7*a))
    return [x+d*sin(a),y+h*(rise+wave),z+d*cos(a)]
  },(u,v)=>(.55+.47*rows[Math.round(v*(rows.length-1))][0])*(.919+.111*cos(turn*7*u)),true,false,4)
  for (let i = 0; i < 7; i++) {
    const a = turn*i/7
    b.seed(x + r*sin(a), y + h*.64, z + r*cos(a), r*.066, r*.095, r*.066, ivory, 6)
  }
}

function basket(b: Craft, x: number, y: number, z: number, rx: number, h: number, rz: number) {
  const reed = [wood,amber,0xb97648,amber,bark,coral,honey]
  const rim=[[.987,1.053],[1.038,1.044],[1.054,.992],[1,.933],[.2,.749],[.18,0]]
  b.surface(40,20,(_,v)=>v>=.95 ? wood : reed[Math.min(6,Math.floor(v*10.01))],(u,v)=>{
    const a=turn*u, i=Math.round(v*20),t=i/14
    if(i>14) {
      const [rise,r]=rim[i-15]
      return [x+rx*r*sin(a),y+h*rise,z+rz*r*cos(a)]
    }
    const braid=sin(10*a)*cos(7*t*PI)
    const r=.745+.255*sin(t*1.82)+.022*braid-.022*cos(7*turn*t)
    return [x+rx*r*sin(a),y+h*(t*.961+.015*braid*sin(t*PI)),z+rz*r*cos(a)]
  },(u,v)=>v>.7 ? .79-.22*cos(v*7*turn):
    (.75-.18*cos(10*turn*v)+.085*sin(10*u*turn))*(.52+.686*v),true,false,3)
}

function chaise(b: Craft, block: Block, home:T.Group) {
  const {x,width,length,rail,end}=sofa
  for (const z of [-.975,-.525,0,.537,.937]) {
    const radius=rail*sqrt(1-(z/end)**2)
    block(x,z,radius+(z<-.8 ? .136 : z<0 ? .161 : .091))
  }
  // The husk flares quickly at the foot. Its broad lip rolls back over
  // an inner lining, which meets the flat underside of the mattress.
  const lip=[[.013,.007],[.017,.022],[.009,.034],[-.008,.037],[-.021,.027],[-.025,.006]]
  const hull:Surface=(u,v)=>{
    const a=turn*u, high=.502-.176*sin(a)+.013*sin(3*a)
    const row=Math.round(v*31),t=row/24
    if(row===31)return [x+.952*rail*sin(a),.309,.952*end*cos(a)]
    if(row>24) {
      const [rim,rise]=lip[row-25]
      return [x+(rail+rim)*sin(a),high+rise,(end+rim)*cos(a)]
    }
    const r=.714+.286*sin(Math.min(1,1.982*t)*PI*.5)+.012*(1-t)*cos(10*turn*t)
    return [x+rail*r*sin(a),.0025+(high-.0025)*t,end*r*cos(a)]
  }
  b.surface(96,31,(_,v)=>v>=25/31&&v<30/31 ? honey : v>=24/31 ? amber : v>.68 ? bark : wood,hull,
    (u,v)=>(.59+.41*v)*(.836+.159*cos(10*turn*v*31/24)+.104*cos(turn*24*u)),true,false,7)
  b.surface(96,1,wood,(u,v)=>[x+.952*rail*v*sin(turn*u),.309,.952*end*v*cos(turn*u)],undefined,true)

  const contact=(dx:number,z:number)=>{
    const shade=(x0:number,z0:number,w:number,l:number)=>
      Math.exp(-((dx-x0)**2/(w*w)+(z-z0)**2/(l*l)))
    return 1-.74*shade(-.022,-.554,.201,.281)-.78*shade(.1,0,.225,.221)-.694*shade(-.048,.562,.188,.284)
  }
  const apron=[[.72,.309],[.951,.328],[.989,.359],[1,.395],[1.009,.408],[1.006,.419],[1,.424]]
  b.surface(96,29,(_,v)=>v>=4/29&&v<=5/29 ? ivory : 0xf9af60,(u,v)=>{
    const i=Math.round(29*v)
    const r=i<=6 ? apron[i][0] : (29-i)/23,xx=x+width*r*sin(turn*u),z=length*r*cos(turn*u)
    return [xx,i<=6?apron[i][1]:mattress(xx,z),z]
  },(u,v)=>{
    const r=Math.min(1,29*(1-v)/23),a=turn*u
    return (.491+.508*Math.min(1,v*4.833))*(.984+.054*r*cos(24*a))*contact(width*r*sin(a),length*r*cos(a))
  },true)

  // Scarf and pillow contacts use the same rest surface. The overhang
  // leaves the rounded rim before the loose hem is allowed to swing.
  const scarf=new Craft(),neck=.457
  const fold:Surface = (u,v) => {
    const z=tidecloth.start+tidecloth.width*u,crease=sin(turn*(3*u+.11*v))
    const edge=tidecloth.edge(z)
    const face=x+(rail+.052)*sqrt(1-(z/(end+.057))**2)
    const top=(xx:number)=>mattress(xx,z)+tidecloth.crest(u,v)
    if(v<=.5) {
      const xx=tidecloth.left+(edge-tidecloth.left)*2*v
      return [xx,top(xx),z]
    }
    if(v<=.675) {
      const t=(v-.5)/.175
      return [edge+(face-edge)*sin(t*PI*.5),top(edge)+(neck-top(edge))*t+.017*sin(PI*t),z]
    }
    const t=(v-.675)/.325
    return [face+(.024+.014*crease)*t,neck-.301*t,z]
  }
  const hem=[.82,.826,.843,.848,.881,.886,.922,.927,.961,.966,.98,.985,1]
  const row=(v:number)=>Math.round(v*45)
  const band=(v:number)=>row(v)<=32 ? row(v)/40 : hem[row(v)-33]
  scarf.surface(30,45,(_,v)=>{
    const i=row(v)
    return i===38||i===39 ? coral : i===34||i===35||i===42||i===43 ? ivory : jade
  },(u,v)=>fold(u,band(v)),(u,v)=>{
    const t=band(v),[xx,,z]=fold(u,t)
    return (.878+.269*sin(turn*(3*u+.11*t)))*(1-.222*t)*contact(xx-x,z)
  })
  for(let j=0;j<15;j++) {
    const [xx,yy,zz]=fold((j+.5)/15,1)
    scarf.surface(5,4,j%3 ? ivory : coral,(u,v)=>{
      const r=[0,.007,.005,.008,.005][Math.round(v*4)]
      return [xx+.008*v+r*cos(turn*u),yy-.069*v,zz+.003*v+r*sin(turn*u)]
    },undefined,true)
  }
  const drape=scarf.finish(home,'Draped tidecloth')
  const position=drape.geometry.getAttribute('position') as T.BufferAttribute
  const rest=position.array.slice(),swing=pendulum(-1.34,-.671,.25,.078,6)
  position.setUsage(T.DynamicDrawUsage)
  return (dt:number)=>{
    if(!swing.tick(dt))return
    for(let i=0;i<position.count;i++) {
      const depth=neck-rest[3*i+1]
      if(depth<=0 || i<27*31)continue
      const d=depth*depth/.38
      position.setXYZ(i,rest[3*i]+swing.x*d,neck-depth+.5*d*(swing.x**2+swing.z**2),rest[3*i+2]+swing.z*d)
    }
    position.needsUpdate=true
    drape.geometry.computeVertexNormals()
  }
}

const benchX=1.956,curlX=1.932,curlZ=.078,curlYaw=-.684
function bench(b: Craft, block: Block, plant:Plant) {
  const x = benchX
  for (const z of [-1.107,-.55,0,.55,1.107]) block(x,z,.481)
  // A planed section of a tree pod, held up by two curling roots.
  for (const side of [-1,1]) {
    const z = side * .85
    // The two front roots land on planks with different crowns.
    const front=side<0 ? -.0008 : .0004
    b.cord([[x-.25,front,z+.15*side],[x-.25,.064,z+.15*side],[x-.15,.17,z],[x-.06,.39,z-.03*side],
      [x-.176,.563,z-.037*side],[x-.176,.6298,z-.037*side]],.092,(_,v)=>{
        const i=Math.round(40*v)
        return i===13||i===14 ? amber : i===16||i===17 ? honey : wood
      },1.12,40,10)
    b.cord([[x+.23,-.0002,z-.08*side],[x+.23,.06,z-.08*side],[x+.12,.24,z],[x-.08,.424,z],
      [x+.159,.561,z],[x+.159,.6298,z]],.082,bark,.82,15,9)
  }
  const profile: [number,number][] = [[.63,0],[.63,.79],[.655,.95],[.694,1],[.748,.996],[.764,.95],[.767,.65],[.767,0]]
  const shape = (u:number, y:number, r:number):Point => {
    const a = u*turn, p=(v:number)=>Math.sign(v)*pow(abs(v),.56)
    return [x+r*(.383*p(sin(a))+.018*sin(a*4)),y,1.31*p(cos(a))*r]
  }
  b.surface(50,7,amber,(u,v)=>shape(u,...profile[Math.round(v*7)]),(u,v)=>
    [.29,.34,.52,.86,.79,1.19,1,1][Math.round(7*v)]*(.95+.05*sin(13*u*turn)),true)
  basket(b,x,.0012,-.298,.292,.45,.324)
  basket(b,x,.0012,.362,.235,.32,.244)
  jar(b,x,.768,-.85,.205,.36,tide,ivory,plant,.505,2)
  jar(b,x+.13,.768,-.4,.136,.465,coral,honey)
  curlfinShell(b,curlX,curlZ,curlYaw)
  cabinHarvest(b,x,.768,.767)
}

// A small tenant of the workbench. The shell stays put when the animal
// retreats, and its stalks reappear a beat after the head.
function lodger(w:World, home:T.Group, enabled:()=>boolean, release:()=>void) {
  const anchor=new T.Group()
  anchor.name='Greet the curlfin'
  anchor.position.set(curlX-.023,.843,curlZ+.029)
  anchor.rotation.y=curlYaw
  home.add(anchor)
  const body=new Craft(), feelers=new Craft()
  curlfinBody(body,feelers)
  body.finish(anchor,'Curlfin')
  const eyes=feelers.finish(anchor,'Stalks')
  eyes.position.set(0,.11,.137)
  let rest=0, focus=false
  const position=new T.Vector3()
  w.addAction({
    anchor,radius:.228,reach:2.125,enabled,
    focus: value=>{focus=value},
    use() {
      if(rest>0) return
      rest=1.72
      release()
      w.sound('pet',anchor.getWorldPosition(position))
    }
  })
  return (time:number,dt:number,eye:T.Vector3)=>{
    rest=Math.max(0,rest-dt)
    const retreat=T.MathUtils.smoothstep(rest,.19,.72)*(1-T.MathUtils.smoothstep(rest,1.43,1.72))
    const gaze=Math.atan2(eye.x-anchor.position.x,eye.z-anchor.position.z)
    const aim=focus ? T.MathUtils.clamp(gaze,curlYaw-.3,curlYaw+.28) : curlYaw+.157*sin(time*1.77)
    anchor.rotation.y+=(aim-anchor.rotation.y)*(1-Math.exp(-dt*6))
    anchor.position.set(curlX-.023+.029*retreat,.843+.005*retreat,curlZ+.029-.036*retreat)
    anchor.scale.set(1-.56*retreat,1-.675*retreat,1-.787*retreat)
    eyes.scale.y=(1-T.MathUtils.smoothstep(rest,0,.49))*(1-.83*pow(Math.max(0,cos(time*1.711)),168))
    eyes.visible=eyes.scale.y>.025
    eyes.rotation.z=.175*sin(2*time)
  }
}

function rug(b: Craft) {
  // Tide calendar. Each curling wave meets a tasselled point on the fringe.
  const pile=.018,embroidery=pile+.0014
  const edge = (a: number, r: number, y: number): Point => [
    1.09 * r * sin(a) + .012 * cos(7*a), y, .265 + 1.15*r*cos(a) + .013*sin(5*a)
  ]
  const weft = (inner:number, outer:number, color:number, wave = 0, height = pile) => {
    b.surface(wave ? 126 : 72, 1, color, (u,v) => {
      const a = turn*u, r = inner + v*(outer-inner) + wave * cos(18*a)
      return edge(a, r, height)
    }, u => .78+.071*cos(36*turn*u), true)
  }
  weft(0, .74, jade)
  weft(.74,.78,ivory)
  weft(.78,.83,ember)
  weft(.83,.96,coral)
  weft(.96,1,ivory)
  // Roll the binding back down onto the deck. Its outer wall closes the
  // silhouette even from a low angle looking under the root table.
  const welt=[[1,pile],[1.041,pile],[1.05,.015],[1.052,.009],[1.049,.0031]]
  b.surface(72,4,ember,(u,v)=>{
    const [radius,y]=welt[Math.round(v*4)]
    return edge(turn*u,radius,y)
  },(u,v)=>(.78+.071*cos(36*turn*u))*(1-.51*v),true)
  weft(.846,.883,honey,.026,embroidery)
  weft(.891,.916,ivory,.026,embroidery)
  weft(0,.295,coral,0,embroidery)
  weft(.295,.318,honey,0,embroidery)
  for(let i=0; i<18; i++) {
    const a = i * turn/18
    for(let j=-1; j<=1; j++) {
      b.cord([edge(a+.023*j,1.033,pile),edge(a+.026*j,1.096,pile),edge(a+.035*j,1.137,.0105)], .013, i%3 ? ivory : honey, .56, 3, 4)
    }
    const leaf = (t:number,w:number,start:number,end:number,color:number) => {
      b.surface(2, 8, color, (u,v)=>edge(t + (u-.5)*w*sin(PI*v)+.12*v, start+(end-start)*v,embroidery+.004*sin(PI*u)))
    }
    leaf(a,.239,.34,.7,i%2 ? tide : foam)
    leaf(a+.081,.079,.035,.25,ivory)
  }
}

// A short damped pendulum in the accelerating room frame. Stops in the
// cradle keep the lamps within the footprint of their furniture.
function pendulum(x:number,z:number,length:number,limit:number,drag:number) {
  let vx=0,vz=0,elapsed=0
  return {
    x:0,z:0,
    tick(dt:number) {
      const force=localForce(x,z)
      const quiet=abs(force.x)+abs(force.z)+abs(this.x)+abs(this.z)+abs(vx)+abs(vz)<.0001
      if(quiet)return false
      elapsed+=T.MathUtils.clamp(dt,0,.1)
      const h=1/120
      if(elapsed<h)return false
      while(elapsed>=h) {
        elapsed-=h
        vx+=h*((force.x+this.x*force.y)/length-drag*vx)
        vz+=h*((force.z+this.z*force.y)/length-drag*vz)
        this.x+=vx*h;this.z+=vz*h
        const r=Math.hypot(this.x,this.z)
        if(r>limit) {
          const nx=this.x/r,nz=this.z/r
          const impulse=Math.max(0,vx*nx+vz*nz)
          this.x=limit*nx;this.z=limit*nz
          vx-=impulse*nx;vz-=impulse*nz
        }
      }
      return true
    }
  }
}

function lamp(home:T.Group, timber:Craft, sprite:T.Sprite, position:Point) {
  const [px,py,pz]=position, pivot=2.319
  timber.cord([[px,2.466,-1.86],[px,2.403,-1.738],[px,2.385,pz-.117],[px,pivot,pz]],.045,bark,.43,12,8)
  const cradle=new T.Group()
  cradle.position.set(px,pivot,pz)
  home.add(cradle)
  const b=new Craft(),lit=new Craft(),y=py-pivot
  b.cord([[0,0,0],[0,y+.262,0]],.012,amber,1,2)
  // Paper windows and bent cane strips have the same section heights.
  // Each strip rides the high point of a crease from ferrule to ferrule.
  const profile=[[-.167,.096],[-.136,.127],[-.09,.155],[-.048,.168],[.009,.173],
    [.062,.167],[.109,.145],[.138,.126],[.167,.096]]
  const shell=(u:number,v:number,lift:number):Point=>{
    const [h,r]=profile[Math.round(8*v)]
    const a=u*turn,d=r*(.978-.022*cos(a*10))+lift
    return [d*sin(a),y+h,d*cos(a)]
  }
  lit.surface(60,8,0xffd972,(u,v)=>shell(u,v,0),(u,v)=>
    (.878+.12*sin(PI*v))*(.928+.159*cos(turn*10*u)),true)
  for(let i=0; i<10; i++) {
    b.surface(3,8,amber,(u,v)=>shell((i+.5)/10+(u-.5)*.016,v,.001+.006*sin(PI*u)),
      u=>.62+.38*sin(PI*u))
  }
  for(const sign of [-1,1]) {
    const cap=[[.167,.098],[.174,.107],[.19,.097],[.199,.093],[.221,.062],[.226,.033],[.247,.038],[.262,.012]]
    b.surface(30,7,(_,v)=>v<.32||v>.72?honey:ember,(u,v)=>{
      const [h,r]=cap[Math.round(v*7)]
      return [r*sin(u*turn),y+sign*h,r*cos(u*turn)]
    },undefined,true)
  }
  const drop=[[.262,.012],[.279,.019],[.294,.008],[.317,.011],[.34,.034],[.368,.027],[.387,0]]
  b.surface(12,6,(_,v)=>v<=.3334?tide:coral,(u,v)=>{
    const [h,r]=drop[Math.round(v*6)]
    return [r*sin(turn*u),y-h,r*cos(turn*u)]
  },undefined,true)
  b.finish(cradle,'Wick cage')
  lit.finish(cradle,'Husk lantern',true)
  cradle.add(sprite)
  sprite.position.set(0,y,0)
  const swing=pendulum(px,pz,pivot-py,.177,2.58)
  return (dt:number)=>{
    if(swing.tick(dt))cradle.rotation.set(-swing.z,0,swing.x)
  }
}

function decorate(b: Craft, block: Block, plant:Plant) {
  const greens = (x:number,z:number,r:number,h:number,size:number,variant:number) => {
    block(x,z,Math.max(r*1.124,.682*size))
    // The aft pair stands on slightly lower boards. Keep the entire
    // plant in the pot's frame while the leaves rock around the soil.
    jar(b,x,z<0 ? .0007 : -.0007,z,r,h,[0x208d84,0x63538d,0x208d84,0xb24d2b][variant],honey,plant,size,variant)
  }
  greens(-2.096,-1.739,.261,.448,.476,0)
  greens(2.026,-1.783,.254,.478,.519,3)
  greens(-1.842,1.677,.299,.536,.768,1)
  greens(1.903,1.72,.3,.45,.618,0)
}

// Broad soft contact below the furniture and on the bright counter, without
// adding the whole interior to the island's directional shadow pass.
function contacts(home:T.Group, solids:[number,number,number][]) {
  const xyz:number[]=[], rgba:number[]=[], idx:number[]=[]
  function shade(x:number,y:number,z:number,rx:number,rz:number) {
    const seg=22
    for(let ring=0;ring<=3;ring++) for(let j=0;j<seg;j++) {
      const q=xyz.length/3, k=q-(j===seg-1?seg-1:-1), a=j*turn/seg
      const r=[0,.34,.578,1][ring]
      xyz.push(x+rx*r*sin(a),y,z+rz*r*cos(a))
      rgba.push(.031,.009,.012,[.7,.59,.28,0][ring])
      if(ring>0) idx.push(q,k,k-seg,q,k-seg,q-seg)
    }
  }
  for(const [x,z,r] of solids) shade(x,.007,z,r*1.54,r*1.54)
  shade(0,.008,.265,1.37,1.414)
  shade(benchX,.771,-.85,.32,.325)
  shade(benchX+.13,.771,-.4,.19,.203)
  shade(curlX-.047,.771,.078,.189,.221)
  shade(benchX,.771,.767,.356,.41)
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
  geo.setAttribute('color',new T.Float32BufferAttribute(rgba,4))
  geo.setIndex(idx)
  const mat=new T.MeshBasicMaterial({transparent:true,vertexColors:true,depthWrite:false,side:T.DoubleSide})
  mat.forceSinglePass=true
  const mesh=new T.Mesh(geo,mat)
  mesh.name='Contact wash'
  home.add(mesh)
}

function fry() {
  const b = new Craft()
  b.surface(12,13,(u,v)=>cos(u*turn)>.17+v*.3 ? 0x4dbbc8 : cos(u*turn)>-.25 ? 0xa6f1da : cream,(u,v)=>{
    const r = .051*pow(sin(PI*v),.57)*(.33+v)
    return [r*sin(turn*u),r*cos(turn*u) + .016*sin(PI*v),.27*(v-.45)]
  },(u,v)=>.9+.2*v-.24*cos(turn*u),true)
  for (const side of [-1,1]) {
    b.seed(.032*side,.029,.095,.012,.015,.015,deep,8)
    b.seed(.039*side,.035,.098,.004,.004,.004,cream,6)
    b.surface(3,7,0xffcf66,(u,v)=>[side*(.028+.12*v),.009+.025*sin(PI*v)+.018*v*v,
      .03-.129*v+.053*sin(PI*v)*u],(_,v)=>1.05-.32*v)
    b.surface(1,11,ivory,(u,v)=>[side*v*(.029+.018*sin(PI*v)*u),.035*sin(turn*v)+.028*side*v+.012*sin(PI*v)*u,-.116-.234*v])
  }
  return b
}

function haloMap() {
  const size = 48, pixels = new Uint8Array(size*size*4)
  for(let i=0;i<size*size;i++) {
    const x=(i%size+.5)*2/size-1, y=(Math.floor(i/size)+.5)*2/size-1
    pixels[i*4]=pixels[i*4+1]=pixels[i*4+2]=255
    pixels[i*4+3] = Math.round(255 * pow(Math.max(0,1-sqrt(x*x+y*y)), 2.4))
  }
  const tex = new T.DataTexture(pixels,size,size)
  tex.magFilter = tex.minFilter = T.LinearFilter
  tex.needsUpdate = true
  return tex
}

export function createNest(w: World, room: T.Group, register: Block): Update {
  const home = new T.Group()
  home.name = 'The tide nursery'
  room.add(home)
  const levels:Level[]=[]
  const timber = new Craft(levels)
  const fixtures:((dt:number)=>void)[]=[]
  const plant:Plant=(x,y,z,size,variety,rim)=>{
    const foliage=new Craft(levels)
    sprout(foliage,0,0,0,size,variety,rim)
    const leaves=foliage.finish(home,'Potted flowers')
    leaves.position.set(x,y,z)
    // A stem rooted in the soil responds as a short damped spring.
    const bend=pendulum(x,z,.216*size,.043,4.6+.5*variety)
    fixtures.push(dt=>{
      if(bend.tick(dt))leaves.rotation.set(bend.z,0,-bend.x)
    })
  }
  const solids:[number,number,number][]=[]
  const block:Block=(x,z,r)=>{ solids.push([x,z,r]); register(x,z,r) }
  rug(timber)
  fixtures.push(chaise(timber,block,home))
  bench(timber,block,plant)
  decorate(timber,block,plant)
  contacts(home,solids)
  for(const [x,,z] of sconces)register(x,z,.335)

  const map = haloMap()
  const glow = (diameter:number,alpha:number) => {
    const sprite = new T.Sprite(new T.SpriteMaterial({ map, color:0xffad40, transparent:true, opacity:alpha,
      blending:T.AdditiveBlending, depthWrite:false }))
    sprite.scale.setScalar(diameter)
    return sprite
  }
  for(const point of sconces)fixtures.push(lamp(home,timber,glow(1.58,.65),point))
  timber.finish(home,'The tide garden')
  const fish = [fry().finish(home,'Tide hatchling',true)]
  // Shared morph targets let the streamers lag behind each change of heading.
  const skin=fish[0].geometry
  const p=skin.getAttribute('position')
  skin.morphTargetsRelative=true
  skin.morphAttributes.position = [0,PI/2].map(phase=>{
    const shift=new Float32Array(p.count*3)
    for(let i=0;i<p.count;i++) {
      const z=p.getZ(i), u=Math.max(0,-z/.35), wing=Math.max(0,abs(p.getX(i))-.05)
      shift[i*3]=.101*u*u*sin(phase+z*17)
      shift[i*3+1]=wing*.486*cos(phase)
    }
    return new T.BufferAttribute(shift,3)
  })
  fish[0].updateMorphTargets()
  for(let i=0;i<4;i++) {
    const f = fish[0].clone()
    fish.push(f)
    home.add(f)
  }
  const sparks = new Craft()
  for(let j=0;j<47;j++) {
    const t = j*2.399, r = .24+.641*abs(sin(j*12.3)), size = .003 + .007*pow(sin(t*.71),2)
    sparks.seed(r*sin(t),.56*sin(t*.587),r*cos(t),size,size*1.61,size,j%3 ? 0xffed8b : foam,5)
  }
  const plankton = sparks.finish(home,'Plankton',true)
  let shoal=0, far=false
  const localEye = new T.Vector3()
  // Selection can run before the next paint tick, including after a reset.
  const inside=()=>{
    home.worldToLocal(localEye.copy(w.camera.position))
    return localEye.y>.1 && localEye.y<2.48 && abs(localEye.x)<2.55 && abs(localEye.z)<2.2
  }
  const greet=lodger(w,home,inside,()=>{shoal=13})
  const cushions=softCushions(w,home,inside)
  return (time,dt,eye) => {
    home.worldToLocal(localEye.copy(eye))
    home.visible = localEye.lengthSq() < 33*33
    if(!home.visible) return
    greet(time,dt,localEye)
    const distance=localEye.length()
    cushions(dt,distance<7.5)
    if(distance<11.5)for(const move of fixtures)move(dt)
    if((distance > 11.5 && !far) || (distance < 10.5 && far)) {
      far = !far
      for(const set of levels) set(far)
      plankton.visible=!far
    }
    // A greeting coaxes a tiny shoal from the shell garden. Keep its
    // orbit on the bench side, clear of the forward view and the walkway.
    shoal=Math.max(0,shoal-dt)
    plankton.position.set(1.939,1.57,.095)
    plankton.rotation.y = time*-.294
    plankton.scale.set(.225,.492,.49)
    for(let j=0;j<fish.length;j++) {
      const f = fish[j], t = time*.961+j*turn/5
      const visible = T.MathUtils.smoothstep(shoal,0,1.5)*T.MathUtils.smoothstep(13-shoal,.6+.16*j,1.29+.16*j)
      f.visible = visible>0&&!far
      if(!f.visible) continue
      f.position.set(1.96+.139*sin(t),1.67+.043*j+.109*sin(t*2+j),.065+.389*cos(t))
      f.rotation.set(.164*sin(2*t),Math.atan2(.139*cos(t),-.389*sin(t))+.08*sin(7*t),.153*cos(3*t),'YXZ')
      f.scale.setScalar(visible*(.54-.052*j))
      f.morphTargetInfluences![0]=cos(t*6.1)
      f.morphTargetInfluences![1]=sin(t*6.1)
    }
  }
}
