import {firstNeighbor,havenNames} from './haven-cast.ts'
import {withinEarshot} from './folk-action.ts'
import type {Boundaries} from './walk.ts'

export type Arrival='unknown'|'found'|'heard'|'told'
type Account={arrival:Arrival,source?:number,withheld?:boolean}
type Walker={x:number,y:number,z:number,visible:boolean,pace:number,role?:string,partner?:number|'visitor',talking?:boolean}

// The only public fact is the wash-up. No guess about a vessel, voyage,
// companion or cause can be made true by a player or a generated reply.
const account=/^(?:(?:yes|yeah|well|actually|no|so|honestly|please remember|remember|as i said|just between us|between us|don['’]?t tell anyone|keep (?:this|it) (?:a secret|to yourself))[, ]+)*(?:i (?:(?:was|got|have been|had been) )?(?:washed (?:up|ashore)|(?:swept|brought|carried) ashore)|(?:the )?(?:sea|tide|waves?|current|ocean|water) (?:washed|swept|carried|brought) me (?:up|ashore|here|(?:on|onto|to) (?:the |this )?(?:beach|shore|island|coast|sand)))\b|(?:파도|바다|물결|조수)에 ?(?:밀려|떠밀려|휩쓸려)|떠밀려 ?(?:왔|닿았)|해변에 ?(?:닿았|떠밀려)|배가 ?(?:침몰|난파)|난파했/i
const confidential=/\b(?:(?:don['’]?t|do not|never|won['’]?t) (?:tell|share|repeat|mention|spread)|keep (?:this|it|that) (?:a secret|quiet|private|to yourself|between us)|between us|in confidence)\b|(?:말하지|말 ?마|비밀로|비밀이야|숨겨|아무한테도)/i
export function washUp(message:string){
  const words=message.normalize('NFKC').trim().replace(/\s+/g,' ')
  if(/[?"“”]|\b(?:if|suppose|imagine|pretend|maybe|perhaps|wish|unlikely|might|hypothetically|doubt|was joking)\b/i.test(words))return false
  if(/\bwashed up (?:the )?(?:dishes|plates|cups|pots|bowls|(?:for|before|after) (?:supper|breakfast|dinner|lunch))\b/i.test(words))return false
  return words.split(/[.!;]+/).some(sentence=>account.test(sentence.trim()))
}

export function arrivalNews(count=havenNames.length){
  // These transient counters measure one uninterrupted exchange. Loading
  // a game never completes an abandoned encounter or advances the clock.
  const promise=new Uint8Array(count)
  const delay=new Float32Array(count)
  const contact=new Float32Array(count*count)
  let elapsed=0
  const reports:Account[]=Array.from({length:count},()=>({arrival:'unknown'}))
  function restore(data?:unknown){
    elapsed=0
    contact.fill(0)
    delay.fill(0)
    promise.fill(0)
    for(let i=0;i<count;i++){
      const r=Array.isArray(data)?data[i]:undefined
      const from=r?.source
      const hearsay=r?.arrival==='heard'&&Number.isInteger(from)&&from>=0&&from<count&&from!==i&&havenNames[from]
      reports[i]=hearsay?{arrival:'heard',source:from}:
        r?.arrival==='told'||(i===0&&r?.arrival==='found')?{arrival:r.arrival}:{arrival:'unknown'}
      if(r?.withheld===true&&reports[i].arrival!=='unknown')reports[i].withheld=true
      if(reports[i].arrival!=='unknown')delay[i]=4
    }
  }
  const arrival=(i:number)=>reports[i]?.arrival??'unknown'
  function record(i:number){return arrival(i)==='unknown'?{}:{...reports[i]}}
  function context(i:number){
    const source=reports[i]?.source
    return {arrival:arrival(i),...(source!==undefined?{source:havenNames[source]}:{})}
  }
  function found(){
    // Nao meets a soaked stranger. She never witnessed the landing.
    if(reports[0]?.arrival==='unknown'){reports[0]={arrival:'found'};delay[0]=4}
  }
  function tell(i:number){
    if(!reports[i])return
    reports[i]={arrival:'told',...(reports[i].withheld?{withheld:true}:{})}
    delay[i]=6
  }
  function hear(i:number,message:string){
    if(washUp(message))tell(i)
    if(confidential.test(message))promise[i]=1
    if(arrival(i)!=='unknown'&&promise[i])reports[i].withheld=true
  }
  function forget(i:number){
    promise[i]=0
    if(arrival(i)==='told')reports[i]={arrival:'unknown'}
  }
  function tick(dt:number,walkers:readonly Walker[],bounds:Boundaries){
    if(!(dt>0)||!Number.isFinite(dt))return
    // The clock comes from play, never wall time. A quarter-second survey
    // keeps the line checks away from the render loop's hot path.
    elapsed+=Math.min(.25,dt)
    if(elapsed<.25-1e-8)return
    const step=elapsed
    elapsed=0
    for(let i=0;i<count;i++)delay[i]=Math.max(0,delay[i]-step)
    for(let i=0;i<count;i++){
      const a=walkers[i]
      if(arrival(i)==='unknown'||reports[i].withheld||delay[i]>0||!a?.visible||a.role==='rest'||a.partner==='visitor'){
        contact.fill(0,i*count,(i+1)*count)
        continue
      }
      for(let j=0;j<count;j++){
        const b=walkers[j],key=i*count+j
        const was=contact[key]
        contact[key]=0
        if(arrival(j)!=='unknown'||!b?.visible||b.role==='rest'||b.partner==='visitor'||Math.abs(b.y-a.y)>.65)continue
        const paired=a.partner===j-firstNeighbor&&b.partner===i-firstNeighbor
        const d=(b.x-a.x)**2+(b.z-a.z)**2
        if(d>(paired?2.9:2.22)**2||d<.35**2)continue
        if(!paired&&(a.partner!==undefined||b.partner!==undefined||Math.min(a.pace,b.pace)>.28))continue
        if(!withinEarshot(bounds,{x:a.x,y:a.y+1.485,z:a.z},b,1.32))continue
        contact[key]=was+step
        if(contact[key]<(paired?1.25:2.25)||paired&&!a.talking)continue
        reports[j]={arrival:'heard',source:i}
        // One listener per exchange. No same-tick chain reaction.
        delay[j]=12
        delay[i]=8
        contact.fill(0,i*count,(i+1)*count)
        break
      }
    }
  }
  return {arrival,record,context,restore,found,tell,hear,forget,tick,leave(i:number){promise[i]=0}}
}
