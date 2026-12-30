import * as T from 'three'
import type {Tailor,Fit,Joint,Surface,Influence} from './people.ts'
import {Draw,V,col,tint,type Hue} from './shape.ts'
import {TAU,smooth,clamp} from './math.ts'

const {sin,cos,PI,pow}=Math
const shutter=0x32292b, chromed=0xbab1a9, shadow=0x151119, obsidian=0x231d21
const iron=0x52484b, silver=0xebdcc6, brass=0xb4824b
type Ring=[depth:number,radius:number,hue:Hue,flute?:number]
type Solid=(d:Draw)=>void

// The prop is dimensioned in mm and has one physical scale across the cast.
// Skinning is in metres and each colour is carried by its own surface.
function mount(g:Tailor,prop:Joint,stock:Surface,make:Solid,blend?:Influence){
  g.stock(stock).piece(prop,d=>{
    const offset=d.pos.length
    make(d)
    for(let i=offset;i<d.pos.length;i++)d.pos[i]*=.001
  },blend)
}

function fan(d:Draw,ring:number,n:number,point:T.Vector3,hue:Hue,back=false){
  const c=d.add(point,hue,.5,.5)
  for(let i=0;i<n;i++){
    const a=ring+i,b=ring+(i+1)%n
    if(back)d.indices.push(c,b,a)
    else d.indices.push(c,a,b)
  }
}

/** Round an enclosure along all three edges. Plane normals stay flat on
 * the broad faces. Narrow metal shoulders pick up a rubbed edge. */
function casting(d:Draw,x:number,y:number,z:number,w:number,h:number,depth:number,
  r:number,breakSize:number,paint:Hue,wear=0,taper=0){
  const ex=w*.5,ey=h*.5,ez=depth*.5
  const b=Math.min(breakSize,r*.9,ez*.92),n=1+Math.min(3,Math.ceil(r/1.63)),N=4*(n+1)
  const first=d.count,surface=col(paint),polish=surface.clone().lerp(col(chromed),wear)
  for(let j=0;j<8;j++){
    const side=j<4?-1:1
    const t=(j<4?3-j:j-4)*PI/6
    const radius=r-b*(1-cos(t)),a0=d.count
    const pz=z+side*(ez-b+b*sin(t))
    const pigment=surface.clone()
    if(j!==0&&j!==7)pigment.lerp(polish,j===1||j===6?1:.31)
    for(let i=0;i<N;i++){
      const corner=Math.floor(i/(n+1)),u=i%(n+1)/n
      const angle=(corner+u)*PI*.5
      const sy=corner<2?1:-1,sx=corner===0||corner===3?1:-1
      const cx=sx*(ex-r)+radius*cos(angle),cy=sy*(ey-r)+radius*sin(angle)
      const p=V(x+cx*(1-taper*(cy/ey+1)*.5),y+cy,pz)
      const coax=wear*(.31+.3*sin(1.677*cx+.135*cy)+.28*cos(.223*cx+.56*cy))
      const tooth=j===0||j===7?surface:pigment.clone().lerp(col(silver),clamp(coax)*.16)
      const k=d.add(p,tooth,.5+cx/w,.5+cy/h)
      if(j){
        const l=a0+(i+1)%N
        d.quad(k-N,l-N,l,k)
      }
    }
  }
  const last=d.count-N
  fan(d,first,N,V(x,y,z-ez),surface,true)
  fan(d,last,N,V(x,y,z+ez),surface)
}

/** Turned parts share their axis, including the iris stop, focus rings,
 * retaining lip and the lens seat. Adjacent rings share their normals. */
