import * as T from 'three'
import {fitNormals} from './fit-normals.ts'
import type {person} from './people.ts'
import type {masterHead} from './fresco.ts'
import type {Look} from './recipe.ts'
import {faceVolume} from './face-volume.ts'
import {placeSkull} from './union.ts'
import {portraitMass} from './portrait-mass.ts'
import {mix,smooth,clamp} from './math.ts'

type Figure=ReturnType<typeof person>
type Portrait=ReturnType<typeof masterHead>
const {abs,atan2,sin,cos,min,max,exp}=Math

/** A loose garment still needs a fitting gauge when viewed on its own.
 * Remove its throat triangles only when attaching the articulated face.
 * Keep the rest vertex order intact for the live proportion controls. */
function openCollar(mesh:T.SkinnedMesh,neck:number,keeper:boolean){
  const g=mesh.geometry,a=g.attributes
  // The early patterns use the same stock for skin and cloth. The first
  // connected courses blending the torso to the neck are the gauge.
  // A separate neckerchief can have the very same pair of influences.
  const idx=g.index!.array
  let start=0
  while(start<idx.length&&a.skinIndex.getY(idx[start])!==neck)start+=3
  let end=start,last=idx[start]
  while(end<idx.length&&a.skinIndex.getY(idx[end])===neck){
    const x=idx[end],y=idx[end+1],z=idx[end+2]
    if(min(x,y,z)>last)break
    last=max(last,x,y,z)
    end+=3
  }
  if(start===end)throw Error('Expected a neck gauge in the field costume')
  // The keeper's blouse ends in an open course beneath a much higher
  // folding mantle. Continue it across the inside with a hidden yoke.
  // Pair the two sides of its actual edge, so even the deep side fold
  // carries the shirt with it. A wide skin plug would pierce the lining.
  const yoke:number[]=[]
  if(keeper){
    // The first quad spans one column and one course. At each complete
    // revolution its last triangle returns to that course's first index.
    const n=idx[end+2]-idx[end]
    if(n<4||n%2)throw Error('Invalid keeper blouse course')
    let top=idx[end]
    for(let i=end;idx[i]===top&&idx[i+6*n-3]===top;i+=6*n)top+=n
    if(top===idx[end])throw Error('Missing keeper blouse neckline')
    for(let j=0;j<n/2;j++){
      const l=top+(n-j)%n,r=top+j
      if(j)yoke.push(l,r,r+1)
      if(j+1<n/2)yoke.push(l,r+1,top+n-j-1)
    }
  }
  const keep=idx.slice(0,idx.length-(end-start)+yoke.length)
  keep.set(yoke,start)
  keep.set(idx.subarray(end),start+yoke.length)
  g.setIndex(new T.BufferAttribute(keep,1))
  return idx.length-keep.length
}

// Radius across / fore-aft, centre, side seat, front drop and turn-under,
// measured in metres on the neutral pattern. The work shirt and the
// weather sweater both descend into a V. The funnel turns above the nape.
const seats:Record<number,[number,number,number,number,number,number]>={
  0:[.051,.051,-.004,.037,.057,.039],
  1:[.054,.052,-.004,.022,.011,.041],
  2:[.054,.052,-.004,.019,.000,.041],
  3:[.054,.052,-.004,.026,.000,.043],
  4:[.056,.054,-.003,.034,.000,.046],
  6:[.047,.046,-.004,.029,.000,.045],
  7:[.049,.046,-.005,.022,.036,.052],
  8:[.045,.044,-.006,.020,.010,.039],
  9:[.054,.051,-.003,.029,.067,.038],
}

