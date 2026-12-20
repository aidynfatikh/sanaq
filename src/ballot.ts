// The cryptography of group votes. Votes are locked to three members' keys together, added while
// locked, and only the totals are opened, once all three have helped. Anyone can recheck every step.
import { ed25519 } from '@noble/curves/ed25519.js'
import { blake2b } from '@noble/hashes/blake2.js'
import { HOLDERS, MIN_VOTES, pollId, toSign, type Ballot, type Member, type Part, type PollData, type PollDef } from './records'
import { challenge, decodePoint, encodePoint, fromB64, G, hashToScalar, N, Pallas, proofIsValid, readLE, scalarBytes, toB64, toHex, type Point } from './verify'

const mod = (a: bigint) => ((a % N) + N) % N
const mul = (p: Point, k: bigint) => p.multiplyUnsafe(mod(k))
const utf8 = (s: string) => new TextEncoder().encode(s)
const randomBytes = (n: number) => crypto.getRandomValues(new Uint8Array(n))
const random = () => readLE(randomBytes(64)) % (N - 1n) + 1n
const pack = (...parts: Uint8Array[]) => {
  const out = new Uint8Array(parts.length * 32)
  parts.forEach((p, i) => out.set(p, i * 32))
  return toB64(out)
}
const scalars = (b64: string, count: number) => {
  const raw = fromB64(b64)
  if (raw.length !== count * 32) throw new Error('bad length')
  return Array.from({ length: count }, (_, i) => {
    const n = readLE(raw.subarray(i * 32, i * 32 + 32))
    if (n >= N) throw new Error('bad number')
    return n
  })
}
const points = (box: string): [Point, Point] => {
  const raw = fromB64(box)
  if (raw.length !== 64) throw new Error('bad length')
  return [decodePoint(raw.subarray(0, 32)), decodePoint(raw.subarray(32))]
}
/** A proof's challenge, tied to what it is for so it can't be reused elsewhere. */
function boundChallenge(context: string, all: Point[]): bigint {
  const tag = utf8(`sanaq-v3:${context}:`), bytes = new Uint8Array(tag.length + all.length * 32)
  bytes.set(tag)
  all.forEach((p, i) => bytes.set(encodePoint(p), tag.length + i * 32))
  return hashToScalar(bytes)
}

// ---- who you are ----

/** One secret makes a person. Each group sees different keys, so groups can't be matched up. */
export const newSeed = () => toHex(randomBytes(32))
export const newId = () => toHex(randomBytes(16))
export interface Identity { id: string; sign: (message: string) => string; key: bigint }

export function identity(seed: string, group: string): Identity {
  const derive = (label: string, size: number) => blake2b(utf8(`sanaq:${label}:${group}:${seed}`), { dkLen: size })
  const secret = derive('sign', 32)
  return { id: toHex(ed25519.getPublicKey(secret)), sign: (m) => toB64(ed25519.sign(utf8(m), secret)), key: readLE(derive('key', 64)) % (N - 1n) + 1n }
}

const signatureOk = (id: string, message: string, sig: string) => {
  try { return ed25519.verify(fromB64(sig), utf8(message), Uint8Array.from(id.match(/../g)!, (x) => parseInt(x, 16)), { zip215: false }) } catch { return false }
}

export function makeMember(me: Identity, group: string, name: string, demo: boolean): Member {
  const K = mul(G, me.key), k = random()
  const e = boundChallenge(`key:${group}:${me.id}`, [K, mul(G, k)])
  const m = { id: me.id, name, key: toB64(encodePoint(K)), proof: pack(scalarBytes(e), scalarBytes(mod(k + e * me.key))), demo }
  return { ...m, sig: me.sign(toSign.member(group, m)) }
}

/** Checks the signature, and that the member really has their voting key. Otherwise one key holder could cancel out the others. */
export function memberOk(group: string, m: Member): boolean {
  try {
    const K = decodePoint(fromB64(m.key)), [e, z] = scalars(m.proof, 2)
    return !K.is0() && signatureOk(m.id, toSign.member(group, m), m.sig) && boundChallenge(`key:${group}:${m.id}`, [K, mul(G, z).subtract(mul(K, e))]) === e
  } catch { return false }
}

// ---- starting a vote ----

export interface NewPoll { question: string; options: string[]; holders: Member[]; voters: string[]; ends: number; about?: PollDef['about'] }
export function makePoll(me: Identity, group: string, p: NewPoll): PollDef {
  const def = { group, question: p.question, options: p.options, holders: p.holders.map((h) => h.id), keys: p.holders.map((h) => h.key), ends: p.ends, creator: me.id, nonce: newId(), voters: p.voters, ...(p.about && { about: p.about }) }
  const id = pollId(def)
  return { ...def, id, sig: me.sign(toSign.poll(id)) }
}

