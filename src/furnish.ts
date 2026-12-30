import * as T from 'three'
import {lightDirection,skyPhase} from './atmosphere.ts'
import {headPoint,portraitID} from './headshape.ts'
import {TAU,smooth} from './math.ts'
import {mm,pivot} from './surface.ts'
import {Draw,V,col,type Hue} from './shape.ts'
import {penumbra} from './shade.ts'
import type {Look} from './recipe.ts'

type Point=T.Vector3
type Study={value:number}
const {sin,cos,PI,abs,pow}=Math
const gold=0xe5a04e,horn=0x452328
const paper=(x:number,y:number,z:number)=>V(x,pivot[1]-y,z-pivot[2])
const moved=(p:Point,n:Point,d:number)=>p.clone().addScaledVector(n,d)
function axes(n:Point){
  const u=V(n.z,0,-n.x).normalize(),v=V().crossVectors(n,u)
  return [u,v]
}

// Work in the same elevations as the head. Weld the poles and the final
// seam on every hoop, bezel and bead, even on the small hinge rivets.
class Bench extends Draw {
  finish:number[]=[]
  kind=0 // acetate, gold, enamel, silk
  add(p:Point,c:Hue,u=0,v=0){
    this.finish.push(this.kind)
    return super.add(p.clone().multiplyScalar(mm),c,u,v)
  }
  geometry(){
    const g=super.geometry()
    g.setAttribute('finish',new T.Float32BufferAttribute(this.finish,1))
    return g
  }
  join(a:number[],b:number[]){
    for(let i=0,n=Math.max(a.length,b.length);i<n;i++){
      const j=(i+1)%n
      if(a.length===1)this.indices.push(a[0],b[j],b[i])
      else if(b.length===1)this.indices.push(a[i],a[j],b[0])
      else this.quad(a[i],a[j],b[j],b[i])
    }
  }
  bead(center:Point,w:number,h:number,r:number,paint:Hue,n=V(0,0,1),steps=12){
    const [x,y]=axes(n),m=Math.ceil(.66*steps)
    let row=[this.add(moved(center,y,-h),paint)]
    for(let j=1;j<m;j++){
      const b=PI*(j/m-.5)
      const band=Array.from({length:steps},(_,i)=>{
        const a=i*TAU/steps
        return this.add(moved(center,y,h*sin(b)).addScaledVector(x,w*cos(b)*sin(a))
          .addScaledVector(n,r*cos(b)*cos(a)),paint)
      })
      this.join(row,band)
      row=band
    }
    this.join(row,[this.add(moved(center,y,h),paint)])
  }
  hoop(spine:(a:number)=>Point,normal:Point,radius:(a:number)=>number,paint:(a:number)=>Hue,
    segments=64,sides=10,depth=1){
    const path=Array.from({length:segments},(_,i)=>spine(i*TAU/segments))
    const rings=path.map((p,i)=>{
      const a=i*TAU/segments,r=radius(a)
      const t=path[(i+1)%segments].clone().sub(path[(i+segments-1)%segments]).normalize()
      const across=V().crossVectors(t,normal).normalize()
      const out=V().crossVectors(across,t)
      const c=paint(a)
      return Array.from({length:sides},(_,k)=>{
        const b=k*TAU/sides
        return this.add(moved(p,out,depth*r*cos(b)).addScaledVector(across,r*sin(b)),c)
      })
    })
    rings.forEach((row,i)=>this.join(row,rings[(i+1)%segments]))
  }
}

/** Rolled panto front. The orbit positions the frame as a rigid piece.
 * Only the contact points deform with the wearer's bridge and temples. */
