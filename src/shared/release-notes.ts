// Release notes: CHANGELOG.md is read when the app is built (vite.config.ts → scripts/build-info.ts),
// and the app shows it in Iestatījumi → Kas jauns and once in a window after an update.
// Pure functions only: no file system, no git, so the renderer and the tests can both use them.

export const UNRELEASED = "Unreleased";

export interface ReleaseGroup {
	/** the heading as written in CHANGELOG.md: Jauns, Mainīts, Labots, Noņemts (or the English ones) */
	title: string;
	items: string[];
}

export interface Release {
	/** "0.2.0", or UNRELEASED for changes not yet given a version */
	version: string;
	/** YYYY-MM-DD, when the heading has one */
	date?: string;
	groups: ReleaseGroup[];
}

export interface Commit {
	sha: string;
	date: string;
	subject: string;
}

/** Everything the app knows about the build it is running, fixed when the build was made. */
export interface BuildInfo {
	/** package.json version */
	version: string;
	/** short git commit, or "" when the build was made without git */
	commit: string;
	/** true when the build had changes not yet committed */
	dirty: boolean;
	/** ISO time of the build */
	builtAt: string;
	releases: Release[];
	/** newest first, at most the last 100, merges left out */
	commits: Commit[];
}

/** What a person has already been shown: the build and the notes (as short fingerprints). */
export interface SeenNotes {
	commit: string;
	notes: string[];
}

const ENGLISH_GROUPS: Record<string, string> = {
	added: "Jauns",
	changed: "Mainīts",
	fixed: "Labots",
	removed: "Noņemts",
	deprecated: "Novecojis",
	security: "Drošība",
};

/** Reads a Keep a Changelog file. Headings `## [x.y.z] - date` start a release, `### Name` a group, `- text` an item. */
export function parseChangelog(md: string): Release[] {
	const releases: Release[] = [];
	let release: Release | null = null;
	let group: ReleaseGroup | null = null;
	for (const raw of md.split(/\r?\n/)) {
		const line = raw.trimEnd();
		const h2 = /^##\s+\[?([^\]\s]+)\]?(?:\s+[-–]\s+(\d{4}-\d{2}-\d{2}))?\s*$/.exec(line);
		if (h2) {
			const v = h2[1];
			release = { version: /^(unreleased|nepublicēts)$/i.test(v) ? UNRELEASED : v.replace(/^v/i, ""), groups: [] };
			if (h2[2]) release.date = h2[2];
			releases.push(release);
			group = null;
			continue;
		}
		if (/^#\s/.test(line)) {
			release = null;
			group = null;
			continue;
		}
		if (!release) continue;
		const h3 = /^###\s+(.+)$/.exec(line);
		if (h3) {
			const t = h3[1].trim();
			group = { title: ENGLISH_GROUPS[t.toLowerCase()] ?? t, items: [] };
			release.groups.push(group);
			continue;
		}
		const item = /^[-*]\s+(.+)$/.exec(line);
		if (item) {
			if (!group) {
				group = { title: "Izmaiņas", items: [] };
				release.groups.push(group);
			}
			group.items.push(plain(item[1]));
			continue;
		}
		// an indented line continues the item above it
		if (/^\s+\S/.test(raw) && group?.items.length) group.items[group.items.length - 1] += " " + plain(line.trim());
	}
	for (const r of releases) r.groups = r.groups.filter((g) => g.items.length > 0);
	return releases;
}

/** Markdown marks are not drawn in the app: bold, code and links become plain text. */
function plain(s: string): string {
	return s
		.replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
		.replace(/\*\*([^*]+)\*\*/g, "$1")
		.replace(/`([^`]+)`/g, "$1")
		.trim();
}

/** -1, 0 or 1. Unreleased sorts above every version. */
export function compareVersions(a: string, b: string): number {
	if (a === b) return 0;
	if (a === UNRELEASED) return 1;
	if (b === UNRELEASED) return -1;
	const pa = a.split(/[.-]/).map((x) => parseInt(x, 10) || 0);
	const pb = b.split(/[.-]/).map((x) => parseInt(x, 10) || 0);
	for (let i = 0; i < Math.max(pa.length, pb.length); i++) {
		const d = (pa[i] ?? 0) - (pb[i] ?? 0);
		if (d) return d > 0 ? 1 : -1;
	}
	return 0;
}

/** A short fingerprint of one note, so the settings file keeps a few characters per note instead of the whole text. */
export function noteKey(text: string): string {
	let h = 0x811c9dc5;
	for (let i = 0; i < text.length; i++) {
		h ^= text.charCodeAt(i);
		h = Math.imul(h, 0x01000193);
	}
	return (h >>> 0).toString(36);
}

export function allNoteKeys(releases: Release[]): string[] {
	return releases.flatMap((r) => r.groups.flatMap((g) => g.items.map(noteKey)));
}

/** Keeps only the notes whose fingerprint is not in `seen`; empty groups and releases drop out. */
function unseen(releases: Release[], seen: Set<string>): Release[] {
	return releases
		.map((r) => ({ ...r, groups: r.groups.map((g) => ({ ...g, items: g.items.filter((t) => !seen.has(noteKey(t))) })).filter((g) => g.items.length > 0) }))
		.filter((r) => r.groups.length > 0);
}

/** Commits newer than `since`. When `since` is not in the list (too old, or a build without git), all of them. */
export function commitsSince(commits: Commit[], since: string | undefined): Commit[] {
	if (!since) return commits;
	const i = commits.findIndex((c) => c.sha === since || c.sha.startsWith(since) || since.startsWith(c.sha));
	return i < 0 ? commits : commits.slice(0, i);
}

export interface WhatsNew {
	releases: Release[];
	commits: Commit[];
}

/**
 * What to show after a start.
 * - `seen` empty and a new person (no projects, welcome not finished): nothing; everything is marked as seen.
 * - `seen` empty and someone who used an older build: the notes of the newest release only, not the whole history.
 * - otherwise: every note not shown before, and the commits since the build they last saw.
 * The window opens only when there are notes; commits alone (a build with no written notes) stay quiet.
 */
export function whatsNew(info: BuildInfo, seen: SeenNotes | undefined, existingUser: boolean): WhatsNew | null {
	if (!seen) {
		if (!existingUser) return null;
		const newest = info.releases.find((r) => r.version !== UNRELEASED && r.groups.length > 0) ?? info.releases.find((r) => r.groups.length > 0);
		return newest ? { releases: [newest], commits: [] } : null;
	}
	const releases = unseen(info.releases, new Set(seen.notes));
	if (releases.length === 0) return null;
	return { releases, commits: seen.commit === info.commit ? [] : commitsSince(info.commits, seen.commit) };
}

/** What to save once the window is closed (or skipped): this build, and every note in it. */
export function markSeen(info: BuildInfo, before?: SeenNotes): SeenNotes {
	return { commit: info.commit, notes: [...new Set([...(before?.notes ?? []), ...allNoteKeys(info.releases)])] };
}

/** "0.2.0 · a1b2c3d · 2026-12-08" for the build line in Settings. */
export function buildLabel(info: BuildInfo): string {
	return [info.version, info.commit && info.commit + (info.dirty ? "+" : ""), info.builtAt.slice(0, 10)].filter(Boolean).join(" · ");
}
