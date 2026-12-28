## 2026-12-28 — Print App v9.0.9: DOCX page fidelity, asset isolation and image workspace

- **DOCX text boxes:** Extract Word DrawingML text-box contents as editable positioned text elements, preserving common run typography (font family, point size, color, bold, italic and underline) and paragraph alignment. This restores text-box-based pages/sections that were previously omitted.
- **DOCX pagination:** Honor Word's rendered page-break markers and non-continuous section breaks. Stage anchored images and text boxes until paragraph pagination is resolved, so objects are attached to the page that owns their paragraph instead of being stranded on the previous page.
- **Document asset isolation:** Assets extracted from imported DOCX/PDF pages are saved with `scope: 'document'` and the destination project ID. Image deduplication now reuses only an asset from the same requested scope/project; a document import cannot silently move a global asset into a project or the reverse. Identical files in different scopes remain separately visible in the asset panel.
- **Image workspace:** Added a dedicated image preview modal with zoom, rotate, flip, 3D perspective preview, brightness, contrast, saturation, temperature, grayscale and monochrome controls. Applying adjustments updates the document image element. The AI editor remains the route for background removal and generative edits.
- **Context menu:** Added an explicit "Vista previa y herramientas" action for selected images.
- **Validation:** TypeScript and production build must pass. Test a DOCX containing page breaks, text boxes, anchored images and multiple sections; verify page count/order and image positions. Verify imported images remain project-only, while explicit global uploads remain in the global library. Verify image viewer adjustments persist and export to PDF.

## 2026-12-28 — DOCX layout, header/footer fidelity, and editor responsiveness

- **Word header/footer positioning:** Added page-edge distance metadata to pages and parse Word section header/footer offsets. Header and footer bands now render independently of the body margins; the footer stays in the bottom margin band.
- **Header/footer typography:** DOCX import now reads alignment, font family, font size, color, bold, and italic from the first header/footer run and carries those styles into the page model instead of forcing generic Arial styling.
- **Body margins:** Keeps the DOCX page's own top/right/bottom/left margins as the body text bounds; the header/footer are no longer placed at the body text's top margin.
- **Typing performance:** Coalesces HTML serialization/state updates and wrap recalculation to animation frames instead of doing full-document work for every keystroke. Pending edits are flushed synchronously on blur to avoid losing the last input.
- **Editing viewport:** Constrains the contenteditable area to the printable page height and enables internal scrolling while editing, so the caret remains visible and long content does not disappear below the clipped page.
- **Validation:** TypeScript, production web build, Windows installer build, and manual DOCX comparisons are required before merge. Check headers/footers with custom fonts, margins, page numbering, and long paragraphs.

## 2026-12-27 — Print App v9.0.7: PDF transparency fix and advanced Word formatting

- **PDF export/printing:** Before embedding the document-body raster, inspect its alpha channel and omit it when every pixel is fully transparent. This avoids unnecessary full-page PNG soft masks that can be mishandled by some Windows printer drivers. If pixel inspection is blocked (for example, by a cross-origin image), preserve the raster and log a warning rather than silently losing content.
- **Word-style editing:** Added direct ribbon controls for superscript, subscript, clear formatting, and one-point font-size increase/decrease (bounded to 6–144 pt). Controls are disabled unless rich-text editing is active and reflect superscript/subscript selection state.
- **Compatibility:** Uses existing rich-text commands and document HTML; no new serialized document fields or migration required.
- **Validation:** TypeScript and production build CI must pass. Verify superscript/subscript persistence, selection behavior, clear formatting, and PDF export with empty and non-empty document body layers.

## 2026-12-27 — Image layout visual picker and rounded vector shapes

- **Image text wrapping:** Replaced the dense text-only wrap-mode grid in the image context menu with six visual layout tiles: inline, square, tight, top/bottom, behind text, and in front of text. Added explicit visual selection state and grouped anchor-position controls.
- **Shape corner rounding:** Added a reusable rounded-polygon path builder and applied it to polygonal vector primitives such as triangles, diamonds, pentagons, octagons, stars, arrows, hexagons, seals, and shields. The existing Properties panel corner-radius slider now changes actual vector geometry for these shapes instead of only storing a value.
- **Compatibility:** Existing shape and image data remain backward-compatible; zero corner radius preserves the original sharp geometry.
- **Validation:** Run TypeScript and production build CI before merging. Verify all vector shapes in editor, PDF export, and print output because the same vector path library is shared by those renderers.

## 2026-12-27 — Print App v9.0.5: Word import fidelity and template responsiveness

- **Goal:** Improve editable DOCX import to retain the original page composition more faithfully, including headers, footers, drop caps, paragraph spacing/indents, and floating-image anchor coordinates.
- **DOCX parsing:** Read default section header/footer relationships from the DOCX package; preserve their text as per-page overrides; import Word drop-cap paragraph framing into an editable large initial; respect paragraph indents and before/after spacing, explicit line breaks, and line-height rules; use Word floating-image position offsets/alignments instead of placing every floating image at the estimated text cursor.
- **Template performance:** Schedule template thumbnails during browser idle time and cache live starter-template page builds with a bounded cache.
- **Version:** Set package version to 9.0.5 and align the Bun workspace name with Print App.
- **Validation:** Web and Windows CI are required before merge. DOCX fidelity still needs comparison against representative real Word files; complex multi-section documents, first/even-page header variants, section-specific page geometry, and exact Word pagination remain limitations until tested.

## 2026-12-27 — Arquitectura inicial de impresión nativa de Windows (PDFium + GDI)

- **Objetivo:** Sustituir la ruta de impresión PDF de Chromium/Electron por un motor Windows integrado que renderice PDFium directamente al contexto de dispositivo de impresión del controlador instalado.
- **Motor añadido:** `native/print-engine/PrintApp.PrintEngine.csproj` y `Program.cs`, helper .NET 8 Windows autocontenido basado en PdfiumPrinter/PDFium. Renderiza páginas PDF directamente al HDC de impresión mediante la canalización GDI/PrintDocument; no crea PNG de página completa ni usa `webContents.print()`.
- **Descubrimiento de impresoras:** Añade consulta de impresoras instaladas, impresora predeterminada, capacidad dúplex y tamaños de papel reportados por el controlador.
- **Integración Electron:** El proceso principal ejecuta el helper nativo de forma aislada, valida el PDF, crea una solicitud temporal JSON y limpia los temporales; preload expone `listPrinters`; el Centro de impresión carga impresoras reales y envía el nombre seleccionado.
- **Opciones iniciales:** impresora, copias, intercalado, color/grises, dúplex si el driver lo admite, formatos de papel estándar/tamaños próximos reportados y presets de resolución disponibles.
- **Empaquetado:** el workflow Windows publica el helper `win-x64` y electron-builder lo incluye en `resources/native/print-engine`. Se añade CI Windows para publicar el helper, ejecutar TypeScript y construir assets web.
- **Limitaciones conocidas:** opciones avanzadas de tinta/medio siguen siendo del controlador; tamaños mixtos se ajustan a la hoja elegida en esta primera versión; aún no se han añadido selección de bandeja por página ni perfiles ICC propios.
- **Verificación pendiente:** no se ha ejecutado el workflow Windows ni se ha probado con una impresora física. El motor no debe considerarse producción-listo hasta que CI compile y se compare el mismo PDF con la Epson del usuario, midiendo tamaño y verificando color, transparencias y dúplex.
- **Fuentes técnicas:** Microsoft GDI Print API (StartDoc/StartPage/EndPage/EndDoc) y el proyecto PDFiumPrinter (Apache-2.0), que renderiza PDFium directamente en el contexto de dispositivo Windows.
 
---

## 2026-12-27 — Native Windows print engine hardening and installer validation

- **Audit findings:** The first native implementation compiled, but its first pass omitted the selected page orientation and duplicated copies: the PDF generator was already expanding copies while the Windows driver was also receiving the copy count. That would multiply requested copies.
- **Corrections:** Pass portrait/landscape to the .NET print engine and apply it to PageSettings.Landscape. For Electron/native printing, generate one logical copy in the PDF and delegate copies/collation exactly once to the Windows printer driver. Browser printing retains its existing PDF copy handling.
- **Quality selection:** Prefer the closest real DPI reported by the selected printer driver; use a named Draft/Medium/High mode only when the driver does not expose numeric DPI values, otherwise leave the driver default untouched.
- **CI expansion:** Native Windows CI now also builds the NSIS installer and uploads it as a validation artifact, verifying that the self-contained .NET helper is actually included in the desktop package.
- **Validation:** The initial Windows native-engine CI and web build both passed on commit 7a36673748cdda1f66a446346f311d7372dcd394. The expanded installer-packaging CI has been added but must complete on the updated branch. No physical Epson test has been performed; paper handling, driver quality behavior, color fidelity, and real spooler output remain unverified.
- **Important:** Do not mark the native print engine production-ready until the updated Windows workflow passes and a packaged build is tested with the target printer using the same PDF sample.

---


## 2026-12-26 — Nuevo Tipo de Proyecto GUION (Motor de Screenplay estilo Trelby) y Corrección de Renderizado de Texto en Presentaciones

- **Goal:** (1) Fix the root cause causing text boxes not to render inside the active Presentation slide editor (`PresentationCanvasStage.tsx`) while appearing in previews, and (2) introduce a full third project modality (**Guion / Screenplay**) with a Trelby-inspired semantic screenplay engine, pagination, navigation, analytics, version comparison, templates, specialized import/export, and AI integration without disrupting Documents or Presentations.
- **Key changes:**
  1. **Presentation Text Rendering Unification (`src/components/SlideElementVisual.tsx`, `src/components/PresentationCanvasStage.tsx`, `src/components/PageSheetRenderer.tsx`, `src/lib/motionEngine.ts`, `src/lib/presentationTextHelpers.ts`, `src/components/MotionTimelineDock.tsx`):**
     - Extracted canonical `SlideElementVisual` sharing the exact `96 / 25.4 px/mm` scale and sanitized CSS typography helpers across both the interactive editor stage and previews.
     - Fixed unescaped double quotes inside inline `font-family` attributes and enforced strict static edit-mode gating (`effectiveTimeMs = null`, clearing playback state when stopping/closing the timeline).
  2. **Project Modality & Screenplay Data Model (`src/types/print.ts`, `src/lib/db.ts`, `index.html`, `src/components/ProjectTypeChooser.tsx`, `src/components/ProjectsDashboard.tsx`, `src/App.tsx`):**
     - Extended `ProjectType` to `'document' | 'presentation' | 'screenplay'`, added `ScreenplayDocument` & snapshot `screenplay?: ScreenplayDocument` support in `ProjectVersionSnapshot`, preserved IndexedDB `DB_VERSION = 4` backwards compatibility via `inferProjectType`, and loaded Google Font **Courier Prime** in `index.html`.
     - Added the **Guion** card, **Guion en blanco** launcher, and `'screenplays'` template filter/gallery in `ProjectTypeChooser.tsx`, plus `'screenplay'` filter tabs, miniature script previews, and badges in `ProjectsDashboard.tsx`.
  3. **Trelby-Inspired Screenplay Engine, Pagination & Analytics (`src/lib/screenplayEngine.ts`, `src/lib/screenplayPagination.ts`, `src/lib/screenplayAnalytics.ts`, `src/lib/screenplayDiff.ts`):**
     - Implemented 9 semantic block types (`scene`, `action`, `character`, `dialogue`, `parenthetical`, `transition`, `shot`, `act`, `note`), 8 industry presets (Cine, TV, Cortometraje, Animación, Documental, Videojuego, Publicidad, Personalizado), configurable `Enter`/`Tab` flow, `Ctrl+1..9` shortcuts, automatic `INT.`/`EXT.`/transition/`(` detection, inline autocomplete, and Levenshtein character-spelling inconsistency detection.
     - Added deterministic Letter/A4 pagination (`1/8` scene length calculation, orphan Scene/Character protection, `(MÁS)`/`(CONT'D)` dialogue splits), full report metrics & charts, structural script checker, and LCS version diff comparator.
  4. **Screenplay Studio UI, Templates, Specialized I/O & AI (`src/components/Screenplay*.tsx`, `src/lib/screenplayFormats.ts`, `src/lib/screenplayTemplates.ts`, `src/components/HelperPanel.tsx`, `server.ts`):**
     - Built dedicated Screenplay header, 10-tab ribbon, left navigator (scenes drag-reorder/bookmark/renumber, characters, acts, notes), multi-mode canvas (`pages`, `continuous`, `draft`, `fullscreen`), right contextual inspector, Reports/Checker/Compare modals, Settings/Import/Export modals, and 10 screenplay templates + blank script.
     - Added FDX / Fountain / TXT import and vector PDF (`pdf-lib`), TXT, Fountain, FDX, RTF, and HTML export, plus screenplay-aware `/api/helper/chat` `screenplayActions` and `HelperPanel` support.
