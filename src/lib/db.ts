import { openDB, type DBSchema, type IDBPDatabase } from 'idb';
import type {
  AiPermissionsConfig,
  AiVoiceConfig,
  AppSettings,
  ImageAsset,
  PrintJob,
  PrintProject,
  ProjectVersionSnapshot,
  SavedCustomAsset,
  SavedTemplate,
} from '../types/print';
import { DEFAULT_CURSOR_CONFIG } from './cursors';
import { DEFAULT_PRICING_CONFIG } from './pricingCalculator';
import {
  loadPlatformPersistentSettings,
  savePlatformPersistentSettings,
} from './platformAdapter';

const SETTINGS_BACKUP_STORAGE_KEY = 'printapp_settings_backup_v1';

interface ProjectVersionRecord extends ProjectVersionSnapshot {
  projectId: string;
}

interface LaycoPrintDB extends DBSchema {
  projects: {
    key: string;
    value: PrintProject;
    indexes: { 'by-updated': number };
  };
  images: {
    key: string;
    value: ImageAsset;
    indexes: { 'by-created': number };
  };
  jobs: {
    key: string;
    value: PrintJob;
    indexes: { 'by-updated': number };
  };
  settings: {
    key: string;
    value: AppSettings;
  };
  templates: {
    key: string;
    value: SavedTemplate;
    indexes: { 'by-created': number };
  };
  versions: {
    key: string;
    value: ProjectVersionRecord;
    indexes: { 'by-project': string };
  };
  customAssets: {
    key: string;
    value: SavedCustomAsset;
    indexes: { 'by-updated': number };
  };
}

const DB_NAME = 'laico_print_app_db';
const DB_VERSION = 4;

let dbPromise: Promise<IDBPDatabase<LaycoPrintDB>> | null = null;

