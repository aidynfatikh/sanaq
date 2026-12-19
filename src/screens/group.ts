import { act, avatar, back, copyButton, openDialog, percent, qr, screen, t, timeLeft } from '../app'
import { envelope, h, icon } from '../dom'
import { HOLDERS, type Member, type Poll } from '../records'
import { addDemos, groups, leaveGroup, me, resultOf, runsDemos, startPoll, status, type KnownGroup } from '../store'
import { join } from './account'

const DEMO_NAMES = ['Aigerim', 'Timur', 'Dana', 'Marat', 'Saule']
const inviteLink = (g: KnownGroup) => `${location.origin}${location.pathname}#g/${g.id}`

/** Shared start of every group screen: still loading, gone, offline, or not a member yet. */
export function enter(id: string): { g: KnownGroup } | { view: Node[] } {
  const g = groups.get(id), x = t()
  if (g && !g.missing && !g.offline) return { g }
  return { view: screen('light', back('#', x.back), g ? h('p', { class: 'problem' }, g.missing ? x.missing : x.offline) : undefined) }
}

const demoButton = (g: KnownGroup) => !runsDemos(g.id) && h('button', { type: 'button', class: 'button quiet', onclick: (e: Event) => act(e, () => addDemos(g.id, DEMO_NAMES)) }, t().addDemo)
const inviteBox = (g: KnownGroup) => h('div', { class: 'invitebox' }, h('div', { class: 'qrbox' }, qr(inviteLink(g))), copyButton(inviteLink(g), 'button gold'))

export function group(id: string) {
  const found = enter(id)
  if ('view' in found) return found.view
  const { g } = found, x = t(), mine = me(id)
  if (!mine || !g.members.has(mine.id)) return join(g)
  const people = [...g.members.values()], ready = people.length >= HOLDERS
  const order = { vote: 0, key: 0, voted: 1, open: 1, waiting: 2, done: 3, few: 4 }
  const polls = [...g.polls].sort((a, b) => order[status(g, a)] - order[status(g, b)])
  const members = () => openDialog(x.people(people.length),
    h('ul', { class: 'people' }, ...people.map((m) => person(m, mine.id))),
    h('button', { type: 'button', class: 'text', onclick: (e: Event) => { (e.currentTarget as HTMLElement).closest('dialog')!.close(); leaveGroup(id); location.hash = '#' } }, x.leave))
  return screen('light', back('#', x.back),
    h('header', { class: 'head' },
      h('div', {}, h('h1', {}, g.name),
        h('button', { type: 'button', class: 'faces', 'aria-label': x.people(people.length), onclick: members }, ...people.slice(0, 6).map((m) => avatar(m.id, m.name)), h('span', {}, x.people(people.length)))),
      ready && h('div', { class: 'actions' },
        h('button', { type: 'button', class: 'button quiet', onclick: () => openDialog(x.inviteTitle, inviteBox(g)) }, x.invite),
        h('a', { class: 'button gold', href: `#g/${id}/new` }, x.newVote))),
    !ready ? h('section', { class: 'welcome' }, inviteBox(g), h('div', {}, h('h2', {}, x.inviteTitle), h('p', { class: 'soft' }, x.needThree), demoButton(g)))
      : polls.length ? h('ul', { class: 'polls' }, ...polls.map((p) => row(g, p)))
      : h('section', { class: 'welcome first' }, envelope(true), h('div', {}, h('h2', {}, x.firstVote), h('a', { class: 'button gold', href: `#g/${id}/new` }, x.newVote))))
}

export const person = (m: Member, mine: string, ...extra: (Node | false)[]) =>
  h('li', {}, avatar(m.id, m.name), h('span', {}, m.name, m.id === mine && h('small', {}, t().you), m.demo && h('small', {}, t().demo)), ...extra)

function row(g: KnownGroup, p: Poll) {
  const x = t(), s = status(g, p), result = s === 'done' ? resultOf(g, p) : undefined
  const chip = { vote: x.stVote, key: x.stKey, voted: x.stVoted, open: x.stOpen, waiting: x.stWaiting, few: x.stFew, done: x.stDone }[s]
  let end: Node = h('span', { class: `chip ${s}` }, chip)
  if (result) {
    const sum = result.totals.reduce((a, b) => a + b, 0), top = Math.max(...result.totals)
    const label = !result.ok ? x.bad : result.totals.filter((n) => n === top).length > 1 ? x.tie : p.options[result.totals.indexOf(top)]
    end = h('span', { class: `won${result.ok ? '' : ' wrong'}` }, h('b', {}, label), result.ok && sum > 0 && h('span', {}, percent(top / sum)), icon(result.ok ? 'ok' : 'bad'))
  }
  return h('li', {}, h('a', { class: 'poll', href: `#g/${g.id}/${p.id}` },
    h('span', { class: 'what' }, h('b', {}, p.question), h('small', {}, [x.voted(p.voted.length, g.members.size), !p.closed && timeLeft(p.ends)].filter(Boolean).join(' · '))), end))
}

