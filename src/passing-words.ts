// These are passing remarks, not introductions, questions or quest events.
// Keep the cast order in haven-cast. Give someone who's been bumped time to
// catch their balance before a second stranger can call across the street.
const apologies=[
  '앗, 죄송해요! 발밑 조심하세요.', '실례합니다. 먼저 가세요.', '윽! 괜찮으세요?', '죄송해요! 지나가세요.',
  '실례, 발 좀 지나갈게요.', '죄송해요, 좀 지나갈게요.', '앗! 조금만 비켜 주세요.', '죄송해요! 또 너무 급했네요.',
  '조심조심.', '먼저 가세요.', '천천히 해요.', '앗! 죄송해요.',
  '그럼 먼저 가세요.', '앗, 실례합니다.', '휴! 하마터면.', '앗! 깜짝이야.',
  '죄송해요, 못 봤어요.', '발가락 조심하세요.', '실례합니다. 먼저 가세요.', '앗! 제 실수예요.',
  '죄송해요! 중심을 잃었네요.', '앗, 가장자리 조심하세요.', '먼저 가세요, 친구.', '앗! 괜찮아요?',
  'Easy, easy.', '앗! 제가 비킬게요.', '거기 발밑 조심하세요.', '정말 죄송해요!',
  '먼저 가세요.', '앗! 실례합니다.', '앗. 이제 괜찮아요!', '죄송해요! 먼저 가세요.',
  'Oh! Sorry.', '자, 자리 좀 비켜 볼게요.', '거기 조심하세요!', '앗, 실례합니다!',
  '죄송해요! 못 들었어요.', '제 잘못이에요. 먼저 가세요.', '괜찮으세요?', '앗! 자리가 더 필요해요?'
]
const again=['그건 죄송해요.', '먼저 가세요.', '앗! 실례합니다.', '조심하세요.']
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
      speak(id,line??'실례합니다.')
    }
    // Tight sills have almost no room for two shoulders. Only one resident
    // may soften after sustained contact, never a rail, wall, prop or door.
    if((nx-x)*dx+(nz-z)*dz<stride*stride*.19)pressure+=dt
    else pressure=0
    if(pressure>=.48)slip=walkers[id]
  }
  return {advance,reset,get slip(){return slip}}
}