function spectacles(d:Bench,lenses:Bench,id:number){
  const [ox,oy]=headPoint(86,425,912,id)
  const cx=86+.4*(ox-86),cy=430+.5*(oy-425)
  const z=964+.81*(headPoint(19,425,939,id)[2]-939)
  const gauge=(a:number)=>2.69+1.68*smooth(-.27,.81,sin(a))+.47*pow(cos(a),6)
  const front=(s:number,a:number,t=1)=>{
    const u=cos(a),v=sin(a)
    const x=cx+65*t*u*(1+.069*v+.058*v*v)
    const y=cy-t*(51*v*(1-.08*v+.135*u*u)+4.5*u)
    return paper(s*x,y,z-.224*(x-22)-.095*(y-cy)+8.1*(1-t*t))
  }
  for(const s of [-1,1]){
    const n=V(.224*s,-.095,1).normalize(),rim=(a:number)=>front(s,a)
    d.kind=0
    d.hoop(rim,n,gauge,a=>col(horn).lerp(col(0x8e4321),
      .11+.18*pow(sin(a*9+.4*sin(a*24)),6)+.13*cos(a*5)*cos(a*5)),72,12,1.05)
    d.kind=1
    d.hoop(a=>moved(rim(a),n,gauge(a)-.33),n,a=>1.01+.19*cos(2*a),()=>gold,72,8)
    // Seat the lens edge in the rim. Both menisci share one draw call.
    let inner=[lenses.add(front(s,0,0),0xffffff,0,0)]
    for(let i=1;i<=9;i++){
      const t=i/9
      const outer=Array.from({length:72},(_,j)=>{
        const a=-TAU*j*s/72
        return lenses.add(front(s,a,t),0xffffff,s*t*cos(a),t*sin(a))
      })
      lenses.join(inner,outer)
      inner=outer
    }
    const fix=(x:number,y:number,z:number)=>paper(...headPoint(x*s,y,z,id))
    const pad=fix(18,433,931.8)
    const side=fix(21,433,930).sub(fix(15,433,933.4))
    const inward=V(-s*side.z,.03,abs(side.x)).normalize()
    const cup=moved(pad,inward,5.9)
    d.kind=2
    d.bead(moved(pad,inward,2.6),7.1,13.6,3.4,0xe7b678,inward)
    d.kind=1
    d.bead(cup,4.8,5.6,2.3,gold,inward,10)
    d.stroke([rim(PI-.158),paper(s*23,cy-5,z-8),moved(cup,inward,5.8),cup],1.48,gold,8,10)
    // The riveted knuckle leads into a curved earpiece. The return
    // eases behind the rim of the ear instead of ending at the fringe.
    const lug=rim(.234),hinge=moved(lug,V(s,0,-.43),13)
    d.kind=0
    d.stroke([lug,moved(lug,V(s,.15,-.14),7),hinge],t=>5.4-t*1.45,horn,10,5,1.18)
    d.kind=1
    d.bead(hinge,5.3,6.6,4.7,gold,n,12)
    for(const k of [4.3,9.2])d.bead(moved(lug,V(s,.1,k===4.3?.935:.24),k),1.7,1.45,1.4,0xffda93,n,8)
    const p=fix(184.7,411,829),q=fix(187.5,408,721)
    d.stroke([hinge,paper(174*s,cy-17,899),p,q],t=>3.39-1.43*t,gold,9,19,1.2)
    d.kind=0
    d.stroke([fix(187,409,759),q,fix(185.6,406.3,681),fix(177,410,647),
      fix(166,430,612),fix(159,455,597)],t=>2.9+1.22*t,horn,9,22,1.21)
  }
  d.kind=1
  const bridge=(s:number)=>front(s,PI-.378)
  d.stroke([bridge(-1),paper(-14,cy-21,z+3),paper(0,cy-23,z+5),paper(14,cy-21,z+3),bridge(1)],
    t=>2.57+1.15*pow(2*t-1,4),gold,10,21,1.12)
}

/** Long bangs rest on the frame. Ease their ends up and over the top
 * wire, carrying the finer threads with them. Apply in bind space after
 * the groom is built or refitted, so the wind and shadow stay together. */
