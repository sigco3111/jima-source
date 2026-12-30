import {DoubleSide,Group,Mesh,MeshLambertMaterial,type DataTexture,type Vector3} from 'three'
import {oval,rosette,type Seed} from './botany.ts'
import {barkMaterial,Cambium} from './cambium.ts'
import {landSurface} from './land.ts'
import {clamp,random,TAU} from './math.ts'
import type {Art} from './paint.ts'
import {col,Draw,tint,V} from './shape.ts'
import {bakeFoam} from './strand.ts'
import {distanceFade} from './visibility.ts'
import {onRock,trimTips} from './strandStone.ts'
import type {Boundaries} from './walk.ts'
import type {Update,World} from './world.ts'

const {sin,cos}=Math
type Point=[number,number,number]

// Wind folds all the upper branches west, over the gap between the moss
// rock and the wall. Tuck the eastern roots under the street-side verge.
function saltTree(bark:Cambium,crown:Draw,bloom:Draw,small:boolean){
  const seed=random(7283)
  const normals:number[]=[]
  function limb(path:Point[],radii:number[],sides=9){
    const start=bark.count,n=path.length*2,phase=seed()*TAU
    bark.stroke(path,radii,(u,v,p)=>{
      const ridge=sin(TAU*u*5+3.23*v+phase)+.52*cos(TAU*u*7-2.1*v)
      const lichen=clamp(.57*sin(p.x*4.1+p.y+p.z*2.4)+.41*ridge-.28)
      return tint(0x895639,.91+.17*ridge+.16*v).lerp(col(0x949839),lichen*.48)
    },sides,n,.91)
    bark.wrapRings(start,sides,n,phase/TAU)
    return V(...path[path.length-1])
  }
  const fork:Point=[64.24,1.52,-29.3],crook:Point=[62.5,3.23,-29.69]
  const wrist:Point=[62.01,4.21,-30.03]
  limb([[64.52,-.44,-28.75],[64.43,.82,-28.84],fork,[63.45,2.47,-29.44],
    crook,[62.05,3.71,-29.8],wrist,[61.63,4.77,-30.1],[60.14,5.09,-30.12]],
    [.68,.55,.43,.34,.246,.192,.145,.094,.026],16)
  // Buttress roots grow over the first outcrop, then dive into the sand.
  limb([fork,[64.19,.92,-29.57],[64.23,.54,-29.74],[63.93,.24,-30.23],[63.68,-.1,-30.27]],
    [.286,.303,.196,.119,.043],9)
  limb([[64.22,.86,-29.68],[64.45,.22,-30.03],[64.81,.08,-30.36],[64.9,-.04,-30.64]],
    [.154,.114,.077,.036],7)
  limb([[64.35,1.17,-29.1],[64.77,.83,-29.26],[64.94,.34,-29.49],[65.07,.02,-29.77],[65.21,-.18,-29.74]],
    [.279,.25,.151,.071,.034],8)
  limb([fork,[63.85,1.01,-29.19],[63.59,.57,-29.38],[63.21,.27,-29.64],[62.88,.05,-29.99]],
    [.292,.224,.156,.098,.041],8)
  limb([fork,[64.55,.87,-28.72],[64.69,.04,-28.37]],[.238,.313,.148],7)
  limb([fork,[63.79,.69,-28.76],[63.67,-.08,-28.32]],[.296,.248,.093],7)
  // Separate sprays preserve the negative spaces between the tiers. A
  // warm line along the top of a spray divides it from the one behind it.
  function spray(p:Vector3,r:number,light:number){
    const deep=col(0x46989d),salt=col(0xffeba2),phase=seed()*TAU
    const count=small?6:9
    for(let i=0;i<count;i++){
      const t=i/(count-1),a=i*2.399+phase,tilt=t*2.22-.84
      const normal=V(cos(a)*cos(tilt),sin(tilt),sin(a)*cos(tilt))
      const side=V(-sin(a),0,cos(a)),up=V().crossVectors(side,normal)
      const ink=deep.clone().lerp(salt,clamp(.66*t+.45*light-.16)).multiplyScalar(.92+t*.58)
      crown.sheet(4,3,(u,v)=>{
        const x=2*u-1,y=2*v-1
        const d=side.clone().multiplyScalar(x).addScaledVector(up,.69*y+.16*x*sin(a))
          .addScaledVector(normal,.792-.316*x*x-.184*y*y+.13*x*y)
        // A shared ellipsoid transfers light across the overlapping leaves.
        // Apply the inverse transpose of the wind-swept shape below. The
        // sheet is wound inwards, so its normals point towards the twig.
        const ny=-d.y/.548
        normals.push((-d.x+.12*ny)/1.18,ny,-d.z/.856)
        return p.clone().add(V(1.18*d.x,.548*d.y-.12*d.x,.856*d.z).multiplyScalar(r))
      },(_u,v,q)=>{
        // Cool underpainting and a warm upper wash follow the whole spray,
        // including leaves whose tilted texture points down towards the path.
        const sky=clamp(.4+(q.y-p.y)/r)
        const color=ink.clone().lerp(col(0xffbb64),v*v*.19*light)
        color.r*=.48+1.03*sky
        color.g*=.74+.53*sky
        color.b*=1.44-.58*sky
        return color
      },(u,v)=>[u,v-.5])
    }
  }
  function branch(start:Point,knee:Point,end:Point,thickness:number,size:number,light:number){
    const r=thickness
    const p=limb([start,knee,end],[r,r*.569,.018],7)
    spray(p,size,light)
    const q=limb([knee,[knee[0]-.26,knee[1]+.41,knee[2]-.29],
      [knee[0]-.59,knee[1]+.46,knee[2]-.67]],[r*.46,r*.31,.014],6)
    spray(q,.65*size,.86*light)
  }
  branch(crook,[61.74,3.26,-30.2],[60.38,3.57,-30.53],.156,1.31,.54)
  branch([61.74,3.26,-30.2],[60.4,3.45,-30.02],[59.07,3.83,-30.23],.091,.98,.61)
  branch(crook,[63.37,3.49,-29.92],[63.88,4.19,-30.41],.142,1.03,.56)
  branch(wrist,[62.47,4.39,-31.08],[61.64,4.79,-31.87],.095,.93,.74)
  branch(wrist,[61.97,4.94,-29.33],[61.41,5.49,-29.05],.126,1.47,.97)
  branch([61.63,4.77,-30.1],[60.97,5.13,-30.35],[59.85,5.19,-30.25],.078,1.29,.95)
  branch([63.45,2.47,-29.44],[64.59,2.97,-29.29],[65.35,3.29,-29.88],.172,.931,.31)
  branch([64.59,2.97,-29.29],[64.86,3.46,-28.72],[64.5,3.99,-28.51],.081,.84,.65)
  if(!small){
    // Ivory racemes on the lower forks, with honey-coloured throats.
    for(const [x,y,z] of [[61.74,3.26,-30.2],[60.38,3.57,-30.53],[63.37,3.49,-29.92],
      [63.88,4.19,-30.41],[65.35,3.29,-29.88],[61.64,4.79,-31.87]]){
      const p=V(x,y,z)
      for(let i=0;i<3;i++){
        const q=p.clone().add(V(.36*(i-1),-.168,-.25-.132*seed()))
        const tip=q.clone().add(V(-.084,-.36-seed()*.48,.077))
        const start=bloom.count
        bloom.stroke([p,q],[.016,.013],0x648042,4,1,1,false)
        bloom.stroke([q,tip],[.013,.006],0x648042,4,1,1,false)
        for(let j=0;j<10;j++){
          const t=j*.105,a=j*2.4
          const knot=q.clone().lerp(tip,t)
          const end=knot.clone().add(V(.149*cos(a),-.122,.117*sin(a)).multiplyScalar(1-.6*t))
          oval(bloom,knot,end,.053-.024*t,V(0,1,0),.021,0xe59149,0xfffbd5,3)
        }
        for(let k=start;k<bloom.count;k++)bloom.uv[k*2+1]=clamp(y-bloom.pos[k*3+1])
      }
    }
  }
  return normals
}

