---
name: dsh-plugin-release-checklist
description: DSH 插件发布前和发布后的完整检查清单。发布前检查版本常量一致性、BOM、构建产物、回归测试、内核版本声明；发布后检查 npm 索引、包内容、GitHub Release、GUI 刷新，并强制补同步两份市场索引（含已归档的 dsh-plugin-market 解档→推送→再归档流程）。当发布 dsh-md-studio 或任何 DSH 插件到 npm/GitHub/插件市场时使用。
metadata:
  vendor: dsh-md-studio
  version: "1.1"
---

# DSH 插件发布检查清单

## 一、发布前检查（Pre-Release）

### 0. DSH 内核版本核对（先做这一项）

**规则：`engines.dsh` 的下限必须等于「实际安装并验证过的内核版本」，不能更早。**

声称支持从未验证过的内核版本是虚假兼容声明 —— 用户按声明在低版本安装后崩溃，比"不声明支持"伤害大得多。

**核对命令**：
```powershell
dsh --version                                   # 实测内核（如 0.2.2-rc.5）
node -e "console.log(require('./package.json').engines.dsh)"   # 当前声明
```

**判定**：
- 声明下限 == 实测版本 → ✅ 可以发布
- 声明下限低于实测版本（如声明 `>=0.2.0-rc.2` 而实测 `0.2.2-rc.5`）→ ❌ 夸大的兼容范围，必须收紧
- 声明下限高于实测版本 → ⚠️ 无法在本机验证，要么降回实测版本，要么在目标版本上真实验证后再发布

**全部载体必须一致**（漏一个就会对外出现两种口径）：

| 载体 | 位置 |
|------|------|
| `package.json` | `engines.dsh`（注意 JSON 里可能是 `\u003e` / `\u003c` 转义形式） |
| 市场索引 | `market-index.json` 的 `plugins[].versions[].engines.dsh` **及其生成脚本**（如 `scripts/generate-market-index.cjs` 硬编码值） |
| README | 中文/英文的「需要 DSH X+」与兼容性段落 |
| 兼容性文档 | `COMPATIBILITY.md` / `INSTALL.md` 的声明与版本矩阵（未验证版本标「未声明/未验证」，不要标 ✅） |
| 其他 | `cordis.patch.yml` 注释、`NOTICE.md`、契约测试里断言的版本串 |

**残留检查**（确认没有旧范围漏网）：
```powershell
Get-ChildItem -Recurse -File -Include *.json,*.md,*.yml,*.mjs,*.js,*.cjs |
  Where-Object { $_.FullName -notmatch 'node_modules|\\lib\\|CHANGELOG' } |
  Select-String -Pattern '0\.2\.[0-9]-rc\.[0-9]|>=0\.2\.0'
```
结果里只应剩「历史说明文字」（如 CHANGELOG 里记录这次纠正），不应剩声明字段。

**收紧下限该发什么版本**：属于兼容性约束变更，对已在旧内核的用户可视为不兼容 → 用补丁版即可（0.x/1.x 均可），但 CHANGELOG 必须写明「此前下限未验证」。

### 1. 版本常量三方一致（最高优先级）

升版本号时，**必须同步修改三处**：

| 文件 | 字段 | 示例 |
|------|------|------|
| `package.json` | `version` | `"1.3.7"` |
| `src/client.js` | `data-md-studio` | `'1.3.7'` |
| `src/renderer.js` | `diagnostics.version` | `'1.3.7'` |

**检查命令**：
```powershell
$pkg = Get-Content package.json -Raw | ConvertFrom-Json
"package.json: $($pkg.version)"
(Get-Content src/client.js -Raw) -match "data-md-studio': '([\d.]+)'" | ForEach-Object { "client.js: $($Matches[1])" }
(Get-Content src/renderer.js -Raw) -match "version: '([\d.]+)'" | ForEach-Object { "renderer.js: $($Matches[1])" }
```

**常见错误**：只改 `package.json` 忘了改源码常量 → npm 包内版本显示旧号 → 用户困惑。

### 2. package.json BOM 检查

