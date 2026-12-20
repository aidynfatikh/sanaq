import { describe, expect, it } from 'vitest'
import { addUp, ballotOk, ballotSet, count, identity, isOver, makeBallot, makeMember, makePoll, memberOk, newId, newSeed, pollOk, tryToOpen, turnKey } from '../src/ballot'
import { pollId, toSign, type PollData } from '../src/records'
import { decodePoint, encodePoint, fromB64, G, toB64 } from '../src/verify'

const group = newId()
function setup(choices: number[], options = ['Mon', 'Wed', 'Fri']) {
  const people = Array.from({ length: Math.max(3, choices.length) }, () => identity(newSeed(), group))
  const list = people.map((p, i) => makeMember(p, group, `P${i}`, false)), members = new Map(list.map((m) => [m.id, m]))
  const poll = makePoll(people[0], group, { question: 'When?', options, holders: list.slice(0, 3), voters: list.map((m) => m.id), ends: 2e9 })
  const ballots = choices.map((c, i) => makeBallot(people[i], poll, c))
  const data = (): PollData => ({ ballots, parts: people.slice(0, 3).map((p) => turnKey(p, poll, ballots, members)) })
  return { people, members, poll, ballots, data }
}
const addOne = (b64: string, at: number) => { const raw = fromB64(b64); raw.set(encodePoint(decodePoint(raw.subarray(at, at + 32)).add(G)), at); return toB64(raw) }

