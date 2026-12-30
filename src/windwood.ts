import {airlight} from './airlight.ts'
import * as T from 'three'
import {Draw,V,at,col} from './shape.ts'
import {Cambium,barkMaterial} from './cambium.ts'
import {TAU,clamp,mix,random,sample,smooth} from './math.ts'
import {way} from './map.ts'
import {atmosphere,skyPhase,lightDirection} from './atmosphere.ts'
import type {World,Update} from './world.ts'
import type {Boundaries} from './walk.ts'
import type {Art} from './paint.ts'

const {PI,sin,cos,min,max,sqrt,hypot,abs,pow}=Math
const up=V(0,1,0)
type Site=[x:number,z:number,height:number,span:number,kind:number,lean:number]
type Wind={clock:T.IUniform<number>,uHour:T.IUniform<number>,light:T.IUniform<T.Vector3>}
const laurel=0,plum=1,almond=2,feather=3,leaf=4,silk=5,amber=6
const offset=(p:T.Vector3,a:number,r:number,y:number,s=0)=>V(p.x+cos(a)*r-sin(a)*s,p.y+y,p.z+sin(a)*r+cos(a)*s)

// Print the flowering spurs once, on the same sheet as the island's native
// foliage. Broad masses of colour come first, then the individual split
// petals, then broken ivory strokes on just a few of the sunward edges.
function blocks(art:Art,small:boolean){
  const page=document.createElement('canvas')
  const size=small?1024:1536
  page.width=page.height=size
  const c=page.getContext('2d')!,rng=random(18273)
  c.scale(size/1024,size/1024)
  c.drawImage(art.crown.image as CanvasImageSource,3,3,506,506)
  function dot(x:number,y:number,r:number,tone:string){
    c.fillStyle=tone
    c.beginPath()
    c.arc(x,y,r,0,TAU)
    c.fill()
  }
  function wing(x:number,y:number,a:number,l:number,w:number,tone:string,notched:boolean){
    c.save()
    c.translate(x,y)
    c.rotate(a)
    c.scale(l,w)
    c.beginPath()
    c.moveTo(0,0)
    c.bezierCurveTo(.17,-.51,.51,-1.38,.81,-.78)
    if(notched){
      c.quadraticCurveTo(1.18,-.36,.91,0)
      c.bezierCurveTo(1.06,.24,1.08,.66,.81,.77)
    }else c.quadraticCurveTo(1.06,-.26,1.15,-.22)
    c.bezierCurveTo(.76,.78,.48,1.2,0,0)
    c.fillStyle=tone
    c.fill()
    c.restore()
  }
  function flowers(pink:boolean){
    const palette=pink
      ?['#613461','#80395d','#ae3c68','#cf4070','#ee557b','#ff7c9a','#ffa2ad','#ffd4c6','#fff6d5']
      :['#7b526e','#aa6788','#c28195','#e198a8','#ffb7aa','#ffd8ce','#ffe7cf','#fff3e1','#fffefa']
    const spray=(x:number,y:number,r:number,level:number)=>{
      for(let j=0;j<7;j++){
        const a=j*2.4
        const b=r*sqrt(j/7)*.97
        const xx=x+b*cos(a),yy=y+b*.74*sin(a)
        const k=clamp(Math.floor(level+.731*cos(a)+1.83*rng()),0,8)
        const rr=r*(.236+.36*rng())
        const tone=palette[k], shade=palette[max(0,k-2)],light=palette[min(8,k+1)]
        if(j%2===0)wing(xx,yy,a,r*.923,r*.183,k>5?'#ea9292':shade,false)
        const start=rng()*TAU
        for(let h=0;h<5;h++){
          const t=start+h*TAU/5
          wing(xx,yy,t,rr*(.71+.34*rng()),rr*.42,h===3?shade:sin(t)<-.39?light:tone,true)
        }
        dot(xx,yy,rr*.267,shade)
        if(k>=5){
          dot(xx-1,yy-.5,rr*.139,'#ffd990')
          if(k>=7)dot(xx-2.4,yy-1.6,1.16,'#fff8d6')
        }
      }
    }
    for(let i=0;i<17;i++){
      const a=2.4*i,r=sqrt(i/17)
      const x=254+141*cos(a)*r,y=281+136*sin(a)*r
      const level=(395-y)*.011+rng()-.2
      spray(x,y,54,level)
    }
    for(let i=0;i<33;i++){
      const a=2.4*i,r=sqrt(i/33)
      const x=250+183*cos(a)*r,y=242+154*sin(a)*r+21*sin(a*5)
      const k=clamp((415-y)*.014+2.6*rng()+.34,1,7)
      spray(x,y,25+28*rng(),k)
    }
    for(let i=0;i<17;i++){
      const x=78+rng()*355,y=113+sin(x*.037)*41+168*rng()
      spray(x,y,21+28*rng(),4+2*rng())
    }
  }
  c.save()
  c.translate(512,0)
  flowers(true)
  c.restore()
  c.save()
  c.translate(0,512)
  flowers(false)
  c.restore()
  c.save()
  c.translate(512,512)
  c.translate(45,23)
  c.scale(.82,.883)
  for(let k=0;k<4;k++){
    const x0=245+16*k
    const x1=24+149*k,y1=114+72*abs(k-1.36)
    const tone=['#f4ab70','#fff3b8','#ffc47c','#ffffd8'][k]
    const point=(u:number)=>[mix(x0,x1,u)+32*sin(PI*u),mix(466,y1,u)-68*sin(PI*u)]
    c.strokeStyle='#ebb869'
    c.lineWidth=3.68
    c.beginPath()
    c.moveTo(x0,466)
    for(let j=1;j<=17;j++) c.lineTo(point(j/17)[0],point(j/17)[1])
    c.stroke()
    for(let j=0;j<61;j++){
      const u=j/61
      const [x,y]=point(u)
      const a=(k-1.52)*.491-PI*.5+(j%2?1:-1)*(.28+u*.63+.17*rng())
      const l=31+91*pow(sin(u*PI),.77)+28*rng()
      wing(x,y,a,l,5.5+4*rng(),j%5?tone:'#fffbd4',false)
    }
  }
  c.restore()
  const texture=new T.CanvasTexture(page)
  texture.colorSpace=T.SRGBColorSpace
  texture.anisotropy=4
  return texture
}

