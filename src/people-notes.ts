import {firstNeighbor,havenNames} from './haven-cast.ts'
import people from './haven-folk.json' with {type:'json'}
import {entry,folkHomes} from './folk-plan.ts'
import {homeSites} from './home-sites.ts'
import {EXPANSE} from './map.ts'
import type {Mark,Place} from './village-chart.ts'

// These are the traveller's impressions after a hello. Do not use a
// transcript here, or assume the player asked a follow-up question.
const notes:Record<string,string>={
  Nao:'She noticed my life jacket straight away. The way she speaks to Momo, they could have grown up together.',
  Isao:'His watch book goes everywhere with him. I wonder how many hands have turned those pages up at the light.',
  Rin:'She has an eye for the smallest leaves in the beds. Next time I pass the glasshouse, I’ll stop and look down.',
  Kei:'A sailmaker with a sailor’s ear. He could feel a bell through the boards beneath his feet.',
  Kinu:'She knew I was a stranger by my footsteps. I wonder how long it takes to learn a new pair.',
  Yohei:'He stopped counting knots to ask if anyone else might still be out there.',
  Haru:'She was expecting her son. I hope I’ll look less alarming when we next meet.',
  Sora:'He can take yarn to any door in the village. I suspect word of my arrival will go round with the next bundle.',
  Masa:'He looked my jacket over like an orange someone had picked too soon.',
  Ume:'She knows how everyone takes their marmalade. I like the idea of being asked.',
  Yori:'She’s thinking about what my scent will mean to a village of bees. One more place where I’m a stranger.',
  Sena:'She wanted to know about fish beyond the bay. I’d love to see one of them in shell on a hull.',
  Ryo:'He made a careful job of introducing himself. A boatbuilder with a firm belief in dry land.',
  Fumi:'She’s spent seventy-three years watching what the wind brings in. I seem to have surprised her.',
  Taku:'He knows every landing along the coast. I wish I could tell him how I missed them all.',
  Chika:'When she saw me, she thought of the boats still out at sea. I hope they can see her lights.',
  Jiro:'He saw me first in a reflection. For a moment he thought I was two familiar faces laid over each other.',
  Asa:'Even in the shock of meeting a stranger, she thought of the safety of her seed beds.',
  Jin:'He was ready to go out and measure the island again to find the house I must live in.',
  Mei:'She wanted to know what grows where I come from. I’ll have to remember what we planted in spring.',
  Shun:'The first thing he wanted to see was my hand. Somewhere in Haven there must be a cup to fit it.',
  Ami:'She tried to place me by the roof over my head. I suppose she knows each one by its tiles.',
  Gen:'He took one look at me and decided I’d been rowing all night. I felt as if I had.',
  Maki:'I was missing from her bread count. She offered to split her own loaf.',
  Kota:'He looked so relieved when he realised his memory was sound. He really had never seen me before.',
  Ena:'Of all the things she could have asked about home, she went straight for breakfast.',
  Riku:'His first concern was where a stranger might stand under a damaged tree.',
  Sumire:'She and her brothers had a game about meeting a stranger. I think I spoiled it for her.',
  Iori:'He wanted both heels as evidence. I wonder if any sand from the beach is still caught in the seams.',
  Yuna:'She wants to make room for home on her maps. I wish I could put my finger on the right stretch of sea.',
  Eiji:'The book trembled in his hands. He was afraid the pages would tear.',
  Tomo:'He thought somebody was playing a trick on his ears. I’d like to know how my voice sounds here.',
  Rei:'For a second I thought I’d cost her a bowl. I think we both held our breath until it was safe.',
  Ken:'He’d wager his best bronze that his father couldn’t put a name to my voice.',
  Minato:'He was thinking of the turtle. I wonder if I look as strange to her as I do to him.',
  Hana:'She wanted to match my arrival to a tide. I wish I’d thought to check the waterline when I woke.',
  Yuki:'She apologised for fussing. It must be a rare pleasure here to ask someone how they like their tea.',
  Goro:'He offered me an orange to buy himself a moment to think. I could have used a moment too.',
  Kaede:'She asked for just enough space to think. I know the feeling.',
  Akio:'He’s spent half his life watching the horizon. I slipped past his telescope somehow.'
}

const local:Record<string,{job:string,home:string,mark:Mark}>={
  Nao:{job:'Shell keeper',home:'The shell workshop near the wharf. Look for her beside Momo.',mark:'momo'},
  Isao:{job:'Beacon keeper',home:'The beacon north of the stone bridge.',mark:'bridge'},
  Rin:{job:'Nursery keeper',home:'The glasshouse beyond the arch at Spring Hall.',mark:'hall'},
  Kei:{job:'Sailmaker',home:'The sail loft uphill from the stone bridge.',mark:'bridge'}
}

// The west and east cottages face the long galleries across the lane.
function address(home:number){
  if(home>=12)return home===12?'The western cottage on the North bank.':'The eastern cottage on the North bank.'
  const floor=['Ground','Middle','Top'][home%3]
  const door=['first','second','third','fourth'][Math.floor(home/3)]
  return floor+' floor, '+door+' gallery from the west.'
}

// The visitor has learnt an address, not the resident's current location.
// Share the threshold with the house and distinguish stacked homes by floor.
export function homePin(id:number):Place{
  const name=havenNames[id],resident=people[id-firstNeighbor]
  if(!resident){
    const {x,z}=homeSites[id]
    return {id:'home',x:x+EXPANSE,z,label:name+'’s home',note:local[name].home}
  }
  const {home}=resident,{x,z}=entry[home],{level,site}=folkHomes[home]
  const route=site>=4?'The front door faces the lane.':[
    'Stay on the ground floor and follow the boards behind the stairs.',
    'Climb one flight from the street and turn onto the gallery.',
    'Climb one flight, cross the gallery and take the next stairs up.'
  ][level]
  return {id:'home',x,z,label:name+'’s home',note:address(home)+' '+route}
}

export function peopleNotes(met:readonly number[]){
  const ids=[...new Set(met)].filter(id=>Number.isInteger(id)&&id>=0&&id<havenNames.length)
  return ids.map(id=>{
    const name=havenNames[id],folk=people[id-firstNeighbor]
    const place=folk?{
      job:folk.job[0].toUpperCase()+folk.job.slice(1),home:address(folk.home),mark:'bank' as const
    }:local[name]
    const housemates=folk?ids.filter(i=>i!==id&&people[i-firstNeighbor]?.home===folk.home):[]
    return {id,name,...place,note:notes[name],housemates}
  })
}