export function seatFringe(parent:T.Object3D,look:Look){
  if(look.accessory===2)refitPin(parent)
  if(look.accessory!==1)return
  const groom=parent.children.find(o=>o instanceof T.Mesh&&o.geometry.hasAttribute('lockInfo'))
  if(!groom)return
  const slope=(a:number,b:number,u:number)=>{
    const t=(u-a)/(b-a)
    return t<=0||t>=1?0:6*t*(1-t)/(b-a)
  }
  const axis=V(0,1,.138),grad=V(),v=V()
  const id=portraitID(look),rail=id===5||id===8?362:367
  groom.traverse(m=>{
    if(!(m instanceof T.Mesh))return
    const g=m.geometry,p=g.getAttribute('position'),n=g.getAttribute('normal'),dir=g.getAttribute('direction')
    if(!dir||!n)return
    for(let i=0;i<p.count;i++){
      if(p.getZ(i)<.062)continue
      const side=p.getX(i)/mm,x=abs(side),y=pivot[1]-p.getY(i)/mm,z=pivot[2]+p.getZ(i)/mm
      if(z<=864||x>=188||y<=319||y>=496)continue
      const top=rail+.00272*(x-97)**2
      // Approach the rail asymptotically to retain the tapered tips.
      const d=y-top+36
      if(d<=0)continue
      const a=smooth(188,157,x),b=smooth(496,446,y),c=smooth(864,914,z)
      const gain=1-Math.exp(-d/36),h=d-36*gain,lift=h*a*b*c
      p.setY(i,p.getY(i)+lift*mm)
      p.setZ(i,p.getZ(i)+lift*mm*axis.z)
      // Apply the deformation gradient to the strand tangent and its
      // inverse transpose to the normal. Untouched locks cost no rebuild.
      grad.set(Math.sign(side)*b*c*(h*slope(188,157,x)-gain*a*.00544*(x-97)),
        -a*c*(gain*b+h*slope(496,446,y)),a*b*h*slope(864,914,z))
      v.fromBufferAttribute(dir,i).addScaledVector(axis,grad.dot(v)).normalize()
      dir.setXYZ(i,v.x,v.y,v.z)
      v.fromBufferAttribute(n,i).addScaledVector(grad,-axis.dot(v)/(1+grad.dot(axis))).normalize()
      n.setXYZ(i,v.x,v.y,v.z)
    }
    p.needsUpdate=n.needsUpdate=dir.needsUpdate=true
  })
}

function drops(d:Bench,look:Look){
  const jade=col(0x169d97).lerp(col(look.eyes),.23)
  // The older short cut is also worn as the chestnut bob. Shift the
  // two backings closer to the tragus, inside its curtain of hair.
  const bob=look.hair===11||look.hair===4
  for(const s of [-1,1]){
    const lobe=paper(...headPoint(s*(bob?142:157),531,bob?726.35:716,portraitID(look)))
    const normal=V(s*.754,0,bob?1.44:.657).normalize(),stud=moved(lobe,normal,bob?3.12:2.7)
    d.kind=1
    d.bead(stud,bob?7:8.1,bob?7:8.1,bob?3.8:4.4,gold,normal,16)
    d.kind=2
    d.bead(moved(stud,normal,3.4),bob?5.4:6.1,bob?5.4:6.1,4.1,jade,normal,14)
    const n=V(s*(bob?.338:.546),0,.838).normalize(),[x,y]=axes(n)
    const link=moved(stud,normal,bob?7:6).addScaledVector(y,-9.5)
    const at=(a:number,b:number,z=0)=>moved(link,x,a).addScaledVector(y,b).addScaledVector(n,z)
    d.kind=1
    d.hoop(a=>at(0,5.7*sin(a),5.7*cos(a)),x,()=>1.54,()=>gold,22,8)
    d.hoop(a=>at(14.2*cos(a)*(1-.197*sin(a)),19.8*sin(a)-25.2),n,
      a=>1.62+.67*pow(.5-.5*sin(a),3),()=>gold,48,9)
    d.bead(at(0,-10.3),3.44,5.2,3.55,gold,n,12)
    // Thin azure tip and dark shoulder of the suspended sea-glass drop.
    d.kind=2
    let row=[d.add(at(0,-39.8),0x8bfcce)]
    for(let j=1;j<15;j++){
      const t=j/15,h=(t-.5)*PI
      const r=8*cos(h)*(1-.39*sin(h))
      const ink=jade.clone().lerp(col(0x8bfcce),pow(1-t,3)).lerp(col(0x113852),smooth(.41,.92,t))
      const band=Array.from({length:18},(_,i)=>{
        const a=TAU*i/18
        return d.add(at(r*sin(a),-25+14.8*sin(h),r*.762*cos(a)),ink)
      })
      d.join(row,band)
      row=band
    }
    d.join(row,[d.add(at(0,-10.2),0x154243)])
  }
}

/** Rest a comb against the actual locks under the flower. A curved
 * footprint rejects distant curls, long tails and the opposite temple. */
