import {ground,path} from './map.ts'
import {clamp} from './math.ts'

export type Place={x:number,z:number}
export type Circle=Place&{r:number}
export const apart=(a:Place,b:Place)=>Math.hypot(a.x-b.x,a.z-b.z)
// Twelve extra columns reach the westernmost landing. Keep the other
// grid points aligned with their original coordinates in Haven.
export const westExtension=12*.35
const H=.35,N=96,M=87,L=N*M

const clearance=.371
function blocks(d:Circle,x:number,z:number,r:number){
  if(Math.abs(d.x-x)>d.r+r)return false
  return (x-d.x)**2+(z-d.z)**2<(d.r+r)**2
}
function across(d:Circle,a:Place,b:Place,r:number){
  const x=b.x-a.x,z=b.z-a.z
  const t=clamp(((d.x-a.x)*x+(d.z-a.z)*z)/(x*x+z*z||1))
  return blocks(d,a.x+t*x,a.z+t*z,r)
}
/** Walk graph for Haven. Stamp in the cart and villagers on each change
 * of plan. Sweep each shortcut against the actual discs to clear roots. */
export class Lanes{
  private base=new Float32Array(L)
  private distance=new Float32Array(L)
  private parent=new Int16Array(L)
  private cost=new Float32Array(L)
  private open=new Int16Array(L)
  private f=new Float32Array(L)
  private solid:Circle[]
  private X:number
  private Z:number
  private point=(i:number)=>({x:this.X+(i%N)*H,z:this.Z+Math.floor(i/N)*H})
  constructor(items:Circle[],X=22,Z=-8,ceiling=3.5){
    this.X=X;this.Z=Z
    const point=this.point
    this.solid=items.filter(d=>d.x+d.r>X-1&&d.x-d.r<X+N*H+1&&d.z+d.r>Z-1&&d.z-d.r<Z+M*H+1)
    for(let i=0;i<L;i++){
      const {x,z}=point(i)
      if(!this.clear({x,z},clearance+.021))continue
      const y=ground(x,z)
      if(y<.115||y>ceiling)continue
      this.base[i]=1+clamp(path(x,z)-.25)*.36+.77*clamp(Math.abs(y-.93))
    }
  }
  clear(a:Place,r=clearance){return !this.solid.some(d=>blocks(d,a.x,a.z,r))}
  swept(a:Place,b:Place,r=clearance){return !this.solid.some(d=>across(d,a,b,r))}
  private closest(a:Place,radius:number){
    let best=-1,near=radius
    const row0=Math.round((a.z-this.Z)/H),col0=Math.round((a.x-this.X)/H),n=Math.ceil(radius/H)+1
    for(let j=Math.max(0,row0-n);j<=Math.min(M-1,row0+n);j++){
      for(let i=Math.max(0,col0-n);i<=Math.min(N-1,col0+n);i++){
        const k=j*N+i
        if(!this.cost[k])continue
        const d=apart(this.point(k),a)
        if(d<near){best=k;near=d}
      }
    }
    return best
  }
  route(a:Place,b:Place,others:Circle[]=[]):Place[]{
    const {cost,parent,distance,open,f,point}=this
    const column=(x:number)=>Math.round((x-this.X)/H)
    const row=(z:number)=>Math.round((z-this.Z)/H)
    cost.set(this.base)
    for(const d of others){
      const r=d.r+clearance+.045
      for(let j=Math.max(0,row(d.z-r));j<=Math.min(M-1,row(d.z+r));j++){
        for(let i=Math.max(0,column(d.x-r));i<=Math.min(N-1,column(d.x+r));i++){
          const k=j*N+i,v=point(k)
          if(apart(d,v)<r&&apart(v,a)>.21)cost[k]=0
        }
      }
    }
    const from=this.closest(a,.66),goal=this.closest(b,1.08)
    if(from===-1||goal===-1)return []
    parent.fill(-1);distance.fill(Infinity);distance[from]=f[from]=0
    const g=point(goal)
    open[0]=from
    let n=1
    while(n>0){
      let best=0
      for(let i=1;i<n;i++)if(f[open[i]]<f[open[best]])best=i
      const k=open[best]
      open[best]=open[--n]
      if(k===goal)break
      cost[k]=0
      for(let j=-1;j<=1;j++)for(let i=-1;i<=1;i++){
        const l=k+j*N+i
        if(!cost[l]||Math.abs(l%N-k%N)>1)continue
        const d=distance[k]+cost[l]*(i&&j?1.414214:1)
        if(d>=distance[l])continue
        // Two blocked grid neighbours can still leave a clear diagonal
        // between round obstacles, as at the crate by the mill stalls.
        if(i&&j&&(!this.base[k+i]||!this.base[k+j*N])&&!this.swept(point(k),point(l),clearance))continue
        if(!Number.isFinite(distance[l]))open[n++]=l
        parent[l]=k; distance[l]=d
        f[l]=d+apart(point(l),g)/H
      }
    }
    if(!Number.isFinite(distance[goal]))return []
    const reverse:Place[]=[]
    for(let k=goal;k!==from;k=parent[k])reverse.push(point(k))
    const out:Place[]=[]
    let p=a
    if(!reverse.length&&apart(a,g)>.063)reverse.push(g)
    while(reverse.length){
      // Keep the shape of a lane without marching along grid axes.
      let index=Math.max(0,reverse.length-8)
      while(index<reverse.length&&!this.canGo(p,reverse[index],others))index++
      if(index===reverse.length)return []
      p=reverse[index];out.push(p)
      reverse.length=index
    }
    return out
  }
  private canGo(a:Place,b:Place,others:Circle[]){
    if(!this.swept(a,b,.351))return false
    for(const d of others){
      if(across(d,a,b,.339)&&!(apart(d,a)<d.r+.34&&apart(d,a)<apart(d,b)))return false
    }
    for(const t of [.25,.5,.75]){
      const y=ground(a.x+t*(b.x-a.x),a.z+t*(b.z-a.z))
      if(y<.1||y>3.65)return false
    }
    return true
  }
}
