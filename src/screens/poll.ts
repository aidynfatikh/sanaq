import { act, avatar, back, bars, percent, screen, split, stamp, t, timeLeft } from '../app'
import { tone } from '../i18n'
import { h, icon } from '../dom'
import { HOLDERS, type Poll } from '../records'
import { closePoll, fate, me, myVote, resultOf, status, turn, vote, votersOf, type KnownGroup } from '../store'
import { zcashAnswer } from './checker'
import { enter } from './group'

const chosen = new Map<string, number>()
const played = new Set<string>()

export function poll(id: string, pid: string, redraw: () => void) {
  const found = enter(id)
  if ('view' in found) return found.view
  const { g } = found, x = t(), p = g.polls.find((q) => q.id === pid)
  const up = back(`#g/${id}`, g.name)
  if (!p) return screen(up, h('div', { class: 'empty' }, h('p', {}, x.missing)))
  const s = status(g, p), mine = me(id)?.id
  return screen(up, split([
    h('article', { class: 'panel card' }, h('div', { class: 'top' }, h('span', {}, when(p)),
      !p.closed && p.creator === mine && p.voted.length >= 3 && h('button', { type: 'button', class: 'text', onclick: (e: Event) => act(e, () => closePoll(g, p)) }, x.closeNow)),
    h('h1', {}, p.question), g.stale && h('p', { class: 'problem' }, x.noNet), pollBody(g, p, redraw),
    p.about && s !== 'done' && h('a', { class: 'text', href: `#check/${p.about.vote}` }, x.fromZcash, ' →')),
  ], [crowd(g, p)]))
}

/** The community, lighting up as its members vote and as their votes are counted. */
export function crowd(g: KnownGroup, p?: Poll, title?: Node) {
  const x = t(), mine = me(g.id)?.id ?? '', r = p && status(g, p) === 'done' ? resultOf(g, p) : undefined
  const people = (p ? votersOf(g, p) : [...g.members.keys()]).map((i) => g.members.get(i)!)
  const pretend = people.every((m) => m.demo || m.id === mine) && people.some((m) => m.demo) // everyone else is a demo member: say it once
  return h('section', { class: 'panel crowd' }, h('div', { class: 'top' }, title ?? h('b', {}, g.name), pretend && h('small', { class: 'pill' }, x.demo), p && h('span', { 'aria-label': x.voted(p.voted.length, people.length) }, `${p.voted.length}/${people.length}`)),
    p && h('i', { class: 'meter', 'aria-hidden': 'true' }, h('i', { style: `width:${(p.voted.length / people.length) * 100}%` })),
    h('ul', {}, ...people.map((m) => {
      const voted = p?.voted.includes(m.id), lost = voted && r?.ok && !r.counted.has(m.id)
      return h('li', { class: lost ? 'lost' : voted ? 'in' : '', title: !p ? undefined : lost ? x.leftOut : r?.ok && voted ? x.counted : voted ? x.hasVoted : x.notVoted },
        h('span', { class: 'face' }, avatar(m.id, m.name), voted && icon(lost ? 'bad' : 'ok')), h('b', {}, m.id === mine ? x.you : m.name), m.demo && !pretend && h('small', {}, x.demo))
    }), ...Array.from({ length: Math.max(0, HOLDERS - people.length) }, () => h('li', { class: 'seat' }, h('span', { class: 'face' }, h('span', { class: 'avatar' }, '+'))))))
}

/** Time left, and on a Zcash question, that this poll is the community's own. */
export const when = (p: Poll) => [p.closed ? t().closed : timeLeft(p.ends), p.about && t().opinion].filter(Boolean).join(' · ')

/** What you can do with a poll right now: vote, wait, open the result or read it. */
export function pollBody(g: KnownGroup, p: Poll, redraw: () => void): HTMLElement {
  const x = t(), s = status(g, p), mine = me(g.id)?.id ?? '', sent = myVote(p)
  const names = p.holders.filter((i) => !p.turned.includes(i)).map((i) => (i === mine ? x.you : g.members.get(i)!.name))
  return {
    vote: () => (sent && !sent.sending ? lost(g, p) : ballot(g, p)),
    voted: () => h('div', { class: 'body' }, yours(p) ?? stamp(true, x.stVoted)),
    open: () => h('div', { class: 'body' }, h('a', { class: 'button gold', href: `#g/${g.id}` }, x.joinAs)),
    late: () => h('div', { class: 'body' }, h('p', {}, x.late)),
    key: () => h('div', { class: 'body' }, holders(g, p), h('button', { type: 'button', class: 'button gold', onclick: (e: Event) => act(e, () => turn(g, p)) }, x.stKey)),
    waiting: () => h('div', { class: 'body' }, holders(g, p), h('p', {}, x.waitingFor(names.join(', ')))),
    few: () => h('div', { class: 'body' }, h('p', {}, x.fewText)),
    done: () => result(g, p, redraw),
  }[s]()
}

