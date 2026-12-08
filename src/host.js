// dsh-md-studio host half.
//
// 1. Serves an optional vendored mermaid runtime from ./runtime (offline mode).
// 2. Registers a system-prompt section teaching the model the mds-diagram
//    fence and the theme-variable text rule (the full drawing spec ships as
//    the mds-diagram-design skill, registered below).
// 3. Registers the bundled drawing-spec skill through ctx.skills.registerProvider:
//    the package copy is the only source, read fresh on every list/get. Nothing
//    is written to the user skills root, so user files are never overwritten and
//    an upgrade is picked up immediately. A copy left behind by <=1.3.16 is
//    removed only when its bytes match a shipped SKILL.md exactly; user-edited
//    copies are left untouched (and reported once, since they take precedence).

import { readFile, rm, rmdir } from "node:fs/promises";
import { createHash } from "node:crypto";
import { fileURLToPath } from "node:url";
import { join, normalize, sep } from "node:path";
import { homedir } from "node:os";

const name = "dsh-md-studio";
const inject = ["webServer", "systemPrompt", "skills"];

const RUNTIME_ROUTE = "/dsh-md-studio/runtime";
const runtimeDir = fileURLToPath(new URL("./runtime", import.meta.url));
const SKILL_NAME = "mds-diagram-design";
const PROVIDER_NAME = name;
// Mirrors BUNDLED_SKILL_RANK in @deepseek-ai/dsh-skill (lower rank wins).
const BUNDLED_SKILL_RANK = 600;
const skillSrcDir = fileURLToPath(new URL("../skills/mds-diagram-design", import.meta.url));
const skillSrcFile = join(skillSrcDir, "SKILL.md");

// SHA-256 (LF-normalized) of every SKILL.md shipped through v1.3.16. Used only to
// recognize copies this plugin wrote itself; any other content is treated as user
// work and never removed.
const LEGACY_SKILL_SHA256 = [
  "0a92a59e9bce702639afe1ecbf44a254508d9c355c1d17bc7071eb990589601f", // 1.3.3–1.3.4
  "8d6effcfa7389f6f11c15f247b177489e2bf3344d090bac7e8897aea5e747296", // 1.3.5–1.3.12
  "1888bd7cc89c0cd93fbaf1054a2edb9272b0660db2735db4e5504ce5a89d349d", // 1.3.13–1.3.16
];

const MIME = {
  ".js": "text/javascript; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".map": "application/json; charset=utf-8",
  ".wasm": "application/wasm",
  ".ttf": "font/ttf",
  ".woff": "font/woff",
  ".woff2": "font/woff2",
};

const GUIDELINE = `## 图表组件（mds-diagram）

需要画架构图/流程图/示意图时，优先用 \`\`\`mds-diagram <可选标题> 围栏输出手写 SVG（简单流程继续用 mermaid 围栏）。完整绘图规范（色板/布局/关系表达/自查清单）请用 skill 工具加载 **mds-diagram-design** skill 后遵循。

必须遵守的三条硬规则：
1. 画布级文字（图例、分组标签）用主题变量：style="fill:var(--dsw-alias-label-primary,#1F2937)"——禁止硬编码深灰，深色模式下会不可见。
2. 节点用浅色底+深色字（蓝 #B5D4F4/#0C447C，橙 #FAC775/#633806，绿 #9FE1CB/#085041，紫 #CECBF6/#3C3489），全图最多 4 种语义色，≥3 种时必须有图例。
3. 每个 <text> 必须自带 fill（不要只写在 <g> 上、更不要依赖主题默认值）；浅色芯片禁止白字/浅字，正文对比度 ≥4.5:1，文字 opacity ≥0.85。
4. 根元素 <svg viewBox="0 0 W H" width="100%" font-family="system-ui,sans-serif">，内放 <title>（作为卡片标题），箭头 marker id 加随机后缀防冲突。`;

