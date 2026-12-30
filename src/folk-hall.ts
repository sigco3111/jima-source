import {hallFrame,hallPlan,hallStart,springLanding} from './hall-stairs.ts'
import {ground} from './map.ts'

// Behind the public arch two people can work together without blocking
// either door. One faces the open folio, the other looks over the square.
const {flight,end,top,turn,angle}=hallPlan
function at(u:number,v:number,y=springLanding.y){
  const [x,z]=hallFrame.global(u,v)
  return {x,y,z}
}
// Follow the inside rail so a player can pass along the centre of the stair.
const lane=flight+.402
export const stairFoot=at(lane,end+.75)
export function hallVisit(job:string){
  const desk=job==='map painter'||job==='tide recorder'||job==='lamp warden'
  if(!desk&&job!=='bookbinder'&&job!=='coastal pilot'&&job!=='glass cutter')return
  const entry={...stairFoot}
  entry.y=ground(entry.x,entry.z)
  const post=desk?{...at(1.268,-1.36),yaw:angle+Math.PI/2}:{...at(-.51,.68),yaw:angle}
  const route=[entry,at(lane,end,hallStart()),at(lane,top),at(lane,turn-.39),at(desk?0:-.22,turn-.39)]
  if(!desk)route.push(at(-.22,.41))
  route.push(post)
  return {desk,route,post}
}

export const hallLines:Record<string,{greeting:string,question:string,answer:string,close:string}>={
  'map painter':{
    greeting:'이 모서리 좀 잡아 줄래? 해안선이 자꾸 말려 올라가서.',
    question:'여기서 그린 거예요?',
    answer:'창에서도, 배에서도 그렸어요. 산호초가 어디서 끝나는지 알려면 둘 다 필요하거든요.',
    close:'이쪽은 내가 잡고 있을게요.'
  },
  bookbinder:{
    greeting:'이 바람에 2분만 더 있으면 책을 닫을 수 있어요.',
    question:'왜 밖에서 해요?',
    answer:'풀이 반듯하게 말라요. 길에서 하면 지나가는 수레마다 페이지 사이에 모래를 뿌리거든요.',
    close:'바람이 지나가게 할게요.'
  },
  'tide recorder':{
    greeting:'이 두 줄이 보여요? 하나는 내 조수 기록, 하나는 거북이 기록이에요.',
    question:'거북이는 조수를 어떻게 표시해요?',
    answer:'부둣가를 부리 끝으로 한 번 두드려요. 거북이가 이르면 여기 돌아와서 달력과 맞춰 보죠.',
    close:'그 노크 소리를 들으며 있을게요.'
  },
  'coastal pilot':{
    greeting:'여기서도 수로 색이 바뀌는 게 보여요.',
    question:'뭘 보세요?',
    answer:'파란 물속의 초록 이음매요. 조수마다 조금씩 움직이죠. 안전하면 아래로 소리쳐요.',
    close:'초록색을 찾아볼게요.'
  },
  'lamp warden':{
    greeting:'해 지기 전에 필요한 유리창 개수를 세고 있어요.',
    question:'빠진 게 있어요?',
    answer:'하나요. 갈매기가 비친 제 모습을 친구로 착각했어요. 지로한테 다음 유리에 작은 별을 새겨 달라고 했죠.',
    close:'갈매기가 그걸 보면 좋겠네요.'
  },
  'glass cutter':{
    greeting:'정오에 아치에 내리쬐는 햇살 자리를 찾고 있어요.',
    question:'거기에 뭘 넣을 거예요?',
    answer:'호박색 유리 조각이요. 운이 좋으면 사람들이 지나갈 때 바닥에 황금 물고기가 생길 거예요.',
    close:'정오에 발밑을 볼게요.'
  }
}
