import '@fontsource-variable/onest/wght.css'
import './style.css'
import { back, focusTitle, navigation, onRender, render, screen, t } from './app'
import { h } from './dom'
import { landing, restore, settings, start } from './screens/account'
import { checker } from './screens/checker'
import { group, groupList, newPoll } from './screens/group'
import { poll } from './screens/poll'
import { main } from './screens/vote'
import { polls } from './screens/votes'
import { demoStep, myGroups, onChange, profile, currentGroup, sync } from './store'

const ID = /^[0-9a-f]{32}$/

function view(): Node[] {
  const [page, id = '', extra = ''] = location.hash.slice(1).split('/')
  if (page === 'g' && ID.test(id)) return extra === 'new' ? newPoll(id, render) : ID.test(extra) ? poll(id, extra, render) : group(id)
  if (page === 'new' || page === 'start') return start()
  if (page === 'groups') return groupList()
  if (page === 'me') return settings()
  if (page === 'restore') return restore(id)
  if (page === 'polls' || page === 'zcash') return polls()
  if (page === 'vote') return profile() ? main(id, Number(extra)) : start()
  if (page === 'check') return checker(id)
  return page ? screen(back('#', t().home), h('div', { class: 'empty' }, h('p', {}, t().badLink), h('a', { class: 'button gold', href: '#' }, t().home))) : profile() ? main() : landing()
}

const app = document.getElementById('app')!
onRender(() => app.replaceChildren(...view()))

const current = () => /^#g\/([0-9a-f]{32})/.exec(location.hash)?.[1] ?? (/^#?$|^#(vote|polls)/.test(location.hash) ? currentGroup() : undefined)
/** Pages that group news must not redraw: ones being typed in, and Zcash votes, which update themselves. */
const steady = () => !!app.querySelector('main form, main .checks, main .steady')

/** Where the focused element sits in the page, so focus can return there after a redraw. */
function focusPath(): number[] | undefined {
  const path: number[] = []
  let el: Element | null = document.activeElement
  if (!el || el === document.body || !app.contains(el)) return undefined
  for (; el && el !== app; el = el.parentElement) path.unshift([...el.parentElement!.children].indexOf(el))
  return path
}
function refresh() {
  if (steady()) {
    if (app.classList.contains('guest') === !!profile()) return // signing up right now: the form redraws the page itself
    navigation().forEach((part, i) => app.children[i].replaceWith(part))
    return
  }
  const path = focusPath(), was = document.activeElement?.tagName
  render()
  const el = path?.reduce<Element | undefined>((at, i) => at?.children[i], app)
  if (was === 'H1') focusTitle()
  else if (el instanceof HTMLElement && el.tagName === was) el.focus({ preventScroll: true })
}

// New data never swaps a button out from under a press: the redraw waits for the click to finish.
let pressing = false, late = false
addEventListener('pointerdown', () => { pressing = true }, true)
for (const end of ['pointerup', 'pointercancel']) addEventListener(end, () => setTimeout(() => { pressing = false; if (late) { late = false; refresh() } }, 60), true)
onChange(() => { active = Date.now(); if (pressing) late = true; else refresh() })

render()
window.addEventListener('hashchange', () => {
  render()
  scrollTo(0, 0)
  focusTitle()
  const id = current()
  if (id) sync(id)
})

// The open group is refreshed often, the others now and then. A page left alone slows down.
let beat = 0, active = Date.now()
for (const e of ['pointerdown', 'keydown', 'hashchange', 'visibilitychange']) addEventListener(e, () => { active = Date.now() }, true)
async function tick() {
  if (!document.hidden) {
    const id = current()
    if (id) { await sync(id); await demoStep(id) }
    if (beat++ % 12 === 0) for (const g of myGroups()) if (g.id !== id) await sync(g.id)
  }
  setTimeout(tick, Date.now() - active < 180_000 ? 1600 : 8000)
}
tick()
