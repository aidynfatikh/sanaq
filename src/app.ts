// The app's frame: the sidebar, language, number formats and small shared pieces.
import { encode } from 'uqr'
import { h, icon } from './dom'
import { LANGS, TEXT, type Lang } from './i18n'
import { groups, myGroups, profile, toDo } from './store'

let lang: Lang = readLang()
function readLang(): Lang {
  let saved: string | null = null
  try { saved = localStorage.getItem('lang') } catch { /* storage blocked */ }
  const pick = saved ?? navigator.language.slice(0, 2)
  return pick in LANGS ? (pick as Lang) : 'en'
}
export const language = () => lang
export const t = () => TEXT[lang]

let draw = () => {}
export const onRender = (fn: () => void) => { draw = fn }
export const render = () => draw()

// Chrome ships no Kazakh number format; it looks the same as the Russian one.
const locale = () => (lang === 'kk' ? 'ru' : lang)
export const num = (n: number, digits = 0) => new Intl.NumberFormat(locale(), { maximumFractionDigits: digits }).format(n)
export function percent(share: number) {
  const floored = Math.floor(share * 1000) / 1000 // never round 99.96% up to 100%
  return new Intl.NumberFormat(locale(), { style: 'percent', maximumFractionDigits: 1 }).format(floored)
}
export const usd = (n: number) => `$${num(n)}`
export function timeLeft(ends: number) {
  const minutes = Math.max(1, Math.round((ends - Date.now() / 1000) / 60))
  return minutes < 60 ? t().minutesLeft(minutes) : minutes < 48 * 60 ? t().hoursLeft(Math.round(minutes / 60)) : t().daysLeft(Math.round(minutes / 1440))
}

const hue = (id: string) => [...id].reduce((n, c) => (n * 31 + c.charCodeAt(0)) % 997, 7) % 6
export const avatar = (id: string, name: string) => h('span', { class: `avatar c${hue(id)}`, 'aria-hidden': 'true' }, [...name.trim()][0]?.toUpperCase() ?? '?')

export type Role = 'light' | 'grant'
export function screen(role: Role, ...content: (Node | false | undefined)[]) {
  const x = t(), hash = location.hash, here = profile()
  document.body.className = `${role}${hash === '' || hash === '#' ? ' root' : ''}`
  document.documentElement.lang = lang
  const total = myGroups().reduce((n, g) => n + toDo(groups.get(g.id)), 0)
  document.title = total ? `(${total}) Sanaq` : 'Sanaq'
  const item = (href: string, active: boolean, art: Node, name: string, sub?: string, badge = 0) =>
    h('a', { class: 'item', href, 'aria-current': active && 'page' }, art, h('span', {}, h('b', {}, name), !!sub && h('small', {}, sub)), badge > 0 && h('em', { 'aria-label': x.toDo(badge) }, String(badge)))
  return [
    h('aside', { class: 'side' },
      h('a', { class: 'brand', href: '#' }, h('img', { src: '/icon.svg', alt: '', width: 34, height: 34 }), 'Sanaq'),
      h('nav', {},
        item('#zcash', /^(#?$|#zcash|#grant|#check)/.test(hash), h('span', { class: 'avatar z', 'aria-hidden': 'true' }, 'Z'), 'Zcash', x.realVotes),
        myGroups().length > 0 && h('h2', {}, x.groups),
        ...myGroups().map((g) => {
          const known = groups.get(g.id)
          return item(`#g/${g.id}`, hash.startsWith(`#g/${g.id}`), avatar(g.id, g.name), g.name, known && !known.offline ? x.people(known.members.size) : undefined, toDo(known))
        }),
        h('a', { class: 'item add', href: '#new', 'aria-current': hash === '#new' && 'page' }, h('span', { class: 'avatar plus', 'aria-hidden': 'true' }, '+'), h('span', {}, h('b', {}, x.newGroup)))),
      h('div', { class: 'foot' },
        h('a', { class: 'item', href: '#me', 'aria-current': hash === '#me' && 'page' }, avatar(here?.name ?? '', here?.name ?? '?'), h('span', {}, h('b', {}, here?.name ?? x.profile))),
        h('div', { class: 'langs' }, ...(Object.keys(LANGS) as Lang[]).map((l) =>
          h('button', { type: 'button', lang: l, 'aria-pressed': String(l === lang), onclick: () => {
            lang = l
            try { localStorage.setItem('lang', l) } catch { /* storage blocked */ }
            render()
            document.querySelector<HTMLElement>('.langs [aria-pressed="true"]')?.focus()
          } }, LANGS[l]))))),
    h('main', {}, ...content),
  ]
}

/** A link back. On phones it is also the way to the list of groups. */
export const back = (href: string, label: string, always = false) => h('a', { class: `back${always ? '' : ' phone'}`, href }, '← ', label)

export const stamp = (ok: boolean, text: string) => h('p', { class: `stamp ${ok ? 'ok' : 'bad'}`, role: 'status' }, icon(ok ? 'ok' : 'bad'), text)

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
  const d = h('dialog', { 'aria-label': title }, h('h2', {}, title), ...content, h('button', { type: 'button', class: 'button dark', onclick: () => d.close() }, t().done)) as HTMLDialogElement
  d.addEventListener('close', () => d.remove())
  d.addEventListener('click', (e) => { if (e.target === d) d.close() })
  document.body.append(d)
  d.showModal()
  return d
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
    button.after(h('p', { class: 'problem', role: 'alert' }, t().failed))
  }
  button.disabled = false
}

/** A result: the winner in large type, then every option as a bar. */
export function outcome(o: { question: string; options: { label: string; n: number }[]; ok: boolean; amount: (n: number) => string; verdict?: string; notes: (Node | false)[] }) {
  const sum = o.options.reduce((n, x) => n + x.n, 0), top = Math.max(...o.options.map((x) => x.n))
  const leaders = o.options.filter((x) => x.n === top)
  const unknown = !o.ok && !sum // nothing could be opened, so there is no result to show
  const winner = unknown ? '?' : leaders.length > 1 ? t().tie : leaders[0].label
  return h('section', { class: `outcome ${o.ok ? '' : 'wrong'}` },
    !!o.question && h('h1', { class: 'asked' }, o.question),
    h('p', { class: `winner${winner.length > 8 ? ' long' : ''}` }, winner, !unknown && leaders.length === 1 && h('small', {}, percent(top / sum))),
    !unknown && h('ul', { class: 'sides' }, ...o.options.map((x) => h('li', { class: x.n === top ? 'lead' : '' },
      h('span', {}, x.label), h('span', { class: 'track', 'aria-hidden': 'true' }, h('i', { style: `width:${sum ? (x.n / sum) * 100 : 0}%` })), h('b', {}, o.amount(x.n))))),
    h('div', { class: 'stamps' }, stamp(o.ok, o.verdict ?? (o.ok ? t().good : t().bad)), ...o.notes))
}
