import { observeMatches, observeSize, subscribeMutations } from '@dsh-claude-style/engine/bus'
import { buildElement, closestFrom, setAttributeIfChanged } from '@dsh-claude-style/engine/dom'
import {
  COMPOSER_CARD_SELECTOR, COMPOSER_FILE_INPUT_SELECTOR, COMPOSER_INPUT_SELECTOR, COMPOSER_TRAILING_SELECTOR, MODEL_SLOT_SELECTOR,
} from '@dsh-claude-style/contracts/dom'
import { LIVELY_MODE_ATTR, LIVELY_TYPING_ATTR, MASCOT_HIT_SELECTORS } from '../../constants'
import { copy } from './copy'
import { typeInto } from './input-fx'
import { animates } from './level'
import { tween } from './tween'

/** A paste longer than this becomes an attached file. */
const PASTE_LINES = 15
/** How long the undo note and the typing mark linger. */
const NOTE_MS = 7000
const TYPING_MS = 1200

/** Hand files to the composer's own picker, so the host keeps its upload rules. */
export function attach(card: Element, files: readonly File[]) {
  const picker = card.querySelector<HTMLInputElement>(COMPOSER_FILE_INPUT_SELECTOR)
  if (picker === null) return false
  const data = new DataTransfer()
  for (const file of files) data.items.add(file)
  picker.files = data.files
  picker.dispatchEvent(new Event('change', { bubbles: true }))
  return true
}

