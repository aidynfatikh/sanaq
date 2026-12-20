import { readVote, type Sealed } from './chain'
import { fromB64, signersOf, toHex, type Config, type Round, type Share, type Summary, type VoteData } from './verify'
import { FINISHED, REHEARSALS, type OpenVote, type Vote } from './known'

const CONFIG_URLS = [
  'https://voting.valargroup.org/prod/dynamic-voting-config.json',
  'https://raw.githubusercontent.com/valargroup/token-holder-voting-config/main/prod/dynamic-voting-config.json',
]

async function getJson<T>(url: string, timeout = 10_000): Promise<T> {
  const res = await fetch(url, { signal: AbortSignal.timeout(timeout), credentials: 'omit' })
  if (!res.ok) throw new Error(`${res.status} from ${url}`)
  return res.json()
}

async function firstOf<T>(attempts: (() => Promise<T>)[]): Promise<T> {
  let last: unknown
  for (const attempt of attempts) {
    try { return await attempt() } catch (e) { last = e }
  }
  throw last
}

let config: Promise<Config> | undefined
export function getConfig(): Promise<Config> {
  config ??= firstOf(CONFIG_URLS.map((u) => () => getJson<Config>(u)))
  config.catch(() => { config = undefined })
  return config
}

async function servers(): Promise<string[]> {
  const urls = (await getConfig()).vote_servers.map((s) => s.url.replace(/\/+$/, ''))
  // Start with the Zcash Foundation's server, then fall back to the others.
  return urls.sort((a, b) => Number(b.includes('zfnd.org')) - Number(a.includes('zfnd.org')))
}

const path = (server: string, name: string, id: string) => `${server}/shielded-vote/v1/${name}/${id}`

/** Finished and open votes whose key is signed by a pinned organisation. */
export async function listNewVotes(): Promise<{ finished: Vote[]; open: OpenVote[] }> {
  const cfg = await getConfig()
  const seen = new Set(FINISHED.map((v) => v.id))
  const ids = Object.keys(cfg.rounds).filter((id) => !seen.has(id) && !REHEARSALS.has(id) && signersOf(id, cfg).length)
  const urls = await servers()
  const rounds = await Promise.all(ids.map((id) =>
    firstOf(urls.slice(0, 3).map((s) => () => getJson<{ round: Round & { status: number; vote_end_time: number; proposals: OpenVote['questions'] } }>(path(s, 'round', id))))
      .then(({ round }) => ({ id, round })).catch(() => undefined)))
  const finished: Vote[] = [], open: OpenVote[] = []
  for (const r of rounds) {
    if (!r || r.round.title.startsWith('[TEST]')) continue
    const vote = { id: r.id, title: r.round.title, end: r.round.vote_end_time, count: r.round.proposals.length }
    if (r.round.status === 3) finished.push(vote)
    else if (r.round.status === 1) open.push({ ...vote, questions: r.round.proposals, signers: cfg.rounds[r.id].ea_pk === r.round.ea_pk ? signersOf(r.id, cfg) : [] })
  }
  return { finished, open }
}

/** The parts of a result every server must agree on. */
const fingerprint = (s: Summary) =>
  JSON.stringify(s.proposals.map((p) => [p.id, p.title, p.options.map((o) => [o.index ?? 0, o.label, o.total_value ?? 0])]))

export async function loadVote(id: string): Promise<VoteData> {
  return firstOf((await servers()).slice(0, 4).map((server) => async () => {
    const [{ round }, summary, { entries }] = await Promise.all([
      getJson<{ round: Round }>(path(server, 'round', id)),
      getJson<Summary>(path(server, 'vote-summary', id)),
      getJson<{ entries: Share[] }>(path(server, 'partial-decryptions', id)),
    ])
    if (toHex(fromB64(round.vote_round_id)) !== id) throw new Error('server returned a different vote')
    const tallies = Object.fromEntries(await Promise.all(summary.proposals.map(async (p) =>
      [p.id, (await getJson<{ tally?: Record<string, string> }>(`${path(server, 'tally', id)}/${p.id}`)).tally ?? {}] as const)))
    return { round, summary, shares: entries, tallies }
  }))
}

export async function compareServers(id: string, summary: Summary): Promise<{ same: number; answered: number }> {
  const mine = fingerprint(summary)
  const answers = await Promise.allSettled((await servers()).map((s) => getJson<Summary>(path(s, 'vote-summary', id), 8_000)))
  const got = answers.flatMap((a) => (a.status === 'fulfilled' ? [a.value] : []))
  const agrees = (s: Summary) => { try { return fingerprint(s) === mine } catch { return false } }
  return { same: got.filter(agrees).length, answered: got.length }
}

/** Looks for one encrypted vote in the block it should be in, asking servers in random order until one has that block. */
export async function findOnChain(vote: string, question: number, v: Sealed): Promise<boolean> {
  const start = crypto.getRandomValues(new Uint32Array(1))[0], all = await servers()
  for (let i = 0; i < all.length; i++) {
    let txs: string[]
    try {
      const { block } = await getJson<{ block: { data: { txs: string[] } } }>(`${all[(start + i) % all.length]}/cosmos/base/tendermint/v1beta1/blocks/${v.height}`, 6_000)
      txs = block.data.txs
    } catch { continue } // many servers only keep recent blocks
    return txs.some((tx) => {
      const t = readVote(fromB64(tx))
      return t?.vote === vote && t.question === question && t.option === v.option && toHex(t.box) === toHex(v.box) && toHex(t.nullifier) === toHex(v.nullifier)
    })
  }
  return false
}
