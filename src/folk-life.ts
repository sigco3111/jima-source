import type {Vector3} from 'three'
import type {Boundaries} from './walk.ts'
import type {FolkState} from './folk-types.ts'
import {EXPANSE,ground,path as roadDistance} from './map.ts'
import {clamp,smooth,TAU} from './math.ts'
import {courierBends} from './courier-survey.ts'
import {marketSites,plots,nurseryMid,pierLane} from './plaza.ts'
import {ford} from './stream-bed.ts'
import {folkRoute,folkHomes,folkAxes,flight} from './folk-plan.ts'
import {conversationBeat,withinEarshot,stairSurfaces} from './folk-action.ts'
import {passHeading,type Walker} from './folk-pass.ts'
import {passingHeight} from './passing-words.ts'
import {hallPlan} from './hall-stairs.ts'
import {hallVisit,stairFoot} from './folk-hall.ts'
import {folkApproach,folkClear,folkFloor} from './folk-floor.ts'
import people from './haven-folk.json' with {type:'json'}

type Point={x:number,z:number}
type Spot=Point&{y:number}
type Stop=Spot&{yaw:number}
type Disc=Point&{r:number}
const {abs,hypot,min,max,round,floor,sin,cos,atan2}=Math
const dist=(a:Point,b:Point)=>hypot(a.x-b.x,a.z-b.z)
const angle=(a:number)=>atan2(sin(a),cos(a))
const X=14,Z=-51,N=202,M=146,H=.5,size=N*M
const cell=(x:number,z:number)=>floor(x/4)*128+floor(z/4)
const inside=(x:number,z:number)=>x>=X&&x<X+(N-1)*H&&z>=Z&&z<Z+(M-1)*H

/** One street chart for all households. Survey terrain on demand, reserving
 * the full sweep of the market cart and the turns at both nursery beds. */