function placement(parent:T.Object3D,bare:boolean){
  const n=(bare?V(-.896,.162,.413):V(-.721,.152,.68)).normalize(),[x,y]=axes(n)
  const temple=bare?paper(-186,374,739):paper(-183,322,870)
  const hair=parent.children.find(m=>m instanceof T.Mesh&&m.geometry.hasAttribute('lockInfo'))
  const clip=bare?paper(-185.6,410.4,681):paper(-167,326,855)
  let seat=bare?5:12
  if(!bare&&hair instanceof T.Mesh){
    const p=hair.geometry.getAttribute('position'),locks=hair.geometry.getAttribute('lockInfo')
    let best=-26
    seat=best
    const v=V()
    for(let i=0;i<p.count;i++){
      if(p.getX(i)>-.055||p.getY(i)<.155||p.getZ(i)<.012)continue
      v.fromBufferAttribute(p,i).multiplyScalar(1/mm).sub(temple)
      const r2=v.dot(x)**2+v.dot(y)**2
      if(r2>=88*88)continue
      const h=v.dot(n)
      seat=Math.max(seat,h-r2/160)
      // Follow one physical lock at the centre of the comb. A separate
      // broader envelope above sets clearance for the petals.
      if(locks.getW(i)>3&&h-r2/23>best){
        best=h-r2/23
        clip.copy(temple).add(v).addScaledVector(n,-4.6)
      }
    }
  }
  return {clip,calyx:moved(temple,n,seat+(bare?12:16)),n,x,y}
}

function stem(d:Bench,clip:Point,calyx:Point,n:Point,bare=false){
  d.kind=0
  const joint=bare?paper(-202,384,708):moved(clip,n,7)
  d.stroke([clip,joint,calyx],t=>3.54+3.37*t,0x2e694d,10,10)
}

// When dragging hair controls keep the petals rigid, and bend only
// the stem to the new anchor. Its vertices come first in the batch.
const pins=new WeakMap<T.Object3D,{mesh:T.Mesh,base:Point}>()
function refitPin(parent:T.Object3D){
  const pin=pins.get(parent)
  if(!pin)return
  const {clip,calyx,n}=placement(parent,false)
  const offset=calyx.sub(pin.base)
  pin.mesh.position.copy(offset).multiplyScalar(mm)
  const d=new Bench()
  stem(d,clip.sub(offset),pin.base,n)
  const patch=d.geometry()
  for(const name of ['position','normal']){
    const dst=pin.mesh.geometry.getAttribute(name) as T.BufferAttribute
    dst.copyArray(patch.getAttribute(name).array)
    dst.needsUpdate=true
  }
  patch.dispose()
}

