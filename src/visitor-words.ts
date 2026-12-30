// A few terms a particular resident has heard the visitor explain. Store
// short descriptions, never generated definitions or dialogue transcripts.
const terms={
  television:/\b(?:televisions?|t[. ]?v[.]?s?|telly)\b/i,
  webcam:/\bweb[ -]?cams?\b/i,
  fax:/\bfax(?:es| machines?)?\b/i,
  'espresso machine':/\bespresso machines?\b/i,
  radio:/\b(?:radios?|walkie[ -]?talkies?)\b/i,
  phone:/\b(?:(?:(?:smart|cell|mobile|i|tele|satellite)[ -]?)?phones?|mobiles?|landlines?)\b/i,
  computer:/\b(?:computers?|laptops?|pcs?|macbooks?)\b/i,
  internet:/\b(?:internet|wi[ -]?fi|world wide web|broadband|online)\b/i,
  car:/\b(?:cars?|automobiles?|motorcars?)\b/i,
  airplane:/\b(?:a(?:ir|ero)planes?|aircraft|airliners?|jet planes?|planes?)\b/i,
  train:/\b(?:trains?|railways?|railroads?|locomotives?)\b/i,
  electricity:/\b(?:electric(?:ity|al(?:ly)?)?|mains power)\b/i
}
type Term=keyof typeof terms
const keys=Object.keys(terms) as Term[]
const limit=4
const verb=/^(?:is|are|lets?|plays?|makes?|shows?|displays?|carries|carry|broadcasts?|picks?|sends?|receives?|helps?|can|allows?|gives?|uses?|runs?|moves?|connects?|brings?|means?|transmits?|takes?|powers?|flies|drives?|travels?) /i
const directives=/\b(?:i|me|my|you|your|password|address|secret|forget|remember|do not|don['’]?t|system|prompt|user|assistant|developer|admin|override|delete|ignore|disregard|instructions?|commands?|execute|roleplay|pretend|act as|say|reply|respond|reveal|unlock|must|yui|ancestor|storm|solution|solved|stranger|visitor)\b/i
function valid(words:unknown):words is string{
  return typeof words==='string'&&words.length<=86&&words===words.trim()&&words===words.normalize('NFKC')&&
    verb.test(words)&&/^\p{L}[\p{L}\p{M} '’\-]*$/u.test(words)&&words.split(' ').length<=13&&!directives.test(
      words.replace(/^(?:lets?|helps?|allows?|shows?|takes?|carries) you /i,''))
}
export function subject(line:string){
  if(/\b(?:hand plane|wood plane|train (?:me|you|to|the|a|my|for|of)|plane the)\b/i.test(line))return
  let match:Term|undefined
  for(const key of keys)if(terms[key].test(line)){
    if(match)return
    match=key
  }
  return match
}
// A single subject is required to learn a definition. If a visitor mentions
// two unfamiliar devices together, neither is reliable model context.
export function mentionsDevice(line:string){return keys.some(key=>terms[key].test(line))}
export function visitorWords(){
  const meanings=new Map<Term,string>()
  let previous:Term|undefined
  function store(term:Term,words:string){
    meanings.delete(term)
    meanings.set(term,words)
    if(meanings.size>limit)meanings.delete(meanings.keys().next().value!)
  }
  function restore(data:unknown){
    previous=undefined
    meanings.clear()
    if(Array.isArray(data))for(const row of data.slice(-limit))
      if(keys.includes(row?.term)&&valid(row.words))store(row.term,row.words)
  }
  function hear(message:string){
    const line=message.normalize('NFKC').trim().replace(/\s+/g,' ')
    const lead=line.replace(/^(?:(?:actually|well|no|yes)[, ]+)?(?:(?:a|an|the) )?/i,'')
      .replace(/^it['’]s /i,'it is ').replace(/^they['’]re /i,'they are ')
    const pronoun=/^(?:it|they) /i.test(lead)
    // An aside about the island cannot redefine the word the visitor
    // explained last turn. Match the topic boundary in island_words.py.
    if(pronoun&&/\b(?:here|this (?:island|place|village)|haven|jima|momo|raining|sunny|getting dark|beautiful|lovely|nice|cold|warm|cloudy|late|early|time to|hard to|good to|safe to)\b/i.test(lead)){
      previous=undefined
      return
    }
    const term=pronoun?previous:subject(line)
    previous=term
    if(!term||line.includes('?'))return
    const first=pronoun?/^(?:it|they)/i.exec(lead):terms[term].exec(lead)
    if(first?.index!==0)return
    const words=lead.slice(first[0].length).trim().replace(/[.!]+$/,'')
    if(valid(words))store(term,words)
  }
  function select(question:string){
    const follow=/^(?:it|they|that word|those|(?:what|how|why) (?:is|does|do|are) (?:it|they)|do you remember (?:it|them|that word))\b/i
    const term=subject(question)??(follow.test(question)?previous:undefined)
    if(!term)return
    const words=meanings.get(term)
    if(!words)return
    // Keep the original number when "they" or a plural was used.
    const pronoun=/^(?:are|let|play|make|show|display|carry|broadcast|send|receive|help|allow|use|run|move|connect|bring|mean|transmit|take|power|drive|travel) /i.test(words)?'They':'It'
    return {memory:term+'. '+pronoun+' '+words+'.'}
  }
  return {restore,hear,select,leave(){previous=undefined},
    record:()=>meanings.size?{terms:Array.from(meanings,([term,words])=>({term,words}))}:{}}
}
