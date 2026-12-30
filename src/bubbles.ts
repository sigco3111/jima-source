import * as T from 'three'
import { atmosphere, lightDirection, skyPhase } from './atmosphere.ts'
import { random, smooth, TAU } from './math.ts'
import type { Gait } from './gait.ts'
import type { Update, World } from './world.ts'

const { sin, cos, exp, abs } = Math
const limit = 18, flecks = 11

// Face each bead toward the current eye, including the reflected camera.
// Keep the smile's expression readable from either side of the head.
const vertexShader = `
attribute vec4 bead;
attribute vec4 film;
uniform vec3 uLeft, uRight;
varying vec4 vFilm;
varying vec2 vDisc;
varying vec3 vAcross, vUp, vToward, vRay;
float clearEye(vec3 eye){
  vec3 p=eye-cameraPosition;
  vec3 b=bead.xyz-cameraPosition;
  float depth=dot(p,b)/max(.0001,dot(b,b));
  if(depth<.8)return 1.;
  float gap=length(p-b*depth)-bead.w*depth;
  return smoothstep(.431,.593,gap);
}
void main(){
  vec3 c=(modelViewMatrix*vec4(bead.xyz,1.)).xyz;
  vec3 n=normalize(-c+vec3(0.,0.,.0001));
  vec3 x=normalize(vec3(n.z,0.,-n.x)+vec3(.00001,0.,0.));
  vec3 y=cross(n,x);
  vAcross=(vec4(x,0.)*viewMatrix).xyz;
  vUp=(vec4(y,0.)*viewMatrix).xyz;
  vToward=(vec4(n,0.)*viewMatrix).xyz;
  vFilm=film;
  float eyeFade=min(clearEye(uLeft),clearEye(uRight));
  vFilm.z*=mix(1.,eyeFade,smoothstep(.83,1.64,length(c)))*smoothstep(.16,.42,length(c));
  vDisc=position.xy;
  vec2 q=vDisc*vec2(1./film.w,film.w);
  if(film.x>1.5)q*=clamp(length(c)*.872,.42,1.);
  vRay=bead.xyz-cameraPosition+(q.x*vAcross+q.y*vUp)*bead.w;
  gl_Position=projectionMatrix*vec4(c+(q.x*x+q.y*y)*bead.w,1.);
}
`