/** `members` must already have passed `memberOk`. `once` may remember the signature check; everything else depends on what the server says now, so it is checked every time. */
export function pollOk(p: PollDef, members: Map<string, Member>, once = (_key: string, check: () => boolean) => check()): boolean {
  return pollId(p) === p.id && members.has(p.creator) && once(p.creator + p.id + p.sig, () => signatureOk(p.creator, toSign.poll(p.id), p.sig))
    && p.holders.length === HOLDERS && new Set(p.keys).size === HOLDERS && p.holders.every((h, i) => members.get(h)?.key === p.keys[i])
    && new Set(p.voters).size === p.voters.length && p.voters.every((v) => members.has(v))
}

/** Whether a vote is really over: its time is up, or every voter has voted. Nobody can end it sooner, not even whoever started it. */
export const isOver = (p: PollDef, voted: Iterable<string>, now = Date.now() / 1000) => {
  const here = new Set(voted)
  return p.ends <= now || p.voters.every((v) => here.has(v))
}

/** Votes are locked to the three holders' keys added together, which no one holds alone. */
const jointKey = (p: PollDef) => p.keys.reduce<Point>((sum, k) => sum.add(decodePoint(fromB64(k))), Pallas.ZERO)

// ---- voting ----

/** Locks 1 or 0, with a proof that it is one of the two without saying which. */
function lockBit(context: string, H: Point, one: boolean) {
  const r = random(), A = mul(G, r), B = one ? G.add(mul(H, r)) : mul(H, r)
  const real = one ? 1 : 0, k = random(), fakeE = random(), fakeZ = random()
  const a: Point[] = [], b: Point[] = [], e = [0n, 0n], z = [0n, 0n]
  for (const i of [0, 1]) {
    if (i === real) { a[i] = mul(G, k); b[i] = mul(H, k); continue }
    a[i] = mul(G, fakeZ).subtract(mul(A, fakeE))
    b[i] = mul(H, fakeZ).subtract(mul(i ? B.subtract(G) : B, fakeE))
    e[i] = fakeE; z[i] = fakeZ
  }
  e[real] = mod(boundChallenge(context, [H, A, B, a[0], b[0], a[1], b[1]]) - fakeE)
  z[real] = mod(k + e[real] * r)
  return { r, A, B, box: pack(encodePoint(A), encodePoint(B)), proof: pack(...[e[0], z[0], e[1], z[1]].map(scalarBytes)) }
}
function bitOk(context: string, H: Point, A: Point, B: Point, proof: string): boolean {
  const [e0, z0, e1, z1] = scalars(proof, 4)
  const a0 = mul(G, z0).subtract(mul(A, e0)), b0 = mul(H, z0).subtract(mul(B, e0))
  const a1 = mul(G, z1).subtract(mul(A, e1)), b1 = mul(H, z1).subtract(mul(B.subtract(G), e1))
  return !A.is0() && mod(e0 + e1) === boundChallenge(context, [H, A, B, a0, b0, a1, b1])
}
const context = (poll: string, member: string, option: number | 'sum') => `vote:${poll}:${member}:${option}`
const sumOf = (list: Point[]) => list.reduce((a, b) => a.add(b), Pallas.ZERO)

/** Locks a choice: one box per option, plus a proof that exactly one of them holds a 1. */
export function makeBallot(me: Identity, p: PollDef, choice: number): Ballot {
  if (!(choice in p.options)) throw new Error('no such option')
  const H = jointKey(p)
  const bits = p.options.map((_, i) => lockBit(context(p.id, me.id, i), H, i === choice))
  const r = mod(bits.reduce((n, b) => n + b.r, 0n)), A = sumOf(bits.map((b) => b.A)), B = sumOf(bits.map((b) => b.B)).subtract(G)
  const k = random(), e = boundChallenge(context(p.id, me.id, 'sum'), [H, A, B, mul(G, k), mul(H, k)])
  const ballot = { member: me.id, boxes: bits.map(({ box, proof }) => ({ box, proof })), sum: pack(scalarBytes(e), scalarBytes(mod(k + e * r))) }
  return { ...ballot, sig: me.sign(toSign.ballot(p.id, ballot)) }
}

export function ballotOk(p: PollDef, b: Ballot): boolean {
  try {
    if (b.boxes.length !== p.options.length || !signatureOk(b.member, toSign.ballot(p.id, b), b.sig)) return false
    const H = jointKey(p), open = b.boxes.map((x) => points(x.box))
    if (!open.every(([A, B], i) => bitOk(context(p.id, b.member, i), H, A, B, b.boxes[i].proof))) return false
    const A = sumOf(open.map((x) => x[0])), B = sumOf(open.map((x) => x[1])).subtract(G), [e, z] = scalars(b.sum, 2)
    return boundChallenge(context(p.id, b.member, 'sum'), [H, A, B, mul(G, z).subtract(mul(A, e)), mul(H, z).subtract(mul(B, e))]) === e
  } catch { return false }
}