// The outer crown, trunk and major forks persist on the horizon. Order the
// secondary shoots by a stable hash of the first index so a metre of travel
// no longer strips an entire orchard at once. No new draws or vertex copies.
const steps=32
class Layer extends Cambium {
  private ranges:number[][]=Array.from({length:1+2*steps},()=>[])
  private cursor=0
  private detail:number[]=[]
  private takes:number[]=[]
  mark(tier:number,part=-1,flex=0){
    const k=Math.imul(0x9e3779b9,this.cursor)>>>27
    const group=this.ranges[tier?1+(tier-1)*steps+k:0]
    // The tip and heel of every folded leaf meet in a single point.
    // Keep the occupied half of the last quad only.
    const p=this.pos
    const same=(a:number,b:number)=>abs(p[a]-p[b])+abs(p[a+1]-p[b+1])+abs(p[a+2]-p[b+2])<1e-8
    for(let i=this.cursor;i<this.indices.length;i+=3){
      const a=this.indices[i],b=this.indices[i+1],c=this.indices[i+2]
      if(part>=leaf&&(same(a*3,b*3)||same(b*3,c*3)||same(c*3,a*3)))continue
      group.push(a,b,c)
    }
    this.cursor=this.indices.length
    if(part<0)return
    for(let i=this.detail.length/4;i<this.count;i++){
      const u=this.uv[i*2],v=this.uv[i*2+1]
      this.detail.push(part,flex,u,v)
      // The same UVs go to the shadow pass. For the carved flowers and
      // seed pods use an opaque spot in the middle of the native canopy.
      const tile=part<4?part:0
      this.uv[2*i]=(tile%2+(part<4?u:.5))*.5
      this.uv[2*i+1]=(tile<2?.5:0)+(part<4?v:.5)*.5
    }
  }
  mesh(root:T.Group,m:T.Material,name:string){
    this.indices=this.ranges.flat()
    let sum=0
    this.takes=this.ranges.map(row=>sum+=row.length)
    const obj=this.build(root,m)
    obj.name=name
    if(this.detail.length)obj.geometry.setAttribute('detail',new T.Float32BufferAttribute(this.detail,4))
    const takes=this.takes
    return (tier:number)=>{
      obj.geometry.setDrawRange(0,takes[tier])
      obj.castShadow=tier>0
    }
  }
}


