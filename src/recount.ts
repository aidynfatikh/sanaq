// Recounts one question of a Zcash vote from its encrypted votes: adds them up while they are still locked,
// and compares the sums with the encrypted totals that the operators opened.
import { findOnChain } from './api'
import { readFile, type Sealed } from './chain'
import { decodePoint, encodePoint, fromB64, Pallas, toHex, type VoteData } from './verify'

export interface Recount { ok: boolean; votes: number; found: number; sampled: number }
const SAMPLE = 3

type Sums = Map<number, { a: InstanceType<typeof Pallas>; b: InstanceType<typeof Pallas> }>

/** Whether the sums are exactly the encrypted totals, for the same options. */
export function sumsMatch(sums: Sums, tally: Record<string, string>): boolean {
  return sums.size === Object.keys(tally).length && [...sums].every(([option, { a, b }]) =>
    tally[option] !== undefined && toHex(encodePoint(a)) + toHex(encodePoint(b)) === toHex(fromB64(tally[option])))
}
export const allDifferent = (votes: Sealed[]) => new Set(votes.map((v) => toHex(v.nullifier))).size === votes.length

/** Adds the votes on several cores at once. */
async function addUp(votes: Sealed[], onProgress: (added: number) => void): Promise<Sums> {
  const cores = Math.max(1, Math.min(6, (navigator.hardwareConcurrency || 4) - 1)), sums: Sums = new Map()
  let added = 0
  await Promise.all(Array.from({ length: cores }, (_, c) => new Promise<void>((resolve, reject) => {
    const mine = votes.filter((_, i) => i % cores === c), boxes = new Uint8Array(mine.length * 64)
    mine.forEach((v, i) => boxes.set(v.box, i * 64))
    const worker = new Worker(new URL('./recount.worker.ts', import.meta.url), { type: 'module' })
    worker.onerror = (e) => { worker.terminate(); reject(e) }
    worker.onmessage = ({ data }: MessageEvent<{ added: number; sums?: { option: number; a: Uint8Array; b: Uint8Array }[] }>) => {
      onProgress(added += data.added)
      if (!data.sums) return
      for (const s of data.sums) {
        const old = sums.get(s.option) ?? { a: Pallas.ZERO, b: Pallas.ZERO }
        sums.set(s.option, { a: old.a.add(decodePoint(s.a)), b: old.b.add(decodePoint(s.b)) })
      }
      worker.terminate()
      resolve()
    }
    worker.postMessage({ options: Uint8Array.from(mine, (v) => v.option), boxes })
  })))
  return sums
}

export async function recount(vote: string, question: number, data: VoteData, onProgress: (added: number, of: number) => void): Promise<Recount> {
  const res = await fetch(`/votes/${vote}-${question}.bin`)
  if (!res.ok) throw new Error('no file')
  const votes = readFile(new Uint8Array(await res.arrayBuffer()))
  onProgress(0, votes.length)
  // The file comes from our server, so a few votes picked at random are looked up in the chain's own blocks.
  const picks = new Set<Sealed>()
  while (picks.size < Math.min(SAMPLE, votes.length)) picks.add(votes[crypto.getRandomValues(new Uint32Array(1))[0] % votes.length])
  const looking = Promise.all([...picks].map((v) => findOnChain(vote, question, v)))
  const sums = await addUp(votes, (n) => onProgress(n, votes.length)), found = (await looking).filter(Boolean).length
  return { ok: allDifferent(votes) && sumsMatch(sums, data.tallies[question] ?? {}), votes: votes.length, found, sampled: picks.size }
}
