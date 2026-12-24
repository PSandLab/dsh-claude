import { observeMatches } from '@dsh-claude-style/engine/bus'
import { CHAT_USER_ROW_SELECTOR } from '@dsh-claude-style/engine/chat-dom'
import { CHAT_ANSWER_ROW_SELECTOR, MESSAGE_BUBBLE_SELECTOR } from '@dsh-claude-style/contracts/dom'
import { copy } from './copy'
import { toMarkdown } from './dom-markdown'
import { download } from './snapshot'

/** The conversation as far as the page holds it: each prompt and answer, in order. */
export function createTranscript() {
  const rows = observeMatches<HTMLElement>(`${CHAT_USER_ROW_SELECTOR}, ${CHAT_ANSWER_ROW_SELECTOR}`)
  function text() {
    return rows.all().map((row) => {
      const bubble = row.querySelector<HTMLElement>(MESSAGE_BUBBLE_SELECTOR)
      return bubble === null ? `## ${copy('answer')}\n\n${toMarkdown(row)}` : `## ${copy('you')}\n\n${bubble.innerText.trim()}`
    }).join('\n\n')
  }
  return {
    copy: () => navigator.clipboard.writeText(text()),
    save: () => download('conversation.md', new Blob([text()], { type: 'text/markdown' })),
    dispose: () => rows.release(),
  }
}