// Same traveling wave as the meadow. The long silken shoots trail the
// shorter leaves by half a beat, with the rooted end held completely still.
const gust=`
float gustAt(vec3 p){
  return sin(dot(p.xz,vec2(.74,-.24))+clock*2.07+sin(p.z*.86-clock*.49));
}
`
function flowersMaterial(atlas:T.Texture,art:Art,wind:Wind,small:boolean){
  const m=new T.MeshBasicMaterial({map:atlas,alphaTest:.442,vertexColors:true,
    side:T.DoubleSide,alphaToCoverage:!small})
  m.name='Silkwood crowns'
  m.customProgramCacheKey=()=>'silkwood'
  m.onBeforeCompile=shader=>{
    Object.assign(shader.uniforms,wind,{wash:{value:art.wash}})
    shader.vertexShader=`
      uniform float clock;
      ${gust}
      attribute vec4 detail;
      varying vec3 paper,lightness,N;
      varying vec2 st;
      varying vec4 grain;
      void main(){
        st=uv;
        paper=position;
        lightness=color;
        N=normal;
        grain=detail;
        float gust=gustAt(position);
        float wave=gust*.55+sin(dot(position.xz,vec2(1.73,.84))+clock*3.12)*.24;
        // Sprays pivot about the fork in their centre. The silk flags,
        // blades and fruit hang from a petiole at one end instead.
        float arm=detail.w-(detail.x<2.5?.5:0.);
        float strength=detail.y*arm;
        float tip=strength*arm;
        vec3 p=position;
        p+=strength*vec3(-.167*wave,.055*gust,.044*gust);
        p.y+=.052*tip*sin(clock*4.43+position.y*3.11+position.x*.74);
        gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
      }`
    shader.fragmentShader=`
      ${atmosphere}
${airlight}
      uniform sampler2D map,wash;
      uniform vec3 light;
      uniform float clock;
      varying vec3 paper,lightness,N;
      varying vec2 st;
      varying vec4 grain;
      void main(){
        vec4 layer=texture2D(map,st);
        float kind=grain.x;
        float coverage=1.;
        if(kind<3.5){
          float edge=.37*fwidth(layer.a)+.045;
          coverage=smoothstep(.445-edge,.445+edge,layer.a);
          #ifdef ALPHA_TO_COVERAGE
            if(coverage<.016)discard;
          #else
            if(coverage<.49)discard;
          #endif
        }else layer.rgb=vec3(1.);
        float bloom=step(.51,kind)*(1.-step(2.5,kind));
        vec2 local=paper.xz+paper.y*vec2(.676,.925);
        float wash1=texture2D(wash,local*.425).g-.751;
        float fine=texture2D(wash,local*1.47).g-.751;
        float fleck=wash1+.59*fine;
        vec3 n=normalize(N);
        if(!gl_FrontFacing)n=-n;
        vec3 view=cameraPosition-paper;
        float d=length(view);
        view/=max(.01,d);
        float glow=smoothstep(.33,.97,dot(-view,light));
        float sun=dot(n,light);
        float transmitted=1.-abs(dot(n,view));
        float wave=dot(paper.xz,vec2(.74,-.24))+clock*2.07+sin(paper.z*.86-clock*.49);
        vec3 base=lightness*layer.rgb;
        float planes=dot(layer.rgb,vec3(.34,.54,.12));
        float dapples=.126*sin(2.1*paper.x+paper.z+sin(paper.y*3.17)+.16*sin(wave));
        float direct=.38*sun+.51*planes+.23*grain.w+fleck*.83+dapples;
        float shine=.24+.52*smoothstep(.063,.27,direct)+.24*smoothstep(.23,.88,direct);
        vec3 hit=mix(vec3(.524,.543,.674),vec3(1.329,1.19,1.01),shine);
        float fracture=clamp(1.+fleck*1.15,.71,1.31);
        vec3 c=base*hit*fracture;
        float pulse=.65+.35*sin(1.94*clock+paper.y+wave*.31);
        if(kind<3.5){
          vec3 warm=mix(vec3(.45,.41,.028),vec3(.53,.245,.159),bloom);
          c+=warm*glow*smoothstep(.16,.72,planes)*(.24+.65*transmitted);
          c+=base*max(0.,sin(wave))*.114;
        }else{
          float crease=abs(grain.z*2.-1.);
          float rib=1.-smoothstep(.04,.12+.46*fwidth(crease),crease);
          float veins=abs(fract(grain.w*6.2-.72*crease)-.5);
          float secondary=(1.-smoothstep(.033,.095,veins))*(1.-smoothstep(.027,.074,fwidth(grain.w)));
          c+=vec3(.23,.179,.042)*(rib+.28*secondary)*sin(3.14159*grain.w);
          c+=vec3(.107,.128,.045)*smoothstep(.82,.98,crease);
          c+=base*.314*transmitted;
        }
        float night=nightAmount(),evening=sunsetAmount();
        c=mix(c,c*mix(vec3(.549,.318,.483),vec3(1.23,.752,.43),shine),evening);
        c=mix(c,c*mix(vec3(.064,.114,.241),vec3(.236,.404,.682),shine)+vec3(.006,.017,.043),night);
        c+=night*bloom*smoothstep(.31,.82,planes)*vec3(.179,.039,.079)*pulse;
        if(kind>2.5&&kind<3.5)c+=night*base*vec3(.39,.61,.81)*pulse;
        if(kind>4.5)c+=base*(.104+.29*night);
        if(kind>5.5)c+=vec3(1.,.406,.104)*(.16+1.16*night+.57*evening)*pulse;
        c=cloudWash(c,paper,light,clock,.74);
        c=islandAir(c,paper,light);
        gl_FragColor=vec4(c,coverage);
        #include <colorspace_fragment>
      }`
  }
  return m
}

// Signed distance to the near side of the winding trail. The Hermite
// curve is sampled once during setup, never in a shader or a frame loop.
function shoulder(){
  // An offset curve at eight metres, sampled by rolling a disc along
  // the route. Use its normal to measure available room on either side.
  const xs=Array.from({length:297},(_,i)=>way(4+i*.25))
  const edge=xs.map((z,i)=>{
    let q=z+8
    for(let j=max(0,i-32);j<=min(i+32,xs.length-1);j++){
      q=max(q,xs[j]+sqrt(max(0,64-(j-i)**2*.0625)))
    }
    return q
  })
  const inv=edge.map((_,i)=>1/hypot(1,2*(edge[i+1]-edge[i-1])))
  return (x:number,z:number)=>{
    const t=clamp((x-4)*4,1,294),i=Math.floor(t)
    return 8+(z-mix(edge[i],edge[i+1],t-i))*inv[i]
  }
}

