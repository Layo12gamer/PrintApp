import { getImageAsset } from './db';
import {
  getHeaderFooterBandRectMm,
  resolvePageHeaderFooter,
} from './headerFooterUtils';
import {
  drawVectorNodesPathOnCtx,
  normalizeCornerRadiiMm,
  renderCompleteShapeOnCtx,
  resolveCanvasFill,
  VECTOR_ICONS,
} from './vectorLibrary';
import {
  isDrawingElement,
  isIconElement,
  isImageElement,
  isShapeElement,
  isTextElement,
  type FillStyle,
  type PageDocument,
  type PrintPaperFormat,
  type PrintProject,
} from '../types/print';

/**
 * Adaptador de plataforma para Print App.
 * Usa el puente seguro de Electron en escritorio y las APIs del navegador en web.
 */

export interface PlatformEnvironmentInfo {
  runtime: 'web' | 'electron';
  platformLabel: string;
  supportsNativePrint: boolean;
  supportsNativeFileSystem: boolean;
}

export interface SaveFileFilter {
  name: string;
  extensions: string[];
}

export interface LaycoDesktopBridge {
  isElectron?: boolean;
  saveFile?: (
    bytes: Uint8Array,
    defaultFileName: string,
    filters?: SaveFileFilter[]
  ) => Promise<boolean>;
  listPrinters?: () => Promise<{ ok: boolean; defaultPrinter?: string; printers: Array<{ name: string; isDefault: boolean; isValid: boolean; canDuplex: boolean; paperSizes?: Array<{ name: string; width: number; height: number }> }>; message?: string }>;
  printPdf?: (
    bytes: Uint8Array,
    jobTitle: string,
    options?: {
      printerName?: string;
      copies?: number;
      collate?: boolean;
      orientation?: 'vertical' | 'horizontal';
      paperFormat?: PrintPaperFormat;
      pageWidthMm?: number;
      pageHeightMm?: number;
      uniformPageSize?: boolean;
      duplex?: 'single' | 'double';
      colorMode?: 'color' | 'grayscale';
      quality?: 'draft' | 'normal' | 'high';
    }
  ) => Promise<{ printed: boolean; message?: string }>;
  readClipboardImages?: () => Promise<
    Array<{ name: string; mimeType: string; data: Uint8Array }>
  >;
}


export interface DesktopUpdateStatus {
  state: string;
  version?: string;
  releaseName?: string;
  releaseNotes?: string;
  percent?: number;
  transferred?: number;
  total?: number;
  bytesPerSecond?: number;
  autoDownload?: boolean;
  message?: string;
  checkedAt?: number;
  releaseDate?: string;
}

export interface ScannerDeviceInfo {
  id: string;
  name: string;
  manufacturer?: string;
  description?: string;
  port?: string;
  driverType: 'wia' | 'wia32' | 'winrt' | 'escl' | 'camera' | 'file';
}

export interface ScannerConnectionCheckResult {
  ok: boolean;
  connected: boolean;
  supported: boolean;
  deviceName?: string;
  hasFeeder?: boolean;
  itemsCount?: number;
  message: string;
}

export interface ScannerAcquireOptions {
  deviceId?: string;
  dpi?: 150 | 200 | 300 | 600;
  colorMode?: 'color' | 'grayscale' | 'bw';
  sourceMode?: 'auto' | 'silent' | 'dialog';
  paperSource?: 'auto' | 'flatbed' | 'feeder';
}

export interface ScannerAcquireResult {
  ok: boolean;
  supported: boolean;
  canceled?: boolean;
  bytes?: Uint8Array;
  mimeType?: string;
  fileName?: string;
  deviceName?: string;
  message?: string;
  viaLocalBridge?: boolean;
}

export interface ScannerDiscoveryResult {
  ok: boolean;
  supported: boolean;
  devices: ScannerDeviceInfo[];
  installedPrinters?: string[];
  imagingDevices?: string[];
  enginesChecked?: string[];
  wiaServiceStatus?: string;
  viaLocalBridge?: boolean;
  message?: string;
}

export interface PrintAppDesktopBridge extends LaycoDesktopBridge {
  getVersion: () => Promise<string>;
  checkForUpdates: () => Promise<{ state: string; version?: string; message?: string }>;
  downloadUpdate?: () => Promise<{ state: string; message?: string }>;
  installUpdate?: (opts?: { silent?: boolean }) => Promise<{ ok: boolean; message?: string }>;
  setUpdaterPrefs?: (prefs: { autoCheck?: boolean; autoDownload?: boolean }) => Promise<{ autoCheck: boolean; autoDownload: boolean }>;
  loadPersistentSettings?: () => Promise<Record<string, unknown> | null>;
  savePersistentSettings?: (settingsObj: unknown) => Promise<{ ok: boolean; message?: string }>;
  openReleasesPage?: () => Promise<void>;
  selectCvRepoFolder?: () => Promise<{ canceled: boolean; folderPath?: string }>;
  saveFileToFolder?: (
    folderPath: string,
    fileName: string,
    bytes: Uint8Array
  ) => Promise<{ ok: boolean; filePath?: string; message?: string }>;
  openFolder?: (folderPath: string) => Promise<{ ok: boolean; message?: string }>;
  listScanners?: () => Promise<ScannerDiscoveryResult>;
  checkScannerConnection?: (deviceId: string) => Promise<ScannerConnectionCheckResult>;
  scanDocument?: (options?: ScannerAcquireOptions) => Promise<ScannerAcquireResult>;
  openWindowsScan?: () => Promise<{ ok: boolean; launched?: string }>;
  listRecentScans?: () => Promise<{ ok: boolean; files: RecentScanFileEntry[] }>;
  readRecentScanFile?: (filePath: string) => Promise<{
    ok: boolean;
    fileName?: string;
    mimeType?: string;
    bytes?: Uint8Array;
    message?: string;
  }>;
  onUpdateStatus: (
    callback: (payload: DesktopUpdateStatus) => void
  ) => () => void;
}

