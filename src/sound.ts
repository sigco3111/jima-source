import { Vector3, type PerspectiveCamera } from 'three'
import type { Cue } from './world.ts'
import {ScoreTravel} from './score-map.ts'
import { prepareFirstLight, type FirstLight, type ScoreZone } from './first-light.ts'
import { TitleSong } from './title-song.ts'
import { Valley } from './foley.ts'
import { WildSound } from './acoustics.ts'
import { skyPhase } from './atmosphere.ts'
import { coast } from './map.ts'
import { smooth } from './math.ts'
import { DistrictSound, hallAt, type Hearth } from './district-sound.ts'

type Surface = 'wood' | 'sand' | 'grass'
type Trigger = Cue | 'foot' | 'guardian'

// Independent, repeatable variations. Audio never advances the island's seed.
function variations(seed: number) {
  return () => {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0
    return seed / 4294967296
  }
}

function gain(c: AudioContext, out: AudioNode, level: number) {
  const node = c.createGain()
  node.gain.value = level
  node.connect(out)
  return node
}

const boundedLevel=(value:number)=>Number.isFinite(value)?Math.min(1,Math.max(0,value)):0

// Preserve the instantaneous level when a second adjustment interrupts
// the first. A zero slider must settle at real silence, including after
// a quick drag back up through the scheduled mute point.
function adjust(node:GainNode,value:number,response:number){
  const g=node.gain,now=node.context.currentTime
  if(g.cancelAndHoldAtTime)g.cancelAndHoldAtTime(now)
  else g.cancelScheduledValues(now)
  g.setTargetAtTime(value,now,value?response:.012)
  if(!value)g.setValueAtTime(0,now+.1)
}

function band(c: AudioContext, hz: number, q: number) {
  const filter = c.createBiquadFilter()
  filter.type = 'bandpass'
  filter.frequency.value = hz
  filter.Q.value = q
  return filter
}

// One mono noise tile feeds the breakers, leaves, footsteps and short bursts.
// Only the excitation loops. Filters keep running across the wrap, each fed
// at a different rate, so the swells need no stitched or streamed audio.
class Mix {
  readonly master: GainNode
  readonly setting: GainNode
  readonly wild: WildSound
  readonly valley: Valley
  readonly air: BiquadFilterNode
  readonly effects: GainNode
  readonly reflection: GainNode
  readonly tile: AudioBuffer
  readonly wash: { body: GainNode, foam: GainNode, wind: GainNode, leaves: GainNode,
    rumble: AudioParam, spray: AudioParam, pan: AudioParam }[]
  readonly random = variations(0x73707279)

  constructor(readonly c: AudioContext) {
    // Gentle peak control at the sum. The interior and exterior take
    // independent routes to the master, so the news never gets muffled.
    const safety=c.createDynamicsCompressor()
    safety.threshold.value=-10
    safety.knee.value=6
    safety.ratio.value=8
    safety.attack.value=.003
    safety.release.value=.135
    safety.connect(c.destination)
    this.master = gain(c, safety, 0)
    this.setting = gain(c, this.master, 1)
    this.wild = new WildSound(c,this.master,this.setting)
    this.valley = new Valley(c,this.setting)
    this.effects = gain(c, this.setting, 1)
    this.air = c.createBiquadFilter()
    this.air.type = 'lowpass'
    this.air.frequency.value = 8300
    this.air.Q.value = -3
    this.air.connect(this.setting)

    // A pair of short, dark, non-recurring reflections gives the hut depth.
    this.reflection = gain(c, this.setting, 0.04)
    for (const dir of [-1, 1]) {
      const bounce = c.createDelay(0.1)
      bounce.delayTime.value = dir < 0 ? 0.032 : 0.058
      const pan = c.createStereoPanner()
      pan.pan.value = dir * 0.64
      this.effects.connect(bounce).connect(band(c, 1140, 0.48)).connect(pan).connect(this.reflection)
    }

    this.tile = c.createBuffer(1, 131072, 32000)
    const data = this.tile.getChannelData(0)
    const white = variations(0x77617665)
    for (let i = 0; i < data.length; i++) data[i] = 2 * white() - 1
    this.wash = [-1, 1].map(dir => {
      const stereo = () => {
        const pan = c.createStereoPanner()
        pan.pan.value = 0.65 * dir
        pan.connect(this.air)
        return pan
      }
      const surf = stereo()
      const breeze = stereo()
      const layer = (filter: BiquadFilterNode, pan: StereoPannerNode) => {
        const volume = gain(c, pan, 0)
        const source = c.createBufferSource()
        source.buffer = this.tile
        source.loop = true
        source.playbackRate.value = 0.78 + this.random() * 0.44
        source.connect(filter).connect(volume)
        source.start(0, this.random() * this.tile.duration)
        return volume
      }
      const body = band(c, 225, 0.81)
      const foam = band(c, 1390, 0.95)
      return { body: layer(body, surf), foam: layer(foam, surf), pan: surf.pan,
        rumble: body.frequency, spray: foam.frequency,
        wind: layer(band(c, 142, 0.74), breeze), leaves: layer(band(c, 3850, 1.15), breeze) }
    })
  }

