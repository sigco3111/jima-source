import {Draw,V,type Tone} from './shape.ts'
import {clamp,mix,TAU} from './math.ts'

const {PI,sin,cos}=Math
// Cubic sections through the trunk, paws, cheeks and mask. Sections are
// sampled by index to keep rounding at the ends of short, broad forms.
type Row=[y:number,halfWidth:number,front:number,back:number,offsetX?:number]
export function profile(rows:Row[]){
  const section=(t:number)=>{
    const u=clamp(t)*(rows.length-1),i=Math.min(rows.length-2,Math.floor(u)),f=u-i
    const b=rows[i],c=rows[i+1],a=rows[i-1]??b,d=rows[i+2]??c
    return (k:number)=>mix(b[k]??0,c[k]??0,f*f*(3-2*f))+
      .5*f*(1-f)*((1-f)*((c[k]??0)-(a[k]??0))-f*((d[k]??0)-(b[k]??0)))
  }
  function at(t:number,a:number,lift=0){
    const r=section(t)
    return V(r(4)+(r(1)+lift)*sin(a),r(0),.5*(r(2)+r(3))+(.5*(r(2)-r(3))+lift)*cos(a))
  }
  function byHeight(y:number){
    let lo=0,hi=1
    for(let i=0;i<16;i++){
      const t=(lo+hi)/2
      if(section(t)(0)<y)lo=t
      else hi=t
    }
    return section((lo+hi)/2)
  }
  function front(x:number,y:number){
    const r=byHeight(y),s=clamp((x-r(4))/Math.max(.00001,r(1)),-1,1)
    return mix(r(3),r(2),.5+.5*Math.sqrt(1-s*s))
  }
  return {at,front,byHeight}
}

export function grain(d:Draw,from:number=0,angle=0){
  for(let i=from;i<d.count;i++){
    const k=3*i,x=d.pos[k],y=d.pos[k+1],z=d.pos[k+2]
    d.uv[2*i]=2+y*cos(angle)+x*sin(angle)
    d.uv[2*i+1]=x*cos(angle)-y*sin(angle)+.43*z
  }
}

// Carved rounded rings with a directional growth field. Place a single
// knot where the growth turns around a shoulder or knuckle.
type Surface=(v:number,a:number)=>ReturnType<typeof V>
export function turn(d:Draw,n:number,m:number,at:Surface,tone:Tone,
  chart?:(p:ReturnType<typeof V>,a:number,v:number)=>[number,number]){
  const first=d.count
  d.sheet(n,m,(u,v)=>at(v,TAU*u-PI),tone)
  if(!chart){grain(d,first);return}
  const p=V()
  for(let i=first;i<d.count;i++){
    const j=i-first,u=j%(n+1)/n,v=Math.floor(j/(n+1))/m
    const [along,across]=chart(p.fromArray(d.pos,i*3),TAU*u-PI,v)
    d.uv[2*i]=along;d.uv[2*i+1]=across
  }
}