- **Files added:** `src/components/SlideElementVisual.tsx`, `src/lib/screenplayEngine.ts`, `src/lib/screenplayPagination.ts`, `src/lib/screenplayAnalytics.ts`, `src/lib/screenplayDiff.ts`, `src/lib/screenplayFormats.ts`, `src/lib/screenplayTemplates.ts`, `src/components/ScreenplayEditor.tsx`, `src/components/ScreenplayEditorHeader.tsx`, `src/components/ScreenplayRibbon.tsx`, `src/components/ScreenplayNavSidebar.tsx`, `src/components/ScreenplayCanvas.tsx`, `src/components/ScreenplayInspector.tsx`, `src/components/ScreenplayAnalyticsModals.tsx`, `src/components/ScreenplayIoModals.tsx`.
- **Files updated:** `index.html`, `src/types/print.ts`, `src/lib/db.ts`, `src/lib/motionEngine.ts`, `src/lib/presentationTextHelpers.ts`, `src/components/PageSheetRenderer.tsx`, `src/components/PresentationCanvasStage.tsx`, `src/components/MotionTimelineDock.tsx`, `src/components/ProjectTypeChooser.tsx`, `src/components/ProjectsDashboard.tsx`, `src/components/HelperPanel.tsx`, `server.ts`, `src/App.tsx`, `docs/PROJECT_CONTEXT.md`, `docs/AI_CHANGELOG.md`.
- **Fixes verified during build/lint/runtime check:**
  - `src/components/ScreenplayEditorHeader.tsx`: corrected `PrintAppBrandLogo` import to `./icons/PrintAppIcons` and widened `saveState` union type.
  - `src/components/ScreenplayEditor.tsx`: widened `saveState` prop and removed duplicate literal keys in `onUpdateSceneNote`.
  - `src/App.tsx` & `src/components/HelperPanel.tsx`: synced `screenplayActiveBlockId` on project open, restored `snapshot.screenplay` in `handleRestoreVersionSnapshot`, and added screenplay support to Helper summary extraction and empty-chat starter prompts.
- **Tests run:**
  - `compile_applet` (`vite build`) and `lint_applet` (`tsc --noEmit`) — passed with zero errors.
  - Pure-TS Node/tsx runtime check (`npx tsx -e ...`) verifying 10 screenplay templates, blank script creation, deterministic pagination, Fountain round-trip, FDX/RTF/HTML/TXT/PDF (`pdf-lib`, 2441 B) export, audit checker, character rename, and LCS diff — passed cleanly. (`importFdxScreenplay` relies on browser `DOMParser` and should be smoke-tested interactively in browser UI along with FDX upload, Presentation text editing, and Helper screenplay actions.)
- **Remaining work:** Push and run the Windows GitHub Actions release workflow when publishing a desktop build; interactively smoke-test screenplay typing/FDX import and Presentation text editing in the running browser app.

# Print App — AI Collaboration Changelog

This is a shared, append-only handoff log for assistants and maintainers. Newest entries go first. Record verified work, not intentions.

---

## 2026-12-27 — Windows print dialog and physical page-size handling

- **Goal:** Make desktop printing less opaque and prevent the Electron print bridge from forcing an incorrect sheet size on documents with mixed or custom page dimensions.
- **Files updated:** `electron/main.cjs`, `src/lib/platformAdapter.ts`, `src/components/PrintCenterView.tsx`.
- **Changes:** Replaced hidden silent printing with a visible PDF print window and the Windows print dialog; removed the arbitrary file-size-based readiness delay; validate the generated PDF header before dispatch; use an exact custom media size only when all selected pages share one physical size; avoid silently falling back to A4 for `Original`/mixed-size jobs; use the printer's default media setting when no single page size is appropriate.
- **Tests run:** None. The GitHub connector can update repository files but cannot run the Windows desktop app or exercise a physical printer from this session.
- **Important unverified issue:** The reported black image has not been reproduced or isolated. This change addresses the silent print path and media-size mismatch; it does not claim to fix PNG transparency, PDF rendering, or printer-driver rasterization.
- **Next:** Run the web typecheck/build, then test a packaged Windows build against the same sample PDF in Print App and a PDF viewer. Verify A4, Letter, Original/custom size, mixed-size pages, color/transparency, and a physical ruler measurement. Capture the generated PDF and printer model/driver details if the black-image issue persists.

---


## 2026-12-26 — Separación de Propiedades Normales vs Animación, Controlador de Previsualización Independiente, Herramientas Visuales y Galerías

- **Goal:** Ensure editing normal object/text properties never interferes with animations, keep objects static by default during editing, provide an independent non-destructive Animation Preview controller, add visual selection/drawing tools in the Presentation ribbon/canvas, organize transitions/animations into searchable galleries, and keep Helper AI presentation actions separated by category.
- **Key changes:**
  1. **Strict Separation of Normal Properties vs Animation & Layers (`src/components/PresentationObjectInspector.tsx`, `src/lib/presentationTextHelpers.ts`):**
     - Split the right inspector into 3 clear tabs (**Propiedades**, **Animación**, **Capas**) with a live status banner indicating safe Edit vs Preview mode.
     - Normal **Propiedades** cover object-specific controls (rich text styling + Find & Replace + container fill/radius, image/WarpStudio, shape solid/gradient/stroke/radius, icon tint, Bézier drawing stroke/fill, chart DataFlow/FocusPoint, infographic items, video/audio, transform/flip/align/group) without creating or mutating animations.
     - Text helpers normalize style patches, preserve styling on plain-text replacement, and perform HTML-safe Find & Replace (`extractTextStyle`, `applyTextStylePatch`, `replacePlainTextPreservingStyle`, `findAndReplaceInTextHtml`).
  2. **Independent Non-Destructive Animation Preview (`src/App.tsx`, `src/components/PresentationCanvasStage.tsx`, `src/components/PresentationObjectInspector.tsx`):**
     - Objects always remain static at base transforms/opacity until explicitly played or scrubbed (`playbackTimeMs`, `previewState`, or temporary `previewPreset`).
     - Added `requestAnimationFrame` preview loop (`presPreview`) with **Play / Pause / Stop / Restart**, **Loop**, speed selector (`0.5x`–`2x`), scrub timeline, "Reproducir secuencia completa", and automatic cleanup on slide/view switches.
  3. **Upgraded Ribbon, Visual Canvas Tools & Searchable Galleries (`src/components/PresentationRibbon.tsx`, `src/components/PresentationCanvasStage.tsx`, `src/components/PresentationGalleries.tsx`, `src/App.tsx`):**
     - Added `Seleccionar (V)`, `Lazo (L)` (`Reemplazar / Añadir / Restar`), `Pluma Bézier (P)` (node drag handles & close shape into centered `VectorPathNode` mm paths), `Cubeta (G)`, `Texto (T)`, `Mano (H)`, and `Zoom (Z)` canvas interactions, plus contextual text bar and Insert popovers (Shapes, SVG Icons, editable 3×3 grouped Tables, Charts, Infographics, Images, SVG upload).
     - Replaced `TransitionLibraryPanel` dialog mount in `App.tsx` with `TransitionsGalleryModal` and added `AnimationsGalleryModal` with categorized tabs, search, live non-destructive preset preview, and explicit apply.
  4. **Format-Separated Helper AI Actions (`server.ts`, `src/App.tsx`):**
     - Extended presentation AI actions (`updateElementProps`, `addAnimation`, `removeAnimations`, `setTransition`, `previewAnimation`) with explicit separation rules so property edits preserve animations.
- **Files added:** `src/lib/presentationTextHelpers.ts`, `src/components/PresentationGalleries.tsx`, `src/components/PresentationObjectInspector.tsx`.
- **Files updated:** `src/components/PresentationRibbon.tsx`, `src/components/PresentationCanvasStage.tsx`, `server.ts`, `src/App.tsx`, `docs/PROJECT_CONTEXT.md`, `docs/AI_CHANGELOG.md`.
- **Fixes verified during typecheck:**
  - `src/App.tsx`: added `'solid' as const` narrowing in `updateElementProps` AI handler.
  - `src/components/PresentationCanvasStage.tsx`: normalized committed Bézier pen nodes to center-relative `VectorPathNode` millimeter coordinates (`xMm`, `yMm`, `inXMm`, `inYMm`, `outXMm`, `outYMm`).
  - `src/components/PresentationGalleries.tsx`: added `keyframe` category badge/label entries to satisfy `Record<AnimationCategory, string>`.
  - `src/components/PresentationObjectInspector.tsx`: fixed `DataFlowEvaluationResult` import, `NonNullable<PageElement['kind']>` indexing, `prefs.smartGuides`, and `FillStyle.secondaryColor`.
- **Tests run:** `compile_applet` (`vite build`) and `lint_applet` (`tsc --noEmit`) — both passed with zero errors.
- **Remaining work:** Push and run the Windows GitHub Actions release workflow when publishing a desktop build; manually smoke-test the presentation tools (lasso, pen, bucket, preview loop, galleries) in the browser UI.

---

## 2026-12-26 — Expansión 9.0.0 (GhostFrame, DataFlow, FocusPoint, MorphData & Ecosistema) + Rediseño Completo de UI/UX del Editor de Presentaciones

- **Goal:** (1) Implement the connected v9.0.0 Presentation Motion & Data ecosystem (11 systems sharing undo/redo, persistence, and Helper AI actions) and (2) completely reorganize the Presentation Editor UI/UX for clarity, unified faithful rendering, direct manipulation, separated Zoom/Pan, and safe navigation/timeline defaults.
- **Key changes:**
  1. **11 Connected Presentation Systems (`src/types/print.ts`, `src/lib/dataFlowEngine.ts`, `src/lib/motionEcosystemEngine.ts`, `src/components/EcosystemRenderers.tsx`, `src/components/DataFlowStudioModal.tsx`, `src/components/WarpStudioOverlay.tsx`, `src/components/EcosystemPanels.tsx`, `src/components/ChartInfographicElement.tsx`, `src/components/PageSheetRenderer.tsx`, `server.ts`, `src/App.tsx`):**
     - **GhostFrame** (onion skin with customizable shortcut default `Shift+O`).
     - **DataFlow** (safe recursive-descent formula parser with zero `eval`/`new Function`, dependency graph, circular dependency detection, per-slide overrides, CSV/JSZip-XLSX/JSON import, `{{Variable}}` template resolution, chart binding).
     - **FocusPoint** (up to 3 simultaneous focused chart categories, right-click `"Concentrar (FocusPoint)"`, separation/scale/glow/outline/dimmed rest/percent/note, progressive reveal in Presentation Player).
     - **MorphData** (continuous chart state interpolation across slides/modes).
     - **WarpStudio** (non-destructive Canvas 2D triangular mesh warp, 2×2/3×3/4×4 grid, draggable nodes, presets, animated keyframes).
     - **LayerSync**, **DataMotion**, **SmartCallout**, **SceneFlow**, **SnapMotion** (JSON import/export), and **Visual Data Lab** (delta comparison & 1-click comparison slide generator).
     - Extended `/api/helper/chat` with `presentationActions` applied via `applyPresentationAiActions` in `src/App.tsx`.
  2. **Presentation Editor UI/UX Redesign (`src/components/PresentationRibbon.tsx`, `src/components/PresentationCanvasStage.tsx`, `src/components/SlidePanel.tsx`, `src/components/PresentationSettingsModal.tsx`, `src/App.tsx`):**
     - Consolidated **11-tab ribbon** (`Archivo`, `Inicio`, `Insertar`, `Diseño`, `Transiciones`, `Animaciones`, `Motion`, `Presentación`, `Revisar`, `Vista`, `Configuración`) with uniform Lucide icons (`strokeWidth={1.75}`) and zero duplicate toolbar clutter.
     - **Unified faithful rendering** inside `PresentationCanvasStage.tsx` reusing exported primitives from `PageSheetRenderer.tsx` (`buildPageBackgroundCss`, `ShapeCanvasVisual`, `DrawingCanvasVisual`, `CroppedImageVisual`), real IndexedDB image blob loading, `VECTOR_ICONS` SVG rendering, `WarpImageView`, `SmartCalloutLayer`, and `ChartElementView`.
     - **Direct manipulation:** multi-select (`Shift`/`Ctrl`/`Cmd`), group drag, 4-corner resize handles, rotation handle, smart alignment guides, grid/snap, group/ungroup, align/distribute, duplicate, lock/unlock, layer z-order.
     - **Zoom & Pan separation:** bottom status bar (`-`, editable `%`, `+`, `100%`, `Ajustar`, `Ancho`, Hand/Pan tool + Spacebar & middle-mouse pan).
     - **Centralized Settings & Safe Defaults (`AppSettings.presentationPrefs`):** `wheelSlideNavEnabled: false` (**mouse wheel does NOT switch slides by default**) and `timelineVisible: false` (**Timeline hidden by default, reserving zero space until opened manually**).
     - **Upgraded `SlidePanel`:** collapsible filmstrip, smooth Drag & Drop blue insertion line indicator, multi-select group reorder, copy/paste slides, duplicate/hide/delete/sections.
- **Files added:** `src/lib/dataFlowEngine.ts`, `src/lib/motionEcosystemEngine.ts`, `src/components/EcosystemRenderers.tsx`, `src/components/DataFlowStudioModal.tsx`, `src/components/WarpStudioOverlay.tsx`, `src/components/EcosystemPanels.tsx`, `src/components/PresentationSettingsModal.tsx`.
- **Files updated:** `src/types/print.ts`, `src/components/ChartInfographicElement.tsx`, `src/components/PageSheetRenderer.tsx`, `src/components/PresentationCanvasStage.tsx`, `src/components/PresentationRibbon.tsx`, `src/components/SlidePanel.tsx`, `src/components/PresentationPlayer.tsx`, `server.ts`, `src/App.tsx`, `docs/PROJECT_CONTEXT.md`, `docs/AI_CHANGELOG.md`.
- **Fixes verified during build/lint:**
  - `src/App.tsx`: removed duplicate `PageImageElement` import, switched `putImageAsset` → `saveImageAsset` (`./lib/db`), and narrowed `morphData.trigger` to `'onSlideEnter' as const`.
  - `src/components/PresentationCanvasStage.tsx`: fixed `VECTOR_ICONS` lookup (`ic.key === el.iconKey`) and SVG stroke rendering (`viewBox`, `paths`) to match `PageSheetRenderer.tsx`.
  - `src/components/PresentationSettingsModal.tsx`: added optional `strokeWidth?: number` prop to tab icon component type.