  ambience(t: number, shore: number, indoors: boolean, bearing: number) {
    const now = this.c.currentTime
    this.air.frequency.setTargetAtTime(indoors ? 740 : 8300, now, 0.22)
    this.reflection.gain.setTargetAtTime(indoors ? 0.21 : 0.04, now, 0.18)
    const sea = 0.28 + 0.72 * Math.min(1, Math.max(0, shore))
    const direction = bearing * sea
    const outside = indoors ? 0.34 : 1
    const tide = 1.14 * t + 0.67 * Math.sin(0.29 * t) + 0.31 * Math.sin(0.55 * t + 3)
    for (let i = 0; i < this.wash.length; i++) {
      const { body, foam, wind, leaves, rumble, spray, pan } = this.wash[i]
      const width = 0.65 - 0.28 * Math.abs(direction)
      pan.setTargetAtTime(width * (2 * i - 1) + 0.51 * direction, now, 0.12)
      const phase = tide + i * 0.56
      const gust = 0.5 + 0.3 * Math.sin(t * 0.63 + i) + 0.2 * Math.cos(t * 1.42 + 2 * i)
      // The low front arrives before the bright froth. A smaller ripple
      // follows as the water draws back, in a slightly different direction.
      const swell = 0.5 + 0.5 * Math.sin(phase)
      const crest = (0.5 + 0.5 * Math.sin(phase - 0.74)) ** 3
      const ebb = (0.5 + 0.5 * Math.cos(2 * phase - 1.6 * i - 2.7)) ** 4
      const fizz = 0.83 + 0.16 * Math.sin(t * 8.4 - i) + 0.11 * Math.sin(t * 13.7 + 3 * i)
      rumble.setTargetAtTime(151 + 135 * swell + 57 * ebb, now, 0.23)
      spray.setTargetAtTime(924 + 1210 * crest + 504 * ebb, now, 0.14)
      body.gain.setTargetAtTime(outside * sea * (0.073 + 0.077 * swell + 0.025 * ebb), now, 0.13)
      foam.gain.setTargetAtTime(outside * sea * (0.008 + 0.032 * crest + 0.015 * ebb) * fizz, now, 0.06)
      wind.gain.setTargetAtTime(outside * (0.024 + 0.025 * gust), now, 0.23)
      leaves.gain.setTargetAtTime(outside * (1.2 - sea) * (0.002 + 0.009 * gust ** 2), now, 0.11)
    }
  }
}

// A gesture shares a start time, stereo position and gain across its layers.
// Native Web Audio sources have a finite stop time and no JS update callbacks.
class Gesture {
  private readonly out: GainNode
  private readonly start: number
  private readonly pitch: number

  constructor(private mix: Mix, level: number, direction: number) {
    const c = mix.c
    const pan = c.createStereoPanner()
    pan.pan.value = Math.min(1, Math.max(-1, direction))
    pan.connect(mix.effects)
    this.out = gain(c, pan, level * (0.91 + mix.random() * 0.18))
    this.start = c.currentTime + 0.003
    this.pitch = 0.92 + mix.random() * 0.16
  }

  private envelope(at: number, length: number, level: number, attack: number) {
    const gate = gain(this.mix.c, this.out, 0)
    gate.gain.setValueAtTime(0, at)
    gate.gain.linearRampToValueAtTime(level, at + attack)
    gate.gain.exponentialRampToValueAtTime(level * 0.001, at + length)
    gate.gain.linearRampToValueAtTime(0, at + length + 0.003)
    return gate
  }

