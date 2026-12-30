import {arrivalNews} from './arrival-news.ts'
import {visitorWords} from './visitor-words.ts'
import {visitorNotes} from './visitor-notes.ts'
import residents from './haven-folk.json' with {type:'json'}
import stories from './folk-stories.json' with {type:'json'}
import {hallLines} from './folk-hall.ts'

// Short-term conversation stays in this visit. Only trust, game progress and
// bounded visitor facts survive in the local save. These cannot change quests.
export const styles=['gentle','festival','sailor','turn'] as const
export const moods=['warm','quiet','playful','thoughtful'] as const
const moves=['talk','bow','wave','nod','dance'] as const
export type Reply={
  grounded?:true,
  reply:string, action:typeof moves[number],style:typeof styles[number],mood:typeof moods[number]
}
export type ConversationFacts={
  chimed:boolean,solved:boolean,reunion?:boolean,period:'morning'|'afternoon'|'evening'|'night'
  tide?:ReturnType<import('./tide-key.ts').KeyTrail['record']>
  place?:string
  voyage?:ReturnType<typeof import('./voyage.ts').voyage>['state']
  plate?:'day'|'night',light?:'day'|'night'|'between'
  keiBack?:boolean,chart?:boolean,installed?:boolean,moon?:boolean,storm?:boolean,shared?:boolean,heardName?:boolean
  activity?:'rest'|'watch'|'tend'|'walk'|'gather'|'inspect'|'work'|'chat'
}
type Memory={trust:number,style:Reply['style'],mood:Reply['mood'],remembered:boolean}
type Exchange={player:string,reply:string}

// Recognise the subject of the current authored page. Only a small
// actor-specific key goes into the prompt, keeping the choices private.
// These fragments identify the page even when an adjacent sentence changes.
const subjects:Record<string,string[]>[]=[
  {jacket:['I know every face in Haven.','That life jacket…','Momo, you found someone!','You found my chart!','My gran used to draw those jackets'],
    quilt:['She grew every plank.','I did. See that crooked seam?'],
    steps:['Follow me to her tail.','Let me through and follow me up.'],
    ride:['Momo’s ready when you are.','Come up beside me.','Still getting your land legs?','A light touch on the pearl.'],
    cabin:['I got caught in the rain as a kid.','Feel that under your feet?','Here’s my favourite bend.','Momo likes to turn around'],
    village:['Haven’s our village.','There, beyond the stone bridge.'],mist:['Kei makes our sails.']},
  {book:['I’ll need a new page.','My grandfather taught me the sky','Kei’s back.','My mother’s hand ends here.'],
    bay:['Beyond the flower beds.','Listen to the iron tongues.']},
  {cups:['Oh! I thought you were','See the little cups on that stem?','Deep enough for a reedling'],rain:['The reedlings.']},
  {sails:['Isao said we had a visitor.','A wing on the water.','I felt that last bell'],pennant:['I owe him a new pennant.']}
]

function pageTopic(id:number,text:string){
  if(typeof text!=='string'||!text||text.length>240)return
  if(id<subjects.length){
    for(const [key,cues] of Object.entries(subjects[id])){
      if(cues.some(cue=>text.startsWith(cue)))return key
    }
    return
  }
  const i=id-subjects.length,story=stories[i],person=residents[i]
  if(!story||story.name!==person?.name)return
  if(story.first.greeting===text)return 'first'
  if(story.first.heard===text)return 'heard'
  const hall=hallLines[person.job]
  if(hall&&(text===hall.greeting||text===hall.answer))return 'hall'
  for(const [name,page] of [['street',story],['returning',story.returning],['home',story.home]] as const){
    if(text===page.greeting)return name
    if(text===page.answer)return name+'Answer'
  }
}

const forget=/^(?:please )?forget (?:about me|me|(?:everything|what) (?:i (?:said|told you)|about me)|my (?:details|preferences|name))[.!]?$/i

