// Reads single encrypted votes of the Zcash vote chain: from the collected file, and from the chain's own blocks.

const hex = (b: Uint8Array) => Array.from(b, (x) => x.toString(16).padStart(2, '0')).join('')

/** One encrypted vote as it appears on the chain. `box` holds both points of the ciphertext. */
export interface ChainVote { vote: string; question: number; option: number; nullifier: Uint8Array; box: Uint8Array }

/** Reads a "reveal share" transaction: one tag byte, then a protobuf message. Undefined for any other transaction. */
export function readVote(raw: Uint8Array): ChainVote | undefined {
  if (raw[0] !== 4) return undefined
  let at = 1
  const bytes = new Map<number, Uint8Array>(), numbers = new Map<number, number>()
  const varint = () => {
    for (let n = 0, scale = 1; at < raw.length; scale *= 128) {
      const b = raw[at++]
      n += (b & 127) * scale
      if (b < 128) return n
    }
    throw new Error('cut short')
  }
  try {
    while (at < raw.length) {
      const key = varint(), field = Math.floor(key / 8)
      if (key % 8 === 2) { const size = varint(); bytes.set(field, raw.subarray(at, at += size)) }
      else if (key % 8 === 0) numbers.set(field, varint())
      else return undefined
    }
  } catch { return undefined }
  const nullifier = bytes.get(1), box = bytes.get(2), vote = bytes.get(6)
  if (at !== raw.length || nullifier?.length !== 32 || box?.length !== 64 || vote?.length !== 32) return undefined
  return { vote: hex(vote), question: numbers.get(3) ?? 0, option: numbers.get(4) ?? 0, nullifier, box }
}

/** A collected vote and the block it came from. */
export interface Sealed { option: number; height: number; nullifier: Uint8Array; box: Uint8Array }
const SIZE = 101

/** Reads the file written by scripts/collect-votes.ts. */
export function readFile(file: Uint8Array): Sealed[] {
  const view = new DataView(file.buffer, file.byteOffset, file.byteLength), count = view.getUint32(0)
  if (file.length !== 4 + count * SIZE) throw new Error('damaged file')
  return Array.from({ length: count }, (_, i) => {
    const at = 4 + i * SIZE
    return { option: file[at], height: view.getUint32(at + 1), nullifier: file.subarray(at + 5, at + 37), box: file.subarray(at + 37, at + SIZE) }
  })
}
