import type {Vector3} from 'three'
import {clamp,mix} from './math.ts'

export const speechCredit = {
  author:'Binsarhills',
  title:'Mr. Balbeer speaking Bangani language',
  source:'https://commons.wikimedia.org/wiki/File:Mr._Balbeer_speaking_Bangani_language.webm',
  license:'https://creativecommons.org/licenses/by/4.0/',
  changes:'Measured and smoothed one right-hand phrase and head motion. Adapted the range, hand shapes and loop for standing characters.'
} as const

// Right wrist lift and width, head pitch and roll, hand opening.
// Percent of each measured range. See THIRD_PARTY.md.
const keys = [
  64,62,20,63,57,
  65,61,20,67,57,
  64,62,19,67,59,
  64,64,21,66,59,
  63,64,21,66,59,
  64,63,21,65,59,
  63,64,23,68,59,
  64,65,25,71,45,
  62,66,24,71,28,
  46,76,28,47,32,
  29,92,38,14,34,
  41,69,51,0,15,
  79,21,62,10,4,
  100,0,68,29,0,
  89,5,72,38,2,
  62,23,73,33,6,
  58,30,68,40,6,
  70,22,62,58,4,
  75,18,58,82,3,
  55,28,62,92,9,
  16,52,52,89,48,
  2,69,39,81,90,
  2,71,32,79,99,
  3,69,27,85,98,
  4,69,24,88,99,
  3,70,21,92,100,
  3,71,17,93,99,
  11,77,5,93,89,
  40,78,0,87,61,
  68,71,10,83,19,
  62,73,13,79,5,
  48,76,8,80,4,
  45,73,7,84,1,
  43,75,9,82,1,
  47,81,14,73,23,
  61,82,23,54,60,
  64,80,33,39,54,
  44,85,42,40,68,
  27,89,45,49,93,
  24,89,45,44,94,
  22,89,46,44,94,
  22,90,45,48,95,
  22,92,46,57,95,
  22,93,49,69,94,
  22,95,46,71,94,
  20,99,38,70,91,
  27,97,22,65,62,
  51,90,12,58,31,
  70,80,22,44,25,
  73,74,49,20,19,
  67,74,76,10,17,
  55,75,94,19,16,
  33,76,100,29,15,
  17,75,95,35,24,
  16,75,86,34,26,
  16,78,81,31,26,
  17,81,78,36,29,
  16,85,69,41,30,
  15,90,48,43,29
]

// Keep the original four-frame spacing within the phrase. Allow two
// thirds of a second to settle between the last beat and the next one.
const count=keys.length/5, cycle=count+4
export const speechDuration=cycle/7.5

function sample(frame:number,channel:number){
  const i=Math.floor(frame),t=frame-i,u=1-t
  const key=(index:number)=>{
    const j=(index+cycle)%cycle
    if(j<count)return keys[5*j+channel]
    const x=(j-count+1)/5
    return mix(keys[5*(count-1)+channel],keys[channel],x*x*(3-2*x))
  }
  return (u**3*key(i-1)+(4-6*t*t+3*t**3)*key(i)+
    (4-6*u*u+3*u**3)*key(i+1)+t**3*key(i+2))/600
}

/** Use the resident's existing phase and speech envelope. The seated
 * speaker's posture and the resting hand do not drive the standing rig. */
export function speechTake(time:number,weight:number){
  if(!Number.isFinite(time)||!Number.isFinite(weight)||weight<=0)return
  const frame=(time%speechDuration+speechDuration)*7.5%cycle
  const lift=sample(frame,0),width=sample(frame,1),pitch=sample(frame,2)
  const tilt=sample(frame,3),open=sample(frame,4)
  const w=clamp(weight)
  return {
    credit:speechCredit,
    weight:w,
    nod:w*.104*(pitch-.4),
    lean:w*.028*(pitch-.4),
    roll:w*.054*(tilt-.58),
    turn:w*.048*(width-.65),
    lift,open,
    guide(base:Vector3,target:Vector3,pole:Vector3,arm:number){
      // Preserve the live shoulder and solve the elbow in 3D. The frontal
      // camera only measured height and width. Give the palm extra depth
      // when it opens and keep the sleeve outside the ribs on the way up.
      const side=.161-.236*width
      target.x=mix(target.x,base.x+arm*side,w)-arm*.084*Math.sin(w*Math.PI)
      target.y=mix(target.y,base.y+arm*(-.576+.366*lift),w)
      target.z=mix(target.z,base.z+arm*(.534+.125*open),w)
      pole.x=mix(pole.x,-.62-.26*width,w)
      pole.y=mix(pole.y,-.91,w)
      pole.z=mix(pole.z,-.53,w)
    }
  }
}
