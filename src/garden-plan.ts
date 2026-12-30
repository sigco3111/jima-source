import {noise,random,TAU} from './math.ts'
import type {Grove} from './garden-tree.ts'

export interface Field {
  biome:(x:number,z:number)=>Grove|'city'
  edge:(x:number,z:number)=>number
  height:(x:number,z:number)=>number
  pads:readonly {x:number,z:number,r:number}[]
}
export interface Planting {
  x:number,y:number,z:number,r:number,scale:number,turn:number,
  grove:Grove,form:'tree'|'stone'|'landmark'
}

// The survey centres are on walking ground. Grow beside the path, taking
// the nearest dry point with room for a visitor to circle the landmark.
const survey=[
  ['orchard',157,0,1.4,-.82],['ridge',259,-135,2.2,-.49],
  ['salt',354,-46,1.88,-1.41],['marsh',253,82,1.21,.71]
] as const

const key=(x:number,z:number)=>x*256+z
const cell=(a:number)=>Math.floor(a/8)
const {abs,max,cos,sin}=Math

export function gardenPlan(field:Field){
  const plots:Planting[]=[]
  const blocks=new Map<number,Planting[]>()
  function grid(x:number,z:number,r:number,visit:(id:number)=>boolean){
    for(let i=cell(x-r);i<=cell(x+r);i++)for(let j=cell(z-r);j<=cell(z+r);j++)
      if(!visit(key(i,j)))return false
    return true
  }
  function clear(x:number,z:number,r:number){
    if(x+r<108||x-r>414||z+r< -211||z-r>135)return true
    return grid(x,z,r,id=>{
      const batch=blocks.get(id)
      if(batch)for(const p of batch)if((p.x-x)**2+(p.z-z)**2<(p.r+r)**2)return false
      return true
    })
  }
  function add(plot:Planting){
    plots.push(plot)
    grid(plot.x,plot.z,plot.r,id=>{
      let batch=blocks.get(id)
      if(!batch)blocks.set(id,batch=[])
      batch.push(plot)
      return true
    })
  }
  function open(x:number,z:number,r:number){
    if(x<112+r||x>411||z< -208||z>132)return false
    if(x<120.6&&(z< -69.2||z>49))return false
    if(x>162-r&&x<280+r&&z> -84-r&&z<14+r)return false
    if(x>206-r&&x<234+r&&z> -143-r&&z< -112+r)return false
    for(const pad of field.pads)if((pad.x-x)**2+(pad.z-z)**2<(pad.r+r)**2)return false
    return field.edge(x,z)>r
  }
  function dry(x:number,z:number,y:number,r:number){
    if(y<.32)return false
    for(const i of [-r,r]){
      const east=field.height(x+i,z),north=field.height(x,z+i)
      if(Math.min(east,north)<.15||max(abs(east-y),abs(north-y))>.48*r)return false
    }
    return true
  }
  for(const [grove,cx,cz,r,turn] of survey){
    for(let i=0;i<270;i++){
      const a=i*2.39996,d=.8*Math.sqrt(i),x=cx+d*cos(a),z=cz+d*sin(a)
      if(!open(x,z,r+1.82)||field.biome(x,z)!==grove)continue
      const y=field.height(x,z)
      if(!dry(x,z,y,r))continue
      add({x,y,z,r,turn,grove,scale:1,form:'landmark'})
      break
    }
  }
  const rand=random(731)
  for(let i=112;i<411;i+=5.1)for(let j=-208;j<132;j+=5.1){
    const x=i+5*rand(),z=j+5*rand(),turn=TAU*rand(),pick=rand(),size=rand()
    if(!open(x,z,1.52))continue
    const grove=field.biome(x,z)
    if(grove==='city')continue
    const patch=noise(.051*x,.051*z)+.35*noise(.146*x,.146*z)
    const trees=grove==='orchard'?.48:grove==='ridge'?.43:grove==='marsh'?.25:.125
    const rocks=grove==='salt'?.43:grove==='ridge'?.29:.125
    // Two broken populations leave open ground between stands. Their
    // centres differ so a sheltered pocket can carry both growth forms.
    const tree=pick<trees+.47*patch
    if(!tree&&pick<1-rocks+.23*patch)continue
    const scale=tree?(grove==='ridge'?1.13:1)+size*.46:.41+1.41*size*size
    const r=(tree?.353:.94)*scale
    if(!open(x,z,r+1.24)||!clear(x,z,(tree?3.16:1.75)+r))continue
    const y=field.height(x,z)
    if(!dry(x,z,y,r))continue
    add({x,y,z,r,turn,scale,grove,form:tree?'tree':'stone'})
  }
  return {plots,clear,open}
}