function turning(d:Draw,x:number,y:number,z:number,profile:Ring[],n=48,up=false,seal=false){
  const axis=(u:number,v:number,h:number)=>up?V(x+u,y+h,z-v):V(x+u,y+v,z+h)
  const first=d.count
  for(let j=0;j<profile.length;j++){
    const [h,r,c,knurl=0]=profile[j]
    const offset=d.count
    for(let i=0;i<n;i++){
      const a=TAU*i/n
      const rad=r+(i%2?knurl:0)
      const rubbed=.15+.28*sin(3*a+.43)+.571*cos(5*a-.81)
      const ink=tint(c,(knurl&&i%2?.56:1)*(1+.165*rubbed))
      const k=d.add(axis(rad*cos(a),rad*sin(a),h),ink,i/n,j/(profile.length-1))
      if(j){
        const next=offset+(i+1)%n
        d.quad(k-n,next-n,next,k)
      }
    }
  }
  if(seal){
    const [h0,,c0]=profile[0],[h1,,c1]=profile[profile.length-1]
    fan(d,first,n,axis(0,0,h0),c0,true)
    fan(d,d.count-n-1,n,axis(0,0,h1),c1)
  }
}

// The slotted heads around the pentaprism and winding mechanism retain
// one slit apiece. No decals or text become unreadable as the actor turns.
function screw(d:Draw,x:number,y:number,z:number,r:number,angle:number){
  turning(d,x,y,z,[[-.7,r,shadow],[.21,r,iron],[.71,.79*r,chromed],[.81,.62*r,iron]],12,false,true)
  const u=.61*r*cos(angle),v=.61*r*sin(angle)
  d.beam([x-u,y-v,z+.845],[x+u,y+v,z+.845],.28,.43,shadow,[0,0,1],.16)
}

function chassis(d:Draw){
  casting(d,0,-.8,-.85,146,83,46.5,7.2,4.5,obsidian)
  casting(d,-.2,-39.27,.31,146.7,7.67,49.3,3.2,1.18,0x39363d,.25)
  casting(d,0,-35.83,.12,144.92,1.52,49.6,.72,.53,0x827472,.52)
  casting(d,0,34,.02,146.9,16,48.1,5.13,2.04,0x322831,.17)
  casting(d,.82,40.1,-.16,142,5.23,47.2,2.32,1.17,shutter,.29)
  casting(d,0,26.9,.12,146.04,1.78,48.7,.84,.59,0x6f6669,.3)
  // Timer side and finder housing.
  casting(d,11.4,44.2,2.6,53,25,47.6,4.2,2.16,iron,.24,.356)
  casting(d,11.4,44.8,2.8,50.2,22.7,48.3,3.67,1.61,0x211c22,.22,.346)
  casting(d,11.4,35.4,25.66,49.1,11,4.75,1.88,.88,shutter,.187,.05)
  casting(d,11.4,39.74,28.06,46.44,1.08,.53,.41,.23,0x897878,.17)
  // Two chased wings, repeated on the film memo card on the back.
  for(const s of [-1,1]){
    const ink=0x746360
    d.beam([11.4+s*.22,47.16,26.98],[11.4+s*4.98,49.26,26.98],.81,.335,ink,[0,0,1])
    d.beam([11.4+s*4.88,49.27,26.98],[11.4+s*9.12,49.86,26.98],.61,.33,ink,[0,0,1])
    d.beam([11.4+s*.97,45.72,26.98],[11.4+s*4.32,47.11,26.98],.56,.33,ink,[0,0,1])
  }
  // A pair of polished slide rails on the hot shoe.
  casting(d,11.4,57,-1.8,21.9,2.71,19.3,1.11,.6,0x625760,.34)
  for(const s of [-1,1])casting(d,11.4+s*9.38,58.7,-2.4,3.26,2.24,18,.94,.69,chromed,.24)
  casting(d,11.4,34,-23.1,33.1,20.8,8.7,4.2,1.79,iron,.13)
  casting(d,11.4,34,-27.55,19.2,13.7,2.4,2.33,.98,0x302e3b)
  // Film door, latch, hinge, a small spring-loaded memo clip.
  casting(d,-2.1,-5.2,-23.1,133,55.8,4.8,3.1,1.6,shutter,.092)
  casting(d,1.7,-3.2,-26.48,36,25,2.72,2.37,.83,iron,.06)
  casting(d,1.7,-3.2,-28.1,32.5,21.9,.7,1.49,.285,0xbba678)
  d.beam([-14,3.87,-28.49],[17,3.87,-28.49],3.46,.41,0x94433a,[0,0,1])
  d.beam([-14,-10.92,-28.5],[17,-10.92,-28.5],.8,.41,0x7c5340,[0,0,1])
  for(const s of [-1,1]){
    const base=V(1.7+s*.25,-5.4,-28.49),knee=V(1.7+s*4.45,-3.53,-28.49)
    d.beam(base,knee,.86,.42,0x553736,[0,0,1])
    d.beam(knee,[1.7+s*8.76,-2.8,-28.49],.65,.42,0x553736,[0,0,1])
  }
  for(const x of [-16.1,19.5])casting(d,x,-3.2,-28.2,3.4,24.5,2.81,1.45,.94,0x443c44,.18)
  for(const y of [-24,-4,16])turning(d,64.8,y,-20.1,[[-9,5.9,obsidian],[-8.2,6.2,iron],
    [8.2,6.2,shutter],[9,5.9,iron]],16,true,true)
  screw(d,-31,34,24.1,3.33,.765)
  screw(d,62,33.8,24,2.24,-.862)
  screw(d,-20,34,24,1.65,-1.054)
  // Threaded shutter button occupies the contact that the index pad seeks.
  turning(d,-52,41,23,[[-1,8.67,obsidian],[1.6,8.8,iron],[2.2,8.2,chromed],
    [2.3,6.27,shadow],[3.66,6.14,shadow],[4.9,6.4,iron],[5.6,6,chromed],
    [6,4.7,0xcdbfb5],[6,1.87,iron],[5.14,1.12,shadow]],32,true,true)
  // Scalloped winding knobs. The pointers and exposed caps are deliberately
  // broader than their metal counterparts to keep a readable edge in motion.
  for(const side of [-1,1]){
    const x=side<0?-31:54,r=side<0?11.7:9.95
    turning(d,x,41.1,-4,[[0,r+.71,obsidian],[1.87,r+1,shutter],[2.65,r+.53,chromed],
      [3.21,r-.7,shadow],[4.37,r,iron,.52],[8.07,r,side<0?iron:0x989094,.52],
      [8.75,r,chromed],[9.1,r-1.16,iron],[9.26,r-2.1,obsidian]],48,true,true)
    turning(d,x,50.28,-4,[[0,3.73,iron],[.49,3.45,chromed],[.86,2.6,0x675c5b]],16,true,true)
    for(let j=0;j<12;j++){
      const a=j*PI/6,q=V(cos(a),0,sin(a))
      const c=V(x,50.39,-4)
      d.beam(c.clone().addScaledVector(q,r-2.5),c.addScaledVector(q,r-(j%3===0?5.15:3.63)),
        j%3===0?.74:.42,.47,j===2?0xec5b2e:0xd9c5a3,[0,1,0],.14)
    }
  }
}

