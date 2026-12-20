import { DatabaseSync, type SQLInputValue } from 'node:sqlite'
import { readdirSync, readFileSync } from 'node:fs'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { identity, makeBallot, makeMember, makePoll, newId, newSeed, turnKey, type NewPoll } from '../src/ballot'
import { MIN_VOTES, type Group, type PollData } from '../src/records'

// The server has its own types (Cloudflare's), so it is loaded without them.
const { default: worker } = await import('../worker/index' as string) as { default: { fetch: (r: Request, e: unknown) => Promise<Response> } }

/** The few D1 calls the server uses, on top of a real SQLite database in memory. */
function database() {
  const db = new DatabaseSync(':memory:')
  for (const file of readdirSync('migrations').sort()) db.exec(readFileSync(`migrations/${file}`, 'utf8'))
  const prepare = (sql: string, args: SQLInputValue[] = []) => ({
    bind: (...next: SQLInputValue[]) => prepare(sql, next),
    all: async () => ({ results: db.prepare(sql).all(...args) }),
    first: async () => db.prepare(sql).get(...args) ?? null,
    run: async () => ({ meta: { changes: Number(db.prepare(sql).run(...args).changes) } }),
  })
  return { prepare, batch: (list: { all: () => Promise<unknown> }[]) => Promise.all(list.map((s) => s.all())) }
}

async function community(size = 4) {
  const env = { DB: database() }, group = newId()
  const call = async <T = { error?: string }>(path: string, body?: unknown) => {
    const req = new Request(`http://x/api/${path}`, body === undefined ? {} : { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) })
    const res = await worker.fetch(req, env)
    return { status: res.status, data: await res.json() as T }
  }
  const people = Array.from({ length: size }, () => identity(newSeed(), group)), list = people.map((p, i) => makeMember(p, group, `P${i}`, false))
  await call('groups', { id: group, name: 'Club', member: list[0] })
  for (const m of list.slice(1)) await call(`groups/${group}/members`, m)
  const poll = (more: Partial<NewPoll> = {}, by = 0) => makePoll(people[by], group, { question: 'When?', options: ['Mon', 'Wed'], holders: list.slice(0, 3), voters: list.map((m) => m.id), ends: Math.floor(Date.now() / 1000) + 3600, ...more })
  const start = (p: ReturnType<typeof poll>) => call(`groups/${group}/polls`, p)
  const read = async () => (await call<Group>(`groups/${group}`)).data
  return { db: env.DB, call, group, people, list, poll, start, read, members: new Map(list.map((m) => [m.id, m])) }
}
afterEach(() => { vi.useRealTimers() })

