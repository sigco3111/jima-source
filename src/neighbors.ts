import {apart,Lanes,westExtension,type Circle,type Place} from './lanes.ts'
import {giveWay,passingStep,type Pedestrian} from './principal-pass.ts'
import {EXPANSE,ground,millRoad,upperLane,type XZ} from './map.ts'
import {clamp,smooth} from './math.ts'
import {stretchDuration} from './stretch-take.ts'
import {courierBends,courierRadius} from './courier-survey.ts'
import {keeperStand,plots,nurseryMid,wateringStop} from './plaza.ts'
import {homePlans} from './home-plan.ts'
import {beaconSill,yardDistance} from './home-sites.ts'
import type {Resident} from './resident.ts'
import type {Boundaries} from './walk.ts'

type Activity='watch'|'lenses'|'water'|'tide'|'stretch'
type Stop=Place&{yaw:number,activity?:Activity,work?:()=>void}
type Door=Stop&{doorX?:number,doorZ?:number,angle?:number}
type Task='work'|'market'|'home'|'visit'
type Shift={
  stops:Stop[],shop:number,speed:number,workTime:number,restAfter:number,
  stock?:number,supplyTime?:number,nightWatch?:boolean,arrival?:number
  delivery?:{first:number,every:number,places:Stop[]}
}
const stop=(x:number,z:number,yaw:number,activity?:Activity):Stop=>({x,z,yaw,activity})
const upstairs=(x:number,z:number,yaw:number,activity?:Activity)=>stop(x+EXPANSE,z,yaw,activity)
// Rin watches the courier enter the market straight before heading to the nursery.
const marketTurn=courierBends[1]
const nurseryWatch=upstairs(38.5,3.43,Math.atan2(marketTurn.x-38.5,marketTurn.z-courierRadius-3.43))
// The lookout stays on the square. The inspection point follows the box
// of lenses on the beacon's front step when the house moves uphill.
const lenses=upstairs(beaconSill.x+2.15,beaconSill.z+1.41,Math.atan2(.564,-.833),'lenses')

// Indexed by owner like doors. Posts use world coordinates, including
// Haven's translation. The market and its props share the shop index.
const shifts:Shift[]=[
  {stops:[],shop:0,speed:0,workTime:0,restAfter:0}, // Nao stays with Momo
  {shop:2,speed:1.02,workTime:6,restAfter:102,stock:.81,nightWatch:true,
    // Carry lamp fruit to the long table, just beyond the oven.
    delivery:{first:3,every:3,places:[upstairs(46.17,-37.9,2.15),upstairs(46.17,-36.3,2.51)]},
    // Check the water before inspecting the stacked lenses by the mill.
    stops:[upstairs(keeperStand.x,keeperStand.z,-1.12),upstairs(30.67,-4.37,-1.13,'watch'),lenses]},
  {shop:0,speed:1.17,workTime:7,restAfter:114,stock:.61,
    // Check the two rows of cradle fibre from the central path.
    delivery:{first:1,every:3,places:[upstairs(31.56,-40.6,-1.57),upstairs(33.74,-40.6,1.57)]},
    // Approach the catch leaf from the north, clear of the reedlings' track.
    stops:[nurseryWatch,stop(EXPANSE+wateringStop.x,wateringStop.z,-.16,'water'),stop(92.91,.07,-.26)]},
  {shop:1,speed:1.08,workTime:8,restAfter:126,supplyTime:64,arrival:55,
    // Take spun thread to the torn sail, leaving the centre of the loom free.
    delivery:{first:1,every:2,places:[upstairs(50.27,-27.73,.46),upstairs(51.86,-27.73,-.46)]},
    // Inspect the tide line, then take a break on the dry bank.
    stops:[stop(96.32,15.49,-.18),stop(96.4,18.2,-.16,'tide'),stop(97.23,17.65,.38,'stretch')]}
]
// The centre of the door is shared by the two coordinate systems.
// Once through, an owner can pass a guest on either side of the aisle.
const threshold={x:0,z:4.4}
const rooms=[1,-1].map(k=>{
  const x=k*.84
  const face=(p:Place,z:number)=>stop(x,z,Math.atan2(p.x-x,p.z-z))
  return {
    sill:stop(k*.79,3.34,0),visitor:face(threshold,2),
    // Leave the middle lane for the guest. The benches face opposite
    // walls in the watch house and greenhouse. In the loft the work at
    // the entrance is putting the cloth away, with the loom at the rear.
    bench:homePlans.map(({desk,chest,cabinet})=>{
      const work=desk.z>0?desk:chest
      return face(work.x*k>0?work:cabinet,2)
    }),
    rest:homePlans.map(({chest,desk,plant})=>face(chest.z<0?chest:desk.z<0?desk:plant,-2))
  }
})
function onPassage(p:Place,a:Place,b:Place){
  const dx=b.x-a.x,dz=b.z-a.z
  const t=clamp(((p.x-a.x)*dx+(p.z-a.z)*dz)/(dx*dx+dz*dz||1))
  return Math.hypot(p.x-a.x-t*dx,p.z-a.z-t*dz)<.014
}
// Older records locate an owner in world space until the instant they
// cross the sill. Carry only that 1.4 m approach to the moved house.
const priorSills=[[24,6.4],[30,-4.6],[47.65,7.35],[20.8,-4.6]] as const
function priorPassage(p:Place,id:number,door:Door,seam:Place){
  const [x,z]=priorSills[id],old={x:x+EXPANSE,z}
  if(!onPassage(p,old,{x:old.x,z:z+(z<0?1.4:-1.4)}))return
  const t=clamp(Math.abs(p.z-z)/1.4)
  return {x:seam.x+t*(door.x-seam.x),z:seam.z+t*(door.z-seam.z)}
}