export async function getDb(): Promise<IDBPDatabase<LaycoPrintDB>> {
  if (dbPromise) {
    try {
      const existing = await dbPromise;
      return existing;
    } catch {
      dbPromise = null;
    }
  }

  dbPromise = openDB<LaycoPrintDB>(DB_NAME, DB_VERSION, {
    upgrade(db) {
      if (!db.objectStoreNames.contains('projects')) {
        const projectStore = db.createObjectStore('projects', { keyPath: 'id' });
        projectStore.createIndex('by-updated', 'updatedAt');
      }
      if (!db.objectStoreNames.contains('images')) {
        const imageStore = db.createObjectStore('images', { keyPath: 'id' });
        imageStore.createIndex('by-created', 'createdAt');
      }
      if (!db.objectStoreNames.contains('jobs')) {
        const jobStore = db.createObjectStore('jobs', { keyPath: 'id' });
        jobStore.createIndex('by-updated', 'updatedAt');
      }
      if (!db.objectStoreNames.contains('settings')) {
        db.createObjectStore('settings', { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains('templates')) {
        const tplStore = db.createObjectStore('templates', { keyPath: 'id' });
        tplStore.createIndex('by-created', 'createdAt');
      }
      if (!db.objectStoreNames.contains('versions')) {
        const verStore = db.createObjectStore('versions', { keyPath: 'id' });
        verStore.createIndex('by-project', 'projectId');
      }
      if (!db.objectStoreNames.contains('customAssets')) {
        const customStore = db.createObjectStore('customAssets', { keyPath: 'id' });
        customStore.createIndex('by-updated', 'updatedAt');
      }
    },
    blocked() {
      console.warn('Conexión a IndexedDB bloqueada temporalmente por otra pestaña.');
    },
    blocking() {
      dbPromise = null;
    },
    terminated() {
      dbPromise = null;
    },
  })
    .then((db) => {
      try {
        db.onclose = () => {
          dbPromise = null;
        };
        db.onversionchange = () => {
          try {
            db.close();
          } catch {
            // ignore
          }
          dbPromise = null;
        };
      } catch {
        // ignore
      }
      return db;
    })
    .catch((err) => {
      dbPromise = null;
      throw err;
    });

  return dbPromise;
}

/**
 * Resilient database execution wrapper. Automatically re-opens connection if
 * the database was closing, closed, or interrupted.
 */
export async function withDb<T>(
  operation: (db: IDBPDatabase<LaycoPrintDB>) => Promise<T>
): Promise<T> {
  let db = await getDb();
  try {
    return await operation(db);
  } catch (err: unknown) {
    const isClosingOrInvalid =
      err instanceof Error &&
      (err.name === 'InvalidStateError' ||
        err.message.includes('closing') ||
        err.message.includes('closed') ||
        err.message.includes('The database connection is closing'));

    if (isClosingOrInvalid) {
      dbPromise = null;
      db = await getDb();
      return await operation(db);
    }
    throw err;
  }
}

export const DEFAULT_AI_PERMISSIONS: AiPermissionsConfig = {
  readDocumentText: true,
  capturePageSnapshots: true,
  leaveProactiveComments: true,
  autoApplyEdits: false,
  proactiveChat: true,
  autoSpeakVoice: false,
  allowWebSearch: true,
  allowImageModify: true,
};

export const DEFAULT_AI_VOICE: AiVoiceConfig = {
  enabled: true,
  language: 'es',
  gender: 'female',
  rate: 1.02,
  autoSpeak: false,
  listenContinuous: false,
  ttsEngine: 'gemini',
  ttsVoiceName: 'Zephyr',
  ttsExpressive: false,
};

export const DEFAULT_SETTINGS: AppSettings = {
  id: 'default',
  defaultUnit: 'mm',
  defaultPaperPreset: 'A4',
  defaultOrientation: 'vertical',
  defaultMarginMm: 10,
  defaultSpacingMm: 5,
  snapToGuides: true,
  showMarginGuides: true,
  showRulers: true,
  showGrid: false,
  gridSizeMm: 10,
  snapToGrid: false,
  themeMode: 'dark',
  baseTheme: 'obsidian',
  accentType: 'gradient',
  accentColor: '#6D28D9',
  accentGradientTo: '#7C3AED',
  buttonColorMode: 'follow-accent',
  buttonColorType: 'gradient',
  buttonColor: '#6D28D9',
  buttonColorTo: '#9333EA',
  bgGradientPreset: 'obsidian-purple',
  bgGradientFrom: '#0A0614',
  bgGradientTo: '#241046',
  bgGradientIntensity: 0.78,
  smoothTransitionsEnabled: true,
  boingDropEnabled: true,
  mouseSwayEnabled: true,
  uiDensity: 'comfortable',
  uiCornerStyle: 'rounded',
  autoCheckUpdates: true,
  autoDownloadUpdates: true,
  cvRepoEnabled: false,
  cvRepoFolderPath: '',
  cvRepoAutoSave: true,
  cvRepoSavePdf: true,
  cvRepoSaveBackup: true,
  cvRepoNamePattern: 'cv-nombre',
  pricingCalculatorEnabled: false,
  pricingConfig: DEFAULT_PRICING_CONFIG,
  aiPermissions: DEFAULT_AI_PERMISSIONS,
  aiVoice: DEFAULT_AI_VOICE,
  aiCompanionMemory: [],
  recentColors: ['#6D28D9', '#8B5CF6', '#EC4899', '#F59E0B', '#10B981', '#0F172A', '#FFFFFF'],
  favoriteColors: ['#6D28D9', '#7C3AED', '#A78BFA', '#0F172A', '#DC2626', '#16A34A'],
  customPalettes: [
    {
      id: 'pal-layco-studio',
      name: 'Estudio layCO',
      colors: ['#6D28D9', '#7C3AED', '#8B5CF6', '#DDD6FE', '#F5F3FF', '#1E1B4B'],
    },
    {
      id: 'pal-pastel',
      name: 'Lavanda & Pastel',
      colors: ['#EDE9FE', '#FCE7F3', '#DBEAFE', '#D1FAE5', '#FEF3C7', '#E0E7FF'],
    },
    {
      id: 'pal-print-basics',
      name: 'Básicos Impresión',
      colors: ['#000000', '#334155', '#06B6D4', '#EC4899', '#EAB308', '#FFFFFF'],
    },
  ],
  bucketTolerance: 32,
  quickActions: ['import', 'templates', 'save', 'pdf'],
  spellCheckEnabled: true,
  customTextStyles: [],
  cursorConfig: DEFAULT_CURSOR_CONFIG,
  eraserSizeMm: 6,
  dragDropWobbleEnabled: true,
  dragDropWobbleStrength: 55,
};

function normalizeLoadedSettings(raw?: Partial<AppSettings> | null): AppSettings {
  if (!raw || typeof raw !== 'object') return DEFAULT_SETTINGS;
  return {
    ...DEFAULT_SETTINGS,
    ...raw,
    pricingConfig: {
      ...DEFAULT_PRICING_CONFIG,
      ...(raw.pricingConfig || {}),
    },
    cursorConfig: {
      ...DEFAULT_CURSOR_CONFIG,
      ...(raw.cursorConfig || {}),
    },
    aiPermissions: {
      ...DEFAULT_AI_PERMISSIONS,
      ...(raw.aiPermissions || {}),
    },
    aiVoice: {
      ...DEFAULT_AI_VOICE,
      ...(raw.aiVoice || {}),
    },
    aiCompanionMemory: Array.isArray(raw.aiCompanionMemory)
      ? raw.aiCompanionMemory
      : [],
  };
}

function readLocalSettingsBackup(): Partial<AppSettings> | null {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return null;
    const raw = window.localStorage.getItem(SETTINGS_BACKUP_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<AppSettings>;
    return parsed && typeof parsed === 'object' ? parsed : null;
  } catch {
    return null;
  }
}

function writeLocalSettingsBackup(settings: AppSettings): void {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return;
    window.localStorage.setItem(SETTINGS_BACKUP_STORAGE_KEY, JSON.stringify(settings));
  } catch {
    // Ignore quota / privacy mode errors
  }
}

export async function loadSettings(): Promise<AppSettings> {
  const [stored, nativeBackup] = await Promise.all([
    withDb((db) => db.get('settings', 'default')),
    loadPlatformPersistentSettings<Partial<AppSettings>>(),
  ]);

  if (stored) {
    const normalized = normalizeLoadedSettings(stored);
    writeLocalSettingsBackup(normalized);
    if (!nativeBackup) {
      void savePlatformPersistentSettings(normalized);
    }
    return normalized;
  }

  const fallbackRaw = nativeBackup ?? readLocalSettingsBackup();
  if (fallbackRaw) {
    const restored = normalizeLoadedSettings(fallbackRaw);
    await withDb((db) => db.put('settings', restored));
    writeLocalSettingsBackup(restored);
    if (!nativeBackup) {
      void savePlatformPersistentSettings(restored);
    }
    return restored;
  }

  return DEFAULT_SETTINGS;
}

export async function saveSettings(settings: AppSettings): Promise<void> {
  const normalized = normalizeLoadedSettings(settings);
  writeLocalSettingsBackup(normalized);
  await Promise.all([
    withDb(async (db) => {
      await db.put('settings', normalized);
    }),
    savePlatformPersistentSettings(normalized),
  ]);
}

// Project Modification Versions (IndexedDB)
export async function listProjectVersions(
  projectId: string
): Promise<ProjectVersionSnapshot[]> {
  return withDb(async (db) => {
    const all = await db.getAllFromIndex('versions', 'by-project', projectId);
    return all.sort((a, b) => b.createdAt - a.createdAt);
  });
}

export async function saveProjectVersion(
  projectId: string,
  snapshot: ProjectVersionSnapshot
): Promise<void> {
  return withDb(async (db) => {
    await db.put('versions', { ...snapshot, projectId });
    const existing = await listProjectVersions(projectId);
    if (existing.length > 25) {
      for (const old of existing.slice(25)) {
        await db.delete('versions', old.id);
      }
    }
  });
}

export async function deleteProjectVersion(id: string): Promise<void> {
  return withDb((db) => db.delete('versions', id));
}

// Safe projectType inference / migration for legacy projects
export function inferProjectType(project?: Partial<PrintProject> | null): 'document' | 'presentation' | 'screenplay' {
  if (project?.projectType === 'screenplay' || project?.screenplay) return 'screenplay';
  if (project?.projectType === 'presentation') return 'presentation';
  if (project?.projectType === 'document') return 'document';
  if (project?.presentationSettings) return 'presentation';
  const pages = project?.pages ?? [];
  if (
    pages.length > 0 &&
    pages.every(
      (p) =>
        Boolean(p.speakerNotes) ||
        Boolean(p.transition) ||
        Boolean(p.layoutId) ||
        (Math.abs(p.widthMm - 338.67) < 2 && Math.abs(p.heightMm - 190.5) < 2)
    )
  ) {
    return 'presentation';
  }
  return 'document';
}

export function normalizeLoadedProject(project: PrintProject): PrintProject {
  const inferred = inferProjectType(project);
  if (project.projectType === inferred) return project;
  return { ...project, projectType: inferred };
}

// Projects
export async function listProjects(): Promise<PrintProject[]> {
  return withDb(async (db) => {
    const all = await db.getAllFromIndex('projects', 'by-updated');
    return all.reverse().map(normalizeLoadedProject);
  });
}

export async function getProject(id: string): Promise<PrintProject | undefined> {
  const found = await withDb((db) => db.get('projects', id));
  return found ? normalizeLoadedProject(found) : undefined;
}

export async function saveProject(project: PrintProject): Promise<void> {
  const normalized = normalizeLoadedProject(project);
  return withDb(async (db) => {
    await db.put('projects', normalized);
  });
}

export async function deleteProject(id: string): Promise<void> {
  return withDb((db) => db.delete('projects', id));
}

// Images (intact originals)
export async function saveImageAsset(asset: ImageAsset): Promise<void> {
  return withDb(async (db) => {
    await db.put('images', asset);
  });
}

export async function getImageAsset(id: string): Promise<ImageAsset | undefined> {
  const found = await withDb((db) => db.get('images', id));
  if (found) return found;
  if (id.startsWith('/') || id.startsWith('http')) {
    try {
      const resp = await fetch(id);
      if (resp.ok) {
        const blob = await resp.blob();
        const asset: ImageAsset = {
          id,
          name: id.split('/').pop() || 'Imagen',
          blob,
          widthPx: 800,
          heightPx: 800,
          mimeType: blob.type || 'image/jpeg',
          sizeBytes: blob.size,
          createdAt: Date.now(),
        };
        await withDb((db) => db.put('images', asset));
        return asset;
      }
    } catch {
      // Ignore static fetch error
    }
  }
  return undefined;
}

export async function listImageAssets(): Promise<ImageAsset[]> {
  return withDb(async (db) => {
    const all = await db.getAllFromIndex('images', 'by-created');
    return all.reverse();
  });
}

export async function deleteImageAsset(id: string): Promise<void> {
  return withDb((db) => db.delete('images', id));
}

export async function updateImageAssetScope(
  id: string,
  scope: 'document' | 'global',
  projectId?: string
): Promise<ImageAsset | undefined> {
  return withDb(async (db) => {
    const existing = await db.get('images', id);
    if (!existing) return undefined;
    const updated: ImageAsset = {
      ...existing,
      scope,
      projectId: scope === 'global' ? undefined : projectId ?? existing.projectId,
    };
    await db.put('images', updated);
    return updated;
  });
}

// Persistent Custom Assets (Edited Shapes & Drawings)
export async function listCustomAssets(): Promise<SavedCustomAsset[]> {
  return withDb(async (db) => {
    const all = await db.getAllFromIndex('customAssets', 'by-updated');
    return all.reverse();
  });
}

export async function saveCustomAsset(asset: SavedCustomAsset): Promise<void> {
  return withDb(async (db) => {
    await db.put('customAssets', asset);
  });
}

export async function updateCustomAssetScope(
  id: string,
  scope: 'document' | 'global',
  projectId?: string
): Promise<SavedCustomAsset | undefined> {
  return withDb(async (db) => {
    const existing = await db.get('customAssets', id);
    if (!existing) return undefined;
    const updated: SavedCustomAsset = {
      ...existing,
      scope,
      projectId: scope === 'global' ? undefined : projectId ?? existing.projectId,
      updatedAt: Date.now(),
    };
    await db.put('customAssets', updated);
    return updated;
  });
}

export async function deleteCustomAsset(id: string): Promise<void> {
  return withDb((db) => db.delete('customAssets', id));
}

// Saved Custom Templates
export async function listSavedTemplates(): Promise<SavedTemplate[]> {
  return withDb(async (db) => {
    const all = await db.getAllFromIndex('templates', 'by-created');
    return all.reverse();
  });
}

export async function saveCustomTemplate(template: SavedTemplate): Promise<void> {
  return withDb(async (db) => {
    await db.put('templates', template);
  });
}

export async function deleteCustomTemplate(id: string): Promise<void> {
  return withDb((db) => db.delete('templates', id));
}

// Print Jobs & Recovery Queue
export async function listPrintJobs(): Promise<PrintJob[]> {
  return withDb(async (db) => {
    const all = await db.getAllFromIndex('jobs', 'by-updated');
    return all.reverse();
  });
}

export async function savePrintJob(job: PrintJob): Promise<void> {
  return withDb(async (db) => {
    await db.put('jobs', job);
  });
}

export async function deletePrintJob(id: string): Promise<void> {
  return withDb((db) => db.delete('jobs', id));
}

// Backup Export / Import (JSON with Base64 assets for full portability)
function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      resolve(reader.result as string);
    };
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(blob);
  });
}

