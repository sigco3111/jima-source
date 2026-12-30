import * as T from 'three'
import {curve} from './surface.ts'
import {smooth,mix,clamp} from './math.ts'
import type {HairDetail,HairShape} from './stormhair.ts'

const {abs,sin,cos,sqrt}=Math
type Draw=Parameters<HairDetail>[0]
type Station=[number,number,number,number]
const fitted=new WeakSet<object>()
export const isNape=(options:object)=>fitted.has(options)

// Sections of the occipital bone sampled along radii around the portrait
// pivot. Each row stores elevation, centre depth and two transverse terms,
// in portrait millimetres. The adult necks diverge below the hairline.
const profile=[
  [50,73,46,-14],[62,74,44,-15],[72,77,39,-16],[82,81,31,-11],
  [96,87,31,-11],[110,95,34,-11],[130,106,26,7],[150,116,19,12],
  [174,124,16,7],[198,125,15,8],[223,122,14,10],[246,115,14,10]
]
const depth=Float32Array.from({length:3*251},(_,i)=>curve(profile,(i/3)|0,1+i%3))
function radius(y:number,s:number,pilot:boolean){
  const h=clamp(y,0,249),u=h%1,k=3*(h|0),q=s*s
  const f=depth[k]-q*(depth[k+1]+q*depth[k+2])
  const g=depth[k+3]-q*(depth[k+4]+q*depth[k+5])
  return mix(f,g,u)+(pilot?(4+9*q)*smooth(89,60,y):0)
}

// Short hair tucked under the last row. The tips finish at different
// heights and turn behind the ears. They never share the free lengths'
// drag or the shoulder offset. Width is a half width in the same units.
export function napeRoots(draw:Draw,cut:number,body?:number){
  const pilot=body===1
  for(let i=-6;i<=6;i++){
    const a=.163*i,c=cos(a),s=sin(a),side=s*s
    const r=sin(3.23*i+.4),v=cos(1.731*i)
    // The long central sheets pass very close to the scalp. Keep
    // their backing finer and leave the swept tips loose at the ear.
    const hidden=cut>=13?1-.66*smooth(.56,.11,abs(s)):1
    const y=63+22*side+2.75*r+3.3*v+(cut===5?3:0)
    function point(h:number,drift:number,raise:number,w:number):Station{
      // The pinna rolls out from the skull near 58 degrees, so turn
      // these side roots behind its rim before fanning over the nape.
      const theta=a+drift
      const limit=1.008-w/(radius(h,s,pilot)-2)
      const corner=abs(theta)-limit
      const angle=theta-Math.sign(s)*.5*(corner+sqrt(corner*corner+.00042))*smooth(81,112,h)
      const x=sin(angle),length=radius(h,x,pilot)+raise*mix(hidden,1,smooth(88,66,h))
      return [x*length,h,-cos(angle)*length,w]
    }
    const knots=[
      point(156+9*side,.087*s+.03*v,-3,0),
      point(133+16*side,.061*s+.039*v,4,13),
      point(111+18*side,.039*s+.049*v,6.2,12),
      point(y+22,.026*s+.035*v,5.1,10.4),
      point(y+10,-.022*s-.018*v,4.4,7.1),
      point(y+3,-.093*s-.043*v,4.3+1.4*side,2.9),
      point(y,-.14*s-.046*v,4.1+1.6*side,0)
    ]
    const options={normal:[s,-.32,-c] as [number,number,number],turn:.13*r,depth:.46*hidden,bend:.18*hidden,
      fine:true,light:.787+.046*v,wind:.026+.019*r}
    fitted.add(options)
    draw('part',knots,options)
    if(abs(i)===5||abs(i)===3){
      const dir=Math.sign(s)
      const loose={...options,depth:.54,wind:.074,light:.971}
      fitted.add(loose)
      draw('part',[
        point(y+57,.063*dir,1.7,0),
        point(y+37,.098*dir,9.6,4.6),
        point(y+22,.127*dir,11.5,4),
        point(y+10,.086*dir,9.7,3.4),
        point(y+2,.008*dir,7.4,1.7),
        point(y-4,-.094*dir,7.6,.87),
        point(y-6,-.171*dir,9.5,0)
      ],loose)
    }
  }
}

// Comb the final rendered section around the head. A smooth positive
// part preserves the buried root, and the outer response stays monotone
// so a thick section always retains its order across the surface.
export function napeFit(cut:number,shape:HairShape,trailing:boolean){
  const pilot=shape.body===1
  const plain=shape.outfit===5
  const drape=cut===13||trailing
  const stop=drape?(plain?-.113:.012):cut===5?.012:.023
  return (x:number,y:number,z:number)=>{
    if(y<stop||y>.245||z>-.016)return 1
    const r=sqrt(x*x+z*z),s=abs(x)/r
    let shell=radius(y*1000,s,pilot)*.001
    const turn=smooth(.211,.109,y)
    const side=smooth(.974,.714,s)*smooth(-.016,-.061,z)
    const hold=smooth(.245,.152,y)*side*smooth(stop,stop+(drape?.128:.046),y)
    const ease=.004+.016*(1-turn)
    let strength=cut===8?.692*smooth(.192,.142,r):cut===9?.661:
      cut===5?.472:cut===6?.319+.348*turn:
      cut===10?.28:cut===11?.218:cut===12?.303:trailing?.36:.517

    if(drape){
      const fall=smooth(.121,.013,y)
      // Gradually unfold the curved section around the nape into a
      // sheet over the shoulders. The hair stays wider below the neck.
      const layer=.073+.041*smooth(.036,-.091,y)+(pilot?.009+.023*smooth(.026,-.069,y):0)
      const stock=cut===13?.019:.004
      shell=mix(shell,sqrt((layer+stock)**2+.677*x*x),fall)
      if(cut===13)strength=.47
    }
    const excess=r-shell-ease
    const amount=.5*(excess+sqrt(excess*excess+.000039))
    return 1-strength*hold*amount/r
  }
}

