import { listNewVotes } from '../api'
import { back, language, num, percent, render, screen, stamp, t } from '../app'
import { h, icon, keyIcon } from '../dom'
import { chainText } from '../i18n'
import { FINISHED, type Vote } from '../known'
import { checkForged, forget, UNITS_PER_ZEC, verdict, watch, type Check, type Proposal } from '../check'
import type { ProposalResult } from '../verify'


let votes: Vote[] = FINISHED
let check: Check
/** A question the visitor faked, and the outcome of checking it. */
interface Fake { id: number; result?: ProposalResult }
let fake: Fake | undefined
const name = (text: string) => chainText(text, language())

listNewVotes().then(({ finished }) => {
  if (!finished.length) return
  votes = [...FINISHED, ...finished].sort((a, b) => b.end - a.end)
  if (location.hash.startsWith('#check')) render()
}).catch(() => { /* the built-in list still works; checking shows its own error */ })

/** Adds 1 ZEC to a question's leading answer and checks it again. */
async function tamper(id: string, question: number) {
  if (check.state !== 'done') return
  const same = fake?.id === question
  fake = undefined
  settle(id)
  if (same) return
  const mine: Fake = { id: question }
  fake = mine
  const { result } = await checkForged(check, question, (p) => {
    const target = p.options.find((o) => (o.index ?? 0) === sides(p).lead.option)!
    target.total_value = (target.total_value ?? 0) + UNITS_PER_ZEC
  })
  mine.result = result
  if (fake === mine) settle(id)
}

// ---- drawing ----

/** A question's answers without abstentions. Grant votes have two kinds of "Reject", counted together. */
function sides(p: Proposal) {
  const groups = new Map<string, { label: string; option: number; total: number }>()
  for (const o of p.options) {
    if (/^abstain/i.test(o.label)) continue
    const key = /^reject\b/i.test(o.label) ? 'reject' : o.label
    const total = o.total_value ?? 0
    const g = groups.get(key)
    if (g) g.total += total
    else groups.set(key, { label: o.label, option: o.index ?? 0, total })
  }
  const all = [...groups.values()].sort((a, b) => b.total - a.total)
  const sum = all.reduce((n, g) => n + g.total, 0)
  return { all, lead: all[0], sum }
}

function card(id: string, p: Proposal) {
  const { all, lead, sum } = sides(p), title = name(p.title)
  const share = (n: number) => (sum ? n / sum : 0)
  return h('button', { type: 'button', class: 'card', 'data-q': p.id, 'aria-label': t().fake(title), onclick: () => tamper(id, p.id) },
    h('span', { class: 'mark' }),
    h('span', { class: 'topic', title: p.title }, title),
    h('span', { class: 'lead' }, h('b', {}, percent(share(lead.total))), h('span', {}, name(lead.label))),
    h('span', { class: 'stack' }, ...all.map((g) => h('i', { style: `flex-grow:${share(g.total)}`, title: `${name(g.label)}: ${percent(share(g.total))}` }))),
    h('span', { class: 'zec' }))
}

let shown = ''

export function checker(asked?: string) {
  const x = t()
  const current = votes.find((v) => v.id === asked) ?? votes[0]
  if (shown !== current.id) fake = undefined
  shown = current.id
  let drawn = false
  check = watch(shown, () => {
    if (shown !== current.id || !location.hash.startsWith('#check')) return
    // Cards appear once the data is in; after that they are updated in place.
    if (check.state === 'error' || (check.data && !drawn)) render()
    else settle(current.id)
  })
  drawn = !!check.data
  if (check.state !== 'error') queueMicrotask(() => settle(current.id))
  const content = check.state === 'error'
    ? h('div', { class: 'offline' }, h('p', { role: 'alert' }, x.offline), h('button', { type: 'button', class: 'button dark', onclick: () => { forget(current.id); render() } }, x.retry))
    : h('div', { class: `wall${current.count > 12 ? ' dense' : ''}` }, ...(check.data
      ? check.data.summary.proposals.map((p) => card(current.id, p))
      : Array.from({ length: current.count }, () => h('span', { class: 'card ghost' }))))
  return screen('light', back('#zcash', x.allGrants, true),
    h('nav', { class: 'tabs' }, ...votes.map((v) => h('a', { href: `#check/${v.id}`, 'aria-current': v === current && 'page' }, name(v.title)))),
    h('div', { class: 'verdict' },
      h('div', { role: 'status' }, h('h1', {}), h('div', { class: 'ring', 'aria-hidden': 'true' }), h('ul', { class: 'facts' })),
      h('button', { type: 'button', class: 'button dark', hidden: true, onclick: () => {
        tamper(current.id, fake?.id ?? check.data!.summary.proposals[0].id)
      } })),
    content,
    h('p', { class: 'fine' }, x.limits))
}

/** Updates marks and wording in place, so each change is animated. */
function settle(id: string) {
  const box = document.querySelector('.verdict')
  if (!box || shown !== id || !location.hash.startsWith('#check') || check.state === 'error') return
  const x = t(), title = box.querySelector('h1')!, button = box.querySelector<HTMLButtonElement>('.button')!
  const proposals = check.data?.summary.proposals ?? []
  for (const p of proposals) {
    const el = document.querySelector<HTMLElement>(`.card[data-q="${p.id}"]`)
    if (!el) continue
    const faked = fake?.id === p.id
    const result = faked ? fake!.result : check.results.get(p.id)
    const state = !result ? 'wait' : result.ok ? 'ok' : 'bad'
    if (el.dataset.state !== state) {
      el.dataset.state = state
      el.querySelector('.mark')!.replaceChildren(...(result ? [icon(result.ok ? 'ok' : 'bad')] : []))
    }
    el.querySelector('.zec')!.textContent = `${num((sides(p).lead.total + (faked ? UNITS_PER_ZEC : 0)) / UNITS_PER_ZEC)} ZEC${faked ? '  +1' : ''}`
  }
  const facts = box.querySelector('.facts')!
  box.classList.remove('ok', 'bad')
  if (check.state === 'checking') {
    title.textContent = `${x.checking} ${check.results.size}/${proposals.length || '…'}`
    return
  }
  const { ok, proofsOk, signed, operators, turned } = verdict(check)
  const { same, answered } = check.servers!
  const caught = !!fake?.result && !fake.result.ok
  box.classList.add(ok && !caught ? 'ok' : 'bad')
  title.textContent = caught ? x.caught : ok ? x.good : x.bad
  button.hidden = !ok
  button.textContent = fake ? x.undo : x.cheat
  box.querySelector('.ring')!.replaceChildren(...Array.from({ length: operators }, (_, i) => h('i', { style: `--i:${i}` }, keyIcon(i < turned ? 'turned' : 'in'))))
  facts.replaceChildren(...[
    stamp(proofsOk, x.proofs(turned, operators)),
    stamp(answered > 0 && same === answered, x.servers(same, answered)),
    stamp(signed, signed ? x.signed(check.signers.join(', ')) : x.unsigned),
  ].map((s) => { s.removeAttribute('role'); return h('li', {}, s) }))
}