`package.json` 首字节必须是 `7b`（`{`），**不能**是 `ef bb bf`（UTF-8 BOM）。

DSH harness 用 `JSON.parse` 读 manifest，BOM 会导致 `SyntaxError: Unexpected token '<BOM>'` 并回滚安装。

**检查命令**：
```powershell
$bytes = [System.IO.File]::ReadAllBytes('package.json')[0..2]
$hex = ($bytes | ForEach-Object { $_.ToString('x2') }) -join ' '
if ($hex -eq 'ef bb bf') { "❌ 有 BOM，必须修复" } else { "✅ 无 BOM" }
```

**修复方法**（PowerShell 写 JSON 会引入 BOM，必须无 BOM 写入）：
```powershell
[System.IO.File]::WriteAllText('package.json', $jsonContent, [System.Text.UTF8Encoding]::new($false))
```

### 3. 构建产物验证

```bash
npm run build
```

**验证 lib/client.js 包含关键函数**（防止 tree-shaking 误删）：
```powershell
$client = Get-Content lib/client.js -Raw
@('widgetCardFromCode','isSvgSource','localFilePath','sessionFileAddressFor') | ForEach-Object {
  "$_: $(if ($client -match $_) { '✅' } else { '❌ 缺失' })"
}
```

### 4. 回归测试

```bash
npm test
```

必须 **24 项全通过**，0 pageErrors，0 externalRequests。

### 5. npm pack 预演

```bash
npm pack --pack-destination /tmp/check
tar -xzf /tmp/check/dsh-md-studio-*.tgz -C /tmp/check
```

**解压后检查**：
- `package/package.json` 版本号正确
- `package/lib/client.js` 中 `data-md-studio` 与 package.json 一致
- `package/package.json` 无 BOM

## 二、发布执行

### GitHub 写操作前查重（强制，2026-12-02 新增）

在 `git push`、`gh release create` 或首次建仓前，先查目标仓库是否已存在：

```powershell
gh repo list BioAIEvolu --limit 1000 --json nameWithOwner,isPrivate,url |
  ConvertFrom-Json |
  Where-Object { $_.nameWithOwner -eq 'BioAIEvolu/<repo>' }
```

- 命中精确 `nameWithOwner` → 复用该仓库，不新建；push / Release 指向它。
- 输出为空 → 核对 owner/repo 拼写与权限，确认无同名仓库后才建。
- 多条或相似名 → 停下核对，不擅自合并或新建。
- 备份类统一复用 `BioAIEvolu/dsh-system-backup`，大文件走 Release 资产；不存在就报用户，不另建备份仓。

### GitHub 同步

```bash
git add -A
git commit -m "release: vX.X.X — <description>"
git push origin main
git tag -a vX.X.X -m "vX.X.X: <description>"
git push origin vX.X.X
```

### GitHub Release

```bash
gh release create vX.X.X ./artifacts/dsh-md-studio-X.X.X.tgz \
  --title "vX.X.X — <description>" \
  --notes-file release-notes-vX.X.X.md
```

**Release notes 必须包含**：
- What's New（用户视角的功能描述）
- Bug Fixes
- 末尾加 Star 引导："If this release helps you, please consider starring the repo"

### npm 发布

```bash
npm publish --access public
```

**注意**：
- npm 不允许同版本覆盖（immutable）
- unpublish 被 2FA 策略阻止（Granular access tokens 无法 unpublish）
- **升版本号是唯一选择**

## 三、发布后检查（Post-Release）

### 1. npm 索引更新验证

npm 发布后有 30-60 秒索引延迟，必须等待：

```powershell
# 等待并轮询
Start-Sleep -Seconds 45
npm view dsh-md-studio dist-tags.latest
# 必须显示新版本号
```

### 2. npm 包内容最终验证

```powershell
$tmpDir = "$env:TEMP\dsh-verify"
npm pack dsh-md-studio@X.X.X --pack-destination $tmpDir
tar -xzf "$tmpDir\*.tgz" -C $tmpDir
# 检查版本常量一致性
```

### 3. GitHub Release 验证

```bash
gh release view vX.X.X --json assets,url --jq '{url: .url, assets: [.assets[].name]}'
```

