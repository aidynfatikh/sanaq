import type { Proposal } from './check'

/** Titles look like "CipherScan — $375,000 USD (Kenbak)". */
export function parseGrant(title: string): { name: string; usd: number; who: string } {
  const m = /^(.+?) — \$([\d,.]+) USD(?: \((.+)\))?$/.exec(title)
  return m ? { name: m[1], usd: Number(m[2].replace(/,/g, '')), who: m[3] ?? '' } : { name: title, usd: 0, who: '' }
}

/** Both kinds of "Reject" count as no. Abstentions count for neither. */
export function yesNo(p: Proposal) {
  const sum = (pattern: RegExp) => p.options.filter((o) => pattern.test(o.label)).reduce((n, o) => n + (o.total_value ?? 0), 0)
  return { yes: sum(/^accept/i), no: sum(/^reject/i) }
}

/** The fake result: "Accept" and the main "Reject" trade places. */
export function flip(p: Proposal) {
  const accept = p.options.find((o) => /^accept/i.test(o.label))!
  const reject = p.options.filter((o) => /^reject/i.test(o.label)).sort((a, b) => (b.total_value ?? 0) - (a.total_value ?? 0))[0]
  ;[accept.total_value, reject.total_value] = [reject.total_value ?? 0, accept.total_value ?? 0]
}
