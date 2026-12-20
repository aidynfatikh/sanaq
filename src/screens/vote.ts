// The main screen: one question at a time, from your community and from Zcash's running votes.
import { act, render, screen, split, t, timeLeft, usd, wordsOf } from '../app'
import { currentGroup, groups, me, myGroups, myVote, setCurrent, startPoll, status, vote, type KnownGroup } from '../store'
import { h } from '../dom'
import { HOLDERS, type Poll } from '../records'
import { arriving, zcash as coinVotes, canAsk, details, findQuestion, lines, nothing, official, pollOn, realQuestion, runningQuestions, wording, type Question } from './checker'
import { inviteDialog, invitePanel } from './group'
import { called, choices, choose, crowd, pollBody, stage, steps, when } from './poll'
import { start } from './account'

/** The poll on screen stays after you vote, until you move on. Skipped questions come back at the end. */
let staying: string | undefined
const skipped = new Set<string>()
const picked = new Map<string, number>()

type Asked = { vote: string; end: number; q: Question }
const keyOf = (a: { vote: string; question: number }) => `${a.vote}/${a.question}`
/** This community's own poll on a Zcash question, if it has one. */
const pollFor = (g: KnownGroup, a: Asked) => pollOn(g, a.vote, a.q.id, redraw)
/** Draws new data, but never while a vote is being sent: the button would come back to life. */
const redraw = () => { if (!document.querySelector('main .steady')) render() }

export function main(vote?: string, question?: number) {
  const x = t(), id = currentGroup()
  if (!id) return start()
  const g = groups.get(id), wait = (text: string) => screen(h('div', { class: 'empty' }, h('p', {}, text)))
  if (!g || g.missing || g.offline) return wait(!g ? x.loading : g.missing ? x.missing : x.offline)
  const lone = g.members.size < HOLDERS // too few to vote yet: the question is there to read, with the invite next to it
  const asked = vote ? findQuestion(vote, question!, redraw) : undefined

  const yours = g.polls.filter((p) => ['vote', 'key'].includes(status(g, p))).sort((a, b) => a.ends - b.ends)
  const zcash = runningQuestions().filter((a) => canAsk(a.q) && !pollFor(g, a))
  const queue: (Poll | Asked)[] = [...yours, ...zcash], idOf = (i: Poll | Asked) => ('q' in i ? keyOf({ vote: i.vote, question: i.q.id }) : i.id)
  if (queue.length && queue.every((i) => skipped.has(idOf(i)))) skipped.clear()
  const stay = staying && g.polls.find((p) => p.id === staying)
  const now = vote ? asked && ( pollFor(g, asked) ?? asked) : stay || queue.find((i) => !skipped.has(idOf(i)))
  const [, past] = coinVotes(2)
  if (!now) return screen(split([nothing(vote)], [crowd(g, undefined, which(g)), lone && invitePanel(g), past]))

  const next = queue.filter((i) => idOf(i) !== idOf(now) && !skipped.has(idOf(i))).slice(0, 5)
  return screen(split([card(g, now, queue.some((i) => idOf(i) !== idOf(now))), next.length > 0 && upNext(next, idOf)], [crowd(g, 'q' in now ? undefined : now, which(g)), lone && invitePanel(g), past]))
}

/** The community you are voting in. A menu only when there is more than one. */
const which = (g: KnownGroup) => (myGroups().length > 1
  ? h('select', { 'aria-label': t().group, onchange: (e: Event) => { setCurrent((e.target as HTMLSelectElement).value); staying = undefined; render() } }, ...myGroups().map((o) => h('option', { value: o.id, selected: o.id === g.id }, o.name)))
  : h('b', {}, g.name))

/** Zcash questions a community could start with. */
export const ideas = (g: KnownGroup) => runningQuestions().filter((a) => canAsk(a.q) && !pollFor(g, a)).slice(0, 8)
export const upNext = (items: (Poll | Asked)[], idOf = (i: Poll | Asked) => ('q' in i ? keyOf({ vote: i.vote, question: i.q.id }) : i.id)) => h('section', { class: 'panel next' }, h('b', {}, t().upNext), h('ul', {}, ...items.map((i) => {
  const w = 'q' in i ? wording(i.q) : { title: wordsOf(i).question, usd: 0 }
  return h('li', {}, h('button', { type: 'button', onclick: () => { if ('q' in i) { staying = undefined; location.hash = `#vote/${idOf(i)}` } else { staying = i.id; if (location.hash.length > 1) location.hash = '#'; else render() } scrollTo(0, 0) } },
    h('span', {}, w.title), w.usd > 0 && h('b', {}, usd(w.usd))))
})))

