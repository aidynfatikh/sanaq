// The notice board for group votes. It checks signatures and deadlines, and only ever sees locked votes.
import { HOLDERS, MAX_EVER, MAX_MEMBERS, MAX_POLLS, MIN_TIME, MIN_VOTES, pollId, toSign, type Ballot, type Member, type Part, type PollDef } from '../src/records'

interface Env { DB: D1Database; ASSETS: Fetcher }

const MAX_BODY = 20_000
const MAX_DAYS = 31
const ID = /^[0-9a-f]{32}$/, MEMBER = /^[0-9a-f]{64}$/
const b64 = (bytes: number) => new RegExp(`^[A-Za-z0-9+/]{${Math.ceil(bytes * 4 / 3)}}={0,2}$`)
const B32 = b64(32), B64 = b64(64), B128 = b64(128)

class Problem extends Error {
  constructor(public status: number, message: string) { super(message) }
}
function need(ok: unknown, status = 400, message = 'bad request'): asserts ok { if (!ok) throw new Problem(status, message) }
function str(v: unknown, pattern: RegExp): string { need(typeof v === 'string' && pattern.test(v)); return v }
function text(v: unknown, max: number): string { need(typeof v === 'string' && v.trim() === v && v.length > 0 && v.length <= max); return v }
function list(v: unknown, min: number, max: number): unknown[] { need(Array.isArray(v) && v.length >= min && v.length <= max); return v }
type Fields = Record<string, unknown>
const obj = (v: unknown): Fields => { need(v && typeof v === 'object' && !Array.isArray(v)); return v as Fields }

async function body(req: Request): Promise<Fields> {
  need(req.headers.get('content-type')?.startsWith('application/json'))
  const raw = await req.text()
  need(raw.length <= MAX_BODY, 413, 'too large')
  let value: unknown
  try { value = JSON.parse(raw) } catch { throw new Problem(400, 'bad request') }
  return obj(value)
}

async function signed(member: string, message: string, sig: string) {
  const bytes = Uint8Array.from(member.match(/../g)!, (x) => parseInt(x, 16))
  let ok = false
  try {
    const key = await crypto.subtle.importKey('raw', bytes, 'Ed25519', false, ['verify'])
    ok = await crypto.subtle.verify('Ed25519', key, Uint8Array.from(atob(sig), (c) => c.charCodeAt(0)), new TextEncoder().encode(message))
  } catch { /* not a key */ }
  need(ok, 403, 'bad signature')
}

async function member(v: unknown, group: string): Promise<Member> {
  const f = obj(v)
  const m = { id: str(f.id, MEMBER), name: text(f.name, 40), key: str(f.key, B32), proof: str(f.proof, B64), demo: f.demo === true, sig: str(f.sig, B64) }
  await signed(m.id, toSign.member(group, m), m.sig)
  return m
}
const addMember = (db: D1Database, group: string, m: Member) =>
  db.prepare('INSERT OR IGNORE INTO members (grp, id, name, key, proof, demo, sig) VALUES (?, ?, ?, ?, ?, ?, ?)').bind(group, m.id, m.name, m.key, m.proof, m.demo ? 1 : 0, m.sig)

const now = () => Math.floor(Date.now() / 1000)
interface PollRow { id: string; grp: string; def: string; creator: string; ends: number }
/** Over once the deadline has passed or every voter has voted. A poll someone has begun to open stays closed: the opening belongs to exactly those votes. */
const isClosed = (p: PollRow, def: PollDef, votes: number, parts: number) => parts > 0 || p.ends <= now() || (!!def.voters && votes >= def.voters.length) // polls from before 20 Dec 2026 have no voter list; the app no longer shows them

