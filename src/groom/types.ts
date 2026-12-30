/** Stormhair portrait coordinates in millimetres. +Y is up and +Z faces the camera. */
export type GroomPoint = [number, number, number]
export type GroomZone = 'fringe' | 'left' | 'right' | 'back' | 'crown'

export interface GroomGuide {
  points: GroomPoint[]        // root to tip
  width: number               // largest half-width in mm
  thickness: number           // largest half-depth in mm
  face: GroomPoint            // root normal, side = tangent × face
  twist: number               // final unwrapped roll in radians
  bias: number                // widest station as a fraction of arc length
  color: number               // representative packed sRGB 0xRRGGBB
  chain: number               // index into chains, or -1 for unbound
  widths: number[]            // one half-width per station in mm
  rolls: number[]             // radians around tangent from parallel transport, starts at zero
  colors: number[]            // one packed sRGB 0xRRGGBB per station
}

export interface GroomGroup {
  zone: GroomZone             // left is negative X
  guides: GroomGuide[]
}

export interface GroomChain {
  points: GroomPoint[]
  stiffness: number
  drag: number
  gravity: number
}

export interface GroomData {
  version: 1
  groups: GroomGroup[]
  chains: GroomChain[]
}
