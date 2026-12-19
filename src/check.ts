// Runs the check of one real Zcash vote and remembers it, so every screen shows the same result.
import { compareServers, getConfig, loadVote } from './api'
import { signersOf, type ProposalResult, type Summary, type VoteData } from './verify'

export const UNITS_PER_ZEC = 8 // the vote chain counts in steps of 0.125 ZEC
export type Proposal = Summary['proposals'][number]
export interface Check {
  state: 'checking' | 'done' | 'error'
  data?: VoteData
  signers: string[]
  results: Map<number, ProposalResult>
  servers?: { same: number; answered: number }
}

const checks = new Map<string, Check>()
let listener: { id: string; changed: () => void } | undefined

/** The check of a vote, started on first use. `changed` is called on every step while this screen is open. */
export function watch(id: string, changed: () => void): Check {
  listener = { id, changed }
  if (!checks.has(id)) start(id)
  return checks.get(id)!
}

function runWorkers(vote: VoteData, ids: number[], onResult: (r: ProposalResult) => void): Promise<void> {
  const count = Math.min(ids.length, Math.max(1, Math.min(6, (navigator.hardwareConcurrency || 4) - 1)))
  const jobs = Array.from({ length: count }, (_, w) => ids.filter((_, i) => i % count === w))
  return Promise.all(jobs.map((job) => new Promise<void>((resolve, reject) => {
    const worker = new Worker(new URL('./worker.ts', import.meta.url), { type: 'module' })
    let left = job.length
    worker.onmessage = (e: MessageEvent<ProposalResult>) => {
      onResult(e.data)
      if (--left === 0) { worker.terminate(); resolve() }
    }
    worker.onerror = (e) => { worker.terminate(); reject(e) }
    worker.postMessage({ vote, ids: job })
  }))).then(() => undefined)
}

/** Forgets a failed check, so the next `watch` starts a new one. */
export const forget = (id: string) => checks.delete(id)

async function start(id: string) {
  const check: Check = { state: 'checking', signers: [], results: new Map() }
  checks.set(id, check)
  const changed = () => { if (listener?.id === id) listener.changed() }
  try {
    const [config, data] = await Promise.all([getConfig(), loadVote(id)])
    check.data = data
    // The signed key must be the one this vote's data actually uses.
    check.signers = config.rounds[id]?.ea_pk === data.round.ea_pk ? signersOf(id, config) : []
    changed()
    const comparing = compareServers(id, data.summary)
    await runWorkers(data, data.summary.proposals.map((p) => p.id), (r) => { check.results.set(r.id, r); changed() })
    check.servers = await comparing
    check.state = 'done'
  } catch (e) {
    console.error(e)
    check.state = 'error'
  }
  changed()
}

/** Puts changed numbers for one question through the same check as the real ones. */
export async function checkForged(check: Check, question: number, change: (p: Proposal) => void): Promise<{ forged: Proposal; result: ProposalResult }> {
  const data = structuredClone(check.data!)
  const forged = data.summary.proposals.find((p) => p.id === question)!
  change(forged)
  let result!: ProposalResult
  await runWorkers(data, [question], (r) => { result = r })
  return { forged, result }
}

export function verdict(check: Check) {
  const { round, summary, shares } = check.data!
  const options = [...check.results.values()].flatMap((r) => r.options)
  const proofs = options.reduce((n, o) => n + o.proofs, 0)
  const totals = options.filter((o) => o.encrypted).length
  const proofsOk = totals > 0 && proofs >= totals * round.threshold
  const signed = check.signers.length > 0
  return {
    // One faulty server can't undo a proof, so a mismatch is flagged without changing the verdict.
    ok: check.results.size === summary.proposals.length && [...check.results.values()].every((r) => r.ok) && proofsOk && signed,
    proofsOk, signed,
    operators: round.ceremony_validators.length,
    turned: proofsOk ? new Set(shares.map((s) => s.validator_index)).size : 0,
  }
}
