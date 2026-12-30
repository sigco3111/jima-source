import {fitNormals} from './fit-normals.ts'
export {fitNormals}
import * as T from 'three'
import type {Fit,Joint} from './people.ts'
import {frameBuild,type Look} from './recipe.ts'
import type {Cage} from './form.ts'
import {smooth,clamp} from './math.ts'
import {fittingPlanes,shoulderFold,collarEase} from './body-planes.ts'
import {physique} from './physique.ts'
import {regionalFields} from './body-regions.ts'
import {gradePilotSleeve} from './sleeve-fold.ts'

type Handle={s:number,shoulder:Joint,wrist:Joint}
const {abs,max,min}=Math
const signed=(v=0)=>Number.isFinite(v)?clamp(v,-1,1):0
const span=(v:number,a:number,b:number)=>clamp((v-a)/(b-a))
type Taps={side:number,rigid:boolean}

type Template={body:Record<string,T.BufferAttribute>,fit:Fit}
const templates=new WeakMap<T.BufferGeometry,Template>()

/** Keep the costume pattern in the same rest space as its UVs. The
 * fitting mesh itself is mutable and may already have been resized. */
export function restPattern(geometry:T.BufferGeometry,fit:Fit):Template{
  return templates.get(geometry)??{body:geometry.attributes as Template['body'],fit}
}

// Track the same landmarks that define the subdivision cage. Shins and
// thighs lengthen about the ankle. The pelvic bridge moves with the hip,
// and the spine takes up the difference above the belt. Fit the curved
// waist once so a live drag only needs two powers of the rise amount.
function riseGuide(f:Fit,knee:number,ankle:number){
  const k=f.scale,h=(f.head-f.hip)/k
  const broad=f.name==='Isao',lift=broad?.0197:0
  const upper=(f.hip-knee)/k
  const start=f.rise??0,end=start>.5?-start:1-start
  const half=end*.5,step=.078*half/k
  const crest=(t:number)=>lift*(1-smooth(.139,.276,t))
  const bell=(d:number)=>Math.exp(-d*d)
  const spine=(t:number,height:number)=>{
    const lumbar=(height-.269)*.603+.079*.397
    return (broad?.0157:.0186)*bell((t-lumbar)/.113)-.008*bell((t+.016)/.079)
  }
  return (field:Float32Array,i:number,dist:number,y:number,z:number,arm:number)=>{
    if(arm>=.999999||y>f.head-.058*k){
      field[i+7]=.024
      return
    }
    const weight=1-arm,level=(y-f.hip)/k
    let t=level
    if(broad){
      // Invert the small pelvic lift before locating the belt. Otherwise
      // the broad frame carries its waist above the intended centre.
      for(let j=0;j<3;j++)t=level-(level<0?
        lift*smooth(.273,.784,1+t/upper):crest(t))
    }
    // The top thigh loop is 79.3% of the femur above the knee.
    // Respect its sloped binding and the dip at the centre seam, so a
    // shorter upper leg still has room to slide below the pelvic bridge.
    let leg=1
    if(t<-.054){
      const outside=signed(((dist-f.leg)/k+(broad?.0176:.0078))/(broad?.071:.075))
      const front=signed((z/k+.008)/(broad?.077:.084))
      const welt=(.013*outside-.0037*front)*.48
      const top=-.207*upper+welt
      const seam=-.054-.014*(1-smooth(.013,.062,dist/k))
      const fraction=span(f.hip+k*(t-welt*smooth(-.42*upper,top,t)),ankle,f.hip)
      leg=fraction+(1-fraction)*smooth(top,seam,t)
    }
    const waist=span(t,.079,h-.269)
    field[i+7]=.024*arm+weight*(.102*leg-.078*waist)
    if(t<-.115)return
    // Interpolate both the raised iliac crest and the lumbar curve
    // through the midpoint and opposite end of the ruler.
    const a=t-step*waist,b=t-2*step*waist
    if(broad&&waist>0){
      const y0=crest(t),y1=crest(a)-y0,y2=crest(b)-y0
      field[i+7]+=weight*k*(4*y1-y2)/end
      field[i+8]=weight*k*(y2-2*y1)/(end*half)
    }
    const z0=spine(t,h),z1=spine(a,h-step)-z0,z2=spine(b,h-2*step)-z0
    field[i+9]=weight*k*(4*z1-z2)/end
    field[i+10]=weight*k*(z2-2*z1)/(end*half)
  }
}