// A shallow crack carries a few thick folded leaves and sea daffodils.
// Use one continuous wind weight from the lip of the rock to the stamens.
function flowers(d:Draw,seed:Seed,p:Vector3,r:number,small:boolean){
  const begin=d.count
  rosette(d,seed,p,r,8,0xafd643,0x265648,-.21,4)
  for(let i=0;i<(small?2:4);i++){
    const angle=i*2.399+.4*seed()
    const q=p.clone().add(V(.54*cos(angle),.64+.62*seed(),.56*sin(angle)).multiplyScalar(r))
    d.stroke([p,q],[.014,.006],0x80a245,4,1,1,false)
    const front=V(.56*cos(angle),.41,-.91).normalize()
    const side=V().crossVectors(front,V(0,1,0)).normalize(),up=V().crossVectors(front,side)
    for(let j=0;j<5;j++){
      const a=j*TAU/5+angle
      const end=q.clone().addScaledVector(side,.29*r*cos(a)).addScaledVector(up,.29*r*sin(a)).addScaledVector(front,.12*r)
      oval(d,q,end,r*.093,front,.027,0xffab38,0xfffadd,3)
    }
    d.egg(q.clone().addScaledVector(front,r*.068),[r*.086,r*.082,r*.086],0xffb134,6,4)
  }
  for(let k=begin;k<d.count;k++)d.uv[k*2+1]=clamp(d.pos[k*3+1]-p.y)
}

