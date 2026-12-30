import * as T from 'three'
import {Draw,V,col,tint,vec} from './shape.ts'
import type {Point,Tone} from './shape.ts'
import {TAU,clamp,mix,smooth} from './math.ts'

const {PI,abs,sin,cos,sqrt,max,min,exp,floor}=Math
const night=0x142d4b,ink=0x122136,teal=0x157686,sea=0x35acb2,foam=0x95dbcb,
  cream=0xffedc7,honey=0xef9a43,sun=0xffcd69

// Painted covert feathers. Each staggered rank overlaps the preceding one,
// with the barbs running back from the quill. Keep the plain texel strip
// for the eyes, webbing and primaries so the entire pilot shares one draw.
function plumage(){
  const width=512,height=512,rgba=new Uint8Array(width*height*4)
  for(let y=0;y<height;y++)for(let x=0;x<width;x++){
    const u=x/width,v=y/height
    const a=u*TAU
    const across=32*u+.23*sin(2*a+v*8)+.23*sin(a-3*v)
    const along=v*24+1.2*cos(a)+.51*cos(3*a+v*4)
    let value=235
    for(let row=floor(along)-1;row<=floor(along);row++){
      const s=across+row*.5,col=Math.round(s),d=(s-col)*2
      const seed=sin(col*53.5+row*19)
      const tip=.28+.78*sqrt(max(0,1-d*d))+.045*seed
      const q=tip-(along-row)
      if(q<0)continue
      const edge=exp(-q*q*360),glaze=exp(-((q-.084)**2)*240)
      const barb=sin(q*43-abs(d)*12+seed)*.5+sin(q*72-abs(d)*21)*.5
      const shaft=exp(-d*d*550)*smooth(.04,.58,q)
      const strength=smooth(.23,.46,v)*smooth(1,.89,v)
      value=mix(239,232+seed*7-63*edge+27*glaze+barb*11+24*shaft-14*d*d,strength)
      break
    }
    const k=4*(y*width+x)
    rgba[k]=min(255,value);rgba[k+1]=min(255,value+1);rgba[k+2]=min(255,value+3);rgba[k+3]=255
  }
  const map=new T.DataTexture(rgba,width,height)
  map.colorSpace=T.SRGBColorSpace
  map.wrapS=T.RepeatWrapping
  map.minFilter=T.LinearMipMapLinearFilter
  map.magFilter=T.LinearFilter
  map.generateMipmaps=true
  map.needsUpdate=true
  const m=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide,map})
  m.color.setScalar(1.13)
  m.name='Feather pilot · wet plumage'
  return m
}

// Longitudinal sections in metres, from the lip to the caudal bearing.
// The melon swells behind the beak. The tail stock is compressed laterally.
const hull=[
  [1.557,-.089,.009,.009],[1.551,-.089,.034,.031],[1.529,-.091,.063,.053],
  [1.461,-.092,.082,.066],[1.355,-.089,.103,.076],[1.306,-.08,.118,.093],
  [1.264,-.056,.144,.128],[1.21,-.011,.176,.188],[1.135,.024,.202,.242],
  [1.02,.041,.228,.273],[.89,.04,.24,.285],[.68,.025,.26,.298],
  [.45,.02,.284,.318],[.24,.016,.30,.329],[0,.012,.288,.313],[-.2,.002,.253,.284],
  [-.47,-.005,.211,.24],[-.75,-.005,.146,.185],[-.95,.008,.108,.155],[-1.125,.019,.08,.131],
  [-1.283,.021,.068,.107],[-1.40,.012,.072,.094],[-1.485,-.006,.057,.067]
]
function section(z:number){
  let i=0
  while(i<hull.length-2&&z<hull[i+1][0])i++
  const a=hull[i],b=hull[i+1],p=hull[max(0,i-1)],q=hull[min(hull.length-1,i+2)]
  const span=b[0]-a[0],t=clamp((z-a[0])/span)
  const at=(j:number)=>{
    const m0=span*(b[j]-p[j])/(b[0]-p[0]),m1=span*(q[j]-a[j])/(q[0]-a[0])
    return mix(a[j],b[j],t*t*(3-2*t))+t*(1-t)*(m0*(1-t)-m1*t)
  }
  return {y:at(1),w:at(2),h:at(3)}
}
function skin(z:number,a:number,lift=0){
  const {y,w,h}=section(z)
  const brow=exp(-((z-.951)**2)*159-((abs(a)-1.31)**2)*34)*.014
  return V(sin(a)*(w+lift+brow),y+cos(a)*(h+lift+brow),z)
}
function sidePoint(s:number,z:number,y:number,lift=0){
  const sec=section(z)
  return skin(z,Math.acos(clamp((y-sec.y)/sec.h,-1,1))*s,lift)
}