// The pilot's folded jacket is cut from a flat pattern. Take in the
// flanks towards the rib cage and rotate the shoulder seam down before
// grading sizes. Work in the unposed pattern so buttons, pocket corners
// and stitches use exactly the same displacement as their cloth.
function pilotDarts(f:Fit,shoulder:number,wrist:number,socket:number){
  const k=f.scale,broad=f.name==='Isao',knee=(f.hip-.087*k)*.522/k
  return (p:Float32Array,i:number,arm:number)=>{
    if(arm>1.01)return
    const x=p[i],y=p[i+1],z=p[i+2]
    const level=(y-f.hip)/k,high=(f.head-y)/k
    const leg=smooth(-knee-.235,-knee+.069,level)
    const taper=smooth(-.155,.075,level)
    const ribs=smooth(.182,.324,high)
    const side=smooth(.025,.186,abs(x)/k)
    const front=smooth(-.067,.128,z/k)
    const waist=(1-arm)*leg*(.057+.111*side)*(1+.114*taper)*ribs
    const seat=(1-arm)*leg*(1-taper)*(.041+.091*side)
    const tuck=(broad?1:.66)*(waist*taper+seat)
    const upper=smooth(.036,.169,(y-wrist)/k)
    const sleeve=arm*upper*(broad?1:.81)
    const sign=Math.sign(x),lane=x-sign*socket
    const peak=smooth(-.056,.062,(shoulder-y)/k)
    const outer=smooth(.095,.227,abs(x)/k)
    // The underarm seam turns outwards before the sleeve hangs.
    const bridge=4*arm*(1-arm)*smooth(.016,.055,high)*(1-smooth(.202,.278,high))
    const pit=smooth(.11,.207,high)*(1-smooth(.233,.307,high))
      *(1-smooth(0,.055,(abs(x)-socket)/k))
    p[i]+=sign*k*(.0148*bridge+.0146*pit*arm)-x*tuck-lane*sleeve*(.091+.091*peak)
    // Let the inside edge fall from the sleeve head in a shallow arc.
    const hang=pit*arm*smooth(.034,-.036,sign*lane/k)
    p[i+1]-=k*(.012*outer*smooth(.018,.062,high)*(1-smooth(.111,.219,high))+.018*hang)
    const dart=leg*ribs*(1-arm)*(broad?1:.66)
    p[i+2]-=z*(dart*(.096-.035*front)+sleeve*(.075+.079*peak))
  }
}

// Keep the ribbed cuff and the cap under the mantle at full size.
// The softer cloth gathers over the wrist. Grade the forearm towards
// that gather, and give the fleece more clearance near the pouch.
function sleeveDarts(f:Fit,shoulder:number,wrist:number,socket:number,fleece:boolean){
  return (p:Float32Array,i:number,arm:number)=>{
    if(arm<=0||arm>1.01)return
    const drop=(shoulder-p[i+1])/f.scale,rise=(p[i+1]-wrist)/f.scale
    const cuff=fleece?smooth(.087,.149,rise):smooth(.109,.165,rise)
    const upper=smooth(.017,.128,drop)
    const weight=arm*cuff*upper*(fleece?.14:.14-.03*smooth(.24,.315,drop))
    p[i]-=weight*(p[i]-Math.sign(p[i])*socket)
    p[i+2]*=1-weight
  }
}

/** Shape the underlying skeleton and all attached points at rest.
 * Finger and lens assemblies translate with the body while keeping
 * their contact dimensions. Never accumulate edits between drags. */
