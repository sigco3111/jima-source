import * as T from 'three'
import {Draw,V,at,col,tint,type Hue} from './shape.ts'
import {TAU} from './math.ts'

const {sin,cos,min}=Math
const rice=0xffedbc,amber=0xf2a94b,moss=0x245a52,glaze=0x369885,sea=0x177679
export const teaTable={x:-.12,z:.482,r:.257}
export const cupSeat={x:-.177,z:.352}

type Course=[number,number,Hue]
const rolledLip:Course[]=[
  [29,32,moss],[33,32.2,sea],[37,33.5,glaze],[38.6,34,amber],
  [40,33.93,0xffd585],[41,33.5,rice],[41.6,32.3,0xfff6e4]
]
/** Outer surface of the rolled rim, in potter's coordinates (mm).
 * Round off the final tangent so a passing upper lip can clear the top. */
export function rimRadius(y:number){
  if(y<=rolledLip[0][0])return rolledLip[0][1]
  const last=rolledLip.length-1
  let j=1
  while(j<last&&y>rolledLip[j][0])j++
  const [a,r]=rolledLip[j-1],[b,s]=rolledLip[j]
  const over=Math.max(0,y-b)
  return Math.max(0,r+(s-r)*(y-a)/(b-a)-7*over*over)
}
// A closed seam is important at the contact ring. Do not add raised decals
// around the finger pads. The decoration is part of the glaze itself.
function throwClay(d:Draw,x:number,y:number,z:number,rows:Course[],size=1,n=64,flute=0){
  const start=d.count
  for(const [i,[h,r,c]] of rows.entries()){
    const color=col(c)
    for(let j=0;j<n;j++){
      const a=TAU*j/n,rr=r*size*(1+flute*cos(12*a))
      const brush=.966+.021*sin(17*a+.12*h)+.019*cos(8*a-7*h)+.023*sin(3*a)
      const k=d.add(V(x+rr*sin(a),y+h*size,z+rr*cos(a)),tint(color,brush))
      if(i){
        const b=start+i*n+(j+1)%n
        d.quad(k-n,b-n,b,k)
      }
    }
  }
}
function cupShape(parent:T.Group,k:number){
  const cup=at(parent)
  cup.name='Mio · folded reed'
  cup.scale.setScalar(.001*k)
  const d=new Draw()
  throwClay(d,0,0,0,[
    [-46,0,moss],[-46,17,moss],[-48,19,moss],[-48,20,rice],[-47,21,rice],[-44,21,moss],
    [-43,23,sea],[-40,26,glaze],[-37,29,glaze],[-33,31,moss],[-31,31.5,amber],
    [-29,32,amber],[-28,32,sea],[-24,32,sea],[-19,32,glaze],[-11,32,glaze],[3,32,sea],
    [9,32,moss],[10,32,amber],[11.4,32,amber],[12,32,rice],[15,32,rice],
    [23,32,0xfff3db],[27,32,0xfff3db],[28,32,moss],...rolledLip,
    [41,31,rice],[39,30.6,0xf7d498],
    [36,30,0xeaddb4],[32,29.3,0xd8c190],[25,29,0xf7dfa9],[-22,29,0xba8560],
    [-30,27,0xbe8f6a],[-35,21,0xa57847],[-37,13,0xaa785d],[-37,0,0xab6749]
  ],1,72)
  // Fine bands of paired seed motifs. They sit 35 microns off the outer
  // wall. Picking a cup up does not change the painted design's coordinates.
  for(let i=0;i<9;i++){
    const az=i*TAU/9
    for(const side of [-1,1]){
      d.sheet(3,8,(u,v)=>{
        const a=az+side*(.028+.207*v)+(u-.5)*.119*sin(v*Math.PI)
        return [32.035*sin(a),15.5+8.7*v,32.035*cos(a)]
      },i%3===0?0x994622:0x1e715c)
    }
    d.sheet(2,6,(u,v)=>{
      const a=az+(u-.5)*.091*sin(v*Math.PI)
      return [32.036*sin(a),19+6.7*v,32.036*cos(a)]
    },0xe49b41)
    // Each fold emerges from a pale stem below the band and turns into
    // a pair of short veinlets on the exposed side of the drinking leaf.
    for(const side of [-1,1])d.sheet(2,12,(u,v)=>{
      const a=az+side*(.023+.211*v*v)+(u-.5)*.031*sin(v*Math.PI)
      return [32.035*sin(a),-26+27*v,32.035*cos(a)]
    },0x7ac5a5)
  }
  d.build(cup).name='Reed enamel'
  return cup
}

