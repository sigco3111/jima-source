import {
  BufferGeometry, Color, DoubleSide, Float32BufferAttribute, InstancedMesh,
  MathUtils, Mesh, MeshBasicMaterial, MeshLambertMaterial, Object3D, Sphere, Vector3
} from 'three'
import { random } from './math.ts'
import type { Update, World } from './world.ts'

const { cos, sin, PI } = Math
const turn = 2 * PI
const { smoothstep, lerp, clamp } = MathUtils
const V = Vector3

// A stem, bell and all their details share one topology between the nodding
// and upright poses. The GPU blends the painted colors as the bell wakens.
class Surface {
  positions: number[] = []
  colors: number[] = []
  indices: number[] = []

  patch(rows: number, sides: number, sample: (t: number, a: number) => [Vector3, Color], wrap = true) {
    const stride = wrap ? sides : sides + 1
    for (let i = 0; i <= rows; i++) for (let j = 0; j < stride; j++) {
      const [point, color] = sample(i / rows, j / sides)
      const n = this.positions.length / 3
      this.positions.push(point.x, point.y, point.z)
      this.colors.push(color.r, color.g, color.b)
      if (i === rows || j === sides) continue
      const b = n + 1 - (j + 1 === stride ? stride : 0)
      this.indices.push(n, b, n + stride, b, b + stride, n + stride)
    }
  }

  tube(axis: (t: number) => Vector3, radius: (t: number) => number, color: (t: number) => Color, steps: number, sides: number) {
    this.patch(steps, sides, (t, a) => {
      const dir = axis(Math.min(t + .001, 1)).sub(axis(Math.max(t - .001, 0))).normalize()
      const up = new V(-dir.y, dir.x, 0).normalize()
      const side = dir.cross(up)
      const point = axis(t).addScaledVector(up, radius(t) * cos(turn * a)).addScaledVector(side, radius(t) * sin(turn * a))
      return [point, color(t)]
    })
  }

  geometry() {
    const g = new BufferGeometry()
    g.setIndex(this.indices)
    g.setAttribute('position', new Float32BufferAttribute(this.positions, 3))
    g.setAttribute('color', new Float32BufferAttribute(this.colors, 3))
    g.computeVertexNormals()
    return g
  }
}

