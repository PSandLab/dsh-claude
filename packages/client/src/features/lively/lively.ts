import { LIVELINESS_ATTR } from '../../constants'
import { installAmbient } from './ambient'
import { installArrivals } from './arrivals'
import { installBlocks } from './blocks'
import { installCompanions } from './companions'
import { installComposerEffects } from './composer-fx'
import { copy } from './copy'
import { installCopyEffects } from './copy-fx'
import { installGlide } from './glide'
import { installIndentSpotlight } from './indent'
import { installInputEffects } from './input-fx'
import { installLinkPill } from './link-pill'
import { installMascotReactions } from './mascot-fx'
import { createMascotVoice } from './mascot-say'
import { installNavigationEffects } from './nav-fx'
import { installPalette } from './palette'
import { installQuote } from './quote'
import { installRewind } from './rewind-fx'
import { installRunEffects } from './run-fx'
import { installStreamEffects } from './stream-fx'
import { installToolEffects } from './tool-fx'
import { createTranscript } from './transcript'
import { installTurnActions } from './turn-actions'
import { installTurnBar } from './turn-bar'
import { createZen } from './zen'
import type { HostContext } from '@dsh-claude-style/engine/host'
import type { FeatureUi } from '../../core/feature'
import type manifest from './lively.manifest'

export function install(ctx: HostContext, ui: FeatureUi<typeof manifest>) {
  const voice = createMascotVoice()
  const zen = createZen()
  const transcript = createTranscript()
  const stops = [
    installRunEffects(ctx, voice.say),
    installCopyEffects(voice.hop),
    installLinkPill(),
    installTurnBar(),
    zen.stop,
    transcript.dispose,
    installGlide(),
    installArrivals(),
    installInputEffects(),
    installComposerEffects(),
    installStreamEffects(),
    installToolEffects(voice.say),
    installCompanions(voice.say),
    installNavigationEffects(),
    installTurnActions(),
    installIndentSpotlight(),
    installRewind(voice.say),
    installQuote(),
    installBlocks(),
    installAmbient(),
    installMascotReactions(),
    installPalette(() => [
      { name: copy('focusMode'), run: zen.toggle },
      { name: copy('copyChat'), run: () => void transcript.copy() },
      { name: copy('saveChat'), run: transcript.save },
    ]),
  ]
  ui.lively = {}
  return () => {
    for (const stop of stops.reverse()) stop()
    voice.dispose()
    delete ui.lively
    document.body.removeAttribute(LIVELINESS_ATTR)
  }
}
