import {havenNames} from './haven-cast.ts'

// Match a whole player utterance against an action on the current page.
// The page owns the callback and its world checks. A topic, a quoted line,
// or an answer to an unrelated question must never choose it for the player.
// This edition matches Korean speech; the choice labels are Korean too.
function words(text:string){
  return text.normalize('NFKC').toLowerCase().replace(/[’']/g,'')
    .replace(/[,，]/g,' ').replace(/[.!?…\s]+$/,'').replace(/\s+/g,' ').trim()
}

const haven=/(?:헤이븐|마을|거기|집|섬)/
const goVerb=/(?:데려가|데려다|데리러|태워|모셔|가자|가 ?줄|가 줄래|갈래|가고 ?싶|같이 ?가|출발|떠나)/
const rideRequest=/(?:태워 ?줘|태워 ?줄|데려가 ?줘|데려다 ?줘|데려가 ?줄|모셔 ?줘|같이 ?가 ?줘|가 ?줄래|타고 ?갈래|타고 ?가자|타면 ?돼|타도 ?돼|올라 ?도 ?돼|올라 ?갈래)/
const boardVerb=/(?:올라|타고|타면|타도|오를|올라타|탑승|올라탈)/

function wantsRide(line:string,request:string){
  if(haven.test(line)&&(goVerb.test(line)||rideRequest.test(line)))return true
  if(rideRequest.test(request))return true
  return /^(?:헤이븐|마을|집|거기)(?:으로|까지|에)? ?(?:가자|가요|가 줘|가 줄래|가고 ?싶어)$/.test(request)
}

// Opening the invitation and walking to the steps are reversible. Asking
// where to climb in must never be a signal to get Momo moving at the helm.
function wantsToBoard(line:string){
  if(!boardVerb.test(line))return false
  return /(?:모모|집|선실|배|위|안|뒤|꼬리|갑판|올라|타)/.test(line)
}

function sharesName(line:string){
  if(!/유이/.test(line))return false
  return /(?:이름|알았|알아냈|찾았|알게|들었)/.test(line)
}

export function residentRequest(id:number,greeting:string,choices:readonly string[],message:string):number|undefined{
  if(!choices.length||!message.trim()||message.length>256)return
  const offered=choices.map(words)
  function pick(...labels:string[]){
    for(const label of labels){
      const index=offered.indexOf(words(label))
      if(index>=0)return index
    }
  }
  const name=havenNames[id]?.toLowerCase()
  if(!name||/(?:^|[\s,])['‘’]/.test(message))return
  const raw=words(message)
  const line=raw.replace(new RegExp('^(?:(?:어이|저기|안녕)[, ]*)?'+name+' '),'')
    .replace(new RegExp(' '+name+'$'),'').replace(/^(?:저기|여보세요) | (?:제발|부탁해)$/g,'')
  const statement=!message.normalize('NFKC').includes('?')
  // A spoken label acts just like its button, even on a neighbour’s page.
  // Keep disclosures and travel with their actor-specific guards below. A
  // questioning tone cannot turn testimony into a new fact about the player.
  const exact=pick(raw,line)
  if(exact!==undefined){
    const label=offered[exact]
    const guarded=/^(?:헤이븐으로|길을 알려|따라갈게|아직|잠깐|이름을 찾|유이(?:에 대해|도 함께|가 내))/
    if(!guarded.test(label)&&(statement||choices[exact].endsWith('?')))return exact
  }
  if(id===2||id>3)return
  if(id===1){
    if(statement&&/^유이(?:도| 역시)?(?: 함께)?(?: 지켜봤| 당직| 보초| 지켰)/.test(line))
      return pick('유이도 함께 지켜봤다')
    if(/^(?:누가|누구)(?:가|는)?(?: 아직| 아직도)?(?: 안 ?왔| 안 ?오| 늦| 기다| 못 ?왔)/.test(line)||
      /^(?:누구를|누가) ?(?:기다려|기다리는)/.test(line))
      return pick('누가 아직 안 왔어요?','도표의 종 순서요?')
    if(/(?:도표|종).*(?:순서|차례|어떤|무슨|어떻게)/.test(line)||
      /^(?:종|종소리)(?:는|가)? ?(?:어떤|무슨) ?순서/.test(line))
      return pick('도표의 종 순서요?','누가 아직 안 왔어요?')
    return
  }
  if(id===3){
    if(statement&&/유이.*(?:버클|잠금쇠|고쳤|고쳐|수선|꿰매)/.test(line))
      return pick('유이가 내 버클을 고쳤어요')
    return
  }

  // A question about Yui is not permission to tell Nao the family secret.
  if(statement&&sharesName(line))
    return pick('이름을 찾았어','유이에 대해 더')
  if(/유이.*(?:더|얘기|이야기|알려|궁금)/.test(line))
    return pick('유이에 대해 더')
  if(/(?:먼저|우선).*(?:얘기|이야기)/.test(line))return pick('먼저 얘기해도 돼?')
  if(/(?:이|그) ?(?:재킷|잠수복|구명조끼).*(?:알아|익숙|기억|본 ?적|알겠)/.test(line))
    return pick('이 재킷을 알아?','할머니 그림에 대해서…')
  if(/(?:할머니|그림).*(?:얘기|이야기|알려|대해|보여)/.test(line))
    return pick('할머니 그림에 대해서…')

  const prompt=words(greeting)
  const firstOffer=/헤이븐까지 태워 ?(?:줄까|줄래|갈까)/.test(prompt)
  // A player may reassure Nao and ask for the ride together.
  // Consume only a complete reassurance, never a bare “no” or “not yet”.
  const response=firstOffer?line.replace(/^(?:아니 |괜찮아 )?(?:난|나는|저는)? ?(?:괜찮아|멀쩡해|다친 ?데 ?없어)[, ]*(?:그리고 |그럼 )?/,''):line
  const command=response.replace(/^(?:네|응|그래|좋아|알겠어|콜)[, ]*/,'')
  const request=command.replace(/^(?:혹시 |그럼 )?/,'')
  const lesson=request.replace(/^(?:어떻게|어떤 ?식으로|나도) ?(?:조종|몰|키를 ?잡)/,'조종')
  if(/^(?:조종|몰|키를 ?잡)/.test(lesson))
    return pick('어떻게 조종해?','헤이븐으로 데려가 줘','길을 알려 줘')

  if((statement||request!==command)&&/^(?:모모(?:에게|한테)? ?(?:가|가자|데려가)|모모한테 ?데려가|모모로 ?가)/.test(request))
    return pick('헤이븐으로 데려가 줘','길을 알려 줘')
  if(wantsToBoard(request)){
    if(!statement&&request===command&&!/^(?:내가|제가|혹시|타도|올라가도)/.test(command))return
    if(/^(?:자 |그럼 |이제 )?(?:타고|올라타|올라가|오를게)/.test(command))return pick('헤이븐으로 데려가 줘','길을 알려 줘','따라갈게')
    return pick('헤이븐으로 데려가 줘','길을 알려 줘')
  }
  if(wantsRide(command,request)){
    // Permission to board is not permission to depart. A direct request
    // to Nao ("헤이븐으로 데려가 줘") still works at every step.
    if(/^(?:내가|제가|혹시|타도|올라가도)/.test(command))
      return pick('헤이븐으로 데려가 줘','길을 알려 줘','헤이븐으로 가기')
    if(!statement&&request===command)return
    return pick('헤이븐으로 데려가 줘','길을 알려 줘','따라갈게','헤이븐으로 가기','아직은 안 돼')
  }
  if((statement||request!==command)&&/^(?:따라갈게|따라갈까|앞장서|먼저 ?가|길을 ?알려|가르쳐 ?줘|데려다 ?줘)/.test(request))
    return pick('따라갈게','길을 알려 줘','헤이븐으로 데려가 줘')

  // Only the current Nao invitation can give a short answer its meaning.
  // Older greetings asked whether the visitor was hurt.
  if(!statement)return
  const boarding=/따라 ?올라와|꼬리 쪽/.test(prompt)
  const helm=prompt==='준비됐어'||prompt.startsWith('내 옆으로 올라와')&&prompt.endsWith('준비됐어')
  if(/^(?:아니(?:요|에요| 고마워요)?|아직(?:은|이요)? ?(?:안 ?돼|싫어|못 ?가)?|잠깐만(?:요)?|준비 ?안 ?됐어|나중에)$/.test(line))
    return boarding?pick('잠깐만'):helm?pick('아직은 안 돼'):undefined
  const go=/^(?:가자|가요|출발(?:할까|하자)?|준비됐어|좋아 ?가자|이제 ?가자)$/.test(command)
  if(go&&firstOffer)return pick('헤이븐으로 데려가 줘')
  if(!prompt&&/^(?:가자|가요|출발(?:할까|하자)?)$/.test(command))return pick('헤이븐으로 데려가 줘','길을 알려 줘')
  if(!go&&!/^(?:네|응|그래|좋아|알겠어|물론|콜|당연하지|그럼요)$/.test(command))return
  if(/헤이븐까지 (?:또 )?태워 ?(?:줄까|줄래)/.test(prompt))return pick('헤이븐으로 데려가 줘')
  if(boarding)return pick('따라갈게')
  if(helm)return pick('헤이븐으로 가기')
}
