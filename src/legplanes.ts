import type {Cage,Weight} from './form.ts'
import type {Fit,Joint,Tailor} from './people.ts'
import type {limbSurface} from './limb-surface.ts'
import type {SkinnedMesh} from 'three'
import {smooth,mix} from './math.ts'

const {abs,exp,max,min,sqrt}=Math
const legJoint=/^(Hip|Knee|Knee fold|Foot) -?1$/
const g=(x:number)=>exp(-x*x)
const spot=(u:number,v:number)=>exp(-u*u-v*v)

type Limb={s:number,thigh:Joint,knee:Joint,foot:Joint}
type Chain=Limb&{fold:Joint,source?:Cage}
const chains=new WeakMap<Joint,Chain>()

/** Register after the garment sockets to leave all existing bone slots
 * unchanged. Run the returned updater after IK, even in a fitting pose. */
export function installKnees(g:Tailor,legs:Limb[]){
  const links=legs.map(leg=>{
    const fold=g.joint('Knee fold '+leg.s,leg.knee.rest.clone())
    const link={...leg,fold,source:g.source}
    for(const joint of [leg.thigh,leg.knee,leg.foot,fold])chains.set(joint,link)
    return link
  })
  return ()=>{
    for(const {thigh,knee,fold} of links)fitKnee(thigh,knee,fold)
  }
}

/** Bisect the flexion and replace the volume lost to linear skinning.
 * The squared sine of half the relative angle has zero slope at rest
 * and is invariant under quaternion sign changes. Only the patella
 * support expands. Both limb lengths and the foot pivot stay fixed. */
export function fitKnee(thigh:Joint,knee:Joint,fold:Joint){
  fold.position.copy(knee.position)
  fold.quaternion.copy(thigh.quaternion).slerp(knee.quaternion,.5)
  const bend=1-thigh.quaternion.dot(knee.quaternion)**2
  fold.scale.set(1+.147*bend,1+.052*bend,1+.209*bend)
}

/** Measure the actual medial support in the folded-leg study, once per
 * fit. Skin only the candidate rows in actor space, before world matrices
 * update. The broadest calf often rests lower than the kneecap itself. */
export function foldedContact(mesh:SkinnedMesh,knee:Joint,surface?:ReturnType<typeof limbSurface>){
  const {fold,thigh,s}=chains.get(knee)!
  const {position:p,skinIndex:index,skinWeight:weight}=mesh.geometry.attributes
  const bind=surface?.bindPositions()??p
  const bones=mesh.skeleton.bones as Joint[]
  const local=knee.position.clone(),ids:number[]=[]
  for(let i=0;i<p.count;i++){
    const j=bones[index.getX(i)]
    if((j===knee||j===thigh||j===fold)&&abs(bind.getY(i)-knee.rest.y)<.65*(thigh.rest.y-knee.rest.y))ids.push(i)
  }
  return ()=>{
    fitKnee(thigh,knee,fold)
    surface?.refreshLeg(s)
    let low=Infinity
    for(const i of ids){
      let y=0
      for(let rank=0;rank<4;rank++){
        const w=weight.getComponent(i,rank)
        if(!w)continue
        const j=bones[index.getComponent(i,rank)]
        local.fromBufferAttribute(p,i).sub(j.rest).multiply(j.scale).applyQuaternion(j.quaternion)
        y+=w*(local.y+j.position.y)
      }
      low=min(low,y)
    }
    return low
  }
}

