import {
  BufferGeometry, Color, DoubleSide, DynamicDrawUsage, Float32BufferAttribute,
  Frustum, InstancedMesh, Matrix4, Mesh, MeshLambertMaterial, Object3D, Sphere, Vector3,
} from 'three'
import type { Update, World } from './world'

const { sin, cos, PI, sqrt, max, min, exp } = Math
const tau = 2 * PI

// Both species have the same split, streaming tail. A minnow propels itself
// from the spine. The larger kites ripple their broad wings to glide.
function swimmer(kite: boolean) {
  const vertices: number[] = [], colors: number[] = [], uv: number[] = [], triangles: number[] = []
  const waves: [number[], number[]] = [[], []]
  const ink = 0x17244b, pearl = 0xfff6cc, sun = 0xffbc49
  const back = kite ? 0x244093 : 0xff7139
  const mid = kite ? 0x168fb7 : 0xffbc37
  const flash = kite ? 0x88fff4 : 0xfffa97
  const color = new Color()

  // Bake the sine and cosine components of a travelling wave as two relative
  // morph targets. Any phase is then just two weights per instance.
  function point(x: number, y: number, z: number, pigment: number, wing = 0) {
    vertices.push(x, y, z)
    uv.push(.66 + .44 * x, .5 + .48 * z)
    color.setHex(pigment).toArray(colors, colors.length)
    const tail = max(0, .12 - x)
    const sway = tail ** 1.5 * (kite ? .113 : .175)
    const lift = wing ** 1.3 * (kite ? .24 : .17)
    const lag = tail * 4.7, feather = wing * 1.8 - x * 2.3
    waves[0].push(0, lift * cos(feather) + sway * .28 * sin(lag), sway * cos(lag))
    waves[1].push(0, -lift * sin(feather) + sway * .28 * cos(lag), -sway * sin(lag))
  }

  function patch(rows: number, cols: number, wrap: boolean, flip: boolean,
    emit: (s: number, t: number, row: number, col: number) => void) {
    const first = vertices.length / 3, stride = cols + (wrap ? 0 : 1)
    for (let i = 0; i <= rows; i++) {
      for (let j = 0; j < stride; j++) {
        emit(i / rows, j / cols, i, j)
        if (i === rows || j === cols) continue
        const a = first + i * stride + j, b = a + stride
        const d = first + i * stride + (j + 1) % stride, c = d + stride
        if (flip) triangles.push(a, c, b, a, d, c)
        else triangles.push(a, b, c, a, c, d)
      }
    }
  }

  // Shoulder-heavy silhouette, a cream belly and swept bands across the back.
  const profile = [
    [.54, 0], [.515, .39], [.435, .76], [.33, .93], [.235, 1],
    [.19, 1], [.145, .99], [.08, .94], [-.11, .75], [-.17, .66],
    [-.22, .57], [-.28, .43], [-.4, .23], [-.53, .14], [-.58, 0],
  ]
  patch(profile.length - 1, kite ? 14 : 10, true, false, (_, t, i) => {
    const [center, size] = profile[i], h = cos(t * tau)
    const x = center - .085 * max(0, h) ** 3 * size
    const band = i === 5 || i === 10
    const pigment = h < -.2 ? pearl : band ? (kite ? flash : pearl)
      : h < .55 || i === 1 || i === 13 ? mid : i === 7 && kite ? ink : back
    point(x, size * h * (kite ? .149 : .18), size * sin(t * tau) * (kite ? .25 : .15), pigment)
  })

  for (const sign of [-1, 1]) {
    // Deep indigo eyes, raised above the fins so they read through the water.
    const normal = new Vector3(.33, .56, .8 * sign).normalize()
    const right = new Vector3(normal.z, 0, -normal.x).normalize()
    const up = normal.clone().cross(right)
    const center = new Vector3(.315, kite ? .066 : .075, sign * (kite ? .184 : .103))
    const eye = (origin: Vector3, radius: number, glint: boolean) => {
      const rings = kite ? 4 : 3
      patch(glint ? 1 : rings, glint ? 6 : kite ? 12 : 8, true, false, (s, t, row) => {
        const depth = glint ? .05 : sqrt(1 - s * s)
        const p = origin.clone().addScaledVector(normal, radius * depth)
          .addScaledVector(right, radius * s * cos(t * tau))
          .addScaledVector(up, radius * s * sin(t * tau))
        point(p.x, p.y, p.z, glint ? 0xffffff : row === rings ? sun : 0x171733)
      })
    }
    eye(center, .079, false)
    eye(center.clone().addScaledVector(up, .024).addScaledVector(normal, .078), .021, true)

    // Two little curling sun feelers set the kites apart from ordinary rays.
    if (kite) patch(10, 6, true, sign > 0, (s, t, row) => {
      const bulb = exp(-((s - .81) ** 2) * 75)
      const width = (.023 + .035 * bulb) * min(1, (1 - s) * 6)
      const x = .417 + .286 * s
      const y = -.021 + .132 * s * s + width * cos(t * tau)
      const z = sign * (.073 + .171 * sin(s * 2.55) + width * sin(t * tau))
      point(x, y, z, row > 8 ? pearl : row >= 6 ? sun : row < 2 ? back : flash)
    })

    // Scalloped manta wings, or swept leaf-shaped fins on the small fish.
    patch(kite ? 18 : 6, kite ? 16 : 5, false, sign > 0, (s, t, row, col) => {
      const arch = sin(PI * s)
      const z = sign * ((kite ? .118 : .076) + (kite ? .911 : .343) * s)
      const x = kite ? .26 + .15 * arch - .41 * s -
        t * (.62 - .60 * s + arch * (.46 + .063 * cos(s * tau * 3)))
        : .12 - .51 * s - t * (.23 - .216 * s + arch * .19)
      const y = (kite ? .027 : -.04) + arch * (.031 + .045 * sin(PI * t)) - s * .046
      const spot = ((s - .55) * 4.1) ** 2 + ((t - .435) * 4.6) ** 2
      let pigment = back
      if (!kite) pigment = col === 0 || col === 5 ? pearl : col === 1 ? sun : back
      else if (col === 0 || col === 16 || row === 18) pigment = pearl
      else if (col === 1 || col === 15) pigment = mid
      else if (spot < 1) pigment = spot < .16 ? pearl : spot < .49 ? sun : ink
      else if ((col === 3 && row < 12) || (row % 3 === 0 && col === 12)) pigment = flash
      point(x, y, z, pigment, s)
    })

    // The two pennants broaden into teardrops before tapering to fine tips.
    patch(12, 4, true, sign < 0, (s, t, row, col) => {
      const width = .011 * (1 - s) + (kite ? .022 : .044) * sin(s * PI) ** 2 +
        .061 * exp(-((s - .78) ** 2) * 90)
      const x = -.42 - (kite ? 1.04 : .79) * s
      const z = sign * (.021 + (kite ? .174 : .234) * s + width * sin(t * tau))
      const y = .065 * sin(s * 4) + .57 * width * cos(t * tau)
      point(x, y, z, col === 1 || col === 3 || row >= 11 ? pearl : row >= 7 ? sun : mid)
    })
  }

  const geometry = new BufferGeometry()
  const attr = (data: number[]) => new Float32BufferAttribute(data, 3)
  geometry.setIndex(triangles)
  geometry.setAttribute('position', attr(vertices))
  geometry.setAttribute('color', attr(colors))
  geometry.setAttribute('uv', new Float32BufferAttribute(uv, 2))
  geometry.computeVertexNormals()
  geometry.morphTargetsRelative = true
  geometry.morphAttributes.position = waves.map(attr)
  function poseNormals(wave: number[], weight: number) {
    const pose = new BufferGeometry()
    pose.setIndex(geometry.index)
    pose.setAttribute('position', attr(vertices.map((p, i) => p + weight * wave[i])))
    pose.computeVertexNormals()
    return pose.getAttribute('normal')
  }
  // Center the normal difference so both halves of a beat catch the same light.
  geometry.morphAttributes.normal = waves.map(wave => {
    const delta = poseNormals(wave, 1), opposite = poseNormals(wave, -1)
    for (let i = 0; i < delta.array.length; i++) delta.array[i] = (delta.array[i] - opposite.array[i]) * .5
    return delta
  })
  return geometry
}