const next = () => { staying = undefined; if (/^#vote/.test(location.hash)) location.hash = '#'; else render(); scrollTo(0, 0) }
const skip = (key: string) => h('button', { type: 'button', class: 'text', onclick: () => { skipped.add(key); next() } }, t().skip)

function card(g: KnownGroup, i: Poll | Asked, more: boolean) {
  const x = t()
  if ('q' in i) return zcashCard(g, i, more)
  const s = status(g, i), mine = s === 'vote' || s === 'key', q = realQuestion(i, redraw)
  staying = i.id
  return h('article', { class: 'panel card' },
    h('div', { class: 'top' }, h('span', {}, when(i)), mine && more && skip(i.id)), steps(stage(g, i)),
    h('h1', {}, wordsOf(i).question), q && s === 'vote' && h('div', { class: 'about' }, ...details(q.vote, q.q, false)),
    ...s === 'vote' && arriving(i) ? lines(96, 88, 60) : [pollBody(g, i, render)],
    !mine && more && h('button', { type: 'button', class: 'button gold wide', onclick: next }, x.next))
}

/** A Zcash question nobody here has asked yet. The first vote starts the poll for the whole community. */
function zcashCard(g: KnownGroup, a: Asked, more: boolean) {
  const x = t(), { ask, options } = wording(a.q), key = keyOf({ vote: a.vote, question: a.q.id }), now = Math.floor(Date.now() / 1000)
  const holders = keepers(g), running = a.end > now + 3600
  const card: HTMLElement = h('article', { class: 'panel card' },
    h('div', { class: 'top' }, h('span', {}, [running && timeLeft(a.end), x.opinion].filter(Boolean).join(' · ')), more && skip(key)), steps(0),
    h('h1', {}, ask),
    h('div', { class: 'about' }, ...details(a.vote, a.q, false)),
    choices(ask, options, picked.get(key), (i) => picked.set(key, i), holders.map((m) => called(g, m.id)), (e) => act(e, async () => {
      const choice = picked.get(key)!
      let started: string | undefined
      card.classList.add('steady') // the new poll arrives before your vote does: keep this card until both are in
      try {
        const id = await startPoll(g, { ...official(a.q), holders, about: { vote: a.vote, question: a.q.id }, ends: running ? Math.min(a.end, now + 30 * 86400) : now + 86400 })
        staying = started = id
        const fresh = groups.get(g.id)!
        const poll = fresh.polls.find((p) => p.id === id)!
        // Someone else asked this a moment earlier, perhaps with other people opening the result: show theirs, to be confirmed.
        if (poll.creator === me(g.id)!.id) await vote(fresh, poll, choice)
        else choose(id, wordsOf(poll).options.indexOf(options[choice]))
        picked.delete(key)
      } catch (e) {
        card.classList.remove('steady')
        if (groups.get(g.id)?.polls.some((p) => p.id === started && myVote(p))) render() // the poll exists but your vote didn't arrive: offer to send it again
        throw e
      }
      card.classList.remove('steady')
      render()
    }), g.members.size < HOLDERS ? { label: x.needThree(HOLDERS - g.members.size), open: () => inviteDialog(g) } : undefined))
  return card
}
/** Who opens the result when a poll starts by itself: you, then real people before demo ones, and the most recently active first. */
function keepers(g: KnownGroup) {
  const mine = me(g.id)!.id, joined = [...g.members.keys()]
  const active = (id: string) => { const at = g.polls.findIndex((p) => p.voted.includes(id) || p.turned.includes(id)); return at < 0 ? g.polls.length : at }
  const others = [...g.members.values()].filter((m) => m.id !== mine)
    .sort((a, b) => Number(a.demo) - Number(b.demo) || active(a.id) - active(b.id) || joined.indexOf(b.id) - joined.indexOf(a.id))
  return [g.members.get(mine)!, ...others].slice(0, HOLDERS)
}
