import React, { useMemo, useRef, useState } from 'react';
import {
  Clock,
  FileInput,
  FilePlus2,
  FileText,
  FolderOpen,
  LayoutGrid,
  Ruler,
  Upload,
  X,
} from 'lucide-react';
import { PAPER_PRESETS } from '../lib/paperFormats';
import {
  STARTER_PROJECT_TEMPLATES,
  type StarterProjectTemplate,
  type StarterTemplateCategory,
} from '../lib/projectTemplates';
import type { PaperOrientation, PaperPresetId, PrintProject } from '../types/print';

interface NewProjectTemplateModalProps {
  initialSection?: 'templates' | 'custom' | 'recent' | 'projects';
  projects: PrintProject[];
  onCreate: (options: {
    name: string;
    clientName?: string;
    preset: PaperPresetId;
    orientation: PaperOrientation;
    templateId?: string;
    customWidthMm?: number;
    customHeightMm?: number;
  }) => void;
  onOpenProject: (projectId: string) => void;
  onImportDocumentFiles?: (files: File[]) => void;
  onImportBackupFile?: (file: File) => void;
  onClose: () => void;
}

const CATEGORIES: Array<{ id: StarterTemplateCategory; label: string }> = [
  { id: 'todas', label: 'Todas' },
  { id: 'documentos', label: 'Documentos' },
  { id: 'marketing', label: 'Marketing' },
  { id: 'educativo', label: 'Educativo' },
  { id: 'personal', label: 'Personal' },
];