  // Rising and falling contours keep the calls soft, with a little quaver.
  voice(at: number, length: number, level: number, from: number, to = from,
        attack = 0.004, crest = from, quaver = false) {
    const node = this.mix.c.createOscillator()
    const begin = this.start + at
    node.frequency.setValueAtTime(from * this.pitch, begin)
    node.frequency.exponentialRampToValueAtTime(crest * this.pitch, begin + attack)
    node.frequency.exponentialRampToValueAtTime(to * this.pitch, begin + length * 0.76)
    if (quaver) {
      const curve = new Float32Array(64)
      for (let i = 0; i < curve.length; i++) {
        const t = i * length / (curve.length - 1)
        curve[i] = Math.sin(47 * t + Math.sin(t * 21)) * 51 + Math.sin(115 * t) * 13
      }
      node.detune.setValueCurveAtTime(curve, begin, length)
    }
    node.connect(this.envelope(begin, length, level, attack))
    node.start(begin)
    node.stop(begin + length + 0.004)
  }

  brush(at: number, length: number, level: number, hz: number, q = 0.95, attack = 0.008) {
    const c = this.mix.c
    const begin = this.start + at
    const noise = c.createBufferSource()
    noise.buffer = this.mix.tile
    noise.loop = true
    noise.connect(band(c, hz * this.pitch, q)).connect(this.envelope(begin, length, level, attack))
    noise.start(begin, this.mix.random() * this.mix.tile.duration)
    noise.stop(begin + length + 0.004)
  }

  shell(at: number, hz: number, level: number) {
    this.brush(at, 0.077, level * 0.56, 3200, 0.8, 0.002)
    this.voice(at, 1.78, level, hz)
    this.voice(at + 0.003, 1.29, level * 0.53, hz + 2.8)
    this.voice(at, 0.47, level * 0.26, hz * 2.56)
    this.voice(at, 0.24, level * 0.1, hz * 4.17)
  }

  chirr() {
    const f = 1180 + 460 * this.mix.random()
    this.brush(0, 0.32, 0.033, f, 4, 0.025)
    this.voice(0, 0.17, 0.039, f * 0.71, f * 0.54, 0.04, f)
    this.voice(0.117, 0.23, 0.028, f * 0.78, f * 1.15, 0.032, f * 0.63)
    this.voice(0.117, 0.19, 0.007, f * 1.56, f * 2.3, 0.032, f * 1.26)
  }

  foot(surface: Surface) {
    const roll = 0.8 + this.mix.random() * 0.54
    const weight = 0.85 + this.mix.random() * 0.3
    this.voice(0.003, 0.143 * roll, 0.04 * weight, 126, 63)
    this.brush(0, 0.125, 0.145 * weight, 204, 0.72)
    if (surface === 'wood') {
      this.brush(0, 0.081, 0.105, 1230 * roll, 0.65, 0.002)
      this.voice(0, 0.193, 0.035, 232 * roll, 224 * roll)
      this.voice(0, 0.127, 0.014, 507, 488)
      this.brush(0.048 * roll, 0.183, 0.077, 551 * weight, 1.08)
    } else {
      const grass = surface === 'grass'
      this.brush(0, 0.194, 0.086, (grass ? 680 : 441) * roll, 0.72, 0.016)
      this.brush(0.04 * roll, (grass ? 0.291 : 0.203) * weight,
        0.035 * roll, grass ? 3080 : 1580, 1.04, 0.037 * roll)
      for (let k = 0; k < 6; k++) {
        this.brush(this.mix.random() * 0.119 * roll, 0.041, 0.023 + 0.029 * this.mix.random(),
          (grass ? 2710 : 1050) + this.mix.random() * 1820, 1.96, 0.002)
      }
    }
  }

  // The timbers flex after the load changes. A few staggered grains imply
  // rubbing joints, with a hollow resonance transmitted through the floor.
  timber(at: number, level: number) {
    const hz = 292 + this.mix.random() * 120
    const strain = 0.62 + this.mix.random() * 0.92
    this.brush(at, 0.32, 0.114 * level, hz, 4.5, 0.011)
    this.voice(at + 0.004, 0.16, 0.006 * level, hz * 0.67, hz * 0.66)
    for (let i = 0; i < 6; i++) {
      const delay = i * (0.037 + 0.013 * this.mix.random()) * strain
      this.brush(at + delay, 0.102, 0.107 * level * this.mix.random(),
        hz * (2.36 - i * 0.18), 10, 0.003)
    }
  }