// ---- starting a vote ----

const HOURS = [1, 24, 72, 168]
let draft: { group: string; question: string; options: string[]; hours: number; holders?: string[] } = { group: '', question: '', options: ['', ''], hours: 24 }

export function newPoll(id: string, redraw: () => void) {
  const found = enter(id)
  if ('view' in found) return found.view
  const { g } = found, x = t(), mine = me(id)
  if (!mine || !g.members.has(mine.id) || g.members.size < HOLDERS) return group(id)
  if (draft.group !== id) draft = { group: id, question: '', options: ['', ''], hours: 24 }
  const people = [...g.members.values()].sort((a, b) => Number(a.demo) - Number(b.demo))
  // You first, then real people before demo ones.
  draft.holders ??= [mine.id, ...people.map((m) => m.id).filter((m) => m !== mine.id)].slice(0, HOLDERS)
  const holders = draft.holders
  const type = (value: string, placeholder: string, max: number, set: (v: string) => void, label: string) =>
    h('input', { required: true, maxlength: max, autocomplete: 'off', value, placeholder, 'aria-label': label, oninput: (e: Event) => set((e.target as HTMLInputElement).value) })
  const times = [x.hour, x.day, x.days, x.week]
  return screen('light', back(`#g/${id}`, g.name, true), h('form', { class: 'form wide', onsubmit: (e: Event) => {
    e.preventDefault()
    const options = draft.options.map((o) => o.trim()).filter(Boolean)
    if (!draft.question.trim() || options.length < 2 || new Set(options).size !== options.length || holders.length !== HOLDERS) return
    act(e, async () => {
      const pid = await startPoll(g, { question: draft.question.trim(), options, holders: holders.map((i) => g.members.get(i)!), ends: Math.floor(Date.now() / 1000) + draft.hours * 3600 })
      draft.group = ''
      location.hash = `#g/${id}/${pid}`
    })
  } },
    h('label', { class: 'field big' }, h('span', {}, x.ask), type(draft.question, x.askExample, 140, (v) => { draft.question = v }, x.ask)),
    h('fieldset', { class: 'field' }, h('legend', {}, x.options),
      ...draft.options.map((o, i) => h('div', { class: 'opt' }, type(o, x.option(i + 1), 60, (v) => { draft.options[i] = v }, x.option(i + 1)),
        draft.options.length > 2 && h('button', { type: 'button', 'aria-label': `${x.remove}: ${x.option(i + 1)}`, onclick: () => { draft.options.splice(i, 1); redraw() } }, '×'))),
      draft.options.length < 5 && h('button', { type: 'button', class: 'text', onclick: () => { draft.options.push(''); redraw(); document.querySelectorAll<HTMLInputElement>('.opt input')[draft.options.length - 1].focus() } }, `+ ${x.addOption}`)),
    h('fieldset', { class: 'field' }, h('legend', {}, x.ends),
      h('div', { class: 'segments' }, ...HOURS.map((hours, i) => h('label', {}, h('input', { type: 'radio', name: 'ends', checked: hours === draft.hours, onchange: () => { draft.hours = hours } }), h('span', {}, times[i]))))),
    h('fieldset', { class: 'field' }, h('legend', {}, x.holders), h('p', { class: 'soft' }, x.holdersHint),
      h('div', { class: 'picks' }, ...people.map((m) => h('button', { type: 'button', 'aria-pressed': String(holders.includes(m.id)), onclick: () => {
        draft.holders = holders.includes(m.id) ? holders.filter((i) => i !== m.id) : [...holders, m.id].slice(-HOLDERS)
        redraw()
      } }, avatar(m.id, m.name), m.name, m.demo && h('small', {}, x.demo))))),
    h('button', { type: 'submit', class: 'button gold', disabled: holders.length !== HOLDERS }, x.start)))
}
