import {Object3D,Vector3} from 'three'
import {smooth} from './math.ts'
import {hour,skyPhase,wish} from './atmosphere.ts'
import {wolfSite,wolfVisitor,moonGlade} from './moon-glade.ts'
import {developmentSeconds,doubleExposure,exposureSite,exposureVisitor,exposureClue,plateLight} from './double-exposure.ts'
import {lunarWolf} from './lunar-wolf.ts'
import {circuit,wolfWalk} from './lunar-wolf-walk.ts'
import {moonAurora} from './moon-aurora.ts'
import type {Destination} from './trail-state.ts'
import type {Update,World} from './world.ts'
import type {Boundaries} from './walk.ts'
import type {Art} from './paint.ts'

export function moonWatch(w:World,bounds:Boundaries,art:Art,small:boolean,tell:(text:string)=>void,
  active:()=>boolean,reduce:()=>boolean){
  const glade=moonGlade(w,bounds,art,small)
  const photograph=doubleExposure(w,bounds,tell,active,reduce,()=>reveal(reduce()?1:0))
  const wolf=lunarWolf(),{root}=wolf
  const {x,z,yaw}=wolfSite
  root.rotation.y=yaw
  root.position.set(x,w.ground(x,z),z)
  root.scale.setScalar(1.43)
  root.visible=false
  w.root.add(root)
  const glow=moonAurora(root,small)
  const anchor=new Object3D(),snout=new Vector3()
  anchor.position.set(0,.98,.41)
  anchor.name='The moon wolf'
  root.add(anchor)
  const breath=root.getObjectByName('Moon call')??anchor
  // Publish the animal as a walker. Its old footprints are not scenery,
  // and a visitor restored beside a moving shoulder can always back out.
  const body=[-1,-.38,.24,.86].map(u=>({x,z,r:.525,u,pedestrian:true}))
  const stride=wolfWalk(wolf,w.ground)
  let call=0,step=0,wait=2.4,weight=0,focused=false,arrival=0
  // The exposure is the only persistent unlock. Reloading a plate
  // settles its image immediately, without replaying the first shutter.
  function reveal(value:number){
    if(value===1&&arrival<1)bounds.outside.push(...body)
    if(value<1&&arrival===1){
      for(const d of body){
        const i=bounds.outside.indexOf(d)
        if(i>=0)bounds.outside.splice(i,1)
      }
    }
    arrival=value
    root.visible=value>0
  }
  function place(phase=step,speed=weight){
    stride(phase,speed)
    const s=Math.sin(root.rotation.y),c=Math.cos(root.rotation.y)
    for(const d of body){
      d.x=root.position.x+s*d.u
      d.z=root.position.z+c*d.u
    }
  }
  place()
  function settled(){
    const {current,next}=hour()
    return arrival===1&&call===0&&current===next
  }
  w.addAction({species:'wolf',anchor,reach:4.86,radius:1.15,
    focus:value=>focused=value,
    get label(){return hour().current>.5?'Call the dawn':'Call the moon'},
    enabled:()=>active()&&settled(),
    use(){
      if(!active()||!settled())return
      tell('')
      wish(hour().current>.5?0:1)
      call=.00001
    }})
  const tick:Update=(time,dt,eye)=>{
    glade(time,dt,eye)
    photograph.tick(time,dt,eye)
    if(!photograph.exposed)return
    const still=reduce(),night=skyPhase.value
    if(arrival<1){
      reveal(still?1:Math.min(1,arrival+dt/developmentSeconds))
      if(arrival===1)place()
    }
    if(!arrival)return
    const prev=call
    if(call>0)call+=dt/6
    if(call>=1)call=0
    const distance=(p:{x:number,z:number})=>(eye.x-p.x)**2+(eye.z-p.z)**2
    const range=distance(wolfSite)
    root.visible=range<(small?49:76)**2
    if(!root.visible)return
    // A half-exposed plate holds the wolf on its mark. If the visitor
    // approaches during a circuit, finish the bend and settle there.
    const returning=!photograph.solved||distance(exposureSite)<5.5**2||distance(wolfVisitor)<1.5**2
    const hold=still||call>0||focused||distance(root.position)<2.52**2
    if(!hold&&dt>0){
      if(!step&&(returning||range>24**2))wait=2.4
      else if(wait>0)wait=Math.max(0,wait-dt)
      else{
        step+=dt*(returning?1.56:1.11)
        if(step>=circuit){step=0;wait=10.5}
      }
    }
    const target=hold?0:smooth(0,1.5,step)*smooth(circuit,circuit-1.5,step)
    const moving=step>0||weight>0
    if(moving)weight=still||!step?0:weight+(target-weight)*(1-Math.exp(-dt*16))
    // Walk in on the last two strides of the normal circuit, ending on
    // the exact mark. This entrance never becomes a roaming save point.
    const phase=arrival<1?circuit-2.74*(1-arrival):step
    const speed=arrival<1?smooth(.92,.5,arrival):weight
    if(arrival<1||moving)place(phase,speed)
    const dx=eye.x-root.position.x,dz=eye.z-root.position.z,d2=dx*dx+dz*dz
    const s=Math.sin(root.rotation.y),c=Math.cos(root.rotation.y)
    const bearing=Math.atan2(dx*c-dz*s,dx*s+dz*c-.64*1.43)
    const interest=smooth(49,18,d2)*smooth(2.57,1.69,Math.abs(bearing))
    wolf.tick(time,dt,call,night,still,Math.sin(bearing)*.51*interest,phase,speed,arrival)
    glow(time,dt,call,night,still,d2)
    if(prev>0&&prev<.2&&call>=.2)w.sound('howl',breath.getWorldPosition(snout))
  }
  function destination():Destination{
    const {day,night}=photograph.record()
    const camera={x:exposureVisitor.x,z:exposureVisitor.z,label:'Two exposures'}
    if(day&&night)return {...camera,note:exposureClue}
    const {current,next}=hour()
    const sky=plateLight(current)
    const wanted=day?'night':'day'
    if(!day&&!night)return {...camera,note:'Head east past the Supper Bell to Moon Cape. Stand behind the brass camera and capture sunlight or moonlight on the glass.'}
    const light=day?'moonlight':'sunlight'
    // Both the wolf and the bells can be changing the light. Never send
    // the player to reverse a change that will give them the missing shot.
    if(sky===wanted)return {...camera,note:'Stand behind the brass camera, facing the wolf. Capture '+light+' on the same plate.'}
    if(plateLight(next)===wanted)return {...camera,note:'The light is changing. Wait by the brass camera, then capture '+light+' on the same plate.'}
    return {x:wolfVisitor.x,z:wolfVisitor.z,label:'The moon wolf',
      note:'Go beyond the camera to the silver wolf. Call the '+(day?'moon':'dawn')+', then return to the same glass plate.'}
  }
  function restore(data?:unknown){
    const r=data as {exposure?:unknown,howl?:number,step?:number}|undefined
    photograph.restore(r?.exposure)
    call=photograph.exposed&&typeof r?.howl==='number'&&r.howl>0&&r.howl<1?r.howl:0
    step=photograph.solved&&typeof r?.step==='number'&&r.step>0&&r.step<circuit?r.step:0
    wait=step?0:2.4
    weight=0;focused=false
    place()
    reveal(photograph.exposed?1:0)
  }
  return {tick,destination,restore,record:()=>({exposure:photograph.record(),howl:call,step}),
    get discovered(){return photograph.exposed},get present(){return arrival===1},
    get solved(){return photograph.solved},get howling(){return call>0}}
}
