import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  Calculator,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Copy,
  Download,
  FilePlus2,
  FileText,
  FolderOpen,
  History,
  Info,
  Layers,
  Maximize2,
  Minus,
  Plus,
  Printer,
  Puzzle,
  RotateCcw,
  Save,
  ScanLine,
  Share2,
  Sliders,
  Square,
  X,
} from 'lucide-react';
import { getAssetObjectUrl } from '../lib/imageUtils';
import { generateProjectPdf } from '../lib/pdfEngine';
import {
  getPlatformEnvironmentInfo,
  saveBlobToUserDevice,
  triggerFastDirectDomPrint,
  triggerPlatformPdfPrint,
} from '../lib/platformAdapter';
import {
  buildPrintAdaptedPage,
  resolvePrintPages,
} from '../lib/printConfigUtils';
import {
  calculateDocumentPrice,
  formatMoney,
  normalizePricingConfig,
  type PricingColorComplexity,
} from '../lib/pricingCalculator';
import {
  isImageElement,
  type PageDocument,
  type PricingCalculatorConfig,
  type PrintCenterConfig,
  type PrintJob,
  type PrintJobPageRecord,
  type PrintMarginPreset,
  type PrintProject,
  type PrintScopeMode,
} from '../types/print';
import { PageSheetRenderer } from './PageSheetRenderer';
import { PrintAppBrandLogo } from './icons/PrintAppIcons';

interface PrintCenterViewProps {
  project: PrintProject;
  activePageId: string;
  initialSelectedPageIds?: string[];
  resumeJob?: PrintJob | null;
  onBackToEditor: () => void;
  onCreateNewProject: () => void;
  onOpenProjects: () => void;
  onOpenComplements: () => void;
  onSaveProjectNow: () => Promise<void>;
  onOpenQueue: () => void;
  onSavePrintJob: (job: PrintJob) => Promise<void>;
  pricingCalculatorEnabled?: boolean;
  pricingConfig?: PricingCalculatorConfig;
  scanCount?: number;
  onChangeScanCount?: (next: number) => void;
}

const PAPER_FORMAT_META: Record<
  PrintCenterConfig['paperFormat'],
  { label: string; sub: string }
> = {
  Original: { label: 'Documento original (1:1)', sub: 'Respeta tamaño exacto del editor' },
  Carta: { label: 'Carta (8,5 x 11 pulg.)', sub: '21,59 cm × 27,94 cm' },
  A4: { label: 'A4 (ISO estándar)', sub: '21,0 cm × 29,7 cm' },
  Oficio: { label: 'Oficio', sub: '21,6 cm × 33,0 cm' },
  Legal: { label: 'Legal EE. UU.', sub: '21,59 cm × 35,56 cm' },
  A3: { label: 'A3 (ISO grande)', sub: '29,7 cm × 42,0 cm' },
};

const MARGIN_META: Record<PrintMarginPreset, { label: string; sub: string }> = {
  original: { label: 'Márgenes del documento', sub: 'Conserva la configuración actual' },
  normal: { label: 'Márgenes normales', sub: '20 mm en todos los lados' },
  narrow: { label: 'Márgenes estrechos', sub: '10 mm en todos los lados' },
  wide: { label: 'Márgenes amplios', sub: '30 mm en todos los lados' },
};

