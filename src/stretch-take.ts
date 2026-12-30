import {clamp,mix,smooth} from './math.ts'
import type {Vector3} from 'three'

export const stretchCredit = {
  author:'FitnessScape',
  title:'Half Rack Workout (shoulder press excerpt)',
  original:'https://www.youtube.com/watch?v=0I6q9NqK9tM',
  source:'https://commons.wikimedia.org/wiki/File:Shoulder_press_-_exercise_demonstration_video.webm',
  license:'https://creativecommons.org/licenses/by/3.0/',
  changes:'Measured one arm and smoothed its timing. Mirrored and adapted for a two-handed stretch.'
} as const

// Wrist height and width, elbow width, shoulder lift. Thousandths of
// each channel's observed range, fitted by the animation pipeline.
const keys = [
  59,864,915,29,
  197,868,966,31,
  402,717,929,84,
  557,532,816,244,
  681,370,640,380,
  792,215,450,505,
  895,97,294,678,
  981,0,79,874,
  1000,8,0,950,
  978,55,36,1000,
  983,102,56,974,
  990,104,74,934,
  972,138,139,935,
  941,182,241,900,
  875,317,392,822,
  778,433,542,713,
  673,625,729,538,
  592,744,828,361,
  487,759,887,247,
  352,839,935,193,
  220,1000,1000,140,
  87,946,953,59,
  0,873,910,0
]

// Uniform cubic B-spline. Repeat the end keys into the transition so
// slowing to a stop leaves both velocity and acceleration continuous.
function sample(frame:number,channel:number){
  const i=Math.floor(frame), t=frame-i, u=1-t
  const key=(j:number)=>keys[4*clamp(j,0,keys.length/4-1)+channel]
  return (u**3*key(i-1)+(4-6*t*t+3*t**3)*key(i)+
    (4-6*u*u+3*u**3)*key(i+1)+t**3*key(i+2))/6000
}

export const stretchDuration=5.5

/** One relaxed reach, including the entry from idle and a quiet tail.
 * The scene may fade the gesture out early as a visitor approaches. */
export function stretchTake(age:number,reduced=false,influence=1){
  if(!Number.isFinite(age)||!Number.isFinite(influence)||age<0||age>stretchDuration)return
  const weight=smooth(0,1.18,age)*smooth(5.18,3.75,age)*clamp(influence)
  if(!weight)return
  const frame=(age-1)*7.5
  const lift=sample(frame,0),wide=sample(frame,1),flare=sample(frame,2),shrug=sample(frame,3)
  const effort=weight*(reduced?.36:1)
  return {
    credit:stretchCredit,
    weight,
    rise:effort*shrug,
    roll:weight*(.49+1.06*lift),
    fan:.15+.38*lift,
    guide(s:number,base:Vector3,target:Vector3,pole:Vector3,length:number){
      // Keep the outside elbow clear of the ribs and take the hands
      // forward through the transition before extending up over the ears.
      const arc=Math.sin(Math.PI*weight)
      base.y+=length*effort*(.025+.064*shrug)
      const side=reduced?.32+.11*wide:.197+.229*wide
      const forward=reduced?.43:.425-.286*lift
      target.x=mix(target.x,base.x+s*length*side,weight)+s*length*.135*arc
      target.y=mix(target.y,base.y+length*(reduced?-.25+.42*lift:.116+.912*lift),weight)
      target.z=mix(target.z,base.z+length*forward,weight)+length*.275*arc
      pole.x=mix(pole.x,s*(.71+.436*flare),weight)
      pole.y=mix(pole.y,-.94,weight)
      pole.z=mix(pole.z,-.38-.25*flare,weight)
    }
  }
}
export type StretchGesture=NonNullable<ReturnType<typeof stretchTake>>
