import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Briefcase,
  Check,
  CheckCircle2,
  Edit3,
  Eraser,
  Eye,
  GraduationCap,
  Plus,
  Printer,
  RefreshCw,
  Save,
  Sparkles,
  Trash2,
  Upload,
  User,
  Users,
  X,
} from 'lucide-react';
import {
  adaptCvDataToGender,
  buildCvPagesFromQuestionnaire,
  DEFAULT_CV_QUESTIONNAIRE,
  getDefaultCvDataForGender,
  type CvEntryRow,
  type CvGender,
  type CvQuestionnaireData,
  type StarterProjectTemplate,
} from '../lib/projectTemplates';
import { saveImageAsset } from '../lib/db';
import { getAssetObjectUrl } from '../lib/imageUtils';
import type {
  PageDocument,
  PaperOrientation,
  PaperPresetId,
} from '../types/print';
import { PageSheetRenderer } from './PageSheetRenderer';

export type CvFinishAction = 'edit' | 'print' | 'save';

interface CvQuestionnaireModalProps {
  template: StarterProjectTemplate;
  preset: PaperPresetId;
  orientation: PaperOrientation;
  marginMm: number;
  initialAccent?: string;
  initialFullName?: string;
  initialSavedData?: CvQuestionnaireData;
  onCancel: () => void;
  onConfirm: (
    projectName: string,
    pages: PageDocument[],
    personFullName?: string,
    action?: CvFinishAction,
    savedQuestionnaire?: {
      templateId: string;
      accentColor: string;
      data: CvQuestionnaireData;
    }
  ) => void;
}

type FormStepId = 'perfil' | 'datos' | 'trayectoria' | 'referencias' | 'finalizar';

const FORM_STEPS: Array<{
  id: FormStepId;
  label: string;
  shortDesc: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { id: 'perfil', label: 'Perfil y Foto', shortDesc: 'Nombre, contacto y objetivo', icon: User },
  { id: 'datos', label: 'Datos Personales', shortDesc: 'Información básica', icon: Briefcase },
  { id: 'trayectoria', label: 'Estudios y Exp.', shortDesc: 'Formación y cargos', icon: GraduationCap },
  { id: 'referencias', label: 'Referencias', shortDesc: 'Contactos y extras', icon: Users },
  { id: 'finalizar', label: 'Finalizar', shortDesc: 'Revisar y elegir acción', icon: CheckCircle2 },
];

const CV_ACCENTS = [
  { label: 'Azul Clásico', hex: '#0D67AC' },
  { label: 'Violeta Estudio', hex: '#6D28D9' },
  { label: 'Púrpura Nocturno', hex: '#9333EA' },
  { label: 'Azul Ejecutivo', hex: '#1D4ED8' },
  { label: 'Esmeralda', hex: '#047857' },
  { label: 'Borgoña', hex: '#9F1239' },
  { label: 'Grafito', hex: '#18181B' },
];

const EMPTY_CV_DATA: CvQuestionnaireData = {
  ...DEFAULT_CV_QUESTIONNAIRE,
  fullName: '',
  roleTitle: '',
  address: '',
  phone: '',
  email: '',
  objective: '',
  birthDate: '',
  birthPlace: '',
  documentId: '',
  nationality: '',
  maritalStatus: '',
  education: [{ label: '', value: '' }],
  experience: [{ label: '', value: '' }],
  skills: '',
  languages: '',
  references: [
    { label: '', value: '' },
    { label: '', value: '' },
  ],
};

function mergeForPreview(
  source: CvQuestionnaireData,
  isClassicBand: boolean
): CvQuestionnaireData {
  const defaults = getDefaultCvDataForGender(source.gender || 'masculino');
  return {
    gender: source.gender || 'masculino',
    fullName: source.fullName || defaults.fullName,
    roleTitle: isClassicBand ? '' : source.roleTitle || defaults.roleTitle,
    address: source.address || defaults.address,
    phone: source.phone || defaults.phone,
    email: isClassicBand ? source.email : source.email || defaults.email,
    photoAssetId: source.photoAssetId,
    objective: source.objective || defaults.objective,
    birthDate: source.birthDate || defaults.birthDate,
    birthPlace: source.birthPlace || defaults.birthPlace,
    documentId: source.documentId || defaults.documentId,
    nationality: source.nationality || defaults.nationality,
    maritalStatus: source.maritalStatus || defaults.maritalStatus,
    education: source.education.some((r) => r.label || r.value)
      ? source.education
      : defaults.education,
    experience: source.experience.some((r) => r.label || r.value)
      ? source.experience
      : defaults.experience,
    skills: isClassicBand ? '' : source.skills || defaults.skills,
    languages: isClassicBand ? '' : source.languages || defaults.languages,
    references: source.references.some((r) => r.label || r.value)
      ? source.references
      : defaults.references,
  };
}