export function villageMemory(count=4,news=arrivalNews(count)){
  const first:Reply['style'][]=['sailor','gentle','festival','turn']
  // Each trade has its own greeting for new acquaintances.
  // A saved preference or a dance chosen together still takes precedence.
  const traditions:Record<string,Reply['style']>={wharf:'sailor',market:'festival',square:'festival',terrace:'turn'}
  const defaults=Array.from({length:count},(_,i)=>first[i]??traditions[residents[i-first.length]?.zone]??'gentle')
  const recent:Exchange[][]=defaults.map(()=>[])
  // Carry only the subject across a protected answer. Never put the
  // late revelation into model history or persist a pronoun across visits.
  const familySubject=defaults.map(()=>false)
  const notes=defaults.map(()=>visitorNotes())
  const terms=defaults.map(()=>visitorWords())
  let people:Memory[]=[]
  function restore(data?:unknown){
    news.restore(data)
    resetPersonal(data)
  }
  function resetPersonal(data?:unknown){
    people=defaults.map((style,id)=>{
      recent[id].length=0
      familySubject[id]=false
      const m:Partial<Memory>&{notes?:unknown,terms?:unknown}=Array.isArray(data)?data[id]??{}:{}
      notes[id].restore(m.notes)
      terms[id].restore(m.terms)
      return {
        style:m.style&&styles.includes(m.style)?m.style:style,
        mood:m.mood&&moods.includes(m.mood)?m.mood:'warm',
        trust:typeof m.trust==='number'&&Number.isInteger(m.trust)?Math.min(6,Math.max(0,m.trust)):0,
        remembered:id===1&&m.remembered===true&&typeof m.trust==='number'&&Number.isInteger(m.trust)&&m.trust>=2
      }
    })
  }
  resetPersonal()
  function context(id:number,facts:ConversationFacts,authoredText='',question=''){
    const {style,mood,trust}=people[id]
    const {chimed,solved,period,activity}=facts
    const oldFriend=facts.reunion===true&&(
      (id===0&&authoredText.includes('Yui'))||
      familySubject[id]&&/\b(she|her|hers)\b/i.test(question))
    const topic=oldFriend?'yui':pageTopic(id,authoredText)
    return {history:recent[id].map(turn=>({...turn})),context:{chimed,solved,period,
      ...news.context(id),...notes[id].select(question),...terms[id].select(question),
      // Only known game facts enter the prompt. Never include a save or
      // the player's whole journal. Telling Nao is a separate, local choice.
      ...(facts.keiBack===true&&chimed?{keiBack:true}:{}),
      ...(facts.chart===true?{chart:true}:{}),...(facts.tide?{tide:facts.tide}:{}),
      ...(facts.place?{place:facts.place}:{}),
      ...(facts.plate?{plate:facts.plate}:{}),...(facts.light?{light:facts.light}:{}),
      ...(facts.installed===true?{installed:true}:{}),...(facts.moon===true?{moon:true}:{}),
      ...(facts.reunion===true?{reunion:true}:{}),
      ...(id===0&&facts.shared===true&&facts.reunion?{shared:true}:{}),
      ...((id===1||id===3)&&facts.reunion&&facts.heardName===true?{heardName:true}:{}),
      ...(facts.storm===true&&facts.reunion?{storm:true}:{}),
      ...(activity?{activity}:{}),style,mood,trust,...(topic?{topic}:{})}}
  }
  // One authored memory, gated by the sail puzzle and a real conversation.
  // Never accept the model's claims about the player, keys or story flags.
  function memory(id:number,message:string,facts:ConversationFacts):Reply|undefined{
    const m=people[id]
    if(forget.test(message.trim()))return {action:'nod',mood:'quiet',style:m.style,
      reply:'All right. We can start fresh.'}
    // Isao's own sail anecdote must never answer a question about
    // someone else's family, even if the player mentions the same thread.
    if(/\b(?:yui|ancestor\w*|descendant\w*|lineage)\b/i.test(message)||
      familySubject[id]&&/\b(she|her|hers)\b/i.test(message))return
    // A question about what the visitor said is different from asking
    // Isao about his family. Let personal recall go through the same channel.
    if(/\b(?:me|my|i)\b/i.test(message)&&!/(?:night watch|handprints?|little hand|stitch|your (?:mother|grandma))/i.test(message))return
    if(id!==1||!facts.chimed||!facts.solved||m.trust<2||
      (!/\b(handprints?|little hand|night watch|sail|stitch(?:es|ed)?|grandma)\b/i.test(message)&&
       !/^(?:what (?:else )?do you )?remember[?.! ]*$/i.test(message.trim())))return
    return {action:'talk',mood:'thoughtful',style:m.style,
      reply:m.remembered?'I kept the thread from her first night on watch. It still holds the book together.':
      'See the thread along the spine of my book? My mother mended it with a length she’d saved from that very sail.'}
  }
  function accept(id:number,message:string,r:Reply,authored=false){
    const m=people[id],h=recent[id]
    familySubject[id]=false
    // Authored secrets stay outside the local model's transcript. They have
    // their own unlock and cannot supply unvalidated text to the next turn.
    if(authored){
      if(forget.test(message.trim())){
        h.length=0
        notes[id].restore(undefined)
        terms[id].restore(undefined)
        news.forget(id)
        return
      }
      if(id===1&&m.trust>=2){m.remembered=true;m.mood=r.mood}
      return
    }
    // A repeat with different casing, spacing or punctuation is still
    // the same question. Keep the actual wording in the short transcript.
    const words=(s:string)=>s.normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{N}]+/gu,' ').trim()
    const question=words(message)
    if(question&&!h.some(t=>words(t.player)===question))m.trust=Math.min(6,m.trust+1)
    notes[id].hear(message)
    terms[id].hear(message)
    news.hear(id,message)
    m.mood=r.mood
    if(r.action==='dance')m.style=r.style
    h.push({player:message,reply:r.reply})
    if(h.length>3)h.shift()
  }
  // A failed or private exchange is a boundary. A later "again" must
  // never resurrect an old performance, or send protected lines back.
  function pause(id:number,question='',facts?:ConversationFacts){
    recent[id].length=0
    terms[id].leave()
    familySubject[id]=facts?.reunion===true&&(/\bYui\b/i.test(question)||
      familySubject[id]&&/\b(she|her|hers)\b/i.test(question))
  }
  function leave(id:number){
    familySubject[id]=false
    terms[id].leave()
    news.leave(id)
  }
  return {context,memory,accept,pause,leave,restore,record:()=>people.map((p,id)=>({...p,...news.record(id),...notes[id].record(),...terms[id].record()}))}
}
