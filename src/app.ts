// The app's frame: navigation, language, number formats and small shared pieces.
import { encode } from 'uqr'
import { h, icon } from './dom'
import { LANGS, TEXT, tone, translated, type Lang } from './i18n'
import { Refused } from './ballot'
import type { Poll } from './records'
import { ApiError, groups, myGroups, profile, toDo, type KnownGroup } from './store'

let lang: Lang = readLang()
function readLang(): Lang {
  let saved: string | null = null
  try { saved = localStorage.getItem('lang') } catch { /* storage blocked */ }
  const pick = saved ?? navigator.language.slice(0, 2)
  return pick in LANGS ? (pick as Lang) : 'en'
}
export const language = () => lang
export const t = () => TEXT[lang]
export function setLanguage(l: Lang) {
  lang = l
  try { localStorage.setItem('lang', l) } catch { /* storage blocked */ }
  const typed = () => [...document.querySelectorAll<HTMLInputElement>('main input:not([type=radio])')], before = typed().map((i) => i.value)
  render()
  typed().forEach((i, n) => { if (before[n]) i.value = before[n] })
}

let draw = () => {}
export const onRender = (fn: () => void) => { draw = fn }
export const render = () => draw()

// Chrome ships no Kazakh number format; it looks the same as the Russian one.
const locale = () => (lang === 'kk' ? 'ru' : lang)
export const num = (n: number, digits = 0) => new Intl.NumberFormat(locale(), { maximumFractionDigits: digits }).format(n)
export function percent(share: number) {
  const near = Math.round(share * 1000) / 1000, shown = share < 1 && near === 1 ? 0.999 : share > 0 && near === 0 ? 0.001 : near // 100% and 0% only when exact
  return new Intl.NumberFormat(locale(), { style: 'percent', maximumFractionDigits: 1 }).format(shown)
}
/** A poll's question and options. Zcash questions are shown in the reader's language. */
export const wordsOf = (p: Poll) => (p.about ? { question: translated(p.question, lang), options: p.options.map((o) => translated(o, lang)) } : p)
export const usd = (n: number) => `$${num(n)}`
export function date(seconds: number) {
  const d = new Date(seconds * 1000)
  return lang === 'en' ? d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }) : d.toLocaleDateString('ru', { day: '2-digit', month: '2-digit', year: 'numeric' })
}
export function timeLeft(ends: number) {
  const minutes = Math.max(1, Math.round((ends - Date.now() / 1000) / 60))
  return minutes < 60 ? t().minutesLeft(minutes) : minutes < 48 * 60 ? t().hoursLeft(Math.round(minutes / 60)) : t().daysLeft(Math.round(minutes / 1440))
}

const hue = (id: string) => [...id].reduce((n, c) => (n * 31 + c.charCodeAt(0)) % 997, 7) % 6
export const avatar = (id: string, name: string, colour = hue(id)) => h('span', { class: `avatar c${colour}`, 'aria-hidden': 'true' }, [...name.trim()][0]?.toUpperCase() ?? '?')

/** A member's avatar. Colours go by the order people joined, so the first six all differ. */
export const portrait = (g: KnownGroup, m: { id: string; name: string }) => avatar(m.id, m.name, [...g.members.keys()].indexOf(m.id) % 6)

/** Without an account there is only a bar at the top. With one: a sidebar, and the same places at the bottom on phones. */
export function navigation(): Node[] {
  const x = t(), hash = location.hash, here = profile()
  document.documentElement.lang = lang
  document.getElementById('app')!.className = here ? '' : 'guest'
  const brand = h('a', { class: 'brand', href: '#' }, h('img', { src: '/icon.svg', alt: '', width: 26, height: 26 }), 'Sanaq')
  if (!here) {
    document.title = 'Sanaq'
    return [h('header', { class: 'topbar' }, brand, h('div', { class: 'langs' }, ...(Object.keys(LANGS) as Lang[]).map((l) =>
      h('button', { type: 'button', lang: l, 'aria-pressed': String(l === lang), 'aria-label': LANGS[l], onclick: () => setLanguage(l) }, l.toUpperCase()))))]
  }
  const total = myGroups().reduce((n, g) => n + toDo(groups.get(g.id)), 0)
  document.title = total ? `(${total}) Sanaq` : 'Sanaq'
  const at = /^#?$|^#vote/.test(hash) ? 'votes' : /^#(polls|zcash|check)|^#g\/\w+\/\w/.test(hash) ? 'polls' : /^#(me|restore)/.test(hash) ? 'settings' : 'groups'
  const badge = (n: number) => n > 0 && h('em', { 'aria-label': x.toDo(n) }, String(n))
  const places = [['votes', '#', x.vote], ['polls', '#polls', x.polls], ['groups', '#groups', x.community], ['settings', '#me', x.settings]] as const
  const link = ([key, href, label]: (typeof places)[number]) =>
    h('a', { class: `item ${key}`, href, title: label, 'aria-current': at === key && 'page' }, icon(key), h('span', {}, label), key === 'votes' && badge(total))
  return [
    h('aside', { class: 'side' }, brand,
      h('nav', {}, link(places[0]), link(places[1]),
        h('h2', {}, x.groups),
        ...myGroups().map((g) => h('a', { class: 'item', href: `#g/${g.id}`, title: g.name, 'aria-current': hash === `#g/${g.id}` && 'page' }, avatar(g.id, g.name), h('span', {}, g.name), badge(toDo(groups.get(g.id))))),
        h('a', { class: 'item', href: '#new', title: x.newGroup, 'aria-current': hash === '#new' && 'page' }, icon('add'), h('span', {}, x.newGroup))),
      h('a', { class: 'item', href: '#me', title: x.settings, 'aria-current': at === 'settings' && 'page' }, avatar(here.name, here.name), h('span', {}, here.name))),
    h('nav', { class: 'tabbar' }, ...places.map(link)),
  ]
}