export interface RecentScanFileEntry {
  path: string;
  name: string;
  folderName: string;
  sizeBytes: number;
  modifiedAt: number;
}

declare global {
  interface Window {
    laycoDesktop?: LaycoDesktopBridge;
    printAppDesktop?: PrintAppDesktopBridge;
  }
}

function getDesktopBridge(): LaycoDesktopBridge | undefined {
  if (typeof window === 'undefined') return undefined;
  return window.printAppDesktop ?? window.laycoDesktop;
}

export function getPlatformEnvironmentInfo(): PlatformEnvironmentInfo {
  const bridge = getDesktopBridge();
  if (bridge?.isElectron) {
    return {
      runtime: 'electron',
      platformLabel: 'Escritorio Windows',
      supportsNativePrint: typeof bridge.printPdf === 'function',
      supportsNativeFileSystem: typeof bridge.saveFile === 'function',
    };
  }
  return {
    runtime: 'web',
    platformLabel: 'Aplicación web',
    supportsNativePrint: false,
    supportsNativeFileSystem: false,
  };
}

const LOCAL_SCANNER_BRIDGE_URL = 'http://127.0.0.1:48921';

function decodeBase64ToUint8Array(base64: string): Uint8Array {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

async function fetchLocalBridgeJson<T>(
  routePath: string,
  options: { method?: 'GET' | 'POST'; body?: unknown; timeoutMs: number }
): Promise<T | null> {
  if (typeof fetch !== 'function') return null;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), options.timeoutMs);
  try {
    const res = await fetch(`${LOCAL_SCANNER_BRIDGE_URL}${routePath}`, {
      method: options.method ?? 'GET',
      headers: options.body !== undefined ? { 'Content-Type': 'application/json' } : undefined,
      body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
      signal: controller.signal,
    });
    if (!res.ok) return null;
    return (await res.json()) as T;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

async function isLocalScannerBridgeAlive(): Promise<boolean> {
  const health = await fetchLocalBridgeJson<{ ok?: boolean }>('/health', {
    method: 'GET',
    timeoutMs: 1100,
  });
  return Boolean(health?.ok);
}

export async function listPlatformScanners(): Promise<ScannerDiscoveryResult> {
  const bridge = window.printAppDesktop;
  if (bridge?.isElectron && typeof bridge.listScanners === 'function') {
    return bridge.listScanners();
  }
  if (await isLocalScannerBridgeAlive()) {
    const remote = await fetchLocalBridgeJson<ScannerDiscoveryResult>('/scanners', {
      method: 'GET',
      timeoutMs: 17000,
    });
    if (remote) {
      return { ...remote, viaLocalBridge: true };
    }
  }
  return {
    ok: false,
    supported: false,
    devices: [],
    installedPrinters: [],
    message:
      'El navegador web no puede acceder por sí solo al puerto USB/WIA de tu impresora. Si abres Print App Desktop en esta PC se conectará automáticamente; también puedes abrir "Escáner de Windows" y pegar aquí con Ctrl+V.',
  };
}

export async function checkPlatformScannerConnection(
  deviceId: string
): Promise<ScannerConnectionCheckResult> {
  const bridge = window.printAppDesktop;
  if (bridge?.isElectron && typeof bridge.checkScannerConnection === 'function') {
    return bridge.checkScannerConnection(deviceId);
  }
  if (await isLocalScannerBridgeAlive()) {
    const remote = await fetchLocalBridgeJson<ScannerConnectionCheckResult>('/check', {
      method: 'POST',
      body: { deviceId },
      timeoutMs: 20000,
    });
    if (remote) return remote;
  }
  return {
    ok: false,
    connected: false,
    supported: false,
    message: 'Verificación WIA disponible en Print App Desktop (Windows).',
  };
}

export async function scanPlatformDocument(
  options: ScannerAcquireOptions
): Promise<ScannerAcquireResult> {
  const bridge = window.printAppDesktop;
  if (bridge?.isElectron && typeof bridge.scanDocument === 'function') {
    return bridge.scanDocument(options);
  }
  if (await isLocalScannerBridgeAlive()) {
    const remote = await fetchLocalBridgeJson<
      Omit<ScannerAcquireResult, 'bytes'> & { bytesBase64?: string }
    >('/scan', {
      method: 'POST',
      body: options,
      timeoutMs: 115000,
    });
    if (remote) {
      return {
        ...remote,
        bytes: remote.bytesBase64 ? decodeBase64ToUint8Array(remote.bytesBase64) : undefined,
        viaLocalBridge: true,
      };
    }
  }
  return {
    ok: false,
    supported: false,
    message: 'El escaneo directo WIA requiere Print App instalado en Windows (o abierto en segundo plano).',
  };
}

export async function openPlatformWindowsScan(): Promise<{
  ok: boolean;
  via: 'electron' | 'bridge' | 'uri';
  launched?: string;
}> {
  const bridge = window.printAppDesktop;
  if (bridge?.isElectron && typeof bridge.openWindowsScan === 'function') {
    const res = await bridge.openWindowsScan();
    return { ok: Boolean(res?.ok), via: 'electron', launched: res?.launched };
  }
  if (await isLocalScannerBridgeAlive()) {
    const remote = await fetchLocalBridgeJson<{ ok: boolean; launched?: string }>(
      '/open-windows-scan',
      { method: 'POST', body: {}, timeoutMs: 8000 }
    );
    if (remote?.ok) {
      return { ok: true, via: 'bridge', launched: remote.launched };
    }
  }
  if (typeof document !== 'undefined') {
    const link = document.createElement('a');
    link.href = 'ms-scanner:';
    link.style.display = 'none';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  }
  return { ok: true, via: 'uri' };
}

export async function listPlatformRecentScans(): Promise<RecentScanFileEntry[]> {
  const bridge = window.printAppDesktop;
  if (bridge?.isElectron && typeof bridge.listRecentScans === 'function') {
    const res = await bridge.listRecentScans();
    return res?.ok ? res.files : [];
  }
  if (await isLocalScannerBridgeAlive()) {
    const remote = await fetchLocalBridgeJson<{ ok: boolean; files: RecentScanFileEntry[] }>(
      '/recent-scans',
      { method: 'GET', timeoutMs: 5000 }
    );
    if (remote?.ok && Array.isArray(remote.files)) {
      return remote.files;
    }
  }
  return [];
}

export async function readPlatformRecentScanFile(filePath: string): Promise<{
  ok: boolean;
  fileName?: string;
  mimeType?: string;
  bytes?: Uint8Array;
  message?: string;
}> {
  const bridge = window.printAppDesktop;
  if (bridge?.isElectron && typeof bridge.readRecentScanFile === 'function') {
    return bridge.readRecentScanFile(filePath);
  }
  if (await isLocalScannerBridgeAlive()) {
    const remote = await fetchLocalBridgeJson<{
      ok: boolean;
      fileName?: string;
      mimeType?: string;
      bytesBase64?: string;
      message?: string;
    }>('/read-scan-file', {
      method: 'POST',
      body: { filePath },
      timeoutMs: 25000,
    });
    if (remote) {
      return {
        ...remote,
        bytes: remote.bytesBase64 ? decodeBase64ToUint8Array(remote.bytesBase64) : undefined,
      };
    }
  }
  return { ok: false, message: 'No disponible sin Print App Desktop en Windows.' };
}

export async function loadPlatformPersistentSettings<T = Record<string, unknown>>(): Promise<T | null> {
  const bridge = window.printAppDesktop;
  if (bridge?.isElectron && typeof bridge.loadPersistentSettings === 'function') {
    try {
      const data = await bridge.loadPersistentSettings();
      return (data as T | null) ?? null;
    } catch {
      return null;
    }
  }
  return null;
}

export async function savePlatformPersistentSettings(settingsObj: unknown): Promise<void> {
  const bridge = window.printAppDesktop;
  if (bridge?.isElectron && typeof bridge.savePersistentSettings === 'function') {
    try {
      await bridge.savePersistentSettings(settingsObj);
    } catch {
      // Non-fatal persistent backup write
    }
  }
}

export async function saveBlobToUserDevice(
  blob: Blob,
  filename: string,
  filters?: SaveFileFilter[]
): Promise<void> {
  const bridge = getDesktopBridge();
  if (bridge?.isElectron && typeof bridge.saveFile === 'function') {
    const buffer = await blob.arrayBuffer();
    const saved = await bridge.saveFile(new Uint8Array(buffer), filename, filters);
    if (saved) return;
  }

  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 10000);
}

