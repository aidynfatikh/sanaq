// The main screen: one question at a time, from your community and from Zcash's running votes.
import { act, render, screen, split, t, timeLeft, usd } from '../app'
import { addDemos, currentGroup, groups, me, myGroups, setCurrent, startPoll, status, vote, type KnownGroup } from '../store'
import { h } from '../dom'
import { HOLDERS, type Poll } from '../records'
import { canAsk, details, findQuestion, isListed, runningQuestions, wording, type Question } from './checker'
import { DEMO_NAMES, inviting } from './group'
import { choices, crowd, pollBody, when } from './poll'
import { start } from './account'

/** The poll on screen stays after you vote, until you move on. Skipped questions come back at the end. */
let staying: string | undefined
const skipped = new Set<string>()
const picked = new Map<string, number>()

type Asked = { vote: string; end: number; q: Question }
const keyOf = (a: { vote: string; question: number }) => `${a.vote}/${a.question}`
const askedIn = (g: KnownGroup, a: Asked) => g.polls.find((p) => p.about?.vote === a.vote && p.about.question === a.q.id)

export function main(vote?: string, question?: number) {
  const x = t(), id = currentGroup()
  if (!id) return start()
  const g = groups.get(id), wait = (text: string) => screen(h('div', { class: 'empty' }, h('p', {}, text)))
  if (!g || g.missing || g.offline) return wait(!g ? x.loading : g.missing ? x.missing : x.offline)
  if (g.members.size < HOLDERS) return screen(few(g))
  const asked = vote ? findQuestion(vote, question!, render) : undefined
  if (vote && !asked) return wait(isListed() && !/^[0-9a-f]{64}$/.test(vote) ? x.missing : x.loading)

  const yours = g.polls.filter((p) => ['vote', 'key'].includes(status(g, p))).sort((a, b) => a.ends - b.ends)
  const zcash = runningQuestions().filter((a) => canAsk(a.q) && !askedIn(g, a))
  const queue: (Poll | Asked)[] = [...yours, ...zcash], idOf = (i: Poll | Asked) => ('q' in i ? keyOf({ vote: i.vote, question: i.q.id }) : i.id)
  if (queue.length && queue.every((i) => skipped.has(idOf(i)))) skipped.clear()
  const stay = staying && g.polls.find((p) => p.id === staying)
  const now = asked ? askedIn(g, asked) ?? asked : stay || queue.find((i) => !skipped.has(idOf(i)))
  if (!now) return isListed() ? screen(split([h('div', { class: 'panel card' }, h('h1', {}, x.allDone), h('a', { class: 'button gold', href: '#polls' }, x.seePolls))], [crowd(g, undefined, which(g))])) : wait(x.loading)

  const next = queue.filter((i) => idOf(i) !== idOf(now) && !skipped.has(idOf(i))).slice(0, 4)
  const more = next.length > 0 && upNext(next, idOf), short = !('q' in now) && !['vote', 'done'].includes(status(g, now)) // a small card: what's next goes below it
  return screen(split([card(g, now, queue.length > 1), short && more], [crowd(g, 'q' in now ? undefined : now, which(g)), !short && more]))
}

/** The community you are voting in. A menu only when there is more than one. */
const which = (g: KnownGroup) => (myGroups().length > 1
  ? h('select', { 'aria-label': t().group, onchange: (e: Event) => { setCurrent((e.target as HTMLSelectElement).value); staying = undefined; render() } }, ...myGroups().map((o) => h('option', { value: o.id, selected: o.id === g.id }, o.name)))
  : h('b', {}, g.name))

/** Zcash questions a community could start with. */
export const ideas = () => runningQuestions().filter((a) => canAsk(a.q)).slice(0, 8)
export const upNext = (items: (Poll | Asked)[], idOf = (i: Poll | Asked) => ('q' in i ? keyOf({ vote: i.vote, question: i.q.id }) : i.id)) => h('section', { class: 'panel next' }, h('b', {}, t().upNext), h('ul', {}, ...items.map((i) => {
  const w = 'q' in i ? wording(i.q) : { title: i.question, usd: 0 }
  return h('li', {}, h('button', { type: 'button', onclick: () => { if ('q' in i) { staying = undefined; location.hash = `#vote/${idOf(i)}` } else { staying = i.id; if (location.hash.length > 1) location.hash = '#'; else render() } scrollTo(0, 0) } },
    h('span', {}, w.title), w.usd > 0 && h('b', {}, usd(w.usd))))
})))

const next = () => { staying = undefined; if (/^#vote/.test(location.hash)) location.hash = '#'; else render(); scrollTo(0, 0) }
const skip = (key: string) => h('button', { type: 'button', class: 'text', onclick: () => { skipped.add(key); next() } }, t().skip)

function card(g: KnownGroup, i: Poll | Asked, more: boolean) {
  const x = t()
  if ('q' in i) return zcashCard(g, i, more)
  const s = status(g, i), mine = s === 'vote' || s === 'key', q = i.about && findQuestion(i.about.vote, i.about.question, render)
  staying = i.id
  return h('article', { class: 'panel card' },
    h('div', { class: 'top' }, h('span', {}, when(i)), mine && more && skip(i.id)),
    h('h1', {}, i.question), q && s === 'vote' && h('div', { class: 'about' }, ...details(q.vote, q.q, false)),
    pollBody(g, i, render),
    !mine && more && h('button', { type: 'button', class: 'button gold wide', onclick: next }, x.next))
}

/** A Zcash question nobody here has asked yet. The first vote starts the poll for the whole community. */
function zcashCard(g: KnownGroup, a: Asked, more: boolean) {
  const x = t(), { ask, options } = wording(a.q), key = keyOf({ vote: a.vote, question: a.q.id }), now = Math.floor(Date.now() / 1000)
  const holders = keepers(g), running = a.end > now + 3600
  const card: HTMLElement = h('article', { class: 'panel card' },
    h('div', { class: 'top' }, h('span', {}, [running && timeLeft(a.end), x.opinion].filter(Boolean).join(' · ')), more && skip(key)),
    h('h1', {}, ask),
    h('div', { class: 'about' }, ...details(a.vote, a.q, false)),
    choices(ask, options, picked.get(key), (i) => picked.set(key, i), holders.map((m) => (m.id === me(g.id)!.id ? x.you : m.name)), (e) => act(e, async () => {
      card.classList.add('steady') // the new poll arrives before your vote does: keep this card until both are in
      try {
        const id = await startPoll(g, { question: ask, options, holders, about: { vote: a.vote, question: a.q.id }, ends: running ? Math.min(a.end, now + 30 * 86400) : now + 86400 })
        staying = id
        const fresh = groups.get(g.id)!
        await vote(fresh, fresh.polls.find((p) => p.id === id)!, picked.get(key)!)
        picked.delete(key)
      } finally { card.classList.remove('steady') }
      render()
    })))
  return card
}
/** Who opens the result when a poll starts by itself: you and the two longest-standing members, real people first. */
function keepers(g: KnownGroup) {
  const mine = me(g.id)!.id, all = [...g.members.values()]
  return [g.members.get(mine)!, ...all.filter((m) => m.id !== mine && !m.demo), ...all.filter((m) => m.id !== mine && m.demo)].slice(0, HOLDERS)
}

/** A community needs three members before it can vote. */
const few = (g: KnownGroup) => split([h('div', { class: 'panel card' }, h('h1', {}, t().needThree(HOLDERS - g.members.size)), ...inviting(g),
  h('button', { type: 'button', class: 'text', onclick: (e: Event) => act(e, () => addDemos(g.id, DEMO_NAMES)) }, t().addDemo))], [crowd(g)])
