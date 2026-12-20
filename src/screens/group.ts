import { act, avatar, back, copyButton, header, openDialog, qr, screen, t } from '../app'
import { h } from '../dom'
import { HOLDERS, type Member, type PollDef } from '../records'
import { addDemos, groups, leaveGroup, me, myGroups, runsDemos, startPoll, status, type KnownGroup } from '../store'
import { join } from './account'
import { lists } from './votes'

export const DEMO_NAMES = ['Aigerim', 'Timur', 'Dana', 'Marat', 'Saule']
const inviteLink = (g: KnownGroup) => `${location.origin}${location.pathname}#g/${g.id}`

/** Every group. Phones only: the sidebar already lists them on wide screens. */
export function groupList() {
  const x = t(), add = h('a', { class: 'button gold', href: '#new' }, x.newGroup)
  return screen(header(x.groups, myGroups().length > 0 && add),
    myGroups().length ? h('ul', { class: 'rows' }, ...myGroups().map((g) => h('li', {}, h('a', { class: 'row', href: `#g/${g.id}` }, avatar(g.id, g.name),
      h('span', { class: 'what' }, h('b', {}, g.name), h('small', {}, x.people(groups.get(g.id)?.members.size ?? 0)))))))
      : h('div', { class: 'empty' }, h('p', {}, x.noGroups), add))
}

/** Shared start of every group screen: still loading, gone, offline, or not a member yet. */
export function enter(id: string): { g: KnownGroup } | { view: Node[] } {
  const g = groups.get(id), x = t()
  if (g && !g.missing && !g.offline) return { g }
  return { view: screen(back('#', x.votesTitle), h('div', { class: 'empty' }, h('p', {}, !g ? x.loading : g.missing ? x.missing : x.offline))) }
}

export function group(id: string) {
  const found = enter(id)
  if ('view' in found) return found.view
  const { g } = found, x = t(), mine = me(id)
  if (!mine || !g.members.has(mine.id)) return join(g)
  const people = [...g.members.values()], ready = people.length >= HOLDERS
  const invite = () => openDialog(x.invite, h('div', { class: 'qrbox' }, qr(inviteLink(g))), copyButton(inviteLink(g), 'button gold'))
  let sure = false
  return screen(
    header(g.name,
      h('button', { type: 'button', class: `button ${ready ? 'quiet' : 'gold'}`, onclick: invite }, x.invite),
      ready && h('a', { class: 'button gold', href: `#g/${id}/new` }, x.newVote)),
    g.stale && h('p', { class: 'notice' }, x.noNet),
    !ready ? h('p', { class: 'notice' }, x.needThree(HOLDERS - people.length)) : g.polls.length ? lists(g.polls.map((p) => ({ g, p })), false) : h('p', { class: 'notice' }, x.noVotes),
    h('section', {}, h('h2', {}, x.people(people.length)),
      h('ul', { class: 'rows' }, ...people.map((m) => person(m, mine.id))),
      h('div', { class: 'links' },
        !runsDemos(g.id) && h('button', { type: 'button', class: 'text', onclick: (e: Event) => act(e, () => addDemos(g.id, DEMO_NAMES.filter((n) => !people.some((m) => m.name.toLowerCase() === n.toLowerCase())))) }, x.addDemo),
        h('button', { type: 'button', class: 'text danger', onclick: (e: Event) => {
          if (!sure) { sure = true; (e.currentTarget as HTMLElement).textContent = g.polls.some((p) => status(g, p) === 'key' || (!p.closed && p.holders.includes(mine.id))) ? x.leaveKey : x.leaveSure; return }
          leaveGroup(id)
          location.hash = '#'
        } }, x.leave))))
}

export const person = (m: Member, mine: string, ...extra: (Node | false)[]) =>
  h('li', { class: 'row person' }, avatar(m.id, m.name), h('span', { class: 'what' }, h('b', {}, m.name, m.id === mine && h('small', {}, t().you), m.demo && h('small', {}, t().demo))), ...extra)

// ---- starting a vote ----

const HOURS = [1, 24, 72, 168]
interface Draft { group: string; question: string; options: string[]; hours: number; holders?: string[]; about?: PollDef['about'] }
const blank = (): Draft => ({ group: '', question: '', options: ['', ''], hours: 24 })
let draft = blank()
/** Starts a vote in your own group about a real Zcash question. */
export function ask(q: Pick<Draft, 'question' | 'options' | 'about'>) {
  draft = { ...blank(), ...q }
  const ready = myGroups().find((g) => (groups.get(g.id)?.members.size ?? 0) >= HOLDERS)
  location.hash = ready ? `#g/${ready.id}/new` : myGroups().length ? `#g/${myGroups()[0].id}` : '#new'
}

export function newPoll(id: string, redraw: () => void) {
  const found = enter(id)
  if ('view' in found) return found.view
  const { g } = found, x = t(), mine = me(id)
  if (!mine || !g.members.has(mine.id) || g.members.size < HOLDERS) return group(id)
  if (draft.group !== id) draft = { ...draft, group: id, holders: undefined }
  const people = [...g.members.values()].sort((a, b) => Number(a.demo) - Number(b.demo))
  // You first, then real people before demo ones.
  draft.holders ??= [mine.id, ...people.map((m) => m.id).filter((m) => m !== mine.id)].slice(0, HOLDERS)
  const holders = draft.holders
  const type = (value: string, placeholder: string, max: number, set: (v: string) => void, label: string) =>
    h('input', { required: true, maxlength: max, autocomplete: 'off', value, placeholder, 'aria-label': label, oninput: (e: Event) => set((e.target as HTMLInputElement).value) })
  const times = [x.hour, x.day, x.days, x.week]
  const choices = myGroups().filter((o) => (groups.get(o.id)?.members.size ?? 0) >= HOLDERS)
  return screen(back(`#g/${id}`, g.name), header(x.newVote), h('form', { class: 'form', onsubmit: (e: Event) => {
    e.preventDefault()
    const options = draft.options.map((o) => o.trim()).filter(Boolean)
    const twice = options.find((o, i) => options.indexOf(o) !== i)
    for (const i of document.querySelectorAll<HTMLInputElement>('.opt input')) {
      i.setCustomValidity(twice && i.value.trim() === twice ? x.sameOptions : '')
      if (!i.reportValidity()) return
    }
    if (!draft.question.trim() || options.length < 2 || holders.length !== HOLDERS) return
    act(e, async () => {
      const pid = await startPoll(g, { question: draft.question.trim(), options, holders: holders.map((i) => g.members.get(i)!), ends: Math.floor(Date.now() / 1000) + draft.hours * 3600, about: draft.about })
      draft = blank()
      location.hash = `#g/${id}/${pid}`
    })
  } },
    choices.length > 1 && h('label', { class: 'field' }, h('span', {}, x.group), h('select', { onchange: (e: Event) => { location.hash = `#g/${(e.target as HTMLSelectElement).value}/new` } },
      ...choices.map((o) => h('option', { value: o.id, selected: o.id === id }, o.name)))),
    draft.about && h('p', { class: 'notice' }, x.opinion),
    h('label', { class: 'field' }, h('span', {}, x.ask), type(draft.question, '', 140, (v) => { draft.question = v }, x.ask)),
    h('fieldset', { class: 'field' }, h('legend', {}, x.options),
      ...draft.options.map((o, i) => h('div', { class: 'opt' }, type(o, x.option(i + 1), 60, (v) => { draft.options[i] = v; for (const o of document.querySelectorAll<HTMLInputElement>('.opt input')) o.setCustomValidity('') }, x.option(i + 1)),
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
