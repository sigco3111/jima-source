import {
  BufferGeometry, Color, Float32BufferAttribute, Group, InstancedMesh, MathUtils,
  Mesh, MeshBasicMaterial, MeshLambertMaterial, Object3D, Vector3,
} from 'three'
import type { Update, World } from './world.ts'

const { sin, cos, sqrt, PI, hypot, atan2, abs } = Math
const turn = PI * 2
const { clamp, smoothstep, damp } = MathUtils
const ink = new Color(0x332039)
const milk = new Color(0xfff2ca)
const white = new Color(0xfffef1)
type Point = [number, number, number]

// Build joined rings directly into a single indexed, vertex-painted mesh per
// moving part. Local measurements are in mm, the parent converts to metres.
class Form {
  private vertices: number[] = []
  private colors: number[] = []
  private indices: number[] = []

  rings(n: number, levels: number, draw: (angle: number, t: number) => [Point, Color]) {
    const start = this.vertices.length / 3
    for (let row = 0; row <= levels; row++) {
      for (let i = 0; i < n; i++) {
        const [point, c] = draw(turn * i / n, row / levels)
        this.vertices.push(...point)
        this.colors.push(c.r, c.g, c.b)
        if (!row) continue
        const a = start + (row - 1) * n + i
        const b = a + (i + 1) % n - i
        this.indices.push(a, b, a + n, b, b + n, a + n)
      }
    }
  }

  pod(center: Point, radii: Point, low: Color, high = low, tip = 0, bend = 0) {
    const small = radii[0] < 16
    this.rings(small ? 9 : 14, small ? 5 : 9, (a, t) => {
      const v = -cos(PI * t), r = sin(PI * t) * (1 - tip * v)
      return [[center[0] + radii[0] * r * sin(a) + bend * v,
        center[1] + radii[1] * v, center[2] + radii[2] * r * cos(a)],
      low.clone().lerp(high, t)]
    })
  }

  geometry() {
    const g = new BufferGeometry()
    g.setIndex(this.indices)
    g.setAttribute('position', new Float32BufferAttribute(this.vertices, 3))
    g.setAttribute('color', new Float32BufferAttribute(this.colors, 3))
    g.computeVertexNormals()
    return g
  }
}

// The same pear-shaped surface is used to fit the spots, mouth and eyelids.
function front(x: number, y: number) {
  const s = y / 149, u = x / (168 * (1 - .16 * s))
  return 149 * (1 - .13 * s) * sqrt(Math.max(0, 1 - s * s - u * u)) - 10 * s
}

