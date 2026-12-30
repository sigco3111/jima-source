import {gamepadDevice,type PromptDevice,type JumpTarget} from './field-prompts.ts'

type Contact = {
  id: number
  x0: number
  y0: number
  x: number
  y: number
  tapUntil: number
  dragging: boolean
  jump?:boolean
}

function contact(e: MouseEvent, id = -1): Contact {
  return { id, x0: e.clientX, y0: e.clientY, x: e.clientX, y: e.clientY, tapUntil: e.timeStamp + 350, dragging: false }
}

// Start feeding camera deltas only after crossing the tap threshold. On that
// first move include the initial travel, regardless of pointer event frequency.
function drag(c: Contact, e: MouseEvent, threshold: number, sensitivity: number, look: { x: number, y: number }) {
  if (!c.dragging && Math.hypot(e.clientX - c.x0, e.clientY - c.y0) <= threshold) return
  c.dragging = true
  look.x += (e.clientX - c.x) * sensitivity
  look.y += (e.clientY - c.y) * sensitivity
  c.x = e.clientX
  c.y = e.clientY
}

// Radial dead zone preserves direction and clamps diagonals to unit length.
function stickScale(x: number, y: number, dead: number) {
  const length = Math.hypot(x, y)
  return length <= dead ? 0 : (Math.min(1, length) - dead) / ((1 - dead) * length)
}

const keys = new Set([
  'KeyW', 'KeyA', 'KeyS', 'KeyD', 'KeyE', 'KeyQ', 'KeyM', 'KeyR','Space','KeyT',
  'ShiftLeft', 'ShiftRight', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'
])
const mouseSpeed = 0.0023

export class Input {
  suspended=false
  sensitivity=1
  device:PromptDevice=typeof matchMedia==='function'&&matchMedia('(pointer: coarse)').matches?'touch':'keys'
  jumpTarget?:JumpTarget
  private resumeLock=false
  private restoring=false
  suspend(value:boolean){
    // A sequence of overlays can release and re-suspend in the same gesture.
    // Keep the original camera mode until gameplay actually resumes.
    if(value&&document.pointerLockElement===this.canvas)this.resumeLock=true
    this.suspended=value
    this.clear()
    if(value&&document.pointerLockElement===this.canvas) document.exitPointerLock()
  }
  forgetPointer(){this.resumeLock=false}
  /** Call within the gesture closing the last overlay. A browser
   * can refuse capture after Escape. Keep the next click available to retry. */
  restorePointer(){
    if(this.suspended||!this.resumeLock)return
    this.resumeLock=false
    if(this.listeners.signal.aborted||document.hidden||!document.hasFocus()||document.pointerLockElement)return
    if(!this.canvas.requestPointerLock)return
    this.restoring=true
    try{
      this.canvas.requestPointerLock()?.catch(()=>{ /* Retry on the next real click. */ })
    }catch{
      this.restoring=false
    }
  }
  private listeners = new AbortController()
  private held = new Set<string>()
  private look = { x: 0, y: 0 }
  private use = false
  private mouseUse = false
  private sky = false
  private jump = false
  private padJump = false
  private mute = false
  private reset = false
  private secondary = false
  private mouse?: Contact
  private walk?: Contact
  private turn?: Contact
  private size = 1
  private padUse = false
  private allowPads = true
  private canvas: HTMLCanvasElement
  private oldTouchAction: string

