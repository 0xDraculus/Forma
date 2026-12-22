import { Replica } from '../mobile/shared/replica'
import { schema, type Data, type Exercise } from '../mobile/shared/model'
import { blank } from '../mobile/shared/ledger'
import { describe, details, groups, tools, withLibrary, gymIds } from '../mobile/shared/library'
import { svg } from '../mobile/shared/art'
import type { Home } from '../mobile/shared/wire'

const frame = document.querySelector<HTMLIFrameElement>('#original')!
const dataKey = 'forma:v1',
  ledgerKey = 'forma:home:rows',
  actorKey = 'forma:home:actor'
const random = (n: number) => crypto.getRandomValues(new Uint8Array(n))
let connectionVersion = 0
let peer: Replica | undefined,
  home: Home | undefined,
  busy = false,
  auto = false,
  status = 'Disconnected',
  previous = ''
function warn(msg: string) {
  const box = document.getElementById('error')!
  box.hidden = !msg
  box.textContent = msg
}
const doc = () => frame.contentDocument!
function announce(msg: string) {
  status = msg
  const output = doc().getElementById('home-status')
  if (output) output.textContent = status
  const button = doc().getElementById('network-settings')
  if (button) button.textContent = auto ? 'Home network · Auto-sync' : 'Home network'
}
function save(data: Data) {
  const text = JSON.stringify(data)
  localStorage.setItem(ledgerKey, JSON.stringify(peer!.rows))
  if (text !== localStorage.getItem(dataKey)) localStorage.setItem(dataKey, text)
  previous = text
}
function capture() {
  const raw = localStorage.getItem(dataKey)
  if (raw === previous) return
  if (raw === 'session') {
    connectionVersion++
    auto = false
    home = undefined
    peer = undefined
    previous = raw
    localStorage.removeItem(ledgerKey)
    announce('Enable local storage to use home sync.')
    return
  }
  const next = raw ? withLibrary(schema.parse(JSON.parse(raw))) : blank()
  if (!peer) {
    const actor = localStorage.getItem(actorKey) ?? crypto.randomUUID()
    localStorage.setItem(actorKey, actor)
    peer = new Replica(next, JSON.parse(localStorage.getItem(ledgerKey) ?? 'null'), actor, random)
  } else peer.edit(next)
  save(next)
}
window.addEventListener('storage', (event) => {
  if (event.key !== dataKey) return
  try {
    capture()
  } catch {
    auto = false
    warn('Cannot record sync history. Export a backup and check browser storage.')
  }
})
async function sync(target: Home) {
  if (busy) return
  const version = connectionVersion
  busy = true
  announce('Syncing…')
  try {
    capture()
    const current = peer
    if (!current) throw Error('Enable local storage first.')
    const changed = await current.sync(target, () => {
      if (version !== connectionVersion) throw Error('Disconnected')
      capture()
    })
    if (peer !== current) return
    save(current.data)
    home = target
    announce(
      'Synced at ' + new Date().toLocaleTimeString() + (changed ? ' · New edits pending' : ''),
    )
  } catch (error) {
    if (version === connectionVersion)
      announce(error instanceof Error ? error.message : 'Sync failed. Retry when connected.')
  } finally {
    busy = false
  }
}
window.setInterval(() => {
  if (auto && home && !busy && !document.hidden) void sync(home)
}, 5000)
function popup(title: string, markup: string) {
  const dialog = doc().createElement('dialog')
  dialog.dataset.area = 'Overview'
  dialog.setAttribute('aria-label', title)
  dialog.innerHTML =
    '<div class="dialogBody stack"><div class="row"><h2>' +
    title +
    '</h2><div class="spacer"></div><button class="chip" data-close>Close</button></div>' +
    markup +
    '</div>'
  dialog.querySelector<HTMLButtonElement>('[data-close]')!.onclick = () => dialog.close()
  dialog.onclose = () => dialog.remove()
  doc().body.append(dialog)
  dialog.showModal()
  return dialog
}
function settings() {
  const dialog = popup(
    'Home network',
    `<p>Pair with the bridge running on this computer. Keep this page open for automatic sync.</p>
 <label>Home host IP<input name="host" autocomplete="off" inputmode="decimal"></label>
 <label>Port<input name="port" inputmode="numeric"></label>
 <label>Pairing code<input type="password" name="pair" autocomplete="off" spellcheck="false" placeholder="8 groups from the bridge…"></label>
 <label class="row checkLine"><input type="checkbox" name="automatic">Auto-sync every 5 seconds</label>
 <p role="status" id="home-status"></p>
 <div class="row wrap"><button class="primary" data-sync>Sync now</button><button class="chip" data-leave>Disconnect</button></div>
 <small>Sync merges changes and deletions with paired devices. Export a backup before pairing or resetting data. The pairing code stays in memory until you disconnect or reload.</small>`,
  )
  const input = (k: string) => dialog.querySelector<HTMLInputElement>('[name=' + k + ']')!
  input('host').value = home?.host ?? '127.0.0.1'
  input('port').value = home?.port ?? location.port
  input('pair').value = home?.code ?? ''
  input('automatic').checked = auto
  const target = () => ({
    host: input('host').value.trim(),
    port: input('port').value.trim(),
    code: input('pair').value,
  })
  const reset = () => {
    connectionVersion++
    auto = false
    input('automatic').checked = false
    home = undefined
    announce('Disconnected')
  }
  for (const name of ['host', 'port', 'pair']) input(name).oninput = reset
  dialog.querySelector<HTMLButtonElement>('[data-sync]')!.onclick = () => void sync(target())
  input('automatic').onchange = () => {
    auto = input('automatic').checked
    if (auto) {
      home = target()
      void sync(home)
    } else announce('Auto-sync off')
  }
  dialog.querySelector<HTMLButtonElement>('[data-leave]')!.onclick = () => {
    reset()
    input('pair').value = ''
  }
  announce(status)
}
function button(id: string, label: string, click: () => void) {
  const el = doc().createElement('button')
  el.className = 'chip'
  el.id = id
  el.textContent = label
  el.onclick = click
  el.type = 'button'
  return el
}
function decorate() {
  const d = doc()
  const vault = d.querySelector('.vault')
  if (vault && !d.getElementById('network-settings')) {
    vault.insertBefore(button('network-settings', 'Home network', settings), vault.firstChild)
    announce(status)
  }
  const library = d.querySelector('.library')
  const exercises = peer?.data.exercises ?? []
  const byName = new Map(exercises.map((e) => [e.name, e]))
  if (library && !d.getElementById('catalog-precision')) {
    const filters = d.createElement('div')
    filters.className = 'row wrap'
    filters.id = 'catalog-precision'
    filters.innerHTML = '<small>Training focus</small>'
    for (const [label, values] of [
      ['All groups', [...groups, 'Legs']],
      ['All equipment', tools],
    ] as const) {
      const el = d.createElement('select')
      el.style.flex = '1'
      el.style.minWidth = '112px'
      el.setAttribute('aria-label', label)
      for (const v of [label, ...values]) {
        const opt = d.createElement('option')
        opt.value = v === label ? '' : v
        opt.textContent = v
        el.append(opt)
      }
      el.onchange = decorate
      filters.append(el)
    }
    const legacy = library.querySelector<HTMLElement>('.filters')!
    // Replace only the two coarse selectors in this opt-in launcher. Keep difficulty and search.
    legacy.querySelectorAll<HTMLSelectElement>('select').forEach((el) => {
      if (el.name !== 'level') el.hidden = true
    })
    filters.style.display = 'contents'
    legacy.style.cssText = 'display:flex;flex-wrap:wrap;align-items:center;gap:8px'
    legacy.prepend(filters)
    const regular = library.querySelector<HTMLInputElement>('input[name=search]')!
    // In this collection the two localized names map to one schedulable exercise ID.
    const bilingual = regular.cloneNode(false) as HTMLInputElement
    bilingual.name = 'gym-search'
    bilingual.placeholder = 'Search Gym 100 · ابحث عن تمرين'
    bilingual.dir = 'auto'
    bilingual.setAttribute('aria-label', 'Search Gym 100')
    bilingual.style.display = 'none'
    bilingual.oninput = decorate
    regular.after(bilingual)
    const gym = button('gym-collection', 'Gym 100', () => {
      const active = gym.getAttribute('aria-pressed') !== 'true'
      gym.setAttribute('aria-pressed', String(active))
      gym.style.background = active ? '#60f4cb' : ''
      gym.style.color = active ? '#092021' : ''
      regular.style.display = active ? 'none' : ''
      bilingual.style.display = active ? '' : 'none'
      bilingual.value = ''
      if (active && regular.value) {
        bilingual.value = regular.value
        const inputPrototype = d.defaultView!.HTMLInputElement.prototype
        Object.getOwnPropertyDescriptor(inputPrototype, 'value')?.set?.call(regular, '')
        regular.dispatchEvent(new Event('input', { bubbles: true }))
      }
      decorate()
    })
    gym.setAttribute('aria-pressed', 'false')
    legacy.prepend(gym)
    for (const select of legacy.querySelectorAll('select'))
      select.style.cssText = 'flex:1 1 125px;min-width:105px;width:auto'
    filters.querySelector('small')!.style.cssText = 'flex:0 0 100%;order:4;padding-top:2px'
  }
  const [muscle, gear] = Array.from(
    d.querySelectorAll<HTMLSelectElement>('#catalog-precision select'),
  ).map((el) => el.value)
  const gymOnly = d.getElementById('gym-collection')?.getAttribute('aria-pressed') === 'true'
  const gymQuery = gymOnly
    ? (d.querySelector<HTMLInputElement>('input[name=gym-search]')?.value.trim().toLowerCase() ??
      '')
    : ''
  let count = 0
  for (const card of d.querySelectorAll<HTMLElement>('.exerciseCard')) {
    const x = byName.get(card.querySelector('strong')?.textContent ?? '')
    if (!x) continue
    const meta = describe(x)
    const hide = !!(
      (gymOnly &&
        (!gymIds.has(x.id) || !(x.name + ' ' + meta.ar).toLowerCase().includes(gymQuery))) ||
      (muscle && muscle !== meta.muscle && !(muscle === 'Legs' && x.muscle === 'Legs')) ||
      (gear && gear !== meta.gear)
    )
    card.style.display = hide ? 'none' : ''
    if (!hide) count++
    if (details.has(x.id)) {
      const small = card.querySelector('small')
      const tags = meta.muscle + ' · ' + meta.gear + ' · ' + x.level
      if (small && small.textContent !== tags) small.textContent = tags
      enhance(card, x)
    }
    card.title = meta.cue
  }
  const results = d.querySelector('#catalog-precision small')
  if (results && results.textContent !== count + ' exercises')
    results.textContent = count + ' exercises'
  if (library) {
    let message = d.getElementById('no-extras')
    if (!count && library.querySelector('.exerciseCard')) {
      if (!message) {
        message = button('no-extras', 'No matches · Clear filters', () => {
          const input = d.querySelector<HTMLInputElement>('input[name=gym-search]')
          if (input) input.value = ''
          const gym = d.getElementById('gym-collection')
          if (gym?.getAttribute('aria-pressed') === 'true') gym.click()
          for (const el of d.querySelectorAll<HTMLSelectElement>('.filters select')) {
            el.selectedIndex = 0
            el.dispatchEvent(new Event('change', { bubbles: true }))
          }
          decorate()
        })
        library.append(message)
      }
    } else message?.remove()
  }
  for (const el of d.querySelectorAll<HTMLElement>('.entry,.workSet')) {
    const x = byName.get(el.querySelector('strong')?.textContent ?? '')
    if (x) enhance(el, x)
  }
  for (const form of d.querySelectorAll<HTMLElement>('dialog form')) {
    const exercise = byName.get(form.closest('dialog')?.querySelector('h2')?.textContent ?? '')
    if (!exercise || !form.querySelector('[name=sets]')) continue
    enhance(form, exercise)
    if (!form.querySelector('.cue')) {
      const cue = d.createElement('p')
      cue.className = 'cue'
      const meta = describe(exercise)
      cue.textContent = meta.cue
      if (meta.ar) {
        const ar = d.createElement('bdi')
        ar.lang = 'ar'
        ar.textContent = meta.ar
        cue.prepend(ar, d.createElement('br'))
      }
      const label = form.querySelector('small')
      if (label && details.has(exercise.id))
        label.textContent = [meta.muscle, meta.gear, exercise.level].join(' · ')
      label?.after(cue)
    }
  }
}
function enhance(box: HTMLElement, x: Exercise) {
  if (!details.has(x.id)) return
  const original = box.querySelector<SVGElement>('svg.motionArt')
  if (!original || original.dataset.plus === x.id) return
  const container = doc().createElement('div')
  container.innerHTML = svg(x)
  const drawing = container.querySelector('svg')!
  original.setAttribute('viewBox', '0 0 180 116')
  original.replaceChildren(...Array.from(drawing.children))
  original.dataset.plus = x.id
}
try {
  capture()
  frame.onload = () => {
    const observer = new MutationObserver(decorate)
    observer.observe(doc().body, { subtree: true, childList: true, characterData: true })
    decorate()
  }
  frame.src = '/Forma.html'
} catch {
  warn(
    'The home workspace could not open. Check your browser storage. Your original file is unchanged.',
  )
}
