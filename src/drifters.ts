import * as T from 'three'
import {visibleSurface} from './visible-surface.ts'
import type { Update, World } from './world.ts'

// Glide past the headland, climb over the far side, then skim the western cove.
// Time, position and offshore direction. The two smaller fish take the outer lanes.
const route = [
  [ 0, -7.15, 15.48, -25,  0, -1],
  [ 6, -2.14, 16.56, -25,  0, -1],
  [14,    13, 18.0,  -34, .35, -.9],
  [23,    37, 13.0,  -26, .86, -.5],
  [30,    43, 10.0,    2,  1,   0],
  [38,    34, 12.0,   29, .69, .72],
  [46,    11, 16.0,   36, .16, .98],
  [53,   -13, 10.0,   28,-.6,  .8],
  [58, -20.5,  6.0, 15.1,-.94, .34],
  [62,   -11,  4.4,  6.3, -1,   0],
  [66,   -10,  6.0,   -6,-.96,-.28],
  [72,   -22,  8.0,  -20,-.66,-.75],
  [78,   -29, 14.0,  -38,-.42, -.9],
  [86,   -19, 13.0,  -33,-.2, -.98],
  [94,   -11, 14.4,  -25,  0,  -1]
]
const period = 99
const tau = Math.PI * 2

// Time-weighted Hermite tangents keep the heading continuous at the loop seam.
function flight(lane: number) {
  const n = route.length
  const p = route.map(([, x,y,z,dx,dz]) => new T.Vector3(x+lane*dx,y,z+lane*dz))
  const v = p.map((_,i) => {
    const a = (i+n-1)%n, b = (i+1)%n
    const span = route[b][0] - route[a][0] + (b<a ? period : 0)
    return p[b].clone().sub(p[a]).multiplyScalar(1/span)
  })
  return (time: number, out: T.Vector3) => {
    const t = ((time % period) + period) % period
    let i = n-1
    while (route[i][0] > t) i--
    const j = (i+1)%n
    const d = (j ? route[j][0] : period) - route[i][0]
    const f = (t-route[i][0])/d, g = 1-f
    out.copy(p[i]).lerp(p[j],f*f*(3-2*f))
      .addScaledVector(v[i],d*g*g*f).addScaledVector(v[j],-d*g*f*f)
  }
}

