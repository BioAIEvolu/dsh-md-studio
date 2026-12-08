<div align="center">

# 📄 Markdown Studio — DSH Markdown 渲染插件

**DeepSeek Harness 的 Markdown 渲染器：GFM 表格 · 代码高亮 · Mermaid 流程图 · SVG 架构图 · KaTeX 公式 · 完全离线**

DSH 最完整的 Markdown 渲染插件。接管右侧文件预览 + 对话消息双场景，把 Markdown 文档、Mermaid 图表、手写 SVG 架构图、数学公式、GFM 表格一次看全。

渲染引擎随插件内置，**完全离线可用** · 无需改动你的文档 · 停用即恢复官方渲染器

[![CI](https://github.com/BioAIEvolu/dsh-md-studio/actions/workflows/ci.yml/badge.svg)](https://github.com/BioAIEvolu/dsh-md-studio/actions/workflows/ci.yml)
[![npm](https://img.shields.io/npm/v/dsh-md-studio)](https://www.npmjs.com/package/dsh-md-studio)
[![npm downloads](https://img.shields.io/npm/dm/dsh-md-studio)](https://www.npmjs.com/package/dsh-md-studio)
[![GitHub stars](https://img.shields.io/github/stars/BioAIEvolu/dsh-md-studio?style=social)](https://github.com/BioAIEvolu/dsh-md-studio/stargazers)
[![GitHub forks](https://img.shields.io/github/forks/BioAIEvolu/dsh-md-studio?style=social)](https://github.com/BioAIEvolu/dsh-md-studio/network/members)
[![Awesome DSH Plugin](https://awesome-dsh-plugin.com/badge.svg)](https://awesome-dsh-plugin.com)
[![GitHub release](https://img.shields.io/github/v/release/BioAIEvolu/dsh-md-studio)](https://github.com/BioAIEvolu/dsh-md-studio/releases)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)
[![DSH](https://img.shields.io/badge/DeepSeek%20Harness-0.2.2--rc.5-blue)](https://github.com/deepseek-ai/deepseek-harness)
[![English](https://img.shields.io/badge/docs-English-green)](README.en.md)
[![Issues](https://img.shields.io/github/issues/BioAIEvolu/dsh-md-studio?style=flat-square)](https://github.com/BioAIEvolu/dsh-md-studio/issues)
[![Discussions](https://img.shields.io/github/discussions/BioAIEvolu/dsh-md-studio?style=flat-square)](https://github.com/BioAIEvolu/dsh-md-studio/discussions)

如果这个项目帮到了你，请考虑 ⭐ **Star** 支持一下，让更多人发现它！

[同一份 Mermaid 代码块：官方预览 vs Markdown Studio](docs/images/before-after.png)

</div>

---

## 🔍 你能用它做什么

| 搜索场景 | Markdown Studio 提供 |
|---|---|
| **Markdown 渲染 / Markdown 预览** | DSH 最完整的 Markdown 渲染器：接管右侧文件预览 + 对话消息，GFM 表格/任务列表/脚注/删除线/代码高亮全支持 |
| **Markdown 图表** | Markdown 里的 Mermaid 代码块就地渲染为彩色 SVG 图，不是源码 |
| **Markdown 数学公式** | KaTeX 渲染行内 `$...$` 与块级 `$$...$$` 公式 |
| **Mermaid 流程图渲染** | 流程图、时序图、甘特图、饼图、类图等 Mermaid 11 全系图型 |
| **SVG 架构图 / 示意图** | 模型输出手写 SVG（`mds-diagram` 围栏或裸 `<svg>` 块）自动渲染为主题卡片 |
| **对话内图表** | 聊天消息中的 Mermaid / SVG 代码块自动渲染，无需打开文档 |

## 为什么需要它

DeepSeek Harness 的右侧文件预览很好用，但 **Mermaid 代码块只会显示为一堆源码**——架构图、时序图、流程图全都要靠想象。外部方案要么需要开独立面板、要么依赖 CDN 联网。

**Markdown Studio 直接接管原生预览的 Markdown 渲染器**：文件读取、权限校验、刷新、标签页这些全部保留 DSH 原生行为，只有"画"的部分被增强。渲染引擎（Mermaid / markdown-it / KaTeX / highlight.js / DOMPurify）**随插件打包**，断网也能看图。

| 官方预览 | Markdown Studio |
|---|---|
| `​```mermaid` 显示为代码块 | 就地渲染为 SVG 图 + 工具栏 |
| 长文档来回滚动 | 图文混排，所见即所得 |

## ✨ 特性

- **📈 对话内 + 文档预览双渲染**：聊天消息里的 Mermaid 块与右侧打开的 Markdown 文档，用同一套管线就地渲染成彩色 SVG 图
- **🖼️ 对话内手写 SVG 直接渲染**：模型在聊天中输出裸 `<svg>` 代码块（无需任何围栏语言）即自动渲染为主题卡片——不依赖模型记住 `mds-diagram` 语法
- **🎨 现代彩色主题**：基于 mermaid base 主题自定义亮/暗双套 themeVariables——蓝紫主色 + 多彩辅色（饼图/甘特图/gitGraph 各自成套），平滑曲线 + 呼吸间距，告别默认灰紫
- **🧩 mds-diagram SVG 组件 + 绘图规范 skill**：模型可输出手写 SVG（`mds-diagram` 围栏或裸 `<svg>` 块），渲染为主题卡片；插件内置 `mds-diagram-design` 绘图规范 skill（通过 `ctx.skills.registerProvider` 注册、包内 SKILL.md 为唯一来源，不写用户技能目录，模型按需加载）——pastel 芯片配色、字体阶、布局网格、关系表达惯例、深浅主题适配与自查清单，设计系统源自 WorkBuddy widget 设计体系的逆向取证
- **🎯 文字对比度兜底**：浅色芯片上的文字按 WCAG 实际计算（正文 ≥4.5:1，含 opacity 衰减），白字压浅底这类 1.3:1 的写法会被自动纠正为同色相深墨；skill 另附零依赖检查脚本 `check-svg-contrast.mjs`，写图前先跑一遍即可避免"底色和字都太浅"
- **📈 Mermaid 图表**：流程图、时序图、甘特图、饼图等 Mermaid 11 全系图型；每张图带 **图形/源码切换 · 全屏（缩放/拖拽）· 下载 SVG** 工具栏；深浅主题自动重绘
- **🩹 语法自动修复**：真实文档里最常见的 `W2[Codex / Claude Code (ACP)]` 这类"标签含英文括号"语法错误，**自动修复后照常渲染**，并在徽章标注"已自动修复"——不用改你的文档
- **📐 KaTeX 数学公式**：行内 `$...$` 与块级 `$$...$$`（文档预览）
- **📝 完整 GFM**：表格、任务列表、脚注、删除线、标题锚点跳转
- **🎨 代码高亮**：highlight.js 常用语言集
- **🖼️ 本地图片**：相对路径按文档目录解析，经 DSH 原生鉴权接口读取
- **📴 完全离线**：渲染零网络请求（有自动化测试断言兜底）；作者写在文档里的远程图片仍按原 URL 加载
- **🛡️ 安全**：DOMPurify 双重净化（文档 HTML + 图表 SVG），禁执行脚本；Mermaid `strict` 模式

## 📸 截图

| 深色主题 | |
|---|---|
| ![深色主题完整渲染](docs/images/demo-dark.png) | ![浅色主题完整渲染](docs/images/demo-light.png) |
| 深色 | 浅色 |

## 🚀 安装

> 需要 DeepSeek Harness `0.2.2-rc.5+`（已在 0.2.2-rc.5 验证，见 [兼容性](#️-兼容性)）

**方式一 · 可视化插件市场（dshmarket）**
在 DSH 设置 → 插件 → 市场中搜索 `dsh-md-studio`。

**方式二 · 命令行（GitHub）**
```sh
dsh plugin --profile desktop add github:BioAIEvolu/dsh-md-studio
```

**方式三 · 命令行（npm，发布后可用）**
```sh
dsh plugin --profile desktop add dsh-md-studio
```

安装后重启 DSH Desktop，在右侧打开任意 `.md` 文件即可。

## 📖 使用

打开 Markdown 文件后：

- 文档顶部出现 **Markdown Studio** 标识与 **查看源码** 按钮（整篇源码/渲染视图切换）
- 每个 Mermaid 图表自带工具栏：**图形 / 源码 / 全屏 / 下载 SVG**
- 全屏模式支持滚轮缩放、拖拽平移、一键适应
- 语法错误的图表保留源码并给出原因，**不影响文档里其他图表**
- 不想用了？在插件管理中停用，官方渲染器原样恢复

试试仓库里的 [docs/demo.md](docs/demo.md)——一份覆盖全部特性的验证文档。

## 🧠 工作原理

不扫描页面 DOM、不开独立窗口，而是注册 DSH 文档预览的**官方扩展插槽**，以更高优先级接管官方 Markdown 渲染键：

```mermaid
flowchart LR
    A[打开 .md 文件] --> B[DSH 原生文件预览]
    B --> C{document slot}
    C -->|Markdown Studio 接管| D[本插件渲染器]
    C -->|其他类型保持官方| E[PDF / 图片 / Excel / 代码]
    D --> F[markdown-it + GFM]
    D --> G[Mermaid 图表]
    D --> H[KaTeX 公式]
    F --> I[DOMPurify 净化]
    G --> I
    I --> O[右侧标签页渲染]
```

- 文件读取、分页、刷新、生命周期仍由 DSH 管理——插件只负责"画"
- 通过实时 Inspect 验证插槽注册：本插件 `active: true`，官方 Markdown 渲染器自动让位

## ✅ 质量保障

`node test/browser.mjs` 加载与发布完全一致的 bundle，在真实 Chromium 中断网验证（**零网络请求、零页面异常** 断言）：

| 验证项 | |
|---|---|
| Mermaid 四类图渲染 + 节点文字可见 | ✅ |
| 含括号标签自动修复 | ✅ |
| GFM 表格 / 任务列表 / 脚注 | ✅ |
| 行内 + 块级 KaTeX | ✅ |
| 代码高亮 | ✅ |
| 图形/源码切换、全屏、SVG 下载 | ✅ |
| 深浅主题重绘 | ✅ |
| 非法图表隔离（一图坏不拖累整页） | ✅ |
| XSS 净化（脚本不执行） | ✅ |
| 快速切换文件无陈旧渲染 | ✅ |
| 卸载清理 | ✅ |

## ⚠️ 兼容性

- 适配 **DSH `0.2.2-rc.5`**（已在 0.2.2-rc.5 实测验证）（`engines.dsh: >=0.2.2-rc.5 <0.3.0-0`）；其他版本未验证，升级 DSH 后如插槽 API 变更请提 issue
- 文档上限 200 万字符；单图 5 万字符 / 2000 行 / 2000 边
- Mermaid 输出经净化：图表内的交互点击、外部图片引用会被禁用

## 🛠️ 从源码构建

```sh
pnpm install --ignore-scripts
node scripts/build.mjs        # 产出 lib/（含字体与三方授权清单）
node test/browser.mjs         # 真实浏览器测试
node test/screenshots.mjs     # 重新生成文档截图
pnpm pack                     # 打包 dsh-md-studio-x.y.z.tgz
```

构建产物 `lib/client.js` 为 DSH ModuleLoader 工厂格式，仅依赖宿主 React，其余依赖全部打包。

## 🗺️ Roadmap

- [x] 对话内 Mermaid 渲染（v1.2 已实现；与 [dsh-mermaid](https://github.com/MrmoLabs/dsh-mermaid) 插件共存安全，互不双渲染）
- [ ] 图表导出 PNG
- [ ] 目录（TOC）侧栏
- [ ] 设置页（字号、图表方向）

## 🙏 致谢

- [dsh-mermaid](https://github.com/MrmoLabs/dsh-mermaid)（MrmoLabs）与 [dsh-artifact-preview](https://github.com/nirvanaslash/dsh-artifact-preview)（nirvanaslash）——1.0 版的整合来源，1.1 的交互设计参考
- 渲染库：[Mermaid](https://mermaid.js.org/) · [markdown-it](https://github.com/markdown-it/markdown-it) · [DOMPurify](https://github.com/cure53/DOMPurify) · [highlight.js](https://highlightjs.org/) · [KaTeX](https://katex.org/)，完整授权见 [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md)

## ⭐ 支持项目

如果这个插件帮你省掉了"改文档语法"和"切窗口看图"的时间，欢迎点个 Star。

## 💬 反馈与讨论

- **Bug 与功能建议**：[GitHub Issues](https://github.com/BioAIEvolu/dsh-md-studio/issues/new/choose)（已提供 Bug / Feature 模板）
- **使用问题与讨论**：[Discussions](https://github.com/BioAIEvolu/dsh-md-studio/discussions)
- **贡献指南**：[CONTRIBUTING.md](CONTRIBUTING.md)
- **提交 PR**：欢迎修复文档、补充测试和改进渲染兼容性，请在 PR 中附上验证结果。

English documentation: [README.en.md](README.en.md)

## License

[MIT](LICENSE) © BioAIEvolu
