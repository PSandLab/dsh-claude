import { motionEase, motionMs } from '../../shared/motion'
import { animates } from './level'

/** One motion on the shared tokens; nothing at all when the page asks for stillness. */
export function tween(element: Element, frames: Keyframe[], duration = '--dsh-claude-duration-enter', ease = '--dsh-claude-ease-spring', extra: KeyframeAnimationOptions = {}) {
  if (!animates()) return null
  return element.animate(frames, { duration: motionMs(duration), easing: motionEase(ease), ...extra })
}

export function stagger(index: number) {
  return Math.min(index, 14) * motionMs('--dsh-claude-duration-hint-exit') / 2
}
