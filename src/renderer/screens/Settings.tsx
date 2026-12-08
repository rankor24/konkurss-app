import { useEffect, useState } from "react";
import type { BuildInfo } from "../../shared/release-notes";
import { ENGINE_LABELS, type EngineId, type Settings } from "../../shared/types";
import { api } from "../api";
import { ScreenHead } from "../ui";
import { AuditLog } from "./AuditLog";
import { DepsPanel } from "./Deps";
import { EnginesPanel } from "./Engines";
import { WhatsNewPanel } from "./WhatsNew";

export type SettingsTab = "main" | "whatsnew";

/** `build` comes from the app's build (see ../build-info.ts); without it only the main settings show. */
export function SettingsScreen({ build, initialTab = "main" }: { build?: BuildInfo; initialTab?: SettingsTab }) {
	const [tab, onTab] = useState<SettingsTab>(initialTab);
	if (!build) return <div className="screen"><SettingsHead /><MainSettings /></div>;
	return (
		<div className="screen">
			<SettingsHead />
			<div className="seg tabs" role="tablist" aria-label="Iestatījumu cilnes">
				<button role="tab" className={tab === "main" ? "on" : ""} aria-selected={tab === "main"} onClick={() => onTab("main")}>Aģenti un rīki</button>
				<button role="tab" className={tab === "whatsnew" ? "on" : ""} aria-selected={tab === "whatsnew"} onClick={() => onTab("whatsnew")}>Kas jauns · {build.version}</button>
			</div>
			{tab === "whatsnew" ? <WhatsNewPanel info={build} /> : <MainSettings />}
		</div>
	);
}

function SettingsHead() {
	return <ScreenHead title="Iestatījumi" what="Šeit pieslēdz aģentus, ar kuriem app lasa dokumentus, un izvēlies, kuru lietot." why="Ja aģents nav pieejams, app parāda kļūdu un uz citu aģentu automātiski nepārslēdzas — tev jāizvēlas pašai." />;
}

function MainSettings() {
	const [settings, setSettings] = useState<Settings | null>(null);
	useEffect(() => void api.settings.get().then(setSettings), []);
	return (
		<>
			<EnginesPanel />
			<DepsPanel />
			<div className="card">
				<h2>Noklusējuma aģents dokumentu lasīšanai</h2>
				<select
					value={settings?.engineForTasks ?? "claude"}
					onChange={async (e) => setSettings(await api.settings.save({ engineForTasks: e.target.value as EngineId }))}
					style={{ maxWidth: 320 }}
				>
					{(Object.keys(ENGINE_LABELS) as EngineId[]).map((id) => <option key={id} value={id}>{ENGINE_LABELS[id]}</option>)}
				</select>
			</div>
			<AuditLog />
		</>
	);
}