function skin(base: number, light: number) {
  const shape = new Form()
  const coat = new Color(base), sun = new Color(light)
  const cream = new Color(0xffe4ad), coral = new Color(0xef8467)
  const belly = new Color(0xe89459).lerp(coat, .25)
  // Follow the scalloped bib contour with two adjacent rows of vertices.
  shape.rings(64, 31, (angle, t) => {
    const a = angle - .44 * sin(angle)
    const f = cos(a)
    const edge = -.50 + .73 * smoothstep(f, -.2, 1) + .39 * Math.exp(-52 * (f - .86) ** 2)
      + .012 * cos(11 * a)
    const row = Math.round(t * 31), bib = row <= 15
    const lat = Math.asin(edge) + (bib
      ? -(PI * .5 + Math.asin(edge)) * (1 - row / 15) - .012 * row / 15
      : (PI * .5 - Math.asin(edge)) * ((row - 16) / 15))
    const s = sin(lat), r = cos(lat)
    const tint = bib
      ? belly.clone().lerp(milk, smoothstep(s, -1, -.25)).lerp(cream, .35)
      : coat.clone().lerp(sun, .13 + .73 * smoothstep(s, .28, 1) + .07 * cos(13 * a + s * 2))
    return [[168 * r * sin(a) * (1 - .16 * s), 149 * s, 149 * r * f * (1 - .13 * s) - 10 * s], tint]
  })

  function dab(cx: number, cy: number, rx: number, ry: number, c: Color, lean = 0, depth = 1.2) {
    shape.rings(18, 3, (a, t) => {
      const u = (1 - t) * sin(a), v = -(1 - t) * cos(a)
      const x = cx + rx * u + lean * v, y = cy + ry * v
      return [[x, y, front(x, y) + depth], c]
    })
  }
  // Each tiny smile is swept against the cheeks so it stays flush in profile.
  shape.rings(7, 16, (a, t) => {
    const x = (t - .5) * 42, y = 3 + x * x * .016
    return [[x, y - 1.85 * sin(a), front(x, y) + 1.3 + 1.85 * cos(a)], ink]
  })
  dab(0, 90, 7, 13, milk)
  for (const side of [-1, 1]) {
    dab(30 * side, 93, 5, 8, milk, side * 3)
    dab(97 * side, 0, 24, 11, coral, side * 2)
    dab(86 * side, 4, 4.4, 3.5, cream, 0, 3)
    dab(99 * side, 7, 2.4, 2.2, cream, 0, 3)
    dab(110 * side, 2, 3.2, 2.8, cream, 0, 3)
    // The folded seed scales are nested rather than two spherical hands.
    for (let j = 0; j < 3; j++) {
      const x = (151 + (j === 1 ? 7 : 0)) * side
      shape.pod([x, -28 - j * 8, 49 - j * 35], [26, 50, 30],
        j === 1 ? cream : sun, coat, -.36, -side * 11)
    }
    // Scatter speckles over the dorsal hood.
    for (let i = 0; i < 7; i++) {
      const a = side * (1.17 + .29 * i), s = .35 + .22 * sin(i * 2.2)
      const r = sqrt(1 - s * s), size = [6, 9, 4, 7][i % 4]
      shape.pod([165 * r * sin(a) * (1 - .16 * s), 149 * s,
        146 * r * cos(a) * (1 - .13 * s) - 10 * s], [size, size, size], cream)
    }
    shape.pod([18 * side, -37, -147], [25, 36, 32], sun, milk, .3, side * 9)
  }
  shape.pod([0, -15, -154], [29, 45, 31], sun, milk, .34)
  return shape.geometry()
}

function eyes() {
  const coffee = new Color(0x572a2e), amber = new Color(0xbf7548)
  function pose(closed: boolean) {
    const form = new Form()
    for (const side of [-1, 1]) {
      function eye(u: number, v: number, offset: number): Point {
        const x = side * 63 + u * 29
        const y = 41 + (closed ? v * 2.65 + 5 - 11 * u * u : v * 33)
        const z = front(x, y) + 2.1 + (closed ? 0 : 12 * (1 - u * u - v * v)) + offset
        return [x, y, z]
      }
      form.rings(28, 8, (a, t) => {
        const u = sin(a) * (1 - t), v = -cos(a) * (1 - t)
        const tint = !t ? ink : coffee.clone().lerp(ink, smoothstep(v, -.7, .08))
          .lerp(amber, .85 * (1 - smoothstep(v, -.87, -.5)))
        return [eye(u, v, 0), tint]
      })
      for (const [u, v, r] of [[-.32, .45, .255], [.42, -.35, .10]]) {
        form.rings(16, 2, (a, t) =>
          [eye(u + sin(a) * r * (1 - t), v - cos(a) * r * (1 - t), closed ? -4 : 1.4), white])
      }
    }
    return form.geometry()
  }
  const open = pose(false)
  open.morphAttributes.position = [pose(true).getAttribute('position')]
  return open
}