  heave(rise: boolean, indoors: boolean) {
    const strength = indoors ? 0.42 : 1
    this.brush(0, 1.67, strength * 0.126, rise ? 538 : 328, 1.72, rise ? 0.28 : 0.16)
    this.brush(0.21, 1.71, strength * 0.095, rise ? 977 : 700, 2.42, 0.33)
    this.brush(0.47, 1.47, strength * 0.167, rise ? 371 : 247, 1.46, 0.31)
    const hz = rise ? 125 : 108
    this.voice(0.32, 1.06, strength * 0.018, hz, hz * 0.73, 0.14, hz * 1.07, true)
    this.voice(0.35, 0.88, strength * 0.008, hz * 2, hz * 1.46, 0.12, hz * 2.14, true)
    this.timber(rise ? 0.96 : 0.55, indoors ? 1.32 : 0.85)
  }

  footfall(settle: boolean, indoors: boolean) {
    const weight = (settle ? 1.41 : 1) * (indoors ? 0.61 : 1) * (0.8 + this.mix.random() * 0.37)
    const roll = 0.75 + this.mix.random() * 0.55
    this.voice(0, 0.51, weight * 0.036, 98, 45, 0.038 * roll, 76)
    this.brush(0, 0.51 * roll, weight * 0.211, 161, 0.81, 0.045 * roll)
    // Smaller contact sounds trail the leading foot of each leg group.
    if (!indoors) {
      this.brush(0.023, 0.51, 0.063, 663, 1.1, 0.062 * roll)
      this.brush(0.12 * roll, 0.29, 0.036, 1370, 0.92, 0.027)
      this.brush(0.21 * roll, 0.26, 0.083, 295, 1.17, 0.024)
    }
    if (settle || indoors || this.mix.random() < 0.42) {
      this.timber(0.09 + this.mix.random() * 0.09, (indoors ? 0.91 : 0.54) * (settle ? 1.55 : 1))
    }
  }

  private howl() {
    const c = this.mix.c, start = this.start, span = 3.36
    // The throat opens at 20% of the six-second take. Air runs out
    // at 72%, then the last return from the cliffs follows the jaw down.
    const pressure = new Float32Array(512), pitch = new Float32Array(512)
    const aperture = new Float32Array(512), air = new Float32Array(512)
    const breakUp = new Float32Array(512)
    const random = variations(Math.round(this.pitch * 1e7))
    const phase = random() * 6.28
    let jitter = 0
    for (let i = 0; i < pitch.length; i++) {
      const t = span * i / (pitch.length - 1)
      const lift = smooth(.09, .71, t), ease = smooth(.75, 1.65, t)
      const trail = smooth(2.7, 3.26, t), shut = smooth(2.97, span, t)
      jitter = .77 * jitter + (random() - .5) * .92
      const tremor = Math.sin(25 * t + phase + .8 * Math.sin(8 * t))
      const bend = 266 + 192 * lift - 69 * ease + 7 * Math.sin(4.26 * t)
        - 131 * trail + 26 * smooth(.23,.35,t) - 34 * smooth(1.97,2.62,t)
      pitch[i] = this.pitch * (bend + (2.8 + 5 * trail) * tremor + 6.9 * jitter)
      pressure[i] = .119 * smooth(.02, .38, t) * (1 - shut) *
        (1 - .17 * ease - .28 * trail + .053 * tremor + .087 * jitter)
      aperture[i] = 1550 - 714 * lift + 74 * Math.sin(t * 5.1) + 310 * trail
      air[i] = smooth(0, .15, t) * (1 - shut) * (.048 - .032 * lift + .02 * trail)
      breakUp[i] = pressure[i] * (.11 + .6 * (1 - lift) + .49 * trail)
    }
    const call = gain(c, this.out, 1)
    const throat = c.createBiquadFilter()
    throat.type = 'lowpass'
    throat.Q.value = .38
    throat.frequency.setValueCurveAtTime(aperture, start, span)
    throat.connect(call)
    const breath = c.createBufferSource()
    breath.buffer = this.mix.tile
    breath.loop = true
    const wind = gain(c, call, 0)
    wind.gain.setValueCurveAtTime(air, start, span)
    breath.connect(band(c, 1220, .74)).connect(wind)
    const voice = c.createOscillator()
    const harmonics = new Float32Array([0, 1, .51, .22, .14, .085, .051, .027, .016])
    voice.setPeriodicWave(c.createPeriodicWave(new Float32Array(harmonics.length), harmonics))
    voice.frequency.setValueCurveAtTime(pitch, start, span)
    const lungs = gain(c, throat, 0)
    lungs.gain.setValueCurveAtTime(pressure, start, span)
    voice.connect(lungs)
    // Incomplete closure on the first and final breaths. The irregular
    // low pulses die away as the clear centre of the howl takes over.
    const rasp = c.createOscillator()
    rasp.type = 'sawtooth'
    rasp.frequency.setValueCurveAtTime(pitch.map(f=>f*.496),start,span)
    const folds = gain(c,throat,0)
    folds.gain.setValueCurveAtTime(breakUp,start,span)
    rasp.connect(folds)
    // Three softened returns, no feedback or per-frame audio work.
    for (const [delay, level, hz] of [[.184, .22, 920], [.512, .13, 680], [1.07, .058, 485]]) {
      const cliff = c.createDelay(1.1)
      cliff.delayTime.value = delay
      call.connect(cliff).connect(band(c, hz, .58)).connect(gain(c, this.out, level))
    }
    breath.start(start, random() * this.mix.tile.duration)
    voice.start(start)
    rasp.start(start)
    rasp.stop(start + span)
    voice.stop(start + span)
    breath.stop(start + span)
  }