function body(d:Draw,small:boolean){
  const n=small?32:52,m=(hull.length-1)*(small?2:3)
  d.sheet(n,m,(u,v)=>{
    const j=v*(hull.length-1),i=min(hull.length-2,floor(j))
    return skin(mix(hull[i][0],hull[i+1][0],j-i),TAU*(u-.5))
  },(u,v,p)=>{
    const a=abs(TAU*(u-.5)),z=p.z
    const flank=a+.14*sin(z*4.6+.85)+.077*sin(7.3*z-.52)
    const lip=smooth(.79,1.49,z)
    const belly=smooth(1.64,1.94,mix(flank,a,lip))
    const face=smooth(.63,1.21,z)
    const back=col(night).lerp(col(teal),smooth(.1,.97,a))
    back.lerp(col(sea),smooth(.94,1.6,a)*(.9-face*.5))
    back.lerp(col(foam),.25*exp(-((flank-1.30)**2)*59))
    back.lerp(col(cream),belly)
    back.lerp(col(0x23435a),smooth(1.1,1.39,z)*smooth(1.80,1.51,a))
    back.lerp(col(foam),.17*exp(-((a-.58)**2)*21)*smooth(.73,1.13,z))
    return back
  })
  const first=d.add(V(0,-.089,1.559),night),last=d.add(V(0,-.008,-1.487),teal)
  for(let i=0;i<n;i++)d.indices.push(first,i+1,i,last,m*(n+1)+i,m*(n+1)+i+1)
  for(let i=0;i<first;i++){
    const z=d.pos[i*3+2]
    d.uv[i*2+1]=.061+.935*(1.557-z)/3.042
  }
  return first
}

// Weld the two poles of each lens and the hub. Zero-area polar slivers
// become visible as black pinpricks when the sun hits a spinning cap.
function lens(d:Draw,center:Point,radius:Point,colour:Tone,n:number,m:number){
  const origin=vec(center),scale=vec(radius)
  const add=(u:number,v:number)=>{
    const a=TAU*u,b=(v-.5)*PI
    const p=V(sin(a)*cos(b),sin(b),cos(a)*cos(b)).multiply(scale).add(origin)
    return d.add(p,typeof colour==='function'?colour(u,v,p):colour)
  }
  const bottom=add(0,0),top=add(0,1)
  for(let j=1;j<m;j++)for(let i=0;i<n;i++){
    const k=add(i/n,j/m),next=i===n-1?k+1-n:k+1
    if(j===1)d.indices.push(bottom,next,k)
    else d.quad(k-n,next-n,next,k)
    if(j===m-1)d.indices.push(top,k,next)
  }
}

