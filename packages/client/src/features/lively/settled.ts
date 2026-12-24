import { subscribeMutations } from '@dsh-claude-style/engine/bus'
import { STREAMING_ATTRIBUTE } from '@dsh-claude-style/contracts/dom'

/** Call `run` whenever an answer starts or stops streaming: what was skipped mid-stream can be dressed then. */
export function onStreamChange(run: () => void) {
  return subscribeMutations(document.body, { subtree: true, attributes: true, attributeFilter: [STREAMING_ATTRIBUTE] }, () => run())
}
