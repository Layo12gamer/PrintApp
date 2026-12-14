# Print App — Project Context

Last reviewed: 2026-12-14 (repository inspection; update this date after a new review).

## Product purpose

Print App is a document editing, graphic layout, page composition, and print-preparation workspace by layCO Software. It aims to combine direct document editing, graphic objects, PDF/DOCX import, templates, and print workflow in one application.

## Product experience and identity

- Product name: Print App.
- Publisher/brand in project documentation: layCO Software.
- UI identity: purple/lavender and white, with orange accents; modern, clear, professional desktop-oriented interface.
- Keep the existing editor recognizable and preserve current features when adding desktop packaging or distribution.
- The web application should remain available. A Windows desktop app is an additional delivery format, not a replacement.

## Current codebase (observed)

- React 19 + TypeScript.
- Vite 8 build system.
- Tailwind CSS 4.
- Fabric 7 is among dependencies.
- IndexedDB via `idb` is used for local persistence.
- PDF dependencies include `pdf-lib` and `pdfjs-dist`.
- DOCX parsing uses JSZip and project code in `src/lib/docxParser.ts`.
- OCR dependency: Tesseract.js.
- Existing lockfile in repository tree: `bun.lock`.
- Existing package scripts observed: `dev`, `build`, `preview`, `clean`, `lint`.
- `vite.config.ts` contains a custom build plugin that copies `src/assets` into `dist/src/assets`; do not remove without proving it is unnecessary.

## Important code locations

- `src/App.tsx`: main application composition.
- `src/components/EditorCanvas.tsx`: editor canvas and interactions.
- `src/components/RichTextSurface.tsx`: rich text surface.
- `src/components/PageSheetRenderer.tsx`: page rendering.
- `src/components/PropertiesPanel.tsx`: contextual object properties.
- `src/lib/documentImporter.ts`: document import orchestration.
- `src/lib/docxParser.ts`: DOCX/OOXML parsing.
- `src/lib/pdfEngine.ts`: PDF processing.
- `src/lib/richTextRenderer.ts`: rich-text rendering.
- `src/lib/db.ts`: local database and persistence.
- `src/lib/platformAdapter.ts`: platform-related adapter; inspect before implementing desktop-specific behavior.
- `vite.config.ts`: Vite configuration and asset-copy behavior.
- `package.json`: dependencies and scripts.

Always re-open these files before modifying them; the repository may have changed.

## Current distribution status at last inspection

- Browser/web build is configured through Vite.
- No Electron integration was found in the inspected project tree.
- No electron-builder/electron-updater dependencies were present in package.json.
- No release workflow was found under `.github/workflows/` at inspection time.
- Package version was `0.0.0` and package name was `react-example` at inspection time.
- Repository visibility was private at inspection time.
- Therefore, do not claim that a Windows installer, GitHub Releases pipeline, or automatic desktop updates are already operational.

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
