import { Vector3 } from 'three'
import { EXPANSE } from './map.ts'
import { clamp, random, smooth, TAU } from './math.ts'

const { sin, exp, max } = Math
const spills = [new Vector3(EXPANSE+39, 3, -9), new Vector3(EXPANSE+37, 2, -8)]

// Vibration modes by casting, in Hz, peak amplitude and seconds to decay.
// Slightly separated modes beat against each other on the uneven bronze lip.
const modes = [
  // WING • soft shell with a quick, hollow attack
  [[671, .047, 1.97], [675.6, .019, 1.46], [1171, .017, .89],
    [1678, .021, .68], [2599, .008, .27], [2658, .009, .36], [375, .012, .24]],
  // SUN • bronze with a low hum and a long shimmer
  [[214, .023, 3.92], [424, .031, 3.38], [426.6, .018, 2.8],
    [508, .022, 2.25], [642, .013, 1.21], [859, .025, 2.19],
    [862.1, .017, 1.84], [1147, .012, 1.18], [1288, .013, .82], [1467, .008, .51],
    [1801, .012, .41], [2207, .009, .44], [3442, .006, .24]],
  // WAVE • the bright, widely spaced resonances of thin sea glass
  [[1037, .043, 2.71], [1039.1, .017, 2.14], [2723, .011, 1.36],
    [2730, .007, .84], [2899, .008, .61], [4627, .007, .24], [1429, .011, .23]]
] as const

function gain(c: AudioContext, out: AudioNode, level = 0) {
  const node = c.createGain()
  node.gain.value = level
  node.connect(out)
  return node
}

function filter(c: AudioContext, type: BiquadFilterType, hz: number, q: number) {
  const f = c.createBiquadFilter()
  f.type = type
  f.frequency.value = hz
  f.Q.value = q
  return f
}

function follow(param: AudioParam, value: number, time: number, tau = .046) {
  param.setTargetAtTime(value, time, tau)
}

function falloff(distance: number, radius: number, range: number) {
  return 1 / (1 + (max(0, distance - radius) / range) ** 2)
}

// Only the excitation loops. Independent speeds and changing resonances keep
// the two falls from pulsing in sync. Droplets rise in pitch as they collapse.
function textures(c: AudioContext) {
  const rng = random(0x776574), hz = 24000
  const air = c.createBuffer(1, 65536, hz), water = c.createBuffer(1, 73728, hz)
  const white = air.getChannelData(0), bubbles = water.getChannelData(0)
  // Keep the first gesture light. A sine table replaces a quarter-million
  // transcendental calls in the short, overlapping droplet sweeps.
  const sine = new Float32Array(4096)
  for (let i = 0; i < sine.length; i++) sine[i] = sin(i * TAU / sine.length)
  for (let i = 0; i < white.length; i++) white[i] = rng() * 2 - 1
  for (let i = 0; i < 316; i++) {
    const start = Math.floor(rng() * bubbles.length), length = 246 + Math.floor(rng() * 1257)
    const phase = sine.length * (390 + 2270 * rng() ** 2) / hz, level = .05 + .26 * rng() ** 2
    for (let j = 0; j < length; j++) {
      const t = j / length
      const release = 1 - t
      bubbles[(start + j) % bubbles.length] += level * release * release * release * Math.min(1, 24 * t)
        * sine[(phase * j * (1 + .14 * t)) & (sine.length - 1)]
    }
  }
  return { air, water }
}

function spatial(c: AudioContext, out: AudioNode) {
  const pan = c.createStereoPanner()
  pan.connect(out)
  return { pan: pan.pan, volume: gain(c, pan) }
}

function wash(c: AudioContext, out: AudioNode, sound: AudioBuffer, hz: number, q: number, speed: number) {
  const src = c.createBufferSource(), band = filter(c, 'bandpass', hz, q)
  src.buffer = sound
  src.loop = true
  src.playbackRate.value = speed
  const amplitude = gain(c, out)
  src.connect(band).connect(amplitude)
  src.start(0, (speed * 3.741) % sound.duration)
  return { src, frequency: band.frequency, level: amplitude.gain }
}

type Ring = ReturnType<typeof spatial> & {
  point: Vector3, until: number, id: number, modes: OscillatorNode[]
}

export class Valley {
  private readonly ear = new Vector3()
  private readonly right = new Vector3(1, 0, 0)
  private readonly direction = new Vector3()
  private readonly rng = random(0x62726f6e)
  private readonly noise: ReturnType<typeof textures>
  private readonly bells: GainNode
  private readonly rings = new Set<Ring>()
  private readonly last = [-1, -1, -1]
  private falls?: ReturnType<Valley['cascade']>[]
  private ray?: ReturnType<Valley['flight']>
  private inside = false
  private nextWater = 0
  private nextRay = 0

