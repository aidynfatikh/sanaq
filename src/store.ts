// What this device knows: your account, your groups, and a checked copy of each group's records.
import { ballotSet, count, identity, makeBallot, makeMember, makePoll, memberOk, newId, newSeed, pollOk, Refused, turnKey, type Count, type Identity, type NewPoll } from './ballot'
import { MIN_VOTES, type Ballot, type Group, type Member, type Poll, type PollData } from './records'

export interface Profile { name: string; seed: string }
interface Demo { name: string; seed: string }
interface Saved { profile?: Profile; groups: { id: string; name: string }[]; demos: Record<string, Demo[]>; current?: string }

export class ApiError extends Error { constructor(public status: number, message: string) { super(message) } }

let saved: Saved = { groups: [], demos: {} }
try { saved = { ...saved, ...JSON.parse(localStorage.getItem('sanaq') ?? '{}') } } catch { /* storage blocked: the account lasts as long as the tab */ }
const save = () => { try { localStorage.setItem('sanaq', JSON.stringify(saved)) } catch { /* storage blocked */ } }
// Another tab changed the account: take its copy, so this tab never saves an old one over it.
globalThis.addEventListener?.('storage', (e) => {
  const { key, newValue } = e as StorageEvent
  if (key === 'sanaq' && newValue) try { saved = { groups: [], demos: {}, ...JSON.parse(newValue) } } catch { /* unreadable: keep ours */ }
})

// Kept apart from the account, so the link that moves an account never carries how you voted.
/** Your vote as you sent it. */
interface Receipt { choice: number; ballot: Ballot; arrived?: boolean }
/** What this device knows about a vote it helps open: who has voted, and which set of votes it opened. */
interface Guard { seen: string[]; opened?: string }
const shelf = <T>(key: string) => {
  let all: Record<string, T> = {}, last = '', blocked = false
  /** Read again every time: another tab may have added something, and writing an old copy back would lose it. */
  const fresh = () => {
    if (!blocked) try {
      const now = localStorage.getItem(key)
      if (now !== null && now !== last) { all = JSON.parse(now); last = now }
    } catch { blocked = true }
    return all
  }
  const store = () => { try { localStorage.setItem(key, last = JSON.stringify(all)) } catch { blocked = true } } // storage is blocked or full: remember it here at least
  return { get: (id: string): T | undefined => fresh()[id], set: (id: string, v: T) => { fresh()[id] = v; store() }, drop: (id: string) => { delete fresh()[id]; store() } }
}
const receipts = shelf<Receipt>('sanaq-votes'), guards = shelf<Guard>('sanaq-guard')
const sending = new Set<string>()

let changed = () => {}
export const onChange = (fn: () => void) => { changed = fn }

export const profile = () => saved.profile
export const myGroups = () => saved.groups
/** The community the main screen votes in. */
export const currentGroup = () => (saved.groups.find((g) => g.id === saved.current) ?? saved.groups[0])?.id
export function setCurrent(id: string) { saved.current = id; save() }
export function setName(name: string) {
  saved.profile = { seed: saved.profile?.seed ?? newSeed(), name }
  save()
}
export const exportAccount = () => btoa(String.fromCharCode(...new TextEncoder().encode(JSON.stringify(saved)))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=/g, '')
export function readAccount(code: string): Saved | undefined {
  try {
    const s: Saved = JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(code.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0))))
    const ok = typeof s.profile?.name === 'string' && /^[0-9a-f]{64}$/.test(s.profile.seed) && Array.isArray(s.groups) && s.groups.every((g) => /^[0-9a-f]{32}$/.test(g.id) && typeof g.name === 'string')
    return ok ? { profile: s.profile, groups: s.groups, demos: s.demos ?? {} } : undefined
  } catch { return undefined }
}
export function useAccount(s: Saved) { saved = s; identities.clear(); save() }

const identities = new Map<string, Identity>()
function identityOf(seed: string, group: string): Identity {
  const k = `${seed}:${group}`
  if (!identities.has(k)) identities.set(k, identity(seed, group))
  return identities.get(k)!
}
export const me = (group: string) => (saved.profile && saved.groups.some((g) => g.id === group) ? identityOf(saved.profile.seed, group) : undefined)
/** Whether you joined this group before and then left it on this device. */
export const wasIn = (g: KnownGroup) => !!saved.profile && g.members.has(identityOf(saved.profile.seed, g.id).id)
export const runsDemos = (group: string) => !!saved.demos[group]?.length

// ---- server ----

async function api<T>(path: string, body?: unknown): Promise<T> {
  const res = await fetch(`/api/${path}`, {
    ...(body !== undefined && { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) }),
    signal: AbortSignal.timeout(15_000),
  })
  const data = await res.json().catch(() => ({})) as { error?: string }
  if (!res.ok) throw new ApiError(res.status, data.error ?? 'error')
  return data as T
}

// ---- groups, checked ----

