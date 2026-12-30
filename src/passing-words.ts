// These are passing remarks, not introductions, questions or quest events.
// Keep the cast order in haven-cast. Give someone who's been bumped time to
// catch their balance before a second stranger can call across the street.
const apologies=[
  'Oh, sorry! Mind the step.', 'Pardon me. Go ahead.', 'Oof! Are you all right?', 'Sorry! All yours.',
  'Pardon my feet, love.', 'Sorry, let me past you.', 'Oh! Give me a little room.', 'Sorry! Too fast again.',
  'Steady there.', 'Go on, dear.', 'Easy does it.', 'Oops! Sorry about that.',
  'After you, then.', 'Oh, excuse me.', 'Whew! Close one.', 'Oh! You startled me.',
  'Sorry, I didn’t see you.', 'Mind your toes.', 'Pardon me. You go first.', 'Oh! My mistake.',
  'Sorry! Lost my balance.', 'Oh, mind the edge.', 'After you, friend.', 'Oops! Are you okay?',
  'Easy, easy.', 'Oh! Let me move.', 'Watch your step there.', 'So sorry!',
  'Go ahead, please.', 'Oh! Pardon me.', 'Oops. All clear!', 'Sorry! You first.',
  'Oh! Sorry.', 'Right, let’s make room.', 'Careful there!', 'Oh, excuse me!',
  'Sorry! Didn’t hear you.', 'My fault. You go on.', 'You all right?', 'Oh! Need more room?'
]
const again=['Sorry about that.', 'After you.', 'Oh! Excuse me.', 'Careful now.']
export type Passer={x:number,y:number,z:number,r?:number,visible:boolean,role?:string}
// Match the collision band on stairs, where the feet can be separated
// vertically even though the walkers still share a narrow passage.
export const passingHeight=1.22

// A second resident may need to yield before the player has completely
// cleared the first. Allow an outward step, never entry into another disc.
export function leavingPerson(person:{x:number,z:number,r:number},radius:number,
  x:number,z:number,dx:number,dz:number){
  const u=x-person.x,v=z-person.z
  return u*u+v*v<(person.r+radius)**2-1e-10&&u*dx+v*dz>=0
}
export function passingWords(walkers:readonly Passer[],speak:(id:number,text:string)=>void){
  const last=new Float64Array(walkers.length).fill(-Infinity)
  const visits=new Uint8Array(walkers.length)
  let until=0,pressure=0,pressed=-1,previous=-1,slip:Passer|undefined
  function reset(){
    last.fill(-Infinity);visits.fill(0)
    until=pressure=0;pressed=previous=-1;slip=undefined
  }
  function advance(now:number,dt:number,x:number,y:number,z:number,dx:number,dz:number,nx:number,nz:number){
    const stride=Math.hypot(dx,dz)
    if(slip&&(!slip.visible||Math.abs(slip.y-y)>=passingHeight||(nx-slip.x)**2+(nz-slip.z)**2>.75**2))slip=undefined
    if(dt<=0||stride<dt*.26||now-previous>.16){pressure=0;pressed=-1}
    previous=now
    if(dt<=0||stride<dt*.26)return
    let id=-1,nearest=Infinity
    for(let i=0;i<walkers.length;i++){
      const a=walkers[i]
      if(!a.visible||Math.abs(a.y-y)>=passingHeight)continue
      const u=a.x-x,v=a.z-z,r=(a.r??.205)+.295
      if(Math.abs(u)>r+stride||Math.abs(v)>r+stride)continue
      // Sweep the intended footstep. Contact against a solid disc can
      // produce *zero* actual movement. Looking at someone never counts.
      const along=(u*dx+v*dz)/stride,square=u*u+v*v
      if(along<=0||along*along<.39*square)continue
      const d=square-along*along+Math.max(0,along-stride)**2
      if(d<r*r&&d<nearest){id=i;nearest=d}
    }
    if(id!==pressed){pressure=0;pressed=id}
    if(id<0)return
    if(walkers[id].role!=='rest'&&now>=until&&now-last[id]>17){
      const line=visits[id]++?again[(id+visits[id])%again.length]:apologies[id]
      last[id]=now
      until=now+4
      speak(id,line??'Excuse me.')
    }
    // Tight sills have almost no room for two shoulders. Only one resident
    // may soften after sustained contact, never a rail, wall, prop or door.
    if((nx-x)*dx+(nz-z)*dz<stride*stride*.19)pressure+=dt
    else pressure=0
    if(pressure>=.48)slip=walkers[id]
  }
  return {advance,reset,get slip(){return slip}}
}
