# Changelog

本项目所有显著变更都记录在此文件中。格式遵循 [Keep a Changelog](https://keepachangelog.com/zh-CN/1.1.0/)，版本遵循语义化版本。

## [1.3.17] - 2026-12-10

### 变更

- **自带 skill 改为 `ctx.skills.registerProvider` 注册**：`mds-diagram-design` 以包内 `skills/mds-diagram-design/SKILL.md` 为唯一来源（每次 catalog/load 现读），不再复制到 `~/.agents/skills/`，也不再覆盖用户本地修改；插件升级后技能自动是新版本。
- 旧版本（≤1.3.16）遗留的未修改副本在启动时按已发布内容的 SHA-256 精确识别并清理；用户改过的副本保持不动，并写一条日志警告（它会覆盖内置版本，直至用户自行删除）。
- 新增 `test/host-skills.mjs`（8 项断言，临时 HOME 隔离）并接入 CI。
- **`dsh-plugin-release-checklist` 技能升到 1.1**：新增「两份市场索引都要补同步」强制章节（索引① 插件仓库、索引② 已归档的 `dsh-plugin-market` 解档→fetch→补条目→push→再归档→cache-buster 复核）、`publishTimestamp` 取 npm `time` 的硬规则、幂等追加脚本模板，常见问题表补 403 归档只读 / non-fast-forward / raw 缓存 / 漏更新索引② 四类症状；合并此前只存在于安装副本的「GitHub 写操作前查重」章节，源码与安装副本收敛。

### 修复

- 修复 #21：启动时静默覆盖用户技能副本、卸载后重建、升级不生效。

## [1.3.16] - 2026-12-05

### Docs

- Added Bug and Feature issue forms, a contribution guide, README feedback badges and a Discussions entry point so users can report problems with structured context.

## [1.3.15] - 2026-11-26

### 修复

- **聊天流 Mermaid 大卡片不再冻半截**：流式输出期间，Mermaid/SVG/数学块卡片由部分文本窗口构建；此前完整文本落地后观察器会因「代码块已在卡片内」而跳过重建，卡片停留在不完整状态。现在已包裹的自有图块同样跟进：流式重写即销毁旧卡片从头重建，文本未变化则跳过以省渲染。
- 观察器排除边界保持不变：非本插件创建的外部部件（文档预览、dsh-mermaid 等来源）继续排除，不受影响。
- GC 收紧：已离开 DOM 的代码块与卡片及时回收（消息卸载/列表虚拟化场景），断连节点不再重复处理。

## [1.3.14] - 2026-11-21

### 安全

- **运行时资源路由加固**：`/dsh-md-studio/runtime` 只服务包内静态资源，现在额外做三件事：跨站请求（`Sec-Fetch-Site: cross-site`）返回 403 且 `Cache-Control: no-store`；响应带 `Cross-Origin-Resource-Policy: same-origin`，让 `<img>/`<script>`/字体等跨源嵌入在浏览器侧直接失败；补 `X-Content-Type-Options: nosniff`。没有 `Sec-Fetch-Site` 的 CLI/离线自检（curl 等）维持可用。
- 新增 `test/runtime-route.mjs`：同源 200、跨站 403、目录穿越 404、非 GET/HEAD 405、HEAD 无 body，已接入 CI。

### 系统提示

- 图表指南补第 3 条硬规则：每个 `<text>` 必须自带 `fill`（不要只写在 `<g>` 上、更不依赖主题默认值），浅色芯片禁止白字/浅字，正文对比度 ≥4.5:1、文字 opacity ≥0.85。

## [1.3.13] - 2026-11-21

### 修复

- **SVG 文字对比度兜底**：删除 `.mds-widget-body text:not([fill])` 这条 CSS 规则——它会把没有 `fill` 属性的 `<text>` 一律涂成主题色（深色主题下是白字），既覆盖 `<g fill>` 的继承，又让压在 `#B5D4F4`/`#9FE1CB` 浅色芯片上的文字变成 **1.3:1 的白底白字**。改为 `ensureSvgTextContrast()`：插入 DOM 后按文字正下方实际绘制的色块算 WCAG 对比度，只在低于 4.5:1（含 opacity 衰减）时纠正，并优先选同色相深墨；作者已选的可读配色（含 `<g fill>` 继承、内联 style、白字压深底）保持原样。
- 文字对比度按几何包含关系判定背景，不依赖 `elementsFromPoint`，因此视口外（文档预览下半部分、长对话）同样生效。

### 工具

- 随包 `mds-diagram-design` 技能升级到 1.1：色板标注实测对比度（6.31–6.60:1），新增「每个 `<text>` 必须自带 `fill`」「浅色芯片禁止白字/浅字」「文字不透明度 ≥0.85」硬规则与反例，并附带零依赖检查脚本 `skills/mds-diagram-design/scripts/check-svg-contrast.mjs`（`--self-test` 接入 CI）。

## [1.3.12] - 2026-11-21

### 修复

- **README 徽章同步内核基线**：中英文 README 的 DSH 徽章由 `0.2.0-rc.2` 改为 `0.2.2-rc.5`（此前徽章仍在对外展示旧下限，与 v1.3.11 收紧后的 engines 不一致）。
- 随包分发的 `dsh-plugin-release-checklist` 技能新增「DSH 内核版本核对」为发布前第 0 步。

## [1.3.11] - 2026-11-20

### 修复

- **DSH 内核兼容声明确实化**：`engines.dsh` 下限由 `0.2.0-rc.2` 收紧为 `>=0.2.2-rc.5 <0.3.0-0`。此前声明的 rc.2 / rc.3 / rc.4 从未在真实内核上验证，属于夸大的兼容范围；现在声明的下限与实际验证基线（`0.2.2-rc.5`）一致。
- README（中英文）、COMPATIBILITY.md、market-index.json 与生成脚本同步更新；COMPATIBILITY 版本矩阵改为只把 `0.2.2-rc.5` 标注为已验证，其余标为未声明。

## [1.3.10] - 2026-11-20

### 新增

- **Mermaid 双引号自动修复**：节点标签内含裸英文双引号（如 `C[TcpFailed 只留"关联在+拒连/超时"]`）不再解析失败，自动包引号并将内部双引号转为单引号后正常渲染（修复 #12）

### 修复

- 已引号包裹的标签（含全角引号）在节点与 `|edge|` 路径上不再被二次包裹；修复含引号的边标签被再包一层产生嵌套转义仍解析失败的问题
- 渲染失败提示补充双引号改写建议
- CI：浏览器测试的 React 运行时改为按需从 devDependencies 生成，恢复 main 分支 CI 绿灯
## [1.3.9] - 2026-11-18

### 新增

- **对话内数学公式渲染**：`$$...$$`、`$...$`、`\(...\)`、`\[...\]`、`\begin{align}` 等定界符在聊天消息中自动渲染为 KaTeX
- 防误判启发式（移植自 dsh-TUI）：价格 `$5`、Shell 变量 `$HOME`、全大写、纯数字不会被误判为公式
- 渲染失败时降级显示原始 TeX 源码（非红色错误标记）
- 公式/源码切换按钮

### 修复

- v1.3.8 npm publish 中断导致版本被 staged，重新发布为 1.3.9

## [1.3.7] - 2026-11-17

### 修复

- 版本常量同步：v1.3.6 升号时遗漏 `src/client.js` 与 `src/renderer.js` 中的版本常量，导致 npm 包内 `data-md-studio` 显示 1.3.5。本次修复并建立一致性检查。

## [1.3.6] - 2026-11-16

### 搜索优化（Markdown 渲染优先）

- package.json 描述前置 "Markdown renderer for DeepSeek Harness"，关键词首位改为 `markdown`，新增 `markdown-renderer` / `markdown-preview` / `markdown-editor` / `mdx`。
- README 标题与首段以 Markdown 渲染为第一卖点，搜索场景表新增"Markdown 渲染/预览/图表/公式"行。
- GitHub topics 用 `markdown-renderer` + `markdown-preview` 替换低价值标签。

## [1.3.5] - 2026-11-16

### 修复与改进

- **对话内 SVG 高度自适应**：修复手写 SVG 卡片在聊天流中被截断的问题，widget 容器现在像宽度一样随内容自适应高度，支持任意高度的架构图/流程图完整显示。
- Mermaid 图和手写 SVG 默认保留 viewBox 原始尺寸，在窄面板中横向滚动；新增"适应宽度"切换。
- 手写 SVG 卡片补齐全屏、缩放、拖动与下载控件；全屏按可视区域自动适配并响应窗口尺寸变化。
- Mermaid 节点配色调整为浅色芯片与深色文字，改善节点文字对比度。
- 绘图 skill 统一标题/底色对比规则，建议 680px 基准画布、紧凑布局、中文实际字宽估算和超宽拆图。
- 增加 1400px 宽 SVG 的滚动、适配、全屏交互回归。

### 搜索优化

- package.json 关键词扩展至 20 个：新增 `svg`、`diagram`、`flowchart`、`chart`、`math`、`gfm`、`table`、`code-highlight` 等高频搜索词。
- README 顶部新增"你能用它做什么"搜索场景对照表，让用户按需求快速定位功能。

## [1.3.4] - 2026-11-06

### 文档

- npm/市场描述与双语 README 明确标注：对话内手写 SVG（裸 `<svg>` 块）直接渲染为正式能力；随包附 mds-diagram-design 绘图规范 skill。

## [1.3.3] - 2026-11-05

### 新增

- **mds-diagram-design 绘图规范 skill 随插件分发**：安装插件即把 skill 装入用户技能目录（~/.agents/skills/），模型画示意图时可用 skill 工具加载完整规范（色板/字体阶/布局/关系表达/自查清单）。数据基于对 WorkBuddy widget 设计系统的逆向取证（REA 运行时证据：8 个真实 widget 源码的配色与主题变量用法）。
- **深色模式画布文字兜底**：widget 卡片内未显式指定 fill 的 `<text>` 自动继承 `var(--dsw-alias-label-primary)`——模型不按规范写时深色模式下也不再瞎。

### 变更

- systemPrompt 绘图指引精简为三条硬规则 + skill 指针（完整规范在 skill 里，避免常驻 token 膨胀）。
- 设计系统换代：浅色底+深色字的 pastel 芯片配色（蓝 #B5D4F4/#0C447C、橙 #FAC775/#633806、绿 #9FE1CB/#085041、紫 #CECBF6/#3C3489），画布级文字一律用 DSH 主题变量——与主题无关的可读性 + 随主题翻转的文字。

## [1.3.4] - 2026-11-06

### 文档

- npm/市场描述与双语 README 明确标注：对话内手写 SVG（裸 `<svg>` 块）直接渲染为正式能力；随包附 mds-diagram-design 绘图规范 skill。

## [1.3.2] - 2026-11-05

### 修复

- **聊天侧裸 SVG 代码块不渲染**（v1.3.0 回归）：observer 的调度入口只放行 mermaid 块，导致"内容以 `<svg` 开头即渲染为组件卡片"的分支成为死代码——模型不用 `mds-diagram` 围栏、直接输出无语言 SVG 块时永远显示为源码。入口条件现在同时放行 mermaid 块与 SVG 块，由定时器回调统一分流。
- **文档侧宽容匹配**：无语言围栏、内容为内联 SVG 文档的代码块，同样水合为组件卡片（兜底模型省略围栏语言的情况）。
- 此后该能力在 README/npm 描述中明确标注："对话内手写 SVG 直接渲染"为正式功能而非隐藏行为。

### 测试

- 新增回归用例：聊天侧无语言 SVG 块 → 组件卡片（标题取自 `<title>`，净化生效）；普通代码块不受影响；文档侧显式 `mds-diagram` 围栏与裸 SVG 围栏双双水合。

## [1.3.1] - 2026-11-01

### 性能（社区贡献 [@lizi87](https://github.com/lizi87)，PR [#2](https://github.com/BioAIEvolu/dsh-md-studio/pull/2)）

- **右侧预览去重复渲染**：`content.eof` 不再是渲染依赖（分页读完不再额外全量重建一遍，也不再让全部 Mermaid 图重排一次）；文本更新经 `requestAnimationFrame` 合并，自动刷新/连续追加不再逐条全量重建。
- **内容级有界缓存**：整篇 sanitized HTML、代码块 highlight、KaTeX 公式、Mermaid SVG（按源码 + 主题）均有上限缓存；翻页、EOF、重复打开不再重跑整条管线。真机基准：10 图文档 4 页追加的主线程任务时间 806ms → 393ms，EOF 翻转 273ms → 0.5ms，连续 3 次文本更新 786ms → 52ms。
- **Mermaid 布局让出主线程**：每个图布局之间 `requestIdleCallback` 让出，多图页面不再连续独占主线程。
- 回归测试：`content.eof` 翻转不得触发文档重建。

### 说明

- 首发渲染（打开一个很大的 `.md`）仍然是全量解析；真正的增量渲染（利用 `content.pages` 偏移）、Mermaid 视口懒渲染、聊天侧 MutationObserver 收窄属于后续工作。

## [1.2.0] - 2026-10-13

### 新增

- **对话内 Mermaid 渲染**：聊天消息里的 ` ```mermaid ` 块就地渲染为图表卡片，与右侧文档预览共用同一渲染管线（语法自动修复、图形/源码切换、全屏、下载 SVG、深浅主题重绘）。
- **流式稳定检测**：AI 正在输出的图表块静默 400ms 后才渲染；输出完成后若内容被重写，自动重建图表。消息卸载（含虚拟列表回收）时自动清理。
- **与 dsh-mermaid 插件共存安全**：监听器互认对方的渲染产物，不双渲染。

### 说明

- 右侧文件预览行为与 1.1.1 完全一致；本次只是把同一渲染能力扩展到对话消息。

## [1.1.1] - 2026-10-09

### 新增

- **Mermaid 语法自动修复**：首次渲染失败时，对 flowchart/graph 源做一次保守修复重试——为含英文括号的节点标签与边标签自动加引号（如 `W2[Codex / Claude Code (ACP)]`），成功后徽章显示"已自动修复"；图形/圆柱等特殊形状括号不受影响。真实世界文档（如含 `(ACP)`、`(IM/Web)` 的架构图）无需改动原文即可渲染。
- 渲染失败提示补充常见错误说明；错误信息移到卡片工具栏下方，长源码时更易发现。

### 修复

- 测试脚本跨平台浏览器探测（Windows/macOS/Linux 系统浏览器与 Playwright 缓存），CI 可用。

## [1.1.0] - 2026-10-09

### 重写

- **接入方式重构**：不再创建独立预览面板或接管对话产物卡片，改为直接接管 DSH **原生右侧文件预览**的 Markdown 渲染器（`sidebar.right.tab.document` 插槽，官方 key，`priority: -100`）。文件读取、权限校验、分页累积、刷新、标签页生命周期全部保留 DSH 原生行为。
- **完全离线**：Mermaid 11.17、markdown-it、DOMPurify、highlight.js、KaTeX 与公式字体全部随包内置，渲染过程零网络请求。

### 新增

- KaTeX 行内 `$...$` 与块级 `$$...$$` 数学公式。
- 脚注（markdown-it-footnote）、任务列表、GFM 表格、标题锚点与文内跳转。
- Mermaid 图表卡片：图形/源码切换、全屏（缩放/拖拽）、下载 SVG、语法错误保留源码并给出原因。
- 代码高亮（highlight.js common 语言集）。
- 深浅主题跟随 DSH 主题自动重绘图表。
- 相对路径图片按文档目录解析，经 DSH 原生鉴权文件接口（`api/file`）读取。
- 文档级“查看源码”切换。

### 安全

- HTML 经 DOMPurify 净化：禁执行 `<script>`/`<iframe>` 等标签与事件属性；Mermaid 输出单独净化；`securityLevel: 'strict'`。
- 本地图片仅接受绝对路径或文档同目录相对路径，拒绝协议相对与控制字符。

### 修复（相对 1.0.0）

- 修复流程图节点文字被 SVG 净化误删的问题（`htmlLabels: false`）。
- 修复深色主题下表格文字对比度不足。
- 修复快速连续打开文件时的陈旧渲染竞态（渲染中止 + 卸载清理）。

### 测试

- 新增真实浏览器自动化测试（`node test/browser.mjs`）：加载与发布一致的 bundle，验证 14 项能力，断言零外部网络请求、零页面异常。
- 新增截图脚本（`node test/screenshots.mjs`）。

### 兼容性

- 适配 DSH `0.2.0-rc.2` 客户端插槽 API；`engines.dsh` 声明 `>=0.2.0-rc.2 <0.3.0-0`。旧版 0.1.x 未验证。

## [1.0.0] - 2026-10-08

首个内部版本：独立分屏预览面板 + 对话内 Mermaid 增强 + 产物卡片行（整合 dsh-mermaid 与 dsh-artifact-preview 思路）。已被 1.1.0 的原生接入方案取代，不再维护。
