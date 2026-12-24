import { observeMatches, subscribeMutations } from '@dsh-claude-style/engine/bus'
import { buildElement, closestFrom } from '@dsh-claude-style/engine/dom'
import {
  CHAT_RUNNING_HOLDING_ATTRIBUTE, CHAT_RUNNING_SELECTOR, CODE_BLOCK_SELECTOR, CONVERSATION_SCROLL_SELECTOR, DIFF_VIEW_SELECTOR, FLOW_BLOCK_SELECTOR,
  FOLLOW_THRESHOLD_PX, ROW_PHASE_ATTRIBUTE, STREAMING_SELECTOR, THINK_ROW_SELECTOR, TRIGGER_MENU_SELECTOR,
} from '@dsh-claude-style/contracts/dom'
import { LIVELY_HANDOFF_ATTR, LIVELY_PACE_VAR } from '../../constants'
import { copy } from './copy'
import { animates } from './level'
import { stagger, tween } from './tween'

/** How often the streaming text is measured for its pace. */
const PACE_MS = 600
/** Characters a second at which the pulse runs fastest. */
const FAST_CHARS = 200

/** Arrivals only: what stood at install, or a page just opened, stays still. */
function onNew(selector: string, enter: (element: HTMLElement) => void) {
  const seen = new WeakSet<Element>()
  let primed = false
  const list = observeMatches<HTMLElement>(selector, () => visit())
  function visit() {
    const fresh = list.all().filter((element) => !seen.has(element))
    for (const element of fresh) seen.add(element)
    // A whole conversation arriving at once is a page opening, not an answer growing.
    if (primed && fresh.length < 6) fresh.forEach(enter)
  }
  visit()
  primed = true
  return () => list.release()
}

/** Thought-to-answer flash, token pace, jump-to-latest pill, and code, diff, table and menu entrances. */
export function installStreamEffects() {
  const stops = [
    onNew(CODE_BLOCK_SELECTOR, (block) => tween(block, [{ clipPath: 'inset(0 100% 0 0)', opacity: 0.3 }, { clipPath: 'inset(0 0 0 0)', opacity: 1 }], '--dsh-claude-duration-surface', '--dsh-claude-ease-out')),
    onNew(`${DIFF_VIEW_SELECTOR} > div > div`, (row) => {
      const index = [...row.parentElement?.children ?? []].indexOf(row)
      tween(row, [{ opacity: 0, translate: '-14px 0' }, { opacity: 1, translate: '0 0' }], '--dsh-claude-duration-enter', '--dsh-claude-ease-settle', { delay: stagger(index), fill: 'backwards' })
    }),
    onNew(`${TRIGGER_MENU_SELECTOR} [role="option"]`, (row) => {
      const index = [...row.parentElement?.children ?? []].indexOf(row)
      tween(row, [{ opacity: 0, translate: '0 8px' }, { opacity: 1, translate: '0 0' }], '--dsh-claude-duration-open', '--dsh-claude-ease-settle', { delay: stagger(index), fill: 'backwards' })
    }),
    onNew('[data-chat-flow] :is(hr, blockquote, tbody tr)', (element) => {
      if (element.tagName === 'HR') tween(element, [{ scale: '0 1' }, { scale: '1 1' }], '--dsh-claude-duration-surface', '--dsh-claude-ease-out')
      else if (element.tagName === 'BLOCKQUOTE') tween(element, [{ clipPath: 'inset(0 0 100% 0)' }, { clipPath: 'inset(0 0 0 0)' }], '--dsh-claude-duration-surface', '--dsh-claude-ease-out')
      else {
        const index = [...element.parentElement?.children ?? []].indexOf(element)
        tween(element, [{ opacity: 0, translate: '0 6px' }, { opacity: 1, translate: '0 0' }], '--dsh-claude-duration-enter', '--dsh-claude-ease-settle', { delay: stagger(index), fill: 'backwards' })
      }
    }),
    subscribeMutations(document.body, { subtree: true, attributes: true, attributeOldValue: true, attributeFilter: [ROW_PHASE_ATTRIBUTE] }, (records) => {
      if (!animates()) return
      for (const record of records) {
        const row = closestFrom(record.target, THINK_ROW_SELECTOR)
        if (row === record.target && record.oldValue === 'running' && row?.getAttribute(ROW_PHASE_ATTRIBUTE) !== 'running') {
          row?.setAttribute(LIVELY_HANDOFF_ATTR, '')
          row?.addEventListener('animationend', () => row.removeAttribute(LIVELY_HANDOFF_ATTR), { once: true })
        }
      }
    }),
  ]

  let timer = 0
  let length = 0
  const streaming = observeMatches<HTMLElement>(STREAMING_SELECTOR, () => pace())
  function pace() {
    const live = streaming.all()[0]
    if (live === undefined) {
      window.clearInterval(timer)
      timer = 0
      length = 0
      document.body.style.removeProperty(LIVELY_PACE_VAR)
      return
    }
    if (timer !== 0) return
    timer = window.setInterval(() => {
      const now = streaming.all()[0]?.textContent?.length ?? 0
      const speed = Math.max(0, now - length) / (PACE_MS / 1000)
      length = now
      document.body.style.setProperty(LIVELY_PACE_VAR, Math.min(1, speed / FAST_CHARS).toFixed(2))
    }, PACE_MS)
  }

  const pill = buildElement('button', 'dsh-claude-lively-jump')
  pill.type = 'button'
  const wave = buildElement('i')
  wave.append(buildElement('b'), buildElement('b'), buildElement('b'))
  const words = buildElement('span')
  pill.append(wave, words)
  let scroller: HTMLElement | null = null
  let missed = 0
  const running = observeMatches(`${CHAT_RUNNING_SELECTOR}:not([${CHAT_RUNNING_HOLDING_ATTRIBUTE}])`, () => jump())
  const blocks = observeMatches(FLOW_BLOCK_SELECTOR, () => {
    if (pill.isConnected) missed += 1
    jump()
  })
  function jump() {
    const away = scroller !== null && scroller.isConnected && scroller.scrollHeight - scroller.scrollTop - scroller.clientHeight > FOLLOW_THRESHOLD_PX * 4
    if (!away || running.all().length === 0) {
      missed = 0
      pill.remove()
      return
    }
    const box = (scroller as HTMLElement).getBoundingClientRect()
    words.textContent = missed > 0 ? copy('jumpCount', { count: String(missed) }) : copy('jump')
    pill.style.left = `${box.left + box.width / 2}px`
    pill.style.top = `${box.bottom - 190}px`
    if (!pill.isConnected) {
      document.body.appendChild(pill)
      tween(pill, [{ opacity: 0, scale: '0.8' }, { opacity: 1, scale: '1' }])
    }
  }
  function onScroll(event: Event) {
    const target = closestFrom(event.target, CONVERSATION_SCROLL_SELECTOR)
    if (target !== event.target) return
    scroller = target
    jump()
  }
  pill.addEventListener('click', () => scroller?.scrollTo({ top: scroller.scrollHeight, behavior: animates() ? 'smooth' : 'auto' }))
  document.addEventListener('scroll', onScroll, true)
  pace()

  return () => {
    for (const stop of stops) stop()
    window.clearInterval(timer)
    streaming.release()
    running.release()
    blocks.release()
    pill.remove()
    document.body.style.removeProperty(LIVELY_PACE_VAR)
    document.removeEventListener('scroll', onScroll, true)
  }
}