export interface KnownGroup { id: string; name: string; members: Map<string, Member>; polls: Poll[]; missing?: boolean; offline?: boolean; stale?: boolean }
export const groups = new Map<string, KnownGroup>()
const results = new Map<string, Count>()
const checkedMembers = new Map<string, boolean>()
const checkedPolls = new Map<string, boolean>()
const raw = new Map<string, string>()
/** Numbers each request for a group, so a slow old answer never replaces a newer one. */
const asked = new Map<string, number>(), shown = new Map<string, number>()
const remember = (cache: Map<string, boolean>, key: string, check: () => boolean) => {
  if (!cache.has(key)) cache.set(key, check())
  return cache.get(key)!
}

/** Fetches a group and keeps only records with valid signatures. */
export async function sync(id: string): Promise<void> {
  const turn = (asked.get(id) ?? 0) + 1
  asked.set(id, turn)
  try {
    const g = await api<Group>(`groups/${id}`), text = JSON.stringify(g)
    if (turn < (shown.get(id) ?? 0)) return // a newer answer is already in: this one was slow
    shown.set(id, turn)
    const before = groups.get(id)
    if (raw.get(id) === text && before && !before.offline && !before.stale) return
    raw.set(id, text)
    const members = new Map(g.members.filter((m) => remember(checkedMembers, `${id}:${JSON.stringify(m)}`, () => memberOk(id, m))).map((m) => [m.id, m]))
    const polls = g.polls.filter((p) => p.group === id && Array.isArray(p.voters) && pollOk(p, members, (key, check) => remember(checkedPolls, key, check)))
    groups.set(id, { id, name: g.name, members, polls })
    for (const p of polls) if (holdsKey(p)) noteVoters(p)
    const mine = saved.groups.find((x) => x.id === id)
    if (mine && mine.name !== g.name) { mine.name = g.name; save() }
  } catch (e) {
    const old = groups.get(id)
    if (e instanceof ApiError && e.status === 404) groups.set(id, { id, name: '', members: new Map(), polls: [], missing: true })
    else if (!old) groups.set(id, { id, name: '', members: new Map(), polls: [], offline: true })
    else if (old.stale || old.missing || old.offline) return
    else old.stale = true
  }
  changed()
}

const holdsKey = (p: Poll) => p.holders.includes(me(p.group)?.id ?? '') || (saved.demos[p.group] ?? []).some((d) => p.holders.includes(identityOf(d.seed, p.group).id))
/** A key holder's device remembers everyone it has seen vote, so the server can't quietly drop one later. */
function noteVoters(p: Poll) {
  const old = guards.get(p.id), seen = [...new Set([...old?.seen ?? [], ...p.voted])]
  if (!old || seen.length > old.seen.length) guards.set(p.id, { ...old, seen })
}

export type Status = 'late' | 'vote' | 'voted' | 'open' | 'key' | 'waiting' | 'few' | 'done'
export function status(g: KnownGroup, p: Poll): Status {
  const mine = me(g.id)?.id
  if (!p.closed) return p.voted.includes(mine ?? '') ? 'voted' : !mine ? 'open' : p.voters.includes(mine) ? 'vote' : 'late'
  if (p.holders.every((h) => p.turned.includes(h))) return 'done'
  if (p.voted.length < MIN_VOTES) return 'few'
  return mine && p.holders.includes(mine) && !p.turned.includes(mine) ? 'key' : 'waiting'
}
export const toDo = (g?: KnownGroup) => g?.polls.filter((p) => ['vote', 'key'].includes(status(g, p))).length ?? 0

const loading = new Set<string>()
function load<T>(key: string, job: () => Promise<T>) {
  if (loading.has(key)) return
  loading.add(key)
  job().then(changed, (e) => console.warn(e)).finally(() => loading.delete(key))
}
/** The result, recounted on this device. Undefined while it loads. */
export function resultOf(g: KnownGroup, p: Poll): Count | undefined {
  if (!results.has(p.id)) load(`r${p.id}`, async () => { results.set(p.id, count(p, await api<PollData>(`polls/${p.id}`), g.members)) })
  return results.get(p.id)
}

/** Your own vote, if it was sent from this device. */
export function myVote(p: Poll): (Receipt & { sending: boolean }) | undefined {
  const r = receipts.get(p.id)
  return r && r.ballot.member === me(p.group)?.id ? { ...r, sending: sending.has(p.id) } : undefined
}
/** What became of your vote in a finished count. Without a receipt, this can only go by what the server lists. */
export function fate(p: Poll, r: Count): 'counted' | 'left out' | 'replaced' | undefined {
  const mine = me(p.group)?.id ?? '', sent = myVote(p), found = r.counted.get(mine)
  if (sent) return found === sent.ballot.sig ? 'counted' : found ? 'replaced' : 'left out'
  return found ? 'counted' : p.voted.includes(mine) ? 'left out' : undefined
}

// ---- actions ----