function leaf() {
  const blade = new Form()
  const root = new Color(0x166e63), edge = new Color(0x2d8665)
  const tip = new Color(0xe4ef67), vein = new Color(0xffeea2)
  blade.rings(28, 20, (a, t) => {
    const r = sin(PI * t) ** .72, u = sin(a), v = cos(a)
    const x = 122 * t + 16 * sin(turn * t), y = 150 * t + 26 * sin(PI * t)
    const z = -37 * t + 29 * sin(PI * t)
    const c = root.clone().lerp(tip, .92 * t).lerp(edge, .47 * u * u)
    const branch = t - .17 * abs(u)
    const trace = Math.min(abs(branch - .29), abs(branch - .49), abs(branch - .66))
    if (abs(u) < .01) c.lerp(vein, .85)
    else c.lerp(vein, .46 * (1 - abs(u)) * (1 - smoothstep(trace, .002, .038)))
    return [[x + 36 * r * u, y - 28 * r * u, z + r * (11 * v - 12 * u * u + 18 * u * (t - .7))], c]
  })
  return blade.geometry()
}

function feet() {
  const form = new Form()
  const pad = new Color(0x893e39), peach = new Color(0xf39355)
  for (const side of [-1, 1]) {
    form.pod([65 * side, 32, 13], [36, 31, 41], pad, peach)
    for (let i = -1; i <= 1; i++) {
      form.pod([65 * side + 21 * i, 19, 49 - 6 * abs(i)], [15, 16, i ? 23 : 29], pad, peach)
    }
  }
  return form.geometry()
}

function shade() {
  const form = new Form()
  const dark = new Color(0x402d42)
  form.rings(24, 5, (a, t) => [[210 * sin(a) * (1 - t), 0, 168 * cos(a) * (1 - t)], dark])
  const g = form.geometry()
  const colors = []
  for (let i = 0; i < g.attributes.position.count; i++) {
    colors.push(dark.r, dark.g, dark.b, smoothstep(Math.floor(i / 24), 0, 4))
  }
  return g.setAttribute('color', new Float32BufferAttribute(colors, 4))
}

const varieties = [
  // preferred x, z, size, coat, highlight
  [1, 9, 1.08, 0xe46530, 0xffbf4c],
  [1.8, 8.3, .86, 0x187984, 0x7edbbb],
  [-8, 14, 1, 0xc04559, 0xff9e95],
  [10, -9, 1.13, 0xdd8736, 0xffde62],
]

// Prefer the edge of a path. The secondary spiral also works after terrain edits.
function home(w: World, x: number, z: number, others: Vector3[]) {
  let score = Infinity, spot: Vector3 | undefined
  for (let i = 0; i < 600; i++) {
    const r = i < 90 ? i / 30 : 3 + (i - 90) / 20
    if (r > score) break
    const a = i * 2.399963, u = x + r * sin(a), v = z + r * cos(a)
    const y = w.ground(u, v)
    if (y < .65 || !w.clear(u, v, .34)) continue
    if (others.some(p => hypot(u - p.x, v - p.z) < .98)) continue
    const d = r + Math.min(3, abs(w.path(u, v) - .32) * 2)
    if (d < score) {
      spot = new Vector3(u, y, v)
      score = d
    }
  }
  return spot
}