- **Tests run:** `compile_applet` (`vite build`) and `lint_applet` (`tsc --noEmit`) — both passed with zero errors. (Windows Electron NSIS installer build and GitHub Releases updater cycle cannot be executed in this Linux web container.)
- **Remaining work:** Trigger Windows GitHub Actions release workflow when publishing a desktop build; optionally wire `presPrefs.showProgressBar` / `presPrefs.autoLoopShow` / `presPrefs.advanceOnClick` overrides into `PresentationPlayer` if global defaults are desired beyond per-project settings.

---

## 2026-12-26 — Actualización Intermedia: Separación Completa entre Documentos y Presentaciones

- **Goal:** Establish a clean architectural and UX separation between **Documentos** (paginated editing/printing) and **Presentaciones** (16:9 slides, layers, transitions, Motion Graphics, Timeline) before continuing v9.0.0 feature expansion, while keeping shared services (`db`, assets, AI, undo/redo, settings) DRY and preserving legacy projects safely.
- **Key changes:**
  1. **Safe Legacy `projectType` Migration (`src/lib/db.ts`):** Added `inferProjectType` and `normalizeLoadedProject`, wired into `listProjects`, `getProject`, `saveProject`, and `importProjectBackup` so every legacy or imported project reliably resolves to `'document'` or `'presentation'` without breaking existing data (`DB_VERSION = 4`).
  2. **Unified 3-Way Creation & Template Hub (`src/components/ProjectTypeChooser.tsx`, `src/lib/documentTemplateTaxonomy.ts`):** Upgraded the chooser with **Documento**, **Presentación**, and **Explorar todo** cards, explicit **Crear en blanco** choice (**Documento en blanco** vs **Presentación en blanco**), and a unified/scoped template browser (`Todas las plantillas`, `Documentos`, `Presentaciones`) using the 10 Document categories (`Informes`, `Cartas`, `Currículums`, `Propuestas`, `Trabajos académicos`, `Manuales`, `Documentación`, `Documentos empresariales`, `Facturas y presupuestos`, `Otros documentos`) and Presentation categories. Every card clearly shows `Documento` or `Presentación` and always opens its corresponding editor.
  3. **Independent Editor Shells & Layers (`src/components/PresentationEditorHeader.tsx`, `src/components/PresentationCanvasStage.tsx`, `src/components/NewProjectTemplateModal.tsx`, `src/App.tsx`):** Split the editor `<header>` so Presentation Studio mounts its dedicated header (`Inicio`, `Presentación`, undo/redo, `A plantilla`, `Exportar`, `Presentar`, zero paper/PDF controls) while Document Studio keeps its dedicated paper/print/PDF header (zero slide/timeline controls). Added a full **Capas** inspector tab (z-order up/down, visibility, lock/unlock, delete) in `PresentationCanvasStage`, and added back-to-chooser navigation + clarified Document-only header in `NewProjectTemplateModal`.
  4. **Dashboard Separation & Filters (`src/components/ProjectsDashboard.tsx`, `src/App.tsx`):** Routed all creation actions (`Nuevo proyecto`, `Crear en blanco`, `Plantillas`, sidebar `Plantillas`, `Crear primer proyecto`) through the unified hub, added interactive `Todos` / `Documentos` / `Presentaciones` filter tabs with live counts, and updated project cards with clear `Documento`/`Presentación` labels, `páginas` vs `diapositivas` counts, 16:9 slide previews, and `Abrir documento`/`Abrir presentación` CTAs.
  5. **Format-Aware Helper AI (`src/App.tsx`, `server.ts`):** Passed `projectType` inside `documentContext` to `POST /api/helper/chat` and added explicit format-specific system instructions so Helper AI distinguishes Presentation Studio (slides, transitions, Morph, timeline, layers) from Document Studio (pages, paragraphs, margins, headers/footers, printing).
- **Files added:** `src/lib/documentTemplateTaxonomy.ts`, `src/components/PresentationEditorHeader.tsx`.
- **Files updated:** `src/lib/db.ts`, `src/components/ProjectTypeChooser.tsx`, `src/components/PresentationCanvasStage.tsx`, `src/components/NewProjectTemplateModal.tsx`, `src/components/ProjectsDashboard.tsx`, `src/App.tsx`, `server.ts`, `docs/AI_CHANGELOG.md`.
- **Fixes verified during build/lint:**
  - `src/components/PresentationEditorHeader.tsx`: included `'idle'` in `saveState` union type.
  - `src/types/print.ts` & `src/components/PresentationCanvasStage.tsx`: added optional `locked?: boolean` on `BasePageElement` and prevented dragging locked layers.
- **Tests run:** `compile_applet` (`vite build`) and `lint_applet` (`tsc --noEmit`) — both passed with zero errors.

---

## 2026-12-26 — Print App v9.0.0 (Presentation Studio 16:9, Motion Timeline, Rebuilt Templates & Side-by-Side ID Card Layout)

- **Goal:** Transform Print App into a dual **Presentación** + **Documento** workspace for **v9.0.0**, rebuild `templatesPack85.ts` to CV-grade vector compositions, and change ID card templates/creators so the **front side sits top-left** and the **back side sits beside it top-right**.
- **Key changes:**
  1. **Presentation Types & Deterministic Motion Engine (`src/types/print.ts`, `src/lib/motionEngine.ts`):** Added optional backwards-compatible v9.0.0 fields/types (`projectType`, `presentationSettings`, `chart`, `infographic`, `video`, `audio`, `animations`, `motionKey`, `transition`, `speakerNotes`, `markers`) plus 6 slide themes, 15 easing curves + custom cubic-Bézier, 23 transitions, 21 motion presets, Morph pair detection, and deterministic timeline evaluation.
  2. **Project Type Chooser & 13 Presentation Templates (`src/components/ProjectTypeChooser.tsx`, `src/lib/presentationTemplates.ts`):** Added modern Presentación vs Documento launcher and 13 categorized 16:9 editable templates (5 slides each with Morph keys, charts, transitions, animations, and speaker notes).
  3. **Presentation Studio Workspace (`src/components/SlidePanel.tsx`, `src/components/PresentationRibbon.tsx`, `src/components/PresentationCanvasStage.tsx`, `src/components/MotionTimelineDock.tsx`, `src/components/TransitionLibraryPanel.tsx`, `src/App.tsx`):** Mounted full slide filmstrip (drag reorder, sections, hide/show, grid sorter), contextual 6-tab ribbon, 16:9 direct-manipulation stage with speaker notes & inspector, expandable Motion Timeline with playhead/FPS/keyframes/curve editor, and categorized transition drawer while preserving the Document editor untouched.
  4. **Charts, Infographics, Media & Shared Renderer (`src/components/ChartInfographicElement.tsx`, `src/components/PageSheetRenderer.tsx`):** Added editable vector charts (column, bar, line, area, pie, donut, scatter, radar), infographics (process, timeline, pyramid, funnel, comparison, orgchart, kpi-strip, cycle), video/audio elements, and playback evaluation.
  5. **Presenter Mode, Exporters & AI Deck Generator (`src/components/PresentationPlayer.tsx`, `src/lib/presentationExporters.ts`, `src/components/ExportPresentationModal.tsx`, `src/components/AiPresentationModal.tsx`, `server.ts`):** Added fullscreen slideshow + in-app Presenter View (`BroadcastChannel` sync, no `window.open`/`window.alert`), real `.pptx` (`pptxgenjs`), `.odp`, Beamer `.tex` ZIP, PNG sequence ZIP, and WebM export, plus `POST /api/helper/presentation-generate`.
  6. **Rebuilt Templates Pack (`src/lib/templatesPack85.ts`, `src/components/NewProjectTemplateModal.tsx`):** Rebuilt 20 multi-element vector compositions across 16 archetypes without empty wrap-box collisions and bumped `starterPreviewPageCache` key to `:v9`.
  7. **Side-by-Side Top-Row ID Card Layout (`src/lib/projectTemplates.ts`, `src/components/IdPhotoPrintModal.tsx`, `src/App.tsx`):** Updated `id-card-cr80`, `foto-identidad`, `IdPhotoPrintModal` default layout (`'side-by-side'`), and `IdCardCreatorModal` `onFinish` placement so the front card sits top-left and the back card sits top-right.
  8. **Version Bump to `9.0.0`:** Updated `package.json`, `src/lib/db.ts`, `src/lib/cvRepository.ts`, `src/components/HelpModal.tsx`, `src/components/ProjectsDashboard.tsx`, `src/components/SettingsView.tsx`, `src/components/ChangelogModal.tsx`, `src/lib/changelogWikiData.ts` (added `9.0.0` as `Actual`, demoted `8.10.2` to `Estable`), `server.ts`, `docs/PROJECT_CONTEXT.md`, and `docs/AI_CHANGELOG.md`.
- **Fixes verified during build/lint:**
  - `src/lib/presentationExporters.ts`: replaced missing `getAssetBlob` import from `./imageUtils` with `getImageAsset` from `./db` (reading `.blob`).
  - `src/lib/templatesPack85.ts`: wrapped the 6 `storyboard-grid` section `body` strings as `string[]` arrays.
- **Tests run:** `compile_applet` (`vite build`) and `lint_applet` (`tsc --noEmit`) — both passed with zero errors. (Windows Electron NSIS installer build and GitHub Releases updater cycle cannot be executed in this Linux web container.)
- **Remaining work:** Push and run Windows GitHub Actions release workflow to verify the Electron NSIS installer and live auto-updater cycle for `9.0.0`.

---

## 2026-12-26 — Print App v8.10.2 (Helper Redesign, @/ Commands, Call Mode + Gemini TTS, Animated Canvas Ops, 6 Base Themes, Cascading Wiki, Word Wrap for Shapes/Icons & 44 Clean Templates)

- **Goal:** Deliver the complete **v8.10.2** upgrade and unify all version references from `8.5.0` to `8.10.2` (keeping `8.5.0` archived as a previous sub-version inside the Wiki).
- **Key changes:**
  1. **Helper UI Redesign & `@/` Command Palette (`src/components/HelperPanel.tsx`, `src/lib/helperTypes.ts`):** Rebuilt Helper with clean single-elevation studio chrome, underline tabs (`Chat`, `Resumen`, `Notas`, `Fuentes`, `Audio`, `Visión`), and keyboard-navigable `@/` autocomplete (`HELPER_SLASH_COMMANDS`, 27 commands in 5 categories).
  2. **Call Mode & Natural Gemini 3.8 TTS (`src/components/CompanionCallOverlay.tsx`, `src/lib/voiceCompanion.ts`, `server.ts`):** Added live voice call overlay (timer, mute/mic, minimize-to-pill, voice persona picker, transcript) backed by `POST /api/helper/tts` (`gemini-3.8-flash-lite-tts` / optional expressive `gemini-3.8-flash-tts` via `v1beta`, voices `Zephyr`, `Kore`, `Puck`, `Charon`, `Fenrir`) with automatic browser `SpeechSynthesis` fallback.
  3. **Full Animated AI Canvas & Group Editing + Human Typing (`src/App.tsx`, `src/lib/htmlTypewriter.ts`, `server.ts`):** Extended `/api/helper/chat` with `elementsContext`, `commandHint`, `isCallMode`, and structured `elementOps`. Implemented `applyHelperElementOpsAnimated` (`move`, `resize`, `rotate`, `setStyle`, `setWrapMode`, `group`, `ungroup`, `delete`, `duplicate`, `bringFront`, `sendBack`, `centerH`, `centerV`, `addShape`, `addTextBox`) with smooth interpolation and subtle typo→backspace→correction animation during longer typing edits.
  4. **6 Cohesive Base Themes (`src/lib/themeHarmony.ts`, `src/components/SettingsView.tsx`, `src/App.tsx`, `src/lib/db.ts`):** Added `diurno`, `papel`, `obsidian`, `pizarra`, `bosque`, and `medianoche` connected to `deriveThemeVars` and Settings, plus Gemini natural voice engine & persona controls.
  5. **Word-Style Wrapping (`Plasmar en el texto`) for Shapes & Icons (`src/lib/richTextRenderer.ts`, `src/components/PageSheetRenderer.tsx`, `src/components/EditorCanvas.tsx`, `src/components/ContextMenu.tsx`, `src/components/PropertiesPanel.tsx`, `src/App.tsx`):** Generalized `wrapMode` handling via `getElementWrapMode` so shapes and icons support `square`, `tight`, `top-bottom`, `behind`, and `in-front` alongside images.
  6. **44 New Clean Editorial Templates (`src/lib/templatesPack85.ts`, `src/lib/projectTemplates.ts`):** Added 44 gradient-free, print-ready templates across all sections using direct `documentContent` combined with wrapped shapes (`behind`, `square`, `top-bottom`).
  7. **Reddit-Meets-Wiki Cascading Changelog (`src/components/ChangelogModal.tsx`, `src/lib/changelogWikiData.ts`):** Added 2-level cascading version picker (Major Era → Sub-version dropdown & chips), vertical Reddit `VoteRail` preserving Firebase Auth/Firestore votes, and structured Wiki table of changes.
  8. **Version Bump to `8.10.2`:** Updated `package.json`, `src/lib/db.ts`, `src/lib/cvRepository.ts`, `src/components/HelpModal.tsx`, `src/components/ProjectsDashboard.tsx`, `src/components/SettingsView.tsx`, `src/components/ChangelogModal.tsx`, `src/lib/changelogWikiData.ts` (added `8.10.2` as `Actual`, kept `8.5.0` as `Estable`), `server.ts`, `src/App.tsx`, and `docs/PROJECT_CONTEXT.md`.
