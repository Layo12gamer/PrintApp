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
  printPdf?: (
    bytes: Uint8Array,
    jobTitle: string,
    options?: { copies?: number; collate?: boolean; orientation?: 'vertical' | 'horizontal'; paperFormat?: 'Carta' | 'A4' | 'Oficio' | 'Legal'; duplex?: 'single' | 'double'; colorMode?: 'color' | 'grayscale'; quality?: 'draft' | 'normal' | 'high' }
  ) => Promise<{ printed: boolean; message?: string }>;
  readClipboardImages?: () => Promise<
    Array<{ name: string; mimeType: string; data: Uint8Array }>
  >;
}


export interface PrintAppDesktopBridge extends LaycoDesktopBridge {
  getVersion: () => Promise<string>;
  checkForUpdates: () => Promise<{ state: string; version?: string; message?: string }>;
  onUpdateStatus: (
    callback: (payload: { state: string; version?: string; percent?: number; message?: string }) => void
  ) => () => void;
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
  iframeWindow?: Window | null;
  pdfBytes?: Uint8Array | null;
  jobTitle: string;
  printOptions?: { copies?: number; collate?: boolean; orientation?: 'vertical' | 'horizontal'; paperFormat?: 'Carta' | 'A4' | 'Oficio' | 'Legal'; duplex?: 'single' | 'double'; colorMode?: 'color' | 'grayscale'; quality?: 'draft' | 'normal' | 'high' };
}): Promise<{ usedNativeBridge: boolean; printedDirectly?: boolean }> {
  const bridge = getDesktopBridge();
  if (bridge?.isElectron && typeof bridge.printPdf === 'function' && options.pdfBytes) {
    const result = await bridge.printPdf(options.pdfBytes, options.jobTitle, options.printOptions);
    if (result.printed) return { usedNativeBridge: true, printedDirectly: true };
    throw new Error(result.message || 'Windows no pudo enviar el documento a la impresora predeterminada.');
  }

  if (options.iframeWindow) {
    options.iframeWindow.focus();
    options.iframeWindow.print();
  } else {
    window.print();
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
