import * as T from 'three'
import {Draw,V,col,tint} from './shape.ts'
import {skyPhase} from './atmosphere.ts'
import {clamp,smooth,TAU} from './math.ts'

const {abs,sqrt,max,min,exp,sin,cos,round}=Math
const bulb=(x:number,y:number)=>exp(-x*x-y*y)
export type Course=[number,number]
export type Lining={board:T.Mesh,side:number,courses:Course[]}

/**
 * Pigment and lantern light are separate glazes on the inner boards.
 * Both are indexed in metres on the moving house. UV0 still belongs to the
 * wood fibres, including on the seams. An outer board has no UV1 projection
 * and samples a neutral patch. The graining and real directional shadows
 * therefore survive outdoors, at the threshold and on the back of the stair.
 */
export function lightShell(panels:Lining[]){
  // Four walls and the floor share two uploads. The padded gutter between
  // pages keeps linear filtering local even on the thinnest edge boards.
  const nx=192,width=nx+32,strip=128+16,height=4*strip+192+16
  const wash=new Uint8Array(width*height*4).fill(255),lantern=new Uint8Array(wash.length)
  for(const {board,side,courses} of panels){
    const g=board.geometry,p=g.getAttribute('position'),uv=new Float32Array(p.count*2)
    const deck=side===4,stern=side===0,bow=side===2
    const ny=deck?192:128,offset=side*strip
    const low=deck?-2.58:-.08,span=deck?5.96:stern||bow?4.97:3.48
    // Only the uninterrupted inside surfaces receive a projection. No
    // triangle interpolates between projected and unprojected UVs.
    for(const [a,b] of courses)for(let i=a;i<b;i++){
      uv[2*i]=(16+nx*(.5+p.getX(i)/5.6))/width
      uv[2*i+1]=(offset+8+ny*((deck?p.getZ(i):p.getY(i))-low)/span)/height
    }
    g.setAttribute('uv1',new T.BufferAttribute(uv,2))
    for(let j=0;j<ny+16;j++)for(let i=8;i<width;i++){
      const x=5.6*((i-15.5)/nx-.5),a=abs(x),y=low+span*(j-7.5)/ny
      let shade:number,heat:number,pearl=0
      if(deck){
        const edge=min(2.54-a,2.19+y,max(2.18-y,.84-a))
        const room=smooth(-2.48,-2.14,y)*smooth(2.37,2.06,y)*smooth(2.72,2.51,a)
        const radius=sqrt(x*x+(y+1.749)**2)
        const shadow=.73+.21*smooth(.05,1.07,edge)-.36*exp(-abs(edge)*7)
        const stem=.82*smooth(.51,.26,radius)
        shade=1-room*(1-shadow+stem)
        heat=.51*bulb((a-1.94)/.79,(y+1.25)/.98)*room
        pearl=.84*bulb(x/.62,(y+1.71)/.68)*room
      }else{
        const gable=bow||stern
        const r=stern?.978:bow?1.967:.787,h=stern?1.288:bow?1.591:1.505
        const oy=stern?max(0,y-h):y-h
        const rY=bow?1.097:r,n=sqrt((x/r)**2+(oy/rY)**2)
        // Signed distance to an ellipse, scaled by the local normal.
        const d=(n-1)*n/max(.01,sqrt((x/(r*r))**2+(oy/(rY*rY))**2))
        const edge=min((gable?2.57:2.22)-a,y)
        const jamb=exp(-abs(d-.085)*7.5)
        const beam=exp(-abs(y-2.45)*6.8)
        const body=bulb(x/2.42,(y-1.29)/1.41)
        const base=.48+.41*body+.11*smooth(.04,.49,edge)
        shade=(base-.37*jamb-.16*beam-.24*exp(-abs(edge)*7.4))*(1-.43*smooth(2.31,3.4,y))
        // Warm spots below the two swinging husks and softer bounce off
        // the floor. Faint scallops follow the shadows of their cane ribs.
        const u=bow?a-2:stern?a-1.81:side===1?x-1.32:x+1.32
        const v=y-1.94,broad=bulb(u/.82,(v+.23)/.91)
        const spot=bulb(u/.49,v/.48)
        const lobe=.93+.07*sin(24*u/(1+abs(v))+.7*v)
        heat=stern?.21*broad:(.63*broad+.44*spot)*lobe
        heat*=1-.56*jamb-.28*beam
        if(bow)pearl=.74*bulb(x/.7,(y-.59)/.54)
        shade+=.15*heat
        if(stern){
          // Diffuse contact under the hook, the reed basket and drying
          // flowers. The shadows of their thin straps remain directional.
          const dx=x-(x>0?1.727:-1.663)
          const peg=bulb(dx/.091,(y-2.046)/.109)
          const load=bulb(dx/.279,(y-(x>0?1.534:1.681))/.246)
          shade*=1-.46*peg-.61*load
          heat*=1-.76*load
        }
      }
      const k=4*(i+(j+offset)*width),q=clamp(shade,.12,1)
      wash[k]=255*q
      wash[k+1]=255*clamp(q+.044*(1-q)-.096*heat)
      wash[k+2]=255*clamp(q+.53*(1-q)-.218*heat)
      lantern[k]=255*clamp(heat+.051*pearl)
      lantern[k+1]=255*clamp(.391*heat+.381*pearl)
      lantern[k+2]=255*clamp(.063*heat+.396*pearl)
      lantern[k+3]=255
    }
  }
  const texture=(data:Uint8Array)=>{
    const page=new T.DataTexture(data,width,height)
    page.channel=1
    page.minFilter=page.magFilter=T.LinearFilter
    // The narrowest falloff still covers several pixels and all detail is
    // hidden well before mip levels could mix outside with inside.
    page.needsUpdate=true
    return page
  }
  const map=texture(wash),emissiveMap=texture(lantern)
  const glow=new T.Color(0,0,0)
  for(const {board} of panels){
    const mat=board.material as T.MeshLambertMaterial
    mat.map=map
    mat.emissiveMap=emissiveMap
    mat.emissive=glow
  }
  return glow
}