  constructor(private c: AudioContext, private destination: AudioNode) {
    this.noise = textures(c)
    this.bells = gain(c, destination, 1)
    // A little dark, diffuse return from the valley walls.
    for (const dir of [-1, 1]) {
      const bank = c.createDelay(.25), pan = c.createStereoPanner()
      bank.delayTime.value = dir < 0 ? .068 : .123
      pan.pan.value = dir * .73
      this.bells.connect(bank).connect(filter(c, 'lowpass', 2460, -4))
        .connect(pan).connect(gain(c, destination, .129))
    }
  }

  private bearing(p: Vector3, d: number, width: number) {
    return clamp(this.direction.subVectors(p, this.ear).dot(this.right) / max(width, d), -1, 1)
  }

  private cascade(i: number) {
    const c = this.c, source = spatial(c, this.destination)
    const damp = filter(c, 'lowpass', 6500, -4)
    damp.connect(source.volume)
    const { air, water } = this.noise
    return {
      ...source, damp,
      deep: wash(c, damp, air, 167, .72, .78 + i * .19),
      body: wash(c, damp, air, 593, .61, 1.08 - i * .23),
      mist: wash(c, damp, air, 3060, .88, 1.18 - i * .14),
      pool: wash(c, damp, water, 1190, .55, .87 + i * .27)
    }
  }

  listen(t: number, _dt: number, eye: Vector3, right: Vector3, indoors: boolean, phase: number) {
    this.ear.copy(eye)
    this.right.copy(right)
    this.inside = indoors
    const now = this.c.currentTime
    if (now < this.nextWater) return
    this.nextWater = now + .032
    for (const r of this.rings) {
      if (now >= r.until) this.rings.delete(r)
      else this.placeRing(r, now)
    }
    // Leave the valley silent and release its looping sources off-island.
    const near = Math.min(eye.distanceTo(spills[0]), eye.distanceTo(spills[1]))
    if (near > 32) {
      if (this.falls) for (const f of this.falls) {
        follow(f.volume.gain, 0, now, .024)
        for (const w of [f.body, f.deep, f.mist, f.pool]) w.src.stop(now + .19)
      }
      this.falls = undefined
      return
    }
    if (near > 26 && !this.falls) return
    this.falls ??= [this.cascade(0), this.cascade(1)]
    for (let i = 0; i < this.falls.length; i++) {
      const f = this.falls[i], p = spills[i], d = eye.distanceTo(p)
      const proximity = falloff(d, 3.1, 3.42) * smooth(27, 19, d)
      const push = .56 * sin(t * 1.27 + i * 3.4) + .44 * sin(t * 3.41 + i * 1.78)
      const surge = .43 * sin(t * 4.83 + i) + .57 * sin(t * 12.81 + i * 3.2)
      follow(f.pan, .82 * this.bearing(p, d, 2.48), now)
      follow(f.volume.gain, proximity * (indoors ? .23 : 1), now, .11)
      follow(f.damp.frequency, indoors ? 760 : 2200 + proximity * (4760 - 1450 * phase), now, .14)
      follow(f.deep.frequency, 172 + 34 * push + i * 26, now, .16)
      follow(f.deep.level, .263 + .025 * surge - .044 * i, now, .12)
      follow(f.body.frequency, 506 + 79 * surge + 108 * i, now, .12)
      follow(f.body.level, .174 + .021 * push, now, .075)
      follow(f.mist.level, (.067 + .011 * surge) * (1 - .16 * phase), now)
      follow(f.pool.level, (.106 + .045 * surge) * proximity, now)
    }
  }

  private placeRing(ring: Ring, now: number, immediate = false) {
    const d = this.ear.distanceTo(ring.point)
    const volume = falloff(d, 2.8, 5.2) * (this.inside ? .36 : 1)
    const pan = .82 * this.bearing(ring.point, d, 1.05)
    if (immediate) {
      ring.volume.gain.value = volume
      ring.pan.value = pan
    } else {
      follow(ring.volume.gain, volume, now)
      follow(ring.pan, pan, now)
    }
  }