function tableShape(parent:T.Group,height:number){
  const d=new Draw(),{x,z}=teaTable
  // Four woody roots divide and rejoin beneath a woven resin tray.
  const umber=0x743e2e,root=0x944930,leaf=0x357561,edge=0xd68241
  for(let i=0;i<4;i++){
    const a=i*Math.PI*.5+.54
    const p=(r:number,y:number,twist=0)=>V(x+r*sin(a+twist),y,z+r*cos(a+twist))
    d.stroke([p(.201,.018),p(.147,.077),p(.081,.19),p(.05,.37*height,.35),
      p(.049,.69*height,.95),p(.102,height-.132,1.3),p(.191,height-.044,1.64)],
    [.025,.045,.038,.034,.039,.024,.033],(u,v)=>tint(root,.84+.21*cos(u*TAU+.6)+.068*sin(u*TAU*5)),12,22)
    d.egg(p(.205,.023),[.055,.025,.051],root,16,8)
    d.stroke([p(.15,.062),p(.107,.138),p(.068,.266,.1),p(.071,.524*height,.58),p(.094,height-.128,1.41)],
      [.011,.014,.011,.006],edge,7,11)
  }
  throwClay(d,x,0,z,[[height*.282,.036,umber],[height*.292,.084,umber],[height*.303,.093,leaf],
    [height*.313,.094,amber],[height*.322,.092,amber],[height*.331,.088,moss],[height*.34,.044,moss]])
  throwClay(d,x,0,z,[[height-.117,.006,umber],[height-.095,.121,root],[height-.076,.208,umber],
    [height-.059,.227,moss],[height-.055,.242,leaf],[height-.048,.246,0x54977c],
    [height-.043,.25,amber],[height-.04,.249,amber],[height-.036,.248,moss],
    [height-.033,.255,root],[height-.024,.257,edge],[height-.016,.256,edge],
    [height-.008,.251,0xe29656],[height-.002,.244,root],[height,.237,root],
    [height,.223,amber],[height,.219,amber],[height,.216,root],[height,.193,0xb26538],
    [height,.068,0xb56640],[height,0,0xb9784a]],1,96)
  for(let i=0;i<24;i++){
    const a=i*TAU/24,ax=(r:number,h:number,b:number)=>V(x+r*sin(a+b),height+h,z+r*cos(a+b))
    d.stroke([ax(.247,-.046,-.13),ax(.245,-.054,0),ax(.247,-.046,.13)],.0029,0xf5b258,6,4)
    d.egg(ax(.247,-.051,0),[.005,.004,.005],0xffdf81,7,5)
  }
  // The saucer and the standing cup share a flat rest at height + 8 mm.
  throwClay(d,cupSeat.x,height,cupSeat.z,[[0,0,moss],[0,.046,sea],[.003,.056,sea],[.007,.062,glaze],
    [.008,.063,rice],[.009,.062,amber],[.008,.055,rice],[.008,.044,0xe6cb97],[.008,.041,moss],
    [.008,0,moss]])
  // A flower-bud kettle, its leafy handle rising from the two lugs.
  const a=x+.086,b=z+.077
  throwClay(d,a,height,b,[[0,0,moss],[0,.046,moss],[.006,.05,amber],[.011,.054,moss],
    [.026,.071,sea],[.045,.078,glaze],[.065,.079,glaze],[.084,.074,moss],[.086,.073,amber],
    [.09,.072,rice],[.102,.061,rice],[.108,.052,amber],[.111,.049,moss],[.112,0,moss]],1,60,.026)
  throwClay(d,a,height,b,[[.111,0,moss],[.111,.051,moss],[.114,.055,amber],[.118,.054,glaze],
    [.121,.05,glaze],[.131,.034,sea],[.132,.018,amber],[.137,.011,amber],[.144,.012,root],
    [.147,.018,root],[.156,.015,edge],[.16,0,root]],1,48,.04)
  d.stroke([[a-.067,height+.083,b],[a-.081,height+.18,b+.004],[a-.048,height+.214,b+.01],
    [a+.025,height+.218,b+.012],[a+.078,height+.188,b+.008],[a+.064,height+.083,b]],
    [.011,.008,.012,.012,.008,.011],root,12,32)
  for(const s of [-1,1])d.egg([a+s*.067,height+.083,b],[.015,.012,.017],0xe4a440)
  d.stroke([[a,height+.038,b+.055],[a,height+.055,b+.089],[a,height+.093,b+.118],[a,height+.102,b+.14]],
    [.026,.018,.011,.014],(u,v)=>v>.91?amber:sea,16,14)
  d.egg([a,height+.104,b+.14],[.011,.009,.012],0x4f342b,16,8)
  d.build(parent).name='Mio · woven root stand'
}