export const PrintCenterView: React.FC<PrintCenterViewProps> = ({
  project,
  activePageId,
  initialSelectedPageIds,
  resumeJob,
  onBackToEditor,
  onCreateNewProject,
  onOpenProjects,
  onOpenComplements,
  onSaveProjectNow,
  onOpenQueue,
  onSavePrintJob,
  pricingCalculatorEnabled = false,
  pricingConfig,
  scanCount: controlledScanCount,
  onChangeScanCount,
}) => {
  const [priceEditsCount, setPriceEditsCount] = useState(0);
  const [localScanCount, setLocalScanCount] = useState(0);
  const scanCount = controlledScanCount ?? localScanCount;
  const setScanCount = (updater: number | ((prev: number) => number)) => {
    const next = typeof updater === 'function' ? updater(scanCount) : updater;
    const clamped = Math.max(0, Math.min(200, next));
    if (onChangeScanCount) onChangeScanCount(clamped);
    else setLocalScanCount(clamped);
  };
  const [priceComplexityOverride, setPriceComplexityOverride] = useState<
    PricingColorComplexity | 'auto'
  >('auto');
  const activeEditorPage =
    project.pages.find((p) => p.id === activePageId) ?? project.pages[0];

  const [config, setConfig] = useState<PrintCenterConfig>({
    printerName: 'Impresora del sistema (Diálogo SO)',
    copies: resumeJob?.copies ?? 1,
    collate: true,
    scope:
      initialSelectedPageIds && initialSelectedPageIds.length > 0
        ? 'selection'
        : 'all',
    pageRange: '',
    duplex: 'single',
    orientation: resumeJob?.orientation ?? activeEditorPage?.orientation ?? 'vertical',
    paperFormat: 'Original',
    marginPreset: 'original',
    pagesPerSheet: 1,
    quality: 'high',
    colorMode: 'color',
  });

  const [previewZoom, setPreviewZoom] = useState<number>(85);
  const [activeSheetIndex, setActiveSheetIndex] = useState<number>(0);
  const [isPrinting, setIsPrinting] = useState(false);
  const [isExporting, setIsExporting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [assetUrls, setAssetUrls] = useState<Record<string, string>>({});
  const [installedPrinters, setInstalledPrinters] = useState<Array<{ name: string; isDefault: boolean; isValid: boolean; canDuplex: boolean }>>([]);
  const [printerDiscoveryMessage, setPrinterDiscoveryMessage] = useState<string | null>(null);

  const [printerPropsOpen, setPrinterPropsOpen] = useState(false);
  const [docInfoOpen, setDocInfoOpen] = useState(false);
  const [activeJob, setActiveJob] = useState<PrintJob | null>(resumeJob ?? null);
  const [notificationToast, setNotificationToast] = useState<{
    title: string;
    message: string;
    detail: string;
    canComplete: boolean;
  } | null>(null);

  const iframeRef = useRef<HTMLIFrameElement | null>(null);
  const previewViewportRef = useRef<HTMLDivElement | null>(null);
  const exactZoomRef = useRef<number>(previewZoom);
  const pdfCacheRef = useRef<Map<string, Uint8Array>>(new Map());

  useEffect(() => {
    exactZoomRef.current = previewZoom;
  }, [previewZoom]);

  useEffect(() => {
    let cancelled = false;
    const bridge = window.printAppDesktop;
    if (!bridge?.isElectron || typeof bridge.listPrinters !== 'function') return;
    bridge.listPrinters().then((result) => {
      if (cancelled) return;
      const available = (result.printers || []).filter((printer) => printer.isValid);
      setInstalledPrinters(available);
      setPrinterDiscoveryMessage(result.ok ? null : (result.message || 'No se pudieron consultar las impresoras de Windows.'));
      if (available.length > 0) {
        setConfig((current) => {
          const currentExists = available.some((printer) => printer.name === current.printerName);
          return currentExists ? current : {
            ...current,
            printerName: available.find((printer) => printer.isDefault)?.name || available[0].name,
          };
        });
      }
    }).catch((error) => {
      if (!cancelled) setPrinterDiscoveryMessage(error instanceof Error ? error.message : 'No se pudieron consultar las impresoras.');
    });
    return () => { cancelled = true; };
  }, []);

  // Smooth Ctrl+Wheel / touchpad pinch-to-zoom & vertical scroll in Print Preview
  useEffect(() => {
    const vp = previewViewportRef.current;
    if (!vp) return;
    let gestureBase = exactZoomRef.current;

    const onWheel = (e: WheelEvent) => {
      let dy = e.deltaY;
      if (e.deltaMode === 1) dy *= 32;
      else if (e.deltaMode === 2) dy *= vp.clientHeight;

      if (e.ctrlKey || e.metaKey) {
        e.preventDefault();
        e.stopPropagation();
        if (dy === 0) return;
        const scaleFactor = Math.exp(-dy * 0.0022);
        const next = Math.max(30, Math.min(200, exactZoomRef.current * scaleFactor));
        exactZoomRef.current = next;
        setPreviewZoom(Math.round(next));
        return;
      }

      e.preventDefault();
      if (dy !== 0) vp.scrollTop += dy;
    };

    const onGestureStart = (e: Event) => {
      e.preventDefault();
      gestureBase = exactZoomRef.current;
    };
    const onGestureChange = (e: Event) => {
      e.preventDefault();
      const ge = e as Event & { scale?: number };
      if (typeof ge.scale === 'number') {
        const next = Math.max(30, Math.min(200, gestureBase * ge.scale));
        exactZoomRef.current = next;
        setPreviewZoom(Math.round(next));
      }
    };

    vp.addEventListener('wheel', onWheel, { passive: false });
    vp.addEventListener('gesturestart', onGestureStart, { passive: false });
    vp.addEventListener('gesturechange', onGestureChange, { passive: false });
    return () => {
      vp.removeEventListener('wheel', onWheel);
      vp.removeEventListener('gesturestart', onGestureStart);
      vp.removeEventListener('gesturechange', onGestureChange);
    };
  }, []);

  // Preload image asset URLs for live preview
  useEffect(() => {
    let mounted = true;
    const load = async () => {
      const urls: Record<string, string> = {};
      for (const p of project.pages) {
        for (const el of p.elements) {
          if (isImageElement(el) && el.assetId && !urls[el.assetId]) {
            const url = await getAssetObjectUrl(el.assetId);
            if (url) urls[el.assetId] = url;
          }
        }
      }
      if (mounted) setAssetUrls(urls);
    };
    void load();
    return () => {
      mounted = false;
    };
  }, [project.pages]);

  // Resolved pages adapted non-destructively for Print Center settings
  const resolvedPages = useMemo(
    () => resolvePrintPages(project, activePageId, config, initialSelectedPageIds),
    [project, activePageId, config, initialSelectedPageIds]
  );

  const adaptedPages = useMemo<PageDocument[]>(
    () => resolvedPages.map((p) => buildPrintAdaptedPage(p, config)),
    [resolvedPages, config]
  );

  // Group into physical sheets (1, 2, or 4 pages per sheet)
  const previewSheets = useMemo<PageDocument[][]>(() => {
    const perSheet = config.pagesPerSheet;
    const groups: PageDocument[][] = [];
    for (let i = 0; i < adaptedPages.length; i += perSheet) {
      groups.push(adaptedPages.slice(i, i + perSheet));
    }
    return groups;
  }, [adaptedPages, config.pagesPerSheet]);

  useEffect(() => {
    if (activeSheetIndex >= previewSheets.length) {
      setActiveSheetIndex(Math.max(0, previewSheets.length - 1));
    }
  }, [previewSheets.length, activeSheetIndex]);

  const currentSheetPages = previewSheets[activeSheetIndex] ?? [];
  const firstSheetPage = currentSheetPages[0] ?? adaptedPages[0];

  const baseSheetW = firstSheetPage ? firstSheetPage.widthMm : 210;
  const baseSheetH = firstSheetPage ? firstSheetPage.heightMm : 297;
  const physicalSheetWMm =
    config.pagesPerSheet === 2 ? Math.max(baseSheetW, baseSheetH) : baseSheetW;
  const physicalSheetHMm =
    config.pagesPerSheet === 2 ? Math.min(baseSheetW, baseSheetH) : baseSheetH;

  const pxScale = (previewZoom / 100) * 1.95;
  const previewSheetPxW = Math.round(physicalSheetWMm * pxScale);
  const previewSheetPxH = Math.round(physicalSheetHMm * pxScale);

  const buildCurrentPdfBytes = async (nativePrinterCopies = false) => {
    const cacheKey = JSON.stringify({
      u: project.updatedAt,
      hf: project.headerFooter,
      p: adaptedPages.map((pg) => ({
        id: pg.id,
        w: pg.widthMm,
        h: pg.heightMm,
        m: pg.marginsMm,
        bg: pg.backgroundFill,
        dc: pg.documentContent,
        el: pg.elements.length,
        eh: pg.uniqueHeader ? pg.customHeader : undefined,
        ef: pg.uniqueFooter ? pg.customFooter : undefined,
      })),
      copies: config.copies,
      collate: config.collate,
      nativePrinterCopies,
      colorMode: config.colorMode,
      quality: config.quality,
      pagesPerSheet: config.pagesPerSheet,
    });
    const cached = pdfCacheRef.current.get(cacheKey);
    if (cached) return cached;

    const result = await generateProjectPdf(project, {
      pagesOverride: adaptedPages,
      // Native Windows printing delegates copy count and collation to the printer
      // driver. The PDF must therefore contain one logical set only, or copies multiply.
      copies: nativePrinterCopies ? 1 : config.copies,
      collate: nativePrinterCopies ? true : config.collate,
      colorMode: config.colorMode,
      quality: config.quality,
      pagesPerSheet: config.pagesPerSheet,
    });
    if (pdfCacheRef.current.size > 4) {
      pdfCacheRef.current.clear();
    }
    pdfCacheRef.current.set(cacheKey, result.pdfBytes);
    return result.pdfBytes;
  };

  const handleTriggerPrint = async () => {
    if (adaptedPages.length === 0 || isPrinting) return;
    setIsPrinting(true);
    setErrorMsg(null);
    try {
      const now = Date.now();
      const records: PrintJobPageRecord[] = adaptedPages.map((p, idx) => ({
        pageNumber: idx + 1,
        pageId: p.id,
        pageTitle: p.title,
        sentToPrinter: true,
        confirmedPrinted: false,
      }));

      const job: PrintJob = {
        id: activeJob?.id ?? crypto.randomUUID(),
        projectId: project.id,
        projectName: project.name,
        createdAt: activeJob?.createdAt ?? now,
        updatedAt: now,
        copies: config.copies,
        paperSummary: `${config.paperFormat} · ${config.pagesPerSheet} pág/hoja · ${config.printerName}`,
        orientation: config.orientation,
        marginsMm: adaptedPages[0].marginsMm,
        status: 'Enviado',
        pages: records,
        notes: `${config.printerName} · ${config.colorMode === 'grayscale' ? 'Escala de grises' : 'Color'} · Calidad ${config.quality} · ${config.duplex === 'double' ? 'Doble cara' : 'Una cara'}`,
      };

      setActiveJob(job);

      if (config.printerName === 'Guardar como PDF (Print App)') {
        const pdfBytes = await buildCurrentPdfBytes();
        const safeName =
          project.name
            .trim()
            .replace(/[^\w\d\-áéíóúÁÉÍÓÚñÑ\s]/g, '')
            .replace(/\s+/g, '_') || 'PrintApp_Documento';
        await saveBlobToUserDevice(
          new Blob([pdfBytes.slice()], { type: 'application/pdf' }),
          `${safeName}.pdf`,
          [{ name: 'Documento PDF', extensions: ['pdf'] }]
        );
        await onSavePrintJob({
          ...job,
          status: 'Preparado',
          updatedAt: Date.now(),
          notes: 'PDF exportado y guardado desde el Centro de Impresión.',
        });
        setNotificationToast({
          title: 'PDF generado correctamente',
          message: `Se guardó "${safeName}.pdf" con tu configuración de impresión.`,
          detail: 'Registro guardado en el historial de trabajos.',
          canComplete: true,
        });
      } else {
        const platformInfo = getPlatformEnvironmentInfo();
        const firstAdapted = adaptedPages[0];
        const uniformSize = adaptedPages.every(
          (p) =>
            Math.abs(p.widthMm - firstAdapted.widthMm) < 0.8 &&
            Math.abs(p.heightMm - firstAdapted.heightMm) < 0.8
        );

        let printResult: { usedNativeBridge: boolean; printedDirectly?: boolean };
        if (
          platformInfo.runtime === 'web' &&
          config.pagesPerSheet === 1 &&
          uniformSize
        ) {
          printResult = await triggerFastDirectDomPrint({
            project,
            pages: adaptedPages,
            copies: config.copies,
            collate: config.collate,
            colorMode: config.colorMode,
            orientation: config.orientation,
            paperFormat: config.paperFormat,
            duplex: config.duplex,
            quality: config.quality,
            iframeElement: iframeRef.current,
          });
        } else {
          const pdfBytes = await buildCurrentPdfBytes(platformInfo.runtime === 'electron');
          printResult = await triggerPlatformPdfPrint({
            iframeElement: iframeRef.current,
            iframeWindow: iframeRef.current?.contentWindow,
            pdfBytes,
            jobTitle: project.name,
            printOptions: {
              printerName: config.printerName,
              copies: config.copies,
              collate: config.collate,
              orientation: config.orientation,
              paperFormat: config.paperFormat,
              // Only force a single physical media size when every selected page
              // has the same dimensions. Mixed-size PDFs keep their individual page boxes.
              pageWidthMm: uniformSize ? physicalSheetWMm : undefined,
              pageHeightMm: uniformSize ? physicalSheetHMm : undefined,
              uniformPageSize: uniformSize,
              duplex: config.duplex,
              colorMode: config.colorMode,
              quality: config.quality,
            },
          });
        }

        if (printResult.printedDirectly) {
          await onSavePrintJob({
            ...job,
            status: 'Enviado',
            updatedAt: Date.now(),
            notes: 'Enviado por el motor nativo PDFium a la cola de Windows: ' + config.printerName + '.',
          });
          onBackToEditor();
          return;
        }

        await onSavePrintJob({
          ...job,
          status: 'Enviado',
          updatedAt: Date.now(),
          notes: 'Trabajo enviado al sistema de impresión desde Print App.',
        });
        setNotificationToast({
          title: 'Trabajo enviado al sistema',
          message: `"${project.name}" preparado (${config.copies} ${config.copies === 1 ? 'copia' : 'copias'}).`,
          detail: 'El navegador gestiona el envío final a tu impresora física.',
          canComplete: true,
        });
      }
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : 'No se pudo preparar la impresión del documento.'
      );
    } finally {
      setIsPrinting(false);
    }
  };

  const handleExportConfiguredPdf = async () => {
    if (adaptedPages.length === 0 || isExporting) return;
    setIsExporting(true);
    setErrorMsg(null);
    try {
      const pdfBytes = await buildCurrentPdfBytes();
      const safeName =
        project.name
          .trim()
          .replace(/[^\w\d\-áéíóúÁÉÍÓÚñÑ\s]/g, '')
          .replace(/\s+/g, '_') || 'PrintApp_Documento';
      await saveBlobToUserDevice(
        new Blob([pdfBytes.slice()], { type: 'application/pdf' }),
        `${safeName}.pdf`,
        [{ name: 'Documento PDF', extensions: ['pdf'] }]
      );
      setNotificationToast({
        title: 'Exportación PDF completada',
        message: `"${safeName}.pdf" guardado en tu dispositivo.`,
        detail: `${adaptedPages.length} página(s) · ${config.paperFormat} ${config.orientation}.`,
        canComplete: false,
      });
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'No se pudo exportar el PDF.'
      );
    } finally {
      setIsExporting(false);
    }
  };

  const handleConfirmCompleted = async () => {
    if (!activeJob) return;
    await onSavePrintJob({
      ...activeJob,
      status: 'Completado',
      updatedAt: Date.now(),
      notes: 'Impresión confirmada por el usuario.',
    });
    setNotificationToast(null);
    onBackToEditor();
  };

  const navItems: Array<{
    id: string;
    label: string;
    icon: React.FC<{ className?: string }>;
    active?: boolean;
    onClick: () => void;
    dividerBefore?: boolean;
  }> = [
    { id: 'home', label: 'Inicio', icon: ArrowLeft, onClick: onBackToEditor },
    { id: 'new', label: 'Nuevo', icon: FilePlus2, onClick: onCreateNewProject },
    { id: 'open', label: 'Abrir', icon: FolderOpen, onClick: onOpenProjects },
    {
      id: 'addons',
      label: 'Complementos',
      icon: Puzzle,
      onClick: onOpenComplements,
      dividerBefore: true,
    },
    {
      id: 'info',
      label: 'Información',
      icon: Info,
      onClick: () => setDocInfoOpen(true),
    },
    {
      id: 'save',
      label: 'Guardar',
      icon: Save,
      onClick: async () => {
        await onSaveProjectNow();
        setNotificationToast({
          title: 'Proyecto guardado',
          message: `"${project.name}" actualizado en almacenamiento local.`,
          detail: 'Tu documento original permanece intacto.',
          canComplete: false,
        });
      },
    },
    {
      id: 'save-as',
      label: 'Guardar como',
      icon: Download,
      onClick: handleExportConfiguredPdf,
    },
    { id: 'history', label: 'Historial', icon: History, onClick: onOpenQueue },
    {
      id: 'print',
      label: 'Imprimir',
      icon: Printer,
      active: true,
      onClick: () => {},
      dividerBefore: true,
    },
    {
      id: 'share',
      label: 'Compartir',
      icon: Share2,
      onClick: handleExportConfiguredPdf,
    },
    {
      id: 'export',
      label: 'Exportar',
      icon: Download,
      onClick: handleExportConfiguredPdf,
    },
    {
      id: 'close',
      label: 'Cerrar',
      icon: X,
      onClick: onBackToEditor,
      dividerBefore: true,
    },
  ];

  return (
    <div className="flex-1 flex flex-col min-h-0 layco-shell-bg text-slate-900 dark:text-slate-100 select-none overflow-hidden">
      <iframe
        ref={iframeRef}
        className="fixed -left-[9999px] top-0 w-[2px] h-[2px] opacity-0 pointer-events-none border-0"
        title="Print App Dispatch"
      />

      {/* Print Center Top Bar */}
      <header className="h-12 layco-header-grad border-b border-[var(--layco-border)] px-4 flex items-center justify-between gap-4 shrink-0">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={onBackToEditor}
            className="h-8 px-2.5 rounded-lg layco-neutral-btn layco-accent-text flex items-center gap-1.5 text-xs font-medium cursor-pointer shrink-0 whitespace-nowrap"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Volver al editor</span>
          </button>
          <div className="h-5 w-px bg-[var(--layco-border)] shrink-0" />
          <div className="flex items-center gap-2 min-w-0">
            <PrintAppBrandLogo size={26} />
            <span className="text-xs font-bold text-slate-900 dark:text-white whitespace-nowrap">
              Print App
            </span>
            <span className="text-slate-400 dark:text-zinc-600">|</span>
            <span className="text-xs font-medium text-slate-600 dark:text-zinc-300 truncate">
              {project.name} — Centro de Impresión
            </span>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {firstSheetPage && (
            <span className="hidden sm:inline text-[11px] font-mono text-slate-500 dark:text-zinc-400 tabular-nums whitespace-nowrap">
              {firstSheetPage.paperPreset} · {Math.round(firstSheetPage.widthMm)}×{Math.round(firstSheetPage.heightMm)} mm
            </span>
          )}
          <button
            type="button"
            onClick={handleExportConfiguredPdf}
            disabled={isExporting}
            className="h-8 px-3 rounded-lg layco-neutral-btn text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50 whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5 layco-accent-text" />
            <span>{isExporting ? 'Generando...' : 'Exportar PDF'}</span>
          </button>
        </div>
      </header>

      {errorMsg && (
        <div className="bg-red-50 dark:bg-red-950/60 border-b border-red-200 dark:border-red-900 px-4 py-2 text-xs text-red-700 dark:text-red-200 flex items-center justify-between">
          <span>{errorMsg}</span>
          <button
            type="button"
            onClick={() => setErrorMsg(null)}
            className="p-1 cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Main 3-Column Print Center Body */}
      <div className="flex-1 flex min-h-0 overflow-hidden">
        {/* 1. LEFT BACKSTAGE NAVIGATION RAIL */}
        <aside className="w-48 layco-panel border-r border-[var(--layco-border)] py-3 px-2.5 flex flex-col justify-between overflow-y-auto shrink-0">
          <div className="space-y-0.5">
            {navItems.map((item) => {
              const Icon = item.icon;
              return (
                <React.Fragment key={item.id}>
                  {item.dividerBefore && (
                    <div className="my-2 border-t border-[var(--layco-border)]" />
                  )}
                  <button
                    type="button"
                    onClick={item.onClick}
                    className={`w-full px-3 py-2 rounded-xl text-xs flex items-center gap-2.5 transition-colors cursor-pointer ${
                      item.active
                        ? 'layco-pill-active font-semibold'
                        : 'text-slate-600 dark:text-zinc-300 border border-transparent hover:bg-black/5 dark:hover:bg-white/5 hover:border-[var(--layco-border)]'
                    }`}
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                    <span className="truncate">{item.label}</span>
                  </button>
                </React.Fragment>
              );
            })}
          </div>

          <div className="px-3 pt-4 text-[10px] text-slate-500 dark:text-zinc-500">
            Print App · Centro nativo
          </div>
        </aside>

        {/* 2. CENTER CONFIGURATION COLUMN */}
        <section className="w-[348px] layco-panel border-r border-[var(--layco-border)] p-5 overflow-y-auto shrink-0 flex flex-col justify-between gap-4">
          <div className="space-y-4">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-xl layco-accent-soft-bg layco-accent-text flex items-center justify-center">
                <Printer className="w-4 h-4" />
              </div>
              <div>
                <h1 className="text-lg font-bold text-slate-900 dark:text-white leading-tight">
                  Imprimir
                </h1>
                <p className="text-[11px] text-slate-500 dark:text-zinc-400">
                  Ajustes rápidos para esta salida
                </p>
              </div>
            </div>

            {/* Primary Print Button + Copies */}
            <div className="flex items-center gap-3.5 pt-1">
              <button
                type="button"
                disabled={isPrinting || adaptedPages.length === 0}
                onClick={handleTriggerPrint}
                className="w-24 h-24 rounded-2xl layco-accent-btn flex flex-col items-center justify-center gap-1.5 cursor-pointer transition-all disabled:opacity-50 shrink-0"
              >
                <Printer className="w-6 h-6" />
                <span className="text-xs font-semibold">
                  {isPrinting ? 'Preparando' : 'Imprimir'}
                </span>
              </button>

              <div className="flex-1 space-y-1.5">
                <label className="text-xs font-medium text-slate-700 dark:text-slate-300 block">
                  Copias
                </label>
                <div className="flex items-center border border-[#DDD6FE] dark:border-slate-700 rounded-xl bg-[#FAF9FE] dark:bg-slate-800 overflow-hidden w-28 h-9">
                  <input
                    type="number"
                    min="1"
                    max="99"
                    value={config.copies}
                    onChange={(e) =>
                      setConfig((c) => ({
                        ...c,
                        copies: Math.max(1, Math.min(99, parseInt(e.target.value, 10) || 1)),
                      }))
                    }
                    className="w-16 h-full text-xs font-mono tabular-nums text-center bg-transparent outline-hidden"
                  />
                  <div className="flex flex-col border-l border-[#DDD6FE] dark:border-slate-700 h-full w-12">
                    <button
                      type="button"
                      onClick={() =>
                        setConfig((c) => ({
                          ...c,
                          copies: Math.min(99, c.copies + 1),
                        }))
                      }
                      className="flex-1 hover:bg-[#EDE9FE] dark:hover:bg-slate-700 flex items-center justify-center cursor-pointer"
                    >
                      <Plus className="w-3 h-3" />
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setConfig((c) => ({
                          ...c,
                          copies: Math.max(1, c.copies - 1),
                        }))
                      }
                      className="flex-1 hover:bg-[#EDE9FE] dark:hover:bg-slate-700 flex items-center justify-center border-t border-[#DDD6FE] dark:border-slate-700 cursor-pointer"
                    >
                      <Minus className="w-3 h-3" />
                    </button>
                  </div>
                </div>
              </div>
            </div>

            {/* 1-Click Quick Print Presets */}
            <div className="space-y-1.5">
              <span className="text-[11px] font-medium text-slate-500 dark:text-zinc-400 block">
                Atajos rápidos
              </span>
              <div className="grid grid-cols-3 gap-1.5">
                {[
                  {
                    label: 'Original 1:1',
                    active: config.paperFormat === 'Original' && config.colorMode === 'color',
                    onClick: () =>
                      setConfig((c) => ({
                        ...c,
                        paperFormat: 'Original',
                        marginPreset: 'original',
                        colorMode: 'color',
                        quality: 'high',
                      })),
                  },
                  {
                    label: 'Carta B/N',
                    active: config.paperFormat === 'Carta' && config.colorMode === 'grayscale',
                    onClick: () =>
                      setConfig((c) => ({
                        ...c,
                        paperFormat: 'Carta',
                        marginPreset: 'original',
                        colorMode: 'grayscale',
                        quality: 'normal',
                      })),
                  },
                  {
                    label: 'Carta Color',
                    active: config.paperFormat === 'Carta' && config.colorMode === 'color',
                    onClick: () =>
                      setConfig((c) => ({
                        ...c,
                        paperFormat: 'Carta',
                        marginPreset: 'original',
                        colorMode: 'color',
                        quality: 'high',
                      })),
                  },
                ].map((presetBtn) => (
                  <button
                    key={presetBtn.label}
                    type="button"
                    onClick={presetBtn.onClick}
                    className={`h-8 px-2 rounded-lg text-[10.5px] font-semibold transition cursor-pointer whitespace-nowrap ${
                      presetBtn.active ? 'layco-pill-active' : 'layco-neutral-btn'
                    }`}
                  >
                    {presetBtn.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Impresora */}
            <div className="space-y-1.5 pt-2 border-t border-[#F3F0FA] dark:border-slate-800">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                  Destino de impresión
                </span>
                <span
                  title="Print App usa su motor nativo PDFium y la cola de impresión de Windows para enviar el trabajo a la impresora seleccionada."
                  className="text-slate-400 hover:text-[#6D28D9]"
                >
                  <Info className="w-3.5 h-3.5" />
                </span>
              </div>

              <div className="border border-[#DDD6FE] dark:border-slate-700 rounded-xl bg-[#FAF9FE] dark:bg-slate-800 p-2.5 flex items-center gap-2.5">
                <Printer className="w-5 h-5 text-[#6D28D9] shrink-0" />
                <div className="flex-1 min-w-0">
                  <select
                    value={config.printerName}
                    onChange={(e) => setConfig((c) => ({ ...c, printerName: e.target.value }))}
                    className="w-full bg-transparent text-xs font-semibold text-slate-800 dark:text-slate-100 outline-hidden cursor-pointer truncate"
                  >
                    {(!window.printAppDesktop?.isElectron || installedPrinters.length === 0) && (
                      <option value="Impresora del sistema (Diálogo SO)">Impresora del sistema</option>
                    )}
                    {installedPrinters.map((printer) => (
                      <option key={printer.name} value={printer.name}>
                        {printer.name}{printer.isDefault ? ' · Predeterminada' : ''}
                      </option>
                    ))}
                    <option value="Guardar como PDF (Print App)">Guardar como PDF (Print App)</option>
                  </select>
                  <p className="text-[10px] text-slate-500 dark:text-slate-400 truncate">
                    {config.printerName === 'Guardar como PDF (Print App)'
                      ? 'Descarga archivo PDF listo para enviar'
                      : installedPrinters.length > 0
                        ? 'Motor nativo PDFium · Cola de impresión de Windows'
                        : printerDiscoveryMessage || 'Buscando impresoras instaladas…'}
                  </p>
                </div>
                <ChevronDown className="w-4 h-4 text-slate-400 shrink-0" />
              </div>

              <button
                type="button"
                onClick={() => setPrinterPropsOpen(true)}
                className="text-[11px] font-medium text-[#6D28D9] dark:text-violet-300 hover:underline cursor-pointer"
              >
                Propiedades de impresora (calidad y color)
              </button>
            </div>

            {/* Configuración */}
            <div className="space-y-2 pt-3 border-t border-[#F3F0FA] dark:border-slate-800">
              <span className="text-xs font-semibold text-slate-800 dark:text-slate-200 block">
                Configuración
              </span>

              {/* 1. Scope */}
              <div className="border border-slate-200 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-800 p-2 flex items-center gap-2.5">
                <FileText className="w-4 h-4 text-[#6D28D9] shrink-0" />
                <div className="flex-1 min-w-0">
                  <select
                    value={config.scope}
                    onChange={(e) =>
                      setConfig((c) => ({
                        ...c,
                        scope: e.target.value as PrintScopeMode,
                      }))
                    }
                    className="w-full bg-transparent text-xs font-medium outline-hidden cursor-pointer"
                  >
                    <option value="all">Imprimir todas las páginas</option>
                    <option value="current">Imprimir página actual</option>
                    <option value="range">Intervalo personalizado</option>
                    <option value="selection">Páginas marcadas</option>
                  </select>
                  <p className="text-[10px] text-slate-400 truncate">
                    {adaptedPages.length} de {project.pages.length} página(s)
                  </p>
                </div>
                <ChevronDown className="w-3.5 h-3.5 text-slate-400 shrink-0" />
              </div>

              {/* 2. Page Range Input */}
              <div className="flex items-center gap-2">
                <span className="text-xs text-slate-600 dark:text-slate-400 shrink-0">
                  Páginas:
                </span>
                <input
                  type="text"
                  placeholder="ej. 1-3, 5"
                  value={config.pageRange}
                  onChange={(e) => {
                    const val = e.target.value;
                    setConfig((c) => ({
                      ...c,
                      pageRange: val,
                      scope: val.trim() ? 'range' : c.scope === 'range' ? 'all' : c.scope,
                    }));
                  }}
                  className="flex-1 h-8 px-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-mono"
                />
                <span
                  title="Indica páginas o rangos separados por comas (ej. 1-2, 4)"
                  className="text-slate-400 hover:text-[#6D28D9]"
                >
                  <Info className="w-3.5 h-3.5" />
                </span>
              </div>

              {/* 3. Duplex */}
              <div className="border border-slate-200 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-800 p-2 flex items-center gap-2.5">
                <Square className="w-4 h-4 text-[#6D28D9] shrink-0" />
                <div className="flex-1 min-w-0">
                  <select
                    value={config.duplex}
                    onChange={(e) =>
                      setConfig((c) => ({
                        ...c,
                        duplex: e.target.value as 'single' | 'double',
                      }))
                    }
                    className="w-full bg-transparent text-xs font-medium outline-hidden cursor-pointer"
                  >
                    <option value="single">Imprimir a una cara</option>
                    <option value="double">Imprimir a doble cara</option>
                  </select>
                  <p className="text-[10px] text-slate-400 truncate">
                    {config.duplex === 'single'
                      ? 'Solo una cara por hoja'
                      : 'Sugerencia doble cara al navegador'}
                  </p>
                </div>
                <ChevronDown className="w-3.5 h-3.5 text-slate-400 shrink-0" />
              </div>

              {/* 4. Collate */}
              <div className="border border-slate-200 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-800 p-2 flex items-center gap-2.5">
                <Copy className="w-4 h-4 text-[#6D28D9] shrink-0" />
                <div className="flex-1 min-w-0">
                  <select
                    value={config.collate ? 'collate' : 'nocollate'}
                    onChange={(e) =>
                      setConfig((c) => ({
                        ...c,
                        collate: e.target.value === 'collate',
                      }))
                    }
                    className="w-full bg-transparent text-xs font-medium outline-hidden cursor-pointer"
                  >
                    <option value="collate">Intercaladas</option>
                    <option value="nocollate">Sin intercalar</option>
                  </select>
                  <p className="text-[10px] text-slate-400 font-mono">
                    {config.collate ? '1;2;3   1;2;3' : '1;1   2;2   3;3'}
                  </p>
                </div>
                <ChevronDown className="w-3.5 h-3.5 text-slate-400 shrink-0" />
              </div>

              {/* 5. Orientation */}
              <div className="border border-slate-200 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-800 p-2 flex items-center gap-2.5">
                <div className="w-4 h-4 flex items-center justify-center text-[#6D28D9] shrink-0">
                  <div
                    className={`border-2 border-current rounded-xs ${
                      config.orientation === 'vertical' ? 'w-3 h-4' : 'w-4 h-3'
                    }`}
                  />
                </div>
                <div className="flex-1 min-w-0">
                  <select
                    value={config.orientation}
                    onChange={(e) =>
                      setConfig((c) => ({
                        ...c,
                        orientation: e.target.value as 'vertical' | 'horizontal',
                      }))
                    }
                    className="w-full bg-transparent text-xs font-medium outline-hidden cursor-pointer"
                  >
                    <option value="vertical">Orientación vertical</option>
                    <option value="horizontal">Orientación horizontal</option>
                  </select>
                  <p className="text-[10px] text-slate-400">
                    {config.orientation === 'vertical'
                      ? 'Hoja vertical estándar'
                      : 'Hoja horizontal apaisada'}
                  </p>
                </div>
                <ChevronDown className="w-3.5 h-3.5 text-slate-400 shrink-0" />
              </div>

              {/* 6. Paper Format */}
              <div className="border border-slate-200 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-800 p-2 flex items-center gap-2.5">
                <div className="w-4 h-4 border border-[#6D28D9] text-[#6D28D9] rounded-xs flex items-center justify-center text-[8px] font-bold shrink-0">
                  {config.paperFormat[0]}
                </div>
                <div className="flex-1 min-w-0">
                  <select
                    value={config.paperFormat}
                    onChange={(e) =>
                      setConfig((c) => ({
                        ...c,
                        paperFormat: e.target.value as PrintCenterConfig['paperFormat'],
                      }))
                    }
                    className="w-full bg-transparent text-xs font-medium outline-hidden cursor-pointer"
                  >
                    {(
                      Object.keys(PAPER_FORMAT_META) as PrintCenterConfig['paperFormat'][]
                    ).map((fmt) => (
                      <option key={fmt} value={fmt}>
                        {PAPER_FORMAT_META[fmt].label}
                      </option>
                    ))}
                  </select>
                  <p className="text-[10px] text-slate-400">
                    {PAPER_FORMAT_META[config.paperFormat].sub}
                  </p>
                </div>
                <ChevronDown className="w-3.5 h-3.5 text-slate-400 shrink-0" />
              </div>

              {/* 7. Margins */}
              <div className="border border-slate-200 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-800 p-2 flex items-center gap-2.5">
                <Layers className="w-4 h-4 text-[#6D28D9] shrink-0" />
                <div className="flex-1 min-w-0">
                  <select
                    value={config.marginPreset}
                    onChange={(e) =>
                      setConfig((c) => ({
                        ...c,
                        marginPreset: e.target.value as PrintMarginPreset,
                      }))
                    }
                    className="w-full bg-transparent text-xs font-medium outline-hidden cursor-pointer"
                  >
                    {(Object.keys(MARGIN_META) as PrintMarginPreset[]).map((m) => (
                      <option key={m} value={m}>
                        {MARGIN_META[m].label}
                      </option>
                    ))}
                  </select>
                  <p className="text-[10px] text-slate-400">
                    {MARGIN_META[config.marginPreset].sub}
                  </p>
                </div>
                <ChevronDown className="w-3.5 h-3.5 text-slate-400 shrink-0" />
              </div>

              {/* 8. Pages per sheet */}
              <div className="border border-slate-200 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-800 p-2 flex items-center gap-2.5">
                <div className="w-4 h-4 border border-[#6D28D9] text-[#6D28D9] rounded-xs flex items-center justify-center text-[9px] font-mono font-bold shrink-0">
                  {config.pagesPerSheet}
                </div>
                <div className="flex-1 min-w-0">
                  <select
                    value={config.pagesPerSheet}
                    onChange={(e) =>
                      setConfig((c) => ({
                        ...c,
                        pagesPerSheet: Number(e.target.value) as 1 | 2 | 4,
                      }))
                    }
                    className="w-full bg-transparent text-xs font-medium outline-hidden cursor-pointer"
                  >
                    <option value={1}>1 página por hoja</option>
                    <option value={2}>2 páginas por hoja</option>
                    <option value={4}>4 páginas por hoja</option>
                  </select>
                </div>
                <ChevronDown className="w-3.5 h-3.5 text-slate-400 shrink-0" />
              </div>

              <button
                type="button"
                onClick={() => setPrinterPropsOpen(true)}
                className="text-[11px] font-medium text-[#6D28D9] dark:text-violet-300 hover:underline cursor-pointer pt-1"
              >
                Configurar página y calidad
              </button>
            </div>
          </div>

          <div className="pt-3 border-t border-[#F3F0FA] dark:border-slate-800 flex items-center justify-between text-[11px] text-slate-500">
            <span>
              Hojas de salida: {previewSheets.length}
            </span>
            <span className="font-mono tabular-nums">
              {config.colorMode === 'grayscale' ? 'B/N' : 'Color'} ·{' '}
              {config.quality === 'high' ? '300 DPI' : config.quality}
            </span>
          </div>

          {pricingCalculatorEnabled && adaptedPages.length > 0 && (() => {
            const normCfg = normalizePricingConfig(pricingConfig);
            const quote = calculateDocumentPrice({
              pages: adaptedPages,
              config: normCfg,
              colorMode: config.colorMode,
              copies: config.copies,
              duplex: config.duplex,
              editsCount: priceEditsCount,
              complexityOverride: priceComplexityOverride,
            });
            const scanUnitPrice = normCfg.scannerPrice ?? 20;
            const scanSubtotal = scanCount * scanUnitPrice;
            const finalTotal = quote.grandTotal + scanSubtotal;
            return (
              <div className="mt-3 rounded-2xl border border-[var(--layco-accent-border)] bg-[var(--layco-accent-soft)] p-3.5 space-y-2.5 layco-reveal">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-[11px] font-bold layco-accent-text">
                    <Calculator className="w-3.5 h-3.5" />
                    Total a cobrar
                  </span>
                  <span className="text-base font-bold font-mono tabular-nums text-slate-900 dark:text-white">
                    {formatMoney(finalTotal, quote.currencySymbol)}
                  </span>
                </div>
                <div className="flex items-center justify-between text-[10.5px] text-slate-600 dark:text-zinc-300">
                  <span>
                    {formatMoney(quote.avgPricePerPage, quote.currencySymbol)}/pág prom. ·{' '}
                    {quote.totalPoints >= 0 ? `+${quote.totalPoints}` : quote.totalPoints} pt
                  </span>
                  <span className="font-mono">
                    {quote.pageCount} pág. · {quote.totalImages} img
                  </span>
                </div>
                {quote.summaryLines.length > 0 && (
                  <div className="flex flex-wrap gap-x-2.5 gap-y-0.5 text-[10px] text-slate-600 dark:text-zinc-300 font-mono tabular-nums">
                    {quote.summaryLines.map((ln) => (
                      <span key={ln.label}>
                        {ln.label}: {ln.points >= 0 ? `+${ln.points}` : ln.points} pt
                      </span>
                    ))}
                  </div>
                )}
                <div className="grid grid-cols-2 gap-1.5">
                  <select
                    value={priceComplexityOverride}
                    onChange={(e) =>
                      setPriceComplexityOverride(e.target.value as PricingColorComplexity | 'auto')
                    }
                    className="h-7 px-2 rounded-lg border border-[var(--layco-border)] bg-white/85 dark:bg-[var(--layco-surface)] text-[10.5px] text-slate-800 dark:text-white outline-hidden"
                    title="Complejidad de color"
                  >
                    <option value="auto">Color: auto por pág.</option>
                    <option value="low">Forzar color bajo</option>
                    <option value="medium">Forzar color medio</option>
                    <option value="high">Forzar color alto</option>
                  </select>
                  <div className="flex items-center justify-between px-2 rounded-lg border border-[var(--layco-border)] bg-white/85 dark:bg-[#110C1E] text-[10.5px]">
                    <span className="text-slate-500 dark:text-[#A598C7]">Edits</span>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => setPriceEditsCount((v) => Math.max(0, v - 1))}
                        className="px-1 cursor-pointer font-bold"
                      >
                        −
                      </button>
                      <span className="font-mono font-bold tabular-nums w-4 text-center">
                        {priceEditsCount}
                      </span>
                      <button
                        type="button"
                        onClick={() => setPriceEditsCount((v) => v + 1)}
                        className="px-1 cursor-pointer font-bold"
                      >
                        +
                      </button>
                    </div>
                  </div>
                </div>
                {/* Dedicated Scanner fee button ($20 default) */}
                <div className="flex items-center gap-1.5 pt-1 border-t border-[var(--layco-border)]">
                  <button
                    type="button"
                    onClick={() => setScanCount((v) => v + 1)}
                    className={`flex-1 h-7 px-2.5 rounded-lg text-[10.5px] font-bold flex items-center justify-between gap-1.5 cursor-pointer ${
                      scanCount > 0 ? 'layco-accent-btn' : 'layco-neutral-btn'
                    }`}
                    title={`Cobrar servicio de escáner (${formatMoney(scanUnitPrice, quote.currencySymbol)})`}
                  >
                    <span className="inline-flex items-center gap-1">
                      <ScanLine className="w-3 h-3" />
                      <span>+ Escáner</span>
                    </span>
                    <span className="font-mono tabular-nums">
                      {formatMoney(scanUnitPrice, quote.currencySymbol)}
                    </span>
                  </button>
                  {scanCount > 0 && (
                    <div className="flex items-center gap-0.5 px-1.5 h-7 rounded-lg border border-[var(--layco-border)] bg-white/85 dark:bg-[#110C1E] text-[10.5px]">
                      <button
                        type="button"
                        onClick={() => setScanCount((v) => Math.max(0, v - 1))}
                        className="px-1 cursor-pointer font-bold"
                      >
                        −
                      </button>
                      <span className="font-mono font-bold tabular-nums w-4 text-center">
                        {scanCount}
                      </span>
                      <button
                        type="button"
                        onClick={() => setScanCount(0)}
                        title="Reiniciar escaneos"
                        className="px-0.5 text-slate-400 hover:text-red-500 cursor-pointer"
                      >
                        <RotateCcw className="w-2.5 h-2.5" />
                      </button>
                    </div>
                  )}
                </div>
                {scanCount > 0 && (
                  <div className="flex items-center justify-between text-[10px] text-slate-600 dark:text-zinc-300 font-mono tabular-nums">
                    <span>Impresión: {formatMoney(quote.grandTotal, quote.currencySymbol)}</span>
                    <span>Escáner ({scanCount}): {formatMoney(scanSubtotal, quote.currencySymbol)}</span>
                  </div>
                )}
              </div>
            );
          })()}
        </section>

        {/* 3. RIGHT LIVE DOCUMENT PREVIEW */}
        <main className="flex-1 layco-shell-bg flex flex-col items-center justify-between relative overflow-hidden p-5">
          <div
            ref={previewViewportRef}
            className="flex-1 w-full flex items-center justify-center overflow-auto p-4"
          >
            {currentSheetPages.length > 0 ? (
              <div
                className="bg-white shadow-[0_12px_40px_rgba(15,23,42,0.12)] ring-1 ring-slate-200/80 relative transition-all duration-150 rounded-xs overflow-hidden"
                style={{
                  width: `${previewSheetPxW}px`,
                  height: `${previewSheetPxH}px`,
                  minWidth: `${previewSheetPxW}px`,
                  minHeight: `${previewSheetPxH}px`,
                }}
              >
                {config.pagesPerSheet === 1 ? (
                  <PageSheetRenderer
                    project={project}
                    pageIndex={project.pages.findIndex((p) => p.id === currentSheetPages[0].id)}
                    page={currentSheetPages[0]}
                    widthPx={previewSheetPxW}
                    heightPx={previewSheetPxH}
                    showMarginGuides={true}
                    grayscale={config.colorMode === 'grayscale'}
                    assetUrlsOverride={assetUrls}
                  />
                ) : (
                  <div
                    className={`w-full h-full grid gap-3 p-3 bg-white ${
                      config.pagesPerSheet === 2
                        ? 'grid-cols-2 grid-rows-1'
                        : 'grid-cols-2 grid-rows-2'
                    }`}
                  >
                    {currentSheetPages.map((pg) => {
                      const cols = 2;
                      const rows = config.pagesPerSheet === 2 ? 1 : 2;
                      const cellMaxW = (previewSheetPxW - 36) / cols;
                      const cellMaxH = (previewSheetPxH - 36) / rows;
                      const scale = Math.min(cellMaxW / pg.widthMm, cellMaxH / pg.heightMm);
                      const subW = Math.round(pg.widthMm * scale);
                      const subH = Math.round(pg.heightMm * scale);
                      return (
                        <div
                          key={pg.id}
                          className="flex items-center justify-center border border-slate-200/80 bg-white overflow-hidden"
                        >
                          <PageSheetRenderer
                            project={project}
                            pageIndex={project.pages.findIndex((p) => p.id === pg.id)}
                            page={pg}
                            widthPx={subW}
                            heightPx={subH}
                            showMarginGuides={true}
                            grayscale={config.colorMode === 'grayscale'}
                            assetUrlsOverride={assetUrls}
                          />
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            ) : (
              <div className="text-center text-slate-400 text-xs">
                No hay páginas que coincidan con el intervalo seleccionado.
              </div>
            )}
          </div>

          {/* Floating Bottom Preview Navigation Bar */}
          <div className="w-full max-w-lg h-10 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md rounded-full shadow-lg border border-[#EDE9FE] dark:border-slate-800 px-4 flex items-center justify-between text-xs text-slate-700 dark:text-slate-300 z-20 shrink-0">
            <div className="flex items-center gap-2 font-medium">
              <button
                type="button"
                onClick={() => setActiveSheetIndex((i) => Math.max(0, i - 1))}
                disabled={activeSheetIndex === 0}
                className="p-1 rounded-md hover:bg-[#F5F3FF] dark:hover:bg-slate-800 disabled:opacity-30 cursor-pointer"
                title="Hoja anterior"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <div className="flex items-center gap-1.5 font-mono tabular-nums">
                <span className="px-2 py-0.5 rounded border border-slate-200 dark:border-slate-700 bg-[#FAF9FE] dark:bg-slate-800">
                  {previewSheets.length > 0 ? activeSheetIndex + 1 : 0}
                </span>
                <span>de {previewSheets.length || 1}</span>
              </div>
              <button
                type="button"
                onClick={() =>
                  setActiveSheetIndex((i) =>
                    Math.min(Math.max(0, previewSheets.length - 1), i + 1)
                  )
                }
                disabled={activeSheetIndex >= previewSheets.length - 1}
                className="p-1 rounded-md hover:bg-[#F5F3FF] dark:hover:bg-slate-800 disabled:opacity-30 cursor-pointer"
                title="Hoja siguiente"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setPreviewZoom((z) => Math.max(30, z - 10))}
                className="p-1 rounded hover:bg-[#F5F3FF] dark:hover:bg-slate-800 cursor-pointer"
              >
                <Minus className="w-3.5 h-3.5" />
              </button>
              <input
                type="range"
                min="30"
                max="200"
                value={previewZoom}
                onChange={(e) => setPreviewZoom(parseInt(e.target.value, 10))}
                className="w-24 accent-[#6D28D9] cursor-pointer"
              />
              <button
                type="button"
                onClick={() => setPreviewZoom((z) => Math.min(200, z + 10))}
                className="p-1 rounded hover:bg-[#F5F3FF] dark:hover:bg-slate-800 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
              </button>
              <span className="font-mono tabular-nums w-10 text-right text-[11px]">
                {previewZoom}%
              </span>
              <button
                type="button"
                onClick={() => setPreviewZoom(85)}
                title="Ajustar vista"
                className="p-1 rounded hover:bg-[#F5F3FF] dark:hover:bg-slate-800 cursor-pointer"
              >
                <Maximize2 className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {/* Native Print App Toast */}
          {notificationToast && (
            <div className="absolute bottom-16 right-6 z-40 w-80 bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-[#DDD6FE] dark:border-slate-700 p-4 space-y-2.5">
              <div className="flex items-center justify-between border-b border-[#F3F0FA] dark:border-slate-800 pb-2">
                <div className="flex items-center gap-2 text-xs font-bold text-[#6D28D9]">
                  <Printer className="w-4 h-4" />
                  <span>{notificationToast.title}</span>
                </div>
                <button
                  type="button"
                  onClick={() => setNotificationToast(null)}
                  className="p-0.5 rounded hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
              <div>
                <p className="text-xs font-semibold text-slate-900 dark:text-white">
                  {notificationToast.message}
                </p>
                <p className="text-[11px] text-slate-500 mt-0.5 leading-relaxed">
                  {notificationToast.detail}
                </p>
              </div>
              <div className="flex gap-2 pt-1">
                {notificationToast.canComplete && (
                  <button
                    type="button"
                    onClick={handleConfirmCompleted}
                    className="flex-1 h-8 rounded-xl layco-accent-btn text-[11px] font-semibold inline-flex items-center justify-center gap-1 cursor-pointer"
                  >
                    <Check className="w-3.5 h-3.5" />
                    <span>Marcar completado</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setNotificationToast(null)}
                  className="px-3 h-8 rounded-xl border border-slate-200 dark:border-slate-700 text-[11px] font-medium hover:bg-slate-50 cursor-pointer"
                >
                  Cerrar
                </button>
              </div>
            </div>
          )}
        </main>
      </div>

      {/* Printer Properties & Page Setup Modal */}
      {printerPropsOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-[2px] flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 border border-[#DDD6FE] dark:border-slate-700 rounded-2xl shadow-2xl w-full max-w-md p-5 space-y-4">
            <div className="flex items-center justify-between border-b border-[#F3F0FA] dark:border-slate-800 pb-3">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <Sliders className="w-4 h-4 text-[#6D28D9]" />
                <span>Propiedades de impresión y calidad</span>
              </h3>
              <button
                type="button"
                onClick={() => setPrinterPropsOpen(false)}
                className="p-1 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div>
                <label className="font-semibold text-slate-700 dark:text-slate-200 block mb-1">
                  Resolución de salida
                </label>
                <select
                  value={config.quality}
                  onChange={(e) =>
                    setConfig((c) => ({
                      ...c,
                      quality: e.target.value as 'draft' | 'normal' | 'high',
                    }))
                  }
                  className="w-full h-9 px-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800"
                >
                  <option value="high">Alta (300 DPI · Recomendado)</option>
                  <option value="normal">Estándar (200 DPI)</option>
                  <option value="draft">Borrador rápido</option>
                </select>
              </div>

              <div>
                <label className="font-semibold text-slate-700 dark:text-slate-200 block mb-1">
                  Modo de color
                </label>
                <select
                  value={config.colorMode}
                  onChange={(e) =>
                    setConfig((c) => ({
                      ...c,
                      colorMode: e.target.value as 'color' | 'grayscale',
                    }))
                  }
                  className="w-full h-9 px-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800"
                >
                  <option value="color">Color completo</option>
                  <option value="grayscale">Escala de grises (Blanco y negro)</option>
                </select>
              </div>

              <div className="p-3 rounded-xl bg-[#FAF9FE] dark:bg-slate-800 border border-[#EDE9FE] dark:border-slate-700 text-[11px] text-slate-600 dark:text-slate-300 leading-relaxed">
                Los ajustes de papel, orientación, márgenes y escala de grises aplicados en este Centro de Impresión solo afectan a la copia impresa o PDF exportado; tu documento en el editor se mantiene intacto.
              </div>
            </div>

            <div className="pt-2 flex justify-end">
              <button
                type="button"
                onClick={() => setPrinterPropsOpen(false)}
                className="h-9 px-4 rounded-xl layco-accent-btn text-xs font-semibold cursor-pointer"
              >
                Aplicar configuración
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Document Info Modal */}
      {docInfoOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-[2px] flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 border border-[#DDD6FE] dark:border-slate-700 rounded-2xl shadow-2xl w-full max-w-sm p-5 space-y-3 text-xs">
            <div className="flex items-center justify-between border-b border-[#F3F0FA] dark:border-slate-800 pb-2.5">
              <h3 className="text-sm font-bold flex items-center gap-2">
                <Info className="w-4 h-4 text-[#6D28D9]" />
                <span>Información del documento</span>
              </h3>
              <button
                type="button"
                onClick={() => setDocInfoOpen(false)}
                className="p-1 rounded-lg hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="space-y-2 text-slate-600 dark:text-slate-300">
              <p>
                <span className="font-semibold">Nombre:</span> {project.name}
              </p>
              <p>
                <span className="font-semibold">Total de páginas:</span>{' '}
                {project.pages.length}
              </p>
              <p>
                <span className="font-semibold">Formato de salida:</span>{' '}
                {config.paperFormat} · {config.orientation}
              </p>
              <p>
                <span className="font-semibold">Última actualización:</span>{' '}
                {new Date(project.updatedAt).toLocaleString()}
              </p>
            </div>
            <div className="pt-2 flex justify-end">
              <button
                type="button"
                onClick={() => setDocInfoOpen(false)}
                className="h-8 px-4 rounded-xl layco-accent-btn font-semibold cursor-pointer"
              >
                Cerrar
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
