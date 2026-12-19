/** Grant titles look like "CipherScan — $375,000 USD (Kenbak)". Other titles have no amount. */
export function parseGrant(title: string): { name: string; usd: number } {
  const m = /^(.+?) — \$([\d,.]+) USD(?: \(.+\))?$/.exec(title)
  return m ? { name: m[1], usd: Number(m[2].replace(/,/g, '')) } : { name: title, usd: 0 }
}
