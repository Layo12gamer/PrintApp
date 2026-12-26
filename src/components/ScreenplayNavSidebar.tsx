import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  Bookmark,
  Clapperboard,
  CopyPlus,
  Layers,
  Plus,
  Search,
  StickyNote,
  Trash2,
  Users,
} from 'lucide-react';
import type { ScreenplayBlock, ScreenplayDocument } from '../types/print';
import type { ScreenplayFullReport } from '../lib/screenplayAnalytics';
import { findInconsistentCharacterNames } from '../lib/screenplayEngine';

export type ScreenplayNavTab = 'escenas' | 'personajes' | 'actos' | 'notas';

interface ScreenplayNavSidebarProps {
  doc: ScreenplayDocument;
  report: ScreenplayFullReport;
  activeBlockId: string | null;
  selectedCharacterName: string | null;
  onJumpToBlock: (blockId: string) => void;
  onSelectScene: (sceneBlockId: string) => void;
  onSelectCharacter: (characterName: string) => void;
  onInsertNewScene: () => void;
  onMoveSceneById: (sceneBlockId: string, targetSceneIndex: number) => void;
  onDuplicateSceneById: (sceneBlockId: string) => void;
  onDeleteSceneById: (sceneBlockId: string) => void;
  onToggleBookmark: (blockId: string) => void;
}

