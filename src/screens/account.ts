import { act, avatar, back, copyButton, qr, render, screen, t } from '../app'
import { h } from '../dom'
import { createGroup, exportAccount, joinGroup, myGroups, profile, readAccount, setName, useAccount, type KnownGroup } from '../store'

const field = (label: string, value = '', placeholder = '', max = 40) => {
  const input = h('input', { required: true, maxlength: max, autocomplete: 'off', placeholder, value }) as HTMLInputElement
  return { input, el: h('label', { class: 'field' }, h('span', {}, label), input) }
}
const filled = (...inputs: (HTMLInputElement | undefined)[]) => {
  const empty = inputs.find((i) => i && !i.value.trim())
  empty?.focus()
  return !empty
}
/** Asked once, the first time it is needed. This is the whole sign-up. */
const nameField = () => (profile() ? undefined : field(t().yourName))

export function newGroup() {
  const x = t(), name = field(x.groupName, '', x.groupExample, 60), who = nameField()
  return screen('light', back('#', x.back), h('form', { class: 'form', onsubmit: (e: Event) => {
    e.preventDefault()
    if (!filled(name.input, who?.input)) return
    act(e, async () => {
      if (who) setName(who.input.value.trim())
      location.hash = `#g/${await createGroup(name.input.value.trim())}`
    })
  } }, h('h1', {}, x.newGroup), name.el, who?.el, h('button', { type: 'submit', class: 'button gold' }, x.create)))
}

export function join(g: KnownGroup) {
  const x = t(), who = nameField(), people = [...g.members.values()]
  return screen('light', back('#', x.back), h('form', { class: 'form centered', onsubmit: (e: Event) => {
    e.preventDefault()
    if (!filled(who?.input)) return
    act(e, async () => {
      if (who) setName(who.input.value.trim())
      await joinGroup(g)
      render()
    })
  } },
    h('div', { class: 'faces' }, ...people.slice(0, 7).map((m) => avatar(m.id, m.name))),
    h('h1', {}, g.name), h('p', { class: 'soft' }, x.people(people.length)), who?.el,
    h('button', { type: 'submit', class: 'button gold' }, x.join)))
}

export function account() {
  const x = t(), p = profile()
  if (!p) return screen('light', back('#', x.back), h('div', { class: 'form' }, h('h1', {}, x.profile), h('p', { class: 'soft' }, x.noProfile), h('a', { class: 'button gold', href: '#new' }, x.newGroup)))
  const name = field(x.yourName, p.name)
  const move = h('section', { class: 'form' }, h('h2', {}, x.moveTitle), h('p', { class: 'soft' }, x.moveText))
  move.append(h('button', { type: 'button', class: 'button quiet', onclick: (e: Event) => {
    const link = `${location.origin}${location.pathname}#restore/${exportAccount()}`
    ;(e.currentTarget as HTMLElement).replaceWith(...(link.length < 1500 ? [h('div', { class: 'qrbox' }, qr(link))] : []), copyButton(link, 'button quiet'))
  } }, x.showLink))
  return screen('light', back('#', x.back),
    h('form', { class: 'form', onsubmit: (e: Event) => {
      e.preventDefault()
      if (filled(name.input)) { setName(name.input.value.trim()); render() }
    } }, h('h1', {}, x.profile), name.el, h('button', { type: 'submit', class: 'button gold' }, x.save)),
    move, h('p', { class: 'fine' }, x.prototype))
}

export function restore(code: string) {
  const x = t(), found = readAccount(code)
  if (!found) return screen('light', back('#', x.back), h('p', { class: 'problem' }, x.failed))
  return screen('light', back('#', x.back), h('div', { class: 'form centered' },
    avatar(found.profile!.name, found.profile!.name), h('h1', {}, x.restoreTitle(found.profile!.name)),
    profile() && profile()!.seed !== found.profile!.seed && h('p', { class: 'soft' }, x.restoreText),
    h('button', { type: 'button', class: 'button gold', onclick: () => {
      useAccount(found)
      location.replace(myGroups().length ? `#g/${myGroups()[0].id}` : '#')
    } }, x.restore)))
}