function grow(open: number, far = false) {
  const green = new Surface()
  const blue = new Surface()
  const stem = (t: number) => new V(
    -.082 * sin(PI * t) + .115 * t ** 6,
    -.08 + 1.04 * t - (.092 - .062 * open) * t ** 16,
    .042 * sin(turn * t)
  )
  green.tube(t => stem(1 - (1 - t) ** 1.6), t => .021 - .011 * t + .014 * t ** 10,
    t => new Color(0x194053).lerp(new Color(0x79be77), t ** 3), far ? 10 : 20, far ? 4 : 7)

  // Broad folded leaf blades taper to curled, translucent-looking tips.
  const spread = [.56, -1.21, 1.77, -.39, -1.47, 1.31]
  for (let i = 0; i < spread.length; i++) {
    const upper = i > 3
    const base = stem(upper ? .47 + .18 * (i - 4) : .11 + .042 * i)
    const angle = spread[i]
    const forward = new V(cos(angle), 0, sin(angle))
    const across = new V(-forward.z, 0, forward.x)
    const length = upper ? .23 : .38 - i * .024
    const ribs = far ? [-1, -.25, 0, .25, 1] : [-1, -.94, -.7, -.09, 0, .09, .7, .94, 1]
    green.patch(far ? 5 : 9, ribs.length - 1, (t, v) => {
      const u = ribs[Math.round(v * (ribs.length - 1))]
      const edge = Math.abs(u)
      const arch = sin(t * PI) ** .76
      const width = length * (.26 + .03 * cos(i * 5)) * arch * (1 + .09 * sin(turn * t * 3 + i))
      const p = base.clone().addScaledVector(forward, length * t ** 1.46)
        .addScaledVector(across, width * (u + .27 * sin(t * 5 + i)))
      p.y += length * ((.42 + .14 * open) * t + (.44 + .10 * sin(i)) * sin(t * 2.9))
        + width * (.37 * edge - .5 * u * cos(i + 3 * t))
      const shade = new Color(0x0f4651).lerp(new Color(0x35a594), t * .8 + v * .15)
      if (u === 0) shade.lerp(new Color(0xc2ea8c), .56)
      if (edge === .94) shade.lerp(new Color(0x7fdaa1), t * t)
      if (edge === 1) shade.multiplyScalar(.5)
      if (edge === .7 && cos(t * 29 + i + u) > .6) shade.lerp(new Color(0xa9d57e), t * .29)
      return [p, shade.lerp(new Color(0xe2f6a6), t ** 7 * .73)]
    }, false)
  }

  const tilt = lerp(-.6, .82, open)
  const root = stem(1)
  const axis = new V(cos(tilt), sin(tilt), 0)
  const radial = new V(-axis.y, axis.x, 0)
  function polar(h: number, r: number, angle: number) {
    const p = root.clone().addScaledVector(axis, h).addScaledVector(radial, r * cos(angle))
    p.z += r * sin(angle)
    return p
  }

  // Indigo throat, fluted glass walls and a scalloped, sunlit lip. Painting
  // transmission into the facets avoids sorting translucent overlapping petals.
  const profile = [
    // length, sleeping radius, open radius, shadow, sunlight
    [0, .0001, .0001, 0x172646, 0x4079ac],
    [.005, .023, .021, 0x1e367e, 0x4771c8],
    [.027, .052, .042, 0x273583, 0x4a82de],
    [.065, .078, .061, 0x304ba7, 0x519dee],
    [.106, .085, .075, 0x2764c7, 0x67c8ff],
    [.153, .08, .091, 0x248dd4, 0x7fe6ff],
    [.186, .068, .107, 0x327dcf, 0x85efff],
    [.206, .066, .13, 0x249dcc, 0x9efff2],
    [.213, .07, .147, 0x45c8db, 0xc8fff4],
    [.211, .072, .150, 0x364885, 0x358399],
    [.209, .075, .154, 0xffb572, 0xfff0ae],
    [.202, .076, .155, 0xd66457, 0xffc077]
  ]
  function petal(row: number, a: number) {
    const [h, bud, bloom, deep, light] = profile[row]
    const angle = a + .35 * row / profile.length
    const fold = .5 + .5 * cos(5 * a)
    const lip = smoothstep(row, 3, 8)
    const r = lerp(bud, bloom, open) * (1 + (.075 + .14 * lip) * (fold - .5) + .03 * sin(3 * a))
    const p = polar(h + lip * (.05 * fold - .022 + .006 * sin(2 * a)), r, angle)
    const highlight = .45 * fold ** 2 + .38 * (.5 + .5 * cos(angle)) + open * .16
    const c = new Color(deep).lerp(new Color(light), Math.min(1, highlight))
    if (fold > .99 && row > 3 && row < 8) c.lerp(new Color(0xd0ffff), .24 + .32 * open)
    return { p, c }
  }
  const rows = far ? [1, 3, 4, 6, 8, 10, 11] : profile.map((_, i) => i)
  blue.patch(rows.length - 1, far ? 20 : 40, (t, a) => {
    const { p, c } = petal(rows[Math.round(t * (rows.length - 1))], turn * a)
    return [p, c]
  })

  // Tapered sepals and little constellations of freckles follow the ribs.
  if (!far) for (let i = 0; i < 5; i++) {
    const a = turn * i / 5
    green.patch(4, 2, (t, v) => {
      const edge = Math.abs(v * 2 - 1)
      const radius = lerp(.102, .077, open) * sin(t * 1.3)
      const p = polar(.085 * t ** 1.6, .018 + radius * .83 - .008 * t * edge,
        a + .56 + (v - .5) * (1.01 - t))
      const c = new Color(0x197366).lerp(new Color(0xa6e18b), t * (1 - .65 * edge))
      return [p, c]
    }, false)
    for (let j = -1; j <= 1; j++) {
      const angle = a + j * turn / 40
      const row = j === 0 ? 6 : 5
      const { p } = petal(row, angle)
      const normal = p.clone().sub(root).projectOnPlane(axis).normalize()
      const across = axis.clone().cross(normal)
      const along = petal(row + 1, angle).p.sub(petal(row - 1, angle).p).normalize()
      const radius = j === 0 ? .006 : .0036
      blue.patch(1, 7, (t, s) => {
        const d = p.clone().addScaledVector(normal, .0016)
          .addScaledVector(along, 1.65 * radius * t * cos(turn * s))
          .addScaledVector(across, radius * t * sin(turn * s))
        return [d, new Color(t ? 0xffe7a5 : 0xfffdef)]
      })
    }
  }

  // One central lantern and twin curling filaments with golden anthers.
  function pearl(centre: Vector3, size: number) {
    blue.patch(far ? 3 : 6, far ? 5 : 9, (t, a) => {
      const p = polar(-size * 1.52 * cos(PI * t), size * sin(PI * t), a * turn)
      const c = new Color(0xdb4e47).lerp(new Color(0xffce62), t * t)
      return [p.sub(root).add(centre), c.lerp(new Color(0xfffde1), t ** 4)]
    })
  }
  for (let i = -1; i <= 1; i++) {
    if (far && i !== 0) continue
    const thread = (t: number) => i === 0 ? polar(t * .26, 0, 0) :
      polar((.259 + .034 * open) * t, (.053 + .03 * open) * sin(2.52 * t), i * PI / 2 + 5.4 * t)
    blue.tube(thread, () => i === 0 ? .009 : .005,
      t => new Color(0xf46b51).lerp(new Color(0xffebaf), t), i === 0 ? 2 : 17, 5)
    pearl(thread(1), i === 0 ? .023 : .012)
  }
  return { stalk: green.geometry(), flower: blue.geometry(), tip: polar(.3, 0, 0) }
}