export const CvQuestionnaireModal: React.FC<CvQuestionnaireModalProps> = ({
  template,
  preset,
  orientation,
  marginMm,
  initialAccent,
  initialFullName,
  initialSavedData,
  onCancel,
  onConfirm,
}) => {
  const isClassicBand = template.id === 'cv-clasico-banda';
  const defaultColor = initialAccent || (isClassicBand ? '#0D67AC' : '#6D28D9');
  // All CVs strictly use US Letter / Carta (215.9 × 279.4 mm)
  const effectivePreset: PaperPresetId = 'Carta';
  void preset;

  const initialData = useMemo<CvQuestionnaireData>(
    () =>
      initialSavedData
        ? {
            ...EMPTY_CV_DATA,
            ...initialSavedData,
            gender: initialSavedData.gender || 'masculino',
            education:
              initialSavedData.education?.length > 0
                ? initialSavedData.education
                : [{ label: '', value: '' }],
            experience:
              initialSavedData.experience?.length > 0
                ? initialSavedData.experience
                : [{ label: '', value: '' }],
            references:
              initialSavedData.references?.length > 0
                ? initialSavedData.references
                : [
                    { label: '', value: '' },
                    { label: '', value: '' },
                  ],
          }
        : {
            ...EMPTY_CV_DATA,
            gender: 'masculino',
            fullName: initialFullName?.trim() || '',
          },
    [initialFullName, initialSavedData]
  );

  const [step, setStep] = useState<FormStepId>('perfil');
  const [accentColor, setAccentColor] = useState(defaultColor);
  // Decoupled state for instant 60 FPS typing: preview ONLY rebuilds on Apply / step change
  const [draftData, setDraftData] = useState<CvQuestionnaireData>(initialData);
  const [appliedData, setAppliedData] = useState<CvQuestionnaireData>(initialData);
  const [appliedAccent, setAppliedAccent] = useState(defaultColor);
  const [isDirty, setIsDirty] = useState(false);

  const [photoPreviewUrl, setPhotoPreviewUrl] = useState<string | null>(null);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [photoDragOver, setPhotoDragOver] = useState(false);
  const [photoBoingKey, setPhotoBoingKey] = useState(0);
  const [expandedPreviewOpen, setExpandedPreviewOpen] = useState(false);
  const [appliedFlash, setAppliedFlash] = useState(false);
  const [isClosing, setIsClosing] = useState(false);
  const photoInputRef = useRef<HTMLInputElement | null>(null);

  // Hydrate saved photo when reopening an in-app CV questionnaire
  useEffect(() => {
    const pid = initialSavedData?.photoAssetId;
    if (!pid) return;
    let active = true;
    void getAssetObjectUrl(pid).then((url) => {
      if (active && url) setPhotoPreviewUrl(url);
    });
    return () => {
      active = false;
    };
  }, [initialSavedData?.photoAssetId]);

  const requestCancel = useCallback(() => {
    if (isClosing) return;
    setIsClosing(true);
    window.setTimeout(() => onCancel(), 190);
  }, [isClosing, onCancel]);

  const applyChangesNow = useCallback(() => {
    setAppliedData(draftData);
    setAppliedAccent(accentColor);
    setIsDirty(false);
    setAppliedFlash(true);
    window.setTimeout(() => setAppliedFlash(false), 900);
  }, [accentColor, draftData]);

  const goToStep = useCallback(
    (nextStep: FormStepId) => {
      if (isDirty) {
        setAppliedData(draftData);
        setAppliedAccent(accentColor);
        setIsDirty(false);
      }
      setStep(nextStep);
    },
    [accentColor, draftData, isDirty]
  );

  const stepIndex = FORM_STEPS.findIndex((s) => s.id === step);

  // Completion metrics based on draftData (instant, lightweight string checks)
  const stepStats = useMemo(() => {
    const perfilFilled = (isClassicBand
      ? [draftData.fullName, draftData.address, draftData.phone, draftData.objective]
      : [
          draftData.fullName,
          draftData.roleTitle,
          draftData.address,
          draftData.phone,
          draftData.email,
          draftData.objective,
        ]
    ).filter((v) => v.trim().length > 0).length;
    const perfilTotal = isClassicBand ? 4 : 6;
    const datosFilled = [
      draftData.birthDate,
      draftData.birthPlace,
      draftData.documentId,
      draftData.nationality,
      draftData.maritalStatus,
    ].filter((v) => v.trim().length > 0).length;
    const trayFilled =
      (draftData.education.some((r) => r.label.trim() || r.value.trim()) ? 1 : 0) +
      (draftData.experience.some((r) => r.label.trim() || r.value.trim()) ? 1 : 0);
    const refFilled = isClassicBand
      ? draftData.references.some((r) => r.label.trim() || r.value.trim())
        ? 1
        : 0
      : (draftData.references.some((r) => r.label.trim() || r.value.trim()) ? 1 : 0) +
        (draftData.skills.trim() ? 1 : 0) +
        (draftData.languages.trim() ? 1 : 0);
    const refTotal = isClassicBand ? 1 : 3;
    const allDone = perfilFilled >= 1 || datosFilled >= 1 || trayFilled >= 1;
    return {
      perfil: { done: perfilFilled >= 3, count: perfilFilled, total: perfilTotal },
      datos: { done: datosFilled >= 3, count: datosFilled, total: 5 },
      trayectoria: { done: trayFilled === 2, count: trayFilled, total: 2 },
      referencias: { done: refFilled >= (isClassicBand ? 1 : 2), count: refFilled, total: refTotal },
      finalizar: { done: allDone, count: allDone ? 1 : 0, total: 1 },
    };
  }, [draftData, isClassicBand]);

  const overallPercent = useMemo(() => {
    const totalCount =
      stepStats.perfil.count +
      stepStats.datos.count +
      stepStats.trayectoria.count +
      stepStats.referencias.count;
    const totalMax =
      stepStats.perfil.total +
      stepStats.datos.total +
      stepStats.trayectoria.total +
      stepStats.referencias.total;
    return Math.round((totalCount / Math.max(1, totalMax)) * 100);
  }, [stepStats]);

  // Expensive PageDocument generation ONLY runs when appliedData or appliedAccent changes!
  const previewPage = useMemo(() => {
    const merged = mergeForPreview(appliedData, isClassicBand);
    const pages = buildCvPagesFromQuestionnaire(
      template.id,
      merged,
      { preset: effectivePreset, orientation, marginMm, spacingMm: 4 },
      { accentColor: appliedAccent }
    );
    return pages[0];
  }, [appliedAccent, appliedData, effectivePreset, isClassicBand, marginMm, orientation, template.id]);

  const activeGender: CvGender = draftData.gender || 'masculino';

  const handleGenderSwitch = useCallback(
    (nextGender: CvGender) => {
      if (nextGender === (draftData.gender || 'masculino')) return;
      const adaptedDraft = adaptCvDataToGender(draftData, nextGender);
      const adaptedApplied = adaptCvDataToGender(appliedData, nextGender);
      setDraftData(adaptedDraft);
      setAppliedData(adaptedApplied);
      setIsDirty(false);
    },
    [appliedData, draftData]
  );

  const updateDraft = (updater: (prev: CvQuestionnaireData) => CvQuestionnaireData) => {
    setDraftData(updater);
    setIsDirty(true);
  };

  const handlePhotoUpload = async (file: File) => {
    if (!file.type.startsWith('image/')) return;
    try {
      setUploadingPhoto(true);
      const dataUrl = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result || ''));
        reader.onerror = () => reject(reader.error);
        reader.readAsDataURL(file);
      });
      const img = await new Promise<HTMLImageElement>((resolve, reject) => {
        const el = new Image();
        el.onload = () => resolve(el);
        el.onerror = reject;
        el.src = dataUrl;
      });
      const assetId = crypto.randomUUID();
      await saveImageAsset({
        id: assetId,
        name: file.name || 'Foto CV',
        mimeType: file.type || 'image/jpeg',
        widthPx: img.naturalWidth || 400,
        heightPx: img.naturalHeight || 500,
        sizeBytes: file.size || 0,
        blob: file,
        createdAt: Date.now(),
      });
      setPhotoPreviewUrl(dataUrl);
      // Photo uploads immediately update both draft and applied preview
      setDraftData((prev) => ({ ...prev, photoAssetId: assetId }));
      setAppliedData((prev) => ({ ...prev, photoAssetId: assetId }));
      setPhotoBoingKey((k) => k + 1);
    } catch {
      // Ignore invalid image silently
    } finally {
      setUploadingPhoto(false);
    }
  };

  const updateRow = (
    field: 'education' | 'experience' | 'references',
    index: number,
    patch: Partial<CvEntryRow>
  ) => {
    updateDraft((prev) => ({
      ...prev,
      [field]: prev[field].map((row, idx) =>
        idx === index ? { ...row, ...patch } : row
      ),
    }));
  };

  const addRow = (field: 'education' | 'experience' | 'references') => {
    updateDraft((prev) => ({
      ...prev,
      [field]: [...prev[field], { label: '', value: '' }],
    }));
  };

  const removeRow = (field: 'education' | 'experience' | 'references', index: number) => {
    updateDraft((prev) => {
      const next = prev[field].filter((_, idx) => idx !== index);
      return {
        ...prev,
        [field]: next.length > 0 ? next : [{ label: '', value: '' }],
      };
    });
  };

  const handleFillExample = () => {
    const defaults = getDefaultCvDataForGender(activeGender);
    const example: CvQuestionnaireData = {
      ...defaults,
      gender: activeGender,
      roleTitle: isClassicBand ? '' : defaults.roleTitle,
      email: isClassicBand ? '' : defaults.email,
      skills: isClassicBand ? '' : defaults.skills,
      languages: isClassicBand ? '' : defaults.languages,
      photoAssetId: draftData.photoAssetId,
    };
    setDraftData(example);
    setAppliedData(example);
    setIsDirty(false);
  };

  const handleClearAll = () => {
    const cleared: CvQuestionnaireData = {
      ...EMPTY_CV_DATA,
      gender: activeGender,
      photoAssetId: draftData.photoAssetId,
    };
    setDraftData(cleared);
    setAppliedData(cleared);
    setIsDirty(false);
  };

  const finalizeWithAction = (action: CvFinishAction) => {
    const defaults = getDefaultCvDataForGender(activeGender);
    const finalData: CvQuestionnaireData = {
      ...draftData,
      gender: activeGender,
      fullName: draftData.fullName.trim() || defaults.fullName,
      objective: draftData.objective.trim() || defaults.objective,
      education: draftData.education.some((r) => r.label.trim() || r.value.trim())
        ? draftData.education
        : defaults.education,
      experience: draftData.experience.some((r) => r.label.trim() || r.value.trim())
        ? draftData.experience
        : defaults.experience,
      references: draftData.references.some((r) => r.label.trim() || r.value.trim())
        ? draftData.references
        : defaults.references,
    };
    const pages = buildCvPagesFromQuestionnaire(
      template.id,
      finalData,
      { preset: effectivePreset, orientation, marginMm, spacingMm: 4 },
      { accentColor }
    );
    const projectName = `CV — ${finalData.fullName}`;
    setIsClosing(true);
    window.setTimeout(
      () =>
        onConfirm(projectName, pages, finalData.fullName, action, {
          templateId: template.id,
          accentColor,
          data: finalData,
        }),
      180
    );
  };

  const previewW = previewPage.widthMm > previewPage.heightMm ? 336 : 264;
  const previewH = Math.round(
    (previewW * previewPage.heightMm) / Math.max(1, previewPage.widthMm)
  );

  const fullPreviewW = previewPage.widthMm > previewPage.heightMm ? 640 : 490;
  const fullPreviewH = Math.round(
    (fullPreviewW * previewPage.heightMm) / Math.max(1, previewPage.widthMm)
  );

  const assetUrlsOverride = useMemo(() => {
    if (appliedData.photoAssetId && photoPreviewUrl) {
      return { [appliedData.photoAssetId]: photoPreviewUrl };
    }
    return undefined;
  }, [appliedData.photoAssetId, photoPreviewUrl]);

  const inputCls =
    'w-full h-10 px-3.5 rounded-xl border border-[var(--layco-border)] bg-white/95 dark:bg-black/25 text-slate-900 dark:text-zinc-100 placeholder:text-slate-400 dark:placeholder:text-zinc-500 text-xs focus:outline-none focus:ring-2 focus:ring-[var(--layco-accent-ring)] focus:border-[var(--layco-accent)] transition-colors';

  const applyButton = (
    <button
      type="button"
      onClick={applyChangesNow}
      className={`inline-flex items-center gap-1.5 h-8 px-3.5 rounded-xl text-[11px] font-semibold cursor-pointer transition-all ${
        isDirty
          ? 'layco-accent-btn shadow-md'
          : 'layco-neutral-btn opacity-85'
      }`}
    >
      {appliedFlash ? (
        <>
          <Check className="w-3.5 h-3.5" />
          Aplicado
        </>
      ) : (
        <>
          <RefreshCw className="w-3.5 h-3.5" />
          {isDirty ? 'Aplicar cambios' : 'Vista al día'}
        </>
      )}
    </button>
  );

  return (
    <>
      <div
        className={`fixed inset-0 z-[130] bg-black/74 backdrop-blur-sm flex items-center justify-center p-3 sm:p-5 ${
          isClosing ? 'layco-modal-backdrop-out' : 'layco-modal-backdrop'
        }`}
        onMouseDown={(e) => {
          if (e.target === e.currentTarget && !expandedPreviewOpen) requestCancel();
        }}
      >
        <div
          className={`w-full max-w-6xl max-h-[92vh] flex flex-col layco-panel border rounded-2xl shadow-2xl overflow-hidden ${
            isClosing ? 'layco-modal-panel-out' : 'layco-modal-panel'
          }`}
          onMouseDown={(e) => e.stopPropagation()}
          onClick={(e) => e.stopPropagation()}
        >
          {/* Studio Header */}
          <div className="layco-header-grad border-b px-5 sm:px-6 py-4 shrink-0 space-y-3">
            <div className="flex items-start justify-between gap-4">
              <div className="min-w-0">
                <div className="flex items-center gap-2.5">
                  <span className="inline-flex items-center justify-center w-8 h-8 rounded-xl layco-accent-btn shrink-0">
                    <Sparkles className="w-4 h-4" />
                  </span>
                  <div className="min-w-0">
                    <h2 className="text-base font-bold text-slate-900 dark:text-white truncate">
                      Crear currículum · {template.name}
                    </h2>
                    <p className="text-[11px] text-slate-600 dark:text-zinc-400">
                      Formato <strong className="text-slate-800 dark:text-zinc-200">Carta (8.5 × 11 pulg.)</strong> · Escribe rápido y pulsa <strong>Aplicar cambios</strong> o avanza de paso para ver la hoja.
                    </p>
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={handleFillExample}
                  className="hidden sm:inline-flex items-center gap-1.5 h-8 px-3 rounded-xl layco-neutral-btn text-[11px] font-semibold cursor-pointer"
                  title="Rellenar con datos genéricos de ejemplo"
                >
                  <Sparkles className="w-3.5 h-3.5 layco-accent-text" />
                  Ejemplo
                </button>
                <button
                  type="button"
                  onClick={handleClearAll}
                  className="hidden sm:inline-flex items-center gap-1.5 h-8 px-3 rounded-xl layco-neutral-btn text-[11px] font-semibold cursor-pointer"
                  title="Limpiar campos"
                >
                  <Eraser className="w-3.5 h-3.5" />
                  Limpiar
                </button>
                <button
                  type="button"
                  onClick={requestCancel}
                  className="w-8 h-8 rounded-xl layco-neutral-btn flex items-center justify-center cursor-pointer"
                  title="Cerrar"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Live Completion Progress Bar */}
            <div className="flex items-center gap-3">
              <div className="flex-1 h-2 rounded-full bg-slate-200/80 dark:bg-[#1A132B] overflow-hidden border border-[var(--layco-border)]">
                <div
                  className="h-full rounded-full transition-all duration-300 ease-out"
                  style={{
                    width: `${Math.max(4, overallPercent)}%`,
                    background: 'var(--layco-accent-bg)',
                  }}
                />
              </div>
              <span className="text-[11px] font-mono font-semibold layco-accent-text tabular-nums shrink-0">
                {overallPercent}% completado
              </span>
            </div>
          </div>

          {/* 5-Step Navigation Strip + Gender Toggle + Accent Swatches */}
          <div className="px-5 sm:px-6 py-2.5 border-b border-[var(--layco-border)] bg-black/[0.02] dark:bg-black/20 flex flex-wrap items-center gap-2 shrink-0">
            {FORM_STEPS.map((s) => {
              const Icon = s.icon;
              const active = step === s.id;
              const stat = stepStats[s.id];
              return (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => goToStep(s.id)}
                  className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-xl text-xs font-semibold cursor-pointer transition-all whitespace-nowrap ${
                    active ? 'layco-pill-active shadow-sm' : 'layco-neutral-btn'
                  }`}
                >
                  <span
                    className={`w-5 h-5 rounded-md flex items-center justify-center text-[10px] ${
                      stat.done
                        ? 'bg-emerald-500/20 text-emerald-600 dark:text-emerald-300'
                        : active
                          ? 'layco-accent-soft-bg layco-accent-text'
                          : 'bg-black/5 dark:bg-white/10 text-slate-500 dark:text-zinc-400'
                    }`}
                  >
                    {stat.done ? <Check className="w-3 h-3" /> : <Icon className="w-3 h-3" />}
                  </span>
                  <span>{s.label}</span>
                </button>
              );
            })}

            <div className="ml-auto flex flex-wrap items-center gap-2.5 pl-2">
              <div
                className="inline-flex items-center p-0.5 rounded-xl border border-[var(--layco-border)] bg-black/[0.03] dark:bg-white/[0.04]"
                role="group"
                aria-label="Género del currículum"
              >
                {(
                  [
                    { id: 'masculino', label: 'Masculino' },
                    { id: 'femenino', label: 'Femenino' },
                  ] as Array<{ id: CvGender; label: string }>
                ).map((g) => (
                  <button
                    key={g.id}
                    type="button"
                    onClick={() => handleGenderSwitch(g.id)}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-all cursor-pointer whitespace-nowrap ${
                      activeGender === g.id
                        ? 'layco-accent-btn shadow-sm'
                        : 'text-slate-600 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-white'
                    }`}
                    title={`Adaptar textos del CV a género ${g.label.toLowerCase()}`}
                  >
                    {g.label}
                  </button>
                ))}
              </div>

              <div className="flex items-center gap-1.5">
              {CV_ACCENTS.map((c) => (
                <button
                  key={c.hex}
                  type="button"
                  onClick={() => {
                    setAccentColor(c.hex);
                    setAppliedAccent(c.hex);
                  }}
                  title={c.label}
                  className={`w-5 h-5 rounded-full border-2 cursor-pointer transition-transform hover:scale-110 ${
                    accentColor === c.hex
                      ? 'scale-110 border-white ring-2 ring-[var(--layco-accent)] shadow-md'
                      : 'border-white/25'
                  }`}
                  style={{ backgroundColor: c.hex }}
                />
              ))}
              </div>
            </div>
          </div>

          {/* Main Split: Fast Form + Apply-on-Demand Preview */}
          <div className="flex-1 flex flex-col lg:flex-row min-h-0 overflow-hidden">
            <div className="flex-1 overflow-y-auto p-5 sm:p-6">
              <div key={step} className="layco-reveal space-y-4">
                {step !== 'finalizar' && (
                  <div className="flex flex-wrap items-center justify-between gap-2 pb-1">
                    <div>
                      <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                        {FORM_STEPS[stepIndex].label}
                      </h3>
                      <p className="text-[11px] text-slate-500 dark:text-[#A598C7]">
                        {FORM_STEPS[stepIndex].shortDesc} · Escribe libremente y aplica cuando termines este bloque.
                      </p>
                    </div>
                    {applyButton}
                  </div>
                )}

                {step === 'perfil' && (
                  <>
                    {/* Drag & Drop Photo Zone */}
                    <div
                      onDragOver={(e) => {
                        e.preventDefault();
                        setPhotoDragOver(true);
                      }}
                      onDragLeave={() => setPhotoDragOver(false)}
                      onDrop={(e) => {
                        e.preventDefault();
                        setPhotoDragOver(false);
                        const f = e.dataTransfer.files?.[0];
                        if (f) void handlePhotoUpload(f);
                      }}
                      className={`flex items-center gap-4 p-4 border-2 border-dashed rounded-2xl transition-all ${
                        photoDragOver
                          ? 'border-[var(--layco-accent)] bg-[var(--layco-accent-soft)] scale-[1.01]'
                          : 'layco-card-grad border-[var(--layco-card-border,var(--layco-neutral-border))]'
                      }`}
                    >
                      <div
                        key={photoBoingKey}
                        className={`w-18 h-22 rounded-xl border border-[var(--layco-card-border,var(--layco-neutral-border))] bg-slate-100 dark:bg-[#161026] overflow-hidden flex items-center justify-center shrink-0 shadow-sm ${
                          photoBoingKey > 0 ? 'layco-boing-drop' : ''
                        }`}
                      >
                        {photoPreviewUrl ? (
                          <img
                            src={photoPreviewUrl}
                            alt="Foto perfil"
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <User className="w-7 h-7 text-slate-400 dark:text-[#7E729E]" />
                        )}
                      </div>
                      <div className="space-y-1.5 flex-1 min-w-0">
                        <div className="text-xs font-bold text-slate-900 dark:text-white">
                          Foto de perfil (opcional · arrastra y suelta aquí)
                        </div>
                        <p className="text-[11px] text-slate-600 dark:text-[#B9ADD6]">
                          {isClassicBand
                            ? 'Si no subes foto, el espacio se oculta automáticamente y el encabezado queda centrado.'
                            : 'Se encaja automáticamente dentro del marco de la plantilla.'}
                        </p>
                        <div className="flex flex-wrap gap-2 pt-0.5">
                          <button
                            type="button"
                            disabled={uploadingPhoto}
                            onClick={() => photoInputRef.current?.click()}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl layco-accent-btn text-xs font-semibold cursor-pointer"
                          >
                            <Upload className="w-3.5 h-3.5" />
                            {uploadingPhoto
                              ? 'Cargando…'
                              : photoPreviewUrl
                                ? 'Cambiar foto'
                                : 'Subir foto'}
                          </button>
                          {photoPreviewUrl && (
                            <button
                              type="button"
                              onClick={() => {
                                setPhotoPreviewUrl(null);
                                setDraftData((p) => ({ ...p, photoAssetId: undefined }));
                                setAppliedData((p) => ({ ...p, photoAssetId: undefined }));
                              }}
                              className="px-3 py-1.5 rounded-xl layco-neutral-btn text-xs font-semibold cursor-pointer"
                            >
                              Quitar
                            </button>
                          )}
                          <input
                            ref={photoInputRef}
                            type="file"
                            accept="image/*"
                            className="hidden"
                            onChange={(e) => {
                              const f = e.target.files?.[0];
                              if (f) void handlePhotoUpload(f);
                              e.target.value = '';
                            }}
                          />
                        </div>
                      </div>
                    </div>

                    <div className="layco-card-grad border rounded-2xl p-4 sm:p-5 grid sm:grid-cols-2 gap-3.5">
                      <label className="space-y-1.5 block sm:col-span-2">
                        <span className="text-xs font-semibold text-slate-700 dark:text-[#DCD4F2]">
                          Nombre completo
                        </span>
                        <input
                          type="text"
                          value={draftData.fullName}
                          onChange={(e) =>
                            updateDraft((p) => ({ ...p, fullName: e.target.value }))
                          }
                          placeholder={
                            activeGender === 'femenino'
                              ? 'Ej. María Fernanda López'
                              : 'Ej. Pedro Julio de la Cruz'
                          }
                          className={inputCls}
                        />
                      </label>
                      {!isClassicBand && (
                        <label className="space-y-1.5 block sm:col-span-2">
                          <span className="text-xs font-semibold text-slate-700 dark:text-[#DCD4F2]">
                            Título o puesto objetivo (opcional)
                          </span>
                          <input
                            type="text"
                            value={draftData.roleTitle}
                            onChange={(e) =>
                              updateDraft((p) => ({ ...p, roleTitle: e.target.value }))
                            }
                            placeholder="Ej. Asistente Administrativo"
                            className={inputCls}
                          />
                        </label>
                      )}
                      <label className="space-y-1.5 block sm:col-span-2">
                        <span className="text-xs font-semibold text-slate-700 dark:text-[#DCD4F2]">
                          Dirección
                        </span>
                        <input
                          type="text"
                          value={draftData.address}
                          onChange={(e) =>
                            updateDraft((p) => ({ ...p, address: e.target.value }))
                          }
                          placeholder="Calle, número, sector y ciudad"
                          className={inputCls}
                        />
                      </label>
                      <label className="space-y-1.5 block">
                        <span className="text-xs font-semibold text-slate-700 dark:text-[#DCD4F2]">
                          Teléfono / Celular
                        </span>
                        <input
                          type="text"
                          value={draftData.phone}
                          onChange={(e) =>
                            updateDraft((p) => ({ ...p, phone: e.target.value }))
                          }
                          placeholder="(000) 000-0000"
                          className={inputCls}
                        />
                      </label>
                      <label className="space-y-1.5 block">
                        <span className="text-xs font-semibold text-slate-700 dark:text-[#DCD4F2]">
                          Correo electrónico {isClassicBand ? '(opcional)' : ''}
                        </span>
                        <input
                          type="email"
                          value={draftData.email}
                          onChange={(e) =>
                            updateDraft((p) => ({ ...p, email: e.target.value }))
                          }
                          placeholder="correo@ejemplo.com"
                          className={inputCls}
                        />
                      </label>
                      <label className="space-y-1.5 block sm:col-span-2">
                        <span className="text-xs font-semibold text-slate-700 dark:text-[#DCD4F2]">
                          Objetivo profesional
                        </span>
                        <textarea
                          rows={3}
                          value={draftData.objective}
                          onChange={(e) =>
                            updateDraft((p) => ({ ...p, objective: e.target.value }))
                          }
                          placeholder="Resume tu meta profesional y lo que aportas…"
                          className="w-full p-3.5 rounded-xl border border-[var(--layco-border)] bg-white/95 dark:bg-black/25 text-slate-900 dark:text-zinc-100 placeholder:text-slate-400 dark:placeholder:text-zinc-500 text-xs resize-none focus:outline-none focus:ring-2 focus:ring-[var(--layco-accent-ring)] focus:border-[var(--layco-accent)] transition-colors"
                        />
                      </label>
                    </div>
                  </>
                )}

                {step === 'datos' && (
                  <div className="layco-card-grad border rounded-2xl p-5 grid sm:grid-cols-2 gap-4">
                    <label className="space-y-1.5 block">
                      <span className="text-xs font-semibold text-slate-700 dark:text-[#DCD4F2]">
                        Fecha de nacimiento
                      </span>
                      <input
                        type="text"
                        value={draftData.birthDate}
                        onChange={(e) =>
                          updateDraft((p) => ({ ...p, birthDate: e.target.value }))
                        }
                        placeholder="Ej. 15 de Enero de 2000"
                        className={inputCls}
                      />
                    </label>
                    <label className="space-y-1.5 block">
                      <span className="text-xs font-semibold text-slate-700 dark:text-[#DCD4F2]">
                        Lugar de nacimiento
                      </span>
                      <input
                        type="text"
                        value={draftData.birthPlace}
                        onChange={(e) =>
                          updateDraft((p) => ({ ...p, birthPlace: e.target.value }))
                        }
                        placeholder="Ciudad, País"
                        className={inputCls}
                      />
                    </label>
                    <label className="space-y-1.5 block">
                      <span className="text-xs font-semibold text-slate-700 dark:text-[#DCD4F2]">
                        Cédula / Documento de identidad
                      </span>
                      <input
                        type="text"
                        value={draftData.documentId}
                        onChange={(e) =>
                          updateDraft((p) => ({ ...p, documentId: e.target.value }))
                        }
                        placeholder="000-0000000-0"
                        className={inputCls}
                      />
                    </label>
                    <label className="space-y-1.5 block">
                      <span className="text-xs font-semibold text-slate-700 dark:text-[#DCD4F2]">
                        Nacionalidad
                      </span>
                      <input
                        type="text"
                        value={draftData.nationality}
                        onChange={(e) =>
                          updateDraft((p) => ({ ...p, nationality: e.target.value }))
                        }
                        placeholder={
                          activeGender === 'femenino'
                            ? 'Ej. Dominicana / Mexicana / Española'
                            : 'Ej. Dominicano / Mexicano / Español'
                        }
                        className={inputCls}
                      />
                    </label>
                    <div className="space-y-1.5 block sm:col-span-2">
                      <span className="text-xs font-semibold text-slate-700 dark:text-zinc-200">
                        Estado civil ({activeGender === 'femenino' ? 'adaptado a femenino' : 'adaptado a masculino'})
                      </span>
                      <div className="flex flex-wrap gap-2">
                        {(activeGender === 'femenino'
                          ? ['Soltera', 'Casada', 'Unión libre', 'Divorciada', 'Viuda', 'Prefiero no indicar']
                          : ['Soltero', 'Casado', 'Unión libre', 'Divorciado', 'Viudo', 'Prefiero no indicar']
                        ).map((opt) => (
                          <button
                            key={opt}
                            type="button"
                            onClick={() => updateDraft((p) => ({ ...p, maritalStatus: opt }))}
                            className={`px-3.5 py-2 rounded-xl text-xs font-semibold cursor-pointer ${
                              draftData.maritalStatus === opt ? 'layco-pill-active' : 'layco-neutral-btn'
                            }`}
                          >
                            {opt}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                )}

                {step === 'trayectoria' && (
                  <div className="space-y-4">
                    <section className="layco-card-grad border rounded-2xl p-4 sm:p-5 space-y-3">
                      <div className="flex items-center justify-between">
                        <h3 className="text-xs font-bold uppercase tracking-wider layco-accent-text">
                          Estudios realizados
                        </h3>
                        <button
                          type="button"
                          onClick={() => addRow('education')}
                          className="inline-flex items-center gap-1 px-3 py-1 rounded-lg layco-accent-btn text-[11px] font-semibold cursor-pointer"
                        >
                          <Plus className="w-3 h-3" /> Añadir
                        </button>
                      </div>
                      {draftData.education.map((row, idx) => (
                        <div key={`edu-${idx}`} className="flex gap-2">
                          <input
                            type="text"
                            value={row.label}
                            onChange={(e) =>
                              updateRow('education', idx, { label: e.target.value })
                            }
                            placeholder="Título / Nivel"
                            className={`flex-1 ${inputCls}`}
                          />
                          <input
                            type="text"
                            value={row.value}
                            onChange={(e) =>
                              updateRow('education', idx, { value: e.target.value })
                            }
                            placeholder="Institución / Año"
                            className={`flex-1 ${inputCls}`}
                          />
                          <button
                            type="button"
                            onClick={() => removeRow('education', idx)}
                            className="w-10 h-10 rounded-xl layco-neutral-btn flex items-center justify-center cursor-pointer shrink-0"
                            title="Eliminar fila"
                          >
                            <Trash2 className="w-3.5 h-3.5 text-rose-500" />
                          </button>
                        </div>
                      ))}
                    </section>

                    <section className="layco-card-grad border rounded-2xl p-4 sm:p-5 space-y-3">
                      <div className="flex items-center justify-between">
                        <h3 className="text-xs font-bold uppercase tracking-wider layco-accent-text">
                          Experiencia laboral
                        </h3>
                        <button
                          type="button"
                          onClick={() => addRow('experience')}
                          className="inline-flex items-center gap-1 px-3 py-1 rounded-lg layco-accent-btn text-[11px] font-semibold cursor-pointer"
                        >
                          <Plus className="w-3 h-3" /> Añadir
                        </button>
                      </div>
                      {draftData.experience.map((row, idx) => (
                        <div key={`exp-${idx}`} className="flex gap-2">
                          <input
                            type="text"
                            value={row.label}
                            onChange={(e) =>
                              updateRow('experience', idx, { label: e.target.value })
                            }
                            placeholder="Cargo / Área"
                            className={`flex-1 ${inputCls}`}
                          />
                          <input
                            type="text"
                            value={row.value}
                            onChange={(e) =>
                              updateRow('experience', idx, { value: e.target.value })
                            }
                            placeholder="Empresa / Periodo"
                            className={`flex-1 ${inputCls}`}
                          />
                          <button
                            type="button"
                            onClick={() => removeRow('experience', idx)}
                            className="w-10 h-10 rounded-xl layco-neutral-btn flex items-center justify-center cursor-pointer shrink-0"
                            title="Eliminar fila"
                          >
                            <Trash2 className="w-3.5 h-3.5 text-rose-500" />
                          </button>
                        </div>
                      ))}
                    </section>
                  </div>
                )}

                {step === 'referencias' && (
                  <div className="space-y-4">
                    <section className="layco-card-grad border rounded-2xl p-4 sm:p-5 space-y-3">
                      <div className="flex items-center justify-between">
                        <h3 className="text-xs font-bold uppercase tracking-wider layco-accent-text">
                          Referencias personales
                        </h3>
                        <button
                          type="button"
                          onClick={() => addRow('references')}
                          className="inline-flex items-center gap-1 px-3 py-1 rounded-lg layco-accent-btn text-[11px] font-semibold cursor-pointer"
                        >
                          <Plus className="w-3 h-3" /> Añadir
                        </button>
                      </div>
                      {draftData.references.map((row, idx) => (
                        <div key={`ref-${idx}`} className="flex gap-2">
                          <input
                            type="text"
                            value={row.label}
                            onChange={(e) =>
                              updateRow('references', idx, { label: e.target.value })
                            }
                            placeholder="Nombre de referencia"
                            className={`flex-1 ${inputCls}`}
                          />
                          <input
                            type="text"
                            value={row.value}
                            onChange={(e) =>
                              updateRow('references', idx, { value: e.target.value })
                            }
                            placeholder="Tel.: (000) 000-0000"
                            className={`flex-1 ${inputCls}`}
                          />
                          <button
                            type="button"
                            onClick={() => removeRow('references', idx)}
                            className="w-10 h-10 rounded-xl layco-neutral-btn flex items-center justify-center cursor-pointer shrink-0"
                            title="Eliminar fila"
                          >
                            <Trash2 className="w-3.5 h-3.5 text-rose-500" />
                          </button>
                        </div>
                      ))}
                    </section>

                    {!isClassicBand && (
                      <section className="layco-card-grad border rounded-2xl p-4 sm:p-5 grid sm:grid-cols-2 gap-4">
                        <label className="space-y-1.5 block">
                          <span className="text-xs font-semibold text-slate-700 dark:text-[#DCD4F2]">
                            Habilidades (separadas por coma)
                          </span>
                          <input
                            type="text"
                            value={draftData.skills}
                            onChange={(e) =>
                              updateDraft((p) => ({ ...p, skills: e.target.value }))
                            }
                            placeholder="Ofimática, Atención al cliente…"
                            className={inputCls}
                          />
                        </label>
                        <label className="space-y-1.5 block">
                          <span className="text-xs font-semibold text-slate-700 dark:text-[#DCD4F2]">
                            Idiomas
                          </span>
                          <input
                            type="text"
                            value={draftData.languages}
                            onChange={(e) =>
                              updateDraft((p) => ({ ...p, languages: e.target.value }))
                            }
                            placeholder="Español (nativo), Inglés (intermedio)"
                            className={inputCls}
                          />
                        </label>
                      </section>
                    )}
                  </div>
                )}

                {/* ── FINAL STEP: 4 CLEAR ACTIONS ── */}
                {step === 'finalizar' && (
                  <div className="space-y-5">
                    <div className="layco-card-grad border rounded-2xl p-5 space-y-1.5">
                      <div className="flex items-center gap-2">
                        <CheckCircle2 className="w-5 h-5 text-emerald-500 shrink-0" />
                        <h3 className="text-base font-bold text-slate-900 dark:text-white">
                          Tu currículum está listo
                        </h3>
                      </div>
                      <p className="text-xs text-slate-600 dark:text-[#B9ADD6]">
                        Elige qué quieres hacer con{' '}
                        <strong className="text-slate-900 dark:text-white">
                          {draftData.fullName.trim() || DEFAULT_CV_QUESTIONNAIRE.fullName}
                        </strong>
                        :
                      </p>
                    </div>

                    <div className="grid sm:grid-cols-2 gap-3.5">
                      <button
                        type="button"
                        data-layco-tilt=""
                        onClick={() => {
                          applyChangesNow();
                          setExpandedPreviewOpen(true);
                        }}
                        className="layco-card-grad border rounded-2xl p-5 text-left space-y-2 hover:border-[var(--layco-accent)] cursor-pointer transition-all"
                      >
                        <span className="w-10 h-10 rounded-xl layco-accent-soft-bg layco-accent-text flex items-center justify-center">
                          <Eye className="w-5 h-5" />
                        </span>
                        <div className="text-sm font-bold text-slate-900 dark:text-white">
                          Vista previa
                        </div>
                        <p className="text-[11.5px] text-slate-600 dark:text-[#B9ADD6]">
                          Amplía la hoja completa para revisar cada detalle, texto y alineación antes de continuar.
                        </p>
                      </button>

                      <button
                        type="button"
                        data-layco-tilt=""
                        onClick={() => finalizeWithAction('edit')}
                        className="layco-card-grad border rounded-2xl p-5 text-left space-y-2 hover:border-[var(--layco-accent)] cursor-pointer transition-all"
                      >
                        <span className="w-10 h-10 rounded-xl layco-accent-btn flex items-center justify-center">
                          <Edit3 className="w-5 h-5" />
                        </span>
                        <div className="text-sm font-bold text-slate-900 dark:text-white">
                          Entrar a editar manual
                        </div>
                        <p className="text-[11.5px] text-slate-600 dark:text-[#B9ADD6]">
                          Abre el currículum dentro del lienzo del editor para mover bloques, cambiar fuentes o añadir formas.
                        </p>
                      </button>

                      <button
                        type="button"
                        data-layco-tilt=""
                        onClick={() => finalizeWithAction('print')}
                        className="layco-card-grad border rounded-2xl p-5 text-left space-y-2 hover:border-[var(--layco-accent)] cursor-pointer transition-all"
                      >
                        <span className="w-10 h-10 rounded-xl bg-sky-500/15 text-sky-600 dark:text-sky-300 border border-sky-500/30 flex items-center justify-center">
                          <Printer className="w-5 h-5" />
                        </span>
                        <div className="text-sm font-bold text-slate-900 dark:text-white">
                          Imprimir
                        </div>
                        <p className="text-[11.5px] text-slate-600 dark:text-[#B9ADD6]">
                          Guarda el currículum y ve directo al centro de impresión para enviarlo a tu impresora o PDF.
                        </p>
                      </button>

                      <button
                        type="button"
                        data-layco-tilt=""
                        onClick={() => finalizeWithAction('save')}
                        className="layco-card-grad border rounded-2xl p-5 text-left space-y-2 hover:border-[var(--layco-accent)] cursor-pointer transition-all"
                      >
                        <span className="w-10 h-10 rounded-xl bg-emerald-500/15 text-emerald-600 dark:text-emerald-300 border border-emerald-500/30 flex items-center justify-center">
                          <Save className="w-5 h-5" />
                        </span>
                        <div className="text-sm font-bold text-slate-900 dark:text-white">
                          Guardar
                        </div>
                        <p className="text-[11.5px] text-slate-600 dark:text-[#B9ADD6]">
                          Guarda el proyecto en tu biblioteca local y en tu Repositorio de CV (si está activado) con el nombre de la persona.
                        </p>
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Right Apply-on-Demand Preview Pane */}
            <aside className="lg:w-[340px] shrink-0 border-t lg:border-t-0 lg:border-l border-[var(--layco-border)] layco-shell-bg p-5 flex flex-col items-center justify-center gap-3">
              <div className="w-full flex items-center justify-between gap-2">
                <span
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10.5px] font-semibold ${
                    isDirty
                      ? 'bg-amber-500/15 text-amber-700 dark:text-amber-300 border border-amber-500/30'
                      : 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30'
                  }`}
                >
                  <span
                    className={`w-1.5 h-1.5 rounded-full ${
                      isDirty ? 'bg-amber-500 animate-pulse' : 'bg-emerald-500'
                    }`}
                  />
                  {isDirty ? 'Cambios sin aplicar' : 'Vista al día'}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    if (isDirty) applyChangesNow();
                    setExpandedPreviewOpen(true);
                  }}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg layco-neutral-btn text-[10.5px] font-semibold cursor-pointer"
                  title="Ver hoja ampliada"
                >
                  <Eye className="w-3 h-3" />
                  Ampliar
                </button>
              </div>

              <div
                onClick={() => {
                  if (isDirty) applyChangesNow();
                  setExpandedPreviewOpen(true);
                }}
                className="shadow-2xl border border-slate-300/80 dark:border-white/15 bg-white overflow-hidden rounded-sm cursor-pointer hover:ring-2 hover:ring-[var(--layco-accent)] transition-all"
                title="Haz clic para ampliar la vista previa"
              >
                <PageSheetRenderer
                  page={previewPage}
                  widthPx={previewW}
                  heightPx={previewH}
                  assetUrlsOverride={assetUrlsOverride}
                  showMarginGuides={false}
                />
              </div>

              {isDirty && (
                <button
                  type="button"
                  onClick={applyChangesNow}
                  className="w-full h-9 rounded-xl layco-accent-btn text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  Aplicar cambios a la vista previa
                </button>
              )}
              <span className="text-[10.5px] text-slate-500 dark:text-zinc-400 text-center">
                Hoja Carta (215.9 × 279.4 mm) · {activeGender === 'femenino' ? 'Femenino' : 'Masculino'} · Solo se recalcula al aplicar o cambiar de paso.
              </span>
            </aside>
          </div>

          {/* Footer */}
          <div className="layco-header-grad border-t px-5 sm:px-6 py-3.5 flex flex-wrap items-center justify-between gap-3 shrink-0">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={requestCancel}
                className="px-4 py-2 rounded-xl layco-neutral-btn text-xs font-semibold cursor-pointer"
              >
                Cancelar
              </button>
              {stepIndex > 0 && (
                <button
                  type="button"
                  onClick={() => goToStep(FORM_STEPS[stepIndex - 1].id)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl layco-neutral-btn text-xs font-semibold cursor-pointer"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  Anterior
                </button>
              )}
            </div>
            <div className="flex items-center gap-2">
              <span className="hidden sm:inline text-[11px] font-medium text-slate-500 dark:text-[#A598C7] mr-1">
                Paso {stepIndex + 1} de {FORM_STEPS.length} · {FORM_STEPS[stepIndex].label}
              </span>
              {stepIndex < FORM_STEPS.length - 1 ? (
                <>
                  {isDirty && applyButton}
                  <button
                    type="button"
                    onClick={() => goToStep(FORM_STEPS[stepIndex + 1].id)}
                    className="inline-flex items-center gap-1.5 px-5 py-2 rounded-xl layco-accent-btn text-xs font-semibold cursor-pointer"
                  >
                    {stepIndex === FORM_STEPS.length - 2 ? 'Ir a Finalizar' : 'Siguiente paso'}
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </>
              ) : (
                <button
                  type="button"
                  onClick={() => finalizeWithAction('edit')}
                  className="inline-flex items-center gap-2 px-5 py-2 rounded-xl layco-accent-btn text-xs font-semibold cursor-pointer"
                >
                  <Edit3 className="w-4 h-4" />
                  Entrar a editar manual
                </button>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Full Enlarged Sheet Preview Overlay */}
      {expandedPreviewOpen && (
        <div
          className="fixed inset-0 z-[150] bg-black/82 backdrop-blur-md flex flex-col items-center justify-center p-4 layco-modal-backdrop"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) setExpandedPreviewOpen(false);
          }}
        >
          <div className="mb-3 w-full max-w-2xl flex items-center justify-between gap-3">
            <span className="text-xs font-semibold text-white">
              Vista previa ampliada · {draftData.fullName.trim() || DEFAULT_CV_QUESTIONNAIRE.fullName}
            </span>
            <button
              type="button"
              onClick={() => setExpandedPreviewOpen(false)}
              className="inline-flex items-center gap-1.5 h-8 px-3 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-semibold cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
              Cerrar vista previa
            </button>
          </div>
          <div
            className="max-h-[82vh] overflow-auto rounded-md shadow-2xl border border-white/20 bg-white layco-modal-panel"
            onMouseDown={(e) => e.stopPropagation()}
          >
            <PageSheetRenderer
              page={previewPage}
              widthPx={fullPreviewW}
              heightPx={fullPreviewH}
              assetUrlsOverride={assetUrlsOverride}
              showMarginGuides={false}
            />
          </div>
        </div>
      )}
    </>
  );
};