export const ScreenplayNavSidebar: React.FC<ScreenplayNavSidebarProps> = ({
  doc,
  report,
  activeBlockId,
  selectedCharacterName,
  onJumpToBlock,
  onSelectScene,
  onSelectCharacter,
  onInsertNewScene,
  onMoveSceneById,
  onDuplicateSceneById,
  onDeleteSceneById,
  onToggleBookmark,
}) => {
  const [tab, setTab] = useState<ScreenplayNavTab>('escenas');
  const [search, setSearch] = useState('');
  const [dragSceneIndex, setDragSceneIndex] = useState<number | null>(null);

  const inconsistencies = useMemo(() => findInconsistentCharacterNames(doc.blocks), [doc.blocks]);

  const filteredScenes = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return report.scenes;
    return report.scenes.filter(
      (s) =>
        s.heading.toLowerCase().includes(q) ||
        s.sceneNumber.toLowerCase().includes(q) ||
        s.characters.some((c) => c.toLowerCase().includes(q))
    );
  }, [report.scenes, search]);

  const filteredCharacters = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return report.characters;
    return report.characters.filter((c) => c.name.toLowerCase().includes(q));
  }, [report.characters, search]);

  const actBlocks = useMemo(
    () => doc.blocks.filter((b) => b.type === 'act'),
    [doc.blocks]
  );

  const noteAndBookmarkItems = useMemo(() => {
    const list: Array<{
      kind: 'note-block' | 'scene-note' | 'bookmark';
      id: string;
      blockId: string;
      title: string;
      body: string;
    }> = [];
    for (const b of doc.blocks) {
      if (b.type === 'note') {
        list.push({
          kind: 'note-block',
          id: `nb-${b.id}`,
          blockId: b.id,
          title: 'Nota en guion',
          body: b.text || 'Nota vacía',
        });
      }
      if (b.bookmarked) {
        list.push({
          kind: 'bookmark',
          id: `bm-${b.id}`,
          blockId: b.id,
          title: b.bookmarkLabel || `Marcador (${doc.format.elements[b.type].shortLabel})`,
          body: b.text || '(sin texto)',
        });
      }
      if (b.type === 'scene' && doc.sceneNotes[b.id]?.note?.trim()) {
        list.push({
          kind: 'scene-note',
          id: `sn-${b.id}`,
          blockId: b.id,
          title: `Escena ${b.sceneNumber || ''} · Nota`,
          body: doc.sceneNotes[b.id].note,
        });
      }
    }
    return list;
  }, [doc.blocks, doc.sceneNotes, doc.format.elements]);

  return (
    <aside className="w-72 layco-panel border-r flex flex-col min-h-0 shrink-0 select-none">
      {/* Nav Tabs */}
      <div className="p-2 border-b border-slate-200 dark:border-slate-800 space-y-2">
        <div className="grid grid-cols-4 gap-1 p-1 rounded-lg bg-black/[0.04] dark:bg-white/[0.05]">
          {[
            { id: 'escenas' as const, label: 'Escenas', icon: Clapperboard },
            { id: 'personajes' as const, label: 'Reparto', icon: Users },
            { id: 'actos' as const, label: 'Actos', icon: Layers },
            { id: 'notas' as const, label: 'Notas', icon: StickyNote },
          ].map((item) => {
            const Icon = item.icon;
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={`py-1.5 px-1 rounded-md text-[10.5px] font-medium flex flex-col items-center gap-0.5 cursor-pointer transition-colors ${
                  active
                    ? 'bg-white dark:bg-slate-800 text-amber-700 dark:text-amber-300 shadow-2xs font-semibold'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>

        {(tab === 'escenas' || tab === 'personajes') && (
          <div className="flex items-center gap-1.5">
            <div className="relative flex-1">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={tab === 'escenas' ? 'Buscar escena o personaje...' : 'Filtrar personaje...'}
                className="w-full h-7 pl-7 pr-2 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-[11px] focus:outline-none focus:border-amber-500"
              />
            </div>
            {tab === 'escenas' && (
              <button
                type="button"
                onClick={onInsertNewScene}
                title="Añadir escena al final o después de la actual"
                className="h-7 w-7 rounded-md bg-amber-600 hover:bg-amber-700 text-white flex items-center justify-center shrink-0 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        )}
      </div>

      {/* Content */}
      <div className="flex-1 overflow-y-auto p-2 space-y-1.5">
        {tab === 'escenas' && (
          <>
            {filteredScenes.length === 0 ? (
              <div className="p-4 text-center text-xs text-slate-500 dark:text-slate-400">
                No hay escenas que coincidan.
              </div>
            ) : (
              filteredScenes.map((sc, idx) => {
                const isSelected = activeBlockId === sc.sceneBlockId;
                const blockObj: ScreenplayBlock | undefined = doc.blocks.find(
                  (b) => b.id === sc.sceneBlockId
                );
                return (
                  <div
                    key={sc.sceneBlockId}
                    draggable={!search.trim()}
                    onDragStart={() => setDragSceneIndex(idx)}
                    onDragOver={(e) => e.preventDefault()}
                    onDrop={() => {
                      if (dragSceneIndex !== null && dragSceneIndex !== idx && !search.trim()) {
                        onMoveSceneById(report.scenes[dragSceneIndex].sceneBlockId, idx);
                      }
                      setDragSceneIndex(null);
                    }}
                    onClick={() => {
                      onSelectScene(sc.sceneBlockId);
                      onJumpToBlock(sc.sceneBlockId);
                    }}
                    className={`group rounded-lg border p-2 cursor-pointer transition-colors ${
                      isSelected
                        ? 'border-amber-500 bg-amber-50/70 dark:bg-amber-950/30'
                        : 'border-slate-200/80 dark:border-slate-800 bg-white/70 dark:bg-slate-900/50 hover:border-slate-300 dark:hover:border-slate-700'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5 text-[10.5px] font-semibold text-amber-700 dark:text-amber-300 tabular-nums">
                          <span>ESC. {sc.sceneNumber}</span>
                          <span aria-hidden="true">·</span>
                          <span>Pág. {sc.startPage}</span>
                          <span aria-hidden="true">·</span>
                          <span className="text-slate-500 dark:text-slate-400 font-normal">
                            {sc.lengthLabel}
                          </span>
                        </div>
                        <p className="text-[11.5px] font-semibold text-slate-900 dark:text-white truncate mt-0.5">
                          {sc.heading}
                        </p>
                      </div>
                      {blockObj?.bookmarked && (
                        <Bookmark className="w-3 h-3 text-amber-500 fill-amber-500 shrink-0 mt-0.5" />
                      )}
                    </div>

                    {sc.characters.length > 0 && (
                      <p className="text-[10px] text-slate-500 dark:text-slate-400 truncate mt-1">
                        {sc.characters.slice(0, 4).join(', ')}
                        {sc.characters.length > 4 ? ` +${sc.characters.length - 4}` : ''}
                      </p>
                    )}

                    <div className="flex items-center justify-end gap-1 mt-1.5 opacity-0 group-hover:opacity-100 transition-opacity">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onMoveSceneById(sc.sceneBlockId, Math.max(0, idx - 1));
                        }}
                        disabled={idx === 0}
                        title="Subir escena"
                        className="p-1 rounded hover:bg-slate-200/70 dark:hover:bg-slate-700 disabled:opacity-30 cursor-pointer"
                      >
                        <ArrowUp className="w-3 h-3" />
                      </button>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onMoveSceneById(
                            sc.sceneBlockId,
                            Math.min(report.scenes.length - 1, idx + 1)
                          );
                        }}
                        disabled={idx === report.scenes.length - 1}
                        title="Bajar escena"
                        className="p-1 rounded hover:bg-slate-200/70 dark:hover:bg-slate-700 disabled:opacity-30 cursor-pointer"
                      >
                        <ArrowDown className="w-3 h-3" />
                      </button>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onDuplicateSceneById(sc.sceneBlockId);
                        }}
                        title="Duplicar escena"
                        className="p-1 rounded hover:bg-slate-200/70 dark:hover:bg-slate-700 cursor-pointer"
                      >
                        <CopyPlus className="w-3 h-3" />
                      </button>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onToggleBookmark(sc.sceneBlockId);
                        }}
                        title="Marcar escena"
                        className="p-1 rounded hover:bg-slate-200/70 dark:hover:bg-slate-700 cursor-pointer"
                      >
                        <Bookmark className="w-3 h-3" />
                      </button>
                      {report.scenes.length > 1 && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onDeleteSceneById(sc.sceneBlockId);
                          }}
                          title="Eliminar escena"
                          className="p-1 rounded hover:bg-red-100 dark:hover:bg-red-900/40 text-red-600 cursor-pointer"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      )}
                    </div>
                  </div>
                );
              })
            )}
          </>
        )}

        {tab === 'personajes' && (
          <>
            {inconsistencies.length > 0 && (
              <div className="rounded-lg border border-amber-300 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/40 p-2 text-[11px] text-amber-800 dark:text-amber-200 flex items-start gap-2">
                <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                <span>
                  {inconsistencies.length} posible(s) variación(es) de nombre detectada(s). Abre
                  Comprobador para unificarlos.
                </span>
              </div>
            )}
            {filteredCharacters.length === 0 ? (
              <div className="p-4 text-center text-xs text-slate-500 dark:text-slate-400">
                Aún no hay personajes con diálogo en el guion.
              </div>
            ) : (
              filteredCharacters.map((ch) => {
                const active = selectedCharacterName === ch.name;
                return (
                  <button
                    key={ch.key}
                    type="button"
                    onClick={() => onSelectCharacter(ch.name)}
                    className={`w-full text-left rounded-lg border p-2.5 cursor-pointer transition-colors ${
                      active
                        ? 'border-amber-500 bg-amber-50/70 dark:bg-amber-950/30'
                        : 'border-slate-200/80 dark:border-slate-800 bg-white/70 dark:bg-slate-900/50 hover:border-slate-300'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-slate-900 dark:text-white truncate">
                        {ch.name}
                      </span>
                      <span className="text-[10.5px] font-semibold text-amber-700 dark:text-amber-300 tabular-nums">
                        {ch.dialogueSharePercent}%
                      </span>
                    </div>
                    <div className="text-[10.5px] text-slate-500 dark:text-slate-400 mt-1 tabular-nums">
                      {ch.interventions} interv. · {ch.spokenWords} pal. · Pág. {ch.firstPage}
                    </div>
                  </button>
                );
              })
            )}
          </>
        )}

        {tab === 'actos' && (
          <>
            {actBlocks.length === 0 ? (
              <div className="p-4 text-center text-xs text-slate-500 dark:text-slate-400">
                No has insertado divisores de Acto o Sección todavía. Usa Insertar → Acto.
              </div>
            ) : (
              actBlocks.map((act) => (
                <button
                  key={act.id}
                  type="button"
                  onClick={() => onJumpToBlock(act.id)}
                  className={`w-full text-left rounded-lg border p-2.5 cursor-pointer ${
                    activeBlockId === act.id
                      ? 'border-amber-500 bg-amber-50/60 dark:bg-amber-950/30'
                      : 'border-slate-200/80 dark:border-slate-800 bg-white/70 dark:bg-slate-900/50 hover:border-slate-300'
                  }`}
                >
                  <div className="text-[10px] font-semibold text-amber-700 dark:text-amber-300">
                    SECCIÓN / ACTO
                  </div>
                  <div className="text-xs font-semibold text-slate-900 dark:text-white mt-0.5 truncate">
                    {act.text || 'ACTO SIN TÍTULO'}
                  </div>
                </button>
              ))
            )}
          </>
        )}

        {tab === 'notas' && (
          <>
            {noteAndBookmarkItems.length === 0 ? (
              <div className="p-4 text-center text-xs text-slate-500 dark:text-slate-400">
                Sin notas ni marcadores. Marca una escena o inserta un bloque de Nota.
              </div>
            ) : (
              noteAndBookmarkItems.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onJumpToBlock(item.blockId)}
                  className="w-full text-left rounded-lg border border-slate-200/80 dark:border-slate-800 bg-white/70 dark:bg-slate-900/50 hover:border-amber-400 p-2.5 cursor-pointer"
                >
                  <div className="text-[10px] font-semibold text-amber-700 dark:text-amber-300">
                    {item.title}
                  </div>
                  <div className="text-[11px] text-slate-700 dark:text-slate-200 line-clamp-2 mt-0.5">
                    {item.body}
                  </div>
                </button>
              ))
            )}
          </>
        )}
      </div>
    </aside>
  );
};
