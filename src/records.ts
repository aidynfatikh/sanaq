// The records members sign and the server stores. Shared by the app and the server, so both agree on every byte.
import { blake2b } from '@noble/hashes/blake2.js'

export const HOLDERS = 3
export const MAX_MEMBERS = 100
/** The shortest poll, in seconds. */
export const MIN_TIME = 1800
/** Per community: running at the same time, and altogether. */
export const MAX_EVER = 1000
export const MAX_POLLS = 100
/** Fewer votes than this are never opened: the total would give people away. */
export const MIN_VOTES = 3

export interface Member { id: string; name: string; key: string; proof: string; demo: boolean; sig: string }
export interface PollDef { id: string; group: string; question: string; options: string[]; holders: string[]; keys: string[]; ends: number; creator: string; nonce: string; sig: string
  /** Who may vote, fixed when the vote starts. */
  voters: string[]
  /** The real Zcash question this vote is about. */
  about?: { vote: string; question: number }
}
export interface Box { box: string; proof: string }
export interface Ballot { member: string; boxes: Box[]; sum: string; sig: string }
export interface Part { member: string; parts: { part: string; proof: string }[]; sig: string }
/** A vote as the server lists it. Locked votes are only included once it is closed. */
export interface Poll extends PollDef { closed: boolean; voted: string[]; turned: string[] }
export interface PollData { ballots: Ballot[]; parts: Part[] }
export interface Group { id: string; name: string; members: Member[]; polls: Poll[] }

const hex = (b: Uint8Array) => Array.from(b, (x) => x.toString(16).padStart(2, '0')).join('')
const line = (...fields: unknown[]) => JSON.stringify(['sanaq-v3', ...fields])

/** A vote's id is a fingerprint of everything in it, so nothing can be changed later without the id changing too. */
export const pollId = (p: Omit<PollDef, 'id' | 'sig'>) =>
  hex(blake2b(new TextEncoder().encode(line('poll', p.group, p.question, p.options, p.holders, p.keys, p.ends, p.creator, p.nonce,
    p.voters, p.about ? [p.about.vote, p.about.question] : null)), { dkLen: 16 }))

export const toSign = {
  member: (group: string, m: Omit<Member, 'sig' | 'proof'>) => line('member', group, m.id, m.name, m.key, m.demo),
  poll: (id: string) => line('start', id),
  ballot: (poll: string, b: Omit<Ballot, 'sig'>) => line('ballot', poll, b.member, b.boxes.map((x) => [x.box, x.proof]), b.sum),
  part: (poll: string, p: Omit<Part, 'sig'>) => line('part', poll, p.member, p.parts.map((x) => [x.part, x.proof])),
}
