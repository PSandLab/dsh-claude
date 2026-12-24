import { buildElement } from '@dsh-claude-style/engine/dom'
import { SESSION_ROW_SELECTOR, SETTINGS_BUTTON_SELECTOR, SIDEBAR_NEW_SESSION_SELECTOR, MODEL_SLOT_SELECTOR } from '@dsh-claude-style/contracts/dom'
import { LIVELINESS_CALM, LIVELINESS_LIVELY, LIVELINESS_PARTY } from '../../constants'
import { savePrefs } from '../../core/prefs'
import { copy } from './copy'
import { tween } from './tween'

interface Command {
  name: string
  run: () => void
}

/** ⌘/Ctrl+K: jump to a conversation or run a command. */
export function installPalette(extra: () => Command[]) {
  let root: HTMLElement | null = null
  let commands: Command[] = []
  let shown: Command[] = []
  let at = 0

  const press = (selector: string) => () => document.querySelector<HTMLElement>(selector)?.click()
  function gather(): Command[] {
    const chats = [...document.querySelectorAll<HTMLElement>(SESSION_ROW_SELECTOR)].map((row) => ({
      name: row.querySelector('[data-dsh-claude-part~="row-title"]')?.textContent ?? '',
      run: () => row.click(),
    }))
    return [
      { name: copy('newChat'), run: press(SIDEBAR_NEW_SESSION_SELECTOR) },
      { name: copy('pickModel'), run: press(`${MODEL_SLOT_SELECTOR} button`) },
      { name: copy('openSettings'), run: press(SETTINGS_BUTTON_SELECTOR) },
      ...extra(),
      ...([[LIVELINESS_CALM, 'livelinessCalm'], [LIVELINESS_LIVELY, 'livelinessLively'], [LIVELINESS_PARTY, 'livelinessParty']] as const)
        .map(([level, label]) => ({ name: `${copy('livelinessTitle')}: ${copy(label)}`, run: () => void savePrefs({ liveliness: level }) })),
      ...chats,
    ].filter((command) => command.name !== '')
  }
  function close() {
    root?.remove()
    root = null
  }
  function choose(index: number) {
    const command = shown[index]
    close()
    command?.run()
  }
  function light() {
    const list = root?.querySelector('ul')
    const pill = root?.querySelector<HTMLElement>('.dsh-claude-lively-pick')
    const row = list?.children[at] as HTMLElement | undefined
    for (const [index, item] of [...list?.children ?? []].entries()) item.setAttribute('aria-selected', String(index === at))
    if (pill === null || pill === undefined) return
    pill.hidden = row === undefined
    if (row === undefined) return
    row.scrollIntoView({ block: 'nearest' })
    pill.style.translate = `0 ${row.offsetTop - (list?.scrollTop ?? 0)}px`
    pill.style.height = `${row.offsetHeight}px`
  }
  function filter(query: string) {
    const list = root?.querySelector('ul')
    if (list === null || list === undefined) return
    shown = commands.filter((command) => command.name.toLowerCase().includes(query.toLowerCase()))
    list.replaceChildren(...shown.map((command, index) => {
      const item = buildElement('li', '', command.name)
      item.setAttribute('role', 'option')
      item.addEventListener('pointerenter', () => {
        at = index
        light()
      })
      item.addEventListener('click', () => choose(index))
      return item
    }))
    at = 0
    light()
  }
  function open() {
    commands = gather()
    root = buildElement('div', 'dsh-claude-lively-palette')
    const box = buildElement('div')
    box.setAttribute('role', 'dialog')
    box.setAttribute('aria-label', copy('palette'))
    const input = buildElement('input')
    input.placeholder = copy('palette')
    input.addEventListener('input', () => filter(input.value))
    const wrap = buildElement('div')
    const pill = buildElement('i', 'dsh-claude-lively-pick')
    const list = buildElement('ul')
    list.setAttribute('role', 'listbox')
    list.addEventListener('scroll', light)
    wrap.append(pill, list)
    box.append(input, wrap)
    root.appendChild(box)
    root.addEventListener('pointerdown', (event) => { if (event.target === root) close() })
    document.body.appendChild(root)
    filter('')
    input.focus()
    tween(box, [{ opacity: 0, scale: '0.94', translate: '0 -10px' }, { opacity: 1, scale: '1', translate: '0 0' }])
  }
  function onKey(event: KeyboardEvent) {
    if ((event.ctrlKey || event.metaKey) && !event.shiftKey && !event.altKey && event.key.toLowerCase() === 'k') {
      event.preventDefault()
      event.stopPropagation()
      if (root === null) open()
      else close()
      return
    }
    if (root === null || event.isComposing) return
    if (event.key === 'Escape') close()
    else if (event.key === 'Enter') choose(at)
    else if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      at = (at + (event.key === 'ArrowDown' ? 1 : -1) + shown.length) % Math.max(1, shown.length)
      light()
    } else return
    event.preventDefault()
    event.stopPropagation()
  }
  window.addEventListener('keydown', onKey, true)
  return () => {
    close()
    window.removeEventListener('keydown', onKey, true)
  }
}
