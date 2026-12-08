// Host-half test: bundled skill is registered through ctx.skills.registerProvider
// and no copy is written to the user skills root. Also covers the one-time cleanup
// of untouched copies left by <=1.3.16 and the preservation of edited ones.
//
// Runs offline and in a temporary HOME so the developer's real ~/.agents is untouched.

import assert from "node:assert/strict";
import { access, copyFile, mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

import { apply, inject, removeLegacySkillCopy, skillProvider } from "../lib/index.js";

const root = fileURLToPath(new URL("..", import.meta.url));
const skillDir = join(root, "skills", "mds-diagram-design");
const skillFile = join(skillDir, "SKILL.md");
const legacyFixture = fileURLToPath(new URL("./fixtures/legacy-skill-1.3.3.md", import.meta.url));

const home = await mkdtemp(join(tmpdir(), "dsh-md-studio-home-"));
const savedHome = { HOME: process.env.HOME, USERPROFILE: process.env.USERPROFILE };
process.env.HOME = home;
process.env.USERPROFILE = home;

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const legacyDir = join(home, ".agents", "skills", "mds-diagram-design");

const checks = [];
function check(label, fn) {
	checks.push([label, fn]);
}

try {
	check("inject declares the skills service", () => {
		for (const service of ["webServer", "systemPrompt", "skills"]) assert.ok(inject.includes(service), `inject missing ${service}`);
	});

	check("provider lists one valid bundled candidate", async () => {
		const candidates = await skillProvider.list({});
		assert.equal(candidates.length, 1);
		const [candidate] = candidates;
		assert.match(candidate.name, /^[a-z0-9]+(?:-[a-z0-9]+)*$/);
		assert.equal(candidate.name, "mds-diagram-design");
		assert.equal(candidate.provider, "dsh-md-studio");
		assert.equal(candidate.source, "bundled");
		assert.equal(typeof candidate.rank, "number");
		assert.deepEqual(candidate.invocation, { modelInvocable: true, userInvocable: true });
		assert.ok(candidate.description.length > 20, "description should come from frontmatter");
		assert.match(candidate.description, /SVG/);
		assert.equal(candidate.resourceBase.kind, "directory");
		assert.equal(candidate.resourceBase.path, skillDir);
		assert.equal(candidate.path, skillFile);
	});

	check("provider loads the package SKILL.md body without frontmatter", async () => {
		const [candidate] = await skillProvider.list({});
		const definition = await skillProvider.get(candidate, {});
		assert.equal(definition.name, candidate.name);
		assert.equal(definition.description, candidate.description);
		assert.equal(definition.source, "bundled");
		assert.equal(definition.provider, "dsh-md-studio");
		assert.ok(definition.content.startsWith("# mds-diagram 绘图规范"));
		assert.ok(!definition.content.includes("name: mds-diagram-design\n"), "frontmatter must not leak into content");
		assert.ok(definition.content.length > 1000);
	});

	check("no legacy copy: cleanup reports missing and creates nothing", async () => {
		assert.equal((await removeLegacySkillCopy()).reason, "missing");
		await assert.rejects(access(legacyDir), { code: "ENOENT" });
	});

	check("apply registers the provider and writes nothing to the user skills root", async () => {
		const registered = [];
		const ctx = {
			effect(fn) {
				const dispose = fn();
				return typeof dispose === "function" ? dispose : () => {};
			},
			webServer: { register: () => () => {} },
			systemPrompt: { section: () => () => {} },
			skills: {
				registerProvider(create) {
					registered.push(create);
					return () => {};
				},
			},
			logger: { warn() {} },
		};
		apply(ctx);
		assert.equal(registered.length, 1);
		assert.equal(registered[0]({ invalidate() {} }), skillProvider);
		await sleep(30);
		await assert.rejects(access(join(home, ".agents")), { code: "ENOENT" });
	});

	check("untouched legacy copy (1.3.3 bytes) is removed", async () => {
		await mkdir(legacyDir, { recursive: true });
		await copyFile(legacyFixture, join(legacyDir, "SKILL.md"));
		const result = await removeLegacySkillCopy();
		assert.equal(result.removed, true);
		assert.equal(result.reason, "legacy-copy");
		await assert.rejects(access(join(legacyDir, "SKILL.md")), { code: "ENOENT" });
		await assert.rejects(access(legacyDir), { code: "ENOENT" });
	});

	check("user-edited legacy copy is preserved and reported", async () => {
		await mkdir(legacyDir, { recursive: true });
		const edited = `${await readFile(legacyFixture, "utf8")}\n\n> 用户本地补充\n`;
		await writeFile(join(legacyDir, "SKILL.md"), edited);
		const result = await removeLegacySkillCopy();
		assert.equal(result.removed, false);
		assert.equal(result.reason, "edited");
		assert.equal(await readFile(join(legacyDir, "SKILL.md"), "utf8"), edited);

		const warnings = [];
		apply({
			effect(fn) { fn(); },
			webServer: { register: () => () => {} },
			systemPrompt: { section: () => () => {} },
			skills: { registerProvider: () => () => {} },
			logger: { warn: (message) => warnings.push(String(message)) },
		});
		await sleep(30);
		assert.ok(warnings.some((message) => message.includes("not a shipped copy")), "edited copy should warn");
		assert.equal(await readFile(join(legacyDir, "SKILL.md"), "utf8"), edited);
	});

	check("apply removes an untouched legacy copy asynchronously", async () => {
		await rm(legacyDir, { recursive: true, force: true });
		await mkdir(legacyDir, { recursive: true });
		await copyFile(legacyFixture, join(legacyDir, "SKILL.md"));
		apply({
			effect(fn) { fn(); },
			webServer: { register: () => () => {} },
			systemPrompt: { section: () => () => {} },
			skills: { registerProvider: () => () => {} },
			logger: { warn() {} },
		});
		await sleep(50);
		await assert.rejects(access(join(legacyDir, "SKILL.md")), { code: "ENOENT" });
	});

	let failed = 0;
	for (const [label, fn] of checks) {
		try {
			await fn();
			console.log(`ok: ${label}`);
		} catch (error) {
			failed += 1;
			console.error(`FAIL: ${label}`);
			console.error(error);
		}
	}
	console.log(`HOST SKILLS ${checks.length - failed}/${checks.length} passed`);
	if (failed > 0) process.exitCode = 1;
} finally {
	process.env.HOME = savedHome.HOME;
	process.env.USERPROFILE = savedHome.USERPROFILE;
	await rm(home, { recursive: true, force: true });
}