function face(d:Draw,small:boolean){
  for(const s of [-1,1]){
    // A long dark eye-mask tapers behind the orbit. The copper eyebrow
    // is a break in the plumage, not a separate plate on the head.
    d.sheet(small?18:28,8,(u,v)=>{
      const z=.29+u*.927,y=.087-.082*u+.023*sin(u*7.7)
      const half=.001+sin(PI*u)**.72*(.036+.056*exp(-((u-.716)**2)*51))
      return sidePoint(s,z,y+half*(v*2-1),.0034)
    },(u,v)=>v>.98?0xf6c67a:v>.77?0xca844d:v<.15?0x29667a:0x183550)
    const jaw=(u:number)=>{
      const z=mix(1.556,.986,u),y=-.091+.048*u-.014*sin(PI*u)
      return sidePoint(s,z,y,.0026)
    }
    const smile=Array.from({length:20},(_,j)=>jaw((j/19)**1.5))
    d.stroke(smile,t=>.0019+.005*sin(t*PI)**.64,ink,6,small?25:42)
    d.sheet(26,3,(u,v)=>{
      const p=jaw(u)
      return sidePoint(s,p.z,p.y-.004-(.001+.016*sin(u*PI)**.42)*(1-v),.0029)
    },(u,v)=>v>.86?ink:v>.43?0xc8a276:cream)
    const z=.978,y=.038
    const eye=(x:number,h:number,depth:number)=>sidePoint(s,z+x,y+h-x*.048,depth)
    const iris=(u:number,v:number)=>{
      const t=TAU*u,r=.015+.985*v
      return eye(.055*cos(t)*r,.039*sin(t)*r*(1-.29*abs(cos(t))**2),.005+.015*(1-r*r))
    }
    d.sheet(24,10,iris,(u,v)=>v>.86?ink:v<.39?0x0c1627:
      col(0x41202a).lerp(col(0xffbc48),clamp(-sin(TAU*u)*1.25+.29)*smooth(.37,.72,v)))
    lens(d,eye(.002,.001,.018),[.005,.023,.024],0x0d1521,12,7)
    lens(d,eye(.013,.013,.024),[.004,.0083,.0083],tint(0xfffce2,2.25),8,5)
    lens(d,eye(-.018,-.012,.021),[.002,.003,.0033],foam,6,4)
    for(const side of [-1,1]){
      const lid=Array.from({length:9},(_,j)=>iris(j/16*side,1))
      d.stroke(lid,t=>.002+(.004+side*.0016)*sin(PI*t),side>0?ink:0xab7444,5,11)
    }
    for(let i=0;i<5;i++){
      const z=.726-.045*i,y=.008+.013*sin(i*1.13)
      lens(d,sidePoint(s,z,y,.004),[.003,.006,.013-i*.001],i<2?sun:foam,6,4)
    }
  }
  const top=skin(.775,0)
  lens(d,top,[.032,.006,.046],night,12,5)
  d.stroke([[-.028,top.y+.002,.762],[0,top.y+.006,.747],[.028,top.y+.002,.762]],.0051,ink,5,9)
}