export function tendLight(glow:T.Color,t:number){
  const heat=.149+.128*smooth(.2,.92,skyPhase.value)
  // Slow variations in paper transmission, never a per-frame noise sample.
  const value=heat*(1+.018*sin(t*1.7)+.011*sin(t*2.21))
  glow.setRGB(value,value*.88,value*.78)
}

// A single half-leaf of dyed bast. The UV folds back at the spine of
// each crease and repeats at the ten steelwood ribs of the lantern.
function bast(){
  const w=64,h=256,paper=new Uint8Array(w*h*4)
  const core=col(0xfff4b4),warm=col(0xffb337),skin=col(0xd55224),scroll=col(0x87352d)
  for(let j=0;j<h;j++)for(let i=0;i<w;i++){
    const u=(i+.5)/w,v=(j+.5)/h,k=4*(i+j*w),r=abs(2*v-1)
    const edge=smooth(.56,.99,r),vine=abs(r-.751+.163*(1-cos(u*2.57)))
    const crease=.06*cos(17*u+sin(v*21))+.08*sin(33*v+3*u)
    const wash=core.clone().lerp(warm,clamp(.78*r**1.6+.26*u*u+.27*crease))
      .lerp(skin,edge*.93).lerp(scroll,.72*smooth(.028,.006,vine))
    // Wax-resist pinholes and one little opal at either end of the reed.
    if(bulb(u/.172,(r-.563)/.071)>.43||bulb((u-.54)/.118,(r-.746)/.045)>.4)wash.lerp(core,.81)
    if(abs(r-.891)<.015)wash.lerp(core,.65)
    wash.multiplyScalar(.978+.052*cos(u*6.1)+.018*sin(v*363+1.48*u)+.015*sin(u*131+.45*v))
    paper[k]=round(255*clamp(wash.r))
    paper[k+1]=round(255*clamp(wash.g))
    paper[k+2]=round(255*clamp(wash.b))
    paper[k+3]=255
  }
  const page=new T.DataTexture(paper,w,h)
  page.magFilter=T.LinearFilter
  page.minFilter=T.LinearMipmapLinearFilter
  page.generateMipmaps=true
  page.needsUpdate=true
  return page
}

function continuation(geo:T.BufferGeometry){
  const draw=new Draw()
  draw.pos=Array.from(geo.getAttribute('position').array)
  draw.colors=Array.from(geo.getAttribute('color').array)
  draw.uv=Array.from(geo.getAttribute('uv').array)
  draw.indices=Array.from(geo.index!.array)
  return draw
}

function ferrules(cage:T.Mesh,y:number){
  const geo=cage.geometry,draw=continuation(geo),up=V(0,1,0)
  const gilt=(u:number,v:number)=>tint(0xffb13d,.77+.41*cos(u*TAU*3-.83)+.26*sin(v*TAU))
  for(const s of [-1,1]){
    draw.ring([0,y+s*.191,0],up,.096,.008,0x662d29,30,6)
    draw.ring([0,y+s*.222,0],up,.062,.006,gilt,24,5)
    draw.ring([0,y+s*.239,0],up,.038,.007,0x288279,20,5)
    for(let n=0;n<10;n++){
      const a=TAU*(n+.5)/10
      draw.stroke([[.102*sin(a),y+s*.175,.102*cos(a)],[.094*sin(a),y+s*.199,.094*cos(a)],
        [.061*sin(a),y+s*.22,.061*cos(a)]],[.007,.01,.003],gilt,5,3)
    }
  }
  // Both pendants stay on the original damped hinge. The lowest point
  // and sweep radius stay inside the original lamp envelope.
  draw.ring([0,y-.339,0],up,.031,.005,gilt,14,5)
  draw.ring([0,y-.294,0],up,.009,.004,0xffae45,10,5)
  draw.ring([0,y+.274,0],up,.013,.004,gilt,10,5)
  cage.geometry=draw.geometry()
  geo.dispose()
}

