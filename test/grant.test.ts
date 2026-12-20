import { describe, expect, it } from 'vitest'
import { about, communitySides, funded, parseGrant, type Proposal } from '../src/grant'
import { ANNOUNCED, GRANTS_Q3 } from '../src/known'
import grants from './fixtures/grants-q3.json'

const all = grants.summary.proposals as (Proposal & { description: string })[], announced = ANNOUNCED[GRANTS_Q3]
const connaugh = all.find((p) => p.title.startsWith('Connaugh'))!

describe('grants', () => {
  it('reads every grant’s name and amount', () => {
    const read = all.map((p) => parseGrant(p.title))
    expect(read.every((g) => g.name && g.usd > 0)).toBe(true)
    expect(Math.floor(read.reduce((n, g) => n + g.usd, 0))).toBe(9014383)
    expect(parseGrant('Zecpy: Payments — Michael — $13,326 USD')).toEqual({ name: 'Zecpy: Payments', usd: 13326 })
  })
  it('reaches the announced decision on all 37 grants', () => {
    expect(all.filter(funded).map((p) => p.id)).toEqual(announced)
  })
  it('catches the mistake in the first announcement, which left Connaugh out', () => {
    const first = announced.filter((id) => id !== connaugh.id)
    expect(all.filter((p) => funded(p) !== first.includes(p.id)).map((p) => p.title)).toEqual([connaugh.title])
  })
  it('counts abstentions towards the minimum but not the majority: needs enough ZEC, and more than half in favour', () => {
    const grant = (accept: number, reject: number, abstain = 0): Proposal => ({ id: 1, title: 'A — $5 USD', options: [{ label: 'Accept', total_value: accept * 8 }, { index: 1, label: 'Reject', total_value: reject * 8 }, { index: 2, label: 'Abstain', total_value: abstain * 8 }] })
    expect([grant(210_001, 209_999), grant(210_000, 210_000), grant(419_999, 0), grant(300_000, 0, 120_000), grant(300_000, 200_000, 1e6), grant(200_000, 300_000, 1e6)].map(funded)).toEqual([true, false, false, true, true, false])
    expect(funded({ ...grant(1e6, 0), title: 'Faster blocks?' })).toBeUndefined()
  })
  it('works out a community’s result like the coin holders’', () => {
    const r = communitySides(['Accept', 'Reject', 'Reject, would fund less', 'Abstain'], [3, 2, 2, 5])!
    expect([r.label, r.share, r.tie, r.leads]).toEqual(['Reject', 4 / 7, false, [false, true, true, false]])
    expect(r.shares).toEqual([3 / 7, 2 / 7, 2 / 7, undefined])
    expect(communitySides(['Support', 'Oppose', 'Abstain'], [2, 2, 1])?.tie).toBe(true)
    expect(communitySides(['Support', 'Abstain'], [0, 3])).toBeUndefined()
    expect(communitySides(['Abstain', 'Abstain, really'], [1, 2])).toBeUndefined() // a made-up poll must not break the page
  })
  it('keeps only links to the organisers’ sites', () => {
    expect(about({ description: 'Text.\n\n- Category: X\n- GitHub: [Issue 1](https://github.com/a/b/issues/1)', forum_url: 'https://evil.example/t/1' }))
      .toEqual({ text: 'Text.', github: 'https://github.com/a/b/issues/1', forum: undefined })
  })
})
