import {firstNeighbor,havenNames} from './haven-cast.ts'
import people from './haven-folk.json' with {type:'json'}
import {entry,folkHomes} from './folk-plan.ts'
import {homeSites} from './home-sites.ts'
import {jobLabel} from './folk-jobs.ts'
import {EXPANSE} from './map.ts'
import type {Mark,Place} from './village-chart.ts'

// These are the traveller's impressions after a hello. Do not use a
// transcript here, or assume the player asked a follow-up question.
const notes:Record<string,string>={
  Nao:'내 구명조끼를 단번에 알아봤어. 모모에게 말을 거는 걸 보면 둘이 함께 자란 것 같아.',
  Isao:'그의 당직 책은 늘 함께 다녀. 등대 위에서 몇 사람의 손이 그 장을 넘겼을까.',
  Rin:'모종밭에서 가장 작은 잎도 놓치지 않아. 다음에 유리온실을 지나면 나도 멈춰서 발밑을 봐야겠어.',
  Kei:'뱃사람의 귀를 가진 돛장이야. 발밑 판자 너머로 종소리를 느낄 수 있다더라.',
  Kinu:'내 발소리만 듣고 낯선 사람인 걸 알아챘어. 새 발소리를 익히는 데 얼마나 걸릴까.',
  Yohei:'매듭을 세다 말고 다른 사람이 아직 바다에 있을 수 있는지 물었어.',
  Haru:'아들을 기다리고 있었어. 다음에 만날 때는 덜 놀라게 보이면 좋겠어.',
  Sora:'마을 어느 집에도 실을 가져다줄 수 있어. 내가 왔다는 소식도 다음 실 꾸러미와 함께 돌겠지.',
  Masa:'내 잠수복을, 너무 일찍 딴 귤이라도 보듯 살펴봤어.',
  Ume:'누가 마멀레이드를 어떻게 먹는지 다 알아. 나도 물어봐 줬으면 좋겠어.',
  Yori:'내 냄새가 벌들의 마을에서 무슨 뜻일지 생각 중이야. 내가 낯선 사람인 곳이 하나 더 늘었어.',
  Sena:'만 너머 바다의 물고기를 궁금해했어. 그중 하나를 조개 껍질로 선체에 박은 걸 보고 싶어.',
  Ryo:'아주 신중하게 자기소개를 했어. 뭍을 굳게 믿는 배 만드는 사람이야.',
  Fumi:'칠십삼 년 동안 바람이 실어 오는 걸 지켜봤대. 내가 꽤 놀라게 한 모양이야.',
  Taku:'연안의 착륙 지점을 죄다 알아. 내가 어떻게 그걸 다 놓쳤는지 말해 주고 싶어.',
  Chika:'나를 보고도 바다에 남은 배들부터 생각했어. 그 배들도 그녀의 불빛을 볼 수 있으면 좋겠어.',
  Jiro:'반사된 모습으로 나를 먼저 봤어. 잠깐 동안 익숙한 두 얼굴이 겹친 줄 알았다더라.',
  Asa:'낯선 사람을 만나 놀란 와중에도 자기 씨앗밭부터 걱정했어.',
  Jin:'내가 살 집을 찾으려고 섬을 다시 재러 나갈 준비까지 했어.',
  Mei:'내가 온 곳에서 뭐가 자라는지 물었어. 봄에 우리가 심은 걸 기억해 둬야겠어.',
  Shun:'제일 먼저 내 손을 보려 했어. 헤이븐 어딘가에 이 손에 맞는 잔이 있겠지.',
  Ami:'내 머리 위 지붕으로 나를 짐작하려 했어. 아마 기와만 보고도 집을 다 알 거야.',
  Gen:'나를 한 번 보고 밤새 노를 저었구나 했어. 나도 정말 그런 기분이었어.',
  Maki:'그녀의 빵 개수에서 내 몫이 빠져 있었어. 자기 빵을 반으로 나눠 주겠다고 했지.',
  Kota:'자기 기억이 멀쩡하다는 걸 알고 아주 안심했어. 정말 나를 본 적이 없었던 거야.',
  Ena:'내 고향에 대해 뭘 물어도 될 텐데, 곧장 아침밥부터 물었어.',
  Riku:'그의 첫 걱정은 낯선 사람이 상한 나무 아래 어디에 서야 하느냐였어.',
  Sumire:'그녀와 남동생들은 낯선 사람 만나기를 놀이로 했대. 내가 그걸 망친 것 같아.',
  Iori:'증거로 두 발뒤꿈치를 다 보려 했어. 해변 모래가 아직 옷 솔기 사이에 남아 있을까.',
  Yuna:'지도에 내 고향 자리를 내주고 싶어 해. 어느 바다인지 짚어 줄 수 있으면 좋겠어.',
  Eiji:'책이 그의 손에서 떨렸어. 장이 찢어질까 봐 무서웠대.',
  Tomo:'누가 자기 귀를 속이는 줄 알았어. 여기서 내 목소리가 어떻게 들리는지 궁금해.',
  Rei:'잠깐은 그녀의 그릇 하나를 깨뜨린 줄 알았어. 둘 다 괜찮아질 때까지 숨을 멈췄지.',
  Ken:'자기 아버지도 내 목소리에는 이름을 못 붙일 거라며 제일 좋은 청동을 걸었어.',
  Minato:'거북이를 생각하고 있었어. 나도 그에게 낯설게 보이는 만큼 거북이에게도 낯설까.',
  Hana:'내가 닿은 때를 조수와 맞춰 보려 했어. 깨어났을 때 물자국을 봐 둘 걸 그랬어.',
  Yuki:'호들갑을 부렸다며 미안해했어. 여기서는 누가 차를 어떻게 마시는지 묻는 것도 드문 즐거움일 거야.',
  Goro:'생각할 시간을 벌려고 귤을 하나 건넸어. 나도 잠깐이 필요했는데.',
  Kaede:'생각할 만큼만 자리를 달라고 했어. 그 기분 알아.',
  Akio:'평생의 절반을 수평선을 보며 살았어. 그런데도 나는 그의 망원경을 비껴 왔네.'
}