function TemplateMiniWireframe({ id }: { id: string }) {
  if (id === 'grid-6x1') {
    return (
      <div className="w-16 h-22 bg-white rounded border border-slate-200 p-1.5 grid grid-cols-2 grid-rows-3 gap-1 shadow-xs">
        {Array.from({ length: 6 }).map((_, i) => (
          <div key={i} className="rounded-[2px] border border-violet-300 bg-violet-50/70" />
        ))}
      </div>
    );
  }
  if (id === 'grid-3x3') {
    return (
      <div className="w-16 h-22 bg-white rounded border border-slate-200 p-1.5 grid grid-cols-3 grid-rows-3 gap-1 shadow-xs">
        {Array.from({ length: 9 }).map((_, i) => (
          <div key={i} className="rounded-[2px] border border-violet-300 bg-violet-50/70" />
        ))}
      </div>
    );
  }
  if (id === 'todo-list') {
    return (
      <div className="w-16 h-22 bg-white rounded border border-slate-200 p-1.5 flex flex-col gap-1.5 shadow-xs">
        <div className="h-2.5 rounded-xs bg-violet-600/80 w-full" />
        {[0, 1, 2, 3, 4].map((i) => (
          <div key={i} className="flex items-center gap-1">
            <div className="w-2 h-2 rounded-[2px] border border-violet-500 shrink-0" />
            <div className="h-1 bg-slate-200 rounded flex-1" />
          </div>
        ))}
      </div>
    );
  }
  if (id === 'invitation') {
    return (
      <div className="w-16 h-22 bg-linear-to-br from-violet-100 to-fuchsia-50 rounded border border-violet-200 p-1.5 flex items-center justify-center shadow-xs">
        <div className="w-full h-full bg-white/95 rounded-xs border border-dashed border-violet-300 flex flex-col items-center justify-center gap-1 px-1">
          <div className="w-6 h-1 rounded bg-violet-400" />
          <div className="w-9 h-1.5 rounded bg-violet-700" />
          <div className="w-7 h-1 rounded bg-slate-300" />
        </div>
      </div>
    );
  }
  if (id === 'calendar') {
    return (
      <div className="w-20 h-15 bg-white rounded border border-slate-200 p-1.5 flex flex-col gap-1 shadow-xs">
        <div className="h-1.5 w-10 mx-auto rounded bg-violet-500" />
        <div className="grid grid-cols-7 gap-0.5 flex-1">
          {Array.from({ length: 21 }).map((_, i) => (
            <div key={i} className="rounded-[1px] bg-violet-50 border border-violet-100" />
          ))}
        </div>
      </div>
    );
  }
  if (id === 'weekly-planner') {
    return (
      <div className="w-20 h-15 bg-white rounded border border-slate-200 p-1.5 flex flex-col gap-1 shadow-xs">
        <div className="h-1.5 w-11 rounded bg-violet-600" />
        <div className="grid grid-cols-4 gap-0.5 flex-1">
          {Array.from({ length: 8 }).map((_, i) => (
            <div key={i} className="rounded-[1px] border border-violet-200 bg-violet-50/40" />
          ))}
        </div>
      </div>
    );
  }
  if (id === 'label-tag') {
    return (
      <div className="w-16 h-22 bg-white rounded border border-slate-200 p-1.5 grid grid-cols-2 grid-rows-4 gap-1 shadow-xs">
        {Array.from({ length: 8 }).map((_, i) => (
          <div key={i} className="rounded-xs border border-violet-400/80 bg-white flex flex-col justify-center px-0.5 gap-0.5">
            <div className="h-0.5 w-3 bg-violet-600 rounded" />
            <div className="h-0.5 w-4 bg-slate-200 rounded" />
          </div>
        ))}
      </div>
    );
  }
  if (id === 'cv-profesional') {
    return (
      <div className="w-16 h-22 bg-white rounded border border-slate-200 overflow-hidden flex shadow-xs">
        <div className="w-5 bg-indigo-950 p-1 flex flex-col items-center gap-1">
          <div className="w-2.5 h-2.5 rounded-full bg-violet-500" />
          <div className="w-3 h-0.5 bg-violet-300/60 rounded" />
          <div className="w-3 h-0.5 bg-white/40 rounded" />
        </div>
        <div className="flex-1 p-1.5 flex flex-col gap-1">
          <div className="h-1.5 w-8 bg-indigo-950 rounded" />
          <div className="h-1 w-6 bg-violet-500 rounded" />
          <div className="h-px bg-slate-200 my-0.5" />
          <div className="h-1 w-full bg-slate-200 rounded" />
          <div className="h-1 w-7 bg-slate-200 rounded" />
          <div className="h-1 w-full bg-slate-200 rounded" />
        </div>
      </div>
    );
  }
  if (id === 'carta-formal' || id === 'carta-recomendacion') {
    return (
      <div className="w-16 h-22 bg-white rounded border border-slate-200 overflow-hidden flex flex-col shadow-xs">
        <div className={`h-2 ${id === 'carta-formal' ? 'bg-violet-700' : 'bg-indigo-950'}`} />
        <div className="p-1.5 flex flex-col gap-1 flex-1">
          <div className="h-1 w-8 bg-slate-700 rounded" />
          <div className="h-0.5 w-6 bg-slate-300 rounded self-end mt-0.5" />
          <div className="h-1 w-full bg-slate-200 rounded mt-1" />
          <div className="h-1 w-full bg-slate-200 rounded" />
          <div className="h-1 w-9 bg-slate-200 rounded" />
          <div className="h-1 w-5 bg-slate-400 rounded mt-auto" />
        </div>
      </div>
    );
  }
  if (id === 'cotizacion-servicio') {
    return (
      <div className="w-16 h-22 bg-white rounded border border-slate-200 p-1.5 flex flex-col gap-1 shadow-xs">
        <div className="h-3 rounded-xs bg-indigo-950 w-full" />
        <div className="h-2 rounded-xs bg-violet-50 border border-violet-200" />
        <div className="flex-1 border border-slate-200 rounded-xs flex flex-col">
          <div className="h-2 bg-violet-100 border-b border-slate-200" />
          <div className="h-2 border-b border-slate-100" />
          <div className="h-2" />
        </div>
        <div className="h-1.5 w-5 bg-violet-700 rounded self-end" />
      </div>
    );
  }
  if (id === 'flyer-evento') {
    return (
      <div className="w-16 h-22 bg-white rounded border border-slate-200 p-1 flex flex-col gap-1 shadow-xs">
        <div className="h-8 rounded-xs bg-linear-to-br from-violet-600 to-pink-500 p-1 flex flex-col items-center justify-center gap-0.5">
          <div className="h-1.5 w-9 bg-white rounded" />
          <div className="h-1 w-6 bg-white/70 rounded" />
        </div>
        <div className="grid grid-cols-3 gap-0.5 flex-1">
          <div className="rounded-xs bg-violet-50 border border-violet-200" />
          <div className="rounded-xs bg-violet-50 border border-violet-200" />
          <div className="rounded-xs bg-violet-50 border border-violet-200" />
        </div>
        <div className="h-3 rounded-xs bg-indigo-950" />
      </div>
    );
  }
  if (id === 'portada-informe') {
    return (
      <div className="w-16 h-22 bg-white rounded border border-slate-200 overflow-hidden flex shadow-xs">
        <div className="w-2.5 bg-linear-to-b from-violet-600 to-indigo-950" />
        <div className="flex-1 p-1.5 flex flex-col justify-between">
          <div className="w-3.5 h-3.5 rounded-xs bg-violet-100 border border-violet-200 self-end" />
          <div className="space-y-1">
            <div className="h-1 w-6 bg-violet-600 rounded" />
            <div className="h-2 w-10 bg-slate-800 rounded" />
            <div className="h-1 w-8 bg-slate-300 rounded" />
          </div>
          <div className="h-3 rounded-xs bg-violet-50 border border-violet-200" />
        </div>
      </div>
    );
  }
  return (
    <div className="w-16 h-22 bg-white rounded border border-slate-200 shadow-xs" />
  );
}

