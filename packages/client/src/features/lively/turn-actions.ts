import { observeMatches } from '@dsh-claude-style/engine/bus'
import { buildElement, closestFrom, setAttributeIfChanged } from '@dsh-claude-style/engine/dom'
import {
  CHAT_ANSWER_ROW_SELECTOR, CHAT_TURN_ATTRIBUTE, CODE_BLOCK_BANNER_SELECTOR, CODE_BLOCK_CONTENT_SELECTOR, CODE_BLOCK_SELECTOR,
  CONVERSATION_SESSION_ATTRIBUTE, MESSAGE_ACTION_ROW_SELECTOR, TURN_RAIL_SELECTOR, TURN_TAIL_SELECTOR,
} from '@dsh-claude-style/contracts/dom'
import { LIVELY_COLLAPSED_ATTR, LIVELY_STARRED_ATTR } from '../../constants'
import { copy } from './copy'
import { tableMarkdown, toMarkdown } from './dom-markdown'
import { onStreamChange } from './settled'
import { snapshot, download } from './snapshot'
import { recall, remember } from './store'
import { tween } from './tween'

const SEAT = 'dsh-claude-lively-turn'

async function copyImage(text: string) {
  const blob = await snapshot(text)
  if (blob === null) return
  try {
    await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })])
  } catch {
    download('reply.png', blob)
  }
}