function poses(rest: BufferGeometry, awake: BufferGeometry) {
  for (const key of ['position', 'normal', 'color'] as const) {
    rest.morphAttributes[key] = [awake.getAttribute(key)]
  }
  return rest
}

// Feathered, four-point pollen with a warm core. Soft edges use vertex alpha.
function glint() {
  const g = new BufferGeometry()
  const positions = [0, 0, 0], colors = [1, 1, .91, 1], indices: number[] = []
  for (let i = 0; i < 16; i++) {
    const a = turn * i / 16
    const radius = i % 4 === 0 ? 1 : .28
    const n = 1 + i * 2, next = 1 + (i + 1) % 16 * 2
    positions.push(.36 * radius * cos(a), .48 * radius * sin(a), 0, radius * cos(a), 1.3 * radius * sin(a), 0)
    colors.push(1, .84, .42, 1, 1, .45, .09, 0)
    indices.push(0, n, next, n, n + 1, next, next, n + 1, next + 1)
  }
  g.setIndex(indices)
  g.setAttribute('position', new Float32BufferAttribute(positions, 3))
  g.setAttribute('color', new Float32BufferAttribute(colors, 4))
  return g
}

export function createBells(w: World, spots: [number, number][]): Update {
  if (!spots.length) return () => {}
  const rest = grow(0), awake = grow(1), distant = grow(0, true)
  const plants = spots.map(([x, z]) => {
    const rand = random(Math.round(x * 9337 + z * 15121))
    const anchor = new Object3D()
    anchor.position.set(x, w.ground(x, z) + .9, z)
    w.root.add(anchor)
    const start = rand() * turn
    const count = 3 + Math.floor(3 * rand())
    const stems = Array.from({ length: count }, (_, i) => {
      const angle = start + (i ? (i - 1) * turn / (count - 1) : .81) + .33 * rand()
      const r = i ? .181 + .067 * rand() : 0
      const sx = x + cos(angle) * r, sz = z + sin(angle) * r
      return {
        foot: new V(sx, w.ground(sx, sz), sz), mouth: new V(),
        scale: i ? .78 + .17 * rand() : 1 + .07 * rand(),
        angle, phase: rand() * turn, open: 0
      }
    })
    const state = { anchor, stems, focused: false, age: Infinity, far: false }
    w.addAction({
      anchor, reach: 2.7, radius: .6,
      focus: on => { state.focused = on },
      enabled: () => state.age >= 2.6,
      use: () => {
        if (state.age < 2.6) return
        state.age = 0
        w.sound('chime', anchor.getWorldPosition(new V()))
      }
    })
    return state
  })

  const count = plants.reduce((sum, plant) => sum + plant.stems.length, 0)
  const leafPaint = new MeshLambertMaterial({ side: DoubleSide, vertexColors: true })
  const petalPaint = new MeshBasicMaterial({ side: DoubleSide, vertexColors: true })
  const batch = (stalk: BufferGeometry, flower: BufferGeometry) => {
    const foliage = new InstancedMesh(stalk, leafPaint, count)
    const bells = new InstancedMesh(flower, petalPaint, count)
    foliage.receiveShadow = true
    const bounds = new Sphere()
    foliage.boundingSphere = bells.boundingSphere = bounds
    w.root.add(foliage, bells)
    return { foliage, bells, bounds, n: 0 }
  }
  const full = batch(poses(rest.stalk, awake.stalk), poses(rest.flower, awake.flower))
  const light = batch(distant.stalk, distant.flower)
  full.foliage.castShadow = full.bells.castShadow = true
  const batches = [full, light]
  const pose = new Mesh(full.foliage.geometry, leafPaint)
  // Allocate at full capacity even when the player starts far from every bloom.
  full.foliage.setMorphAt(0, pose)
  full.bells.setMorphAt(0, pose)
  const pollenCount = 32
  const pollen = new InstancedMesh(glint(),
    new MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false }),
    plants.length * pollenCount)
  const pollenBounds = new Sphere()
  pollen.boundingSphere = pollenBounds
  w.root.add(pollen)

  const update: Update = (time, dt, eye) => {
    let dustIndex = 0
    pollenBounds.makeEmpty()
    for (const group of batches) {
      group.n = 0
      group.bounds.makeEmpty()
    }
    for (const plant of plants) {
      const { anchor, stems, focused } = plant
      plant.age += dt
      const age = plant.age
      const active = age < 2.6
      const span = eye.distanceTo(anchor.position)
      // Switch only at a distance where the freckles are subpixel. Keep normal
      // frustum tests per render pass so the reflected view also sees the stems.
      plant.far = !active && !focused && span > (plant.far ? 11 : 13)
      const group = plant.far ? light : full
      group.bounds.expandByPoint(anchor.position)
      const near = 1 - smoothstep(span, 1.6, 3.75)
      // Sample the meadow wind at the roots and let the tips lag the gust.
      const { x, z } = anchor.position
      const gust = sin(.74 * x - .24 * z + 2.07 * time + sin(.86 * z - .49 * time) - .22)
      const breeze = .55 * gust + .24 * sin(1.73 * x + .84 * z + 3.12 * time)
      for (const stem of stems) {
        const { phase, angle } = stem
        const roll = sin(time * 3.5 + phase)
        const kick = active ? .095 * sin(14 * age) * Math.exp(-3.5 * age) : 0
        const dx = stem.foot.x - eye.x, dz = stem.foot.z - eye.z
        const push = span < 1.7 ? .62 * (1 - smoothstep(dx * dx + dz * dz, .035, .42)) : 0
        const target = active || focused ? 1 : clamp(.02 + .02 * roll + near * (1 + .2 * sin(phase)), 0, 1)
        stem.open = lerp(stem.open, target, 1 - Math.exp(-dt * (active ? 9 : 4)))
        pose.morphTargetInfluences![0] = stem.open
        pose.position.copy(stem.foot)
        pose.rotation.set(.021 * gust + .009 * sin(time * 1.72 + phase) + sin(angle) * kick + dz * push, -angle,
          .027 + .059 * breeze + .012 * roll - cos(angle) * kick - dx * push, 'ZXY')
        pose.scale.setScalar(stem.scale)
        pose.updateMatrix()
        const index = group.n++
        group.foliage.setMatrixAt(index, pose.matrix)
        group.bells.setMatrixAt(index, pose.matrix)
        if (!plant.far) {
          stem.mouth.lerpVectors(rest.tip, awake.tip, stem.open).applyMatrix4(pose.matrix)
          full.foliage.setMorphAt(index, pose)
          full.bells.setMorphAt(index, pose)
        }
      }

      // Two spirals rise from the actual stamen positions and peel off downwind.
      for (let i = 0; i < (active ? pollenCount : near > .25 ? stems.length : 0); i++) {
        const life = active ? (age - .028 * i) / 1.72 : (time * .73 + .37 * i) % 1
        if (life <= 0 || life >= 1) continue
        const p = i * 2.39996
        const a = PI * (i % 2) + .22 * sin(p) + life * turn * 1.82
        const r = active ? (.33 + .082 * cos(p)) * sin(life * 2.6) : .042
        pose.position.copy(stems[i % stems.length].mouth)
        if (active) pose.position.lerp(anchor.position, smoothstep(life, 0, .33))
        pose.position.x += cos(a) * r - life * life * (active ? .67 : .08)
        pose.position.z += sin(a) * r
        pose.position.y += life * (active ? 1.42 + .15 * sin(p) : .17)
        const scale = active ? .029 + .017 * sin(p + time * 7) : .018 * near
        pose.scale.setScalar(scale * sin(life * PI) ** .55 * Math.min(1, eye.distanceTo(pose.position) * 1.8))
        pose.quaternion.copy(w.camera.quaternion)
        pose.rotateZ(p + time * .88)
        pose.updateMatrix()
        pollenBounds.expandByPoint(pose.position)
        pollen.setMatrixAt(dustIndex++, pose.matrix)
      }
    }
    for (const { foliage, bells, bounds, n } of batches) {
      foliage.visible = bells.visible = n > 0
      foliage.count = bells.count = n
      if (n === 0) continue
      bounds.radius += 1.55
      foliage.instanceMatrix.needsUpdate = bells.instanceMatrix.needsUpdate = true
    }
    if (full.n) full.foliage.morphTexture!.needsUpdate = full.bells.morphTexture!.needsUpdate = true
    pollenBounds.radius += .07
    pollen.visible = dustIndex > 0
    pollen.count = dustIndex
    if (dustIndex) pollen.instanceMatrix.needsUpdate = true
  }
  update(0, 0, w.camera.position)
  return update
}
