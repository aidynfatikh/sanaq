// Collects every encrypted vote for one question of a finished Zcash vote into a small file the app can recount.
// The vote chain's search has no CORS and returns about 8 KB per vote, so this can't run in the browser.
//   node scripts/collect-votes.ts <vote id> <question number>
// File: 4-byte count, then per vote 1 byte option, 4 bytes block height, 32 bytes nullifier, 64 bytes ciphertext.
import { writeFileSync } from 'node:fs'
import { readVote } from '../src/chain.ts'

const RPC = 'https://prod.vote-rpc-primary.valargroup.org'
const [vote, questionText] = process.argv.slice(2), question = Number(questionText)
if (!/^[0-9a-f]{64}$/.test(vote ?? '') || !Number.isInteger(question)) throw new Error('usage: node scripts/collect-votes.ts <vote id> <question number>')

interface Page { result: { total_count: string; txs: { height: string; tx: string; tx_result: { code?: number } }[] } }
async function page(n: number): Promise<Page['result']> {
  const query = encodeURIComponent(`"reveal_share.vote_round_id='${vote}' AND reveal_share.proposal_id='${question}'"`)
  for (let attempt = 1; ; attempt++) {
    try {
      const res = await fetch(`${RPC}/tx_search?query=${query}&per_page=100&page=${n}&order_by="asc"`)
      if (!res.ok) throw new Error(String(res.status))
      return (await res.json() as Page).result
    } catch (e) {
      if (attempt === 5) throw e
      await new Promise((r) => setTimeout(r, attempt * 3000))
    }
  }
}

const records: Uint8Array[] = []
for (let n = 1, seen = 0, total = 1; seen < total; n++) {
  const { txs, total_count } = await page(n)
  if (!txs.length) throw new Error(`stopped at ${seen} of ${total_count}`)
  total = Number(total_count)
  seen += txs.length
  for (const { tx, height, tx_result } of txs) {
    if (tx_result.code) continue
    const v = readVote(Buffer.from(tx, 'base64'))
    if (!v || v.vote !== vote || v.question !== question) throw new Error('unexpected transaction')
    const r = new Uint8Array(101)
    r[0] = v.option
    new DataView(r.buffer).setUint32(1, Number(height))
    r.set(v.nullifier, 5)
    r.set(v.box, 37)
    records.push(r)
  }
  console.log(`${seen} of ${total}`)
}
const out = new Uint8Array(4 + records.length * 101)
new DataView(out.buffer).setUint32(0, records.length)
records.forEach((r, i) => out.set(r, 4 + i * 101))
const file = `public/votes/${vote}-${question}.bin`
writeFileSync(file, out)
console.log(file, records.length, 'votes', out.length, 'bytes')
