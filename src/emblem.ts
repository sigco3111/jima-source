import * as T from 'three'
import {Draw,at,V,col,tint,lance} from './shape.ts'
import {TAU,clamp,smooth} from './math.ts'

type Glyph=T.Shape
const {sin,cos,PI,abs}=Math
const pen=(x:number,y:number)=>{
  const glyph=new T.Shape()
  glyph.moveTo(x,y)
  return glyph
}
/** Cut the letters like pieces of carved shell. The face is ivory, the
 * bevel catches a travelling line of gold and the reverse is dark lacquer. */
function alphabet(){
  const j=pen(-199,59)
  j.bezierCurveTo(-172,51,-133,50,-103,61)
  j.quadraticCurveTo(-107,51,-120,48)
  j.lineTo(-123,-23)
  j.bezierCurveTo(-124,-77,-175,-94,-204,-69)
  j.bezierCurveTo(-224,-50,-210,-18,-189,-26)
  j.bezierCurveTo(-178,-30,-177,-45,-190,-48)
  j.bezierCurveTo(-197,-42,-204,-51,-196,-61)
  j.bezierCurveTo(-181,-80,-151,-68,-151,-33)
  j.lineTo(-151,45)
  j.quadraticCurveTo(-197,30,-199,59)
  j.closePath()

  const i=pen(-102,38)
  i.quadraticCurveTo(-73,31,-43,40)
  i.lineTo(-48,33)
  i.quadraticCurveTo(-60,29,-60,20)
  i.lineTo(-60,-35)
  i.quadraticCurveTo(-59,-47,-42,-50)
  i.lineTo(-41,-54)
  i.quadraticCurveTo(-74,-48,-105,-55)
  i.lineTo(-103,-50)
  i.quadraticCurveTo(-87,-46,-87,-35)
  i.lineTo(-87,20)
  i.quadraticCurveTo(-87,28,-99,33)
  i.closePath()

  const m=pen(-37,-52)
  m.bezierCurveTo(-26,-49,-23,-46,-22,-37)
  m.lineTo(-16,33)
  m.quadraticCurveTo(-14,49,-34,54)
  m.lineTo(-37,60)
  m.quadraticCurveTo(-20,54,1,58)
  m.lineTo(39,-18)
  m.lineTo(74,59)
  m.quadraticCurveTo(96,55,112,62)
  m.lineTo(110,56)
  m.quadraticCurveTo(94,50,94,38)
  m.lineTo(100,-33)
  m.quadraticCurveTo(101,-48,113,-51)
  m.lineTo(114,-55)
  m.quadraticCurveTo(82,-50,59,-56)
  m.lineTo(60,-51)
  m.quadraticCurveTo(76,-48,74,-32)
  m.lineTo(69,24)
  m.lineTo(32,-59)
  m.lineTo(28,-59)
  m.lineTo(-4,13)
  m.lineTo(-8,-37)
  m.quadraticCurveTo(-8,-47,6,-51)
  m.lineTo(8,-55)
  m.quadraticCurveTo(-14,-52,-38,-56)
  m.closePath()
const a=pen(118,-55)
  a.quadraticCurveTo(132,-49,138,-35)
  a.lineTo(174,46)
  a.quadraticCurveTo(180,58,171,66)
  a.quadraticCurveTo(184,67,199,52)
  a.lineTo(235,-35)
  a.quadraticCurveTo(240,-48,252,-52)
  a.lineTo(254,-57)
  a.quadraticCurveTo(222,-50,195,-56)
  a.lineTo(196,-51)
  a.quadraticCurveTo(212,-46,205,-32)
  a.lineTo(198,-17)
  a.quadraticCurveTo(181,-12,160,-17)
  a.lineTo(153,-34)
  a.quadraticCurveTo(148,-46,162,-51)
  a.lineTo(163,-56)
  a.quadraticCurveTo(142,-52,118,-55)
  a.closePath()
  const gap=new T.Path()
  gap.moveTo(164,-5)
  gap.lineTo(179,31)
  gap.lineTo(194,-5)
  gap.quadraticCurveTo(180,-2,164,-5)
  gap.closePath()
  a.holes.push(gap)

  return [j,i,m,a]
}
function glint(x:number,y:number,w:number,h:number){
  const g=pen(x,y+h)
  for(let i=0;i<4;i++) {
    const a=(i+.5)*PI*.5,b=(i+1)*PI*.5
    g.quadraticCurveTo(x+.267*w*sin(a),y+.267*h*cos(a),x+w*sin(b),y+h*cos(b))
  }
  g.closePath()
  return g
}

