// Adds up encrypted votes without opening them.
import { decodePoint, encodePoint, Pallas } from './verify'

self.onmessage = ({ data }: MessageEvent<{ options: Uint8Array; boxes: Uint8Array }>) => {
  const sums = new Map<number, [InstanceType<typeof Pallas>, InstanceType<typeof Pallas>]>()
  for (let i = 0; i < data.options.length; i++) {
    const [a, b] = sums.get(data.options[i]) ?? [Pallas.ZERO, Pallas.ZERO], box = data.boxes.subarray(i * 64, i * 64 + 64)
    sums.set(data.options[i], [a.add(decodePoint(box.subarray(0, 32))), b.add(decodePoint(box.subarray(32)))])
    if (i % 50 === 49) self.postMessage({ added: 50 })
  }
  self.postMessage({ added: data.options.length % 50, sums: [...sums].map(([option, [a, b]]) => ({ option, a: encodePoint(a), b: encodePoint(b) })) })
}
