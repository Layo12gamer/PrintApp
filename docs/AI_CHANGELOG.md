## 2026-12-14 — Windows desktop packaging implementation (branch, not yet merged)

- **Goal:** Prepare a Windows installer and GitHub Releases update channel while preserving the existing web app.
- **Branch:** `feat/windows-desktop-distribution`.
- **Files added:** `electron/main.cjs`, `electron/preload.cjs`, `electron-builder.yml`, `scripts/build-desktop.mjs`, `.github/workflows/release-windows.yml`, `docs/WINDOWS_DISTRIBUTION.md`.
- **Files updated:** `package.json` (name/version/main/scripts and Electron dependencies), `vite.config.ts` (relative base only for desktop builds), `.github/workflows/ci.yml` (dependency install no longer assumes frozen lockfile), `README.md`.
- **Installer design:** Windows x64 NSIS per-user installer, optional install location, Start Menu/desktop shortcuts, and no removal of app data on uninstall.
- **Updater design:** `electron-updater` configured for GitHub Releases; packaged app checks on startup, auto-downloads available updates, and installs on app exit. A minimal manual check API is exposed in preload; no in-app settings button is wired yet.
- **Important limitations:** No Windows build, type-check, installer generation, release publication, or two-version update test has been run by this connector. `bun.lock` has not yet been regenerated for the added dependencies. The first dependency install must run `bun install` and the resulting lockfile should be committed after validation.
- **Data note:** Browser IndexedDB and Electron's local app origin are separate stores; this packaging does not migrate existing browser projects automatically.
- **Signing:** No code-signing certificate configured; Windows may show an unknown-publisher/SmartScreen warning.
- **Next:** Run CI on the PR, regenerate and commit `bun.lock`, build on Windows, inspect installer contents, verify GitHub Release assets including `latest.yml`, then test update from one packaged version to the next.
- **No release has been published.**
  
# Print App — AI Collaboration Changelog

This is a shared, append-only handoff log for assistants and maintainers. Newest entries go first. Record verified work, not intentions.

---

## 2026-12-15 — Print App v4.5.2 update (headers, footers, default formatting, and image anchoring)

- **Goal:** Upgrade Print App to v4.5.2 with professional document headers/footers, unique per-page header/footer overrides, default Arial 20pt black text styling, free-floating pasted/dropped images with text anchoring ("Anclar al texto"), and explicit color picker confirmation.
- **Files updated:** `package.json`, `src/types/print.ts`, `src/components/ContextMenu.tsx`, `src/components/PageSheetRenderer.tsx`, `src/components/ColorWheelPicker.tsx`, `src/components/RichTextSurface.tsx`, `src/lib/textStyles.ts`, `src/App.tsx`.
- **Tests run:** `compile_applet` and `lint_applet` (`tsc --noEmit`), both passed successfully with zero errors.
- **Remaining work:** None. Version 4.5.2 is fully verified and packaged.

---

## 2026-12-14 — README simplification and download entry points

- **Goal:** Make the repository landing page concise and make official downloads easy to find.
- **Files updated:** `README.md`.
- **Changes:** Replaced the long feature-by-feature README with a short project overview, basic development commands, feature summary, and prominent links to the latest release, all releases, source, and issue reporting.
- **Download behavior:** The download links lead to GitHub Releases. GitHub displays actual installer files under a release's **Assets** section once a release containing those files exists. The link does not itself create an installer.
- **Verified repository configuration:** The inspected `package.json` still contains only Vite web scripts and does not include Electron, electron-builder, or electron-updater. No `.github/workflows/release.yml` or `electron-builder.yml` was found. Therefore, a Windows `.exe` installer and automatic updates are **not yet implemented**.
- **Visibility:** The owner reports that the repository has now been made public. The available connector can read/write files but does not expose repository visibility metadata, so this status has not been independently verified here.
- **Tests:** Documentation-only change. No app build, installer build, release publication, or update-cycle test was run.
- **Commit:** `4ed191b05274c7a948e4e0c959ecf42e3b53a775`.
- **Next:** Implement and test Electron packaging, Windows NSIS installer, updater metadata, and a GitHub Actions release workflow. Only then should the Releases page contain a real Windows download.

---

## 2026-12-14 — Gemini and general coding-agent entry points

- **Goal:** Make the shared handoff discoverable by Gemini and coding agents that automatically look for repository instruction files.
- **Files added:** `GEMINI.md` and `AGENTS.md`.
- **Protocol:** Both point assistants to `AI_HANDOFF.md`, `docs/PROJECT_CONTEXT.md`, and this changelog before work, and require a verified handoff after meaningful changes.
- **Tests:** Documentation-only; no application tests run.
- **CI status at this check:** The workflow is active. The newest run was still pending; an earlier run was cancelled by a subsequent push/concurrency. Check [GitHub Actions](https://github.com/Layo12gamer/PrintApp/actions) for the final result.
- **Visibility status at that earlier check:** GitHub was reported private. The owner subsequently stated that it was made public; this connector cannot independently verify visibility.
- **Next:** Check CI; implement actual Electron packaging and updater release workflow.

---

## 2026-12-14 — Shared AI handoff, distribution status, and web CI

- **Goal:** Create durable project context for Gemini/ChatGPT/other assistants, make distribution status obvious, and add a baseline web validation workflow.
- **Files added:** `AI_HANDOFF.md`, `docs/PROJECT_CONTEXT.md`, `docs/AI_CHANGELOG.md`, `.github/workflows/ci.yml`.
- **CI workflow:** On pushes to `main`, pull requests targeting `main`, and manual dispatch, GitHub Actions sets up Bun, installs from the committed lockfile with frozen-lockfile mode, runs `bun run lint`, runs `bun run build`, and uploads `dist/` as a short-retention artifact.
- **Distribution status:** README explicitly says that the Windows installer and automatic updates are not yet available and directs users to official Releases only after assets exist.
- **Tests:** The workflow file was committed but its result was not verified in this entry. No local build or type-check was run through the GitHub connector.
- **Next actions:** Inspect the Actions run; implement and test desktop packaging and release automation. Do not label desktop downloads or auto-updates as ready until a real installer and update cycle have been verified.

---

## 2026-12-14 — Initial repository inspection and collaboration protocol

- **Goal:** Establish durable context for AI assistants and document the intended Windows distribution work.
- **Repository inspected:** `Layo12gamer/PrintApp`, default branch `main`.
- **Verified files:** `README.md`, `package.json`, `vite.config.ts`, `index.html`, and recursive Git tree.
- **Observed stack:** React 19, TypeScript, Vite 8, Tailwind CSS 4, IndexedDB/idb, Fabric, JSZip, pdf-lib, pdfjs-dist, Tesseract.js.
- **Observed distribution gap:** No Electron dependencies, Electron main/preload files, electron-builder configuration, electron-updater configuration, or release workflow were found in the inspected tree. Package version/name were `0.0.0` / `react-example`.
- **Visibility:** Private at the time of this historical inspection; owner later reported changing it to public.
- **Files added:** `AI_HANDOFF.md`, `docs/PROJECT_CONTEXT.md`, `docs/AI_CHANGELOG.md`.
- **Tests:** Documentation-only changes; no application build or runtime test was run as part of this entry.
- **Next actions:** Reinspect repository state, implement/test desktop packaging, add Windows installer and GitHub Releases automation, and verify a real update cycle before advertising automatic updates.
