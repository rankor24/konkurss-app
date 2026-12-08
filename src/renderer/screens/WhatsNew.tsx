// "Kas jauns": the release notes from CHANGELOG.md, as a Settings tab and as a one-time window after an update.
import { useEffect, useRef } from "react";
import { UNRELEASED, buildLabel, type BuildInfo, type Commit, type Release, type WhatsNew } from "../../shared/release-notes";

function versionTitle(r: Release): string {
	return r.version === UNRELEASED ? "Vēl bez versijas numura" : `Versija ${r.version}`;
}

export function ReleaseList({ releases: all, current }: { releases: Release[]; current?: string }) {
	const releases = all.filter((r) => r.groups.length > 0); // an empty Unreleased section is not worth a heading
	if (releases.length === 0) return <p className="muted">Izmaiņu žurnāls ir tukšs.</p>;
	return (
		<div className="releases">
			{releases.map((r) => (
				<section key={r.version} className="release">
					<h3>
						{versionTitle(r)}
						{r.date && <span className="hint"> · {r.date}</span>}
						{current === r.version && <span className="chip">uzstādīta</span>}
					</h3>
					{r.groups.map((g) => (
						<div key={g.title} className="release-group">
							<div className={`release-kind kind-${kindClass(g.title)}`}>{g.title}</div>
							<ul>
								{g.items.map((t) => <li key={t}>{t}</li>)}
							</ul>
						</div>
					))}
				</section>
			))}
		</div>
	);
}

function kindClass(title: string): string {
	const t = title.toLowerCase();
	if (t.startsWith("jaun")) return "new";
	if (t.startsWith("labot")) return "fixed";
	if (t.startsWith("noņem")) return "removed";
	return "changed";
}

/** Commit messages are written for developers, so they stay folded away. */
export function CommitList({ commits, title, open = false }: { commits: Commit[]; title: string; open?: boolean }) {
	if (commits.length === 0) return null;
	return (
		<details className="commits" open={open}>
			<summary>
				{title} ({commits.length})
			</summary>
			<ul>
				{commits.map((c) => (
					<li key={c.sha}>
						<span className="mono">{c.sha}</span> <span className="hint">{c.date}</span> {c.subject}
					</li>
				))}
			</ul>
		</details>
	);
}

/** The Settings tab: build line, every release, recent commits. */
export function WhatsNewPanel({ info }: { info: BuildInfo }) {
	return (
		<>
			<div className="card">
				<h2>Uzstādītais būvējums</h2>
				<div className="mono">{buildLabel(info)}</div>
				{info.dirty && <div className="hint">Būvēts ar izmaiņām, kas vēl nav saglabātas git (izstrādes būvējums).</div>}
			</div>
			<div className="card">
				<h2>Izmaiņas pa versijām</h2>
				<ReleaseList releases={info.releases} current={info.version} />
			</div>
			<div className="card">
				<CommitList commits={info.commits} title="Tehniskās izmaiņas (pēdējie commit)" />
				{info.commits.length === 0 && <p className="hint">Šis būvējums ir veidots bez git vēstures, tāpēc tehnisko izmaiņu saraksta nav.</p>}
			</div>
		</>
	);
}

/** Shown once after an update. Esc, the backdrop and both buttons close it; closing marks everything as seen. */
export function WhatsNewDialog({ info, news, onClose, onShowAll }: { info: BuildInfo; news: WhatsNew; onClose: () => void; onShowAll: () => void }) {
	const closeRef = useRef<HTMLButtonElement>(null);
	useEffect(() => {
		closeRef.current?.focus();
		const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
		window.addEventListener("keydown", onKey);
		return () => window.removeEventListener("keydown", onKey);
	}, [onClose]);
	return (
		<div className="modal-backdrop" onClick={(e) => e.target === e.currentTarget && onClose()}>
			<div className="modal" role="dialog" aria-modal="true" aria-labelledby="whats-new-title">
				<div className="modal-head">
					<h2 id="whats-new-title">Kas jauns</h2>
					<span className="hint mono">{buildLabel(info)}</span>
				</div>
				<div className="modal-body">
					<ReleaseList releases={news.releases} />
					<CommitList commits={news.commits} title="Tehniskās izmaiņas kopš iepriekšējā būvējuma" />
				</div>
				<div className="modal-foot row">
					<button className="link" onClick={onShowAll}>Visa vēsture Iestatījumos</button>
					<span className="spacer" />
					<button ref={closeRef} className="primary" onClick={onClose}>Skaidrs</button>
				</div>
			</div>
		</div>
	);
}
