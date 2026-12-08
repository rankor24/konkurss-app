// Collects what the app shows under "Kas jauns": CHANGELOG.md, the package.json version,
// and the recent git commits. Runs on the build machine only, from vite.config.ts.
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { parseChangelog, type BuildInfo, type Commit } from "../src/shared/release-notes.ts";

function git(root: string, args: string[]): string {
	try {
		return execFileSync("git", args, { cwd: root, encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] }).trim();
	} catch {
		return ""; // no git, or not a repository (a build from a zip): the app simply shows no commits
	}
}

export function collectBuildInfo(root: string, now = new Date()): BuildInfo {
	const pkg = JSON.parse(readFileSync(join(root, "package.json"), "utf8")) as { version: string };
	const changelog = join(root, "CHANGELOG.md");
	const releases = existsSync(changelog) ? parseChangelog(readFileSync(changelog, "utf8")) : [];
	const commits: Commit[] = git(root, ["log", "-n", "100", "--no-merges", "--date=short", "--format=%h%x09%ad%x09%s"])
		.split("\n")
		.filter(Boolean)
		.map((l) => {
			const [sha, date, ...rest] = l.split("\t");
			return { sha, date, subject: rest.join("\t") };
		});
	return {
		version: pkg.version,
		commit: git(root, ["rev-parse", "--short", "HEAD"]),
		dirty: git(root, ["status", "--porcelain", "--untracked-files=no"]) !== "",
		builtAt: now.toISOString(),
		releases,
		commits,
	};
}