async function groups(req: Request, db: D1Database, id?: string, action?: string): Promise<unknown> {
  if (!id) {
    need(req.method === 'POST', 405)
    const b = await body(req), group = str(b.id, ID), name = text(b.name, 60), first = await member(b.member, group)
    need(!(await db.prepare('SELECT 1 FROM groups WHERE id = ?').bind(group).first()), 409, 'exists')
    await db.batch([db.prepare('INSERT INTO groups (id, name) VALUES (?, ?)').bind(group, name), addMember(db, group, first)])
    return { ok: true }
  }
  str(id, ID)
  const group = await db.prepare('SELECT id, name FROM groups WHERE id = ?').bind(id).first<{ id: string; name: string }>()
  need(group, 404, 'not found')

  if (!action) {
    need(req.method === 'GET', 405)
    const [members, polls, voted, turned] = await db.batch([
      db.prepare('SELECT id, name, key, proof, demo, sig FROM members WHERE grp = ? ORDER BY rowid').bind(id),
      db.prepare('SELECT * FROM polls WHERE grp = ? ORDER BY rowid DESC').bind(id),
      db.prepare('SELECT poll, member FROM ballots WHERE poll IN (SELECT id FROM polls WHERE grp = ?)').bind(id),
      db.prepare('SELECT poll, member FROM parts WHERE poll IN (SELECT id FROM polls WHERE grp = ?)').bind(id),
    ])
    const of = (r: D1Result, poll: string) => (r.results as { poll: string; member: string }[]).filter((x) => x.poll === poll).map((x) => x.member)
    return {
      ...group,
      members: (members.results as (Omit<Member, 'demo'> & { demo: number })[]).map((m) => ({ ...m, demo: !!m.demo })),
      polls: (polls.results as unknown as PollRow[]).map((p) => {
        const def: PollDef = JSON.parse(p.def), votes = of(voted, p.id), parts = of(turned, p.id)
        return { ...def, closed: isClosed(p, def, votes.length, parts.length), voted: votes, turned: parts }
      }),
    }
  }

  need(req.method === 'POST', 405)
  const b = await body(req)
  if (action === 'members') {
    const m = await member(b, id), here = (await db.prepare('SELECT id, name FROM members WHERE grp = ?').bind(id).all<{ id: string; name: string }>()).results
    if (here.some((x) => x.id === m.id)) return { ok: true }
    need(here.length < MAX_MEMBERS, 409, 'full')
    need(!here.some((x) => x.name.toLowerCase() === m.name.toLowerCase()), 409, 'name taken')
    await addMember(db, id, m).run()
    return { ok: true }
  }
  if (action === 'polls') {
    const about = b.about === undefined ? undefined : obj(b.about)
    const p: PollDef = {
      id: str(b.id, ID), group: id, question: text(b.question, 140),
      options: list(b.options, 2, 5).map((o) => text(o, 60)),
      holders: list(b.holders, HOLDERS, HOLDERS).map((h) => str(h, MEMBER)), keys: list(b.keys, HOLDERS, HOLDERS).map((k) => str(k, B32)),
      ends: Number(b.ends), creator: str(b.creator, MEMBER), nonce: str(b.nonce, ID), sig: str(b.sig, B64),
      voters: list(b.voters, HOLDERS, MAX_MEMBERS).map((v) => str(v, MEMBER)),
      ...(about && { about: { vote: str(about.vote, MEMBER), question: Number(about.question) } }),
    }
    need(new Set(p.options).size === p.options.length && new Set(p.holders).size === HOLDERS && new Set(p.keys).size === HOLDERS)
    need(Number.isInteger(p.ends) && p.ends >= now() + MIN_TIME && p.ends <= now() + MAX_DAYS * 86400)
    need(new Set(p.voters).size === p.voters.length && (!p.about || (Number.isInteger(p.about.question) && p.about.question >= 0)))
    need(pollId(p) === p.id)
    await signed(p.creator, toSign.poll(p.id), p.sig)
    const people = new Map((await db.prepare('SELECT id, key FROM members WHERE grp = ?').bind(id).all<{ id: string; key: string }>()).results.map((m) => [m.id, m.key]))
    need(people.has(p.creator) && p.holders.every((h, i) => people.get(h) === p.keys[i]) && p.voters.every((v) => people.has(v)), 403, 'not a member')
    const count = await db.prepare('SELECT COUNT(*) AS ever, COALESCE(SUM(ends > ?), 0) AS running FROM polls WHERE grp = ?').bind(now(), id).first<{ ever: number; running: number }>()
    need(count!.running < MAX_POLLS && count!.ever < MAX_EVER, 409, 'full')
    // A community asks each Zcash question once, unless the last try ended with too few votes. The words count too, so a fake question can't take a real one's place. Checked in the insert itself, so two first votes at the same moment can't both start one.
    const done = await db.prepare(`INSERT OR IGNORE INTO polls (id, grp, def, creator, ends) SELECT ?1, ?2, ?3, ?4, ?5 WHERE ?6 IS NULL OR NOT EXISTS
      (SELECT 1 FROM polls WHERE grp = ?2 AND id <> ?1 AND json_extract(def, '$.about.vote') = ?6 AND json_extract(def, '$.about.question') = ?7 AND json_extract(def, '$.question') = ?8 AND json_extract(def, '$.options') = ?9
      AND (ends > ?10 OR (SELECT COUNT(*) FROM ballots WHERE poll = polls.id) >= ?11))`)
      .bind(p.id, id, JSON.stringify(p), p.creator, p.ends, p.about?.vote ?? null, p.about?.question ?? null, p.question, JSON.stringify(p.options), now(), MIN_VOTES).run()
    need(done.meta.changes > 0 || await db.prepare('SELECT 1 FROM polls WHERE id = ?').bind(p.id).first(), 409, 'already asked')
    return { ok: true }
  }
  throw new Problem(404, 'not found')
}