  constructor(canvas: HTMLCanvasElement, onGesture: () => void) {
    this.canvas = canvas
    this.oldTouchAction = canvas.style.touchAction
    canvas.style.touchAction = 'none'
    const options = { signal: this.listeners.signal }
    const locked = () => document.pointerLockElement === canvas
    let dragOnly = false

    window.addEventListener('keydown', e => {
      if (this.suspended) return
      if (e.code === 'Escape') {
        this.clear()
        dragOnly = false // allow a fresh capture attempt after a transient denial
        // The pause handler snapshots capture before releasing the cursor.
        return
      }
      if (e.altKey || e.ctrlKey || e.metaKey || !keys.has(e.code)) return
      e.preventDefault()
      if (e.repeat || this.held.has(e.code)) return
      this.device='keys'
      this.held.add(e.code)
      if (e.code === 'KeyT') this.sky = true
      if (e.code === 'Space') this.jump = true
      if (e.code === 'KeyE') this.use = true
      if (e.code === 'KeyM') this.mute = true
      if (e.code === 'KeyR') this.reset = true
      onGesture()
    }, options)
    window.addEventListener('keyup', e => this.held.delete(e.code), options)
    window.addEventListener('blur', () => this.clear(), options)
    document.addEventListener('visibilitychange', () => this.clear(), options)

    canvas.addEventListener('contextmenu', e => e.preventDefault(), options)
    canvas.addEventListener('mousedown', e => {
      if (this.suspended) return
      if (e.button !== 0 && e.button !== 2) return
      this.device='keys'
      e.preventDefault()
      if (e.button === 2) this.secondary = true
      else if (locked()) this.mouseUse = true
      else this.mouse = contact(e)
      onGesture()
    }, options)
    window.addEventListener('mousemove', e => {
      if (this.suspended) return
      if (locked()) {
        this.look.x += e.movementX * mouseSpeed
        this.look.y += e.movementY * mouseSpeed
      } else if (this.mouse) {
        if (!(e.buttons & 1)) this.mouse = undefined
        else drag(this.mouse, e, 3, mouseSpeed, this.look)
      }
      if (!(e.buttons & 2)) this.secondary = false
    }, options)
    // A click to capture the cursor shouldn't also trigger a world action.
    // A real drag before capture remains usable even inside a sandboxed embed.
    window.addEventListener('mouseup', e => {
      if (e.button === 2) this.secondary = false
      if (e.button !== 0 || !this.mouse) return
      const c = this.mouse
      this.mouse = undefined
      drag(c, e, 3, mouseSpeed, this.look)
      if (c.dragging || locked() || e.target !== canvas) return
      if (dragOnly || !canvas.requestPointerLock) {
        this.mouseUse = true
        return
      }
      this.restoring=false
      try {
        canvas.requestPointerLock()?.catch(() => { dragOnly = true })
      } catch {
        dragOnly = true
      }
    }, options)
    document.addEventListener('pointerlockerror', () => {
      if(!this.restoring)dragOnly=true
      this.restoring=false
    }, options)
    document.addEventListener('pointerlockchange', () => {
      dragOnly = false
      this.restoring=false
      // A pending request can finish after a conversation takes focus.
      if (locked() && this.suspended) {
        this.resumeLock=true
        document.exitPointerLock()
      }
      if (!locked()) this.clear()
      this.mouse = undefined
    }, options)

    // Keep the role chosen on touch-down, even if a thumb crosses the center.
    canvas.addEventListener('pointerdown', e => {
      if (this.suspended) return
      if (e.pointerType === 'mouse') return
      this.device='touch'
      e.preventDefault() // suppress the compatibility mouse events
      const rect = canvas.getBoundingClientRect()
      this.size = Math.max(1, Math.min(rect.width, rect.height))
      const side = e.clientX < rect.left + rect.width / 2 ? 'walk' : 'turn'
      // A simultaneous two-thumb press is a move/look gesture. Once one
      // thumb is already steering, a tap by the other can still interact.
      const active = this.walk ?? this.turn
      if (this[side]) {
        this[side].tapUntil = 0
        return
      }
      const c = contact(e, e.pointerId)
      // A left thumb can keep driving all the way up the run-up. A
      // second thumb can press the visible jump prompt on the right.
      // Bind on press so a moving player cannot turn release into Use.
      const target=this.jumpTarget
      c.jump=!!target&&Math.abs(c.x-rect.left-target.x)<=target.w*.5&&
        Math.abs(c.y-rect.top-target.y)<=target.h*.5
      if (active && !active.dragging) active.tapUntil = c.tapUntil = 0
      this[side] = c
      if (e.isTrusted) canvas.setPointerCapture(e.pointerId)
    }, options)
    const touch = (e: PointerEvent) => {
      const walking = this.walk?.id === e.pointerId
      const c = walking ? this.walk : this.turn
      if (!c || c.id !== e.pointerId) return
      if (e.type === 'pointermove' || e.type === 'pointerup') {
        drag(c, e, 7, walking ? 0 : 2.45 / this.size, this.look)
        if (e.type === 'pointermove') return
        if (!c.dragging && e.timeStamp < c.tapUntil) {
          if (walking||c.jump) this.jump = true
          else this.use = true
        }
      }
      if (walking) this.walk = undefined
      else this.turn = undefined
      // Touch and pen activation starts on release, which can unlock Web Audio.
      if (e.type === 'pointerup') onGesture()
    }
    canvas.addEventListener('pointermove', touch, options)
    canvas.addEventListener('pointerup', touch, options)
    canvas.addEventListener('pointercancel', touch, options)
    canvas.addEventListener('lostpointercapture', touch, options)
  }