function streets(bounds:Boundaries){
  const grid=new Map<number,Disc[]>()
  function add(d:Disc){
    const radius=d.r+.47
    for(let j=floor((d.z-radius)/4);j<=floor((d.z+radius)/4);j++)
      for(let i=floor((d.x-radius)/4);i<=floor((d.x+radius)/4);i++){
        const k=i*128+j
        if(!grid.has(k))grid.set(k,[])
        grid.get(k)!.push(d)
      }
  }
  for(const d of bounds.rocks)add(d)
  for(const d of bounds.outside)if(d.fixed)add(d)
  // A queue for the bedroom must form on the street side of its landing.
  // Leave the first metre of the approach exclusively to the stair user.
  const doors=people.map(({home,room})=>folkRoute(home,room))
  doors.forEach(([[x,,z],[u,,v]],i)=>{
    // Reserve a full passing width on the first tread. A commuter
    // cutting closer can pin the walker to the doorway in a narrow lane.
    if(!people[i].room)add({x:x+.76*(u-x),z:z+.76*(v-z),r:.432})
  })
  for(const d of courierBends)add({...d,x:d.x+EXPANSE})
  plots.forEach((p,i)=>add({x:EXPANSE+p.x,z:nurseryMid,r:i?1.7:1.92}))
  function open(x:number,z:number,r=.34){
    if(!inside(x,z))return false
    // The three keepers service the west bank. Commuters use the ridge
    // cut instead of sending the whole evening shift over the narrow arch.
    if(abs(x-EXPANSE-ford.x)<.8&&abs(z-ford.z)<1.4)return false
    const list=grid.get(cell(x,z))
    if(list)for(const d of list)if((x-d.x)**2+(z-d.z)**2<(r+d.r)**2)return false
    // Stay outside the squared margin where the player is handed over
    // from the landscape to a particular gallery storey, even at corners.
    return bounds.districtClear(x,z,r)&&(r>=.36||folkClear(x,z,.36))
  }
  function clear(a:Spot,b:Spot,r=.321){
    const n=max(1,Math.ceil(dist(a,b)/.176))
    let y=a.y
    for(let j=1;j<=n;j++){
      const x=a.x+(b.x-a.x)*j/n,z=a.z+(b.z-a.z)*j/n
      if(!open(x,z,r))return false
      const h=ground(x,z)
      if(h<.17||abs(h-y)>.154)return false
      y=h
    }
    return true
  }
  // A sparse cache also covers negative samples, including road cuts.
  const heights=new Float32Array(size),used=new Uint32Array(size),cost=new Float32Array(size)
  const via=new Int32Array(size),done=new Uint32Array(size),terrain=new Float32Array(size)
  const xAt=(k:number)=>X+k%N*H,zAt=(k:number)=>Z+floor(k/N)*H
  function height(k:number){
    if(!heights[k]){
      const x=xAt(k),z=zAt(k)
      const y=open(x,z,.39)?ground(x,z):0
      heights[k]=y>.22?y:-1
    }
    return heights[k]
  }
  const point=(k:number)=>({x:xAt(k),z:zAt(k),y:height(k)})
  function nearest(a:Spot){
    const i=round((a.x-X)/H),j=round((a.z-Z)/H)
    let best=-1,d=1.36
    for(let v=max(0,j-2);v<=min(M-1,j+2);v++)for(let u=max(0,i-2);u<=min(N-1,i+2);u++){
      const k=v*N+u,h=hypot(a.x-xAt(k),a.z-zAt(k))
      if(h>=d||height(k)<0||!clear(a,point(k),.29))continue
      d=h;best=k
    }
    return best
  }
  // Bounded work per simulation tick. The heap and labels are shared
  // and only one path is in progress at a time.
  const heap:number[]=[],rank:number[]=[]
  let run=0
  function push(k:number,score:number){
    let i=heap.length
    while(i){
      const p=(i-1)>>1
      if(rank[p]<=score)break
      rank[i]=rank[p];heap[i]=heap[p];i=p
    }
    heap[i]=k;rank[i]=score
  }
  function pop(){
    const result=heap[0],last=heap.pop()!,score=rank.pop()!
    let i=0
    if(heap.length){
      while(2*i+1<heap.length){
        let j=2*i+1
        if(j+1<heap.length&&rank[j+1]<rank[j])j++
        if(rank[j]>=score)break
        rank[i]=rank[j];heap[i]=heap[j];i=j
      }
      heap[i]=last;rank[i]=score
    }
    return result
  }
  function* plan(a:Spot,b:Spot,obstacles:Disc[]){
    function passes(p:Spot,q:Spot){
      const x=q.x-p.x,z=q.z-p.z
      for(const d of obstacles){
        const t=clamp(((d.x-p.x)*x+(d.z-p.z)*z)/(x*x+z*z||1))
        if(t>0&&(p.x+t*x-d.x)**2+(p.z+t*z-d.z)**2<d.r*d.r)return false
      }
      return clear(p,q)
    }
    if(dist(a,b)<6&&passes(a,b))return [b]
    const start=nearest(a),goal=nearest(b)
    if(start<0||goal<0)return []
    run++
    // A blocked walker replans around nearby traffic. The one-search
    // labels expire with that route and never alter the shared street map.
    for(const {x,z,r} of obstacles){
      for(let j=max(0,round((z-r-Z)/H));j<=min(M-1,round((z+r-Z)/H));j++)
        for(let i=max(0,round((x-r-X)/H));i<=min(N-1,round((x+r-X)/H));i++){
          const k=i+j*N
          if(k!==start&&k!==goal&&(x-xAt(k))**2+(z-zAt(k))**2<r*r)done[k]=run
        }
    }
    heap.length=rank.length=0
    used[start]=run;cost[start]=0;push(start,0)
    let budget=0
    while(heap.length){
      const k=pop()
      if(done[k]===run)continue
      done[k]=run
      if(k===goal)break
      if(++budget%125===0)yield
      for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++){
        const l=k+j*N+i
        if(l<0||l>=size||done[l]===run||abs(k%N-l%N)>1||height(l)<0)continue
        const h=abs(height(k)-height(l)),len=i&&j?.7071:H
        if(h>len*.66||i&&j&&(height(k+i)<0||height(k+j*N)<0))continue
        // Follow the same painted footpaths used by the landscape. A
        // verge is still traversable when passing a person or a stall.
        if(!terrain[l])terrain[l]=1+2.35*smooth(.14,1.66,roadDistance(xAt(l),zAt(l)))
        const weight=cost[k]+len*terrain[l]+h*.8
        if(used[l]===run&&weight>=cost[l])continue
        used[l]=run;cost[l]=weight;via[l]=k
        push(l,weight+hypot(xAt(l)-xAt(goal),zAt(l)-zAt(goal))*1.245)
      }
    }
    if(done[goal]!==run)return []
    const path=[b]
    for(let k=goal;k!==start;k=via[k])path.push(point(k))
    path.push(point(start))
    const line:Spot[]=[]
    let at=a
    while(path.length){
      let i=max(0,path.length-10)
      while(i<path.length-1&&!passes(at,path[i]))i++
      const next=path[i]
      if(dist(at,next)>.025||i===0)line.push(next)
      path.length=i;at=next
      if(line.length%9===0)yield
    }
    return line
  }
  return {open,clear,nearest,plan,doors}
}

// World-space stopping bays. Preserve the bell approach and the two
// crossings that service the pier, and leave stall centres to the keepers.
const bays:Record<string,number[][]>={
  square:[[81.65,1],[86.2,2.5],[92.4,-1],[84.8,-1.5],[96.5,.6]],
  orchard:[[85,-35.2],[88.1,-35.3],[91.5,-35.2],[88.6,-39.3],[85.2,-38.2]],
  beds:[[87.33,10.4],[92.4,10.42],[86.8,16.49],[93,16.46],[90.9,12.24]],
  terrace:[[71,-5.8],[70.1,-10.33],[69.3,-16.55],[72.4,-21.17],[76,-21.45],[80.1,-22.37]],
  heights:[[87.1,-27.4],[91.5,-20.7],[101.3,-34.4],[106.8,-31.4],[104.5,-37.35]],
  wharf:[[88.4,17],[91.7,17.6],[94,16.2],[88.3,15.3],[92,18.7]],
  market:marketSites.flatMap(({x,z,angle})=>[-1.13,1.13].map(s=>[
    x+EXPANSE+2.1*sin(angle)+s*cos(angle),z+2.1*cos(angle)-s*sin(angle)]))
}
const meetings=[[82.1,-1.58],[92,-22.2],[98,-34.2],[74,-21.4],[65,-28.65],
  [34,-35.7],[52,-36.6],[82,4.8],[94,6.1],[89,-34.8],[94,15.7],[97,-28.4],[51,-36.8],[51,-36.8]]
