import { act, avatar, back, bars, header, percent, screen, stamp, t, timeLeft } from '../app'
import { h, icon } from '../dom'
import type { Poll } from '../records'
import { closePoll, fate, me, myVote, resultOf, status, turn, vote, votersOf, type KnownGroup } from '../store'
import { zcashAnswer } from './checker'
import { enter, person } from './group'

const chosen = new Map<string, number>()
const played = new Set<string>()

export function poll(id: string, pid: string, redraw: () => void) {
  const found = enter(id)
  if ('view' in found) return found.view
  const { g } = found, x = t(), p = g.polls.find((q) => q.id === pid)
  const up = back(`#g/${id}`, g.name)
  if (!p) return screen(up, h('div', { class: 'empty' }, h('p', {}, x.missing)))
  const s = status(g, p), mine = me(id)?.id ?? '', sent = myVote(p), r = s === 'done' ? resultOf(g, p) : undefined
  const names = p.holders.filter((i) => !p.turned.includes(i)).map((i) => (i === mine ? x.you : g.members.get(i)!.name))
  const body = {
    vote: () => (sent && !sent.sending ? lost(g, p) : ballot(g, p)),
    voted: () => h('div', { class: 'panel' }, yours(p) ?? stamp(true, x.stVoted)),
    open: () => h('div', { class: 'panel' }, h('a', { class: 'button gold', href: `#g/${id}` }, x.joinAs)),
    late: () => h('div', { class: 'panel' }, h('p', {}, x.late)),
    key: () => h('div', { class: 'panel' }, holders(g, p), h('p', {}, x.waitingFor(names.join(', '))), h('button', { type: 'button', class: 'button gold', onclick: (e: Event) => act(e, () => turn(g, p)) }, x.stKey)),
    waiting: () => h('div', { class: 'panel' }, holders(g, p), h('p', {}, x.waitingFor(names.join(', ')))),
    few: () => h('div', { class: 'panel' }, h('p', {}, x.fewText)),
    done: () => result(p),
  }[s]()
  const state = (m: string): [string, string] => r?.ok ? (r.counted.has(m) ? ['yes', x.counted] : p.voted.includes(m) ? ['no', x.leftOut] : ['', x.notVoted]) : p.voted.includes(m) ? ['yes', x.hasVoted] : ['', x.notVoted]
  return screen(up,
    header(p.question, !p.closed && p.creator === mine && p.voted.length >= 3 && h('button', { type: 'button', class: 'button quiet', onclick: (e: Event) => act(e, () => closePoll(g, p)) }, x.closeNow)),
    h('p', { class: 'meta' }, [x.secret, p.closed ? x.closed : timeLeft(p.ends)].join(' · ')),
    g.stale && h('p', { class: 'notice' }, x.noNet),
    body,
    p.about && (s === 'done' ? official(p.about, redraw) : fromZcash(p.about.vote)),
    h('section', {}, h('h2', {}, x.voted(p.voted.length, votersOf(g, p).length)),
      h('ul', { class: 'rows' }, ...votersOf(g, p).map((i) => g.members.get(i)!).map((m) => {
        const [kind, text] = state(m.id)
        return person(m, mine, p.holders.includes(m.id) && h('span', { class: 'tag' }, p.turned.includes(m.id) ? x.opened : x.opens), h('span', { class: `state ${kind}` }, text))
      }))))
}

/** The three key holders, ticked off as each confirms. */
const holders = (g: KnownGroup, p: Poll) => h('ul', { class: 'holders' }, ...p.holders.map((i) => {
  const m = g.members.get(i)!, done = p.turned.includes(i)
  return h('li', { class: done ? 'done' : '' }, avatar(m.id, m.name), done && icon('ok'), h('small', {}, m.name))
}))

/** Zcash's own answer waits until your group's result is open, so it can't sway anyone. */
const fromZcash = (vote: string) => h('a', { class: 'notice official', href: `#check/${vote}` }, h('span', { class: 'what' }, h('b', {}, t().fromZcash), h('small', {}, t().opinion)), icon('go'))