// 只服务包内静态资源，并把“任意网页都能调用本地路由”的探测面关掉：
// 浏览器的同站加载（应用自身）正常放行，跨站请求直接 403；同时用
// Cross-Origin-Resource-Policy: same-origin 让 <img>/<script>/font 这类跨源嵌入
// 在浏览器侧就失败。没有 Sec-Fetch-Site 的客户端（curl、老浏览器）不属于网页
// 调用场景，照常放行，便于离线自检。
function createRuntimeHandler(dir = runtimeDir) {
  const root = normalize(dir);
  return async function handler(req, res) {
    const security = {
      "x-content-type-options": "nosniff",
      "cross-origin-resource-policy": "same-origin",
    };
    if (req.method !== "GET" && req.method !== "HEAD") {
      res.writeHead(405, { ...security, allow: "GET, HEAD" });
      res.end();
      return;
    }
    const site = String(req.headers?.["sec-fetch-site"] ?? "").toLowerCase();
    if (site === "cross-site") {
      res.writeHead(403, { ...security, "cache-control": "no-store" });
      res.end();
      return;
    }
    const url = new URL(req.url ?? "/", "http://dsh.invalid");
    let rel;
    try {
      rel = decodeURIComponent(url.pathname.slice(RUNTIME_ROUTE.length));
    } catch {
      res.writeHead(400, security);
      res.end();
      return;
    }
    rel = rel.replace(/^\/+/, "");
    if (!rel || rel.includes("..") || rel.includes("\0") || rel.includes("\\") || /[:*?"<>|]/.test(rel)) {
      res.writeHead(404, security);
      res.end();
      return;
    }
    const target = normalize(join(root, rel));
    if (target !== root && !target.startsWith(root + sep)) {
      res.writeHead(404, security);
      res.end();
      return;
    }
    try {
      const body = await readFile(target);
      const dot = target.lastIndexOf(".");
      const ext = dot === -1 ? "" : target.slice(dot).toLowerCase();
      res.writeHead(200, {
        ...security,
        "content-type": MIME[ext] ?? "application/octet-stream",
        "cache-control": "public, max-age=86400",
      });
      res.end(req.method === "HEAD" ? undefined : body);
    } catch {
      res.writeHead(404, security);
      res.end();
    }
  };
}

// Minimal YAML-frontmatter reader: the bundled skill only needs `description`,
// and reading it here keeps the package file authoritative on every list/get.
function parseSkillMarkdown(text) {
  const match = /^---\r?\n([\s\S]*?)\r?\n---[ \t]*\r?\n?/.exec(text);
  if (match === null) return { meta: {}, body: text };
  const meta = {};
  for (const line of match[1].split(/\r?\n/)) {
    const entry = /^([A-Za-z0-9_-]+)\s*:\s*(.*)$/.exec(line);
    if (entry !== null && entry[2] !== "") meta[entry[1]] = entry[2].trim().replace(/^(['"])(.*)\1$/, "$2");
  }
  return { meta, body: text.slice(match[0].length) };
}

function skillDescription(meta, body) {
  const described = typeof meta.description === "string" ? meta.description.trim() : "";
  if (described !== "") return described;
  for (const line of body.split(/\r?\n/)) {
    const text = line.trim();
    if (text !== "" && !text.startsWith("#")) return text.slice(0, 300);
  }
  return `${SKILL_NAME} drawing specification`;
}

async function readBundledSkill(options) {
  const raw = await readFile(skillSrcFile, { encoding: "utf8", signal: options?.signal });
  options?.signal?.throwIfAborted?.();
  const { meta, body } = parseSkillMarkdown(raw);
  return { description: skillDescription(meta, body), content: body.trim(), path: skillSrcFile };
}

const INVOCATION = { modelInvocable: true, userInvocable: true };

const skillProvider = {
  name: PROVIDER_NAME,
  async list(options) {
    let skill;
    try {
      skill = await readBundledSkill(options);
    } catch (error) {
      if (error?.code === "ENOENT") return []; // skill not bundled — noop
      throw error;
    }
    return [{
      name: SKILL_NAME,
      description: skill.description,
      invocation: { ...INVOCATION },
      provider: PROVIDER_NAME,
      source: "bundled",
      rank: BUNDLED_SKILL_RANK,
      locator: { path: skillSrcFile, directory: skillSrcDir },
      resourceBase: { kind: "directory", path: skillSrcDir },
      path: skill.path,
    }];
  },
  async get(_candidate, options) {
    let skill;
    try {
      skill = await readBundledSkill(options);
    } catch (error) {
      if (error?.code === "ENOENT") return undefined;
      throw error;
    }
    return {
      name: SKILL_NAME,
      description: skill.description,
      invocation: { ...INVOCATION },
      provider: PROVIDER_NAME,
      source: "bundled",
      resourceBase: { kind: "directory", path: skillSrcDir },
      path: skill.path,
      content: skill.content,
    };
  },
};

// Remove a legacy copy only when it is byte-for-byte a shipped SKILL.md.
// Returns { removed, reason, path }: reason is "missing" | "edited" | "legacy-copy".
async function removeLegacySkillCopy() {
  const dir = join(homedir(), ".agents", "skills", SKILL_NAME);
  const file = join(dir, "SKILL.md");
  let text;
  try {
    text = await readFile(file, "utf8");
  } catch {
    return { removed: false, reason: "missing", path: file };
  }
  const digest = createHash("sha256").update(text.replace(/\r\n/g, "\n"), "utf8").digest("hex");
  if (!LEGACY_SKILL_SHA256.includes(digest)) return { removed: false, reason: "edited", path: file };
  await rm(file, { force: true });
  try {
    await rmdir(dir); // only when the user left nothing else in it
  } catch { /* keep the directory and any user files */ }
  return { removed: true, reason: "legacy-copy", path: file };
}

function apply(ctx) {
  ctx.effect(
    () =>
      ctx.webServer.register({
        kind: "prefix",
        path: RUNTIME_ROUTE,
        handler: createRuntimeHandler(),
      }),
    "dsh-md-studio: vendored runtime route",
  );
  ctx.effect(
    () => ctx.systemPrompt.section({
      name: "mds-diagram-guidelines",
      order: 5200,
      text: GUIDELINE,
    }),
    "dsh-md-studio: diagram design guidelines",
  );
  ctx.effect(
    () => ctx.skills.registerProvider(() => skillProvider),
    "dsh-md-studio: bundled drawing-spec skill",
  );
  removeLegacySkillCopy()
    .then((result) => {
      if (result.reason === "edited") {
        ctx.logger?.warn?.(
          `dsh-md-studio: ${result.path} is not a shipped copy; leaving it untouched ` +
          "(it overrides the bundled skill until removed)",
        );
      }
    })
    .catch(() => {});
}

export { apply, createRuntimeHandler, inject, name, removeLegacySkillCopy, skillProvider };
