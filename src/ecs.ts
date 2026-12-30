/** Stable entity IDs index packed, per-world resident components. Scene graph
 * ownership, navigation and interactions remain in islanders.ts. */
type Actor={readonly id:number,x:number,z:number,awake:boolean,inView?:boolean}
type Kernel={
  memory:WebAssembly.Memory
  capacity():number
  components():number
  tick(count:number,dt:number,x:number,z:number,room:number):void
}
const X=0,Z=1,ROOM=2,ACTIVITY=3,SIM_TIME=4,POSE_TIME=5,DISTANCE=6,SIMULATION=7,POSE=8,STRIDE=9
let compiled:WebAssembly.Module|undefined

function load(count:number,mode:'wasm'|'auto'|'js'){
  if(mode==='js')return
  try{
    compiled??=new WebAssembly.Module(Uint8Array.from(atob(wasmBytes),c=>c.charCodeAt(0)))
    const kernel=new WebAssembly.Instance(compiled).exports as unknown as Kernel
    if(count>kernel.capacity())throw RangeError('Resident batch exceeds Wasm capacity')
    return kernel
  }catch(error){
    // Restricted webviews and oversized casts retain the same clock rules.
    if(mode==='wasm')throw error
  }
}

// Keep in sync with engine/residents.rs. Both paths use double-precision rows.
function schedule(rows:Float64Array,dt:number,x:number,z:number,room:number){
  for(let j=0;j<rows.length;j+=STRIDE){
    rows[j+DISTANCE]=Infinity
    rows[j+SIMULATION]=rows[j+POSE]=-1
    if(!rows[j+ACTIVITY])continue
    const dx=rows[j+X]-x,dz=rows[j+Z]-z
    const d=rows[j+DISTANCE]=rows[j+ROOM]===room?Math.sqrt(dx*dx+dz*dz):Infinity
    rows[j+SIM_TIME]+=dt
    rows[j+POSE_TIME]+=dt
    const activity=rows[j+ACTIVITY]
    if(dt>0&&d>18&&(activity<3||d>54)&&rows[j+SIM_TIME]<(d>42?.1:.05))continue
    rows[j+SIMULATION]=Math.min(.15,rows[j+SIM_TIME])
    rows[j+SIM_TIME]=0
    if(d>54)continue
    if((activity===2||activity===4)&&dt>0&&d>10&&rows[j+POSE_TIME]<(d>23?.107:.046))continue
    rows[j+POSE]=Math.min(.15,rows[j+POSE_TIME])
    rows[j+POSE_TIME]=0
  }
}

export function residentECS(cast:readonly Actor[],mode:'wasm'|'auto'|'js'='auto'){
  const kernel=load(cast.length,mode)
  const rows=kernel?new Float64Array(kernel.memory.buffer,kernel.components(),cast.length*STRIDE)
    :new Float64Array(cast.length*STRIDE)
  // Fixed membership for the lifetime of a world. Reuse each result object.
  // A negative output skips the corresponding system.
  const entities=cast.map((actor,i)=>{
    const id=actor.id,j=i*STRIDE
    if(!Number.isSafeInteger(id)||id<0)throw RangeError('Invalid resident ID')
    return {id,actor,j,view:{distance:Infinity,simulation:-1,pose:-1}}
  })
  const lookup=new Map(entities.map(e=>[e.id,e]))
  if(lookup.size!==entities.length)throw Error('Duplicate resident ID')
  function entity(id:number){
    const e=lookup.get(id)
    if(!e)throw RangeError('Unknown resident ID')
    return e
  }
  function resetPose(){
    for(const {j,view} of entities){
      rows[j+POSE_TIME]=0
      view.pose=-1
    }
  }
  function reset(){
    resetPose()
    for(const {j,view} of entities){
      rows[j+SIM_TIME]=0
      view.distance=Infinity
      view.simulation=-1
    }
  }
  reset()
  return {
    backend:kernel?'wasm' as const:'js' as const,
    get(id:number):Readonly<typeof entities[number]['view']>{return entity(id).view},
    step(dt:number,eye:{x:number,z:number},room:number,space:(id:number)=>number,active:(id:number)=>boolean){
      if(!Number.isFinite(dt)||dt<0)throw RangeError('Invalid resident time step')
      for(const {actor,id,j} of entities){
        if(!active(id)){rows[j+ACTIVITY]=0;continue}
        // For a tracked cast, simulate the whole visible range at frame
        // rate, even behind the camera. Only poses may depend on the view.
        const seen=actor.inView
        rows[j+ACTIVITY]=seen===undefined?(actor.awake?2:1):(seen||!actor.awake?3:4)
        rows[j+X]=actor.x
        rows[j+Z]=actor.z
        rows[j+ROOM]=space(id)
      }
      if(kernel)kernel.tick(entities.length,dt,eye.x,eye.z,room)
      else schedule(rows,dt,eye.x,eye.z,room)
      for(const {j,view} of entities){
        view.distance=rows[j+DISTANCE]
        view.simulation=rows[j+SIMULATION]
        view.pose=rows[j+POSE]
      }
    },
    // Doorway crossings can cancel a pose after the simulation moves the actor.
    deferPose(id:number){
      const {j,view}=entity(id)
      if(view.pose>=0){
        rows[j+POSE_TIME]=view.pose
        view.pose=-1
      }
    },
    reset,resetPose
  }
}