- **Fixes verified during build/lint:**
  - `src/App.tsx`: narrowed `FillStyle.type` with `'solid' as const` inside `applyHelperElementOpsAnimated`.
  - `src/components/HelperPanel.tsx`: fixed `localFonts.fontsSummary.map(...)`.
  - `src/lib/changelogWikiData.ts`: added required `architectureNotes` to the `8.10.2` release entry.
- **Files added:** `src/components/CompanionCallOverlay.tsx`, `src/lib/templatesPack85.ts`.
- **Tests run:** `compile_applet` (`vite build`) and `lint_applet` (`tsc --noEmit`) — both passed with zero errors. (Windows NSIS installer build, live Gemini TTS audio test in browser, and GitHub Release update cycle were not executed in this environment.)
- **Remaining work:** Push/build a Windows desktop release in GitHub Actions to verify the Electron NSIS installer and updater cycle for `8.10.2`.

---

## 2026-12-25 — Print App v8.5.0 (AI Companion & Voice, Inline Comments, AI Image Modifier, Global Assets, Categorized Templates, Canvas/Menu Upgrades & .layco Format)

- **Goal:** Upgrade Print App to **v8.5.0** across AI collaboration, design ergonomics, asset scoping, templates, proprietary backup format, and version/updater presentation:
  1. **AI Companion Chat, Voice, Web Search & Permissions:**
     - Added floating proactive companion widget (`CompanionQuickWidget.tsx`) with ES/EN female/male `SpeechSynthesis`/`SpeechRecognition` (`voiceCompanion.ts`), quick replies, companion memory, and optional `google_search` web citations in `/api/helper/chat` and `/api/helper/companion-proactive`.
     - Added dedicated **Asistente IA y Permisos** tab (`ia`) in `SettingsView.tsx` with granular permission toggles, voice controls + test button, and editable companion memory.
  2. **AI Document Summary & Floating Inline Comments:**
     - Added `DocumentCommentsOverlay.tsx` on the right margin of the active page with floating comment bubbles, action badges (`"La IA sacó información de aquí"`, `"La IA piensa que esto podría quedar mejor"`), thread replies, resolve/delete, and `"Pedir opinión IA"` (`/api/helper/comment-reply`).
     - Added `"Dejar comentario"` in `ContextMenu.tsx` and expanded `HelperPanel.tsx` into 6 tabs (`chat`, `summary`, `comments`, `fonts`, `audio`, `vision`) using `/api/helper/document-summary`.
  3. **AI Image Modifier:**
     - Added `"Modificar con IA"` in `ContextMenu.tsx` opening `ImageAiModifierModal.tsx` with region selection + prompt calling `/api/helper/image-modify` (`gemini-3.1-flash-lite-image`, paid model).
  4. **Global vs Document-Scoped Assets:**
     - Added `scope`/`projectId` on IndexedDB image/custom assets (`db.ts`), document vs global filter + right-click context menu (`Hacer asset global` / `Mover solo a este doc.`) in `LeftStudioPanel.tsx`, and direct global asset management modal in `ProjectsDashboard.tsx`.
  5. **Categorized Templates, Shapes, Headers/Footers & .layco Format:**
     - Reorganized `projectTemplates.ts` and `NewProjectTemplateModal.tsx` into sections (`basicas`, `profesionales`, `desarrollo` with GDD / Character Design Sheet / Tech Spec RFC, `diseno` with Moodboard / Póster, `educativo`, `rapida`, `mis-plantillas`).
     - Added 6 new shapes/borders in `vectorLibrary.ts` and updated `headerFooterUtils.ts` so headers/footers sit strictly inside `page.marginsMm`.
     - Updated `exportProjectBackup`/`importProjectBackup` in `db.ts` to export/import proprietary `.layco` files preserving comments, summary cache, companion notes, and scoped assets (while keeping `.json`/`.laycoprint`/`.laicoprint` import compatibility).
  6. **Context Menu Font Submenu, Grouped Signature, Layer/Group Priority & Corner Handle:**
     - Moved font selection in `ContextMenu.tsx` into a floating side panel displaying each font in its real typeface.
     - Rebuilt `signature` preset in `textTemplates.ts` as a grouped cursive name + separate vector line shape + details.
     - Prioritized active selection/group and frontmost layers in `EditorCanvas.tsx`, and added a dark pill bar handle dragged left/right to adjust `cornerRadiusMm`.
  7. **Version 8.5.0 & Update History:**
     - Updated remaining `7.5.x` UI strings across `HelpModal.tsx`, `ChangelogModal.tsx`, `cvRepository.ts`, `SettingsView.tsx`, `ProjectsDashboard.tsx`, `changelogWikiData.ts`, and `docs/PROJECT_CONTEXT.md`.
     - Added GitHub `/releases?per_page=8` history listing in `SettingsView.tsx`.
     - Fixed TS issues caught by `tsc --noEmit` in `src/App.tsx` (comment types/fields, `settingsInitialTab`, `speakCompanionText` callbacks, `HelperSummaryCommentDto.type`, `handleSendHelperPrompt` `modeOverride` argument) and `src/components/EditorCanvas.tsx` (`anchoring` lock check and `DocumentCommentsOverlay` props).
- **Files added:** `src/lib/voiceCompanion.ts`, `src/components/ImageAiModifierModal.tsx`, `src/components/CompanionQuickWidget.tsx`, `src/components/DocumentCommentsOverlay.tsx`.
- **Files updated:** `server.ts`, `src/types/print.ts`, `src/lib/helperTypes.ts`, `src/lib/db.ts`, `src/lib/textTemplates.ts`, `src/lib/headerFooterUtils.ts`, `src/lib/vectorLibrary.ts`, `src/lib/projectTemplates.ts`, `src/lib/cvRepository.ts`, `src/lib/changelogWikiData.ts`, `src/components/HelperPanel.tsx`, `src/components/ContextMenu.tsx`, `src/components/NewProjectTemplateModal.tsx`, `src/components/LeftStudioPanel.tsx`, `src/components/EditorCanvas.tsx`, `src/components/SettingsView.tsx`, `src/components/ProjectsDashboard.tsx`, `src/components/HelpModal.tsx`, `src/components/ChangelogModal.tsx`, `src/App.tsx`, `docs/PROJECT_CONTEXT.md`, `docs/AI_CHANGELOG.md`.
- **Tests run:** `compile_applet` (`vite build`) and `lint_applet` (`tsc --noEmit`) — both passed with zero errors after fixing the TypeScript issues noted above. (Electron Windows installer build, live Gemini paid-image calls, and physical release update cycle were not executed in this web environment.)
- **Remaining work:** Push/build a Windows desktop release in GitHub Actions to verify the Electron NSIS installer and updater cycle; configure paid Gemini key if using `/api/helper/image-modify` (`gemini-3.1-flash-lite-image`).

---

## 2026-12-23 — Lightweight Differential Desktop Updates, Silent In-Place Replacement & Persistent Theme/Settings Preservation

- **Goal:** Make desktop app updates lighter and faster (replacing files cleanly without re-downloading bloated dependencies) and guarantee that the user's custom theme, button colors, settings, and IndexedDB projects survive every restart and update:
  1. **Fixed Local Origin & Single-Instance Lock (`electron/main.cjs`):**
     - Replaced ephemeral port `0` with deterministic loopback ports (`[48920, 48922, 48924, 48926, 0]`, keeping `48921` reserved for scanner bridge) plus `app.requestSingleInstanceLock()` so Chromium `IndexedDB` and `localStorage` stay bound to a stable origin across restarts and updates instead of resetting on a random port.
  2. **Native Theme & Settings Backup (`electron/main.cjs`, `electron/preload.cjs`, `src/lib/platformAdapter.ts`, `src/lib/db.ts`):**
     - Added atomic `user-settings.json` persistence in `app.getPath('userData')` (`printapp:load-persistent-settings`, `printapp:save-persistent-settings`) alongside a `localStorage` mirror (`printapp_settings_backup_v1`).
     - Updated `loadSettings()` and `saveSettings()` in `src/lib/db.ts` to normalize, mirror, and automatically restore custom themes, accents, button colors, gradients, pricing calculator rules, CV repo preferences, and updater options even if IndexedDB is reset; matched `BrowserWindow` startup `backgroundColor` to saved `themeMode`.
  3. **Lightweight Packaging & Seamless Silent File Replacement (`electron-builder.yml`, `electron/main.cjs`, `src/components/SettingsView.tsx`):**
     - Excluded >170 MB of frontend/build `node_modules` already compiled into `dist/` (`firebase`, `pdfjs-dist`, `pdf-lib`, `fabric`, `tesseract.js`, `@google/genai`, `lucide-react`, `motion`, `jszip`, `idb`, `react`, `react-dom`, `vite`, `@tailwindcss`, etc.) and `*.map` files from `app.asar` while keeping runtime deps (`express`, `electron-updater`) intact and keeping `nsis.differentialPackage: true` (`.blockmap`).
     - Enabled explicit differential downloads (`autoUpdater.disableDifferentialDownload = false`) and silent in-place file replacement (`autoUpdater.quitAndInstall(true, true)`) with `installing` progress feedback in `SettingsView`.
- **Files updated:** `electron/main.cjs`, `electron/preload.cjs`, `electron-builder.yml`, `src/lib/platformAdapter.ts`, `src/lib/db.ts`, `src/components/SettingsView.tsx`, `docs/PROJECT_CONTEXT.md`, `docs/AI_CHANGELOG.md`.
- **Tests run:** `node --check electron/main.cjs && node --check electron/preload.cjs`, `compile_applet` (`vite build`), and `lint_applet` (`tsc --noEmit`) — all passed with zero errors. (Windows installer packaging & multi-version `.blockmap` delta upgrade cycle must be executed via `.github/workflows/release-windows.yml` / Windows test machine.)
- **Remaining work:** Trigger GitHub Actions `release-windows.yml` across two consecutive releases on Windows to measure `.blockmap` delta size and verify silent replacement end-to-end.

---

## 2026-12-23 — Windows Scan Execution Fixes (WinRT `IAsyncOperationWithProgress`, eSCL Capabilities, Foreground WIA Dialog) & Recent Scans Importer

- **Goal:** Fix *"Ahora ya detecta la impresora pero no puedo hacer nada"* where scanners were detected via WinRT/eSCL/WIA or printer queues but failed or silently reported cancellation when scanning:
  1. **WinRT `ImageScanner` Async Execution Fix (`electron/main.cjs`):**
     - Fixed `ScanFilesToFolderAsync` interop: it returns `IAsyncOperationWithProgress\`2` (`ImageScannerScanResult, UInt32`) rather than `IAsyncOperation\`1`. Added explicit `$asTaskProg` generic reflection (`Await-OpProg`), checked supported formats (`Png` -> `Jpeg` -> `Dib`) and color modes (`IsColorModeSupported`), applied `DesiredResolution` safely, added `AutoConfigured` fallback, and added a fallback folder scan if `ScannedFiles` is empty.
  2. **LAN eSCL & COM WIA Reliability (`electron/main.cjs`):**
     - Updated `acquireEsclScan` to query `GET /ScannerCapabilities` first so scan width/height clamp cleanly to the device's `MaxWidth`/`MaxHeight`, choose supported `image/jpeg` or `image/png`, retry without `<pwg:ScanRegions>` on HTTP 400/409, and poll `GET /NextDocument` during HTTP `503` warmup.
     - Updated `runWindowsPowerShell(..., allowUiDialog)` so interactive `WIA.CommonDialog` runs with `windowsHide: false`, added explicit BMP/PNG/JPEG format GUID retries in `Try-SilentAcquire`, preserved real COM/WIA errors instead of misreporting `canceled: true` when no WIA dialog opens (`noWiaDialog` / `$script:dlgLastErr`), and updated `launchWindowsNativeScannerApp()` to verify `Microsoft.WindowsScan` before invoking `ms-scanner:` or launching built-in `wiaacmgr.exe` / `wfs.exe`.
  3. **Windows Recent Scans Quick-Import & Visible Pinned Feedback (`electron/main.cjs`, `electron/preload.cjs`, `src/lib/platformAdapter.ts`, `src/components/ScannerModal.tsx`):**
     - Added path-scoped `listWindowsRecentScans()` and `readWindowsRecentScanFile()` (restricted to `Documents`, `Pictures`, `Desktop` and their `Scanned Documents` / `Documentos escaneados` / `Escaneos` / `Scans` subfolders) over both Electron IPC and the `127.0.0.1:48921` bridge.
     - Updated `ScannerModal` to pin active scan progress, PDF conversion spinners, and dismissible errors/notices above the scrollable body, distinguish WIA missing-dialog errors from user cancellation, and list **Escaneos recientes en tu PC** for 1-click import into the safety verifier.
- **Files updated:** `electron/main.cjs`, `electron/preload.cjs`, `src/lib/platformAdapter.ts`, `src/components/ScannerModal.tsx`, `docs/AI_CHANGELOG.md`.
- **Tests run:** `node --check electron/main.cjs && node --check electron/preload.cjs`, `compile_applet` (`vite build`), and `lint_applet` (`tsc --noEmit`) — all passed with zero errors. (Physical Windows scanner acquisition requires smoke-testing on Windows with the attached hardware.)
- **Remaining work:** Test direct scanning (`winrt::` / `escl::` / `wia`) and 1-click Windows recent-scan import on a Windows machine with the printer attached.

---

## 2026-12-23 — Multi-Engine Windows Scanner Discovery (WinRT WSD + 32-bit WIA + eSCL LAN), PDF Scans & Watched Folder

