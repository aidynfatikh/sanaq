// What this device knows: your account, your groups, and a checked copy of each group's records.
import { count, identity, makeBallot, makeMember, makePoll, memberOk, newId, newSeed, pollOk, turnKey, type Count, type Identity } from './ballot'
import { toSign, type Ballot, type Group, type Member, type Poll, type PollData } from './records'

export interface Profile { name: string; seed: string }
interface Demo { name: string; seed: string }
interface Saved { profile?: Profile; groups: { id: string; name: string }[]; demos: Record<string, Demo[]> }

export class ApiError extends Error { constructor(public status: number, message: string) { super(message) } }

let saved: Saved = { groups: [], demos: {} }
try { saved = { ...saved, ...JSON.parse(localStorage.getItem('sanaq') ?? '{}') } } catch { /* storage blocked: the account lasts as long as the tab */ }
const save = () => { try { localStorage.setItem('sanaq', JSON.stringify(saved)) } catch { /* storage blocked */ } }

let changed = () => {}
export const onChange = (fn: () => void) => { changed = fn }

export const profile = () => saved.profile
export const myGroups = () => saved.groups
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

export interface KnownGroup { id: string; name: string; members: Map<string, Member>; polls: Poll[]; missing?: boolean; offline?: boolean }
export const groups = new Map<string, KnownGroup>()
const results = new Map<string, Count>()
const boxes = new Map<string, PollData>()
const checkedMembers = new Map<string, boolean>()
const checkedPolls = new Map<string, boolean>()
const raw = new Map<string, string>()
const remember = (cache: Map<string, boolean>, key: string, check: () => boolean) => {
  if (!cache.has(key)) cache.set(key, check())
  return cache.get(key)!
}

/** Fetches a group and keeps only records with valid signatures. */
export async function sync(id: string): Promise<void> {
  try {
    const g = await api<Group>(`groups/${id}`), text = JSON.stringify(g)
    if (raw.get(id) === text && !groups.get(id)?.offline) return
    raw.set(id, text)
    const members = new Map(g.members.filter((m) => remember(checkedMembers, `${id}:${JSON.stringify(m)}`, () => memberOk(id, m))).map((m) => [m.id, m]))
    const polls = g.polls.filter((p) => p.group === id && (checkedPolls.get(p.id + p.sig) || (pollOk(p, members) && !!checkedPolls.set(p.id + p.sig, true))))
    groups.set(id, { id, name: g.name, members, polls })
    const mine = saved.groups.find((x) => x.id === id)
    if (mine && mine.name !== g.name) { mine.name = g.name; save() }
  } catch (e) {
    const old = groups.get(id)
    if (e instanceof ApiError && e.status === 404) groups.set(id, { id, name: '', members: new Map(), polls: [], missing: true })
    else if (!old) groups.set(id, { id, name: '', members: new Map(), polls: [], offline: true })
    else return
  }
  changed()
}

export type Status = 'vote' | 'voted' | 'open' | 'key' | 'waiting' | 'few' | 'done'
export function status(g: KnownGroup, p: Poll): Status {
  const mine = me(g.id)?.id
  if (!p.closed) return p.voted.includes(mine ?? '') ? 'voted' : mine ? 'vote' : 'open'
  if (p.voted.length < 2) return 'few'
  if (p.holders.every((h) => p.turned.includes(h))) return 'done'
  return mine && p.holders.includes(mine) && !p.turned.includes(mine) ? 'key' : 'waiting'
}
export const toDo = (g?: KnownGroup) => g?.polls.filter((p) => ['vote', 'key'].includes(status(g, p))).length ?? 0

const loading = new Set<string>()
function load<T>(key: string, job: () => Promise<T>) {
  if (loading.has(key)) return
  loading.add(key)
  job().then(changed, (e) => console.warn(e)).finally(() => loading.delete(key))
}
/** The locked votes of a closed vote. Undefined while they load. */
export function ballotsOf(p: Poll): Ballot[] | undefined {
  if (!boxes.has(p.id)) load(`b${p.id}`, async () => { boxes.set(p.id, await api<PollData>(`polls/${p.id}`)) })
  return boxes.get(p.id)?.ballots
}
/** The result, recounted on this device. Undefined while it loads. */
export function resultOf(g: KnownGroup, p: Poll): Count | undefined {
  if (!results.has(p.id)) load(`r${p.id}`, async () => { results.set(p.id, count(p, await api<PollData>(`polls/${p.id}`), g.members)) })
  return results.get(p.id)
}

// ---- actions ----

export async function createGroup(name: string): Promise<string> {
  const id = newId(), who = identityOf(saved.profile!.seed, id)
  await api('groups', { id, name, member: makeMember(who, id, saved.profile!.name, false) })
  return addGroup(id, name)
}
async function addGroup(id: string, name: string) {
  saved.groups = [...saved.groups.filter((g) => g.id !== id), { id, name }]
  save()
  await sync(id)
  return id
}
export async function joinGroup(g: KnownGroup) {
  await api(`groups/${g.id}/members`, makeMember(identityOf(saved.profile!.seed, g.id), g.id, saved.profile!.name, false))
  await addGroup(g.id, g.name)
}
export function leaveGroup(id: string) {
  saved.groups = saved.groups.filter((g) => g.id !== id)
  delete saved.demos[id]
  save()
}
export async function addDemos(group: string, names: string[]) {
  for (const name of names) {
    const seed = newSeed()
    await api(`groups/${group}/members`, makeMember(identityOf(seed, group), group, name, true))
    saved.demos[group] = [...(saved.demos[group] ?? []), { name, seed }]
    save()
    await sync(group)
  }
}
export async function startPoll(g: KnownGroup, p: { question: string; options: string[]; holders: Member[]; ends: number }) {
  const poll = makePoll(me(g.id)!, g.id, p)
  await api(`groups/${g.id}/polls`, poll)
  await sync(g.id)
  return poll.id
}
export async function vote(g: KnownGroup, p: Poll, choice: number, who = me(g.id)!) {
  await api(`polls/${p.id}/ballots`, makeBallot(who, p, choice))
  await sync(g.id)
}
export async function closePoll(g: KnownGroup, p: Poll) {
  await api(`polls/${p.id}/close`, { sig: me(g.id)!.sign(toSign.close(p.id)) })
  await sync(g.id)
}
export async function turn(g: KnownGroup, p: Poll, who = me(g.id)!) {
  const data = boxes.get(p.id) ?? await api<PollData>(`polls/${p.id}`)
  await api(`polls/${p.id}/parts`, turnKey(who, p, data.ballots, g.members))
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
    const voter = !p.closed && people.find((x) => !p.voted.includes(x.id))
    // Demo holders wait for the real ones, so a person always starts the opening.
    const realDone = p.holders.every((h) => p.turned.includes(h) || people.some((x) => x.id === h))
    const holder = p.closed && s !== 'few' && s !== 'done' && realDone && people.find((x) => p.holders.includes(x.id) && !p.turned.includes(x.id))
    if (!voter && !holder) continue
    acting = true
    try {
      if (voter) await vote(g, p, crypto.getRandomValues(new Uint32Array(1))[0] % p.options.length, voter)
      else if (holder) await turn(g, p, holder)
    } catch (e) { console.warn(e) }
    acting = false
    return
  }
}