function mantle(d:Draw,small:boolean){
  for(const s of [-1,1]){
    // Slender overlapping scapulars swept back by the current. Each quill
    // starts just inside the skin so it lies flush even on the outside turn.
    const ranks=small?2:3
    for(let j=0;j<ranks;j++)for(let k=0;k<9;k++){
      const z=.72-.16*k-.058*j
      const a=.51+j*.292+.09*sin(k*.72)+.063*cos(3*k+j)
      const len=(.26+.094*sin(PI*k/9))*(1-j*.095)
      const plume=(u:number,v:number)=>{
        const bell=sin(PI*v)**.7
        const t=a+.087*sin(v*2+.29)-.22*v+(u-.5)*(.016+.304*bell)
        return skin(z-v*len,s*t,-.004+.013*v+.009*bell*(1-abs(2*u-1)))
      }
      d.sheet(4,small?4:7,plume,(u,v)=>{
        const c=col(j===0?0x1c4860:0x17657d).lerp(col(j===0?teal:sea),.25+.65*v)
        if(u===.5)c.lerp(col(foam),.21*v)
        if(v>.82&&j===1&&k%3===1)c.lerp(col(sun),.73)
        return c.multiplyScalar(u===0||u===1?.75:1)
      })
      if(!small&&j!==0){
        d.sheet(1,5,(u,v)=>{
          const p=plume(.5+(.018+.06*sin(PI*v))*(u-.5),.14+.78*v)
          p.x+=s*.0024
          return p
        },(u,v)=>tint(k%3===1&&j===1?sun:foam,.43+.34*sin(v*PI)))
      }
    }
  }

  // The leading edge sweeps back and the trailing edge hooks forward.
  d.sheet(small?14:24,small?10:16,(u,v)=>{
    const a=u*TAU,front=.297-.378*v-.365*v**3,rear=-.384+.13*sin(v*PI)-.078*v
    const chord=max(.006,front-rear)
    return V((.003+.058*(1-v)**.9)*sin(a),.229+.475*v+.022*cos(a)*(1-v)-.083*v**6,
      (front+rear)*.5+cos(a)*.5*chord)
  },(u,v)=>{
    const c=col(0x17324e).lerp(col(teal),.45+.43*cos(u*TAU))
    c.lerp(col(sea),.52*smooth(.16,.96,v))
    const streak=cos(u*TAU)-.42+.37*sin(PI*v)
    c.lerp(col(foam),.54*exp(-streak*streak*15)*sin(PI*v)**.7)
    return v>.88||cos(u*TAU)>.956?c.lerp(col(v>.94?sun:foam),.88):c
  })
}

function wing(d:Draw,s:number,small:boolean,tip:T.Vector3){
  // The broad blade flexes over seven jointed rays. Warm ventral windows
  // are painted through the web, with a pearl edge at each indentation.
  const ray=(u:number,v:number)=>{
    const scallop=sin(PI*u*7)**2
    const reach=v*(1-.044*scallop*v**4)
    const x=.157+reach*(.944-.481*u*u+.046*sin(u*PI))
    const z=.583-.368*u-(.133+.534*u)*v-(.557-.39*u)*v*v+.086*u**3*v+.044*scallop*v**4
    const y=-.022-.246*v+.135*v**3+.037*sin(u*PI)-.052*u-.021*scallop*v**2
    return V(s*x,y,z)
  }
  const rows=small?10:14
  d.sheet(small?28:56,rows,ray,(u,v)=>{
    const c=col(night).lerp(col(teal),.14+.52*sin(PI*v))
    const panel=sin(PI*7*u)**2
    c.lerp(col(sea),panel*(.4+.52*v))
    const leaf=smooth(.54,.85,v)*panel
    c.lerp(col(foam),leaf*.75)
    c.lerp(col(cream),panel*.53*exp(-((v-.668+.13*u)**2)*410))
    if(v>.93)c.lerp(col(u>.45?cream:sun),.49)
    return c
  })
  for(let i=0;i<=7;i++){
    const path=Array.from({length:7},(_,k)=>ray(i/7,k/6))
    d.stroke(path,t=>.0027+(1-t)**.78*(i===0?.058:i===7?.026:.012),
      (u,v)=>col(i===0?0x1e4f66:0x1d4660).lerp(col(i%2?foam:sun),smooth(.49,1,v)),small?5:7,10)
  }
  // A rounded scapular fold hides the flat spar ends. The inner edge of
  // this collar is bound to the trunk, the outer edge follows the wing.
  d.sheet(16,8,(u,v)=>{
    const a=TAU*u,span=.191*(1-v)**1.52+.024
    return V(s*(.211+.214*v),-.033-.055*v+sin(a)*(.103-.077*v),
      .511-.009*v+span*cos(a))
  },(u,v)=>col(0x1f7083).lerp(col(0x22526b),v*.82).multiplyScalar(.87+.125*sin(u*TAU)))
  // Strong coverts tie the front spar into the shoulder.
  for(let i=0;i<6;i++){
    const q=i*.115
    d.sheet(4,6,(u,v)=>{
      const t=(.698-.051*i+.023*cos(i*4))*v
      const p=ray(q+(.017+.175*sin((.27+.73*v)*PI)**.62)*(u-.5)+.07*v,t)
      p.y+=.012+.025*(1-t)+.012*(1-abs(2*u-1))*sin(PI*v)
      p.z+=.033*(1-v)
      return p
    },(u,v)=>v>.95?i%2?foam:sun:tint(i%2?0x289993:0x197585,.74+.46*u))
  }

  // Each primary grows out of a ray, then curls aft clear of the web.
  // Leave a little vane either side of the shaft even at the very tip.
  const primaries=d.count,anchor=Math.round(rows*.76)/rows
  for(let i=0;i<7;i++){
    const q=i/7,base=ray(q,anchor),end=ray(q,1),bow=sin(PI*q),reach=1+.088*sin(i*2.73)
    d.sheet(4,small?5:8,(u,v)=>{
      const a=2*u-1,bell=sin(PI*v)**.71,width=a*(.002+(.054+.042*q)*bell)
      const p=base.clone().lerp(end,v)
      p.x+=s*((.204+.051*bow-.158*q)*v*v*reach+(.52+.4*q)*width)
      p.z+=(-.143-.096*bow-.046*q)*v*v*reach+(.84-.49*q)*width
      p.y+=(.009-.017*abs(a))*bell+(.085-.144*q+.018*sin(i*2))*v*v
      if(i===1&&u===.5&&v===1)tip.copy(p)
      return p
    },(u,v)=>{
      const c=col(night).lerp(col(sea),(.64+.17*cos(i*1.81))*sin(PI*v))
      if(u===.5)c.lerp(col(i===0?sun:foam),.51)
      if(u===0||u===1)c.lerp(col(ink),.83)
      return c.lerp(col(i<3?sun:cream),smooth(.71+.12*u,.98,v))
    })
  }
  return primaries
}

