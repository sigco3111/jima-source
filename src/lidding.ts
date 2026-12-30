/** Relative deltas from the live socket and fibre construction. The second
 * shape key is an arc correction. The cornea itself does not move. */
import {aperture,orb} from './socket.ts'
import type {Surface} from './surface.ts'
type Movement=[number,number,number,number,number]
type Rows={L:Movement[],R:Movement[]}

const {abs,min,max,hypot,sin,cos,sqrt}=Math
function smooth(a:number,b:number,x:number){
  const t=min(1,max(0,(x-a)/(b-a)))
  return t*t*(3-2*t)
}
const [start,startY]=aperture(-1),[end,endY]=aperture(1)
const uAt=(x:number)=>min(1,max(-1,2*(abs(x)-start)/(end-start)-1))
const gap=(u:number)=>{
  const arc=sqrt(max(0,1-u*u))
  return .048*arc+.147*u*u*u*u*smooth(0,.124,arc)
}
function closed(u:number){
  const t=.5*(u+1)
  return startY+(endY-startY)*t+33*t*(1-t)
}
const line=(u:number,top:boolean)=>{
  const [,high,low]=aperture(u)
  const spacing=gap(u)
  return closed(u)+(top?-spacing-high:spacing-low)
}

export function lidBounds(s:Surface){
  return s.points.flatMap(([x])=>{
    const u=uAt(x)
    const [,hi,lo]=aperture(u)
    return [hi,lo,closed(u)]
  })
}

function gate(out:Movement[],i:number,move:(t:number)=>[number,number]){
  const [dy,dz]=move(1)
  const [a,b]=move(.5)
  if(!Number.isFinite(dy+dz+a+b))throw Error('Invalid displacement')
  if(abs(dy)+abs(dz)<.00001)return
  out.push([i,dy,dz,a-.5*dy,b-.5*dz])
}

export function lidShapes(s:Surface){
  const motion:Rows={L:[],R:[]}
  for(const side of ['L','R'] as const){
    const rows=s.loops['socket.'+side]
    if(!rows)throw Error('Expected a named orbital edge loop')
    for(const i of rows){
      const [upper]=s.coords[i]
      if(!upper)throw Error('Eyelid marker must lie on its roll')
      const top=upper>0
      const dist=(k:number)=>{
        const [x,y]=s.points[k]
        const [u,h,l]=aperture(uAt(x))
        return hypot(abs(x)-u,y-(top?h:l))
      }
      // Locate d=0 on this exact meridian. The artist can move the named
      // contour a couple of rings without silently breaking the eyelids.
      const a=[i-2,i-1,i,i+1,i+2].sort((j,k)=>dist(j)-dist(k))[0]
      if(dist(a)>.001)throw Error('The lid edge no longer follows aperture()')
      const [ex,ey]=s.points[a]
      const u=uAt(ex)
      const extrusion=line(u,top)
      for(let j=a-14;j<=a+2;j++){
        if(s.coords[j][0]!==upper)continue
        const [x,y,z]=s.points[j]
        const d=hypot(x-ex,y-ey)
        if(d>17.4)continue
        const direct=extrusion*(1-smooth(.29,16.1,d))
        // The inside of the turned-under wet margin must stay on its own
        // side of the new tangent. This also preserves the tear duct.
        const arc=sqrt(max(0,1-u*u)),sign=top?-1:1
        const target=closed(uAt(x))+sign*(gap(u)+.327*d*max(arc,.04))
        const limit=abs(u)===1?0:sign*max(sign*direct,sign*(target-y))
        const travel=direct+(limit-direct)*(1-smooth(.29,3.,d))
        const move=abs(u)===1?0:travel+(target-y-travel)*(1-smooth(.214,1.06,d))
        const radius=orb(x,y)
        gate(motion[side],j,t=>{
          const dy=t*move
          return [dy,orb(x,y+dy)-radius]
        })
      }
    }
  }
  return motion
}

export function fringeShapes(s:Surface){
  const motion:Rows={L:[],R:[]}
  const {coords,points}=s
  // Each strand carries local length 0..1. Recover each cross section so
  // a lash can turn with its root and keep the tip free of the eye film.
  let i=0
  while(i<coords.length){
    const [kind,,sign]=coords[i]
    let j=i
    const rings=[]
    while(j<coords.length&&(j===i||coords[j][1]>=coords[j-1][1])){
      const first=j,centre=[0,0,0]
      while(j<coords.length&&coords[j][1]===coords[first][1]){
        for(let k=0;k<3;k++)centre[k]+=points[j][k]
        j++
      }
      rings.push({first,last:j,centre:centre.map(x=>x/(j-first))})
    }
    i=j
    if(kind!==1&&kind!==2)continue
    const top=kind===1
    const [x0,y0,z0]=rings[0].centre
    const run=abs(rings.at(-1)!.centre[0]-x0)
    const rim=run>60
    const lash=run<18
    for(const r of rings){
      const [x,y]=rim?r.centre:[x0,y0]
      const d=line(uAt(x),top)
      const rotate=lash&&top ? .95*smooth(0,23,d) : 0
      for(let k=r.first;k<r.last;k++){
        const [,a,b]=points[k]
        gate(motion[sign===1?'L':'R'],k,t=>{
          const c=cos(rotate*t),s=sin(rotate*t)
          const dy=(a-y0)*(c-1)+(b-z0)*s
          const dz=(b-z0)*(c-1)-(a-y0)*s
          return [dy+d*t,dz+orb(x,y+d*t)-orb(x,y)]
        })
      }
    }
  }
  return motion
}