function makeTree(w:World,b:Boundaries,wood:Layer,leaves:Layer,site:Site,
  distance:(x:number,z:number)=>number,seeds:T.Vector3[],holes:T.Vector3[],small:boolean){
  const [x,z,h,r,kind,lean]=site
  const rng=random(Math.round(x*7919))
  const base=V(x,w.ground(x,z),z)
  const radius=.084*h
  const tall=h>8.6
  const heart=col(kind===laurel?0x705a54:0x834f4f)
  const bark=col(kind===laurel?0xb6875f:0xcd876e),shade=col(0x352a40)
  const firstSeed=seeds.length,firstHole=holes.length

  // Tapered branches with a transported cross-section. The ribs travel
  // around each bend and swell where the bark is carrying a heavy fork.
  function limb(points:T.Vector3[],widths:number[],n:number,m:number,tier=0,vine=false){
    const src=new T.CatmullRomCurve3(points)
    const offset=rng()*TAU
    const start=src.getTangent(0),tan=start.clone()
    const side=V().crossVectors(start,abs(start.y)>.9?V(1):up).normalize()
    const front=V(),point=V()
    const q=new T.Quaternion()
    const groove=col(vine?0x56822f:0x899444)
    const p0=points[0]
    const length=points[points.length-1].distanceTo(p0)
    const first=wood.sheet(n,m,(u,v)=>{
      if(!u){
        src.getTangent(v,tan)
        side.applyQuaternion(q.setFromUnitVectors(start,tan))
        front.crossVectors(tan,side)
        start.copy(tan)
        src.getPoint(v,point)
      }
      const a=u*TAU
      const grain=1+.134*sin(4*a+v*7.9+offset)+.073*cos(7*a-2.7*v)
      const size=sample(widths,v)*grain*(1+.039*sin(24.6*v+offset))
      return point.clone().addScaledVector(side,size*cos(a)).addScaledVector(front,size*.916*sin(a))
    },(u,v,p)=>{
      const lum=sin(5*TAU*u+8.3*v+offset)*.67+.27*cos(TAU*3*u-1.3*v)
      const tone=heart.clone().lerp(shade,.41-.39*lum).lerp(bark,clamp(.187+.72*lum+.33*v))
      const moss=smooth(.32,1.17,cos(p.x*2.7+p.z*3.1)+.57*sin(p.y*3.6+v*14+u*TAU))
      return tone.lerp(groove,vine?.86:.649*moss)
    },(u,v)=>[v*length*.289,u])
    wood.wrapRings(first,n,m,offset/TAU)
    wood.mark(tier)
    return src
  }

  function blade(p:T.Vector3,a:number,length:number,dir:number,k:number,e=2){
    const f=k===0,rose=k===1
    const wing=rose?.313:f?.261:.194
    const dark=col(f?0x114e42:rose?0xcf3469:0x735c22)
    const light=col(f?0xafd75b:rose?0xffe8ca:0xffca3a)
    const long=length>(small?.61:.517)
    const steps=long?(small?5:6):length>(small?.456:.32)?5:4
    leaves.sheet(long?4:2,steps,(u,v)=>{
      const s=u*2-1
      const w=length*wing*pow(max(0,sin(pow(v,rose?1.41:.91)*PI)),rose?.53:.664)
      const fold=.32*s*s+.246*s*sin(a*4)+.078*cos(5.6*s)
      const curl=(rose?.32:.23)*sin(PI*v)+dir*v-.116*v*v
      return offset(p,a+.32*v*v*sin(a*2),length*v*.935,length*curl+w*fold,w*s)
    },(u,v)=>dark.clone().lerp(light,(rose?.091:.034)+.74*v+.119*u))
    // A short seed wing should not whip as far as a broad hanging blade.
    leaves.mark(e,f?leaf:silk,min(1.13,.074+length*1.97))
  }

  // The bright split seed hangs below a rosette and opens into two wings.
  function lantern(p:T.Vector3,s:number,a:number,tier=1){
    const q=offset(p,a,-s*.023,-.21*s)
    limb([p,offset(p,a,.061*s,-.073*s),q],[.023*s,.012*s],4,3,tier,true)
    for(let i=0;i<4;i++)blade(q,a+i*TAU/4,.333*s,-.49,kind===laurel?2:1,tier)
    const neck=col(0xc63f44)
    leaves.sheet(7,5,(u,v)=>{
      const angle=u*TAU
      const w=.077*s*pow(max(0,sin(PI*pow(v,.779))),.64)*(1+.093*sin(3*angle))
      return offset(q,angle,w,-s*.372*v)
    },(u,v)=>neck.clone().lerp(col(0xffe05b),smooth(.13,.883,v+.15*cos(3*TAU*u))))
    leaves.mark(tier,amber,.246)
  }

  // Five shell-shaped petals open around a glowing double stigma. These
  // flowers grow on the older bark, at the height of a visitor's eyes.
  function orchid(p:T.Vector3,a:number,r:number,tier=2){
    const face=V(cos(a),.498,sin(a)).normalize()
    const right=V(sin(a),0,-cos(a))
    const y=V().crossVectors(face,right)
    const rose=col(0xf64949),ivory=col(kind===plum?0xffdedf:0xfffae4)
    for(let i=0;i<5;i++){
      const k=i*TAU/5+.64
      const axis=right.clone().multiplyScalar(cos(k)).addScaledVector(y,sin(k))
      const tangent=V().crossVectors(axis,face)
      leaves.sheet(4,5,(u,v)=>{
        const s=2*u-1
        const w=r*.391*pow(max(0,sin(PI*pow(v,1.24))),.55)
        return p.clone().addScaledVector(axis,v*r*(.92+.16*sin(k)))
          .addScaledVector(tangent,s*w)
          .addScaledVector(face,r*(.342*sin(v*2.67)+.13*s*s*v+.097*v*v*s))
      },(u,v)=>rose.clone().lerp(ivory,smooth(.04,.736,v+.68*abs(u-.5))))
      leaves.mark(tier,silk,.352)
    }
    const q=p.clone().addScaledVector(face,r*.186)
    leaves.egg(q,[.239*r,.201*r,.239*r],0xffbe36,6,4)
    leaves.mark(tier,amber,0)
  }

  // An epiphyte sends two trailing runners from the elbow. The runners
  // cross and diverge, bearing paired leaves and little lantern fruit.
  function tangle(p:T.Vector3,s:number,a:number){
    for(let i=0;i<8;i++)blade(p,i*2.4+a,s*(.427+.218*rng()),.1+rng()*.42,0)
    for(let i=0;i<2;i++){
      const start=offset(p,a,0,0)
      const len=s*(i?1.612:2.718)
      const vine=limb([start,offset(p,a+.78*i,.37*s,-.27*s),offset(p,a-.39*i,.29*s,-.55*len),
        offset(p,a+.244*i,.469*s,-len)], [.04*s,.026*s,.019*s,.009*s],4,11,1,true)
      for(let j=0;j<11;j++){
        const k=(j+1)/11
        const pos=vine.getPoint(k)
        const dir=a+j*2.4
        blade(pos,dir,s*(.493-.216*k),-.191,0,1)
        if(j%2===0)blade(pos,dir+2.44,s*(.411-.171*k),.155,0,1)
        if(j===4||j===9||j===6&&i===0)lantern(pos,s*(.571+.31*rng()),dir)
      }
    }
  }


  // Layer curved sprays around a terminal fork, tipping the upper sprays
  // towards the sky. Each has a cool root, a light outside edge, and a
  // different exposure to the wind. The flower clusters occupy real depth.
  function crown(p:T.Vector3,size:number,phase:number,level:number){
    const shade=col(0x7dabbc),pale=col(0xffebb8)
    const sunTip=col(kind===laurel?0xffca71:0xffe1c4).multiplyScalar(1.46)
    const n=small?6:8
    const green=kind===laurel
    for(let i=0;i<n;i++){
      const a=phase+2.4*i
      const j=i/(n-1),tilt=i===0?-.825:mix(-.37,1.32,j)
      const outward=V(cos(a)*cos(tilt),sin(tilt),sin(a)*cos(tilt))
      const side=V(-sin(a),0,cos(a)),vertical=V().crossVectors(side,outward)
      const k=i===0?laurel:kind
      const r=size*(.85+.27*rng())
      const reach=.36*r
      const w=r*(green?1.224:1.24),h=r*(green?.695:.862)
      const sun=clamp(.57*level+.32*j+.23*rng()-.16*cos(a))
      const color=shade.clone().lerp(pale,sun)
      if(k!==laurel)color.lerp(col(0xffeefb),.7)
      color.multiplyScalar((k===laurel?.67:.88)+.47*sun)
      const start=p.clone().addScaledVector(outward,reach)
      const shift=.176*sin(a*7.1)
      leaves.sheet(3,2,(u,v)=>{
        const x=2*u-1,y=2*v-1
        const span=r*(.416-.258*x*x-.16*y*y+shift*x*y)
        return start.clone().addScaledVector(side,x*w)
          .addScaledVector(vertical,h*(y+x*shift))
          .addScaledVector(outward,span)
      },(u,v)=>color.clone().multiplyScalar(.716+.34*v+.046*cos(u*TAU))
        .lerp(sunTip,.62*sun*smooth(.43,.87,v+(u-.5)*shift)))
      leaves.mark(0,k,.77+.676*rng())
      // The two central samples of the three-wide sheet are at ±1/3.
      const bud=start.clone().addScaledVector(outward,r*(.416-.258/9))
      if(i%3===1)seeds.push(bud)
      if(i===2||i===5||i===n-1){
        const elbow=p.clone().lerp(bud,.53).addScaledVector(side,r*.112)
        limb([p,elbow,bud],[.053*r,.036*r,.006*r],4,3,1)
        for(let j=0;j<5;j++){
          const k=a+j*2.4
          const reach=r*(.237+.158*rng())
          if(j<3)blade(bud,k,min(.472,reach),.21+.36*cos(k*4),green||j%2?0:1)
        }
      }
    }
  }

  // The laurel's four-lobed sails grow out sideways. The long tips sweep
  // downwind in a single arc, quite different from the plum's short spurs.
  function sails(p:T.Vector3,scale:number,phase:number){
    for(let i=0;i<5;i++){
      const a=phase+i*2.4
      const len=scale*(.926+.6*rng())
      const start=offset(p,a,.12*scale,.097*scale)
      const side=V(-sin(a),0,cos(a))
      const hue=col(i%3?0xfff9e2:0xe3fff0)
      leaves.sheet(3,5,(u,v)=>{
        const s=u*2-1
        const center=offset(start,a,.62*len*v,len*(v*1.08+.17*sin(PI*v)))
        center.x-=.953*len*v*v
        return center.addScaledVector(side,s*.485*len)
      },(u,v)=>col(0xe77758).lerp(hue,smooth(.22,.74,v+.08*cos(u*TAU))))
      leaves.mark(0,feather,2.33)
    }
  }

  b.block(x,z,radius*.94)
  const toeStart=wood.count
  const n=8
  const trunkStart=leaves.count
  for(let i=0;i<n;i++){
    const a=i*TAU/n+.25*rng()
    const length=radius*(1.69+.621*rng())
    const toe=(k:number,y:number)=>{
      const v=offset(base,a,length*k,0,.22*radius*sin(PI*k))
      v.y=w.ground(v.x,v.z)+y*radius
      return v
    }
    const root=limb([base.clone().addScaledVector(up,radius*(.94+.79*rng())),
      toe(.362,.479),toe(.681,.098),toe(1,-.145)],
      [radius*.396,radius*.318,radius*.15,.022],7,7,1)
    if(i%2===0){
      const p=root.getPoint(.6)
      for(let j=0;j<7;j++)blade(p,j*2.4,radius*(.452+.396*rng()),.24+.68*rng(),0)
    }
  }
  const foot=(k:number,side:number,turn:number)=>V(x+lean*k*(1.164+.875*sin(PI*k))+side*radius,
    base.y+h*k,z+(turn+.213*sin(k*TAU+x))*radius)
  const trunk=limb([foot(-.04,0,0),foot(.132,-.16,.164),foot(.28,-.31,-.171),
    foot(.398,.122,-.296),foot(.498,.201,-.18),foot(.66,-.268,-.494),
    foot(.826,-.176,-.971),foot(.97,-.14,-1.086)],
    [1.22,.841,.709,.648,.583,.341,.254,.071].map(k=>k*radius),
    small?19:tall?28:22,tall?26:19)
  const knee=trunk.getPoint(.174)
  if(distance(knee.x,knee.z)>9.29+radius*.74&&hypot(x-knee.x,z-knee.z)>.226*radius)
    b.block(knee.x,knee.z,radius*.74)
  const branches=wood.count,florets=leaves.count
  const phase=rng()*TAU
  const boughs=tall?8:6
  for(let i=0;i<boughs;i++){
    const j=i/boughs
    const a=i===0?-PI*.5+lean*.136:phase+i*2.4
    const mark=.394+j*.493+.038*rng()
    const joint=trunk.getPoint(mark)
    const reach=r*(1.08-.39*j)*(.829+.244*rng())*(i===0?1.24:1)
    const aim=offset(joint,a,reach,0)
    const needsArch=tall?1-smooth(8.3,11.13,distance(aim.x,aim.z)):0
    let rise=h*((kind===laurel?.302:.248)+.073*rng()+.116*(i===0?1:0))
    rise+=needsArch*max(0,12.54+r*.438-joint.y-rise)
    const size=radius*(.42-.218*j)
    const tip=(t:number,k:number,s:number)=>{
      // The wind holds the long arms over the trail almost upright until
      // they have cleared the roof. A broad elbow then unfurls outwards.
      const elbow=smooth(.17,.983,t)
      const p=offset(joint,a,reach*t*mix(1,.518+.482*elbow,needsArch),
        rise*(k+.106*needsArch*sin(PI*min(k,1))),reach*s)
      if(!tall)p.z+=1.042*max(0,9.74-distance(p.x,p.z))
      return p
    }
    const elbow=tip(.423,.742,.061)
    const end=tip(1,.926+.219*rng(),-.139)
    const bow=limb([joint,tip(.184,.364,-.032),elbow,
      tip(.56,.798,.014),tip(.786,.813,-.16),end],
      [size,size*.752,size*.6,size*.57,size*.292,.026],tall?9:7,10)
    const second=tip(.873,1.143,.359)
    const spur=limb([bow.getPoint(.431),tip(.54,.894,.107),
      tip(.68,.952,.303),second],[.511*size,.326*size,.191*size,.02],6,5)
    const rad=r*(.334+.061*rng())*(1-.23*j)
    crown(end,rad,a,j)
    crown(second,rad*.89,a+2.67,j+.083)
    if(i%2===0){
      const root=spur.getPoint(.382)
      const mid=tip(.413,1.043,.223)
      limb([root,mid],[.076*radius,.028],5,3,1)
      crown(mid,rad*1.05,a-.43,j+.1)
    }
    if(i===0||i===1||i===3||i===5){
      const q=bow.getPoint(.618)
      if(distance(q.x,q.z)>8.94)tangle(q,radius*(1.07+.37*rng()),a)
      if(tall&&i!==3)holes.push(q)
    }
    if(i===0||kind===laurel&&i%3===2){
      sails(second,rad*.835,a)
    }
  }
  const tip=trunk.getPoint(1)
  crown(tip,r*.396,phase,.99)
  if(kind===laurel)sails(tip,r*.471,phase)
  if(tall){
    // The paired climbers wrap in opposite arcs, following the trunk's
    // changing slope rather than intersecting the air between its bends.
    for(let i=0;i<2;i++){
      const run=[]
      for(let j=0;j<=22;j++){
        const k=j/22
        const point=trunk.getPoint(.06+.547*k)
        const a=phase+8.66*k+2.89*i+.33*sin(x+14*k)
        const v=offset(point,a,radius*(.926-.437*k),.013)
        run.push(v)
        if(j%2===0){
          const scale=radius*(.418+.263*rng())*(.82+.227*sin(j*4))
          for(let m=0;m<6;m++)blade(v,a+m*2.4,scale*(1+.23*cos(m*2.26)),.39+.47*cos(a+2.4*m),m===2?1:0)
          if(j%6===0&&j>1)lantern(v,radius*.85,a)
        }
      }
      limb(run,[.084*radius,.052*radius,.022*radius],6,33,1,true)
    }
  }
  // Overhead branches rise clear of the moving house. Match the bend on
  // both sides of every graft, including the foliage and blossom emitters.
  function trim(x:number,y:number,z:number){
    const d=distance(x,z)
    if(y>13.48||d>9.14)return z
    const t=max(0,9.14-d)
    return z+(1-smooth(11.73,13.48,y))*min(.323*t*t,t)*1.25
  }
  function room(position:number[],start:number,branch:number){
    for(let i=start;i<position.length/3;i++){
      const j=3*i
      const x=position[j]=clamp(position[j],19.43,71.57),z=position[j+2]
      if(i<branch)continue
      position[j+2]=trim(x,position[j+1],z)
    }
  }
  room(wood.pos,toeStart,branches)
  room(leaves.pos,trunkStart,florets)
  for(const p of [...seeds.slice(firstSeed),...holes.slice(firstHole)])p.z=trim(p.x,p.y,p.z)

  // Sparse sprays cluster at forks and in moist pockets between the roots.
  // Leave the seaward side open to expose the ridges of the trunk.
  const fleck=random(Math.round(x*233))
  if(tall){
    for(let j=0;j<4;j++){
      const a=-1.57+.971*sin(x+j*2.41)
      const k=.175+j*.088+.036*fleck()
      const center=trunk.getPoint(k)
      const q=offset(center,a,radius*(1.13-.567*k),.06)
      const s=radius*(.66+.193*fleck())
      limb([center,q],[s*.123,.029],5,3,1,true)
      for(let i=0;i<8;i++){
        const theta=a+1.58*cos(i*2.4)
        blade(q,theta,s*(.525+.537*fleck()),.925*sin(theta+a*4),0,i%3===0?1:2)
      }
      const end=offset(q,a,s*.392,s*.249)
      limb([q,end],[.028,.016],4,2,1,true)
      orchid(end,a,s*.426,1)
      if(j===0||j===3)lantern(q,s*1.28,a,2)
    }
  }
  for(let j=0;j<(tall?14:6);j++){
    const a=phase+j*2.4
    const p=offset(base,a,radius*(1.14+1.14*fleck()),0)
    if(distance(p.x,p.z)<9.8||p.x<20||p.x>71)continue
    p.y=w.ground(p.x,p.z)-.046
    const s=radius*(.376+.384*fleck())
    for(let i=0;i<7;i++)blade(p,i*2.4,s*(.612+.58*fleck()),.36+.647*fleck(),0)
    if(j%4===0&&tall){
      const tip=offset(p,a,s*.318,s*.898)
      limb([p,tip],[.026,.018],4,3,2,true)
      orchid(tip,a,s*.386)
    }
  }
}


