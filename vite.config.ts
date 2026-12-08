import { resolve } from "node:path";
import { defineConfig, type Plugin } from "vite";
import react from "@vitejs/plugin-react";
import { collectBuildInfo } from "./scripts/build-info.ts";

const ROOT = resolve(import.meta.dirname);

/** `import info from "virtual:build-info"`: CHANGELOG.md, version and recent commits, fixed when the app is built. */
function buildInfo(): Plugin {
	const id = "virtual:build-info";
	return {
		name: "konkurss-build-info",
		resolveId: (source) => (source === id ? "\0" + id : undefined),
		load(loaded) {
			if (loaded !== "\0" + id) return;
			this.addWatchFile(resolve(ROOT, "CHANGELOG.md"));
			return `export default ${JSON.stringify(collectBuildInfo(ROOT))};`;
		},
	};
}

// Renderer only. Loaded from file:// inside Electron, so asset paths must be relative.
export default defineConfig({
	root: "src/renderer",
	base: "./",
	plugins: [react(), buildInfo()],
	build: { outDir: "../../dist/renderer", emptyOutDir: true },
});