async function dataUrlToBlob(dataUrl: string): Promise<Blob> {
  const res = await fetch(dataUrl);
  return res.blob();
}

export interface ProjectBackupBundle {
  format: 'LAYCO_DOCUMENT' | 'LAYCO_PRINT_APP_BACKUP' | 'LAICO_PRINT_APP_BACKUP';
  version: number;
  appVersion?: string;
  exportedAt: number;
  project: PrintProject;
  assets: Array<{
    id: string;
    name: string;
    mimeType: string;
    sizeBytes: number;
    widthPx: number;
    heightPx: number;
    createdAt: number;
    scope?: 'document' | 'global';
    dataUrl: string;
  }>;
  meta?: {
    totalComments: number;
    totalPages: number;
    hasAiSummary: boolean;
  };
}

export async function exportProjectBackup(
  projectId: string,
  options?: { laycoFormat?: boolean }
): Promise<string> {
  const project = await getProject(projectId);
  if (!project) {
    throw new Error('No se encontró el proyecto solicitado para respaldar.');
  }
  const referencedIds = new Set<string>();
  let totalComments = 0;
  for (const page of project.pages) {
    totalComments += (page.comments ?? []).length;
    for (const el of page.elements) {
      if ('assetId' in el && el.assetId) {
        referencedIds.add(el.assetId);
      }
      if ('imageFill' in el && el.imageFill?.assetId) {
        referencedIds.add(el.imageFill.assetId);
      }
    }
  }
  // Include project-scoped assets so none are lost when transferring a .layco file
  const allAssets = await listImageAssets();
  for (const a of allAssets) {
    if (a.projectId === projectId) {
      referencedIds.add(a.id);
    }
  }
  const assets: ProjectBackupBundle['assets'] = [];
  for (const assetId of referencedIds) {
    const asset = await getImageAsset(assetId);
    if (asset) {
      assets.push({
        id: asset.id,
        name: asset.name,
        mimeType: asset.mimeType,
        sizeBytes: asset.sizeBytes,
        widthPx: asset.widthPx,
        heightPx: asset.heightPx,
        createdAt: asset.createdAt,
        scope: asset.scope,
        dataUrl: await blobToBase64(asset.blob),
      });
    }
  }
  const bundle: ProjectBackupBundle = {
    format: options?.laycoFormat ? 'LAYCO_DOCUMENT' : 'LAYCO_PRINT_APP_BACKUP',
    version: options?.laycoFormat ? 3 : 2,
    appVersion: '9.0.0',
    exportedAt: Date.now(),
    project,
    assets,
    meta: {
      totalComments,
      totalPages: project.pages.length,
      hasAiSummary: Boolean(project.aiSummaryCache?.summary),
    },
  };
  return JSON.stringify(bundle);
}

