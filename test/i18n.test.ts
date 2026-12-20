import { expect, test } from 'vitest'
import { TEXT, tone, translated, type Lang } from '../src/i18n'

test("a Zcash question reads in each member's own language, whoever started the poll", () => {
  const name = 'Wallet with tests on Android', sum = { en: '$950,000', ru: '$950\u00a0000', kk: '$950\u00a0000' }, langs = Object.keys(TEXT) as Lang[]
  for (const from of langs) for (const to of langs) expect(translated(TEXT[from].fund(name, sum[from]), to)).toBe(TEXT[to].fund(name, sum[to]))
  expect(translated('Қалыс қалу', 'en')).toBe('Abstain')
  expect(tone('Воздержаться', 0)).toBe('none')
  expect(translated('Tea or coffee?', 'ru')).toBe('Tea or coffee?') // anything we didn't write stays as it is
})
