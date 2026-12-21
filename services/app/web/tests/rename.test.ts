import { expect, test } from "bun:test";
import {
	mkdirSync,
	mkdtempSync,
	readFileSync,
	rmSync,
	symlinkSync,
	writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";

test.each([
	"you/acme",
	"example-organization/a-deliberately-long-repository-name-for-the-launch-template",
])("rename leaves the site settings lint-clean for %s", (repo) => {
	const root = mkdtempSync(join(tmpdir(), "launch-rename-"));
	const web = join(root, "services", "app", "web");
	const source = join(import.meta.dir, "..");
	try {
		for (const file of [
			"biome.json",
			"src/site.ts",
			"scripts/rename.ts",
			"wrangler.toml",
		]) {
			const target = join(web, file);
			mkdirSync(dirname(target), { recursive: true });
			writeFileSync(
				target,
				readFileSync(join(source, file), "utf8").replaceAll("\r\n", "\n"),
			);
		}
		symlinkSync(
			join(source, "node_modules"),
			join(web, "node_modules"),
			"junction",
		);
		symlinkSync(
			join(source, "../../../node_modules"),
			join(root, "node_modules"),
			"junction",
		);
		const rename = Bun.spawnSync(
			[
				process.execPath,
				"scripts/rename.ts",
				"--name",
				"Acme",
				"--domain",
				"acme.example.com",
				"--repo",
				repo,
			],
			{ cwd: web },
		);
		expect(rename.exitCode, rename.stderr.toString()).toBe(0);
		expect(readFileSync(join(web, "src/site.ts"), "utf8")).toContain(repo);
		const wrangler = readFileSync(join(web, "wrangler.toml"), "utf8");
		expect(wrangler).toContain(`name = "${repo.split("/")[1]}"`);
		expect(wrangler).toContain('PUBLIC_URL = "https://acme.example.com/"');
		expect(wrangler).toContain('pattern = "acme.example.com"');
		expect(wrangler).not.toContain("flisk.si");
		const lint = Bun.spawnSync(
			[process.execPath, "x", "--no-install", "biome", "check", "src/site.ts"],
			{ cwd: web },
		);
		expect(lint.exitCode, lint.stderr.toString()).toBe(0);
	} finally {
		rmSync(root, { recursive: true, force: true });
	}
});