export async function importProjectBackup(jsonText: string): Promise<PrintProject> {
  const parsed = JSON.parse(jsonText) as ProjectBackupBundle;
  if (
    !parsed ||
    (parsed.format !== 'LAYCO_DOCUMENT' &&
      parsed.format !== 'LAYCO_PRINT_APP_BACKUP' &&
      parsed.format !== 'LAICO_PRINT_APP_BACKUP') ||
    !parsed.project ||
    !Array.isArray(parsed.assets)
  ) {
    throw new Error(
      'El archivo no corresponde a un documento .layco o respaldo válido de layCO Print App.'
    );
  }

  const now = Date.now();
  const newProjectId = crypto.randomUUID();

  const assetIdMap = new Map<string, string>();
  for (const rawAsset of parsed.assets) {
    const newAssetId = crypto.randomUUID();
    assetIdMap.set(rawAsset.id, newAssetId);
    const blob = await dataUrlToBlob(rawAsset.dataUrl);
    await saveImageAsset({
      id: newAssetId,
      name: rawAsset.name,
      mimeType: rawAsset.mimeType,
      sizeBytes: rawAsset.sizeBytes,
      widthPx: rawAsset.widthPx,
      heightPx: rawAsset.heightPx,
      blob,
      createdAt: rawAsset.createdAt || now,
      scope: rawAsset.scope === 'global' ? 'global' : 'document',
      projectId: rawAsset.scope === 'global' ? undefined : newProjectId,
    });
  }

  const remappedPages = parsed.project.pages.map((p) => {
    const newPageId = crypto.randomUUID();
    const elementIdMap = new Map<string, string>();
    const remappedElements = p.elements.map((el) => {
      const newElId = crypto.randomUUID();
      elementIdMap.set(el.id, newElId);
      const next = { ...el, id: newElId };
      if ('assetId' in next && next.assetId) {
        (next as { assetId: string }).assetId =
          assetIdMap.get(next.assetId) ?? next.assetId;
      }
      if ('imageFill' in next && next.imageFill?.assetId) {
        next.imageFill = {
          ...next.imageFill,
          assetId: assetIdMap.get(next.imageFill.assetId) ?? next.imageFill.assetId,
        };
      }
      return next;
    });
    const remappedComments = (p.comments ?? []).map((c) => ({
      ...c,
      id: crypto.randomUUID(),
      pageId: newPageId,
      elementId: c.elementId ? elementIdMap.get(c.elementId) : undefined,
    }));
    return {
      ...p,
      id: newPageId,
      elements: remappedElements,
      comments: remappedComments,
    };
  });

  const restoredProject: PrintProject = normalizeLoadedProject({
    ...parsed.project,
    id: newProjectId,
    name: `${parsed.project.name} (Importado)`,
    pages: remappedPages,
    activePageId: remappedPages[0]?.id ?? '',
    updatedAt: now,
    lastAutoSavedAt: now,
  });

  await saveProject(restoredProject);
  return restoredProject;
}

