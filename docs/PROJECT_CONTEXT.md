# Print App — Project Context

Last reviewed: 2026-12-26 (Presentation Text Rendering Fix & Trelby-Inspired Screenplay Studio `Guion`).

## Product purpose

Print App is a document editing, presentation/motion graphics, Trelby-inspired screenplay writing, graphic layout, page composition, and print-preparation workspace by layCO. It combines direct document editing, animated 16:9 presentations, dedicated screenplay formatting/pagination, graphic objects, PDF/DOCX/FDX/Fountain import, pre-filled & smart templates, server-side AI assistance (Helper), Firebase-backed changelog/profile voting, and 1:1 print workflow in one application.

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

- `server.ts`: Express server hosting Vite/dist and Gemini API endpoints (`/api/helper/chat` with `elementsContext`, `commandHint`, `isCallMode`, `elementOps`, memory & optional `google_search`, `/api/helper/presentation-generate` for editable multi-slide decks, `/api/helper/tts` via `gemini-3.8-flash-lite-tts` / `gemini-3.8-flash-tts`, `/api/helper/document-summary`, `/api/helper/companion-proactive`, `/api/helper/comment-reply`, `/api/helper/image-modify` via `gemini-3.1-flash-lite-image`, `/api/helper/analyze-fonts`, `/api/helper/transcribe`, `/api/helper/image-to-editable`).
- `src/App.tsx`: main application composition, atomic `docHistory` (`past / present / future`) with burst-grouped Undo/Redo, animated `applyHelperElementOpsAnimated`, subtle human typo/correction typing animation, Call Mode (`CompanionCallOverlay`), 6-theme CSS token injection (`deriveThemeVars`), Word-style wrapping for images/shapes/icons, AI companion proactive check & comments CRUD, `.layco` backup export/import, document-scoped vs global asset management, `+ Nuevo` template launcher, studio & OS drag-and-drop dispatcher, CR80 card update flows, and on-sheet crop integration.
- `src/lib/firebase.ts` & `firestore.rules`: Firebase Auth (Google sign-in/out) and Firestore vote persistence (`changelogItems/{itemId}`, `users/{uid}/votes/{itemId}`).
- `src/lib/textTemplates.ts`: composite text template builder (`buildCompositeTextPreset`) generating separate editable fields and independent vector accent lines (including grouped cursive signature + vector line + details).
- `src/lib/vectorLibrary.ts`: shared vector path & Canvas rendering engine (`renderCompleteShapeOnCtx`) for Shapes, `Marcos`, `Cuadros`, and 6 v8.5.0 shapes/borders (`borde-esquinas-doble`, `borde-editorial`, `borde-tech`, `borde-organico`, `ticket-corte`, `insignia-heraldica`).
- `src/lib/voiceCompanion.ts`: Gemini 3.8 TTS client calling `/api/helper/tts` (voices `Zephyr`, `Kore`, `Puck`, `Charon`, `Fenrir`) with automatic browser `SpeechSynthesis` fallback and `SpeechRecognition` input.
- `src/lib/themeHarmony.ts`: 6 cohesive base themes (`diurno`, `papel`, `obsidian`, `pizarra`, `bosque`, `medianoche`) powering `SettingsView.tsx` and `deriveThemeVars`.
- `src/components/CompanionQuickWidget.tsx`, `src/components/CompanionCallOverlay.tsx`, `src/components/DocumentCommentsOverlay.tsx`, `src/components/ImageAiModifierModal.tsx`: floating proactive companion dialog widget, live voice-call overlay with timer/mute/minimize-to-pill/transcript, right-margin floating comment bubbles with AI opinion/reply thread, and region-based AI image modifier modal.
- `src/components/LeftStudioPanel.tsx`: left tool rail (`Seleccionar`, `Texto`, `Assets` with document-vs-global scope filter + right-click context menu, `Elementos`, `Dibujar`, `Capas`, `Complementos`, and `Helper IA` suite).
- `src/components/EditorCanvas.tsx`: editor canvas prioritizing active selection/group and frontmost layers, dark pill corner-rounding bar handle for shapes, Word-style `getElementWrapMode` handling for images/shapes/icons, mounted `DocumentCommentsOverlay`, active `RichTextSurface`, live unscaled vector subclasses, direct on-sheet image cropper, and universal right-click context menu (`ContextMenu.tsx` with separate floating font submenu & wrap controls).
- `src/components/VectorPenOverlay.tsx`: vector pen & edit-node overlay rendering dual Bézier handles (`in` and `out`) on any selected node.
- `src/components/HelperPanel.tsx` & `src/components/HelperReviewModal.tsx`: redesigned clean 6-tab docked AI studio panel (`chat`, `summary`, `comments`, `fonts`, `audio`, `vision`) with `@/` command palette (`HELPER_SLASH_COMMANDS`), Call Mode launcher, voice controls, web citations, permissions link, and review modal.
- `src/components/ChangelogModal.tsx` & `src/lib/changelogWikiData.ts`: Reddit-meets-Wiki modal with 2-level cascading version picker (Major Era → Sub-version), structured Wiki change tables, vertical `VoteRail`, `v9.0.0`, `v8.10.2` and `v8.5.0` entries, Google login, and live Firestore upvotes/downvotes.
- `src/components/SlideElementVisual.tsx`, `src/lib/motionEngine.ts`, `src/lib/dataFlowEngine.ts`, `src/lib/motionEcosystemEngine.ts`, `src/lib/presentationTemplates.ts`, `src/lib/presentationTextHelpers.ts` & `src/lib/presentationExporters.ts`: canonical shared element visual renderer (`SlideElementVisual`) unifying edit stage and slide preview/export on `96 / 25.4 px/mm`, deterministic 16:9 presentation motion engine (23 transitions, 21 presets, 15 easing curves + Bézier, Morph by `motionKey`), safe recursive-descent DataFlow formula evaluator, GhostFrame/MorphData/DataMotion/WarpStudio/LayerSync/SnapMotion/Visual Data Lab engines, HTML/text style helpers, 13 editable multi-slide templates, and PPTX/ODP/Beamer/PNG/WebM exporters.
- `src/components/ProjectTypeChooser.tsx`, `src/components/PresentationEditorHeader.tsx`, `src/components/PresentationRibbon.tsx`, `src/components/SlidePanel.tsx`, `src/components/PresentationCanvasStage.tsx`, `src/components/PresentationObjectInspector.tsx`, `src/components/PresentationGalleries.tsx`, `src/components/PresentationSettingsModal.tsx`, `src/components/MotionTimelineDock.tsx`, `src/components/TransitionLibraryPanel.tsx`, `src/components/ChartInfographicElement.tsx`, `src/components/EcosystemRenderers.tsx`, `src/components/DataFlowStudioModal.tsx`, `src/components/WarpStudioOverlay.tsx`, `src/components/EcosystemPanels.tsx`, `src/components/PresentationPlayer.tsx`, `src/components/ExportPresentationModal.tsx`, `src/components/AiPresentationModal.tsx`: full 3-modality hub (`Documento`, `Presentación`, `Guion`) plus v9.0.0 Presentation & Motion Graphics studio alongside the untouched Document editor (`BroadcastChannel` presenter sync, no `window.open`/`window.alert`).
- `src/lib/screenplayEngine.ts`, `src/lib/screenplayPagination.ts`, `src/lib/screenplayAnalytics.ts`, `src/lib/screenplayDiff.ts`, `src/lib/screenplayFormats.ts`, `src/lib/screenplayTemplates.ts`: semantic Trelby-inspired Screenplay Engine (`scene`, `action`, `character`, `dialogue`, `parenthetical`, `transition`, `shot`, `act`, `note`), smart `Enter`/`Tab`/`Ctrl+1..9` flow, `INT.`/`EXT.`/transition/`(` auto-detection, live autocomplete, Levenshtein character inconsistency check, deterministic Courier Prime 12pt Letter/A4 pagination with `(MÁS)`/`(CONT'D)` dialogue splits and 1/8th scene lengths, analytics & structural checker, LCS version diff, 10 specialized screenplay templates + blank script, FDX/Fountain/TXT import, and vector PDF/TXT/Fountain/FDX/RTF/HTML export.
- `src/components/ScreenplayEditor.tsx`, `src/components/ScreenplayEditorHeader.tsx`, `src/components/ScreenplayRibbon.tsx`, `src/components/ScreenplayNavSidebar.tsx`, `src/components/ScreenplayCanvas.tsx`, `src/components/ScreenplayInspector.tsx`, `src/components/ScreenplayAnalyticsModals.tsx`, `src/components/ScreenplayIoModals.tsx`: dedicated Screenplay Studio UI with 10-tab ribbon, 4 view modes (`pages`, `continuous`, `draft`, `fullscreen`), scene drag-reordering/renumbering/notes/bookmarks, character database + global rename, live reports, script audit, version comparison, and integrated Helper AI panel.
- `src/components/HelpModal.tsx`: categorized keyboard shortcuts directory.
- `src/components/ColorWheelPicker.tsx`: live instant color wheel, gradient presets panel, HEX editor, and eyedropper launcher.
- `src/components/NewProjectTemplateModal.tsx`: live `<PageSheetRenderer />` template studio (`:v9` cache key) with real proportional thumbnails, `Mis plantillas` saved-project support, upgraded CVs, live customization (accent colors, titles, paper, orientation, margin), and 1-click **Hoja en blanco (A4)** launcher.
- `src/components/LabelEditorModal.tsx`, `src/components/GridUploadWizardModal.tsx`, `src/components/IdCardCreatorModal.tsx`, `src/components/CvQuestionnaireModal.tsx`, `src/components/IdPhotoPrintModal.tsx`, `src/components/ScannerModal.tsx`: guided wizards for synchronized labels, 3x3/6x1 photo grids, CR80 ID cards (front top-left, back top-right side-by-side by default), 4-step CV questionnaire, 3-step front/back ID photo composer, and WIA/camera/file scanner with blank-page safety verification + direct edit/print output.
- `src/components/PricingFloatingWidget.tsx` & `src/lib/pricingCalculator.ts`: draggable live pricing calculator with per-page calculation and dedicated `$20` (`scannerPrice`) scanner charge button synced with `PrintCenterView` and `ScannerModal`.
- `src/lib/projectTemplates.ts` & `src/lib/templatesPack85.ts`: non-overlapping upgraded CV templates, live `TemplateCustomization` injection, side-by-side CR80/ID templates (`id-card-cr80`, `foto-identidad`), grid/label configurations, plus 20 rebuilt CV-grade multi-element vector compositions in `templatesPack85.ts`.
- `src/lib/headerFooterUtils.ts`: shared header/footer resolution, `skipPageNumbering`, unique per-page overrides, and page-count formatting.
- `src/lib/fontAnalyzer.ts` & `src/lib/htmlTypewriter.ts`: image-excluding font extractor and HTML-tag-safe streaming reveal + human typo/correction helpers.
- `src/lib/imageUtils.ts`: SHA-256 content-hash asset deduplication (`registerImageAsset`), fast scanline `Int32Array` bucket flood-fill, static asset auto-caching for PDF export, and polygon transparent-PNG image extraction.
- `src/components/RichTextSurface.tsx`: rich text surface supporting gradient backgrounds, 11pt baseline alignment, caret-preserving external HTML sync (for Undo/Redo), and two-stage geometric nearest-line & nearest-character caret placement (`focusAtClientPoint`).
- `src/components/PageSheetRenderer.tsx` & `src/components/PrintCenterView.tsx`: 1:1 page rendering (including behind-text wrapped images, shapes, and icons) & direct fast print (`triggerFastDirectDomPrint`) layout fidelity (sharing `renderCompleteShapeOnCtx`).
- `src/components/PropertiesPanel.tsx`: contextual object properties with live `ColorField` gradient/solid popovers, Cuadro image insertion/positioning (`Imagen del cuadro`), Word-style wrapping controls for images, shapes, and icons, editable `textTemplateMeta` field forms, Header & Footer controls, and Label Content Editor launcher.
- `src/lib/documentImporter.ts`: document import orchestration.
- `src/lib/docxParser.ts`: DOCX/OOXML parsing.
- `src/lib/pdfEngine.ts`: 1:1 PDF rendering & processing (sharing `renderCompleteShapeOnCtx` for Marcos and Cuadros).
- `src/lib/richTextRenderer.ts`: rich-text rendering with 11pt print parity and `getElementWrapMode` wrap-obstacle extraction for images, shapes, and icons.
- `src/lib/db.ts`: IndexedDB (`DB_VERSION = 4`) storing `projects`, `images`, `customAssets`, `jobs`, `templates`, `versions`, and `settings` without losing existing user data.
- `src/lib/platformAdapter.ts`: platform-related adapter including fast direct print dispatch (`triggerFastDirectDomPrint`), Electron WIA scanner bridge (`listPlatformScanners`, `checkPlatformScannerConnection`, `scanPlatformDocument`), and desktop helpers.
- `vite.config.ts`: Vite configuration and asset-copy behavior.
- `package.json`: dependencies (including `pptxgenjs`) and scripts (`9.0.0`).

Always re-open these files before modifying them; the repository may have changed.

## Current distribution status at last inspection

- Full-stack web app builds with Vite (`npm run build`) and runs via Express (`server.ts`, `npm run dev` / `npm start`).
- Electron packaging scaffolding (`electron/main.cjs`, `electron/preload.cjs`, `electron-builder.yml`, `.github/workflows/release-windows.yml`) is present, though local container has no `.git` remote or Windows runner.
- Package version is `9.0.0`. Do not claim a GitHub Release installer is published until pushed and built in GitHub Actions.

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
