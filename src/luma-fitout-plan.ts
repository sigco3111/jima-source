import type {LumaLot} from './luma-plan.ts'

export type Fitting='keepsake'|'bench'|'settle'|'shelf'|'nursery'|'chest'|'rest'
export type Fixture={
  kind:Fitting,x:number,z:number,w:number,d:number,face:1|-1
}

/** Centres and full footprints, in the house's own frame. The long axis
 * of a worktop lies along z. The centre aisle continues out both doors. */
export function roomFit(a:LumaLot,id:number){
  const right=a.w/2-.47,end=a.d/2-.51
  const list:Fixture[]=[]
  function put(kind:Fitting,face:1|-1,edge:number,z:number,w:number,d:number){
    list.push({kind,x:face*(edge-w/2),z,w,d,face})
  }
  put('keepsake',-1,2.06,0,1.08,1.34)
  const deep=end>3
  const bay=deep?(id%3-1)*.42:0
  // A wide, shallow house has a second work aisle behind the counter.
  const shop=Math.min(right,4.41)
  put('bench',1,shop,bay,.94,2.34)
  for(const side of [-1,1] as const){
    if(right>4.8)continue
    const limit=side<0?.91:1.39
    for(const sign of [-1,1]){
      const start=limit+(side>0?bay*sign:0)
      const span=end-start
      if(span<1.07)continue
      const kind=sign<0?
        side<0?(id%3===1&&span>2.32?'rest':'shelf'):(id%2?'chest':'shelf'):
        side<0?(id%3===0?'nursery':'settle'):(id%3===2?'settle':'nursery')
      const length=Math.min(span,kind==='rest'?2.58:kind==='nursery'?1.12:kind==='chest'?1.74:2.22)
      const depth=kind==='rest'?1.02:kind==='shelf'?.55:kind==='settle'?.77:.68
      put(kind,side,right,sign*(end-length/2),depth,length)
      const spare=span-length-.23
      if(spare>=1.03&&(spare>2.1||side*sign===(id%2?1:-1))){
        const n=Math.min(2.18,spare)
        put(kind==='shelf'||kind==='nursery'?'settle':'chest',side,right,sign*(start+n/2),.71,n)
      }
    }
  }
  // Windowsill storage behind the visitor's table, or a full waiting
  // alcove in the cooperage and baths. Keep space to reach it from a side.
  if(right>4.8){
    put('settle',-1,right,0,.79,Math.min(2.7,end*2-.18))
    put(id===13?'rest':'shelf',1,right,0,1.01,Math.min(2.58,end*2-.18))
  }else if(right>=2.75){
    put('shelf',-1,right,0,.48,1.43)
  }
  return list
}

export function fitoutBoxes(a:LumaLot,id:number):readonly (readonly number[])[]{
  return roomFit(a,id).map(p=>[p.x,p.z,p.w,p.d])
}