function articulate(c:Cage,i:number,chain:Chain,t:number,height:number,z:number,
  upper:number,lower:number,v:number){
  const {thigh,knee,foot,fold,source}=chain
  let skin:Weight[]
  if(height<218){
    // Keep the heel pad rigid. Carry the instep with the foot a little
    // farther up than the Achilles, with zero slope at both ends.
    const crease=height-14*smooth(20,61,z)*((height-160)/95)**2
    const u=max(0,min(1,(crease-46)/172))
    // Separate dorsal and rear falloffs let the tendon turn under load
    // while preserving the ankle's depth when the toes point down.
    const flex=smooth(-34,39,z)
    const back=7.6+u*(9*u-14)
    const front=-2.92+u*(8.98-4.6*u)
    const shape=mix(back,front,flex)-flex*(1-flex)*(4.6-3.8*u)
    const shin=u*u*(3-2*u)+(u*(1-u))**2*shape
    skin=shin<=0?[[foot,1]]:shin>=1?[[knee,1]]:[[knee,shin],[foot,1-shin]]
  }else{
    if(t<-.612*lower||t>.45*upper||c.weights[i].some(([j])=>j!==thigh&&j!==knee&&j!==fold))return
    // Spread the crease farther down the calf. Slow the handoff again
    // across the two muscle bellies so they clear each other in flexion.
    const rear=(.5-.5*v)**2
    const length=t<0?min(lower-132,(.456+.152*rear)*lower):.448*upper
    const d=max(-1,min(1,t/length))
    const split=d*(1.5-.5*d*d-.18*rear*(1-d*d)**5-(t>0?1.87:1.06)*rear*(d*d*(1-d*d))**2)
    const q=1-split*split
    // This cap is at most 1-abs(split), keeping both side weights positive.
    const support=1-sqrt(1-(.951-.135*rear)*q)
    skin=[[thigh,(1-support+split)*.5],[knee,(1-support-split)*.5],[fold,support]]
  }
  c.weights[i]=skin.filter(([,w])=>w>0).sort((a,b)=>b[1]-a[1]||a[0].slot-b[0].slot)
  // Catmull–Clark keeps the original corners first. Supply the same
  // weights there for control-cage export and offline pose checks.
  if(source&&i<source.weights.length)source.weights[i]=c.weights[i]
}

// Silhouettes in millimetres from the mechanical axis, knee at zero.
// Order is medial, lateral, anterior, posterior. Each edge changes
// direction at a different height, especially through the calf.
const sweep=[
  [-1.107,-24.1,27.4,65.3,-46.6],
  [-1.049,-24.3,26.1,51.1,-44.1],
  [-1.011,-24.9,26.2,35.7,-39.1],
  [-.976,-25.6,24.8,30.1,-36.5],
  [-.924,-25.6,21.6,26.5,-35.7],
  [-.872,-24.2,19.2,24.1,-36.3],
  [-.808,-24.2,18.2,23.2,-37.6],
  [-.741,-26.6,18.4,23.6,-39.7],
  [-.665,-32.1,20.7,25.2,-43.5],
  [-.586,-39.2,24.2,27.2,-49.5],
  [-.509,-45.4,28.5,29.5,-56.6],
  [-.439,-50.1,33.4,31.3,-61.5],
  [-.386,-51.3,36.5,32.3,-62.9],
  [-.342,-50.6,38.5,33.4,-62.3],
  [-.286,-46.7,39.1,34.8,-59.1],
  [-.221,-43.1,36.7,36.8,-53.2],
  [-.166,-41.2,32.9,39.1,-46.5],
  [-.112,-40.9,29.4,41.9,-40.5],
  [-.064,-42.3,27.7,46.5,-36.6],
  [-.027,-44.2,27.8,50.1,-35.3],
  [.009,-47.4,28.3,53.1,-35.3],
  [.041,-49.3,29.2,54.3,-36.1],
  [.085,-50.6,29.6,55.4,-37.7],
  [.127,-52.7,30.9,57.7,-39.1],
  [.176,-54.5,32.9,61.1,-41.7],
  [.226,-55.9,36.4,64.8,-45.5],
  [.287,-58.2,41.8,68.4,-50.6],
  [.364,-62.1,49.1,71.9,-56.5],
  [.454,-67.8,56.1,74.9,-63.2],
  [.563,-74.6,62.1,77.1,-71.7],
  [.659,-79.8,65.1,77.4,-80.4],
  [.759,-82.9,66.6,76.2,-87.9],
  [.831,-84.5,66,72.4,-92.3],
]

