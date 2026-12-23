import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import * as pdfjsLib from 'pdfjs-dist';
import pdfWorkerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
import {
  AlertTriangle,
  Camera,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  ClipboardPaste,
  CreditCard,
  ExternalLink,
  FileImage,
  FlipHorizontal2,
  FolderOpen,
  FolderUp,
  ImagePlus,
  Loader2,
  MonitorSmartphone,
  Printer,
  RefreshCw,
  RotateCw,
  ScanLine,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Upload,
  Wand2,
  X,
} from 'lucide-react';
import {
  checkPlatformScannerConnection,
  getPlatformEnvironmentInfo,
  listPlatformRecentScans,
  listPlatformScanners,
  openPlatformWindowsScan,
  readPlatformClipboardImages,
  readPlatformRecentScanFile,
  scanPlatformDocument,
  type RecentScanFileEntry,
  type ScannerConnectionCheckResult,
  type ScannerDeviceInfo,
} from '../lib/platformAdapter';
import { formatMoney } from '../lib/pricingCalculator';
import type { PaperPresetId } from '../types/print';

if (typeof window !== 'undefined' && pdfjsLib.GlobalWorkerOptions) {
  pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorkerUrl;
}

export interface ScannerCommitOptions {
  paperPreset: PaperPresetId;
  colorMode: 'color' | 'grayscale';
  saveAssetBackup: boolean;
  addScanCharge: boolean;
}

interface ScannerModalProps {
  open: boolean;
  onClose: () => void;
  hasActiveProject: boolean;
  currencySymbol?: string;
  scannerPrice?: number;
  pricingCalculatorEnabled?: boolean;
  onEditAsImage: (file: File, options: ScannerCommitOptions) => Promise<void> | void;
  onPrintDirect: (file: File, options: ScannerCommitOptions) => Promise<void> | void;
  onSaveAssetOnly: (file: File) => Promise<void> | void;
  onAddScanToCalculator?: (count: number) => void;
}

type SourceTab = 'wia' | 'camera' | 'file';
type ScanTonePreset = 'document' | 'photo' | 'bw-copy' | 'original';

interface IntegrityCheck {
  widthPx: number;
  heightPx: number;
  looksBlank: boolean;
  meanLuma: number;
  stdDevLuma: number;
  passed: boolean;
  message: string;
}

interface WatchDirEntryHandle {
  kind: 'file' | 'directory';
  name: string;
  getFile?: () => Promise<File>;
}

interface WatchDirHandle {
  name: string;
  values: () => AsyncIterable<WatchDirEntryHandle>;
}

const DRIVER_BADGE_LABELS: Record<ScannerDeviceInfo['driverType'], string> = {
  wia: 'WIA',
  wia32: 'WIA 32-bit',
  winrt: 'WinRT · WSD/Wi-Fi',
  escl: 'Red · eSCL',
  camera: 'Cámara',
  file: 'Archivo',
};

const SCAN_FILE_EXT_RE = /\.(png|jpe?g|webp|bmp|gif|tiff?|pdf)$/i;

async function bytesToFile(
  bytes: Uint8Array | ArrayLike<number>,
  fileName: string,
  mimeType: string
): Promise<File> {
  const normalized = bytes instanceof Uint8Array ? bytes : Uint8Array.from(bytes);
  const safeCopy = new Uint8Array(normalized.byteLength);
  safeCopy.set(normalized);
  return new File([safeCopy.buffer], fileName, { type: mimeType });
}

async function loadImageFromUrl(url: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('No se pudo decodificar la imagen escaneada.'));
    img.src = url;
  });
}

async function renderPdfPageToPngFile(
  pdfFile: File,
  pageNumber = 1
): Promise<{ file: File; pageCount: number; currentPage: number }> {
  const buf = await pdfFile.arrayBuffer();
  const doc = await pdfjsLib.getDocument({ data: new Uint8Array(buf) }).promise;
  const totalPages = Math.max(1, doc.numPages);
  const targetPage = Math.max(1, Math.min(totalPages, pageNumber));
  const page = await doc.getPage(targetPage);
  const viewport = page.getViewport({ scale: 2.25 });

  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(viewport.width));
  canvas.height = Math.max(1, Math.round(viewport.height));
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('No se pudo crear el lienzo para leer el PDF escaneado.');

  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  await page.render({ canvasContext: ctx, viewport, canvas }).promise;

  const blob = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (b) => (b ? resolve(b) : reject(new Error('No se pudo convertir el PDF escaneado a imagen.'))),
      'image/png',
      0.95
    );
  });

  const baseName = pdfFile.name.replace(/\.pdf$/i, '') || 'Escaneo_PDF';
  const renderedFile = new File([blob], `${baseName}_p${targetPage}.png`, {
    type: 'image/png',
  });
  return { file: renderedFile, pageCount: totalPages, currentPage: targetPage };
}

function analyzeImageIntegrity(img: HTMLImageElement): IntegrityCheck {
  const w = img.naturalWidth || img.width;
  const h = img.naturalHeight || img.height;
  if (w < 80 || h < 80) {
    return {
      widthPx: w,
      heightPx: h,
      looksBlank: true,
      meanLuma: 255,
      stdDevLuma: 0,
      passed: false,
      message: `Resolución demasiado baja (${w}×${h} px). Verifica que el documento esté bien colocado.`,
    };
  }

  const sampleCanvas = document.createElement('canvas');
  sampleCanvas.width = 96;
  sampleCanvas.height = 96;
  const ctx = sampleCanvas.getContext('2d');
  if (!ctx) {
    return {
      widthPx: w,
      heightPx: h,
      looksBlank: false,
      meanLuma: 200,
      stdDevLuma: 35,
      passed: true,
      message: `Imagen verificada (${w}×${h} px). Lista para editar o imprimir.`,
    };
  }

  ctx.drawImage(img, 0, 0, 96, 96);
  const data = ctx.getImageData(0, 0, 96, 96).data;
  const totalPixels = 96 * 96;
  let sum = 0;
  let sumSq = 0;
  for (let i = 0; i < data.length; i += 4) {
    const luma = 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2];
    sum += luma;
    sumSq += luma * luma;
  }
  const mean = sum / totalPixels;
  const variance = Math.max(0, sumSq / totalPixels - mean * mean);
  const stdDev = Math.sqrt(variance);
  const looksBlank = stdDev < 6.5 && (mean > 246 || mean < 8);

  if (looksBlank) {
    return {
      widthPx: w,
      heightPx: h,
      looksBlank: true,
      meanLuma: Math.round(mean),
      stdDevLuma: Math.round(stdDev * 10) / 10,
      passed: false,
      message:
        mean > 246
          ? 'Seguro activado: la hoja escaneada parece totalmente en blanco. Confirma que la cara impresa mire hacia el cristal.'
          : 'Seguro activado: la captura salió casi negra. Revisa que la tapa esté cerrada o ajusta la iluminación.',
    };
  }

  return {
    widthPx: w,
    heightPx: h,
    looksBlank: false,
    meanLuma: Math.round(mean),
    stdDevLuma: Math.round(stdDev * 10) / 10,
    passed: true,
    message: `Seguro verificado: captura nítida de ${w} × ${h} px lista para usar.`,
  };
}

async function renderProcessedScanFile(params: {
  sourceUrl: string;
  fileName: string;
  rotationDeg: number;
  flipHorizontal: boolean;
  tonePreset: ScanTonePreset;
  brightnessPct: number;
  contrastPct: number;
  grayscaleOutput: boolean;
  trimMarginPct: number;
}): Promise<{ file: File; previewUrl: string; widthPx: number; heightPx: number }> {
  const img = await loadImageFromUrl(params.sourceUrl);
  const trimRatio = Math.max(0, Math.min(0.15, params.trimMarginPct / 100));
  const sx = Math.round(img.naturalWidth * trimRatio);
  const sy = Math.round(img.naturalHeight * trimRatio);
  const sw = Math.max(10, img.naturalWidth - sx * 2);
  const sh = Math.max(10, img.naturalHeight - sy * 2);

  const normalizedRot = ((params.rotationDeg % 360) + 360) % 360;
  const swapAxes = normalizedRot === 90 || normalizedRot === 270;
  const outW = swapAxes ? sh : sw;
  const outH = swapAxes ? sw : sh;

  const canvas = document.createElement('canvas');
  canvas.width = outW;
  canvas.height = outH;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('No se pudo preparar el lienzo de procesamiento.');

  ctx.save();
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, outW, outH);

  const filters: string[] = [];
  if (params.grayscaleOutput || params.tonePreset === 'bw-copy') {
    filters.push('grayscale(100%)');
  }
  if (params.tonePreset === 'document') {
    filters.push(`contrast(${Math.round(params.contrastPct * 1.16)}%)`);
    filters.push(`brightness(${Math.round(params.brightnessPct * 1.05)}%)`);
  } else if (params.tonePreset === 'bw-copy') {
    filters.push(`contrast(${Math.round(params.contrastPct * 1.38)}%)`);
    filters.push(`brightness(${Math.round(params.brightnessPct * 1.07)}%)`);
  } else if (params.tonePreset === 'photo') {
    filters.push(`contrast(${params.contrastPct}%)`);
    filters.push(`brightness(${params.brightnessPct}%)`);
    filters.push('saturate(110%)');
  } else {
    if (params.contrastPct !== 100) filters.push(`contrast(${params.contrastPct}%)`);
    if (params.brightnessPct !== 100) filters.push(`brightness(${params.brightnessPct}%)`);
  }

  ctx.filter = filters.length > 0 ? filters.join(' ') : 'none';
  ctx.translate(outW / 2, outH / 2);
  ctx.rotate((normalizedRot * Math.PI) / 180);
  if (params.flipHorizontal) {
    ctx.scale(-1, 1);
  }
  ctx.drawImage(img, sx, sy, sw, sh, -sw / 2, -sh / 2, sw, sh);
  ctx.restore();

  const blob = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (b) => (b ? resolve(b) : reject(new Error('No se pudo generar la imagen procesada.'))),
      'image/png',
      0.96
    );
  });

  const cleanBase = params.fileName.replace(/\.[^.]+$/, '') || 'Escaneo';
  const file = new File([blob], `${cleanBase}.png`, { type: 'image/png' });
  const previewUrl = URL.createObjectURL(blob);
  return { file, previewUrl, widthPx: outW, heightPx: outH };
}