export function dressLamps(room:T.Group){
  const map=bast()
  room.traverse(light=>{
    if(!(light instanceof T.Mesh)||light.name!=='Husk lantern'||!light.parent)return
    const y=light.parent.children.find(o=>o instanceof T.Sprite)?.position.y
    const cage=light.parent.getObjectByName('Wick cage')
    if(y===undefined||!(cage instanceof T.Mesh))return
    const g=light.geometry,p=g.getAttribute('position'),uv=g.getAttribute('uv'),c=g.getAttribute('color')
    for(let i=0;i<uv.count;i++){
      const x=uv.getX(i)*10,u=2*abs(x-round(x)),v=(p.getY(i)-y+.167)/.334
      const l=.84+.24*sin(Math.PI*v)+.055*cos(Math.PI*u)
      uv.setXY(i,u,v)
      c.setXYZ(i,l,l,l)
    }
    light.material.map=map
    ferrules(cage,y)
  })
}

/** The seed inside each moving bell hangs from the actual calyx.
 * Recover the ring centres from the brasswork as drawn, so a droplet
 * follows the existing pendulum, including the two extended windward
 * sockets. Fluted skirts share one strip of warm transmitted colour. */
export function chimeLight(fittings:T.Group,glow:T.Color){
  const heat=new Uint8Array(64*4)
  for(let j=0;j<64;j++){
    const t=j/63
    heat[j*4]=255*t
    heat[j*4+1]=255*t*(.329+.252*t)
    heat[j*4+2]=255*t*t*.167
    heat[j*4+3]=255
  }
  const map=new T.DataTexture(heat,64,1)
  map.magFilter=map.minFilter=T.LinearFilter
  map.channel=1
  map.needsUpdate=true
  for(const swivel of fittings.children){
    if(!(swivel instanceof T.Group))continue
    for(const bell of swivel.children){
      if(!(bell instanceof T.Mesh)||!(bell.material instanceof T.MeshLambertMaterial))continue
      const geo=bell.geometry,p=geo.getAttribute('position'),uv=geo.getAttribute('uv')
      const masks=new Float32Array(p.count),draw=continuation(geo),up=V(0,1,0)
      let found=0
      for(let i=0;i+247<p.count;i++){
        // The 30 by 7 folded calyx can be isolated without knowing the
        // construction order, string length or the height of the eave.
        if(uv.getX(i)!==0||uv.getY(i)!==0||abs(uv.getX(i+1)*30-1)>.001||
           abs(uv.getY(i+31)*7-1)>.001||uv.getY(i+247)!==1)continue
        const pin=V()
        for(let j=0;j<30;j++)pin.add(V().fromBufferAttribute(p,i+j))
        pin.multiplyScalar(1/30)
        const r=(pin.y-p.getY(i+247))/1.32
        if(!(r>.08&&r<.23))continue
        const end=pin.clone().addScaledVector(up,-1.424*r)
        draw.stroke([pin,end],[.008,.005,.008],0x9f4a2d,6,2)
        draw.ring(pin.clone().addScaledVector(up,.022),up,.057,.007,0xffcf71,12,5)
        for(let k=i;k<i+248;k++){
          const v=uv.getY(k),u=uv.getX(k)
          masks[k]=(.168+.765*smooth(.062,.84,v))*(.85+.146*cos(9*TAU*u))
          const warm=.766+.176*cos(TAU*u)+.19*v
          draw.colors[k*3+1]*=warm
          draw.colors[k*3+2]*=warm*.86
        }
        for(let k=0;k<p.count;k++){
          // Clamp to the enclosed drop. The narrowest bell skirt lies
          // beyond this radius and keeps its own radial falloff.
          if(k>=i&&k<i+248)continue
          if(abs(p.getY(k)-end.y)<.081&&abs(p.getX(k)-end.x)<.055&&abs(p.getZ(k)-end.z)<.055)
            masks[k]=.943
        }
        found++
        i+=247
      }
      if(!found)continue
      const page=new Float32Array(draw.count*2)
      masks.forEach((v,i)=>page[i*2]=v)
      bell.geometry=draw.geometry()
      bell.geometry.setAttribute('uv1',new T.BufferAttribute(page,2))
      bell.material.emissiveMap=map
      bell.material.emissive=glow
      bell.material.emissiveIntensity=2.94
      bell.name='Hanging husks'
      geo.dispose()
    }
  }
}