// Loose fans of salt rose lean out of the seaward face. A dark skirt
// disappears into the grass, then the upper sprays catch the low sun.
// These soft leaves share the almond's cutout and the daffodil paint.
function saltRoses(wash:Draw,bloom:Draw,height:World['ground'],small:boolean){
  const seed=random(9532)
  const coral=0xff6d58,cream=0xffefae,lilac=0xbbadff
  for(const [cx,cz,slope,span,radius,count,dye] of [
    [20.73,-43.57,-.5,3.43,1.27,4,cream],
    [25.12,-45.92,-.41,2.7,1.06,3,lilac],
    [29.65,-49.13,-.25,2.72,.91,4,coral],
    [34.8,-50.31,-.24,1.76,.84,2,cream],
    [39.71,-50.67,-.19,4.47,1.34,6,coral],
    [43.08,-52.21,.13,1.71,.85,2,lilac],
    [51.85,-51.43,.21,2.92,.89,3,cream],
    [56.98,-49.64,.17,3.84,1.21,5,lilac],
    [62,-50.21,.35,2.63,1.13,4,coral]
  ]){
    for(let i=0;i<count;i++){
      const t=(i+.3+.4*seed())/count-.5
      const x=cx+t*span,z=cz+slope*t*span+.39*(seed()-.5)
      const y=height(x,z),r=radius*(.78+.31*seed()-.77*t*t)
      const rise=Math.min(r*(.6+.29*seed()),4.51-y)
      if(rise<.2||y<.54)continue
      const deep=col(0x257459),rim=col(i%3?0xeacf49:0x9ee863)
      // Each curved stroke folds west, with the fringe at a slightly
      // different angle so the plant has volume when seen along the bank.
      for(let k=-1;k<=1;k++){
        const angle=k*.97+.23*seed()-slope*.65
        const a=cos(angle),b=sin(angle),vigor=k?.94:1.27
        wash.sheet(2,2,(u,v)=>{
          const s=2*u-1,h=v*(1-.14*s*s)
          const w=r*(.84*s+.273*h)
          const bow=r*(.39+.47*h*(1-h)-.18*s*s)
          return V(x+a*w+b*bow,y+rise*(vigor*h-.26+.165*s*k),z+b*w-a*bow)
        },(u,v)=>deep.clone().lerp(rim,v*vigor*.78+.055*u),(u,v)=>[u,v-.5])
      }
      const n=small?1:i%2?3:2
      for(let j=0;j<n;j++){
        const u=(j+seed())/n-.5
        const a=seed()*TAU,L=r*(.079+.059*seed()),angle=1.21*u-.7*slope
        const p=V(x+r*(1.09*u+.19),y+rise*(.31+.426*seed()),z-r*(.51+.082*seed()-.26*u*u))
        const center=bloom.add(p,tint(0xffb33d,1.8),.5,.19)
        const rimSteps=12
        for(let k=0;k<rimSteps;k++){
          const q=a+k*TAU/rimSteps,l=L*(k%2?.74:1+.085*sin(a+k))
          const d=l*cos(q),e=l*sin(q)
          const end=V(p.x+cos(angle)*d,p.y+e,p.z+sin(angle)*d-.36*l+.28*e)
          bloom.add(end,tint(dye,k%2?.96:2.1),k%2?.38:.63,.19)
          bloom.indices.push(center,center+1+(k+1)%rimSteps,center+1+k)
        }
      }
    }
  }
}

