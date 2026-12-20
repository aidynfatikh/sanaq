import { act, avatar, back, copyButton, header, language, qr, render, screen, setLanguage, t } from '../app'
import { h } from '../dom'
import { LANGS, type Lang } from '../i18n'
import { createGroup, exportAccount, joinGroup, profile, readAccount, setName, useAccount, wasIn, type KnownGroup } from '../store'

const field = (label: string, value = '', max = 40) => {
  const input = h('input', { required: true, maxlength: max, autocomplete: 'off', value }) as HTMLInputElement
  return { input, el: h('label', { class: 'field' }, h('span', {}, label), input) }
}
const filled = (...inputs: (HTMLInputElement | undefined)[]) => {
  const empty = inputs.find((i) => i && !i.value.trim())
  empty?.focus()
  return !empty
}
/** Asked once, the first time it is needed. This is the whole sign-up. */
const nameField = (taken: string[] = []) => {
  const name = profile()?.name
  return name && !taken.includes(name.toLowerCase()) ? undefined : field(t().yourName, name)
}

export function newGroup() {
  const x = t(), name = field(x.groupName, '', 60), who = nameField()
  return screen(header(x.newGroup), h('form', { class: 'form', onsubmit: (e: Event) => {
    e.preventDefault()
    if (!filled(name.input, who?.input)) return
    act(e, async () => {
      if (who) setName(who.input.value.trim())
      location.hash = `#g/${await createGroup(name.input.value.trim())}`
    })
  } }, name.el, who?.el, h('button', { type: 'submit', class: 'button gold' }, x.create)))
}

export function join(g: KnownGroup) {
  const x = t(), people = [...g.members.values()], who = nameField(wasIn(g) ? [] : people.map((m) => m.name.toLowerCase()))
  return screen(header(g.name), h('p', { class: 'meta' }, x.people(people.length)), h('form', { class: 'form', onsubmit: (e: Event) => {
    e.preventDefault()
    if (!filled(who?.input)) return
    act(e, async () => {
      if (who) setName(who.input.value.trim())
      await joinGroup(g)
      render()
    })
  } }, who?.el, h('button', { type: 'submit', class: 'button gold' }, x.join)))
}

export function settings() {
  const x = t(), p = profile(), name = field(x.yourName, p?.name)
  const languages = h('fieldset', { class: 'field' }, h('legend', {}, x.language), h('div', { class: 'segments' }, ...(Object.keys(LANGS) as Lang[]).map((l) =>
    h('label', { lang: l }, h('input', { type: 'radio', name: 'lang', checked: l === language(), onchange: () => { setLanguage(l); document.querySelector<HTMLElement>('[name=lang]:checked')?.focus() } }), h('span', {}, LANGS[l])))))
  const move = p && h('section', { class: 'form' }, h('h2', {}, x.moveTitle), h('p', { class: 'soft' }, x.moveText),
    h('button', { type: 'button', class: 'button quiet', onclick: (e: Event) => {
      const link = `${location.origin}${location.pathname}#restore/${exportAccount()}`
      ;(e.currentTarget as HTMLElement).replaceWith(...(link.length < 1500 ? [h('div', { class: 'qrbox' }, qr(link))] : []), copyButton(link, 'button quiet'))
    } }, x.showLink))
  return screen(header(x.settings),
    h('form', { class: 'form', onsubmit: (e: Event) => {
      e.preventDefault()
      if (!filled(name.input)) return
      setName(name.input.value.trim())
      render()
      const save = document.querySelector('main form [type=submit]')!
      save.textContent = t().saved
      setTimeout(() => { save.textContent = t().save }, 1500)
    } }, languages, p && name.el, p && h('p', { class: 'fine' }, x.renameNote), p && h('button', { type: 'submit', class: 'button gold' }, x.save)),
    move, h('p', { class: 'fine' }, x.prototype))
}

export function restore(code: string) {
  const x = t(), found = readAccount(code)
  if (!found) return screen(back('#', x.votesTitle), h('div', { class: 'empty' }, h('p', {}, x.badLink)))
  return screen(header(x.restoreTitle(found.profile!.name)), h('div', { class: 'form' },
    avatar(found.profile!.name, found.profile!.name),
    profile() && profile()!.seed !== found.profile!.seed && h('p', { class: 'soft' }, x.restoreText),
    h('button', { type: 'button', class: 'button gold', onclick: () => { useAccount(found); location.replace('#') } }, x.restore)))
}