export function bodySculpt(mesh:T.SkinnedMesh,form:Fit,arms:Handle[],joints:Joint[],cage?:Cage){
  const f={...form}
  const k=f.scale,hip=f.hip,unit=f.chest
  const shoulder=cage?arms[0].shoulder.rest.y:f.head-.105*k
  const socket=cage?abs(arms[0].shoulder.rest.x):unit
  const wrist=cage?arms[0].wrist.rest.y:shoulder-f.arm
  const ankle=cage?joints.find(j=>j.name==='Foot -1')!.rest.y:.087*k
  const knee=joints.find(j=>j.name==='Knee -1')!.rest.y
  const guide=cage?riseGuide(f,knee,ankle):undefined
  const end=joints.find(q=>q.name==='Rib cage')!.slot
  const type:Taps[]=joints.map(j=>{
    const i=arms.find(a=>j.slot>=a.shoulder.slot&&j.slot<(a.s<0?arms[1].shoulder.slot:end))
    const rigid=/Expedition camera|Cord pivots|Cord bight|Compass|Stylus|Ledger/.test(j.name)
    return {side:i?.s??0,rigid}
  })
  const attr=mesh.geometry.attributes
  const source=(attr.position.array as Float32Array).slice()
  if(cage){
    const body={...attr,position:new T.BufferAttribute(source,3),normal:attr.normal.clone()}
    templates.set(mesh.geometry,{fit:f,body:body as Template['body']})
  }
  const base=joints.map(j=>j.rest.clone())
  const controls=cage?.positions.map(v=>v.clone())
  const planes=cage&&f.name!=='Rin'?fittingPlanes(f,shoulder,socket,wrist,knee,ankle):undefined
  const fold:number[]=[]
  const slope=planes?14:cage?11:8,depthIndex=slope+1,C=slope+2
  const n=attr.position.count,head=n+joints.length,total=head+(controls?.length??0)
  const field=new Float32Array(C*total),lanes=new Float32Array(total)
  function coefficients(i:number,x:number,y:number,z:number,arm:number){
    lanes[i]=arm
    const p=C*i
    if(arm>1.01)return
    const side=x<0?-1:1,dist=x*side
    const neck=1-smooth(cage?f.head-.08*k:shoulder+.025*k,f.head+.029*k,y)
    const foot=smooth(ankle+.014*k,ankle+.142*k,y)
    const palm=smooth(wrist+.018*k,wrist+.147*k,y)
    const cuffs=(1-arm)*foot+arm*palm
    const torso=span(y,hip,f.head)
    const mass=neck*smooth(hip-.29*k,hip+.097*k,y)
    const clavicle=smooth(.273,.765,torso)*neck
    const lumbar=1-smooth(.085,.452,torso)
    const centre=clamp(dist/unit,0,1)
    const front=1-.27*smooth(.118,.187,abs(z)/k)
    const u=1-arm
    // Keep hip, knee and ankle on the same vertical axis. Start
    // widening into the torso above the hip on the bare fitted rig.
    const leg=1-smooth(cage?hip:hip-.07*k,hip+.087*k,y)
    const horizontal=side*(1-foot*max(0,1-dist/f.leg))
    const knuckle=span(shoulder-y,0,cage?shoulder-wrist:f.arm)
    // Girth around the spine except where the nearest pivot belongs
    // to an arm or leg. Translation of their pivots is applied once.
    // Cloth already has ease around the waist and folded sleeves.
    // Grade the shell by the change in the underlying body radius.
    const legWidth=(x-horizontal*f.leg)*(cage?.147:.121)*foot+horizontal*.009*k
    const trunk=x*(cage?.067+.108*(1-clavicle):.054+.069*(1-clavicle))*neck
    field[p]=u*(legWidth*leg+trunk*(1-leg))+
      arm*(side*.013*k+(x-side*socket)*(cage?.182:.129)*palm)
    field[p+1]=z*cuffs*front*(cage?.129+mass*.061:.098+mass*.045)*neck
    field[p+2]=side*(u*centre*clavicle+arm)*.031*k
    field[p+3]=z*u*clavicle*.042
    field[p+4]=u*lumbar*(horizontal*.014*k*leg+x*(cage?.168:.091)*(1-leg))
    field[p+5]=u*lumbar*(.063*(1-leg)+leg*.048)*z*cuffs*(cage?1:.801)
    field[p+6]=-knuckle*.054*k*arm
    if(cage&&(i<n||i>=head)){
      planes?.(field,p+11,x,y,z,arm)
      const q=shoulderFold(f,socket,dist,y,z)
      if(q)fold.push(i,side*q,-.875*q,q)
    }
    if(guide)guide(field,p,dist,y,z,arm)
    else field[p+7]=(.102*span(y,ankle,hip)-.078*torso)*u+arm*.024
    // Grade the collar outwards from the neck and carry each entire arm
    // chain, including the wrist and fingers, with its shoulder socket.
    const clavicleEnd=smooth(.034*k,socket,dist)*smooth(.42,.91,torso)
    field[p+slope]=-.016*k*(arm+u*clavicleEnd)
    // Add depth in the upper rib cage. Keep the spine, throat and arm
    // sockets on their centre lines. Ease around the side into the back.
    const thorax=smooth(.24,.65,torso)*smooth(1.01,.81,torso)
    field[p+depthIndex]=u*thorax*z*(.054+.081*smooth(-.03,.067,z/k))
  }
  let pilotSleeve:ReturnType<typeof gradePilotSleeve>|undefined
  function grade(cut:number){
    const dart=cut===7?pilotDarts(f,shoulder,wrist,socket):
      cut===6||cut===9?sleeveDarts(f,shoulder,wrist,socket,cut===9):undefined
    for(let i=0;i<n;i++){
      let arm=0
      for(let k=0;k<4;k++){
        const j=type[attr.skinIndex.getComponent(i,k)]
        const w=attr.skinWeight.getComponent(i,k)
        if(j.rigid&&w>.5){arm=2;break}
        if(j.side)arm+=w
      }
      dart?.(source,i*3,arm)
      coefficients(i,source[i*3],source[i*3+1],source[i*3+2],arm)
    }
    if(cut>=6&&cut<=9)pilotSleeve=gradePilotSleeve(source,lanes,f,wrist,cut)
  }
  base.forEach((v,i)=>{
    coefficients(n+i,v.x,v.y,v.z,type[i].rigid?2:+!!type[i].side)
    if(!cage)return
    // Ribs pivot at the spine. Only their surface follows the curved
    // compression field. Keep the bone chain at its exact segment ratios.
    const j=(n+i)*C
    field[j+7]=type[i].side||joints[i].name==='Neck'?.024:.102*span(v.y,ankle,hip)
    field[j+8]=field[j+9]=field[j+10]=0
  })
  controls?.forEach((v,i)=>{
    let amount=0
    for(const [joint,w] of cage!.weights[i])if(type[joint.slot].side)amount+=w
    coefficients(head+i,v.x,v.y,v.z,amount)
  })
  // Cache both displacement fields together on first use. Use the base
  // skeleton, even when the leg or arm controls have already been changed.
  let relief:Float32Array|undefined,garmentNormals:Float32Array|undefined
  const landmarks={shoulder,socket,wrist,knee,ankle,tailored:!cage}
  function volume(){
    const sample=physique(f,landmarks)
    const out=new Float32Array(total*6)
    for(let i=0;i<n;i++)sample(out,6*i,source[3*i],source[3*i+1],source[3*i+2],lanes[i])
    controls?.forEach((v,i)=>sample(out,6*(head+i),v.x,v.y,v.z,lanes[head+i]))
    return out
  }
  // Leave the joint slots empty. Only sample the unposed surface and
  // cage, after the first pattern cut and before any live dial offsets.
  let regions:ReturnType<typeof regionalFields>|undefined
  function regionMap(){
    const map=regionalFields(f,landmarks)
    for(let i=0;i<n;i++)map.sample(i,source[3*i],source[3*i+1],source[3*i+2],lanes[i])
    controls?.forEach((v,i)=>map.sample(head+i,v.x,v.y,v.z,lanes[head+i]))
    return map
  }
  // A thin torso with closely spaced sockets needs a little room at
  // the armhole. Cache this correction only on first entering that range.
  let narrow:number[]|undefined
  function narrowFrame(){
    const edge:number[]=[]
    for(let i=0;i<n;i++)collarEase(f,socket,i,source[3*i],source[3*i+1],source[3*i+2],lanes[i],edge)
    controls?.forEach((v,i)=>collarEase(f,socket,head+i,v.x,v.y,v.z,lanes[head+i],edge))
    return edge
  }
  const inv=mesh.skeleton.boneInverses
  const target=attr.position as T.BufferAttribute
  function easeSurface(changes:number[],weight:number,depth=weight){
    if(!weight)return
    for(let j=0;j<changes.length;j+=4){
      const i=changes[j],dx=changes[j+1]*weight,dy=changes[j+2]*weight,dz=changes[j+3]*depth
      if(i<n){
        target.array[3*i]+=dx
        target.array[3*i+1]+=dy
        target.array[3*i+2]+=dz
      }else{
        const v=cage!.positions[i-head]
        v.x+=dx;v.y+=dy;v.z+=dz
      }
    }
  }
  let graded=false
  function update(look:Look){
    // The frame starts at the shoulder sockets, while the smaller
    // change in girth carries through to the hips. Ease both effects
    // out at the limits of the individual anatomical controls.
    const frame=signed(frameBuild(look)),raw=signed(look.build),spread=signed(look.shoulders)
    const b=raw+.262*(1-raw*raw)*frame
    const s=spread+.371*(1-spread*spread)*frame
    const p=signed(look.pelvis),a=signed(look.arms)
    const drop=signed(look.slope),ribs=signed(look.ribcage)
    const cut=cage?5:look.outfit
    const recut=cut===6||cut===7||cut===9
    if(!graded){grade(cut);graded=true}
    const d=clamp(look.rise??0)-(f.rise??0),d2=d*d
    const F=signed(look.fullness),M=signed(look.muscle)
    const draw=1-.095*max(0,F)+.087*M
    const move=(i:number)=>{
      const j=i*C
      return field[j]*b+field[j+2]*s+field[j+4]*p+(planes?draw*field[j+11]:0)
    }
    const lift=(i:number)=>field[i*C+6]*a+field[i*C+7]*d+(cage?field[i*C+8]*d2:0)+(planes?draw*field[i*C+13]:0)+drop*field[i*C+slope]
    const depth=(i:number)=>field[i*C+1]*b+field[i*C+3]*s+field[i*C+5]*p+(cage?field[i*C+9]*d+field[i*C+10]*d2:0)+(planes?draw*field[i*C+12]:0)+ribs*field[i*C+depthIndex]
    form.build=b
    form.chest=f.chest+.013*k*b+.031*k*s
    form.arm=f.arm+.054*k*a
    form.leg=f.leg+.009*k*b+.014*k*p
    form.hip=f.hip+.102*d
    form.head=f.head+.024*d
    if(cage)form.rise=clamp(look.rise??0)
    for(let i=0;i<n;i++){
      target.setXYZ(i,source[3*i]+move(i),source[3*i+1]+lift(i),source[3*i+2]+depth(i))
    }
    controls?.forEach((v,i)=>{
      const j=head+i
      cage!.positions[i].set(v.x+move(j),v.y+lift(j),v.z+depth(j))
    })
    form.fullness=F;form.muscle=M
    if(F||M){
      const v=relief??=volume()
      const pos=target.array
      const full=F*(F<0?.52+.18*min(0,b)-.08*max(0,-M):1-.18*max(0,b)-.099*max(0,M))
      const tone=M*(M<0?.56+.21*min(0,b)-.13*max(0,-F):1-.28*max(0,F)-.17*max(0,b))
      for(let i=0,j=0;i<3*n;i+=3,j+=6){
        pos[i]+=full*v[j]+tone*v[j+3]
        pos[i+1]+=full*v[j+1]+tone*v[j+4]
        pos[i+2]+=full*v[j+2]+tone*v[j+5]
      }
      controls?.forEach((_,i)=>{
        const p=cage!.positions[i],j=6*(head+i)
        p.x+=full*v[j]+tone*v[j+3]
        p.y+=full*v[j+1]+tone*v[j+4]
        p.z+=full*v[j+2]+tone*v[j+5]
      })
    }
    const waist=signed(look.waist),deltoid=signed(look.deltoid),upper=signed(look.upperArm)
    const fore=signed(look.forearm),thigh=signed(look.thigh),calf=signed(look.calf)
    const regional=waist||deltoid||upper||fore||thigh||calf
    form.upperArm=form.forearm=form.thigh=0
    if(regional){
      const map=regions??=regionMap()
      // Reserve some thickness on a lean frame and clearance around
      // a full one when all the volume controls are used together.
      const lean=1+.2*min(0,b)+.18*min(0,F)+.12*min(0,M)
      const full=1-.12*max(0,b)-.2*max(0,F)-.14*max(0,M)
      const amount=(v:number)=>v*(v<0?lean:full)
      form.upperArm=amount(upper)
      form.forearm=amount(fore)
      form.thigh=amount(thigh)
      // On the fullest builds the front is already compressed in a
      // seated bend. Keep the width change but spare the abdomen.
      const belly=waist>0?1-smooth(.35,1,b)*smooth(.52,1,F):1
      easeSurface(map.waist,amount(waist),amount(waist)*belly)
      easeSurface(map.deltoid,amount(deltoid))
      easeSurface(map.upperArm,form.upperArm)
      easeSurface(map.forearm,form.forearm)
      easeSurface(map.thigh,form.thigh)
      easeSurface(map.calf,amount(calf))
    }
    if(cage&&f.name!=='Isao'){
      const thin=smooth(-.21,-1,b)*smooth(-.14,-1,s)
      if(thin)easeSurface(narrow??=narrowFrame(),thin*(1-.73*max(0,F))*(1-.48*max(0,M)))
      const tension=smooth(.67,-.94,a-.25*b)
      easeSurface(fold,tension*(1-.85*smooth(-.38,-1,b)*smooth(-.22,-1,s)))
    }
    pilotSleeve?.(target.array as Float32Array,form,wrist+lift(n+arms[0].wrist.slot))
    if(!cage&&(recut||b||s||p||d||a||F||M||drop||ribs||regional)){
      if(!recut)garmentNormals??=(attr.normal.array as Float32Array).slice()
      fitNormals(mesh.geometry)
    }else if(garmentNormals){
      attr.normal.array.set(garmentNormals)
      attr.normal.needsUpdate=true
    }
    base.forEach((v,i)=>{
      const j=n+i
      const pivot=joints[i].rest
      pivot.set(v.x+move(j),v.y+lift(j),v.z+depth(j))
      inv[i].makeTranslation(-pivot.x,-pivot.y,-pivot.z)
    })
    target.needsUpdate=true
    mesh.skeleton.update()
  }
  return update
}