export async function triggerPlatformPdfPrint(options: {
  iframeElement?: HTMLIFrameElement | null;
  iframeWindow?: Window | null;
  pdfBytes?: Uint8Array | null;
  jobTitle: string;
  printOptions?: {
    printerName?: string;
    copies?: number;
    collate?: boolean;
    orientation?: 'vertical' | 'horizontal';
    paperFormat?: PrintPaperFormat;
    pageWidthMm?: number;
    pageHeightMm?: number;
    uniformPageSize?: boolean;
    duplex?: 'single' | 'double';
    colorMode?: 'color' | 'grayscale';
    quality?: 'draft' | 'normal' | 'high';
  };
}): Promise<{ usedNativeBridge: boolean; printedDirectly?: boolean }> {
  const bridge = getDesktopBridge();
  if (bridge?.isElectron && typeof bridge.printPdf === 'function' && options.pdfBytes) {
    const result = await bridge.printPdf(options.pdfBytes, options.jobTitle, options.printOptions);
    if (result.printed) return { usedNativeBridge: true, printedDirectly: true };
    throw new Error(result.message || 'Windows no pudo enviar el documento a la impresora predeterminada.');
  }

  // Web printing: populate a real printable PDF Blob URL into the iframe so browser print preview matches 1:1
  if (options.pdfBytes && typeof document !== 'undefined') {
    const blob = new Blob([options.pdfBytes.slice()], { type: 'application/pdf' });
    const blobUrl = URL.createObjectURL(blob);
    const targetIframe = options.iframeElement ?? document.createElement('iframe');
    const createdTemporary = !options.iframeElement;

    if (createdTemporary) {
      targetIframe.style.position = 'fixed';
      targetIframe.style.left = '-9999px';
      targetIframe.style.top = '0';
      targetIframe.style.width = '2px';
      targetIframe.style.height = '2px';
      targetIframe.style.opacity = '0';
      targetIframe.style.border = '0';
      targetIframe.style.pointerEvents = 'none';
      document.body.appendChild(targetIframe);
    }

    await new Promise<void>((resolve) => {
      let settled = false;
      const done = () => {
        if (settled) return;
        settled = true;
        resolve();
      };
      const fallbackTimer = setTimeout(done, 750);
      targetIframe.onload = () => {
        clearTimeout(fallbackTimer);
        setTimeout(done, 60);
      };
      targetIframe.src = blobUrl;
    });

    try {
      const win = targetIframe.contentWindow;
      if (win) {
        win.focus();
        win.print();
      } else {
        window.print();
      }
    } finally {
      setTimeout(() => {
        URL.revokeObjectURL(blobUrl);
        if (createdTemporary && targetIframe.parentNode) {
          targetIframe.parentNode.removeChild(targetIframe);
        }
      }, 90_000);
    }
    return { usedNativeBridge: false };
  }

  if (options.iframeWindow) {
    options.iframeWindow.focus();
    options.iframeWindow.print();
  } else {
    window.print();
  }
  return { usedNativeBridge: false };
}