export const NewProjectTemplateModal: React.FC<NewProjectTemplateModalProps> = ({
  initialSection = 'templates',
  projects,
  onCreate,
  onOpenProject,
  onImportDocumentFiles,
  onImportBackupFile,
  onClose,
}) => {
  const [section, setSection] = useState<'templates' | 'custom' | 'recent' | 'projects'>(
    initialSection
  );
  const pdfInputRef = useRef<HTMLInputElement | null>(null);
  const docxInputRef = useRef<HTMLInputElement | null>(null);
  const backupInputRef = useRef<HTMLInputElement | null>(null);
  const [category, setCategory] = useState<StarterTemplateCategory>('todas');
  const [selectedTpl, setSelectedTpl] = useState<StarterProjectTemplate>(
    STARTER_PROJECT_TEMPLATES[0]
  );

  const [projectName, setProjectName] = useState('');
  const [clientName, setClientName] = useState('');
  const [preset, setPreset] = useState<PaperPresetId>('A4');
  const [orientation, setOrientation] = useState<PaperOrientation>('vertical');
  const [customWidthMm, setCustomWidthMm] = useState(210);
  const [customHeightMm, setCustomHeightMm] = useState(297);

  const filteredTemplates = useMemo(() => {
    if (category === 'todas') return STARTER_PROJECT_TEMPLATES;
    return STARTER_PROJECT_TEMPLATES.filter((t) => t.category === category);
  }, [category]);

  const handleSelectTemplate = (tpl: StarterProjectTemplate) => {
    setSelectedTpl(tpl);
    setPreset(tpl.paperPreset);
    setOrientation(tpl.orientation);
  };

  const handleCreateFromTemplate = () => {
    const finalName =
      projectName.trim() ||
      (selectedTpl.id === 'blank'
        ? `Proyecto ${projects.length + 1}`
        : `${selectedTpl.name} — ${projects.length + 1}`);
    onCreate({
      name: finalName,
      clientName: clientName.trim() || undefined,
      preset: section === 'custom' ? 'Personalizado' : preset,
      orientation,
      templateId: section === 'custom' ? 'blank' : selectedTpl.id,
      customWidthMm: section === 'custom' ? customWidthMm : undefined,
      customHeightMm: section === 'custom' ? customHeightMm : undefined,
    });
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/45 backdrop-blur-xs flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="bg-white dark:bg-slate-900 border border-[#EDE9FE] dark:border-slate-700 rounded-2xl shadow-2xl w-full max-w-4xl h-[600px] max-h-[90vh] flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-5 py-3.5 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between bg-[#F7F7FC] dark:bg-slate-900">
          <div className="flex items-center gap-2.5">
            <div className="w-7 h-7 rounded-lg layco-accent-btn flex items-center justify-center">
              <LayoutGrid className="w-3.5 h-3.5" />
            </div>
            <h2 className="text-sm font-bold text-slate-900 dark:text-white">
              Nuevo Proyecto
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar"
            className="p-1.5 rounded-lg text-slate-500 hover:bg-violet-100/70 dark:hover:bg-slate-800 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 flex min-h-0">
          {/* Left Section Rail */}
          <aside className="w-52 bg-[#FAF9FE] dark:bg-slate-900/60 border-r border-slate-100 dark:border-slate-800 p-3 flex flex-col justify-between shrink-0 hidden sm:flex">
            <div className="space-y-1">
              {[
                { id: 'templates', label: 'Crear desde plantilla', icon: LayoutGrid },
                { id: 'custom', label: 'Tamaño personalizado', icon: Ruler },
                { id: 'recent', label: 'Proyectos recientes', icon: Clock },
                { id: 'projects', label: 'Abrir proyecto existente', icon: FolderOpen },
              ].map((item) => {
                const Icon = item.icon;
                const active = section === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setSection(item.id as typeof section)}
                    className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-medium transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#EDE9FE] dark:bg-violet-950/60 text-[#6D28D9] dark:text-violet-200 font-semibold'
                        : 'text-slate-600 dark:text-slate-300 hover:bg-white dark:hover:bg-slate-800'
                    }`}
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                    <span className="truncate">{item.label}</span>
                  </button>
                );
              })}
            </div>

            <div className="pt-3 border-t border-slate-200/80 dark:border-slate-800 space-y-1.5">
              <button
                type="button"
                onClick={() => {
                  onCreate({
                    name: `Documento ${projects.length + 1}`,
                    preset: 'A4',
                    orientation: 'vertical',
                    templateId: 'blank',
                  });
                  onClose();
                }}
                className="w-full flex items-center gap-2 px-3 py-2 rounded-xl layco-accent-btn text-xs font-semibold cursor-pointer"
              >
                <FilePlus2 className="w-3.5 h-3.5 shrink-0" />
                <span>Documento en blanco</span>
              </button>

              {onImportDocumentFiles && (
                <>
                  <input
                    ref={pdfInputRef}
                    type="file"
                    accept=".pdf,application/pdf"
                    className="hidden"
                    onChange={(e) => {
                      const files = Array.from(e.target.files ?? []);
                      if (files.length > 0) {
                        onImportDocumentFiles(files);
                        onClose();
                      }
                      e.target.value = '';
                    }}
                  />
                  <input
                    ref={docxInputRef}
                    type="file"
                    accept=".docx,.doc,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
                    className="hidden"
                    onChange={(e) => {
                      const files = Array.from(e.target.files ?? []);
                      if (files.length > 0) {
                        onImportDocumentFiles(files);
                        onClose();
                      }
                      e.target.value = '';
                    }}
                  />
                  <button
                    type="button"
                    onClick={() => pdfInputRef.current?.click()}
                    className="w-full flex items-center gap-2 px-3 py-2 rounded-xl border border-[#DDD6FE] dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-[#F5F3FF] cursor-pointer"
                  >
                    <FileText className="w-3.5 h-3.5 text-[#6D28D9] shrink-0" />
                    <span>Importar PDF</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => docxInputRef.current?.click()}
                    className="w-full flex items-center gap-2 px-3 py-2 rounded-xl border border-[#DDD6FE] dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-[#F5F3FF] cursor-pointer"
                  >
                    <FileInput className="w-3.5 h-3.5 text-[#6D28D9] shrink-0" />
                    <span>Importar DOCX</span>
                  </button>
                </>
              )}

              {onImportBackupFile && (
                <>
                  <input
                    ref={backupInputRef}
                    type="file"
                    accept=".json,.laicoprint,.laycoprint"
                    className="hidden"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) {
                        onImportBackupFile(f);
                        onClose();
                      }
                      e.target.value = '';
                    }}
                  />
                  <button
                    type="button"
                    onClick={() => backupInputRef.current?.click()}
                    className="w-full flex items-center gap-2 px-3 py-1.5 rounded-xl text-[11px] font-medium text-slate-500 hover:bg-white dark:hover:bg-slate-800 cursor-pointer"
                  >
                    <Upload className="w-3.5 h-3.5 shrink-0" />
                    <span>Cargar respaldo</span>
                  </button>
                </>
              )}
            </div>
          </aside>

          {/* Main Area */}
          {section === 'templates' && (
            <div className="flex-1 flex min-w-0">
              <div className="flex-1 p-5 overflow-y-auto space-y-4">
                <div>
                  <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                    Selecciona una plantilla o crea un proyecto
                  </h3>
                  <div className="mt-2.5 flex items-center gap-1.5 flex-wrap">
                    {CATEGORIES.map((cat) => (
                      <button
                        key={cat.id}
                        type="button"
                        onClick={() => setCategory(cat.id)}
                        className={`px-3 py-1 rounded-full text-xs font-medium transition-colors cursor-pointer ${
                          category === cat.id
                            ? 'layco-accent-btn'
                            : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-violet-50 dark:hover:bg-slate-700'
                        }`}
                      >
                        {cat.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                  {filteredTemplates.map((tpl) => {
                    const selected = selectedTpl.id === tpl.id;
                    return (
                      <button
                        key={tpl.id}
                        type="button"
                        onClick={() => handleSelectTemplate(tpl)}
                        onDoubleClick={handleCreateFromTemplate}
                        className={`p-3 rounded-xl border text-center flex flex-col items-center gap-2.5 transition-all cursor-pointer ${
                          selected
                            ? 'border-[#6D28D9] bg-[#F5F3FF]/80 dark:bg-violet-950/30 ring-2 ring-[#6D28D9]/20'
                            : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-violet-300'
                        }`}
                      >
                        <div className="h-24 w-full flex items-center justify-center">
                          <TemplateMiniWireframe id={tpl.id} />
                        </div>
                        <span className="text-xs font-semibold text-slate-800 dark:text-slate-100 leading-tight">
                          {tpl.name}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Right Preview & Create Column */}
              <div className="w-64 border-l border-slate-100 dark:border-slate-800 bg-[#FAF9FE]/70 dark:bg-slate-900/50 p-4 flex flex-col justify-between shrink-0">
                <div className="space-y-3">
                  <div className="h-32 rounded-xl bg-white dark:bg-slate-800 border border-[#EDE9FE] dark:border-slate-700 flex items-center justify-center">
                    <TemplateMiniWireframe id={selectedTpl.id} />
                  </div>
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <h4 className="text-sm font-bold text-slate-900 dark:text-white">
                        {selectedTpl.name}
                      </h4>
                      <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-[#EDE9FE] dark:bg-violet-950 text-[#6D28D9] dark:text-violet-300">
                        {selectedTpl.badge}
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">
                      {selectedTpl.description}
                    </p>
                  </div>

                  <label className="block">
                    <span className="text-[11px] font-medium text-slate-700 dark:text-slate-300">
                      Nombre del proyecto
                    </span>
                    <input
                      type="text"
                      placeholder={selectedTpl.name}
                      value={projectName}
                      onChange={(e) => setProjectName(e.target.value)}
                      className="mt-1 w-full h-8 px-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs focus:outline-none focus:border-[#6D28D9]"
                    />
                  </label>

                  <label className="block">
                    <span className="text-[11px] font-medium text-slate-700 dark:text-slate-300">
                      Cliente (opcional)
                    </span>
                    <input
                      type="text"
                      placeholder="Ej. Pedido mostrador"
                      value={clientName}
                      onChange={(e) => setClientName(e.target.value)}
                      className="mt-1 w-full h-8 px-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs focus:outline-none focus:border-[#6D28D9]"
                    />
                  </label>

                  <div className="grid grid-cols-2 gap-2">
                    <label className="block">
                      <span className="text-[11px] font-medium text-slate-700 dark:text-slate-300">
                        Papel
                      </span>
                      <select
                        value={preset}
                        onChange={(e) => setPreset(e.target.value as PaperPresetId)}
                        className="mt-1 w-full h-8 px-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs"
                      >
                        {PAPER_PRESETS.filter((p) => p.id !== 'Personalizado').map((p) => (
                          <option key={p.id} value={p.id}>
                            {p.id}
                          </option>
                        ))}
                      </select>
                    </label>
                    <label className="block">
                      <span className="text-[11px] font-medium text-slate-700 dark:text-slate-300">
                        Orientación
                      </span>
                      <select
                        value={orientation}
                        onChange={(e) => setOrientation(e.target.value as PaperOrientation)}
                        className="mt-1 w-full h-8 px-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs"
                      >
                        <option value="vertical">Vertical</option>
                        <option value="horizontal">Horizontal</option>
                      </select>
                    </label>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={handleCreateFromTemplate}
                  className="w-full h-9 rounded-xl layco-accent-btn text-xs font-semibold cursor-pointer mt-3"
                >
                  Crear Proyecto
                </button>
              </div>
            </div>
          )}

          {section === 'custom' && (
            <div className="flex-1 p-6 overflow-y-auto">
              <div className="max-w-md space-y-4">
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                  Tamaño de papel personalizado (mm)
                </h3>
                <p className="text-xs text-slate-500">
                  Ideal para etiquetas térmicas, tarjetones, posters o formatos especiales de papelería.
                </p>
                <label className="block">
                  <span className="text-xs font-medium text-slate-700 dark:text-slate-300">
                    Nombre del proyecto
                  </span>
                  <input
                    type="text"
                    value={projectName}
                    onChange={(e) => setProjectName(e.target.value)}
                    placeholder="Formato personalizado"
                    className="mt-1 w-full h-9 px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs"
                  />
                </label>
                <div className="grid grid-cols-2 gap-3">
                  <label className="block">
                    <span className="text-xs font-medium text-slate-700 dark:text-slate-300">
                      Ancho (mm)
                    </span>
                    <input
                      type="number"
                      min={20}
                      max={1200}
                      value={customWidthMm}
                      onChange={(e) => setCustomWidthMm(Math.max(20, Number(e.target.value) || 20))}
                      className="mt-1 w-full h-9 px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-mono"
                    />
                  </label>
                  <label className="block">
                    <span className="text-xs font-medium text-slate-700 dark:text-slate-300">
                      Alto (mm)
                    </span>
                    <input
                      type="number"
                      min={20}
                      max={1200}
                      value={customHeightMm}
                      onChange={(e) => setCustomHeightMm(Math.max(20, Number(e.target.value) || 20))}
                      className="mt-1 w-full h-9 px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-mono"
                    />
                  </label>
                </div>
                <button
                  type="button"
                  onClick={handleCreateFromTemplate}
                  className="h-9 px-5 rounded-xl layco-accent-btn text-xs font-semibold cursor-pointer"
                >
                  Crear Proyecto Personalizado
                </button>
              </div>
            </div>
          )}

          {(section === 'recent' || section === 'projects') && (
            <div className="flex-1 p-5 overflow-y-auto">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white mb-3">
                {section === 'recent' ? 'Abiertos recientemente' : 'Todos tus proyectos locales'}
              </h3>
              {projects.length === 0 ? (
                <div className="text-xs text-slate-500 py-10 text-center border border-dashed border-slate-200 dark:border-slate-700 rounded-xl">
                  Aún no has creado ningún proyecto en este navegador.
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {(section === 'recent' ? projects.slice(0, 6) : projects).map((p) => (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => {
                        onOpenProject(p.id);
                        onClose();
                      }}
                      className="p-3 rounded-xl border border-slate-200 dark:border-slate-800 hover:border-[#6D28D9] bg-white dark:bg-slate-900 flex items-center gap-3 text-left cursor-pointer"
                    >
                      <div className="w-12 h-14 bg-slate-100 dark:bg-slate-800 rounded-lg flex items-center justify-center overflow-hidden shrink-0">
                        {p.pages[0]?.thumbnailDataUrl ? (
                          <img src={p.pages[0].thumbnailDataUrl} alt="" className="max-h-full max-w-full object-contain" />
                        ) : (
                          <span className="text-[10px] text-slate-400">{p.pages[0]?.paperPreset ?? 'A4'}</span>
                        )}
                      </div>
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-slate-900 dark:text-white truncate">
                          {p.name}
                        </p>
                        <p className="text-[11px] text-slate-500 font-mono">
                          {p.pages.length} pág. · {p.pages[0]?.paperPreset ?? 'A4'}
                        </p>
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
