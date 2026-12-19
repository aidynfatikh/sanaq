// Zcash's own coinholder votes, each checked on this device.
import { listNewVotes } from '../api'
import { back, bars, date, header, language, num, percent, render, screen, stamp, t, usd } from '../app'
import { forget, UNITS_PER_ZEC, verdict, watch, type Check, type Proposal } from '../check'
import { h, icon } from '../dom'
import { parseGrant } from '../grant'
import { chainText } from '../i18n'
import { FINISHED, type Vote } from '../known'

let finished: Vote[] = FINISHED
let open: Vote[] = []
const name = (text: string) => chainText(text, language())

listNewVotes().then((found) => {
  finished = [...FINISHED, ...found.finished].sort((a, b) => b.end - a.end)
  open = found.open
  if (location.hash === '#zcash') render()
}).catch(() => { /* the built-in list still works; checking shows its own error */ })

export function zcash() {
  const x = t()
  const what = (v: Vote, when: string) => h('span', { class: 'what' }, h('b', {}, name(v.title)), h('small', {}, `${x.questions(v.count)} · ${when}`))
  return screen(header(x.zcash),
    open.length > 0 && h('section', {}, h('h2', {}, x.inProgress), h('ul', { class: 'rows' }, ...open.map((v) => h('li', { class: 'row' }, what(v, timeUntil(v)))))),
    h('section', {}, open.length > 0 && h('h2', {}, x.finished), h('ul', { class: 'rows' }, ...finished.map((v) => h('li', {}, h('a', { class: 'row', href: `#check/${v.id}` }, what(v, date(v.end))))))))
}
const timeUntil = (v: Vote) => t().until(date(v.end))

/** A question's answers. Abstentions don't count towards the shares; both kinds of "Reject" are one side. */
function sides(p: Proposal) {
  const all = new Map<string, number>()
  for (const o of p.options) if (!/^abstain/i.test(o.label)) {
    const key = /^reject\b/i.test(o.label) ? 'Reject' : o.label
    all.set(key, (all.get(key) ?? 0) + (o.total_value ?? 0))
  }
  const sum = [...all.values()].reduce((a, b) => a + b, 0)
  const [label, total] = [...all].sort((a, b) => b[1] - a[1])[0]
  return { label, total, sum }
}

function question(p: Proposal) {
  const { label, total, sum } = sides(p), grant = parseGrant(p.title), share = (n: number) => (sum ? n / sum : 0)
  const title = grant.usd ? grant.name : name(p.title)
  return h('details', { 'data-q': p.id, 'data-find': `${title} ${p.title}`.toLowerCase() },
    h('summary', { class: 'row' }, h('span', { class: 'what' }, h('b', {}, title), grant.usd > 0 && h('small', {}, usd(grant.usd))),
      h('span', { class: 'won' }, h('b', {}, name(label)), h('span', {}, percent(share(total)))), h('span', { class: 'mark' })),
    h('div', { class: 'more' }, title !== p.title && h('p', { class: 'soft' }, p.title),
      bars(p.options.map((o) => ({ label: name(o.label), amount: `${num((o.total_value ?? 0) / UNITS_PER_ZEC)} ZEC`, share: /^abstain/i.test(o.label) ? undefined : share(o.total_value ?? 0), lead: o.label === label || (label === 'Reject' && /^reject\b/i.test(o.label)) })))))
}

export function checker(id: string) {
  const x = t(), vote = finished.find((v) => v.id === id)
  if (!vote) return zcash()
  let drawn = false
  const check: Check = watch(id, () => {
    if (location.hash !== `#check/${id}`) return
    // Rows appear once the data is in; after that only their marks change, so nothing open or typed is lost.
    if (check.state === 'error' || (check.data && !drawn)) render()
    else settle(check)
  })
  drawn = !!check.data
  const up = back('#zcash', x.zcash), head = header(name(vote.title)), meta = h('p', { class: 'meta' }, `${x.questions(vote.count)} · ${date(vote.end)}`)
  if (check.state === 'error') return screen(up, head, meta, h('div', { class: 'empty' }, h('p', { role: 'alert' }, x.offline), h('button', { type: 'button', class: 'button quiet', onclick: () => { forget(id); render() } }, x.retry)))
  const rows = [...check.data?.summary.proposals ?? []].sort((a, b) => parseGrant(b.title).usd - parseGrant(a.title).usd || a.id - b.id).map(question)
  queueMicrotask(() => settle(check))
  return screen(up, head, meta, h('div', { class: 'panel checks', role: 'status' }),
    rows.length > 12 && h('input', { class: 'search', type: 'search', placeholder: x.search, 'aria-label': x.search, oninput: (e: Event) => {
      const find = (e.target as HTMLInputElement).value.trim().toLowerCase()
      for (const r of rows) r.hidden = !r.dataset.find!.includes(find)
    } }),
    rows.length ? h('div', { class: 'rows' }, ...rows) : false,
    h('p', { class: 'fine' }, x.limits))
}

function settle(check: Check) {
  const panel = document.querySelector('.checks')
  if (!panel || check.state === 'error') return
  const x = t(), total = check.data?.summary.proposals.length ?? 0
  for (const [id, r] of check.results) {
    const mark = document.querySelector(`details[data-q="${id}"] .mark`)
    if (mark && !mark.hasChildNodes()) mark.append(icon(r.ok ? 'ok' : 'bad'))
  }
  if (check.state === 'checking') {
    panel.replaceChildren(h('p', {}, total ? x.checkingOf(check.results.size, total) : x.loading), h('progress', { max: total || 1, value: check.results.size }))
    return
  }
  const { ok, proofsOk, signed, operators, turned } = verdict(check), { same, answered } = check.servers!
  panel.replaceChildren(h('div', { class: 'stamps' },
    stamp(ok, ok ? x.allGood(total) : x.bad),
    stamp(proofsOk, x.proofs(turned, operators)),
    stamp(answered > 0 && same === answered, x.servers(same, answered)),
    stamp(signed, signed ? x.signed(check.signers.join(', ')) : x.unsigned)))
}