function wrap(d:Draw){
  // Embossed grip and thumb seat meet at the shutter ledge.
  casting(d,-57,-1.1,23.47,33.94,79.8,41.36,7.64,6.5,obsidian,.04)
  casting(d,-58,-2.6,39.3,30.56,66.64,11.5,6.42,4.7,0x342d36)
  casting(d,47.4,-4.12,22.24,50,59.5,5.48,4.8,2.2,0x2e2931)
  casting(d,-30,-4.89,22.81,26.3,59.81,3.57,3.4,1.68,0x29242d)
  casting(d,-45,-5.2,-24,44.8,49,7.84,6.47,3.54,0x241f26)
  casting(d,41.3,-4.4,-24.96,40.13,48.8,5.85,4.5,2.13,0x241f26)
}

function lensMount(d:Draw){
  // The rear of each collar tucks into the adjacent recess. A tapered
  // sleeve continues under the knurl so light never leaks through the lens.
  turning(d,12,-5,0,[[20,37.5,shadow],[25.8,39.1,iron],[28,39.1,chromed],[28.98,38.39,0xa89b90],
    [29.37,35.71,obsidian],[33,35.79,shadow],[33.45,38.73,iron],[34.81,39.53,chromed],
    [36,39.16,iron],[36.8,36.3,shadow],[73.5,36.3,shadow],[75,38.9,iron],
    [76.26,39.12,0x645964],[77.7,38.9,chromed],[78.42,39.01,iron],[78.97,38.5,shadow],
    [81.15,38.5,shutter],[81.55,39.1,iron],[82.3,40.1,0xa69a90],
    [84.63,40.4,shutter],[92.1,40.4,0x302936],[93.3,39.86,iron],
    [93.9,39.01,0x685762],[94,37.7,shutter],[93.8,36.7,obsidian],
    [93.1,36.16,shadow],[91.75,36.08,obsidian],[91.32,35.14,iron],
    [91.1,34.33,0x1c1922],[89.97,34.22,shadow],[89.61,32.93,0x4b414b],
    [89.33,32.37,0x241e2b],[87.17,32.16,shadow],[84.41,31.23,obsidian],
    [84.24,30.61,0x6e626c],[83.16,29.28,shadow],[81.17,29.18,shadow],
    [80.66,28.25,0x342d35],[80.02,27.4,shadow]],72,false,true)
  // Hand-filled exposure index, barrel stop and paired scale marks.
  for(let i=-9;i<=9;i+=3){
    const a=i*.205,q=V(cos(a),sin(a),0)
    const c=V(12,-5,91.37)
    c.addScaledVector(q,35.27)
    d.beam(c.clone().addScaledVector(q,-.48),c.addScaledVector(q,.48),
      .87,.31,i===9?0xe59950:0xa29085,[0,0,1])
  }
  turning(d,-21.8,14.25,28.9,[[0,2.2,iron],[.65,2.08,0xf65b29],[1.01,1.66,0xec6436]],12,false,true)
}

