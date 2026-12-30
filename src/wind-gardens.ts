import * as T from 'three'
import type {World,Update} from './world.ts'
import {V,type Draw} from './shape.ts'
import {noise,random,TAU} from './math.ts'
import {landSurface} from './land.ts'
import {shelfBiome,shelfClearance,shelfPads} from './shelf.ts'
import {gardenPlan,type Field} from './garden-plan.ts'
import {groveTree,type Grove} from './garden-tree.ts'
import {fieldPlant,bankStone} from './garden-beds.ts'
import {gardenWind} from './garden-wind.ts'
import {gardenLandmark} from './garden-landmarks.ts'

const {sin,cos,floor}=Math
type Root={x:number,y:number,z:number,turn:number,scale:number}
type Sprig=Root & {grove:Grove,bloom:boolean}
const tile=12

function gardenBeds(field:Field,plan:ReturnType<typeof gardenPlan>,small:boolean){
  const patches=new Map<number,Sprig[]>()
  function grow(i:number,j:number){
    const plants:Sprig[]=[],rand=random(Math.imul(i,232181)+Math.imul(j,38119))
    const count=small?134:221
    for(let k=0;k<count;k++){
      const x=i*tile+rand()*tile,z=j*tile+rand()*tile
      if(!plan.open(x,z,.19)||!plan.clear(x,z,.064))continue
      const grove=field.biome(x,z)
      if(grove==='city')continue
      const y=field.height(x,z)
      if(y<.139)continue
      const bank=noise(x*.122,z*.122)+.52*noise(x*.418,z*.418)
      if(rand()>.83+.51*bank)continue
      const bloom=rand()<.046+.282*Math.max(0,bank)
      const scale=(.45+rand()*.86)*(bloom?1.18:1)
      plants.push({x,y,z,grove,bloom,turn:rand()*TAU,scale})
    }
    return plants
  }
  // Keep an apron of warm patches while crossing a tile boundary. Unload
  // distant fields immediately on a long jump, including a restored save.
  return function visit(eye:T.Vector3,draw:(p:Sprig)=>void){
    const a=floor(eye.x/tile),b=floor(eye.z/tile)
    for(const k of patches.keys()){
      const i=floor(k/256),j=k-i*256-128
      if(Math.abs(a-i)>4||Math.abs(b-j)>4)patches.delete(k)
    }
    if(eye.x<79||eye.x>443||eye.z< -240||eye.z>164)return
    for(let i=a-3;i<=a+3;i++)for(let j=b-3;j<=b+3;j++){
      const u=(i+.5)*tile-eye.x,v=(j+.5)*tile-eye.z
      if(u*u+v*v>38*38)continue
      const key=i*256+j+128
      let patch=patches.get(key)
      if(!patch)patches.set(key,patch=grow(i,j))
      for(const p of patch)draw(p)
    }
  }
}

