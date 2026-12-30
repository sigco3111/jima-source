import {hallFrame,hallPlan,hallStart,springLanding} from './hall-stairs.ts'
import {ground} from './map.ts'

// Behind the public arch two people can work together without blocking
// either door. One faces the open folio, the other looks over the square.
const {flight,end,top,turn,angle}=hallPlan
function at(u:number,v:number,y=springLanding.y){
  const [x,z]=hallFrame.global(u,v)
  return {x,y,z}
}
// Follow the inside rail so a player can pass along the centre of the stair.
const lane=flight+.402
export const stairFoot=at(lane,end+.75)
export function hallVisit(job:string){
  const desk=job==='map painter'||job==='tide recorder'||job==='lamp warden'
  if(!desk&&job!=='bookbinder'&&job!=='coastal pilot'&&job!=='glass cutter')return
  const entry={...stairFoot}
  entry.y=ground(entry.x,entry.z)
  const post=desk?{...at(1.268,-1.36),yaw:angle+Math.PI/2}:{...at(-.51,.68),yaw:angle}
  const route=[entry,at(lane,end,hallStart()),at(lane,top),at(lane,turn-.39),at(desk?0:-.22,turn-.39)]
  if(!desk)route.push(at(-.22,.41))
  route.push(post)
  return {desk,route,post}
}

export const hallLines:Record<string,{greeting:string,question:string,answer:string,close:string}>={
  'map painter':{
    greeting:'Hold this corner for me? The whole coast keeps curling up.',
    question:'Did you draw it from here?',
    answer:'From the window, and from a boat. You need both to know where a reef ends.',
    close:'I’ll hold this side steady.'
  },
  bookbinder:{
    greeting:'Two more minutes in this breeze and I can close the book.',
    question:'Why out here?',
    answer:'The glue dries flat. Down on the street every passing cart sprinkles a little grit between the pages.',
    close:'I’ll let the breeze through.'
  },
  'tide recorder':{
    greeting:'See these two rows? One is my tide watch. One is the turtle’s.',
    question:'How does she mark a tide?',
    answer:'One knock on the wharf with the end of her beak. If she’s early I come back here and check the moon tables.',
    close:'I’ll listen for her knock.'
  },
  'coastal pilot':{
    greeting:'I can see the colour change in the channel from here.',
    question:'What do you look for?',
    answer:'A green seam in the blue. It moves a little every tide. I call down when it’s safe to leave.',
    close:'I’ll look for the green.'
  },
  'lamp warden':{
    greeting:'I’m counting the panes we’ll need before dusk.',
    question:'Are any missing?',
    answer:'Just one. A gull mistook its reflection for company. I’ve asked Jiro to cut a little star into the next one.',
    close:'I hope the gull spots it.'
  },
  'glass cutter':{
    greeting:'I’m looking for the patch of sunlight that hits the arch at noon.',
    question:'What will you put there?',
    answer:'A little piece of amber glass. With any luck there’ll be a golden fish on the ground when people walk through.',
    close:'I’ll look down at noon.'
  }
}
