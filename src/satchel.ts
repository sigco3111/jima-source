import {satchelView} from './satchel-view.ts'
import {items, itemName, kilnRecipe, type Item} from './satchel-items.ts'
export {items, itemName, kilnRecipe, type Item}

export type Store = 'pouch' | 'chest'
export type SatchelMode = Store | 'kiln'
export type SatchelSave = Record<Store, Record<Item, number>> & {firing: number | null}
export const kilnTime = 4.8

export interface SatchelHooks {
  onChange?():void
  onClose?():void
  onPress?():void
  onFire?():void
  onFollow?():void
  following?():boolean
  onCall?():void
  met?():boolean
}
export interface Satchel {
  readonly mode: SatchelMode | null
  readonly isOpen: boolean
  readonly firing: number | null
  readonly ready: boolean
  open(mode?:SatchelMode): void
  close(): void
  snapshot(): SatchelSave
  restore(data?:unknown): void
  summary(): string
  count(item:Item, where?:Store): number
  total(where?:Store): number
  has(item:Item, n?:number): boolean
  acquire(item:Item, n?:number): boolean
  use(item:Item, n?:number): boolean
  transfer(item:Item, from:Store, n?:number): boolean
  press(): boolean
  fire(): boolean
  collectLens(): boolean
  tick(dt:number): void
}

// Keep even a sum across both stores within integer precision.
const validAmount = (n:number) => Number.isSafeInteger(n) && n > 0 && n <= Number.MAX_SAFE_INTEGER / 16
const empty = () => ({reed:0, sunplum:0, glass:0, braid:0, lens:0})
function readStore(value:unknown) {
  const out = empty()
  if (value && typeof value === 'object' && !Array.isArray(value)) {
    for (const item of items) {
      if (!Object.hasOwn(value, item)) continue
      const n = (value as Record<Item, unknown>)[item]
      if (typeof n === 'number' && validAmount(n)) out[item] = n
    }
  }
  return out
}

export function createSatchel(hooks: SatchelHooks = {}): Satchel {
  let pouch = empty(), chest = empty(), firing: number | null = null
  let mode: SatchelMode | null = null
  let view: ReturnType<typeof satchelView> | undefined
  const store = (where: Store) => where === 'pouch' ? pouch : chest
  function changed(action?: 'press' | 'fire') {
    if (action === 'press') hooks.onPress?.()
    if (action === 'fire') hooks.onFire?.()
    if (action) bag.close()
    else view?.refresh()
    hooks.onChange?.()
    return true
  }
  const bag: Satchel = {
    get mode() {return mode},
    get isOpen() {return mode !== null},
    get firing() {return firing},
    get ready() {return firing === kilnTime},
    open(next = 'pouch') {
      mode = next
      if (view) view.refresh()
      else if (typeof document !== 'undefined') view = satchelView(bag, hooks)
    },
    close() {
      if (!mode) return
      mode = null
      view?.dismiss()
      view = undefined
      hooks.onClose?.()
    },
    snapshot() {return {pouch:{...pouch}, chest:{...chest}, firing}},
    restore(data) {
      bag.close()
      const saved = data && typeof data === 'object' && !Array.isArray(data) ? data as Partial<SatchelSave> : {}
      pouch = readStore(Object.hasOwn(saved,'pouch') && saved.pouch)
      chest = readStore(Object.hasOwn(saved,'chest') && saved.chest)
      const t = Object.hasOwn(saved,'firing') ? saved.firing : null
      firing = typeof t === 'number' && t >= 0 && t <= kilnTime ? t : null
    },
    summary() {
      return items.filter(item => pouch[item]).map(item => itemName[item] + ' ×' + pouch[item]).join(' · ') || 'Empty pouch'
    },
    count(item, where = 'pouch') {return store(where)[item]},
    total(where = 'pouch') {return items.reduce((sum, item) => sum + store(where)[item], 0)},
    has(item, n = 1) {return validAmount(n) && pouch[item] >= n},
    acquire(item, n = 1) {
      if (!validAmount(n) || !validAmount(pouch[item] + n)) return false
      pouch[item] += n
      return changed()
    },
    use(item, n = 1) {
      if (!bag.has(item, n)) return false
      pouch[item] -= n
      return changed()
    },
    transfer(item, from, n = 1) {
      if (from !== 'pouch' && from !== 'chest') return false
      const source = store(from), target = from === 'pouch' ? chest : pouch
      if (!validAmount(n) || source[item] < n || !validAmount(target[item] + n)) return false
      source[item] -= n
      target[item] += n
      return changed()
    },
    // At the press both stores are within reach. There is no remote chest access at the hearth.
    press() {
      if (pouch.reed + chest.reed < 2 || !validAmount(pouch.braid + 1)) return false
      const carried = Math.min(2, pouch.reed)
      pouch.reed -= carried
      chest.reed -= 2 - carried
      pouch.braid++
      return changed('press')
    },
    fire() {
      if (firing !== null || !kilnRecipe.every(item => bag.has(item))) return false
      for (const item of kilnRecipe) pouch[item]--
      firing = 0
      return changed('fire')
    },
    tick(dt) {
      if (firing === null || bag.ready || !Number.isFinite(dt) || dt <= 0) return
      firing += dt
      if (firing >= kilnTime - 1e-9) {
        firing = kilnTime
        changed()
      }
    },
    collectLens() {
      if (!bag.ready || !validAmount(pouch.lens + 1)) return false
      firing = null
      pouch.lens++
      return changed()
    }
  }
  return bag
}