function day(id:number){
  return {
    room:-1,task:'work' as Task,post:0,age:0,arrived:true,wait:5.7+1.5*(id%4),
    stock:shifts[id].stock??1,fatigue:0,resting:false,side:0,slot:0,
    orders:0,trip:false,visibility:shifts[id].arrival?0:1,
    walking:false,crossing:false,work:0,crouch:0,run:0,stretch:-1,
    path:[] as Place[],retry:0,steer:0,aside:undefined as Place|undefined
  }
}
type Day=ReturnType<typeof day>

// Test the complete leg, including the last steps from the navigation
// grid to an exact service position. Allow someone crowded to step away.
function clear(a:Place,b:Place,others:Circle[],radius:number){
  const dx=b.x-a.x,dz=b.z-a.z,length=dx*dx+dz*dz
  const minX=Math.min(a.x,b.x)-radius,maxX=Math.max(a.x,b.x)+radius
  const minZ=Math.min(a.z,b.z)-radius,maxZ=Math.max(a.z,b.z)+radius
  for(const d of others){
    if(d.x+d.r<minX||d.x-d.r>maxX||d.z+d.r<minZ||d.z-d.r>maxZ)continue
    const t=((d.x-a.x)*dx+(d.z-a.z)*dz)/(length||1)
    if(t<=0&&length)continue
    if((a.x+dx*clamp(t)-d.x)**2+(a.z+dz*clamp(t)-d.z)**2<(radius+d.r)**2)return false
  }
  return true
}

// The lower chart stops at the beacon and has a height limit below the
// plateau. Join it at the mill road, with an alternate lane for passing.
const [millX,millZ]=millRoad[3]
const gates=[-.27,.78].map(dx=>({x:millX+EXPANSE+dx,z:millZ}))
const junction=upperLane.indexOf(millRoad[millRoad.length-1])
const roads:XZ[][]=[
  [...millRoad.slice(3),...upperLane.slice(junction+1),[32.65,-34.5],[37.35,-34.74],
    [41.67,-34.35],[46.35,-34.42],[48.5,-34.5]],
  [[32.65,-34.5],[32.65,-40.6]],
  [[46.35,-34.42],[46.17,-37.9]],
  [[48.5,-34.5],[48.5,-30.89],[51.06,-27.73]]
]

