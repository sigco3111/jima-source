import * as T from 'three'
import {TAU,clamp,smooth} from './math.ts'
const {abs,cos,sin,exp,min,max,round}=Math

/**
 * Fired slip and oil on planed wood, projected in the object's rest space.
 * The tide garden is one indexed furniture batch with shared near/far
 * vertices. Recognise only its lathed 42-column jars and planed pod by
 * the existing parametric rows, leaving the chart and soft props alone.
 */
export function firedWare(room:T.Group){
  const table=room.getObjectByName('The tide garden')
  if(!(table instanceof T.Mesh)||!(table.material instanceof T.MeshLambertMaterial))return
  const g=table.geometry,p=g.getAttribute('position'),uv=g.getAttribute('uv'),c=g.getAttribute('color')
  const page=new Float32Array(2*p.count)
  const width=256,height=416
  const start=(i:number,n:number,m:number)=>i+n*(m+1)<=p.count&&
    abs(n*uv.getX(i+1)-1)<.001&&uv.getX(i+n)===0&&
    abs(m*uv.getY(i+n)-1)<.001&&uv.getY(i+m*n)===1
  const light=(i:number,brightness:number,warmth:number)=>{
    const r=c.getX(i),green=c.getY(i),b=c.getZ(i)
    c.setXYZ(i,r*brightness+warmth,green*brightness+.72*warmth,b*brightness+.35*warmth)
  }
  let marked=false
  for(let i=0;i<p.count;i++){
    if(uv.getX(i)!==0||uv.getY(i)!==0)continue
    if(start(i,42,21)){
      // Mirror each half petal in its own fold. The wrap seam and the
      // lower-density indices sample exactly the same pigment.
      for(let j=i;j<i+42*22;j++){
        const u=uv.getX(j),row=uv.getY(j)*21
        const phase=7*u
        const lobe=abs(phase-round(phase))*2
        const angle=TAU*u
        const glint=max(0,cos(angle+1.76))**19+.5*max(0,cos(angle-.48))**11
        const spec=.123*glint*(.18+.82*exp(-((row-10)**2)/3.4))
        const tint=1.18+.19*cos(angle+1.67)+.09*sin(7*angle+1)
        page[2*j]=(8+240*lobe)/width
        page[2*j+1]=(8+10*row)/height
        if(row<17.5)light(j,tint,spec)
      }
      marked=true
      i+=42*22-1
    }else if(start(i,50,7)&&abs(p.getY(i)-.63)<.002){
      for(let j=i;j<i+50*8;j++){
        page[2*j]=.5+p.getZ(j)/2.76
        page[2*j+1]=(252+149*(p.getY(j)-.63)/.137)/height
        light(j,1.36,.001)
      }
      marked=true
      i+=50*8-1
    }
  }
  if(!marked)return
  const paint=new Uint8Array(width*height*4).fill(255)
  for(let i=0;i<width;i++)for(let j=3;j<height;j++){
    const k=4*(i+j*width)
    let pigment=1,blue=1,red=1
    if(j<230){
      const u=clamp((i-7.5)/240),v=(j-7.5)/10
      const light=1.02-.49*(1-smooth(0,4.4,v))
      const stripe=.38*exp(-((v-3.8)**2)/.11)+.34*exp(-((v-12.8)**2)/.13)
      const curl=abs(v-(2.33+.58*cos(u*3.14)))
      const plane=.057*sin(v*4.1+.67*u)+.04*cos(u*6.8+.39*v)
      pigment=.888*light+plane-stripe
      if(min(curl,abs(v-9.43-.66*u))<.117)blue=.52
      if(v>17.5)pigment=1
      if(v<2.2)red=.91
      if(v>8&&v<12){
        const stroke=abs(u-.528-.071*sin(v*2))
        const highlight=exp(-stroke*stroke*73)*smooth(8,10,v)*smooth(12,10.5,v)
        pigment+=.19*highlight
        red+=.39*highlight
      }
    }else{
      const z=2.76*((i+.5)/width-.5),v=(j-251.5)/149
      const ring=sin(42*z+1.56*sin(6*z)+sin(v*23))
      const wave=cos(z*12.3)
      const inlay=exp(-((v-.552-.065*wave)**2)/.00071)
      const seam=exp(-((v-.753)**2)/.0011)+exp(-((v-.349)**2)/.0013)
      const edge=smooth(.38,.443,v)*smooth(.713,.62,v)
      pigment=.768+.022*ring-.408*seam-.339*edge+.462*inlay
      blue=.82+.23*wave*wave-.49*inlay
      red=1-.328*edge+.374*inlay
      if(v>.91)blue=1
    }
    paint[k]=255*clamp(pigment*red)
    paint[k+1]=255*clamp(pigment)
    paint[k+2]=255*clamp(pigment*blue)
  }
  const oil=new T.DataTexture(paint,width,height)
  oil.channel=1
  oil.magFilter=T.LinearFilter
  oil.minFilter=T.LinearMipmapLinearFilter
  oil.generateMipmaps=true
  oil.needsUpdate=true
  table.material.map=oil
  g.setAttribute('uv1',new T.BufferAttribute(page,2))
}
