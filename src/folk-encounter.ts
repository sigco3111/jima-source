import people from './haven-folk.json' with {type:'json'}
import stories from './folk-stories.json' with {type:'json'}
import {hallLines} from './folk-hall.ts'
import {firstNeighbor} from './haven-cast.ts'
import type {Arrival} from './arrival-news.ts'
import type {Speech} from './voices.ts'

// A meeting in someone's room or in Spring Hall has its own subject.
// Visiting either of these places must not consume the next street story.
export function folkEncounter(i:number,seen:Uint8Array,inHall:boolean,activity:string){
  const person=people[i]
  if(inHall)return hallLines[person.job]
  if(activity==='rest')return stories[i].home
  const story=seen[i]===1?stories[i].returning:stories[i]
  seen[i]^=1
  return story
}

// Showing a page records the speaker in the journal. Sample that record
// first, then wait for the visitor to stay before taking a street story.
// A free conversation or a goodbye can end the encounter on either page.
export function folkConversation(i:number,seen:Uint8Array,inHall:boolean,activity:string,
    introduced:(resident:number)=>boolean,show:(speech:Speech)=>void,
    arrival?:(resident:number)=>Arrival,tellArrival?:(resident:number)=>void){
  const speaker=people[i].name,resident=firstNeighbor+i
  function story(){
    const s=folkEncounter(i,seen,inHall,activity)
    show({speaker,resident,text:s.greeting,choices:[s.question,'See you later.'],select:choice=>{
      if(choice===0)show({speaker,resident,text:s.answer,choices:[s.close],select:()=>{}})
    }})
  }
  if(introduced(resident))return story()
  const first=stories[i].first
  const text=arrival?.(resident)==='heard'?first.heard:first.greeting
  show({speaker,resident,text,choices:[first.reply,first.leave],select:choice=>{
    if(choice!==0)return
    // Only a spoken account is testimony. Reading an offered choice or
    // hearing someone else's version never upgrades a rumour to certainty.
    if(first.tellsArrival)tellArrival?.(resident)
    story()
  }})
}

// Keep a contextual line through the switch to free conversation. Otherwise
// a keeper who has just turned in will invite the visitor back to the wharf.
export function invitation(i:number,line:string){
  const story=stories[i]
  if(!story)return line
  if(line===story.greeting||line===story.returning.greeting)return story.invite
  return line
}
