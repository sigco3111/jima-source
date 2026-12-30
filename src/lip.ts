import {Surface,lerp3,pad,type XYZ} from './surface.ts'
import {faceZ,skinAt} from './skull.ts'
import {mix,smooth} from './math.ts'
const {sin,cos,abs,max,min,pow,PI,hypot,sqrt,atan2}=Math

/** Vermilion borders and the lip roll. The inner contours turn under
 * before the dental arch, leaving an actual gap for speech. */
export function lips(s:Surface,outline:number[]){
  const arcs=outline.map((i,index)=>{
    const [a,b]=s.points[i]
    const angle=index*2/outline.length
    const upper=angle<1,v=upper?angle:2-angle
    const u=mix(-cos(PI*v),v*2-1,.45)
    const x=48.6*u,w=abs(u)
    const close=max(0,1-u*u)
    const fade=pow(close,.845)
    const bow=pad(x/8.9),lobe=pad((abs(x)-13.6)/10.7)
    const arch=575.64-.275*w+.552*bow-.186*lobe-2.71*pow(w,5)
    const height=upper?fade*(12.43+2.126*lobe-1.14*bow)*(1.-.218*w*w):pow(close,1.236)*(23.67-3.14*w*w)
    const y=arch+(upper?-height:height)
    const near=upper?-1:1
    const bulge=pow(close,1.383)*(upper?1:.517)
    const edgeX=x*1.12
    const edgeY=y+near*3.96*sqrt(close)
    const outside:XYZ=[edgeX,edgeY,faceZ(edgeX,edgeY)]
    const skin=skinAt(s,outside)
    const tone=lerp3(skin,upper?[179,91,63]:[207,115,80],upper?.775:.722)
    const crease=lerp3(tone,[64,21,18],.92)
    const rows:{p:XYZ,c:XYZ,m:number}[]=[]
    const start=s.points[i]
    for(let j=1;j<=8;j++){
      const t=j/8
      const [x0,y0]=lerp3(start,outside,t)
      const hollow=pad((y0-605)/8,x0/33)
      const z=faceZ(x0,y0)-1.24*hollow
      const p:XYZ=[x0,y0,z]
      rows.push({p,c:lerp3(skinAt(s,p),[156,92,71],.104*hollow),m:0})
    }
    const levels=upper?[
      [1.082,1.055,.31,.122],[1.056,.971,1.43,.721],[1.031,.817,2.98,.954],
      [1.016,.61,5.63,1.026],[1.01,.429,7.03,1.058],
      [1.005,.254,6.17,1.075],[1,.136,4.76,1.17],[1,.082,3.43,1.27],
      [1,.041,2.43,1.516],[1,.0095,.96,1.86],[.999,.004,-1.86,2]
    ]:[
      [1.076,1.042,.3,.063],[1.046,.986,2.18,.41],[1.037,.893,5.34,.831],
      [1.022,.731,10.51,.989],[1.012,.55,13.63,.976],
      [1.008,.411,14.3,.886],[1.004,.298,13.54,.904],[1.002,.151,10.86,1],
      [1.001,.067,7.58,1.23],[1,.017,4.82,1.66],[.999,.004,2.82,2]
    ]
    for(const [wide,depth,rise,strength] of levels){
      const curve=pow(w,4)
      const x0=x*mix(wide,1.001+.084*depth,curve)
      const y0=arch+near*(height*depth+(.043+.319*curve*curve)*sqrt(close)+2.25*sqrt(close)*curve*depth)
      const lip=faceZ(x0,y0)
      const z=lip+rise*bulge+fade*(.173*bow-1.98*w)-4.1*curve*pow(1.-depth,3)
      const p:XYZ=[x0,y0,z]
      const c=lerp3(skin,tone,min(1,strength))
      const color=lerp3(c,crease,max(0,strength-1))
      const occlusion=pow(w,7)*.933*smooth(1.15,.21,depth)
      rows.push({p,c:lerp3(color,[53,24,12],occlusion),m:near*(1.-depth*.81)*fade})
    }
    const last=rows[rows.length-1]
    const [px,py,pz]=last.p
    for(let j=0;j<5;j++){
      const t=(j+1)*.2
      rows.push({p:[px*(1+.21*t),py+near*(1.91*sqrt(close)*t+18*fade*t*t),pz-33*t],
        c:lerp3(crease,[45,17,25],t),m:near*fade})
    }
    return rows.map(({p,c,m})=>s.point(p,c,[0,m,0]))
  })
  let ring=outline
  for(let j=0;j<arcs[0].length;j++){
    const row=arcs.map(arc=>arc[j])
    s.band(ring,row)
    if(j===17)s.loops.lip=row
    ring=row
  }
  s.loops.palate=ring
  const throat=s.point([0,576,890],[40,14,17],[0,0,0])
  for(let i=0;i<ring.length;i++)s.quad(ring[i],throat,ring[(i+1)%ring.length],ring[i])
}