// ---- counting ----

/** Adds up the valid votes of real members, one each, without opening any. */
export function addUp(p: PollDef, ballots: Ballot[], members: Map<string, Member>) {
  const seen = new Set<string>(), may = new Set(p.voters)
  const valid = ballots.filter((b) => may.has(b.member) && members.has(b.member) && !seen.has(b.member) && ballotOk(p, b) && !!seen.add(b.member))
  const totals = p.options.map((_, i) => ({ c1: sumOf(valid.map((b) => points(b.boxes[i].box)[0])), c2: sumOf(valid.map((b) => points(b.boxes[i].box)[1])) }))
  return { valid, totals }
}

/** Why a key holder's device won't open a result. */
export class Refused extends Error { constructor(public reason: 'few' | 'missing' | 'early' | 'changed') { super(`refused: ${reason}`) } }

/** A fingerprint of a set of votes, whatever order they come in. It covers every byte: a ballot damaged on the way drops out of the sum, so it must count as a change. */
export const ballotSet = (ballots: Ballot[]) => toHex(blake2b(utf8(JSON.stringify(ballots.map((b) => JSON.stringify([b.member, b.sig, b.sum, b.boxes.map((x) => [x.box, x.proof])])).sort())), { dkLen: 16 }))

/**
 * One holder's turn of the key: their part of opening each total, with a proof that it is honest.
 * Opening a few hand-picked votes would reveal them, so every member in `expected` must have a signed vote here,
 * and before the deadline so must every voter.
 */
export function turnKey(me: Identity, p: PollDef, ballots: Ballot[], members: Map<string, Member>, expected: Iterable<string> = []): Part {
  const here = new Set(ballots.filter((b) => signatureOk(b.member, toSign.ballot(p.id, b), b.sig)).map((b) => b.member))
  // A voter hidden from the member list would silently fall out of the sum, and opening both sums would reveal their vote.
  if ([...expected].some((m) => !here.has(m)) || [...p.voters, ...here].some((m) => !members.has(m))) throw new Refused('missing')
  if (!isOver(p, here)) throw new Refused('early')
  const { valid, totals } = addUp(p, ballots, members)
  if (valid.length < MIN_VOTES) throw new Refused('few')
  const K = mul(G, me.key)
  const parts = totals.map(({ c1 }) => {
    const part = mul(c1, me.key), k = random(), e = challenge(G, K, c1, part, mul(G, k), mul(c1, k))
    return { part: toB64(encodePoint(part)), proof: pack(scalarBytes(e), scalarBytes(mod(k + e * me.key))) }
  })
  return { member: me.id, parts, sig: me.sign(toSign.part(p.id, { member: me.id, parts })) }
}

/** Really tries to open one box with the given keys. Undefined: it stays locked. */
export function tryToOpen(box: string, keys: bigint[]): number | undefined {
  const [A, B] = points(box)
  const rest = keys.reduce<Point>((p, k) => p.subtract(mul(A, k)), B)
  return rest.is0() ? 0 : rest.equals(G) ? 1 : undefined
}

/** `counted` maps each counted member to their ballot's signature, so a voter can find their exact ballot. */
export interface Count { ok: boolean; totals: number[]; counted: Map<string, string>; skipped: number }

/** Once every holder has turned their key, anyone can run this: recheck each vote, add them up, open the totals. */
export function count(p: PollDef, { ballots, parts }: PollData, members: Map<string, Member>): Count {
  const bad: Count = { ok: false, totals: p.options.map(() => 0), counted: new Map(), skipped: 0 }
  try {
    const { valid, totals } = addUp(p, ballots, members)
    const base = { ...bad, counted: new Map(valid.map((b) => [b.member, b.sig])), skipped: ballots.length - valid.length }
    const found = totals.map(({ c1, c2 }, i) => {
      let rest = c2
      p.holders.forEach((holder, h) => {
        const mine = parts.find((x) => x.member === holder)
        if (!mine || !signatureOk(holder, toSign.part(p.id, mine), mine.sig)) throw new Error('a key is missing')
        const part = decodePoint(fromB64(mine.parts[i].part))
        if (!proofIsValid(fromB64(mine.parts[i].proof), decodePoint(fromB64(p.keys[h])), c1, part)) throw new Error('a key was turned dishonestly')
        rest = rest.subtract(part)
      })
      for (let n = 0, at: Point = Pallas.ZERO; n <= valid.length; n++, at = at.add(G)) if (at.equals(rest)) return n
      throw new Error('the total does not open')
    })
    return found.reduce((a, b) => a + b, 0) === valid.length ? { ...base, ok: true, totals: found } : base
  } catch (e) {
    console.warn(e)
    return bad
  }
}
