import type { AppSettings, PrintProject } from '../types/print';
import { generateProjectPdf } from './pdfEngine';

const HANDLE_DB_NAME = 'print_app_cv_repo_handles';
const HANDLE_STORE = 'handles';
const FOLDER_KEY = 'cv-repo-folder';

type DirectoryHandleLike = {
  name: string;
  queryPermission?: (opts?: { mode?: 'read' | 'readwrite' }) => Promise<string>;
  requestPermission?: (opts?: { mode?: 'read' | 'readwrite' }) => Promise<string>;
  getFileHandle: (
    name: string,
    opts?: { create?: boolean }
  ) => Promise<{
    createWritable: () => Promise<{
      write: (data: Blob | Uint8Array | string) => Promise<void>;
      close: () => Promise<void>;
    }>;
  }>;
};

function openHandleDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(HANDLE_DB_NAME, 1);
    req.onupgradeneeded = () => {
      if (!req.result.objectStoreNames.contains(HANDLE_STORE)) {
        req.result.createObjectStore(HANDLE_STORE);
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

export async function getStoredCvRepoHandle(): Promise<DirectoryHandleLike | null> {
  try {
    const db = await openHandleDb();
    return await new Promise<DirectoryHandleLike | null>((resolve, reject) => {
      const tx = db.transaction(HANDLE_STORE, 'readonly');
      const req = tx.objectStore(HANDLE_STORE).get(FOLDER_KEY);
      req.onsuccess = () => resolve((req.result as DirectoryHandleLike) ?? null);
      req.onerror = () => reject(req.error);
    });
  } catch {
    return null;
  }
}

async function storeCvRepoHandle(handle: DirectoryHandleLike | null): Promise<void> {
  try {
    const db = await openHandleDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(HANDLE_STORE, 'readwrite');
      const store = tx.objectStore(HANDLE_STORE);
      if (handle) store.put(handle, FOLDER_KEY);
      else store.delete(FOLDER_KEY);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    // Ignore storage errors silently in restricted environments
  }
}

export function sanitizeCvFileName(rawName: string): string {
  const cleaned = rawName
    .replace(/^CV\s*[—–-]\s*/i, '')
    .trim()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[<>:"/\\|?*\x00-\x1F]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
  return cleaned || 'Sin Nombre';
}

export function buildCvBaseFileName(
  personName: string,
  pattern: AppSettings['cvRepoNamePattern'] = 'cv-nombre'
): string {
  const cleanName = sanitizeCvFileName(personName);
  const today = new Date().toISOString().slice(0, 10);
  if (pattern === 'nombre') return cleanName;
  if (pattern === 'cv-nombre-fecha') return `CV - ${cleanName} (${today})`;
  return `CV - ${cleanName}`;
}

export interface PickFolderResult {
  ok: boolean;
  folderPath?: string;
  mode?: 'electron' | 'fs-access' | 'download';
  message?: string;
}

export async function pickCvRepositoryFolder(): Promise<PickFolderResult> {
  // 1. Electron native OS folder picker
  if (typeof window !== 'undefined' && window.printAppDesktop?.selectCvRepoFolder) {
    const res = await window.printAppDesktop.selectCvRepoFolder();
    if (res.canceled || !res.folderPath) {
      return { ok: false, message: 'Selección cancelada.' };
    }
    return {
      ok: true,
      folderPath: res.folderPath,
      mode: 'electron',
      message: `Carpeta configurada: ${res.folderPath}`,
    };
  }

  // 2. Modern Web File System Access API (Chrome / Edge / Opera)
  const picker = (
    window as unknown as {
      showDirectoryPicker?: (opts?: { mode?: 'readwrite' }) => Promise<DirectoryHandleLike>;
    }
  ).showDirectoryPicker;

  if (typeof picker === 'function') {
    try {
      const handle = await picker({ mode: 'readwrite' });
      await storeCvRepoHandle(handle);
      return {
        ok: true,
        folderPath: handle.name,
        mode: 'fs-access',
        message: `Carpeta vinculada: ${handle.name}`,
      };
    } catch (error) {
      const name = (error as { name?: string })?.name;
      if (name === 'AbortError') {
        return { ok: false, message: 'Selección de carpeta cancelada.' };
      }
      return {
        ok: false,
        message: 'No se pudo obtener acceso a esa carpeta en este navegador.',
      };
    }
  }

  // 3. Fallback for browsers without folder write API (Firefox / Safari)
  return {
    ok: true,
    folderPath: 'Descargas del navegador',
    mode: 'download',
    message:
      'Este navegador no permite escribir directo en carpetas locales; los CVs se guardarán en Descargas con el nombre de la persona.',
  };
}

export async function clearCvRepositoryFolder(): Promise<void> {
  await storeCvRepoHandle(null);
}

export async function openCvRepositoryFolder(folderPath?: string): Promise<boolean> {
  if (typeof window !== 'undefined' && window.printAppDesktop?.openFolder && folderPath) {
    const res = await window.printAppDesktop.openFolder(folderPath);
    return Boolean(res.ok);
  }
  return false;
}

function triggerBrowserDownload(blob: Blob, fileName: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = fileName;
  a.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 1500);
}

async function writeBlobToWebHandle(
  handle: DirectoryHandleLike,
  fileName: string,
  blob: Blob
): Promise<boolean> {
  if (handle.queryPermission) {
    let perm = await handle.queryPermission({ mode: 'readwrite' });
    if (perm !== 'granted' && handle.requestPermission) {
      perm = await handle.requestPermission({ mode: 'readwrite' });
    }
    if (perm !== 'granted') return false;
  }
  const fileHandle = await handle.getFileHandle(fileName, { create: true });
  const writable = await fileHandle.createWritable();
  await writable.write(blob);
  await writable.close();
  return true;
}

export interface SaveCvRepoResult {
  savedFiles: string[];
  mode: 'electron' | 'fs-access' | 'download';
  folderLabel: string;
}

export async function saveCvToRepository(
  project: PrintProject,
  personName: string,
  settings: AppSettings
): Promise<SaveCvRepoResult> {
  const baseName = buildCvBaseFileName(personName, settings.cvRepoNamePattern ?? 'cv-nombre');
  const savePdf = settings.cvRepoSavePdf ?? true;
  const saveBackup = settings.cvRepoSaveBackup ?? true;
  const filesToWrite: Array<{ fileName: string; blob: Blob; bytes?: Uint8Array }> = [];

  if (savePdf) {
    try {
      const { pdfBytes } = await generateProjectPdf(project, { quality: 'high' });
      const pdfBuffer = new Uint8Array(pdfBytes);
      filesToWrite.push({
        fileName: `${baseName}.pdf`,
        blob: new Blob([pdfBuffer], { type: 'application/pdf' }),
        bytes: pdfBuffer,
      });
    } catch {
      // Fallback safely: if PDF export fails, still save editable backup
    }
  }

  if (saveBackup || filesToWrite.length === 0) {
    const jsonText = JSON.stringify(
      {
        version: '7.5.25',
        type: 'print-app-cv-project',
        savedAt: Date.now(),
        personName: sanitizeCvFileName(personName),
        project,
      },
      null,
      2
    );
    const bytes = new TextEncoder().encode(jsonText);
    filesToWrite.push({
      fileName: `${baseName}.layco.json`,
      blob: new Blob([bytes], { type: 'application/json' }),
      bytes,
    });
  }

  // 1. Electron desktop direct folder write
  const targetFolder = settings.cvRepoFolderPath?.trim();
  if (
    typeof window !== 'undefined' &&
    window.printAppDesktop?.saveFileToFolder &&
    targetFolder &&
    targetFolder !== 'Descargas del navegador'
  ) {
    const savedFiles: string[] = [];
    for (const file of filesToWrite) {
      const arr = file.bytes ?? new Uint8Array(await file.blob.arrayBuffer());
      const res = await window.printAppDesktop.saveFileToFolder(
        targetFolder,
        file.fileName,
        arr
      );
      if (res.ok) savedFiles.push(file.fileName);
    }
    if (savedFiles.length > 0) {
      return { savedFiles, mode: 'electron', folderLabel: targetFolder };
    }
  }

  // 2. Web File System Access API folder write
  const handle = await getStoredCvRepoHandle();
  if (handle) {
    try {
      const savedFiles: string[] = [];
      for (const file of filesToWrite) {
        const ok = await writeBlobToWebHandle(handle, file.fileName, file.blob);
        if (ok) savedFiles.push(file.fileName);
      }
      if (savedFiles.length > 0) {
        return { savedFiles, mode: 'fs-access', folderLabel: handle.name };
      }
    } catch {
      // Fall through to browser download gracefully
    }
  }

  // 3. Browser download fallback
  const savedFiles: string[] = [];
  for (const file of filesToWrite) {
    triggerBrowserDownload(file.blob, file.fileName);
    savedFiles.push(file.fileName);
  }
  return {
    savedFiles,
    mode: 'download',
    folderLabel: 'Descargas del navegador',
  };
}

export function isCvProject(project: PrintProject): boolean {
  const n = project.name.toLowerCase();
  return (
    n.startsWith('cv ') ||
    n.startsWith('cv—') ||
    n.startsWith('cv–') ||
    n.includes('currículum') ||
    n.includes('curriculum') ||
    n.includes('hoja de vida') ||
    (project.clientName ?? '').toLowerCase().startsWith('cv:')
  );
}