export async function exportFullWorkspaceBackup(): Promise<string> {
  return withDb(async (db) => {
    const [projects, images, jobs, templates, customAssets, settings] = await Promise.all([
      db.getAll('projects'),
      db.getAll('images'),
      db.getAll('jobs'),
      db.getAll('templates'),
      db.getAll('customAssets'),
      loadSettings(),
    ]);
    const serializedImages = await Promise.all(
      images.map(async (img) => ({
        id: img.id,
        name: img.name,
        mimeType: img.mimeType,
        sizeBytes: img.sizeBytes,
        widthPx: img.widthPx,
        heightPx: img.heightPx,
        createdAt: img.createdAt,
        dataUrl: await blobToBase64(img.blob),
      }))
    );
    return JSON.stringify({
      format: 'LAYCO_PRINT_WORKSPACE_BACKUP',
      version: 3,
      exportedAt: Date.now(),
      projects,
      images: serializedImages,
      jobs,
      templates,
      customAssets,
      settings,
    });
  });
}

export async function importFullWorkspaceBackup(jsonText: string): Promise<{
  projectsCount: number;
  jobsCount: number;
}> {
  const parsed = JSON.parse(jsonText);
  if (
    !parsed ||
    (parsed.format !== 'LAYCO_PRINT_WORKSPACE_BACKUP' &&
      parsed.format !== 'LAICO_PRINT_WORKSPACE_BACKUP')
  ) {
    throw new Error(
      'El archivo no es un respaldo completo válido de layCO Print App.'
    );
  }
  return withDb(async (db) => {
    for (const img of parsed.images ?? []) {
      const blob = await dataUrlToBlob(img.dataUrl);
      await db.put('images', {
        id: img.id,
        name: img.name,
        mimeType: img.mimeType,
        sizeBytes: img.sizeBytes,
        widthPx: img.widthPx,
        heightPx: img.heightPx,
        blob,
        createdAt: img.createdAt,
      });
    }
    for (const proj of parsed.projects ?? []) {
      await db.put('projects', proj);
    }
    for (const job of parsed.jobs ?? []) {
      await db.put('jobs', job);
    }
    for (const tpl of parsed.templates ?? []) {
      await db.put('templates', tpl);
    }
    for (const asset of parsed.customAssets ?? []) {
      await db.put('customAssets', asset);
    }
    if (parsed.settings) {
      await db.put('settings', { ...DEFAULT_SETTINGS, ...parsed.settings });
    }
    return {
      projectsCount: (parsed.projects ?? []).length,
      jobsCount: (parsed.jobs ?? []).length,
    };
  });
}
