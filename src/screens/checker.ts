// Zcash's own coinholder votes: the running ones to read and discuss, the finished ones checked on this device.
import { listNewVotes } from '../api'
import { back, bars, date, language, num, percent, qr, render, screen, split, stamp, t, usd } from '../app'
import { forget, verdict, watch, type Check } from '../check'
import { h, icon } from '../dom'
import { about, funded, parseGrant, sides, UNITS_PER_ZEC, type Proposal } from '../grant'
import { chainText, tone } from '../i18n'
import { ANNOUNCED, FINISHED, PANELS, PANELS_SOURCE, RECOUNTS, WIND_DOWN, type OpenVote, type Vote } from '../known'
import { recount, type Recount } from '../recount'

let finished: Vote[] = FINISHED
let open: OpenVote[] = []
let listed = false
const name = (text: string) => chainText(text, language())

listNewVotes().then((found) => {
  finished = [...FINISHED, ...found.finished].sort((a, b) => b.end - a.end)
  open = found.open.sort((a, b) => a.title.localeCompare(b.title))
}).catch(() => { /* the built-in list still works; checking shows its own error */ }).finally(() => {
  listed = true
  const strip = document.querySelector('.ticker')
  if (strip) return strip.replaceWith(ticker()) // the page around it may be a form being typed in
  if (/^#?(zcash|polls|check\/.*|vote\/.*|g\/\w+(\/\w{32})?)?$/.test(location.hash) && !document.querySelector('main .steady')) render()
})

/** The questions being voted on now, gliding by. */
export function ticker() {
  const some = runningQuestions().slice(0, 14)
  const items = (copy: boolean) => h('ul', { 'aria-hidden': copy && 'true' }, ...some.map((r) => { const w = wording(r.q); return h('li', {}, h('a', { href: `#check/${r.vote}`, tabindex: copy && '-1' }, h('b', {}, w.title), w.usd > 0 && h('span', {}, usd(w.usd)))) }))
  return h('div', { class: 'ticker' }, some.length > 0 && h('div', {}, items(false), items(true)))
}

const row = (v: Vote, when: string) => h('li', {}, h('a', { class: 'row', href: `#check/${v.id}` },
  h('span', { class: 'what' }, h('b', {}, name(v.title)), h('small', {}, `${t().questions(v.count)} · ${when}`)), icon('go')))
const running = () => open.map((v) => row(v, t().until(date(v.end))))
const past = () => finished.map((v) => row(v, date(v.end)))

/** The coin holders' votes, running and finished, as sections of the polls page. */
export function zcash(): [Node | false, Node] {
  const x = t()
  return [
    open.length > 0 && h('section', { class: 'panel list now' }, h('h2', {}, x.holdersNow), h('ul', {}, ...running())),
    h('section', { class: 'panel list' }, h('h2', {}, x.holdersPast), h('ul', {}, ...past())),
  ]
}

export type Question = OpenVote['questions'][number]
/** Every question coin holders are voting on now, biggest grants first. */
export const runningQuestions = () => open.flatMap((v) => v.questions.map((q) => ({ vote: v.id, end: v.end, q }))).sort((a, b) => bySize(a.q, b.q))
export const isListed = () => listed
/** One question of a running or finished vote. Undefined while it loads, or if there is none. */
export function findQuestion(vote: string, id: number, changed: () => void): { vote: string; end: number; q: Question } | undefined {
  const now = runningQuestions().find((r) => r.vote === vote && r.q.id === id), was = finished.find((v) => v.id === vote)
  if (now || !was) return now
  const check = watch(vote, () => { if (check.data) changed() }), q = check.data?.summary.proposals.find((p) => p.id === id)
  return q && { vote, end: was.end, q }
}
/** A question in the reader's language: its short title, and its answers. */
export function wording(q: Question) {
  const grant = parseGrant(q.title)
  return { title: grant.usd ? grant.name : name(q.title), usd: grant.usd, ask: (grant.usd ? t().fund(grant.name, usd(grant.usd)) : name(q.title)).slice(0, 140), options: q.options.map((o) => name(o.label)) }
}
export const canAsk = (q: Question) => { const { options } = wording(q); return options.length >= 2 && options.length <= 5 && options.every((o) => o.length <= 60) }

/** Zcash's own answer to one question, once this device has checked the vote. */
export function zcashAnswer(vote: string, question: number, changed: () => void): { title: string; state: 'open' | 'checking' | 'unknown' | 'done'; label?: string; share?: number } {
  const title = (text: string) => { const g = parseGrant(text); return g.usd ? g.name : name(text) }
  const running = open.find((v) => v.id === vote)?.questions.find((q) => q.id === question)
  if (running) return { title: title(running.title), state: 'open' }
  if (!finished.some((v) => v.id === vote)) return { title: '', state: listed ? 'unknown' : 'checking' }
  const check = watch(vote, () => { if (check.state !== 'checking') changed() })
  const p = check.data?.summary.proposals.find((q) => q.id === question)
  if (check.state === 'checking') return { title: p ? title(p.title) : '', state: 'checking' }
  if (!p || check.state === 'error' || !check.results.get(question)?.ok || !verdict(check).signed) return { title: p ? title(p.title) : '', state: 'unknown' }
  const { label, share } = sides(p)
  return { title: title(p.title), state: 'done', label: name(label), share }
}

/** What a question is about, with links, and a way to vote on it with your community. */
export function details(vote: string, p: Question, voting = true) {
  const x = t(), { text, github, forum } = about(p), grant = parseGrant(p.title), short = grant.usd ? grant.name : name(p.title)
  const link = (href: string, label: string) => h('a', { class: 'text', href, target: '_blank', rel: 'noopener noreferrer' }, label, ' ↗')
  return [
    !grant.usd && short !== p.title && language() !== 'en' && h('p', { class: 'soft' }, p.title),
    text && h('p', {}, text),
    h('div', { class: 'links' },
      voting && canAsk(p) && h('a', { class: 'button quiet', href: `#vote/${vote}/${p.id}` }, x.askGroup),
      h('span', { class: 'actions' }, forum && link(forum, x.forum), github && link(github, x.application))),
  ]
}

function question(vote: string, p: Proposal) {
  const { label, share, sum } = sides(p), grant = parseGrant(p.title), pays = funded(p), x = t()
  const title = grant.usd ? grant.name : name(p.title), recounted = RECOUNTS[vote]?.question === p.id
  return h('details', { 'data-q': p.id, 'data-find': `${title} ${p.title}`.toLowerCase() },
    h('summary', { class: 'row' }, h('span', { class: 'what' }, h('b', {}, title), grant.usd > 0 && h('small', {}, [usd(grant.usd), pays !== undefined && (pays ? x.funded : x.notFunded)].filter(Boolean).join(' · '))),
      h('span', { class: 'won' }, h('b', { class: `pill t-${tone(label, 4)}` }, name(label)), h('span', {}, percent(share))), h('span', { class: 'mark' })),
    h('div', { class: 'more' },
      bars(p.options.map((o) => ({ label: name(o.label), amount: `${num((o.total_value ?? 0) / UNITS_PER_ZEC)} ZEC`, share: /^abstain/i.test(o.label) ? undefined : sum ? (o.total_value ?? 0) / sum : 0, lead: o.label === label || (label === 'Reject' && /^reject\b/i.test(o.label)) }))),
      PANELS[p.title] && panels(p),
      recounted && recounting(vote, p.id),
      ...details(vote, p)))
}

/** How each side leans, abstentions left out. Coin holders weigh by ZEC; a community counts one vote per member. */
export const leaning = (list: { name: string; support: number; oppose: number; you?: boolean }[]) => h('ul', { class: 'leaning' }, ...list.map((s) => {
  const share = s.support / (s.support + s.oppose)
  return h('li', { class: s.you ? 'you' : '' }, h('span', {}, s.name), h('i', { 'aria-hidden': 'true' }, !s.you && h('i', { style: `width:${share * 100}%` })), h('b', {}, s.you ? '?' : percent(share)))
}))
/** A real question where coin holders and communities disagreed. */
export function twoSides() {
  const x = t(), some = PANELS[WIND_DOWN.title].filter(([name]) => ['ZCAP', 'Zcash Brasil', 'ZecHub'].includes(name))
  return h('section', { class: 'panel' }, h('h2', { class: 'name' }, name(WIND_DOWN.title)),
    leaning([{ name: x.coinHolders, support: WIND_DOWN.support, oppose: WIND_DOWN.oppose }, ...some.map(([name, support, oppose]) => ({ name, support, oppose })), { name: x.yourCommunity, support: 0, oppose: 0, you: true }]),
    h('p', { class: 'fine' }, x.landSource, ' ', h('a', { class: 'link', href: PANELS_SOURCE, target: '_blank', rel: 'noopener noreferrer' }, 'Shielded Labs ↗')))
}
function panels(p: Proposal) {
  const x = t()
  return h('div', { class: 'notice recount' }, h('b', {}, x.whoSupports),
    leaning(PANELS[p.title].map(([name, support, oppose]) => ({ name, support, oppose }))),
    h('p', { class: 'fine' }, x.panelsNote, ' ', h('a', { class: 'link', href: PANELS_SOURCE, target: '_blank', rel: 'noopener noreferrer' }, 'Shielded Labs ↗')))
}

// ---- recounting one question from its encrypted votes ----

const recounts = new Map<string, Recount>()
function recounting(vote: string, id: number) {
  const x = t(), key = `${vote}-${id}`, box = h('div', { class: 'notice recount', role: 'status' })
  const news = h('p', {}, x.recountWhy, ' ', h('a', { class: 'link', href: RECOUNTS[vote].news, target: '_blank', rel: 'noopener noreferrer' }, x.readMore, ' ↗'))
  const show = (r: Recount) => box.replaceChildren(h('div', { class: 'stamps' },
    stamp(r.ok, r.ok ? x.recounted(num(r.votes)) : x.recountBad),
    r.found > 0 || r.sampled === 0 ? stamp(r.found === r.sampled, x.sampled(r.found, r.sampled)) : h('p', { class: 'soft' }, x.notSampled)),
    h('p', { class: 'fine' }, x.recountLimits))
  const button = h('button', { type: 'button', class: 'button gold', onclick: async () => {
    const check = watch(vote, () => { if (location.hash === `#check/${vote}`) settle(vote, check) }), data = check.data
    if (!data) return
    const line = h('p', {}, x.loading), bar = h('progress', { max: 1, value: 0 }) as HTMLProgressElement
    box.replaceChildren(line, bar)
    try {
      const r = await recount(vote, id, data, (added, of) => { line.textContent = x.adding(num(added), num(of)); bar.max = of; bar.value = added })
      // The sum only means something if the operators opened that same encrypted total honestly.
      while (check.state === 'checking') await new Promise((done) => setTimeout(done, 100))
      r.ok &&= !!check.results.get(id)?.ok
      recounts.set(key, r)
      show(r)
    } catch (e) {
      console.error(e)
      box.replaceChildren(news, h('p', { class: 'problem', role: 'alert' }, x.offline), button)
    }
  } }, x.recount)
  if (recounts.has(key)) show(recounts.get(key)!)
  else box.append(news, button)
  return box
}

/** The same check, done again by your phone. Wide screens only. */
const onPhone = () => h('section', { class: 'panel phone' }, h('div', { class: 'qrbox' }, qr(location.href)), h('b', {}, t().onPhone))
/** A vote's name, size and date at the top of the side column. */
const heading = (v: Vote, ...more: (Node | false | undefined)[]) => h('section', { class: 'panel' }, h('div', {}, h('h1', {}, name(v.title)), h('p', { class: 'soft' }, [t().questions(v.count), v.end * 1000 > Date.now() ? t().until(date(v.end)) : date(v.end)].join(' · '))), ...more)

/** Grants by amount, and a search box when there are many. */
function listing(questions: HTMLElement[]) {
  return [
    questions.length > 12 && h('input', { class: 'search', type: 'search', placeholder: t().search, 'aria-label': t().search, oninput: (e: Event) => {
      const find = (e.target as HTMLInputElement).value.trim().toLowerCase()
      for (const r of questions) r.hidden = !r.dataset.find!.includes(find)
    } }),
    questions.length > 0 && h('div', { class: 'rows' }, ...questions),
  ]
}
const bySize = (a: { id: number; title: string }, b: { id: number; title: string }) => parseGrant(b.title).usd - parseGrant(a.title).usd || a.id - b.id

/** A vote that is still running: nothing to check yet, but everything to read and discuss. */
function openVote(v: OpenVote) {
  const x = t(), sum = v.questions.reduce((n, q) => n + parseGrant(q.title).usd, 0)
  return screen(back('#polls', x.polls), split([
    ...listing([...v.questions].sort(bySize).map((q) => {
      const grant = parseGrant(q.title), title = grant.usd ? grant.name : name(q.title)
      return h('details', { 'data-find': `${title} ${q.title}`.toLowerCase() },
        h('summary', { class: 'row' }, h('span', { class: 'what' }, h('b', {}, title)), grant.usd > 0 && h('span', { class: 'tag' }, usd(grant.usd)), icon('down')),
        h('div', { class: 'more' }, ...details(v.id, q)))
    })),
  ], [heading(v, sum > 0 && h('p', { class: 'big steady' }, usd(Math.round(sum))), stamp(v.signers.length > 0, v.signers.length ? x.signed(v.signers.join(', ')) : x.unsigned), h('p', { class: 'fine' }, x.openNote))], 'first'))
}

export function checker(id: string) {
  const x = t(), vote = finished.find((v) => v.id === id), up = back('#polls', x.polls)
  if (!vote) {
    const running = open.find((v) => v.id === id)
    return running ? openVote(running) : screen(up, h('div', { class: 'empty' }, h('p', {}, listed ? x.missing : x.loading)))
  }
  let drawn = false
  const check: Check = watch(id, () => {
    if (location.hash !== `#check/${id}`) return
    // Rows appear once the data is in; after that only their marks change, so nothing open or typed is lost.
    if (check.state === 'error' || (check.data && !drawn)) render()
    else settle(id, check)
  })
  drawn = !!check.data
  if (check.state === 'error') return screen(up, heading(vote), h('div', { class: 'empty' }, h('p', { role: 'alert' }, x.offline), h('button', { type: 'button', class: 'button quiet', onclick: () => { forget(id); render() } }, x.retry)))
  const rows = [...check.data?.summary.proposals ?? []].sort(bySize).map((p) => question(id, p))
  queueMicrotask(() => settle(id, check))
  const grants = check.data?.summary.proposals.some((p) => funded(p) !== undefined)
  return screen(up, split(listing(rows), [heading(vote, h('div', { class: 'checks', role: 'status' }), h('p', { class: 'fine' }, grants && `${x.rule} `, x.limits)), onPhone()], 'first'))
}

const opened = (id: number) => document.querySelector<HTMLDetailsElement>(`details[data-q="${id}"]`)

function settle(id: string, check: Check) {
  const panel = document.querySelector('.checks')
  if (!panel || check.state === 'error') return
  const x = t(), all = check.data?.summary.proposals ?? [], total = all.length
  for (const [q, r] of check.results) {
    const mark = opened(q)?.querySelector('.mark')
    if (mark && !mark.hasChildNodes()) mark.append(icon(r.ok ? 'ok' : 'bad'))
  }
  if (check.state === 'checking') {
    panel.replaceChildren(h('p', {}, total ? x.checkingOf(check.results.size, total) : x.loading), h('progress', { max: total || 1, value: check.results.size }))
    return
  }
  const { ok, proofsOk, signed, operators, turned } = verdict(check), { same, answered } = check.servers!
  const failed = all.filter((p) => !check.results.get(p.id)?.ok), list = ANNOUNCED[id]
  const agree = list && all.filter((p) => funded(p) === list.includes(p.id)).length
  for (const p of failed) { const el = opened(p.id); el?.parentElement?.prepend(el) } // a problem is the first thing to see
  const pick = RECOUNTS[id]
  panel.replaceChildren(h('div', { class: 'stamps' },
    stamp(ok, ok ? x.allGood(total) : x.bad),
    failed.length > 0 && stamp(false, x.failedAt(failed.map((p) => parseGrant(p.title).name).join(', '))),
    agree !== undefined && ok && stamp(agree === total, x.decisions(agree, total)),
    stamp(proofsOk, x.proofs(turned, operators)),
    stamp(answered > 0 && same === answered, x.servers(same, answered)),
    stamp(signed, signed ? x.signed(check.signers.join(', ')) : x.unsigned)),
    ...pick ? [h('button', { type: 'button', class: 'button gold wide', onclick: () => {
      const el = opened(pick.question)
      if (!el) return
      el.hidden = false
      el.open = true
      el.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' })
    } }, x.recountOne, ' ↓')] : [])
}
