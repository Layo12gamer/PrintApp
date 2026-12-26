import React, { useMemo, useState } from 'react';
import type {
  PrintProject,
  ProjectVersionSnapshot,
  ScreenplayDocument,
  ScreenplayElementType,
  ScreenplayProfileId,
} from '../types/print';
import {
  createDefaultScreenplayDocument,
  createScreenplayBlock,
  createScreenplayFormatSettings,
  getSceneRanges,
  moveSceneInBlocks,
  normalizeCharacterKey,
  renameCharacterAcrossBlocks,
  renumberScenesSequentially,
  syncCharactersFromBlocks,
} from '../lib/screenplayEngine';
import { paginateScreenplay } from '../lib/screenplayPagination';
import { auditScreenplay, computeScreenplayReports } from '../lib/screenplayAnalytics';
import { ScreenplayEditorHeader } from './ScreenplayEditorHeader';
import { ScreenplayRibbon, type ScreenplayRibbonTab } from './ScreenplayRibbon';
import { ScreenplayNavSidebar } from './ScreenplayNavSidebar';
import { ScreenplayCanvas } from './ScreenplayCanvas';
import { ScreenplayInspector } from './ScreenplayInspector';
import {
  ScreenplayCheckerModal,
  ScreenplayCompareModal,
  ScreenplayReportsModal,
} from './ScreenplayAnalyticsModals';
import {
  ScreenplayExportModal,
  ScreenplayImportModal,
  ScreenplaySettingsModal,
} from './ScreenplayIoModals';

interface ScreenplayEditorProps {
  project: PrintProject;
  projects: PrintProject[];
  saveState: 'idle' | 'saved' | 'saving' | 'error';
  canUndo: boolean;
  canRedo: boolean;
  versions: ProjectVersionSnapshot[];
  helperSlot?: React.ReactNode;
  onGoHome: () => void;
  onSwitchProject: (id: string) => void;
  onUndo: () => void;
  onRedo: () => void;
  onCommitProject: (updater: (prev: PrintProject) => PrintProject, recordHistory?: boolean) => void;
  onSaveVersionSnapshot: (label: string) => Promise<void>;
  onCreateImportedProject: (title: string, doc: ScreenplayDocument) => Promise<void>;
  onExportBackup: () => void;
  onNewScript: () => void;
  onOpenHelper: () => void;
  onOpenHelp: () => void;
  onNotify: (msg: string) => void;
  onActiveBlockChange?: (blockId: string | null) => void;
}

