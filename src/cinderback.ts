import {Draw,V,at} from './shape.ts'
import {Color,DataTexture,Float32BufferAttribute,Group,LinearFilter,Mesh,MeshLambertMaterial,Vector3} from 'three'
import {skyPhase} from './atmosphere.ts'
import {clamp,smooth} from './math.ts'
import {badger} from './cinderback-coat.ts'
import {shell} from './cinderback-shell.ts'
import {furnace} from './cinderback-hearth.ts'
import type {World,Update} from './world.ts'
import type {Boundaries} from './walk.ts'

export const CINDERBACK={x:209,z:-49,angle:-.24}
export const fireDuration=4.8

// Bake the heat falloff into a second UV channel. One four-texel ramp
// gives the ironwork a hot edge while preserving the painted shadows
// on the brick faces. A common emission colour drives the whole hearth.
function reflections(root:Group,head:Group){
  const glow=new Color()
  const ramp=new DataTexture(new Uint8Array([
    0,0,0,255,255,31,3,255,
    0,0,0,255,255,114,26,255
  ]),2,2)
  ramp.channel=1
  ramp.minFilter=ramp.magFilter=LinearFilter
  ramp.needsUpdate=true
  const point=new Vector3()
  root.traverse(m=>{
    if(!(m instanceof Mesh)||!(m.material instanceof MeshLambertMaterial))return
    const {position,color}=m.geometry.attributes
    const warmth=new Float32Array(position.count*2)
    for(let i=0;i<position.count;i++){
      const {x,y,z}=point.fromBufferAttribute(position,i)
      const red=color.getX(i),light=.06+.92*Math.sqrt(red)
      let heat:number
      if(m.parent===head){
        heat=(.037+.17*smooth(-.23,.46,x)*smooth(-.25,.26,y))*light
      }else if(m.parent===root){
        const depth=Math.hypot(x,y-1.108,(z-.82)*.93)
        const inner=smooth(.615,.384,depth)*smooth(.44,.814,z)
        heat=(.74*inner+.24*smooth(.94,.423,depth))*light
        heat+=.225*smooth(1.531,1.976,y)*light
      }else{
        heat=(m.name==='Prism · setting'?.26:.136)*light
      }
      warmth[i*2]=.25+.5*clamp(heat)
      warmth[i*2+1]=.25+.5*clamp(.18+.51*color.getY(i)+.31*heat)
    }
    m.geometry.setAttribute('uv1',new Float32BufferAttribute(warmth,2))
    m.material.emissiveMap=ramp
    m.material.emissive=glow
  })
  return glow
}

/** The inventory owns the recipe. Start with the saved elapsed seconds
 * to restore silently. Keep the lens in its cradle until collection. */
export function createCinderback(w:World,bounds:Pick<Boundaries,'block'>,place=CINDERBACK,reduced=()=>false){
  const {x,z,angle}=place
  const root=at(w.root,[x,w.ground(x,z),z],angle)
  root.name='Cinderback'
  const anchor=at(root,[0,1.1,1.03])
  anchor.name='Cinderback'
  const coals=new Draw()
  const {vents,pose}=shell(root,coals)
  const face=badger(root)
  const {x:neckX,y:neckY,z:neckZ}=face.neck.position
  const {cook,lens}=furnace(root,coals,vents)
  const glow=reflections(root,face.neck)
  const {sin,cos,atan2,hypot,max,min,abs}=Math
  const s=sin(angle),c=cos(angle)
  bounds.block(x,z,1.45)
  // Protect both the forehead and the pan in its fully drawn position.
  bounds.block(x+(neckX-.089)*c+(neckZ+.112)*s,z-(neckX-.089)*s+(neckZ+.112)*c,.562)
  bounds.block(x+1.55*s,z+1.55*c,.372)

  let age=-1,withdraw=0,focused=false,attention=0
  const local=V()
  // The action radius includes the face. Do not allow the player to
  // reach the pan through the stonework from the far side of the shell.
  function canReach(eye:Vector3){
    const dx=eye.x-x,dz=eye.z-z
    return s*dx+c*dz>.92+.16*abs(c*dx-s*dz)
  }
  const tick:Update=(time,dt,eye)=>{
    if(age>=0)age=age+dt>=fireDuration-1e-9?fireDuration:age+dt
    withdraw=max(0,withdraw-dt)
    local.subVectors(eye,root.position)
    root.visible=local.lengthSq()<58*58
    if(!root.visible)return
    const reduce=reduced()
    const {stoke,deliver}=cook(time,age,smooth(0,.734,withdraw),reduce,local.lengthSq()>23*23)
    glow.setScalar((.42+.73*stoke+.41*skyPhase.value)*(1+(reduce?0:.071*sin(13.1*time))))
    const dx=c*local.x-s*local.z-neckX,dz=s*local.x+c*local.z-neckZ
    const distance=hypot(dx,dz)
    const curious=max(+focused,smooth(5.7,1.8,distance)*smooth(-.45,1,dz))
    attention+=dt>0?(curious-attention)*(1-Math.exp(-dt*5.8)):0
    const lean=reduce?.35:1
    const breath=sin(time*2.075)+.23*sin(time*4.31)
    pose(breath*lean,local.lengthSq()<25*25)
    const rouse=attention*lean,peek=stoke*.74+sin(Math.PI*deliver)
    const look=clamp(atan2(dx,max(.31,dz)),-.66,.24)
    const pitch=clamp(atan2(local.y-neckY,max(.3,distance)),-.32,.61)
    // The neck retreats as the fire rises. The ears relax after the
    // short final nod. The feet and firebox never leave their supports.
    face.neck.position.y=neckY+.017*breath*lean+.04*rouse-.041*stoke+.031*peek
    face.neck.position.z=neckZ+.037*rouse-.039*stoke
    face.neck.rotation.set(-.266-.346*pitch*rouse+.072*peek,-.767+.558*(look+.681)*rouse-.047*peek,
      lean*(.043*sin(time*1.482)-.087*peek),'YXZ')
    face.ears.rotation.x=lean*(.052*breath-.19*stoke+.13*sin(Math.PI*deliver))
    const blink=min(abs((time+.61)%4.382-2.191),abs((time+1.384)%8.77-4.385))
    const proud=sin(Math.PI*deliver)
    face.gaze.scale.y=(.026+.974*smooth(.015,.128,blink))*(1-.22*stoke-.29*proud)
  }
  const start=(since=0)=>{
    if(age>=0||!Number.isFinite(since)||since<0)return false
    withdraw=0
    age=min(since,fireDuration)
    cook(0,age,0,reduced())
    return true
  }
  function clear(){
    withdraw=age>=fireDuration?.734:0
    age=-1
    cook(0,age,smooth(0,.734,withdraw),reduced())
  }
  tick(0,0,w.camera.position)
  return {root,anchor,lens,start,clear,tick,canReach,focus:(on:boolean)=>{focused=on},
    get ready(){return age>=fireDuration},get elapsed(){return age}}
}