function bloom(d:Bench,parent:T.Object3D,look:Look){
  const bare=look.hair===7
  const {clip,calyx,n,x,y}=placement(parent,bare)
  const at=(a:number,b:number,c:number)=>moved(calyx,n,c).addScaledVector(x,a).addScaledVector(y,b)
  const radial=(a:number,r:number,h:number)=>at(r*cos(a),r*sin(a),h)
  stem(d,clip,calyx,n,bare)
  d.kind=1
  d.bead(calyx,13,13,7.2,0xae5b22,n,14)
  d.kind=3
  for(const [theta,length,width] of [[1.98,85,15.4],[2.74,78,12.6],[4.76,80,15.7]]){
    d.sheet(10,14,(u,t)=>{
      const b=2*u-1
      const w=b*(.54+width*pow(sin(PI*t),.79))
      const r=8+t*length
      const a=theta+.118*t
      return at(r*cos(a)-w*sin(a),r*sin(a)+w*cos(a),-3+38*t*t+6*sin(PI*t)-.36*abs(w))
    },(u,t)=>col(0x105856).lerp(col(0x7bb571),.74*t+.18*u).multiplyScalar(u===.5?1.36:1))
  }
  // Five overlapping, twisted petals. The angular offset keeps one
  // folded margin above its neighbour all the way to the throat.
  for(let i=0;i<5;i++){
    const a=.094+i*TAU/5
    const span=63+4.2*cos(i*4)
    d.sheet(26,17,(u,t)=>{
      const b=2*u-1
      const theta=a+.183*t+b*(.606+.128*sin(PI*t))
      const r=4.2+t*(span-12*b*b)+pow(t,4)*(1.4*sin(28*u+i)-1.9*cos(16*u+2*i))
      const fold=1.58*sin(31*u+i+2*t)+.97*cos(17*u-3*t)
      const z=2+t*(13*b+5.9*b*b+fold)+31*t*t+9*sin(PI*t)+2.7*sin(i)*t
      return radial(theta,r,z)
    },(u,t)=>{
      const b=2*u-1
      const vein=pow(.5+.5*cos(11*PI*b+.83*sin(13*u+2*t+i)),3)
      const ink=col(0x851037).lerp(col(0xf63e39),smooth(.035,.62,t))
        .lerp(col(0xffad70),smooth(.41,1,t)*(.68-.11*cos(27*u+i)))
      return ink.multiplyScalar(1-.19*vein*sin(t*PI)+.073*b)
    },undefined,true)
  }
  d.bead(at(0,0,4),9.8,9.8,7.7,0x95192f,n,14)
  const stalk=(t:number)=>at(9*t*t,12*t*t-4*t,5+47*t)
  d.stroke([stalk(0),stalk(.5),stalk(1)],t=>3.9-1.59*t,(_,t)=>col(0xc52933).lerp(col(0xffaf44),t),9,12)
  for(let i=0;i<18;i++){
    const a=2.4*i,t=.496+i*.026
    const p=stalk(t)
    const end=moved(p,x,7.1*cos(a)).addScaledVector(y,7.1*sin(a)).addScaledVector(n,3)
    d.stroke([p,end],.71,0xffaf39,5,1)
    d.bead(end,2.13,1.92,1.62,i%3?0xffc02a:0xffeb76,n,7)
  }
  for(let i=0;i<5;i++){
    const a=i*TAU/5+.3,end=at(11+5.9*cos(a),11+5.9*sin(a),59-1.5*cos(a))
    d.stroke([stalk(.965),end],1.17,0xff873e,6,1)
    d.bead(end,2.8,2.8,2.7,0xfa4537,n,9)
  }
  return calyx
}

const optics=`
varying vec3 at;
uniform float phase,study;
uniform vec3 keyDir;
vec3 sight(){
  return isOrthographic?vec3(viewMatrix[0].z,viewMatrix[1].z,viewMatrix[2].z):normalize(cameraPosition-at);
}
vec3 air(vec3 c,float light){
  float blue=smoothstep(.54,.99,phase);
  c*=mix(vec3(1.),mix(vec3(.751,.48,.667),vec3(1.14,.764,.58),light),smoothstep(.061,.47,phase));
  return mix(c,c*mix(vec3(.209,.291,.55),vec3(.39,.57,.851),light)+vec3(.003,.007,.02),blue);
}
`

