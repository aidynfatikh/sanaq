// ---- small DOM helper: text is always set as text, never as HTML ----

export type Child = Node | string | false | undefined
export function h(tag: string, props: Record<string, unknown> = {}, ...children: Child[]): HTMLElement {
  const el = document.createElement(tag)
  for (const [k, v] of Object.entries(props)) {
    if (v === undefined || v === false) continue
    if (k.startsWith('on')) el.addEventListener(k.slice(2), v as EventListener)
    else if (k === 'style') el.style.cssText = String(v)
    else el.setAttribute(k, v === true ? '' : String(v))
  }
  el.append(...children.filter((c): c is Node | string => !!c))
  return el
}

export function lock(): Element {
  const t = document.createElement('template')
  t.innerHTML = '<svg class="lock" viewBox="0 0 20 20" aria-hidden="true"><path d="M6.5 9V6.5a3.5 3.5 0 0 1 7 0V9"/><rect x="4" y="9" width="12" height="8.5" rx="2.5"/></svg>'
  return t.content.firstElementChild!
}

export function icon(kind: 'ok' | 'bad'): Element {
  const t = document.createElement('template')
  t.innerHTML = `<svg class="icon ${kind}" viewBox="0 0 20 20" aria-hidden="true"><circle cx="10" cy="10" r="10"/><path d="${kind === 'ok' ? 'm5.8 10.3 2.9 2.9 5.5-6' : 'm6.8 6.8 6.4 6.4m0-6.4-6.4 6.4'}"/></svg>`
  return t.content.firstElementChild!
}

/** Inline SVG from a fixed string in this codebase. Never pass it outside data. */
export function svg(markup: string): Element {
  const t = document.createElement('template')
  t.innerHTML = markup
  return t.content.firstElementChild!
}

/** An envelope: open while empty, sealed once a vote is inside. */
export const envelope = (sealed: boolean) => svg(`<svg class="envelope${sealed ? ' sealed' : ''}" viewBox="0 0 64 48" aria-hidden="true">
  <rect class="paper" x="2" y="6" width="60" height="40" rx="6"/><path class="flap" d="M4 10 32 31 60 10"/><circle class="seal" cx="32" cy="29" r="9"/><path class="tick" d="m28 29.3 3 3 5.5-6"/></svg>`)

/** An operator's key: an empty slot, in place, or turned. */
export const keyIcon = (state: 'none' | 'in' | 'turned') => svg(`<svg class="key ${state}" viewBox="0 0 48 48" aria-hidden="true">
  <g><circle cx="24" cy="13" r="9"/><circle class="hole" cx="24" cy="13" r="3"/><path d="M24 22v21m0-5h8m-8-7h6"/></g></svg>`)
