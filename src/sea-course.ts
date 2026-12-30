import {outerSea} from './bluewater.ts'

export type Fix={x:number,z:number,fold?:boolean}
type Chart={clear:(x:number,z:number)=>boolean,stretch:(a:Fix,b:Fix)=>boolean}
export const distance=(a:Fix,b:Fix)=>Math.hypot(a.x-b.x,a.z-b.z)
export const courseLength=(points:Fix[])=>points.reduce((d,p,i)=>
  i&&!points[i-1].fold?d+distance(points[i-1],p):d,0)
const radius=(a:Fix)=>Math.hypot(a.x,a.z)
const move=(a:Fix,b:Fix,t:number)=>({x:a.x+t*(b.x-a.x),z:a.z+t*(b.z-a.z)})

// The wake is stored from port outwards. On the return journey the fold
// flag belongs to the outgoing lip; only that single edge skips the sweep.
export function openLeg(water:Chart,a:Fix,b:Fix){
  if(!a.fold)return water.stretch(a,b)
  return !b.fold&&Math.abs(radius(a)-outerSea)<=.12&&Math.abs(radius(b)-outerSea)<=.12&&
    distance(a,b)>.001&&water.clear(a.x,a.z)&&water.clear(b.x,b.z)
}
export function openWake(water:Chart,at:Fix,port:Fix,wake:Fix[]){
  if(!wake.length||wake[0].fold||distance(wake[0],port)>.001)return false
  for(let i=wake.length-1;i>=0;i--){
    if(!openLeg(water,wake[i+1]??at,wake[i]))return false
  }
  return true
}

// A min heap of immutable offers. Replace a cost by making a new offer and
// ignore the stale one when it surfaces. No large grid allocation on launch.
type Cell=Fix&{cost:number,score:number,key:number,via?:Cell}
function push(queue:Cell[],p:Cell){
  let i=queue.length
  while(i){
    const up=(i-1)>>1
    if(queue[up].score<=p.score)break
    queue[i]=queue[up];i=up
  }
  queue[i]=p
}
function pop(queue:Cell[]){
  const first=queue[0],last=queue.pop()!
  if(queue.length){
    let i=0
    while(i*2+1<queue.length){
      let child=i*2+1
      if(child+1<queue.length&&queue[child+1].score<queue[child].score)child++
      if(queue[child].score>=last.score)break
      queue[i]=queue[child];i=child
    }
    queue[i]=last
  }
  return first
}

// Pull taut in both directions. Testing a segment always uses the same
// hull clearance as manual sailing. Small headlands are not skipped.
function* tighten(water:Chart,route:Fix[]){
  for(let pass=0;pass<2;pass++){
    const result=[route[0]]
    for(let i=0;i<route.length-1;){
      let j=route.length-1
      while(j>i+1&&!water.stretch(route[i],route[j])){
        j--
        if((j&7)===0)yield
      }
      result.push(route[j]);i=j
    }
    route=result.reverse()
    yield
  }
  // A lattice point often sits a metre outside the true tangent. Draw
  // each bend toward the chord, keeping *both* adjacent runs afloat.
  for(let pass=0;pass<2;pass++){
    for(let i=1;i<route.length-1;i++){
      const a=route[i-1],b=route[i],c=route[i+1]
      if(water.stretch(a,c)){route.splice(i--,1);continue}
      const foot=move(a,c,distance(a,b)/(distance(a,b)+distance(b,c)))
      let lo=0,hi=1
      for(let j=0;j<7;j++){
        const mid=(lo+hi)*.5,p=move(b,foot,mid)
        if(water.stretch(a,p)&&water.stretch(p,c)){lo=mid;route[i]=p}
        else hi=mid
      }
      yield
    }
    route.reverse()
  }
  return route
}