async function polls(req: Request, db: D1Database, id = '', action?: string): Promise<unknown> {
  const poll = await db.prepare('SELECT * FROM polls WHERE id = ?').bind(str(id, ID)).first<PollRow>()
  need(poll, 404, 'not found')
  const def: PollDef = JSON.parse(poll.def)
  const sent = await db.prepare('SELECT (SELECT COUNT(*) FROM ballots WHERE poll = ?1) AS votes, (SELECT COUNT(*) FROM parts WHERE poll = ?1) AS parts').bind(id).first<{ votes: number; parts: number }>()
  const closed = isClosed(poll, def, sent!.votes, sent!.parts)

  if (!action) {
    need(req.method === 'GET', 405)
    if (!closed) return { ballots: [], parts: [] }
    const [ballots, parts] = await db.batch([
      db.prepare('SELECT data FROM ballots WHERE poll = ? ORDER BY member').bind(id), db.prepare('SELECT data FROM parts WHERE poll = ? ORDER BY member').bind(id),
    ])
    const read = (r: D1Result) => (r.results as { data: string }[]).map((x) => JSON.parse(x.data))
    return { ballots: read(ballots), parts: read(parts) }
  }

  need(req.method === 'POST', 405)
  const b = await body(req)
  const who = str(b.member, MEMBER), sig = str(b.sig, B64), n = def.options.length
  if (action === 'ballots') {
    const ballot: Ballot = {
      member: who, sum: str(b.sum, B64), sig,
      boxes: list(b.boxes, n, n).map(obj).map((x) => ({ box: str(x.box, B64), proof: str(x.proof, B128) })),
    }
    await signed(who, toSign.ballot(id, ballot), sig)
    need(await db.prepare('SELECT 1 FROM members WHERE grp = ? AND id = ?').bind(poll.grp, who).first() && (!def.voters || def.voters.includes(who)), 403, 'not a voter')
    const done = await db.prepare('INSERT OR IGNORE INTO ballots (poll, member, data) SELECT ?1, ?2, ?3 WHERE EXISTS (SELECT 1 FROM polls WHERE id = ?1 AND ends > ?4) AND NOT EXISTS (SELECT 1 FROM parts WHERE poll = ?1)')
      .bind(id, who, JSON.stringify(ballot), now()).run()
    need(done.meta.changes > 0, 409, closed ? 'closed' : 'already voted')
    return { ok: true }
  }
  if (action === 'parts') {
    need(closed, 409, 'still open')
    need(def.holders.includes(who), 403, 'not a key holder')
    const part: Part = { member: who, sig, parts: list(b.parts, n, n).map(obj).map((x) => ({ part: str(x.part, B32), proof: str(x.proof, B64) })) }
    await signed(who, toSign.part(id, part), sig)
    await db.prepare('INSERT OR IGNORE INTO parts (poll, member, data) VALUES (?, ?, ?)').bind(id, who, JSON.stringify(part)).run()
    return { ok: true }
  }
  throw new Problem(404, 'not found')
}

export default {
  async fetch(req, env) {
    const [, api, root, id, action] = new URL(req.url).pathname.split('/')
    if (api !== 'api') return env.ASSETS.fetch(req)
    const headers = { 'cache-control': 'no-store', 'x-content-type-options': 'nosniff' }
    try {
      need(root === 'groups' || root === 'polls', 404, 'not found')
      return Response.json(await (root === 'groups' ? groups : polls)(req, env.DB, id, action), { headers })
    } catch (e) {
      if (e instanceof Problem) return Response.json({ error: e.message }, { status: e.status, headers })
      console.error(e)
      return Response.json({ error: 'server error' }, { status: 500, headers })
    }
  },
} satisfies ExportedHandler<Env>