export async function createGroup(name: string): Promise<string> {
  const id = newId(), who = identityOf(saved.profile!.seed, id)
  await api('groups', { id, name, member: makeMember(who, id, saved.profile!.name, false) })
  return addGroup(id, name)
}
async function addGroup(id: string, name: string) {
  saved.groups = [...saved.groups.filter((g) => g.id !== id), { id, name }]
  saved.current = id
  save()
  await sync(id)
  return id
}
export async function joinGroup(g: KnownGroup) {
  await api(`groups/${g.id}/members`, makeMember(identityOf(saved.profile!.seed, g.id), g.id, saved.profile!.name, false))
  await addGroup(g.id, g.name)
}
export function leaveGroup(id: string) {
  saved.groups = saved.groups.filter((g) => g.id !== id) // demo members' keys stay: a running vote may need them
  save()
}
export async function addDemos(group: string, names: string[]) {
  const taken = [...groups.get(group)?.members.values() ?? []].map((m) => m.name.toLowerCase())
  for (const name of names.filter((n) => !taken.includes(n.toLowerCase()))) {
    const seed = newSeed()
    await api(`groups/${group}/members`, makeMember(identityOf(seed, group), group, name, true))
    saved.demos[group] = [...(saved.demos[group] ?? []), { name, seed }]
    save()
    await sync(group)
  }
}
export async function startPoll(g: KnownGroup, p: Omit<NewPoll, 'voters'>): Promise<string> {
  await sync(g.id) // whoever joined while the form was open can vote too
  // A community asks each Zcash question once, so that two people voting first at the same moment share one poll.
  const key = (o: Pick<NewPoll, 'about' | 'question' | 'options'>) => JSON.stringify([o.about?.vote, o.about?.question, o.question, o.options])
  const same = () => (p.about ? groups.get(g.id)!.polls.find((o) => key(o) === key(p) && status(g, o) !== 'few')?.id : undefined)
  const old = same()
  if (old) return old
  const poll = makePoll(me(g.id)!, g.id, { ...p, voters: [...groups.get(g.id)!.members.keys()] })
  try { await api(`groups/${g.id}/polls`, poll) } catch (e) {
    if (!(p.about && e instanceof ApiError && e.message === 'already asked')) throw e
  }
  await sync(g.id)
  return same() ?? poll.id
}
export async function vote(g: KnownGroup, p: Poll, choice: number, who = me(g.id)!) {
  const mine = who.id === me(g.id)?.id, sent = mine ? myVote(p) : undefined
  const ballot = sent?.ballot ?? makeBallot(who, p, choice) // sending again always sends the same ballot
  if (mine && !sent) receipts.set(p.id, { choice, ballot })
  if (mine) sending.add(p.id)
  try { await api(`polls/${p.id}/ballots`, ballot) } catch (e) {
    const refused = e instanceof ApiError && e.status < 500
    if (mine && !sent && refused) receipts.drop(p.id)
    sending.delete(p.id)
    if (!(sent && refused && e.message === 'already voted')) {
      if (mine && !sent && !refused) changed() // show that it didn't arrive, with a way to send it again
      throw e
    } // otherwise it had arrived after all
  }
  const mineNow = mine && receipts.get(p.id)
  if (mineNow) receipts.set(p.id, { ...mineNow, arrived: true })
  await sync(g.id) // until the list is fresh, the vote counts as on its way
  sending.delete(p.id)
}
export async function turn(g: KnownGroup, p: Poll, who = me(g.id)!) {
  const { ballots } = await api<PollData>(`polls/${p.id}`)
  const guard = guards.get(p.id), set = ballotSet(ballots), mine = myVote(p)
  // Opening two different sets would reveal the difference between them, so a device only ever opens one.
  if (guard?.opened && guard.opened !== set) throw new Refused('changed')
  if (mine && !ballots.some((b) => b.sig === mine.ballot.sig)) throw new Refused('missing')
  const part = turnKey(who, p, ballots, g.members, [...p.voted, ...guard?.seen ?? []])
  guards.set(p.id, { seen: guard?.seen ?? p.voted, opened: set })
  await api(`polls/${p.id}/parts`, part)
  await sync(g.id)
}

// ---- demo members: run by the browser that added them, and always labelled ----

let acting = false
export async function demoStep(id: string) {
  const g = groups.get(id), demos = saved.demos[id]
  if (!g || !demos?.length || acting) return
  const people = demos.map((d) => identityOf(d.seed, id)).filter((x) => g.members.has(x.id))
  for (const p of g.polls) {
    const s = status(g, p)
    const voter = !p.closed && people.find((x) => p.voters.includes(x.id) && !p.voted.includes(x.id))
    // Demo holders wait for the real ones, so a person always starts the opening.
    const realDone = p.holders.every((h) => p.turned.includes(h) || people.some((x) => x.id === h))
    const holder = p.closed && s !== 'few' && s !== 'done' && realDone && people.find((x) => p.holders.includes(x.id) && !p.turned.includes(x.id))
    if (!voter && !holder) continue
    acting = true
    let moved = true
    try {
      if (voter) await vote(g, p, crypto.getRandomValues(new Uint32Array(1))[0] % p.options.length, voter)
      else if (holder) await turn(g, p, holder)
    } catch (e) { console.warn(e); moved = false }
    acting = false
    if (moved) return // one step at a time; a poll that is stuck doesn't hold up the others
  }
}
