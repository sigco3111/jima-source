import {Draw,V,col,tint,type Hue,type Tone} from './shape.ts'
import {TAU} from './math.ts'

export const plum=0x462839,cedar=0xb65e37,copper=0xd68443,gold=0xffc25d,ivory=0xffeabe
export const sea=0x206274,lagoon=0x339896,glass=0x254452
// Clay slip, upper lime plaster, glazed roof, household dye.
export const dye=[
  [0xdd944d,0xffe1ab,0xa53934,0xe75935],
  [0xa0c2c2,0xffebc8,0x1d6172,0x258e99],
  [0x9795aa,0xf7d9b0,0x404476,0xe8a235],
  [0xabc682,0xffebaf,0x27716b,0x689937],
  [0xd78457,0xffd9a0,0x6f3646,0xe88236],
  [0xda958c,0xffddac,0x713c67,0xc44c61]
]
export class Marks {
  mass=new Draw()
  trim=new Draw()
  lamp=new Draw()
}
// Local +Z faces the viewer. Reusing the same batch for every elevation
// of the block keeps a full street to a handful of submissions.
export function turn(d:Draw,x:number,z:number,angle:number,fn:()=>void){
  const i=d.pos.length,c=Math.cos(angle),s=Math.sin(angle)
  fn()
  for(let j=i;j<d.pos.length;j+=3){
    const u=d.pos[j],v=d.pos[j+2]
    d.pos[j]=x+c*u+s*v;d.pos[j+2]=z-s*u+c*v
  }
}
export function place(b:Marks,x:number,z:number,angle:number,fn:()=>void){
  turn(b.mass,x,z,angle,()=>turn(b.trim,x,z,angle,()=>turn(b.lamp,x,z,angle,fn)))
}
// Flat separate faces keep the corners crisp. A narrow darker band at the
// foot keeps the volume seated when the shadow map is outside the district.
export function panel(d:Draw,x:number,y:number,z:number,w:number,h:number,c:Hue,shade=1){
  const left=x-w/2,right=x+w/2,bottom=y-h/2,top=y+h/2
  const lo=shade===1?col(c):tint(c,shade),hi=col(c)
  const i=d.add(V(left,bottom,z),lo)
  d.add(V(right,bottom,z),lo,w,0)
  d.add(V(right,top,z),hi,w,h)
  d.add(V(left,top,z),hi,0,h)
  d.quad(i,i+1,i+2,i+3)
}
export function box(d:Draw,x:number,y:number,z:number,w:number,h:number,l:number,c:Hue,shade=.86){
  const lo=tint(c,shade),hi=col(c),left=x-w/2,right=x+w/2,bottom=y-h/2,top=y+h/2,far=z-l/2,near=z+l/2
  const a=V(left,bottom,near),b=V(right,bottom,near),e=V(right,bottom,far),f=V(left,bottom,far)
  const g=V(left,top,near),j=V(right,top,near),k=V(right,top,far),m=V(left,top,far)
  function side(a:typeof g,b:typeof g,c:typeof g,e:typeof g,u:number,v:number,p=lo,q=hi){
    d.quad(d.add(a,p),d.add(b,p,u,0),d.add(c,q,u,v),d.add(e,q,0,v))
  }
  side(a,b,j,g,w,h);side(b,e,k,j,l,h);side(e,f,m,k,w,h);side(f,a,g,m,l,h)
  side(g,j,k,m,w,l,hi,hi);side(f,e,b,a,w,l,lo,lo)
}
// Turned vessel or spool. Each pair gives radius and height above the foot.
export function lathe(d:Draw,x:number,y:number,z:number,profile:number[][],c:Tone,n=10,l=1){
  d.sheet(n,profile.length-1,(u,v)=>{
    const [r,h]=profile[Math.round(v*(profile.length-1))]
    return [x+r*Math.sin(u*TAU),y+h,z+r*l*Math.cos(u*TAU)]
  },c)
}
export function lantern(b:Marks,x:number,y:number,z:number,scale=1,colour:Hue=gold){
  const d=b.trim,k=scale
  box(d,x,y+.47*k,z,.035*k,.54*k,.035*k,plum)
  b.lamp.egg([x,y,z],[.203*k,.285*k,.203*k],(u,v)=>tint(colour,.54+.46*Math.sin(Math.PI*v)),8,5)
  for(const v of [-1,0,1])d.ring([x,y+v*.143*k,z],[0,1,0],k*(v===0?.2:.177),.011*k,copper,8,3)
  for(const s of [-1,1])box(d,x,y+.24*k*s,z,.24*k,.077*k,.24*k,plum)
  box(d,x,y-.36*k,z,.059*k,.204*k,.059*k,0xe34f29)
}
export function flower(d:Draw,x:number,y:number,z:number,size:number,c:Hue,count=6){
  for(let i=0;i<count;i++){
    const a=TAU*i/count,t=Math.sin(a),q=Math.cos(a)
    d.sheet(2,2,(u,v)=>{
      const r=size*(.08+.92*v),w=size*(u-.5)*(v===.5?.94:v===1?.19:.08)
      return [x+t*r+q*w,y+q*r-t*w,z+size*(.2*Math.sin(v*2.6)+.06*Math.sin(u*Math.PI))]
    },(u,v)=>tint(c,.62+.4*v+.13*u))
  }
  d.egg([x,y,z+size*.14],[size*.25,size*.25,size*.16],gold,6,4)
}