function focus(d:Draw){
  turning(d,12,-5,0,[[36.36,36.1,obsidian],[37.94,38.85,iron],[39.1,39.1,0x272024,.95],
    [44,39.18,0x3c3235,.95],[45,39.09,obsidian],[45.6,37,shadow],[47.1,37,shadow],
    [47.72,39.8,iron],[48.8,40.31,shutter],[50.3,40.46,obsidian,1.03],
    [69.28,40.46,0x34292d,1.03],[70.64,40.31,iron],[72.4,39.87,shutter],[74.1,38.5,shadow],
    [74.38,36.18,shadow]],112,false,true)
}

// Concentric film colours belong under a second, view-dependent reflection
// from the glass shader. Every point is on one continuous curved cap.
function objective(d:Draw){
  const N=70,first=d.count
  const profile:[number,number][]=[
    [1,0x171015],[.986,0x342827],[.947,0x25191f],[.919,0x33232b],
    [.874,0x483135],[.804,0x372323],[.777,0x251b23],[.685,0x372825],
    [.647,0x382929],[.604,0x3d2c2b],[.586,0x2d2020],[.532,0x302325],
    [.48,0x362621],[.419,0x372820],[.343,0x372720],[.295,0x33231e],
    [.256,0x462d23],[.237,0x241819],[.19,0x1a1015],[.121,0x211314],
    [.094,0x2a1917],[.07,0x211416],[.044,0x201316],[.018,0x191014]
  ]
  for(let j=0;j<profile.length;j++){
    const [r,tone]=profile[j]
    const a0=d.count
    for(let i=0;i<N;i++){
      const a=TAU*i/N,blade=(i%10)/10
      // A seven-blade iris under a smooth convex objective. Its straight
      // edges are in the paint. Recompute height using the actual radius
      // so the softbox can sweep over the glass without a facet.
      const stop=smooth(.16,.235,r)*(1-smooth(.26,.53,r))
      const iris=r*(1+stop*(cos(PI/7)/cos((blade-.5)*TAU/7)-1))
      const ox=iris*cos(a),oy=iris*sin(a),h=80.21+7.21*(1-iris*iris)
      const violet=pow(Math.max(0,1-(17*(ox+.307)**2+52*(oy-.543)**2)),1.341)
      const flare=pow(Math.max(0,.99-(16*(ox-.319)**2+14*(oy+.693)**2)),1.484)
      const quartz=smooth(.34,.93,r)*(1-smooth(.878,1,r))*pow(Math.max(0,cos(a+1.16)),6)
      const caustic=pow(Math.max(0,1-(348*(ox-.03)**2+352*(oy-.071)**2)),1.53)
      const aperture=stop*smooth(.228,.262,r)
      const rgb=col(tone).multiplyScalar(1+aperture*(blade-.5)*.64)
        .lerp(col(0xac7cb2),violet*.68)
        .lerp(col(0xbb747d),flare*.45).lerp(col(0xbe8ba4),quartz*.31)
        .lerp(col(0xe09448),caustic*.31)
      const k=d.add(V(12+ox*28.61,-5+oy*28.61,h),rgb,.5+.5*ox,.5+.5*oy)
      if(j){
        const b=a0+(i+1)%N
        d.quad(k-N,b-N,b,k)
      }
    }
  }
  fan(d,d.count-N,N,V(12,-5,87.42),0x180f1e)
  fan(d,first,N,V(12,-5,80.21),0x17121e,true)
}

