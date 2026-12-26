# Print App — Project Context

Last reviewed: 2026-12-25 (Print App v8.5.0 AI Companion & Voice, Inline Comments, Image Modifier, Global Assets, Categorized Templates & .layco Format).

## Product purpose

Print App is a document editing, graphic layout, page composition, and print-preparation workspace by layCO. It combines direct document editing, graphic objects, PDF/DOCX import, pre-filled & smart templates, server-side AI assistance (Helper), Firebase-backed changelog/profile voting, and 1:1 print workflow in one application.

## Product experience and identity

- Product name: Print App.
- Publisher/brand in project documentation: layCO.
- UI identity: **Obsidian** pro-black dark surfaces and **Daylight / Diurno** crisp light surfaces with layered interface gradients (`--layco-shell-grad`, `--layco-panel-grad`, `--layco-header-grad`, `--layco-card-grad`, `--layco-neutral-*`) and `--layco-accent*` CSS tokens; printable sheets always stay crisp white.
- Keep the existing editor recognizable and preserve current features and IndexedDB user documents when adding desktop packaging or distribution.
- The web application should remain available. A Windows desktop app is an additional delivery format, not a replacement.

## Current codebase (observed)

- React 19 + TypeScript.
- Vite 8 build system + Express 4 server (`server.ts`) mounting Vite middleware in dev and serving `dist/` in production.
- Firebase (`firebase/app`, `firebase/auth`, `firebase/firestore`) with Google popup login and atomic vote counters (`changelogItems`, `users/{uid}/votes`).
- `@google/genai` server-side SDK for Helper AI routes (`/api/helper/*`) using `process.env.GEMINI_API_KEY`.
- Tailwind CSS 4.
- Fabric 7 (`LiveVectorShapeObject`, `LiveVectorIconObject`, `LiveVectorDrawingObject`, and `LiveVectorTextBoxObject` for real-time crisp vector/reflow resizing without raster stretch).
- IndexedDB via `idb` is used for local persistence.
- PDF dependencies include `pdf-lib` and `pdfjs-dist`.
- DOCX parsing uses JSZip and project code in `src/lib/docxParser.ts`.
- OCR dependency: Tesseract.js.
- Existing lockfile in repository tree: `bun.lock`.
- Existing package scripts observed: `dev` (`tsx server.ts`), `build`, `start` (`node server.ts`), `preview`, `clean`, `lint`.
- `vite.config.ts` contains a custom build plugin that copies `src/assets` into `dist/src/assets`; do not remove without proving it is unnecessary.

## Important code locations

