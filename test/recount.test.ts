import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { readFile, readVote, type Sealed } from '../src/chain'
import { GRANTS_Q3, RECOUNTS } from '../src/known'
import { allDifferent, sumsMatch } from '../src/recount'
import { decodePoint, Pallas } from '../src/verify'
import grants from './fixtures/grants-q3.json'

const { questions, fixed } = RECOUNTS[GRANTS_Q3], tallies = grants.tallies as Record<string, Record<string, string>>
const load = (question: number) => new Uint8Array(readFileSync(`public/votes/${GRANTS_Q3}-${question}.bin`))
const file = load(fixed), votes = readFile(file), tally = tallies[fixed]
function add(list: Sealed[]) {
  const sums = new Map<number, { a: InstanceType<typeof Pallas>; b: InstanceType<typeof Pallas> }>()
  for (const v of list) {
    const s = sums.get(v.option) ?? { a: Pallas.ZERO, b: Pallas.ZERO }
    sums.set(v.option, { a: s.a.add(decodePoint(v.box.subarray(0, 32))), b: s.b.add(decodePoint(v.box.subarray(32))) })
  }
  return sums
}

describe('recounting real encrypted votes', () => {
  it.each(questions.filter((q) => q !== fixed))('reaches the chain’s encrypted totals for grant %i', (q) => {
    const some = readFile(load(q))
    expect(some.length).toBeGreaterThan(3500)
    expect(allDifferent(some)).toBe(true)
    expect(sumsMatch(add(some), tallies[q])).toBe(true)
  }, 60_000)
  it('adds up the 3,952 votes of the corrected grant exactly', () => {
    expect(votes).toHaveLength(3952)
    expect(allDifferent(votes)).toBe(true)
    expect(sumsMatch(add(votes), tally)).toBe(true)
  }, 60_000)
  it('catches one vote removed, moved to another option or counted twice', () => {
    // Only one option's votes are needed to see each change.
    const [option] = [...new Set(votes.map((v) => v.option))].sort((a, b) => votes.filter((v) => v.option === a).length - votes.filter((v) => v.option === b).length)
    const some = votes.filter((v) => v.option === option), one = { [option]: tally[option] }
    expect(sumsMatch(add(some), one)).toBe(true)
    expect(sumsMatch(add(some.slice(1)), one)).toBe(false)
    expect(sumsMatch(add([...some, { ...votes.find((v) => v.option !== option)!, option }]), one)).toBe(false)
    expect(allDifferent([...some, some[0]])).toBe(false)
  }, 60_000)
  it('refuses a damaged file and other transactions', () => {
    expect(() => readFile(file.subarray(0, -1))).toThrow()
    expect(readVote(Uint8Array.of(4, 10, 200))).toBeUndefined()
    expect(readVote(Uint8Array.of(1, 2, 3))).toBeUndefined()
  })
})
