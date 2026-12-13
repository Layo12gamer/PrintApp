import { openDB, type DBSchema, type IDBPDatabase } from 'idb';
import type {
  AppSettings,
  ImageAsset,
  PrintJob,
  PrintProject,
  ProjectVersionSnapshot,
  SavedTemplate,
} from '../types/print';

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
}

const DB_NAME = 'laico_print_app_db';
const DB_VERSION = 3;

let dbPromise: Promise<IDBPDatabase<LaycoPrintDB>> | null = null;

export function getDb(): Promise<IDBPDatabase<LaycoPrintDB>> {
  if (!dbPromise) {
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
      },
    });
  }
  return dbPromise;
}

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
  themeMode: 'light',
  accentType: 'gradient',
  accentColor: '#6D28D9',
  accentGradientTo: '#7C3AED',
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
};

export async function loadSettings(): Promise<AppSettings> {
  const db = await getDb();
  const stored = await db.get('settings', 'default');
  return stored ? { ...DEFAULT_SETTINGS, ...stored } : DEFAULT_SETTINGS;
}

export async function saveSettings(settings: AppSettings): Promise<void> {
  const db = await getDb();
  await db.put('settings', settings);
}

// Project Modification Versions (IndexedDB)
export async function listProjectVersions(
  projectId: string
): Promise<ProjectVersionSnapshot[]> {
  const db = await getDb();
  const all = await db.getAllFromIndex('versions', 'by-project', projectId);
  return all.sort((a, b) => b.createdAt - a.createdAt);
}

export async function saveProjectVersion(
  projectId: string,
  snapshot: ProjectVersionSnapshot
): Promise<void> {
  const db = await getDb();
  await db.put('versions', { ...snapshot, projectId });
  const existing = await listProjectVersions(projectId);
  if (existing.length > 25) {
    for (const old of existing.slice(25)) {
      await db.delete('versions', old.id);
    }
  }
}

export async function deleteProjectVersion(id: string): Promise<void> {
  const db = await getDb();
  await db.delete('versions', id);
}

// Projects
export async function listProjects(): Promise<PrintProject[]> {
  const db = await getDb();
  const all = await db.getAllFromIndex('projects', 'by-updated');
  return all.reverse();
}

export async function getProject(id: string): Promise<PrintProject | undefined> {
  const db = await getDb();
  return db.get('projects', id);
}

export async function saveProject(project: PrintProject): Promise<void> {
  const db = await getDb();
  await db.put('projects', project);
}

export async function deleteProject(id: string): Promise<void> {
  const db = await getDb();
  await db.delete('projects', id);
}

// Images (intact originals)
export async function saveImageAsset(asset: ImageAsset): Promise<void> {
  const db = await getDb();
  await db.put('images', asset);
}

export async function getImageAsset(id: string): Promise<ImageAsset | undefined> {
  const db = await getDb();
  return db.get('images', id);
}

export async function listImageAssets(): Promise<ImageAsset[]> {
  const db = await getDb();
  const all = await db.getAllFromIndex('images', 'by-created');
  return all.reverse();
}

export async function deleteImageAsset(id: string): Promise<void> {
  const db = await getDb();
  await db.delete('images', id);
}

// Saved Custom Templates
export async function listSavedTemplates(): Promise<SavedTemplate[]> {
  const db = await getDb();
  const all = await db.getAllFromIndex('templates', 'by-created');
  return all.reverse();
}

export async function saveCustomTemplate(template: SavedTemplate): Promise<void> {
  const db = await getDb();
  await db.put('templates', template);
}

export async function deleteCustomTemplate(id: string): Promise<void> {
  const db = await getDb();
  await db.delete('templates', id);
}

// Print Jobs & Recovery Queue
export async function listPrintJobs(): Promise<PrintJob[]> {
  const db = await getDb();
  const all = await db.getAllFromIndex('jobs', 'by-updated');
  return all.reverse();
}

export async function savePrintJob(job: PrintJob): Promise<void> {
  const db = await getDb();
  await db.put('jobs', job);
}

export async function deletePrintJob(id: string): Promise<void> {
  const db = await getDb();
  await db.delete('jobs', id);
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
  format: 'LAYCO_PRINT_APP_BACKUP' | 'LAICO_PRINT_APP_BACKUP';
  version: number;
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
    dataUrl: string;
  }>;
}

export async function exportProjectBackup(projectId: string): Promise<string> {
  const project = await getProject(projectId);
  if (!project) {
    throw new Error('No se encontró el proyecto solicitado para respaldar.');
  }
  const referencedIds = new Set<string>();
  for (const page of project.pages) {
    for (const el of page.elements) {
      if ('assetId' in el && el.assetId) {
        referencedIds.add(el.assetId);
      }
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
        dataUrl: await blobToBase64(asset.blob),
      });
    }
  }
  const bundle: ProjectBackupBundle = {
    format: 'LAYCO_PRINT_APP_BACKUP',
    version: 2,
    exportedAt: Date.now(),
    project,
    assets,
  };
  return JSON.stringify(bundle);
}

export async function importProjectBackup(jsonText: string): Promise<PrintProject> {
  const parsed = JSON.parse(jsonText) as ProjectBackupBundle;
  if (
    !parsed ||
    (parsed.format !== 'LAYCO_PRINT_APP_BACKUP' &&
      parsed.format !== 'LAICO_PRINT_APP_BACKUP') ||
    !parsed.project ||
    !Array.isArray(parsed.assets)
  ) {
    throw new Error(
      'El archivo no corresponde a un respaldo válido de layCO Print App.'
    );
  }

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
      createdAt: rawAsset.createdAt || Date.now(),
    });
  }

  const now = Date.now();
  const newProjectId = crypto.randomUUID();
  const remappedPages = parsed.project.pages.map((p) => ({
    ...p,
    id: crypto.randomUUID(),
    elements: p.elements.map((el) => {
      if ('assetId' in el && el.assetId) {
        return {
          ...el,
          id: crypto.randomUUID(),
          assetId: assetIdMap.get(el.assetId) ?? el.assetId,
        };
      }
      return { ...el, id: crypto.randomUUID() };
    }),
  }));

  const restoredProject: PrintProject = {
    ...parsed.project,
    id: newProjectId,
    name: `${parsed.project.name} (Importado)`,
    pages: remappedPages,
    activePageId: remappedPages[0]?.id ?? '',
    updatedAt: now,
    lastAutoSavedAt: now,
  };

  await saveProject(restoredProject);
  return restoredProject;
}

export async function exportFullWorkspaceBackup(): Promise<string> {
  const db = await getDb();
  const [projects, images, jobs, templates, settings] = await Promise.all([
    db.getAll('projects'),
    db.getAll('images'),
    db.getAll('jobs'),
    db.getAll('templates'),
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
    version: 2,
    exportedAt: Date.now(),
    projects,
    images: serializedImages,
    jobs,
    templates,
    settings,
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
  const db = await getDb();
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
  if (parsed.settings) {
    await db.put('settings', { ...DEFAULT_SETTINGS, ...parsed.settings });
  }
  return {
    projectsCount: (parsed.projects ?? []).length,
    jobsCount: (parsed.jobs ?? []).length,
  };
}
