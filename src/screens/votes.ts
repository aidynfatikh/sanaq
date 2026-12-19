// The front page: every vote in every group, with what needs you first.
import { avatar, header, percent, screen, t, timeLeft } from '../app'
import { h, icon } from '../dom'
import { HOLDERS, type Poll } from '../records'
import { groups, myGroups, resultOf, status, type KnownGroup } from '../store'

type Item = { g: KnownGroup; p: Poll }

export function votes() {
  const x = t(), mine = myGroups().map((g) => groups.get(g.id)).filter((g) => g !== undefined)
  const ready = mine.find((g) => g.members.size >= HOLDERS)
  const items = mine.flatMap((g) => g.polls.map((p) => ({ g, p })))
  const start = ready ? h('a', { class: 'button gold', href: `#g/${ready.id}/new` }, x.newVote) : h('a', { class: 'button gold', href: myGroups().length ? `#g/${myGroups()[0].id}` : '#new' }, myGroups().length ? x.openGroup : x.newGroup)
  const loading = mine.length < myGroups().length
  return screen(header(x.votesTitle, items.length > 0 && start),
    items.length ? lists(items, true) : h('div', { class: 'empty' }, h('p', {}, loading ? x.loading : x.noVotes), !loading && start))
}

/** Votes in three lists: waiting for you, still running, finished. */
export function lists(items: Item[], showGroup: boolean) {
  const x = t(), stage = ({ g, p }: Item) => ({ vote: 0, key: 0, voted: 1, open: 1, waiting: 1, few: 2, done: 2 })[status(g, p)]
  return h('div', { class: 'lists' }, ...[x.needsYou, x.inProgress, x.finished].flatMap((title, i) => {
    const some = items.filter((item) => stage(item) === i).sort((a, b) => (i === 2 ? b.p.ends - a.p.ends : a.p.ends - b.p.ends))
    return some.length ? [h('section', {}, h('h2', {}, title), h('ul', { class: 'rows' }, ...some.map((item) => row(item, showGroup))))] : []
  }))
}

function row({ g, p }: Item, showGroup: boolean) {
  const x = t(), s = status(g, p), result = s === 'done' ? resultOf(g, p) : undefined
  let end: Node = h('span', { class: `chip ${s}` }, { vote: x.stVote, key: x.stKey, voted: x.stVoted, open: x.stOpen, waiting: x.stWaiting, few: x.stFew, done: x.checking }[s])
  if (result) {
    const sum = result.totals.reduce((a, b) => a + b, 0), top = Math.max(...result.totals)
    const label = !result.ok ? x.bad : result.totals.filter((n) => n === top).length > 1 ? x.tie : p.options[result.totals.indexOf(top)]
    end = h('span', { class: `won${result.ok ? '' : ' wrong'}` }, h('b', {}, label), result.ok && sum > 0 && h('span', {}, percent(top / sum)), !result.ok && icon('bad'))
  }
  return h('li', {}, h('a', { class: 'row', href: `#g/${g.id}/${p.id}` }, showGroup && avatar(g.id, g.name),
    h('span', { class: 'what' }, h('b', {}, p.question), h('small', {}, [showGroup && g.name, x.voted(p.voted.length, g.members.size), !p.closed && timeLeft(p.ends)].filter(Boolean).join(' · '))), end))
}
