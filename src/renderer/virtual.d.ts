declare module "virtual:build-info" {
	const info: import("../shared/release-notes").BuildInfo;
	export default info;
}