  play(cue: Cue) {
    switch (cue) {
      case 'howl': this.howl(); break
      case 'call': this.chirr(); break
      case 'chime':
        this.shell(0, 913, 0.038)
        this.shell(0.07 + this.mix.random() * 0.13, 1522, 0.017)
        break
      case 'pet':
        this.brush(0, 0.94, 0.124, 384, 1.28, 0.15)
        this.brush(0.328, 0.63, 0.071, 728, 2, 0.091)
        for (let i = 1; i <= 3; i++) {
          this.voice(0.027, 0.88, 0.076 / i, 102 * i, 83 * i, 0.132, 165 * i, true)
          this.voice(0.44, 0.57, 0.052 / i, 111 * i, 73 * i, 0.074, 128 * i, true)
        }
        break
      case 'seed':
        this.brush(0, 0.49, 0.042, 3670, 0.74, 0.067)
        for (let i = 0; i < 6; i++) {
          const f = 690 + 1430 * this.mix.random()
          this.voice(i * 0.046, 0.135 + i * 0.034, 0.031 / (1 + i * 0.4), f * 0.57, f * 1.18, 0.014, f)
        }
        break
      case 'hatch':
        this.brush(0, 0.14, 0.2, 576, 0.75, 0.003)
        this.voice(0, 0.18, 0.056, 314, 290)
        this.brush(0.03, 0.62, 0.18, 233, 4.5, 0.168)
        this.brush(0.075, 0.43, 0.081, 653, 12, 0.092)
        this.brush(0.37, 0.18, 0.31, 198, 0.68)
        this.voice(0.37, 0.18, 0.054, 187, 121)
        break
      case 'flutter':
        for (let i = 0; i < 4; i++) {
          this.brush(0.093 * i, 0.158, 0.098, i % 2 ? 890 : 570, 0.6, 0.029)
          this.brush(0.093 * i + 0.011, 0.109, 0.027, 3620, 1, 0.015)
        }
        break
      case 'splash':
        this.brush(0, 0.35, 0.185, 411, 0.67)
        this.brush(0.016, 0.64, 0.077, 2620, 0.7, 0.045)
        for (let i = 0; i < 7; i++) {
          const f = 411 + this.mix.random() * 1660
          this.voice(0.38 * this.mix.random(), 0.071, 0.019, f, f * 1.9, 0.008, f * 1.42)
        }
        break
      case 'wake':
      case 'sleep': {
        const rise = cue === 'wake'
        this.brush(0, 1.18, 0.075, 766, 0.56, 0.21)
        this.voice(0, 1.2, 0.043, rise ? 173 : 377, rise ? 445 : 132, 0.257, 312)
        this.shell(rise ? 0.3 : 0, rise ? 1256 : 606, 0.028)
        break
      }
    }
  }
}