- 确认 assets 包含 `.tgz` 文件
- 确认 url 可访问

### 4. GUI 加载验证（link 模式）

如果插件通过 `link:` 模式安装到 DSH profile：

**必须提醒用户刷新页面**（F5）或重启 DSH 应用。link 包不会自动热重载。

验证方法：在 DSH 中打开 `window.__dshMdStudio.version`，确认显示新版本号。

### 5. 两份市场索引都要补同步（强制，2026-12-10 新增）

发版后有两个自建索引文件需要指向新版本，**漏一个就会出现"npm 是最新、市场索引是旧版"**：

| 索引 | 位置 | 状态 |
|------|------|------|
| 索引① | 插件仓库自带 `market-index.json` | 正常可写 |
| 索引② | `BioAIEvolu/dsh-plugin-market` 的 `index.json` | ⚠ **仓库已归档（只读）** |

**硬规则：`publishTimestamp` 取 npm 的 `time[版本]` 的 Unix 秒，禁止用 `Date.now()` 或手填。**

```powershell
# 取真实发布时间
$reg = Invoke-RestMethod 'https://registry.npmjs.org/<pkg>' -TimeoutSec 25
[DateTimeOffset]::Parse($reg.time.'<版本>').ToUnixTimeSeconds()
```

**索引② 的归档补推流程**（顺序不能颠倒，且必须先 fetch）：

```powershell
cd D:\Project\DSH\dsh-plugin-market

# 1. 解档（否则 push 报 403 / "This repository was archived so it is read-only"）
gh api -X PATCH repos/BioAIEvolu/dsh-plugin-market -f archived=false --jq '.archived'
Start-Sleep -Seconds 5

# 2. 必须 fetch：远端可能已有别的插件条目（本地落后会导致 non-fast-forward）
git fetch origin --quiet
git log --oneline origin/main -3

# 3. 本地落后时不要强推：重置到远端后重新应用本次条目
#    git reset --hard origin/main
#    再跑"追加 versions[] 条目"的脚本（幂等，按 version 去重、按 publishTimestamp 倒序）

# 4. 追加本次版本条目（脚本模板见下），校验后提交推送
node <追加脚本>.cjs
node D:\Project\DSH\research\validate-market-index.mjs index.json
git add index.json
git -c user.name=BioAIEvolu -c user.email=bio@example.invalid commit -m "release: 补收 <pkg> <版本>（publishTimestamp 取自 npm time）"
git push origin main

# 5. 重新归档，恢复只读
gh api -X PATCH repos/BioAIEvolu/dsh-plugin-market -f archived=true --jq '.archived'

# 6. 验证线上 raw（必须加 cache-buster，否则读到 CDN 旧内容）
$cb = [DateTimeOffset]::UtcNow.ToUnixTimeSeconds()
(Invoke-WebRequest "https://raw.githubusercontent.com/BioAIEvolu/dsh-plugin-market/main/index.json?cb=$cb" -UseBasicParsing).Content |
  ConvertFrom-Json | ForEach-Object { $_.plugins } |
  ForEach-Object { "$($_.name): $($_.versions[0].version) ts=$($_.versions[0].publishTimestamp)" }
```

**追加条目脚本模板**（幂等，可反复跑）：

```js
const fs = require('fs');
const p = 'D:/Project/DSH/dsh-plugin-market/index.json';
const j = JSON.parse(fs.readFileSync(p, 'utf8'));
const plugin = j.plugins.find((x) => x.name === '<pkg>');
for (const a of [{ version: '<版本>', publishTimestamp: <npm时间戳> }]) {
  if (plugin.versions.some((v) => v.version === a.version)) continue;
  plugin.versions.push({
    version: a.version,
    publishTimestamp: a.publishTimestamp,
    source: { type: 'npm', registry: 'https://registry.npmjs.org/' },
    engines: { dsh: '>=0.2.2-rc.5 <0.3.0-0' },  // 必须与 package.json 逐字一致
  });
}
plugin.versions.sort((x, y) => y.publishTimestamp - x.publishTimestamp);
fs.writeFileSync(p, JSON.stringify(j, null, 2) + '\n', 'utf8');
```

