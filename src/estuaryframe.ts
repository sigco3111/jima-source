import type {Cage} from './form.ts'
import type {Fit} from './people.ts'
import {smooth} from './math.ts'

const {abs,exp,sign}=Math
const pad=(x:number,y=0)=>exp(-x*x-y*y)
const armRoot=/^(Shoulder|Clavicle|Upper roll|Elbow|Wrist|Radius|Lower roll|Carpus|Thumb|Index|Middle|Ring|Little) /

// The keeper carries her weight lower than the broad, ocean-going pilot.
// Three stations are fixed to the skeleton. The pattern and the joint
// targets can then follow the same shape on a live size change.
export function estuaryFrame(c:Cage,f:Fit){
  const u=.001*f.scale,axis=f.chest/u+8
  const joint=83+f.arm*.531/u,forearm=.469*f.arm/u
  const slots:number[]=[]
  for(let i=0;i<c.positions.length;i++){
    const q=c.positions[i],y=(f.head-q.y)/u,h=(q.y-f.hip)/u
    if(y<15||h< -361)continue
    let limb=0
    for(const [j,w] of c.weights[i])limb+=(slots[j.slot]??=+armRoot.test(j.name))*w
    const x=abs(q.x)/u,z=q.z/u
    const front=smooth(0,52,z),back=smooth(0,-65,z)
    const a=x-axis,b=y-joint
    const m=1-limb
    let dx=0,dy=0,dz=0
    if(limb>0){
      const v=limb*smooth(42,142,y)*smooth(forearm-2,forearm-92,b)
      const weight=.153*pad((b+129)/122)+.052*pad((b-61)/137)
      dx-=v*weight*a
      dz-=v*(.134*pad((b+118)/159)+.072*pad((b-77)/71))*z
      dx-=limb*smooth(-7,43,a)*pad((y-114)/64)*5.32
    }
    if(m>0){
      const sweep=pad((x-57)/40,(y-165+.17*x)/57)
      const r=pad((x-50)/69,(y-196)/70)
      const side=smooth(33,105,x)
      const waist=pad((y-297)/54)
      const edge=pad((y-334)/70)
      const hip=pad((h+28)/102)*smooth(51,139,x)
      const thigh=pad((h+155)/111)*smooth(46,116,x)
      dx+=m*(4.63*hip+5.57*thigh+side*(.53*waist-2.15*edge+1.31*r))
      dz+=m*front*(9.60*sweep-8.4*pad(x/38,(y-174)/39)-3.78*pad((y-217)/27)
        +2.2*pad(x/36,(y-258)/45)+.042*z*(edge+1.57*thigh))
      dz-=m*back*(6.02*pad((x-87)/46,(y-161)/68)+6.91*pad((h+27)/75))
      dy-=m*r*.817
    }
    const gain=smooth(15,41,y)*smooth(-361,-261,h)*u
    q.x+=gain*sign(q.x)*dx
    q.y+=gain*dy
    q.z+=gain*dz
  }
}
