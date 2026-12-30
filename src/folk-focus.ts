/** Projected scale for the normal harbour lens. Keep nearby bodies
 * protected even in a wide shot and follow optical zoom into the crowd. */
export function portraitScale(projectionY:number,height:number){
  return Math.min(1.8,Math.max(1,projectionY*.46*height))
}
export function portraitReach(small:boolean,held:boolean){
  return small?(held?12:9):(held?20:16)
}

export function portraitRank(priority:number,offset:number,active:boolean,cached:boolean,eligible:boolean,inView:boolean){
  // A little credit avoids switching every time two walkers cross.
  const edge=priority<0?0:Math.min(4,offset*offset*1.6)
  const credit=active?1.4:(cached ? .35 : 0)
  return priority+edge-credit+(eligible?0:inView?18:32)
}

type Candidate={
  active:boolean,ready:boolean,near:boolean,rank:number,
  eligible:boolean,detailed:boolean,range:number
}

/** Order contains in-frame actors first, then fittings behind the camera.
 * Keep drawing the previous actor until a higher-priority replacement is
 * ready. One incoming actor starts per frame to stagger the first draw. */
export function selectPortraits(order:Candidate[],limit:number,capacity:number){
  order.sort((a,b)=>a.rank-b.rank)
  // Use one spare fitting for a resident just outside the frame. A
  // shoulder turn should reveal the neighbour before a distant queue.
  if(order.length>capacity){
    let closest=limit
    for(let i=limit+1;i<order.length;i++)if(order[i].range<order[closest].range)closest=i
    if(closest>limit&&order[closest].range<4){
      const person=order[closest]
      for(let i=closest;i>limit;i--)order[i]=order[i-1]
      order[limit]=person
    }
  }
  let count=0,incoming=false
  for(let i=0;i<order.length;i++){
    const a=order[i]
    a.near=i<capacity
    a.detailed=a.eligible&&a.ready&&count<limit&&(a.active||(!incoming&&a.near))
    if(a.detailed){
      if(!a.active)incoming=true
      count++
    }
  }
}