export function northShore(w:World,bounds:Boundaries,art:Art,small:boolean,chart?:DataTexture):Update{
  const root=new Group(),bark=new Cambium(),stone=new Draw(),bloom=new Draw(),wash=new Draw()
  const seed=random(81222)
  root.name='North shore · honey bay'
  w.root.add(root)
  const height=w.root.getObjectByName('Cape and shallows')?landSurface(w).height:w.ground
  const sprayNormals=saltTree(bark,wash,bloom,small)
  // Keep the tree's survey point as the street rises behind the galleries.
  // Offset the print as a whole to keep flowers on their original forks.
  const lift=height(64.33,-29.1)-.284
  for(const draw of [bark,wash,bloom])
    for(let i=1;i<draw.pos.length;i+=3)draw.pos[i]+=lift
  bounds.block(64.17,-29.1,.75)
  bounds.block(64.09,-29.94,.351)
  // The rocks on the seaward lip have a wet blue foot and a split,
  // pitching rim traced in chalk. Smaller outcrops follow the tree uphill.
  function shelf(x:number,z:number,r:number,y:number,tilt:number,plant=false){
    const phase=seed()*TAU,start=stone.indices.length
    const bottom=Math.min(height(x,z)-.32,y-.57*r,z< -40?-.31:Infinity)
    const shape=[.81,.97,.91,.863,.893,.704,.431,0]
    const level=[0,.34,.65,.76,.81,.92,.98,1]
    const ink=[0x5b737d,0xadb7b2,0xc7bfb3,0x8c7769,0xfff9cf,0xe0dbbf,0xf7f4d6,0xf8edce]
    stone.sheet(r>.68?16:10,7,(u,v)=>{
      const a=u*TAU,k=Math.round(v*7)
      const radius=shape[k]*r*(.928+.066*sin(3*a+phase)+.058*sin(5*a-.37*phase))
      const dx=radius*cos(a),dz=.81*radius*sin(a)
      return V(x+dx,bottom+(y-bottom)*level[k]+tilt*dx-.086*dz,z+dz)
    },(u,v)=>tint(ink[Math.round(v*7)],.89+.192*cos(4*u*TAU+phase)),
      (u,v)=>[u+phase,(plant?.96:.73)*v+.048*sin(Math.PI*v)*sin(TAU*u*3+phase)],true)
    if(r>.29)bounds.rocks.push({x,z,r})
    if(plant){
      const X=x-r*.231,Z=z-r*.27
      const p=V(X,onRock(stone,start,X,Z,y-r*.249)-.028,Z)
      flowers(bloom,seed,p,r*.481,small)
    }
  }
  shelf(64.22,-49.69,.639,2.84,-.15)
  shelf(64.97,-49.95,1.096,2.12,-.27,true)
  shelf(64.69,-50.63,.836,1.11,-.37)
  shelf(65.72,-50.32,.663,.71,-.32,true)
  shelf(65.18,-51.17,.581,.35,-.16)
  function outcrop(x:number,z:number,r:number,tilt:number,plant=false){
    shelf(x,z,r,height(x,z)+.55*r,tilt,plant)
  }
  outcrop(64.43,-29.57,.532,-.11,true)
  outcrop(64.61,-29.19,.315,.07)
  outcrop(64.68,-28.93,.132,.131)
  outcrop(63.64,-29.48,.486,.11,true)
  outcrop(60.21,-30.78,.61,-.12,true)
  outcrop(60.86,-30.88,.364,-.16)
  outcrop(61.22,-30.69,.178,-.08)
  for(const [x,z,r] of [[61.17,-30.35,.43],[60.56,-30.42,.34],[63.41,-29.34,.42],[64.15,-29.51,.29],[64.85,-28.66,.42]]){
    flowers(bloom,seed,V(x,height(x,z)-.03,z),r,small)
  }
  saltRoses(wash,bloom,height,small)
  // The sea atlas samples this chart once at startup. Carry the line of
  // foam around the actual sloping faces instead of the clearance discs.
  if(chart)bakeFoam(chart,stone)
  const strand=w.root.getObjectByName('Shore outcrops')
  const mineral=strand instanceof Mesh&&!Array.isArray(strand.material)?strand.material:'stone'
  trimTips(stone).build(root,mineral).name='Salt shale'
  bark.build(root,barkMaterial()).name='Windward sea almond'
  const tuft=w.root.getObjectByName('Painted upper shade')
  let shade=tuft instanceof Mesh&&!Array.isArray(tuft.material)?tuft.material:null
  if(!shade){
    const map=art.crown?.clone()??null
    if(map)map.offset.y=.5
    shade=new MeshLambertMaterial({map,alphaTest:.466,alphaToCoverage:true,vertexColors:true,side:DoubleSide})
    shade.name='tuft'
  }
  const canopy=wash.build(root,shade)
  canopy.name='Westward canopy'
  // Keep the painted folds. Salt roses follow the tree in the same draw
  // and retain their own normals.
  const normal=canopy.geometry.getAttribute('normal'),donor=V(),face=V()
  for(let i=0;i<sprayNormals.length/3;i++){
    donor.fromArray(sprayNormals,i*3).normalize()
    face.fromBufferAttribute(normal,i).lerp(donor,.49).normalize()
    normal.setXYZ(i,face.x,face.y,face.z)
  }
  const detail=trimTips(bloom).build(root,'leaves',false)
  detail.name='Sea daffodils'
  const daffodils=distanceFade(detail,37,55)
  const bay=distanceFade(root,126,161)
  return (_time,_dt,eye)=>{
    const d=Math.min(Math.hypot(eye.x-65,eye.z+33),
      Math.hypot(eye.x-clamp(eye.x,21,62),eye.z+50))
    daffodils(d)
    bay(d)
  }
}
