# Print App — Project Context

Last reviewed: 2026-12-15 (Print App v5.5.0 update).

## Product purpose

Print App is a document editing, graphic layout, page composition, and print-preparation workspace by layCO Software. It aims to combine direct document editing, graphic objects, PDF/DOCX import, pre-filled & smart templates, server-side AI assistance (Helper), and print workflow in one application.

## Product experience and identity

- Product name: Print App.
- Publisher/brand in project documentation: layCO Software.
- UI identity: purple/lavender and white, with orange and user-configurable accents; modern, clear, professional desktop-oriented interface.
- Keep the existing editor recognizable and preserve current features when adding desktop packaging or distribution.
- The web application should remain available. A Windows desktop app is an additional delivery format, not a replacement.

## Current codebase (observed)

- React 19 + TypeScript.
- Vite 8 build system + Express 4 server (`server.ts`) mounting Vite middleware in dev and serving `dist/` in production.
- `@google/genai` server-side SDK for Helper AI routes (`/api/helper/*`) using `process.env.GEMINI_API_KEY`.
- Tailwind CSS 4.
- Fabric 7 is among dependencies.
- IndexedDB via `idb` is used for local persistence.
- PDF dependencies include `pdf-lib` and `pdfjs-dist`.
- DOCX parsing uses JSZip and project code in `src/lib/docxParser.ts`.
- OCR dependency: Tesseract.js.
- Existing lockfile in repository tree: `bun.lock`.
- Existing package scripts observed: `dev` (`tsx server.ts`), `build`, `start` (`node server.ts`), `preview`, `clean`, `lint`.
- `vite.config.ts` contains a custom build plugin that copies `src/assets` into `dist/src/assets`; do not remove without proving it is unnecessary.

## Important code locations

- `server.ts`: Express server hosting Vite/dist and Gemini API endpoints (`/api/helper/chat` mode-aware, `/api/helper/analyze-fonts`, `/api/helper/transcribe`, `/api/helper/image-to-editable`).
- `src/App.tsx`: main application composition, Helper/Properties exclusive right panel, Connector/Selection Brush polygon actions, Custom Assets persistence, and Helper typewriter/layer orchestration.
- `src/components/LeftStudioPanel.tsx`: left tool rail (`Seleccionar`, `Texto` presets drawer, `Assets` with persistent Photos & Shapes, `Elementos`, `Dibujar`, `Capas` with miniature visual previews + pages/version history, `Complementos`, and `Helper IA` suite).
- `src/components/EditorCanvas.tsx`: editor canvas, Fabric interactions, Connector straight-line & Selection Brush lasso overlays, floating Eyedropper swatch loupe, pulsing AI accent overlay, and floating refinement controls.
- `src/components/VectorPenOverlay.tsx`: vector pen & edit-node overlay rendering dual Bézier handles (`in` and `out`) on any selected node.
- `src/components/HelperPanel.tsx`: docked AI studio panel replacing Properties when active, with chat mode switching (`Doc & App`, `Edición IA`, `Tipografía`, `Audio`, `Capas`).
- `src/components/ChangelogModal.tsx` & `src/lib/changelogWikiData.ts`: full Changelog Wiki with analytics, filters, module matrix, and `CHANGELOG_KNOWLEDGE_SUMMARY` grounding for Helper.
- `src/lib/projectTemplates.ts`: pre-filled starter templates (`Currículum Vitae`, `Carta Formal`, `Carta de Recomendación`, `Cotización`, `Flyer`, `Portada`).
- `src/lib/fontAnalyzer.ts` & `src/lib/htmlTypewriter.ts`: image-excluding font extractor and HTML-tag-safe streaming reveal helpers.
- `src/lib/imageUtils.ts`: fast scanline `Int32Array` bucket flood-fill and polygon transparent-PNG image extraction (`extractPolygonRegionFromImageAsset`).
- `src/components/RichTextSurface.tsx`: rich text surface.
- `src/components/PageSheetRenderer.tsx`: page rendering.
- `src/components/PropertiesPanel.tsx`: contextual object properties.
- `src/lib/documentImporter.ts`: document import orchestration.
- `src/lib/docxParser.ts`: DOCX/OOXML parsing.
- `src/lib/pdfEngine.ts`: PDF processing.
- `src/lib/richTextRenderer.ts`: rich-text rendering.
- `src/lib/db.ts`: IndexedDB (`DB_VERSION = 4`) storing `projects`, `images` (persistent), `customAssets` (edited shapes/drawings), `jobs`, `templates`, `versions`, and `settings`.
- `src/lib/platformAdapter.ts`: platform-related adapter; inspect before implementing desktop-specific behavior.
- `vite.config.ts`: Vite configuration and asset-copy behavior.
- `package.json`: dependencies and scripts (`5.5.0`).

Always re-open these files before modifying them; the repository may have changed.

## Current distribution status at last inspection

- Full-stack web app builds with Vite (`npm run build`) and runs via Express (`server.ts`, `npm run dev` / `npm start`).
- Electron packaging scaffolding (`electron/main.cjs`, `electron/preload.cjs`, `electron-builder.yml`, `.github/workflows/release-windows.yml`) is present, though local container has no `.git` remote or Windows runner.
- Package version is `5.5.0`. Do not claim a GitHub Release installer is published until pushed and built in GitHub Actions.

## Intended distribution architecture

1. Continue building and hosting the web application with its existing Vite workflow.
2. Add a Windows desktop shell only after checking compatibility. Electron is a candidate, not an assumption.
3. Build a Windows NSIS `.exe` installer if Electron is selected and validated.
4. Publish installer and updater metadata to this same repository's GitHub Releases.
5. Use electron-updater only after the packaged app and release metadata are verified.
6. Preserve local documents and settings across updates by storing them in the user's application data directory / browser profile, not in the installation folder.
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
