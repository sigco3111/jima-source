import {at,V} from './shape.ts'
import {lumaY} from './luma-plan.ts'
import {skyPhase} from './atmosphere.ts'
import {smooth,TAU} from './math.ts'
import type {World,Update} from './world.ts'
import type {Satchel} from './satchel.ts'
import {sunplumCart} from './crown-market-cart.ts'

const {sin,cos,abs,max,min}=Math
export const marketSite={x:226.35,z:-28.87,angle:-2.84}
const {x,z,angle}=marketSite,c=cos(angle),s=sin(angle)
// The main counter and two woven panniers stand behind the flower's
// south-east edge. Collision follows the feet, clear of the high valance.
export function marketClear(px:number,pz:number,r=.222){
  const dx=px-x,dz=pz-z
  if(abs(dx)>2.36+r||abs(dz)>1.54+r)return true
  const u=c*dx-s*dz,v=s*dx+c*dz
  const a=abs(u)-1.613,b=abs(v-.108)-.84
  if(a<r&&b<r&&(a<=0||b<=0||a*a+b*b<r*r))return false
  for(const side of [-1,1])if((u-side*1.807)**2+(v-.057)**2<(.374+r)**2)return false
  return true
}

// Never borrow from the chest, encroach on Latchback's ingredients,
// or spend reeds if there's already fruit stored for the kiln.
function offer(bag:Satchel){
  const stored=(item:'reed'|'braid'|'lens'|'sunplum')=>bag.count(item)+bag.count(item,'chest')
  if(bag.firing!==null)return '가마가 따뜻해요. 수즈가 유리가 식을 때까지 다음 바구니를 옆에 두었어요.'
  if(bag.has('sunplum'))return '주머니에 해살자두가 있어요. 가마에는 하나면 충분하니 갈대는 다음 바구니를 위해 남겨 두세요.'
  if(bag.count('sunplum','chest'))return '상자에 해살자두가 있어요. 가마에 가기 전에 주머니로 옮기세요.'
  if(!bag.has('reed',2))return '수즈는 해살자두 하나에 여분 소금 갈대 둘을 바꿔 줘요. 남쪽 습지에서 황금 술을 찾아보세요.'
  if(stored('reed')<4&&!stored('braid')&&!stored('lens'))
    return '래치백의 땋은 줄을 위해 소금 갈대 둘은 남겨 두세요. 수즈가 둘을 더 바꿔 주거나, 과수원에서 해살자두를 딸 수 있어요.'
  return ''
}

export function crownMarket(w:World,bag:Satchel,calm:()=>boolean,tell:(text:string)=>void):Update{
  const group=at(w.root,[x,lumaY+.032,z],angle)
  group.name='수즈의 해살자두 수레'
  const {details,pivot,beam,left,right,plum,sheaf,glow}=sunplumCart(group)
  const anchor=at(group,[0,1.345,.409])
  anchor.name='여분 갈대를 해살자두와 바꾼다'
  const point=anchor.getWorldPosition(V()),eye=w.camera.position,ray=V(),forward=V()
  const reach=2.78,radius=.57
  let focus=false,t=3,traded=false
  const enabled=()=>t>=3&&!bag.isOpen&&(eye.x-x)*s+(eye.z-z)*c>.712&&point.distanceToSquared(eye)<=reach*reach
  const price=()=>offer(bag)?'해살자두 · 여분 갈대 2':'갈대 2개를 해살자두 1개와 바꾼다'
  w.addAction({anchor,radius,reach,enabled,get label(){return price()},focus:on=>{focus=on},
    use(){
      if(!enabled())return
      const d=ray.subVectors(point,eye).length()
      const along=w.camera.getWorldDirection(forward).dot(ray)
      if(along<0||d*d-along*along>(radius+.36*d)**2)return
      const note=offer(bag)
      if(note){
        t=2.01;traded=false
        tell(note)
        w.sound('seed',point)
        return
      }
      // offer guarantees an empty sunplum stack, so a single fruit fits.
      // Keep the refund if inventory limits ever change.
      if(!bag.use('reed',2))return
      if(!bag.acquire('sunplum')){bag.acquire('reed',2);return}
      t=0;traded=true
      tell('소금 갈대 둘에 해살자두 하나. 저울이 기울고 익은 열매가 주머니로 굴러 들어와요.')
      w.sound('chime',point)
    }})
  return (time,dt,viewer)=>{
    t=min(3,t+dt)
    const d=point.distanceToSquared(viewer)
    group.visible=d<82**2
    if(!group.visible)return
    details.visible=d<28**2
    glow.color.setScalar(.84+.23*skyPhase.value+(focus?.18:0))
    pivot.visible=d<43**2
    if(!pivot.visible)return
    const still=calm(),active=traded&&t<3
    // The two suspended pans remain level while the pivot and pointer
    // turn. The right pan hands over its fruit and the left takes payment.
    const load=active?(still?1:smooth(.105,.79,t)*(1-smooth(2.13,3,t))):0
    const swing=still?0:.021*sin(1.28*time)+.049*sin(t*TAU*1.46)*load
    const a=-.097+.274*load+swing
    beam.rotation.z=a
    left.position.set(-.457*cos(a),-.457*sin(a),0)
    right.position.set(.457*cos(a),.457*sin(a),0)
    const give=active&&!still?smooth(.94,1.58,t):0
    plum.position.set(0,.163*sin(Math.PI*give),.389*give)
    plum.scale.setScalar(active?(still?.01:max(.006,1-give,smooth(2.47,3,t))):1)
    sheaf.visible=active
    if(active)sheaf.scale.setScalar(still?1:max(.003,smooth(0,.34,t)*(1-smooth(1.92,2.41,t))))
  }
}