**收尾必须核对四处一致**：npm `dist-tags.latest` == GitHub Release tag == 索引① == 索引②；另外 `dshmarket` 目录（`dsh-plugin-catalog`）滞后属上游每日探测缓存，记录观察、不重复催。

## 四、常见问题速查

| 症状 | 根因 | 修复 |
|------|------|------|
| 用户按声明在低版本内核安装后崩溃 | `engines.dsh` 下限低于实测验证版本（声称支持未验证版本） | 收紧下限到实测版本，全载体同步，补丁版重发 |
| 市场索引写的兼容范围与 package.json 不一致 | 只改了 package.json，忘了 market-index 及其生成脚本 | 改生成脚本并重新生成索引 |
| npm 包内版本显示旧号 | 源码版本常量未同步 | 升补丁版本号重新发布 |
| DSH 安装回滚，报 JSON 错误 | package.json 有 BOM | 无 BOM 重写，升版本号重新发布 |
| npm publish 403 | 2FA 策略 | 无法 unpublish，只能升版本号 |
| GUI 中功能未生效 | link 包未重载 | 刷新页面或重启 DSH |
| PowerShell 写 JSON 后 npm 报错 | PowerShell 引入 BOM | 用 `[System.IO.File]::WriteAllText` 无 BOM 写入 |
| `git push` 索引② 报 403 / `This repository was archived so it is read-only` | `dsh-plugin-market` 处于归档只读状态 | 按「三·5」解档 → fetch → 应用条目 → push → 再归档 |
| 索引② push 报 non-fast-forward | 本地落后（远端已有别的插件提交） | 先 `git fetch`；落后则 `git reset --hard origin/main` 后重新应用条目，**不要强推** |
| 索引② raw 读到旧内容 | raw CDN 缓存 | 加 `?cb=<epoch>` 复核，不要重复 push |
| npm 已新版但市场显示旧版 | 只更新了索引①，漏了索引② | 按「三·5」补推索引② |

## 五、版本升级标准流程

```bash
# 1. DSH 内核版本核对（第一项，不可跳过）
#    dsh --version 与 package.json engines.dsh 比对
#    下限 == 实测验证版本；market-index/README/COMPATIBILITY 全载体同步；残留 grep

# 2. 同步三处版本号
#    - package.json
#    - src/client.js 的 data-md-studio
#    - src/renderer.js 的 diagnostics.version

# 3. 构建 + 测试
npm run build
npm test

# 4. 预发布验证
npm pack --pack-destination /tmp/check
# 解压验证版本常量一致

# 5. 提交 + 推送 + 打 tag
git add -A
git commit -m "release: vX.X.X"
git push origin main
git tag -a vX.X.X -m "vX.X.X"
git push origin vX.X.X

# 6. 创建 GitHub Release
gh release create vX.X.X ./artifacts/*.tgz --notes-file release-notes.md

# 7. 发布 npm
npm publish --access public

# 8. 等待索引更新（45-60秒）
Start-Sleep -Seconds 60
npm view <pkg> dist-tags.latest  # 确认指向新版本

# 8.5 补同步两份市场索引（默认跟着发版做，不必再问用户）
#     - 索引① 插件仓库 market-index.json → 指向新版本
#     - 索引② dsh-plugin-market/index.json（仓库已归档）：
#       gh api -X PATCH ... -f archived=false
#       git fetch origin（落后则 reset --hard origin/main 后重新应用条目）
#       追加 versions[] 条目（publishTimestamp 取 npm time[版本]）→ 校验 → push
#       gh api -X PATCH ... -f archived=true
#       带 ?cb=<epoch> 复核 raw 内容

# 9. 最终验证
npm pack <pkg>@X.X.X --pack-destination /tmp/verify
# 解压检查版本常量
```

**收尾口径**：npm `dist-tags.latest`、GitHub Release tag、索引①、索引② 四处必须指向同一版本，`publishTimestamp` 全部取自 npm `time`。dshmarket 目录（`dsh-plugin-catalog`）若仍滞后，只记录不阻塞——那是上游每日探测缓存。
