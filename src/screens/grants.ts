// The front page: a real $9 million vote, drawn as sealed blocks that open as each result is proved.
import { back, num, outcome, render, screen, t, usd } from '../app'
import { checkForged, forget, UNITS_PER_ZEC, verdict, watch, type Check, type Proposal } from '../check'
import { envelope, h, icon, keyIcon } from '../dom'
import { flip, parseGrant, yesNo } from '../grant'
import { GRANTS, GRANTS_VOTE } from '../known'
import { treemap } from '../treemap'

const narrow = matchMedia('(max-width: 820px)')
narrow.addEventListener('change', () => { if (isHome()) render() })
const onZcash = () => /^(#?$|#zcash|#grant)/.test(location.hash)
const isHome = () => !!document.querySelector('.map')

/** Grants whose block has already opened on screen. Each opens only after its result is proved. */
const opened = new Set<number>()
let opening: number | undefined
let check: Check

const proposals = (): Proposal[] => check.data?.summary.proposals ?? GRANTS.map((g) => ({ ...g, options: [] }))
const failed = () => h('div', { class: 'offline' }, h('p', { role: 'alert' }, t().offline), h('button', { type: 'button', class: 'button dark', onclick: () => { forget(GRANTS_VOTE); render() } }, t().retry))

export function home() {
  const x = t()
  check = watch(GRANTS_VOTE, () => (check.state === 'error' ? onZcash() && render() : settle()))
  const grants = proposals().map((p) => ({ id: p.id, ...parseGrant(p.title) })).sort((a, b) => b.usd - a.usd)
  const [w, height] = narrow.matches ? [360, 600] : [1150, 440]
  // Blocks grow with the money, but less than in proportion, so the smallest stay big enough to tap.
  const rects = treemap(grants.map((g) => g.usd ** (narrow.matches ? 0.45 : 0.6)), w, height)
  const short = (n: number) => (n >= 1e6 ? `$${num(Math.floor(n / 1e4) / 100, 2)}M` : `$${num(n / 1e3)}K`)
  const map = h('div', { class: 'map', style: `aspect-ratio:${w}/${height}` }, ...grants.map((g, i) => {
    const r = rects[i], pc = (n: number, of: number) => `${(n / of) * 100}%`
    return h('a', { class: `block ${opened.has(g.id) ? stateOf(g.id) : 'shut'}`, href: `#grant/${g.id}`, 'data-g': g.id, title: g.name, 'aria-label': x.openGrant(g.name, usd(g.usd)),
      style: `left:${pc(r.x, w)};top:${pc(r.y, height)};width:${pc(r.w, w)};height:${pc(r.h, height)}` },
      h('span', { class: 'face' }, h('b', {}, short(g.usd)), h('span', {}, g.name)), h('span', { class: 'cover' }, envelope(true)))
  }))
  queueMicrotask(settle)
  return screen('light', back('#', x.back),
    h('h1', { class: 'ask' }, x.question),
    ...(check.state === 'error' ? [failed()] : [
      h('div', { class: 'answer' },
        h('p', { class: 'reply', role: 'status' }),
        h('p', { class: 'legend' }),
        h('a', { class: 'button dark', href: `#grant/${grants[0].id}/rig` }, x.rig)),
      map]),
    h('nav', { class: 'more' }, h('a', { href: '#check' }, x.others, ' →')),
    h('p', { class: 'fine' }, x.limits))
}

function stateOf(id: number) {
  if (!check.results.get(id)?.ok) return 'bad'
  const { yes, no } = yesNo(proposals().find((p) => p.id === id)!)
  return yes > no ? 'yes' : 'no'
}

/** Opens proved blocks one at a time, smallest first, and keeps the wording in step. */
function settle() {
  const reply = document.querySelector('.reply')
  if (!reply) return
  const x = t(), all = proposals()
  const blocks = [...document.querySelectorAll<HTMLElement>('.block.shut')].reverse()
  const next = blocks.find((b) => check.results.has(Number(b.dataset.g)))
  if (next && opening === undefined) {
    const id = Number(next.dataset.g)
    opened.add(id)
    next.classList.replace('shut', stateOf(id))
    opening = setTimeout(() => { opening = undefined; settle() }, 75) as unknown as number
  }
  const money = { yes: 0, no: 0 }
  for (const p of all) if (opened.has(p.id)) { const s = stateOf(p.id); if (s !== 'bad') money[s] += parseGrant(p.title).usd }
  document.querySelector('.legend')!.replaceChildren(
    h('span', { class: 'yes' }, h('b', {}, usd(money.yes)), ` ${x.saidYes}`), h('span', { class: 'no' }, h('b', {}, usd(money.no)), ` ${x.saidNo}`))
  const done = check.state === 'done' && opened.size === all.length
  const ok = done && verdict(check).ok
  reply.className = `reply${done ? (ok ? ' ok' : ' bad') : ''}`
  const text = !done ? x.opened(opened.size, all.length) : ok ? x.answer(all.length) : x.answerBad
  if (reply.textContent !== text) reply.replaceChildren(...(done ? [icon(ok ? 'ok' : 'bad')] : []), text)
}

// ---- one grant ----

let visit: { hash: string; open: boolean; timer?: number; fake?: { forged?: Proposal; caught?: boolean } } = { hash: '', open: false }

export function grant(id: number, rig: boolean) {
  const x = t()
  check = watch(GRANTS_VOTE, () => { if (onZcash() && (check.state === 'error' || !document.querySelector('.outcome'))) render() })
  const p = proposals().find((q) => q.id === id)
  if (!p) return home()
  if (visit.hash !== location.hash) { clearTimeout(visit.timer); visit = { hash: location.hash, open: false } }
  const here = visit
  const { name, usd: amount, who } = parseGrant(p.title)
  const up = back('#zcash', x.allGrants, true)
  const head = h('div', { class: 'prize' }, h('h1', {}, name), h('p', {}, h('b', {}, usd(amount)), who && who !== name && ` ${x.by(who)}`))
  if (check.state === 'error') return screen('grant', up, head, failed())

  const operators = check.data?.round.ceremony_validators.length ?? 10, needed = check.data?.round.threshold ?? 7
  const result = check.results.get(id)
  if (!here.open) {
    // The keys turn once this grant's proofs have been checked.
    const turning = !!result && check.state === 'done'
    if (turning && here.timer === undefined) {
      here.timer = setTimeout(() => {
        here.open = true
        if (here !== visit || here.hash !== location.hash) return
        render()
        if (rig) setTimeout(() => { if (here === visit && here.hash === location.hash && !here.fake) forge(id) }, 1500)
      }, 450 + needed * 230 + 500) as unknown as number
    }
    const used = new Set(check.data?.shares.filter((s) => s.proposal_id === id).map((s) => s.validator_index))
    return screen('grant', up, head, h('section', { class: 'vault' },
      h('div', { class: 'total' }, envelope(true)),
      h('p', { class: 'say', role: 'status' }, x.unlocking(needed, operators)),
      keyRow(operators, turning ? [...used].sort((a, b) => a - b) : [], true)))
  }

  const real = yesNo(p), fake = here.fake
  const shown = fake?.forged ? yesNo(fake.forged) : real
  const ok = !!result?.ok && verdict(check).signed
  const waiting = !!fake && fake.caught === undefined
  const used = [...new Set(check.data!.shares.filter((s) => s.proposal_id === id).map((s) => s.validator_index))]
  return screen('grant', up, head,
    outcome({
      question: '', options: [{ label: x.yes, n: shown.yes / UNITS_PER_ZEC }, { label: x.no, n: shown.no / UNITS_PER_ZEC }], amount: (n) => `${num(n)} ZEC`,
      ok: fake ? false : ok,
      verdict: waiting ? x.rigging : fake?.caught ? x.truth(real.yes > real.no) : undefined,
      notes: [!fake && keyRow(operators, used, false)],
    }),
    ok && h('div', { class: 'actions' }, h('button', { type: 'button', class: `button ${fake ? 'glass' : 'gold'} big`, disabled: waiting, onclick: () => {
      if (fake) { here.fake = undefined; render() } else forge(id)
    } }, fake ? x.undo : x.flip)))
}

const keyRow = (operators: number, turned: number[], animated: boolean) =>
  h('span', { class: `ring${animated ? ' large' : ''}`, 'aria-hidden': 'true' }, ...Array.from({ length: operators }, (_, i) => {
    const at = turned.indexOf(i + 1)
    return h('i', { style: `--i:${Math.max(at, 0)}`, class: at >= 0 ? 'on' : '' }, keyIcon(at >= 0 ? 'turned' : 'in'))
  }))

async function forge(id: number) {
  const here = visit
  const mine: NonNullable<typeof visit.fake> = (here.fake = {})
  const forged = structuredClone(proposals().find((p) => p.id === id)!)
  flip(forged)
  mine.forged = forged
  render()
  const [{ result }] = await Promise.all([checkForged(check, id, flip), new Promise((r) => setTimeout(r, 900))])
  mine.caught = !result.ok
  if (here === visit && here.fake === mine && here.hash === location.hash) render()
}