const fragmentShader = `
${atmosphere}
uniform vec3 uLight, uLeft, uRight;
uniform float uTime;
uniform sampler2D uSky;
varying vec4 vFilm;
varying vec2 vDisc;
varying vec3 vAcross, vUp, vToward, vRay;

// Let an approaching player see the rim all the way to the pop, even if
// it projects larger than Momo's eyes. Only mask the patches over the eyes.
float eyeMask(vec3 eye){
  vec3 p=eye-cameraPosition;
  float d=dot(vRay,p)/max(.0001,dot(vRay,vRay));
  if(d<.8)return 1.;
  return smoothstep(.43,.58,length(p-d*vRay));
}

// Compress the same painted cloud plate as the skydome into the upper
// hemisphere. The opposite hemisphere catches the lagoon and warm sand.
vec3 reflectedSky(vec3 r,float night){
  float high=max(0.,r.y);
  vec3 c=mix(airColor(),vec3(.012,.112,.61),smoothstep(0.,.8,high));
  vec2 uv=vec2(.47+.31*r.x-.17*r.z+.008*sin(.21*uTime),high*.87+.01);
  vec3 clouds=texture2D(uSky,uv).rgb;
  c=mix(c,clouds,smoothstep(.057,.35,clouds.r));
  c=mix(c,vec3(1.,.465,.203)+clouds*.33,.72*sunsetAmount());
  float veil=high-.54-.14*sin(r.x*7.+r.z*3.+uTime*.12);
  vec3 blue=vec3(.049,.11,.284)+.28*clouds;
  blue+=vec3(.02,.79,.68)*exp(-13.*abs(veil));
  c=mix(c,blue,night);
  vec3 shore=mix(vec3(.02,.54,.69),vec3(.956,.657,.286),smoothstep(-.4,.7,r.x));
  c=mix(shore*(1.-night*.8),c,smoothstep(-.1,.08,r.y));
  c+=vec3(1.,.94,.69)*pow(max(0.,dot(uLight,r)),84.);
  return c;
}

void main(){
  vec2 p=vDisc;
  float radius=length(p);
  float px=clamp(.66*fwidth(radius),.005,.32);
  float phase=vFilm.y;
  float opacity=vFilm.z*min(eyeMask(uLeft),eyeMask(uRight));
  float night=nightAmount();
  vec3 pearl=mix(vec3(1.,.985,.87),vec3(.803,.996,1.),night);
  vec3 color=pearl;
  if(vFilm.x<.5){
    float z=sqrt(max(.0,1.-radius*radius));
    vec3 n=normalize(vAcross*p.x+vUp*p.y+vToward*z);
    vec3 sky=reflectedSky(reflect(-vToward,n),night);
    float sweep=sin(p.y*4.-p.x*2.+phase+uTime*.92);
    float thickness=8.8*z+3.94*p.y+2.32*p.x+1.14*sweep+phase;
    vec3 colors=.58+.42*cos(thickness+vec3(0.,-2.095,2.095));
    float edge=smoothstep(.61,.988,radius);
    float ink=smoothstep(.937-px,.978,radius);
    float inside=1.-smoothstep(1.-px,1.+px,radius);
    color=mix(sky,colors,.38+.48*edge);
    color=mix(color,vec3(.08,.206,.305),ink*(.59-.39*night));
    // Two sharply painted catchlights, and a ribbon of pearly interference.
    vec2 axis=normalize(vec2(dot(vAcross,uLight),dot(vUp,uLight))*.44+vec2(-.55,.7));
    vec2 q=vec2(dot(p,axis),dot(p,vec2(-axis.y,axis.x)));
    float arc=(1.-smoothstep(.038,.074+px,abs(radius-.776)))*smoothstep(.608,.72,q.x);
    float dot1=1.-smoothstep(.047,.08+px,length(q-vec2(.428,.483)));
    float dot2=1.-smoothstep(.027,.065+px,length(q-vec2(-.663,.391)));
    float sliver=(1.-smoothstep(.011,.03+px,abs(radius-.886)))*smoothstep(.49,.85,-q.x);
    float gleam=clamp(arc+dot1+.83*dot2+.84*sliver,0.,1.);
    float band=.5+.5*sin(12.17*p.y+2.5*sweep-.62*uTime);
    float alpha=.044+.084*band*band+.105*max(0.,p.y)+.57*edge;
    color=mix(color,pearl*1.19,gleam);
    opacity*=inside*mix(alpha,.996,gleam);
  }else if(vFilm.x<1.5){
    float angle=atan(p.y,p.x+.00001);
    float split=.51+.29*sin(5.*angle+phase)+.22*sin(9.*angle-phase);
    opacity*=(1.-smoothstep(.006,.025+px,abs(radius-.85)))*smoothstep(.22,.58,split);
  }else if(vFilm.x<2.5){
    float a=cos(phase),b=sin(phase);
    vec2 ray=abs(mat2(a,b,-b,a)*p);
    float light=exp(-17.*min(ray.x,ray.y)-2.8*radius);
    opacity*=min(1.,3.25*light+exp(-6.*radius))*(1.-smoothstep(.55,.99,radius));
  }else{
    color=mix(vec3(.325,.963,1.),vec3(1.,.76,.49),.55+.45*cos(phase));
    opacity*=1.-smoothstep(.44,.85+px*.4,radius);
  }
  gl_FragColor=vec4(color,opacity);
  #include <colorspace_fragment>
}
`

type Bubble = {
  age: number, life: number, swell: number, r: number, phase: number, speed: number,
  release: boolean, burst: number, gift: boolean,
  from: T.Vector3, normal: T.Vector3, p: T.Vector3
}

