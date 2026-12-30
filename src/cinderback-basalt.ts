import {Draw,V,col,tint} from './shape.ts'
import {random,mix,smooth,TAU} from './math.ts'

const {sin,cos,PI,abs,max,min,pow,sign}=Math
const ash=[0xa58a73,0x8e7261,0x846c59,0x786256,0x987867]
type Surface=(x:number,y:number,depth:number)=>ReturnType<typeof V>

// Map the same weathering across the keystones and dorsal armour. A
// section through a vent has a dark undercut, a hot bore and a chipped
// lip. Small bubbles have a soot-dark top and a sunlit lower edge.
export function scute(d:Draw,fire:Draw,project:Surface,id:number,vent=false){
  const rng=random(id*7+57)
  const base=ash[id%ash.length],thick=.118+.031*rng()
  const curve=(a:number,r:number,h:number)=>{
    const x=cos(a),y=sin(a)
    const k=r*(1+.039*sin(3*a+id)+.038*cos(5*a-id*1.72))
    const t=.54+.46*smooth(.89,.04,r)
    return project(k*sign(x)*pow(abs(x),t),k*sign(y)*pow(abs(y),t),h+.007*cos(4*a+id)*r)
  }
  const profile=vent?[
    [.258,.014],[.298,.097],[.356,.126],[.556,thick],[.822,thick-.018],[.983,.069],[1,.008],[.907,-.071]
  ]:[
    [0,thick+.018],[.388,thick+.006],[.63,thick],[.847,thick-.019],[.987,.068],[1,.006],[.89,-.065]
  ]
  const k=profile.length-1
  const start=d.sheet(16,k,(u,v)=>{
    const [r,h]=profile[Math.round(v*k)]
    return curve(u*TAU,r,h)
  },(u,v,p)=>{
    const grain=.16*sin(id+12*p.z+31*p.y+13*p.x)+.106*sin(54*p.x+32*p.z)+.25*rng()
    const edge=smooth(1,.59,v)
    if(vent&&v<.24)return v===0?0x58242a:0xa24d2d
    return tint(base,edge*(.93+grain)+.26*(1-edge))
  })
  if(vent)fire.sheet(13,2,(u,v)=>curve(u*TAU,v*.292,.038-.008*v),
    (u,v)=>col(0xffb739).lerp(col(0xf85412),v))
  // Barycentric interpolation holds each pore against the *faceted*
  // stone, including at grazing angles where a smooth offset would float.
  const normal=project(0,0,1).sub(project(0,0,0)).normalize()
  const at=(i:number,j:number)=>V().fromArray(d.pos,3*(start+i+17*j))
  for(let i=0;i<(id%3===1?13:8);i++){
    const u=i*6.11+id*5.11,x=Math.floor(u)%16
    const y=(vent?2.26:.92)+rng()*(vent?1.9:2.78)
    const cx=.5+.31*sin(i*1.552),rx=(i<2?.48:.18)+rng()*.28
    const ry=rx*(vent?.67:.72)
    const sample=(a:number,b:number)=>{
      const j=Math.floor(b),k=(Math.floor(a)+16)%16
      const f=a-Math.floor(a),g=b-j
      const p=f+g<1
        ?at(k,j).multiplyScalar(1-f-g).addScaledVector(at(k+1,j),f).addScaledVector(at(k,j+1),g)
        :at(k+1,j+1).multiplyScalar(f+g-1).addScaledVector(at(k,j+1),1-f).addScaledVector(at(k+1,j),1-g)
      return p.addScaledVector(normal,.0018)
    }
    const pivot=d.add(sample(x+cx,y),0x251e20)
    for(let j=0;j<=8;j++){
      const b=j*TAU/8,p=sample(x+cx+rx*cos(b),y+ry*sin(b))
      const q=d.add(p,p.y<d.pos[pivot*3+1]-.006?0x83644d:0x342a2b)
      if(j)d.indices.push(pivot,q-1,q)
    }
  }
}

function mantle(a:number,b:number,h:number){
  const k=max(.0001,cos(b))**.91
  const x=(1.281*k+h*cos(b))*sin(a)
  const y=.823+(1.038+h)*sin(b)+.022*sin(5*a)*k*k
  const z=(.885*k+h*cos(b))*cos(a)-.024
  return V(x,y,min(z,.556+.33*smooth(.454,.929,abs(x))+.34*smooth(1.48,1.79,y)))
}

// Coals escape at the three dorsal apertures.
export type Vent=[number,number,number,number]
export function carapace(d:Draw,fire:Draw){
  const chimneys:Vent[]=[]
  d.sheet(46,14,(u,v)=>mantle(u*TAU,PI*.518*v-.074,-.015),0x382d31)
  const rows=[[-.063,.383,14],[.319,.851,13],[.779,1.266,9],[1.178,1.557,5]]
  let id=0
  for(const [row,[lo,hi,n]] of rows.entries())for(let i=0;i<n;i++){
    const a=(i+(row===1?.49:0))*TAU/n
    if(row<2&&cos(a)>.82)continue
    const bound=(x:number,y:number,h:number)=>{
      const b=mix(lo,hi,.49+.50*y-.067*(1-x*x)*(1-y)+.019*sin(id+.63*y))
      const angle=a+(x*.98+.032*y*sin(id*1.1))*PI/n
      return mantle(angle,b,h)
    }
    const vent=(row===0&&(i===2||i===5||i===10))||(row===3&&i%2===0)
    scute(d,fire,bound,++id,vent)
    if(vent&&row===3){
      const p=bound(0,0,.121)
      chimneys.push([p.x,p.z,.071,p.y])
    }
  }
  return chimneys
}
