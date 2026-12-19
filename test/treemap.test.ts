import { expect, it } from 'vitest'
import { GRANTS } from '../src/known'
import { parseGrant } from '../src/grant'
import { treemap } from '../src/treemap'

it('reads every grant’s name and amount', () => {
  const all = GRANTS.map((g) => parseGrant(g.title))
  expect(all.every((g) => g.name && g.usd > 0 && g.who)).toBe(true)
  expect(Math.round(all.reduce((n, g) => n + g.usd, 0))).toBe(9014383)
})
it('fills the box exactly, in proportion', () => {
  const rects = treemap([6, 6, 4, 3, 2, 2, 1], 600, 400)
  expect(rects.reduce((n, r) => n + r.w * r.h, 0)).toBeCloseTo(240000)
  expect(rects[0].w * rects[0].h).toBeCloseTo(60000)
  expect(rects.every((r) => r.x >= -1e-6 && r.y >= -1e-6 && r.x + r.w <= 600.001 && r.y + r.h <= 400.001)).toBe(true)
})
