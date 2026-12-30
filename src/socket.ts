import {Surface,lerp3,pad,curve,unit,cross3,offset,diff,type XYZ} from './surface.ts'
import {faceZ,skinAt} from './skull.ts'
import {mix,clamp,smooth,TAU} from './math.ts'

const {sqrt,abs,max,min,PI,sin,cos,pow,hypot,acos,atan2}=Math

/** The eyeball is a section of a sphere. The exposed white
 * wraps into the temple past the coloured iris. */
export function orb(x:number,y:number){
  const u=abs(x)-29,v=y-422
  const distance=sqrt(max(5,144*144-u*u-v*v))
  return 769.1+distance+1.93*pad((u-56)/22,v/24)
}
export function aperture(u:number){
  const x=89.1+43.7*u
  const lift=sqrt(max(0,1-u*u))
  const seam=427.18-11.72*u+4.91*pow(max(0,u),2.39)
  const top=seam-lift*(23.81-10.83*u-2.62*u*u)
  const low=seam+lift*(19.42+8.99*u-1.93*u*u)
  return [x,top,low]
}
export function socket(s:Surface,outline:number[],side:number){
  const edges=outline.map((i,index)=>{
    const [a,b,c]=s.points[i]
    const left=index===0,right=index===outline.length/2
    const top=index<outline.length/2
    let theta=atan2((422-b)*1.46,-(a*side-89.1))
    if(left)theta=side<0?PI:0
    if(right)theta=side<0?0:PI
    const u=-cos(theta),l=sqrt(max(0,1-u*u))
    const [x,hi,lo]=aperture(u)
    const y=top?hi:lo
    const z=orb(x,y)
    const end:XYZ=[side*x,y,z]
    const v=1/hypot(a-side*x,b-y)
    const dx=(a-side*x)*v,dy=(b-y)*v
    const at:XYZ=[end[0]+dx*17.6,y+dy*17.6,0]
    at[2]=faceZ(at[0],at[1])
    const result:number[]=[]
    const start=s.points[i]
    for(let j=1;j<=10;j++){
      const [a,b]=lerp3(start,at,j/10)
      const p:XYZ=[a,b,faceZ(a,b)]
      const cover=pad((b-399)/17,(abs(a)-85)/52)
      result.push(s.point(p,lerp3(skinAt(s,p),[125,69,38],.138*cover)))
    }
    const topness=top?smooth(.038,.34,l):0
    const contact:XYZ=top?[100,52,30]:[193,128,90]
    const roll=[
      // distance, offset, upper crease, pigment, specular
      [15.1,.068,-.79,.02,0],
      [13.4,.16,-1.36,.061,0],
      [11.9,.31,-2.75,.283,0],
      [10.9,.57,-3.5,.587,0],
      [9.8,.95,-2.3,.24,0],
      [8.1,1.75,-1.2,.024,0],
      [6.55,2.55,.4,0,0],
      [4.12,3.52,1.23,0,.18],
      [2.41,3.745,1.4,.041,.42],
      [1.1,3.1,1.1,.115,.52],
      [.21,2.43,.495,.27,.78],
      [0,1.43,-.118,.41,.7],
      [.12,-.511,0,.62,.32],
      [1.6,-4.69,0,.827,.2],
    ]
    for(const [d,dz,fold,wash,wet] of roll){
      const x=end[0]+dx*d,b=end[1]+dy*d
      const transition=smooth(.5,18,d)
      const slope=orb(x,b)
      const depth=mix(slope,faceZ(x,b),transition)+dz+fold*topness
      const p:XYZ=[x,b,depth]
      const hue=lerp3(skinAt(s,p),contact,wash*mix(.47,1,topness)+.22*(1-topness)*wet)
      result.push(s.point(p,hue,[top?1:-1,(1-transition)*l,wet]))
    }
    return result
  })
  let loop=outline
  for(let j=0;j<edges[0].length;j++){
    const row=edges.map(arc=>arc[j])
    s.band(loop,row)
    if(j===20)s.loops[side===1?'socket.L':'socket.R']=row
    loop=row
  }
}

// The margin is turned under into the skull. The lid slides over this
// curved sclera, and can fully cover the iris with no texture swap.
export function sclera(side:number){
  const s=new Surface([227,216,199])
  const n=108,m=22
  const center=s.point([side*89.1,425,orb(89.1,425)])
  let last:number[]=[]
  for(let j=1;j<=m;j++){
    const scale=j/m
    const loop:number[]=[]
    for(let i=0;i<n;i++){
      const a=TAU*i/n
      const [x,high,low]=aperture(-cos(a))
      const v=sin(a)>0?high:low
      const w=89.1+(x-89.1)*1.112*scale
      const y=425+(v-425)*1.173*scale
      const z=orb(w,y)-3.4*smooth(.939,1,scale)
      // Keep the centre of the iris still. At the outer rings, store how
      // far the white needs to extend behind a fully raised lid. The same
      // displacement keeps the painted pupil registered in drawing space.
      const rise=sin(a)
      const reveal=-rise*(rise>0?7.17:3.24)*smooth(.67,.939,scale)
      loop.push(s.point([side*w,y,z],s.skin,[side,reveal,0]))
    }
    if(!last.length){
      for(let i=0;i<n;i++)s.quad(center,loop[(i+1)%n],loop[i],center,side===-1)
    }else s.band(loop,last,side===-1)
    last=loop
  }
  return s
}
