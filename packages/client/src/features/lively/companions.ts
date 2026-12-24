import { observeMatches, subscribeMutations } from '@dsh-claude-style/engine/bus'
import { buildElement, closestFrom, setAttributeIfChanged } from '@dsh-claude-style/engine/dom'
import { requestFrame } from '@dsh-claude-style/engine/frame'
import {
  CHAT_CALL_TOOL_SELECTOR, CODE_BLOCK_SELECTOR, COMPOSER_INPUT_SELECTOR, CONTEXT_METER_SELECTOR, DARK_THEME_ATTRIBUTE, HEADER_SESSION_PANEL_TOGGLE_SELECTOR,
  STREAMING_SELECTOR, TOOL_STATE_ATTRIBUTE,
} from '@dsh-claude-style/contracts/dom'
import { LIVELY_DROP_ATTR, LIVELY_TOOL_ATTR, MASCOT_HIT_SELECTORS } from '../../constants'
import { copy } from './copy'
import { animates, partying } from './level'
import { recall, remember } from './store'
import { tween } from './tween'

const PROP = 'dsh-claude-lively-prop'
/** Pointer travel that turns a press into a carry. */
const LIFT_PX = 6
/** Per-frame physics: pull to the floor, bounce kept, and the speed that counts as landed. */
const GRAVITY = 1.1
const BOUNCE = 0.55
const REST = 2
const BABIES = 6
const SHADES_MS = 2500

/** Days in a row this viewer has opened the page. */
function streak() {
  const today = Math.floor((Date.now() - new Date().getTimezoneOffset() * 60000) / 86400000)
  const held = recall('streak', { day: today, count: 1 })
  const count = held.day === today ? held.count : held.day === today - 1 ? held.count + 1 : 1
  remember('streak', { day: today, count })
  return count
}

function outfit(days: number) {
  const hour = new Date().getHours()
  if (hour >= 22 || hour < 5) return 'nightcap'
  if (hour < 10) return 'coffee'
  if (days >= 7) return 'crown'
  if (days >= 3) return 'scarf'
  return 'none'
}

