import { act, back, bars, header, screen, stamp, t, timeLeft } from '../app'
import { h } from '../dom'
import type { Poll } from '../records'
import { closePoll, me, resultOf, status, turn, vote, type KnownGroup } from '../store'
import { enter, person } from './group'

const chosen = new Map<string, number>()

export function poll(id: string, pid: string, redraw: () => void) {
  const found = enter(id)
  if ('view' in found) return found.view
  const { g } = found, x = t(), p = g.polls.find((q) => q.id === pid)
  const up = back(`#g/${id}`, g.name)
  if (!p) return screen(up, h('div', { class: 'empty' }, h('p', {}, x.missing)))
  const s = status(g, p), mine = me(id)?.id ?? ''
  const names = p.holders.filter((i) => !p.turned.includes(i)).map((i) => (i === mine ? x.you : g.members.get(i)!.name))
  const body = {
    vote: () => ballot(g, p, redraw),
    voted: () => h('div', { class: 'panel' }, stamp(true, x.stVoted)),
    open: () => h('div', { class: 'panel' }, h('a', { class: 'button gold', href: `#g/${id}` }, x.joinAs)),
    key: () => h('div', { class: 'panel' }, h('p', {}, x.waitingFor(names.join(', '))), h('button', { type: 'button', class: 'button gold', onclick: (e: Event) => act(e, () => turn(g, p)) }, x.stKey)),
    waiting: () => h('div', { class: 'panel' }, h('p', {}, x.waitingFor(names.join(', ')))),
    few: () => h('div', { class: 'panel' }, h('p', {}, x.fewText)),
    done: () => result(g, p, mine),
  }[s]()
  return screen(up,
    header(p.question, !p.closed && p.creator === mine && p.voted.length >= 2 && h('button', { type: 'button', class: 'button quiet', onclick: (e: Event) => act(e, () => closePoll(g, p)) }, x.closeNow)),
    h('p', { class: 'meta' }, [x.secret, p.closed ? x.closed : timeLeft(p.ends)].join(' · ')),
    body,
    h('section', {}, h('h2', {}, x.voted(p.voted.length, g.members.size)),
      h('ul', { class: 'rows' }, ...[...g.members.values()].map((m) => person(m, mine,
        p.holders.includes(m.id) && h('span', { class: 'tag' }, p.turned.includes(m.id) ? x.opened : x.opens),
        h('span', { class: `state${p.voted.includes(m.id) ? ' yes' : ''}` }, p.voted.includes(m.id) ? x.hasVoted : x.notVoted))))))
}

function ballot(g: KnownGroup, p: Poll, redraw: () => void) {
  const choice = chosen.get(p.id)
  return h('div', { class: 'panel' },
    h('div', { class: 'choices', role: 'radiogroup', 'aria-label': p.question }, ...p.options.map((o, i) =>
      h('button', { type: 'button', role: 'radio', 'aria-checked': String(choice === i), onclick: () => { chosen.set(p.id, i); redraw() } }, h('i', {}), o))),
    h('button', { type: 'button', class: 'button gold', disabled: choice === undefined, onclick: (e: Event) => act(e, async () => {
      await vote(g, p, choice!)
      chosen.delete(p.id)
    }) }, t().castVote))
}

function result(g: KnownGroup, p: Poll, mine: string) {
  const x = t(), r = resultOf(g, p)
  if (!r) return h('div', { class: 'panel' }, h('p', {}, x.checking))
  const found = r.counted.includes(mine), sum = r.totals.reduce((a, b) => a + b, 0), top = Math.max(...r.totals)
  return h('div', { class: 'panel' },
    sum > 0 && bars(p.options.map((label, i) => ({ label, amount: x.votes(r.totals[i]), share: r.totals[i] / sum, lead: r.totals[i] === top }))),
    h('div', { class: 'stamps' }, stamp(r.ok, r.ok ? x.good : x.bad), p.voted.includes(mine) && stamp(found, found ? x.mineIn : x.mineOut), r.skipped > 0 && stamp(false, x.skipped(r.skipped))))
}
