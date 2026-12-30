import type {Satchel, SatchelHooks, Store} from './satchel.ts'
import {itemName, items, kilnRecipe, type Item} from './satchel-items.ts'
import {specimen} from './satchel-art.ts'
import {companion, headlands} from './satchel-creatures.ts'
import {satchelStyle} from './satchel-style.ts'

const notes: Record<Item, string> = {
  reed: 'The stalks bend without breaking. Latchback can press two into a single braid.',
  sunplum: 'A little pocket of sunlight. Its juice gives the prism its amber glow.',
  glass: 'The tide polishes these blue shards. Cinderback melts them into a lens.',
  braid: 'Salt reeds pressed together. One braid holds the glass steady in the kiln.',
  lens: 'Turn the little brass sun toward the light. Look for a place where its four points fit.'
}

const icons = {
  close: 'M6 6L18 18M18 6L6 18',
  pouch: 'M5 6L6 4H18L19 6L21 18Q20 21 12 21Q4 21 3 18ZM5 7Q12 16 19 7M9 4Q9 1 12 1Q15 1 15 4M12 11V15',
  chest: 'M3 11V9Q3 5 7 5H17Q21 5 21 9V19H3ZM3 11H21M7 5V19M17 5V19M12 11V14',
  kiln: 'M4 20L4 14A8 8 0 1 1 20 14V20ZM8 20Q7 17 10 14L11 16L13 10Q20 18 15 20M8 7V3H16V7',
  arrow: 'M3 12H20M13 5L20 12L13 19',
  check: 'M4 13L9 18L20 6',
  bell: 'M4 17Q7 14 7 9A5 5 0 0 1 17 9Q17 14 20 17ZM12 4V2M10 20Q12 23 14 20M2 9L3 6M22 9L21 6',
  paw: 'M6 16C1 22 7 22 11 20Q12 19 14 20C20 23 23 19 18 15Q12 6 6 16ZM2 9Q0 13 5 13Q7 9 2 9ZM8 4Q6 9 10 9Q12 5 8 4ZM15 4Q12 9 16 9Q19 5 15 4ZM20 9Q17 12 20 13Q24 12 22 9Z',
}
const icon = (name:keyof typeof icons) => `<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="${icons[name]}"/></svg>`
const plural = (n:number, word:string) => n + ' ' + word + (n === 1 ? '' : 's')
const button = (action:string, label:string, enabled = true) =>
  `<button class="action" data-key="${action}" ${enabled ? '' : 'disabled'}>${label}</button>`