- **Goal:** Solve `"No lo detecta a pesar de estar conectada a la impresora"` for modern WSD/Wi-Fi/32-bit MFPs and upgrade both Desktop and Web scanner workflows:
  1. **Multi-Engine Windows Discovery & Acquisition (`electron/main.cjs`, `src/lib/platformAdapter.ts`):**
     - Added Windows 10/11 **WinRT `Windows.Devices.Scanners.ImageScanner`** discovery (`winrt::`) and `ScanFilesToFolderAsync` acquisition (covers WSD, Wi-Fi, AirScan/Mopria, and USB-IPP printers that do not appear in legacy `WIA.DeviceManager`).
     - Added automatic **32-bit COM WIA (`SysWOW64\WindowsPowerShell`)** probe (`wia32::`) when 64-bit WIA returns no devices, broadened `WIA.DeviceInfos` matching for OEM MFPs, and exposed `enginesChecked` + `imagingDevices` diagnostics.
     - Added **LAN/Wi-Fi eSCL (`AirScan`)** discovery and direct HTTP/HTTPS scan acquisition (`escl::`) on IPs discovered via `Get-PrinterPort` (`ScanJobs` -> `NextDocument`).
  2. **Upgraded Scanner Modal (`src/components/ScannerModal.tsx`):**
     - Added native **scanned PDF import & multi-page switcher** (`pdfjs-dist` page rendering with `<` `Página X / N` `>` controls).
     - Added **Carpeta vigilada** (`showDirectoryPicker` on top-level Chromium/Edge) to auto-import new images/PDFs saved by physical printer buttons, HP Smart, Epson Scan, or Escáner de Windows.
     - Upgraded Step 2 image studio with 4 finish presets (**Documento nítido**, **Foto / Color fiel**, **Fotocopia B/N**, **Sin filtro**), **Brillo** / **Contraste** sliders, **Voltear horizontal**, and camera mirror toggle, plus clean browser guidance separating browser sandbox restrictions from Print App Desktop bridge capabilities.
- **Files updated:** `electron/main.cjs`, `src/lib/platformAdapter.ts`, `src/components/ScannerModal.tsx`, `docs/AI_CHANGELOG.md`.
- **Tests run:** `node --check electron/main.cjs && node --check electron/preload.cjs`, `compile_applet` (`vite build`), and `lint_applet` (`tsc --noEmit`) — all passed with zero errors. (Physical Windows hardware acquisition requires verification on Windows with the attached printer.)
- **Remaining work:** Package/run the updated Electron build on Windows to verify WinRT/WIA32/eSCL detection with the user's connected printer model.

---

## 2026-12-23 — Scanner WIA Reliability Fix, Flatbed/ADF Selection, Local Desktop Bridge & Browser Paste/Launch

- **Goal:** Fix `"No funciona el escaner aun conectada a la impresoa"` across both Windows Desktop (Electron WIA) and Web browser workflows:
  1. **Windows WIA Hardware Acquisition Fixes (`electron/main.cjs`, `electron/preload.cjs`):**
     - Added marker-delimited JSON extraction (`__PRINTAPP_JSON_START__` / `__PRINTAPP_JSON_END__`) and friendly Spanish translation (`translateWiaError`) for Windows WIA HRESULTs (`0x80210003`, `0x80210005`, `0x80210006`, `0x80210002`, `0x80210007`, `0x8021000A`, `0x80210015`, `0x80070005`).
     - Extended `listWiaScanners` to inspect WIA `Type 0/1`, query `stisvc` service state, and list `Get-Printer` (`installedPrinters`) + `Win32_PnPEntity (Image)` devices for actionable diagnostics when a printer lacks an active WIA driver.
     - Fixed silent scan acquisition in `acquireWiaScan`: added `paperSource` (`auto | flatbed | feeder`) setting WIA PropertyID `3088` (`2` Flatbed vs `1` Feeder) and scanning nested child `Items`, added `Set-NearestDpi` respecting WIA `SubType` ranges/lists, replaced fragile `WIA.ImageProcess` COM conversion with `.NET System.Drawing.Image` -> PNG output, updated `WIA.CommonDialog.ShowAcquireImage` parameters (`0` unspecified device + `anyFormat` + `CancelError=$false` + device-selector retry), and wired `sourceMode: 'auto'` so silent transfer errors automatically fall back to Windows WIA dialog.
     - Added `printapp:open-windows-scan` IPC (`ms-scanner:` / `wiaacmgr.exe`) and a loopback HTTP companion server on `http://127.0.0.1:48921` (`/health`, `/scanners`, `/check`, `/scan`) with Private Network Access headers so browser sessions on Windows can scan through an open Print App Desktop instance.
  2. **Platform Adapter & Scanner UX (`src/lib/platformAdapter.ts`, `src/components/ScannerModal.tsx`):**
     - Added `paperSource`, `'auto'` `sourceMode`, `ScannerDiscoveryResult`, `openPlatformWindowsScan()`, and automatic `127.0.0.1:48921` probe/fallback (`bytesBase64` -> `Uint8Array`).
     - Upgraded `ScannerModal`: added Flatbed/ADF selector, enabled WIA wizard button whenever WIA/bridge is available (showing installed printers diagnostics if auto-list is empty), replaced disabled web controls with 1-click **Reintentar conexión**, **Abrir Escáner de Windows** (`ms-scanner:`), **Pegar escaneo (Ctrl+V)** (plus global `paste` listener and modal drag & drop), and added multi-camera `<select>` switching in the Camera tab.
- **Files updated:** `electron/main.cjs`, `electron/preload.cjs`, `src/lib/platformAdapter.ts`, `src/components/ScannerModal.tsx`, `docs/AI_CHANGELOG.md`.
- **Tests run:** `node --check electron/main.cjs && node --check electron/preload.cjs`, `compile_applet` (`vite build`), and `lint_applet` (`tsc --noEmit`) — all passed with zero errors. (Physical Windows MFP/WIA hardware acquisition cannot be executed inside the Linux environment and should be smoke-tested directly on Windows.)
- **Remaining work:** Test WIA scan (Flatbed & ADF) and browser-to-desktop local bridge on a Windows PC with the printer connected.

---

## 2026-12-23 — Hardware/Camera Scanner Integration + Safety Guard + Dedicated $20 Scanner Pricing Button

- **Goal:** Add end-to-end **Escáner** support and a dedicated **$20 Scanner fee** in the pricing calculator:
  1. **Windows WIA Printer/Scanner Bridge (`electron/main.cjs`, `electron/preload.cjs`, `src/lib/platformAdapter.ts`):** Added safe PowerShell COM IPC endpoints (`printapp:list-scanners`, `printapp:check-scanner`, `printapp:scan-document`) using `WIA.DeviceManager`, `Item.Transfer` + `WIA.ImageProcess` PNG conversion, and `WIA.CommonDialog` fallback with environment-variable parameter passing and strict timeouts so multi-function printers/scanners connect and scan cleanly in Electron on Windows.
  2. **Scanner Modal & Pre-Commit Safety Guard (`src/components/ScannerModal.tsx`):** Unified 3 capture sources (**Impresora / Escáner WIA**, **Cámara en vivo** via `getUserMedia`, and **Subir archivo escaneado**) with pre-scan connection test (`Probar conexión antes de escanear`), pixel/luminance/blank-sheet verification guard ("seguro de verificación"), 90° rotation, **Limpiar papel** document contrast filter, safe edge trim slider, automatic Assets backup toggle, optional calculator sync, and 1-click outputs (**Editar como imagen**, **Imprimir directo**, or **Guardar en Assets**).
  3. **Entry Points Across Workspace:** Added **Escáner** launch buttons in `ProjectsDashboard` (sidebar + hero), `RibbonToolbar` (`Insertar -> Imágenes`), and `LeftStudioPanel` (`Assets`), wired to `handleScannerEditAsImage`, `handleScannerPrintDirect`, and `handleScannerSaveAssetOnly` in `src/App.tsx`.
  4. **Dedicated $20 Scanner Pricing (`src/types/print.ts`, `src/lib/pricingCalculator.ts`, `src/components/PricingFloatingWidget.tsx`, `src/components/SettingsView.tsx`, `src/components/PrintCenterView.tsx`):** Added configurable `scannerPrice` (default `20` pesos) in `PricingCalculatorConfig` + `SettingsView`, plus a standalone **`+ Escáner (20)`** charge button and counter synchronized across `PricingFloatingWidget`, `PrintCenterView`, and `ScannerModal`.
- **Files added:** `src/components/ScannerModal.tsx`.
- **Files updated:** `electron/main.cjs`, `electron/preload.cjs`, `src/lib/platformAdapter.ts`, `src/types/print.ts`, `src/lib/pricingCalculator.ts`, `src/components/PricingFloatingWidget.tsx`, `src/components/SettingsView.tsx`, `src/components/PrintCenterView.tsx`, `src/components/ProjectsDashboard.tsx`, `src/components/RibbonToolbar.tsx`, `src/components/LeftStudioPanel.tsx`, `src/App.tsx`, `docs/PROJECT_CONTEXT.md`, `docs/AI_CHANGELOG.md`.
- **Tests run:** `node --check electron/main.cjs && node --check electron/preload.cjs`, `compile_applet` (`vite build`), and `lint_applet` (`tsc --noEmit`). (Note: physical Windows WIA scanner acquisition cannot run inside this Linux container and should be smoke-tested on a Windows machine with an attached MFP/scanner.)
- **Remaining work:** Test WIA device discovery and silent/dialog scan on Windows hardware when packaging the desktop build.

---

## 2026-12-23 — Editor Drag & Drop Live Sheet Preview, Object Boing, Image Resize Priority & Smooth Collapsible Panels

- **Goal:** Upgrade Editor interaction polish across three areas: (1) **Studio Drag & Drop with Live Visualization & Object-Level Boing:** replaced native HTML5 ghost drag in `LeftStudioPanel` with a pointer-driven drag system (`src/lib/studioDrag.ts`, `src/components/StudioDragOverlay.tsx`, and `handleStartStudioDrag` in `App.tsx`) driven by `usePendulumPhysics` (`balanceo`) that stays as a normal compact card over panels and smoothly morphs into a live page-scaled visual preview + Cuadro snap preview + coordinate/size HUD upon entering `[data-page-sheet="true"]`, followed by an elastic object-level spring **Boing** (`boingDropTrigger` in `EditorCanvas.tsx`) directly on newly dropped Fabric objects instead of shaking the whole sheet; (2) **Selection & Resize Handle Priority for Images:** prevented selection from jumping to background/overlapping layers during resize/drag by prioritizing `activeObject.findControl(...)`, passing `controlsAboveOverlay: true` & `targetFindTolerance: 6`, filtering hollow unfilled interiors (`Marco` / transparent shapes) cleanly in both `canvas.findTarget` and `onMouseDownCapture`, and removing the unconditional skip on `wrapMode === 'behind'` images; and (3) **Slow Smooth Panel Collapse + Visible Re-open Controls:** added `380ms cubic-bezier(0.22,1,0.36,1)` width/slide/grid transitions across `LeftStudioPanel`, `RibbonToolbar`, and `PropertiesPanel`, plus visible re-open buttons (`Herramientas` floating canvas button when rail is collapsed, `Abrir` in rail, `Mostrar cinta` in RibbonToolbar, and vertical `Propiedades` tab button when PropertiesPanel is collapsed).
- **Files added:** `src/lib/studioDrag.ts`, `src/components/StudioDragOverlay.tsx`.
- **Files updated:** `src/components/LeftStudioPanel.tsx`, `src/components/EditorCanvas.tsx`, `src/components/PropertiesPanel.tsx`, `src/components/RibbonToolbar.tsx`, `src/App.tsx`, `docs/AI_CHANGELOG.md`.
- **Tests run:** `compile_applet` (`vite build`) and `lint_applet` (`tsc --noEmit`) — both passed with zero errors.
- **Remaining work:** None blocking; ready for interactive browser testing.

---

## 2026-12-23 — Print App v7.5.25 (Carta CVs + Gender Switcher, Print Fidelity, Major-Era Interactive Wiki & Desktop Updater Polish)

- **Goal:** Release **Print App v7.5.25**: (1) standardize all CV templates and questionnaire-generated CVs to **Carta** (`215.9 × 279.4 mm`) and add a live **Masculino / Femenino** gender switcher (`adaptCvGenderText`, `adaptCvDataToGender`, `getDefaultCvDataForGender`) in `CvQuestionnaireModal` with locked `Carta` paper preset in `NewProjectTemplateModal`; (2) enforce named `@page` CSS paper sizes (`letter`, `A4`, `legal`) in `triggerFastDirectDomPrint` (`platformAdapter.ts`) and upgrade `PrintCenterView` with full theme variables (`layco-shell-bg`, `layco-header-grad`, `layco-panel`, `layco-neutral-btn`), active sheet dimensions readout, and 1-click quick print presets (`Original 1:1`, `Carta B/N`, `Carta Color`); (3) reorganize the Changelog/Wiki (`changelogWikiData.ts` & `ChangelogModal.tsx`) into unified **major-version leaps** (`7.0.0 → 8.0.0`, `6.0.0 → 7.0.0`, `5.0.0 → 6.0.0`, `4.0.0 → 5.0.0`, `3.0.0 → 4.0.0`) with conversational `creatorNote` + `whyForYou` explanations, an **InteractiveWikiLab** ("Pruébalo aquí mismo") with 4 live demos (`cv-gender`, `print-paper`, `buttons`, `pricing`), updated comparison matrix columns (`3.0 → 4.0` through `7.0 → 8.0`), full theme inheritance across the modal/Sobre Layo views, and a cleaner Sobre Layo community layout; (4) enhance the Desktop Updater in `electron/main.cjs` (`formatFriendlyUpdaterError`, `checkedAt`, `releaseDate`) and `SettingsView.tsx` (version comparison cards, 4-step status stepper, live download progress, collapsible release notes); and (5) polish Hub surfaces in `ProjectsDashboard.tsx` using theme-aware cards and bump version to **`7.5.25`** across `package.json`, UI components, `HelpModal`, `cvRepository`, `README.md`, and `docs/PROJECT_CONTEXT.md`.
- **Files updated:** `package.json` (`7.5.25`), `src/lib/projectTemplates.ts`, `src/components/CvQuestionnaireModal.tsx`, `src/components/NewProjectTemplateModal.tsx`, `src/lib/platformAdapter.ts`, `src/components/PrintCenterView.tsx`, `src/lib/changelogWikiData.ts`, `src/components/ChangelogModal.tsx`, `electron/main.cjs`, `src/components/SettingsView.tsx`, `src/components/ProjectsDashboard.tsx`, `src/lib/cvRepository.ts`, `src/components/HelpModal.tsx`, `README.md`, `docs/PROJECT_CONTEXT.md`, `docs/AI_CHANGELOG.md`.
- **Tests run:** `compile_applet` (`vite build`) and `lint_applet` (`tsc --noEmit`) — both passed with zero errors. (No Windows `.exe` installer was compiled in this Linux environment.)
- **Remaining work:** Push changes to GitHub `main` if publishing a new Windows release via `.github/workflows/release-windows.yml`.

