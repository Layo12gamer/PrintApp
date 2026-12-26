import React from 'react';
import {
  Bookmark,
  Clapperboard,
  FileText,
  PanelRightClose,
  Users,
} from 'lucide-react';
import type {
  ScreenplayBlock,
  ScreenplayCharacter,
  ScreenplayDocument,
  ScreenplayElementType,
  ScreenplaySceneNote,
} from '../types/print';
import type { ScreenplayFullReport } from '../lib/screenplayAnalytics';
import {
  normalizeCharacterKey,
  parseSceneHeading,
  SCREENPLAY_ELEMENT_ORDER,
} from '../lib/screenplayEngine';

interface ScreenplayInspectorProps {
  doc: ScreenplayDocument;
  report: ScreenplayFullReport;
  activeBlock: ScreenplayBlock | null;
  selectedSceneId: string | null;
  selectedCharacterName: string | null;
  onClose: () => void;
  onChangeBlockType: (blockId: string, type: ScreenplayElementType) => void;
  onUpdateSceneNumber: (sceneBlockId: string, sceneNumber: string) => void;
  onUpdateSceneNote: (sceneBlockId: string, patch: Partial<ScreenplaySceneNote>) => void;
  onUpdateCharacterProfile: (name: string, patch: Partial<ScreenplayCharacter>) => void;
  onRenameCharacter: (fromName: string, toName: string) => void;
  onToggleBookmark: (blockId: string, label?: string) => void;
  onJumpToBlock: (blockId: string) => void;
}

