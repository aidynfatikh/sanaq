import { act, back, outcome, screen, stamp, t, timeLeft } from '../app'
import { tryToOpen } from '../ballot'
import { envelope, h, keyIcon } from '../dom'
import type { Poll } from '../records'
import { ballotsOf, closePoll, me, resultOf, status, turn, vote, type KnownGroup } from '../store'
import { enter, person } from './group'

const chosen = new Map<string, number>()
/** What has already been animated, so a refresh doesn't replay it. */
const seen = new Set<string>()

export function poll(id: string, pid: string, redraw: () => void) {
  const found = enter(id)
  if ('view' in found) return found.view
  const { g } = found, x = t(), p = g.polls.find((q) => q.id === pid)
  const up = back(`#g/${id}`, g.name, true)
  if (!p) return screen('light', up, h('p', { class: 'problem' }, x.missing))
  const s = status(g, p), mine = me(id)?.id ?? ''
  const stage = s === 'done' ? result(g, p, mine) : s === 'key' || s === 'waiting' ? vault(g, p, s === 'key') : s === 'few' ? note(p, x.stFew, x.fewText) : s === 'vote' ? ballot(g, p, redraw) : s === 'voted' ? note(p, x.sealed, x.sealedText, !seen.has(`v${pid}`) && !!seen.add(`v${pid}`)) : note(p, x.stOpen, '', false, h('a', { class: 'button gold', href: `#g/${id}` }, x.joinAs))
  return screen('light', up, h('div', { class: 'pollpage' }, stage, side(g, p, mine)))
}

/** Everyone in the group: who has voted, who holds a key, and who has turned it. Never how they voted. */
function side(g: KnownGroup, p: Poll, mine: string) {
  const x = t()
  return h('section', { class: 'who' },
    h('h2', {}, x.voted(p.voted.length, g.members.size)),
    !p.closed && h('p', { class: 'soft' }, timeLeft(p.ends)),
    h('ul', { class: 'people' }, ...[...g.members.values()].map((m) => {
      const key = `${p.id}${m.id}`, voted = p.voted.includes(m.id), fresh = voted && !seen.has(key)
      if (voted) seen.add(key)
      return person(m, mine,
        p.holders.includes(m.id) && h('i', { class: 'haskey' }, keyIcon(p.turned.includes(m.id) ? 'turned' : 'in')),
        h('i', { class: `hasvote${fresh ? ' fresh' : ''}` }, envelope(voted)))
    })),
    !p.closed && p.creator === mine && p.voted.length >= 2 && h('button', { type: 'button', class: 'button quiet', onclick: (e: Event) => act(e, () => closePoll(g, p)) }, x.closeNow))
}

function ballot(g: KnownGroup, p: Poll, redraw: () => void) {
  const x = t(), choice = chosen.get(p.id)
  return h('section', { class: 'stage ballot' }, h('h1', {}, p.question),
    h('div', { class: 'choices', role: 'radiogroup' }, ...p.options.map((o, i) =>
      h('button', { type: 'button', role: 'radio', 'aria-checked': String(choice === i), onclick: () => { chosen.set(p.id, i); redraw() } }, h('i', {}), o))),
    h('button', { type: 'button', class: 'button gold big', disabled: choice === undefined, onclick: (e: Event) => act(e, async () => {
      await vote(g, p, choice!)
      chosen.delete(p.id)
    }) }, x.seal),
    h('p', { class: 'soft' }, x.keysNeeded))
}

const note = (p: Poll, title: string, text: string, animate = false, below?: Node) =>
  h('section', { class: `stage sent${animate ? ' fresh' : ''}`, role: 'status' }, h('p', { class: 'asked' }, p.question), envelope(true), h('h1', {}, title), h('p', { class: 'soft' }, text), below)

/** The votes are added up while sealed; then each key holder turns their key. */
function vault(g: KnownGroup, p: Poll, myTurn: boolean) {
  const x = t(), ballots = ballotsOf(p) ?? [], mine = me(g.id)
  const arriving = ballots.length > 0 && !seen.has(`m${p.id}`)
  if (arriving) seen.add(`m${p.id}`)
  const say = h('p', { class: 'say', role: 'status' }, myTurn ? x.merged : x.othersKeys)
  return h('section', { class: `stage vault${arriving ? ' arriving' : ''}` }, h('h1', { class: 'asked' }, p.question),
    h('div', { class: 'seats' }, ...ballots.map((b, i) => h('button', { type: 'button', class: 'seat', style: `--i:${i}`, 'aria-label': x.peek, onclick: (e: Event) => {
      // A real attempt with this member's own key.
      if (mine && tryToOpen(b.boxes[0].box, [mine.key]) !== undefined) return
      say.textContent = x.peekFailed
      ;(e.currentTarget as HTMLElement).animate([{ transform: 'none' }, { transform: 'translateX(-7px) rotate(-4deg)' }, { transform: 'translateX(7px) rotate(4deg)' }, { transform: 'none' }], { duration: 130, iterations: 3 })
    } }, envelope(true)))),
    h('div', { class: 'total' }, envelope(true), h('b', {}, String(p.voted.length))), say,
    h('ul', { class: 'rack' }, ...p.holders.map((i) => {
      const turned = p.turned.includes(i), k = `k${p.id}${i}`, fresh = turned && !seen.has(k)
      if (turned) seen.add(k)
      return h('li', { class: fresh ? 'fresh' : '' }, keyIcon(turned ? 'turned' : 'in'), h('span', {}, i === mine?.id ? x.you : g.members.get(i)!.name))
    })),
    myTurn && h('button', { type: 'button', class: 'button gold big', onclick: (e: Event) => act(e, () => turn(g, p)) }, x.turn))
}

function result(g: KnownGroup, p: Poll, mine: string) {
  const x = t(), r = resultOf(g, p)
  if (!r) return h('section', { class: 'stage sent' }, h('p', { class: 'soft' }, x.checking))
  const voted = p.voted.includes(mine), found = r.counted.includes(mine)
  return h('section', { class: 'stage' }, outcome({
    question: p.question, options: p.options.map((label, i) => ({ label, n: r.totals[i] })), ok: r.ok, amount: x.votes,
    notes: [voted && stamp(found, found ? x.mineIn : x.mineOut), r.skipped > 0 && stamp(false, x.skipped(r.skipped))],
  }))
}