export const ScreenplayEditor: React.FC<ScreenplayEditorProps> = ({
  project,
  projects,
  saveState,
  canUndo,
  canRedo,
  versions,
  helperSlot,
  onGoHome,
  onSwitchProject,
  onUndo,
  onRedo,
  onCommitProject,
  onSaveVersionSnapshot,
  onCreateImportedProject,
  onExportBackup,
  onNewScript,
  onOpenHelper,
  onOpenHelp,
  onNotify,
  onActiveBlockChange,
}) => {
  const doc = useMemo<ScreenplayDocument>(
    () => project.screenplay ?? createDefaultScreenplayDocument(project.name),
    [project.screenplay, project.name]
  );

  const [ribbonTab, setRibbonTab] = useState<ScreenplayRibbonTab>('guion');
  const [leftSidebarOpen, setLeftSidebarOpen] = useState(true);
  const [rightInspectorOpen, setRightInspectorOpen] = useState(true);
  const [zoom, setZoom] = useState(1);
  const [activeBlockId, setActiveBlockId] = useState<string | null>(
    () => doc.blocks[0]?.id ?? null
  );
  const [selectedSceneId, setSelectedSceneId] = useState<string | null>(null);
  const [selectedCharacterName, setSelectedCharacterName] = useState<string | null>(null);
  const [focusRequestCounter, setFocusRequestCounter] = useState(0);

  const [activeModal, setActiveModal] = useState<
    'reports' | 'checker' | 'compare' | 'export' | 'import' | 'settings' | 'cover' | null
  >(null);

  const paginated = useMemo(() => paginateScreenplay(doc), [doc]);
  const report = useMemo(() => computeScreenplayReports(doc, paginated), [doc, paginated]);
  const issues = useMemo(() => auditScreenplay(doc, paginated), [doc, paginated]);

  const activeBlock = useMemo(
    () => doc.blocks.find((b) => b.id === activeBlockId) ?? doc.blocks[0] ?? null,
    [doc.blocks, activeBlockId]
  );

  const setActiveAndNotify = (blockId: string | null) => {
    setActiveBlockId(blockId);
    onActiveBlockChange?.(blockId);
  };

  const commitScreenplay = (
    updater: (prevDoc: ScreenplayDocument) => ScreenplayDocument,
    recordHistory = true
  ) => {
    onCommitProject((prevProj) => {
      const baseDoc = prevProj.screenplay ?? createDefaultScreenplayDocument(prevProj.name);
      const nextDoc = updater(baseDoc);
      return {
        ...prevProj,
        projectType: 'screenplay',
        screenplay: nextDoc,
      };
    }, recordHistory);
  };

  const jumpToBlock = (blockId: string) => {
    setActiveAndNotify(blockId);
    setFocusRequestCounter((c) => c + 1);
  };

  const getCurrentSceneRange = () => {
    const ranges = getSceneRanges(doc.blocks);
    if (ranges.length === 0) return { ranges, currentIdx: -1 };
    const activeIdx = doc.blocks.findIndex((b) => b.id === (activeBlock?.id ?? ''));
    let currentIdx = 0;
    for (let i = 0; i < ranges.length; i++) {
      if (activeIdx >= ranges[i].startIndex && activeIdx < ranges[i].endIndex) {
        currentIdx = i;
        break;
      }
    }
    return { ranges, currentIdx };
  };

  const handlePrevScene = () => {
    const { ranges, currentIdx } = getCurrentSceneRange();
    if (ranges.length === 0) return;
    const prev = ranges[Math.max(0, currentIdx - 1)];
    setSelectedCharacterName(null);
    setSelectedSceneId(prev.sceneBlockId);
    jumpToBlock(prev.sceneBlockId);
  };

  const handleNextScene = () => {
    const { ranges, currentIdx } = getCurrentSceneRange();
    if (ranges.length === 0) return;
    const next = ranges[Math.min(ranges.length - 1, currentIdx + 1)];
    setSelectedCharacterName(null);
    setSelectedSceneId(next.sceneBlockId);
    jumpToBlock(next.sceneBlockId);
  };

  const handleMoveSceneById = (sceneBlockId: string, targetIdx: number) => {
    commitScreenplay((prev) => ({
      ...prev,
      blocks: moveSceneInBlocks(prev.blocks, sceneBlockId, targetIdx),
    }));
    setFocusRequestCounter((c) => c + 1);
  };

  const handleDuplicateSceneById = (sceneBlockId: string) => {
    const ranges = getSceneRanges(doc.blocks);
    const target = ranges.find((r) => r.sceneBlockId === sceneBlockId);
    if (!target) return;
    const slice = doc.blocks.slice(target.startIndex, target.endIndex);
    const cloned = slice.map((b) => ({
      ...b,
      id: crypto.randomUUID(),
      updatedAt: Date.now(),
    }));
    commitScreenplay((prev) => {
      const nextBlocks = [
        ...prev.blocks.slice(0, target.endIndex),
        ...cloned,
        ...prev.blocks.slice(target.endIndex),
      ];
      return {
        ...prev,
        blocks: renumberScenesSequentially(nextBlocks),
      };
    });
    setActiveAndNotify(cloned[0].id);
    setFocusRequestCounter((c) => c + 1);
    onNotify('Escena duplicada.');
  };

  const handleDeleteSceneById = (sceneBlockId: string) => {
    const ranges = getSceneRanges(doc.blocks);
    if (ranges.length <= 1) return;
    const target = ranges.find((r) => r.sceneBlockId === sceneBlockId);
    if (!target) return;
    const nextBlocks = [
      ...doc.blocks.slice(0, target.startIndex),
      ...doc.blocks.slice(target.endIndex),
    ];
    const renumbered = renumberScenesSequentially(nextBlocks);
    commitScreenplay((prev) => ({
      ...prev,
      blocks: renumbered,
      characters: syncCharactersFromBlocks(renumbered, prev.characters),
    }));
    setActiveAndNotify(renumbered[0]?.id ?? null);
    onNotify('Escena eliminada.');
  };

  const handleInsertBlockAfter = (
    afterBlockId: string,
    type: ScreenplayElementType,
    initialText = ''
  ): string => {
    const newBlock = createScreenplayBlock(
      type,
      initialText,
      type === 'scene' ? { sceneNumber: String(report.scenes.length + 1) } : undefined
    );
    commitScreenplay((prev) => {
      const idx = prev.blocks.findIndex((b) => b.id === afterBlockId);
      const insertAt = idx >= 0 ? idx + 1 : prev.blocks.length;
      const nextBlocks = [
        ...prev.blocks.slice(0, insertAt),
        newBlock,
        ...prev.blocks.slice(insertAt),
      ];
      return {
        ...prev,
        blocks: type === 'scene' ? renumberScenesSequentially(nextBlocks) : nextBlocks,
      };
    });
    setActiveAndNotify(newBlock.id);
    return newBlock.id;
  };

  const handleSplitBlock = (
    blockId: string,
    beforeText: string,
    afterText: string,
    nextType: ScreenplayElementType
  ): string => {
    const newBlock = createScreenplayBlock(nextType, afterText);
    commitScreenplay((prev) => {
      const idx = prev.blocks.findIndex((b) => b.id === blockId);
      if (idx < 0) return prev;
      const updatedCurr = { ...prev.blocks[idx], text: beforeText, updatedAt: Date.now() };
      const nextBlocks = [
        ...prev.blocks.slice(0, idx),
        updatedCurr,
        newBlock,
        ...prev.blocks.slice(idx + 1),
      ];
      return {
        ...prev,
        blocks: renumberScenesSequentially(nextBlocks),
        characters: syncCharactersFromBlocks(nextBlocks, prev.characters),
      };
    });
    setActiveAndNotify(newBlock.id);
    return newBlock.id;
  };

  const handleDeleteBlock = (blockId: string): string | null => {
    if (doc.blocks.length <= 1) return null;
    const idx = doc.blocks.findIndex((b) => b.id === blockId);
    const focusTarget = idx > 0 ? doc.blocks[idx - 1].id : doc.blocks[1]?.id ?? null;
    commitScreenplay((prev) => {
      const filtered = prev.blocks.filter((b) => b.id !== blockId);
      return {
        ...prev,
        blocks: renumberScenesSequentially(filtered),
        characters: syncCharactersFromBlocks(filtered, prev.characters),
      };
    });
    setActiveAndNotify(focusTarget);
    return focusTarget;
  };

  const handleChangeBlockType = (blockId: string, nextType: ScreenplayElementType) => {
    commitScreenplay((prev) => {
      const nextBlocks = prev.blocks.map((b) => {
        if (b.id !== blockId) return b;
        const rule = prev.format.elements[nextType];
        const nextText =
          prev.format.autoUppercase && rule.uppercase ? b.text.toUpperCase() : b.text;
        return { ...b, type: nextType, text: nextText, updatedAt: Date.now() };
      });
      return {
        ...prev,
        blocks: renumberScenesSequentially(nextBlocks),
        characters: syncCharactersFromBlocks(nextBlocks, prev.characters),
      };
    });
  };

  const handleUpdateBlockText = (
    blockId: string,
    text: string,
    autoDetectedType?: ScreenplayElementType
  ) => {
    commitScreenplay((prev) => {
      const nextBlocks = prev.blocks.map((b) =>
        b.id === blockId
          ? {
              ...b,
              type: autoDetectedType ?? b.type,
              text,
              updatedAt: Date.now(),
            }
          : b
      );
      return {
        ...prev,
        blocks: autoDetectedType === 'scene' ? renumberScenesSequentially(nextBlocks) : nextBlocks,
        characters: syncCharactersFromBlocks(nextBlocks, prev.characters),
      };
    });
  };

  const handleSaveSnapshotNow = async () => {
    const label = `Revisión · ${report.scenes.length} esc. · ${paginated.totalPages} pág.`;
    await onSaveVersionSnapshot(label);
    onNotify('Versión guardada para comparación.');
  };

  return (
    <div className="flex-1 flex flex-col min-h-0">
      <ScreenplayEditorHeader
        project={project}
        projects={projects}
        saveState={saveState}
        canUndo={canUndo}
        canRedo={canRedo}
        totalPages={paginated.totalPages}
        totalScenes={report.scenes.length}
        onGoHome={onGoHome}
        onSwitchProject={onSwitchProject}
        onRenameProject={(name) => onCommitProject((prev) => ({ ...prev, name }), false)}
        onUndo={onUndo}
        onRedo={onRedo}
        onSaveSnapshot={() => void handleSaveSnapshotNow()}
        onOpenCompare={() => setActiveModal('compare')}
        onOpenReports={() => setActiveModal('reports')}
        onOpenExport={() => setActiveModal('export')}
        onOpenHelp={onOpenHelp}
      />

      <ScreenplayRibbon
        activeTab={ribbonTab}
        onSelectTab={setRibbonTab}
        doc={doc}
        activeBlockType={activeBlock?.type ?? 'action'}
        issuesCount={issues.length}
        zoom={zoom}
        leftSidebarOpen={leftSidebarOpen}
        rightInspectorOpen={rightInspectorOpen}
        onChangeBlockType={(type) => activeBlock && handleChangeBlockType(activeBlock.id, type)}
        onInsertBlockAfter={(type) => {
          const anchor = activeBlock?.id ?? doc.blocks[doc.blocks.length - 1]?.id;
          if (anchor) {
            const newId = handleInsertBlockAfter(
              anchor,
              type,
              type === 'scene' ? 'INT. ' : ''
            );
            setFocusRequestCounter((c) => c + 1);
            setActiveAndNotify(newId);
          }
        }}
        onRenumberScenes={() => {
          commitScreenplay((prev) => ({
            ...prev,
            blocks: renumberScenesSequentially(prev.blocks),
          }));
          onNotify('Escenas renumeradas secuencialmente.');
        }}
        onMoveActiveScene={(dir) => {
          const { ranges, currentIdx } = getCurrentSceneRange();
          if (currentIdx < 0) return;
          const targetIdx = Math.max(0, Math.min(ranges.length - 1, currentIdx + dir));
          handleMoveSceneById(ranges[currentIdx].sceneBlockId, targetIdx);
        }}
        onDuplicateActiveScene={() => {
          const { ranges, currentIdx } = getCurrentSceneRange();
          if (currentIdx >= 0) handleDuplicateSceneById(ranges[currentIdx].sceneBlockId);
        }}
        onToggleBookmarkActive={() => {
          if (!activeBlock) return;
          commitScreenplay((prev) => ({
            ...prev,
            blocks: prev.blocks.map((b) =>
              b.id === activeBlock.id ? { ...b, bookmarked: !b.bookmarked } : b
            ),
          }));
        }}
        onPrevScene={handlePrevScene}
        onNextScene={handleNextScene}
        onChangeViewMode={(viewMode) => commitScreenplay((prev) => ({ ...prev, viewMode }), false)}
        onChangeZoom={setZoom}
        onToggleLeftSidebar={() => setLeftSidebarOpen((v) => !v)}
        onToggleRightInspector={() => setRightInspectorOpen((v) => !v)}
        onSelectProfile={(profileId: ScreenplayProfileId) => {
          const nextFmt = createScreenplayFormatSettings(profileId);
          commitScreenplay((prev) => ({
            ...prev,
            format: {
              ...nextFmt,
              headerText: prev.format.headerText,
              footerText: prev.format.footerText,
            },
          }));
          onNotify(`Perfil cambiado a ${nextFmt.profileName}.`);
        }}
        onToggleFormatFlag={(key) => {
          commitScreenplay((prev) => ({
            ...prev,
            format: { ...prev.format, [key]: !prev.format[key] },
          }));
        }}
        onSyncCharacters={() => {
          commitScreenplay((prev) => ({
            ...prev,
            characters: syncCharactersFromBlocks(prev.blocks, prev.characters),
          }));
          onNotify('Base de personajes sincronizada con el guion.');
        }}
        onOpenModal={(m) => setActiveModal(m)}
        onOpenHelper={onOpenHelper}
        onSaveSnapshot={() => void handleSaveSnapshotNow()}
        onExportBackup={onExportBackup}
        onNewScript={onNewScript}
      />

      <div className="flex-1 flex min-h-0 overflow-hidden">
        {leftSidebarOpen && doc.viewMode !== 'fullscreen' && (
          <ScreenplayNavSidebar
            doc={doc}
            report={report}
            activeBlockId={activeBlock?.id ?? null}
            selectedCharacterName={selectedCharacterName}
            onJumpToBlock={jumpToBlock}
            onSelectScene={(sceneId) => {
              setSelectedCharacterName(null);
              setSelectedSceneId(sceneId);
            }}
            onSelectCharacter={(name) => {
              setSelectedCharacterName((prev) => (prev === name ? null : name));
              setRightInspectorOpen(true);
            }}
            onInsertNewScene={() => {
              const lastId = doc.blocks[doc.blocks.length - 1]?.id ?? '';
              const newId = handleInsertBlockAfter(lastId, 'scene', 'INT. ');
              setFocusRequestCounter((c) => c + 1);
              setActiveAndNotify(newId);
            }}
            onMoveSceneById={handleMoveSceneById}
            onDuplicateSceneById={handleDuplicateSceneById}
            onDeleteSceneById={handleDeleteSceneById}
            onToggleBookmark={(blockId) =>
              commitScreenplay((prev) => ({
                ...prev,
                blocks: prev.blocks.map((b) =>
                  b.id === blockId ? { ...b, bookmarked: !b.bookmarked } : b
                ),
              }))
            }
          />
        )}

        <ScreenplayCanvas
          doc={doc}
          projectName={project.name}
          paginated={paginated}
          activeBlockId={activeBlock?.id ?? null}
          zoom={zoom}
          highlightedCharacterName={selectedCharacterName}
          focusRequestCounter={focusRequestCounter}
          onFocusBlock={(blockId) => {
            setActiveAndNotify(blockId);
            const blk = doc.blocks.find((b) => b.id === blockId);
            if (blk?.type === 'scene') {
              setSelectedSceneId(blk.id);
              setSelectedCharacterName(null);
            }
          }}
          onUpdateBlockText={handleUpdateBlockText}
          onChangeBlockType={handleChangeBlockType}
          onInsertBlockAfter={handleInsertBlockAfter}
          onSplitBlock={handleSplitBlock}
          onDeleteBlock={handleDeleteBlock}
          onPrevScene={handlePrevScene}
          onNextScene={handleNextScene}
          onExitFullscreen={() =>
            commitScreenplay((prev) => ({ ...prev, viewMode: 'pages' }), false)
          }
          onOpenCoverEditor={() => setActiveModal('cover')}
        />

        {helperSlot
          ? helperSlot
          : rightInspectorOpen &&
            doc.viewMode !== 'fullscreen' && (
              <ScreenplayInspector
                doc={doc}
                report={report}
                activeBlock={activeBlock}
                selectedSceneId={selectedSceneId}
                selectedCharacterName={selectedCharacterName}
                onClose={() => setRightInspectorOpen(false)}
                onChangeBlockType={handleChangeBlockType}
                onUpdateSceneNumber={(sceneBlockId, sceneNumber) =>
                  commitScreenplay((prev) => ({
                    ...prev,
                    blocks: prev.blocks.map((b) =>
                      b.id === sceneBlockId ? { ...b, sceneNumber } : b
                    ),
                  }))
                }
                onUpdateSceneNote={(sceneBlockId, patch) =>
                  commitScreenplay((prev) => {
                    const existing = prev.sceneNotes[sceneBlockId];
                    return {
                      ...prev,
                      sceneNotes: {
                        ...prev.sceneNotes,
                        [sceneBlockId]: {
                          sceneBlockId,
                          note: patch.note ?? existing?.note ?? '',
                          status: patch.status ?? existing?.status,
                        },
                      },
                    };
                  })
                }
                onUpdateCharacterProfile={(name, patch) =>
                  commitScreenplay((prev) => {
                    const key = normalizeCharacterKey(name);
                    const synced = syncCharactersFromBlocks(prev.blocks, prev.characters);
                    return {
                      ...prev,
                      characters: synced.map((c) =>
                        c.normalizedName === key ? { ...c, ...patch } : c
                      ),
                    };
                  })
                }
                onRenameCharacter={(fromName, toName) => {
                  commitScreenplay((prev) => renameCharacterAcrossBlocks(prev, fromName, toName));
                  setSelectedCharacterName(toName.toUpperCase());
                  onNotify(`Personaje "${fromName}" renombrado a "${toName}" en todo el guion.`);
                }}
                onToggleBookmark={(blockId) =>
                  commitScreenplay((prev) => ({
                    ...prev,
                    blocks: prev.blocks.map((b) =>
                      b.id === blockId ? { ...b, bookmarked: !b.bookmarked } : b
                    ),
                  }))
                }
                onJumpToBlock={jumpToBlock}
              />
            )}
      </div>

      {/* Specialized Screenplay Modals */}
      <ScreenplayReportsModal
        open={activeModal === 'reports'}
        report={report}
        onClose={() => setActiveModal(null)}
        onJumpToBlock={jumpToBlock}
      />

      <ScreenplayCheckerModal
        open={activeModal === 'checker'}
        doc={doc}
        issues={issues}
        onClose={() => setActiveModal(null)}
        onJumpToBlock={jumpToBlock}
        onRenameCharacter={(fromName, toName) => {
          commitScreenplay((prev) => renameCharacterAcrossBlocks(prev, fromName, toName));
          onNotify(`Unificado como "${toName}".`);
        }}
      />

      <ScreenplayCompareModal
        open={activeModal === 'compare'}
        currentDoc={doc}
        versions={versions}
        onClose={() => setActiveModal(null)}
        onSaveSnapshot={() => void handleSaveSnapshotNow()}
        onRestoreVersion={(restored) => {
          void onSaveVersionSnapshot('Respaldo previo a restauración');
          commitScreenplay(() => structuredClone(restored));
          onNotify('Versión restaurada (se guardó respaldo previo automáticamente).');
        }}
      />

      <ScreenplayExportModal
        open={activeModal === 'export'}
        doc={doc}
        projectName={project.name}
        onClose={() => setActiveModal(null)}
        onNotify={onNotify}
      />

      <ScreenplayImportModal
        open={activeModal === 'import'}
        currentFormat={doc.format}
        onClose={() => setActiveModal(null)}
        onReplaceCurrent={(importedDoc, warnings) => {
          void onSaveVersionSnapshot('Respaldo previo a importación');
          commitScreenplay(() => importedDoc);
          setActiveAndNotify(importedDoc.blocks[0]?.id ?? null);
          onNotify(
            warnings.length > 0
              ? `Guion importado (${importedDoc.blocks.length} bloques). ${warnings[0]}`
              : `Guion importado con ${importedDoc.blocks.length} bloques.`
          );
        }}
        onCreateNewProject={(title, importedDoc) =>
          void onCreateImportedProject(title, importedDoc)
        }
      />

      <ScreenplaySettingsModal
        open={activeModal === 'settings' || activeModal === 'cover'}
        initialTab={activeModal === 'cover' ? 'portada' : 'formato'}
        doc={doc}
        onClose={() => setActiveModal(null)}
        onSaveFormatAndCover={(format, coverPage, watermarkText) => {
          commitScreenplay((prev) => ({
            ...prev,
            format,
            coverPage,
            watermarkText,
          }));
          onNotify('Configuración de guion guardada.');
        }}
      />
    </div>
  );
};