export class Soundscape {
  private mix?: Mix
  private muted = false
  private portraitHeld = false
  portrait(blocked:boolean){
    this.portraitHeld=blocked
    this.fade()
  }
  private level=1
  volume(level:number){
    this.level=boundedLevel(level)
    this.fade()
  }
  get quiet(){return this.muted}
  private voiceBus?:GainNode
  private speechLevel=.8
  voiceLevel(value:number){
    this.speechLevel=boundedLevel(value)
    if(this.voiceBus)adjust(this.voiceBus,this.speechLevel,.044)
  }
  // Share the master gain, limiter and mute envelope. Dialogue never
  // unlocks the mixer or requests audio focus without a game gesture.
  voiceOutput(){
    if(typeof navigator!=='undefined'&&navigator.userActivation&&!navigator.userActivation.hasBeenActive)return
    if(!this.mix)return
    this.voiceBus??=gain(this.mix.c,this.mix.master,this.speechLevel)
    return this.voiceBus
  }
  private cooldown = new Map<Trigger, number>()
  private indoors = false
  private lastLift = 0
  private lastPhase = 0
  private eye = new Vector3()
  private right = new Vector3(1, 0, 0)
  private lastShore = new Vector3(Infinity, 0, 0)
  private toSea = new Vector3()
  private delta = new Vector3()
  private stride = 1
  private nextWash = 0
  private nextCall = 4
  private district?: DistrictSound
  private kiln?: Hearth

  hearth(place:{x:number,z:number}, firing:()=>boolean) {
    this.kiln = {x:place.x,z:place.z,firing}
  }

  hushDistrict() { this.district?.hush() }

  private fade = () => {
    const mix = this.mix
    if (!mix) return
    const hidden=document.hidden||this.portraitHeld
    this.dawn?.visibility(hidden)
    const quiet = this.muted || hidden
    if (quiet || this.level <= 0) this.hushDistrict()
    adjust(mix.master,quiet?0:.89*this.level,.072)
  }

  unlock() {
    if (!this.mix && typeof AudioContext !== 'undefined') {
      try {
        this.mix = new Mix(new AudioContext({ latencyHint: 'interactive' }))
      } catch { return } // Gameplay remains available if the device refuses audio.
      document.addEventListener('visibilitychange', this.fade)
      this.fade()
    }
    const c = this.mix?.c
    if (c && c.state !== 'running') void c.resume().catch(() => {})
  }

  private dawn?:FirstLight
  private travel=new ScoreTravel()
  private scoreBus?:GainNode
  private musicLevel=.8
  private talking=false
  private voiced=false
  private get scoreLevel(){return this.musicLevel*(this.voiced?.5:this.talking?.72:1)}
  // Reading, waiting for a reply and hearing a neighbour in the street
  // are distinct. Apply only the stronger reduction when both are true.
  speaking(active:boolean){
    if(this.voiced===active)return
    this.voiced=active
    this.setScoreLevel(active?.041:.47)
  }
  music(value:number){
    this.musicLevel=boundedLevel(value)
    this.setScoreLevel(.06)
  }
  private setScoreLevel(response:number){
    if(!this.mix||!this.scoreBus)return
    adjust(this.scoreBus,this.scoreLevel,response)
  }
  private startScore(zone:ScoreZone){
    if(!this.mix)return
    this.scoreBus??=gain(this.mix.c,this.mix.master,this.scoreLevel)
    this.dawn=prepareFirstLight(this.mix.c,this.scoreBus,zone)
    this.dawn?.visibility(document.hidden||this.portraitHeld)
  }
  resetScore(){
    this.dawn?.dispose()
    this.dawn=undefined
    this.travel=new ScoreTravel()
    this.talking=false
    this.setScoreLevel(.06)
  }
  prepareDawn(){
    this.resetScore()
    this.startScore('first-light')
  }
  leaveIsland(){this.dawn?.depart()}
  holdDawn(paused:boolean){this.dawn?.hold(paused)}
  // Direct walks and restored games enter on the listener's current cue.
  // A screening can preload but cannot start audio before the shore fades in.
  score(x:number,z:number,sailing:boolean,dt:number,talking:boolean,storm=false,ray=-1,key=0){
    if(!this.mix)return
    if(this.talking!==talking){
      this.talking=talking
      if(!this.voiced)this.setScoreLevel(talking?.115:.6)
    }
    const previous=this.travel.current
    const zone=this.travel.visit(x,z,sailing,dt,storm)
    if(!previous&&!this.dawn)this.startScore(zone)
    else if(zone!==previous)this.dawn?.region(zone)
    // A direct save load can outrun the title release. Both players use
    // this context's clock, even if rendering stalls or audio is suspended.
    this.theme?.set(false)
    this.dawn?.arrive(this.theme?.quietAt,ray,key)
  }

