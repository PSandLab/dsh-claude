import { observeMatches, subscribeMutations } from '@dsh-claude-style/engine/bus'
import { buildElement, closestFrom, setAttributeIfChanged } from '@dsh-claude-style/engine/dom'
import { CHAT_CALL_SELECTOR, CHAT_CALL_TOOL_SELECTOR, TODO_PANEL_SELECTOR, TOOL_STATE_ATTRIBUTE } from '@dsh-claude-style/contracts/dom'
import { LIVELY_DONE_VAR, LIVELY_STATE_ATTR, LIVELY_STRUCK_ATTR, MASCOT_HIT_SELECTORS } from '../../constants'
import { burst } from './burst'
import { copy } from './copy'
import { animates } from './level'
import { tween } from './tween'

/** To-do progress, rolling line counters, and the mascot cheering passed tests or ducking errors. */
export function installToolEffects(say: (text: string) => void) {
  let ratio = ''
  const panels = observeMatches<HTMLElement>(TODO_PANEL_SELECTOR, () => progress())
  const calls = observeMatches<HTMLElement>(CHAT_CALL_TOOL_SELECTOR, () => {
    progress()
    count()
    mark()
  })
  /** Copy each tool's state onto its call row, and mark finished to-do items, for the sheets to draw. */
  function mark() {
    for (const row of calls.all()) {
      const call = row.closest<HTMLElement>(CHAT_CALL_SELECTOR)
      const state = row.getAttribute(TOOL_STATE_ATTRIBUTE)
      if (call !== null && state !== null) setAttributeIfChanged(call, LIVELY_STATE_ATTR, state)
    }
    for (const done of document.querySelectorAll('li [data-has-status] [aria-label="Completed"]')) done.parentElement?.setAttribute(LIVELY_STRUCK_ATTR, '')
  }
  /** The to-do rows summarise themselves as "done/total"; the newest one fills the panel's bar. */
  function progress() {
    const rows = calls.all().filter((row) => row.dataset.tool === 'todo_write')
    const found = /(\d+)\s*\/\s*(\d+)/.exec(rows.at(-1)?.textContent ?? '')
    const panel = panels.all()[0]
    if (panel === undefined) return
    let bar = panel.querySelector<HTMLElement>(':scope > .dsh-claude-lively-progress')
    if (found === null || Number(found[2]) === 0) return bar?.remove()
    if (bar === null) {
      bar = buildElement('i', 'dsh-claude-lively-progress')
      panel.appendChild(bar)
    }
    const next = (Number(found[1]) / Number(found[2])).toFixed(3)
    bar.style.setProperty(LIVELY_DONE_VAR, next)
    if (next === '1.000' && ratio !== next && ratio !== '' && animates()) {
      const box = panel.getBoundingClientRect()
      burst(box.left + box.width / 2, box.top, 18, box.width * 0.5)
    }
    ratio = next
  }

  const counted = new WeakSet<Element>()
  let primed = false
  /** A fresh edit's +N and −N roll up into place. */
  function count() {
    for (const row of calls.all()) {
      if (row.dataset.tool !== 'edit' && row.dataset.tool !== 'write') continue
      for (const sign of row.querySelectorAll<HTMLElement>('span')) {
        const value = sign.nextElementSibling
        if (value === null || counted.has(value) || !/^[+\-−]$/.test(sign.textContent ?? '')) continue
        counted.add(value)
        // The host owns this text; rolling the box in leaves its nodes alone.
        if (primed) tween(value, [{ translate: '0 100%', opacity: 0 }, { translate: '0 0', opacity: 1 }], '--dsh-claude-duration-roll', '--dsh-claude-ease-recoil')
      }
    }
  }
  progress()
  count()
  mark()
  primed = true

  // To-do items appear when their row is opened.
  const items = observeMatches('li [data-has-status]', () => mark())
  const results = subscribeMutations(document.body, { subtree: true, attributes: true, attributeFilter: [TOOL_STATE_ATTRIBUTE] }, (records) => {
    mark()
    if (!animates()) return
    for (const record of records) {
      const row = closestFrom(record.target, CHAT_CALL_TOOL_SELECTOR)
      if (row === null || row !== record.target) continue
      const state = row.getAttribute(TOOL_STATE_ATTRIBUTE)
      const mascot = document.querySelector(MASCOT_HIT_SELECTORS)
      if (state === 'error' && mascot !== null) {
        say(copy('thoughtError'))
        tween(mascot, [{ scale: '1' }, { scale: '1.15 0.45' }, { scale: '1.15 0.45', offset: 0.7 }, { scale: '1' }], '--dsh-claude-duration-burst', '--dsh-claude-ease-out')
      } else if (state === 'ok' && /\btests?\b|pytest|vitest|jest/i.test(row.textContent ?? '')) {
        say(copy('thoughtPass'))
        const box = row.getBoundingClientRect()
        burst(box.left + 40, box.top, 16, 240)
      }
    }
  })

  return () => {
    results()
    for (const panel of panels.all()) panel.querySelector('.dsh-claude-lively-progress')?.remove()
    document.querySelectorAll(`[${LIVELY_STATE_ATTR}]`).forEach((call) => call.removeAttribute(LIVELY_STATE_ATTR))
    document.querySelectorAll(`[${LIVELY_STRUCK_ATTR}]`).forEach((item) => item.removeAttribute(LIVELY_STRUCK_ATTR))
    items.release()
    panels.release()
    calls.release()
  }
}