// A single indexed skin for the entire shoal. Each ring stores one bend weight
// so the drifting ribbons follow the same travelling wave as the tail stem.
function silkfin() {
  const xyz: number[] = [], rgb: number[] = [], index: number[] = []
  const rings: { start: number, end: number, bend: number, wing: number }[] = []
  const color = new T.Color()
  const point = (x:number,y:number,z:number,tint:number) => {
    xyz.push(x,y,z)
    color.setHex(tint)
    rgb.push(color.r,color.g,color.b)
  }
  function strip(length: number, width: number, draw: (t:number, j:number)=>void,
                 weight: (t:number)=>number, flap=0) {
    for (let i=0; i<=length; i++) {
      const start = xyz.length, t = i/length
      for (let j=0; j<=width; j++) {
        draw(t,j)
        if (i && j) {
          const b = xyz.length/3-1, a = b-width-1
          index.push(a-1,a,b, a-1,b,b-1)
        }
      }
      rings.push({ start, end:xyz.length, bend:weight(t), wing:flap*t })
    }
  }
  const cream=0xfffeec, snow=0xfffeff, amber=0xffbd67, blue=0x6faac0
  const radius = (u:number) => .89*Math.sqrt(u)*Math.pow(1-u,1.55) + .04*u
  const spine = (u:number) => .025-.11*u-.08*Math.sin(Math.PI*u)
  const head = () => 0
  const bodyLength = 2.38
  const bodyT = (t:number) => .5-.5*Math.cos(Math.PI*t)
  const bodyBend = (u:number) => Math.max(0,(u-.45)*.88)
  const tailStart = 1.76, tailLength = 2.38
  const split = (bodyLength-.345-tailStart)/tailLength
  const tailBend = (t:number) => t<split
    ? bodyBend((.345+tailStart+tailLength*t)/bodyLength)
    : T.MathUtils.lerp(bodyBend(1),1,(t-split)/(1-split))
  strip(30,20,(t,j)=>{
    const u = bodyT(t)
    const a = tau*j/20, r = radius(u), y = Math.cos(a)
    const back = .43-.48*Math.sin(u*Math.PI)
    const tint = u < .065 ? cream : y>.93 ? snow : y>back+.21 ? 0x8ed1da :
      y>back ? blue : y<-.84 ? 0xd3e6ee : cream
    point(.345-bodyLength*u,spine(u)+r*y,r*.8*Math.sin(a),tint)
  },t=>bodyBend(bodyT(t)))

  for (const side of [-1,1]) {
    // Curved cheek markings sit on the skin, even when seen nearly head-on.
    const mark = (x:number,y:number,tint:number,lift:number) => {
      const u = (.345-x)/bodyLength
      const z = .8*Math.sqrt(Math.max(0,radius(u)**2-(y-spine(u))**2))
      point(x,y,side*(z+lift),tint)
    }
    const start=xyz.length
    function dot(x:number,y:number,r:number,tint:number,lift:number,aspect=1) {
      const base=xyz.length/3, count=r>.06 ? 16 : 9
      mark(x,y,tint,lift)
      for (let j=0; j<count; j++) {
        const a = tau*j/count
        mark(x+r*Math.cos(a),y+r*aspect*Math.sin(a),tint,lift)
        index.push(base,base+1+j,base+1+(j+1)%count)
      }
    }
    dot(-.087,.023,.104,0xffdf99,.011,1.09)
    dot(-.073,.024,.079,0x26374a,.018,1.10)
    dot(-.042,.051,.029,snow,.024)
    dot(-.235,-.055,.055,amber,.012,.61)
    dot(-.347,-.088,.029,amber,.012)
    dot(-.432,-.124,.02,amber,.012)
    rings.push({start,end:xyz.length,bend:0,wing:0})
    strip(9,1,(t,j)=>{
      mark(.133+.206*t,-.037+.061*t-.026*Math.sin(Math.PI*t)
        +(j-.5)*.012*Math.sin(Math.PI*t),0x784640,.008)
    },head)
    // Scythe-shaped pectoral sails with pearl leading edges and warm tips.
    strip(18,4,(t,j)=>{
      const s=j/4, arc=Math.sin(t*Math.PI)
      const x=-.39-2.11*t-(.54*arc+.09)*(s-.35)
      const y=.01+.39*t+.15*Math.sin(t*t*tau)-.25*s*arc
      const z=.1+1.53*Math.pow(t,.82)+.22*arc-.22*s*arc
      point(x,y,side*z,t>.92 ? 0xffdf99 : [snow,cream,0x94d6e2,0xc3e6ef,snow][j])
    },t=>t*.32,1)
    strip(9,2,(t,j)=>{
      const arc=Math.sin(t*Math.PI)
      point(-.5-.7*t-.12*arc*j,-.09-.48*t-.06*arc,
        side*(.08+.29*t),j===1 ? amber : cream)
    },head,.23)
    // Two independent, tapered tails. A closed section keeps both legible edge-on.
    strip(24,6,(t,j)=>{
      const a=tau*j/6,r=(.04+.021*t)*(1-t**7)*Math.min(1,.5+4*t)
      const f=Math.max(0,(t-.08)/.92), fork=.24*f+.12*Math.sin(Math.PI*f)
      point(-tailStart-tailLength*t,-.092+side*fork+r*Math.cos(a),
        side*(.22*f)+r*Math.sin(a), j===3 ? 0xa2d6e0 : snow)
    },tailBend)
  }
  return { xyz, rgb, index, rings }
}

