import type {KeyTrail} from './tide-key.ts'
import {sailNote} from './village-story-boat.ts'

// Read the same discoveries that drive the world. No shadow inventory,
// second progress counter or migration when a different voyage is loaded.
export type Recollection={
  voyage:{met:number,personal:boolean,note:boolean,shared?:boolean}
  chimed:boolean
  tide:ReturnType<KeyTrail['record']>
  installed:boolean
  sail:boolean
  exposure:{day:boolean,night:boolean}
  light?:'day'|'night'|'between'
  nextLight?:'day'|'night'|'between'
  reunion?:boolean
  storm:boolean
}

export type Keepsake='jacket'|'chart'|'bells'|'key'|'leaf'|'sail'|'prints'|'lantern'
export type Memory={id:Keepsake,title:string,site:string,text:string,accent:string}

export function memories(s:Recollection){
  const leaves:Memory[]=[]
  const add=(id:Keepsake,title:string,site:string,text:string,accent:string)=>{
    leaves.push({id,title,site,text,accent})
  }
  const {voyage,tide,exposure:{day,night}}=s
  const reunited=s.reunion&&s.chimed&&s.installed&&s.sail&&day&&night
  add('jacket','내 구명조끼','조개 해변',reunited?
    '유이가 오늘 아침 내 버클을 꿰매 줬다. 바늘땀 두 코가 다 엄지 밑에 들어온다. 아직 있는지 자꾸 만져 보게 된다.':
    voyage.personal?'나오의 할머니가 내 옷 같은 재킷을 그리곤 했다. 나오는 주황색을 알아봤다. 버클 옆 파란 실 두 코까지 알고 있었다.':
    voyage.met?'나오가 내 구명조끼를 두 번이나 봤다. 앞면에 찢어진 데가 있나 확인했다. 나오가 그걸 알아본 걸 수도 있다는 생각은 나중에 들었다.':
    '깨어났을 때 끈에 백합이 걸려 있었다. 버클은 버텼다. 오늘 아침 급히 꿴 파란 실 두 코가 버텨 준 것이다.',
    reunited?'파란 실 두 코.':'아직 소금물에 젖은')
  if(voyage.note)add('chart','접힌 도표','Momo’s cabin',
    '나오가 게이가 안개를 통과하면 모모에게 알려 달라고 했다. 뒤쪽에 종의 순서를 그렸다. 물결, 날개, 그리고 해.',
    '물, 그다음 날개, 그다음 빛.')
  if(s.chimed)add('bells','종 세 개','낙엽 사당',
    '마지막 음이 울릴 때 손바닥에 낮은 종의 울림이 남아 있었다. 잠깐 광장 전체가 숨을 들이쉰 것 같았다.',
    'Wave, wing, sun.')
  if(tide==='key'||tide==='unlocked'||tide==='leaf')add('key','도토리 열쇠','헤이븐 부두',
    '어두워진 뒤 첫 금빛 날개가 나타났다. 거북이가 머리를 불빛 아래로 넣었다가 작은 놋쇠 도토리를 물고 올라왔다.',
    tide==='key'?'해살골 래치백의 자물쇠에 맞는다.':tide==='unlocked'?'문이 열렸다. 고리에 걸린 초록 잎.':'가장 부드러운 소리를 내며 돌아갔다.')
  if(tide==='leaf')add('leaf','옥 한 잎','Sunfold',
    '잎을 놋쇠 실이 지나간다. 밑의 지도에는 연필 선이 작은 배와 내가 깨어난 물웅덩이를 잇는다. 백합 위의 폭풍.',
    s.installed?'보랏빛 잎 옆에 끼웠다.':'테라스 위 작은 배에 맞는다.')
  if(s.sail)add('sail','가장 작은 손','첫 배',
    reunited&&voyage.shared?'붉은 손 아래 이름을 나오에게 말했다. 나오는 어릴 때 유이의 손자국에 제 손가락을 맞춰 보며 누구 손이냐고 궁금해했다.':
    reunited?'붉은 손은 유이의 것이다. 나오의 할머니는 그 손바닥까지 집안을 거슬러 찾아냈다. 나는 그 위에 내 손을 포갰다.':
    '천에 찍힌 손 세 개. 붉은 손 옆에 파란 실 두 코, 내 재킷 수선과 똑같다. 마지막 별의 고리는 미완성이다.',
    `“${sailNote.join(' ')}”`)
  if(day||night)add('prints',day&&night?'노출 두 장':day?'햇살 속에서':'달빛 아래에서','놋쇠 사진기',
    day&&night?'수십 개의 발자국이 늑대를 따라 내륙으로 간다. 바다로 돌아오는 발자국은 없다. 유리에 별 두 개가 동그라미 쳐져 있다. 세 번째 고리는 닳아 얇다.':
    day?'배는 모래 위에 비어 있다. 햇살이 찢어진 돛에 걸렸다. 같은 원판이 달빛 아래에서 무엇을 담을지 궁금하다.':
    '모래 위의 창백한 늑대. 달빛이 유리에 닿자 은빛 발자국이 나타났다. 한 장 더 찍으려고 원판을 사진기에 두었다.',
    day&&night?'발자국이 등잔으로 이어진다.':
    s.light===(day?'night':'day')?day?'같은 유리에 달을 담아라.':'같은 유리에 해를 담아라.':
    s.nextLight===(day?'night':'day')?'빛이 바뀔 때까지 사진기 옆에서 기다려라.':
    day?'늑대에게 달빛을 청해라.':'늑대에게 새벽을 청해라.')
  if(reunited||s.storm)add('lantern','마지막 빛','관측등',
    reunited?'유이와 함대가 거의 이천 년 전 이곳에 닿았다. 헤이븐은 그 후손들로 가득하다. 나오도 그중 하나다. 내 가장 친한 친구는 별 셋이 다 모이는 걸 보지 못했다.':
    '별 셋이 금빛 고리 셋 안에 자리 잡았다. 놋쇠 고리를 당기자 바다에서 바람이 언덕으로 몰려왔다.',
    s.storm?'백합 사이 물웅덩이로 돌아간다.':'놋쇠 고리가 폭풍을 부른다.')
  return leaves
}
