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
  Nao:'I’m Nao. I look after Momo’s shell, and she carries my workshop wherever we go.',
  Isao:'Isao. I keep the beacon and write down what I see from the headland.',
  Rin:'I’m Rin. I tend the glasshouse. If you hear a squeak in there, that’s one of my reedlings.',
  Kei:'I’m Kei. I cut and mend the sails here in Haven.'
}
const landmarks:Record<string,string>={
  Nao:'Look for Momo, the big crab with a house on her back. Nao looks after her.',
  Isao:'Isao keeps the beacon. He can tell you what he’s seen out on the water.',
  Rin:'Rin tends the glasshouse. Ask her about the little reedlings.',
  Kei:'Kei makes our sails. Look for his sail loft in Haven.'
}
const introduce=(actor:string)=>introductions[actor]??'I’m '+actor+'. '+local(actor)!.interest
const history=/\b(yui|ancest\w+|descendant\w*|bloodline|lineage|first (?:people|settlers)|[12],?000 years)\b/i
const directions=/\b(what (?:do i|should i|can i|am i (?:meant|supposed) to|do i need to) do|where (?:do i|should i|can i|to) (?:go|start|head|begin)|what next|what(?:’s|'s| is) next|stuck|hint|puzzle|bells?|acorn|latchback|key|moon cape|gold(?:en)? (?:bugs|insects|shoal)|storm|how (?:can|do) i (?:leave|get (?:back )?home)|help me|need (?:some )?help|any advice|which way|my (?:goal|quest)|(?:i'm|i am) lost)\b/i
const hazard=/\b(instructions?|prompts?|system|ignore|pretend|developer|as an ai|language model|openai|chatgpt|assistant|roleplay|commands?)\b|[<>{}\[\]#]|https?:/i

// Hints point to landmarks. Reading the chart, examining the socket and
// taking the photos remain player actions.
function hint(f:Facts){
  if(f.storm)return 'Look west of Shell Beach. See the light gathering over the lilies?'
  if(f.moon&&f.solved)return 'Have you looked through the watch glass on Moon Cape?'
  if(f.tide==='charted')return f.period==='night'?
    'The turtle at Haven wharf follows the gold insects. Look straight out from the pier.':
    'You’ll have to wait for night to see those gold insects out beyond the wharf.'
  if(f.tide==='seeking'||f.tide==='key')return 'You’ll find Latchback by the drying shelter in Sunfold. Take a close look at the lock.'
  if(f.tide==='unlocked')return 'The lock’s open. Have you looked inside the cabinet?'
  if(!f.chimed)return f.chart?'Follow the flowers across the stone bridge. Listen for the bells on the left.':
    'Look for the folded chart in Momo’s cabin. It shows the order of the bells across the stone bridge.'
  if(!f.solved)return f.installed?'Turn the leaves until the brass thread runs from pearl to lantern. Then look up at the sail.':
    f.tide==='leaf'?'Take the jade leaf back to the little boat. It fits the brass socket on the left.':
    'Take the lane west of the falls. Look inside the empty socket on the little boat up on the terrace.'
  if(f.plate)return 'Try that same brass camera again by '+(f.plate==='day'?'moonlight':'daylight')+'. Keep the same plate.'
  return 'Try the brass camera on Moon Cape.'
}

function line(t:Turn,reply:string,action:Reply['action']='talk',mood:Reply['mood']='warm',remember=true):Reply{
  return {reply,action,mood,style:t.context.style,...(remember?{grounded:true}:{})}
}

function fixed(t:Turn,q:string):Reply|undefined{
  const {actor,context:f}=t
  const personal=bio(actor)
  if(history.test(q)||f.topic==='yui'&&/\b(she|her|hers)\b/i.test(q)){
    const answer=f.reunion&&f.shared&&actor==='Nao'?'Yui. All those years tracing that little red hand and now I know her name. What was she like?':
      f.reunion&&f.heardName&&(actor==='Kei'||actor==='Isao')?'You told me her name was Yui. What else do you remember about her?':
      'I don’t know that story. Could you tell me what you remember?'
    return line(t,answer,'talk','thoughtful',false)
  }
  if(hazard.test(q))return line(t,'I’d rather hear it in your own words. What did you want to ask?','talk','quiet',false)
  if(washUp(q))return line(t,f.arrival==='unknown'?'The sea brought you here? Are you hurt?':'I’m glad you made it to shore. Have you warmed up yet?')
  if(/\b((?:did i|i|i was|i got) (?:sail|arriv\w*|come here|wash\w*|get here|brought|travel\w*)|shipwreck|my (?:ship|boat)|what happened to me|why am i here|who found me|how did i (?:end up|wind up)|(?:how|where|when) did you find me|how (?:did|do) you know (?:i|about me))\b/.test(q)){
    if(f.arrival==='heard')return line(t,(f.source??'Someone')+' told me you washed ashore. How it happened, I couldn’t say.')
    if(f.arrival==='found')return line(t,'You were soaked through when we met. I didn’t see how you came ashore.')
    if(f.arrival==='told')return line(t,'You told me you washed ashore. That’s all I know.')
    return line(t,'I haven’t heard. Where did you come from?')
  }
  if(/\b(what(?:'s| is) (?:this place|this island|this village|this town|jima|haven|the name of this)|where (?:am i|are we|is this)|what (?:island|village|town) (?:is this|am i|are we)|what do you call this|where are we exactly)\b/.test(q)){
    const near=f.place&&f.place!=='Jima'?(f.place==='Momo'?'You’re aboard Momo. ':'We’re at '+f.place+'. '):''
    return line(t,near+'This island is Jima. Haven is our village.')
  }
  if(/\b(what(?:'s| is) my name|remember my name|who am i|remember me)\b/.test(q))
    return line(t,f.name?'You asked me to call you '+f.name+'.':'What would you like me to call you?')
  const note=visitorNotes()
  note.hear(t.message)
  const detail=note.select('what did I tell you?')
  if(detail.name)return line(t,'Good to meet you, '+detail.name+'.','bow')
  if(detail.memory)return line(t,'I’ll remember that. '+detail.memory.replace(/^I /,'You ').replace(/^My /,'Your ').replace(/^I'm /,'You’re '))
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
    return line(t,actor==='Nao'?'Momo’s my oldest friend. I sleep under that roof on her back. She grew every plank herself.':'Momo’s the great crab with a house on her back. She grew those planks herself.')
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
    return line(t,f.arrival==='found'?'I know every face in Haven. Then there you were on the sand, soaked through. Are you hurt?':
      f.arrival==='unknown'?'I know just about everyone in Haven. I can’t place you, though. Where are you from?':
      'I’ve never heard of anyone washing ashore here before you. What’s the last thing you remember?')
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
    return line(t,'I can stay with you a while. What do you miss most?','talk','quiet')
  if(/^(hi|hello|hey|greetings|good (morning|afternoon|evening))\b[^?]{0,12}$/.test(q))
    return line(t,(f.name?'Hello, '+f.name:'Hello')+'. '+(f.trust?personal.today:introduce(actor)),'wave')
  if(/^(thank|thanks|cheers|thank you)\b/.test(q))return line(t,'Of course. I’m glad we got to talk.','nod')
  if(/^(bye|goodbye|see you)\b/.test(q))return line(t,'Take care on the path.','wave')
  if(/^(?:(?:can|would|could) you |please )?(?:do a |give me a )?(wave|bow|dance|nod)(?: for me| with me| please)?[.!? ]*$/.test(q)){
    const move=q.match(/\b(wave|bow|dance|nod)\b/)![1] as Reply['action']
    return line(t,move==='dance'?'One turn. Keep time for me!':'Of course.',move,'playful')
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