export interface Circuit {
  cx: number, cz: number // center
  nx: number, nz: number // direction away from the beach
  a: number, b: number // radii along and across the beach
}

// Sample the swept swimming lane including room for a startled sidestep.
function fits(w: World, loop: Circuit, radius: number, deep: number) {
  const { cx, cz, nx, nz, a, b } = loop
  for (let j = 0; j < 40; j++) {
    const theta = tau * j / 40
    const side = a * sin(theta), out = -b * cos(theta)
    const px = cx + nz * side + nx * out, pz = cz - nx * side + nz * out
    if (w.rock(px + .16 * nx, pz + .16 * nz, radius + .2)) return false
    for (let k = 0; k < 6; k++) {
      const u = radius * sin(k * tau / 6), v = radius * cos(k * tau / 6) + .14
      if (w.ground(px + nz * u + nx * v, pz - nx * u + nz * v) >= -deep) return false
    }
  }
  return true
}

function findCircuit(w: World, angle: number | null, kite: boolean) {
  // A short lane tucked into the narrow inlet beside the trail.
  if (angle === null) {
    for (const cx of [-6.02, -6.286, -6.737, -7.48]) {
      const loop = { cx, cz: 4.94, nx: 0, nz: -1, a: 1.191, b: .577 }
      if (fits(w, loop, .59, .35)) return loop
    }
    return
  }
  // Other circuits run parallel to a local depth contour.
  const dx = cos(angle), dz = sin(angle)
  const radius = kite ? 1.03 : .66
  const deep = kite ? .55 : .39
  for (const slide of [0, -3, 3, -6, 6]) {
    const startX = 1 + dz * slide, startZ = 3 - dx * slide
    let r = 1
    while (r < 39 && w.ground(startX + dx * r, startZ + dz * r) > -deep) r += .4
    if (r >= 39) continue
    const x = startX + dx * r, z = startZ + dz * r
    const gx = w.ground(x - 1, z) - w.ground(x + 1, z)
    const gz = w.ground(x, z - 1) - w.ground(x, z + 1)
    const norm = Math.hypot(gx, gz)
    const nx = norm > .01 ? gx / norm : dx, nz = norm > .01 ? gz / norm : dz
    const a = kite ? 3.35 : 2.65, b = kite ? 1.76 : 1.24
    for (const step of [0, .65, 1.45]) {
      const reach = b + radius + step
      const loop = { cx: x + nx * reach, cz: z + nz * reach, nx, nz, a, b }
      if (fits(w, loop, radius, deep)) return loop
    }
  }
}