export function createSprigs(w: World): Update {
  const paint = new MeshLambertMaterial({ vertexColors: true })
  const glass = new MeshBasicMaterial({ vertexColors: true })
  const blades = leaf(), lids = eyes(), pads = feet(), shadow = shade()
  const fleck = new Form()
  fleck.pod([0, 0, 0], [6, 14, 4], new Color(0xffce51), white, .35)
  const flecks = fleck.geometry()
  const dummy = new Object3D()
  const homes: Vector3[] = []
  const colony: { ground: Vector3, target: Vector3, respond: (delay: number) => void, step: Update }[] = []
  const patch = new Group()
  patch.name = 'Sprigs'
  w.root.add(patch)
  varieties.forEach(([x, z, size, coat, sun], index) => {
    const origin = home(w, x, z, homes)
    if (!origin) return
    const homeX = origin.x, homeZ = origin.z
    homes.push(origin)
    const ground = origin.clone(), start = origin.clone(), target = origin.clone()
    const actor = new Group()
    actor.name = 'Sprig ' + (index + 1)
    actor.scale.setScalar(size / 1000)
    actor.position.copy(ground)
    patch.add(actor)
    const toes = new Mesh(pads, paint)
    const head = new Mesh(skin(coat, sun), paint)
    const gaze = new Mesh(lids, glass)
    const ears = [-1, 1].map(side => {
      const ear = new Mesh(blades, paint)
      ear.position.set(side * 46, 121, -3)
      ear.scale.x = side
      ear.receiveShadow = true
      head.add(ear)
      return ear
    })
    // A single primary caster plus the foot contact wash keeps the four
    // actors below 35 draws even with a shadow pass and all bursts active.
    head.castShadow = head.receiveShadow = toes.receiveShadow = true
    head.position.y = 182
    head.add(gaze)
    const soot = new Mesh(shadow, new MeshBasicMaterial({
      vertexColors: true, depthWrite: false, transparent: true, opacity: .4,
    }))
    const dust = new InstancedMesh(flecks, glass, 14)
    dust.visible = false
    dust.frustumCulled = false
    actor.add(toes, head, soot, dust)
    const phase = index * 5.697
    actor.rotation.y = index % 2 ? -.58 : .27
    let attention = 0, focused = false, answer = Infinity, joy = 10
    let rest = 1.5 + index * .9, hop = 10, flight = .38, high = false
    let sequence = 0, gx = 0, gz = 0, slopeX = Infinity, slopeZ = Infinity
    const onTrail = w.path(origin.x, origin.z) < .72

    w.addAction({
      anchor: head, radius: .25 * size, reach: 3.1,
      focus: on => { focused = on },
      use() {
        if (joy < 1.1 || answer < Infinity) return
        w.sound('seed', ground.clone())
        answer = 0
        for (const peer of colony) {
          if (peer.ground !== ground && peer.ground.distanceTo(ground) < 3) peer.respond(.27)
        }
      },
    })

    function begin(celebrate: boolean, away: boolean, eye: Vector3) {
      high = celebrate
      if (high) {
        answer = Infinity
        joy = 0
      }
      hop = -.14 // anticipation before takeoff
      sequence++
      flight = high ? .58 : .36 + .04 * sin(phase + sequence)
      start.copy(ground)
      target.copy(start)
      if (high) return
      let heading = away ? atan2(start.x - eye.x, start.z - eye.z)
        : hypot(homeX - start.x, homeZ - start.z) > .86 ? atan2(homeX - start.x, homeZ - start.z)
          : phase + sequence * 2.4
      for (let i = 0; i < 7; i++, heading += 2.4) {
        const u = start.x + .44 * sin(heading), v = start.z + .44 * cos(heading)
        const y = w.ground(u, v)
        if (y < .65 || abs(y - start.y) > .12 || !w.clear(u, v, .32)) continue
        if (onTrail && !away && w.path(u, v) > .57) continue
        if (hypot(u - homeX, v - homeZ) > 1.35 || hypot(u - eye.x, v - eye.z) < .45) continue
        if (w.ground((start.x + u) * .5, (start.z + v) * .5) < .65) continue
        if (colony.some(p => p.ground !== ground && hypot(u - p.target.x, v - p.target.z) < .65)) continue
        target.set(u, y, v)
        break
      }
    }

    function step(t: number, dt: number, eye: Vector3) {
      const dx = eye.x - ground.x, dz = eye.z - ground.z
      const range = hypot(dx, dz)
      const interest = 1 - smoothstep(range, 2.8, 5.5)
      attention = damp(attention, focused ? 1 : 0, 9, dt)
      joy += dt
      answer -= dt
      hop += dt
      rest -= dt
      const retreat = range < .37 && rest < 2
      if (hop > flight + .24 && (answer <= 0 || retreat || (rest <= 0 && !focused))) {
        begin(answer <= 0, retreat, eye)
        rest = 3.1 + 1.35 * cos(phase + sequence * 7.7)
      }
      const p = clamp(hop / flight, 0, 1)
      const arc = 4 * p * (1 - p)
      ground.lerpVectors(start, target, p)
      if (arc) ground.y = w.ground(ground.x, ground.z)
      actor.position.copy(ground)
      const yaw = actor.rotation.y
      const seek = range > .18 && interest > .1
        ? atan2(dx, dz) : .9 * sin(phase + .53 * t)
      actor.rotation.y += atan2(sin(seek - yaw), cos(seek - yaw)) * (1 - Math.exp(-dt * (interest > .1 ? 8 : 2)))
      const nod = clamp(atan2(eye.y - ground.y - .2, range) - .23, 0, .87)
      const lift = arc * (high ? 530 : 186)
      const squat = hop < 0 ? sin(-hop * PI / .14) : hop > flight ? sin(clamp((hop - flight) / .18, 0, 1) * PI) : 0
      const spring = 1 + .026 * sin(3.4 * t + phase) - .16 * squat + .065 * arc
      head.position.y = 182 * spring + lift
      head.scale.set(1 / sqrt(spring), spring, 1 / sqrt(spring))
      head.rotation.x = damp(head.rotation.x, -.07 - nod * interest + .05 * sin(phase + t * 3), 9, dt)
      head.rotation.z = .045 * sin(phase + t * 2.1) + attention * .21 * (index % 2 ? 1 : -1)
        + (high ? .2 * arc * sin(turn * p) : 0)
      const blink = (t + phase * 1.4 + .2) % (3.7 + index * .2)
      gaze.morphTargetInfluences![0] = Math.max(1 - smoothstep(abs(blink - .14), .014, .092),
        high ? smoothstep(arc, .53, .85) : 0)
      ears.forEach((ear, i) => {
        ear.rotation.z = ear.scale.x * (.09 * sin(phase + t * 3.4 + i * 1.7) + attention * .27
          - .32 * squat + arc * (high ? sin(4 * turn * p) * .47 : .28))
        ear.rotation.x = .15 * sin(phase + t * 2.2 + i * .6) - .2 * arc
      })
      toes.position.y = lift
      // Rotate the contacting feet and shadow together, never the gaze.
      if (ground.x !== slopeX || ground.z !== slopeZ) {
        const { x, z } = ground
        gx = (w.ground(x + .15, z) - w.ground(x - .15, z)) / .3
        gz = (w.ground(x, z + .15) - w.ground(x, z - .15)) / .3
        slopeX = x
        slopeZ = z
      }
      const facing = actor.rotation.y
      soot.rotation.x = -atan2(gx * sin(facing) + gz * cos(facing), 1)
      soot.rotation.z = atan2(gx * cos(facing) - gz * sin(facing), 1)
      soot.position.y = 11
      soot.material.opacity = .38 - .21 * arc
      soot.scale.setScalar(1 + .25 * arc)
      toes.rotation.set(soot.rotation.x + arc * .35, 0, soot.rotation.z)
      dust.visible = joy >= .21 && joy < 1.33
      if (dust.visible) {
        const q = (joy - .21) / 1.12
        for (let i = 0; i < dust.count; i++) {
          const angle = i * 2.4 + phase + q * 1.5, r = (220 + 155 * q) * (1 + .18 * sin(i))
          dummy.position.set(r * sin(angle), 465 + q * (775 + 275 * sin(i * 4)) - 550 * q * q, r * cos(angle))
          dummy.rotation.set(q * 6 + i, angle, q * 8 - i)
          dummy.scale.setScalar(sin(PI * q) ** .55)
          dummy.updateMatrix()
          dust.setMatrixAt(i, dummy.matrix)
        }
        dust.instanceMatrix.needsUpdate = true
      }
    }
    colony.push({ ground, target, respond: delay => {
      if (joy > 1.1) answer = Math.min(answer, delay)
    }, step })
  })
  return (time, dt, eye) => {
    for (const actor of colony) actor.step(time, dt, eye)
  }
}