export const screen = (...content: (Node | false | undefined)[]): Node[] => [...navigation(), h('main', {}, ...content)]

/** Two columns on wide screens, one on phones. */
export const split = (left: (Node | false | undefined)[], right: (Node | false | undefined)[], kind = '') =>
  h('div', { class: `split ${kind}` }, h('div', { class: 'col' }, ...left), h('div', { class: 'col rail' }, ...right))

export const back = (href: string, label: string) => h('a', { class: 'back', href }, '← ', label)
export const header = (title: string, ...actions: (Node | false | undefined)[]) =>
  h('header', { class: 'head' }, h('h1', {}, title), h('div', { class: 'actions' }, ...actions))

export const stamp = (ok: boolean, text: string) => h('p', { class: `stamp ${ok ? 'ok' : 'bad'}` }, icon(ok ? 'ok' : 'bad'), text)

export function copyButton(text: string, className: string) {
  const b = h('button', { type: 'button', class: className }, t().copy)
  b.addEventListener('click', async () => {
    try { await navigator.clipboard.writeText(text) } catch { return }
    b.textContent = t().copied
    setTimeout(() => { b.textContent = t().copy }, 1500)
  })
  return b
}

/** A link as a QR code. */
export function qr(url: string) {
  const { data, size } = encode(url, { border: 0, ecc: 'L' })
  const ns = 'http://www.w3.org/2000/svg'
  const el = document.createElementNS(ns, 'svg'), path = document.createElementNS(ns, 'path')
  el.setAttribute('viewBox', `0 0 ${size} ${size}`)
  el.setAttribute('class', 'qr')
  el.setAttribute('aria-hidden', 'true')
  el.setAttribute('shape-rendering', 'crispEdges')
  path.setAttribute('d', data.flatMap((row, y) => row.map((on, i) => (on ? `M${i} ${y}h1v1h-1z` : ''))).join(''))
  el.append(path)
  return el
}

export function openDialog(title: string, ...content: Node[]) {
  const d = h('dialog', { 'aria-label': title }, h('h2', {}, title), ...content, h('button', { type: 'button', class: 'button quiet', onclick: () => d.close() }, t().done)) as HTMLDialogElement
  d.addEventListener('close', () => d.remove())
  d.addEventListener('click', (e) => { if (e.target === d) d.close() })
  document.body.append(d)
  d.showModal()
  return d
}

function reason(err: unknown) {
  const x = t()
  if (err instanceof Refused) return { few: x.fewText, missing: x.refusedMissing, early: x.refusedEarly, changed: x.refusedChanged }[err.reason]
  if (err instanceof ApiError) return err.message === 'name taken' ? x.nameTaken : err.message === 'closed' ? x.closed : x.failed
  return err instanceof TypeError || (err instanceof DOMException && err.name === 'TimeoutError') ? x.offline : x.failed
}

/** Runs a button's action once, and shows a failure next to it. */
export async function act(e: Event, action: () => Promise<unknown>) {
  const el = e.currentTarget as HTMLElement
  const button = el instanceof HTMLFormElement ? el.querySelector<HTMLButtonElement>('[type=submit]')! : (el as HTMLButtonElement)
  if (button.disabled) return
  button.disabled = true
  button.parentElement?.querySelector('.problem')?.remove()
  try { await action() } catch (err) {
    console.error(err)
    button.after(h('p', { class: 'problem', role: 'alert' }, reason(err)))
  }
  button.disabled = false
  if (document.activeElement === document.body && !document.querySelector('dialog')) focusTitle() // the button went away with the redraw
}
/** Puts the keyboard and screen readers at the start of a new screen. */
export function focusTitle() {
  const title = document.querySelector<HTMLElement>('main h1')
  title?.setAttribute('tabindex', '-1')
  title?.focus({ preventScroll: true })
}

/** Every option with its share and amount. `share` is missing for abstentions. */
export const bars = (options: { label: string; amount: string; share?: number; lead: boolean }[]) =>
  h('ul', { class: 'bars' }, ...options.map((o, i) => h('li', { class: `t-${tone(o.label, i)}${o.lead ? ' lead' : ''}` },
    h('span', {}, o.label), h('span', {}, o.amount), h('b', {}, o.share === undefined ? '–' : percent(o.share)),
    o.share !== undefined && h('i', { class: 'track', 'aria-hidden': 'true' }, h('i', { style: `width:${o.share * 100}%` })))))