type Crossing=Place&{links:Crossing[],cost:number,edge:number,previous?:Crossing}
function highRoad(areas:Circle[]){
  const fixed=areas.filter(d=>d.z-d.r<millZ+2&&d.x+d.r>69)
  const points:Crossing[]=[]
  // Follow the laid-out bends. Only connect neighbouring samples where
  // the full width is dry and both halves of the grade are walkable.
  function joins(a:Place,b:Place){
    if(Math.abs(a.x-b.x)>2.3||Math.abs(a.z-b.z)>2.3)return false
    const length=apart(a,b)
    if(length>2.3||!clear(a,b,fixed,.42))return false
    const mid=ground((a.x+b.x)/2,(a.z+b.z)/2)
    return mid>.46&&Math.max(Math.abs(ground(a.x,a.z)-mid),Math.abs(ground(b.x,b.z)-mid))<=.2*length+.001
  }
  for(const road of roads)for(let i=1;i<road.length;i++){
    const [x,z]=road[i-1],dx=road[i][0]-x,dz=road[i][1]-z
    const length=Math.hypot(dx,dz),n=Math.ceil(length/1.25)
    const offsets=[0,.49,-.49,1.05,-1.05]
    // On the narrow section behind the beacon the widest two tracks
    // hit the wall. Sample closer to it so walkers can pass each other.
    if(z> -10.32)offsets.push(.765,-.765)
    for(let j=i===1?0:1;j<=n;j++)for(const side of offsets){
      const p:Crossing={x:EXPANSE+x+dx*j/n+side*dz/length,z:z+dz*j/n-side*dx/length,
        links:[],cost:Infinity,edge:side}
      if(!clear(p,p,fixed,.42)||points.some(q=>Math.abs(q.x-p.x)<.14&&apart(q,p)<.14))continue
      for(const q of points)if(joins(p,q)){p.links.push(q);q.links.push(p)}
      points.push(p)
    }
  }

  function route(a:Place,b:Place,others:Circle[],radius:number){
    const canWalk=(p:Place,q:Place)=>joins(p,q)&&clear(p,q,others,radius)
    if(canWalk(a,b))return [b]
    // Keep right in both directions. Otherwise two approaching walkers
    // can both dodge into the same space over and over at a bend.
    const right=b.z<millZ?.49:-.49
    const penalty=(p:Crossing)=>.41*Math.abs(p.edge-right)
    const open:Crossing[]=[]
    for(const p of points){
      p.cost=Infinity
      p.previous=undefined
      if(canWalk(a,p)){p.cost=apart(a,p)+penalty(p);open.push(p)}
    }
    while(open.length){
      open.sort((p,q)=>q.cost-p.cost)
      const p=open.pop()!
      if(canWalk(p,b)){
        const result=[b]
        for(let q:Crossing|undefined=p;q;q=q.previous)if(apart(a,q)>.012)result.push({x:q.x,z:q.z})
        return result.reverse()
      }
      for(const q of p.links){
        const cost=p.cost+apart(p,q)+penalty(q)
        if(cost>=q.cost||!clear(p,q,others,radius))continue
        if(!Number.isFinite(q.cost))open.push(q)
        q.previous=p;q.cost=cost
      }
    }
    return []
  }
  return {route,joins,contains:(a:Place)=>clear(a,a,fixed,.39)&&points.some(p=>joins(p,a))}
}

function aisle(a:Place,b:Place,others:Circle[],radius:number){
  // Keep the direct walk between the entrance and workbench. A trip to
  // the back room must fit through the arch and around any visitor there.
  if(a.z*b.z>0&&clear(a,b,others,radius))return [b]
  // Leave room for the tallest resident at the edge of the arch.
  const lane=Math.min(.78,1.153-radius)
  for(const x of [0,-lane,lane]){
    const path:Place[]=[]
    const sign=Math.sign(b.z-a.z)
    for(const z of [-.75*sign,.75*sign]){
      if((z-a.z)*sign>0&&(b.z-z)*sign>0)path.push({x,z})
    }
    path.push(b)
    if(path.every((p,i)=>clear(path[i-1]??a,p,others,radius)))return path
  }
  return []
}