- `server.ts`: Express server hosting Vite/dist and Gemini API endpoints (`/api/helper/chat` mode-aware with `companion`/`summary`, memory & optional `google_search`, `/api/helper/document-summary`, `/api/helper/companion-proactive`, `/api/helper/comment-reply`, `/api/helper/image-modify` via `gemini-3.1-flash-lite-image`, `/api/helper/analyze-fonts`, `/api/helper/transcribe`, `/api/helper/image-to-editable`).
- `src/App.tsx`: main application composition, atomic `docHistory` (`past / present / future`) with burst-grouped Undo/Redo, AI companion proactive check & comments CRUD, `.layco` backup export/import, document-scoped vs global asset management, `--layco-accent*` & `--layco-wobble-deg` CSS token injection, `+ Nuevo` template launcher, studio & OS drag-and-drop dispatcher, CR80 card update flows, and on-sheet crop integration.
- `src/lib/firebase.ts` & `firestore.rules`: Firebase Auth (Google sign-in/out) and Firestore vote persistence (`changelogItems/{itemId}`, `users/{uid}/votes/{itemId}`).
- `src/lib/textTemplates.ts`: composite text template builder (`buildCompositeTextPreset`) generating separate editable fields and independent vector accent lines (including grouped cursive signature + vector line + details).
- `src/lib/vectorLibrary.ts`: shared vector path & Canvas rendering engine (`renderCompleteShapeOnCtx`) for Shapes, `Marcos`, `Cuadros`, and 6 v8.5.0 shapes/borders (`borde-esquinas-doble`, `borde-editorial`, `borde-tech`, `borde-organico`, `ticket-corte`, `insignia-heraldica`).
- `src/lib/voiceCompanion.ts`: Web Speech API wrapper (`SpeechSynthesis` + `SpeechRecognition`) supporting ES/EN with female/male voice selection.
- `src/components/CompanionQuickWidget.tsx` & `src/components/DocumentCommentsOverlay.tsx` & `src/components/ImageAiModifierModal.tsx`: floating proactive companion dialog widget, right-margin floating comment bubbles with AI opinion/reply thread, and region-based AI image modifier modal.
- `src/components/LeftStudioPanel.tsx`: left tool rail (`Seleccionar`, `Texto`, `Assets` with document-vs-global scope filter + right-click context menu, `Elementos`, `Dibujar`, `Capas`, `Complementos`, and `Helper IA` suite).
- `src/components/EditorCanvas.tsx`: editor canvas prioritizing active selection/group and frontmost layers, dark pill corner-rounding bar handle for shapes, mounted `DocumentCommentsOverlay`, active `RichTextSurface`, live unscaled vector subclasses, direct on-sheet image cropper, and universal right-click context menu (`ContextMenu.tsx` with separate floating font submenu).
- `src/components/VectorPenOverlay.tsx`: vector pen & edit-node overlay rendering dual Bézier handles (`in` and `out`) on any selected node.
- `src/components/HelperPanel.tsx` & `src/components/HelperReviewModal.tsx`: 6-tab docked AI studio panel (`chat`, `summary`, `comments`, `fonts`, `audio`, `vision`) with voice controls, web citations, permissions link, and review modal.
- `src/components/ChangelogModal.tsx` & `src/lib/changelogWikiData.ts`: Obsidian/Daylight-themed modal (**La App**, **Sobre Layo**, **Actualizaciones**), v8.5.0 changelog entries, GitHub Releases links, Google login, and live Firestore upvotes/downvotes.
- `src/components/HelpModal.tsx`: categorized keyboard shortcuts directory.
- `src/components/ColorWheelPicker.tsx`: live instant color wheel, gradient presets panel, HEX editor, and eyedropper launcher.
- `src/components/NewProjectTemplateModal.tsx`: live `<PageSheetRenderer />` template studio with real proportional thumbnails, `Mis plantillas` saved-project support, upgraded CVs, live customization (accent colors, titles, paper, orientation, margin), and 1-click **Hoja en blanco (A4)** launcher.
- `src/components/LabelEditorModal.tsx`, `src/components/GridUploadWizardModal.tsx`, `src/components/IdCardCreatorModal.tsx`, `src/components/CvQuestionnaireModal.tsx`, `src/components/IdPhotoPrintModal.tsx`, `src/components/ScannerModal.tsx`: guided wizards for synchronized labels, 3x3/6x1 photo grids, CR80 ID cards, 4-step CV questionnaire, 3-step front/back ID photo composer, and WIA/camera/file scanner with blank-page safety verification + direct edit/print output.
- `src/components/PricingFloatingWidget.tsx` & `src/lib/pricingCalculator.ts`: draggable live pricing calculator with per-page calculation and dedicated `$20` (`scannerPrice`) scanner charge button synced with `PrintCenterView` and `ScannerModal`.
- `src/lib/projectTemplates.ts`: non-overlapping upgraded CV templates (with portraits and photo-free minimalist layout), live `TemplateCustomization` injection, pre-filled starter templates, and CR80/grid/label configurations.
- `src/lib/headerFooterUtils.ts`: shared header/footer resolution, `skipPageNumbering`, unique per-page overrides, and page-count formatting.
- `src/lib/fontAnalyzer.ts` & `src/lib/htmlTypewriter.ts`: image-excluding font extractor and HTML-tag-safe streaming reveal helpers.
- `src/lib/imageUtils.ts`: SHA-256 content-hash asset deduplication (`registerImageAsset`), fast scanline `Int32Array` bucket flood-fill, static asset auto-caching for PDF export, and polygon transparent-PNG image extraction.
- `src/components/RichTextSurface.tsx`: rich text surface supporting gradient backgrounds, 11pt baseline alignment, caret-preserving external HTML sync (for Undo/Redo), and two-stage geometric nearest-line & nearest-character caret placement (`focusAtClientPoint`).
- `src/components/PageSheetRenderer.tsx` & `src/components/PrintCenterView.tsx`: 1:1 page rendering & direct fast print (`triggerFastDirectDomPrint`) layout fidelity (sharing `renderCompleteShapeOnCtx`).
- `src/components/PropertiesPanel.tsx`: contextual object properties with live `ColorField` gradient/solid popovers, Cuadro image insertion/positioning (`Imagen del cuadro`), editable `textTemplateMeta` field forms, Header & Footer controls, and Label Content Editor launcher.
- `src/lib/documentImporter.ts`: document import orchestration.
- `src/lib/docxParser.ts`: DOCX/OOXML parsing.
- `src/lib/pdfEngine.ts`: 1:1 PDF rendering & processing (sharing `renderCompleteShapeOnCtx` for Marcos and Cuadros).
- `src/lib/richTextRenderer.ts`: rich-text rendering with 11pt print parity.
- `src/lib/db.ts`: IndexedDB (`DB_VERSION = 4`) storing `projects`, `images`, `customAssets`, `jobs`, `templates`, `versions`, and `settings` without losing existing user data.
- `src/lib/platformAdapter.ts`: platform-related adapter including fast direct print dispatch (`triggerFastDirectDomPrint`), Electron WIA scanner bridge (`listPlatformScanners`, `checkPlatformScannerConnection`, `scanPlatformDocument`), and desktop helpers.
- `vite.config.ts`: Vite configuration and asset-copy behavior.
- `package.json`: dependencies and scripts (`8.5.0`).

