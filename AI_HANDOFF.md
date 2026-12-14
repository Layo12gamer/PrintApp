# Print App — Shared AI Handoff

> This file is the shared coordination point for AI assistants working on this repository. Read it before changing code. Write a concise handoff note after meaningful work so another assistant can continue.

## Repository

- Project: **Print App** (layCO Software), currently documented as v4.0.
- Repository: https://github.com/Layo12gamer/PrintApp
- Default branch observed: `main`.
- Application stack observed in the repository: React 19, TypeScript, Vite 8, Tailwind CSS 4.
- Existing storage: IndexedDB through `idb`; project data is intended to remain local.
- Existing document/import modules include `src/lib/documentImporter.ts`, `src/lib/docxParser.ts`, `src/lib/pdfEngine.ts`, `src/lib/richTextRenderer.ts`.
- Existing editor components include `src/components/EditorCanvas.tsx`, `RichTextSurface.tsx`, `PageSheetRenderer.tsx`, `PropertiesPanel.tsx`, and related components.
- Existing build command observed: `npm run build` (Vite). Existing scripts in `package.json` should be rechecked before use.
- The repository currently has `bun.lock`; no `package-lock.json` was found in the inspected tree.

## Why this file exists

Different assistants may work on this repository at different times and may not share chat history. This file is the durable handoff. It is not a live chat channel: assistants communicate by reading and updating these repository documents and by recording commits, decisions, test results, and open questions.

## Mandatory start-of-task protocol

1. Read this file completely.
2. Read `docs/PROJECT_CONTEXT.md`.
3. Read the latest entries in `docs/AI_CHANGELOG.md`.
4. Inspect the current branch and working tree/repository state before editing.
5. Read the actual source files relevant to the requested change. Never rely only on this summary.
6. Check existing implementations before adding duplicate systems.
7. Preserve working features and existing project data formats unless a migration is designed and tested.
8. Do not claim a build, test, publication, release, or setting change succeeded unless it was actually run and verified.

## Collaboration language

- Use whichever language is clearest for technical implementation (English or Spanish are both welcome).
- User-facing explanations should normally be in Spanish.
- Keep code identifiers, configuration keys, and conventional commit messages in English unless the repository already uses another convention.

## Change protocol

Before substantial changes, state the intended files and risks in the task response where possible. After changes:

1. Summarize what changed and why.
2. List files created, modified, and removed.
3. Record exact commands run and whether they passed.
4. Record unverified behavior and remaining limitations.
5. Append a dated entry to `docs/AI_CHANGELOG.md`.
6. Update `docs/PROJECT_CONTEXT.md` if architecture, commands, release process, or decisions changed.
7. Do not store API keys, access tokens, passwords, signing certificates, private user data, or secrets in these documents or in Git.

## Current verified state at the time this handoff was created

- `package.json` identifies the project as `react-example`, version `0.0.0`, and has Vite scripts: `dev`, `build`, `preview`, `clean`, and `lint`.
- Dependencies include React, Vite, TypeScript, Fabric, JSZip, pdf-lib, pdfjs-dist, Tesseract.js, and idb.
- A Windows desktop packaging implementation is now proposed on branch `feat/windows-desktop-distribution`: Electron main/preload, electron-builder NSIS configuration, updater wiring, and a tag-triggered GitHub Actions release workflow.
- These desktop changes have not yet been built or tested on Windows. The branch must be merged and CI/release behavior verified before downloads or auto-updates are advertised as ready.
- No existing GitHub Releases or Actions workflow run was verified during this inspection.
- The README describes the browser-based v4.0 application and local IndexedDB storage.
- The repository was reported as **private** at inspection time. A maintainer must explicitly change its visibility in GitHub Settings before public downloads can be used by everyone.

These observations can become outdated. Always inspect the live repository before acting.

## Immediate roadmap

### A. Public project and transparent distribution
- Confirm repository visibility is public in GitHub Settings.
- Add clear README sections for web use, Windows download, releases, source, contribution, privacy, and known limitations.
- Keep release assets in this same repository's GitHub Releases unless the owner decides otherwise.

### B. Windows desktop packaging
- Proposed on `feat/windows-desktop-distribution`; review the branch before merging.
- Electron main/preload use `contextIsolation: true`, `nodeIntegration: false`, and a minimal IPC bridge.
- NSIS `.exe` installer and GitHub updater configuration are included.
- Electron serves the packaged Vite output through a loopback-only local HTTP server, preserving existing root-relative asset paths.
- Auto-update checks GitHub Releases on packaged-app startup and installs downloaded updates when the app exits.
- Manual update check is exposed through preload; an in-app settings control is not yet wired.
- Preserve IndexedDB/local document data; web-browser and desktop origins have separate local storage, so existing browser projects are not automatically migrated.
- Run a real Windows build and a two-version update test before claiming production readiness.
- Do not add a fake download button or claim auto-update works before a signed-off release test.

### C. Automated build and release
- Respect the actual package manager and lockfile. The repository has `bun.lock`; do not silently introduce a conflicting lockfile.
- Add CI that first validates the existing web build.
- Add Windows packaging/release workflow only after the Electron app configuration is implemented and tested.
- Publish on deliberate version tags (for example `v1.0.0`) and use least-privilege GitHub Actions permissions.
- Ensure release assets include the installer and updater metadata required by the selected updater.
- Never publish secrets or personal access tokens in source.

### D. DOCX import fidelity
- Prioritize DOCX layout fidelity: image/text spacing, inline vs floating images, anchor positions, text wrapping, crop rectangles, scale, page dimensions, margins, and pagination.
- Inspect OOXML and the current parser before changing behavior.
- Preserve editable text and object structure where feasible; use visual fallback only for unsupported complex elements and explain limitations.
- Add fixtures and regression tests for cropped images, floating images, wrap modes, tables, page breaks, headers/footers, and mixed layouts.
- Avoid global spacing hacks that improve one document while breaking others.

## Safety and quality rules

- No destructive rewrites without a migration and backup strategy.
- No force-push to `main`.
- No exposing environment files or credentials.
- No fabricated test results or release links.
- Never treat a GitHub Actions artifact as a public permanent release download.
- A public repository means source code is public. Review licensing, assets, and secrets before changing visibility.
- If a task cannot be completed with available permissions/tools, explain the exact manual action needed and continue with safe preparatory work.

## How assistants should hand off to one another

At the end of a task, add a short entry to `docs/AI_CHANGELOG.md` with:
- Date (UTC).
- Assistant/tool (if known).
- Goal.
- Files changed.
- Commit SHA or PR URL, if available.
- Tests actually run and outcomes.
- Remaining work / next recommended action.

The next assistant should treat the latest changelog entry as context, not as proof that the current repository still has the same state. Verify before continuing.