// Profile of the rear mantle in the portrait frame. The upper fold
// rolls under the collar, then the fastening and raised cape lip flare
// out before the shoulder blades. Both the drape and contact solver use
// this surface, so the first live frame needn't reposition the hair.
export function mantleRear(y:number){
  return .114+.047*smooth(.119,.055,y)+.065*smooth(.066,-.014,y)
    +.047*smooth(-.034,-.216,y)-.022*smooth(-.28,-.383,y)
}

// Drive the collar clearance shape using actual relative orientation.
// The knot, ribbon tails and bob each need a different contact profile.
// Key it in the original fitting coordinates to keep the depth pass,
// preview and attached filaments on the same surface.
export function collarMotion(mesh:T.Mesh,cut:number){
  if(cut!==5&&cut!==8&&cut!==10&&cut!==11&&cut!==12)return
  const g=mesh.geometry
  const {position:p,lockInfo}=g.attributes
  const relief=g.morphAttributes.position![3],gain=mesh.morphTargetInfluences!
  const bob=cut===11,side=bob?new T.BufferAttribute(new Float32Array(p.count*3),3):undefined
  const extra=g.morphAttributes.position!.length
  if(side){g.morphAttributes.position!.push(side);gain.push(0)}
  for(let i=0;i<p.count;i++){
    const x=p.getX(i),y=p.getY(i),z=p.getZ(i)
    const rear=smooth(-.002,-.094,z)
    const low=smooth(.166,-.012,y)
    const ribbon=lockInfo.getY(i)<0
    const rise=cut===5?.031*rear*low:
      cut===8?.087*low*smooth(-.099,-.224,z):
      bob?.067*low*rear:ribbon?.056*low:0
    relief.setXYZ(i,0,rise,-.22*rise)
    if(side){
      const angle=low*smooth(.021,.07,x)
      side.setXYZ(i,.013*angle,.072*angle,-.008*rear*angle)
    }
  }
  const relative=new T.Quaternion(),up=new T.Vector3()
  return (torso?:T.Quaternion)=>{
    const holder=mesh.parent!
    const socket=holder.parent as (T.Object3D&{shoulderFrame?:T.Quaternion})|null
    if(!socket)return
    relative.copy(socket.quaternion).multiply(holder.quaternion).invert()
    if(torso||socket.shoulderFrame)relative.multiply(torso??socket.shoulderFrame!)
    up.set(0,1,0).applyQuaternion(relative)
    gain[3]=smooth(.009,.548,up.z)
    if(side)gain[extra]=Math.max(smooth(.071,.547,-up.x),.674*smooth(-.31,-.544,up.z))
  }
}

// The lacquer highlight follows the deformed arc. A ring's opposing
// samples cancel the cross-section width even when a strand twists.
type Ruled={start:number,n:number,rows:number}
export function combLight(g:T.BufferGeometry){
  const {position:p,direction:d}=g.attributes
  const back=new T.Vector3(),ahead=new T.Vector3(),a=new T.Vector3(),b=new T.Vector3()
  return ({start,n,rows}:Ruled)=>{
    const end=start+1+n*(rows-1)
    for(let j=1;j<rows;j++){
      const k=start+1+n*(j-1)
      const y=p.getY(k)
      if(y<-.118||y>.254||p.getZ(k)>-.014)continue
      const u=smooth(.253,.149,y)*smooth(-.118,.025,y)*smooth(-.014,-.082,p.getZ(k))
      if(j>1)back.fromBufferAttribute(p,k-n).lerp(a.fromBufferAttribute(p,k-n/2),.5)
      else back.fromBufferAttribute(p,start)
      if(j+1<rows)ahead.fromBufferAttribute(p,k+n).lerp(b.fromBufferAttribute(p,k+1.5*n),.5)
      else ahead.fromBufferAttribute(p,end)
      ahead.sub(back).normalize()
      const weight=u*.8*smooth(.012,.73,b.fromBufferAttribute(d,k).dot(ahead))
      b.lerp(ahead,weight).normalize()
      for(let i=0;i<n;i++)d.setXYZ(k+i,b.x,b.y,b.z)
    }
    d.needsUpdate=true
  }
}

// Turn generated sideburns around the helix. The rim reaches furthest
// near the top of the ear. Leave the root and forward bangs untouched.
export function helix(x:number,y:number,z:number){
  const side=abs(x)
  if(side<.034||side>.139||y<.068||y>.213||z<-.099||z>.021)return x
  const opening=smooth(.068,.108,y)*smooth(.213,.173,y)*smooth(-.099,-.072,z)*smooth(.021,-.01,z)
  const radius=.108+.012*smooth(.095,.153,y)
  const gap=radius-side
  // Give the returning edge room for a gust. Carry the full thickness
  // of the lock around the rim to preserve its shading and loose fibres.
  const turn=.008*smooth(-.016,-.057,z)*smooth(.092,.14,y)*smooth(.139,.115,side)
  const support=(turn+.5*(gap+sqrt(gap*gap+.000114)))*smooth(.034,.064,side)
  return x+Math.sign(x)*support*opening
}