// Both the seed and the soft glow immediately around it share one arc.
const flight=`
  float age=fract(start.w+clock*flutter.y);
  float phase=clock*2.67+flutter.z*12.;
  float gust=gustAt(start.xyz);
  vec3 p=start.xyz;
  float lift=.371*sin(8.*age+phase*.714)+.174*gust;
  p.z-=age*(5.481+6.71*flutter.w)+.62*sin(phase*.56);
  p.x-=age*(1.26+4.12*flutter.z)+.814*sin(phase*.339);
  p.y-=age*(start.y-1.36)-lift;
  float s=smoothstep(19.2,22.3,p.x)*(1.-smoothstep(68.3,71.8,p.x));
  s*=smoothstep(.01,.19,age)*(1.-smoothstep(.75,.996,age));
`
// A seed spirals away from its cup, then opens and glides. Each twin sail
// rolls around its own axis before the next gust carries it down the road.
function falling(seeds:T.Vector3[],wind:Wind,small:boolean){
  const wing=new Draw(),rng=random(2653)
  for(const s of [-1,1]){
    wing.sheet(2,3,(u,v)=>V(s*v,.176*sin(v*PI)+.071*u*u,(2*u-1)*.479*sin(v*PI)+.307*v),
      (u,v)=>col(0xff7f61).lerp(col(0xffeed7),.37*v+.35*u+.194))
  }
  const g=new T.InstancedBufferGeometry()
  g.setIndex(wing.indices)
  g.setAttribute('position',new T.Float32BufferAttribute(wing.pos,3))
  g.setAttribute('color',new T.Float32BufferAttribute(wing.colors,3))
  const start=[],flutter=[]
  for(let i=0;i<seeds.length;i++){
    if(small&&i%2)continue
    const p=seeds[i]
    start.push(clamp(p.x,19.41,71.23),p.y,p.z,rng())
    flutter.push(.046+.086*rng(),.056+.078*rng(),rng(),rng())
  }
  g.instanceCount=start.length/4
  g.setAttribute('start',new T.InstancedBufferAttribute(new Float32Array(start),4))
  g.setAttribute('flutter',new T.InstancedBufferAttribute(new Float32Array(flutter),4))
  g.boundingSphere=new T.Sphere(V(46,9,13),31)
  const m=new T.ShaderMaterial({
    vertexColors:true,side:T.DoubleSide,uniforms:{...wind},
    vertexShader:`
      ${atmosphere}
      uniform float clock;
      attribute vec4 start,flutter;
      varying vec3 tint;
      ${gust}
      void main(){
        ${flight}
        s*=smoothstep(.48,1.69,distance(cameraPosition,p));
        float spin=phase*.525+1.46*gust;
        vec3 side=vec3(cos(spin),.55*sin(1.6*spin),sin(spin));
        vec3 axis=normalize(cross(side,vec3(0.,1.,0.)));
        vec3 body=side*position.x+axis*position.z;
        body.y+=position.y+.36*abs(position.x)*sin(phase*2.);
        p+=body*s*flutter.x;
        tint=color*mix(vec3(1.35,1.42,1.58),vec3(1.37,.424,.93),flutter.z);
        tint+=vec3(.329,.148,.057)*smoothstep(.41,.92,gust);
        tint=mix(tint,tint*vec3(.258,.481,.833)+vec3(.318,.155,.131),nightAmount());
        gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
      }`,
    fragmentShader:`
      varying vec3 tint;
      void main(){
        gl_FragColor=vec4(tint,1.);
        #include <colorspace_fragment>
      }`
  })
  const mesh=new T.Mesh(g,m)
  mesh.name='Drifting silk seeds'
  const pollen=new T.BufferGeometry()
  const keys=new T.InterleavedBuffer(new Float32Array(start),4)
  pollen.setAttribute('position',new T.InterleavedBufferAttribute(keys,3,0))
  pollen.setAttribute('time',new T.InterleavedBufferAttribute(keys,1,3))
  pollen.setAttribute('flutter',new T.Float32BufferAttribute(flutter,4))
  pollen.boundingSphere=g.boundingSphere
  const points=new T.Points(pollen,new T.ShaderMaterial({
    uniforms:{...wind},depthWrite:false,transparent:true,blending:T.AdditiveBlending,
    vertexShader:`
      ${atmosphere}
      uniform float clock;
      attribute float time;
      attribute vec4 flutter;
      varying vec4 tint;
      ${gust}
      void main(){
        vec4 start=vec4(position,time);
        ${flight}
        vec4 mv=modelViewMatrix*vec4(p,1.);
        float night=nightAmount();
        float blink=.39+.61*smoothstep(-.24,.95,sin(phase+gust*2.1));
        float size=flutter.x*projectionMatrix[1][1]*672./max(.42,-mv.z);
        gl_PointSize=clamp(size*(.81+blink),1.,64.);
        gl_Position=projectionMatrix*mv;
        tint=vec4(mix(vec3(1.,.85,.494),vec3(1.,.436,.369),flutter.w),
          (.263+.771*night)*s*blink*smoothstep(.48,1.66,-mv.z));
      }`,
    fragmentShader:`
      varying vec4 tint;
      void main(){
        vec2 p=2.*gl_PointCoord-1.;
        float f=pow(max(0.,1.-length(p)),2.71);
        gl_FragColor=vec4(tint.rgb,tint.a*f);
        #include <colorspace_fragment>
      }`
  }))
  points.name='Silk lanterns'
  points.renderOrder=3
  const group=new T.Group()
  group.add(mesh,points)
  return group
}

