import {fitNormals} from './fit-normals.ts'
import * as T from 'three'
import {clamp,mix,smooth,TAU} from './math.ts'

/** The self-contained sculpture uses drawing units from
 * art/characters/estuary-head.png. X increases to the right in the front
 * elevation, Y runs from the crown down to the chin, Z increases to the
 * right of the profile. The conversion to metres happens exactly once. */
export type XYZ=[number,number,number]
export type Quad=[number,number,number,number]
export const mm=.000545
export const pivot:XYZ=[0,719,750]
const {hypot,sin,cos,abs,max,min,PI,sqrt,exp,pow}=Math
export const pad=(x:number,y:number=0)=>exp(-x*x-y*y)
export function curve(a:readonly number[][],t:number,k=1){
  const n=a.length-1
  if(t<=a[0][0])return a[0][k]
  if(t>=a[n][0])return a[n][k]
  let i=0,j=n
  while(j-i>1){const m=(i+j)>>1;if(a[m][0]<t)i=m;else j=m}
  const l=a[max(0,i-1)],p=a[i],q=a[j],r=a[min(j+1,n)]
  const span=q[0]-p[0], u=clamp((t-p[0])/span)
  return mix(p[k],q[k],u*u*(3-2*u)) + u*(1-u)*span*
    ((1-u)*(q[k]-l[k])/(q[0]-l[0])-u*(r[k]-p[k])/(r[0]-p[0]))
}
export const lerp3=(p:XYZ,q:XYZ,t:number):XYZ=>[mix(p[0],q[0],t),mix(p[1],q[1],t),mix(p[2],q[2],t)]
export const dot3=(p:XYZ,q:XYZ)=>p[0]*q[0]+p[1]*q[1]+p[2]*q[2]
export const diff=(p:XYZ,q:XYZ):XYZ=>[p[0]-q[0],p[1]-q[1],p[2]-q[2]]
export const unit=(p:XYZ):XYZ=>{const f=1/max(1e-8,hypot(...p));return [p[0]*f,p[1]*f,p[2]*f]}
export const cross3=([x,y,z]:XYZ,[a,b,c]:XYZ):XYZ=>[y*c-z*b,z*a-x*c,x*b-y*a]
export const offset=(p:XYZ,q:XYZ,t:number):XYZ=>[p[0]+t*q[0],p[1]+t*q[1],p[2]+t*q[2]]

export class Surface {
  points:XYZ[]=[]
  shades:XYZ[]=[]
  coords:XYZ[]=[]
  quads:Quad[]=[]
  loops:Record<string,number[]>={}
  skin:XYZ
  constructor(rgb:XYZ=[226,161,120]){this.skin=rgb}
  point(p:XYZ,c:XYZ=this.skin,uv:XYZ=[0,0,0]){
    this.shades.push(c);this.coords.push(uv)
    return this.points.push(p)-1
  }
  quad(a:number,b:number,c:number,d:number,flip=false){
    this.quads.push(flip?[d,c,b,a]:[a,b,c,d])
  }
  band(a:number[],b:number[],flip=false,loop=true){
    if(a.length!==b.length)throw Error('Unequal edge counts')
    for(let i=0,n=a.length;i<n-(loop?0:1);i++){
      const j=(i+1)%n
      this.quad(a[i],b[i],b[j],a[j],flip)
    }
  }
  geometry(){
    const N=this.points.length,g=new T.BufferGeometry()
    const p=new Float32Array(N*3),ink=new Float32Array(N*3),uv=new Float32Array(N*3)
    for(let i=0;i<N;i++){
      const a=this.points[i],color=this.shades[i]
      p[3*i]=a[0]*mm;p[3*i+1]=(pivot[1]-a[1])*mm;p[3*i+2]=(a[2]-pivot[2])*mm
      for(let j=0;j<3;j++){
        ink[3*i+j]=clamp(color[j]/255)
        uv[3*i+j]=this.coords[i][j]
      }
    }
    const indices:number[]=[]
    for(const [a,b,c,d] of this.quads){
      if(a!==b&&b!==c&&c!==a)indices.push(a,b,c)
      if(a!==d&&d!==c&&c!==a)indices.push(a,c,d)
    }
    g.setIndex(indices)
    g.setAttribute('position',new T.BufferAttribute(p,3))
    g.setAttribute('pigment',new T.BufferAttribute(ink,3))
    g.setAttribute('atlas',new T.BufferAttribute(uv,3))
    fitNormals(g)
    g.userData.loops=this.loops
    return g
  }
}