function fillToCss(fill?: FillStyle): string {
  if (!fill || fill.type === 'none') return '#FFFFFF';
  if (fill.type === 'solid') return fill.color || '#FFFFFF';
  const c1 = fill.color || '#FFFFFF';
  const c2 = fill.secondaryColor || c1;
  if (fill.type === 'radial') {
    const cx = Math.round((fill.radialCenterX ?? 0.5) * 100);
    const cy = Math.round((fill.radialCenterY ?? 0.5) * 100);
    if (fill.stops && fill.stops.length >= 2) {
      return `radial-gradient(circle at ${cx}% ${cy}%, ${fill.stops
        .map((s) => `${s.color} ${Math.round(s.offset * 100)}%`)
        .join(', ')})`;
    }
    return `radial-gradient(circle at ${cx}% ${cy}%, ${c1}, ${c2})`;
  }
  const angle = fill.angle ?? 135;
  if (fill.stops && fill.stops.length >= 2) {
    return `linear-gradient(${angle}deg, ${fill.stops
      .map((s) => `${s.color} ${Math.round(s.offset * 100)}%`)
      .join(', ')})`;
  }
  return `linear-gradient(${angle}deg, ${c1}, ${c2})`;
}

async function blobToDataUri(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(blob);
  });
}

function escapeHtmlAttr(v: string): string {
  return v.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

export async function triggerFastDirectDomPrint(options: {
  project: PrintProject;
  pages: PageDocument[];
  copies?: number;
  collate?: boolean;
  colorMode?: 'color' | 'grayscale';
  orientation?: 'vertical' | 'horizontal';
  paperFormat?: PrintPaperFormat;
  duplex?: 'single' | 'double';
  quality?: 'draft' | 'normal' | 'high';
  iframeElement?: HTMLIFrameElement | null;
}): Promise<{ usedNativeBridge: boolean; printedDirectly?: boolean }> {
  const {
    project,
    pages,
    copies = 1,
    collate = true,
    colorMode = 'color',
    orientation,
    paperFormat = 'Original',
    duplex = 'single',
    quality = 'high',
  } = options;

  if (pages.length === 0) {
    throw new Error('No hay páginas seleccionadas para imprimir.');
  }

  const bridge = getDesktopBridge();
  if (bridge?.isElectron && typeof bridge.printPdf === 'function') {
    const { generateProjectPdf } = await import('./pdfEngine');
    const { pdfBytes } = await generateProjectPdf(project, {
      pagesOverride: pages,
      copies,
      collate,
      colorMode,
      quality,
      pagesPerSheet: 1,
    });
    const first = pages[0];
    const result = await bridge.printPdf(pdfBytes, project.name, {
      copies,
      collate,
      orientation: orientation ?? first.orientation,
      paperFormat,
      pageWidthMm: first.widthMm,
      pageHeightMm: first.heightMm,
      duplex,
      colorMode,
      quality,
    });
    if (result.printed) return { usedNativeBridge: true, printedDirectly: true };
    throw new Error(
      result.message || 'Windows no pudo enviar el documento a la impresora predeterminada.'
    );
  }

  const first = pages[0];
  const uniformSize = pages.every(
    (p) => Math.abs(p.widthMm - first.widthMm) < 0.8 && Math.abs(p.heightMm - first.heightMm) < 0.8
  );
  if (!uniformSize) {
    const { generateProjectPdf } = await import('./pdfEngine');
    const { pdfBytes } = await generateProjectPdf(project, {
      pagesOverride: pages,
      copies,
      collate,
      colorMode,
      quality,
      pagesPerSheet: 1,
    });
    return triggerPlatformPdfPrint({
      iframeElement: options.iframeElement,
      pdfBytes,
      jobTitle: project.name,
    });
  }

  // Preload all referenced asset images concurrently as data URIs so the print iframe needs zero network/blob wait
  const neededIds = new Set<string>();
  for (const p of pages) {
    for (const el of p.elements) {
      if (el.visible === false) continue;
      if (isImageElement(el) && el.assetId) neededIds.add(el.assetId);
      else if (isShapeElement(el) && el.imageFill?.assetId) neededIds.add(el.imageFill.assetId);
    }
  }
  const assetUriMap: Record<string, string> = {};
  await Promise.all(
    Array.from(neededIds).map(async (id) => {
      const a = await getImageAsset(id);
      if (a?.blob) {
        assetUriMap[id] = await blobToDataUri(a.blob);
      }
    })
  );

  // Build exact raster overlays for vector shapes, drawings, and cropped images in parallel
  const elementHtmlCache = new Map<string, string>();
  const rasterizeTasks: Array<Promise<void>> = [];

  for (const page of pages) {
    for (const el of page.elements) {
      if (el.visible === false) continue;
      if (isShapeElement(el)) {
        rasterizeTasks.push(
          (async () => {
            const scale = 6;
            const wPx = Math.max(4, Math.round(el.widthMm * scale));
            const hPx = Math.max(4, Math.round(el.heightMm * scale));
            const padMm = (el.stroke.enabled ? el.stroke.widthMm : 0) + 0.6;
            const pad = Math.ceil(padMm * scale);
            const canvas = document.createElement('canvas');
            canvas.width = wPx + pad * 2;
            canvas.height = hPx + pad * 2;
            const ctx = canvas.getContext('2d');
            if (!ctx) return;
            let loadedImg: HTMLImageElement | null = null;
            if (el.imageFill?.assetId && assetUriMap[el.imageFill.assetId]) {
              loadedImg = await new Promise<HTMLImageElement | null>((resolve) => {
                const img = new Image();
                img.onload = () => resolve(img);
                img.onerror = () => resolve(null);
                img.src = assetUriMap[el.imageFill!.assetId];
              });
            }
            const cx = pad + wPx / 2;
            const cy = pad + hPx / 2;
            ctx.save();
            if (el.flipX || el.flipY) {
              ctx.translate(cx, cy);
              ctx.scale(el.flipX ? -1 : 1, el.flipY ? -1 : 1);
              ctx.translate(-cx, -cy);
            }
            renderCompleteShapeOnCtx(ctx, el, cx, cy, wPx, hPx, scale, loadedImg);
            ctx.restore();
            const actualPadMm = pad / scale;
            const dataUrl = canvas.toDataURL('image/png');
            elementHtmlCache.set(
              el.id,
              `<div style="position:absolute;left:${el.centerXMm - el.widthMm / 2}mm;top:${el.centerYMm - el.heightMm / 2}mm;width:${el.widthMm}mm;height:${el.heightMm}mm;transform:rotate(${el.angle ?? 0}deg);opacity:${el.opacity ?? 1};overflow:visible;">` +
                `<img src="${dataUrl}" style="position:absolute;left:${-actualPadMm}mm;top:${-actualPadMm}mm;width:${el.widthMm + actualPadMm * 2}mm;height:${el.heightMm + actualPadMm * 2}mm;max-width:none;display:block;" /></div>`
            );
          })()
        );
      } else if (isDrawingElement(el)) {
        rasterizeTasks.push(
          (async () => {
            const scale = 6;
            const wPx = Math.max(4, Math.round(el.widthMm * scale));
            const hPx = Math.max(4, Math.round(el.heightMm * scale));
            const pad = Math.ceil(el.strokeWidthMm * scale) + 2;
            const canvas = document.createElement('canvas');
            canvas.width = wPx + pad * 2;
            canvas.height = hPx + pad * 2;
            const ctx = canvas.getContext('2d');
            if (!ctx) return;
            const cx = pad + wPx / 2;
            const cy = pad + hPx / 2;
            ctx.save();
            if (el.flipX || el.flipY) {
              ctx.translate(cx, cy);
              ctx.scale(el.flipX ? -1 : 1, el.flipY ? -1 : 1);
              ctx.translate(-cx, -cy);
            }
            if (el.vectorNodes && el.vectorNodes.length > 0) {
              drawVectorNodesPathOnCtx(ctx, el.vectorNodes, Boolean(el.closed), cx, cy, scale);
              if (el.closed && el.fill && el.fill.type !== 'none') {
                const fillStyle = resolveCanvasFill(ctx, el.fill, pad, pad, wPx, hPx);
                if (fillStyle) {
                  ctx.fillStyle = fillStyle;
                  ctx.fill();
                }
              }
              ctx.strokeStyle = el.strokeColor;
              ctx.lineWidth = Math.max(1, el.strokeWidthMm * scale);
              ctx.lineCap = el.lineCap ?? 'round';
              ctx.lineJoin = 'round';
              ctx.stroke();
            } else if (el.points.length > 0) {
              ctx.strokeStyle = el.strokeColor;
              ctx.lineWidth = Math.max(1, el.strokeWidthMm * scale);
              ctx.lineCap = el.lineCap ?? 'round';
              ctx.lineJoin = 'round';
              if (el.brushStyle === 'brush') ctx.globalAlpha = 0.85;
              ctx.beginPath();
              el.points.forEach((pt, idx) => {
                const px = pad + (pt.xMm + el.widthMm / 2) * scale;
                const py = pad + (pt.yMm + el.heightMm / 2) * scale;
                if (idx === 0) ctx.moveTo(px, py);
                else ctx.lineTo(px, py);
              });
              ctx.stroke();
            }
            ctx.restore();
            const actualPadMm = pad / scale;
            const dataUrl = canvas.toDataURL('image/png');
            elementHtmlCache.set(
              el.id,
              `<div style="position:absolute;left:${el.centerXMm - el.widthMm / 2}mm;top:${el.centerYMm - el.heightMm / 2}mm;width:${el.widthMm}mm;height:${el.heightMm}mm;transform:rotate(${el.angle ?? 0}deg);opacity:${el.opacity ?? 1};overflow:visible;">` +
                `<img src="${dataUrl}" style="position:absolute;left:${-actualPadMm}mm;top:${-actualPadMm}mm;width:${el.widthMm + actualPadMm * 2}mm;height:${el.heightMm + actualPadMm * 2}mm;max-width:none;display:block;" /></div>`
            );
          })()
        );
      } else if (isImageElement(el) && el.crop && assetUriMap[el.assetId]) {
        rasterizeTasks.push(
          (async () => {
            const img = await new Promise<HTMLImageElement | null>((resolve) => {
              const i = new Image();
              i.onload = () => resolve(i);
              i.onerror = () => resolve(null);
              i.src = assetUriMap[el.assetId];
            });
            if (!img) return;
            const c = document.createElement('canvas');
            c.width = Math.max(1, Math.round(el.crop!.widthPx));
            c.height = Math.max(1, Math.round(el.crop!.heightPx));
            c.getContext('2d')?.drawImage(
              img,
              el.crop!.xPx,
              el.crop!.yPx,
              el.crop!.widthPx,
              el.crop!.heightPx,
              0,
              0,
              c.width,
              c.height
            );
            elementHtmlCache.set(`${el.id}:cropped`, c.toDataURL('image/png'));
          })()
        );
      }
    }
  }
  await Promise.all(rasterizeTasks);

  const renderElementHtml = (el: PageDocument['elements'][number]): string => {
    if (el.visible === false) return '';
    const leftMm = el.centerXMm - el.widthMm / 2;
    const topMm = el.centerYMm - el.heightMm / 2;
    if (isShapeElement(el) || isDrawingElement(el)) {
      return elementHtmlCache.get(el.id) ?? '';
    }
    if (isImageElement(el)) {
      const src = elementHtmlCache.get(`${el.id}:cropped`) || assetUriMap[el.assetId];
      if (!src) return '';
      const radii = normalizeCornerRadiiMm(el, el.widthMm, el.heightMm);
      const borderCss =
        el.border?.enabled && el.border.widthMm > 0
          ? `border:${el.border.widthMm}mm ${el.border.style} ${el.border.color};`
          : '';
      const shadowCss = el.shadow?.enabled
        ? `box-shadow:${el.shadow.offsetXMm}mm ${el.shadow.offsetYMm}mm ${el.shadow.blurMm}mm ${el.shadow.color};`
        : '';
      const flipTransform = `scale(${el.flipX ? -1 : 1}, ${el.flipY ? -1 : 1})`;
      return (
        `<div style="position:absolute;left:${leftMm}mm;top:${topMm}mm;width:${el.widthMm}mm;height:${el.heightMm}mm;` +
        `transform:rotate(${el.angle ?? 0}deg);opacity:${el.opacity ?? 1};overflow:hidden;` +
        `border-radius:${radii.tl}mm ${radii.tr}mm ${radii.br}mm ${radii.bl}mm;${borderCss}${shadowCss}">` +
        `<img src="${src}" style="width:100%;height:100%;object-fit:cover;display:block;transform:${flipTransform};" /></div>`
      );
    }
    if (isTextElement(el)) {
      const radii = normalizeCornerRadiiMm(el, el.widthMm, el.heightMm);
      const borderCss =
        el.border?.enabled && el.border.widthMm > 0
          ? `border:${el.border.widthMm}mm ${el.border.style} ${el.border.color};`
          : '';
      const alignJustify =
        el.verticalAlign === 'middle'
          ? 'center'
          : el.verticalAlign === 'bottom'
            ? 'flex-end'
            : 'flex-start';
      return (
        `<div class="layco-richtext-content" style="position:absolute;left:${leftMm}mm;top:${topMm}mm;width:${el.widthMm}mm;height:${el.heightMm}mm;` +
        `transform:rotate(${el.angle ?? 0}deg);opacity:${el.opacity ?? 1};padding:${el.paddingMm ?? 2}mm;box-sizing:border-box;` +
        `display:flex;flex-direction:column;justify-content:${alignJustify};overflow:hidden;background:${el.backgroundColor || 'transparent'};` +
        `border-radius:${radii.tl}mm ${radii.tr}mm ${radii.br}mm ${radii.bl}mm;${borderCss}font-family:Arial,Helvetica,sans-serif;font-size:12pt;line-height:1.35;color:#000000;">${el.html}</div>`
      );
    }
    if (isIconElement(el)) {
      const color = el.fill?.color || el.color || '#6D28D9';
      if (el.iconKind === 'svg') {
        const def = VECTOR_ICONS.find((i) => i.key === el.iconKey);
        if (!def) return '';
        const paths = def.paths
          .map((d) => `<path d="${escapeHtmlAttr(d)}" />`)
          .join('');
        return (
          `<div style="position:absolute;left:${leftMm}mm;top:${topMm}mm;width:${el.widthMm}mm;height:${el.heightMm}mm;transform:rotate(${el.angle ?? 0}deg);opacity:${el.opacity ?? 1};">` +
          `<svg viewBox="${def.viewBox ?? '0 0 24 24'}" style="width:100%;height:100%;fill:none;stroke:${color};stroke-width:2;stroke-linecap:round;stroke-linejoin:round;">${paths}</svg></div>`
        );
      }
      return (
        `<div style="position:absolute;left:${leftMm}mm;top:${topMm}mm;width:${el.widthMm}mm;height:${el.heightMm}mm;transform:rotate(${el.angle ?? 0}deg);opacity:${el.opacity ?? 1};display:flex;align-items:center;justify-content:center;font-size:${Math.min(el.widthMm, el.heightMm) * 0.78}mm;color:${color};">${escapeHtmlAttr(el.iconKey)}</div>`
      );
    }
    return '';
  };

  const singlePageSheets = pages.map((page, pageIdx) => {
    const projectPageIndex = project.pages.findIndex((p) => p.id === page.id);
    const resolvedIdx = projectPageIndex >= 0 ? projectPageIndex : pageIdx;
    const behindHtml = page.elements
      .filter((el) => el.visible !== false && isImageElement(el) && el.wrapMode === 'behind')
      .map(renderElementHtml)
      .join('');
    const foregroundHtml = page.elements
      .filter((el) => el.visible !== false && !(isImageElement(el) && el.wrapMode === 'behind'))
      .map(renderElementHtml)
      .join('');

    const hf = resolvePageHeaderFooter(project, page, resolvedIdx, project.pages);
    const renderBandHtml = (key: 'header' | 'footer', state: typeof hf.header) => {
      if (!state.visible) return '';
      const rect = getHeaderFooterBandRectMm(page, key);
      const { style } = state;
      return (
        `<div style="position:absolute;left:${rect.xMm}mm;top:${rect.yMm}mm;width:${rect.widthMm}mm;height:${rect.heightMm}mm;` +
        `display:flex;align-items:center;justify-content:space-between;gap:2mm;padding:0 1.5mm;box-sizing:border-box;font-family:Arial,Helvetica,sans-serif;` +
        `font-size:${style.fontSizePt ?? 9}pt;color:${style.color || '#475569'};background:${style.fillColor || 'transparent'};` +
        `${style.borderEnabled ? `border:0.35mm solid ${style.borderColor || '#CBD5E1'};` : ''}` +
        `${style.cornerRadiusMm ? `border-radius:${style.cornerRadiusMm}mm;` : ''}">` +
        `<span style="flex:1;text-align:left;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${escapeHtmlAttr(state.leftText || '')}</span>` +
        (state.centerText
          ? `<span style="flex:1;text-align:center;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${escapeHtmlAttr(state.centerText)}</span>`
          : '') +
        `<span style="flex:1;text-align:right;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${escapeHtmlAttr(state.rightText || '')}</span></div>`
      );
    };

    const bodyHtml =
      page.documentContent?.enabled && page.documentContent.html.trim()
        ? `<div class="layco-richtext-content" style="position:absolute;top:${page.marginsMm.top}mm;left:${page.marginsMm.left}mm;right:${page.marginsMm.right}mm;bottom:${page.marginsMm.bottom}mm;overflow:hidden;font-family:Arial,Helvetica,sans-serif;font-size:11pt;line-height:1.35;color:#000000;">${page.documentContent.html}</div>`
        : '';

    return (
      `<section class="print-sheet" style="width:${page.widthMm}mm;height:${page.heightMm}mm;background:${fillToCss(page.backgroundFill)};">` +
      `${behindHtml}${renderBandHtml('header', hf.header)}${renderBandHtml('footer', hf.footer)}${bodyHtml}${foregroundHtml}</section>`
    );
  });

  const orderedSheets: string[] = [];
  const safeCopies = Math.max(1, Math.min(99, copies));
  if (collate) {
    for (let c = 0; c < safeCopies; c++) {
      orderedSheets.push(...singlePageSheets);
    }
  } else {
    for (const sheet of singlePageSheets) {
      for (let c = 0; c < safeCopies; c++) {
        orderedSheets.push(sheet);
      }
    }
  }

  const isClose = (a: number, b: number) => Math.abs(a - b) < 1.2;
  const pageDir = first.widthMm > first.heightMm ? 'landscape' : 'portrait';
  const shortSide = Math.min(first.widthMm, first.heightMm);
  const longSide = Math.max(first.widthMm, first.heightMm);
  let cssPageSize = `${first.widthMm}mm ${first.heightMm}mm`;
  if (isClose(shortSide, 215.9) && isClose(longSide, 279.4)) {
    cssPageSize = `letter ${pageDir}`;
  } else if (isClose(shortSide, 210) && isClose(longSide, 297)) {
    cssPageSize = `A4 ${pageDir}`;
  } else if (isClose(shortSide, 215.9) && isClose(longSide, 355.6)) {
    cssPageSize = `legal ${pageDir}`;
  }

  const htmlDoc = `<!DOCTYPE html><html lang="es"><head><meta charset="utf-8" /><title>${escapeHtmlAttr(project.name)}</title><style>
@page { size: ${cssPageSize}; margin: 0mm !important; }
* { box-sizing: border-box; -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important; }
html, body { margin: 0; padding: 0; background: #fff; ${colorMode === 'grayscale' ? 'filter: grayscale(100%);' : ''} }
.print-sheet { position: relative; overflow: hidden; page-break-after: always; break-after: page; }
.print-sheet:last-child { page-break-after: auto; break-after: auto; }
.layco-richtext-content p { margin: 0 0 0.25em 0; }
.layco-richtext-content p:last-child { margin-bottom: 0; }
.layco-richtext-content ul, .layco-richtext-content ol { margin: 0.2em 0; padding-left: 1.4em; }
.layco-richtext-content table { border-collapse: collapse; }
</style></head><body>${orderedSheets.join('')}</body></html>`;

  const targetIframe = options.iframeElement ?? document.createElement('iframe');
  const createdTemporary = !options.iframeElement;
  if (createdTemporary) {
    targetIframe.style.position = 'fixed';
    targetIframe.style.left = '-9999px';
    targetIframe.style.top = '0';
    targetIframe.style.width = '2px';
    targetIframe.style.height = '2px';
    targetIframe.style.opacity = '0';
    targetIframe.style.border = '0';
    targetIframe.style.pointerEvents = 'none';
    document.body.appendChild(targetIframe);
  }

  await new Promise<void>((resolve) => {
    let settled = false;
    const done = () => {
      if (settled) return;
      settled = true;
      resolve();
    };
    const fallback = setTimeout(done, 700);
    targetIframe.onload = () => {
      clearTimeout(fallback);
      const doc = targetIframe.contentDocument;
      if (!doc) {
        done();
        return;
      }
      const imgs = Array.from(doc.images || []);
      const imgReady = Promise.all(
        imgs.map((img) =>
          typeof img.decode === 'function'
            ? img.decode().catch(() => undefined)
            : Promise.resolve()
        )
      );
      const fontsReady = doc.fonts?.ready ?? Promise.resolve();
      Promise.race([
        Promise.all([fontsReady, imgReady]),
        new Promise((r) => setTimeout(r, 450)),
      ]).then(() => setTimeout(done, 15));
    };
    targetIframe.srcdoc = htmlDoc;
  });

  try {
    const win = targetIframe.contentWindow;
    if (win) {
      win.focus();
      win.print();
    } else {
      window.print();
    }
  } finally {
    setTimeout(() => {
      if (createdTemporary && targetIframe.parentNode) {
        targetIframe.parentNode.removeChild(targetIframe);
      }
    }, 90_000);
  }

  return { usedNativeBridge: false };
}

export async function readPlatformClipboardImages(): Promise<
  Array<{ blob: Blob; name: string; mimeType: string }>
> {
  const bridge = getDesktopBridge();
  if (bridge?.isElectron && typeof bridge.readClipboardImages === 'function') {
    const nativeImages = await bridge.readClipboardImages();
    return nativeImages.map((img) => ({
      blob: new Blob([img.data.slice()], { type: img.mimeType }),
      name: img.name,
      mimeType: img.mimeType,
    }));
  }

  if (!navigator.clipboard || typeof navigator.clipboard.read !== 'function') {
    throw new Error(
      'Tu navegador no permite leer imágenes directamente del portapapeles. Puedes usar Ctrl+V si copiaste una imagen o importarla desde archivo.'
    );
  }

  let items: ClipboardItems;
  try {
    items = await navigator.clipboard.read();
  } catch {
    throw new Error(
      'El navegador denegó el permiso al portapapeles o no hay una imagen copiada.'
    );
  }

  const results: Array<{ blob: Blob; name: string; mimeType: string }> = [];
  for (const item of items) {
    const imgType = item.types.find((t) =>
      ['image/png', 'image/jpeg', 'image/webp'].includes(t)
    );
    if (imgType) {
      const blob = await item.getType(imgType);
      const ext = imgType === 'image/png' ? 'png' : imgType === 'image/webp' ? 'webp' : 'jpg';
      results.push({
        blob,
        name: `Portapapeles_${new Date().toLocaleTimeString('es-MX').replace(/:/g, '-') }.${ext}`,
        mimeType: imgType,
      });
    }
  }

  return results;
}