/** The three key holders, ticked off as each confirms. */
const holders = (g: KnownGroup, p: Poll) => h('ul', { class: 'holders' }, ...p.holders.map((i) => {
  const m = g.members.get(i)!, done = p.turned.includes(i)
  return h('li', { class: done ? 'done' : '' }, avatar(m.id, m.name), done && icon('ok'), h('small', {}, m.name))
}))

/** The coin holders' answer to the same Zcash question. Shown only with your own result, so it can't sway anyone. */
function coinHolders(p: Poll, redraw: () => void) {
  const x = t(), here = location.hash, a = zcashAnswer(p.about!.vote, p.about!.question, () => { if (location.hash === here) redraw() })
  return h('a', { class: 'sides', href: `#check/${p.about!.vote}` }, h('span', {}, x.coinHolders),
    h('b', {}, { open: x.zcashOpen, checking: x.checking, unknown: '–', done: `${a.label} ${percent(a.share ?? 0)}` }[a.state]), icon(a.state === 'done' ? 'ok' : 'go'))
}

function ballot(g: KnownGroup, p: Poll) {
  const mine = me(g.id)?.id
  return choices(p.question, p.options, chosen.get(p.id), (i) => chosen.set(p.id, i), p.holders.map((i) => (i === mine ? t().you : g.members.get(i)!.name)), (e) => act(e, async () => {
    await vote(g, p, chosen.get(p.id)!)
    chosen.delete(p.id)
  }))
}
/** The answers as coloured tiles, and the Vote button, or another button while voting isn't possible yet. */
export function choices(question: string, options: string[], now: number | undefined, pick: (i: number) => void, holders: string[], onSend: (e: Event) => void, instead?: { label: string; open: () => void }) {
  const x = t(), label = (i?: number) => (i === undefined ? x.castVote : x.voteFor(options[i]))
  const send = h('button', { type: 'button', class: 'button gold wide', disabled: now === undefined, onclick: onSend }, label(now)) as HTMLButtonElement
  return h('div', { class: 'body' },
    h('div', { class: 'choices', role: 'radiogroup', 'aria-label': question }, ...options.map((o, i) => h('label', { class: `t-${tone(o, i)}` },
      h('input', { type: 'radio', name: 'choice', checked: now === i, onchange: () => { pick(i); send.disabled = false; send.textContent = label(i) } }), h('i', {}), h('span', {}, o)))),
    ...instead ? [h('button', { type: 'button', class: 'button gold wide', onclick: instead.open }, instead.label)] : [send, h('p', { class: 'fine' }, x.voteFinal(holders))])
}

/** Your own vote, hidden until you hold it. Undefined if it was sent from another device. */
function yours(p: Poll, short = false) {
  const x = t(), sent = myVote(p)
  if (!sent) return undefined
  const text = h('b', {}, '••••••')
  const show = (on: boolean) => () => { text.textContent = on ? p.options[sent.choice] : '••••••' }
  const key = (on: boolean) => (e: KeyboardEvent) => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); show(on)() } }
  return h('div', { class: 'yours' }, h('button', { type: 'button', class: 'peek', 'aria-live': 'polite', onpointerdown: show(true), onpointerup: show(false), onpointerleave: show(false), onpointercancel: show(false), onblur: show(false), onkeydown: key(true), onkeyup: key(false), oncontextmenu: (e: Event) => e.preventDefault() },
    h('span', {}, x.yourVote), text), !short && h('p', { class: 'fine' }, x.holdToSee))
}

/** The server doesn't list a vote this device sent. */
const lost = (g: KnownGroup, p: Poll) => h('div', { class: 'body' }, stamp(false, t().lost), yours(p),
  h('button', { type: 'button', class: 'button gold', onclick: (e: Event) => act(e, () => vote(g, p, 0)) }, t().sendAgain))

function result(g: KnownGroup, p: Poll, redraw: () => void) {
  const x = t(), r = resultOf(g, p)
  if (!r) return h('div', { class: 'body' }, h('p', {}, x.checking))
  const sum = r.totals.reduce((a, b) => a + b, 0), top = Math.max(...r.totals), mine = fate(p, r)
  const fresh = !played.has(p.id)
  played.add(p.id)
  const own = mine && stamp(mine === 'counted', { counted: x.mineIn, 'left out': x.mineOut, replaced: x.mineOther }[mine])
  return h('div', { class: `body${fresh ? ' fresh' : ''}` },
    sum > 0 && bars(p.options.map((label, i) => ({ label, amount: x.votes(r.totals[i]), share: r.totals[i] / sum, lead: r.totals[i] === top }))),
    r.ok && p.about && coinHolders(p, redraw),
    r.ok && top === sum && h('p', { class: 'soft' }, x.unanimous(p.options[r.totals.indexOf(top)])),
    h('div', { class: 'stamps' }, stamp(r.ok, r.ok ? x.good : x.bad), r.ok && own, r.skipped > 0 && stamp(false, x.skipped(r.skipped))),
    r.ok && yours(p, true))
}