/** Send button morph, spring resize, paste-to-file, effort rim, typing mark and feeding the mascot a file. */
export function installComposerEffects() {
  let height = 0
  let note: HTMLElement | null = null
  let noteTimer = 0
  let typingTimer = 0
  let passThrough = false
  let unwatch: (() => void) | null = null
  function onSize(entries: ResizeObserverEntry[]) {
    for (const entry of entries) {
      const card = entry.target as HTMLElement
      const next = card.offsetHeight
      // Animate the displacement without resizing the observed box inside the
      // observer. The editor keeps its natural height and caret coordinates.
      if (height && next && height !== next) {
        const shift = Math.max(-12, Math.min(12, next - height))
        const prior = card.getAnimations().find(run => run.id === 'lively-resize')
        prior?.cancel()
        const run = tween(card, [{ translate: `0 ${shift}px` }, { translate: '0 0' }], '--dsh-claude-duration-open', '--dsh-claude-ease-settle')
        if (run) run.id = 'lively-resize'
      }
      height = next
    }
  }

  const cards = observeMatches<HTMLElement>(COMPOSER_CARD_SELECTOR, () => watch())
  function watch() {
    unwatch?.()
    height = 0
    const card = cards.all()[0]
    unwatch = card === undefined ? null : observeSize(card, onSize)
    paintMode()
  }

  const trailing = observeMatches<HTMLElement>(COMPOSER_TRAILING_SELECTOR, () => dress())
  let watched: HTMLElement | null = null
  let stopWatching: (() => void) | null = null
  function dress() {
    const buttons = trailing.all()[0]?.querySelectorAll('button')
    const send = buttons === undefined ? null : buttons[buttons.length - 1] ?? null
    if (send === watched || send === null) return
    stopWatching?.()
    watched = send
    send.classList.add('dsh-claude-lively-send')
    stopWatching = subscribeMutations(send, { subtree: true, childList: true, attributes: true, attributeFilter: ['aria-label', 'disabled', 'd'] }, (records) => {
      tween(send, [{ scale: '0.6', rotate: '-60deg' }, { scale: '1', rotate: '0deg' }])
      if (records.some((record) => record.attributeName === 'disabled') && !send.disabled) tween(send, [{ scale: '0.8' }, { scale: '1.12' }, { scale: '1' }])
    })
  }

  const slots = observeMatches<HTMLElement>(MODEL_SLOT_SELECTOR, () => paintMode())
  /** The rim takes a cooler or warmer hue with the reasoning effort named on the model button. */
  function paintMode() {
    const title = slots.all()[0]?.querySelector('button')?.title ?? ''
    const effort = title.split('·').at(-1)?.trim().toLowerCase() ?? ''
    const mode = /max|x-?high|极/.test(effort) ? 'max' : /high|高/.test(effort) ? 'high' : 'plain'
    setAttributeIfChanged(document.body, LIVELY_MODE_ATTR, mode)
  }
  const models = subscribeMutations(document.body, { subtree: true, attributes: true, attributeFilter: ['title'] }, () => paintMode())
  watch()
  dress()

  function hideNote() {
    window.clearTimeout(noteTimer)
    note?.remove()
    note = null
  }
  function offerUndo(card: HTMLElement, input: HTMLElement, text: string, lines: number) {
    hideNote()
    const box = card.getBoundingClientRect()
    note = buildElement('div', 'dsh-claude-lively-undo')
    note.appendChild(buildElement('span', '', copy('pasted', { count: String(lines) })))
    const undo = buildElement('button', '', copy('pasteInline'))
    undo.type = 'button'
    undo.addEventListener('click', () => {
      passThrough = true
      typeInto(input, text)
      passThrough = false
      hideNote()
    })
    note.title = text.split('\n').slice(0, 8).join('\n')
    note.appendChild(undo)
    note.style.left = `${box.left + 12}px`
    note.style.top = `${box.top - 34}px`
    document.body.appendChild(note)
    noteTimer = window.setTimeout(hideNote, NOTE_MS)
  }
  function onPaste(event: ClipboardEvent) {
    if (passThrough || !animates() || !event.isTrusted) return
    const input = closestFrom(event.target, COMPOSER_INPUT_SELECTOR)
    const card = input?.closest<HTMLElement>(COMPOSER_CARD_SELECTOR) ?? null
    const text = event.clipboardData?.getData('text/plain') ?? ''
    const lines = text.split('\n').length
    if (input === null || card === null || lines <= PASTE_LINES || event.clipboardData?.files.length) return
    if (!attach(card, [new File([text], `pasted-${lines}-lines.txt`, { type: 'text/plain' })])) return
    event.preventDefault()
    event.stopImmediatePropagation()
    offerUndo(card, input, text, lines)
  }
  function onInput(event: Event) {
    if (closestFrom(event.target, COMPOSER_INPUT_SELECTOR) === null) return
    document.body.setAttribute(LIVELY_TYPING_ATTR, '')
    window.clearTimeout(typingTimer)
    typingTimer = window.setTimeout(() => document.body.removeAttribute(LIVELY_TYPING_ATTR), TYPING_MS)
  }
  /** A file let go over the mascot goes to the composer, and the mascot swallows. */
  function onDrop(event: DragEvent) {
    const files = [...event.dataTransfer?.files ?? []]
    const card = cards.all()[0]
    const mascot = [...document.querySelectorAll(MASCOT_HIT_SELECTORS)].find((element) => {
      const box = element.getBoundingClientRect()
      return event.clientX >= box.left && event.clientX <= box.right && event.clientY >= box.top && event.clientY <= box.bottom
    })
    if (files.length === 0 || card === undefined || mascot === undefined || !attach(card, files)) return
    event.preventDefault()
    event.stopImmediatePropagation()
    document.body.removeAttribute('data-dsh-claude-lively-drop')
    tween(mascot, [{ scale: '1' }, { scale: '1.25 0.8' }, { scale: '0.85 1.2' }, { scale: '1' }])
  }
  document.addEventListener('paste', onPaste, true)
  document.addEventListener('input', onInput, true)
  window.addEventListener('drop', onDrop, true)

  return () => {
    hideNote()
    window.clearTimeout(typingTimer)
    unwatch?.()
    stopWatching?.()
    watched?.classList.remove('dsh-claude-lively-send')
    models()
    cards.release()
    trailing.release()
    slots.release()
    document.body.removeAttribute(LIVELY_MODE_ATTR)
    document.body.removeAttribute(LIVELY_TYPING_ATTR)
    document.removeEventListener('paste', onPaste, true)
    document.removeEventListener('input', onInput, true)
    window.removeEventListener('drop', onDrop, true)
  }
}
