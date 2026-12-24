import { buildElement } from '@dsh-claude-style/engine/dom'
import { SESSION_ROW_SELECTOR, SETTINGS_BUTTON_SELECTOR, SIDEBAR_NEW_SESSION_SELECTOR, MODEL_SLOT_SELECTOR } from '@dsh-claude-style/contracts/dom'
import { LIVELINESS_CALM, LIVELINESS_LIVELY, LIVELINESS_PARTY } from '../../constants'
import { savePrefs } from '../../core/prefs'
import { copy } from './copy'
import { recall, remember } from './store'
import { tween } from './tween'

interface Command {
  name: string
  run: () => void
}

/** ⌘/Ctrl+K: jump to a conversation or run a command. */
export function installPalette(extra: () => Command[]) {
  let previous: HTMLElement | null = null
  let root: HTMLElement | null = null
  let commands: Command[] = []
  let shown: Command[] = []
  let at = 0
  const paper = 'dsh-claude-lively-paper'
  document.body.classList.toggle(paper, recall<boolean>('paper', false) === true)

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
      {
        name: copy(document.body.classList.contains(paper) ? 'paperOff' : 'paperOn'),
        run: () => remember('paper', document.body.classList.toggle(paper)),
      },
      ...([[LIVELINESS_CALM, 'livelinessCalm'], [LIVELINESS_LIVELY, 'livelinessLively'], [LIVELINESS_PARTY, 'livelinessParty']] as const)
        .map(([level, label]) => ({ name: `${copy('livelinessTitle')}: ${copy(label)}`, run: () => void savePrefs({ liveliness: level }) })),
      ...chats,
    ].filter((command) => command.name !== '')
  }
  function close() {
    root?.remove()
    root = null
    previous?.focus({ preventScroll: true })
    previous = null
    commands = []
    shown = []
  }
  function choose(index: number) {
    const command = shown[index]
    if (!command) return
    close()
    command?.run()
  }
  function light(reveal = true) {
    const list = root?.querySelector('ul')
    const pill = root?.querySelector<HTMLElement>('.dsh-claude-lively-pick')
    const row = list?.children[at] as HTMLElement | undefined
    for (const [index, item] of [...list?.children ?? []].entries()) item.setAttribute('aria-selected', String(index === at))
    if (pill === null || pill === undefined) return
    pill.hidden = row === undefined
    const input = root?.querySelector('input')
    if (row === undefined) {
      input?.removeAttribute('aria-activedescendant')
      return
    }
    input?.setAttribute('aria-activedescendant', row.id)
    if (reveal) row.scrollIntoView({ block: 'nearest' })
    pill.style.translate = `0 ${row.offsetTop - (list?.scrollTop ?? 0)}px`
    pill.style.height = `${row.offsetHeight}px`
  }
  function filter(query: string) {
    const list = root?.querySelector('ul')
    if (list === null || list === undefined) return
    shown = commands.filter((command) => command.name.toLowerCase().includes(query.toLowerCase()))
    list.replaceChildren(...shown.map((command, index) => {
      const item = buildElement('li', '', command.name)
      item.id = 'dsh-claude-command-' + index
      item.setAttribute('role', 'option')
      item.addEventListener('pointerenter', () => {
        at = index
        light()
      })
      item.addEventListener('click', () => choose(index))
      return item
    }))
    const empty = root?.querySelector<HTMLElement>('p')
    if (empty) empty.hidden = shown.length > 0
    at = 0
    light()
  }
  function open() {
    previous = document.activeElement instanceof HTMLElement ? document.activeElement : null
    commands = gather()
    root = buildElement('div', 'dsh-claude-lively-palette')
    const box = buildElement('div')
    box.setAttribute('role', 'dialog')
    box.setAttribute('aria-label', copy('palette'))
    const input = buildElement('input')
    input.setAttribute('role', 'combobox')
    input.setAttribute('aria-expanded', 'true')
    input.setAttribute('aria-label', copy('palette'))
    input.placeholder = copy('palette')
    input.addEventListener('input', () => filter(input.value))
    const wrap = buildElement('div')
    const pill = buildElement('i', 'dsh-claude-lively-pick')
    const list = buildElement('ul')
    list.setAttribute('role', 'listbox')
    list.id = 'dsh-claude-command-list'
    input.setAttribute('aria-controls', list.id)
    list.addEventListener('scroll', () => light(false))
    wrap.append(pill, list)
    const empty = buildElement('p', '', copy('noCommands'))
    empty.setAttribute('role', 'status')
    const keys = buildElement('footer')
    for (const [key, label] of [['↑ ↓', 'movePick'], ['↵', 'runPick'], ['Esc', 'closePick']] as const) {
      keys.append(buildElement('kbd', '', key), copy(label))
    }
    box.append(input, wrap, empty, keys)
    root.appendChild(box)
    root.addEventListener('pointerdown', (event) => { if (event.target === root) close() })
    document.body.appendChild(root)
    filter('')
    input.focus()
    tween(box, [{ opacity: 0, scale: '0.98', translate: '0 -10px' }, { opacity: 1, scale: '1', translate: '0 0' }])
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
    if (event.key === 'Escape' || event.key === 'Tab') close()
    else if (event.key === 'Enter') choose(at)
    else if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      at = (at + (event.key === 'ArrowDown' ? 1 : -1) + shown.length) % Math.max(1, shown.length)
      const key = root.querySelector('kbd')
      if (key) tween(key, [{ translate: '0 2px', scale: '.94' }, { translate: '0 0', scale: '1' }], '--dsh-claude-duration-open')
      light()
    } else return
    event.preventDefault()
    event.stopPropagation()
  }
  window.addEventListener('keydown', onKey, true)
  return () => {
    close()
    document.body.classList.remove(paper)
    window.removeEventListener('keydown', onKey, true)
  }
}
