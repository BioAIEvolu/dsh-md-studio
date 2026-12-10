# v1.3.17 — 技能注册改为 provider，升级即生效；发布清单技能补齐市场索引同步

## 修复

- **自带技能不再覆盖用户副本**（#21）：`mds-diagram-design` 改为通过 `ctx.skills.registerProvider` 注册，以包内 `skills/mds-diagram-design/SKILL.md` 为唯一来源，每次 catalog/load 现读。此前插件启动会把技能复制到 `~/.agents/skills/` 并静默覆盖用户改动，卸载还会重建目录。
- **旧副本按内容精确清理**：≤1.3.16 遗留的、与已发布内容逐字节一致的副本会在启动时删除；用户改过的副本保持不动并写日志警告（它会覆盖内置版本，直至用户自行删除）。
- 新增 `test/host-skills.mjs`（8 项断言，临时 HOME 隔离）并接入 CI。

## 技能更新

- **`dsh-plugin-release-checklist` 升到 1.1**，发版后会带着做：
  - 「两份市场索引都要补同步」强制章节：索引① 插件仓库 `market-index.json`、索引② `dsh-plugin-market/index.json`（**仓库已归档只读**，push 会 403，需 解档 → fetch → 补条目 → push → 再归档 → `?cb=` 复核）。
  - `publishTimestamp` 硬规则：取 npm `time[版本]` 的 Unix 秒，禁止 `Date.now()` / 手填。
  - 幂等追加脚本模板（按 version 去重、按时间倒序、engines 与 package.json 逐字一致）。
  - 常见问题表补 4 类症状：403 归档只读、non-fast-forward、raw CDN 缓存、只更新索引① 漏索引②。
  - 合并此前只存在于安装副本的「GitHub 写操作前查重」章节，源码与安装副本收敛。

## 验证

- `test/browser.mjs` 全绿（含 SVG 文字对比度、聊天内渲染、暗色主题）
- `test/runtime-route.mjs` 全绿（同源 200 / 跨站 403 / 穿越 404 / 405 / HEAD 无 body）
- `test/host-skills.mjs` 8/8 通过
- `check-svg-contrast.mjs --self-test` 通过（坏例子全部报错，调色板例子全部通过）

## 升级说明

- 客户端刷新页面（F5）即可拿到新渲染代码。
- 技能注册逻辑在 host 半，**需完全重启 DSH** 才生效。

---

⭐ 如果这个插件帮你把文档和图表看清了，欢迎给 [dsh-md-studio](https://github.com/BioAIEvolu/dsh-md-studio) 点个 Star。