// Ribbons of illuminated pollen, oriented along the moving sunlight. The
// front, foot and edges dissolve separately so the shaft has no solid end.
function shafts(holes:T.Vector3[],wind:Wind){
  const d=new Draw(),rng=random(81345)
  for(const p of holes){
    const k=1+rng()
    for(let j=0;j<3;j++){
      const start=offset(p,1.35,(j-1)*.47,.65,-.43*j)
      const seed=new T.Color(j===0?.633:.104+.096*rng(),k*.56,j)
      d.sheet(1,1,()=>start,seed)
    }
  }
  const g=d.geometry()
  g.boundingSphere=new T.Sphere(V(48,8,14),32)
  const m=new T.ShaderMaterial({
    vertexColors:true,uniforms:{...wind},side:T.DoubleSide,
    depthWrite:false,transparent:true,blending:T.AdditiveBlending,forceSinglePass:true,
    vertexShader:`
      ${atmosphere}
      uniform vec3 light;
      uniform float clock;
      varying vec2 silk;
      varying vec4 tint;
      ${gust}
      void main(){
        silk=uv;
        vec3 along=cameraPosition-position;
        vec3 lateral=normalize(cross(light,along));
        float fade=(1.-smoothstep(24.,49.,length(along)))*smoothstep(2.,5.,length(along));
        float phase=.81+.18*gustAt(position);
        float len=min(12.,(position.y-2.51)/light.y);
        float reach=color.r*(.57+uv.y*.719)*phase;
        vec3 p=position-len*light*uv.y+lateral*reach*(uv.x*2.-1.);
        float noon=1.-nightAmount();
        vec3 warm=mix(vec3(1.,.881,.471),vec3(1.,.469,.169),sunsetAmount());
        tint=vec4(mix(vec3(.218,.617,.932),warm,noon),
          fade*(.058+.072*noon)*color.g*phase);
        gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
      }`,
    fragmentShader:`
      varying vec2 silk;
      varying vec4 tint;
      void main(){
        float f=smoothstep(.0,.18,silk.y)*(1.-smoothstep(.29,.991,silk.y));
        float w=1.-smoothstep(.042,.978,abs(2.*silk.x-1.));
        gl_FragColor=vec4(tint.rgb,tint.a*f*w);
        #include <colorspace_fragment>
      }`
  })
  const mesh=new T.Mesh(g,m)
  mesh.renderOrder=2
  mesh.name='Shafts through the laurel'
  return mesh
}