export function satchelView(bag: Satchel, hooks: SatchelHooks) {
  const host = document.createElement('div')
  const root = host.attachShadow({mode:'open'})
  root.innerHTML = `<style>${satchelStyle}</style><dialog aria-labelledby="title">
    <section class="leaves"></section>
    <button class="close" aria-label="Close" title="Close (Esc)" data-key="close">${icon('close')}</button>
    <div role="status" class="live"></div>
  </dialog>`
  const dialog = root.querySelector('dialog')!
  const content = root.querySelector<HTMLElement>('.leaves')!
  const live = root.querySelector<HTMLElement>('.live')!
  let selected: Item = items.find(item=>bag.has(item)) ?? 'reed'
  let feedback = ''
  document.body.append(host)

  function plate() {
    const reed = bag.count('reed') + bag.count('reed','chest')
    const pending = bag.firing !== null
    const ready = bag.ready
    const mode = bag.mode!
    const missing = kilnRecipe.filter(item=>!bag.has(item))
    const subtitle = mode === 'chest' ? 'Reed press' : mode === 'kiln' ? 'Glasswork' : 'Field notes'
    const subject = mode === 'pouch' ? specimen(selected) : companion(mode)
    const title = mode === 'pouch' ? itemName[selected] : mode === 'chest' ? 'Latchback' : 'Cinderback'
    const action = mode === 'chest'
      ? button('press','Press a braid',reed >= 2)
      : mode === 'kiln' && !pending ? button('fire','Fire the lens', !missing.length) : ''
    let text = notes[selected], hint = ''
    if (mode === 'chest') {
      text = 'Use two salt reeds from pouch or chest. The braid goes into your pouch.'
      hint = reed < 2 ? 'Find ' + plural(2 - reed, 'more salt reed') + '.' : plural(reed,'reed') + ' available'
    } else if (mode === 'kiln') {
      text = ready ? 'Your lens has cooled. Take it from the brass tray.' :
        pending ? 'The glass is melting. Return to the hearth to watch the lens take shape.' :
        'One of each ingredient from your pouch makes a prism lens.'
      if (!pending) hint = missing.length ? 'Missing ' + plural(missing.length,'ingredient') : 'Ready to fire'
    }
    return `<aside>
      <div class="art">${headlands}<div class="subject">${subject}</div></div>
      <div class="caption">
        <div class="eyebrow">${subtitle}</div>
        <h3>${title}</h3><p>${text}</p>
      </div>
      ${action ? `<div class="craft">${action}<small>${hint}</small></div>` : ''}
    </aside>`
  }

  function pouch() {
    return `<div class="list" role="group" aria-label="Select an item for its field notes">
      ${items.map(item=>`<button class="row" data-key="${item}" aria-pressed="${item===selected}" tabindex="${item===selected ? 0 : -1}">
        ${specimen(item)}<span>${itemName[item]}</span>
        <strong>${bag.count(item)}</strong>${icon('arrow')}
      </button>`).join('')}
    </div>
    ${hooks.onCall && hooks.met?.() ? button('call',icon('bell') + 'Call Latchback') : ''}`
  }

  function arrow(item:Item, from:Store) {
    const available = bag.count(item, from)
    const label = from === 'chest' ? 'Take ' + itemName[item] + ' into pouch' : 'Store ' + itemName[item] + ' in chest'
    return `<button class="transfer ${from}" data-key="${from}-${item}" aria-label="${label}" title="${label}"
      ${available ? '' : 'aria-disabled="true" tabindex="-1"'}>${icon('arrow')}</button>`
  }
  function chest() {
    return `<div class="list">
      ${items.map(item=>`<div class="row">
        ${specimen(item)}<span>${itemName[item]}</span>
        <strong aria-label="${bag.count(item)} in pouch">${bag.count(item)}</strong>
        ${arrow(item,'chest')}${arrow(item,'pouch')}
        <strong aria-label="${bag.count(item,'chest')} in chest">${bag.count(item,'chest')}</strong>
      </div>`).join('')}
    </div>
    <div class="foot">
      <small>${feedback || 'Move one at a time'}</small>
      ${hooks.onFollow ? button('follow',icon('paw') + (hooks.following?.() ? 'Wait here' : 'Follow me')) : ''}
    </div>`
  }

  function kiln() {
    const pending = bag.firing !== null
    return `<div class="list">
      ${kilnRecipe.map(item=>{
        const n = bag.count(item), stored = bag.count(item,'chest')
        const text = pending ? 'In the kiln' : n ? 'In pouch' : stored ? 'In chest' : 'Missing'
        return `<div class="row">
          ${specimen(item)}<span>${itemName[item]}</span><small>${text}</small>
          ${pending || n ? icon('check') : '<b>−</b>'}
        </div>`
      }).join('')}
    </div>
    <div class="result">${specimen('lens')}<div><small>${bag.ready ? 'Ready to collect' : pending ? 'Firing' : 'Makes one'}</small><h3>Prism lens</h3></div></div>`
  }

  function refresh() {
    const mode = bag.mode
    if (!mode) return
    const focus = (root.activeElement as HTMLElement | null)?.dataset.key
    const title = mode === 'pouch' ? 'Field satchel' : mode === 'kiln' ? 'Shell kiln' : 'Wooden chest'
    const labels = mode === 'pouch' ? '<span>Item</span><span>Carried</span>' : mode === 'kiln'
      ? '<span>Ingredients</span><span>One each</span>' : '<span>Item</span><span>Pouch</span><span>Chest</span>'
    const scroll = dialog.scrollTop
    dialog.dataset.mode = mode
    content.innerHTML = plate() + `<main>
      <h2 id="title" tabindex="-1" autofocus>${icon(mode)}${title}</h2>
      <div class="labels">${labels}</div>
      ${mode === 'pouch' ? pouch() : mode === 'chest' ? chest() : kiln()}
    </main>`
    if (dialog.open) {
      const target = focus ? root.querySelector<HTMLElement>('[data-key="' + focus + '"]') : null
      const next = target ?? root.querySelector<HTMLElement>('#title')
      next?.focus({preventScroll:true})
    }
    dialog.scrollTop = scroll
  }

  function select(item:Item) {
    selected = item
    refresh()
    root.querySelector<HTMLElement>('[data-key="' + item + '"]')?.focus({preventScroll:true})
    live.textContent = itemName[item] + '. ' + notes[item]
  }

  dialog.addEventListener('click', e => {
    e.stopPropagation()
    if (e.target === dialog) {
      const b = dialog.getBoundingClientRect()
      if (e.clientX<b.left || e.clientX>b.right || e.clientY<b.top || e.clientY>b.bottom) bag.close()
      return
    }
    const control = (e.target as Element).closest('button')
    const key = control?.dataset.key
    if (!key || control?.getAttribute('aria-disabled') === 'true') return
    switch (key) {
      case 'close': bag.close(); return
      case 'press': bag.press(); return
      case 'fire': bag.fire(); return
      case 'call': if (hooks.met?.()) hooks.onCall?.(); bag.close(); return
      case 'follow': hooks.onFollow?.(); bag.close(); return
    }
    if (bag.mode === 'pouch') select(key as Item)
    if (bag.mode === 'chest') {
      const [from,item] = key.split('-') as [Store,Item]
      feedback = (from === 'pouch' ? 'Stored ' : 'Took ') + itemName[item].toLowerCase()
      if (bag.transfer(item, from)) live.textContent = feedback + '. Pouch ' + bag.count(item) + ', chest ' + bag.count(item,'chest')
    }
  })
  dialog.addEventListener('keydown', e => {
    e.stopPropagation()
    if (e.ctrlKey || e.metaKey || e.altKey) return
    if (e.repeat && (e.key === 'Enter' || e.code === 'Space')) e.preventDefault()
    // The browser's native Tab sequence can leave the game canvas for the
    // address bar. Keep keyboard navigation inside the open book, both ways.
    if (e.key === 'Tab') {
      const controls = [...dialog.querySelectorAll<HTMLButtonElement>('button:not(:disabled):not([tabindex="-1"])')]
      const index = controls.findIndex(el => el === root.activeElement)
      if (index < 0 || index === (e.shiftKey ? 0 : controls.length - 1)) {
        e.preventDefault()
        controls[e.shiftKey ? controls.length - 1 : 0].focus()
      }
      return
    }
    if (e.key === 'Escape' || e.code === 'KeyI') {
      e.preventDefault()
      if (!e.repeat) bag.close()
      return
    }
    if (bag.mode !== 'pouch') return
    const i = items.indexOf(selected)
    const directions:Record<string, number> = {ArrowLeft:i-1,ArrowUp:i-1,ArrowRight:i+1,ArrowDown:i+1,Home:0,End:items.length-1}
    if (Object.hasOwn(directions,e.key)) {
      e.preventDefault()
      select(items[(directions[e.key] + items.length) % items.length])
    }
  })
  dialog.addEventListener('cancel',e=>{e.preventDefault(); bag.close()})
  for (const type of ['pointerdown','pointerup','pointermove','keyup','wheel','touchstart','touchmove','touchend']) {
    dialog.addEventListener(type,e=>e.stopPropagation(),{passive:true})
  }
  refresh()
  dialog.showModal()
  return {refresh, dismiss(){dialog.close(); host.remove()}}
}