export const ScreenplayInspector: React.FC<ScreenplayInspectorProps> = ({
  doc,
  report,
  activeBlock,
  selectedSceneId,
  selectedCharacterName,
  onClose,
  onChangeBlockType,
  onUpdateSceneNumber,
  onUpdateSceneNote,
  onUpdateCharacterProfile,
  onRenameCharacter,
  onToggleBookmark,
  onJumpToBlock,
}) => {
  const [renameDraft, setRenameDraft] = React.useState('');

  React.useEffect(() => {
    setRenameDraft(selectedCharacterName || '');
  }, [selectedCharacterName]);

  const inspectedCharacter = selectedCharacterName
    ? report.characters.find(
        (c) => normalizeCharacterKey(c.name) === normalizeCharacterKey(selectedCharacterName)
      )
    : undefined;

  const characterMeta = selectedCharacterName
    ? doc.characters.find(
        (c) => normalizeCharacterKey(c.name) === normalizeCharacterKey(selectedCharacterName)
      )
    : undefined;

  const effectiveSceneId =
    selectedSceneId || (activeBlock?.type === 'scene' ? activeBlock.id : null);
  const inspectedScene = effectiveSceneId
    ? report.scenes.find((s) => s.sceneBlockId === effectiveSceneId)
    : undefined;
  const inspectedSceneNote = effectiveSceneId ? doc.sceneNotes[effectiveSceneId] : undefined;

  return (
    <aside className="w-76 layco-panel border-l flex flex-col min-h-0 shrink-0">
      <div className="h-10 px-3 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2 shrink-0">
        <span className="text-xs font-bold text-slate-900 dark:text-white">
          {inspectedCharacter
            ? 'Ficha de personaje'
            : inspectedScene
              ? 'Inspector de escena'
              : 'Elemento actual'}
        </span>
        <button
          type="button"
          onClick={onClose}
          title="Ocultar inspector"
          className="p-1 rounded hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500 cursor-pointer"
        >
          <PanelRightClose className="w-3.5 h-3.5" />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto p-3.5 space-y-4 text-xs">
        {/* 1. Character Inspector */}
        {inspectedCharacter && (
          <div className="space-y-3">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg bg-amber-100 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300 flex items-center justify-center shrink-0">
                <Users className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <h4 className="font-bold text-sm text-slate-900 dark:text-white truncate">
                  {inspectedCharacter.name}
                </h4>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                  {inspectedCharacter.interventions} intervenciones · {inspectedCharacter.dialogueSharePercent}% diálogo
                </p>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2 pt-1 border-t border-slate-200 dark:border-slate-800 tabular-nums">
              <div>
                <div className="text-[10px] text-slate-500">Palabras</div>
                <div className="font-bold text-slate-900 dark:text-white">
                  {inspectedCharacter.spokenWords}
                </div>
              </div>
              <div>
                <div className="text-[10px] text-slate-500">Líneas</div>
                <div className="font-bold text-slate-900 dark:text-white">
                  {inspectedCharacter.dialogueLines}
                </div>
              </div>
              <div>
                <div className="text-[10px] text-slate-500">1.ª aparición</div>
                <div className="font-bold text-slate-900 dark:text-white">
                  Pág. {inspectedCharacter.firstPage}
                </div>
              </div>
            </div>

            <div className="space-y-1.5 pt-2 border-t border-slate-200 dark:border-slate-800">
              <label className="text-[11px] font-semibold text-slate-700 dark:text-slate-300 block">
                Renombrar en todo el guion
              </label>
              <div className="flex gap-1.5">
                <input
                  type="text"
                  value={renameDraft}
                  onChange={(e) => setRenameDraft(e.target.value.toUpperCase())}
                  className="flex-1 h-8 px-2.5 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-mono uppercase"
                />
                <button
                  type="button"
                  onClick={() => {
                    if (
                      renameDraft.trim() &&
                      renameDraft.trim() !== inspectedCharacter.name
                    ) {
                      onRenameCharacter(inspectedCharacter.name, renameDraft.trim());
                    }
                  }}
                  className="h-8 px-2.5 rounded-md bg-amber-600 hover:bg-amber-700 text-white text-[11px] font-semibold cursor-pointer"
                >
                  Aplicar
                </button>
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-[11px] font-semibold text-slate-700 dark:text-slate-300 block">
                Alias / Rol
              </label>
              <input
                type="text"
                value={characterMeta?.alias ?? ''}
                onChange={(e) =>
                  onUpdateCharacterProfile(inspectedCharacter.name, { alias: e.target.value })
                }
                placeholder="Ej. Protagonista, detective..."
                className="w-full h-8 px-2.5 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-[11px] font-semibold text-slate-700 dark:text-slate-300 block">
                Descripción y arco dramático
              </label>
              <textarea
                rows={3}
                value={characterMeta?.description ?? ''}
                onChange={(e) =>
                  onUpdateCharacterProfile(inspectedCharacter.name, {
                    description: e.target.value,
                  })
                }
                placeholder="Motivación, tono de voz, arco..."
                className="w-full p-2 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs resize-y"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-[11px] font-semibold text-slate-700 dark:text-slate-300 block">
                Notas de personaje
              </label>
              <textarea
                rows={2}
                value={characterMeta?.notes ?? ''}
                onChange={(e) =>
                  onUpdateCharacterProfile(inspectedCharacter.name, { notes: e.target.value })
                }
                placeholder="Continuidad, vestuario, muletillas..."
                className="w-full p-2 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs resize-y"
              />
            </div>

            <div className="space-y-1 pt-2 border-t border-slate-200 dark:border-slate-800">
              <div className="text-[11px] font-semibold text-slate-700 dark:text-slate-300">
                Escenas donde aparece ({inspectedCharacter.scenes.length})
              </div>
              <div className="flex flex-wrap gap-1">
                {inspectedCharacter.scenes.map((sn) => {
                  const target = report.scenes.find((s) => s.sceneNumber === sn);
                  return (
                    <button
                      key={sn}
                      type="button"
                      onClick={() => target && onJumpToBlock(target.sceneBlockId)}
                      className="px-2 py-0.5 rounded border border-slate-200 dark:border-slate-700 hover:border-amber-500 text-[11px] tabular-nums cursor-pointer"
                    >
                      Esc. {sn}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {/* 2. Scene Inspector */}
        {!inspectedCharacter && inspectedScene && (
          <div className="space-y-3">
            <div className="flex items-start gap-2">
              <div className="w-8 h-8 rounded-lg bg-slate-900 dark:bg-amber-600 text-white flex items-center justify-center shrink-0">
                <Clapperboard className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <div className="text-[10.5px] font-semibold text-amber-700 dark:text-amber-300 tabular-nums">
                  Escena {inspectedScene.sceneNumber} · Pág. {inspectedScene.startPage} ·{' '}
                  {inspectedScene.lengthLabel}
                </div>
                <h4 className="font-bold text-slate-900 dark:text-white leading-snug mt-0.5">
                  {inspectedScene.heading}
                </h4>
              </div>
            </div>

            {(() => {
              const parsed = parseSceneHeading(inspectedScene.heading);
              return (
                <div className="grid grid-cols-2 gap-2 pt-2 border-t border-slate-200 dark:border-slate-800 text-[11px]">
                  <div>
                    <span className="text-slate-500 block">Locación</span>
                    <span className="font-semibold text-slate-800 dark:text-slate-200">
                      {parsed.location || 'Sin definir'}
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-500 block">Momento</span>
                    <span className="font-semibold text-slate-800 dark:text-slate-200">
                      {parsed.timeOfDay || 'Sin definir'}
                    </span>
                  </div>
                </div>
              );
            })()}

            <div className="grid grid-cols-2 gap-2">
              <div className="space-y-1">
                <label className="text-[11px] font-medium text-slate-600 dark:text-slate-300 block">
                  N.º de escena
                </label>
                <input
                  type="text"
                  value={inspectedScene.sceneNumber}
                  onChange={(e) =>
                    onUpdateSceneNumber(inspectedScene.sceneBlockId, e.target.value)
                  }
                  className="w-full h-7 px-2 rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs tabular-nums"
                />
              </div>
              <div className="space-y-1">
                <label className="text-[11px] font-medium text-slate-600 dark:text-slate-300 block">
                  Estado
                </label>
                <select
                  value={inspectedSceneNote?.status ?? 'borrador'}
                  onChange={(e) =>
                    onUpdateSceneNote(inspectedScene.sceneBlockId, {
                      status: e.target.value as ScreenplaySceneNote['status'],
                    })
                  }
                  className="w-full h-7 px-2 rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs"
                >
                  <option value="borrador">Borrador</option>
                  <option value="revision">En revisión</option>
                  <option value="aprobada">Aprobada</option>
                </select>
              </div>
            </div>

            <div className="space-y-1">
              <label className="text-[11px] font-semibold text-slate-700 dark:text-slate-300 block">
                Notas de escena
              </label>
              <textarea
                rows={4}
                value={inspectedSceneNote?.note ?? ''}
                onChange={(e) =>
                  onUpdateSceneNote(inspectedScene.sceneBlockId, { note: e.target.value })
                }
                placeholder="Objetivo dramático, ritmo, atrezo o notas de dirección..."
                className="w-full p-2 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs resize-y"
              />
            </div>

            <div className="space-y-1 pt-2 border-t border-slate-200 dark:border-slate-800">
              <div className="text-[11px] font-semibold text-slate-700 dark:text-slate-300">
                Personajes en escena ({inspectedScene.characters.length})
              </div>
              <p className="text-[11px] text-slate-600 dark:text-slate-400">
                {inspectedScene.characters.length > 0
                  ? inspectedScene.characters.join(', ')
                  : 'Escena puramente visual / sin diálogos.'}
              </p>
            </div>
          </div>
        )}

        {/* 3. Active Block Inspector (always shown as quick type switcher) */}
        {activeBlock && (
          <div className="space-y-2.5 pt-2 border-t border-slate-200 dark:border-slate-800">
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 text-[11px] font-bold text-slate-800 dark:text-slate-100">
                <FileText className="w-3.5 h-3.5 text-amber-600" />
                <span>Tipo de bloque activo</span>
              </span>
              <button
                type="button"
                onClick={() => onToggleBookmark(activeBlock.id)}
                className={`inline-flex items-center gap-1 text-[10.5px] px-2 py-0.5 rounded border cursor-pointer ${
                  activeBlock.bookmarked
                    ? 'border-amber-500 bg-amber-50 text-amber-800'
                    : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                }`}
              >
                <Bookmark className="w-3 h-3" />
                <span>{activeBlock.bookmarked ? 'Marcado' : 'Marcar'}</span>
              </button>
            </div>

            <div className="grid grid-cols-2 gap-1">
              {SCREENPLAY_ELEMENT_ORDER.map((type) => {
                const rule = doc.format.elements[type];
                const active = activeBlock.type === type;
                return (
                  <button
                    key={type}
                    type="button"
                    onClick={() => onChangeBlockType(activeBlock.id, type)}
                    className={`px-2 py-1.5 rounded border text-left text-[11px] flex items-center justify-between cursor-pointer ${
                      active
                        ? 'border-amber-500 bg-amber-50 dark:bg-amber-950/40 text-amber-800 dark:text-amber-200 font-semibold'
                        : 'border-slate-200 dark:border-slate-800 hover:border-slate-300 text-slate-700 dark:text-slate-300'
                    }`}
                  >
                    <span className="truncate">{rule.shortLabel}</span>
                    <span className="text-[9.5px] text-slate-400">{rule.shortcut.replace('Ctrl+', '^')}</span>
                  </button>
                );
              })}
            </div>

            <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">
              {doc.format.elements[activeBlock.type].description}
            </p>
          </div>
        )}
      </div>
    </aside>
  );
};