  strike(id: number, point: Vector3) {
    const c = this.c, now = c.currentTime
    if (!Number.isInteger(id) || !modes[id] || now - this.last[id] < .083) return
    this.last[id] = now
    for (const r of this.rings) if (r.id === id) {
      follow(r.volume.gain, 0, now, .037)
      for (const mode of r.modes) mode.stop(now + .22)
      this.rings.delete(r)
    }
    const ring: Ring = { ...spatial(c, this.bells), point: point.clone(), until: now, id, modes: [] }
    this.rings.add(ring)
    this.placeRing(ring, now, true)
    const strength = 1.015 + .114 * this.rng(), pitch = 1 + .003 * (this.rng() - .5)
    const at = now + .003
    const envelope = (amp: number, attack: number, duration: number) => {
      const env = gain(c, ring.volume)
      env.gain.setValueAtTime(0, at)
      env.gain.linearRampToValueAtTime(amp * strength, at + attack)
      env.gain.exponentialRampToValueAtTime(amp * .006, at + duration * .86)
      env.gain.exponentialRampToValueAtTime(.00001, at + duration)
      env.gain.linearRampToValueAtTime(0, at + duration + .004)
      ring.until = max(ring.until, at + duration + .01)
      return env
    }
    const hit = c.createBufferSource()
    hit.buffer = this.noise.air
    hit.connect(filter(c, 'bandpass', [1202, 1690, 3102][id], .91))
      .connect(envelope(.092, .002, .069))
    hit.start(at, this.rng() * 1.9, .076)
    for (const [hz, level, duration] of modes[id]) {
      const mode = c.createOscillator()
      const fundamental = hz * pitch
      mode.frequency.setValueAtTime(fundamental * (id === 2 ? 1.013 : 1.003), at)
      mode.frequency.setTargetAtTime(fundamental, at, .027)
      mode.connect(envelope(level, .002 + .009 * this.rng(), duration))
      mode.start(at)
      mode.stop(at + duration + .007)
      ring.modes.push(mode)
    }
  }

  private flight() {
    const c = this.c, bus = spatial(c, this.bells)
    const sources: AudioScheduledSourceNode[] = []
    const tones = [[.5, .008], [1, .021], [1.012, .009], [2.034, .006], [3.08, .003]].map(([ratio, power]) => {
      const osc = c.createOscillator(), voice = gain(c, bus.volume)
      osc.connect(voice)
      osc.start()
      sources.push(osc)
      return { ratio, power, pitch: osc.frequency, level: voice.gain }
    })
    const wind = wash(c, bus.volume, this.noise.air, 870, 1.24, .784)
    const spray = wash(c, bus.volume, this.noise.water, 1810, .82, 1.18)
    const shimmer = wash(c, bus.volume, this.noise.air, 1310, 12.8, .92)
    sources.push(wind.src, spray.src, shimmer.src)
    return { ...bus, sources, tones, wind, spray, shimmer }
  }

  soar(point: Vector3, age: number) {
    const now = this.c.currentTime
    if (age < 1.4 || age > 13.68) {
      if (!this.ray) return
      follow(this.ray.volume.gain, 0, now, .043)
      for (const source of this.ray.sources) source.stop(now + .32)
      this.ray = undefined
      return
    }
    if (this.ray && now < this.nextRay) return
    this.nextRay = now + .023
    const f = this.ray ??= this.flight()
    const d = this.ear.distanceTo(point)
    follow(f.pan, .84 * this.bearing(point, d, 5.5), now, .068)
    // Release on lost animation updates, including a paused or interrupted dive.
    f.volume.gain.cancelScheduledValues(now)
    follow(f.volume.gain, falloff(d, 8, 34) * (this.inside ? .21 : 1), now, .052)
    follow(f.volume.gain, 0, now + .19, .091)

    // Two breaths from a passing animal. The glint above each wing moves
    // ahead of the low call on ascent, then trails it as the animal dives.
    const rise = smooth(2.85, 4.26, age), bank = smooth(4.59, 6.31, age)
    const dive = smooth(8.49, 10.39, age)
    const arch = smooth(2.94, 4.07, age) * smooth(5.99, 4.11, age)
    const trail = smooth(7.46, 8.13, age) * smooth(10.11, 8.25, age)
    const flutter = sin(14.8 * age + .64 * sin(19.81 * age))
    const pitch = (342 + 213 * rise - 174 * bank + 87 * smooth(7.4, 8.05, age) - 209 * dive)
      * (1 + .008 * flutter + .014 * sin(age * 5.3))
    const call = (arch + trail * .86) * (.92 + .073 * sin(23 * age + flutter))
    const touch = exp(-(((age - 11.46) / .31) ** 2))
    const rush = smooth(1.99, 2.53, age) * smooth(12.19, 11.32, age)
    for (const tone of f.tones) {
      const color = tone.ratio > 2 ? arch * .72 + trail * .44 : 1
      follow(tone.pitch, pitch * tone.ratio + flutter, now, .066)
      follow(tone.level, tone.power * call * color, now, .083)
    }
    follow(f.wind.frequency, 470 + 1.63 * pitch, now)
    follow(f.wind.level, rush * (.044 + .014 * sin(age * 3.1)) + .127 * touch, now)
    follow(f.spray.level, .014 * rush + .124 * touch, now)
    follow(f.shimmer.frequency, 2.21 * pitch + 77 * sin(age * 2.4), now)
    follow(f.shimmer.level, .122 * (arch + trail) + .075 * rush, now)
  }
}
