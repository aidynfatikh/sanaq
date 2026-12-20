// Every poll: your communities' own, and the coin holders' votes on Zcash.
import { avatar, header, percent, screen, split, t, timeLeft } from '../app'
import { tone } from '../i18n'
import { h, icon } from '../dom'
import { HOLDERS, type Poll } from '../records'
import { currentGroup, groups, myGroups, resultOf, status, votersOf, type KnownGroup } from '../store'
import { twoSides, zcash } from './checker'

type Item = { g: KnownGroup; p: Poll }

export function polls() {
  const x = t(), mine = myGroups().map((g) => groups.get(g.id)).filter((g) => g !== undefined), here = groups.get(currentGroup() ?? '')
  const items = mine.flatMap((g) => g.polls.map((p) => ({ g, p })))
  const [now, past] = zcash()
  return screen(header(x.polls, !!here && here.members.size >= HOLDERS && h('a', { class: 'button quiet', href: `#g/${here.id}/new` }, x.newVote)),
    split([items.length > 0 && lists(items, mine.length > 1), twoSides()], [now, past], 'even'))
}

/** Votes in three lists: waiting for you, still running, finished. */
export function lists(items: Item[], showGroup: boolean) {
  const x = t(), stage = ({ g, p }: Item) => ({ vote: 0, key: 0, voted: 1, open: 1, late: 1, waiting: 1, few: 2, done: 2 })[status(g, p)]
  return h('div', { class: 'lists' }, ...[x.needsYou, x.inProgress, x.finished].flatMap((title, i) => {
    const some = items.filter((item) => stage(item) === i).sort((a, b) => (i === 2 ? b.p.ends - a.p.ends : a.p.ends - b.p.ends))
    return some.length ? [h('section', { class: `panel list${i ? '' : ' now'}` }, h('h2', {}, title), h('ul', {}, ...some.map((item) => row(item, showGroup))))] : []
  }))
}

function row({ g, p }: Item, showGroup: boolean) {
  const x = t(), s = status(g, p), result = s === 'done' ? resultOf(g, p) : undefined
  let strip: Node | false = !p.closed && h('i', { class: 'meter', 'aria-hidden': 'true' }, h('i', { style: `width:${(p.voted.length / votersOf(g, p).length) * 100}%` }))
  let end: Node = h('span', { class: `chip ${s}` }, { vote: x.stVote, key: x.stKey, voted: x.stVoted, open: x.stOpen, late: x.stOpen, waiting: x.stWaiting, few: x.stFew, done: x.checking }[s])
  if (result) {
    const sum = result.totals.reduce((a, b) => a + b, 0), top = Math.max(...result.totals)
    const label = !result.ok ? x.bad : result.totals.filter((n) => n === top).length > 1 ? x.tie : p.options[result.totals.indexOf(top)]
    strip = result.ok && h('i', { class: 'strip', 'aria-hidden': 'true' }, ...p.options.map((o, i) => h('i', { class: `t-${tone(o, i)}`, style: `flex:${result.totals[i]}` })))
    end = h('span', { class: `won${result.ok ? '' : ' wrong'}` }, h('b', {}, label), result.ok && sum > 0 && h('span', {}, percent(top / sum)), !result.ok && icon('bad'))
  }
  return h('li', {}, h('a', { class: 'row', href: `#g/${g.id}/${p.id}` }, showGroup && avatar(g.id, g.name),
    h('span', { class: 'what' }, h('b', {}, p.question), h('small', {}, [showGroup && g.name, x.voted(p.voted.length, votersOf(g, p).length), !p.closed && timeLeft(p.ends)].filter(Boolean).join(' · ')), strip), end))
}
