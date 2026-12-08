// The build this app is: made by the "virtual:build-info" plugin in vite.config.ts.
// Kept in its own file so screens can take the info as a prop and be tested without a build.
import info from "virtual:build-info";
import type { BuildInfo } from "../shared/release-notes";

export const BUILD: BuildInfo = info;