  private clear() {
    this.held.clear()
    this.jumpTarget=undefined
    this.mouse = this.walk = this.turn = undefined
    this.look.x = this.look.y = 0
    this.secondary = this.mouseUse = this.use = this.mute = this.reset = this.sky = this.jump = false
    this.padUse = false
  }

  dispose() {
    this.listeners.abort()
    this.allowPads = false
    this.clear()
    this.canvas.style.touchAction = this.oldTouchAction
    if (document.pointerLockElement === this.canvas) document.exitPointerLock()
  }

  /** dt in seconds. Angles are additive YXZ camera rotations in radians. */
  sample(dt: number) {
    const down = (key: string) => Number(this.held.has(key))
    let forward = down('KeyW') - down('KeyS')
    let right = down('KeyD') - down('KeyA')
    let yaw = (down('ArrowLeft') - down('ArrowRight')) * 2 * dt - this.look.x
    let pitch = (down('ArrowUp') - down('ArrowDown')) * 1.55 * dt - this.look.y
    let zoom = this.secondary || this.held.has('KeyQ')
    let sprint = this.held.has('ShiftLeft') || this.held.has('ShiftRight')

    if (this.walk) {
      const radius = Math.max(44, Math.min(this.size * 0.145, 86))
      const x = (this.walk.x - this.walk.x0) / radius
      const y = (this.walk.y - this.walk.y0) / radius
      const scale = stickScale(x, y, 7 / radius)
      right += x * scale
      forward -= y * scale
    }

    let pressed = false, jump = false
    if (this.allowPads && document.hasFocus()) {
      try {
        const pad = navigator.getGamepads().find(p => p?.connected && p.mapping === 'standard')
        if (pad && pad.axes.length >= 4 && pad.buttons.length >= 11) {
          const [x, y, u, v] = pad.axes
          const move = stickScale(x, y, 0.16)
          const aim = stickScale(u, v, 0.16)
          right += x * move
          forward -= y * move
          yaw -= u * aim * 2.6 * dt
          pitch -= v * aim * 2 * dt
          pressed = pad.buttons[2].pressed
          jump = pad.buttons[0].pressed
          if(pressed||jump||move||aim)this.device=gamepadDevice(pad.id)
          sprint ||= pad.buttons[4].pressed || pad.buttons[10].pressed
          zoom ||= pad.buttons[6].value > 0.4
        }
      } catch {
        // The enclosing page may disallow gamepad access.
        this.allowPads = false
      }
    }

    const length = Math.max(1, Math.hypot(right, forward))
    const speed = (zoom ? 0.48 : 1)*this.sensitivity
    // A second click after capturing the pointer may use scenery, but
    // speaking takes E, a deliberate touch or the controller's Use button.
    const explicitUse=this.use || (pressed && !this.padUse)
    const result = {
      forward: forward / length, right: right / length,
      yaw: yaw * speed, pitch: pitch * speed, sprint, zoom,
      use: explicitUse || this.mouseUse, explicitUse, mouseUse:this.mouseUse,
      mute: this.mute, reset: this.reset, sky: this.sky, jump: this.jump || (jump && !this.padJump)
    }
    this.sky = false
    this.padUse = pressed
    this.padJump = jump
    this.jump = false
    this.mouseUse = this.use = this.reset = this.mute = false
    this.look.x = this.look.y = 0
    return result
  }
}