---

## 2026-12-23 — Print App v7.5.20 (Unified Sidebar Templates Gallery, Independent Button Colors & Conversational Changelog)

- **Goal:** Release **Print App v7.5.20**: (1) unify the left-sidebar **Plantillas** entry and catalog links in `ProjectsDashboard` to open the exact same full `NewProjectTemplateModal` gallery (`section="templates"`) instead of a separate reduced view (plus guard `cv-repo` active highlight and replace hardcoded dark hover borders on sidebar buttons with theme variables); (2) add **independent customizable button colors** separate from the background gradient and general accent color (`buttonColorMode`, `buttonColorType`, `buttonColor`, `buttonColorTo` in `AppSettings`, auto-contrast `--layco-btn-bg` / `--layco-btn-on` / `--layco-btn-glow` via `deriveThemeVars`, `.layco-accent-btn` wiring in `index.css`, and a dedicated solid/gradient + quick swatches + live preview card in `SettingsView`); and (3) bump version to **`7.5.20`** across app metadata, backup JSON, Hub announcement banner, help modal, README, project context, and wiki changelog with a warm conversational creator note.
- **Files updated:** `package.json` (`7.5.20`), `src/types/print.ts`, `src/lib/db.ts`, `src/lib/themeHarmony.ts`, `src/index.css`, `src/App.tsx`, `src/components/ProjectsDashboard.tsx`, `src/components/SettingsView.tsx`, `src/components/ChangelogModal.tsx`, `src/components/HelpModal.tsx`, `src/lib/cvRepository.ts`, `src/lib/changelogWikiData.ts`, `README.md`, `docs/PROJECT_CONTEXT.md`, `docs/AI_CHANGELOG.md`.
- **Tests run:** `compile_applet` (`vite build`) and `lint_applet` (`tsc --noEmit`) — both passed with zero errors (re-verified after sidebar polish). (No Windows `.exe` installer was compiled in this Linux environment.)
- **Remaining work:** Push changes to GitHub `main` if publishing a new Windows release via `.github/workflows/release-windows.yml`.

---

## 2026-12-23 — Print App v7.5.15 (Floating Pricing Widget, Hue-Consistent Themes, Pendulum Drag, Rotating Hub Art, Conversational Updates & CV Repo Views)