// The runner's binding climbs the shoulder more steeply than the jersey.
// Roll its four stitches over that curved seam. Keep this small offset
// outside bodySculpt's rest pattern so repeated slider edits never add up.
function runnerBinding({mesh,fit}:Figure){
  const {position:p,uv}=mesh.geometry.attributes
  const points:[number,number][]=[]
  for(let i=0;i+4<p.count;i++){
    const h=(p.getY(i)-fit.head)/fit.scale
    if(h<-.048||h>-.03||uv.getX(i)!==0||uv.getX(i+1)!==.25||uv.getX(i+4)!==1)continue
    const side=abs(sin(2*Math.PI*uv.getY(i)))
    const amount=fit.scale*.0027*smooth(.52,.99,side)
    for(let j=0;j<=4;j++)points.push([i+j,amount*(1-.17*(2-j)**2)])
  }
  return (sign:number)=>{
    for(const [i,lift] of points)p.setY(i,p.getY(i)+sign*lift)
    p.needsUpdate=true
  }
}

/** Continue the actual throat quads of the sculpt. The standing collar
 * follows the ribs, while the jaw, eyes and groom travel with the skull.
 * A single set of shared vertices carries both the expression and the
 * transition between these two frames, even on the shadow pass. */
export function fitCollar(figure:Figure,subject:Portrait,look:Look,bake=false){
  const {mesh,fit}=figure
  const {y:up,z:forward}=placeSkull(subject.root,look)
  const original=subject.face,g=original.geometry
  const rim:number[]=g.userData.loops.throat
  const neck=mesh.skeleton.bones.findIndex(b=>b.name==='Neck')
  const ribs=mesh.skeleton.bones.findIndex(b=>b.name==='Rib cage')
  if(rim.length!==192||neck<0||ribs<0)throw Error('Unexpected field portrait topology')
  const style=look.outfit,keeper=style===6,k=fit.scale
  const removed=bake?0:openCollar(mesh,neck,keeper)

  // Worker-fitted crowd members carry the added neck rings and weights.
  // Their wardrobe is immutable. Live actors and edits use the full fit.
  const neckShade=bake?new Float32Array(rim.length*14):undefined
  if(bake){
    const count=g.attributes.position.count
    // The worker omits the large lighting tables. Record only the blend
    // region so the main thread can paint it from the shared light map.
    g.setAttribute('cavity',new T.BufferAttribute(new Uint8Array(count*4),4,true))
    tailor()(look)
    g.userData.havenNeck={count,shade:neckShade}
    return
  }
  const fitNeck=g.userData.havenNeck?undefined:tailor()
  function tailor(){
    // Fourteen new rings keep this sculpt inside the 16-bit index range.
    const cols=rim.length,rows=14
    const headSize=g.attributes.position.count,count=headSize+rows*cols
    const attr=g.attributes as Record<string,T.BufferAttribute>
    function extend(a:T.BufferAttribute){
      const v=a.array instanceof Uint8Array?new Uint8Array(a.itemSize*count):new Float32Array(a.itemSize*count)
      v.set(a.array)
      const out=new T.BufferAttribute(v,a.itemSize,a.normalized)
      out.name=a.name
      return out
    }
    for(const [name,a] of Object.entries(attr))g.setAttribute(name,extend(a))
    for(const channel of ['position','normal'] as const){
      const keys=g.morphAttributes[channel]
      if(keys)g.morphAttributes[channel]=keys.map(a=>extend(a as T.BufferAttribute))
    }
    const index=g.index!.array
    const faces=count<65536?new Uint16Array(index.length+rows*cols*6):new Uint32Array(index.length+rows*cols*6)
    faces.set(index)
    let cursor=index.length
    const bands=[rim]
    for(let row=0;row<rows;row++){
      const prev=bands[row],next=Array.from({length:cols},(_,i)=>headSize+row*cols+i)
      for(let i=0;i<cols;i++){
        const j=(i+1)%cols
        faces[cursor++]=prev[i];faces[cursor++]=next[i];faces[cursor++]=next[j]
        faces[cursor++]=prev[i];faces[cursor++]=next[j];faces[cursor++]=prev[j]
      }
      bands.push(next)
    }
    g.setIndex(new T.BufferAttribute(faces,1))
    g.userData.loops.collar=bands[rows]
    const indices=new T.BufferAttribute(new Uint16Array(count*4),4)
    const weights=new T.BufferAttribute(new Float32Array(count*4),4)
    g.setAttribute('skinIndex',indices)
    g.setAttribute('skinWeight',weights)
    for(let i=0;i<count;i++){
      indices.setXY(i,neck,ribs)
      weights.setX(i,1)
    }
    const {position:p,pigment,cavity,drawing}=attr
    const [width,depth,bias,sideSeat,drop,inset]=seats[style]
    // The old collar openings have fixed measurements across all bodies.
    const radius=style>=1&&style<=4?1:k
    const pigmentSkin=new T.Color(look.skin).convertLinearToSRGB().toArray()
    const lower=keeper?-.048:-.052
    let priorMass=NaN,priorShoulders=NaN,priorNeck=NaN
    function fitNeck(current:Look){
      const mass=clamp(current.build??0,-1,1)
      const shoulders=clamp(current.shoulders??0,-1,1)
      const {neck:growth}=portraitMass(current)
      const cheeks=faceVolume(g,current,false)
      if(mass===priorMass&&shoulders===priorShoulders&&growth===priorNeck){
        if(cheeks)fitNormals(g)
        return
      }
      priorMass=mass;priorShoulders=shoulders;priorNeck=growth
      // Measure the jaw end after shaping. Work in physical dimensions so
      // neck and animated face share their edge even when the head widens.
      const {x:sx,y:sy,z:sz}=subject.root.scale
      const edgeY=up+p.getY(rim[0])*sy
      const side=max(...rim.map(i=>p.getX(i)))*sx
      const z0=forward+.5*(min(...rim.map(i=>p.getZ(i)))+max(...rim.map(i=>p.getZ(i))))*sz
      const edgeZ=forward+max(...rim.map(i=>p.getZ(i)))*sz-z0
      const seamWeight=smooth(lower,.065,edgeY/k)
      for(const edge of rim){
        for(let j=0;j<30;j++){
          const shoulder=(1-seamWeight)*smooth(30,0,j)
          weights.setXY(edge-cols*j,1-shoulder,shoulder)
        }
      }
      for(let col=0;col<cols;col++){
        const edge=rim[col],above=edge-3*cols
        const x=p.getX(edge)*sx,z=p.getZ(edge)*sz+forward
        const slope=sy*(p.getY(above)-p.getY(edge))
        const dx=(x-p.getX(above)*sx)/slope,dz=(z-p.getZ(above)*sz-forward)/slope
        const a=atan2(x/side,(z-z0)/edgeZ),u=sin(a),v=cos(a)
        const front=style===9?max(0,v)**4:style===0?max(0,v)**3:smooth(.071,.987,v)
        const seat=sideSeat+drop*front
        // Leave some of the throat below the yoke as the mantle rolls.
        // Spread a wider lapel's side transition over two more courses.
        const under=keeper?.036+.030*front:style===1?.027:style===9?.014:0
        const lapel=(style===7||style===9)?.012*(1-front):0
        for(let j=1;j<=rows;j++){
          const i=bands[j][col]
          const t=j/rows
          const fall=(edgeY+k*(seat+inset))*t+k*under*t**4
          const y=(edgeY-fall)/k
          // Match the tangent immediately above the seam. Ease two subtle
          // tendon ridges into a broad, hidden return under the collar.
          const travel=.019*(1-exp(-fall/.019))
          const turn=smooth(0,edgeY+k*(seat+lapel),fall)
          const high=-y/seat,flare=smooth(.85,1+inset/seat,high)
          const tendon=.0023*max(0,v)*exp(-(((abs(u)-.78+.39*turn)/.142)**2))*(1-flare)
          const girth=smooth(.018,-.079,y)
          const tuck=style===7?.015*smooth(.84,1,t):0
          const rx=width-tuck+(keeper?.004:.019)*flare+tendon
          const rz=depth-tuck+(keeper?.004:.018)*flare+tendon
          const targetX=rx*u*(1+girth*(.097*mass+.165*shoulders-(style===7?.05*clamp(-mass)*clamp(-shoulders):0)))
          const targetZ=(rz*v+bias)*(1+girth*(.18*mass+.041*shoulders))
          // Spread into the collar at the top, then vanish into its
          // actual cut. The hidden return must stay under the cloth.
          const widen=(growth-1)*smooth(.7,.05,t)
          const X=mix(x+dx*travel,targetX*radius*(1+.66*widen),turn)
          const Z=mix(z+dz*travel,targetZ*radius*(1+.46*widen),turn)
          p.setXYZ(i,X/sx,(y*k-up)/sy,(Z-forward)/sz)
          drawing.copyAt(i,p,i)
          const w=smooth(lower,.065,y)
          weights.setXY(i,w,1-w)
          const cast=smooth(-.22,1.4,high)
          const shadeIn=style>=6?smooth(0,.45,t):1
          for(let c=0;c<3;c++){
            const base=mix(pigment.getComponent(edge,c),pigmentSkin[c],smooth(0,.91,t))
            pigment.setComponent(i,c,base*(1-.08*cast*shadeIn))
          }
          for(let c=0;c<4;c++){
            const edgeShade=cavity.getComponent(edge,c)
          if(c===0&&neckShade)neckShade[i-headSize]=.18+.37*cast
            const shade=c===0?.18+.37*cast:128/255
            cavity.setComponent(i,c,mix(edgeShade,shade,smooth(0,.8,t)))
          }
        }
      }
      for(const a of [p,drawing,weights,pigment,cavity])a.needsUpdate=true
      fitNormals(g)
    }
    return fitNeck
  }
  const face=new T.SkinnedMesh(g,original.material)
  face.name=original.name
  face.castShadow=original.castShadow
  face.receiveShadow=original.receiveShadow
  face.morphTargetInfluences=original.morphTargetInfluences
  face.boundingSphere=new T.Sphere(new T.Vector3(0,.072,0),.31)
  original.removeFromParent()
  subject.root.add(face)
  subject.face=face
  const bind=new T.Matrix4()
  let chinDrop=0
  function fitHead(current:Look){
    // At full extension the keeper's chin is about 4.6 mm lower.
    // Take up that distance in the front leaf as the face is refitted.
    chinDrop=keeper?.062*clamp(current.chin??0):0
    placeSkull(subject.root,current)
    fitNeck?.(current)
    const s=subject.root.scale
    face.bind(mesh.skeleton,bind.makeScale(s.x,s.y,s.z).setPosition(0,fit.head+up,forward))
  }
  fitHead(look)
  const binding=style===4?runnerBinding(figure):undefined
  binding?.(1)
  const flex=bendCollar(figure,style)
  const tick=figure.tick
  const axis=new T.Vector3(),relative=new T.Quaternion(),angles=new T.Euler(0,0,0,'YXZ')
  figure.tick=(t,dt,pose)=>{
    tick(t,dt,pose)
    const q=figure.head.quaternion,back=figure.chest.quaternion
    angles.setFromQuaternion(relative.copy(back).invert().multiply(q))
    if(style>=6){
      // A crouched or dancing spine can point well away from the gaze.
      // Ease only the head motion relative to that spine. A high ponytail
      // needs space for the raised sleeve during the weaver's dance.
      const {x,y,z}=angles
      const dance=style===8?clamp(pose.beat?.dance??0):0
      angles.x=x<0?softArc(x,.326,.111):softArc(x,.41,.106)
      angles.y=softArc(y,.677-.289*dance,.158)
      angles.z=softArc(z,.186,.109)
      const bone=mesh.skeleton.bones[neck]
      if(x!==angles.x||y!==angles.y||z!==angles.z){
        q.setFromEuler(angles).premultiply(back)
        bone.quaternion.copy(q)
      }
      // In YXZ order the sideways and forward components of chest-up in
      // skull space are sin(z) cos(x) and -sin(x). Looking up or turning
      // level adds no height. Only deep flexion needs a small chin lift.
      const tilt=Math.hypot(sin(angles.z)*cos(angles.x),max(0,sin(angles.x)))
      const rise=.007*smooth(.151,.437,tilt)
      if(rise){
        figure.head.position.add(axis.set(0,rise,0).applyQuaternion(q))
        bone.position.copy(figure.head.position)
      }
    }
    // The A-pose stops just before work props. Shift that cut with the
    // removed index range so no part of a held item is exposed.
    const range=mesh.geometry.drawRange
    if(Number.isFinite(range.count))range.count-=removed
    flex?.(angles,chinDrop)
  }
  const refit=figure.refit
  figure.refit=next=>{
    binding?.(-1)
    refit(next)
    binding?.(1)
    fitHead(next)
  }
}

