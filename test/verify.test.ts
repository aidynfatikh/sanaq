import { describe, expect, it } from 'vitest'
import { checkProposal, decodePoint, encodePoint, fromB64, signersOf, toHex, validatorKeys, type Config, type VoteData } from '../src/verify'
import pq from './fixtures/post-quantum.json'
import grants from './fixtures/grants-q3.json'
import configJson from './fixtures/config.json'

// Fixtures are real finished votes, saved from zvote.zfnd.org on 19 Dec 2026.
const config = configJson as unknown as Config
const load = (f: unknown) => structuredClone(f) as VoteData
const idOf = (d: VoteData) => toHex(fromB64(d.round.vote_round_id))
const flip = (b64: string) => {
  const b = fromB64(b64); b[3] ^= 1
  return btoa(String.fromCharCode(...b))
}

describe('real votes', () => {
  it('confirms every total of the post-quantum vote', () => {
    const d = load(pq)
    const results = d.summary.proposals.map((p) => checkProposal(d, p.id))
    expect(results.every((r) => r.ok)).toBe(true)
    expect(results.flatMap((r) => r.options).reduce((n, o) => n + o.proofs, 0)).toBe(90)
  })
  it('confirms all 37 grant results, including an option nobody picked', () => {
    const d = load(grants)
    const keys = validatorKeys(d.round)
    const results = d.summary.proposals.map((p) => checkProposal(d, p.id, keys))
    expect(results.every((r) => r.ok)).toBe(true)
    expect(results.flatMap((r) => r.options).filter((o) => !o.encrypted)).toHaveLength(1)
  }, 60_000)
  it('finds the organisations that signed the key', () => {
    expect(signersOf(idOf(load(pq)), config)).toEqual(['Valar Group'])
    // This entry also lists ZODL, but that signature verifies under no format we know of,
    // so it must not be credited.
    expect(signersOf(idOf(load(grants)), config)).toEqual(['Valar Group'])
  })
})

describe('cheating is caught', () => {
  it('a total changed by the smallest unit', () => {
    const d = load(pq)
    d.summary.proposals[0].options[0].total_value! += 1
    const r = checkProposal(d, 1)
    expect(r.ok).toBe(false)
    expect(r.options.map((o) => o.ok)).toEqual([false, true, true])
  })
  it('two totals swapped', () => {
    const d = load(pq)
    const [a, b] = d.summary.proposals[0].options
    ;[a.total_value, b.total_value] = [b.total_value, a.total_value]
    expect(checkProposal(d, 1).ok).toBe(false)
  })
  it('a second, unchecked total for the same option', () => {
    const d = load(pq)
    d.summary.proposals[0].options.unshift({ index: 1, label: 'Oppose', total_value: 99_999_999 })
    expect(checkProposal(d, 1).ok).toBe(false)
  })
  it('votes claimed for an option nobody picked', () => {
    const d = load(grants)
    d.summary.proposals[2].options[2].total_value = 8
    expect(checkProposal(d, 3).ok).toBe(false)
  })
  it('an encrypted total missing from the published list', () => {
    const d = load(pq)
    d.summary.proposals[0].options.pop()
    expect(checkProposal(d, 1).ok).toBe(false)
  })
  it('a forged proof', () => {
    const d = load(pq)
    d.shares[0].dleq_proof = flip(d.shares[0].dleq_proof)
    expect(checkProposal(d, 1).ok).toBe(false)
  })
  it('one validator counted twice to reach the threshold', () => {
    const d = load(pq)
    const mine = d.shares.filter((s) => s.proposal_id === 1 && !s.vote_decision)
    Object.assign(mine[0], structuredClone(mine[1]))
    expect(checkProposal(d, 1).ok).toBe(false)
  })
  it('a different encrypted total', () => {
    const d = load(pq)
    d.tallies[1][0] = d.tallies[2][0]
    expect(checkProposal(d, 1).ok).toBe(false)
  })
  it('a swapped vote key', () => {
    const d = load(pq)
    d.round.ea_pk = load(grants).round.ea_pk
    expect(() => validatorKeys(d.round)).toThrow()
    const c = structuredClone(config)
    c.rounds[idOf(d)].ea_pk = d.round.ea_pk
    expect(signersOf(idOf(d), c)).toEqual([])
  })
  it('a signature reused for another vote', () => {
    const c = structuredClone(config)
    c.rounds['00'.repeat(32)] = c.rounds[idOf(load(pq))]
    expect(signersOf('00'.repeat(32), c)).toEqual([])
  })
})

it('points survive a round trip and junk is refused', () => {
  const b = fromB64((pq as unknown as VoteData).round.ea_pk)
  expect(encodePoint(decodePoint(b))).toEqual(b)
  expect(() => decodePoint(new Uint8Array(32).fill(255))).toThrow()
})
