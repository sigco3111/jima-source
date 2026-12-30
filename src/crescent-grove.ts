import * as T from 'three'
import {distanceFade} from './visibility.ts'
import {oval,rosette,type Seed} from './botany.ts'
import {roadBed} from './caravan.ts'
import {landSurface} from './land.ts'
import {clamp,random,TAU} from './math.ts'
import type {Art} from './paint.ts'
import {Draw,V,col,material,tint} from './shape.ts'
import {onRock,trimTips} from './strandStone.ts'
import type {Boundaries} from './walk.ts'
import type {World,Update} from './world.ts'

const {cos,sin}=Math
type Shelf=[x:number,z:number,radius:number,rise:number,bearing:number]
type Drift=[x:number,z:number,bearing:number,length:number,plants:number,tone:number]
type Garden={name:string,stones:Shelf[],beds:Drift[]}

// All three crescents grow on the *outside* of Momo's turn. Keep the
// inland valley for grazing and the central notch open to the sea.
const gardens:Garden[]=[
  {
    name:'Apricot cape',
    stones:[[27.67,33.54,1.32,1.07,.91],[28.67,35.15,.79,.64,1.03],[29.57,35.45,.54,.39,.49]],
    beds:[[28.74,32.92,.94,5.5,13,0xff7734],[30.64,35.59,.55,3.4,8,0xffd885]]
  },{
    name:'Pearl cut',
    stones:[[34.19,40.38,1.12,.76,.48],[35.58,40.66,.66,.39,.3],[46.22,41.94,.84,.64,-.39]],
    beds:[[35.53,39.69,.35,6.4,14,0xffada0],[45.97,40.58,-.47,4.8,10,0xffd378]]
  },{
    name:'Bell point',
    stones:[[56.01,33.42,1.28,.98,-.86],[57.01,32.08,.82,.56,-.67],[60.31,24.72,1.02,.67,-1.03]],
    beds:[[55.05,32.32,-.84,6.3,14,0xff9359],[59.12,25.51,-1.22,4.8,10,0xffc881]]
  }
]

// The far index range shares every root, tip and flower rim with the close
// view. Skip intermediate rings and tiny pollen centres at riding distance.
class Flowers extends Draw{
  sparse:number[]=[]
  sheet(...args:Parameters<Draw['sheet']>){
    const [n,m]=args
    const i=super.sheet(...args)
    if(n===5)return i
    const step=n===20?2:1
    for(let v=0;v<m;v+=2)for(let u=0;u<n;u+=step){
      const a=i+v*(n+1)+u,b=a+step,c=a+Math.min(2,m-v)*(n+1)
      if(n!==2||v>0)this.sparse.push(a,b,c)
      if(n!==2||v+2<m)this.sparse.push(b,c+step,c)
    }
    return i
  }
  stroke(...args:Parameters<Draw['stroke']>){
    const start=this.indices.length
    super.stroke(...args)
    this.sparse.push(...this.indices.slice(start))
  }
}

// A fan of saltwort and an upright spray of small bell-shaped flowers.
// A continuous wind weight from the ground up keeps the petals and the
// stalk together even on a gust. All batches use the shared leaves shader.
function spray(d:Draw,seed:Seed,p:T.Vector3,size:number,tone:number,small:boolean){
  const start=d.count,theta=seed()*TAU
  const color=seed()<.24?0xfff6d8:tone
  for(let i=0;i<7;i++){
    const a=theta+i*2.4,length=size*(.48+.45*seed()),reach=i%3===0?.61:1
    const tip=p.clone().add(V(cos(a)*reach,i%3===0?.97:.21+.26*seed(),sin(a)*reach).multiplyScalar(length))
    if(small&&i>=5)continue
    oval(d,p,tip,.233*length,V(.29*sin(a),1,-.29*cos(a)),.24*length,
      0x185747,i%3===0?0xd9e069:i%2?0x77af58:0xb7d354,4)
  }
  const flowerCount=small?2:3
  for(let i=0;i<flowerCount;i++){
    const a=theta+i*2.4
    const top=p.clone().add(V(.25*cos(a),.83+.62*seed(),.25*sin(a)).multiplyScalar(size))
    const lean=V(.21*cos(a),0,.21*sin(a)).multiplyScalar(size)
    const midpoint=p.clone().lerp(top,.61).addScaledVector(lean,-.35)
    d.stroke([p,midpoint,top],[.026*size,.019*size,.014*size],0x5d872e,4,3,1,false)
    const normal=V(.85*cos(a),.65,.85*sin(a)).normalize()
    const lateral=V(-sin(a),0,cos(a))
    const upright=normal.clone().cross(lateral)
    const span=size*(.176+.07*seed())
    const throat=col(0xba481f),petal=col(color)
    d.sheet(small?10:20,small?2:4,(u,v)=>{
      const phi=u*TAU,lobe=.5+.5*cos(5*phi)
      const r=span*(.05+.33*v+(.38+.23*lobe)*v*v)
      return top.clone().addScaledVector(normal,span*v*(1.12-.32*lobe*v))
        .addScaledVector(lateral,r*cos(phi)).addScaledVector(upright,r*sin(phi))
    },(u,v)=>throat.clone().lerp(petal,v).multiplyScalar(1+.28*v*cos(5*TAU*u)))
    const heart=top.clone().addScaledVector(normal,.53*span)
    d.egg(heart,[.22*span,.22*span,.22*span],0xffbe45,5,3)
  }
  for(let i=start;i<d.count;i++)d.uv[i*2+1]=clamp((d.pos[i*3+1]-p.y)*1.15)
}