export function createDrifters(w: World): Update {
  const school = [
    { fly:flight(0), offset:0, size:1, lift:0 },
    { fly:flight(7), offset:3.1, size:.51, lift:-.13 },
    { fly:flight(10), offset:-1.61, size:.56, lift:.34 }
  ]
  const { xyz,rgb,index,rings } = silkfin()
  const geo = new T.BufferGeometry()
  const positions = new Float32Array(xyz.length*school.length)
  const pos = new T.BufferAttribute(positions,3).setUsage(T.DynamicDrawUsage)
  geo.setAttribute('position',pos)
  geo.setAttribute('color',new T.Float32BufferAttribute(school.flatMap(()=>rgb),3))
  geo.setIndex(school.flatMap((_,i)=>index.map(k=>k+i*xyz.length/3)))
  const mesh = new T.Mesh(geo,new T.MeshBasicMaterial({
    vertexColors:true, side:T.DoubleSide, fog:false
  }))
  mesh.name = 'Silkfins'
  const bounds = geo.boundingSphere = new T.Sphere()
  w.root.add(mesh)

  const heads = school.map(()=>({path:new T.Vector3(),origin:new T.Vector3()}))
  const forward = new T.Vector3(), past = new T.Vector3()
  const up = new T.Vector3(), side = new T.Vector3(), turn = new T.Vector3()
  let time=NaN, poseTime=NaN
  function deform() {
    for (let i=0; i<school.length; i++) {
      const { fly,offset,size } = school[i], t = time+offset
      const { path,origin } = heads[i]
      // A centered arc gives both the tangent and a bank into the next turn.
      fly(t-.65,past)
      fly(t+.65,forward)
      turn.addVectors(forward,past).addScaledVector(path,-2)
      forward.sub(past).normalize()
      side.set(-forward.z,0,forward.x).normalize()
      const rate=2.3+i*.14
      const bank=T.MathUtils.clamp(turn.dot(side)*.47,-.5,.5)
      const roll=bank+size*(.57*Math.cos(.58*t)+.16*Math.cos(.93*t+i))
      side.applyAxisAngle(forward,roll)
      up.crossVectors(side,forward)
      // The head holds steady while the fins pulse in alternating glides and beats.
      const pose=poseTime+offset,phase=pose*rate+i
      const beat = .06+.32*(.5+.5*Math.sin(.79*pose+i))
      for (const {start,end,bend,wing} of rings) {
        const lag=phase-10*bend
        const wave = bend>.5 ? .16*(bend-.5)*Math.sin(1.35*phase-19*bend) : 0
        const rise = wing*beat*Math.sin(phase-1.8*wing)+.13*bend*Math.sin(lag)+wave
        const curl = .21*bend*Math.cos(lag*.73)
        for (let k=start; k<end; k+=3) {
          const x=xyz[k]*size, y=(xyz[k+1]+rise)*size, z=(xyz[k+2]+curl)*size
          const a=i*xyz.length+k
          positions[a]   = origin.x+forward.x*x+up.x*y+side.x*z
          positions[a+1] = origin.y+forward.y*x+up.y*y+side.y*z
          positions[a+2] = origin.z+forward.z*x+up.z*y+side.z*z
        }
      }
    }
    pos.needsUpdate = true
  }

  const sample=visibleSurface(mesh,deform)
  const update: Update = (now,_dt,_eye,pose=now) => {
    if (time!==now) {
      time=now
      bounds.makeEmpty()
      for (let i=0; i<school.length; i++) {
        const { fly,offset,lift } = school[i], {path,origin} = heads[i]
        const t=time+offset, rate=2.3+i*.14
        fly(t,path)
        origin.copy(path)
        origin.y += lift+.11*Math.sin((t*rate+i)*.49)
        bounds.expandByPoint(origin)
      }
      bounds.radius += 4.5
    }
    const poseChanged=poseTime!==pose
    poseTime=pose
    sample(now,poseChanged)
  }
  update(0,0,w.camera.position)
  return update
}
