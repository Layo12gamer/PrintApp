import React, { useMemo, useState } from 'react';
import { Replace, Search, X } from 'lucide-react';
import { countMatchesInHtml, replaceInRichHtml } from '../lib/textStyles';
import { isTextElement, type PageDocument, type PrintProject } from '../types/print';

interface FindReplaceModalProps {
  project: PrintProject;
  activePageId: string;
  onReplacePages: (nextPages: PageDocument[], replacedCount: number) => void;
  onClose: () => void;
}

export const FindReplaceModal: React.FC<FindReplaceModalProps> = ({
  project,
  activePageId,
  onReplacePages,
  onClose,
}) => {
  const [query, setQuery] = useState('');
  const [replacement, setReplacement] = useState('');
  const [matchCase, setMatchCase] = useState(false);
  const [scope, setScope] = useState<'page' | 'project'>('project');
  const [feedback, setFeedback] = useState<string | null>(null);

  const matchCount = useMemo(() => {
    if (!query) return 0;
    let total = 0;
    for (const page of project.pages) {
      if (scope === 'page' && page.id !== activePageId) continue;
      if (page.documentContent?.enabled) {
        total += countMatchesInHtml(page.documentContent.html, query, matchCase);
      }
      for (const el of page.elements) {
        if (isTextElement(el)) {
          total += countMatchesInHtml(el.html, query, matchCase);
        }
      }
    }
    return total;
  }, [project.pages, activePageId, query, matchCase, scope]);

  const executeReplace = (replaceAll: boolean) => {
    if (!query) return;
    let replaced = 0;
    let stopped = false;

    const nextPages = project.pages.map((page) => {
      if (stopped) return page;
      if (scope === 'page' && page.id !== activePageId) return page;

      let nextDoc = page.documentContent;
      if (nextDoc?.enabled && nextDoc.html) {
        const res = replaceInRichHtml(
          nextDoc.html,
          query,
          replacement,
          matchCase,
          replaceAll
        );
        if (res.count > 0) {
          nextDoc = { ...nextDoc, html: res.html };
          replaced += res.count;
          if (!replaceAll) stopped = true;
        }
      }

      const nextElements = page.elements.map((el) => {
        if (stopped || !isTextElement(el)) return el;
        const res = replaceInRichHtml(
          el.html,
          query,
          replacement,
          matchCase,
          replaceAll
        );
        if (res.count > 0) {
          replaced += res.count;
          if (!replaceAll) stopped = true;
          return { ...el, html: res.html };
        }
        return el;
      });

      return {
        ...page,
        documentContent: nextDoc,
        elements: nextElements,
      };
    });

    if (replaced > 0) {
      onReplacePages(nextPages, replaced);
      setFeedback(
        replaced === 1
          ? 'Se reemplazó 1 coincidencia.'
          : `Se reemplazaron ${replaced} coincidencias.`
      );
    } else {
      setFeedback('No se encontraron coincidencias para reemplazar.');
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/40 flex items-center justify-center p-4">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl shadow-2xl w-full max-w-md p-5 space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Search className="w-4 h-4 layco-accent-text" />
            <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
              Buscar y reemplazar texto
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar"
            className="p-1 rounded hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="space-y-3 text-xs">
          <label className="block">
            <span className="text-slate-600 dark:text-slate-300 font-medium">
              Buscar
            </span>
            <input
              type="text"
              autoFocus
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setFeedback(null);
              }}
              placeholder="Texto o frase a localizar..."
              className="mt-1 w-full h-9 px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800"
            />
          </label>

          <label className="block">
            <span className="text-slate-600 dark:text-slate-300 font-medium">
              Reemplazar con
            </span>
            <input
              type="text"
              value={replacement}
              onChange={(e) => setReplacement(e.target.value)}
              placeholder="Nuevo texto..."
              className="mt-1 w-full h-9 px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800"
            />
          </label>

          <div className="flex items-center justify-between pt-1">
            <label className="inline-flex items-center gap-1.5 cursor-pointer">
              <input
                type="checkbox"
                checked={matchCase}
                onChange={(e) => setMatchCase(e.target.checked)}
              />
              <span>Coincidir mayúsculas</span>
            </label>

            <select
              value={scope}
              onChange={(e) => setScope(e.target.value as 'page' | 'project')}
              className="h-7 px-2 rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-[11px]"
            >
              <option value="project">Todo el documento</option>
              <option value="page">Solo página actual</option>
            </select>
          </div>

          <div className="flex items-center justify-between px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-800/60 border border-slate-100 dark:border-slate-800 text-[11px]">
            <span className="text-slate-500">Coincidencias encontradas:</span>
            <span className="font-mono font-semibold text-slate-900 dark:text-white">
              {matchCount}
            </span>
          </div>

          {feedback && (
            <p className="text-[11px] text-[#1E40AF] dark:text-blue-400 font-medium">
              {feedback}
            </p>
          )}
        </div>

        <div className="flex items-center justify-end gap-2 pt-1">
          <button
            type="button"
            onClick={onClose}
            className="h-8 px-3 rounded-lg border border-slate-200 dark:border-slate-700 text-xs cursor-pointer"
          >
            Cerrar
          </button>
          <button
            type="button"
            disabled={!query || matchCount === 0}
            onClick={() => executeReplace(false)}
            className="h-8 px-3 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-xs font-medium disabled:opacity-40 cursor-pointer"
          >
            Reemplazar siguiente
          </button>
          <button
            type="button"
            disabled={!query || matchCount === 0}
            onClick={() => executeReplace(true)}
            className="h-8 px-3.5 rounded-lg layco-accent-btn text-xs font-medium inline-flex items-center gap-1.5 disabled:opacity-40 cursor-pointer"
          >
            <Replace className="w-3.5 h-3.5" />
            <span>Reemplazar todo</span>
          </button>
        </div>
      </div>
    </div>
  );
};
