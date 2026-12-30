import type {KeyTrail} from './tide-key.ts'
import {sailNote} from './village-story-boat.ts'

// Read the same discoveries that drive the world. No shadow inventory,
// second progress counter or migration when a different voyage is loaded.
export type Recollection={
  voyage:{met:number,personal:boolean,note:boolean,shared?:boolean}
  chimed:boolean
  tide:ReturnType<KeyTrail['record']>
  installed:boolean
  sail:boolean
  exposure:{day:boolean,night:boolean}
  light?:'day'|'night'|'between'
  nextLight?:'day'|'night'|'between'
  reunion?:boolean
  storm:boolean
}

export type Keepsake='jacket'|'chart'|'bells'|'key'|'leaf'|'sail'|'prints'|'lantern'
export type Memory={id:Keepsake,title:string,site:string,text:string,accent:string}

export function memories(s:Recollection){
  const leaves:Memory[]=[]
  const add=(id:Keepsake,title:string,site:string,text:string,accent:string)=>{
    leaves.push({id,title,site,text,accent})
  }
  const {voyage,tide,exposure:{day,night}}=s
  const reunited=s.reunion&&s.chimed&&s.installed&&s.sail&&day&&night
  add('jacket','My life jacket','Shell Beach',reunited?
    'Yui mended my buckle this morning. Both stitches fit under my thumb. I keep touching them to make sure they’re still there.':
    voyage.personal?'Nao’s gran used to draw jackets like mine. Nao recognised the orange. She even knew about the two blue stitches by the buckle.':
    voyage.met?'Nao looked twice at my life jacket. I checked the front for a tear. Only later did it occur to me that she might have recognised it.':
    'A lily caught in the strap when I woke up. The buckle held. Two blue stitches done in a hurry this morning, and they held.',
    reunited?'Two blue stitches.':'Still wet with salt')
  if(voyage.note)add('chart','A folded chart','Momo’s cabin',
    'Nao asked Momo to call if Kei made it through the mist. On the back she drew the bells in order. A wave, a wing, then the sun.',
    'Water, then wing, then light.')
  if(s.chimed)add('bells','Three bells','Windfall shrine',
    'I could still feel the low one in my palm when the last note rang out. For a moment it sounded as if the whole square had drawn breath.',
    'Wave, wing, sun.')
  if(tide==='key'||tide==='unlocked'||tide==='leaf')add('key','The acorn key','Haven wharf',
    'The first gold wings appeared after dark. The turtle dipped her whole head under the lights and came up with a little brass acorn.',
    tide==='key'?'It fits Latchback’s lock in Sunfold.':tide==='unlocked'?'The door opened. A green leaf on a hook.':'It turned with the softest click.')
  if(tide==='leaf')add('leaf','A leaf of jade','Sunfold',
    'A brass thread runs through the leaf. On the map beneath it, a pencil line joins the little boat to the pool where I woke up. A storm over the lilies.',
    s.installed?'Fitted beside the violet leaf.':'It fits the little boat on the terrace.')
  if(s.sail)add('sail','The smallest hand','First Boat',
    reunited&&voyage.shared?'I told Nao the name under the red hand. As a child she used to fit her fingers inside Yui’s print and wonder whose hand it was.':
    reunited?'The red hand belongs to Yui. Nao’s gran traced their family all the way back to that palm. I put my hand against it.':
    'Three hands pressed into the cloth. Two blue stitches beside the red one, just like the repair on my jacket. The last star’s ring is unfinished.',
    `“${sailNote.join(' ')}”`)
  if(day||night)add('prints',day&&night?'Two exposures':day?'In sunlight':'By moonlight','Brass camera',
    day&&night?'Dozens of footprints follow the wolf inland. None lead back to sea. Two stars are circled on the glass. The third ring is worn thin.':
    day?'The boat lies empty on the sand. The sun caught the torn sail. I wonder what the same plate would catch by moonlight.':
    'A pale wolf on the sand. Silver tracks appeared where the moon hit the glass. I left the plate in the camera for one more picture.',
    day&&night?'The tracks lead to a lantern.':
    s.light===(day?'night':'day')?day?'Catch the moon on the same glass.':'Catch the sun on the same glass.':
    s.nextLight===(day?'night':'day')?'Wait at the camera for the light to change.':
    day?'Ask the wolf for moonlight.':'Ask the wolf for dawn.')
  if(reunited||s.storm)add('lantern','The last light','Watch lantern',
    reunited?'Yui and the fleet landed here nearly two thousand years ago. Haven is full of their descendants. Nao is one of hers. My best friend never saw all three stars meet.':
    'Three stars settled inside three gold rings. When I pulled the brass ring, the wind came racing up the hill from the sea.',
    s.storm?'Back to the pool among the lilies.':'The brass ring calls the storm.')
  return leaves
}