const chores:Record<string,string>={beds:'tend',heights:'inspect',market:'work',square:'work',
  orchard:'tend',wharf:'inspect',terrace:'watch'}

function places(lanes:ReturnType<typeof streets>,entry:readonly Point[]){
  const keepers=marketSites.map(({x,z,angle})=>({x:EXPANSE+x+1.16*sin(angle),z:z+1.16*cos(angle)}))
  const assigned:Point[]=[...entry,...keepers,...lanes.doors.map(([[x,,z]])=>({x,z})),
    // Keep the west stair clear at ground level for both directions.
    stairFoot,{x:86.58,z:-3.51},{x:86.67,z:-4.37},{x:92.91,z:.07},
    {x:96.32,z:15.49},{x:96.4,z:18.2},{x:97.23,z:17.65}]
  function place(x:number,z:number,lookX:number,lookZ:number){
    for(let i=0;i<2704;i++){
      const h=.218*Math.sqrt(i),theta=i*2.3999632
      const p={x:x+h*sin(theta),z:z+h*cos(theta),y:0}
      if(p.x>74&&p.x<90.7&&abs(p.z-ford.z)<1.25)continue
      if(!lanes.open(p.x,p.z,.416)||assigned.some(a=>dist(p,a)<1.07))continue
      if(p.z>4&&p.z<24&&(abs(p.x-EXPANSE-pierLane)<1.15||abs(p.x-84.95)<.78))continue
      p.y=ground(p.x,p.z)
      if(p.y<.32||lanes.nearest(p)<0)continue
      assigned.push(p)
      return {...p,yaw:atan2(lookX-p.x,lookZ-p.z)}
    }
    throw new Error('No accessible street near '+x+', '+z)
  }
  const shifts:Record<string,number>={}
  const work=people.map(({zone},i)=>{
    const j=shifts[zone]??0
    shifts[zone]=j+1
    const [x,z]=bays[zone][j],angle=i*2.39996
    const aim=marketSites[floor(j/2)]
    if(zone==='market')return place(x,z,EXPANSE+aim.x,aim.z)
    if(zone==='wharf')return place(x,z,87,26)
    if(zone==='beds')return place(x,z,x,nurseryMid)
    return place(x,z,x+sin(angle),z+cos(angle))
  })
  const counter:Record<string,number[]>={}
  return people.map(({zone,home,room},i)=>{
    const [x,z]=meetings[home]
    const count=people.filter(p=>p.home===home).length
    const a=count===1?(home%2)*Math.PI+.4:room*TAU/count+home*.56
    const meet=place(x+1.07*sin(a),z+1.07*cos(a),x,z)
    const desk=work[i]
    const seats=counter[zone]??=[]
    seats.push(i)
    const [u,v]=bays[zone][seats.length%bays[zone].length]
    const next=place(u,v,desk.x,desk.z)
    const inside=lanes.doors[i].map(([x,y,z])=>({x,y,z}))
    const door={...inside[0],yaw:0}
    const hall=hallVisit(people[i].job)
    // The bedroom door is local +Z. Some houses face the opposite way.
    const bed=inside.at(-1)!,sill=inside.at(-2)!
    const stops=[desk,next,meet,door,{...bed,yaw:atan2(sill.x-bed.x,sill.z-bed.z)}]
    if(hall)stops.push({...hall.route[0],yaw:0},hall.post)
    return {stops,inside,hall,stairs:stairSurfaces(inside),
      hallStairs:hall&&stairSurfaces(hall.route,hallPlan.steps)}
  })
}

