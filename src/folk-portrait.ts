import * as T from 'three'
import {faceZ,widthAt,skinAt,skullDepth} from './skull.ts'
import {aperture} from './socket.ts'
import {headPoint,portraitID} from './headshape.ts'
import {faceVolume} from './face-volume.ts'
import {Surface,mm,pad,pivot} from './surface.ts'
import {portraitFit} from './portrait-mass.ts'
import {mix,smooth,TAU} from './math.ts'
import {Draw,V,col,tint,type Hue} from './shape.ts'
import type {Look} from './recipe.ts'

const {sin,cos,abs,sqrt,max,min,PI}=Math
// Sample the same profile and identity drawing as the close rig. Concentrate
// loops at the eye, nose, lips and jaw. The distant tier only needs the major
// turns of the silhouette. Omit two rear meridians under distant hair.
const elevations=[144,152,178,214,258,300,339,362,381,400,413,426,441,456,472,488,503,515,526,535,551,565,575,586,602,618,634,647,657,665,668]
const distant=[144,218,326,422,504,571,626,666]
const finish=new Surface()
function sample(id:number,far:boolean,bare:boolean){
  const rows=far?distant:elevations,front=far?3:11,back=far?(bare?4:2):10
  const n=2*front+back
  const drawing:number[]=[],position:number[]=[],dye:T.Color[]=[]
  for(const y of rows){
    const w=widthAt(y),[edge,rear,undercut]=skullDepth(y)
    for(let i=-front;i<front+back;i++){
      let x:number,v=y,z:number
      if(i>front){
        const a=(i-front)*PI/back,q=sin(a)
        x=w*cos(a)
        v=mix(y,undercut,q*q)
        z=mix(edge,rear,q)-53.1*q*(1-q)*pad((y-288)/133)*smooth(143,243,y)
      }else{
        const u=i/front
        x=sin(PI*.5*(.5+.5*abs(u))*u)*w
        z=faceZ(x,y)
      }
      const [r,g,b]=skinAt(finish,[x,v,z]),colour=finish.skin
      dye.push(new T.Color((r/colour[0])**2,(g/colour[1])**2,(b/colour[2])**2))
      const p=headPoint(x,v,z,id)
      drawing.push(x*mm,(pivot[1]-v)*mm,(z-pivot[2])*mm)
      position.push(p[0]*mm,(pivot[1]-p[1])*mm,(p[2]-pivot[2])*mm)
    }
  }
  const g=new T.BufferGeometry()
  g.setAttribute('drawing',new T.Float32BufferAttribute(drawing,3))
  g.setAttribute('position',new T.Float32BufferAttribute(position,3))
  return {g,rows,n,front,dye}
}

// Only three distinct rest sculpts. faceVolume writes each resident from
// pristine rest coordinates and the caller immediately copies into its batch.
const samples=new Map<number,ReturnType<typeof sample>>()
export function folkPortrait(d:Draw,look:Look,head:number,far:boolean){
  const id=portraitID(look),bare=look.hair===7,key=(id===5||id===8?id:0)+(far?(bare?20:10):0)
  let base=samples.get(key)
  if(!base)samples.set(key,base=sample(id,far,bare))
  const {g,rows,n,front,dye}=base,fit=portraitFit(look)
  faceVolume(g,look,false)
  const sx=fit.scale*fit.width,sy=fit.scale*fit.height,sz=fit.scale*fit.depth
  const y=head+fit.y,z=fit.z,skin=col(look.skin),p=V(),c=col(0),start=d.count
  const position=g.attributes.position.array
  for(let i=0;i<dye.length;i++){
    const a=3*i,j=d.add(p.set(position[a]*sx,y+position[a+1]*sy,z+position[a+2]*sz),c.copy(skin).multiply(dye[i]))
    if(i>=n){
      const next=(i+1)%n?j+1:j+1-n
      d.quad(j-n,j,next,next-n)
    }
  }
  // Close the poles without coincident vertices, especially on bare scalps.
  const last=d.count-n
  for(let i=1;i<n-1;i++){
    d.indices.push(start,start+i,start+i+1,last,last+i+1,last+i)
  }
  // Locate artwork in the original drawing. Barycentrics transfer every
  // feature through the same sculpt as the skin without searching the batch.
  const raw=g.attributes.drawing.array,posed=d.pos
  function mark(x:number,v:number,offset=.001){
    let j=0
    while(j<rows.length-2&&rows[j+1]<v)j++
    const t=(v-rows[j])/(rows[j+1]-rows[j]),u=x*mm
    let i=j*n
    const end=i+2*front
    while(i<end-1&&mix(raw[(i+1)*3],raw[(i+n+1)*3],t)<u)i++
    const left=mix(raw[i*3],raw[(i+n)*3],t)
    const right=mix(raw[(i+1)*3],raw[(i+n+1)*3],t)
    const q=min(1,max(0,(u-left)/(right-left)))
    const a=(start+i)*3,b=a+n*3
    function component(k:number){
      return q+t<=1?(1-q-t)*posed[a+k]+q*posed[a+3+k]+t*posed[b+k]:
        (q+t-1)*posed[b+3+k]+(1-q)*posed[b+k]+(1-t)*posed[a+3+k]
    }
    return p.set(component(0),component(1),component(2)+offset)
  }
  return mark
}