// A* with a Euclidean lower bound. The goal is an exact, floating point
// position, not a cell centre. Yield between small lots of work so that
// a search around the whole island never takes over the drawing loop.
function* navigate(water:Chart,start:Fix,port:Fix,unit:number){
  const queue:Cell[]=[],best=new Map<number,Cell>()
  const root={...start,key:0,cost:0,score:distance(start,port)}
  push(queue,root);best.set(0,root)
  let effort=0
  while(queue.length&&best.size<74000){
    const cur=pop(queue)
    if(best.get(cur.key)!==cur)continue
    if(++effort%8===0)yield
    if(distance(cur,port)<=unit*2.4&&water.stretch(cur,port)){
      const route:Fix[]=[port]
      for(let p:Cell|undefined=cur;p;p=p.via)route.push({x:p.x,z:p.z})
      return yield* tighten(water,route.reverse())
    }
    for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++){
      if(i===0&&j===0)continue
      const key=cur.key+i*4096+j,old=best.get(key)
      const cost=cur.cost+unit*(i&&j?Math.SQRT2:1)
      if(old&&old.cost<=cost+1e-8)continue
      const x=cur.x+unit*i,z=cur.z+unit*j
      if(!water.clear(x,z))continue
      const p={x,z}
      if(!water.stretch(cur,p))continue
      const step={x,z,cost,key,via:cur,score:cost+distance(p,port)}
      best.set(key,step);push(queue,step)
    }
  }
}

// Aim at the real rim of the sea. A fold connects the two ends of the
// same chord. A short run either side keeps the heading through the mist.
function* acrossMist(water:Chart,a:Fix,b:Fix,limit:number){
  const r=outerSea-.004,ra=radius(a),rb=radius(b)
  if(2*r-ra-rb>=limit||!ra||!rb)return
  let best:Fix[]|undefined
  const ab=distance(a,b)
  if(ab<.01)return
  function tryPath(path:Fix[]){
    const d=courseLength(path)
    if(d>=limit)return
    for(let i=1;i<path.length;i++){
      if(!openLeg(water,path[i-1],path[i]))return
    }
    best=path;limit=d
  }
  // A single unbroken heading wins whenever both runs are clear and
  // collinear with the island. Also test nearer crossings where a turn
  // on open water saves distance, or where a rock blocks that heading.
  const u=(a.x-b.x)/ab,v=(a.z-b.z)/ab,offset=a.z*u-a.x*v
  const h=Math.sqrt(r*r-offset*offset)
  tryPath([a,{x:u*h-v*offset,z:v*h+u*offset,fold:true},{x:-u*h-v*offset,z:-v*h+u*offset},b])
  const aim=Math.atan2(b.z,b.x)
  const out={x:a.x*r/ra,z:a.z*r/ra,fold:true}
  for(let i=0;i<=32;i++){
    const t=aim+(i%2?1:-1)*Math.ceil(i/2)*.065
    const into={x:r*Math.cos(t),z:r*Math.sin(t)}
    const chord=distance(into,out)
    if(chord<12)continue
    const lead=move(out,into,Math.min(3,Math.max(0,r-ra)*.65)/chord)
    const clear=move(into,out,3/chord)
    tryPath([a,lead,out,into,clear,b])
    if(i%4===0)yield
  }
  return best
}

/** Returns a forward course including both ends. A point marked fold is
 * the outgoing lip of a mist crossing. The old wake is a safety fallback
 * for narrow pockets and an upper bound, never a mandatory itinerary. */
export function* homeCourse(water:Chart,at:Fix,port:Fix,wake:Fix[]=[]){
  const start={x:at.x,z:at.z}
  if(!water.clear(start.x,start.z)||!water.clear(port.x,port.z))return
  let best:Fix[]|undefined
  const straight=distance(start,port)
  if(water.stretch(start,port))best=[start,port]
  // A straight line is a lower bound only inside one sheet of water. A
  // known crossing of the rim can be shorter than every sampled chord.
  if((!best||wake.some(p=>p.fold))&&openWake(water,start,port,wake)){
    const route=[start,...wake.slice().reverse()]
    if(!best||courseLength(route)<straight)best=route
  }
  const wrapped=yield* acrossMist(water,start,port,best?courseLength(best):Infinity)
  if(wrapped)best=wrapped
  if(best&&courseLength(best)<=straight+1e-5)return best
  let coast=yield* navigate(water,start,port,2)
  if(!coast&&!best)coast=yield* navigate(water,start,port,1)
  if(coast&&(!best||courseLength(coast)<courseLength(best)))best=coast
  return best
}
