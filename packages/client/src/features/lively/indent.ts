import { buildElement, closestFrom } from '@dsh-claude-style/engine/dom'
import { CODE_BLOCK_CONTENT_SELECTOR } from '@dsh-claude-style/contracts/dom'
import { followHover } from './hover'

/** A band under the hovered line of code, with a brighter guide where that line's indent starts. */
export function installIndentSpotlight() {
  const band = buildElement('div', 'dsh-claude-lively-line')
  band.setAttribute('aria-hidden', 'true')
  const guide = buildElement('i')
  band.appendChild(guide)
  const hide = () => band.remove()
  function onMove(event: PointerEvent) {
    const content = closestFrom<HTMLElement>(event.target, CODE_BLOCK_CONTENT_SELECTOR)
    const source = content?.querySelector('pre') ?? content
    if (source === null || source === undefined) return hide()
    const actual = closestFrom<HTMLElement>(event.target, 'code > .line')
    const style = getComputedStyle(source)
    const height = Number.parseFloat(style.lineHeight)
    const box = source.getBoundingClientRect()
    const top = box.top + Number.parseFloat(style.paddingTop)
    const index = Math.floor((event.clientY - top) / height)
    const line = actual?.textContent ?? (source.textContent ?? '').split('\n')[index]
    if (line === undefined || Number.isNaN(height) || index < 0) return hide()
    const indent = line.length - line.trimStart().length
    band.style.left = `${box.left}px`
    band.style.width = `${box.width}px`
    band.style.top = `${top + index * height}px`
    band.style.height = `${height}px`
    const marker = actual === null ? null : getComputedStyle(actual, '::before')
    const gutter = marker && marker.display !== 'none' ? Number.parseFloat(marker.width) || 0 : 0
    guide.style.left = `calc(${style.paddingLeft} + ${gutter - source.scrollLeft}px + ${indent}ch)`
    band.style.font = style.font
    if (!band.isConnected) document.body.appendChild(band)
  }
  document.addEventListener('pointermove', onMove, { passive: true })
  const stop = followHover((event) => {
    if (closestFrom(event.target, CODE_BLOCK_CONTENT_SELECTOR) === null) hide()
  }, hide)
  return () => {
    stop()
    document.removeEventListener('pointermove', onMove)
  }
}