type Mark=ReturnType<typeof folkPortrait>

/** Keep the lashes, sclera and iris together under the distance blink.
 * All ink is indexed into the same skinned draw as the clothes. */
export function folkInk(d:Draw,look:Look,mark:Mark,far:boolean,age:number,beard?:[number,number]){
  const brown=col(look.hairColor).lerp(col(0x271a21),.64)
  const lash=col(0x321d22),skin=col(look.skin),crease=tint(skin,.58)
  const adult=look.body===1
  function stroke(n:number,tone:Hue,fn:(t:number)=>[number,number,number],depth=.0017){
    for(let i=0;i<=n;i++){
      const [x,y,r]=fn(i/n),a=d.add(mark(x,y-r,depth),tone)
      d.add(mark(x,y+r,depth),tone)
      if(i)d.quad(a-2,a-1,a+1,a)
    }
  }
  for(const s of [-1,1]){
    if(far){
      stroke(1,brown,t=>[s*(53+63*t),426-6*t,11],.002)
      continue
    }
    const a=d.count
    const white=col(0xffebcc)
    for(let j=0;j<=12;j++){
      const t=j/6-1,[x,top,bottom]=aperture(t),h=2+6*sqrt(1-t*t)
      const k=d.add(mark(s*x,top-h,.0021),lash)
      d.add(mark(s*x,top+1,.002),lash)
      d.add(mark(s*x,top+1,.0016),tint(white,.72))
      d.add(mark(s*x,bottom,.0016),white)
      if(j){
        d.quad(k-4,k-3,k+1,k)
        d.quad(k-2,k-1,k+3,k+2)
      }
    }
    const iris=col(look.eyes),upper=tint(iris,.35),pupil=0x21141b
    // The eye white bridges the recessed orbit. Project colour against the
    // lash-to-lid chord, not the cheek surface behind the eye.
    const eye=(x:number,y:number,depth:number)=>{
      const [,top,bottom]=aperture((x-89.1)/43.7)
      const hi=mark(s*x,top+1).z,lo=mark(s*x,bottom).z
      const at=mark(s*x,y)
      at.z=mix(hi,lo,(y-top-1)/(bottom-top-1))+depth
      return at
    }
    const arc=(x:number,y:number,w:number,h:number,n:number,depth:number,colour:Hue,light?:T.Color)=>{
      const k=d.add(eye(x,y,depth),colour)
      for(let i=0;i<n;i++){
        const t=i*TAU/n
        d.add(eye(x+w*cos(t),y+h*sin(t),depth),light&&sin(t)>.25?light:colour)
        d.indices.push(k,k+1+i,k+1+(i+1)%n)
      }
    }
    arc(85,424,19.5,19,12,.0021,upper,tint(iris,1.26))
    arc(85,420,11,13,8,.0028,pupil)
    arc(85-s*6,415,4.7,4.4,6,.0036,0xffefda)
    const close=mark(s*85,430).y
    for(let k=a;k<d.count;k++){
      d.uv[k*2]=-1
      d.uv[k*2+1]=d.pos[k*3+1]-close
    }
    stroke(8,brown,t=>[s*(38+101*t),381-19*sin(PI*t)-6*t,(adult?8.6:6.5)*(.47+.6*sin(PI*t))])
    stroke(3,crease,t=>[s*(10+13*t),522+2*sin(t*PI),.9+2.5*sin(t*PI)])
    if(age>=55){
      stroke(5,crease,t=>[s*(68+59*t),464-13*t*t,1.5*sin(PI*t)])
      stroke(4,crease,t=>[s*(56+18*t),535+48*t,1.8*sin(PI*t)])
    }
    if(look.accessory===1){
      const bronze=tint(brown,1.26)
      for(let i=0;i<=22;i++){
        const a=i*TAU/22
        const v=d.add(mark(s*(86+58*cos(a)),425+49*sin(a),.008),0xd3a15f)
        d.add(mark(s*(86+52*cos(a)),425+44*sin(a),.008),bronze)
        if(i)d.quad(v-2,v,v+1,v-1)
      }
      stroke(3,bronze,t=>[s*31*t,418+5*t,3],.008)
    }
    if(beard?.[0]){
      const m=beard[0]
      stroke(9,look.hairColor,t=>[s*(1+62*t*m),544+t*(7+15*t),17*m*(1-t*t*t)],.0033)
    }
  }
  if(far)return
  stroke(7,skin.clone().lerp(col(0xd7795c),.61),t=>[(t-.5)*75,588-4*(2*t-1)**2,6*sin(t*PI)])
  stroke(10,0x753932,t=>[(t-.5)*97,578-7*(2*t-1)**2,1.9+1.1*sin(t*PI)],.0026)
  if(beard?.[1]){
    const w=beard[1]
    stroke(10,look.hairColor,t=>[100*(t-.5)*w,638+3*cos(4*t*PI),16*sin(t*PI)],.003)
  }
}