function setTask(s:Day,task:Task,trip=false){
  s.task=task
  s.trip=trip
  s.slot=0
  if(task!=='home')s.resting=false
  s.arrived=s.walking=false
  s.wait=s.retry=s.work=s.crouch=s.run=0
  s.stretch=-1
  s.steer=0;s.aside=undefined
  s.path=[]
}

// A single chart is shared by all shifts. Construct it after Haven commits
// its colliders and before placing residents. Reserve both bends of the
// courier's loop and the reedlings' track for every phase of their patrols.
export function neighbors(bounds:Boundaries,doors:readonly Door[],market:readonly Stop[],water?:()=>void){
  const seams=doors.map(({x,z,yaw,angle=yaw,doorX,doorZ})=>({
    x:doorX??x-1.4*Math.sin(angle),z:doorZ??z-1.4*Math.cos(angle),angle
  }))
  const areas=[...bounds.rocks,...bounds.outside,
    ...courierBends.map(d=>({...d,x:d.x+EXPANSE})),
    ...plots.map(({x},i)=>({x:EXPANSE+x,z:nurseryMid,r:i?1.7:1.92}))].map(d=>({...d}))
  const west=EXPANSE+22-westExtension
  // Keep the original paving lattice, shifting four rows from the open
  // sea to the new lane in front of the beacon.
  const north=-8-4*.35
  const lanes=new Lanes(areas.map(d=>({...d,r:d.r+.064})),west,north)
  const road=highRoad(areas)
  // The path around the market can dip north of the mill entrance
  // while still on the lower chart. Rejoin the road only in its corridor.
  const onRoad=(p:Place)=>p.z<millZ-.012&&road.contains(p)
  const counters=market.map(({x,z,yaw})=>[-.55,.55,-.85,.85].map(t=>stop(x+t*Math.cos(yaw),z-t*Math.sin(yaw),yaw)))
  const spawn=(id:number):[number,number,number]=>{
    const {x,z,yaw}=shifts[id].stops[0]
    return [x,z,yaw]
  }
  let days=shifts.map((_,id)=>day(id))
  const actors:Resident[]=[]
  const state=(id:number)=>days[id]

  function outside(a:Place,b:Place,others:Circle[],radius:number){
    if(!clear(b,b,others,radius))return []
    const direct=(p:Place)=>clear(p,b,others,radius)&&lanes.swept(p,b,.351)
    const avoid=others.map(d=>({...d,r:d.r+.08}))
    function route(from:Place){
      if(apart(from,b)<2.5&&direct(from))return [b]
      const path=lanes.route(from,b,avoid)
      if(!path.length||!direct(path.at(-1)!))return []
      // Erase the short backwards step a rounded-off grid cell can add.
      while(path.length&&apart(path.at(-2)??from,b)<3&&direct(path.at(-2)??from))path.pop()
      path.push(b)
      return clear(from,path[0],others,radius)?path:[]
    }
    const path=route(a)
    if(path.length)return path
    // Face-to-face, a rounded grid cell can lie behind the other walker.
    // Step off the line of travel, both passing on their own right.
    for(const d of others){
      if(apart(a,d)>d.r+radius+.28)continue
      const heading=Math.atan2(d.x-a.x,d.z-a.z)
      for(const turn of [1.72,-1.72,2.3,-2.3,Math.PI]){
        const p={x:a.x+.76*Math.sin(heading+turn),z:a.z+.76*Math.cos(heading+turn)}
        if(!clear(a,p,others,radius)||!lanes.swept(a,p,.351)||ground(p.x,p.z)<.2)continue
        const tail=route(p)
        if(tail.length)return [p,...tail]
      }
    }
    return []
  }

  function travel(a:Place,b:Place,up:boolean,others:Circle[],radius:number){
    const uphill=onRoad(a)
    if(!uphill&&!up)return outside(a,b,others,radius)
    if(uphill&&up)return road.route(a,b,others,radius)
    // A knock or sunset can reverse a delivery partway up the hill.
    // Rejoin the lower chart at a free crossing in either direction.
    for(const gate of gates){
      if(!clear(gate,gate,others,radius))continue
      const foot=up?outside(a,gate,others,radius):outside(gate,b,others,radius)
      if(!foot.length)continue
      const climb=up?road.route(gate,b,others,radius):road.route(a,gate,others,radius)
      if(climb.length)return up?[...foot,...climb]:[...climb,...foot]
    }
    return []
  }

  function goal(id:number,s:Day){
    if(s.room>=0){
      const {sill,visitor,bench,rest}=rooms[s.side]
      if(s.task==='visit')return visitor
      if(s.task==='home')return s.resting?rest[id]:bench[id]
      return sill
    }
    if(s.trip)return shifts[id].delivery!.places[s.slot]
    if(s.task==='market')return counters[shifts[id].shop][s.slot]
    if(s.task==='work')return shifts[id].stops[s.post]
    return doors[id]
  }

  // The saved time at a post also determines the first pose after a
  // reload, including when the clock is paused. Never fire a cue here.
  function duty(id:number,s:Day,post:Stop){
    let yaw=post.yaw
    if(s.task==='work'){
      switch(post.activity){
        case 'watch':
          yaw+=.83*(smooth(5.7,3,s.wait)-smooth(2.6,.2,s.wait))
          break
        case 'lenses':
          if(s.wait>2.7)s.crouch=1
          else if(s.wait<1.7)s.work=.67
          break
        case 'water':
          if(s.wait>2.5)s.crouch=1
          yaw-=2.1*smooth(1.6,.12,s.wait)
          break
        case 'tide':
          if(s.wait>3.8)s.crouch=1
          yaw+=.62*smooth(2.8,.52,s.wait)
          break
        case 'stretch':
          if(s.wait<=7&&s.wait>=7-stretchDuration)s.stretch=7-s.wait
          break
        default:
          s.work=.74
          if(id===2&&s.trip&&s.wait>.95)s.crouch=1
      }
    }else if(s.task==='market'||s.task==='home'&&!s.resting)s.work=.56
    return yaw
  }

  function decide(id:number,s:Day,dark:boolean){
    // Reconsider once a job finishes. A market trip replenishes stocks,
    // rest recovers energy, and the keeper keeps watch from his desk at night.
    if(s.task==='market'){
      s.stock=1
      const job=shifts[id].delivery
      s.orders++
      if(job&&!dark&&s.orders>=job.first&&(s.orders-job.first)%job.every===0){
        setTask(s,'work',true)
        return
      }
    }
    if(s.task==='home'){
      if(!s.resting&&(dark?!shifts[id].nightWatch:s.fatigue>0)){
        s.resting=true
        setTask(s,'home')
        return
      }
      s.fatigue=0
      if(dark){s.wait=3;return}
    }
    s.resting=false
    const restScore=dark?1.5:s.fatigue
    const shopScore=1-s.stock
    const task=restScore>=Math.max(.63,shopScore)?'home':shopScore>.63?'market':'work'
    if(task==='work')s.post=(s.post+1)%shifts[id].stops.length
    setTask(s,task)
  }

  function knock(id:number,actor?:Resident){
    if(!id||!days[id])return false
    // A visitor can ring during the greeting, before the first walking
    // tick has registered this resident for the save record.
    if(actor?.id===id)actors[id]=actor
    setTask(days[id],'visit')
    return true
  }

  // Crossing is an ordinary walk on each side of the same point.
  // A knock can reverse it at any time. Keep checking both halves so
  // someone stepping onto the sill after the door opens still has room.
  function cross(a:Resident,s:Day,dt:number,blockers:Circle[],otherSide:Circle[],radius:number){
    const id=a.id,door=doors[id],seam=seams[id]
    const inside=s.room>=0,enter=s.task==='visit'||s.task==='home'
    const change=inside!==enter
    if(change){
      const far=enter?threshold:seam
      if(!clear(far,far,otherSide,radius))return
      if(enter){
        const {desk,chest}=homePlans[id]
        const prefer=(desk.z>0?desk:chest).x<0?1:0
        const side=[prefer,1-prefer].find(n=>{
          const {sill,visitor}=rooms[n]
          return clear(threshold,sill,otherSide,radius)&&clear(sill,visitor,otherSide,radius)
        })
        if(side===undefined)return
        s.side=side
      }else if(!clear(seam,door,otherSide,radius))return
    }
    const to=inside?(change?threshold:rooms[s.side].sill):(change?seam:door)
    if(apart(a,to)>1e-8){
      const stride=a.stride
      if(!clear(a,to,blockers,radius)||!a.move(to,dt,1.04,blockers))return
      if(inside)a.y=0
      s.walking=a.stride-stride>.01*dt
      if(apart(a,to)>1e-8)return
    }
    if(!change){s.crossing=false;return}
    // Do not call place(). It resets the step phase and pace. The local
    // transform changes here, while the physical position and yaw do not.
    s.room=enter?id:-1
    a.x=enter?threshold.x:seam.x
    a.z=enter?threshold.z:seam.z
    a.y=enter?0:ground(a.x,a.z)
    a.angle+=enter?-seam.angle:seam.angle
  }

  // Keep threshold crossings on their saved centre line. On open paving
  // a short lateral step can clear the path even during a greeting.
  function yieldLane(a:Resident,dt:number,visitor:Pedestrian,blockers:Circle[]){
    const s=days[a.id]
    if(dt<=0||s.room>=0||s.crossing||s.crouch||s.stretch>=0||a.z<millZ)return false
    const radius=a.disc.r+.046
    const open=(p:Place)=>p.z>=millZ&&p.z<=22.1&&p.x>=west&&p.x<=EXPANSE+51&&
      ground(p.x,p.z)>.46&&Math.abs(ground(p.x,p.z)-a.y)<.28&&
      lanes.swept(a,p,Math.max(.351,a.disc.r))&&clear(a,p,blockers,radius)
    s.aside??=giveWay(a,visitor,open)
    if(!s.aside)return false
    const stride=a.stride
    if(!open(s.aside)||!a.move(s.aside,dt,1.66,blockers)){s.aside=undefined;return false}
    actors[a.id]=a
    s.age+=dt
    s.visibility=Math.min(1,s.visibility+dt/.46)
    s.walking=a.stride-stride>.01*dt
    s.arrived=false;s.work=s.run=s.steer=0;s.path.length=0
    // Let the visitor clear our original post before asking the planner
    // to choose it again. Otherwise it can look like an occupied job.
    s.retry=.73
    if(apart(a,s.aside)<.02)s.aside=undefined
    return true
  }

  function step(a:Resident,dt:number,blockers:Circle[],night=0,otherSide:Circle[]=[],peers?:readonly Pedestrian[]){
    const id=a.id,s=days[id],shift=shifts[id]
    if(!id||dt<=0)return s
    actors[id]=a
    s.age+=dt
    // Only a fresh arrival fades in. Doors never change visibility.
    s.visibility=Math.min(1,s.visibility+dt/.46)
    s.walking=false
    s.work=s.crouch=s.run=0
    s.stretch=-1
    const radius=a.disc.r+.046
    // The final bell also changes the sky. Leave Kei at the shore long
    // enough to find and greet before the first walk up to the sail loft.
    const dark=night>.72&&s.age>(shift.arrival??0)
    if(s.room<0)s.fatigue=clamp(s.fatigue+dt/shift.restAfter)
    if(dark&&s.task!=='visit'&&(s.task!=='home'||shift.nightWatch&&s.resting)){
      s.resting=false
      setTask(s,'home')
    }
    if(s.crossing){
      cross(a,s,dt,blockers,otherSide,radius)
      return s
    }
    if(s.arrived){
      const post=goal(id,s),before=s.wait
      s.wait-=dt
      if(s.task==='work'){
        if(post.activity!=='stretch')s.stock=clamp(s.stock-dt/(shift.supplyTime??40))
        if(post.activity==='water'&&before>5&&s.wait<=5)water?.()
      }
      a.turn(duty(id,s,post),dt,2.3)
      if(s.wait<=0)decide(id,s,dark)
      return s
    }
    if(s.retry>0){s.retry-=dt;return s}
    let target=goal(id,s)
    if(apart(a,target)<.012){
      const entering=s.room<0&&target===doors[id]
      if(entering||target===rooms[s.side].sill){
        s.crossing=true
        s.path=[]
        return s
      }
      // Finish turning toward the job before work begins.
      a.turn(target.yaw,dt,3.8)
      if(Math.cos(a.angle-target.yaw)<.95)return s
      s.arrived=true
      if(s.task==='market')market[shift.shop].work?.()
      s.wait=s.task==='visit'?20:s.task==='market'?7:s.task==='home'?(s.resting?14:5):s.trip?16:shift.workTime
      duty(id,s,target)
      return s
    }
    if(!s.path.length){
      if(s.room>=0){
        s.path=aisle(a,target,blockers,radius)
        if(!s.path.length){
          s.side=1-s.side
          target=goal(id,s)
          s.path=aisle(a,target,blockers,radius)
        }
      }else{
        if(s.task==='market'||s.trip){
          const places=s.trip?shift.delivery!.places:counters[shift.shop]
          const slot=places.findIndex(p=>clear(p,p,blockers,radius))
          if(slot>=0)s.slot=slot
        }else if(s.task==='work'&&!clear(target,target,blockers,radius))s.post=(s.post+1)%shift.stops.length
        target=goal(id,s)
        s.path=travel(a,target,s.trip,blockers,radius)
        // A visitor can turn the road behind the beacon into a single
        // lane. Give the returning walker priority by backing down to
        // the next bend, then try the uphill route again.
        if(!s.path.length&&s.trip&&a.z<millZ&&actors.some(other=>
          days[other.id].room<0&&!days[other.id].trip&&apart(a,other)<1.18)){
          const back=road.route(a,gates[0],blockers,radius)
          const bend=back.findIndex(p=>apart(a,p)>2.5)
          s.path=bend<0?back:back.slice(0,bend+1)
        }
      }
      if(!s.path.length){s.retry=.37+(id%4)*.055;return s}
    }
    const next=s.path[0]
    const hurry=s.room<0&&s.task==='visit'&&apart(a,target)>2.2
    const speed=hurry?2.31:s.room>=0?.8:s.trip||a.z<millZ?shift.speed+.34:shift.speed
    const stride=a.stride
    const aim=s.room<0&&peers?.length?passingStep(a,next,speed,dt,peers,s,p=>{
      if(a.z<millZ||next.z<millZ)return road.joins(a,p)&&road.joins(p,next)
      return p.z>=millZ&&ground(p.x,p.z)>.46&&lanes.swept(a,p,.351)&&lanes.swept(p,next,.351)
    }):next
    if(!a.move(aim,dt,speed,blockers)){
      s.path=[];s.retry=a.z<millZ&&s.trip?.95:.21+(id%4)*.057
    }else{
      if(s.room>=0)a.y=0
      const pace=(a.stride-stride)/dt
      s.walking=pace>.01
      s.run=hurry?smooth(1.1,2.1,pace):0
      if(apart(a,next)<.01)s.path.shift()
    }
    return s
  }

  function reset(){
    days=shifts.map((_,id)=>day(id))
    actors.length=0
  }
  function record(){
    return days.map((s,id)=>{
      const a=actors[id]
      if(!a)return null
      const {room,task,post,age,arrived,wait,stock,fatigue,resting,side,slot,trip,orders,crossing,visibility,walking,run}=s
      const {x,z,angle,stride,pace}=a
      return {room,task,post,age,arrived,wait,stock,fatigue,resting,side,slot,trip,orders,crossing,visibility,
        x,z,angle,stride,pace,walking,run}
    })
  }
  function restore(data:unknown,cast:Resident[]){
    reset()
    for(const a of cast){
      const id=a.id
      if(!id||!days[id])continue
      a.place(...spawn(id))
      let d=Array.isArray(data)&&data[id]
      if(!d||![d.x,d.z,d.angle,d.wait,d.stock,d.fatigue,d.age].every(Number.isFinite)||
        ![-1,id].includes(d.room)||!['work','market','visit','home'].includes(d.task)||
        !Number.isInteger(d.post)||!shifts[id].stops[d.post])continue
      const side=d.side===1?1:0
      // A save mid-stride can be beyond the ordinary room or lane
      // limits. Only accept that exception on the owner's two door legs.
      const crossing=d.crossing===true
      if(crossing){
        if(d.room<0&&!onPassage(d,seams[id],doors[id])){
          const passage=priorPassage(d,id,doors[id],seams[id])
          if(!passage)continue
          d={...d,...passage}
        }
        if(d.room===id?!onPassage(d,threshold,rooms[side].sill):
          !onPassage(d,seams[id],doors[id])||!lanes.clear(d,.344))continue
      }else if(d.room===id){
        if(Math.abs(d.x)>.9||d.z< -2.01||d.z>3.35)continue
      }else if(!onRoad(d)){
        // Walls alone leave the centre of a newly sited house empty in
        // the street chart. Never strand an old walker in that pocket.
        if(yardDistance(d.x-EXPANSE,d.z)<0)d={...d,x:doors[id].x,z:doors[id].z}
        if(d.x<west||d.x>EXPANSE+51||d.z<north||d.z>22.1||ground(d.x,d.z)<.115||!lanes.clear(d,.344))continue
      }
      const s=days[id]
      s.room=d.room;s.task=d.task;s.post=d.post;s.age=Math.max(0,d.age)
      s.visibility=Number.isFinite(d.visibility)?clamp(d.visibility):1
      s.stock=clamp(d.stock);s.fatigue=clamp(d.fatigue);s.wait=clamp(d.wait,0,20)
      s.resting=!!d.resting;s.side=side;s.crossing=crossing
      s.orders=Number.isSafeInteger(d.orders)&&d.orders>0?d.orders:0
      s.trip=!!d.trip&&s.task==='work'&&s.room<0&&!!shifts[id].delivery
      const places=s.trip?shifts[id].delivery!.places:counters[shifts[id].shop]
      s.slot=Number.isInteger(d.slot)&&places[d.slot]?d.slot:0
      const indoors=s.task==='home'||s.task==='visit'
      s.arrived=!crossing&&!!d.arrived&&indoors===(s.room>=0)&&apart(d,goal(id,s))<.02
      if(s.arrived)duty(id,s,goal(id,s))
      actors[id]=a
      a.place(d.x,d.z,d.angle,s.room>=0?0:undefined)
      // place() starts a fresh stride. Keep the saved foot phase on
      // either side of a door, and accept older saves without it.
      if(Number.isFinite(d.stride))a.stride=clamp(d.stride,0,2.32*s.age)
      if(Number.isFinite(d.pace))a.pace=clamp(d.pace,0,2.32)
      s.walking=!s.arrived&&d.walking===true
      if(s.walking&&Number.isFinite(d.run))s.run=clamp(d.run)
    }
    // A revised stature can enlarge two walkers' collision discs since
    // their last save. Recover their passing space before the first tick
    // without nudging valid saves or moving anyone through a wall.
    for(const a of cast){
      const s=days[a.id]
      if(!actors[a.id]||s.room>=0||s.arrived||s.crossing||a.z<millZ)continue
      const others=cast.filter(b=>b!==a&&days[b.id].room<0)
      for(const b of others){
        const gap=apart(a,b),sum=a.disc.r+b.disc.r
        if(gap>=sum+.043||gap<sum-.08)continue
        const push=(sum+.047-gap)/gap
        const p={x:a.x+(a.x-b.x)*push,z:a.z+(a.z-b.z)*push}
        if(p.z<millZ||ground(p.x,p.z)<.46||!lanes.swept(a,p,a.disc.r))continue
        if(others.some(c=>apart(p,c)<a.disc.r+c.disc.r+.043))continue
        a.place(p.x,p.z,a.angle)
      }
    }
  }
  return {spawn,state,step,yieldLane,knock,reset,record,restore}
}