function screw(d:Draw,small:boolean){
  // A spiral of three nacreous flukes. Each blade has pitch, a thick
  // leading edge and a scalloped tip. Their common hub turns freely on
  // the tapered stock and stays coaxial for the whole swimming stroke.
  lens(d,[0,-.008,-1.515],[.076,.076,.122],(u,v,p)=>p.z< -1.59?cream:teal,16,9)
  d.ring([0,-.008,-1.478],[0,0,1],.067,.009,sun,19,5)
  for(let i=0;i<3;i++){
    const blade=(u:number,v:number)=>{
      const a=i*TAU/3+.97*v**1.4+(u-.5)*(.52+.48*sin(PI*v))
      const r=.043+.226*v-.053*(2*u-1)**2*v**3
      const z=-1.527+.089*(u-.5)+.022*sin(v*PI)-.035*v
      return V(cos(a)*r,sin(a)*r-.008,z)
    }
    d.sheet(small?8:12,small?8:13,blade,(u,v)=>{
      const c=col(night).lerp(col(sea),.31+.59*sin(u*PI))
      c.lerp(col(foam),.42*sin(u*5*PI)**2)
      if(v>.89||u<.11)c.lerp(col(v>.96?honey:sun),.94)
      return c
    })
    for(const v of [.05,.46,.94]){
      const points=Array.from({length:7},(_,j)=>blade(v,j/6))
      d.stroke(points,t=>.002+.013*(1-t)**.9,v>.8?ink:v<.11?honey:cream,5,8)
    }
  }
}