  private theme?:TitleSong
  title(active:boolean){
    if(typeof __HIGH_TIDE__!=='string')return
    const take=__HIGH_TIDE__
    if(!take)return
    if(active)this.unlock()
    const mix=this.mix
    if(!mix)return
    this.scoreBus??=gain(mix.c,mix.master,this.scoreLevel)
    this.theme??=new TitleSong(mix.c,this.scoreBus,take)
    this.theme.set(active)
    if(!this.onShip)mix.setting.gain.setTargetAtTime(active?.62:1,mix.c.currentTime,.19)
  }

  private onShip=false
  film(seconds:number|null,print=false,hold=false) {
    const m=this.mix
    if(!m)return
    m.wild.film(hold?null:seconds,print)
    if(this.onShip!==(seconds!==null)){
      this.onShip=seconds!==null
      if(this.onShip)this.district?.hush(true)
      m.setting.gain.setTargetAtTime(this.onShip?0:1,m.c.currentTime,.16)
    }
  }

  toggle() {
    this.muted = !this.muted
    this.fade()
  }

  private admit(cue: Trigger, gap: number) {
    const mix = this.mix
    if (!mix || this.muted || document.hidden || mix.c.state !== 'running') return
    const now = mix.c.currentTime
    if (now < (this.cooldown.get(cue) ?? 0)) return
    this.cooldown.set(cue, now + gap)
    return mix
  }

  strike(id:number,p:Vector3){this.mix?.valley.strike(id,p)}
  soar(p:Vector3,elapsed:number){this.mix?.valley.soar(p,elapsed)}
  play(cue: Cue, position?: Vector3) {
    let pan = 0, level = 1
    if (position) {
      const offset = this.delta.subVectors(position, this.eye)
      const distance = offset.length()
      if (distance > 27) return
      pan = 0.83 * offset.dot(this.right) / Math.max(0.5, distance)
      level = 1 / (1 + 0.071 * Math.max(0, distance - 2.2) ** 2)
    }
    const mix = this.admit(cue, cue === 'howl' ? 4.5 : cue === 'pet' || cue === 'chime' ? 0.46 : 0.15)
    if (!mix)return
    if(cue==='yawn'){mix.wild.yawn();return}
    if(cue==='burble'&&position){mix.wild.burble(position);return}
    if(cue==='pet'&&position){
      mix.wild.greet(position)
      level*=.31
    }
    new Gesture(mix, level, pan).play(cue)
  }

  step(surface: Surface, sprint: boolean) {
    const mix = this.admit('foot', 0.108)
    if (!mix) return
    this.stride *= -1
    new Gesture(mix, sprint ? 1.07 : 0.8, this.stride * 0.15).foot(surface)
  }