// Cubic tangents shared across adjacent spans prevent shading breaks.
const slopes=sweep.map((row,i)=>{
  const a=sweep[max(0,i-1)],b=sweep[min(sweep.length-1,i+1)]
  return row.map((_,k)=>(b[k]-a[k])/(b[0]-a[0]))
})
function sample(r:number,target:Float64Array){
  let i=0
  while(i<sweep.length-2&&r>sweep[i+1][0])i++
  const a=sweep[i],b=sweep[i+1],d=b[0]-a[0]
  const t=(r-a[0])/d,w=t*t*(3-2*t),inward=d*t*(1-t)**2,outward=d*t*t*(t-1)
  for(let j=1;j<=4;j++)target[j]=mix(a[j],b[j],w)+inward*slopes[i][j]+outward*slopes[i+1][j]
}

/** Preserve the rig and the angular distribution of its control points.
 * Shape the refined skin around the actual hip, knee and ankle heights. */
export function legPlanes(c:Cage,f:Fit){
  const mm=f.scale*.001,origin=f.leg/mm
  const full=f.hip/mm-87,upper=.522*full,lower=.478*full
  const broad=+(f.name==='Isao'),fine=+(f.name==='Rin')
  const section=new Float64Array(5)
  const eligible:boolean[]=[]
  for(let i=0;i<c.positions.length;i++){
    const p=c.positions[i],y=p.y/mm
    if(y>87+lower+.796*upper||y<46)continue
    const joint=c.weights[i][0][0]
    if(!(eligible[joint.slot]??=legJoint.test(joint.name)))continue
    const side=p.x>0?1:-1,x=abs(p.x)/mm-origin,z=p.z/mm
    // Spread the narrow flexion rows to resist compression behind the
    // knee and at the Achilles before fitting the refined skin.
    const delta=y-87-lower
    const broadening=delta*g(delta/83)*(.271+.16*smooth(-5,33,z)+.062*broad)
    const ankle=(y-96)*g((y-96)/29)*(.177+.465*smooth(9,-24,z))
    const shift=(broadening+ankle)*smooth(45,76,y)
    const t=delta+shift,r=t/(t<0?lower:upper)
    const height=y+shift
    const influence=smooth(.796,.583,r)*smooth(46+16*smooth(22,46,z),89,height)
    sample(r,section)
    // The stronger build carries a higher outside sweep, a wider plate
    // and a fuller calf. Blend into the sewn upper seam before the seat.
    const high=smooth(.196,.656,r)
    const wedge=g((r-.018)/.623)
    const scale=broad*(.43+3.42*wedge)-fine*.45
    const axis=high*(-9.35*broad+fine)
    const a=axis+section[1]-scale,b=axis+section[2]+scale
    const front=section[3]+.864*scale,back=section[4]-.873*scale
    const mid=(a+b)*.5,depth=(front+back)*.5
    const dx=x-mid,dz=z-depth
    const q=2*dx/(b-a),w=2*dz/(front-back)
    const norm=1/sqrt(max(.00001,q*q+w*w))
    const u=q*norm,v=w*norm
    const inside=max(0,-u),outside=max(0,u),face=max(0,v),rear=max(0,-v)
    let X=mid+dx*norm,Z=depth+dz*norm
    if(r>-.15){
      // The long outer curve of the thigh turns high above the teardrop
      // on the inside. A shallow oblique trough separates the two.
      const belly=g((r-.403-.108*u)/.214)
      const teardrop=spot((r-.164+.036*v)/.084,(u+.704)/.316)
      const lateral=spot((r-.306-.091*v)/.247,(u-.716)/.313)
      const innerLine=spot((r-.302)/.179,(u+.456+.438*(r-.174))/.168)
      const outsideLine=spot((r-.32)/.195,(u-.38-.178*(r-.3))/.145)
      const centre=g((u+.132-.488*r)/.294)
      const fade=smooth(-.15,.03,r)
      const mass=fade*(1+.59*broad)
      X+=mass*(1.68*lateral-1.53*teardrop)
      Z+=mass*face*(3.66*belly*centre+4.17*teardrop+3.05*lateral-1.43*innerLine-1.32*outsideLine)
      Z-=rear*fade*(2.89*spot((u-.391)/.37,(r-.401)/.273)+
        3.12*spot((u+.412)/.363,(r-.239)/.192)-1.01*spot(u/.204,(r-.281)/.302))
    }
    if(abs(t)<144){
      // The broad patellar plane tapers toward the ligament. Let the
      // flanking pads turn away on slightly different axes.
      const offset=X+9+.052*t
      const width=12.2+8.88*smooth(-16,13,t)+1.72*broad
      const plate=smooth(2.04,.17,(offset/width)**2+((t-6)/23.9)**2)
      const pocket=spot((abs(offset)-width-2.2)/9.4,(t+1.7)/21.4)
      const apex=spot((offset+1.4)/12.9,(t+13.2-.151*abs(offset))/6.6)
      const tendon=spot((offset+2.6)/10.4,(t+24.8)/13.5)
      const flank=spot((t-5-6.2*u)/21.4,(v-.1)/.513)
      X+=u*flank*(1.11+.64*broad)
      Z+=face*((3.13+.73*broad)*plate-1.26*pocket-.89*apex+2.07*tendon)
      const bend=t+5-.158*offset
      Z+=rear*(1.98*spot(bend/8.9,u/.578)+1.65*spot((t+1)/27,u/.463))
      Z-=rear*(1.75*spot((u-.514)/.19,(t-12)/47)+1.56*spot((u+.574)/.214,(t-5)/39))
    }
    if(r<-.01){
      // Two unequal calf heads descend into a ribbon of Achilles tendon.
      // The broad plane medial to the tibia stays flatter than the outside.
      const calf=smooth(-.01,-.19,r)*smooth(-.862,-.694,r)
      const crest=u+.227+.291*r+.053*g((r+.294)/.174)
      const split=g((u-.046)/.191)
      const lateral=spot((u-.428)/.351,(r+.279)/.167)
      const medial=spot((u+.363)/.354,(r+.387)/.154)
      const shin=g(crest/.235)-.29*g((crest-.256)/.17)
      Z+=calf*face*((1.82+.34*broad)*shin+1.48*g((u-.403)/.373)-5.3*inside**1.45)
      Z-=calf*rear*((4.54+1.77*broad)*medial+(3.83+1.4*broad)*lateral-1.08*split)
      X-=calf*(rear*u*1.86+inside**4*(.42+1.48*broad+.42*fine)*g((r+.371)/.172))
      const band=g((r+.822)/.203)
      const cord=g(u/.315)-.46*g((abs(u)-.498)/.196)
      Z-=band*rear*(2.26*cord+.76*split)
      X-=band*rear*u*4.21
      X+=outside*spot((r+.133)/.054,(v+.026)/.364)*1.57
      Z+=band*face*(1.46*g((u+.174)/.21)-.81*g((u-.127)/.13))
      // The exposed inner ankle sits forward and higher than the outer
      // bone. The slender extensor tendon turns over the front of the foot.
      const bone=spot((v+(u>0?.153:-.091))/.288,(height-(u>0?82:104))/14.7)
      const extensor=spot((u+.163+.004*(105-height))/.219,(height-86)/38)
      X+=u*1.78*bone
      Z+=face*1.31*extensor
    }
    p.x+=mm*side*influence*(X-x)
    p.y+=mm*shift
    p.z+=mm*influence*(Z-z)
    const chain=chains.get(joint)
    if(chain)articulate(c,i,chain,t,height,p.z/mm,upper,lower,v)
  }
}