// The seated passenger wears the camera from his neck. Use the same
// instrument as the hand-held study without its lower wrist tether.
export function cameraHousing(g:Tailor,spine:Joint,p:T.Vector3,tilt:T.Quaternion){
  const part=(stock:Surface,make:Solid)=>g.stock(stock).piece(spine,d=>{
    const start=d.pos.length
    make(d)
    const v=V()
    for(let i=start;i<d.pos.length;i+=3)
      v.fromArray(d.pos,i).multiplyScalar(.0011).applyQuaternion(tilt).add(p).toArray(d.pos,i)
  })
  part('metal',chassis)
  part('leather',wrap)
  part('metal',lensMount)
  part('rubber',focus)
  part('glass',objective)
}

// Two captive rings on the base plate leave both knuckles and the
// underside of the lens clear. Leather folds over the lower bar.
function lugs(d:Draw){
  for(const s of [-1,1]){
    const x=s*61
    casting(d,x,-43.9,-16,15.1,7,11,2.9,1.43,iron,.15)
    d.ring([x,-49.6,-16],[0,0,1],6.83,1.45,0xa07746,18,7)
    for(const dx of [-7,7])casting(d,x+dx,-68,-16,1.38,8.6,12.4,.62,.45,brass,.23)
    for(const z of [-21.7,-10.3]){
      casting(d,x,-64.2,z,14.88,1.86,1.61,.66,.43,0xb17b45,.17)
      casting(d,x,-71.7,z,14.88,1.86,1.61,.66,.43,0x644332,.17)
      turning(d,x,-58.6,z,[[-1.25,.94,brass],[-.73,1.67,0xc29152],
        [0,1.86,0x85502d],[.74,1.67,0xc29152],[1.25,.95,0xe4b568]],12,false,true)
    }
  }
}
function bindings(d:Draw){
  for(const s of [-1,1]){
    const x=s*61
    casting(d,x,-67.39,-16,12.9,25.97,11,4.9,2.34,0x38232a)
    casting(d,x,-81.46,-16,14.01,9.91,13.76,4.06,1.97,0x38232a)
    turning(d,x,0,-16,[[-87.3,5.21,0x31212a],[-87,6.85,0x392731],[-86.27,7.02,0x4c3332],
      [-79.04,7.02,0x422732],[-77.1,6.28,0x392634],[-76.08,5.2,0x2c1922]],20,true,true)
    for(const y of [-86.5,-84.5,-82.5,-80.5])
      turning(d,x,y,-16,[[-.63,6.72,0x271b21],[0,7.37,0x80523c],[.63,6.72,0x291e26]],20,true,true)
  }
}