describe('the server', () => {
  it('shows ballots only once everyone has voted, then takes the holders’ parts', async () => {
    const c = await community(), p = c.poll(), ballots = c.people.map((x, i) => makeBallot(x, p, i % 2))
    expect((await c.start(p)).status).toBe(200)
    for (const b of ballots.slice(0, 3)) expect((await c.call(`polls/${p.id}/ballots`, b)).status).toBe(200)
    expect((await c.read()).polls[0]).toMatchObject({ closed: false, voted: ballots.slice(0, 3).map((b) => b.member).sort() })
    expect((await c.call(`polls/${p.id}`)).data).toEqual({ ballots: [], parts: [] })
    const part = turnKey(c.people[0], p, ballots, c.members)
    expect((await c.call(`polls/${p.id}/parts`, part)).data.error).toBe('still open')
    await c.call(`polls/${p.id}/ballots`, ballots[3])
    expect((await c.read()).polls[0].closed).toBe(true)
    expect((await c.call<PollData>(`polls/${p.id}`)).data.ballots).toHaveLength(4)
    expect((await c.call(`polls/${p.id}/parts`, part)).status).toBe(200)
    expect((await c.call(`polls/${p.id}/parts`, { ...part, member: c.list[3].id })).data.error).toBe('not a key holder')
  })
  it('refuses a second vote, an outsider’s vote and a late one', async () => {
    const c = await community(), p = c.poll(), stranger = identity(newSeed(), c.group)
    await c.start(p)
    await c.call(`polls/${p.id}/ballots`, makeBallot(c.people[0], p, 0))
    expect((await c.call(`polls/${p.id}/ballots`, makeBallot(c.people[0], p, 1))).data.error).toBe('already voted')
    expect((await c.call(`polls/${p.id}/ballots`, makeBallot(stranger, p, 0))).data.error).toBe('not a voter')
    expect((await c.call(`polls/${p.id}/ballots`, { ...makeBallot(c.people[1], p, 0), member: c.list[2].id })).data.error).toBe('bad signature')
    vi.useFakeTimers({ now: (p.ends + 1) * 1000, toFake: ['Date'] })
    expect((await c.call(`polls/${p.id}/ballots`, makeBallot(c.people[1], p, 0))).data.error).toBe('closed')
  })
  it('has no way to end a poll early', async () => {
    const c = await community(), p = c.poll()
    await c.start(p)
    for (const x of c.people.slice(0, MIN_VOTES)) await c.call(`polls/${p.id}/ballots`, makeBallot(x, p, 0))
    expect((await c.call(`polls/${p.id}/close`, { sig: c.people[0].sign(`["sanaq-v3","close","${p.id}"]`) })).status).toBeGreaterThanOrEqual(400)
    expect((await c.read()).polls[0].closed).toBe(false)
  })
  it('keeps one poll per Zcash question, even when two people start it at once, and a fake can’t take its place', async () => {
    const c = await community(), about = { vote: 'ab'.repeat(32), question: 3 }, fund = { question: 'Fund A with $5?', options: ['Accept', 'Reject'], about }
    expect((await c.start(c.poll({ ...fund, question: 'Fund A with $1?' }, 3))).status).toBe(200)
    const both = await Promise.all([c.start(c.poll(fund, 0)), c.start(c.poll(fund, 1))])
    expect(both.map((r) => r.status).sort()).toEqual([200, 409])
    expect((await c.start(c.poll())).status).toBe(200)
    expect((await c.start(c.poll())).status).toBe(200) // the community's own questions can repeat
  })
  it('keeps a poll closed once someone has begun to open it', async () => {
    const c = await community(), p = c.poll(), ballots = c.people.map((x) => makeBallot(x, p, 0))
    await c.start(p)
    for (const b of ballots.slice(0, 3)) await c.call(`polls/${p.id}/ballots`, b)
    await c.db.prepare('INSERT INTO parts (poll, member, data) VALUES (?, ?, ?)').bind(p.id, c.list[0].id, '{}').run() // as left by the first version, where the creator could close a poll early
    expect((await c.call(`polls/${p.id}/ballots`, ballots[3])).data.error).toBe('closed')
    expect((await c.read()).polls[0]).toMatchObject({ closed: true, voted: ballots.slice(0, 3).map((b) => b.member).sort() })
  })
  it('lets a question be asked again only if the last poll ended with too few votes', async () => {
    const c = await community(), fund = { question: 'Fund A with $5?', options: ['Accept', 'Reject'], about: { vote: 'ab'.repeat(32), question: 3 } }, now = Date.now()
    expect((await c.start(c.poll({ ...fund, ends: Math.floor(now / 1000) + 2 }))).status).toBe(400) // too short to be fair
    const first = c.poll(fund)
    await c.start(first)
    for (const x of c.people.slice(0, 2)) await c.call(`polls/${first.id}/ballots`, makeBallot(x, first, 0))
    expect((await c.start(c.poll(fund, 1))).data.error).toBe('already asked')
    vi.useFakeTimers({ now: now + 3_700_000, toFake: ['Date'] })
    const second = c.poll(fund, 1)
    expect((await c.start(second)).status).toBe(200)
    for (const x of c.people.slice(0, 3)) await c.call(`polls/${second.id}/ballots`, makeBallot(x, second, 0))
    vi.setSystemTime(now + 7_500_000)
    expect((await c.start(c.poll(fund, 2))).data.error).toBe('already asked')
  })
  it('refuses changed polls, strangers’ polls and a taken name', async () => {
    const c = await community(), p = c.poll(), stranger = identity(newSeed(), c.group)
    expect((await c.start({ ...p, options: ['Wed', 'Mon'] })).status).toBe(400)
    expect((await c.start({ ...p, sig: c.people[1].sign(p.id) })).data.error).toBe('bad signature')
    expect((await c.start(makePoll(stranger, c.group, { question: 'Q', options: ['A', 'B'], holders: c.list.slice(0, 3), voters: c.list.map((m) => m.id), ends: p.ends }))).data.error).toBe('not a member')
    expect((await c.call(`groups/${c.group}/members`, makeMember(stranger, c.group, 'p0', false))).data.error).toBe('name taken')
  })
})