function batch(w: World, kite: boolean, count: number) {
  const geometry = swimmer(kite)
  const material = new MeshLambertMaterial({ vertexColors: true, side: DoubleSide })
  material.name = 'paint'
  const pose = new Mesh(geometry, material)
  const mesh = new InstancedMesh(geometry, material, count)
  mesh.name = kite ? 'Tide kites' : 'Sun pennants'
  mesh.instanceMatrix.setUsage(DynamicDrawUsage)
  mesh.frustumCulled = false // visibility is checked per shoal
  mesh.setMorphAt(0, pose)
  mesh.setColorAt(0, new Color())
  mesh.instanceColor!.setUsage(DynamicDrawUsage)
  w.root.add(mesh)
  return { mesh, pose, size: 0 }
}

export function swimLanes(w: World) {
  return [3.03, 2.37, 1.47, .51, -.53, -1.53, -2.23, null].flatMap((angle, i) => {
    const kite = i === 0 || i === 4
    const circuit = findCircuit(w, angle, kite)
    if (!circuit) return []
    // A small arc-length table keeps the followers spaced even on a tight bend.
    const { a, b } = circuit
    const length = [0]
    for (let j = 0; j < 96; j++) {
      const t = tau * (j + .5) / 96
      length.push(length[j] + Math.hypot(a * cos(t), b * sin(t)) * tau / 96)
    }
    return [{
      ...circuit, kite, length, travel: i * 4.35 + 1.45,
      count: angle === null ? 4 : kite ? 6 : 4 + i % 3,
      pace: angle === null ? .52 : .71,
      phase: i * 3.4, burst: 0, away: 0, cooldown: 0, resting: false,
    }]
  })
}