// Goals 0–4 retain their original save values. Hall visits start on
// foot at the square and take the same covered stair in either direction.
const passage=3,bed=4,stair=5,hall=6
const onHallStair=(stage:number)=>abs(stage)===2
export function folkLife(bounds:Boundaries,entry:readonly Point[],visitorPreview?:number){
  const lanes=streets(bounds),sites=places(lanes,entry)
  const states:FolkState[]=people.map(({zone},i)=>({...sites[i].stops[0],
    stride:0,pace:0,role:chores[zone],talking:false,visible:true}))
  const trips=people.map(({age,room,home,zone},id)=>({
    id,home,room,zone,actor:states[id],speed:(age>60?.93:1.22)+.082*sin(id*4.5),
    goal:0,wait:id===visitorPreview?60:3.5+id*9.17%22,stage:0,frame:0,path:[] as Spot[],
    arrived:true,delay:0,stuck:0,closest:Infinity,queued:false,detour:false,yielding:false,
    guest:false,nearTime:0,peer:-1,turn:0,aside:undefined as Spot|undefined
  }))
  type Trip=typeof trips[number]
  function surface(u:Trip){
    if(!u.stage)return
    const site=sites[u.id],stairs=onHallStair(u.stage)?site.hallStairs:site.stairs
    if(!stairs)return
    const i=u.stage>0?u.frame:u.path.length-u.frame
    // Both routes have a straight approach and run-out. Keep sampling
    // until the trailing boot has cleared the last riser in either direction.
    return stairs[i]??stairs[i-1]??stairs[i+1]
  }
  const queue:Trip[]=[],still:Trip[]=[]
  // Share each post between the trades that use it, even when one of
  // the workers lives much closer to the stairs than the others.
  const lastShift=[-1,-1]
  const moving:(Disc&{walker?:Walker})[]=bounds.outside.filter(d=>!d.fixed)
  const traffic:Walker[]=[...states]
  for(const d of moving)if(d.walker)traffic.push(d.walker)
  const visitor={x:NaN,z:NaN,dx:0,dz:0,speed:0}
  let searching:{trip:Trip,goal:number,start:Spot,run:ReturnType<typeof lanes.plan>}|undefined
  let speaker=-1,nightfall=false,clock=0
  function speak(i?:number){
    if(speaker>=0){
      states[speaker].talking=false
      states[speaker].partner=undefined
    }
    speaker=i!==undefined&&Number.isInteger(i)&&states[i]?i:-1
    if(speaker>=0){
      const a=states[speaker]
      a.talking=true;a.pace=0;a.role='chat';a.partner='visitor'
    }
  }
  function aim(u:Trip,goal:number,detour=false){
    u.goal=goal;u.arrived=false;u.stuck=0;u.closest=Infinity;u.frame=0;u.path=[]
    u.detour=detour;u.turn=0
    if(!u.queued){queue.push(u);u.queued=true}
  }
  function prepare(eye:Vector3){
    if(!searching&&queue.length){
      const trip=queue.shift()!,goal=trip.goal
      const {x,y,z}=trip.actor
      const target=sites[trip.id].stops[goal],obstacles:Disc[]=[]
      if(trip.detour){
        function blocker(p:Point,r:number){
          if((p.x-x)**2+(p.z-z)**2<25&&dist(p,target)>r)obstacles.push({x:p.x,z:p.z,r})
        }
        if(abs(eye.y-y-1.45)<1.6)blocker(eye,.95)
        for(const d of moving)if(!d.walker||d.walker.visible!==false&&abs(d.walker.y-y)<1.6)blocker(d,d.r+.48)
        for(const a of states)if(a!==trip.actor&&abs(a.y-y)<1.6)blocker(a,.81)
      }
      const start={x,y,z}
      searching={trip,goal,start,run:lanes.plan(start,target,obstacles)}
    }
    if(!searching)return
    const {run,trip,goal,start}=searching
    // A passer-by may have moved us off the surveyed start meanwhile.
    if(goal!==trip.goal||dist(start,trip.actor)>.08){queue.push(trip);searching=undefined;return}
    const next=run.next()
    if(!next.done)return
    searching=undefined;trip.queued=false
    trip.path=next.value
    if(!trip.path.length)trip.wait=trip.detour?.58:4
  }
  function finish(u:Trip){
    u.path=[];u.frame=0;u.arrived=true;u.actor.pace=0
    u.wait=(u.goal===0?18:u.goal===1?8:15)+9*(.5+.5*cos(u.id*5+clock))
  }
  function threshold(u:Trip,sign:number){
    // Stairs are one-way at a time, with room to follow the walker ahead.
    // At dawn two bedrooms approach the passage from opposite directions.
    // Wait in the room until the first walker has turned into the hall.
    if(trips.some(v=>v.stage===-sign&&folkHomes[v.home].site===folkHomes[u.home].site||
      sign<0&&v.stage===-1&&v.home===u.home&&v.frame<5))return
    const route=sites[u.id].inside
    u.stage=sign;u.arrived=false;u.frame=0
    u.path=sign>0?route:[...route].reverse()
  }
  function climbHall(u:Trip,up:boolean){
    const route=sites[u.id].hall!.route
    u.stage=up?2:-2;u.arrived=false;u.frame=0
    u.path=up?route:[...route].reverse()
  }
  function agenda(u:Trip,dt:number){
    u.delay-=dt
    if(u.stage)return
    if(u.goal===hall){
      // The last worker waits a little longer for a handover. Nightfall
      // takes priority and the stair still only admits one person at a time.
      u.wait-=dt
      if(!nightfall&&(u.wait>0||u.wait> -65&&!trips.some(v=>v!==u&&v.goal===hall&&v.arrived)))return
      if(!trips.some(v=>v.goal===stair||onHallStair(v.stage)))climbHall(u,false)
      return
    }
    if(u.goal===stair&&nightfall){aim(u,passage);return}
    if(!u.arrived&&!u.queued&&!u.path.length&&(u.wait-=dt)<=0)aim(u,u.goal)
    if(nightfall&&u.delay<=0){
      if(u.goal<passage)aim(u,passage)
      else if(u.goal===passage&&u.arrived&&dist(u.actor,sites[u.id].inside[0])<.04)threshold(u,1)
      return
    }
    if(u.goal===bed){
      if(!nightfall&&u.delay<=0)threshold(u,-1)
      return
    }
    if(!u.arrived||nightfall)return
    u.wait-=dt
    if(u.goal===stair){climbHall(u,true);return}
    if(u.wait>0)return
    const visit=sites[u.id].hall
    if(u.goal<2&&visit&&lastShift[+visit.desk]!==u.id&&
      !trips.some(v=>v.goal>=stair&&sites[v.id].hall?.desk===visit.desk)){
      // Reserve the stair before walking to the first tread. Other
      // residents continue their duties until the landing is free.
      if(trips.some(v=>v.goal===stair||onHallStair(v.stage))){u.wait=2;return}
      aim(u,stair)
    }else aim(u,u.goal===0?1:u.goal===1?2:0)
  }
  function avoid(u:Trip,p:Spot,eye:Vector3){
    const a=u.actor
    function obstructed(x:number,z:number,r:number){
      const future=(p.x-x)**2+(p.z-z)**2
      return future<r*r&&future<(a.x-x)**2+(a.z-z)**2
    }
    if(abs(eye.y-1.42-p.y)<1.7&&obstructed(eye.x,eye.z,.86))return true
    if(!u.stage||p.y-ground(p.x,p.z)<1.5){
      for(const d of moving){
        if(d.walker&&(d.walker.visible===false||abs(d.walker.y-p.y)>1.6))continue
        if(obstructed(d.x,d.z,d.r+.416))return true
      }
    }
    // A walker squeezed between two opposing queues can turn a shoulder
    // slightly to get to the sill. Keep at least 70 cm between centres.
    const width=u.detour&&u.goal===passage&&dist(p,sites[u.id].inside[0])<1.4?.704:.724
    for(const v of trips){
      const s=v.actor
      if(s===a||abs(s.y-p.y)>=1.61)continue
      if(obstructed(s.x,s.z,width)||v.aside&&obstructed(v.aside.x,v.aside.z,width))return true
    }
    return false
  }
  // The indoor itinerary is a fixed sequence of doorways and landings.
  // Step perpendicular to that segment, then retrace the short step
  // before resuming. Never replan onto a street underneath the house.
  function giveWay(u:Trip,dt:number,eye:Vector3){
    const a=u.actor,origin=u.aside??a
    if(!u.frame||!u.aside&&(!visitor.speed||abs(eye.y-a.y-1.48)>1.34))return false
    const x=origin.x-eye.x,z=origin.z-eye.z,range=x*x+z*z
    const approaching=visitor.speed&&range<=min(2.8,.63*visitor.speed+.54)**2&&
      x*visitor.dx+z*visitor.dz>0&&abs(x*visitor.dz-z*visitor.dx)<=.59
    if(!u.aside&&(!approaching||!withinEarshot(bounds,eye,a,1.32)))return false
    const p=u.path[u.frame-1],q=u.path[u.frame],length=dist(p,q)
    if(!length)return false
    const dx=(q.z-p.z)/length,dz=(p.x-q.x)/length
    const offset=(a.x-origin.x)*dx+(a.z-origin.z)*dz
    const returning=!!u.aside&&(!approaching&&range>1.26**2||abs(eye.y-a.y-1.48)>1.34)
    const stride=min(u.speed*dt,(a.pace+dt*6)*dt)
    const side=(offset||x*dx+z*dz)<0?-1:1
    const step={x:a.x,y:a.y,z:a.z}
    for(let i=0;i<(u.aside?1:2);i++){
      const shift=returning?Math.sign(offset)*max(0,abs(offset)-stride):
        (i?-side:side)*min(.52,abs(offset)+stride)
      step.x=origin.x+shift*dx;step.z=origin.z+shift*dz
      const height=folkFloor(step.x,step.z,step.y)
      if(height===undefined||abs(height-a.y)>.05||avoid(u,step,eye))continue
      if(!u.aside)u.aside={x:a.x,y:a.y,z:a.z}
      const travel=dist(a,step)
      a.x=step.x;a.z=step.z;a.stride+=travel;a.pace=travel/dt
      a.role=travel>.0001?'walk':'watch'
      if(!shift)u.aside=undefined
      a.yaw+=clamp(angle(atan2(eye.x-a.x,eye.z-a.z)-a.yaw),-dt*3.2,dt*3.2)
      return true
    }
    if(!u.aside)return false
    a.pace=0;a.role='watch'
    return true
  }
  // Yield sideways to a visitor who is actually approaching. Pausing to
  // look at someone's face must never push them away from their post.
  function makeRoom(u:Trip,dt:number,eye:Vector3){
    const a=u.actor
    if(!visitor.speed||u.stage||u.goal===bed||u.goal===hall||abs(eye.y-a.y-1.48)>1.3)return false
    const x=a.x-eye.x,z=a.z-eye.z,{dx,dz,speed}=visitor
    const ahead=x*dx+z*dz,side=x*dz-z*dx
    if(ahead<.05||ahead>min(3,.64*speed+.48)||abs(side)>.81)return false
    const stride=min(u.speed,a.pace+dt*6)*dt
    for(const sign of side<0?[-1,1]:[1,-1]){
      const heading=atan2(sign*dz+x*.15,-sign*dx+z*.15)
      const p={x:a.x+stride*sin(heading),z:a.z+stride*cos(heading),y:a.y}
      if(!lanes.open(p.x,p.z,.30)||avoid(u,p,eye))continue
      p.y=ground(p.x,p.z)
      if(p.y<.17||abs(p.y-a.y)>.14)continue
      a.x=p.x;a.z=p.z;a.y=p.y;a.pace=stride/dt;a.stride+=stride
      a.yaw+=clamp(angle(heading-a.yaw),-dt*4.5,dt*4.5)
      a.role='walk';u.yielding=true
      return true
    }
    return false
  }
  const offset=[0,.52,-.52,.98,-.98,1.4,-1.4,1.78,-1.78]
  function step(u:Trip,dt:number,eye:Vector3){
    const a=u.actor
    if(abs(u.stage)===1&&giveWay(u,dt,eye))return
    // A street waypoint guides a turn. Requiring exact contact with an
    // occupied grid point makes a queue waggle back and forth in place.
    if(!u.stage&&u.path[u.frame+1]&&dist(a,u.path[u.frame])<.31&&lanes.clear(a,u.path[u.frame+1],.302)){
      u.frame++;u.stuck=0;u.closest=Infinity
    }
    const p=u.path[u.frame],q=u.path[u.frame+1],d=dist(a,p)
    if(abs(u.stage)===1&&d>2*flight.half-.16&&abs(p.y-a.y)>2.8){
      const [x,z]=folkAxes[folkHomes[u.home].site].local(eye.x,eye.z)
      const level=min(p.y,a.y)+abs(p.y-a.y)*clamp(.5+x/(2*flight.half))
      if(abs(x)<flight.half+.35&&z>flight.back-.1&&z<flight.front+.2&&abs(level+1.48-eye.y)<1.28){
        a.role='watch';a.pace=0;return
      }
    }
    if(!u.stage&&u.goal===passage){
      const door=sites[u.id].inside[0],range=dist(door,a)
      if(range<1.39&&trips.some(t=>t!==u&&t.goal>=passage&&
          dist(door,sites[t.id].inside[0])<.01&&abs(a.y-t.actor.y)<1.6&&
          (t.stage?dist(door,t.actor)<1.19:dist(door,t.actor)<range))){
        a.role='watch';a.pace=0
        a.yaw+=clamp(angle(atan2(door.x-a.x,door.z-a.z)-a.yaw),-dt*2.5,dt*2.5)
        return
      }
    }
    const angleTo=atan2(p.x-a.x,p.z-a.z)
    const bend=q?abs(angle(atan2(q.x-p.x,q.z-p.z)-angleTo)):Math.PI
    const brake=1-.81*smooth(.72,.026,d)*smooth(.08,1.35,bend)
    const desired=u.speed*brake*(u.stage?.73:1)*(1-.78*smooth(.54,2.5,abs(angle(angleTo-a.yaw))))
    const stride=min(d,dt*min(a.pace+dt*3.1,desired))
    // Arc around approaching neighbours before the safety discs meet.
    // The final approach to a shared door and the flights stay single file.
    const forecast=!u.stage&&u.stuck<.68&&(u.goal!==passage||dist(a,sites[u.id].inside[0])>1.5)
    const steer=forecast?passHeading(a,angleTo,desired,traffic):0
    u.turn+=(steer-u.turn)*(1-Math.exp(-9*dt))
    const bendAround=forecast?u.turn*smooth(.08,.65,d):0
    const point={x:0,y:0,z:0}
    let moved=false,heading=angleTo
    for(let i=abs(bendAround)>.003?-1:0;i<offset.length;i++){
      if(u.stage&&i>0)break
      const shift=i<0?bendAround:offset[i]
      heading=angleTo+shift
      point.x=a.x+sin(heading)*stride
      point.z=a.z+cos(heading)*stride
      if(!u.stage&&!lanes.open(point.x,point.z,.298))continue
      point.y=u.stage?a.y+(p.y-a.y)*stride/(d||1):ground(point.x,point.z)
      if(!u.stage&&(point.y<.16||abs(point.y-a.y)>.143))continue
      if(avoid(u,point,eye))continue
      moved=true;break
    }
    if(moved){
      a.x=point.x;a.z=point.z;a.y=point.y
      a.stride+=stride;a.pace=stride/dt
      a.yaw+=clamp(angle(heading-a.yaw),-dt*4.2,dt*4.2)
    }else a.pace=0
    a.role=moved?'walk':'watch'
    const remaining=dist(a,p)
    if(remaining<.019){
      if(u.stage)a.y=p.y
      u.stuck=0;u.closest=Infinity
      if(++u.frame>=u.path.length){
        finish(u)
        if(u.stage){
          if(u.stage===2){
            lastShift[+sites[u.id].hall!.desk]=u.id
            u.goal=hall
            u.wait=69+10*cos(clock+u.id)
          }else if(u.stage===-2)aim(u,nightfall?passage:2)
          else if(u.stage>0)u.goal=bed
          else aim(u,0)
          u.stage=0
        }
      }
    }else if(remaining<u.closest-.085){u.closest=remaining;u.stuck=0}
    else if(!u.stage&&(u.stuck+=dt)>1.12)aim(u,u.goal,true)
  }
  function attend(u:Trip,dt:number,eye:Vector3){
    const a=u.actor
    a.pace=0
    u.peer=-1
    const near=dist(a,eye)<2.3&&abs(eye.y-a.y-1.5)<.93&&withinEarshot(bounds,eye,a,1.32)
    u.nearTime=near?u.nearTime+dt:0
    // A passer-by draws a brief acknowledgement. Leave time to go back
    // to work even if the visitor stays at the counter watching.
    const period=12+u.id%6
    u.guest=u.id===speaker||speaker<0&&near&&(u.nearTime<2.35+.28*(u.id%4)||u.nearTime%period<1.35)
    still.push(u)
  }
  function partners(){
    // Work from the same set of stationary people on both sides. Only
    // reciprocal choices can have a conversation. No talking at a passer-by.
    for(const u of still){
      if(u.guest||!u.arrived||u.goal>2||u.yielding)continue
      const a=u.actor
      let near=u.goal===2?3.3:1.72
      for(const v of still){
        if(u===v||v.guest||!v.arrived||v.goal>2||v.yielding)continue
        if((u.goal===2||v.goal===2)&&v.home!==u.home)continue
        const b=v.actor
        if(abs(a.y-b.y)>.64)continue
        const d=dist(a,b)
        if(d>=near||!lanes.clear(a,b,.05))continue
        u.peer=v.id;near=d
      }
    }
  }
  function watch(u:Trip,dt:number,eye:Vector3){
    const a=u.actor,held=speaker===u.id
    let role=u.goal===bed?'rest':u.goal===0?chores[u.zone]:u.goal===2?'gather':'inspect'
    let yaw=sites[u.id].stops[u.goal].yaw
    let peer:Trip|undefined
    let line=false
    if(u.goal===hall&&u.arrived){
      role=sites[u.id].hall!.desk?'work':'inspect'
      const beat=clock%18
      if(!u.guest&&beat>11&&beat<17){
        peer=still.find(v=>v!==u&&v.goal===hall&&v.arrived&&!v.guest)
        line=role==='work'?beat>11.6&&beat<13.9:beat>14.3&&beat<16.8
      }
    }else if(u.goal!==bed){
      yaw+=.13*sin(.67*clock+u.id)
      if(u.peer>=0&&trips[u.peer].peer===u.id){
        const turn=conversationBeat(clock,u.id,u.peer)
        if(turn!==undefined){peer=trips[u.peer];line=turn}
      }
    }
    const focus=u.guest?eye:peer?.actor
    if(focus)yaw=atan2(focus.x-a.x,focus.z-a.z)
    const delta=angle(yaw-a.yaw)
    a.yaw+=clamp(delta*(1-Math.exp(-7*dt)),-dt*2.48,dt*2.48)
    a.partner=u.guest?'visitor':peer?.id
    a.talking=held||!!peer&&line&&abs(delta)<.72
    a.role=focus?'chat':role
  }
  function tick(_time:number,dt:number,eye:Vector3,night:number,freeze:boolean){
    const dark=nightfall?night>.49:night>.69
    if(nightfall!==dark&&!freeze){
      nightfall=dark
      for(const u of trips){
        u.delay=u.home*.63+u.room*3.75
        // The moon bell can change the light halfway up a flight. Turn
        // together on that exact segment rather than meeting head on.
        if(onHallStair(u.stage))continue // finish the flight before returning home
        if(u.stage){
          u.path=[...u.path].reverse()
          u.frame=min(u.path.length-1,u.path.length-u.frame)
          u.stage=-u.stage;u.goal=u.stage>0?passage:bed
        }else if(!dark&&u.goal===passage)aim(u,0)
      }
    }
    dt=freeze?0:clamp(dt,0,.16)
    const dx=eye.x-visitor.x,dz=eye.z-visitor.z,d=hypot(dx,dz)
    visitor.x=eye.x;visitor.z=eye.z
    visitor.speed=dt&&d>dt*.51&&d<dt*9?d/dt:0
    if(visitor.speed){visitor.dx=dx/d;visitor.dz=dz/d}
    clock+=dt
    still.length=0
    for(let n=0;n<dt*48;n++)prepare(eye)
    for(const u of trips){
      const a=u.actor
      if(dt){
        a.talking=false;a.partner=undefined
        if(speaker!==u.id){
          if(makeRoom(u,dt,eye)){u.nearTime=0;continue}
          if(u.yielding){u.yielding=false;aim(u,u.goal,true)}
          agenda(u,dt)
        }
        if(u.path.length&&speaker!==u.id){u.nearTime=0;step(u,dt,eye)}
        else attend(u,dt,eye)
        a.stair=surface(u)
      }
      if(u.goal===bed||u.goal===passage)folkApproach(u.home,a.x,a.y,a.z)
    }
    partners()
    for(const u of still)watch(u,dt,eye)
  }
  // The saved walk is a destination and a physical position. Never accept
  // a list of turns from storage after the streets have changed.
  function record(){
    return {clock,nightfall,lastShift:[...lastShift],folk:trips.map(({actor,goal,wait,stage,frame,delay,arrived,nearTime,aside})=>{
      const {x,y,z,yaw,stride,pace}=actor
      return {x,y,z,yaw,stride,pace,goal,wait,stage,frame,delay,arrived,nearTime,aside:aside&&{...aside}}
    })}
  }
  const initial=record()
  function restore(data?:unknown){
    speak()
    queue.length=0;searching=undefined
    visitor.x=visitor.z=NaN
    const raw=data as Partial<ReturnType<typeof record>>|undefined
    clock=Number.isFinite(raw?.clock)?clamp(raw!.clock!,0,1e9):0
    nightfall=raw?.nightfall===true
    for(let i=0;i<lastShift.length;i++){
      const id=raw?.lastShift?.[i]??-1
      lastShift[i]=Number.isInteger(id)&&sites[id]?.hall?.desk===!!i?id:-1
    }
    for(const u of trips){
      const id=u.id,site=sites[id],a=u.actor,base=initial.folk[id]
      Object.assign(a,site.stops[0],{stride:0,pace:0,role:chores[u.zone],talking:false,partner:undefined,stair:undefined})
      Object.assign(u,{goal:0,guest:false,nearTime:0,peer:-1,turn:0,aside:undefined,wait:base.wait,stage:0,frame:0,path:[],arrived:true,delay:0,stuck:0,closest:Infinity,queued:false,detour:false,yielding:false})
      const d=Array.isArray(raw?.folk)?raw.folk[id]:undefined
      if(!d||![d.x,d.y,d.z,d.yaw,d.stride,d.pace,d.wait,d.delay].every(Number.isFinite)||
        ![0,1,2,passage,bed,stair,hall].includes(d.goal)||![-2,-1,0,1,2].includes(d.stage))continue
      if((d.goal>=stair||onHallStair(d.stage))&&!site.hall)continue
      const {x,y,z,goal,stage,frame}=d
      if(stage){
        const route=onHallStair(stage)?site.hall!.route:site.inside
        const path=stage>0?route:[...route].reverse()
        const expected=onHallStair(stage)?stage>0?stair:hall:stage>0?passage:bed
        if(goal!==expected||!Number.isInteger(frame)||!path[frame])continue
        const p=path[max(frame-1,0)],q=path[frame]
        const at=d.aside?d.aside:d
        if(d.aside){
          const floor=folkFloor(x,z,y)
          if(abs(stage)!==1||!frame||![at.x,at.y,at.z].every(Number.isFinite)||at.y!==y||
            dist(d,at)>.521||floor===undefined||abs(floor-y)>.05||
            abs((x-at.x)*(q.x-p.x)+(z-at.z)*(q.z-p.z))>.001)continue
        }
        const r=clamp(dist(at,p)/(dist(p,q)||1))
        if(hypot(p.x+(q.x-p.x)*r-at.x,p.y+(q.y-p.y)*r-at.y,p.z+(q.z-p.z)*r-at.z)>.042)continue
        if(d.aside)u.aside={x:at.x,y:at.y,z:at.z}
        u.path=path;u.frame=frame;u.stage=stage;u.arrived=false
      }else if(goal===bed||goal===hall){
        const p=site.stops[goal]
        if(abs(p.y-y)>.04||dist(p,d)>.04)continue
      }else{
        if(!lanes.open(x,z,.29)||y<.16||abs(ground(x,z)-y)>.08)continue
        if(!d.arrived||dist(d,site.stops[goal])>.029)aim(u,goal)
      }
      u.nearTime=Number.isFinite(d.nearTime)?clamp(d.nearTime,0,1e9):0
      u.goal=goal;u.wait=clamp(d.wait,goal===hall?-65:0,90);u.delay=clamp(d.delay,0,30)
      a.x=x;a.y=y;a.z=z;a.yaw=angle(d.yaw);a.stride=clamp(d.stride,0,1e9);a.pace=clamp(d.pace,0,u.speed)
      a.stair=surface(u)
      if(!u.arrived)a.role='walk'
      else if(goal===bed)a.role='rest'
      else if(goal===2)a.role='gather'
      else if(goal)a.role='inspect'
    }
  }
  const inHall=(i:number)=>trips[i]?.goal===hall&&trips[i].arrived
  const onHallRoute=(i:number)=>inHall(i)||onHallStair(trips[i].stage)
  // Facing an approaching guest changes the visible pose to chat before
  // the first line. Recover the real task only after reaching its anchor.
  function activity(i:number){
    const u=trips[i]
    if(!u)return
    if(inHall(i))return sites[i].hall!.desk?'work':'inspect'
    if(u.arrived&&u.goal===bed)return 'rest'
    if(u.arrived&&u.actor.role==='chat'){
      if(u.goal===0)return chores[u.zone]
      if(u.goal===1)return 'inspect'
    }
    return u.actor.role
  }
  // A save or a jump can put the player inside a moving disc. Wait for
  // separation before making it solid, so there is always a way back out.
  function publishDisc(i:number,disc:Disc&{hall:boolean},eye:Vector3){
    const {x,y,z,visible}=states[i]
    const here=onHallRoute(i)
    const solid=visible&&abs(y+1.485-eye.y)<passingHeight&&
      (eye.x-x)**2+(eye.z-z)**2>=(disc.r+(here?.21:.222))**2
    disc.hall=solid&&here
    disc.x=solid?x:1e4
    disc.z=solid?z:1e4
  }
  return {states,tick,speak,record,restore,inHall,onHallRoute,publishDisc,activity}
}
