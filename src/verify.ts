// Independent check of a Zcash coinholder vote.
//
// Trust chain, starting from public keys pinned in this file:
//   organisation signature -> vote key -> validator keys -> decryption proofs -> totals
import { weierstrass } from '@noble/curves/abstract/weierstrass.js'
import { ed25519 } from '@noble/curves/ed25519.js'
import { blake2b } from '@noble/hashes/blake2.js'

// Keys of the organisations that sign each vote, from
// https://voting.valargroup.org/prod/static-voting-config.json (read 19 Dec 2026).
export const SIGNERS: Record<string, { name: string; key: string }> = {
  valargroup: { name: 'Valar Group', key: '8oQiUWq6QDGnAgRw6U3YhnXb6JLFSXauYnWHIFmJRcw=' },
  tachyon: { name: 'Project Tachyon', key: 'F8L2S+sjsQMwsZr03ebovvbVRd2B8BXx5e8KpTBmxHs=' },
  zodl: { name: 'ZODL', key: 'b7aj3HFKqKAF/gwIcf01KXqvDN91ww759pjAxN8whBk=' },
  'shielded-labs': { name: 'Shielded Labs', key: 'Lsn7flRsI5udUOwqK8ShWu1+jU08AkP0/ed8ihj46kE=' },
}

const P = 0x40000000000000000000000000000000224698fc094cf91b992d30ed00000001n
export const N = 0x40000000000000000000000000000000224698fc0994a8dd8c46eb2100000001n
export const Pallas = weierstrass({
  p: P, n: N, h: 1n, a: 0n, b: 5n,
  Gx: P - 1n, Gy: 2n,
})
export type Point = InstanceType<typeof Pallas>
const Fp = Pallas.Fp
const mod = (a: bigint) => ((a % N) + N) % N

// ---- encoding ----

export const fromB64 = (s: string) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0))
export const toB64 = (b: Uint8Array) => btoa(String.fromCharCode(...b))
export const toHex = (b: Uint8Array) => Array.from(b, (x) => x.toString(16).padStart(2, '0')).join('')
const fromHex = (s: string) => Uint8Array.from(s.match(/../g) ?? [], (x) => parseInt(x, 16))
export const readLE = (b: Uint8Array) => BigInt('0x' + toHex(Uint8Array.from(b).reverse()))

function concat(...parts: Uint8Array[]) {
  const out = new Uint8Array(parts.reduce((n, p) => n + p.length, 0))
  let at = 0
  for (const p of parts) { out.set(p, at); at += p.length }
  return out
}

export function scalarBytes(n: bigint): Uint8Array {
  const out = new Uint8Array(32)
  for (let i = 0; i < 32; i++) { out[i] = Number(n & 255n); n >>= 8n }
  return out
}

const SIGN_BIT = 1n << 255n

/** Compressed Pallas point: little-endian x, with the parity of y in the top bit. */
export function decodePoint(bytes: Uint8Array): Point {
  if (bytes.length !== 32) throw new Error('point must be 32 bytes')
  const raw = readLE(bytes)
  const odd = raw >= SIGN_BIT
  const x = odd ? raw - SIGN_BIT : raw
  if (x >= P) throw new Error('point is not canonical')
  if (x === 0n) {
    if (odd) throw new Error('point is not canonical')
    return Pallas.ZERO
  }
  const y = Fp.sqrt(Fp.create(x * x * x + 5n)) // throws when x is not on the curve
  return Pallas.fromAffine({ x, y: (y & 1n) === 1n === odd ? y : P - y })
}

export function encodePoint(p: Point): Uint8Array {
  if (p.is0()) return new Uint8Array(32)
  const { x, y } = p.toAffine()
  const hex = (x | ((y & 1n) << 255n)).toString(16).padStart(64, '0')
  return fromHex(hex).reverse()
}

/** Orchard's SpendAuthG, the base point used for vote encryption. */
export const G = decodePoint(fromHex('63c975b884721a8d0ca1707be30c7f0c5f445f3e7c188d3b06d6f128b32355b7'))
G.precompute(8)

const mul = (p: Point, k: bigint) => p.multiplyUnsafe(mod(k))

// ---- data from the vote chain ----

