import { act, avatar, back, copyButton, header, language, qr, render, screen, setLanguage, t } from '../app'
import { h } from '../dom'
import { chainText, LANGS, type Lang } from '../i18n'
import { GRANTS_Q3, PANELS, PANELS_SOURCE, WIND_DOWN } from '../known'
import { leaning, ticker } from './checker'
import { DEMO_NAMES } from './group'
import { addDemos, createGroup, exportAccount, joinGroup, profile, readAccount, setName, useAccount, wasIn, type KnownGroup } from '../store'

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

/** The first page a visitor sees: what this is, shown on a real question where the two sides disagreed. */
export function landing() {
  const x = t(), panels = PANELS[WIND_DOWN.title].filter(([name]) => ['ZCAP', 'Zcash Brasil', 'ZecHub'].includes(name))
  return screen(h('div', { class: 'landing' },
    h('div', { class: 'pitch' }, h('h1', {}, x.landTitle), h('p', {}, x.landText),
      h('div', { class: 'choose' }, h('a', { class: 'button dark', href: '#start' }, x.getStarted), h('a', { class: 'button clear', href: `#check/${GRANTS_Q3}` }, x.checkReal))),
    h('div', { class: 'panel' }, h('h2', { class: 'name' }, chainText(WIND_DOWN.title, language())),
      leaning([{ name: x.coinHolders, support: WIND_DOWN.support, oppose: WIND_DOWN.oppose }, ...panels.map(([name, support, oppose]) => ({ name, support, oppose })), { name: x.yourCommunity, support: 0, oppose: 0, you: true }]),
      h('p', { class: 'fine' }, x.landSource, ' ', h('a', { class: 'link', href: PANELS_SOURCE, target: '_blank', rel: 'noopener noreferrer' }, 'Shielded Labs ↗')))),
  ticker())
}

/** Sign-up and a community in one card. The secret key is made here and stays here. Signed in, it only asks for the community. */
export function start() {
  const x = t(), fresh = !profile(), who = nameField(), name = field(x.groupName, '', 60)
  name.input.placeholder = x.communityExample
  const link = h('input', { autocomplete: 'off', placeholder: x.pasteLink, 'aria-label': x.pasteLink }) as HTMLInputElement
  const enter = (e: Event, community: () => Promise<unknown>) => act(e, async () => {
    if (who) setName(who.input.value.trim())
    await community()
    if (!/^#vote/.test(location.hash)) history.replaceState(null, '', '#') // came to vote on one question: stay on it
    render()
  })
  return screen(h('div', { class: 'signin' },
    h('form', { class: 'panel form', onsubmit: (e: Event) => { e.preventDefault(); if (filled(who?.input, name.input)) enter(e, () => createGroup(name.input.value.trim())) } },
      h('h1', {}, fresh ? x.startOwn : x.newGroup), who?.el, name.el,
      h('button', { type: 'submit', class: 'button gold wide' }, x.create),
      h('button', { type: 'button', class: 'button quiet wide', onclick: (e: Event) => { if (filled(who?.input)) enter(e, async () => addDemos(await createGroup(x.demoGroup), DEMO_NAMES)) } }, x.tryDemo),
      fresh && h('p', { class: 'fine' }, x.keyNote)),
    fresh && h('details', {}, h('summary', { class: 'text' }, x.haveAccount), h('form', { class: 'panel form', onsubmit: (e: Event) => {
      e.preventDefault()
      const code = /#restore\/([\w-]+)/.exec(link.value)?.[1]
      link.setCustomValidity(code && readAccount(code) ? '' : x.badLink)
      if (link.reportValidity()) location.hash = `#restore/${code}`
    }, oninput: () => link.setCustomValidity('') }, h('p', { class: 'fine' }, x.haveAccountText), link, h('button', { type: 'submit', class: 'button quiet wide' }, x.restore)))),
  fresh && ticker())
}

export function join(g: KnownGroup) {
  const x = t(), people = [...g.members.values()], who = nameField(wasIn(g) ? [] : people.map((m) => m.name.toLowerCase()))
  return screen(h('div', { class: 'signin' }, h('form', { class: 'panel form', onsubmit: (e: Event) => {
    e.preventDefault()
    if (!filled(who?.input)) return
    act(e, async () => {
      if (who) setName(who.input.value.trim())
      await joinGroup(g)
      location.hash = '#'
    })
  } }, h('div', { class: 'faces' }, ...people.slice(0, 6).map((m) => avatar(m.id, m.name)), people.length > 6 && h('span', {}, `+${people.length - 6}`)),
  h('div', {}, h('h1', {}, g.name), h('p', { class: 'soft' }, x.joinText)), who?.el, h('button', { type: 'submit', class: 'button gold wide' }, x.join))), !profile() && ticker())
}

export function settings() {
  const x = t(), p = profile(), name = field(x.yourName, p?.name)
  const languages = h('fieldset', { class: 'field' }, h('legend', {}, x.language), h('div', { class: 'segments' }, ...(Object.keys(LANGS) as Lang[]).map((l) =>
    h('label', { lang: l }, h('input', { type: 'radio', name: 'lang', checked: l === language(), onchange: () => { setLanguage(l); document.querySelector<HTMLElement>('[name=lang]:checked')?.focus() } }), h('span', {}, LANGS[l])))))
  const move = p && h('section', { class: 'panel form' }, h('h2', { class: 'name' }, x.moveTitle), h('p', { class: 'soft' }, x.moveText),
    h('button', { type: 'button', class: 'button quiet', onclick: (e: Event) => {
      const link = `${location.origin}${location.pathname}#restore/${exportAccount()}`
      ;(e.currentTarget as HTMLElement).replaceWith(...(link.length < 1500 ? [h('div', { class: 'qrbox' }, qr(link))] : []), copyButton(link, 'button quiet'))
    } }, x.showLink))
  return screen(header(x.settings), h('div', { class: 'split even' },
    h('form', { class: 'panel form', onsubmit: (e: Event) => {
      e.preventDefault()
      if (!filled(name.input)) return
      setName(name.input.value.trim())
      render()
      const save = document.querySelector('main form [type=submit]')!
      save.textContent = t().saved
      setTimeout(() => { save.textContent = t().save }, 1500)
    } }, languages, p && name.el, p && h('p', { class: 'fine' }, x.renameNote), p && h('button', { type: 'submit', class: 'button gold' }, x.save)),
    move), h('p', { class: 'fine' }, x.prototype))
}

export function restore(code: string) {
  const x = t(), found = readAccount(code)
  if (!found) return screen(back('#', x.home), h('div', { class: 'empty' }, h('p', {}, x.badLink)))
  return screen(h('div', { class: 'signin' }, h('div', { class: 'panel form' },
    h('h1', {}, x.restoreTitle(found.profile!.name)),
    profile() && profile()!.seed !== found.profile!.seed && h('p', { class: 'soft' }, x.restoreText),
    h('button', { type: 'button', class: 'button gold', onclick: () => { useAccount(found); location.replace('#') } }, x.restore))))
}