// Generated from engine/residents.rs by node engine/build.mjs. Keep last.
const wasmBytes=
  'AGFzbQEAAAABDQJgAAF/YAV/fHx8fAADBAMAAAEEBQFwAQEBBQMBAAEHKQQGbWVtb3J5AgAIY2FwYWNpdHkAAApjb21wb25l'+
  'bnRzAAEEdGljawACCswFAwUAQYABCwgAQYCAgYAAC7oFBAR/A3wBfwJ8AkAgAEGAAUsNACAAQcgAbCEFQQAhAANAIAUgAEYN'+
  'ASAAQcCAgYAAaiIGQoCAgICAgID4v383AwAgAEG4gIGAAGoiB0KAgICAgICA+L9/NwMAIABBsICBgABqIghCgICAgICAgPj/'+
  'ADcDAAJAIABBmICBgABqKwMAIglEAAAAAAAAAABhDQACQAJAIABBkICBgABqKwMAIARhDQBEAAAAAAAA8H8hCgwBCyAIIABB'+
  'gICBgABqKwMAIAKhIgogCqIgAEGIgIGAAGorAwAgA6EiCiAKoqCfIgo5AwALIABBoICBgABqIgggASAIKwMAoCILOQMAIABB'+
  'qICBgABqIgwgASAMKwMAoCINOQMARJqZmZmZmbk/RJqZmZmZmak/IApEAAAAAAAARUBkGyEOAkACQCAJRAAAAAAAAAhAZg0A'+
  'IAFEAAAAAAAAAABkRQ0BIApEAAAAAAAAMkBkRQ0BIAsgDmNFDQEMAgsgAUQAAAAAAAAAAGRFDQAgCkQAAAAAAABLQGUNACAK'+
  'RAAAAAAAADJAZEUNACALIA5jDQELIAhCADcDACAHRDMzMzMzM8M/IAsgCyALYhsiC0QzMzMzMzPDPyALRDMzMzMzM8M/Yxs5'+
  'AwAgCkQAAAAAAABLQGQNAEQxCKwcWmS7P0RaZDvfT42nPyAKRAAAAAAAADdAZBshCwJAAkAgCUQAAAAAAAAAQGENACABRAAA'+
  'AAAAAAAAZEUNASAJRAAAAAAAABBAYg0BIApEAAAAAAAAJEBkRQ0BIA0gC2NFDQEMAgsgAUQAAAAAAAAAAGRFDQAgCkQAAAAA'+
  'AAAkQGRFDQAgDSALYw0BCyAMQgA3AwAgBkQzMzMzMzPDPyANIA0gDWIbIgpEMzMzMzMzwz8gCkQzMzMzMzPDP2MbOQMACyAA'+
  'QcgAaiEADAALCws='