const vertex=`
varying vec3 point;
varying vec3 tilted;
void main(){
  point=position;
  tilted=normalMatrix*normal;
  gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
}`
const fragment=`
varying vec3 point;
varying vec3 tilted;
uniform float clock;
void main(){
  vec3 n=normalize(tilted);
  vec2 q=point.xy;
  float wave=sin(q.x*.044)+sin(q.y*.067+q.x*.027);
  float t=q.y+6.*wave;
  float glint=1.-smoothstep(0.,27.,abs(q.x-.38*q.y-991.*fract(clock*.101)+400.));
  vec3 pearl=mix(vec3(.53,.85,.77),vec3(1.,.95,.711),smoothstep(-71.,-12.,t));
  pearl=mix(pearl,vec3(1.,1.,.94),smoothstep(-14.,43.,t));
  float wash=.98+.026*sin(q.y*.43+wave)*sin(q.x*.14+wave)+.014*sin(q.y*2.6+q.x*.19);
  float edge=1.-smoothstep(.882,.999,n.z);
  float a=dot(n,vec3(-.51,.825,.265));
  vec3 gilt=mix(vec3(.43,.17,.032),vec3(1.,.72,.244),smoothstep(-.92,.53,a));
  gilt+=vec3(.14,.26,.23)*smoothstep(.64,.88,a);
  vec3 finalColor=mix(pearl*wash,gilt,edge);
  finalColor+=glint*(.32+edge*.51);
  gl_FragColor=vec4(finalColor,1.);
  #include <colorspace_fragment>
}`
export function emblem(parent:T.Object3D){
  const root=at(parent), mount=at(root,[-17,-2,0])
  root.name='JIMA · pearl and tide'
  const letters=alphabet()
  const cut=(outlines:Glyph[],depth:number,bevelSize:number,coat:T.Material,z:number,y=0)=>{
    const g=new T.ExtrudeGeometry(outlines,{depth,bevelSize,bevelSegments:4,bevelThickness:bevelSize,curveSegments:16})
    const m=new T.Mesh(g,coat)
    m.position.set(0,y,z)
    mount.add(m)
    return m
  }
  const face=new T.ShaderMaterial({uniforms:{clock:{value:0}},vertexShader:vertex,fragmentShader:fragment})
  const dusk=new T.MeshBasicMaterial({color:0x153939})
  const gold=new T.MeshBasicMaterial({color:0xe29c46})
  cut(letters,6,5.7,dusk,-13,-3.8)
  cut(letters,5,4.4,gold,-8,-1.8)
  cut(letters,6,3.4,dusk,-4,-.7)
  cut(letters,6,1.86,face,0)
  const star=glint(-73.5,68,23,31)
  cut([star],4,3.6,dusk,-8)
  cut([star],3,1.82,gold,-3,-.42)
  cut([star],3,.73,face,1)
  const jewel=new Draw(),back=new Draw()
  const glitters:T.Mesh[]=[]
  // A crescent wave connects two tide leaves to the central suspended pearl.
  for(const side of [-1,1]){
    const line=(x:number,y:number)=>V(37+side*x,y,-2)
    const rod=[line(8,-80),line(58,-81),line(116,-91),line(159,-88),line(175,-79)]
    back.stroke(rod,[.36,6.5,5.5,3.9,.7],0x174641)
    jewel.stroke(rod.map(p=>p.clone().add(V(0,.84,4.53))),[.3,4.2,3.6,2.38,.3],0xf7cd72)
    const arc=[line(6,-93),line(50,-98),line(91,-98),line(138,-89)]
    back.stroke(arc,[.42,2.96,2.47,.18],0x205048)
    jewel.stroke(arc.map(p=>p.clone().add(V(0,.35,2.1))),[.2,1.78,1.07,.3],0xfff5ba)
    for(let k=0;k<3;k++){
      const a=line(27+13*k,-81-k),b=line(56+16*k,-77+5*k)
      b.z=4
      lance(jewel,a,b,4.7,[1,4,0],[0,0,1],0x16585d,0xf5d576)
    }
    jewel.egg([37+side*15,-86,5],[3,3,3],0xfff8c6,10,6)
  }
  back.ring([37,-87,0],[0,0,1],11.2,3.43,0x143837)
  jewel.ring([37,-87,2],[0,0,1],11.2,1.73,0xffc460)
  jewel.egg([37,-87,2],[9.62,9.62,7],(u,v)=>col(0x096979).lerp(col(0x9ffff1),smooth(.22,.87,v)),28,14)
  jewel.egg([34.5,-83.3,8.25],[2.32,2,1.25],0xffffff,12,8)
  jewel.egg([37,-106,2],[2.6,4.5,2.6],0xffdc85,12,8)
  back.build(mount,'ink',false,false)
  jewel.build(mount,'ink',false,false)
  const stars=[[-204,56,1.19],[-94,80,.67],[38,33,.67],[197,43,1.1],[230,-49,.83],[-79,-49,.81],[37,-87,.59]]
  for(const [x,y,scale] of stars){
    const dot=new T.Mesh(new T.ShapeGeometry(glint(0,0,11,19)),new T.MeshBasicMaterial({color:0xfffef0}))
    dot.position.set(x,y,11)
    dot.userData.size=scale
    mount.add(dot)
    glitters.push(dot)
  }
  return {root, float(t:number){
    face.uniforms.clock.value=t
    for(const [i,m] of glitters.entries()){
      const a=t*1.71+i*2.718
      m.scale.setScalar(.015+Math.pow(Math.max(0,cos(a)),5)*m.userData.size)
      m.rotation.z=.19*sin(a*1.27)
    }
  }}
}
