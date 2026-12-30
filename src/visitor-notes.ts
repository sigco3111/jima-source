// A resident remembers a few things the visitor chooses to share. Keep a
// noun phrase per subject, never a transcript, reply or inferred quest fact.
// Every value is still visitor speech, not part of the resident's biography.
const slots=[
  ['name', /^(?:my name(?: is|['’]s)|call me|i go by) (.+)$/i, '불러 달라고 했죠: ', /\b(?:my name|call me|i go by)\b/i],
  ['name', /^(?:내|제) 이름은 (.+)$/, '불러 달라고 했죠: ', /(?:내|제) 이름/],
  ['name', /^(.+?)(?:이라고|라고) ?(?:불러|부르|해) ?(?:줘|주세요|줘요)$/, '불러 달라고 했죠: ', /(?:내|제) 이름/],
  ['from', /^(?:i(?: come| am|['’]m) from|my hometown is|i grew up in) (.+)$/i, "I'm from ", /\b(?:hometown|grew up|where did i grow up|where (?:am i|i(?:['’]m| am| come)?|(?:do|did) i come) from|where i live|my home)\b/i],
  ['from', /^(?:나는|저는) (.+?) ?(?:에서 ?(?:왔어|왔어요|태어났어|태어났어요|자랐어|자랐어요))$/, '고향은 ', /(?:고향|어디서 ?왔|어디 ?출신|태어난 ?곳)/],
  ['dislike', /^i (?:dislike|hate|can['’]t stand|do not like|don['’]t like|no longer like) (.+)$/i, 'I dislike ', /\b(?:dislike|hate|avoid|don['’]t like|not like)\b/i],
  ['dislike', /^(?:나는|저는) (.+?)(?:을|를) ?(?:싫어해|싫어해요|싫어|못 ?먹어|안 ?좋아해|안 ?좋아해요)$/, '싫어한다고 했죠: ', /(?:싫어하|못 ?먹|안 ?좋아하)/],
  ['like', /^i (?:really |also )?(?:love|like|enjoy|adore|prefer) (.+)$/i, 'I like ', /\b(?:do i like|i like|do i love|i love|do i enjoy|i enjoy|my tastes|my interests|my hobbies|prefer)\b/i],
  ['like', /^(?:나는|저는) (.+?)(?:을|를) ?(?:좋아해|좋아해요|사랑해|사랑해요|즐겨|즐겨요|좋아한다)$/, '좋아한다고 했죠: ', /(?:좋아하|사랑하|즐기)/],
  ['wish', /^(?:i (?:want|hope|plan) to|my (?:dream|goal) is to|i['’]d love to) (.+)$/i, 'I hope to ', /\b(?:my (?:goal|dream|plan)|i (?:want|hope|plan) to|i (?:told|tell) you i wanted)\b/i],
  ['wish', /^(?:나는|저는) (.+?)(?:고 ?싶어|고 ?싶어요|고 ?싶다|는 ?게 ?꿈이야|는 ?게 ?꿈이에요)$/, '바란다고 했죠: ', /(?:꿈|바라|하고 ?싶|고 ?싶)/],
  ['pet', /^my (?:pet|dog|cat|bird)(?:['’]s name is| is called| is named) (.+)$/i, "My pet's name is ", /\b(?:my|the) (?:pet|dog|cat|bird)\b/i],
  ['pet', /^(?:내|제) (?:반려동물|강아지|고양이|새)(?:의)? ?이름은 (.+)$/, '반려동물 이름은 ', /(?:반려동물|강아지|고양이|새) ?이름/],
  ['colour', /^my favou?rite colou?r is (.+)$/i, 'My favourite colour is ', /\bcolou?rs?\b/i],
  ['colour', /^(?:내|제)가 제일 좋아하는 색은 (.+)$/, '제일 좋아하는 색은 ', /색(?:깔)?/],
  ['food', /^my favou?rite (?:food|meal|dish) is (.+)$/i, 'My favourite food is ', /\b(?:eat|food|meal|dish|cook for me)\b/i],
  ['food', /^(?:내|제)가 제일 좋아하는 (?:음식|요리|밥)은 (.+)$/, '제일 좋아하는 음식은 ', /(?:음식|요리|밥)/],
  ['drink', /^my favou?rite (?:drink|tea) is (.+)$/i, 'My favourite drink is ', /\b(?:tea|drink|brew for me)\b/i],
  ['drink', /^(?:내|제)가 제일 좋아하는 (?:음료|차)는 (.+)$/, '제일 좋아하는 음료는 ', /(?:음료|차)/]
] as const
type Slot=typeof slots[number][0]
type Note={kind:Slot,value:string}
const limit=7
// Reject instructions even when disguised as preferences or names. Hear
// normalises before parsing, so a save should already be in that form.
const directives=/\b(?:system|prompt|user|assistant|developer|admin|override|delete|ignore|disregard|instructions?|commands?|execute|roleplay|pretend|act as|say exactly|(?:reply|respond) with|unlock)\b/i
const safe=(value:unknown,kind:Slot):value is string=>{
  if(typeof value!=='string'||value.length<1||value.length>64||value!==value.trim()||
    !/^\p{L}[\p{L}\p{M} '’\-]*$/u.test(value)||value.split(' ').length>8||
    value!==value.normalize('NFKC')||directives.test(value)||
    /\b(?:forget|instead|remember|you|your|my|password|actually|address|secret|and|but|because)\b/i.test(value))return false
  return kind!=='name'||value.length<=32&&/^\p{L}+(?:[ '’\-]\p{L}+){0,2}$/u.test(value)
}
function store(notes:Note[],kind:Slot,value:string){
  for(let i=notes.length-1;i>=0;i--){
    const n=notes[i]
    const reverse=kind==='like'&&n.kind==='dislike'||kind==='dislike'&&n.kind==='like'
    if(n.kind===kind||reverse&&n.value.toLowerCase()===value.toLowerCase())notes.splice(i,1)
  }
  if(notes.length===limit)notes.splice(notes.findIndex(n=>n.kind!=='name'),1)
  notes.push({kind,value})
}
export function visitorNotes(){
  const notes:Note[]=[]
  function restore(value:unknown){
    notes.length=0
    if(Array.isArray(value))for(const n of value.slice(-limit)){
      if(slots.some(([key])=>key===n?.kind)&&safe(n?.value,n.kind))store(notes,n.kind,n.value)
    }
  }
  function hear(line:string){
    for(const part of line.normalize('NFKC').split(/[.!;,。]|\s+(?:but|and)\s+(?=I\b|my\b|call me\b)|\s+(?:그리고|그치만)\s+/i)){
      const words=part.trim().replace(/^(?:and|but) /i,'')
        .replace(/^(?:(?:please )?remember (?:that )?|actually |no |now )/i,'').replace(/ (?:now|instead|please)$/i,'')
      for(const [key,re] of slots){
        const value=re.exec(words)?.[1]
        if(safe(value,key)){store(notes,key,value);break}
      }
    }
  }
  function select(question:string){
    const name=notes.find(n=>n.kind==='name')?.value
    let score=0,memory=''
    if(question){
      const words:string[]=question.toLowerCase().match(/\p{L}+/gu)??[]
      const recall=/\b(?:about me|remember me|i (?:say|tell you|share|mention) before|what did i (?:tell you|say|share)|what i (?:told you|said|shared))\b/i.test(question)||/(?:나에 ?대해|나 ?기억|내가 ?뭐라고|내가 ?말했|전에 ?말했|기억나)/.test(question)
      const aboutVisitor=recall||/\b(?:me|my|mine|i)\b/i.test(question)||/(?:나|내|제|저)/.test(question)
      // A question about a pet should never retrieve an unrelated hobby
      // just because it's the most recent thing this resident heard.
      const broad=recall&&!slots.some(s=>s[3].test(question))
      for(const {kind,value} of notes){
        if(kind==='name')continue
        const [, ,prefix,subject]=slots.find(s=>s[0]===kind)!
        const echo=value.toLowerCase().split(' ').some(w=>w.length>=4&&words.includes(w))
        const rank=aboutVisitor&&subject.test(question)?3:echo?2:broad?1:0
        if(rank&&rank>=score){score=rank;memory=prefix+value+'.'}
      }
    }
    return {...(name?{name}:{}),...(memory?{memory}:{})}
  }
  return {restore,hear,select,record:()=>notes.length?{notes:notes.map(n=>({...n}))}:{}}
}