/** On each settled turn: star, copy as Markdown or picture, fold. Tables copy as Markdown, code as a picture. */
export function installTurnActions() {
  const tails = observeMatches<HTMLElement>(TURN_TAIL_SELECTOR, () => dress())
  // The action row can land after its tail does.
  const seats = observeMatches(`${TURN_TAIL_SELECTOR} ${MESSAGE_ACTION_ROW_SELECTOR}`, () => dress())
  const session = () => document.querySelector(`[${CONVERSATION_SESSION_ATTRIBUTE}]`)?.getAttribute(CONVERSATION_SESSION_ATTRIBUTE) ?? ''
  const stars = () => recall<Record<string, string[]>>('stars', {})
  const answers = (turn: string) => [...document.querySelectorAll<HTMLElement>(`${CHAT_ANSWER_ROW_SELECTOR}[${CHAT_TURN_ATTRIBUTE}="${turn}"]`)]

  function action(seat: HTMLElement, label: string, text: string, run: (button: HTMLButtonElement) => void) {
    const button = buildElement('button', '', text)
    button.type = 'button'
    button.title = label
    button.setAttribute('aria-label', label)
    button.addEventListener('click', () => run(button))
    seat.appendChild(button)
    return button
  }
  function dress() {
    const starred = stars()[session()] ?? []
    for (const tail of tails.all()) {
      const turn = tail.getAttribute(CHAT_TURN_ATTRIBUTE) ?? ''
      const row = tail.querySelector<HTMLElement>(MESSAGE_ACTION_ROW_SELECTOR)
      tail.toggleAttribute(LIVELY_STARRED_ATTR, starred.includes(turn))
      if (row === null || row.querySelector(`:scope > .${SEAT}`) !== null) continue
      const seat = buildElement('span', SEAT)
      const body = () => answers(turn).map((answer) => toMarkdown(answer)).join('\n\n')
      action(seat, copy('star'), '☆', (button) => star(tail, turn, button)).textContent = starred.includes(turn) ? '★' : '☆'
      action(seat, copy('copyMarkdown'), 'MD', (button) => {
        void navigator.clipboard.writeText(body()).then(() => tween(button, [{ scale: '1.4' }, { scale: '1' }]))
      })
      action(seat, copy('copyImage'), '▣', (button) => {
        void copyImage(answers(turn).map((answer) => answer.innerText).join('\n\n')).then(() => tween(button, [{ scale: '1.4' }, { scale: '1' }]))
      })
      action(seat, copy('collapseTurn'), '⌃', (button) => {
        const folded = !answers(turn).some((answer) => answer.hasAttribute(LIVELY_COLLAPSED_ATTR))
        for (const answer of answers(turn)) answer.toggleAttribute(LIVELY_COLLAPSED_ATTR, folded)
        setAttributeIfChanged(button, 'aria-pressed', String(folded))
      })
      row.appendChild(seat)
    }
    mark()
  }
  function star(tail: HTMLElement, turn: string, button: HTMLButtonElement) {
    const all = stars()
    const id = session()
    const held = all[id] ?? []
    const on = !held.includes(turn)
    all[id] = on ? [...held, turn] : held.filter((other) => other !== turn)
    remember('stars', all)
    button.textContent = on ? '★' : '☆'
    tail.toggleAttribute(LIVELY_STARRED_ATTR, on)
    const marks = mark()
    const target = marks?.[Number(turn) - 1]?.getBoundingClientRect()
    if (on && target !== undefined) {
      const from = button.getBoundingClientRect()
      const flier = buildElement('span', 'dsh-claude-lively-flier', '★')
      flier.style.left = `${from.left}px`
      flier.style.top = `${from.top}px`
      document.body.appendChild(flier)
      const run = tween(flier, [{ translate: '0 0', scale: '1.6' }, { translate: `${target.left - from.left}px ${target.top - from.top}px`, scale: '0.6' }], '--dsh-claude-duration-burst', '--dsh-claude-ease-in-out')
      if (run === null) flier.remove()
      else run.onfinish = () => flier.remove()
    }
  }
  /** Starred turns colour their tick on the turn rail. */
  function mark() {
    const starred = stars()[session()] ?? []
    const marks = document.querySelector(TURN_RAIL_SELECTOR)?.querySelectorAll<HTMLElement>('button')
    marks?.forEach((tick, index) => tick.toggleAttribute(LIVELY_STARRED_ATTR, starred.includes(String(index + 1))))
    return marks
  }

  const extras: HTMLElement[] = []
  const content = observeMatches<HTMLElement>(`[data-chat-flow] thead tr, ${CODE_BLOCK_SELECTOR}`, () => furnish())
  function furnish() {
    for (let i = extras.length - 1; i >= 0; i--) if (!extras[i].isConnected) extras.splice(i, 1)
    for (const element of content.all()) {
      if (element.closest('[data-streaming]') !== null) continue
      if (element instanceof HTMLTableRowElement) {
        const cell = element.cells[element.cells.length - 1]
        if (cell === undefined || cell.querySelector('.dsh-claude-lively-md') !== null) continue
        const button = buildElement('button', 'dsh-claude-lively-csv dsh-claude-lively-md', 'MD')
        button.type = 'button'
        button.addEventListener('click', (event) => {
          event.stopPropagation()
          const table = closestFrom<HTMLTableElement>(element, 'table')
          if (table !== null) void navigator.clipboard.writeText(tableMarkdown(table)).then(() => { button.textContent = copy('copied') })
        })
        cell.appendChild(button)
        extras.push(button)
      } else {
        const banner = element.querySelector<HTMLElement>(CODE_BLOCK_BANNER_SELECTOR)
        if (banner === null || banner.querySelector('.dsh-claude-lively-shot') !== null) continue
        const button = buildElement('button', 'dsh-claude-lively-shot', '▣')
        button.type = 'button'
        button.title = copy('copyImage')
        button.setAttribute('aria-label', copy('copyImage'))
        button.addEventListener('click', () => void copyImage(element.querySelector(CODE_BLOCK_CONTENT_SELECTOR)?.textContent ?? ''))
        // Beside the host's own wrap and copy, so the banner keeps its two ends.
        const actions = banner.lastElementChild ?? banner
        const numbers = buildElement('button', 'dsh-claude-lively-numbers', '#')
        numbers.type = 'button'
        numbers.title = copy('lineNumbers')
        numbers.setAttribute('aria-label', numbers.title)
        const preferred = recall('numbers', false)
        element.classList.toggle('dsh-claude-lively-numbered', preferred)
        numbers.setAttribute('aria-pressed', String(preferred))
        numbers.addEventListener('click', () => {
          const enabled = numbers.getAttribute('aria-pressed') !== 'true'
          remember('numbers', enabled)
          for (const item of content.all()) {
            if (!(item instanceof HTMLTableRowElement)) item.classList.toggle('dsh-claude-lively-numbered', enabled)
            item.querySelector('.dsh-claude-lively-numbers')?.setAttribute('aria-pressed', String(enabled))
          }
        })
        actions.prepend(numbers, button)
        extras.push(numbers)
        extras.push(button)
      }
    }
  }
  dress()
  furnish()
  const settled = onStreamChange(() => {
    dress()
    furnish()
  })

  return () => {
    settled()
    for (const element of extras) element.remove()
    for (const tail of tails.all()) {
      tail.querySelector(`.${SEAT}`)?.remove()
      tail.removeAttribute(LIVELY_STARRED_ATTR)
    }
    document.querySelectorAll(`[${LIVELY_COLLAPSED_ATTR}]`).forEach((element) => element.removeAttribute(LIVELY_COLLAPSED_ATTR))
    tails.release()
    seats.release()
    for (const item of content.all()) item.classList.remove('dsh-claude-lively-numbered')
    content.release()
  }
}
