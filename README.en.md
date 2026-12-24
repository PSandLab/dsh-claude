<div align="center">

# DSH Claude Style

**A Claude-inspired workspace for DeepSeek Harness, with the DeepSeek whale and wordmark.**

This fork builds on [Nwflower’s DSH Claude Style](https://github.com/Nwflower/dsh-claude-style).

[![English](https://img.shields.io/badge/lang-English-blue.svg)](README.en.md)
[![简体中文](https://img.shields.io/badge/lang-%E7%AE%80%E4%BD%93%E4%B8%AD%E6%96%87-red.svg)](README.md)

</div>

## Preview

New profiles pair DeepSeek branding with the warm Claude palette and a pixel crab. Existing profiles keep their choices. In Studio, reopen a recent chat or expand **Activity** to compare the last seven days with the week before.

Press **⌘K** or **Ctrl+K** for commands, including an optional paper texture. Use **#** on highlighted code blocks to toggle line numbers. The previews show sample sessions in light and dark mode.

<table>
  <tr>
    <td align="center" width="50%"><img src="docs/screenshots/desk-home-light.png" alt="DeepSeek home (light)" /></td>
    <td align="center" width="50%"><img src="docs/screenshots/desk-home-dark.png" alt="DeepSeek home (dark)" /></td>
  </tr>
  <tr>
    <td align="center" width="50%"><img src="docs/screenshots/desk-conversation-light.png" alt="DeepSeek conversation (light)" /></td>
    <td align="center" width="50%"><img src="docs/screenshots/desk-conversation-dark.png" alt="DeepSeek conversation (dark)" /></td>
  </tr>
</table>

> You can also choose Deepy, the pixel whale, under Appearance → Mascot.

<table>
  <tr>
    <td align="center" width="25%"><img src="https://raw.githubusercontent.com/Nwflower/dsh-claude-style/master/docs/gifs/idle.gif" width="120" alt="Idle" /><br />Idle</td>
    <td align="center" width="25%"><img src="https://raw.githubusercontent.com/Nwflower/dsh-claude-style/master/docs/gifs/thinking.gif" width="120" alt="Thinking" /><br />Thinking</td>
    <td align="center" width="25%"><img src="https://raw.githubusercontent.com/Nwflower/dsh-claude-style/master/docs/gifs/typing.gif" width="120" alt="Answering and calling tools" /><br />Answering and calling tools</td>
    <td align="center" width="25%"><img src="https://raw.githubusercontent.com/Nwflower/dsh-claude-style/master/docs/gifs/conducting.gif" width="120" alt="Conducting subagents" /><br />Conducting subagents</td>
  </tr>
  <tr>
    <td align="center" width="25%"><img src="https://raw.githubusercontent.com/Nwflower/dsh-claude-style/master/docs/gifs/notification.gif" width="120" alt="Waiting on you" /><br />Waiting on you</td>
    <td align="center" width="25%"><img src="https://raw.githubusercontent.com/Nwflower/dsh-claude-style/master/docs/gifs/error.gif" width="120" alt="Failed" /><br />Failed</td>
    <td align="center" width="25%"><img src="https://raw.githubusercontent.com/Nwflower/dsh-claude-style/master/docs/gifs/happy.gif" width="120" alt="Finished" /><br />Finished</td>
    <td align="center" width="25%"><img src="https://raw.githubusercontent.com/Nwflower/dsh-claude-style/master/docs/gifs/sleeping.gif" width="120" alt="Asleep" /><br />Asleep</td>
  </tr>
</table>

## Local mascot packs

Import a directory or ZIP under Appearance → Mascot to pin a local character or switch by model. Packs reuse existing scenes with default action rotation, ping-pong frames, clips, a shared reference height and optional audio. The plugin bundles no third-party character artwork and executes no pack code. See [Local mascot packs](docs/MASCOT-PACKS.md) for the format and storage contract.

## Install this fork

Build from this checkout and install the packaged plugin in your web profile. The upstream npm package has a separate release cycle.

```bash
npm ci
npm run build
dsh plugin --profile web add "$PWD/$(npm pack --silent)"
```

Enable one theme at a time and restart DeepSeek Harness after installing. This fork shares the `dsh-claude-style` package name with upstream.

Switch between Claude and DeepSeek styles under Theme style in plugin settings; light and dark modes follow the system. Appearance includes six built-in color presets — Claude, DeepSeek, Parchment, Forest, Dusk and Rose — and lets you edit presets or create, duplicate, rename and delete custom color schemes.

Where the host declares the matching native slots, the home greeting headline, the workspace execution-machine mark and the official team icon on the self-drawn model seat use those slots first, and plugin section groups and custom entries found in search open their section details directly. When the host supports deletion reservations, archived-session deletion holds the write lock before removing storage and archive membership, while storage backends that cannot delete sessions (such as SQLite) refuse explicitly and keep the session. Older hosts without these capabilities keep the previous behavior.

## Fonts

> Anthropic Sans, Anthropic Serif and Anthropic Mono have no public release; this repository only offers personal-study [copies](https://github.com/Nwflower/dsh-claude-style/tree/master/packages/assets/src/fonts/anthropic).

To enable them, install the `.ttf` files on your system, or copy them into `$DSH_HOME/dsh-claude-style/fonts/` and reload the page.

## Documentation

| Document | Contents |
| --- | --- |
| [Architecture](https://github.com/PSandLab/dsh-claude/blob/master/docs/ARCHITECTURE.md) | Repository layout, engine and half boundaries, cross-module invariants |
| [Design tokens](https://github.com/PSandLab/dsh-claude/blob/master/docs/STYLE.md) | Palette, typography, shape, motion and layer rules |
| [Architecture decisions](https://github.com/PSandLab/dsh-claude/blob/master/docs/adr/README.md) | One page per direction: background, decision, consequences, revisiting conditions |
| [Changelog](docs/CHANGELOG.md) | Version history |
| [Contributing](https://github.com/Nwflower/dsh-claude-style/blob/master/CONTRIBUTING.md) | Contribution flow and change-fragment format |

## License

Except where otherwise stated, this repository is licensed under MIT (see [LICENSE](LICENSE)).

The Sodium rendering engine is licensed under the [PolyForm Shield License 1.0.0](packages/client/src/features/sodium/LICENSE). Third-party code and asset notices are listed in [THIRD_PARTY_NOTICES.md](docs/THIRD_PARTY_NOTICES.md).

## Acknowledgements

- "Sodium" (钠) is named after Minecraft's [Sodium](https://github.com/CaffeineMC/sodium) rendering mod; this plugin is not affiliated with it.
- The message navigator follows SherUnlocked-4869's [dsh-plugin-msg-nav](https://github.com/SherUnlocked-4869/dsh-plugin-msg-nav) (MIT).
- The animation frames of Deepy the pixel whale come from the Deepy whale theme pack drawn by calmly-eating-bugs ([@wp3171216237](https://github.com/wp3171216237)), and ship with the plugin by the author's permission; GIFs of all 20 animations are in [docs/gifs/](https://github.com/Nwflower/dsh-claude-style/tree/master/docs/gifs).
- The whale girl pixel emoji set came with issue #224.
- The enhanced animations in the conversation area are modified from [dsh-chat-ux](https://github.com/alm-allen/dsh-chat-ux) (MIT).
- Clawd is a character of Anthropic. Its frames are not covered by the MIT license (see [LICENSE](LICENSE)). This plugin is an unofficial fan work, not affiliated with or endorsed by Anthropic.

## Related projects

> Want to import your Claude Code / Codex session history into DSH and keep the conversation going? Try the author's companion plugin [Nwflower/dsh-chat-import](https://github.com/Nwflower/dsh-chat-import).

## Upstream star history

[![Star History Chart](https://api.star-history.com/svg?repos=Nwflower/dsh-claude-style&type=Date)](https://star-history.com/#Nwflower/dsh-claude-style&Date)
