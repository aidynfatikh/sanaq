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

const ICONS = {
  ok: '<circle cx="10" cy="10" r="9"/><path d="m6 10.3 2.7 2.7L14 7.3"/>',
  bad: '<circle cx="10" cy="10" r="9"/><path d="m7 7 6 6m0-6-6 6"/>',
  votes: '<rect x="2.5" y="3" width="15" height="14" rx="3"/><path d="m6.5 10 2.3 2.3 4.7-4.9"/>',
  polls: '<path d="M4 16V9m6 7V4m6 12v-5"/>',
  groups: '<circle cx="7.5" cy="7" r="3"/><path d="M2 16.5c0-3 2.4-4.8 5.5-4.8s5.5 1.8 5.5 4.8M13 4.3a3 3 0 0 1 0 5.4m2 2.6c1.9.8 3 2.2 3 4.2"/>',
  zcash: '<circle cx="10" cy="10" r="7.5"/><path d="M7.3 7.2h5.4l-5.4 5.6h5.4M10 5.3v1.9m0 5.6v1.9"/>',
  settings: '<circle cx="10" cy="7" r="3.2"/><path d="M3.5 17c.3-3.3 3-5 6.5-5s6.2 1.7 6.5 5"/>',
  lock: '<rect x="4" y="9" width="12" height="8" rx="2.5"/><path class="bow" d="M6.8 9V6.5a3.2 3.2 0 0 1 6.4 0V9"/>',
  add: '<path d="M10 4v12M4 10h12"/>',
  go: '<path d="m8 5 5 5-5 5"/>',
  down: '<path d="m5 8 5 5 5-5"/>',
}
/** Inline SVG from the fixed strings above. */
export function icon(kind: keyof typeof ICONS): Element {
  const t = document.createElement('template')
  t.innerHTML = `<svg class="icon ${kind}" viewBox="0 0 20 20" aria-hidden="true">${ICONS[kind]}</svg>`
  return t.content.firstElementChild!
}
