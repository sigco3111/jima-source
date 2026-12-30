import * as T from 'three'
import {Draw,V} from './shape.ts'
import {TAU,random} from './math.ts'

const {sin,cos,sqrt,abs,PI}=Math
const paper='#b99578'
const wrap=2/1.39
let print:T.CanvasTexture|undefined

// A single impression for all the island's trees. X runs up a limb. The
// fibres part around old bud scars, so a scar also changes the drawing on
// both sides of it. Paint full strokes across the four edges of the tile.
function barkPrint(){
  const page=document.createElement('canvas')
  const size=768
  page.width=page.height=size
  const c=page.getContext('2d')!
  const pick=random(37418)
  c.fillStyle=paper
  c.fillRect(0,0,size,size)
  const knots=[[185,143,26],[608,217,14],[384,414,34],[686,538,17],[429,697,19]]
  const delta=(x:number)=>x-size*Math.round(x/size)
  const flow=(x:number,y:number)=>{
    const a=x*TAU/size,b=y*TAU/size
    let q=11*sin(2*a+2*b)+6*cos(4*a-3*b)+2*sin(8*a+5*b)+1.4*cos(13*a-2*b)
    for(const [cx,cy,r] of knots){
      const dx=delta(x-cx)/(3.16*r),dy=delta(y+q-cy)
      if(abs(dx)>1.64||abs(dy)>r*2.67)continue
      const core=1-.387*dx*dx
      q+=r*1.22*core*core*dy/sqrt(8+dy*dy)*(1-(dy/(r*2.67))**2)**2
    }
    return y+q
  }
  // One flat brush, lifted toward each end. The thinner, lighter strokes
  // beside a split are the dry outer skin, catching reflected sand light.
  function stroke(x:number,y:number,len:number,w:number,dye:string){
    const n=Math.max(4,Math.ceil(len/5))
    const rough=pick()*TAU
    c.fillStyle=dye
    const path=new Path2D()
    for(let k=0;k<=2*n;k++){
      const t=k<=n?k/n:2-k/n
      const u=x+len*t
      const width=w*sin(t*PI)**.71*(.83+.22*sin(12*t+rough)+.11*cos(39*t))
      const v=flow(u,y)+width*(k<n?1:-1)
      if(!k)path.moveTo(u,v)
      else path.lineTo(u,v)
    }
    const edge=y<95?size:y>size-95?-size:0
    const across=x+len>size
    c.fill(path)
    if(across||edge){
      c.save()
      if(across){c.translate(-size,0);c.fill(path)}
      if(edge){
        c.translate(0,edge)
        c.fill(path)
        if(across){c.translate(size,0);c.fill(path)}
      }
      c.restore()
    }
  }
  for(let i=0;i<128;i++){
    const x=pick()*size,y=pick()*size
    const len=55+pick()*218,w=3+pick()*13
    stroke(x,y,len,w,['#f9d48646','#734a484b','#6b566f38','#eac89f47'][i%4])
  }
  for(let i=0;i<166;i++){
    const x=pick()*size,y=pick()*size
    const len=33+pick()*173,w=.87+pick()**2*3.8
    stroke(x,y,len,w*1.97,'#643a3e45')
    stroke(x,y,len,w*.84,'#482132ae')
    stroke(x+.14*len,y-w*1.46,len*.65,w*.78,i%3?'#ffcd7cc6':'#f1dbacc9')
    if(i%2)stroke(x,y+w*2.36,len*.61,.96,'#512c377b')
  }
  for(const [x,y,r] of knots){
    c.save()
    c.translate(x,y)
    c.scale(r*(1.83+.39*sin(y)),r)
    c.rotate(.079*sin(x))
    const twist=.21*sin(x)
    for(let i=0;i<(r<20?3:5);i++){
      const f=(1-i*.182)
      c.fillStyle=['#6b3637b6','#ecc382bc','#874643ca','#eab375be','#53333cdb'][i]
      c.beginPath()
      c.moveTo(-(1.85-.184*i)*f,twist*f)
      c.bezierCurveTo(-.31*f,-.94*f,1.19*f,-1.32*f,1.137*f,-.036)
      c.bezierCurveTo(.87*f,1.26*f,-.046*f,.84*f,-(1.85-.184*i)*f,twist*f)
      c.fill()
      c.translate(.069,.044*sin(x+i))
    }
    c.restore()
  }
  // Sheltered islands of blue-green lichen. Keep the yellow stipple in
  // small families instead of freckling the entire circumference.
  for(let i=0;i<39;i++){
    const x=73+pick()*(size-146),y=47+pick()*(size-94)
    const scale=.32+.87*pick()
    for(let j=0;j<17;j++){
      const t=pick()*2-1
      const u=x+scale*53*t,v=y+scale*(12*sin(t*5.81)+16*(pick()-.5))
      const r=scale*(2.1+7.7*pick()**2)
      c.fillStyle=['#557b7cdf','#629876c4','#75968bb9','#8da15dea'][j%4]
      c.beginPath()
      for(let k=0;k<12;k++){
        const a=TAU*k/12
        const q=r*(1+.21*cos(5*a+t)+.18*sin(3*a+j))
        c.lineTo(u+q*cos(a),v+.73*q*sin(a+.36*t))
      }
      c.fill()
      if(j%2===0){
        c.fillStyle=j%4?'#cbd675d1':'#ffce88e5'
        c.beginPath()
        c.ellipse(u+.17*r,v-.49*r,r*.4,r*.208,t*.7,0,TAU)
        c.moveTo(u+1.3*r,v-.83*r)
        c.ellipse(u+1.15*r,v-.83*r,.17*r,.19*r,t,0,TAU)
        c.fill()
      }
    }
  }
  const tex=new T.CanvasTexture(page)
  tex.colorSpace=T.SRGBColorSpace
  tex.wrapS=tex.wrapT=T.RepeatWrapping
  tex.repeat.y=1/wrap
  tex.anisotropy=4
  return tex
}

export function barkMaterial(){
  const m=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide})
  m.name='bark'
  if(typeof document!=='undefined'){
    m.map=print??=barkPrint()
    const p=new T.Color(paper)
    m.color.setRGB(1/p.r,1/p.g,1/p.b)
  }
  return m
}

// The colour print repeats once around the circumference. The underlying
// mirrored grain in paint.ts needs two traversals. Centre the interval so
// the fine wash also meets itself, even though its frequency is unrelated.
export class Cambium extends Draw {
  private rims:number[]=[]
  wrapRings(start:number,sides:number,steps:number,phase:number,turns=1){
    for(let j=0;j<=steps;j++){
      const lo=start+j*(sides+1),hi=lo+sides
      this.rims.push(lo,hi)
      const x=this.uv[2*lo]+phase
      for(let i=0;i<=sides;i++){
        this.uv[2*(lo+i)]=x
        this.uv[2*(lo+i)+1]=(i/sides-.5)*wrap*turns
      }
    }
  }
  geometry(){
    const geo=super.geometry()
    // Keep two UVs and one lighting normal at the seam.
    const normals=geo.getAttribute('normal')
    const n=V(),other=V()
    for(let k=0;k<this.rims.length;k+=2){
      const i=this.rims[k],j=this.rims[k+1]
      n.fromBufferAttribute(normals,i).add(other.fromBufferAttribute(normals,j)).normalize()
      normals.setXYZ(i,n.x,n.y,n.z)
      normals.setXYZ(j,n.x,n.y,n.z)
    }
    this.rims.length=0
    return geo
  }
}