export function createShoals(w: World): Update {
  const schools=swimLanes(w)
  const golds = batch(w, false, schools.length * 6 || 1), kites = batch(w, true, 2)
  golds.mesh.userData.circuits=schools.length
  const body = new Object3D(), closest = new Vector3()
  const frustum = new Frustum(), projection = new Matrix4(), bounds = new Sphere()
  const tint = [0xffffff, 0xffccb3, 0xffea95, 0xffb5b9, 0xffffff].map(c => new Color(c))
  const update: Update = (time, dt, eye) => {
    kites.size = golds.size = 0
    w.camera.updateWorldMatrix(true, false)
    frustum.setFromProjectionMatrix(projection.multiplyMatrices(w.camera.projectionMatrix, w.camera.matrixWorldInverse))
    for (const flock of schools) {
      const { cx, cz, nx, nz, a, b, length } = flock
      flock.cooldown = max(0, flock.cooldown - dt)
      flock.burst *= exp(-dt * 1.9)
      flock.away += (flock.burst - flock.away) * (1 - exp(-dt * 5))
      flock.travel += dt * (flock.pace + .13 * cos(time * .82 + cx) + 1.4 * flock.burst)
      flock.phase += dt * (1 + .95 * flock.burst)
      // Keep time and reactions running even when the school is out of shot.
      const distance = (eye.x - cx) ** 2 + (eye.z - cz) ** 2
      if (distance > 12 ** 2) flock.resting = false
      if (distance > 32 ** 2) continue
      bounds.center.set(cx, -.25, cz)
      bounds.radius = a + 1.6
      const visible = frustum.intersectsSphere(bounds)
      if (!visible && distance > 12 ** 2) continue
      let near = Infinity
      for (let i = 0; i < flock.count; i++) {
        const kite = flock.kite && i === 0
        const lap = length[96], phase = flock.phase + i * 2.39
        const d = ((flock.travel - i * .69 - (flock.kite && !kite ? 1.13 : 0)) % lap + lap) % lap
        let j = 0
        while (j < 95 && length[j + 1] < d) j++
        const theta = tau / 96 * (j + (d - length[j]) / (length[j + 1] - length[j]))
        const u = a * sin(theta), v = -b * cos(theta)
        const du = a * cos(theta), dv = b * sin(theta)
        const speed = Math.hypot(du, dv)
        const lane = kite ? 0 : .165 * (i % 2 ? -1 : 1) + .055 * sin(phase * 1.5)
        const side = u - lane * dv / speed
        const out = v + lane * du / speed + .58 * flock.away
        const x = cx + nz * side + nx * out, z = cz - nx * side + nz * out
        const y = (kite ? -.305 : -.217) + .022 * sin(phase * 1.77) - .032 * flock.away
        body.position.set(x, y, z)
        const dist = body.position.distanceToSquared(eye)
        if (dist < near) { near = dist; closest.copy(body.position) }
        if (!visible) continue
        const school = kite ? kites : golds
        const id = school.size++
        const beat = (kite ? 2.85 : 7.4) * phase + .28 * sin(phase * 2.1)
        const radius = kite ? .664 : .307 + .046 * sin(i * 3.71 + cz)
        body.scale.setScalar(radius)
        const heading = Math.atan2(nx * du - nz * dv, nz * du + nx * dv)
        body.rotation.set(.055 * sin(phase) + .035 * flock.burst, heading, .04 * cos(phase * 1.77), 'YZX')
        body.updateMatrix()
        school.mesh.setMatrixAt(id, body.matrix)
        school.mesh.setColorAt(id, tint[kite ? 0 : i % tint.length])
        school.pose.morphTargetInfluences![0] = sin(beat)
        school.pose.morphTargetInfluences![1] = cos(beat)
        school.mesh.setMorphAt(id, school.pose)
      }
      if (near > 7 * 7) flock.resting = false
      if (dt > 0 && !flock.resting && flock.cooldown <= 0 && near < (flock.kite ? 4.8 : 3.95) ** 2) {
        flock.burst = 1
        flock.cooldown = 11
        flock.resting = true
        w.sound('splash', closest.clone())
      }
    }
    for (const { mesh, size } of [golds, kites]) {
      mesh.count = size
      mesh.visible = size > 0
      if (!size) continue
      mesh.morphTexture!.needsUpdate = true
      mesh.instanceMatrix.needsUpdate = true
      mesh.instanceColor!.needsUpdate = true
    }
  }
  update(0, 0, w.camera.position)
  return update
}