// Tilt the cap and split the lip into two ledges. The radius is a hard
// limit for the entire footprint, including the windward overhang.
function ledge(d:Draw,leaves:Draw,seed:Seed,stone:Shelf,height:(x:number,z:number)=>number,small:boolean){
  const [x,z,r,h,bearing]=stone,first=d.indices.length
  const y=height(x,z),tilt=seed()*.26-.13,phase=seed()*TAU
  const seam=.5+.5*sin(phase),slant=.114*cos(2.2*phase)
  const rim=[.71,.93,.94,.92-.086*seam,.87+.061*seam,.77+.08*seam,.53+.098*seam,.24,0]
  const lift=[-.86,.06,.38,.51,.57,.79,.94,1,1.01]
  const face=[0x949197,0xaca8a2,0xe9d8c7,0xb19f98,0xfff9e6,0xe8ddc6,0xffefda,0xefe9cf,0xdedde9]
  d.sheet(small?14:20,rim.length-1,(u,v)=>{
    const a=u*TAU,k=Math.round(v*(rim.length-1))
    const radius=r*rim[k]*(.937+.059*sin(3*a+phase)+.045*sin(7*a-.29*phase))
    const dx=radius*cos(a),dz=.78*radius*sin(a)
    return V(x+dx*cos(bearing)-dz*sin(bearing),y+h*lift[k]+dx*tilt+slant*dz+.038*dz*cos(5*a),
      z+dx*sin(bearing)+dz*cos(bearing))
  },(u,v)=>tint(face[Math.round(v*(rim.length-1))],.92+.126*cos(TAU*u*4+phase)),
  (u,v)=>[u+phase,.35+.58*v+.049*sin(Math.PI*v)*sin(TAU*u*3+phase)],true)
  for(let i=0;i<3;i++){
    const a=i*2.4+phase,px=x+.39*r*cos(a),pz=z+.39*r*sin(a)
    const py=onRock(d,first,px,pz,y)
    const base=V(px,py-.027,pz)
    if(i===0)spray(leaves,seed,base,.38*r,0xffeed1,small)
    else rosette(leaves,seed,base,.416*r,7,0xbacf4e,0x205547,-.046,4)
  }
  // Groundcover softens the break between the clearance discs in the
  // grass and the actual, irregular foot of the rock.
  for(let i=0;i<(small?2:4);i++){
    const a=phase+i*2.4,dx=r*cos(a),dz=.81*r*sin(a)
    const px=x+dx*cos(bearing)-dz*sin(bearing),pz=z+dx*sin(bearing)+dz*cos(bearing)
    const base=V(px,height(px,pz)-.027,pz)
    rosette(leaves,seed,base,.22+.19*r,5,i%2?0x9bbd4e:0x66ae65,0x195045,-.33,4)
  }
}

export function crescentGrove(w:World,bounds:Boundaries,_art:Art,small:boolean):Update{
  const root=new T.Group()
  root.name='Crescent garden'
  w.root.add(root)
  const height=w.root.getObjectByName('Cape and shallows')?landSurface(w).height:w.ground
  const strand=w.root.getObjectByName('Shore outcrops') as T.Mesh|undefined
  const stone=(!Array.isArray(strand?.material)&&strand?.material)||material('stone')
  const leaf=material('leaves')
  const zones=gardens.map(({name,stones,beds},index)=>{
    const group=new T.Group(),ledges=new Draw(),flowers=new Flowers()
    group.name=name
    root.add(group)
    for(const [i,shelf] of stones.entries()){
      const [x,z,r]=shelf
      if(roadBed(x,z)<7.35+r||height(x,z)<.14)continue
      bounds.rocks.push({x,z,r})
      ledge(ledges,flowers,random(3850+index*17+i),shelf,height,small)
    }
    for(const [i,[cx,cz,angle,length,n,tone]] of beds.entries()){
      const seed=random(641+index*23+i)
      for(let j=0;j<n;j++){
        const u=(j+seed())/n,t=(u-.5)*length,v=.46*sin(8*u)+1.7*(seed()-.5)
        const x=cx+t*cos(angle)-v*sin(angle),z=cz+t*sin(angle)+v*cos(angle)
        const y=height(x,z)
        if(y<.16||roadBed(x,z)<5.8||!w.clear(x,z,.08))continue
        const size=(.39+.47*seed())*(.66+.45*sin(Math.PI*u))
        spray(flowers,random(4711+index*211+i*43+j),V(x,y-.038,z),size,tone,small)
      }
    }
    if(ledges.count)trimTips(ledges).build(group,stone).name=name+' · shelves'
    const mesh=trimTips(flowers).build(group,leaf,false)
    mesh.name=name+' · saltwort'
    const geometry=mesh.geometry,near=flowers.indices.length,far=flowers.sparse.length
    geometry.setIndex(flowers.indices.concat(flowers.sparse))
    geometry.setDrawRange(0,near)
    geometry.computeBoundingSphere()
    const centre=geometry.boundingSphere!.center
    const flowerbank=distanceFade(group,small?48:63,small?70:89)
    let detailed=true
    return (eye:T.Vector3)=>{
      const d=eye.distanceToSquared(centre)
      flowerbank(Math.sqrt(d))
      const close=d<((small?13:19)+(detailed?2:0))**2
      if(close===detailed)return
      detailed=close
      geometry.setDrawRange(close?0:near,close?near:far)
    }
  })
  return (_,__,eye)=>{
    for(const update of zones)update(eye)
  }
}