export function windGardens(w:World,small:boolean,reduced:()=>boolean,crown:T.Texture){
  const group=new T.Group()
  group.name='Wind gardens'
  const grass=new T.Group()
  grass.name='Wildflower verges'
  group.add(grass)
  w.root.add(group)
  const field={height:landSurface(w).height,biome:shelfBiome,edge:shelfClearance,pads:shelfPads}
  const plan=gardenPlan(field),visit=gardenBeds(field,plan,small)
  const clock={value:0},force={value:1}
  const canopy=gardenWind(clock,force,false,crown),herbs=gardenWind(clock,force,true,crown)
  const shadow=new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking,side:T.DoubleSide})
  shadow.onBeforeCompile=shader=>{
    shader.uniforms.spray={value:crown}
    shader.vertexShader='varying vec2 page;\n'+shader.vertexShader.replace('#include <uv_vertex>','#include <uv_vertex>\npage=uv;')
    shader.fragmentShader='varying vec2 page; uniform sampler2D spray;\n'+shader.fragmentShader
      .replace('#include <map_fragment>','if(page.x>3.5&&texture2D(spray,page-vec2(4.,0.)).a<.42)discard;')
  }
  const batches:T.InstancedMesh[]=[],matrix=new T.Matrix4()
  function stream(d:Draw,name:string,capacity:number,low=false,cast=false){
    const batch=new T.InstancedMesh(d.geometry(),low?herbs:canopy,capacity)
    batch.name=name
    batch.frustumCulled=false
    batch.instanceMatrix.setUsage(T.DynamicDrawUsage)
    batch.receiveShadow=true
    batch.castShadow=cast
    batch.visible=false
    batch.count=0
    batches.push(batch)
    if(low)grass.add(batch)
    else {
      batch.customDepthMaterial=shadow
      group.add(batch)
    }
    return (p:Root)=>{
      const c=cos(p.turn)*p.scale,s=sin(p.turn)*p.scale
      matrix.set(c,0,s,p.x,0,p.scale,0,p.y,-s,0,c,p.z,0,0,0,1)
      if(batch.count<capacity)batch.setMatrixAt(batch.count++,matrix)
    }
  }
  function stand(grove:Grove){
    const count=plan.plots.filter(p=>p.grove===grove).length
    return {
      tree:stream(groveTree(grove,true),grove+' boughs',count,false,true),
      far:stream(groveTree(grove,false),grove+' silhouettes',count),
      rock:stream(bankStone(grove),grove+' outcrops',count,false,true),
      grass:stream(fieldPlant(grove,false),grove+' sward',4608,true),
      flower:stream(fieldPlant(grove,true),grove+' blooms',1536,true)
    }
  }
  const banks={orchard:stand('orchard'),ridge:stand('ridge'),marsh:stand('marsh'),salt:stand('salt')}
  const landmarks=plan.plots.filter(p=>p.form==='landmark').map(p=>gardenLandmark(group,p,canopy,shadow))
  const eye=V(-999,0,0),heading=new T.Quaternion(),forward=V()
  let angle=-1
  const tick:Update=(time,dt,viewer)=>{
    clock.value=time
    force.value=reduced()?.17:1
    for(const move of landmarks)move(time,force.value,viewer)
    const lens=w.camera,frame=lens.projectionMatrix.elements[0]
    if(eye.distanceToSquared(viewer)<.61&&Math.abs(heading.dot(lens.quaternion))>.9993&&angle===frame)return
    eye.copy(viewer);heading.copy(lens.quaternion);angle=frame
    forward.set(0,0,-1).applyQuaternion(heading)
    const tilt=Math.abs(forward.y)
    forward.y=0;forward.normalize()
    const cut=cos(Math.min(Math.PI,Math.atan(1/frame)+.244+tilt*tilt*2.93))
    function visible(x:number,z:number,extent:number){
      const dx=x-eye.x,dz=z-eye.z
      return dx*forward.x+dz*forward.z+extent>=cut*Math.sqrt(dx*dx+dz*dz)
    }
    for(const batch of batches)batch.count=0
    const close=small?17:24,distant=small?105:145
    for(const p of plan.plots){
      const d=(p.x-eye.x)**2+(p.z-eye.z)**2
      if(p.form==='landmark'||d>distant*distant)continue
      if(d>24*24&&!visible(p.x,p.z,10))continue
      const bank=banks[p.grove]
      if(p.form==='stone'){
        if(d<58*58)bank.rock(p)
      }else if(d<close*close)bank.tree(p)
      else bank.far(p)
    }
    visit(eye,p=>{
      if((p.x-eye.x)**2+(p.z-eye.z)**2>30*30||!visible(p.x,p.z,3.4))return
      const bank=banks[p.grove]
      if(p.bloom)bank.flower(p)
      else bank.grass(p)
    })
    for(const batch of batches){
      batch.visible=batch.count>0
      if(!batch.visible)continue
      batch.instanceMatrix.clearUpdateRanges()
      batch.instanceMatrix.addUpdateRange(0,batch.count*16)
      batch.instanceMatrix.needsUpdate=true
    }
  }
  return {tick,clear:plan.clear,grass}
}