export interface Summary {
  proposals: { id: number; title: string; description?: string; forum_url?: string; options: { index?: number; label: string; total_value?: number }[] }[]
}
export interface Round {
  vote_round_id: string
  title: string
  ea_pk: string
  threshold: number
  feldman_commitments: string[]
  ceremony_validators: { shamir_index: number }[]
}
export interface Share {
  validator_index: number
  proposal_id: number
  vote_decision?: number
  partial_decrypt: string
  dleq_proof: string
}
export interface VoteData {
  round: Round
  summary: Summary
  shares: Share[]
  /** proposal id -> option index -> encrypted total */
  tallies: Record<string, Record<string, string>>
}
export interface SignedRound {
  auth_version: number
  ea_pk: string
  signatures: { key_id: string; alg: string; sig: string }[]
}
interface Layout { pir_depth: number; tier0_layers: number; tier1_layers: number; poly_len: number }
export interface Config {
  vote_servers: { url: string; label: string }[]
  pir_layout: Layout
  rounds: Record<string, SignedRound>
}

// ---- step 1: is this the real vote key? ----

// Signatures also cover a server setting that has nothing to do with counting. It changed on
// 16 Nov 2026, so votes signed before that need the old value. The vote id and key are always covered.
const PAST_LAYOUTS: Layout[] = [{ pir_depth: 19, tier0_layers: 12, tier1_layers: 7, poly_len: 4096 }]

function signedMessage(roundId: string, voteKey: string, l: Layout): Uint8Array {
  const layout = new Uint8Array(16)
  const view = new DataView(layout.buffer)
  ;[l.pir_depth, l.tier0_layers, l.tier1_layers, l.poly_len].forEach((v, i) => view.setUint32(i * 4, v, true))
  return concat(new TextEncoder().encode('zcash-shielded-vote:round-auth:v2'), fromHex(roundId), fromB64(voteKey), layout)
}

/** Names of the pinned organisations with a valid signature over this vote's key. */
export function signersOf(roundId: string, config: Config): string[] {
  const entry = config.rounds[roundId]
  if (!entry || entry.auth_version !== 2) return []
  const names = new Set<string>()
  for (const layout of [config.pir_layout, ...PAST_LAYOUTS]) {
    const message = signedMessage(roundId, entry.ea_pk, layout)
    for (const s of entry.signatures) {
      const signer = Object.hasOwn(SIGNERS, s.key_id) ? SIGNERS[s.key_id] : undefined
      if (!signer || s.alg !== 'ed25519') continue
      try {
        if (ed25519.verify(fromB64(s.sig), message, fromB64(signer.key))) names.add(signer.name)
      } catch { /* malformed signature: not counted */ }
    }
  }
  return [...names]
}

// ---- step 2: did each validator decrypt honestly? ----

const PROOF_TAG = new TextEncoder().encode('svote-pd-dleq-v1')
const HASH_DST = new TextEncoder().encode('pallas_XMD:BLAKE2b_SSWU_RO_')

/** expand_message_xmd (RFC 9380) with BLAKE2b-512, 64 bytes, reduced to a scalar. */
export function hashToScalar(message: Uint8Array): bigint {
  const dst = concat(HASH_DST, Uint8Array.of(HASH_DST.length))
  const b0 = blake2b(concat(new Uint8Array(128), message, Uint8Array.of(0, 64, 0), dst), { dkLen: 64 })
  return readLE(blake2b(concat(b0, Uint8Array.of(1), dst), { dkLen: 64 })) % N
}

export const challenge = (...points: Point[]) =>
  hashToScalar(blake2b(concat(PROOF_TAG, ...points.map(encodePoint)), { dkLen: 32 }))

/** Chaum-Pedersen proof that log_G(validatorKey) = log_c1(share). */
export function proofIsValid(proof: Uint8Array, validatorKey: Point, c1: Point, share: Point): boolean {
  if (proof.length !== 64 || validatorKey.is0() || c1.is0()) return false
  const e = readLE(proof.subarray(0, 32))
  const z = readLE(proof.subarray(32))
  if (e >= N || z >= N) return false
  const r1 = mul(G, z).subtract(mul(validatorKey, e))
  const r2 = mul(c1, z).subtract(mul(share, e))
  return challenge(G, validatorKey, c1, share, r1, r2) === e
}

