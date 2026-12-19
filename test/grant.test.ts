import { expect, it } from 'vitest'
import { parseGrant } from '../src/grant'
import grants from './fixtures/grants-q3.json'

it('reads every grant’s name and amount', () => {
  const all = grants.summary.proposals.map((p) => parseGrant(p.title))
  expect(all.every((g) => g.name && g.usd > 0)).toBe(true)
  expect(Math.floor(all.reduce((n, g) => n + g.usd, 0))).toBe(9014383)
})