function braid(d:Draw){
  const path=new T.CatmullRomCurve3([
    V(-61,-85,-16),V(-62,-132,-14),V(-67,-212,-9),V(-73,-273,-6),
    V(-69,-310,-5),V(-47,-341,-5),V(-9,-354,-6),V(23,-347,-7),
    V(53,-321,-10),V(68,-277,-14),V(66,-211,-17),V(62,-137,-18),V(61,-85,-16)
  ])
  const first=d.count,n=18,turns=41,m=6*turns,points=path.getSpacedPoints(m)
  const radial=V(0,0,1),side=V(),step=new T.Quaternion()
  let prev=V(0,-1,0)
  const leather=col(0x64232a),sienna=col(0xec5c21),wheat=col(0xffce73),blue=col(0x322331)
  for(let j=0;j<=m;j++){
    const tangent=V().subVectors(points[Math.min(m,j+1)],points[Math.max(0,j-1)]).normalize()
    radial.applyQuaternion(step.setFromUnitVectors(prev,tangent))
    side.crossVectors(tangent,radial).normalize()
    prev=tangent
    const start=d.count
    const v=j/m,t=v*TAU*turns
    for(let i=0;i<n;i++){
      const u=i/n,a=u*TAU
      const twist=cos(a*3+t),cross=cos(a*3-t)
      // Six carriers. Each clockwise cord rides over the other lay at
      // alternate crossings, where the sign of cos(t) switches.
      const rise=.458*cos(t)
      const top=Math.max(twist+rise,cross-rise)
      const handed=smooth(-.19,.19,twist-cross+2*rise)
      const spine=5.53+.322*top
      const over=smooth(.22,1.09,top)
      const ink=sienna.clone().lerp(wheat,.35+.29*cos(a-t/3+.45))
      const rust=sienna.clone().lerp(blue,.83*smooth(.29,.79,cos(a+t/3+.48)))
      const cord=leather.clone().lerp(ink.lerp(rust,handed),over)
      const pos=points[j].clone().addScaledVector(radial,spine*cos(a)).addScaledVector(side,spine*sin(a))
      const k=d.add(pos,cord,u,v)
      if(j){
        const b=start+(i+1)%n
        d.quad(k-n,b-n,b,k)
      }
    }
  }
  fan(d,first,n,points[0],leather,true)
  fan(d,d.count-n-1,n,points[m],leather)
}

// A restrained pendulum, mounted below the crimped leather. Pitch follows
// gravity in camera space. Lateral acceleration reaches the bight later.
// State is analytic so a held frame or a comparison view cannot drift.
function loop(g:Tailor,prop:Joint,k:number){
  const pivot=V(0,-.085,-.016),below=V(0,-.119,0)
  const cradle=g.joint('Cord pivots',prop.rest.clone().add(pivot))
  const loop=g.joint('Cord bight',cradle.rest.clone().add(below))
  const follow:Influence=(_x,y)=>[cradle,loop,smooth(.097,.272,-y)]
  mount(g,prop,'webbing',braid,follow)
  const axis=V(1,0,0),force=V(),q=new T.Quaternion()
  const thighs=g.joints.filter(j=>j.name==='Hip -1'||j.name==='Hip 1')
  const normal=V(),span=V(),inv=new T.Quaternion()
  return (t:number,walk:number,work:number,wave:number)=>{
    force.set(0,-1,0).applyQuaternion(q.copy(prop.quaternion).invert())
    const pitch=clamp(-Math.atan2(force.z,-force.y),-.33,.052)
    const sway=.024*sin(t*3.77-.9)+.051*walk*sin(8.2*t-.81)+.018*work-.016*wave
    cradle.position.copy(pivot).applyQuaternion(prop.quaternion).add(prop.position)
    cradle.quaternion.copy(prop.quaternion).multiply(q.setFromAxisAngle(axis,pitch+sway))
    const lateral=.057*sin(t*2.161-.1)+.147*walk*sin(t*4.1-.72)+.118*wave
    // Translate the U as a unit. A twist here would pull one cord tight
    // while shortening the other. The integrated squared slope of a
    // smoothstep is 6/5. Its second-order arc correction is 3/5 * dx²/L.
    const travel=.126*(lateral-.42*force.x)
    // The lower bend fits a 74 mm circle. Project it onto the two
    // trouser fronts. On a high step the cord must swing forward before
    // a thigh meets the braid, especially on the shortest form.
    let turn=0
    inv.copy(cradle.quaternion).invert()
    for(const hip of thighs){
      normal.set(0,0,1).applyQuaternion(hip.quaternion)
      const h=span.subVectors(cradle.position,hip.position).dot(normal)
      normal.applyQuaternion(inv)
      const bend=h+(travel-.004)*normal.x-.198*normal.y+.006*normal.z
      const gap=bend-.074*Math.hypot(normal.x,normal.y)-.124*k
      const push=gap<-.012?-gap:gap<.012?(.012-gap)**2/.048:0
      turn=Math.max(turn,push/Math.max(.134,.242*normal.z))
    }
    // The near strand must stay behind the supporting wrist. Transfer
    // any remaining swing to the bottom half once the top reaches 0.6 rad.
    const limit=.6+pitch+sway
    if(turn>0)cradle.quaternion.multiply(q.setFromAxisAngle(axis,-Math.min(turn,limit)))
    const fold=clamp((turn-limit)*1.35,0,.46)
    const lag=.018*sin(t*3.77-1.7)+.025*walk*cos(8.2*t)
    loop.position.set(travel,below.y+.6*travel*travel/(.272-.097),0)
      .applyQuaternion(cradle.quaternion).add(cradle.position)
    loop.quaternion.copy(cradle.quaternion).multiply(q.setFromAxisAngle(axis,lag-fold))
  }
}

