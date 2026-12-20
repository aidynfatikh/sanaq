import type { Summary } from './verify'

export const UNITS_PER_ZEC = 8 // the vote chain counts in steps of 0.125 ZEC
export type Proposal = Summary['proposals'][number]

/** Grant titles look like "CipherScan — $375,000 USD (Kenbak)" or "Vizor — chainapsis — $520,000 USD". Other titles have no amount. */
export function parseGrant(title: string): { name: string; usd: number } {
  const m = /^(.+?) — (?:.* — )?\$([\d,.]+) USD(?: \(.+\))?$/.exec(title)
  return m ? { name: m[1], usd: Number(m[2].replace(/,/g, '')) } : { name: title, usd: 0 }
}

/** A question's answers. Abstentions don't count towards the shares; both kinds of "Reject" are one side. */
export function sides(p: Proposal) {
  const all = new Map<string, number>()
  for (const o of p.options) if (!/^abstain/i.test(o.label)) {
    const key = /^reject\b/i.test(o.label) ? 'Reject' : o.label
    all.set(key, (all.get(key) ?? 0) + (o.total_value ?? 0))
  }
  const sum = [...all.values()].reduce((a, b) => a + b, 0)
  const [label, total] = [...all].sort((a, b) => b[1] - a[1])[0]
  return { label, total, sum, share: sum ? total / sum : 0, accept: all.get('Accept') }
}

export const QUORUM_ZEC = 420_000
/**
 * The organisers' rule for coinholder grants (ZIP 1016): enough ZEC voted, and more than half of it in favour.
 * Abstentions are left out of both, which is the stricter reading of "voted". Undefined for other questions.
 */
export function funded(p: Proposal): boolean | undefined {
  const { accept, sum } = sides(p)
  return parseGrant(p.title).usd && accept !== undefined ? sum >= QUORUM_ZEC * UNITS_PER_ZEC && accept * 2 > sum : undefined
}

/** What a grant is for, and where to read more. Only links to the two sites the organisers use are kept. */
export function about(p: { description?: string; forum_url?: string }) {
  const text = p.description ?? '', github = /https:\/\/github\.com\/[\w./#-]+/.exec(text)?.[0]
  const forum = p.forum_url?.startsWith('https://forum.zcashcommunity.com/') ? p.forum_url : undefined
  return { text: text.split(/\n+- /)[0].trim(), github, forum }
}
