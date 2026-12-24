<div align="center">

# DSH Claude Style

**为 DeepSeek Harness 打造的 Claude 风格工作区，保留 DeepSeek 小鲸鱼与品牌标识。**

本分支基于 [Nwflower 的 DSH Claude Style](https://github.com/Nwflower/dsh-claude-style) 开发。

[![简体中文](https://img.shields.io/badge/lang-%E7%AE%80%E4%BD%93%E4%B8%AD%E6%96%87-red.svg)](README.md)
[![English](https://img.shields.io/badge/lang-English-blue.svg)](README.en.md)

</div>

## 预览

新配置默认搭配 DeepSeek 标识、Claude 暖色与像素小螃蟹。已有配置保留原先的选择。在工作台首页可继续最近的会话，展开活动面板查看使用情况，也可比较最近两周的用量。

按 **⌘K** 或 **Ctrl+K** 打开命令面板，可选择开启纸张纹理。在高亮代码块上点击 **#** 可切换行号。下图展示浅色与深色模式中的示例会话。

<table>
  <tr>
    <td align="center" width="50%"><img src="docs/screenshots/desk-home-light.png" alt="DeepSeek 编程首页（浅色）" /></td>
    <td align="center" width="50%"><img src="docs/screenshots/desk-home-dark.png" alt="DeepSeek 编程首页（深色）" /></td>
  </tr>
  <tr>
    <td align="center" width="50%"><img src="docs/screenshots/desk-conversation-light.png" alt="DeepSeek 对话界面（浅色）" /></td>
    <td align="center" width="50%"><img src="docs/screenshots/desk-conversation-dark.png" alt="DeepSeek 对话界面（深色）" /></td>
  </tr>
</table>

> 也可在「外观」中选择像素小鲸鱼 Deepy。

<table>
  <tr>
    <td align="center" width="25%"><img src="https://raw.githubusercontent.com/Nwflower/dsh-claude-style/master/docs/gifs/idle.gif" width="120" alt="空闲" /><br />空闲</td>
    <td align="center" width="25%"><img src="https://raw.githubusercontent.com/Nwflower/dsh-claude-style/master/docs/gifs/thinking.gif" width="120" alt="思考" /><br />思考</td>
    <td align="center" width="25%"><img src="https://raw.githubusercontent.com/Nwflower/dsh-claude-style/master/docs/gifs/typing.gif" width="120" alt="写回答、调用工具" /><br />写回答、调用工具</td>
    <td align="center" width="25%"><img src="https://raw.githubusercontent.com/Nwflower/dsh-claude-style/master/docs/gifs/conducting.gif" width="120" alt="指挥子代理" /><br />指挥子代理</td>
  </tr>
  <tr>
    <td align="center" width="25%"><img src="https://raw.githubusercontent.com/Nwflower/dsh-claude-style/master/docs/gifs/notification.gif" width="120" alt="等你操作" /><br />等你操作</td>
    <td align="center" width="25%"><img src="https://raw.githubusercontent.com/Nwflower/dsh-claude-style/master/docs/gifs/error.gif" width="120" alt="失败" /><br />失败</td>
    <td align="center" width="25%"><img src="https://raw.githubusercontent.com/Nwflower/dsh-claude-style/master/docs/gifs/happy.gif" width="120" alt="完成" /><br />完成</td>
    <td align="center" width="25%"><img src="https://raw.githubusercontent.com/Nwflower/dsh-claude-style/master/docs/gifs/sleeping.gif" width="120" alt="睡着" /><br />睡着</td>
  </tr>
</table>

## 本地角色包

在「外观 → 吉祥物」导入目录或 ZIP，即可固定本地角色或按模型切换。角色包复用现有场景，支持默认动作轮播、往返帧、选段、统一基准身高和可选音效。插件不捆绑第三方角色素材，也不执行包内代码。制作格式与存储说明见[本地角色包](docs/MASCOT-PACKS.md)。

## 安装本分支

在本仓库根目录构建插件并安装到网页配置。上游 npm 包单独发布。

```bash
npm ci
npm run build
dsh plugin --profile web add "$PWD/$(npm pack --silent)"
```

本分支与上游共用 `dsh-claude-style` 包名。同一时刻只启用一个主题，安装后重启 DeepSeek Harness。

在插件设置的「主题风格」中切换 Claude 与 DeepSeek 风格，明暗外观跟随系统。外观设置内置 Claude、DeepSeek、羊皮纸、森林、暮色、蔷薇六套配色预设，支持修改预设，或新建、复制、重命名与删除配色方案。

在提供对应原生扩展点的宿主上，首页问候标题、工作区远程执行机标记与自绘模型座位的官方团队图标优先使用宿主原生插槽；搜索结果中的插件扩展分组与自定义条目可直接打开对应分组详情。宿主支持删除预留时，已归档会话删除先持有写锁再移除存储与归档，不支持删除的存储后端（如 SQLite）会明确提示并保留会话。未声明这些能力的旧版宿主继续使用原有实现。

## 字体

> Anthropic Sans、Anthropic Serif 与 Anthropic Mono 未公开发行；本仓库仅提供仅供个人研究使用的[副本](https://github.com/Nwflower/dsh-claude-style/tree/master/packages/assets/src/fonts/anthropic)。

启用方式二选一：安装进操作系统，或将 `.ttf` 文件复制到 `$DSH_HOME/dsh-claude-style/fonts/` 后刷新页面。

## 文档

| 文档 | 说明 |
| --- | --- |
| [架构](https://github.com/PSandLab/dsh-claude/blob/master/docs/ARCHITECTURE.md) | 仓库结构、引擎与两半边边界、跨模块不变量 |
| [设计令牌](https://github.com/PSandLab/dsh-claude/blob/master/docs/STYLE.md) | 配色、字体、形状、动效与层级规则 |
| [架构决策](https://github.com/PSandLab/dsh-claude/blob/master/docs/adr/README.md) | 方向性决策记录：背景、决定、后果与重审条件 |
| [更新日志](docs/CHANGELOG.md) | 版本历史 |
| [贡献指南](https://github.com/Nwflower/dsh-claude-style/blob/master/CONTRIBUTING.md) | 贡献流程与变更记录格式 |

## 许可

除特别说明，本仓库以 MIT 授权（见 [LICENSE](LICENSE)）。

钠（Sodium）渲染引擎以 [PolyForm Shield 1.0.0](packages/client/src/features/sodium/LICENSE) 授权。第三方代码与资源许可见 [THIRD_PARTY_NOTICES.md](docs/THIRD_PARTY_NOTICES.md)。

## 鸣谢

- 「钠 / Sodium」取名致敬 Minecraft 的 [Sodium](https://github.com/CaffeineMC/sodium) 渲染优化模组，本插件与它无关。
- 消息导航参考 SherUnlocked-4869 的 [dsh-plugin-msg-nav](https://github.com/SherUnlocked-4869/dsh-plugin-msg-nav)（MIT）。
- Deepy 小鲸鱼的动画帧图来自 calmly-eating-bugs（[@wp3171216237](https://github.com/wp3171216237)）绘制的主题包，经作者授权随插件发布；全部 20 个动画的 GIF 见 [docs/gifs/](https://github.com/Nwflower/dsh-claude-style/tree/master/docs/gifs)。
- 鲸娘像素表情来自 issue #224。
- 对话区的增强动效改自 [dsh-chat-ux](https://github.com/alm-allen/dsh-chat-ux)（MIT）。
- Clawd 是 Anthropic 的角色形象，其帧图不在 MIT 许可范围内（见 [LICENSE](LICENSE)）。本插件是非官方爱好者作品，与 Anthropic 没有关联。

## 友链

> 想把 Claude Code / Codex 等外部代理的会话历史导入 DSH 接着聊？推荐作者的另一个插件 [Nwflower/dsh-chat-import](https://github.com/Nwflower/dsh-chat-import)。

## 上游项目星标历史

[![Star History Chart](https://api.star-history.com/svg?repos=Nwflower/dsh-claude-style&type=Date)](https://star-history.com/#Nwflower/dsh-claude-style&Date)
