import {at,V} from './shape.ts'
import {smooth} from './math.ts'
import {archive,edges,landings} from './glass-path-archive.ts'
import {voyageTable} from './glass-path-voyage.ts'
import type {World,Update} from './world.ts'
import type {Boundaries} from './walk.ts'

// The road runs north from Luma. The visitor faces the south side of the door.
export const glassDoor={x:220,z:-126}
const near=['left','middle','right']
const marks=[1,0,3] // clockwise quarter turns from twelve o'clock
const matched=marks[0]+4*marks[1]+16*marks[2]
const inscription='The expedition log. “We lowered the foremast today. By dusk it held up the roof of our first school.”'

export function glassPath(w:World,bounds:Pick<Boundaries,'outside'|'block'>,hasLens:()=>boolean,
    tell:(text:string)=>void,reduced:()=>boolean=()=>false){
  const {x,z}=glassDoor,y=w.ground(x,z)
  const root=at(w.root,[x,y,z]),eye=w.camera.position
  root.name='Glass Archive'
  const hall=archive(root,marks),table=voyageTable(root)
  // Every wall, including the blind rear edges, has a continuous swept barrier.
  for(let i=1;i<edges.length;i++){
    const a=edges[i-1],b=edges[i]
    const n=Math.ceil(a.distanceTo(b)/.64)
    for(let j=i===1?0:1;j<=n;j++)bounds.block(x+a.x+(b.x-a.x)*j/n,z+a.z+(b.z-a.z)*j/n,.32)
  }
  for(const [u,v,r] of landings)bounds.block(x+u,z+v,r)
  bounds.block(x,z-5.8,1.38)
  bounds.block(x,z-4.29,.43)
  // The bronze door sinks below the floor. Release the passage only once
  // the entire top edge has cleared the sill, even through a running step.
  const barrier=Array.from({length:7},(_,i)=>({x:x+(i-3)*.54,z:z+.1,r:.35}))
  function passage(open:boolean){
    const list=bounds.outside
    for(const stop of barrier){
      const i=list.indexOf(stop)
      if(open&&i!==-1)list.splice(i,1)
      if(!open&&i===-1)list.push(stop)
    }
  }

  let stage:0|1|2|3=0,time=0,projection=-Infinity,opening=-Infinity,reveal=-Infinity,down=false
  const digits=[0,2,0],began=[-Infinity,-Infinity,-Infinity]
  const face=V()
  const code=()=>digits[0]+4*digits[1]+16*digits[2]
  const save=()=>stage===1?64+code():64*stage
  const front=()=>eye.z>z+.35&&Math.abs(eye.x-x)<2.3
  const hint=()=>{
    if(!stage)return hasLens()?'Use the lens on the middle dial at the Glass Archive, on the ridge north of Luma.':
      'The Glass Archive needs a lens from Luma’s kiln.'
    if(stage===1)return 'Point each gold needle at the pearl on its rim.'
    if(stage===2)return 'Read the log beneath the little ship.'
    return 'The school roof rests on a ship’s mast.'
  }
  function action(p:[number,number,number],radius:number,reach:number,enabled:()=>boolean,
                  use:()=>void,focus?:(on:boolean)=>void){
    const anchor=at(root,p),target=anchor.getWorldPosition(V())
    // Guard against stale focus, clicks from behind a wall and looking away.
    function visible(){
      const d=eye.distanceToSquared(target)
      if(!enabled()||d>reach*reach)return false
      w.camera.getWorldDirection(face)
      const along=(target.x-eye.x)*face.x+(target.y-eye.y)*face.y+(target.z-eye.z)*face.z
      return along>0&&d-along*along<(radius+.36*Math.sqrt(d))**2
    }
    w.addAction({anchor,radius,reach,focus,enabled:visible,use(){if(visible())use()}})
    return anchor
  }
  const socket=action([0,1.53,.34],.77,2.9,()=>stage===0&&front(),()=>{
    if(!hasLens()){tell(hint());return}
    stage=1;projection=time
    hall.socket(false)
    w.sound('chime',socket.getWorldPosition(V()))
    tell(hint())
    pose()
  },hall.socket)
  const controls=digits.map((_,i)=>{
    const handle=action([(i-1)*1.18,1.53,.35],.35,2.78,
      ()=>stage===1&&front(),()=>{
        // Keep the moving dial focused so a second tap cannot select its neighbour.
        if(!reduced()&&time-began[i]<.39)return
        digits[i]=(digits[i]+1)%4
        began[i]=time
        const solved=code()===matched
        if(solved){stage=2;opening=time;tell(hint())}
        w.sound(solved?'wake':digits[i]===marks[i]?'chime':'hatch',handle.getWorldPosition(V()))
        pose()
      },on=>hall.focus(i,on))
    return handle
  })
  const log=action([0,1.18,-4.14],.62,3.05,
    ()=>stage>=2&&down&&eye.z>z-4.17&&eye.z<z-1.25&&Math.abs(eye.x-x)<2.14,()=>{
      if(stage===2){
        stage=3;reveal=time
        w.sound('chime',log.getWorldPosition(V()))
      }
      tell(inscription)
      pose()
    },table.focus)
  log.name='Read the expedition log'
  function pose(){
    const still=reduced()
    // Finishing a motion is irreversible. Turning motion back on while
    // walking through the threshold must never bring the bronze panel up.
    if(still){began.fill(-Infinity);projection=opening=reveal=-Infinity}
    const lift=stage<2?0:smooth(.56,3.05,time-opening)
    const pass=lift===1
    if(down!==pass){down=pass;passage(pass)}
    hall.open(lift)
    socket.name=hasLens()?'Look through the kiln lens':'Inspect the glass dial'
    hall.project(stage>0,smooth(0,.62,time-projection))
    for(let i=0;i<3;i++){
      const turn=smooth(0,.39,time-began[i]),right=turn===1&&digits[i]===marks[i]
      hall.dial(i,digits[i]+turn-1,stage>0&&right)
      controls[i].name='Turn the '+near[i]+' needle'+(right?' · aligned':'')
    }
    table.pose(time,stage>=2&&lift>.004,stage===3?smooth(0,2.9,time-reveal):0,still)
  }
  function restore(data?:unknown){
    const raw=typeof data==='number'&&Number.isInteger(data)?data:0
    stage=raw===192?3:raw===128||raw===64+matched?2:raw>=64&&raw<128?1:0
    for(let i=0;i<3;i++){
      digits[i]=stage>=2?marks[i]:stage===1?(raw>>(2*i))&3:i===1?2:0
      began[i]=-Infinity
      hall.focus(i,false)
    }
    hall.socket(false);table.focus(false)
    projection=opening=reveal=-Infinity
    down=stage>=2
    passage(down)
    pose()
  }
  restore()
  const tick:Update=(t,_dt,viewer)=>{
    time=t
    const d=(viewer.x-x)**2+(viewer.z-z+5)**2
    hall.detail.visible=d<42*42
    hall.far(d>55*55)
    if(d<42*42||stage===2&&!down)pose()
    table.root.visible=d<22*22&&(down||stage===2&&time-opening>.56)
  }
  return {tick,save,restore,clear:(px:number,pz:number,r:number)=>
    Math.hypot(Math.max(0,Math.abs(px-x)-6.9),Math.max(0,Math.abs(pz-z+4)-7.1))>r,
    get marker(){return (stage===2?log:socket).getWorldPosition(V())},
    get stage(){return stage},get hint(){return hint()}}
}