/** Outfits, walking to the tool at work, riding along the typing, carrying and throwing, baby whales and thoughts. */
export function installCompanions(say: (text: string) => void) {
  const days = streak()
  const offset = { x: 0, y: 0 }
  let held: { id: number, x: number, y: number, lastX: number, lastY: number, vx: number, vy: number, lifted: boolean } | null = null
  let flying: (() => void) | null = null
  let shades = 0
  const mascots = observeMatches<HTMLElement>(MASCOT_HIT_SELECTORS, () => dress())
  const mascot = () => mascots.all()[0]

  function dress() {
    for (const element of mascots.all()) {
      let prop = element.querySelector<HTMLElement>(`:scope > .${PROP}`)
      if (prop === null) {
        prop = buildElement('i', PROP)
        prop.setAttribute('aria-hidden', 'true')
        element.appendChild(prop)
      }
      setAttributeIfChanged(prop, 'data-outfit', shades !== 0 ? 'shades' : outfit(days))
    }
    place()
  }
  function place() {
    const element = mascot()
    if (element !== undefined) element.style.translate = animates() ? `${offset.x.toFixed(1)}px ${offset.y.toFixed(1)}px` : ''
  }
  function moveTo(x: number, y: number) {
    offset.x = x
    offset.y = y
    place()
  }

  /** Where the work is: the running tool row, or the code block still being written. */
  function workplace() {
    const tool = [...document.querySelectorAll<HTMLElement>(`${CHAT_CALL_TOOL_SELECTOR}[${TOOL_STATE_ATTRIBUTE}="running"]`)].at(-1)
    if (tool !== undefined) return { element: tool, tool: tool.dataset.tool ?? '' }
    const writing = [...document.querySelectorAll<HTMLElement>(`${STREAMING_SELECTOR} ${CODE_BLOCK_SELECTOR}`)].at(-1)
    return writing === undefined ? null : { element: writing, tool: 'write' }
  }
  function attend() {
    const element = mascot()
    if (element === undefined || held !== null || flying !== null) return
    const work = animates() ? workplace() : null
    if (work === null) {
      if (element.hasAttribute(LIVELY_TOOL_ATTR)) {
        element.removeAttribute(LIVELY_TOOL_ATTR)
        moveTo(0, 0)
      }
      return
    }
    const target = work.element.getBoundingClientRect()
    const box = element.getBoundingClientRect()
    const home = { left: box.left - offset.x, top: box.top - offset.y }
    if (target.bottom < 80 || target.top > window.innerHeight - 80) return
    setAttributeIfChanged(element, LIVELY_TOOL_ATTR, /bash|command/.test(work.tool) ? 'run' : /edit|write/.test(work.tool) ? 'write' : /read|glob|grep|search|list/.test(work.tool) ? 'read' : 'think')
    const x = Math.min(window.innerWidth - box.width - 8, target.left + target.width * 0.6)
    moveTo(x - home.left, target.top - box.height + 10 - home.top)
  }

  /** While typing, the mascot shuffles along the rim after the caret. */
  function onInput(event: Event) {
    const input = closestFrom(event.target, COMPOSER_INPUT_SELECTOR)
    const element = mascot()
    if (input === null || element === undefined || element.hasAttribute(LIVELY_TOOL_ATTR) || !animates()) return
    const line = (input.textContent ?? '').length % 60
    moveTo(-Math.min(1, line / 60) * input.clientWidth * 0.45, 0)
    if (input.textContent === '') moveTo(0, 0)
  }

  function onDown(event: PointerEvent) {
    if (!animates() || event.button !== 0 || closestFrom(event.target, MASCOT_HIT_SELECTORS) === null) return
    flying?.()
    flying = null
    held = { id: event.pointerId, x: event.clientX - offset.x, y: event.clientY - offset.y, lastX: event.clientX, lastY: event.clientY, vx: 0, vy: 0, lifted: false }
  }
  function onMove(event: PointerEvent) {
    if (held === null || event.pointerId !== held.id) return
    const x = event.clientX - held.x
    const y = event.clientY - held.y
    held.lifted ||= Math.hypot(x - offset.x, y - offset.y) > LIFT_PX
    held.vx = event.clientX - held.lastX
    held.vy = event.clientY - held.lastY
    held.lastX = event.clientX
    held.lastY = event.clientY
    if (held.lifted) moveTo(x, y)
  }
  function onUp(event: PointerEvent) {
    if (held === null || event.pointerId !== held.id) return
    const throwing = held.lifted ? { vx: held.vx, vy: held.vy } : null
    held = null
    if (throwing !== null) fly(throwing.vx, throwing.vy)
  }
  /** Fall back to the home spot, bouncing off the window's edges and squashing on landing. */
  function fly(vx: number, vy: number) {
    const step = {
      write() {
        const element = mascot()
        if (element === undefined) return
        const box = element.getBoundingClientRect()
        vy += GRAVITY
        let x = offset.x + vx
        let y = offset.y + vy
        if (box.left + vx < 0 || box.right + vx > window.innerWidth) {
          vx = -vx * BOUNCE
          x = offset.x + vx
        }
        if (box.top + vy < 0) vy = Math.abs(vy) * BOUNCE
        if (y >= 0) {
          y = 0
          if (Math.abs(vy) > REST) tween(element, [{ scale: '1' }, { scale: '1.25 0.75' }, { scale: '1' }])
          vy = -vy * BOUNCE
          vx *= 0.7
          // Walk the last stretch home.
          x *= 0.9
        }
        moveTo(x, y)
        if (y === 0 && Math.abs(vy) < REST && Math.abs(x) < 1) {
          flying = null
          moveTo(0, 0)
          return
        }
        flying = requestFrame(step)
      },
    }
    flying = requestFrame(step)
  }

  const pool = buildElement('div', 'dsh-claude-lively-babies')
  pool.setAttribute('aria-hidden', 'true')
  document.body.appendChild(pool)
  const subagents = () => calls.all().filter((row) => row.dataset.tool === 'subagent').length
  const calls = observeMatches<HTMLElement>(CHAT_CALL_TOOL_SELECTOR, () => {
    const count = subagents()
    if (count > known && animates()) spawn(count - known)
    known = count
    attend()
  })
  let known = subagents()
  function spawn(count: number) {
    const box = mascot()?.getBoundingClientRect()
    if (box === undefined) return
    for (let i = 0; i < count && pool.childElementCount < BABIES; i++) {
      const baby = buildElement('span')
      const spot = box.left - 34 * (pool.childElementCount + 1)
      baby.style.left = `${spot}px`
      baby.style.top = `${box.bottom - 22}px`
      pool.appendChild(baby)
      tween(baby, [{ translate: `${box.left - spot}px -30px`, scale: '0' }, { translate: '0 0', scale: '1' }])
    }
  }
  /** The babies swim back once the session panel stops reporting work. */
  function recallBabies() {
    if (document.querySelector(`${HEADER_SESSION_PANEL_TOGGLE_SELECTOR}[data-running]`) !== null) return
    for (const baby of pool.querySelectorAll('span')) {
      const run = tween(baby, [{ translate: '0 0', scale: '1' }, { translate: '60px -20px', scale: '0' }], '--dsh-claude-duration-burst', '--dsh-claude-ease-in-out', { fill: 'forwards' })
      if (run === null) baby.remove()
      else run.onfinish = () => baby.remove()
    }
  }

  let full = false
  function watchContext() {
    const label = document.querySelector(CONTEXT_METER_SELECTOR)?.closest('button')?.getAttribute('aria-label') ?? ''
    const used = Number(/(\d+)\s*%/.exec(label)?.[1] ?? 0)
    if (used >= 80 && !full) say(copy('thoughtFull'))
    full = used >= 80
  }

  const states = subscribeMutations(document.body, { subtree: true, attributes: true, attributeFilter: [TOOL_STATE_ATTRIBUTE, 'aria-label', 'data-running'] }, () => {
    attend()
    watchContext()
    if (pool.childElementCount > 0) recallBabies()
  })
  const scheme = subscribeMutations(document.body, { attributes: true, attributeFilter: [DARK_THEME_ATTRIBUTE, LIVELY_DROP_ATTR] }, (records) => {
    const element = mascot()
    for (const record of records) {
      if (record.attributeName === LIVELY_DROP_ATTR && element !== undefined) {
        // Lean down to look at what is being dragged in.
        tween(element, [{ rotate: '0deg' }, { rotate: '-16deg' }, { rotate: '-16deg' }, { rotate: '0deg' }], '--dsh-claude-duration-burst', '--dsh-claude-ease-standard')
      } else if (record.attributeName === DARK_THEME_ATTRIBUTE && !document.body.hasAttribute(DARK_THEME_ATTRIBUTE)) {
        window.clearTimeout(shades)
        shades = window.setTimeout(() => {
          shades = 0
          dress()
        }, SHADES_MS)
        dress()
      }
    }
  })
  dress()
  if (days === 3 || days === 7) say(copy('thoughtStreak', { count: String(days) }))
  else if (partying()) say(copy('thoughtHello'))

  document.addEventListener('input', onInput, true)
  document.addEventListener('scroll', attend, true)
  document.addEventListener('pointerdown', onDown, true)
  window.addEventListener('pointermove', onMove, true)
  window.addEventListener('pointerup', onUp, true)
  window.addEventListener('pointercancel', onUp, true)
  return () => {
    flying?.()
    window.clearTimeout(shades)
    states()
    scheme()
    calls.release()
    pool.remove()
    for (const element of mascots.all()) {
      element.querySelector(`:scope > .${PROP}`)?.remove()
      element.removeAttribute(LIVELY_TOOL_ATTR)
      element.style.translate = ''
    }
    mascots.release()
    document.removeEventListener('input', onInput, true)
    document.removeEventListener('scroll', attend, true)
    document.removeEventListener('pointerdown', onDown, true)
    window.removeEventListener('pointermove', onMove, true)
    window.removeEventListener('pointerup', onUp, true)
    window.removeEventListener('pointercancel', onUp, true)
  }
}
