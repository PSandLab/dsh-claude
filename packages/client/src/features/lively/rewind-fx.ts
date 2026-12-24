import { closestFrom } from '@dsh-claude-style/engine/dom'
import { FLOW_BLOCK_SELECTOR } from '@dsh-claude-style/contracts/dom'
import { copy } from './copy'
import { stagger, tween } from './tween'

/** Saving an edited prompt peels the answers below it away before the new one arrives. */
export function installRewind(say: (text: string) => void) {
  function onClick(event: Event) {
    const save = closestFrom(event.target, '.dsh-claude-message-editor-save')
    const own = save?.closest(FLOW_BLOCK_SELECTOR)
    if (own === null || own === undefined) return
    const below = [...document.querySelectorAll(FLOW_BLOCK_SELECTOR)].filter((block) => (own.compareDocumentPosition(block) & Node.DOCUMENT_POSITION_FOLLOWING) !== 0)
    below.reverse().forEach((block, index) => tween(block, [{ opacity: 1, translate: '0 0', rotate: '0deg' }, { opacity: 0, translate: '40px -8px', rotate: '1.5deg' }], '--dsh-claude-duration-surface', '--dsh-claude-ease-in-out', { delay: stagger(index), fill: 'forwards' }))
    say(copy('thoughtRetry'))
  }
  document.addEventListener('click', onClick, true)
  return () => document.removeEventListener('click', onClick, true)
}
