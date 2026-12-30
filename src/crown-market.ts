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
  if(bag.firing!==null)return 'The kiln is warm. Suzu has put the next basket aside until your glass is cool.'
  if(bag.has('sunplum'))return 'You have a sunplum in your pouch. One is enough for the kiln, so keep your reeds for the next basket.'
  if(bag.count('sunplum','chest'))return 'You have a sunplum in the chest. Move it into your pouch before visiting the kiln.'
  if(!bag.has('reed',2))return 'Suzu trades one sunplum for two spare salt reeds. Look for golden tassels in the southern marsh.'
  if(stored('reed')<4&&!stored('braid')&&!stored('lens'))
    return 'Keep two salt reeds for Latchback’s braid. Suzu will trade for two more, or you can pick a sunplum in the orchard.'
  return ''
}

export function crownMarket(w:World,bag:Satchel,calm:()=>boolean,tell:(text:string)=>void):Update{
  const group=at(w.root,[x,lumaY+.032,z],angle)
  group.name='Suzu’s sunplum cart'
  const {details,pivot,beam,left,right,plum,sheaf,glow}=sunplumCart(group)
  const anchor=at(group,[0,1.345,.409])
  anchor.name='Trade spare reeds for a sunplum'
  const point=anchor.getWorldPosition(V()),eye=w.camera.position,ray=V(),forward=V()
  const reach=2.78,radius=.57
  let focus=false,t=3,traded=false
  const enabled=()=>t>=3&&!bag.isOpen&&(eye.x-x)*s+(eye.z-z)*c>.712&&point.distanceToSquared(eye)<=reach*reach
  const price=()=>offer(bag)?'Sunplum · 2 spare reeds':'Trade 2 reeds for 1 sunplum'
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
      tell('Two salt reeds for one sunplum. The scale tips and a ripe fruit rolls into your pouch.')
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
