# Konkursu App

Desktop app for BŪVDIZAINS tender work (konkursi, BIP, paraugmodeļi) for colleagues who don't use AI agents directly. Plan and status: [PLAN.md](PLAN.md).

## Commands

| Command | What it does |
|---|---|
| `npm run sync-skills` | Copies the 4 konkurss skills from `~/.claude/skills` into `resources/plugin` |
| `npm run build` | sync-skills + compile main/tool server + build UI |
| `npm start` | build and open the app |
| `npm test` | unit + tool-server tests (28), incl. read-only NVA fixture if `E:\BV BIM` is present |
| `npm run typecheck` | TypeScript, main + renderer |
| `npm run pack` | `release\win-unpacked\Konkursu App.exe` |
| `npm run dist` | `release\Konkursu App Setup <ver>.exe` (NSIS, per-user) |

Dev helpers (make real model calls on your own account):

```bash
node --import tsx scripts/engine-smoke.mts codex "E:\BV BIM\Paraugmodeli\<konkurss>\KONKURSS" "Izsauc list_files un pasaki failu skaitu."
```

## Release notes

`CHANGELOG.md` is the single source. Add a plain-Latvian line under `## [Unreleased]` with every user-facing change
(groups: Jauns, Mainīts, Labots, Noņemts). Before a build you hand out, rename that heading to the new version with a date,
put the same version in `package.json` (`npm version 0.3.0 --no-git-tag-version`) and add a fresh empty `## [Unreleased]`.
`test/release-notes.test.tsx` fails when `package.json` has a version that `CHANGELOG.md` lacks.

At build time `vite.config.ts` bundles the changelog, the version, the commit and the last 100 commits into the app
(`virtual:build-info`, collected by `scripts/build-info.ts`). The app shows them in **Iestatījumi → Kas jauns**, and once,
after an update, a window with only the notes that person has not seen yet. A build with new commits but no new notes opens no window.

## Layout

```
src/main/        Electron main: window, IPC, store (projects, settings, encrypted Claude key)
src/main/engines Claude (Agent SDK + API key), Codex (codex-sdk + ChatGPT login), Grok (grok CLI + SuperGrok login), pi (own agent loop on pi 1.4: Claude key, ChatGPT or SuperGrok sign-in)
src/agent-pi        the pi agent loop, tender-neutral (liftable into a shared package): models, sign-in, MCP tools, run, event mapper
src/mcp/         konkurss-tools stdio MCP server + path guard + audit — the only way any engine touches files
src/renderer/    React UI (Latvian)
resources/plugin build-time copy of the skills (not committed)
```

Safety rules live in `src/mcp/guard.ts`: read only in the tender folders, write only in the output folder, never in izejas dati, never `.edoc`, nothing deleted, backup before overwrite.