export function windwood(w:World,bounds:Boundaries,art:Art,small:boolean):Update{
  const wind={clock:{value:0},uHour:skyPhase,light:{value:lightDirection}}
  const distance=shoulder()
  const root=at(w.root)
  root.name='Windwood'
  const leaves=flowersMaterial(blocks(art,small),art,wind,small)
  const bark=barkMaterial()
  const seeds:T.Vector3[]=[],holes:T.Vector3[]=[]
  function thicket(name:string,sites:Site[]){
    const group=at(root)
    group.name=name
    const x=sites[1][0],z=sites[1][1]
    const wood=new Layer(),leaf=new Layer()
    for(const s of sites){
      if(!w.clear(s[0],s[1],s[2]*.092))continue
      makeTree(w,bounds,wood,leaf,s,distance,seeds,holes,small)
    }
    const limbs=wood.mesh(group,bark,'Twisted heartwood')
    const flowers=leaf.mesh(group,leaves,'Winged branches')
    let tier=-1
    return (eye:T.Vector3)=>{
      const d=hypot(eye.x-x,eye.z-z)
      const next=Math.round(steps*(clamp((48-d)/18)+clamp(((small?22:26)-d)/12)))
      if(next!==tier){
        tier=next
        flowers(tier)
        limbs(tier)
      }
    }
  }
  const west=thicket('Silk plum gate',[
    [23.48,23.2,6.79,3.26,laurel,.836],
    [25.51,29.17,11.82,5.13,plum,1.236],
  ])
  const middle=thicket('Almond arch',[
    [48.55,41.81,8.91,4.07,laurel,-.97],
    [51.52,39.16,12.14,5.16,almond,-1.28],
  ])
  const east=thicket('Morning bells',[
    [62.78,20.54,9.34,4.84,laurel,1.063],
    [66.4,17.2,9.13,4.28,plum,-.612],
  ])
  const petals=falling(seeds,wind,small)
  const rays=shafts(holes,wind)
  root.add(petals,rays)
  return (t,_,eye)=>{
    wind.clock.value=t
    west(eye)
    middle(eye)
    east(eye)
    petals.visible=rays.visible=hypot(eye.x-45,eye.z-25)<59
  }
}