/** Each validator's public key follows from the commitments published at key setup. */
export function validatorKeys(round: Round): Map<number, Point> {
  const commitments = round.feldman_commitments.map((c) => decodePoint(fromB64(c)))
  if (!commitments.length || commitments.length !== round.threshold) throw new Error('bad key setup')
  if (!commitments[0].equals(decodePoint(fromB64(round.ea_pk)))) throw new Error('key setup does not match the vote key')
  const keys = new Map<number, Point>()
  for (const { shamir_index: i } of round.ceremony_validators) {
    if (!Number.isInteger(i) || i < 1 || keys.has(i)) throw new Error('bad validator list')
    keys.set(i, commitments.reduceRight((sum, c) => mul(sum, BigInt(i)).add(c), Pallas.ZERO))
  }
  return keys
}

// ---- step 3: does the published total match the encrypted one? ----

export interface OptionResult { index: number; ok: boolean; proofs: number; encrypted: boolean }
export interface ProposalResult { id: number; ok: boolean; options: OptionResult[] }

function combine(shares: { index: number; point: Point }[]): Point {
  return shares.reduce((sum, { index: i, point }) => {
    let num = 1n, den = 1n
    for (const { index: j } of shares) {
      if (j === i) continue
      num = mod(num * BigInt(j))
      den = mod(den * BigInt(j - i))
    }
    return sum.add(mul(point, num * Pallas.Fn.inv(den)))
  }, Pallas.ZERO)
}

/** True when `ciphertext` decrypts to exactly `total`, using only shares whose proof checks out. */
export function checkTotal(
  ciphertext: string, total: number, shares: Share[], keys: Map<number, Point>, threshold: number,
): { ok: boolean; proofs: number } {
  const raw = fromB64(ciphertext)
  if (raw.length !== 64 || !Number.isSafeInteger(total) || total < 0) return { ok: false, proofs: 0 }
  const c1 = decodePoint(raw.subarray(0, 32))
  const c2 = decodePoint(raw.subarray(32))
  const valid = new Map<number, Point>()
  for (const s of shares) {
    const key = keys.get(s.validator_index)
    if (!key || valid.has(s.validator_index)) continue
    try {
      const point = decodePoint(fromB64(s.partial_decrypt))
      if (proofIsValid(fromB64(s.dleq_proof), key, c1, point)) valid.set(s.validator_index, point)
    } catch { /* malformed share: not counted */ }
  }
  if (valid.size < threshold) return { ok: false, proofs: valid.size }
  const picked = [...valid].slice(0, threshold).map(([index, point]) => ({ index, point }))
  return { ok: c2.subtract(combine(picked)).equals(mul(G, BigInt(total))), proofs: valid.size }
}

export function checkProposal(data: VoteData, id: number, keys = validatorKeys(data.round)): ProposalResult {
  const proposal = data.summary.proposals.find((p) => p.id === id)
  if (!proposal) throw new Error('unknown question')
  const tally = data.tallies[id] ?? {}
  const published = new Map(proposal.options.map((o) => [o.index ?? 0, o.total_value ?? 0]))
  const indexes = new Set([...published.keys(), ...Object.keys(tally).map(Number)])
  const options = [...indexes].map((index): OptionResult => {
    const total = published.get(index)
    const ciphertext = tally[index]
    // No encrypted total means nobody picked this option, so only zero is acceptable.
    if (!ciphertext) return { index, ok: total === 0, proofs: 0, encrypted: false }
    if (total === undefined) return { index, ok: false, proofs: 0, encrypted: true }
    const shares = data.shares.filter((s) => s.proposal_id === id && (s.vote_decision ?? 0) === index)
    try {
      return { index, encrypted: true, ...checkTotal(ciphertext, total, shares, keys, data.round.threshold) }
    } catch {
      return { index, ok: false, proofs: 0, encrypted: true }
    }
  })
  // Two published totals for the same option would leave one unchecked.
  return { id, ok: options.length > 0 && published.size === proposal.options.length && options.every((o) => o.ok), options }
}
