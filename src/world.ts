import type {Costume} from './cast-buffer.ts'
import type {Look} from './recipe.ts'
import type { BufferGeometry, Group, Object3D, Vector3, PerspectiveCamera } from 'three'

export type Cue = 'chime' | 'pet' | 'seed' | 'hatch' | 'flutter' | 'call' | 'splash' | 'wake' | 'sleep' | 'yawn' | 'burble' | 'howl'
// The optional pose clock is for drawing only. Keep simulation, player
// responses and travelling roots on time/dt, even during a repeated pose.
export type Update = (time: number, dt: number, eye: Vector3, poseTime?: number, poseDt?: number) => void
export interface Action {
  conversation?: boolean // require E, the touch action or a controller button
  species?:import('./sightings.ts').Species
  label?: string // concise interaction text for the field guide
  anchor: Object3D // points at the target in world space via getWorldPosition()
  radius: number // approximate target radius in meters
  reach: number // max eye to center distance
  use: () => void
  focus?: (focused: boolean) => void
  enabled?: () => boolean
}
export interface World {
  renderHeight?:()=>number
  spot?:(animal:import('./sightings.ts').Swimmer,position:Vector3)=>void
  portraitMask?:()=>BufferGeometry
  fitting?:(look:Look)=>Costume|undefined
  reduced?:()=>boolean
  root: Group
  camera: PerspectiveCamera
  ground: (x:number,z:number)=>number
  path: (x:number,z:number)=>number // centerline distance in meters
  clear: (x:number,z:number,radius:number)=>boolean // no trees, rocks or house, above sea
  rock: (x:number,z:number,radius:number)=>boolean // true if intersects rock
  addAction: (action:Action)=>void
  sound: (cue:Cue, position?:Vector3)=>void // world position
}
// All modules return a frame callback. Simulation uses meters, seconds, Y up.
// One contiguous island spans approximately 146 m west to east in this prototype.
// Water y=0. See map.ts for POOL, the beach START and the moving GUARD / HOME frames.
// Use THREE.MeshLambertMaterial for shaded objects. Pipeline adds toon shading, painted
// variation, and atmospheric perspective automatically. Colors specified with sRGB hex.
// THREE.MeshBasicMaterial for glowing details. No tonemapping. Keep draws low and batch
// within modules, deterministic RNG only. Never change renderer or global state.
