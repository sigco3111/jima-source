import {havenNames} from './haven-cast.ts'

// Match a whole player utterance against an action on the current page.
// The page owns the callback and its world checks. A topic, a quoted line,
// or an answer to an unrelated question must never choose it for the player.
function words(text:string){
  return text.normalize('NFKC').toLowerCase().replace(/['’]/g,'')
    .replace(/[,，]/g,' ').replace(/[.!?…\s]+$/,'').replace(/\s+/g,' ').trim()
}

function wantsRide(line:string,request:string){
  line=line.replace(/ now$/,'')
  request=request.replace(/ now$/,'')
  const route=/ (?:back )?(?:in)?to (?:haven|(?:the )?village)$/
  const trip=line.replace(route,'')
  if(/^(?:im ready to|i am ready to|lets) leave for (?:haven|the village)$/.test(line))return true
  if(trip!==line){
    if(/^(?:take|bring|lead|guide|drive|carry) (?:me|us)$/.test(request.replace(route,'')))return true
    if(/^(?:ride|(?:lets|can we|i want to|id like to|im ready to|i am ready to) (?:go|head))$/.test(trip))return true
  }
  if(/^(?:take me|give me (?:a|another) (?:ride|lift)(?: on momo)?)$/.test(request.replace(route,'')))return true
  if(/^(?:id like|i want|i would like) (?:a|another) (?:ride|lift)$/.test(trip))return true
  if(/^ride (?:on momo|momo|with you)$/.test(trip))return true
  const goal=trip.replace(/^(?:(?:can|could|may) (?:i|we)|lets|i want to|id like to|i would like to|(?:im|i am) ready to) /,'')
  return goal!==trip&&(
    /^ride(?: (?:on )?(?:momo|the crab))?(?: with you)?$/.test(goal)||
    /^(?:get|have|take|go for) (?:a|another) (?:ride|lift)(?: with you| on momo)?$/.test(goal))
}

// Opening the invitation and walking to the steps are reversible. Asking
// where to climb in must never be a signal to get Momo moving at the helm.
function wantsToBoard(line:string){
  const goal=line.replace(/^(?:(?:can|could|may) (?:i|we)|lets|i want to|id like to|i would like to|(?:im|i am) ready to|let me) /,'')
  return /^(?:(?:go|get|hop|climb) (?:in|into|inside|on|onto|aboard)|board) (?:momo|the crab|(?:the |her |momos )?cabin)(?: now)?$/.test(goal)
}

function sharesName(line:string){
  return /^i found (?:a|her|the) name(?: (?:its |it was )?yui)?$/.test(line)||
    /^(?:her|my (?:best )?friends) name (?:is|was) yui$/.test(line)||
    /^(?:i want to|id like to|let me) tell you about yui$/.test(line)||
    /^(?:it was|its) yui$/.test(line)||
    /^yui (?:is|was) (?:my (?:best )?friend|your ancestor)$/.test(line)||
    /^yui left (?:the|that) (?:red )?handprint$/.test(line)
}

export function residentRequest(id:number,greeting:string,choices:readonly string[],message:string):number|undefined{
  if(!choices.length||!message.trim()||message.length>256)return
  const offered=choices.map(words)
  function pick(...labels:string[]){
    for(const label of labels){
      const index=offered.indexOf(label)
      if(index>=0)return index
    }
  }
  const name=havenNames[id]?.toLowerCase()
  if(!name||/(?:^|[\s,])['‘’]/.test(message))return
  const raw=words(message)
  const line=raw.replace(new RegExp('^(?:(?:hey|hi) )?'+name+' '),'')
    .replace(new RegExp(' '+name+'$'),'').replace(/^please | please$/g,'')
  const statement=!message.normalize('NFKC').includes('?')
  // A spoken label acts just like its button, even on a neighbour’s page.
  // Keep disclosures and travel with their actor-specific guards below. A
  // questioning tone cannot turn testimony into a new fact about the player.
  const exact=pick(raw,line)
  if(exact!==undefined){
    const label=offered[exact]
    const guarded=/^(?:take me to haven|show me the way|lead on|lets ride|ride to haven|give me a moment|not yet|i found a name|more about yui|yui kept watch too|yui mended my buckle)$/
    if(!guarded.test(label)&&(statement||choices[exact].endsWith('?')))return exact
  }
  if(id===2||id>3)return
  if(id===1){
    if(statement&&/^yui (?:also )?(?:kept watch|stood watch|was on watch)(?: too| as well)?$/.test(line))
      return pick('yui kept watch too')
    // Isao's first line can be the same with either state of the chart.
    // His two authored answers differ in how much they give away.
    if(/^who(?:(?:s| is) (?:still )?(?:overdue|missing|late)| are you (?:waiting|watching) for)$/.test(line))
      return pick('whos overdue','the bells on the chart')
    if(/^(?:the bells on the chart|what(?:s| is) the (?:bell order|order of the bells)|what order (?:do|should) i ring (?:the )?bells)$/.test(line))
      return pick('the bells on the chart','whos overdue')
    return
  }
  if(id===3){
    if(statement&&/^yui (?:fixed|mended|repaired|stitched|sewed) (?:my|this|the) (?:(?:life )?jacket )?buckle$/.test(line))
      return pick('yui mended my buckle')
    return
  }

  // A question about Yui is not permission to tell Nao the family secret.
  if(statement&&sharesName(line))
    return pick('i found a name','more about yui')
  if(/^(?:more about yui|(?:can we|lets) talk (?:more )?about yui)$/.test(line))
    return pick('more about yui')
  if(/^(?:can we talk first|lets talk first)$/.test(line))return pick('can we talk first')
  if(/^(?:(?:do )?you (?:know|recognize|recognise) (?:this|my) (?:life ?)?jacket|does (?:this|my) (?:life ?)?jacket look familiar)$/.test(line))
    return pick('you know this jacket','about grans drawings')
  if(/^(?:tell me (?:more )?)?about (?:your )?grans drawings$/.test(line))
    return pick('about grans drawings')

  const prompt=words(greeting)
  const firstOffer=/\b(?:i can give you a ride to haven on momo|would you like a ride into haven)$/.test(prompt)
  // A player may reassure Nao and ask for the ride together.
  // Consume only a complete reassurance, never a bare “no” or “not yet”.
  const response=firstOffer?line.replace(/^(?:no )?(?:im|i am) (?:fine|ok|okay|alright|all right|not hurt)[.! ]+(?:and )?(?:please )?/,''):line
  const command=response.replace(/^(?:yes|yeah|ok|okay|sure|alright) (?:please )?/,'')
  const request=command.replace(/^(?:can|could|will|would) you (?:please )?/,'')
  const lesson=request.replace(/^(?:teach me (?:how )?to|(?:show|tell) me how to|i want to learn (?:how )?to|how (?:do|can) (?:i|you)) /,'')
  if(lesson!==request&&/^(?:steer|drive|guide|ride)(?: momo| her| the crab)?$/.test(lesson))
    return pick('how do you steer','take me to haven','show me the way')

  if((statement||request!==command)&&/^(?:go (?:to|back to) momo|(?:take|lead|bring) me to momo|(?:go |start )?(?:drive|steer) momo)(?: now)?$/.test(request))
    return pick('take me to haven','show me the way')
  if(wantsToBoard(request)){
    if(!statement&&request===command&&!/^(?:can|could|may) (?:i|we) /.test(command))return
    if(/^(?:lets )?(?:get|hop|climb|board) /.test(command))return pick('take me to haven','show me the way','lead on')
    return pick('take me to haven','show me the way')
  }
  if(wantsRide(command,request)){
    // Permission to board is not permission to depart. A direct request
    // to Nao ("take me to Haven") still works at every step.
    if(/^(?:can|could|may) (?:i|we) /.test(command))
      return pick('take me to haven','show me the way','lets ride')
    if(!statement&&request===command)return
    return pick('take me to haven','show me the way','lead on','lets ride','ride to haven')
  }
  if((statement||request!==command)&&/^(?:lead (?:on|the way)|show me the way(?: to momo)?|ill follow(?: you)?|i will follow(?: you)?)$/.test(request))
    return pick('lead on','show me the way','take me to haven')

  // Only the current Nao invitation can give a short answer its meaning.
  // Older greetings asked whether the visitor was hurt.
  if(!statement)return
  const boarding=/^follow me to her tail\b/.test(prompt)
  const helm=prompt==='ready'||prompt.startsWith('come up beside me.')&&prompt.endsWith(' ready')
  if(/^(?:no(?: thanks| thank you)?|not yet|(?:im|i am) not ready(?: yet)?|give me a moment)$/.test(line))
    return boarding?pick('give me a moment'):helm?pick('not yet'):undefined
  const go=/^(?:lets go|go ahead|(?:im |i am )?ready(?: to go)?)(?: now)?$/.test(command)
  if(go&&firstOffer)return pick('take me to haven')
  if(!prompt&&/^lets go(?: now)?$/.test(command))return pick('take me to haven','show me the way')
  if(!go&&!/^(?:yes|yeah|yep|sure|ok|okay|alright|absolutely|id love to|id like that)$/.test(command))return
  if(/\bwould you like (?:a|another) ride into haven$/.test(prompt))return pick('take me to haven')
  if(boarding)return pick('lead on')
  if(helm)return pick('ride to haven')
}