export const ScannerModal: React.FC<ScannerModalProps> = ({
  open,
  onClose,
  hasActiveProject,
  currencySymbol = 'RD$',
  scannerPrice = 20,
  pricingCalculatorEnabled = false,
  onEditAsImage,
  onPrintDirect,
  onSaveAssetOnly,
  onAddScanToCalculator,
}) => {
  const env = useMemo(() => getPlatformEnvironmentInfo(), []);
  const isElectron = env.runtime === 'electron';
  const canUseFolderWatcher = useMemo(() => {
    if (typeof window === 'undefined') return false;
    const isTopLevel = window.self === window.top;
    return isTopLevel && 'showDirectoryPicker' in window;
  }, []);

  const [sourceTab, setSourceTab] = useState<SourceTab>('wia');
  const [wiaSupported, setWiaSupported] = useState<boolean>(isElectron);
  const [viaLocalBridge, setViaLocalBridge] = useState(false);
  const [devices, setDevices] = useState<ScannerDeviceInfo[]>([]);
  const [installedPrinters, setInstalledPrinters] = useState<string[]>([]);
  const [imagingDevices, setImagingDevices] = useState<string[]>([]);
  const [enginesChecked, setEnginesChecked] = useState<string[]>([]);
  const [wiaServiceStatus, setWiaServiceStatus] = useState<string | undefined>(undefined);
  const [selectedDeviceId, setSelectedDeviceId] = useState('');
  const [discovering, setDiscovering] = useState(false);
  const [checkingConn, setCheckingConn] = useState(false);
  const [connResult, setConnResult] = useState<ScannerConnectionCheckResult | null>(null);
  const [scannerBanner, setScannerBanner] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [infoToast, setInfoToast] = useState<string | null>(null);

  const [dpi, setDpi] = useState<150 | 200 | 300 | 600>(300);
  const [scanColor, setScanColor] = useState<'color' | 'grayscale' | 'bw'>('color');
  const [paperSource, setPaperSource] = useState<'auto' | 'flatbed' | 'feeder'>('auto');
  const [paperPreset, setPaperPreset] = useState<PaperPresetId>('Carta');
  const [scanning, setScanning] = useState(false);
  const [isDraggingFile, setIsDraggingFile] = useState(false);
  const [recentScans, setRecentScans] = useState<RecentScanFileEntry[]>([]);
  const [loadingRecentScans, setLoadingRecentScans] = useState(false);
  const [importingRecentPath, setImportingRecentPath] = useState<string | null>(null);

  // Watched scan folder state (for top-level Chromium/Edge)
  const [watchedFolderHandle, setWatchedFolderHandle] = useState<WatchDirHandle | null>(null);
  const [watchedFolderName, setWatchedFolderName] = useState<string | null>(null);
  const [folderWatching, setFolderWatching] = useState(false);
  const knownFolderFilesRef = useRef<Map<string, number>>(new Map());

  // Camera state
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const [cameraReady, setCameraReady] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [videoDevices, setVideoDevices] = useState<MediaDeviceInfo[]>([]);
  const [selectedCameraId, setSelectedCameraId] = useState<string>('');
  const [mirrorCamera, setMirrorCamera] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Multi-page PDF scan support
  const [sourcePdfFile, setSourcePdfFile] = useState<File | null>(null);
  const [pdfPageCount, setPdfPageCount] = useState(1);
  const [pdfPageNumber, setPdfPageNumber] = useState(1);
  const [loadingPdfPage, setLoadingPdfPage] = useState(false);

  // Acquired scan & post-scan "Seguro de verificación"
  const [rawScanUrl, setRawScanUrl] = useState<string | null>(null);
  const [rawScanName, setRawScanName] = useState('Escaneo.png');
  const [rawDeviceLabel, setRawDeviceLabel] = useState<string>('');
  const [integrity, setIntegrity] = useState<IntegrityCheck | null>(null);
  const [rotationDeg, setRotationDeg] = useState(0);
  const [flipHorizontal, setFlipHorizontal] = useState(false);
  const [tonePreset, setTonePreset] = useState<ScanTonePreset>('document');
  const [brightnessPct, setBrightnessPct] = useState(100);
  const [contrastPct, setContrastPct] = useState(104);
  const [grayscaleOutput, setGrayscaleOutput] = useState(false);
  const [trimMarginPct, setTrimMarginPct] = useState(0);
  const [processedPreviewUrl, setProcessedPreviewUrl] = useState<string | null>(null);
  const [processedFile, setProcessedFile] = useState<File | null>(null);
  const [processedDims, setProcessedDims] = useState<{ w: number; h: number } | null>(null);
  const [processingEdit, setProcessingEdit] = useState(false);
  const [safetyConfirmed, setSafetyConfirmed] = useState(true);
  const [saveAssetBackup, setSaveAssetBackup] = useState(true);
  const [addScanCharge, setAddScanCharge] = useState(pricingCalculatorEnabled);
  const [committing, setCommitting] = useState(false);

  const wiaAvailable = isElectron || wiaSupported;

  const stopCamera = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setCameraReady(false);
  }, []);

  const refreshRecentScans = useCallback(async () => {
    setLoadingRecentScans(true);
    try {
      const files = await listPlatformRecentScans();
      setRecentScans(Array.isArray(files) ? files : []);
    } catch {
      setRecentScans([]);
    } finally {
      setLoadingRecentScans(false);
    }
  }, []);

  const refreshScanners = useCallback(async () => {
    setDiscovering(true);
    setErrorMsg(null);
    setConnResult(null);
    try {
      const res = await listPlatformScanners();
      setWiaSupported(res.supported);
      setViaLocalBridge(Boolean(res.viaLocalBridge));
      setDevices(res.devices);
      setInstalledPrinters(res.installedPrinters ?? []);
      setImagingDevices(res.imagingDevices ?? []);
      setEnginesChecked(res.enginesChecked ?? []);
      setWiaServiceStatus(res.wiaServiceStatus);
      if (res.supported || res.viaLocalBridge || isElectron) {
        void refreshRecentScans();
      }
      if (res.devices.length > 0) {
        setSelectedDeviceId((prev) =>
          res.devices.some((d) => d.id === prev) ? prev : res.devices[0].id
        );
        setScannerBanner(
          res.viaLocalBridge
            ? `${res.devices.length} ${res.devices.length === 1 ? 'escáner detectado' : 'escáneres detectados'} mediante Print App Desktop.`
            : `${res.devices.length} ${res.devices.length === 1 ? 'escáner detectado' : 'escáneres detectados'} y listos para usar.`
        );
      } else {
        setSelectedDeviceId('');
        setScannerBanner(res.message ?? null);
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'No se pudieron consultar los escáneres.');
    } finally {
      setDiscovering(false);
    }
  }, [isElectron, refreshRecentScans]);

  const startCamera = useCallback(
    async (deviceIdOverride?: string) => {
      stopCamera();
      setCameraError(null);
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        setCameraError(
          'Este navegador o equipo no permite acceso directo a cámara. Usa "Subir / Pegar" o Ctrl+V.'
        );
        return;
      }
      const targetId = deviceIdOverride ?? selectedCameraId;
      try {
        const videoConstraints: MediaTrackConstraints = targetId
          ? {
              deviceId: { exact: targetId },
              width: { ideal: 1920 },
              height: { ideal: 1080 },
            }
          : {
              facingMode: 'environment',
              width: { ideal: 1920 },
              height: { ideal: 1080 },
            };
        const stream = await navigator.mediaDevices.getUserMedia({
          video: videoConstraints,
          audio: false,
        });
        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play().catch(() => undefined);
        }
        setCameraReady(true);

        if (navigator.mediaDevices.enumerateDevices) {
          const all = await navigator.mediaDevices.enumerateDevices();
          const cams = all.filter((d) => d.kind === 'videoinput');
          setVideoDevices(cams);
          if (!targetId && cams.length > 0) {
            const activeTrackId = stream.getVideoTracks()[0]?.getSettings()?.deviceId;
            setSelectedCameraId(activeTrackId || cams[0].deviceId);
          }
        }
      } catch {
        setCameraError(
          'No se pudo activar la cámara (permiso denegado o sin webcam conectada).'
        );
      }
    },
    [selectedCameraId, stopCamera]
  );

  const loadImageFileIntoVerifier = useCallback(
    async (file: File, deviceLabel: string) => {
      setErrorMsg(null);
      setInfoToast(null);
      const url = URL.createObjectURL(file);
      try {
        const img = await loadImageFromUrl(url);
        const check = analyzeImageIntegrity(img);
        setRawScanUrl((prev) => {
          if (prev) URL.revokeObjectURL(prev);
          return url;
        });
        setRawScanName(file.name || 'Escaneo.png');
        setRawDeviceLabel(deviceLabel);
        setIntegrity(check);
        setSafetyConfirmed(check.passed);
        setRotationDeg(0);
        setFlipHorizontal(false);
        setTrimMarginPct(0);
        setBrightnessPct(100);
        setContrastPct(104);
        const wantGray = scanColor !== 'color';
        setGrayscaleOutput(wantGray);
        setTonePreset(wantGray ? 'bw-copy' : 'document');
      } catch (err) {
        URL.revokeObjectURL(url);
        setErrorMsg(
          err instanceof Error ? err.message : 'No se pudo cargar la imagen capturada.'
        );
      }
    },
    [scanColor]
  );

  const loadAnyScanFile = useCallback(
    async (file: File, deviceLabel: string) => {
      setErrorMsg(null);
      setInfoToast(null);
      const isPdf =
        file.type === 'application/pdf' || /\.pdf$/i.test(file.name);
      if (isPdf) {
        setLoadingPdfPage(true);
        try {
          const rendered = await renderPdfPageToPngFile(file, 1);
          setSourcePdfFile(file);
          setPdfPageCount(rendered.pageCount);
          setPdfPageNumber(1);
          await loadImageFileIntoVerifier(
            rendered.file,
            `${deviceLabel} · PDF (${rendered.pageCount} ${rendered.pageCount === 1 ? 'pág.' : 'págs.'})`
          );
        } catch (err) {
          setErrorMsg(
            err instanceof Error
              ? err.message
              : 'No se pudo leer el PDF escaneado. Verifica que no tenga contraseña.'
          );
        } finally {
          setLoadingPdfPage(false);
        }
        return;
      }

      setSourcePdfFile(null);
      setPdfPageCount(1);
      setPdfPageNumber(1);
      await loadImageFileIntoVerifier(file, deviceLabel);
    },
    [loadImageFileIntoVerifier]
  );

  const handleChangePdfPage = async (nextPage: number) => {
    if (!sourcePdfFile || nextPage < 1 || nextPage > pdfPageCount || loadingPdfPage) return;
    setLoadingPdfPage(true);
    setErrorMsg(null);
    try {
      const rendered = await renderPdfPageToPngFile(sourcePdfFile, nextPage);
      setPdfPageNumber(rendered.currentPage);
      await loadImageFileIntoVerifier(
        rendered.file,
        `PDF escaneado · Pág. ${rendered.currentPage}/${rendered.pageCount}`
      );
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'No se pudo cambiar de página.');
    } finally {
      setLoadingPdfPage(false);
    }
  };

  // Discover scanners on modal open + handle camera lifecycle
  useEffect(() => {
    if (!open) {
      stopCamera();
      return;
    }
    setAddScanCharge(pricingCalculatorEnabled);
    if (sourceTab === 'wia') {
      void refreshScanners();
    }
    if (sourceTab === 'camera' && !rawScanUrl) {
      void startCamera();
    } else {
      stopCamera();
    }
    return () => {
      stopCamera();
    };
  }, [open, sourceTab, rawScanUrl, pricingCalculatorEnabled, refreshScanners, startCamera, stopCamera]);

  // Poll linked watched scan folder every 1.4s when enabled & idle
  useEffect(() => {
    if (!open || !folderWatching || !watchedFolderHandle || rawScanUrl) return;
    let cancelled = false;

    const scanFolderForNewFile = async () => {
      try {
        let newestFile: File | null = null;
        let newestTime = 0;
        for await (const entry of watchedFolderHandle.values()) {
          if (entry.kind !== 'file' || !entry.getFile) continue;
          if (!SCAN_FILE_EXT_RE.test(entry.name)) continue;
          const file = await entry.getFile();
          const prevSeen = knownFolderFilesRef.current.get(entry.name);
          if (
            file.size > 512 &&
            (prevSeen === undefined || file.lastModified > prevSeen) &&
            file.lastModified >= newestTime
          ) {
            newestTime = file.lastModified;
            newestFile = file;
          }
          knownFolderFilesRef.current.set(entry.name, file.lastModified);
        }
        if (!cancelled && newestFile) {
          await new Promise((r) => setTimeout(r, 260));
          await loadAnyScanFile(newestFile, `Carpeta (${watchedFolderHandle.name})`);
        }
      } catch {
        // Ignore transient read locks while printer writes file
      }
    };

    const timer = setInterval(() => {
      void scanFolderForNewFile();
    }, 1400);

    return () => {
      cancelled = true;
      clearInterval(timer);
    };
  }, [open, folderWatching, watchedFolderHandle, rawScanUrl, loadAnyScanFile]);

  // Global Ctrl+V clipboard image paste listener while acquiring scan
  useEffect(() => {
    if (!open || rawScanUrl) return;
    const handlePaste = (e: ClipboardEvent) => {
      const items = e.clipboardData?.items;
      if (!items) return;
      for (const item of Array.from(items)) {
        if (item.type.startsWith('image/')) {
          const blob = item.getAsFile();
          if (blob) {
            e.preventDefault();
            const stamp = new Date().toISOString().slice(0, 19).replace(/[:T]/g, '-');
            const ext = item.type.includes('png') ? 'png' : 'jpg';
            const file = new File([blob], `Escaneo_Pegado_${stamp}.${ext}`, { type: item.type });
            void loadAnyScanFile(file, 'Portapapeles (Ctrl+V)');
            return;
          }
        }
      }
    };
    window.addEventListener('paste', handlePaste);
    return () => window.removeEventListener('paste', handlePaste);
  }, [open, rawScanUrl, loadAnyScanFile]);

  useEffect(() => {
    return () => {
      if (rawScanUrl) URL.revokeObjectURL(rawScanUrl);
    };
  }, [rawScanUrl]);

  useEffect(() => {
    return () => {
      if (processedPreviewUrl) URL.revokeObjectURL(processedPreviewUrl);
    };
  }, [processedPreviewUrl]);

  // Rebuild processed preview whenever user edits scan
  useEffect(() => {
    if (!rawScanUrl) return;
    let active = true;
    setProcessingEdit(true);
    void renderProcessedScanFile({
      sourceUrl: rawScanUrl,
      fileName: rawScanName,
      rotationDeg,
      flipHorizontal,
      tonePreset,
      brightnessPct,
      contrastPct,
      grayscaleOutput,
      trimMarginPct,
    })
      .then((res) => {
        if (!active) {
          URL.revokeObjectURL(res.previewUrl);
          return;
        }
        setProcessedPreviewUrl((prev) => {
          if (prev) URL.revokeObjectURL(prev);
          return res.previewUrl;
        });
        setProcessedFile(res.file);
        setProcessedDims({ w: res.widthPx, h: res.heightPx });
      })
      .catch((err) => {
        if (active) {
          setErrorMsg(err instanceof Error ? err.message : 'Error procesando vista previa.');
        }
      })
      .finally(() => {
        if (active) setProcessingEdit(false);
      });
    return () => {
      active = false;
    };
  }, [
    rawScanUrl,
    rawScanName,
    rotationDeg,
    flipHorizontal,
    tonePreset,
    brightnessPct,
    contrastPct,
    grayscaleOutput,
    trimMarginPct,
  ]);

  if (!open) return null;

  const handleSelectWatchedFolder = async () => {
    setErrorMsg(null);
    const picker = (window as unknown as {
      showDirectoryPicker?: (opts?: { mode?: 'read' }) => Promise<WatchDirHandle>;
    }).showDirectoryPicker;
    if (!picker) {
      setErrorMsg('Tu navegador no soporta vigilancia de carpeta en esta vista. Usa "Seleccionar archivo" o Ctrl+V.');
      return;
    }
    try {
      const dirHandle = await picker({ mode: 'read' });
      const snapshot = new Map<string, number>();
      for await (const entry of dirHandle.values()) {
        if (entry.kind === 'file' && entry.getFile && SCAN_FILE_EXT_RE.test(entry.name)) {
          const f = await entry.getFile();
          snapshot.set(entry.name, f.lastModified);
        }
      }
      knownFolderFilesRef.current = snapshot;
      setWatchedFolderHandle(dirHandle);
      setWatchedFolderName(dirHandle.name);
      setFolderWatching(true);
      setInfoToast(
        `Carpeta "${dirHandle.name}" vinculada. Cuando escanees desde tu impresora o Escáner de Windows hacia esta carpeta, aparecerá aquí automáticamente.`
      );
    } catch (err) {
      if ((err as { name?: string })?.name !== 'AbortError') {
        setErrorMsg(
          'No se pudo vincular la carpeta (si abriste la app dentro de una vista embebida, usa "Seleccionar archivo" o Ctrl+V).'
        );
      }
    }
  };

  const handleGrabLatestFromFolder = async () => {
    if (!watchedFolderHandle) return;
    setErrorMsg(null);
    try {
      let latestFile: File | null = null;
      let latestTime = -1;
      for await (const entry of watchedFolderHandle.values()) {
        if (entry.kind === 'file' && entry.getFile && SCAN_FILE_EXT_RE.test(entry.name)) {
          const f = await entry.getFile();
          if (f.size > 512 && f.lastModified >= latestTime) {
            latestTime = f.lastModified;
            latestFile = f;
          }
        }
      }
      if (!latestFile) {
        setErrorMsg(`No hay imágenes ni PDFs en "${watchedFolderHandle.name}" todavía.`);
        return;
      }
      await loadAnyScanFile(latestFile, `Carpeta (${watchedFolderHandle.name})`);
    } catch {
      setErrorMsg('No se pudo leer la carpeta vinculada.');
    }
  };

  const handleTestConnection = async () => {
    if (!selectedDeviceId) return;
    setCheckingConn(true);
    setErrorMsg(null);
    try {
      const res = await checkPlatformScannerConnection(selectedDeviceId);
      setConnResult(res);
      if (!res.ok) {
        setErrorMsg(res.message);
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Fallo verificando el escáner.');
    } finally {
      setCheckingConn(false);
    }
  };

  const handleImportRecentScan = async (entry: RecentScanFileEntry) => {
    setImportingRecentPath(entry.path);
    setErrorMsg(null);
    setInfoToast(null);
    try {
      const res = await readPlatformRecentScanFile(entry.path);
      if (!res.ok || !res.bytes) {
        setErrorMsg(res.message || `No se pudo abrir "${entry.name}".`);
        return;
      }
      const file = await bytesToFile(
        res.bytes,
        res.fileName || entry.name,
        res.mimeType || 'image/png'
      );
      await loadAnyScanFile(file, `Windows (${entry.folderName})`);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'No se pudo importar el escaneo reciente.');
    } finally {
      setImportingRecentPath(null);
    }
  };

  const handleRunWiaScan = async (mode: 'auto' | 'dialog') => {
    setScanning(true);
    setErrorMsg(null);
    setInfoToast(null);
    try {
      const res = await scanPlatformDocument({
        deviceId: selectedDeviceId || undefined,
        dpi,
        colorMode: scanColor,
        paperSource,
        sourceMode: mode,
      });
      if (res.canceled) {
        if (res.message && res.message.toLowerCase().includes('no mostró el diálogo')) {
          setErrorMsg(res.message);
        } else {
          setInfoToast(res.message || 'Escaneo cancelado antes de finalizar.');
        }
        return;
      }
      if (!res.ok || !res.bytes) {
        setErrorMsg(
          res.message ||
            'No se pudo completar el escaneo desde la impresora. Prueba "Abrir Escáner de Windows" e importa el resultado aquí en 1 clic.'
        );
        if (wiaAvailable) void refreshRecentScans();
        return;
      }
      const file = await bytesToFile(
        res.bytes,
        res.fileName || 'Escaneo_WIA.png',
        res.mimeType || 'image/png'
      );
      await loadAnyScanFile(file, res.deviceName || 'Impresora/Escáner Windows');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Error inesperado al escanear.');
    } finally {
      setScanning(false);
    }
  };

  const handlePasteFromClipboardButton = async () => {
    setErrorMsg(null);
    setInfoToast(null);
    try {
      const imgs = await readPlatformClipboardImages();
      if (imgs.length === 0) {
        setErrorMsg(
          'No hay ninguna imagen en el portapapeles todavía. Escanea o copia la imagen y vuelve a intentar (o presiona Ctrl+V).'
        );
        return;
      }
      const first = imgs[0];
      const file = new File([first.blob], first.name, { type: first.mimeType });
      await loadAnyScanFile(file, 'Portapapeles');
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : 'No se pudo leer el portapapeles. Presiona Ctrl+V directamente en esta ventana.'
      );
    }
  };

  const handleLaunchWindowsScan = async () => {
    setErrorMsg(null);
    const res = await openPlatformWindowsScan();
    if (res.launched === 'wiaacmgr' || res.launched === 'wfs') {
      setInfoToast(
        'Asistente nativo de escaneo de Windows abierto. Al terminar de escanear, presiona "Actualizar recientes" aquí abajo para importarlo directo.'
      );
    } else {
      setInfoToast(
        'Orden enviada a Escáner de Windows. Digitaliza la hoja y luego impórtala desde "Escaneos recientes", Ctrl+V o "Subir archivo".'
      );
    }
    if (wiaAvailable) {
      setTimeout(() => {
        void refreshRecentScans();
      }, 1500);
    }
  };

  const handleDropFiles = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDraggingFile(false);
    const file = e.dataTransfer.files?.[0];
    if (
      file &&
      (file.type.startsWith('image/') ||
        file.type === 'application/pdf' ||
        SCAN_FILE_EXT_RE.test(file.name))
    ) {
      void loadAnyScanFile(file, 'Archivo arrastrado');
    } else if (file) {
      setErrorMsg('Por favor arrastra una imagen o un PDF escaneado (PNG, JPG, WebP, BMP o PDF).');
    }
  };

  const handleCaptureCameraFrame = async () => {
    const video = videoRef.current;
    if (!video || !cameraReady || video.videoWidth < 2) return;
    const canvas = document.createElement('canvas');
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    if (mirrorCamera) {
      ctx.translate(canvas.width, 0);
      ctx.scale(-1, 1);
    }
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise<Blob | null>((r) => canvas.toBlob(r, 'image/png', 0.95));
    if (!blob) return;
    const stamp = new Date().toISOString().slice(0, 19).replace(/[:T]/g, '-');
    const file = new File([blob], `Escaneo_Camara_${stamp}.png`, { type: 'image/png' });
    stopCamera();
    await loadAnyScanFile(file, 'Cámara en vivo');
  };

  const handleResetScan = () => {
    setRawScanUrl((prev) => {
      if (prev) URL.revokeObjectURL(prev);
      return null;
    });
    setProcessedPreviewUrl((prev) => {
      if (prev) URL.revokeObjectURL(prev);
      return null;
    });
    setProcessedFile(null);
    setSourcePdfFile(null);
    setPdfPageCount(1);
    setPdfPageNumber(1);
    setIntegrity(null);
    setErrorMsg(null);
    setInfoToast(null);
  };

  const applyTonePreset = (preset: ScanTonePreset) => {
    setTonePreset(preset);
    if (preset === 'bw-copy') {
      setGrayscaleOutput(true);
      setBrightnessPct(104);
      setContrastPct(112);
    } else if (preset === 'document') {
      setGrayscaleOutput(false);
      setBrightnessPct(100);
      setContrastPct(104);
    } else if (preset === 'photo') {
      setGrayscaleOutput(false);
      setBrightnessPct(100);
      setContrastPct(100);
    } else {
      setGrayscaleOutput(false);
      setBrightnessPct(100);
      setContrastPct(100);
    }
  };

  const buildCommitOptions = (): ScannerCommitOptions => ({
    paperPreset,
    colorMode: grayscaleOutput || tonePreset === 'bw-copy' ? 'grayscale' : 'color',
    saveAssetBackup,
    addScanCharge,
  });

  const handleCommit = async (action: 'edit' | 'print' | 'asset') => {
    if (!processedFile) return;
    if (!safetyConfirmed) {
      setErrorMsg(
        'Activa la confirmación del seguro de verificación o vuelve a escanear antes de continuar.'
      );
      return;
    }
    setCommitting(true);
    setErrorMsg(null);
    try {
      const opts = buildCommitOptions();
      if (addScanCharge && onAddScanToCalculator) {
        onAddScanToCalculator(1);
      }
      if (action === 'edit') {
        await onEditAsImage(processedFile, opts);
      } else if (action === 'print') {
        await onPrintDirect(processedFile, opts);
      } else {
        await onSaveAssetOnly(processedFile);
      }
      onClose();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'No se pudo aplicar el escaneo.');
    } finally {
      setCommitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[95] bg-black/60 backdrop-blur-xs flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Escáner de documentos e imágenes"
      onDragOver={(e) => {
        if (!rawScanUrl) {
          e.preventDefault();
          setIsDraggingFile(true);
        }
      }}
      onDragLeave={() => setIsDraggingFile(false)}
      onDrop={!rawScanUrl ? handleDropFiles : undefined}
    >
      <div
        className={`layco-panel border rounded-2xl shadow-2xl w-full max-w-4xl max-h-[92vh] flex flex-col overflow-hidden layco-reveal transition-all ${
          isDraggingFile ? 'ring-2 ring-[var(--layco-accent)]' : ''
        }`}
      >
        {/* Header */}
        <div className="layco-header-grad px-5 py-3.5 border-b border-[var(--layco-border)] flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <span className="w-9 h-9 rounded-xl layco-accent-soft-bg layco-accent-text flex items-center justify-center shrink-0">
              <ScanLine className="w-5 h-5" />
            </span>
            <div className="min-w-0">
              <h2 className="text-sm font-bold text-slate-900 dark:text-white truncate">
                Escáner de Impresora y Digitalización Segura
              </h2>
              <p className="text-[11px] text-slate-500 dark:text-zinc-400 truncate">
                Detecta WIA · WinRT WSD · eSCL LAN, o importa imágenes, PDFs y capturas Ctrl+V
              </p>
            </div>
          </div>
          <div className="flex items-center gap-3 shrink-0">
            <span className="hidden sm:inline-flex items-center gap-1.5 text-[11px] font-mono font-semibold text-slate-700 dark:text-zinc-200 tabular-nums whitespace-nowrap">
              <CreditCard className="w-3.5 h-3.5 layco-accent-text" />
              Tarifa escáner: {formatMoney(scannerPrice, currencySymbol)}
            </span>
            <button
              type="button"
              onClick={onClose}
              aria-label="Cerrar escáner"
              className="w-8 h-8 rounded-lg flex items-center justify-center text-slate-500 hover:bg-black/5 dark:hover:bg-white/10 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Source tabs */}
        {!rawScanUrl && (
          <div className="px-5 pt-3.5 pb-2 border-b border-[var(--layco-border)] flex flex-wrap items-center justify-between gap-2 shrink-0">
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => setSourceTab('wia')}
                className={`inline-flex items-center gap-1.5 h-8 px-3 rounded-lg text-xs font-semibold cursor-pointer whitespace-nowrap shrink-0 ${
                  sourceTab === 'wia' ? 'layco-pill-active' : 'layco-neutral-btn'
                }`}
              >
                <Printer className="w-3.5 h-3.5" />
                <span>{wiaAvailable ? 'Impresora / Escáner' : 'Impresora y PC'}</span>
              </button>
              <button
                type="button"
                onClick={() => setSourceTab('camera')}
                className={`inline-flex items-center gap-1.5 h-8 px-3 rounded-lg text-xs font-semibold cursor-pointer whitespace-nowrap shrink-0 ${
                  sourceTab === 'camera' ? 'layco-pill-active' : 'layco-neutral-btn'
                }`}
              >
                <Camera className="w-3.5 h-3.5" />
                <span>Cámara en vivo</span>
              </button>
              <button
                type="button"
                onClick={() => setSourceTab('file')}
                className={`inline-flex items-center gap-1.5 h-8 px-3 rounded-lg text-xs font-semibold cursor-pointer whitespace-nowrap shrink-0 ${
                  sourceTab === 'file' ? 'layco-pill-active' : 'layco-neutral-btn'
                }`}
              >
                <FolderUp className="w-3.5 h-3.5" />
                <span>Subir / PDF / Ctrl+V</span>
              </button>
            </div>
            <div className="flex items-center gap-2 text-[11px] text-slate-500 dark:text-zinc-400">
              <span>{viaLocalBridge ? 'Web + Puente Desktop' : env.platformLabel}</span>
              {watchedFolderName && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="text-emerald-600 dark:text-emerald-400 font-semibold">
                    Carpeta activa: {watchedFolderName}
                  </span>
                </>
              )}
            </div>
          </div>
        )}

        {/* Pinned Alerts & Progress (never hidden by scroll) */}
        {(scanning || loadingPdfPage || errorMsg || infoToast) && (
          <div className="px-5 pt-3 space-y-2 shrink-0">
            {scanning && (
              <div className="rounded-xl border border-[var(--layco-accent)] bg-[var(--layco-accent-soft)] px-3.5 py-2.5 flex items-center gap-2.5 text-xs font-semibold text-slate-900 dark:text-white">
                <Loader2 className="w-4 h-4 animate-spin layco-accent-text shrink-0" />
                <div className="flex-1">
                  Comunicándose con{' '}
                  <strong>
                    {devices.find((d) => d.id === selectedDeviceId)?.name || 'tu escáner'}
                  </strong>
                  ... Coloca la hoja y espera unos segundos.
                </div>
              </div>
            )}

            {loadingPdfPage && (
              <div className="rounded-xl border border-[var(--layco-border)] layco-surface px-4 py-2.5 flex items-center gap-2.5 text-xs text-slate-700 dark:text-zinc-200">
                <Loader2 className="w-4 h-4 animate-spin layco-accent-text shrink-0" />
                <span>Procesando página del PDF escaneado en alta resolución...</span>
              </div>
            )}

            {errorMsg && (
              <div className="rounded-xl border border-red-300 dark:border-red-800 bg-red-50/95 dark:bg-red-950/60 px-3.5 py-2.5 flex items-start gap-2.5 text-xs text-red-800 dark:text-red-200">
                <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-red-600 dark:text-red-400" />
                <div className="flex-1 leading-relaxed">{errorMsg}</div>
                <button
                  type="button"
                  onClick={() => setErrorMsg(null)}
                  aria-label="Cerrar alerta"
                  className="p-0.5 rounded hover:bg-black/10 dark:hover:bg-white/10 cursor-pointer shrink-0"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            )}

            {infoToast && !errorMsg && (
              <div className="rounded-xl border border-emerald-300 dark:border-emerald-800 bg-emerald-50/95 dark:bg-emerald-950/55 px-3.5 py-2.5 flex items-start gap-2.5 text-xs text-emerald-900 dark:text-emerald-200">
                <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-emerald-600 dark:text-emerald-400" />
                <div className="flex-1 leading-relaxed">{infoToast}</div>
                <button
                  type="button"
                  onClick={() => setInfoToast(null)}
                  aria-label="Cerrar aviso"
                  className="p-0.5 rounded hover:bg-black/10 dark:hover:bg-white/10 cursor-pointer shrink-0"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            )}
          </div>
        )}

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5 space-y-4">

          {/* STEP 1: ACQUIRE */}
          {!rawScanUrl ? (
            <>
              {sourceTab === 'wia' && (
                <>
                  {!wiaAvailable ? (
                    <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
                      {/* Web guide & practical instant workflows */}
                      <div className="lg:col-span-7 space-y-3 rounded-2xl border border-[var(--layco-border)] layco-surface p-4">
                        <div className="flex items-center justify-between gap-2">
                          <h3 className="text-xs font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                            <MonitorSmartphone className="w-4 h-4 layco-accent-text" />
                            Cómo conectar tu impresora desde el navegador web
                          </h3>
                          <button
                            type="button"
                            onClick={() => void refreshScanners()}
                            disabled={discovering}
                            className="inline-flex items-center gap-1 h-7 px-2.5 rounded-lg layco-neutral-btn text-[11px] font-semibold cursor-pointer disabled:opacity-50 whitespace-nowrap shrink-0"
                          >
                            <RefreshCw className={`w-3 h-3 ${discovering ? 'animate-spin' : ''}`} />
                            <span>Buscar puente local</span>
                          </button>
                        </div>

                        <p className="text-xs text-slate-600 dark:text-zinc-300 leading-relaxed">
                          Los navegadores web bloquean por seguridad el acceso USB/Wi-Fi directo a los drivers WIA de Windows. Usa cualquiera de estas vías para recibir tu escaneo al instante:
                        </p>

                        <div className="space-y-2.5 pt-1">
                          <div className="rounded-xl border border-[var(--layco-border)] p-3 space-y-2 text-xs">
                            <div className="font-bold text-slate-900 dark:text-white">
                              1. Escáner de Windows + Pegar directo (Ctrl+V)
                            </div>
                            <p className="text-[11px] text-slate-600 dark:text-zinc-400">
                              Abre tu app de escaneo (Escáner de Windows, HP Smart o Epson Scan), escanea, copia o guarda en PNG/JPG/PDF y pégalo o suéltalo aquí.
                            </p>
                            <div className="flex flex-wrap gap-2">
                              <button
                                type="button"
                                onClick={() => void handleLaunchWindowsScan()}
                                className="inline-flex items-center gap-1.5 h-8 px-3 rounded-lg layco-accent-btn text-xs font-semibold cursor-pointer whitespace-nowrap"
                              >
                                <ExternalLink className="w-3.5 h-3.5" />
                                <span>Abrir Escáner de Windows</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => void handlePasteFromClipboardButton()}
                                className="inline-flex items-center gap-1.5 h-8 px-3 rounded-lg layco-neutral-btn text-xs font-semibold cursor-pointer whitespace-nowrap"
                              >
                                <ClipboardPaste className="w-3.5 h-3.5 layco-accent-text" />
                                <span>Pegar captura (Ctrl+V)</span>
                              </button>
                            </div>
                          </div>

                          {canUseFolderWatcher && (
                            <div className="rounded-xl border border-[var(--layco-border)] p-3 space-y-2 text-xs">
                              <div className="flex items-center justify-between gap-2">
                                <span className="font-bold text-slate-900 dark:text-white">
                                  2. Carpeta vigilada (auto-importar escaneos)
                                </span>
                                {watchedFolderName && (
                                  <button
                                    type="button"
                                    onClick={() => setFolderWatching((v) => !v)}
                                    className={`h-6 px-2 rounded-md text-[10.5px] font-semibold cursor-pointer ${
                                      folderWatching ? 'layco-pill-active' : 'layco-neutral-btn'
                                    }`}
                                  >
                                    {folderWatching ? 'Vigilancia activa' : 'Pausada'}
                                  </button>
                                )}
                              </div>
                              <p className="text-[11px] text-slate-600 dark:text-zinc-400">
                                Elige una vez tu carpeta <strong>Documentos escaneados</strong> o <strong>Imágenes</strong>: cuando presiones Escanear en tu impresora, la hoja entrará sola aquí (imagen o PDF).
                              </p>
                              <div className="flex flex-wrap gap-2">
                                <button
                                  type="button"
                                  onClick={() => void handleSelectWatchedFolder()}
                                  className="inline-flex items-center gap-1.5 h-8 px-3 rounded-lg layco-neutral-btn text-xs font-semibold cursor-pointer whitespace-nowrap"
                                >
                                  <FolderOpen className="w-3.5 h-3.5 layco-accent-text" />
                                  <span>
                                    {watchedFolderName
                                      ? `Cambiar carpeta (${watchedFolderName})`
                                      : 'Vincular carpeta de escaneos'}
                                  </span>
                                </button>
                                {watchedFolderHandle && (
                                  <button
                                    type="button"
                                    onClick={() => void handleGrabLatestFromFolder()}
                                    className="inline-flex items-center gap-1.5 h-8 px-3 rounded-lg layco-neutral-btn text-xs font-semibold cursor-pointer whitespace-nowrap"
                                  >
                                    <span>Traer último archivo</span>
                                  </button>
                                )}
                              </div>
                            </div>
                          )}

                          <div className="text-[11px] text-slate-500 dark:text-zinc-400 leading-relaxed pt-0.5">
                            Si prefieres detección automática directa de impresoras <strong>WIA · WinRT WSD · eSCL</strong> sin abrir apps externas, ejecuta la versión instalada de <strong>Print App para Windows</strong> (o déjala abierta en tu PC y presiona <em>Buscar puente local</em>).
                          </div>
                        </div>
                      </div>

                      {/* Immediate file / camera column */}
                      <div className="lg:col-span-5 space-y-3 rounded-2xl border border-[var(--layco-border)] layco-surface p-4 flex flex-col justify-between">
                        <div className="space-y-3">
                          <h3 className="text-xs font-bold text-slate-900 dark:text-white">
                            Importación rápida (Imagen o PDF)
                          </h3>
                          <p className="text-[11px] text-slate-500 dark:text-zinc-400 leading-relaxed">
                            Arrastra cualquier escaneo (PNG, JPG o PDF multi-página) encima de esta ventana o elígelo desde tu computadora para aplicar el seguro, limpiar el papel e imprimir o editar.
                          </p>

                          <div>
                            <span className="text-[11px] font-medium text-slate-600 dark:text-zinc-300 block mb-1">
                              Hoja destino
                            </span>
                            <div className="grid grid-cols-3 gap-1.5">
                              {(['Carta', 'A4', 'Oficio'] as PaperPresetId[]).map((preset) => (
                                <button
                                  key={preset}
                                  type="button"
                                  onClick={() => setPaperPreset(preset)}
                                  className={`h-8 rounded-lg text-xs font-semibold cursor-pointer ${
                                    paperPreset === preset ? 'layco-pill-active' : 'layco-neutral-btn'
                                  }`}
                                >
                                  {preset}
                                </button>
                              ))}
                            </div>
                          </div>
                        </div>

                        <div className="space-y-2 pt-3 border-t border-[var(--layco-border)]">
                          <button
                            type="button"
                            onClick={() => fileInputRef.current?.click()}
                            className="w-full h-10 rounded-xl layco-accent-btn text-xs font-bold flex items-center justify-center gap-2 cursor-pointer"
                          >
                            <Upload className="w-4 h-4" />
                            <span>Subir imagen o PDF escaneado</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => setSourceTab('camera')}
                            className="w-full h-9 rounded-xl layco-neutral-btn text-xs font-semibold flex items-center justify-center gap-2 cursor-pointer"
                          >
                            <Camera className="w-4 h-4 layco-accent-text" />
                            <span>Capturar con cámara en vivo</span>
                          </button>
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
                      {/* Connected hardware engines (WIA / WinRT / eSCL) */}
                      <div className="lg:col-span-7 space-y-3 rounded-2xl border border-[var(--layco-border)] layco-surface p-4">
                        <div className="flex items-center justify-between gap-2">
                          <h3 className="text-xs font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                            <Printer className="w-4 h-4 layco-accent-text" />
                            Escáneres e impresoras detectados
                          </h3>
                          <button
                            type="button"
                            onClick={() => void refreshScanners()}
                            disabled={discovering}
                            className="inline-flex items-center gap-1 h-7 px-2.5 rounded-lg layco-neutral-btn text-[11px] font-semibold cursor-pointer disabled:opacity-50 whitespace-nowrap"
                          >
                            <RefreshCw className={`w-3 h-3 ${discovering ? 'animate-spin' : ''}`} />
                            <span>Buscar dispositivos</span>
                          </button>
                        </div>

                        {enginesChecked.length > 0 && (
                          <div className="text-[11px] text-slate-500 dark:text-zinc-400">
                            Motores revisados: {enginesChecked.join(' · ')}
                          </div>
                        )}

                        <div className="space-y-2.5">
                          {scannerBanner && (
                            <div className="text-[11.5px] text-slate-700 dark:text-zinc-200 leading-relaxed">
                              {scannerBanner}
                            </div>
                          )}

                          {devices.length > 0 ? (
                            <div className="space-y-1.5">
                              {devices.map((dev) => {
                                const active = dev.id === selectedDeviceId;
                                const driverTag = DRIVER_BADGE_LABELS[dev.driverType] || 'WIA';
                                return (
                                  <button
                                    key={dev.id}
                                    type="button"
                                    onClick={() => {
                                      setSelectedDeviceId(dev.id);
                                      setConnResult(null);
                                    }}
                                    className={`w-full text-left px-3 py-2.5 rounded-xl border transition-all cursor-pointer flex items-center justify-between gap-2 ${
                                      active
                                        ? 'border-[var(--layco-accent)] bg-[var(--layco-accent-soft)]'
                                        : 'border-[var(--layco-border)] hover:border-[var(--layco-accent)]'
                                    }`}
                                  >
                                    <div className="min-w-0">
                                      <div className="text-xs font-bold text-slate-900 dark:text-white truncate">
                                        {dev.name}
                                      </div>
                                      <div className="text-[10.5px] text-slate-500 dark:text-zinc-400 truncate">
                                        {[driverTag, dev.manufacturer, dev.port]
                                          .filter(Boolean)
                                          .join(' · ')}
                                      </div>
                                    </div>
                                    {active && (
                                      <CheckCircle2 className="w-4 h-4 layco-accent-text shrink-0" />
                                    )}
                                  </button>
                                );
                              })}
                            </div>
                          ) : (
                            <div className="rounded-xl border border-dashed border-[var(--layco-border)] p-4 text-xs text-slate-600 dark:text-zinc-300 space-y-2">
                              <div>
                                {discovering
                                  ? 'Analizando WIA (64/32-bit), WinRT WSD y red eSCL...'
                                  : 'Ningún driver automático expuso escáner aún.'}
                              </div>
                              {installedPrinters.length > 0 && (
                                <div className="text-[11px] text-slate-500 dark:text-zinc-400">
                                  Impresoras instaladas en Windows: <strong>{installedPrinters.join(', ')}</strong>
                                  {wiaServiceStatus && ` · Servicio WIA: ${wiaServiceStatus}`}
                                </div>
                              )}
                              {imagingDevices.length > 0 && (
                                <div className="text-[11px] text-slate-500 dark:text-zinc-400">
                                  Dispositivos de imagen PnP: <strong>{imagingDevices.join(', ')}</strong>
                                </div>
                              )}
                              <div className="flex flex-wrap gap-2 pt-1">
                                <button
                                  type="button"
                                  onClick={() => void handleRunWiaScan('dialog')}
                                  disabled={scanning}
                                  className="h-8 px-3 rounded-lg layco-accent-btn text-[11px] font-semibold cursor-pointer"
                                >
                                  Abrir selector nativo WIA
                                </button>
                                <button
                                  type="button"
                                  onClick={() => void handleLaunchWindowsScan()}
                                  className="h-8 px-3 rounded-lg layco-neutral-btn text-[11px] font-semibold cursor-pointer"
                                >
                                  App Escáner Windows
                                </button>
                              </div>
                            </div>
                          )}

                          {selectedDeviceId && (
                            <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                              <button
                                type="button"
                                onClick={() => void handleTestConnection()}
                                disabled={checkingConn}
                                className="inline-flex items-center gap-1.5 h-8 px-3 rounded-lg layco-neutral-btn text-xs font-semibold cursor-pointer"
                              >
                                {checkingConn ? (
                                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                ) : (
                                  <ShieldCheck className="w-3.5 h-3.5 layco-accent-text" />
                                )}
                                <span>Probar conexión</span>
                              </button>
                              {connResult && (
                                <span
                                  className={`text-[11px] font-medium ${
                                    connResult.connected
                                      ? 'text-emerald-600 dark:text-emerald-400'
                                      : 'text-amber-600 dark:text-amber-400'
                                  }`}
                                >
                                  {connResult.message}
                                </span>
                              )}
                            </div>
                          )}

                          {/* Escaneos recientes en Windows (1 clic) */}
                          <div className="pt-3 border-t border-[var(--layco-border)] space-y-2">
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-[11px] font-bold text-slate-800 dark:text-zinc-200 flex items-center gap-1.5">
                                <FolderOpen className="w-3.5 h-3.5 layco-accent-text" />
                                Escaneos recientes en tu PC
                              </span>
                              <button
                                type="button"
                                onClick={() => void refreshRecentScans()}
                                disabled={loadingRecentScans}
                                className="inline-flex items-center gap-1 h-6 px-2 rounded-md layco-neutral-btn text-[10.5px] font-semibold cursor-pointer disabled:opacity-50"
                              >
                                <RefreshCw className={`w-3 h-3 ${loadingRecentScans ? 'animate-spin' : ''}`} />
                                <span>Actualizar recientes</span>
                              </button>
                            </div>
                            {recentScans.length > 0 ? (
                              <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 max-h-[148px] overflow-y-auto pr-0.5">
                                {recentScans.map((entry) => {
                                  const isImporting = importingRecentPath === entry.path;
                                  return (
                                    <button
                                      key={entry.path}
                                      type="button"
                                      disabled={Boolean(importingRecentPath)}
                                      onClick={() => void handleImportRecentScan(entry)}
                                      className="text-left px-2.5 py-2 rounded-lg border border-[var(--layco-border)] hover:border-[var(--layco-accent)] transition-colors cursor-pointer flex items-center justify-between gap-2 disabled:opacity-50"
                                    >
                                      <div className="min-w-0">
                                        <div className="text-[11px] font-semibold text-slate-900 dark:text-white truncate">
                                          {entry.name}
                                        </div>
                                        <div className="text-[10px] text-slate-500 dark:text-zinc-400 truncate">
                                          {entry.folderName} · {Math.max(1, Math.round(entry.sizeBytes / 1024))} KB
                                        </div>
                                      </div>
                                      {isImporting ? (
                                        <Loader2 className="w-3.5 h-3.5 animate-spin layco-accent-text shrink-0" />
                                      ) : (
                                        <span className="text-[10px] font-bold layco-accent-text shrink-0">
                                          Traer
                                        </span>
                                      )}
                                    </button>
                                  );
                                })}
                              </div>
                            ) : (
                              <div className="text-[11px] text-slate-500 dark:text-zinc-400">
                                Si escaneas con <strong>Escáner de Windows / HP / Epson</strong> y guardas en Documentos o Imágenes, aparecerá aquí listo para importar en 1 clic.
                              </div>
                            )}
                          </div>
                        </div>
                      </div>

                      {/* Scan parameters & Start */}
                      <div className="lg:col-span-5 space-y-3 rounded-2xl border border-[var(--layco-border)] layco-surface p-4 flex flex-col justify-between">
                        <div className="space-y-3">
                          <h3 className="text-xs font-bold text-slate-900 dark:text-white">
                            Ajustes de digitalización
                          </h3>

                          <div>
                            <span className="text-[11px] font-medium text-slate-600 dark:text-zinc-300 block mb-1">
                              Origen de hoja
                            </span>
                            <div className="grid grid-cols-3 gap-1.5">
                              {[
                                { id: 'auto', label: 'Automático' },
                                { id: 'flatbed', label: 'Cama plana' },
                                { id: 'feeder', label: 'Bandeja ADF' },
                              ].map((opt) => (
                                <button
                                  key={opt.id}
                                  type="button"
                                  onClick={() =>
                                    setPaperSource(opt.id as 'auto' | 'flatbed' | 'feeder')
                                  }
                                  className={`h-8 rounded-lg text-[11px] font-semibold cursor-pointer ${
                                    paperSource === opt.id ? 'layco-pill-active' : 'layco-neutral-btn'
                                  }`}
                                >
                                  {opt.label}
                                </button>
                              ))}
                            </div>
                          </div>

                          <div>
                            <span className="text-[11px] font-medium text-slate-600 dark:text-zinc-300 block mb-1">
                              Resolución (DPI)
                            </span>
                            <div className="grid grid-cols-4 gap-1.5">
                              {([150, 200, 300, 600] as const).map((val) => (
                                <button
                                  key={val}
                                  type="button"
                                  onClick={() => setDpi(val)}
                                  className={`h-8 rounded-lg text-xs font-mono font-semibold cursor-pointer ${
                                    dpi === val ? 'layco-pill-active' : 'layco-neutral-btn'
                                  }`}
                                >
                                  {val}
                                </button>
                              ))}
                            </div>
                          </div>

                          <div>
                            <span className="text-[11px] font-medium text-slate-600 dark:text-zinc-300 block mb-1">
                              Modo de color
                            </span>
                            <div className="grid grid-cols-3 gap-1.5">
                              {[
                                { id: 'color', label: 'Color' },
                                { id: 'grayscale', label: 'Grises' },
                                { id: 'bw', label: 'B/N' },
                              ].map((opt) => (
                                <button
                                  key={opt.id}
                                  type="button"
                                  onClick={() => setScanColor(opt.id as 'color' | 'grayscale' | 'bw')}
                                  className={`h-8 rounded-lg text-xs font-semibold cursor-pointer ${
                                    scanColor === opt.id ? 'layco-pill-active' : 'layco-neutral-btn'
                                  }`}
                                >
                                  {opt.label}
                                </button>
                              ))}
                            </div>
                          </div>

                          <div>
                            <span className="text-[11px] font-medium text-slate-600 dark:text-zinc-300 block mb-1">
                              Hoja destino
                            </span>
                            <div className="grid grid-cols-3 gap-1.5">
                              {(['Carta', 'A4', 'Oficio'] as PaperPresetId[]).map((preset) => (
                                <button
                                  key={preset}
                                  type="button"
                                  onClick={() => setPaperPreset(preset)}
                                  className={`h-8 rounded-lg text-xs font-semibold cursor-pointer ${
                                    paperPreset === preset ? 'layco-pill-active' : 'layco-neutral-btn'
                                  }`}
                                >
                                  {preset}
                                </button>
                              ))}
                            </div>
                          </div>
                        </div>

                        <div className="space-y-2 pt-3 border-t border-[var(--layco-border)]">
                          <button
                            type="button"
                            disabled={scanning}
                            onClick={() => void handleRunWiaScan('auto')}
                            className="w-full h-10 rounded-xl layco-accent-btn text-xs font-bold flex items-center justify-center gap-2 cursor-pointer disabled:opacity-45"
                          >
                            {scanning ? (
                              <Loader2 className="w-4 h-4 animate-spin" />
                            ) : (
                              <ScanLine className="w-4 h-4" />
                            )}
                            <span>
                              {scanning
                                ? 'Escaneando documento...'
                                : devices.length > 0
                                  ? 'Escanear desde impresora'
                                  : 'Escanear con asistente Windows'}
                            </span>
                          </button>
                          <div className="grid grid-cols-2 gap-1.5">
                            <button
                              type="button"
                              disabled={scanning}
                              onClick={() => void handleRunWiaScan('dialog')}
                              className="h-8 rounded-lg layco-neutral-btn text-[11px] font-semibold cursor-pointer disabled:opacity-45"
                            >
                              Selector WIA
                            </button>
                            <button
                              type="button"
                              onClick={() => void handleLaunchWindowsScan()}
                              className="h-8 rounded-lg layco-neutral-btn text-[11px] font-semibold inline-flex items-center justify-center gap-1 cursor-pointer"
                            >
                              <ExternalLink className="w-3 h-3" />
                              <span>Escáner Windows</span>
                            </button>
                          </div>
                        </div>
                      </div>
                    </div>
                  )}
                </>
              )}

              {sourceTab === 'camera' && (
                <div className="rounded-2xl border border-[var(--layco-border)] layco-surface p-4 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h3 className="text-xs font-bold text-slate-900 dark:text-white">
                        Captura de documento con cámara
                      </h3>
                      <p className="text-[11px] text-slate-500 dark:text-zinc-400">
                        Coloca el documento plano con buena luz. Luego podrás limpiarlo, rotarlo y recortarlo.
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      {videoDevices.length > 1 && (
                        <select
                          aria-label="Seleccionar cámara"
                          value={selectedCameraId}
                          onChange={(e) => {
                            const nextId = e.target.value;
                            setSelectedCameraId(nextId);
                            void startCamera(nextId);
                          }}
                          className="h-8 px-2.5 rounded-lg border border-[var(--layco-border)] layco-surface text-xs text-slate-800 dark:text-zinc-200 max-w-[180px]"
                        >
                          {videoDevices.map((cam, idx) => (
                            <option key={cam.deviceId || idx} value={cam.deviceId}>
                              {cam.label || `Cámara ${idx + 1}`}
                            </option>
                          ))}
                        </select>
                      )}
                      <button
                        type="button"
                        onClick={() => setMirrorCamera((v) => !v)}
                        className={`h-8 px-2.5 rounded-lg text-xs font-semibold inline-flex items-center gap-1 cursor-pointer ${
                          mirrorCamera ? 'layco-pill-active' : 'layco-neutral-btn'
                        }`}
                      >
                        <FlipHorizontal2 className="w-3.5 h-3.5" />
                        <span>Espejo</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => void startCamera()}
                        className="h-8 px-3 rounded-lg layco-neutral-btn text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        <RefreshCw className="w-3.5 h-3.5" />
                        <span>Reiniciar</span>
                      </button>
                    </div>
                  </div>

                  {cameraError ? (
                    <div className="rounded-xl border border-dashed border-[var(--layco-border)] p-8 text-center space-y-3">
                      <Camera className="w-8 h-8 mx-auto text-slate-400" />
                      <p className="text-xs text-slate-600 dark:text-zinc-300 max-w-md mx-auto">
                        {cameraError}
                      </p>
                      <div className="flex flex-wrap items-center justify-center gap-2">
                        <button
                          type="button"
                          onClick={() => fileInputRef.current?.click()}
                          className="h-9 px-4 rounded-xl layco-accent-btn text-xs font-semibold cursor-pointer"
                        >
                          Subir imagen o PDF escaneado
                        </button>
                        <button
                          type="button"
                          onClick={() => void handlePasteFromClipboardButton()}
                          className="h-9 px-4 rounded-xl layco-neutral-btn text-xs font-semibold cursor-pointer"
                        >
                          Pegar desde portapapeles
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="relative rounded-xl overflow-hidden bg-black border border-[var(--layco-border)] aspect-video max-h-[360px] mx-auto flex items-center justify-center">
                      <video
                        ref={videoRef}
                        playsInline
                        muted
                        style={mirrorCamera ? { transform: 'scaleX(-1)' } : undefined}
                        className="w-full h-full object-contain"
                      />
                      <div className="pointer-events-none absolute inset-5 border-2 border-dashed border-white/55 rounded-xl" />
                    </div>
                  )}

                  <div className="flex justify-end">
                    <button
                      type="button"
                      disabled={!cameraReady}
                      onClick={() => void handleCaptureCameraFrame()}
                      className="h-10 px-5 rounded-xl layco-accent-btn text-xs font-bold inline-flex items-center gap-2 cursor-pointer disabled:opacity-45"
                    >
                      <Camera className="w-4 h-4" />
                      <span>Capturar hoja y verificar</span>
                    </button>
                  </div>
                </div>
              )}

              {sourceTab === 'file' && (
                <div className="rounded-2xl border-2 border-dashed border-[var(--layco-border)] layco-surface p-8 text-center space-y-4">
                  <Upload className="w-9 h-9 mx-auto layco-accent-text" />
                  <div className="space-y-1">
                    <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                      Arrastra, pega (Ctrl+V) o carga tu imagen o PDF escaneado
                    </h3>
                    <p className="text-xs text-slate-500 dark:text-zinc-400 max-w-md mx-auto">
                      Compatible con PNG, JPG, WebP, BMP y documentos PDF escaneados desde cualquier impresora o celular.
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center justify-center gap-2.5">
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="h-10 px-5 rounded-xl layco-accent-btn text-xs font-bold inline-flex items-center gap-2 cursor-pointer"
                    >
                      <ImagePlus className="w-4 h-4" />
                      <span>Elegir archivo (Imagen o PDF)</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => void handlePasteFromClipboardButton()}
                      className="h-10 px-4 rounded-xl layco-neutral-btn text-xs font-semibold inline-flex items-center gap-2 cursor-pointer"
                    >
                      <ClipboardPaste className="w-4 h-4 layco-accent-text" />
                      <span>Pegar captura (Ctrl+V)</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleLaunchWindowsScan()}
                      className="h-10 px-4 rounded-xl layco-neutral-btn text-xs font-semibold inline-flex items-center gap-2 cursor-pointer"
                    >
                      <ExternalLink className="w-4 h-4" />
                      <span>Escáner de Windows</span>
                    </button>
                  </div>
                </div>
              )}

              <input
                ref={fileInputRef}
                type="file"
                accept="image/*,.pdf,application/pdf"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) {
                    void loadAnyScanFile(file, 'Archivo importado');
                  }
                  e.target.value = '';
                }}
              />
            </>
          ) : (
            /* STEP 2: SAFETY GUARD ("SEGURO DE TODO") + EDIT / PRINT */
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
              {/* Preview pane */}
              <div className="lg:col-span-7 flex flex-col gap-3">
                <div className="rounded-2xl border border-[var(--layco-border)] bg-black/15 dark:bg-black/45 p-4 flex items-center justify-center min-h-[340px] max-h-[430px] overflow-hidden relative">
                  {(processingEdit || loadingPdfPage) && (
                    <div className="absolute top-3 right-3 px-2.5 py-1 rounded-lg bg-black/70 text-white text-[11px] flex items-center gap-1.5">
                      <Loader2 className="w-3 h-3 animate-spin" />
                      <span>Ajustando...</span>
                    </div>
                  )}
                  {sourcePdfFile && pdfPageCount > 1 && (
                    <div className="absolute bottom-3 left-1/2 -translate-x-1/2 flex items-center gap-2 px-3 py-1.5 rounded-xl bg-black/75 text-white text-xs shadow-lg">
                      <button
                        type="button"
                        onClick={() => void handleChangePdfPage(pdfPageNumber - 1)}
                        disabled={pdfPageNumber <= 1 || loadingPdfPage}
                        className="p-0.5 rounded hover:bg-white/15 disabled:opacity-35 cursor-pointer"
                        aria-label="Página anterior del PDF"
                      >
                        <ChevronLeft className="w-4 h-4" />
                      </button>
                      <span className="font-mono tabular-nums text-[11px] font-semibold">
                        Página {pdfPageNumber} / {pdfPageCount}
                      </span>
                      <button
                        type="button"
                        onClick={() => void handleChangePdfPage(pdfPageNumber + 1)}
                        disabled={pdfPageNumber >= pdfPageCount || loadingPdfPage}
                        className="p-0.5 rounded hover:bg-white/15 disabled:opacity-35 cursor-pointer"
                        aria-label="Página siguiente del PDF"
                      >
                        <ChevronRight className="w-4 h-4" />
                      </button>
                    </div>
                  )}
                  {processedPreviewUrl ? (
                    <img
                      src={processedPreviewUrl}
                      alt="Vista previa escaneada"
                      className="max-h-[385px] max-w-full object-contain rounded-lg shadow-xl border border-white/20 bg-white"
                    />
                  ) : (
                    <Loader2 className="w-7 h-7 animate-spin layco-accent-text" />
                  )}
                </div>

                {/* Integrity status bar */}
                {integrity && (
                  <div
                    className={`rounded-xl border px-3.5 py-2.5 flex items-start gap-2.5 text-xs ${
                      integrity.passed
                        ? 'border-emerald-300 dark:border-emerald-800/70 bg-emerald-50/80 dark:bg-emerald-950/30 text-emerald-900 dark:text-emerald-200'
                        : 'border-amber-300 dark:border-amber-700 bg-amber-50/85 dark:bg-amber-950/35 text-amber-900 dark:text-amber-200'
                    }`}
                  >
                    {integrity.passed ? (
                      <ShieldCheck className="w-4 h-4 shrink-0 mt-0.5 text-emerald-600 dark:text-emerald-400" />
                    ) : (
                      <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5 text-amber-600 dark:text-amber-400" />
                    )}
                    <div className="flex-1 space-y-1">
                      <div className="font-semibold flex items-center justify-between gap-2">
                        <span>{integrity.message}</span>
                        {processedDims && (
                          <span className="font-mono text-[10.5px] opacity-80 tabular-nums shrink-0">
                            {processedDims.w}×{processedDims.h}px
                          </span>
                        )}
                      </div>
                      <div className="text-[11px] opacity-85">
                        Origen: <strong>{rawDeviceLabel}</strong>
                      </div>
                      {!integrity.passed && (
                        <label className="inline-flex items-center gap-2 pt-1 font-semibold cursor-pointer">
                          <input
                            type="checkbox"
                            checked={safetyConfirmed}
                            onChange={(e) => setSafetyConfirmed(e.target.checked)}
                            className="w-3.5 h-3.5 accent-[var(--layco-accent)]"
                          />
                          <span>Confirmo que el escaneo es correcto y deseo usarlo igual</span>
                        </label>
                      )}
                    </div>
                  </div>
                )}
              </div>

              {/* Adjustments & Commit Actions */}
              <div className="lg:col-span-5 flex flex-col justify-between gap-4">
                <div className="rounded-2xl border border-[var(--layco-border)] layco-surface p-4 space-y-3">
                  <div className="flex items-center justify-between">
                    <h3 className="text-xs font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                      <Wand2 className="w-3.5 h-3.5 layco-accent-text" />
                      Seguro y mejora rápida
                    </h3>
                    <button
                      type="button"
                      onClick={handleResetScan}
                      className="text-[11px] font-semibold layco-accent-text hover:underline cursor-pointer"
                    >
                      Volver a escanear
                    </button>
                  </div>

                  {/* Presets de acabado */}
                  <div>
                    <span className="text-[11px] font-medium text-slate-600 dark:text-zinc-300 block mb-1">
                      Acabado inteligente
                    </span>
                    <div className="grid grid-cols-2 gap-1.5">
                      {[
                        { id: 'document', label: 'Documento nítido' },
                        { id: 'photo', label: 'Foto / Color fiel' },
                        { id: 'bw-copy', label: 'Fotocopia B/N' },
                        { id: 'original', label: 'Sin filtro' },
                      ].map((p) => (
                        <button
                          key={p.id}
                          type="button"
                          onClick={() => applyTonePreset(p.id as ScanTonePreset)}
                          className={`h-8 rounded-lg text-[11px] font-semibold cursor-pointer ${
                            tonePreset === p.id ? 'layco-pill-active' : 'layco-neutral-btn'
                          }`}
                        >
                          {p.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="grid grid-cols-3 gap-1.5">
                    <button
                      type="button"
                      onClick={() => setRotationDeg((r) => (r + 90) % 360)}
                      className="h-8 px-2 rounded-lg layco-neutral-btn text-[11px] font-semibold flex items-center justify-center gap-1 cursor-pointer"
                    >
                      <RotateCw className="w-3.5 h-3.5" />
                      <span>{rotationDeg}°</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setFlipHorizontal((v) => !v)}
                      className={`h-8 px-2 rounded-lg text-[11px] font-semibold flex items-center justify-center gap-1 cursor-pointer ${
                        flipHorizontal ? 'layco-pill-active' : 'layco-neutral-btn'
                      }`}
                    >
                      <FlipHorizontal2 className="w-3.5 h-3.5" />
                      <span>Voltear</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setGrayscaleOutput((v) => !v)}
                      className={`h-8 px-2 rounded-lg text-[11px] font-semibold flex items-center justify-center gap-1 cursor-pointer ${
                        grayscaleOutput ? 'layco-pill-active' : 'layco-neutral-btn'
                      }`}
                    >
                      <Sparkles className="w-3.5 h-3.5" />
                      <span>Grises</span>
                    </button>
                  </div>

                  {/* Brillo / Contraste / Recorte */}
                  <div className="space-y-2">
                    <div>
                      <div className="flex items-center justify-between text-[11px] mb-0.5">
                        <span className="text-slate-600 dark:text-zinc-300 font-medium">Brillo</span>
                        <span className="font-mono font-bold tabular-nums">{brightnessPct}%</span>
                      </div>
                      <input
                        type="range"
                        min={80}
                        max={135}
                        step={1}
                        value={brightnessPct}
                        onChange={(e) => setBrightnessPct(Number(e.target.value))}
                        className="w-full accent-[var(--layco-accent)] cursor-pointer"
                      />
                    </div>
                    <div>
                      <div className="flex items-center justify-between text-[11px] mb-0.5">
                        <span className="text-slate-600 dark:text-zinc-300 font-medium">Contraste</span>
                        <span className="font-mono font-bold tabular-nums">{contrastPct}%</span>
                      </div>
                      <input
                        type="range"
                        min={85}
                        max={160}
                        step={1}
                        value={contrastPct}
                        onChange={(e) => setContrastPct(Number(e.target.value))}
                        className="w-full accent-[var(--layco-accent)] cursor-pointer"
                      />
                    </div>
                    <div>
                      <div className="flex items-center justify-between text-[11px] mb-0.5">
                        <span className="text-slate-600 dark:text-zinc-300 font-medium">
                          Recorte seguro de bordes
                        </span>
                        <span className="font-mono font-bold tabular-nums">{trimMarginPct}%</span>
                      </div>
                      <input
                        type="range"
                        min={0}
                        max={10}
                        step={1}
                        value={trimMarginPct}
                        onChange={(e) => setTrimMarginPct(Number(e.target.value))}
                        className="w-full accent-[var(--layco-accent)] cursor-pointer"
                      />
                    </div>
                  </div>

                  <div>
                    <span className="text-[11px] font-medium text-slate-600 dark:text-zinc-300 block mb-1">
                      Formato de hoja al insertar / imprimir
                    </span>
                    <div className="grid grid-cols-3 gap-1.5">
                      {(['Carta', 'A4', 'Oficio'] as PaperPresetId[]).map((preset) => (
                        <button
                          key={preset}
                          type="button"
                          onClick={() => setPaperPreset(preset)}
                          className={`h-8 rounded-lg text-xs font-semibold cursor-pointer ${
                            paperPreset === preset ? 'layco-pill-active' : 'layco-neutral-btn'
                          }`}
                        >
                          {preset}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="space-y-1.5 pt-2 border-t border-[var(--layco-border)] text-xs">
                    <label className="flex items-center gap-2 cursor-pointer text-slate-700 dark:text-zinc-200">
                      <input
                        type="checkbox"
                        checked={saveAssetBackup}
                        onChange={(e) => setSaveAssetBackup(e.target.checked)}
                        className="w-3.5 h-3.5 accent-[var(--layco-accent)]"
                      />
                      <span>Guardar copia de respaldo en Assets automáticamente</span>
                    </label>
                    <label className="flex items-center justify-between gap-2 cursor-pointer text-slate-700 dark:text-zinc-200">
                      <span className="flex items-center gap-2">
                        <input
                          type="checkbox"
                          checked={addScanCharge}
                          onChange={(e) => setAddScanCharge(e.target.checked)}
                          className="w-3.5 h-3.5 accent-[var(--layco-accent)]"
                        />
                        <span>Sumar cobro de escáner a la calculadora</span>
                      </span>
                      <span className="font-mono font-bold layco-accent-text tabular-nums">
                        +{formatMoney(scannerPrice, currencySymbol)}
                      </span>
                    </label>
                  </div>
                </div>

                {/* Primary Commit Buttons */}
                <div className="space-y-2">
                  <button
                    type="button"
                    disabled={committing || !processedFile || !safetyConfirmed}
                    onClick={() => void handleCommit('edit')}
                    className="w-full h-11 rounded-xl layco-accent-btn text-xs font-bold flex items-center justify-center gap-2 cursor-pointer disabled:opacity-45"
                  >
                    {committing ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <FileImage className="w-4 h-4" />
                    )}
                    <span>
                      {hasActiveProject
                        ? 'Editar como imagen en el lienzo'
                        : 'Abrir en editor como imagen editable'}
                    </span>
                  </button>

                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      disabled={committing || !processedFile || !safetyConfirmed}
                      onClick={() => void handleCommit('print')}
                      className="h-10 rounded-xl layco-neutral-btn text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-45"
                    >
                      <Printer className="w-4 h-4 layco-accent-text" />
                      <span>Imprimir directo</span>
                    </button>
                    <button
                      type="button"
                      disabled={committing || !processedFile || !safetyConfirmed}
                      onClick={() => void handleCommit('asset')}
                      className="h-10 rounded-xl layco-neutral-btn text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-45"
                    >
                      <ImagePlus className="w-4 h-4" />
                      <span>Guardar en Assets</span>
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