const local:Record<string,{job:string,home:string,mark:Mark}>={
  Nao:{job:'조개지기',home:'부두 근처 조개 작업실. 모모 옆에서 찾아.',mark:'momo'},
  Isao:{job:'등대지기',home:'돌다리 북쪽 등대.',mark:'bridge'},
  Rin:{job:'모종지기',home:'봄의 집 아치 너머 유리온실.',mark:'hall'},
  Kei:{job:'돛장이',home:'돌다리에서 오르막으로 간 돛 작업실.',mark:'bridge'}
}

// The west and east cottages face the long galleries across the lane.
function address(home:number){
  if(home>=12)return home===12?'북쪽 기슭 서쪽 오두막.':'북쪽 기슭 동쪽 오두막.'
  const floor=['1층','2층','3층'][home%3]
  const door=['첫','두','세','네'][Math.floor(home/3)]
  return floor+', 서쪽에서 '+door+'번째 회랑.'
}

// The visitor has learnt an address, not the resident's current location.
// Share the threshold with the house and distinguish stacked homes by floor.
export function homePin(id:number):Place{
  const name=havenNames[id],resident=people[id-firstNeighbor]
  if(!resident){
    const {x,z}=homeSites[id]
    return {id:'home',x:x+EXPANSE,z,label:name+'의 집',note:local[name].home}
  }
  const {home}=resident,{x,z}=entry[home],{level,site}=folkHomes[home]
  const route=site>=4?'정문은 골목을 향해 있어.':[
    '1층에 머물며 계단 뒤 판자길을 따라가.',
    '거리에서 한 층 올라가 회랑으로 돌아.',
    '한 층 올라 회랑을 건너 다음 계단으로 올라가.'
  ][level]
  return {id:'home',x,z,label:name+'’s home',note:address(home)+' '+route}
}

export function peopleNotes(met:readonly number[]){
  const ids=[...new Set(met)].filter(id=>Number.isInteger(id)&&id>=0&&id<havenNames.length)
  return ids.map(id=>{
    const name=havenNames[id],folk=people[id-firstNeighbor]
    const place=folk?{
      job:jobLabel(folk.job),home:address(folk.home),mark:'bank' as const
    }:local[name]
    const housemates=folk?ids.filter(i=>i!==id&&people[i-firstNeighbor]?.home===folk.home):[]
    return {id,name,...place,note:notes[name],housemates}
  })
}