export function teaWares(parent:T.Group,table:number,k:number){
  tableShape(parent,table)
  const cup=cupShape(parent,k)
  const d=new Draw()
  d.sheet(48,5,(u,v)=>[sin(u*TAU)*29.15*v,0,cos(u*TAU)*29.15*v],
    (u,v)=>tint(col(v===1?0xfecc65:v>.62?0xcf7429:0x8c3b1e),1+.1*sin(u*TAU)),undefined,true)
  const liquid=d.build(cup,'paint',false)
  liquid.name='Sunplum tea'
  liquid.frustumCulled=false
  const localUp=V(),directions=Array.from({length:49},(_,i)=>[sin(i*TAU/48),cos(i*TAU/48)])
  let slopeX=Infinity,slopeZ=Infinity,fill=Infinity
  const glow=new T.MeshBasicMaterial({color:0xfff6d3,transparent:true,opacity:.29,
    vertexColors:true,side:T.DoubleSide,depthWrite:false,forceSinglePass:true})
  const wisps=new Draw()
  for(let j=0;j<2;j++)wisps.sheet(2,18,(u,v)=>[(u-.5)*5,v*120,j*8],0xffffff)
  const steam=wisps.build(parent,glow,false,false)
  steam.frustumCulled=false
  steam.name='Sunplum vapour'
  const tinting=new T.Float32BufferAttribute(new Float32Array(wisps.count*4),4)
  for(let i=0;i<tinting.count;i++){
    const v=Math.floor(i/3)%19/18
    tinting.setXYZW(i,1,1,1,(1-v*v)*(i%3===1?1:.12))
  }
  steam.geometry.setAttribute('color',tinting)
  const axis=V()
  function pour(swallow:number){
    const {x,y,z,w}=cup.quaternion
    localUp.set(2*(x*y+z*w),1-2*(x*x+z*z),2*(y*z-x*w))
    const a=localUp.x/localUp.y,b=localUp.z/localUp.y
    const level=min(24-15*swallow,40.8-31.3*Math.hypot(a,b))
    if(a===slopeX&&b===slopeZ&&level===fill)return
    slopeX=a;slopeZ=b;fill=level
    // Solve a level plane against the flaring inner wall. The radius
    // differs around a tilted rim, even though the tea remains horizontal.
    const {position,normal}=liquid.geometry.attributes
    for(let i=0;i<directions.length;i++){
      const [dx,dz]=directions[i],slope=dx*a+dz*b
      let edge=29.15
      for(let n=0;n<3;n++){
        const y=level-edge*slope
        edge=y<25?29.15:y<32?29.15+.043*(y-25):y<36?29.45+.175*(y-32):30.15+.22*(y-36)
      }
      for(let j=0;j<=5;j++){
        const row=i+j*49,r=edge*j/5
        position.setXYZ(row,r*dx,level-r*slope,r*dz)
        normal.setXYZ(row,localUp.x,localUp.y,localUp.z)
      }
    }
    position.needsUpdate=normal.needsUpdate=true
  }
  function drift(t:number,near:number){
    const a=steam.geometry.attributes.position
    axis.set(0,.032*k,0).applyQuaternion(cup.quaternion)
    steam.position.copy(cup.position).add(axis)
    glow.opacity=.351-.29*near
    for(let j=0;j<2;j++)for(let i=0;i<=18;i++){
      const h=i/18,angle=3.7*h+2.15*j-.91*t
      const x=.009*sin(angle*1.82)+.013*cos(angle*1.36)*h-.021*h
      const y=h*(.133+.026*sin(.9*t+j))+.006
      const r=.0085*sin(h*Math.PI)**.76*(.76+.21*cos(angle*2))
      const z=.012*sin(angle+1.8)+.013*j+h*(.043+.036*near)
      for(let c=0;c<3;c++)a.setXYZ(57*j+3*i+c,x+(c-1)*r,y,z+(c-1)*r*cos(angle))
    }
    a.needsUpdate=true
  }
  return {cup,pour,drift}
}