/** How Zcash itself answered, when this vote is about a real Zcash question. */
function official(about: { vote: string; question: number }, redraw: () => void) {
  const x = t(), here = location.hash, a = zcashAnswer(about.vote, about.question, () => { if (location.hash === here) redraw() })
  return h('a', { class: 'notice official', href: `#check/${about.vote}` }, h('span', { class: 'what' },
    h('b', {}, { open: x.zcashOpen, checking: x.checking, unknown: x.zcash, done: x.zcashSaid(a.label ?? '', percent(a.share ?? 0)) }[a.state]), a.state === 'done' ? h('small', {}, x.zcashChecked) : a.state === 'open' && h('small', {}, x.zcashLater)), icon('go'))
}

function ballot(g: KnownGroup, p: Poll) {
  const x = t(), mine = me(g.id)?.id, names = p.holders.map((i) => (i === mine ? x.you : g.members.get(i)!.name))
  const send = h('button', { type: 'button', class: 'button gold', disabled: !chosen.has(p.id), onclick: (e: Event) => act(e, async () => {
    await vote(g, p, chosen.get(p.id)!)
    chosen.delete(p.id)
  }) }, x.castVote) as HTMLButtonElement
  return h('div', { class: 'panel' },
    h('div', { class: 'choices', role: 'radiogroup', 'aria-label': p.question }, ...p.options.map((o, i) => h('label', {},
      h('input', { type: 'radio', name: 'choice', checked: chosen.get(p.id) === i, onchange: () => { chosen.set(p.id, i); send.disabled = false } }), h('i', {}), h('span', {}, o)))),
    send, h('p', { class: 'fine' }, x.voteFinal(names)))
}

/** Your own vote, hidden until you hold it. Undefined if it was sent from another device. */
function yours(p: Poll, ...state: Node[]) {
  const x = t(), sent = myVote(p)
  if (!sent) return undefined
  const text = h('b', {}, '••••••')
  const show = (on: boolean) => () => { text.textContent = on ? p.options[sent.choice] : '••••••' }
  const key = (on: boolean) => (e: KeyboardEvent) => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); show(on)() } }
  return h('div', { class: 'yours' }, h('button', { type: 'button', class: 'peek', 'aria-live': 'polite', onpointerdown: show(true), onpointerup: show(false), onpointerleave: show(false), onpointercancel: show(false), onblur: show(false), onkeydown: key(true), onkeyup: key(false), oncontextmenu: (e: Event) => e.preventDefault() },
    h('span', {}, x.yourVote), text), ...state, h('p', { class: 'fine' }, x.holdToSee))
}

/** The server doesn't list a vote this device sent. */
const lost = (g: KnownGroup, p: Poll) => h('div', { class: 'panel' }, stamp(false, t().lost), yours(p),
  h('button', { type: 'button', class: 'button gold', onclick: (e: Event) => act(e, () => vote(g, p, 0)) }, t().sendAgain))

function result(p: Poll) {
  const x = t(), g = enter(p.group), r = 'g' in g ? resultOf(g.g, p) : undefined
  if (!r) return h('div', { class: 'panel' }, h('p', {}, x.checking))
  const sum = r.totals.reduce((a, b) => a + b, 0), top = Math.max(...r.totals), mine = fate(p, r)
  const fresh = !played.has(p.id)
  played.add(p.id)
  const own = mine && stamp(mine === 'counted', { counted: x.mineIn, 'left out': x.mineOut, replaced: x.mineOther }[mine])
  return h('div', { class: `panel${fresh ? ' fresh' : ''}` },
    sum > 0 && bars(p.options.map((label, i) => ({ label, amount: x.votes(r.totals[i]), share: r.totals[i] / sum, lead: r.totals[i] === top }))),
    r.ok && top === sum && h('p', { class: 'soft' }, x.unanimous(p.options[r.totals.indexOf(top)])),
    h('div', { class: 'stamps' }, stamp(r.ok, r.ok ? x.good : x.bad), r.ok && own, r.skipped > 0 && stamp(false, x.skipped(r.skipped))),
    r.ok && yours(p))
}
