import * as T from 'three'
import {Draw,V,col,tint,vec,type Point,type Hue} from './shape.ts'
import {TAU,mix,smooth,clamp,random,noise} from './math.ts'

const {sin,cos,PI,abs,pow}=Math
const up=V(0,1,0)
export type Seed=()=>number

// A light-catching centre fold, an oblique droop and a softer second
// lobe next to the tip. Used on the shade trees and the trailing garden.
export function oval(g:Draw,a:T.Vector3,b:T.Vector3,width:number,n:T.Vector3,arch:number,dark:Hue,light:Hue,steps=4){
  const dir=b.clone().sub(a)
  const side=V().crossVectors(dir,n).normalize()
  const normal=V().crossVectors(side,dir).normalize()
  const base=col(dark),end=col(light)
  g.sheet(2,steps,(u,v)=>{
    const w=width*pow(Math.max(0,sin(PI*pow(v,1.08))),.61)
    return a.clone().addScaledVector(dir,v)
      .addScaledVector(side,(u*2-1)*w+.217*w*sin(v*PI*2))
      .addScaledVector(normal,4*arch*v*(1-v)+w*(u===.5?.35:.079*(u-.5)))
  },(u,v)=>base.clone().lerp(end,v).multiplyScalar(u===.5?1.16:u===0?.829:1.047))
}

export function rosette(g:Draw,seed:Seed,p:T.Vector3,r:number,n:number,tone:number,underside=0x275d50,droop=.25,steps=4){
  const phase=seed()*TAU
  for(let i=0;i<n;i++){
    const a=i*2.4+phase,k=(i+.34)/n
    const span=r*(.461+.55*k+.14*seed())
    const tip=p.clone().add(V(cos(a)*span,r*(.5-k*.631-droop+.163*sin(3*a)),sin(a)*span))
    oval(g,p,tip,span*(.192+.177*seed()),V(.417*sin(a),1,.39*cos(a)),span*(.184+.21*seed()),underside,tint(tone,.71+.436*seed()),steps)
  }
}

function blossom(g:Draw,p:T.Vector3,r:number,shade:number,spin:number){
  const n=V(.45*sin(spin),.685,.47*cos(spin)).normalize()
  const dir=V().crossVectors(n,V(0,0,1)).normalize()
  const tangent=V().crossVectors(dir,n).normalize()
  for(let i=0;i<5;i++){
    const a=i*TAU/5
    const q=p.clone().addScaledVector(dir,r*cos(a)).addScaledVector(tangent,r*sin(a)).addScaledVector(n,r*.361)
    oval(g,p,q,r*.394,n,r*.009,0xfab344,shade,4)
  }
  g.egg(p.clone().addScaledVector(n,.211*r),[.334*r,.321*r,.324*r],0xffaf29,9,5)
}

// A little garden rooted in a crack. Ferns, wax blossoms, pearl tendrils.
export function garden(d:Draw,leaves:Draw,seed:Seed,origin:Point,spread:number,n:number,hue:number,trail=0){
  const p=vec(origin)
  const dark=0x22574a
  for(let i=0;i<n;i++){
    const a=TAU*seed(),s=Math.sqrt(seed())
    const radius=(.135+.23*seed())*spread
    const q=p.clone().add(V(spread*.346*s*cos(a),.14*(1-s)*spread,spread*.336*s*sin(a)))
    const tip=q.clone().add(V(radius*.5*cos(a),radius*.758,radius*.487*sin(a)))
    d.stroke([p,q,tip],[.037,.019,.006],dark,4,3)
    rosette(leaves,seed,q,radius,6,i%3===0?0x96bf3b:0xccd94f,dark,.107,3)
    if(i%2===1)blossom(leaves,tip,radius*.461,i%5?hue:0xff932f,a)
  }
  if(trail)for(let i=0;i<3;i++){
    const a=TAU*seed()
    const len=trail*(.49+.54*seed()),r=.162+.113*seed()
    const stem=Array.from({length:9},(_,j)=>{
      const k=j/8
      return p.clone().add(V(r*cos(a)+.109*sin(a+6*k),-len*k,r*sin(a)+.124*k))
    })
    d.stroke([p,...stem],[.021,.013,.008],dark,4,13)
    for(let j=0;j<8;j++){
      const start=stem[j]
      const v=V(.17*(j%2?1:-1),-.086,.083*sin(j*3.56))
      oval(leaves,start,start.clone().addScaledVector(v,1.06-j*.072),.085-j*.005,V(0,1,.4),.034,dark,0xaec841)
    }
  }
}