function fired(study:Study){
  const m=new T.MeshPhongMaterial({vertexColors:true,side:T.DoubleSide})
  m.name='Estuary · gold and fired enamel'
  m.customProgramCacheKey=()=> 'estuary-enamel'
  m.onBeforeCompile=s=>{
    Object.assign(s.uniforms,{study,keyDir:{value:lightDirection},phase:skyPhase})
    s.vertexShader='attribute float finish; varying float coat; varying vec3 at;\n'+s.vertexShader
      .replace('#include <project_vertex>',`
        at=(modelMatrix*vec4(transformed,1.)).xyz;
        coat=finish;
        #include <project_vertex>`)
    s.fragmentShader='varying float coat;\n'+optics+s.fragmentShader
      .replace('#include <shadowmap_pars_fragment>',penumbra)
      .replace(/#include <lights_phong_fragment>[\s\S]*?#include <envmap_fragment>/,`
        vec3 n=normalize(transformNormalByInverseViewMatrix(normal,viewMatrix));
        vec3 l=normalize(keyDir),v=sight();
        float sun=islandShadow();
        float lambert=dot(l,n),value=smoothstep(-.38,.49,lambert);
        float shine=max(0.,dot(n,normalize(l+v)));
        float edge=1.-abs(dot(n,v));
        vec3 reflection=reflect(-v,n);
        float sky=smoothstep(.19,.33,reflection.y);
        vec3 tint=diffuseColor.rgb;
        vec3 lit=tint*(.48+.29*value+.27*lambert+.115*n.y);
        vec3 gleam=vec3(1.,.905,.698)*(.52*pow(shine,45.)+.71*pow(shine,166.));
        if(coat>2.5){
          // Soft backlighting through the silk folds.
          lit+=tint*(.17*edge+.31*max(-lambert,0.));
          lit+=vec3(.17,.063,.029)*pow(edge,3.);
        }else if(coat>1.5){
          lit+=tint*(.34-.41*n.y)+gleam;
          lit+=vec3(.47,.842,.86)*(.33*pow(edge,4.)+.088*sky);
        }else if(coat>.5){
          float strip=1.-smoothstep(.08,.24,abs(reflection.y+.47));
          lit=tint*(.22+.43*value+.59*sky+.36*strip+.17*n.y);
          lit+=tint*vec3(.41,.69,1.13)*smoothstep(.69,.97,reflection.y);
          lit+=gleam+vec3(.72,.42,.204)*pow(edge,4.);
        }else{
          lit+=.18*gleam+vec3(.081,.045,.031)*(.56*sky+pow(edge,3.));
        }
        vec3 clay=vec3(.62,.595,.561)*(.523+.413*lambert+.131*n.y+.13*pow(shine,12.))*(.52+.48*sun);
        vec3 outgoingLight=mix(air(lit*(.60+.40*sun),value),clay,study);`)
  }
  return m
}

// The clear meniscus reflects a narrow band of sky on its curved
// surface. No scene copy, second camera or transmission render pass.
function glass(study:Study){
  const m=new T.ShaderMaterial({
    transparent:true,depthWrite:false,side:T.DoubleSide,
    uniforms:{study,keyDir:{value:lightDirection},phase:skyPhase},
    vertexShader:`
      #include <common>
      varying vec2 disc;
      varying vec3 at,axis;
      void main(){
        disc=uv;
        axis=transformNormalByInverseViewMatrix(normalMatrix*normal,viewMatrix);
        at=(modelMatrix*vec4(position,1.)).xyz;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader:optics+`
      varying vec2 disc;
      varying vec3 axis;
      void main(){
        vec3 n=normalize(axis),v=sight();
        vec3 r=reflect(-v,n);
        float grazing=pow(clamp(1.-abs(dot(v,n)),0.,1.),3.65);
        float border=smoothstep(.64,1.,dot(disc,disc));
        float cloud=r.y-.14*r.x;
        float gleam=(1.-smoothstep(.042,.099,abs(cloud-.219)))+.72*(1.-smoothstep(.006,.029,abs(cloud-.363)));
        float glint=pow(max(0.,dot(r,normalize(keyDir))),327.);
        // A broken arc just inside the bevel. Let it slide around the
        // glass with the reflection, clear of the centre of the iris.
        float rad=length(disc);
        float band=1.-smoothstep(.006,.039+fwidth(rad),abs(rad-.876+.025*r.x));
        float arc=dot(disc,normalize(vec2(-.71,.84)+.48*r.xy));
        float edge=band*(.49*smoothstep(.78,.866,arc)+.29*smoothstep(.8,.882,-arc));
        float shine=gleam*(.068+.21*border)*smoothstep(-.25,.54,disc.y)+.26*glint+edge;
        float alpha=min(.82,.032+.069*border+.176*grazing+shine);
        vec3 tint=mix(vec3(.199,.481,.591),vec3(.907,.956,1.),smoothstep(.018,.148,shine));
        gl_FragColor=vec4(mix(air(tint,.63),vec3(.598),study),mix(alpha,.128,study));
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`
  })
  m.name='Estuary · crown glass'
  m.forceSinglePass=true
  return m
}

/** Attach to the master head after its groom, in the head's local frame.
 * These are the saved accessory IDs for the cast. */
export function furnish(parent:T.Object3D,look:Look,study:Study):void {
  const d=new Bench()
  let base:Point|undefined
  if(look.accessory===1){
    seatFringe(parent,look)
    const lenses=new Bench()
    spectacles(d,lenses,portraitID(look))
    lenses.build(parent,glass(study),false,false).name='Estuary · menisci'
  }else if(look.accessory===2)base=bloom(d,parent,look)
  else if(look.accessory===3)drops(d,look)
  else return
  const mesh=d.build(parent,fired(study))
  mesh.name='Estuary · '+['','panto spectacles','hibiscus','tidepool drops'][look.accessory]
  if(base&&look.hair!==7)pins.set(parent,{mesh,base})
}