/** A mechanical SLR. Lens axis (+12, −5) and shutter (−52,+47,+23)
 * are also hand contact landmarks. Keep their dimensions fixed when
 * changing the carrier's height or the shoulder-to-hip proportion. */
export function fieldCamera(g:Tailor,f:Fit,chest:Joint){
  const k=f.scale,leg=f.leg
  const prop=g.joint('Expedition camera',chest.rest.clone().add(V(0,.140*k,.276*k)))
  const at=V(),orient=new T.Quaternion(),tilt=new T.Euler()
  const knees=g.joints.filter(j=>j.name==='Knee -1'||j.name==='Knee 1')
  const up=V(),delta=V()
  function tick(t:number,walk:number,wave:number,work:number,breath:number){
    const settle=1-work,rest=settle*(1-walk)*(1-wave)
    at.set(.0016*breath+.018*wave,
      .140+.055*work-.017*walk-.022*wave+.0035*breath+.005*walk*Math.sin(8.2*t),
      .276+.022*work+.004*walk*Math.cos(4.1*t))
    // Refitting a wider pelvis moves the cargo pockets and jacket hem.
    // Keep room for the cord while retaining the actual component sizes.
    at.multiplyScalar(k)
    if(f.leg>leg)at.z+=f.leg-leg
    at.applyQuaternion(chest.quaternion).add(chest.position)
    // Lift both hands together as the near knee climbs above a ledge.
    // Measure in chest space so a body turn cannot switch the leading leg.
    up.set(0,1,0).applyQuaternion(chest.quaternion)
    let lift=0
    for(const knee of knees){
      const under=delta.subVectors(knee.position,at).dot(up)/k
      lift=Math.max(lift,smooth(-.46,-.27,under))
    }
    at.addScaledVector(up,.103*k*lift)
    if(lift>0)at.addScaledVector(delta.set(0,0,1).applyQuaternion(chest.quaternion),.081*k*lift)
    orient.setFromEuler(tilt.set(
      .085+.108*rest-.113*work+.012*breath,
      .039+.095*rest+.036*Math.sin(t*.91)*settle-.023*wave,
      -.045+.016*Math.cos(t*1.31)*settle+.041*work+.062*wave,'YXZ'
    )).premultiply(chest.quaternion)
    prop.put(at,orient)
    sway(t,walk,work,wave)
  }
  mount(g,prop,'metal',chassis)
  mount(g,prop,'leather',wrap)
  mount(g,prop,'metal',lensMount)
  mount(g,prop,'rubber',focus)
  mount(g,prop,'glass',objective)
  mount(g,prop,'metal',lugs)
  mount(g,prop,'leather',bindings)
  const sway=loop(g,prop,k)
  g.stock('cloth')
  return {prop,tick}
}
