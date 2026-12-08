import { after, test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createElement as h } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { collectBuildInfo } from "../scripts/build-info.ts";
import { UNRELEASED, allNoteKeys, commitsSince, compareVersions, markSeen, parseChangelog, whatsNew, type BuildInfo } from "../src/shared/release-notes.ts";
import { ReleaseList, WhatsNewDialog, WhatsNewPanel } from "../src/renderer/screens/WhatsNew.tsx";

const ROOT = join(import.meta.dirname, "..");
const tmp = mkdtempSync(join(tmpdir(), "konkurss-notes-"));
after(() => rmSync(tmp, { recursive: true, force: true }));

test("CHANGELOG.md: has an Unreleased section and a section for the package.json version", () => {
	const releases = parseChangelog(readFileSync(join(ROOT, "CHANGELOG.md"), "utf8"));
	const { version } = JSON.parse(readFileSync(join(ROOT, "package.json"), "utf8"));
	assert.equal(releases[0]?.version, UNRELEASED, "the top section is Unreleased, where new notes go");
	const current = releases.find((r) => r.version === version);
	assert.ok(current, `CHANGELOG.md needs a "## [${version}] - date" section: bump both together`);
	assert.ok(current.date, "a released version carries its date");
	assert.ok(current.groups.some((g) => g.items.length > 0), "the current version has at least one note");
	const versions = releases.filter((r) => r.version !== UNRELEASED).map((r) => r.version);
	assert.deepEqual([...versions].sort((a, b) => compareVersions(b, a)), versions, "newest first");
});

test("parseChangelog: versions, dates, Latvian and English groups, continued lines, markdown made plain", () => {
	const md = [
		"# Changelog",
		"- intro bullets before any version are ignored",
		"## [Unreleased]",
		"### Added",
		"- **Bold** thing with `code` and a [link](https://x.lv)",
		"  that goes on",
		"## [1.2.0] - 2026-01-05",
		"### Labots",
		"- fixed one",
		"### Mainīts",
		"## v1.0.0",
		"- loose item",
	].join("\n");
	const r = parseChangelog(md);
	assert.deepEqual(r.map((x) => x.version), [UNRELEASED, "1.2.0", "1.0.0"]);
	assert.equal(r[1].date, "2026-01-05");
	assert.deepEqual(r[0].groups, [{ title: "Jauns", items: ["Bold thing with code and a link that goes on"] }]);
	assert.deepEqual(r[1].groups, [{ title: "Labots", items: ["fixed one"] }], "an empty group is dropped");
	assert.equal(r[2].groups[0].items[0], "loose item");
});

test("compareVersions: numeric, and Unreleased above all", () => {
	assert.equal(compareVersions("0.10.0", "0.9.9"), 1);
	assert.equal(compareVersions("1.0.0", "1.0"), 0);
	assert.equal(compareVersions("0.2.0", UNRELEASED), -1);
});

const commits = [
	{ sha: "ccc3333", date: "2026-12-08", subject: "third" },
	{ sha: "bbb2222", date: "2026-12-07", subject: "second" },
	{ sha: "aaa1111", date: "2026-12-01", subject: "first" },
];
const info = (md: string, commit = "ccc3333"): BuildInfo => ({ version: "0.2.0", commit, dirty: false, builtAt: "2026-12-08T10:00:00.000Z", releases: parseChangelog(md), commits });
const V1 = "## [Unreleased]\n## [0.2.0] - 2026-12-08\n### Jauns\n- B\n## [0.1.0] - 2026-10-30\n### Jauns\n- A\n";

test("commitsSince: newer ones only; all of them when the old build is unknown", () => {
	assert.deepEqual(commitsSince(commits, "bbb2222").map((c) => c.sha), ["ccc3333"]);
	assert.deepEqual(commitsSince(commits, "bbb2222abc").map((c) => c.sha), ["ccc3333"], "a longer sha matches too");
	assert.equal(commitsSince(commits, "zzz").length, 3);
	assert.equal(commitsSince(commits, undefined).length, 3);
});

test("whatsNew: a new person sees nothing, someone from an older build sees the newest version only", () => {
	assert.equal(whatsNew(info(V1), undefined, false), null);
	const n = whatsNew(info(V1), undefined, true);
	assert.deepEqual(n?.releases.map((r) => r.version), ["0.2.0"]);
	assert.deepEqual(n?.commits, []);
});

test("whatsNew: after closing, nothing again; a new note shows alone, with the commits since the last build", () => {
	const seen = markSeen(info(V1, "aaa1111"));
	assert.equal(seen.notes.length, 2);
	assert.equal(whatsNew(info(V1, "aaa1111"), seen, true), null);
	assert.equal(whatsNew(info(V1), seen, true), null, "a build with commits but no new notes stays quiet");
	const next = info(V1.replace("## [Unreleased]\n", "## [Unreleased]\n### Labots\n- C\n"));
	const n = whatsNew(next, seen, true);
	assert.deepEqual(n?.releases, [{ version: UNRELEASED, groups: [{ title: "Labots", items: ["C"] }] }]);
	assert.deepEqual(n?.commits.map((c) => c.sha), ["ccc3333", "bbb2222"]);
	// Unreleased renamed to a version: the same note is not shown twice
	const released = info("## [Unreleased]\n## [0.3.0] - 2026-12-20\n### Labots\n- C\n" + V1.replace("## [Unreleased]\n", ""));
	assert.equal(whatsNew(released, markSeen(next, seen), true), null);
	assert.deepEqual(new Set(markSeen(next, seen).notes), new Set(allNoteKeys(next.releases)));
});

test("collectBuildInfo: reads this repository; a folder without git still builds, with no commits", () => {
	const here = collectBuildInfo(ROOT, new Date("2026-12-08T10:00:00Z"));
	assert.equal(here.version, JSON.parse(readFileSync(join(ROOT, "package.json"), "utf8")).version);
	assert.match(here.commit, /^[0-9a-f]{7,}$/);
	assert.ok(here.commits.length > 0 && here.commits.length <= 100);
	assert.equal(here.builtAt, "2026-12-08T10:00:00.000Z");
	writeFileSync(join(tmp, "package.json"), JSON.stringify({ version: "9.9.9" }));
	const bare = collectBuildInfo(tmp);
	assert.deepEqual([bare.version, bare.commit, bare.commits, bare.releases], ["9.9.9", "", [], []]);
});

test("Kas jauns: the tab lists every version and folds the commits; the window shows only what is new", () => {
	const full = info(V1);
	const panel = renderToStaticMarkup(h(WhatsNewPanel, { info: full }));
	assert.match(panel, /Versija 0\.2\.0/);
	assert.match(panel, /Versija 0\.1\.0/);
	assert.match(panel, /uzstādīta/);
	assert.doesNotMatch(panel, /Vēl bez versijas numura/, "an empty Unreleased section has no heading");
	assert.match(panel, /<details class="commits">/, "commits are folded");
	assert.match(panel, /0\.2\.0 · ccc3333 · 2026-12-08/);
	const dialog = renderToStaticMarkup(h(WhatsNewDialog, { info: full, news: { releases: [full.releases[1]], commits: commits.slice(0, 1) }, onClose: () => {}, onShowAll: () => {} }));
	assert.match(dialog, /role="dialog"/);
	assert.doesNotMatch(dialog, /Versija 0\.1\.0/);
	assert.match(dialog, /Tehniskās izmaiņas kopš iepriekšējā būvējuma \(1\)/);
	assert.match(renderToStaticMarkup(h(ReleaseList, { releases: [] })), /tukšs/);
});