/** Create after the guardian. Call greet once for a successful pet action. */
export function createBubbles(w: World, gait: Gait): Update & { greet: () => void } {
  const nose = w.root.getObjectByName('Greet Momo')
  const head = nose?.parent
  const dome = w.root.getObjectByName('The silk aurora') as T.Mesh<T.BufferGeometry, T.ShaderMaterial> | undefined
  const uSky = dome?.material.uniforms.uSky ?? { value: null }
  const left = new T.Vector3(), right = new T.Vector3(), mouth = new T.Vector3()
  const clock = { value: 0 }
  const geometry = new T.InstancedBufferGeometry()
  geometry.setAttribute('position', new T.Float32BufferAttribute([-1,-1,0, 1,-1,0, 1,1,0, -1,1,0], 3))
  geometry.setIndex([0,1,2, 0,2,3])
  const attribute = () => new T.InstancedBufferAttribute(new Float32Array(4 * limit * (1 + flecks)), 4).setUsage(T.DynamicDrawUsage)
  const bead = attribute(), film = attribute()
  geometry.setAttribute('bead', bead)
  geometry.setAttribute('film', film)
  const material = new T.ShaderMaterial({
    transparent: true, depthWrite: false, vertexShader, fragmentShader,
    uniforms: { uHour: skyPhase, uTime: clock, uLight: { value: lightDirection }, uSky,
      uLeft: { value: left }, uRight: { value: right } }
  })
  const stream = new T.Mesh(geometry, material)
  stream.name = 'Momo • soap pearls'
  stream.renderOrder = 3
  stream.visible = false
  const bounds = geometry.boundingSphere = new T.Sphere()
  w.root.add(stream)
  let n = 0
  function mark(p: T.Vector3, r: number, type: number, phase: number, alpha: number, aspect = 1) {
    if (r < .002 || alpha <= 0) return
    bounds.expandByPoint(p)
    bead.setXYZW(n, p.x, p.y, p.z, r)
    film.setXYZW(n++, type, phase, alpha, aspect)
  }

  let rand = random(49231)
  const live: Bubble[] = []
  let untilNext = 0, last = -Infinity, reply = false, soundTime = -Infinity
  const local = new T.Vector3(), particle = new T.Vector3(), inverse = new T.Matrix4()
  function add(age: number, radius: number, speed?: number) {
    if (live.length >= limit) return
    live.push({
      age, r: radius, gift: speed !== undefined, phase: TAU * rand(), speed: speed ?? .79 + .47 * rand(),
      life: 3.4 + 2.34 * rand(), swell: .083 + radius * .85,
      from: new T.Vector3(), normal: new T.Vector3(), p: new T.Vector3(),
      release: false, burst: -1
    })
  }
  function burst(b: Bubble) {
    const t = b.burst / .572
    const size = Math.max(.081, b.r)
    mark(b.p, size * (1.1 + 2.6 * t), 1, b.phase, .95 * (1 - smooth(.019, .33, t)))
    for (let i = 0; i < flecks; i++) {
      const f = b.phase + 2.39996 * i
      const arc = size * (.84 + (1 - (1 - t) ** 3) * (1.19 + .57 * sin(f * 3.14)))
      particle.copy(b.p)
      particle.x += arc * cos(f) - .147 * t
      particle.z += arc * sin(f) * .7
      particle.y += arc * sin(f * 2.1) + .25 * t - .31 * t * t
      const star = i % 3 === 0
      const opacity = 1 - smooth(.16, .79 + .2 * cos(f), t)
      mark(particle, size * (star ? .46 : .123) * (1 - .49 * t), star ? 2 : 3, f + t, opacity)
    }
  }
  const update: Update = (time, dt, eye) => {
    if (!head || !nose) return
    const idle = gait.resting && !gait.pilot.active
    if (time < last || time - last > .5) {
      live.length = 0
      rand = random(49231)
      soundTime = -Infinity
      untilNext = 5.2
      if (idle) {
        add(3.17, .177)
        add(2.06, .086)
        add(.513, .128)
      }
    }
    clock.value = last = time
    head.updateWorldMatrix(true, false)
    inverse.copy(head.matrixWorld).invert()
    // The smile centre is 55 mm below the interaction anchor. These positions
    // inherit the real blink rig's bob, stretch, happy nod and walking roll.
    mouth.copy(nose.position).add(local.set(0, -.055, .012)).applyMatrix4(head.matrixWorld)
    left.set(-1.14, 2.5, 4.49).applyMatrix4(head.matrixWorld)
    right.set(1.14, 2.5, 4.47).applyMatrix4(head.matrixWorld)
    if (reply) {
      add(-.095, .173, 1.19)
      add(-.431, .074, 1.06)
      add(-.71, .115, 1.052)
      add(-1.064, .054, .949)
      add(-1.32, .088, .89)
      untilNext = 7 + 2 * rand()
    }
    reply = false
    if (idle && (untilNext -= dt) <= 0) {
      if (mouth.distanceToSquared(eye) < 144) w.sound('burble',mouth)
      const count = 2 + Math.floor(rand() * 3)
      let delay = 0
      for (let i = 0; i < count; i++) {
        add(-delay, i === 0 ? .126 + .075 * rand() : .05 + .083 * rand())
        delay += .39 + .49 * rand()
      }
      untilNext = delay + 5.8 + 3.65 * rand()
    }
    n = 0
    bounds.makeEmpty()
    for (let i = live.length - 1; i >= 0; i--) {
      const b = live[i]
      b.age += dt
      if (b.burst >= 0) {
        b.burst += dt
        if (b.burst >= .572) live.splice(i, 1)
        else burst(b)
        continue
      }
      if (!idle && !b.gift && !b.release) {
        live.splice(i, 1)
        continue
      }
      if (b.age <= 0) continue
      const radius = b.r * smooth(0, b.swell, b.age)
      const air = Math.max(0, b.age - b.swell)
      if (!b.release) {
        b.normal.set(0, 0, 1).transformDirection(head.matrixWorld)
        b.from.copy(mouth).addScaledVector(b.normal, radius + .006)
        b.release = air > 0
      }
      // A short exhalation, then buoyancy takes over and the island breeze
      // carries the detached bubble west independently of the walking shell.
      const t = b.speed * air
      const gust = 1 - exp(-1.58 * t)
      const drift = (.354 + .084 * sin(b.phase)) * t
      const sway = .096 * sin(2.7 * t + b.phase) * gust
      const forward = .941 * gust + .211 * t + sway
      const lateral = .485 * gust + .17 * t + sway
      b.p.copy(b.from).addScaledVector(b.normal, forward)
      b.p.x -= drift + b.normal.z * lateral
      b.p.z += b.normal.x * lateral
      b.p.y += (.388 + .085 * cos(b.phase)) * (t - .88 * gust) - .345 * gust * exp(-.35 * t) + .48 * sway
      const touch = air > .07 && b.p.y < eye.y + .36 + radius && b.p.y > eye.y - 1.33 - radius
        && (b.p.x - eye.x) ** 2 + (b.p.z - eye.z) ** 2 < (.274 + radius) ** 2
      local.copy(b.p).applyMatrix4(inverse)
      const overtaken = air > .02 && local.z < 4.94 + radius && abs(local.x) < 3.47 && local.y < 4.05
      if (touch || overtaken || b.age > b.life) {
        b.burst = 0
        burst(b)
        if (touch && time - soundTime >= 1.2) {
          soundTime = time
          w.sound('seed', b.p)
        }
      } else {
        const stretch = 1 + .083 * sin(air * 18) * exp(-3.3 * air) + .022 * sin(t * 3.73 + b.phase)
        mark(b.p, radius, 0, b.phase, 1, stretch)
      }
    }
    bounds.radius += .55
    stream.visible = n > 0
    geometry.instanceCount = n
    if (n) bead.needsUpdate = film.needsUpdate = true
  }
  return Object.assign(update, { greet: () => { reply = true } })
}
