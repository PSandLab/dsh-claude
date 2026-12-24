import { observeMatches, subscribeMutations } from '@dsh-claude-style/engine/bus'
import { buildElement, closestFrom } from '@dsh-claude-style/engine/dom'
import {
  CHAT_FLOW_SELECTOR, CONVERSATION_SESSION_ATTRIBUTE, DARK_THEME_ATTRIBUTE, HEADER_TITLE_SELECTOR, SESSION_ROW_KEY_ATTRIBUTE, SESSION_ROW_SELECTOR,
} from '@dsh-claude-style/contracts/dom'
import { CUSTOM_PALETTE_ATTR, PALETTE_ATTR } from '../../constants'
import { animates } from './level'
import { tween } from './tween'

/** Session switch crossfade with the title flying up, sidebar rows gliding and collapsing, and a theme wipe. */
export function installNavigationEffects() {
  let shown = ''
  const current = () => document.querySelector(`[${CONVERSATION_SESSION_ATTRIBUTE}]`)?.getAttribute(CONVERSATION_SESSION_ATTRIBUTE) ?? ''
  shown = current()
  const sessions = subscribeMutations(document.body, { subtree: true, attributes: true, childList: true, attributeFilter: [CONVERSATION_SESSION_ATTRIBUTE] }, () => {
    const next = current()
    if (next === shown || next === '') return
    shown = next
    const flow = document.querySelector(CHAT_FLOW_SELECTOR)
    if (flow !== null) tween(flow, [{ opacity: 0, translate: '0 12px' }, { opacity: 1, translate: '0 0' }], '--dsh-claude-duration-surface', '--dsh-claude-ease-settle')
  })

  let slide: Animation | null = null
  function onPick(event: Event) {
    const row = closestFrom<HTMLElement>(event.target, SESSION_ROW_SELECTOR)
    if (!row || !animates() || closestFrom(event.target, 'button, input') !== null) return
    const selected = rows.all().find(item => item.matches('[aria-selected="true"], [data-dsh-claude-part~="row-selected"]'))
    if (selected === row) return
    const from = row.getBoundingClientRect()
    if (selected) {
      const delta = selected.getBoundingClientRect().top - from.top
      slide?.cancel()
      if (Math.abs(delta) < window.innerHeight) {
        slide = tween(row, [
          { translate: `0 ${delta}px`, opacity: .4 },
          { translate: '0 0', opacity: 1 },
        ], '--dsh-claude-duration-open', '--dsh-claude-ease-settle', { pseudoElement: '::before' })
      }
    }
    const header = document.querySelector(HEADER_TITLE_SELECTOR)
    if (!header) return
    const to = header.getBoundingClientRect()
    const flier = buildElement('span', 'dsh-claude-lively-flier', row.querySelector('[data-dsh-claude-part~="row-title"]')?.textContent ?? '')
    flier.style.left = `${from.left + 24}px`
    flier.style.top = `${from.top + 6}px`
    document.body.appendChild(flier)
    const run = tween(flier, [{ translate: '0 0', opacity: 1 }, { translate: `${to.left - from.left - 24}px ${to.top - from.top}px`, opacity: 0 }], '--dsh-claude-duration-surface', '--dsh-claude-ease-in-out')
    if (run === null) flier.remove()
    else run.onfinish = () => flier.remove()
  }

  let places = new Map<string, DOMRect>()
  let titles = new Map<string, string>()
  const rows = observeMatches<HTMLElement>(SESSION_ROW_SELECTOR, () => settle())
  function settle() {
    const next = new Map<string, DOMRect>()
    const names = new Map<string, string>()
    for (const row of rows.all()) {
      const key = row.getAttribute(SESSION_ROW_KEY_ATTRIBUTE) ?? ''
      const box = row.getBoundingClientRect()
      next.set(key, box)
      names.set(key, row.querySelector('[data-dsh-claude-part~="row-title"]')?.textContent ?? '')
      const before = places.get(key)
      if (before !== undefined && Math.abs(before.top - box.top) > 1) tween(row, [{ translate: `0 ${before.top - box.top}px` }, { translate: '0 0' }])
    }
    // One row gone is a delete or an archive; many at once is the list being regrouped.
    const gone = [...places.keys()].filter((key) => !next.has(key))
    if (gone.length === 1) collapse(places.get(gone[0]) as DOMRect, titles.get(gone[0]) ?? '')
    places = next
    titles = names
  }
  function collapse(box: DOMRect, title: string) {
    if (!animates() || box.width === 0) return
    const ghost = buildElement('span', 'dsh-claude-lively-flier', title)
    ghost.style.left = `${box.left + 24}px`
    ghost.style.top = `${box.top + 6}px`
    document.body.appendChild(ghost)
    const run = tween(ghost, [{ scale: '1 1', opacity: 0.8 }, { scale: '0.8 0', opacity: 0, translate: '-24px 0' }], '--dsh-claude-duration-surface', '--dsh-claude-ease-out')
    if (run === null) ghost.remove()
    else run.onfinish = () => ghost.remove()
  }
  settle()

  /* A light, dark or palette change lands in one frame. A sheet of the old background opens from the last press, so the new one spreads out from it. */
  let point = { x: window.innerWidth / 2, y: window.innerHeight / 2 }
  let ground = getComputedStyle(document.body).backgroundColor
  const onPoint = (event: PointerEvent) => { point = { x: event.clientX, y: event.clientY } }
  const theme = subscribeMutations(document.body, { attributes: true, attributeFilter: [DARK_THEME_ATTRIBUTE, PALETTE_ATTR, CUSTOM_PALETTE_ATTR] }, () => {
    const old = ground
    ground = getComputedStyle(document.body).backgroundColor
    if (!animates() || old === ground) return
    const sheet = buildElement('div', 'dsh-claude-lively-wipe')
    sheet.style.background = old
    document.body.appendChild(sheet)
    const reach = Math.hypot(window.innerWidth, window.innerHeight)
    const at = `${point.x}px ${point.y}px`
    const run = tween(sheet, [
      { maskImage: `radial-gradient(circle at ${at}, transparent 0px, #000 1px)`, maskSize: '100% 100%', opacity: 1 },
      { maskImage: `radial-gradient(circle at ${at}, transparent ${reach}px, #000 ${reach + 1}px)`, opacity: 0 },
    ], '--dsh-claude-duration-burst', '--dsh-claude-ease-in-out')
    if (run === null) sheet.remove()
    else run.onfinish = () => sheet.remove()
  })
  document.addEventListener('pointerdown', onPick, true)
  document.addEventListener('pointerdown', onPoint, true)
  return () => {
    slide?.cancel()
    sessions()
    theme()
    rows.release()
    document.removeEventListener('pointerdown', onPick, true)
    document.removeEventListener('pointerdown', onPoint, true)
  }
}