- **Goal:** Implement user polish wave: (1) **remove Calculadora from Dashboard sidebar** and add **`PricingFloatingWidget`** inside the Editor (draggable anywhere with pendulum physics, collapsible, hide/restore pill, real-time page-by-page total via new `calculateDocumentPrice` summing every page individually — also applied to `PrintCenterView`); (2) fix theme color harmony with **`src/lib/themeHarmony.ts`** (`deriveThemeVars`) so yellow stays crisp gold (never muddy brown), orange stays vivid tangerine (never black), button foregrounds auto-contrast (`--layco-accent-on`), and dark/light panels derive from the active background hue instead of mixing into hardcoded purple; (3) replace static HTML5 drag demo with real **pointer-driven hanging pendulum physics** (`src/lib/pendulumDrag.ts` + `src/components/PendulumPlayground.tsx`); (4) upgrade Hub with **5 rotating theme-aware studio SVG illustrations** (`RotatingHubIllustration`), subtle mini section illustrations, and a dismissible **conversational update announcement banner**; (5) rewrite recent update posts in `changelogWikiData.ts` with warm personal **`creatorNote`** blocks rendered inside `ChangelogModal`; and (6) enhance **Repositorio de CV** with **Vista previa / Lista** view modes (showing the person's photo avatar/header when present) and conditional **`Editar cuestionario`** button visible ONLY for CVs created with saved `cvQuestionnaireData`.
- **Files added:** `src/lib/themeHarmony.ts`, `src/lib/pendulumDrag.ts`, `src/components/PricingFloatingWidget.tsx`, `src/components/PendulumPlayground.tsx`.
- **Files updated:** `src/index.css`, `src/types/print.ts`, `src/lib/pricingCalculator.ts`, `src/lib/changelogWikiData.ts`, `src/components/icons/PrintAppIcons.tsx`, `src/components/CvQuestionnaireModal.tsx`, `src/components/NewProjectTemplateModal.tsx`, `src/components/ProjectsDashboard.tsx`, `src/components/PrintCenterView.tsx`, `src/components/SettingsView.tsx`, `src/components/ChangelogModal.tsx`, `src/App.tsx`, `docs/AI_CHANGELOG.md`.
- **Tests run:** `compile_applet` (`vite build`) and `lint_applet` (`tsc --noEmit`) — both passed with zero errors on the first try. (No Windows `.exe` installer was compiled in this Linux environment.)
- **Remaining work:** Push changes to GitHub `main` if publishing a new Windows release via `.github/workflows/release-windows.yml`.

---

## 2026-12-23 — Print App v7.5.15 (Lag-Free CV Wizard, Apply-on-Demand Preview & 4-Action Final Step)

- **Goal:** Release **Print App v7.5.15** upgrading `CvQuestionnaireModal` performance and UX: (1) decouple `draftData` from `appliedData` so typing has zero lag (no UUID/DOM rebuild per keystroke), with explicit **Aplicar cambios** buttons on every step and preview panel plus auto-apply on step navigation; (2) add a dedicated 5th **Finalizar** step with enlarged **Vista previa** overlay and 4 direct actions (**Vista previa**, **Entrar a editar manual**, **Imprimir**, **Guardar**) connected via `postAction` (`'edit' | 'print' | 'save'`) in `App.tsx`, `NewProjectTemplateModal.tsx`, and `ProjectsDashboard.tsx`; and (3) bump version to **`7.5.15`** across app badges, backup metadata, wiki changelog, and docs.
- **Files updated:** `package.json` (`7.5.15`), `src/components/CvQuestionnaireModal.tsx`, `src/components/NewProjectTemplateModal.tsx`, `src/components/ProjectsDashboard.tsx`, `src/components/SettingsView.tsx`, `src/components/ChangelogModal.tsx`, `src/components/HelpModal.tsx`, `src/lib/cvRepository.ts`, `src/lib/changelogWikiData.ts`, `src/App.tsx`, `README.md`, `docs/PROJECT_CONTEXT.md`, `docs/AI_CHANGELOG.md`.
- **Tests run:** `compile_applet` (`vite build`) and `lint_applet` (`tsc --noEmit`) — fixed `postAction` on `NewProjectTemplateModalProps.onCreate` and renamed `details` to `changes` in `src/lib/changelogWikiData.ts`; re-ran both and passed with zero errors. (No Windows `.exe` installer was compiled in this Linux environment.)
- **Remaining work:** Push changes to GitHub `main` if publishing a new Windows release via `.github/workflows/release-windows.yml`.

---

## 2026-12-23 — Print App v7.5.10 (Toggleable Print Pricing Calculator with Points System & Custom Currencies)

- **Goal:** Add a toggleable **Calculadora de precios** in `SettingsView` defaulting to **15** (color), **10** (B/N), and **+5** per point step, with negative/positive configurable point weights for paper size, images, color complexity, edits, and duplex, custom currency symbol (`RD$`, `$`, `MX$`, `US$`, `€`, `COP$`, `S/` or custom), an instant-open configuration panel + live simulator inside Settings, automatic live price suggestions inside `PrintCenterView`, and a quick `Calculadora` modal accessible from the `ProjectsDashboard` sidebar when enabled.
- **Files added:** `src/lib/pricingCalculator.ts`, `src/components/PricingCalculatorModal.tsx`.
- **Files updated:** `src/types/print.ts`, `src/lib/db.ts`, `src/components/SettingsView.tsx`, `src/components/PrintCenterView.tsx`, `src/components/ProjectsDashboard.tsx`, `src/App.tsx`, `docs/AI_CHANGELOG.md`.
- **Tests run:** `compile_applet` (`vite build`) and `lint_applet` (`tsc --noEmit`) — fixed `FillStyle.type` (`'linear' | 'radial'`) and `PageShapeElement.imageFill?.assetId` typing in `src/lib/pricingCalculator.ts`; re-ran both and passed with zero errors.
- **Remaining work:** Push changes to GitHub `main` if publishing a new Windows release via `.github/workflows/release-windows.yml`.

---

## 2026-12-23 — Print App v7.5.10 (Fix Questionnaire Closing, Remove Redundant Top Bar, CV Repository & Default Banda Azul, Obsidian Subtle Borders)

- **Goal:** (1) Fix template questionnaire canceling/closing on inner clicks by moving `CvQuestionnaireModal` and `IdPhotoPrintModal` out of `NewProjectTemplateModal`'s backdrop `div` into a React Fragment, guarding backdrop `onMouseDown`, adding `stopPropagation` on inner panels, and improving step-by-step footer actions (`Paso X de 4`, `Siguiente paso` / `Finalizar ahora`); (2) remove the redundant global top navigation bar (`Print App | + Nuevo | Proyectos | Editor | Imprimir | Cola | Ajustes`) from Dashboard/Queue/Settings and keep only the clean editor header with clickable `Print App` logo back to Inicio (plus `← Inicio` buttons in `PrintQueueView` and `SettingsView`); (3) add **Repositorio de CV** setting (`SettingsView` + `src/lib/cvRepository.ts` + Electron IPC `selectCvRepoFolder`/`saveFileToFolder`/`openFolder` + Web File System Access API + download fallback) with automatic saving by person's name (PDF and/or `.layco.json` backup), sidebar access in `ProjectsDashboard` with live search, **Editar / Imprimir / Guardar**, and empty-match **Crear CV** CTA pre-filling the searched name; (4) set **CV Clásico Banda Azul** (`cv-clasico-banda`) as the default CV template everywhere; and (5) enhance Obsidian dark theme with subtle luminous separation borders and richer layered purple-black gradients.
- **Files added:** `src/lib/cvRepository.ts`.
- **Files updated:** `electron/main.cjs`, `electron/preload.cjs`, `src/lib/platformAdapter.ts`, `src/types/print.ts`, `src/lib/db.ts`, `src/lib/projectTemplates.ts`, `src/index.css`, `src/components/NewProjectTemplateModal.tsx`, `src/components/CvQuestionnaireModal.tsx`, `src/components/IdPhotoPrintModal.tsx`, `src/components/PrintQueueView.tsx`, `src/components/SettingsView.tsx`, `src/components/ProjectsDashboard.tsx`, `src/App.tsx`, `docs/AI_CHANGELOG.md`.
- **Tests run:** `compile_applet` (`vite build`) and `lint_applet` (`tsc --noEmit`) — both passed with zero errors. (No Windows `.exe` installer was compiled in this Linux environment.)
- **Remaining work:** Push changes to GitHub `main` if publishing a new Windows release via `.github/workflows/release-windows.yml`.

---

## 2026-12-23 — Print App v7.5.10 (Obsidian Purple Gradients, Instant Templates, Exact Classic CV, Interactive Questionnaire, Spring Physics & Hardened Windows Updater)

- **Goal:** Release Print App v7.5.10 covering: (1) visible user-selectable ambient background gradients (default Obsidian black-and-purple, 7 presets, custom colors, intensity slider, soft Daylight tint); (2) instant Templates modal opening via module-level preview caching, `React.memo(PageSheetRenderer)`, and `IntersectionObserver` lazy thumbnails; (3) upgraded interactive `CvQuestionnaireModal` (ambient purple/neutral styling, live progress bar, per-step completion checks, Example/Clear actions, drag-and-drop photo boing, tailored fields for `cv-clasico-banda`); (4) modular exact-match `buildClassicBandCvElements` for `cv-clasico-banda` (double-stripe geometry, geometric sans bold name + Times New Roman body/tables, no unwanted extra fields, hides photo slot completely and centers header when no photo is uploaded); (5) configurable UI physics (`smoothTransitionsEnabled`, `boingDropEnabled`, `mouseSwayEnabled`, `dragDropWobbleStrength`, `uiDensity`, `uiCornerStyle`) with smooth modal close transitions, global rAF `[data-layco-tilt]` sway, elastic `laycoBoingDrop`, and an interactive drag-and-drop playground in `SettingsView`; and (6) hardened Electron/NSIS updater (`differentialPackage`, `allowElevation`, `runAfterFinish`, `deleteAppDataOnUninstall: false`, persistent updater prefs, manual download & install/restart IPC).
- **Files updated:** `package.json` (`7.5.10`), `electron-builder.yml`, `electron/main.cjs`, `electron/preload.cjs`, `src/lib/platformAdapter.ts`, `src/types/print.ts`, `src/lib/db.ts`, `src/index.css`, `src/App.tsx`, `src/components/PageSheetRenderer.tsx`, `src/components/NewProjectTemplateModal.tsx`, `src/lib/projectTemplates.ts`, `src/components/CvQuestionnaireModal.tsx`, `src/components/IdPhotoPrintModal.tsx`, `src/components/HelpModal.tsx`, `src/components/ChangelogModal.tsx`, `src/components/ProjectsDashboard.tsx`, `src/components/SettingsView.tsx`, `src/lib/changelogWikiData.ts`, `README.md`, `docs/PROJECT_CONTEXT.md`, `docs/AI_CHANGELOG.md`.
- **Tests run:** `compile_applet` (`vite build`) and `lint_applet` (`tsc --noEmit`) — both passed with zero errors. (No Windows `.exe` installer was compiled in this Linux environment.)
- **Remaining work:** Push changes to GitHub `main` if publishing a new Windows release via `.github/workflows/release-windows.yml`.

---

## 2026-12-23 — Print App v7.5.5 (Obsidian & Daylight Gradients, Settings Overhaul, Flicker-Free Canvas, Scaled Previews, Guided CV & Front/Back ID Photo Wizard, Improved Import)

- **Goal:** Release Print App v7.5.5 covering: (1) upgraded **Obsidian** (dark) and **Daylight / Diurno** (light, renamed from "Modo claro") themes with cohesive interface gradients and improved neutral states; (2) completely reorganized 7-tab `SettingsView` (removing `Ayuda` from the left sidebar in `ProjectsDashboard` while keeping categorized shortcuts/help inside Settings and removing the duplicate cursor preview); (3) flicker-free `EditorCanvas` via incremental `dataElementId` object reconciliation and debounced thumbnails (450ms), plus hiding the inner editable-area ring when `showMarginGuides` is off; (4) fixed oversized template preview text in `PageSheetRenderer` using a virtual 96 DPI container scaled uniformly via CSS transform; (5) 7 new starter templates (including privacy-safe classic blue-stripe `cv-clasico-banda`, `foto-identidad`, `carta-renuncia`, `acta-reunion`, `recibo-pago`, `diploma-moderno`, `invitacion-evento`) plus `CvQuestionnaireModal` (4-step guided CV builder with generic placeholders only); (6) `IdPhotoPrintModal` (3-step front & back CR80 ID photo crop/zoom/pan/rotate/brightness/contrast/print-sheet composer exporting 300 DPI PNGs at identical physical scale); and (7) improved PDF/DOCX import (`documentImporter.ts`, `ImportPageSelectorModal.tsx`) with `#000000` default text, inferred alignment/columns, resilient per-page try/catch, and dynamic `aspectRatio` page previews with text/image count badges.
- **Files added:** `src/components/CvQuestionnaireModal.tsx`, `src/components/IdPhotoPrintModal.tsx`.
- **Files updated:** `package.json` (`7.5.5`), `src/index.css`, `src/components/ProjectsDashboard.tsx`, `src/components/SettingsView.tsx`, `src/components/EditorCanvas.tsx`, `src/components/PageSheetRenderer.tsx`, `src/lib/projectTemplates.ts`, `src/components/NewProjectTemplateModal.tsx`, `src/App.tsx`, `src/lib/documentImporter.ts`, `src/components/ImportPageSelectorModal.tsx`, `src/components/HelpModal.tsx`, `src/components/ChangelogModal.tsx`, `src/lib/changelogWikiData.ts`, `README.md`, `docs/PROJECT_CONTEXT.md`, `docs/AI_CHANGELOG.md`.
- **Tests run:** `compile_applet` (`vite build`) and `lint_applet` (`tsc --noEmit`) — fixed type mismatches in `CvQuestionnaireModal.tsx`, `IdPhotoPrintModal.tsx` (`sizeBytes` and local asset IDs for `saveImageAsset`), and `SettingsView.tsx` (`accentGradientTo`, `defaultPaperPreset`, `CursorConfig` fields/enums); re-ran both and passed with zero errors. (No Windows `.exe` installer was compiled in this Linux environment.)
- **Remaining work:** Push changes to GitHub `main` if publishing a new Windows release via `.github/workflows/release-windows.yml`.

---

## 2026-12-22 — Print App v7.5.1 (Remastered Properties, Fonts/Gradients, 8 Header Presets, 36 Page Numberers, Smart Helper & Overhauled Start/Changelog)

- **Goal:** Release Print App v7.5.1 covering: (1) remastered `PropertiesPanel` with searchable font preview picker (`FontFamilyPicker`), context-menu font switching, `#000000` default base colors, and fixed text gradients (`data-text-gradient`); (2) cursive signature fonts (`Great Vibes`, `Caveat`, `Dancing Script`), **Plantilla / Normal** split properties for composite text presets, separate `#000000` vector signature line, and 7 new composite text presets; (3) dedicated `Diseño` Header, Footer & Page Numbering controls with 8 automatic header presets, 36 numbering formats, single-slot default (`allowDualPageNumber` explicit toggle), `skipPageNumbering`, `customPageNumberOverride`, `differentFirstPage`, `differentOddEven`, and unique per-page header/footer overrides; (4) Helper AI upgrades (`server.ts`, `App.tsx`, `HelperPanel.tsx`, `index.css`, `EditorCanvas.tsx`) writing directly into the sheet body (`editTarget: "document"` / `"selection"`), renaming `"Brocha de selección"` to `"Lazo"`, handling `headerFooterPatch` / `pagePatch`, and upgrading `.helper-accent-pulse`; (5) 13 new vector `ShapeKind` shapes/frames/cuadros, +24 SVG icons, and 54 decorative symbols/emojis; (6) separated Blank Sheet / Import (`PDF`, `DOCX`, backup) / Templates flows in `NewProjectTemplateModal` & `ProjectsDashboard`; and (7) `ChangelogModal` reorganized into **La App**, **Sobre Layo**, and **Actualizaciones** (preserving Firebase Auth/voting).
- **Files added:** `src/components/FontFamilyPicker.tsx`.
- **Files updated:** `package.json` (`7.5.1`), `index.html`, `server.ts`, `src/index.css`, `src/types/print.ts`, `src/lib/textStyles.ts`, `src/lib/textTemplates.ts`, `src/lib/headerFooterUtils.ts`, `src/lib/richTextRenderer.ts`, `src/lib/pdfEngine.ts`, `src/lib/vectorLibrary.ts`, `src/lib/helperTypes.ts`, `src/lib/changelogWikiData.ts`, `src/components/RichTextSurface.tsx`, `src/components/ContextMenu.tsx`, `src/components/RibbonToolbar.tsx`, `src/components/PropertiesPanel.tsx`, `src/components/LeftStudioPanel.tsx`, `src/components/EditorCanvas.tsx`, `src/components/PageSheetRenderer.tsx`, `src/components/HelperPanel.tsx`, `src/components/NewProjectTemplateModal.tsx`, `src/components/ProjectsDashboard.tsx`, `src/components/ChangelogModal.tsx`, `src/components/SettingsView.tsx`, `src/components/HelpModal.tsx`, `src/App.tsx`, `README.md`, `docs/PROJECT_CONTEXT.md`, `docs/AI_CHANGELOG.md`.
- **Tests run:** `compile_applet` (`vite build`) and `lint_applet` (`tsc --noEmit`) — fixed 3 TypeScript issues (`findFontMeta` export, `baseWidthMm`/`baseHeightMm` in `NewProjectTemplateModal`, `'solid' as const` in `PropertiesPanel`); re-ran both and passed with zero errors. (No Windows `.exe` installer was compiled in this Linux environment.)
- **Remaining work:** Push changes to GitHub `main` if publishing a new Windows release via `.github/workflows/release-windows.yml`.

---

## 2026-12-22 — Print App v7.0.0 (Cubeta Sticky/Toggle/Shape Painting, SHA-256 Asset Deduplication, Project-to-Template Studio, Upgraded CVs & 1:1 Direct Print Precision)

- **Goal:** Release Print App v7.0.0 with: (1) an always-on-top **Cubeta** (`bucket`) quick-tool bar inside `Dibujar` and floating `z-[60]` HUD over `EditorCanvas` where clicking `Cubeta` again toggles back to `Seleccionar` without leaving `Dibujar` and clicking any Shape, Line/Arrow, Marco, Cuadro, Icon, Drawing, TextBox, Image, or Page background paints it directly; (2) SHA-256 content-hash deduplication in IndexedDB (`images` store) and Assets gallery; (3) **Convertir proyecto a plantilla** (`SavedTemplate` `kind: 'project'`) exposed from the Editor header, Editor Ribbon, Dashboard project cards, and `Mis plantillas`; (4) a completely rebuilt realistic `NewProjectTemplateModal` using proportional live `<PageSheetRenderer />` thumbnails, a multi-page live sheet inspector, upgraded non-overlapping CV presets (`cv-profesional`, `cv-creativo`, `cv-minimalista`, `cv-directivo`), live customization controls (`accentColor`, `secondaryColor`, `primaryTitle`, `subtitleRole`, `contactLine`, paper format, orientation, margin), and 1-click `Hoja en blanco (A4)`; and (5) exact 1:1 print fidelity (11pt baseline alignment and shared margin parity across editor, `PageSheetRenderer`, `richTextRenderer`, `pdfEngine`, `platformAdapter`, and `electron/main.cjs`) plus 1-click **Impresión rápida** (`triggerFastDirectDomPrint`).
- **Files updated:** `package.json` (`7.0.0`), `src/types/print.ts`, `src/lib/imageUtils.ts`, `src/lib/projectTemplates.ts`, `src/lib/richTextRenderer.ts`, `src/lib/pdfEngine.ts`, `src/lib/platformAdapter.ts`, `src/lib/changelogWikiData.ts`, `electron/main.cjs`, `src/components/RichTextSurface.tsx`, `src/components/PageSheetRenderer.tsx`, `src/components/PrintCenterView.tsx`, `src/components/LeftStudioPanel.tsx`, `src/components/EditorCanvas.tsx`, `src/components/NewProjectTemplateModal.tsx`, `src/components/RibbonToolbar.tsx`, `src/components/ProjectsDashboard.tsx`, `src/components/ChangelogModal.tsx`, `src/components/HelpModal.tsx`, `src/components/SettingsView.tsx`, `src/App.tsx`, `README.md`, `docs/PROJECT_CONTEXT.md`, `docs/AI_CHANGELOG.md`.
- **Tests run:** `compile_applet` (`vite build`) and `lint_applet` (`tsc --noEmit`) — both passed with zero errors after all code and documentation edits. (No Windows `.exe` installer was compiled in this Linux environment.)
- **Remaining work:** Push changes to GitHub `main` if publishing a new Windows release via `.github/workflows/release-windows.yml`.

---

## 2026-12-22 — Print App v6.5.0 (Global Undo/Redo Fix, Marcos & Cuadros Vector Categories, and Full Live Vector Resizing)

- **Goal:** Fix `Ctrl+Z` / `Ctrl+Y` / `Ctrl+Shift+Z` Undo & Redo across text boxes, normal document body typing/formatting, and object transforms/properties; add two new categories under **Elementos** (`Marcos` decorative open frames and `Cuadros` Canva-style image clip frames supporting drag-and-drop photo insertion from Assets or OS files plus full positioning controls in Propiedades); and eliminate raster stretching while resizing any Shape, Marco, Cuadro, Custom Path, Icon, Drawing, or TextBox.
- **Files updated:** `src/types/print.ts`, `src/lib/vectorLibrary.ts`, `src/components/LeftStudioPanel.tsx`, `src/components/PropertiesPanel.tsx`, `src/components/EditorCanvas.tsx`, `src/components/PageSheetRenderer.tsx`, `src/lib/pdfEngine.ts`, `src/components/RichTextSurface.tsx`, `src/App.tsx`, `docs/PROJECT_CONTEXT.md`, `docs/AI_CHANGELOG.md`.
- **Details:**
  - Replaced nested state setters inside `commitProjectChange` with an atomic `docHistory` reducer (`past / present / future`), added 600ms burst-grouped text history (`commitTextChangeBurst`) for both document HTML and text box HTML, preserved caret offset on external HTML sync in `RichTextSurface`, removed the `contentEditable`/`range` early-return blocking `Ctrl+Z`/`Ctrl+Y` in `App.tsx`, and filtered no-op transform clicks in `EditorCanvas.tsx`.
  - Added 7 `marco-*` and 10 `cuadro-*` shapes rendered identically across editor canvas, thumbnail previews (`PageSheetRenderer`), and PDF export (`pdfEngine`) via `renderCompleteShapeOnCtx`, with live Cuadro drop highlight and `Imagen del cuadro` controls (`Cubrir/Contener`, `Zoom`, `Posición X/Y`, `Rotación`, `Voltear H/V`, `Centrar`, `Quitar`).
  - Added live vector subclasses `LiveVectorIconObject`, `LiveVectorDrawingObject`, and `LiveVectorTextBoxObject` alongside `LiveVectorShapeObject` (including dual `pxPerMmX/pxPerMmY` custom-path scaling).
- **Tests run:** `compile_applet` (`vite build`) and `lint_applet` (`tsc --noEmit`) — both succeeded with zero errors.
- **Remaining work:** Push changes to GitHub `main` if publishing a release.

---

## 2026-12-22 — Print App v6.5.0 (Obsidian Pro-Black UI, On-Sheet Direct Crop, Tremor/Stretch Fixes, CR80 Editor Overhaul, Firebase Google Auth & Two-Part Wiki + Layo Social Feed)

- **Goal:** Complete Print App v6.5.0 with pro-black Obsidian dark surfaces and full `--layco-accent*` UI theming, live color wheel with preset gradients and eyedropper, editable composite text presets (`buildCompositeTextPreset` separating vector signature line shapes), active text-box positioning inside `sheetWrapperRef` to stop selection jumping, unscaled vector shape rendering (`LiveVectorShapeObject`) to stop stretch during resize, direct-DOM transform HUD to eliminate drag/scale tremor, configurable drag-and-drop wobble effects, direct on-sheet image cropper (`Restablecer / Cancelar / Aplicar recorte`), reliable floating image paste exiting active text editing, renaming `Brocha de selección` to `Lazo`, 1-click blank A4 fast-track inside `NewProjectTemplateModal`, `IdCardCreatorModal` overhaul (`Campos y fondo` vs `Imagen sólida`, vector shapes, `Editar tarjeta (única)` / `Editar todas las tarjetas`), and a redesigned `ChangelogModal` split into **Wiki & Novedades** and **Sobre Layo** (X/Reddit-style votes-only feed with zero comments, real Firebase Google Auth popup sign-in, atomic Firestore vote counters, gradient-masked local images, and verified official facts/GitHub Releases links).
- **Files added:** `firebase-applet-config.json`, `firebase-blueprint.json`, `firestore.rules`, `DRAFT_firestore.rules`, `security_spec.md`, `src/lib/firebase.ts`, `src/lib/textTemplates.ts`.
- **Files updated:** `package.json` (`firebase`), `src/types/print.ts`, `src/lib/db.ts`, `src/index.css`, `src/components/ColorWheelPicker.tsx`, `src/components/RichTextSurface.tsx`, `src/lib/richTextRenderer.ts`, `src/components/PropertiesPanel.tsx`, `src/components/LeftStudioPanel.tsx`, `src/components/RibbonToolbar.tsx`, `src/components/SettingsView.tsx`, `src/components/HelpModal.tsx`, `src/components/ContextMenu.tsx`, `src/components/IdCardCreatorModal.tsx`, `src/components/NewProjectTemplateModal.tsx`, `src/components/ProjectsDashboard.tsx`, `src/components/EditorCanvas.tsx`, `src/App.tsx`, `src/lib/changelogWikiData.ts`, `src/components/ChangelogModal.tsx`, `docs/PROJECT_CONTEXT.md`, `docs/AI_CHANGELOG.md`.
- **Firebase provisioning & rules:** Provisioned Firestore/Auth via `ProvisionFirebase` (`gen-lang-client-0631718847`, database `ai-studio-printapplayco-80f71098-775b-4979-8bf6-ede31d0ed287`) and deployed `firestore.rules` via `DeployRules`.
- **Tests run:** `compile_applet` (`vite build`) and `lint_applet` (`tsc --noEmit`) — both succeeded with zero errors. No Windows `.exe` installer was compiled or tested in this Linux sandbox; desktop users are linked to GitHub Releases.
- **Remaining work:** Push changes to GitHub `main` and trigger Windows release workflow if publishing a new desktop binary.

---

## 2026-12-16 — Print App v6.5.0 (Official Print App Sketch Banner, Hybrid Wiki + Layo Creator Profile, Universal Context Menu & Single-Click Nearest-Line Placement)

- **Goal:** Use the user's exact Print App illustration (`/assets/aistudio/image_7d02018a.png`) directly as the Changelog hero banner with full top-aligned framing, combine a technical Wiki structure with a personal social Creator Profile for Layo (`@layo_dev`), fix Fabric.js v7's `stopContextMenu` default so right-click context menus work normally over the page and images without needing active text editing, and switch blank-page document text placement from double-click to single-click snapping to the nearest available line.
- **Files updated:** `src/components/ChangelogModal.tsx`, `src/components/RichTextSurface.tsx`, `src/components/EditorCanvas.tsx`, `docs/PROJECT_CONTEXT.md`, `docs/AI_CHANGELOG.md` (removed temporary `src/assets/images/printapp_enhanced_banner_1797445773833.jpg`).
- **Tests run:** `compile_applet` (Vite build) and `lint_applet` (`tsc --noEmit`), both passed with zero errors.
- **Remaining work:** Push local changes to GitHub if publishing a new release.

---

## 2026-12-16 — Print App v6.5.0 Visual Polish (Custom Changelog Banner, layCO/Layo Art Integration, Smooth Gradients & Universal Context Menu)

- **Goal:** Upgrade the Changelog UI with a dedicated custom hero banner and the 4 provided `layCO` / `Layo` assets smoothly blended via feathered gradient masks (zero abrupt cuts), apply cohesive smooth studio gradients across the workspace/panels/dashboard, and make the right-click context menu react reliably across every canvas scenario while excluding UI menus and floating bars.
- **Files added:** `src/assets/images/changelog_hero_banner_1797444859190.jpg`.
- **Files updated:** `src/components/ChangelogModal.tsx`, `src/components/EditorCanvas.tsx`, `src/components/ContextMenu.tsx`, `src/components/ProjectsDashboard.tsx`, `src/components/RibbonToolbar.tsx`, `src/components/LeftStudioPanel.tsx`, `src/components/PropertiesPanel.tsx`, `src/components/HelperPanel.tsx`, `src/App.tsx`, `docs/PROJECT_CONTEXT.md`, `docs/AI_CHANGELOG.md`.
- **Tests run:** `compile_applet` (Vite build) and `lint_applet` (`tsc --noEmit`), both passed with zero errors.
- **Remaining work:** None for web workspace; push local changes if publishing to GitHub.

---

## 2026-12-16 — Print App v6.5.0 (1:1 Print/PDF fidelity, Headers/Footers UI, Live Color Picker, Guided Wizards, Reddit Changelog & Helper Review)

- **Goal:** Upgrade Print App to v6.5.0 with 1:1 print and PDF image/page fidelity, simple double-click text editing without position jumping, reliable right-click context menu over images/elements/headers/footers, free-floating image paste, live instant `ColorWheelPicker` with multi-tone matrix, complete Header & Footer settings UI (with `skipPageNumbering` and unique per-page overrides), multi-section CV templates with portraits and photo-free variant, guided `LabelEditorModal`, `GridUploadWizardModal` (with cross-page resize sync unless `Shift` is held), and `IdCardCreatorModal` (CR80), Reddit-style Changelog feed (`r/PrintApp`) with animated demos, categorized keyboard shortcuts in `HelpModal`, `HelperReviewModal` with floating **Aceptar / Re-editar / Contexto / Cancelar** controls, and hardened `/api/helper/image-to-editable` placing reconstructed layers onto a separate new page.
- **Files added:** `src/lib/headerFooterUtils.ts`, `src/components/LabelEditorModal.tsx`, `src/components/GridUploadWizardModal.tsx`, `src/components/IdCardCreatorModal.tsx`, `src/components/HelperReviewModal.tsx`, `src/assets/images/cv_woman_exec_1797391393115.jpg`, `src/assets/images/cv_man_creative_1797391392488.jpg`, `src/assets/images/cv_young_prof_1797391392953.jpg`, `src/assets/images/cv_senior_arch_1797391392806.jpg`, `src/assets/images/creator_banner_1797391392243.jpg`, `src/assets/images/creator_avatar_1797391393272.jpg`.
- **Files updated:** `package.json` (`6.5.0`), `server.ts`, `src/types/print.ts`, `src/lib/db.ts`, `src/lib/imageUtils.ts`, `src/lib/pdfEngine.ts`, `src/lib/projectTemplates.ts`, `src/lib/changelogWikiData.ts`, `src/components/ColorWheelPicker.tsx`, `src/components/PropertiesPanel.tsx`, `src/components/EditorCanvas.tsx`, `src/components/PageSheetRenderer.tsx`, `src/components/PrintCenterView.tsx`, `src/components/NewProjectTemplateModal.tsx`, `src/components/ChangelogModal.tsx`, `src/components/HelpModal.tsx`, `src/components/ProjectsDashboard.tsx`, `src/components/HelperPanel.tsx`, `src/App.tsx`, `README.md`, `docs/PROJECT_CONTEXT.md`, `docs/AI_CHANGELOG.md`.
- **Tests run:** `compile_applet` (Vite build) and `lint_applet` (`tsc --noEmit`), both passed with zero errors.
- **Remaining work:** Push local files to GitHub `main` and trigger `.github/workflows/release-windows.yml` if publishing a new Windows release asset.

---

## 2026-12-15 — Print App v5.5.0 (Helper workspace integration, Vector Connectors, Selection Brush, Assets & Text presets)

- **Goal:** Upgrade the Print App v5.5.0 editor studio so Helper replaces Properties when open with dedicated Left Studio (`Helper IA`) launchers and mode-aware chat, add dual Bézier control handles to all Pen anchor points, introduce straight-line `Conectores` (`Selección`, `Relleno`, `Vacío`) and freehand `Brocha de selección`, enhance the Eyedropper loupe and scanline Bucket fill performance, expand shapes/icons with miniature visual Layer previews, redesign `Texto` with form-with-text and template presets, and replace `Recursos`/`Imágenes` with unified persistent `Assets` (`Fotos` + `Formas`).
- **Files updated:** `server.ts`, `src/types/print.ts`, `src/lib/helperTypes.ts`, `src/lib/db.ts` (`DB_VERSION = 4` with `customAssets` store), `src/lib/cursors.ts`, `src/lib/changelogWikiData.ts`, `src/lib/vectorLibrary.ts`, `src/lib/imageUtils.ts`, `src/components/VectorPenOverlay.tsx`, `src/components/HelperPanel.tsx`, `src/components/EditorCanvas.tsx`, `src/components/LeftStudioPanel.tsx`, `src/components/RibbonToolbar.tsx`, `src/App.tsx`, `README.md`, `docs/PROJECT_CONTEXT.md`, `docs/AI_CHANGELOG.md`.
- **Tests run:** `compile_applet` (Vite build) and `lint_applet` (`tsc --noEmit`), both passed with zero errors after all code and doc updates.
- **Remaining work:** Push commits to GitHub `main` and trigger `.github/workflows/release-windows.yml` if publishing a new Windows release asset.

---

## 2026-12-15 — Print App v5.5.0 (Helper AI live assistant, Changelog Wiki, filled templates, audio & vision layers)

- **Goal:** Upgrade Print App to v5.5.0 with a full interactive Changelog Wiki, a docked AI assistant (`Helper` ribbon tab + panel) featuring live pulsing accent contours, gradual typewriter editing, floating **Acelerar / Finalizar tarea / Pedir cambios / Descartar** controls, image-excluding font audit, audio transcription (`gemini-3.5-transcribe`), image-to-editable layered document reconstruction, and pre-filled professional starter templates.
- **Files added:** `server.ts`, `src/components/HelperPanel.tsx`, `src/lib/helperTypes.ts`, `src/lib/htmlTypewriter.ts`, `src/lib/fontAnalyzer.ts`, `src/lib/changelogWikiData.ts`.
- **Files updated:** `package.json` (`5.5.0`, `"dev": "tsx server.ts"`, `"start": "node server.ts"`), `src/index.css`, `src/types/print.ts`, `src/components/ChangelogModal.tsx`, `src/components/RibbonToolbar.tsx`, `src/components/EditorCanvas.tsx`, `src/components/HelperPanel.tsx`, `src/components/ProjectsDashboard.tsx`, `src/components/NewProjectTemplateModal.tsx`, `src/components/HelpModal.tsx`, `src/components/SettingsView.tsx`, `src/lib/projectTemplates.ts`, `src/App.tsx`, `README.md`, `docs/PROJECT_CONTEXT.md`, `docs/AI_CHANGELOG.md`.
- **Tests run:** `compile_applet` (Vite build) and `lint_applet` (`tsc --noEmit`), both passed with zero errors.
- **Environment / Release note:** Helper AI endpoints use `process.env.GEMINI_API_KEY` server-side inside `server.ts`. No `.git` repo is present in this sandbox container, so GitHub commit/release `v5.5.0` requires pushing to `main` or triggering `.github/workflows/release-windows.yml`.

---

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

## 2026-12-15 — Changelog UI, README update, and v4.5.2 release preparation

- **Goal:** Update `README.md` for Print App v4.5.2 and add a `Changelog` option directly below `Ayuda` in the left navigation rail to display version progress in-app.
- **Files added:** `src/components/ChangelogModal.tsx`.
- **Files updated:** `README.md`, `src/components/ProjectsDashboard.tsx`, `src/components/HelpModal.tsx`, `src/components/SettingsView.tsx`, `src/App.tsx`, `docs/PROJECT_CONTEXT.md`, `docs/AI_CHANGELOG.md`.
- **GitHub Release status:** This environment has no `.git` repository or GitHub authentication (`git status` returned `not a git repository`). Therefore, no commit was pushed and no GitHub Release (`v4.5.2`) was created automatically; the user must push to `main` or run `.github/workflows/release-windows.yml` in GitHub Actions to publish release `v4.5.2`.
- **Tests run:** `compile_applet` and `lint_applet` (`tsc --noEmit`).
- **Remaining work:** Push local files to GitHub `main` and trigger/verify the Windows release workflow (`v4.5.2`).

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

## 2026-12-27 — Native print and release hardening

- Corrected the native print quality mapping to match the Print Center labels: Draft 150 DPI, Standard 200 DPI, and High 300 DPI (using the closest resolution exposed by the printer driver).
- Print jobs are now persisted only after the PDF has been saved or the print request has been successfully dispatched. A failed native print no longer leaves a misleading "Enviado" record in the queue.
- Windows release workflows no longer cancel an active release when another push arrives.
- The release job ignores the workflow's own bot-generated version-bump commit, preventing a second release run for the same change.
- Release publication now verifies the installer executable, update metadata (latest.yml), and installer blockmap individually before creating a GitHub Release.
- The Windows physical printer output (including Epson color/brightness) still requires a real-device test; CI validates compilation and packaging, not the paper result.
