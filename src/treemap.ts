export interface Rect { x: number; y: number; w: number; h: number }

/** Squarified treemap: fills a w × h box with one rectangle per value, kept close to square. Values must be sorted, largest first. */
export function treemap(values: number[], w: number, h: number): Rect[] {
  const scale = (w * h) / values.reduce((a, b) => a + b, 0)
  const areas = values.map((v) => v * scale)
  const out: Rect[] = []
  const free = { x: 0, y: 0, w, h }
  const worst = (row: number[], side: number) => {
    const sum = row.reduce((a, b) => a + b, 0)
    return Math.max((side * side * row[0]) / (sum * sum), (sum * sum) / (side * side * row[row.length - 1]))
  }
  for (let i = 0; i < areas.length;) {
    const side = Math.min(free.w, free.h)
    let n = 1
    while (i + n < areas.length && worst(areas.slice(i, i + n + 1), side) <= worst(areas.slice(i, i + n), side)) n++
    const row = areas.slice(i, i + n), depth = row.reduce((a, b) => a + b, 0) / side
    let at = 0
    for (const area of row) {
      const length = area / depth
      out.push(free.w >= free.h ? { x: free.x, y: free.y + at, w: depth, h: length } : { x: free.x + at, y: free.y, w: length, h: depth })
      at += length
    }
    if (free.w >= free.h) { free.x += depth; free.w -= depth } else { free.y += depth; free.h -= depth }
    i += n
  }
  return out
}
