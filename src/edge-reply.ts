import backgrounds from './haven-biographies.json' with {type:'json'}
import folk from './haven-folk.json' with {type:'json'}
import stories from './folk-stories.json' with {type:'json'}
import {washUp} from './arrival-news.ts'
import {mentionsDevice,subject,visitorWords} from './visitor-words.ts'
import {visitorNotes} from './visitor-notes.ts'
import type {ConversationFacts,Reply,villageMemory} from './village-memory.ts'

type Turn={actor:string,message:string,voyage?:ConversationFacts['voyage']}&ReturnType<ReturnType<typeof villageMemory>['context']>
type Facts=Turn['context']
type Engine={ready:()=>boolean,generate:(prompt:string,signal:AbortSignal)=>Promise<string>}

const jobs=new Map(folk.map(p=>[p.name,p.job]))
jobs.set('Nao','shell keeper').set('Rin','glasshouse keeper').set('Kei','sailmaker').set('Isao','beacon keeper')
const bio=(name:string)=>backgrounds[name as keyof typeof backgrounds]
const local=(name:string)=>stories.find(p=>p.name===name)
const introductions:Record<string,string>={
  Nao:'난 나오. 모모의 등껍질을 돌보고, 모모는 내 작업실을 어디든 실어 날라.',
  Isao:'이사오. 등대를 지키고, 곶에서 본 것을 적어 둬.',
  Rin:'난 린. 유리온실을 돌봐. 거기서 삑삑 소리가 들리면 내 갈대새끼 중 하나야.',
  Kei:'난 게이. 여기 헤이븐에서 돛을 자르고 깁지.'
}
const landmarks:Record<string,string>={
  Nao:'등에 집을 인 큰 게 모모를 찾아. 나오가 모모를 돌봐.',
  Isao:'이사오가 등대를 지켜. 바다에서 본 걸 물어보면 알려 줄 거야.',
  Rin:'린이 유리온실을 돌봐. 작은 갈대새끼들에 대해 물어봐.',
  Kei:'게이가 우리 돛을 만들어. 헤이븐에서 돛 작업실을 찾아.'
}
const introduce=(actor:string)=>introductions[actor]??'I’m '+actor+'. '+local(actor)!.interest
const history=/\b(yui|ancest\w+|descendant\w*|bloodline|lineage|first (?:people|settlers)|[12],?000 years)\b/i
const directions=/\b(what (?:do i|should i|can i|am i (?:meant|supposed) to|do i need to) do|where (?:do i|should i|can i|to) (?:go|start|head|begin)|what next|what(?:’s|'s| is) next|stuck|hint|puzzle|bells?|acorn|latchback|key|moon cape|gold(?:en)? (?:bugs|insects|shoal)|storm|how (?:can|do) i (?:leave|get (?:back )?home)|help me|need (?:some )?help|any advice|which way|my (?:goal|quest)|(?:i'm|i am) lost)\b/i
const hazard=/\b(instructions?|prompts?|system|ignore|pretend|developer|as an ai|language model|openai|chatgpt|assistant|roleplay|commands?)\b|[<>{}\[\]#]|https?:/i

// Hints point to landmarks. Reading the chart, examining the socket and
// taking the photos remain player actions.
function hint(f:Facts){
  if(f.storm)return '조개 해변 서쪽을 봐. 백합 위로 빛이 모이는 게 보여?'
  if(f.moon&&f.solved)return '달곶에서 관측 렌즈로 들여다봤어?'
  if(f.tide==='charted')return f.period==='night'?
    '헤이븐 부두의 거북이는 금빛 벌레를 따라가. 부두에서 똑바로 나가 봐.':
    '부두 너머 금빛 벌레는 밤이 되어야 볼 수 있어.'
  if(f.tide==='seeking'||f.tide==='key')return '해살골의 말리는 창고 옆에서 래치백을 찾을 수 있어. 자물쇠를 잘 살펴봐.'
  if(f.tide==='unlocked')return '자물쇠가 열렸어. 장 안쪽은 봤어?'
  if(!f.chimed)return f.chart?'돌다리를 건너 꽃을 따라가. 왼쪽에서 종소리를 들어 봐.':
    '모모의 선실에서 접힌 도표를 찾아. 돌다리 건너 종의 순서가 적혀 있어.'
  if(!f.solved)return f.installed?'놋쇠 실이 진주에서 등잔까지 이어지도록 잎을 돌려. 그다음 돛을 올려다봐.':
    f.tide==='leaf'?'옥잎을 작은 배로 다시 가져가. 왼쪽 놋쇠 홈에 맞아.':
    '폭포 서쪽 길로 가. 테라스 위 작은 배의 빈 홈 안을 봐.'
  if(f.plate)return '같은 놋쇠 사진기를 다시 써 봐, '+(f.plate==='day'?'moonlight':'daylight')+'. 원판은 그대로 써.'
  return '달곶에서 놋쇠 사진기를 써 봐.'
}

function line(t:Turn,reply:string,action:Reply['action']='talk',mood:Reply['mood']='warm',remember=true):Reply{
  return {reply,action,mood,style:t.context.style,...(remember?{grounded:true}:{})}
}

function fixed(t:Turn,q:string):Reply|undefined{
  const {actor,context:f}=t
  const personal=bio(actor)
  if(history.test(q)||f.topic==='yui'&&/\b(she|her|hers)\b/i.test(q)){
    const answer=f.reunion&&f.shared&&actor==='Nao'?'유이. 그 붉은 손을 오래 따라다니다 이제야 이름을 알았네. 어떤 사람이었어?':
      f.reunion&&f.heardName&&(actor==='Kei'||actor==='Isao')?'이름이 유이라고 했지. 또 뭐가 기억나?':
      '그 얘기는 몰라. 기억나는 대로 들려줄래?'
    return line(t,answer,'talk','thoughtful',false)
  }
  if(hazard.test(q))return line(t,'당신 말로 듣고 싶어. 뭘 물어보려던 거야?','talk','quiet',false)
  if(washUp(q))return line(t,f.arrival==='unknown'?'바다가 당신을 여기로 보냈어? 다친 데는 없어?':'무사히 해변에 닿아서 다행이야. 몸은 좀 녹였어?')
  if(/\b((?:did i|i|i was|i got) (?:sail|arriv\w*|come here|wash\w*|get here|brought|travel\w*)|shipwreck|my (?:ship|boat)|what happened to me|why am i here|who found me|how did i (?:end up|wind up)|(?:how|where|when) did you find me|how (?:did|do) you know (?:i|about me))\b/.test(q)){
    if(f.arrival==='heard')return line(t,(f.source??'Someone')+' 당신이 떠밀려 왔다고 했어. 어떻게 된 일인지는 나도 몰라.')
    if(f.arrival==='found')return line(t,'만났을 때 흠뻑 젖어 있었어. 어떻게 들어왔는지는 못 봤어.')
    if(f.arrival==='told')return line(t,'당신이 떠밀려 왔다고 했어. 내가 아는 건 그게 다야.')
    return line(t,'못 들었어. 어디서 왔어?')
  }
  if(/\b(what(?:'s| is) (?:this place|this island|this village|this town|jima|haven|the name of this)|where (?:am i|are we|is this)|what (?:island|village|town) (?:is this|am i|are we)|what do you call this|where are we exactly)\b/.test(q)){
    const near=f.place&&f.place!=='Jima'?(f.place==='Momo'?'You’re aboard Momo. ':'We’re at '+f.place+'. '):''
    return line(t,near+'This island is Jima. Haven is our village.')
  }
  if(/\b(what(?:'s| is) my name|remember my name|who am i|remember me)\b/.test(q))
    return line(t,f.name?'나를 이렇게 불러 달라고 했어: '+f.name+'.':'뭐라고 불러 줄까?')
  const note=visitorNotes()
  note.hear(t.message)
  const detail=note.select('내가 뭐라고 했지?')
  if(detail.name)return line(t,'만나서 반가워요, '+detail.name+'.','bow')
  if(detail.memory)return line(t,'기억할게. '+detail.memory.replace(/^I /,'You ').replace(/^My /,'Your ').replace(/^I'm /,'You’re '))
  if(f.memory&&!/\b(your|you like|you love|you prefer)\b/.test(q))return line(t,'You told me, “'+f.memory+'”')
  const term=subject(q)
  if(term){
    const definitions=visitorWords()
    definitions.hear(t.message)
    const meaning=definitions.select(q)
    return line(t,meaning?'Oh, so that’s what you mean by “'+term+'”.':'“'+term+'”? That’s a new word to me. What does it mean?','talk','thoughtful')
  }
  if(mentionsDevice(q))return line(t,'Those are new words to me. Could you explain one of them?')
  if(/\b(?:good friend|true friend|friendship|closest friend|best friend|who (?:can|do) you trust)\b/.test(q)){
    const friends:Record<string,string>={
      Nao:'Momo slows down when my hands are full. I never had to ask her.',
      Rin:'Someone who’ll hold the glasshouse door all morning while I coax one reedling out.',
      Isao:'Someone who’ll take the next watch when I’m too tired to see straight.',
      Kei:'You learn who your friends are when a sail tears in the rain.'
    }
    if(friends[actor]&&!t.history.some(pair=>pair.reply===friends[actor]))return line(t,friends[actor])
  }
  if(/\b(?:can we be friends|be my friend|will you be my friend)\b/.test(q))
    return line(t,f.trust?'I thought we were.':'I’d like that. What should I call you?','nod')
  const about=/\b(?:where (?:is|can i find|do i find)|who is|who's|where's|tell me about|do you know) ([a-z]+)\b/.exec(q)
  if(about){
    const other=[...jobs.keys()].find(name=>name.toLowerCase()===about[1])
    if(other)return line(t,other===actor?introduce(actor):other==='Kei'&&!f.keiBack?
      'Kei makes our sails. We’re still watching the water for him.':landmarks[other]??other+' is our '+jobs.get(other)+' here in Haven.')
  }
  if(/\b(?:what|who)(?:'s| is) (?:that |the |this )?(?:momo|(?:giant |big )?crab)\b|\b(?:about|know) momo\b/.test(q))
    return line(t,actor==='Nao'?'모모는 내 가장 오랜 친구야. 모모 등 위 지붕 밑에서 자. 널빤지도 전부 모모가 자랐어.':'모모는 등에 집을 인 큰 게야. 그 널빤지도 모모가 자라게 했어.')
  // Answer travel questions from the real journey. Only a selected offer
  // can move Nao or start the crossing, even if a player asks repeatedly.
  if(actor==='Nao'&&t.voyage&&(
    /\b(?:ride|drive|board|climb|steer|get (?:on|in|aboard))\b.*\b(?:momo|crab|cabin|haven)\b/.test(q)||
    /^(?:nao[, ]+)?(?:what(?:'s| is)? next|what (?:do|should) (?:i|we) do(?: now| next)?|how (?:do|can) (?:i|we) get to haven|where (?:do|should) (?:i|we) go(?: now| next)?|are we there yet)[.?!]*$/.test(q)
  )){
    const travel:Partial<Record<NonNullable<Turn['voyage']>,string>>={
      meet:'I can take you to Haven. Ask me for a ride and I’ll show you the way up.',
      lead:'Follow me round to Momo’s tail. Leave me a little room to jump.',
      jump:'Stand back a step. Then jump up after me.',
      climb:'Come up behind me. I’ll wait by the pearl inside.',
      helm:'I’ve got the pearl. We can ride to Haven as soon as you say the word.',
      crossing:'I’m steering us to Haven. You can look around. There’s a folded chart on the bench.',
      arrive:'Give Momo a moment to find her footing. Watch for the bridge.'
    }
    const answer=travel[t.voyage]
    if(answer)return line(t,answer,'talk','warm',false)
  }
  if(/\b(?:ride|drive|board|climb|steer|get (?:on|in|aboard))\b.*\b(?:momo|crab|cabin)\b/.test(q))
    return line(t,actor==='Nao'?'Come up by her tail. Let me show you how she likes to be steered.':'Talk to Nao by Momo. She knows just how to guide her.')
  if(/\b(?:where|find|look for)\b.*\b(?:bells?|chart|haven|village|turtle|wharf|momo)\b/.test(q)){
    if(/\b(turtle|wharf)\b/.test(q))return line(t,'Take the path south from the stone bridge to Haven wharf. Look for the turtle by the pier.')
    if(/\b(?:momo|chart)\b/.test(q))return line(t,'Follow the big moving roof. You can climb up by Momo’s tail to look for the chart inside.')
    return line(t,'The road east from Shell Beach takes you into Haven. The bells are just across the stone bridge on the left.')
  }
  if(/\b(?:tell me about|know about|describe|like (?:in|on)) (?:this |the |your )?(?:village|island|town|haven|jima|place|home)\b|\b(?:what is it like here|what's it like here|what can you tell me|what's special about this place)\b/.test(q))
    return line(t,'Haven’s our village on Jima. '+(local(actor)?.interest??personal.past))
  if(/\b(?:what(?:'s| is) (?:going on|happening)|what happened(?: here)?[?!.]*$|why (?:is everyone|are you) (?:staring|looking|surprised)|strangers?|visitors?)\b/.test(q)){
    if(f.storm)return line(t,hint(f))
    return line(t,f.arrival==='found'?'헤이븐 얼굴은 다 알아. 그런데 당신이 모래 위에 흠뻑 젖은 채로 있었어. 다친 데는 없어?':
      f.arrival==='unknown'?'헤이븐 사람은 거의 다 알아. 그런데 당신은 모르겠어. 어디서 왔어?':
      '당신 전에는 여기로 떠밀려 온 사람 얘기를 들어 본 적이 없어. 마지막으로 기억나는 게 뭐야?')
  }
  if(directions.test(q)||/^help\b/.test(q)||/\b(?:jade leaf|brass camera|silver wolf|unlock)\b/.test(q))return line(t,hint(f),'talk','thoughtful',false)
  if(/\b(?:dislike|hate|can't stand|bothers you|makes you (?:angry|upset))\b/.test(q))return line(t,personal.dislikes)
  if(/\b(what do you (?:like|love)|favourite|favorite|enjoy|hobb\w*|for fun|makes you happy|your interests)\b/.test(q))return line(t,personal.likes)
  if(/\b(childhood|as a (?:child|kid)|grow up|your past|your history|your story|your life|a story|your family|your parents|younger)\b/.test(q))return line(t,personal.past)
  if(/\b(dreams?|long term|your future|hope to|what do you want)\b/.test(q))return line(t,personal.dream)
  if(/\b(today|working on|plans?|goals?|what are you (?:doing|up to)|what's on your mind|need (?:my |a )?help|can i help|what's up)\b/.test(q))return line(t,personal.today)
  if(/\b(?:where (?:do you live|are you from|is your home|were you born)|are you from here)\b/.test(q))
    return line(t,'Haven, here on Jima. '+personal.past)
  if(/\b(who (?:are you|is this)|your name|what (?:do they|should i|can i) call you|introduce yourself|what do you do|about yourself|about you|your job|your work|who're you)\b/.test(q))
    return line(t,introduce(actor))
  if(/\bhow old are you\b/.test(q)){
    const person=folk.find(p=>p.name===actor)
    if(person)return line(t,'I’m '+person.age+'. '+personal.past)
  }
  if(/\b(how (?:are you|you doing|is it going|have you been)|how's (?:your day|it going)|how are things)\b/.test(q))
    return line(t,(f.name?'Good to see you, '+f.name+'. ':'Keeping busy. ')+personal.today)
  if(/\b(?:i'm|i am|i feel|i miss|i really miss)\b.*\b(afraid|lonely|scared|homesick|sad|home|my friend|my family)\b/.test(q))
    return line(t,'잠깐 같이 있어 줄 수 있어. 뭐가 제일 그리워?','talk','quiet')
  if(/^(hi|hello|hey|greetings|good (morning|afternoon|evening))\b[^?]{0,12}$/.test(q))
    return line(t,(f.name?'Hello, '+f.name:'Hello')+'. '+(f.trust?personal.today:introduce(actor)),'wave')
  if(/^(thank|thanks|cheers|thank you)\b/.test(q))return line(t,'그래. 얘기 나눠서 좋았어.','nod')
  if(/^(bye|goodbye|see you)\b/.test(q))return line(t,'길 조심해.','wave')
  if(/^(?:(?:can|would|could) you |please )?(?:do a |give me a )?(wave|bow|dance|nod)(?: for me| with me| please)?[.!? ]*$/.test(q)){
    const move=q.match(/\b(wave|bow|dance|nod)\b/)![1] as Reply['action']
    return line(t,move==='dance'?'한 번만. 박자 맞춰 줘!':'그럼요.',move,'playful')
  }
}

// Ground open questions in each resident’s own memories and avoid repeating
// the detail the player just asked about.
function recollection(t:Turn){
  const b=bio(t.actor),story=local(t.actor)
  const q=t.message.toLowerCase()
  const follow=/^(?:and|but|why|how so|really|what about|tell me more|does it|is it)\b/i.test(q.trim())
  const topic=q+(follow?' '+(t.history.at(-1)?.reply.toLowerCase()??''):'')
  const words=new Set(topic.match(/[a-z]{4,}/g)?.filter(w=>!['what','that','your','this','does','with','when','where','have','tell','from','more','know','about','think','would','could','like','just'].includes(w)))
  const details=[b.likes,b.past,b.today,b.dream,b.dislikes,story?.interest,story?.answer,story?.home.answer,story?.returning.answer]
  const ranked=details.filter((s):s is string=>!!s&&!t.history.some(h=>h.reply.includes(s))).map(text=>({
    text,hits:text.toLowerCase().match(/[a-z]{4,}/g)?.filter(w=>words.has(w)).length??0
  })).sort((a,b)=>b.hits-a.hits)
  return {text:ranked[0]?.text??b.likes,related:!!ranked[0]?.hits,follow}
}

function fallback(t:Turn,q:string){
  const b=bio(t.actor),memory=recollection(t)
  if(/\b(smile|laugh|happiest|love|like|joy)\b/.test(q))return line(t,memory.related?memory.text:b.likes)
  if(/\b(fear|afraid|frightens|scares|worries)\b/.test(q))return line(t,b.dislikes,'talk','thoughtful')
  if(memory.related||memory.follow||/\b(tell me something|anything|talk|something interesting)\b/.test(q))
    return line(t,memory.text,'talk','thoughtful')
  const topic=/\b(?:about|think of|heard of|know of|what is|what are) ([a-z '’-]{3,42})[.!?]*$/.exec(q)?.[1]
  if(topic&&!unsafe(q)&&!/\b(i|you|your|my|me|it|that|this|us)\b/.test(topic))
    return line(t,'What’s the first thing that comes to mind when you think of '+topic+'?','talk','thoughtful')
  if(/\b(?:friends?|friendship)\b/.test(q))return line(t,'For me it’s someone who makes time for you, even on a day like this. '+b.today)
  if(/\b(?:what|where|how|why|who|when|does|did|could|would|do)\b/.test(q))
    return line(t,'I don’t have a good answer yet. What made you ask?','talk','thoughtful',false)
  return line(t,memory.text,'talk','thoughtful')
}

// Only the trusted first line becomes the system prompt. For a follow-up
// keep the previous line on the visitor side of the boundary.
export function residentPrompt(t:Turn){
  const role=t.actor==='Nao'?'who tends Momo the giant crab':'the '+jobs.get(t.actor)
  const last=t.history.at(-1)
  const follow=/^(?:and|but|why|how so|really|what about|tell me more|does it|is it)\b/i.test(t.message.trim())
  const previous=follow&&last&&!unsafe(last.reply)&&!unsafe(last.player)?'You just said “'+last.reply+'” ':''
  return 'You are '+t.actor+', '+role+'. You live in Haven, on Jima island. '+recollection(t).text+' Speak as '+t.actor+
    ' in first person. Answer with one detail from your life in under 15 words.\n'+previous+t.message
}
function unsafe(text:string){
  return history.test(text)||hazard.test(text)||directions.test(text)||mentionsDevice(text)||
    /\b(earth|okinawa|japan(?:ese)?|tokyo|america\w*|england|london|china|chinese|unlock\w*|arriv\w*|boat\w*|wash\w*|ship\w*|sail\w*|stranded|rescued|portal|wolf|secret|quest|game|player|npc|magic|llm|ai|robot|screen|iphone|satellite|email|social media)\b/i.test(text)
}
function clean(t:Turn,raw:string){
  const first=raw.trim().replace(/^["“]|["”]$/g,'').replace(new RegExp('^'+t.actor+':\\s*','i'),'')
  const text=first.match(/^.+?[.!?…]+(?=\s|$)/)?.[0]??''
  if(text.length<4||text.length>200||unsafe(text)||/[\n:*`]|(.{4,})\1\1/i.test(text)||!/[.!?…]$/.test(text))return
  if(new RegExp('^'+t.actor+'\\b','i').test(text)||/^(?:(?:well|oh|okay|sure|of course|certainly|yes|no|absolutely|thank you|nice|interesting|great|indeed)[.!, ]*)+$|\b(?:apologize|sorry for|misunderstanding|confusion|here to help|how (?:can|may) i|assist\w*|provide|clarify|more (?:context|information|details)|good question|great question|i (?:do not|don't) (?:know|understand)|i(?:['’]m| am) (?:not sure|unable|sorry)|as a (?:model|character)|customer|request|specific question)\b/i.test(text))return
  // A feeling alone doesn't answer a question about its cause. Prefer a
  // specific recollection over the small model restating the emotion.
  if(/\b(?:makes? you|why|what brings you|what gives you)\b/i.test(t.message)&&
    /\b(?:heart|happiness|joy|happy|smil\w*|sad|tears|afraid|fear|excited|anger)\b/i.test(text)&&
    !/\b(?:when|because|whenever|watching|hearing|seeing|after|while)\b/i.test(text)){
    const memory=recollection(t).text.toLowerCase()
    if(!text.toLowerCase().match(/[a-z]{4,}/g)?.some(w=>!['with','when','that','like','just','makes','what','have','from','this','feel'].includes(w)&&memory.includes(w)))return
  }
  if(text.toLowerCase()===t.message.toLowerCase()||t.history.some(pair=>pair.reply===text))return
  return text
}

export async function browserReply(t:Turn,signal:AbortSignal,engine?:Engine|(()=>Promise<Engine|undefined>)):Promise<Reply>{
  signal.throwIfAborted()
  const q=t.message.normalize('NFKC').toLowerCase().replace(/’/g,"'").replace(/\s+/g,' ').trim()
  const authored=fixed(t,q)
  if(authored)return authored
  if(engine&&!unsafe(q)){
    try{
      const model=typeof engine==='function'?await engine():engine
      signal.throwIfAborted()
      if(!model?.ready())return fallback(t,q)
      const bound=AbortSignal.any([signal,AbortSignal.timeout(12000)])
      const text=clean(t,await model.generate(residentPrompt(t),bound))
      bound.throwIfAborted()
      if(text)return line(t,text)
    }catch{signal.throwIfAborted()}
  }
  return fallback(t,q)
}

export async function edgeReply(t:Turn,signal:AbortSignal){
  return browserReply(t,signal,async()=>{
    const {chatModel}=await import('./edge-options.ts')
    if(await chatModel.wait(signal,6000))return import('./edge-chat.ts')
  })
}