  guardian(dt: number, t: number, lift: number, progress: number, position: Vector3, resting: boolean) {
    // Track the same five strides as Gait, including while silent. Crossing
    // a contact threshold once avoids repeats at high or uneven frame rates.
    const oldLift = this.lastLift, oldPhase = this.lastPhase
    const phase = this.lastPhase = resting ? 0 : progress * 5
    this.lastLift = resting ? 0 : lift
    if (dt <= 0 || phase < oldPhase || phase - oldPhase > 0.4) return
    const rise = progress === 0 && oldLift < 0.02 && lift >= 0.02
    const lower = progress === 1 && oldLift > 0.91 && lift <= 0.91
    const settle = progress === 1 && oldLift > 0.06 && lift <= 0.06
    const left = Math.floor(phase - 0.40) > Math.floor(oldPhase - 0.40)
    const right = Math.floor(phase - 0.88) > Math.floor(oldPhase - 0.88)
    // A nearby listener can hear an occasional sigh at the crest of the
    // resting head's scale animation (1.69 radians per second).
    const breath = t * 1.69 - Math.PI / 2
    const sigh = resting && Math.floor(breath / (6 * Math.PI)) > Math.floor((breath - dt * 1.69) / (6 * Math.PI))
    if (!rise && !lower && !settle && !left && !right && !sigh) return
    const offset = this.delta.subVectors(position, this.eye)
    const distance = offset.length()
    if (distance > (sigh ? 6.8 : 31)) return
    const mix = this.admit('guardian', 0.13)
    if (!mix) return
    const level = 0.91 / (1 + 0.026 * Math.max(0, distance - 4.2) ** 2)
    const pan = (this.indoors ? 0.23 : 0.73) * offset.dot(this.right) / Math.max(1, distance)
    const voice = new Gesture(mix, level, pan + (left ? -0.09 : right ? 0.09 : 0))
    if (sigh) voice.brush(0, 1.53, this.indoors ? 0.024 : 0.064, 362, 1.4, 0.33)
    else if (rise || lower) voice.heave(rise, this.indoors)
    else voice.footfall(settle, this.indoors)
  }

  update(t: number, _dt: number, camera: PerspectiveCamera, shore: number, indoors: boolean) {
    this.indoors = indoors
    const mix = this.mix
    if (!mix || this.muted || document.hidden || mix.c.state !== 'running') return
    const now = mix.c.currentTime
    if (now < this.nextWash) return
    this.nextWash = now + 0.04
    camera.getWorldPosition(this.eye)
    this.right.setFromMatrixColumn(camera.matrixWorld, 0).normalize()
    const east = !!this.kiln && this.eye.x >= 108 && !indoors && !this.onShip && this.level > 0
    if (east) {
      const room = hallAt(this.eye)
      this.indoors = indoors = room !== -1
      this.district ??= new DistrictSound(mix.c,mix.setting,mix.tile)
      this.district.listen(t,this.eye,this.right,skyPhase.value,room,this.kiln)
    } else this.hushDistrict()
    mix.valley.listen(t,_dt,this.eye,this.right,indoors,skyPhase.value)
    // Sample the shore's outward slope only after moving half a metre.
    // Camera turns still move the breakers across the stereo field.
    if (this.eye.distanceToSquared(this.lastShore) > 0.25) {
      const { x, z } = this.lastShore.copy(this.eye)
      this.toSea.set(coast(x - 1, z) - coast(x + 1, z), 0,
        coast(x, z - 1) - coast(x, z + 1)).clampLength(0, 1)
    }
    mix.ambience(t, shore*.84, indoors, this.toSea.dot(this.right))
    mix.wild.listen(t,camera,coast(this.eye.x,this.eye.z),this.toSea,indoors,skyPhase.value)
    if (now >= this.nextCall) {
      this.nextCall = now + 7 + mix.random() * 13
      // The workshops and outlying habitats take the place of the
      // generic nearby call. Keep the original cadence on the west coast.
      if (east) return
      const voice = new Gesture(mix, indoors ? 0.18 : 0.29, mix.random() * 1.5 - 0.75)
      if (indoors) voice.brush(0, 0.67, 0.38, 425, 6, 0.18)
      else voice.chirr()
    }
  }

  dispose() {
    if (!this.mix) return
    this.district?.hush(true)
    this.district = undefined
    this.dawn?.dispose()
    this.dawn=undefined
    this.theme?.set(false)
    this.theme=undefined
    this.scoreBus?.disconnect()
    this.scoreBus=undefined
    this.voiceBus?.disconnect()
    this.voiceBus=undefined
    this.voiced=false
    this.travel=new ScoreTravel()
    this.talking=false
    document.removeEventListener('visibilitychange', this.fade)
    void this.mix.c.close().catch(() => {})
    this.mix = undefined
    this.cooldown.clear()
    this.lastLift = this.lastPhase = 0
    this.nextWash = 0
    this.nextCall = 4
  }
}