const shapes=new Map<boolean,{geo:T.BufferGeometry,tips:T.Vector3[]}>()
let material:T.MeshLambertMaterial|undefined
function pattern(small:boolean){
  const cached=shapes.get(small)
  if(cached)return cached
  const d=new Draw()
  const painted=body(d,small)
  mantle(d,small)
  face(d,small)
  d.ring([0,-.008,-1.439],[0,0,1],.064,.01,cream,22,5)
  const tips=[V(),V()]
  const left=d.count,leftTips=wing(d,-1,small,tips[0])
  const right=d.count,rightTips=wing(d,1,small,tips[1])
  const rotor=d.count
  screw(d,small)
  const joints=new Uint16Array(d.count*4),weights=new Float32Array(d.count*4)
  for(let i=0;i<d.count;i++){
    const x=abs(d.pos[3*i]),y=d.pos[3*i+1],depth=d.pos[3*i+2]
    // The swept dorsal tip follows the root of the fin, even as it passes
    // over the loin. Only the foot of the fin flexes with the skin.
    const z=mix(depth,0,smooth(.335,.565,y))
    function bind(a:number,b:number,f:number){
      joints[4*i]=a;joints[4*i+1]=b
      weights[4*i]=1-f;weights[4*i+1]=f
    }
    if(i>=rotor)bind(10,10,0)
    else if(i>=left){
      const j=i>=right?8:6
      if(x<.5)bind(0,j,smooth(.21,.42,x))
      else bind(j,j+1,smooth(.51,.89,x))
      if(i>=(i>=right?rightTips:leftTips)){
        const flex=smooth(.26,1,d.uv[2*i+1])
        weights[4*i]*=1-flex;weights[4*i+1]*=1-flex
        joints[4*i+2]=i>=right?12:11
        weights[4*i+2]=flex
      }
    }else if(z>.29)bind(0,1,smooth(.29,.72,z))
    else if(z>-.12)bind(0,2,smooth(.25,-.12,z))
    else if(z>-.51)bind(2,3,smooth(-.12,-.51,z))
    else if(z>-.91)bind(3,4,smooth(-.51,-.91,z))
    else bind(4,5,smooth(-.91,-1.27,z))
    if(i>=painted){d.uv[2*i]=.5;d.uv[2*i+1]=.01}
  }
  const geo=d.geometry()
  geo.setAttribute('skinIndex',new T.Uint16BufferAttribute(joints,4))
  geo.setAttribute('skinWeight',new T.Float32BufferAttribute(weights,4))
  const shape={geo,tips}
  shapes.set(small,shape)
  return shape
}

/** Local +Z forward. At unit scale the nose reaches +1.56m, the propeller
 * sits at −1.53m, and y=0 runs along the centre of the breast. The school
 * owns travel, scale, root pitch and roll. Each pilot has its own skeleton. */