describe('group votes', () => {
  it.each([[[0, 2, 2, 1, 2], [1, 1, 3]], [[1, 1, 1], [0, 3, 0]]])('counts %j', (choices, totals) => {
    const s = setup(choices)
    expect(s.members.size).toBeGreaterThan(2)
    expect([...s.members.values()].every((m) => memberOk(group, m)) && pollOk(s.poll, s.members)).toBe(true)
    expect(count(s.poll, s.data(), s.members)).toMatchObject({ ok: true, totals, skipped: 0 })
  })
  it('opens a single vote only with all three keys', () => {
    const { people, ballots } = setup([0, 1, 2]), keys = people.map((p) => p.key), box = ballots[0].boxes[0].box
    for (const some of [[keys[0]], [keys[1]], keys.slice(0, 2), keys.slice(1)]) expect(tryToOpen(box, some)).toBeUndefined()
    expect(tryToOpen(box, keys)).toBe(1)
  })
  it('needs every key, turned honestly', () => {
    const s = setup([0, 1, 2]), d = s.data()
    expect(count(s.poll, { ...d, parts: d.parts.slice(1) }, s.members).ok).toBe(false)
    const lie = structuredClone(d); lie.parts[0].parts[0].part = addOne(lie.parts[0].parts[0].part, 0)
    expect(count(s.poll, lie, s.members).ok).toBe(false)
  })
  it('catches a removed vote', () => {
    const s = setup([0, 1, 2]), d = s.data()
    expect(count(s.poll, { ...d, ballots: d.ballots.slice(1) }, s.members).ok).toBe(false)
  })
  it('refuses two votes, outsiders, stolen votes and changed votes', () => {
    const s = setup([0, 1, 2]), outsider = identity(newSeed(), group)
    const extra = [makeBallot(s.people[0], s.poll, 2), makeBallot(outsider, s.poll, 2), { ...s.ballots[0], member: outsider.id }]
    expect(addUp(s.poll, [...s.ballots, ...extra], s.members).valid).toHaveLength(3)
    const heavy = structuredClone(s.ballots[0]); heavy.boxes[1].box = addOne(heavy.boxes[1].box, 32)
    expect(ballotOk(s.poll, heavy)).toBe(false)
  })
  it('refuses a ballot for two options or none, even when signed', () => {
    const s = setup([0, 1]), me = s.people[0]
    const other = makeBallot(me, s.poll, 1)
    const resigned = (boxes: typeof other.boxes) => { const b = { member: me.id, boxes, sum: other.sum }; return { ...b, sig: me.sign(toSign.ballot(s.poll.id, b)) } }
    expect(ballotOk(s.poll, resigned(other.boxes))).toBe(true)
    expect(ballotOk(s.poll, resigned([s.ballots[0].boxes[0], other.boxes[1], other.boxes[2]]))).toBe(false) // a 1 in two boxes
    expect(ballotOk(s.poll, resigned([other.boxes[0], s.ballots[0].boxes[1], other.boxes[2]]))).toBe(false) // a 1 in none
  })
  it('refuses a changed question and swapped keys', () => {
    const { poll, members } = setup([0, 1])
    expect(pollOk({ ...poll, question: 'Who?' }, members)).toBe(false)
    expect(pollOk({ ...poll, keys: [...poll.keys].reverse() }, members)).toBe(false)
  })
  it('refuses a member whose key is not their own', () => {
    const [a, b] = [0, 1].map(() => makeMember(identity(newSeed(), group), group, 'A', false))
    expect(memberOk(group, { ...a, key: b.key, proof: b.proof })).toBe(false)
    expect(memberOk(newId(), a)).toBe(false)
  })
  it.each([[[0]], [[0, 1]]])('refuses to open %j: too few votes to hide in', (choices) => {
    const s = setup(choices)
    expect(() => turnKey(s.people[0], { ...s.poll, ends: 1 }, s.ballots, s.members)).toThrow('few')
  })
  it('counts only the members the vote started with', () => {
    const s = setup([0, 1, 2]), late = identity(newSeed(), group)
    s.members.set(late.id, makeMember(late, group, 'Late', false))
    expect(addUp(s.poll, [...s.ballots, makeBallot(late, s.poll, 2)], s.members).valid).toHaveLength(3)
    expect(pollOk({ ...s.poll, voters: [...s.poll.voters!, late.id] }, s.members)).toBe(false)
  })
  it('stops a server from singling out a vote by hiding the others', () => {
    const s = setup([0, 1, 2, 0, 1]), voted = s.people.map((p) => p.id)
    expect(() => turnKey(s.people[0], s.poll, s.ballots.slice(0, 3), s.members, voted)).toThrow('missing')
    const broken = [...s.ballots.slice(0, 4), { ...s.ballots[4], sig: s.ballots[3].sig }]
    expect(() => turnKey(s.people[0], s.poll, broken, s.members, voted)).toThrow('missing')
    expect(() => turnKey(s.people[0], s.poll, s.ballots, s.members, voted)).not.toThrow()
  })
  it('tells two sets of votes apart, but not two orders', () => {
    const { ballots } = setup([0, 1, 2])
    expect(ballotSet([...ballots].reverse())).toBe(ballotSet(ballots))
    expect(ballotSet(ballots.slice(1))).not.toBe(ballotSet(ballots))
  })
  it('is over only at the deadline or once everyone has voted, whoever asks', () => {
    const { poll } = setup([0, 1, 2, 0]), all = poll.voters!
    expect([isOver(poll, [], 1e9), isOver(poll, all.slice(1), 1e9), isOver(poll, all, 1e9), isOver(poll, [], 2e9)]).toEqual([false, false, true, true])
  })
  it('won’t open a result while a voter is missing before the deadline', () => {
    const s = setup([0, 1, 2, 0])
    expect(() => turnKey(s.people[0], s.poll, s.ballots.slice(0, 3), s.members)).toThrow('early')
    expect(turnKey(s.people[0], { ...s.poll, ends: 1 }, s.ballots.slice(0, 3), s.members).parts).toHaveLength(3)
  })
  it('won’t open a second sum when the server hides a member', () => {
    const s = setup([0, 1, 1, 0, 0]), hidden = new Map([...s.members].slice(0, 4))
    expect(turnKey(s.people[0], s.poll, s.ballots, s.members).parts).toHaveLength(3)
    expect(() => turnKey(s.people[0], s.poll, s.ballots, hidden)).toThrow('missing')
    expect(() => turnKey(s.people[0], { ...s.poll, ends: 1 }, s.ballots.slice(0, 4), hidden)).toThrow('missing')
    expect(pollOk(s.poll, s.members) && !pollOk(s.poll, hidden)).toBe(true)
  })
  it('treats a ballot damaged on the way as a different set of votes', () => {
    const { ballots } = setup([0, 1, 1, 0]), [a, ...rest] = ballots
    const damaged = [{ ...a, boxes: [a.boxes[1], a.boxes[0], a.boxes[2]] }, { ...a, sum: rest[0].sum }, { ...a, boxes: a.boxes.map((b) => ({ ...b, proof: rest[0].boxes[0].proof })) }]
    expect(ballotSet([...rest, a])).toBe(ballotSet(ballots))
    for (const d of damaged) expect(ballotSet([d, ...rest])).not.toBe(ballotSet(ballots))
  })
  it('won’t lock a vote for an option that doesn’t exist', () => {
    const s = setup([0])
    for (const bad of [-1, 3, undefined as unknown as number]) expect(() => makeBallot(s.people[0], s.poll, bad)).toThrow()
  })
  it('notices any change to a poll after it was signed', () => {
    const { people, members, poll } = setup([0, 1, 2]), evil = makeMember(identity(newSeed(), group), group, 'E', false)
    const changes = [{ question: 'Who?' }, { options: [...poll.options].reverse() }, { keys: poll.keys.map(() => evil.key) }, { voters: poll.voters!.slice(1) }, { ends: 1 }, { about: { vote: 'a', question: 1 } }, { creator: people[1].id }]
    for (const c of changes) expect(pollId({ ...poll, ...c })).not.toBe(poll.id)
    expect(pollOk({ ...poll, options: [...poll.options].reverse() }, members)).toBe(false)
  })
  it('lets a voter find their exact ballot in the count', () => {
    const s = setup([0, 1, 2]), r = count(s.poll, s.data(), s.members)
    expect(r.counted.get(s.people[1].id)).toBe(s.ballots[1].sig)
  })
  it('gives one person unrelated keys in each group', () => {
    const seed = newSeed()
    expect(identity(seed, group).id).not.toBe(identity(seed, newId()).id)
  })
})