// A unit slope at the limit keeps the gesture continuous in both directions.
function softArc(angle:number,limit:number,range:number){
  const excess=abs(angle)-limit
  return excess<=0?angle:Math.sign(angle)*(limit+range*Math.tanh(excess/range))
}

// High collars fold with the chin. Apply the same smooth field to both
// faces of the cloth, braid and stitching before skeletal deformation.
function bendCollar(figure:Figure,style:number){
  const keeper=style===6,hood=style===3||style===9
  const yieldBy=style===0?.019:style===1?.053:style===2?.031:style===3?.057:
    style===4?.018:style===7?.014:style===8?.018:style===9?.055:0
  if(!keeper&&!yieldBy)return
  const {mesh,fit}=figure,g=mesh.geometry,p=g.attributes.position
  const k=fit.scale
  const relief=new T.BufferAttribute(new Float32Array(p.count*3),3)
  const shear=keeper||hood?new T.BufferAttribute(new Float32Array(p.count*3),3):null
  const nape=keeper||style===9?new T.BufferAttribute(new Float32Array(p.count*3),3):null
  for(let i=0;i<p.count;i++){
    const y=(p.getY(i)-fit.head)/k
    if(y<-.237)continue
    const x=p.getX(i)/k,z=p.getZ(i)/k
    const h=smooth(-.237,-.008,y)
    const rad=Math.hypot(x,z)
    // The mantle folds over four layers. Carry all four past the wide
    // shoulder before easing out, so one leaf cannot cross its neighbour.
    const mask=h*(1-(keeper?smooth(.205,.316,rad):smooth(.121,.249,rad)))
    if(keeper){
      const descend=smooth(-.057,.073,z)*mask
      const fold=smooth(-.031,.082,-x)*smooth(-.143,-.064,z)*mask
      // A separate rear tuck catches the knot. Keep the inside of the
      // shirt seated where the two shoulder folds meet.
      const tuck=smooth(.052,.083,rad)*(1-.577*fold)
      const roll=.031*k*smooth(-.139,-.003,y)*smooth(.016,-.069,z)*mask*tuck
      nape!.setXYZ(i,x*roll,-roll,z*roll)
      relief.setXYZ(i,k*descend*x*.093,-k*descend*.079,k*descend*z*.103)
      shear!.setXYZ(i,k*fold*x*.02,-k*fold*.075,k*fold*z*.03)
    }else if(style===7){
      const back=yieldBy*smooth(-.106,.004,y)*smooth(-.025,-.062,z)
      const lapel=.008*smooth(-.151,-.026,y)*smooth(.018,.054,z)
      const roll=k*(back+lapel)*mask
      relief.setXYZ(i,x*roll,-roll,z*roll)
    }else if(style===8){
      const roll=k*yieldBy*smooth(-.096,.013,y)*(.57+.43*smooth(.006,-.046,z))*mask
      relief.setXYZ(i,x*roll,-roll,z*roll)
    }else if(style===0){
      const lapel=k*yieldBy*smooth(.024,.062,abs(x))*smooth(-.063,.015,z)*mask
      relief.setXYZ(i,x*lapel,-lapel,z*lapel)
    }else{
      const heel=smooth(-.074,0,z)
      const pressure=k*yieldBy*heel*mask
      const push=hood?.89:.51
      if(hood){
        if(nape){
          const roll=.023*k*smooth(-.131,-.012,y)*smooth(-.014,-.075,z)*mask
          nape.setXYZ(i,x*roll,-roll,z*roll)
        }
        const side=smooth(-.049,.049,x)
        const contact=style===9?smooth(.072,.108,rad):.31+.69*smooth(.051,.104,rad)
        const a=pressure*contact*(1-side)
        const b=pressure*contact*side
        relief.setXYZ(i,x*push*a,-a,z*push*a)
        shear!.setXYZ(i,x*push*b,-b,z*push*b)
      }else relief.setXYZ(i,x*push*pressure,-pressure,z*push*pressure)
    }
  }
  relief.name=keeper?'Mantle · front fold':hood?'Hood · left fold':
    style===8?'Knit · nape roll':style===7?'Shirt · nape tuck':'Collar · compression'
  const channels=g.morphAttributes.position??=[]
  const start=channels.length
  channels.push(relief)
  // The apron already uses relative normal keys for kneeling. Keep the
  // new lapel and the apron under the same interpolation contract.
  const normals=g.morphAttributes.normal
  if(normals?.length){
    const bent=new T.BufferGeometry(),pos=p.clone()
    for(let i=0;i<pos.array.length;i++)pos.array[i]+=relief.array[i]
    bent.setAttribute('position',pos)
    bent.setIndex(g.index)
    fitNormals(bent)
    const delta=bent.attributes.normal
    for(let i=0;i<delta.array.length;i++)delta.array[i]-=g.attributes.normal.array[i]
    normals.push(delta)
  }
  if(shear){
    shear.name=keeper?'Mantle · shoulder fold':'Hood · right fold'
    channels.push(shear)
  }
  if(nape){
    nape.name=keeper?'Mantle · nape fold':'Hood · nape fold'
    channels.push(nape)
  }
  g.morphTargetsRelative=true
  mesh.updateMorphTargets()
  return (r:T.Euler,chinDrop:number)=>{
    const w=mesh.morphTargetInfluences!
    if(keeper){
      const high=smooth(.116,.817,-r.y)
      const down=clamp((r.x-.063)/.577+.291*smooth(.09,.273,-r.z))
      const low=smooth(.293,-.205,r.x)*(.356+.594*smooth(.026,.564,r.y))
      w[start]=mix(.213+chinDrop,1,down)
      w[start+1]=max(high*(.687+down*.154),low)
      w[start+2]=smooth(-.038,-.373,r.x)
    }else{
      const down=clamp((r.x-.137)/.477)
      if(hood){
        if(nape){
          const shoulder=.692*smooth(.128,.278,abs(r.z))*smooth(.313,.783,abs(r.y))
          w[start+2]=max(smooth(-.098,-.406,r.x),shoulder)
        }
        w[start]=down*smooth(.396,-.546,r.y)
        w[start+1]=down*smooth(-.396,.546,r.y)
      }else if(style===7)w[start]=smooth(-.19,-.412,r.x)+smooth(.24,.479,r.x)
      else if(style===8)w[start]=smooth(-.17,-.603,r.x)+.731*smooth(.214,.471,r.x)
      else w[start]=style===0?down*smooth(.33,.85,abs(r.y)):down
    }
  }
}