export function featherPilot(small=false){
  const root=new T.Group()
  root.name='Feather pilot'
  const shape=pattern(small)
  const mesh=new T.SkinnedMesh(shape.geo,material??=plumage())
  mesh.name='Feather pilot · mantle'
  mesh.boundingSphere=new T.Sphere(V(),1.79)
  mesh.receiveShadow=true
  mesh.castShadow=true
  root.add(mesh)
  const bones:T.Bone[]=[]
  function joint(name:string,parent:number,x:number,y:number,z:number){
    const b=new T.Bone()
    b.name=name
    b.position.set(x,y,z)
    ;(bones[parent]??mesh).add(b)
    bones.push(b)
    return b
  }
  const breast=joint('Breast',-1,0,0,0)
  const head=joint('Melon',0,0,0,.505)
  const ribs=joint('Ribs',0,0,0,.07),loin=joint('Loin',2,0,0,-.38)
  const tail=joint('Tail',3,0,0,-.41),stock=joint('Stock',4,0,-.008,-.38)
  for(const s of [-1,1]){
    joint('Wing '+s,0,.224*s,-.034,.36)
    joint('Rays '+s,bones.length-1,.446*s,-.123,-.236)
  }
  const rotor=joint('Nacre screw',5,0,0,-.432)
  for(const s of [-1,1])joint('Primaries '+s,s<0?7:9,.19*s,0,-.37)
  mesh.bind(new T.Skeleton(bones))
  // The outer quill ends are rigid on the primary bones. Keep each one
  // in its bone's rest frame, so dropped water follows the actual flex.
  const tips=[V(),V()],quills=shape.tips.map((p,i)=>
    p.clone().sub(bones[11+i].position).sub(bones[7+2*i].position).sub(bones[6+2*i].position))
  // Resolve all contact points in the pod's space before rendering. Avoid a
  // second traversal of the skinned mesh or sampling last frame's matrices.
  const nose=V(),hub=V()
  function contact(point:T.Vector3,bone:T.Bone){
    for(let b:T.Object3D=bone;b!==mesh;b=b.parent!)point.applyQuaternion(b.quaternion).add(b.position)
    point.multiply(root.scale).applyQuaternion(root.quaternion).add(root.position)
  }
  // The pod integrates both cycles through changes of speed. Static previews
  // can still seek by time. Pass runs from -1 at takeoff to 1 at re-entry.
  function pose(time:number,speed:number,bank=0,breach=0,turns?:number,phase=time*5.83,pass=0,quiet=false){
    const drive=clamp(abs(speed)/7),lift=clamp(breach),lean=clamp(bank,-.85,.85)
    // The head counters the breast while a vertical stroke builds down the
    // spine. Out of water, tuck the chin first and let the stock follow.
    const beat=(.73+.27*smooth(0,2,abs(speed)))*(1-.94*lift)*(quiet?.45:1)
    const nod=.03*sin(phase+.8)*beat,chin=lift*(1-.62*pass),curl=lift*(1+.81*pass)
    breast.rotation.set(nod+.088*chin,0,.023*sin(phase-.24)*beat)
    head.rotation.set(-nod+.168*chin,-lean*.21,0)
    ribs.rotation.set(.057*sin(phase)*beat-.17*lift,.045*lean,0)
    loin.rotation.set(.112*sin(phase-.69)*beat-.226*lift,.064*lean,0)
    tail.rotation.set(.183*sin(phase-1.29)*beat-.264*curl,.074*lean,0)
    stock.rotation.set(.215*sin(phase-1.97)*beat-.179*curl,.044*lean,0)
    // Open the wings over the crest. The longest feathers trail the wrist
    // on each stroke, then stream back along the flank for the plunge.
    const fan=lift*(1-pass*pass),fold=lift*smooth(-.15,.84,pass)
    // The wet primaries hang back as the wrists break the surface.
    // They spring up a beat later and settle before the beak goes in.
    const flick=lift*smooth(-.57,-.14,pass)*smooth(.43,-.12,pass)
    const flex=lift*smooth(-.48,.015,pass)*smooth(.54,.05,pass)
    for(const s of [-1,1]){
      const j=s<0?6:8
      bones[j].rotation.set(.12*sin(phase-.12)*beat,s*(.04+.087*drive-.15*fan+.32*fold),
        s*(.048+.117*sin(phase-.55)*beat-.22*chin)-lean*.42)
      bones[j+1].rotation.set(.078*sin(phase-.75)*beat,.063*s*drive,
        s*(.147*sin(phase-1.25)*beat+.12*curl+.106*fan+.24*flick)-lean*.14)
      bones[s<0?11:12].rotation.set(.11*sin(phase-1.67)*beat-.13*chin,s*(.24*fold-.09*fan),
        s*(.18*sin(phase-2.04)*beat+.19*fan-.22*fold+.31*flex-.21*flick))
    }
    rotor.rotation.z=turns??time*16.8+.2*sin(phase)
    contact(nose.set(0,-.089,1.559-head.position.z),head)
    contact(hub.copy(rotor.position),stock)
    for(let i=0;i<2;i++)contact(tips[i].copy(quills[i]),bones[11+i])
  }
  return {root,pose,nose,hub,tips}
}