Always re-open these files before modifying them; the repository may have changed.

## Current distribution status at last inspection

- Full-stack web app builds with Vite (`npm run build`) and runs via Express (`server.ts`, `npm run dev` / `npm start`).
- Electron packaging scaffolding (`electron/main.cjs`, `electron/preload.cjs`, `electron-builder.yml`, `.github/workflows/release-windows.yml`) is present, though local container has no `.git` remote or Windows runner.
- Package version is `8.5.0`. Do not claim a GitHub Release installer is published until pushed and built in GitHub Actions.

## Intended distribution architecture

1. Continue building and hosting the web application with its existing Vite workflow.
2. Package the Windows desktop shell cleanly in `electron-builder.yml` by excluding frontend-only `node_modules` already bundled inside `dist/` so the NSIS installer and `.blockmap` differential updates remain lightweight.
3. Serve the desktop `dist/` bundle on deterministic loopback port `48920` (with fallback ports excluding `48921`) and single-instance lock so Chromium `IndexedDB` and `localStorage` keep the same origin across restarts and updates.
4. Publish installer (`.exe`), `.blockmap`, and `latest.yml` to this same repository's GitHub Releases.
5. Use `electron-updater` differential `.blockmap` downloads + silent in-place replacement (`quitAndInstall(true, true)`) once verified across consecutive GitHub Releases.
6. Preserve local documents and settings across updates by keeping IndexedDB/local data and mirroring `AppSettings` (theme, button colors, background, preferences) atomically into `%APPDATA%\Print App\user-settings.json` (`deleteAppDataOnUninstall: false`).
7. Add a clear web-page download link only when a real release asset exists. Do not hardcode a guessed asset URL.
8. Use GitHub Actions with least-privilege permissions and a deliberate version-tag release process.

## DOCX import quality goals

The import engine should preserve, as far as technically possible:
- Paragraphs, runs, fonts, sizes, colors, emphasis, line spacing, paragraph spacing, indents, tabs, and alignment.
- Page size, orientation, margins, columns, headers, footers, and page breaks.
- Inline and floating images, anchor relationships, image position, text wrapping, and distances from text.
- Crop data, including OOXML source rectangles where applicable.
- Image dimensions, aspect ratio, scale, rotation, and z-order.
- Tables, cell structure, borders, fills, merged cells, and images inside tables.
- Shapes, charts, hyperlinks, and other supported graphics.

Do not flatten an entire DOCX into page images as the default. Keep text editable and objects selectable when possible. For unsupported complex constructs, use an explicit fallback and report limitations. Regression tests should include mixed text/image layouts, cropped images, floating objects, tables, and multi-page documents.

## Build and development commands (reconfirm against package.json)

- Install dependencies with the package manager matching the committed lockfile.
- Development: `npm run dev` is present in the current package.json.
- Web build: `npm run build` is present.
- Preview: `npm run preview` is present.
- Type check: `npm run lint` is present and runs `tsc --noEmit`.

Do not assume a command passes without running it.

## Decisions and constraints

- Keep the web app working.
- Prefer one shared application/editor codebase.
- Preserve existing local user documents.
- Avoid unnecessary dependency or framework migrations.
- Keep security defaults strict for desktop packaging.
- Do not commit secrets.
- Do not claim public access, downloads, updates, or successful CI until verified in GitHub.
