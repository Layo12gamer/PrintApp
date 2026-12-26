import React, { useState } from 'react';
import {
  Bot,
  CheckCircle2,
  Loader2,
  MessageSquare,
  Send,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import type { DocumentComment } from '../types/print';

interface DocumentCommentsOverlayProps {
  comments: DocumentComment[];
  activeCommentId: string | null;
  accentColor: string;
  onSelectComment: (commentId: string | null) => void;
  onReplyComment: (commentId: string, text: string) => void;
  onAskAiOpinion: (commentId: string) => Promise<void> | void;
  onToggleResolved: (commentId: string) => void;
  onDeleteComment: (commentId: string) => void;
}

const KIND_BADGE: Record<DocumentComment['kind'], { label: string; bg: string; text: string }> = {
  note: { label: 'Comentario', bg: '#EDE9FE', text: '#5B21B6' },
  source: { label: 'La IA sacó info de aquí', bg: '#DBEAFE', text: '#1E40AF' },
  suggestion: { label: 'Podría quedar mejor', bg: '#FEF3C7', text: '#92400E' },
  opinion: { label: 'Opinión IA', bg: '#F3E8FF', text: '#6B21A8' },
  praise: { label: 'Destacado', bg: '#D1FAE5', text: '#065F46' },
  revision: { label: 'Vale revisar', bg: '#FEE2E2', text: '#991B1B' },
  'applied-edit': { label: 'Cambio aplicado', bg: '#E0E7FF', text: '#3730A3' },
};

export const DocumentCommentsOverlay: React.FC<DocumentCommentsOverlayProps> = ({
  comments,
  activeCommentId,
  accentColor,
  onSelectComment,
  onReplyComment,
  onAskAiOpinion,
  onToggleResolved,
  onDeleteComment,
}) => {
  const [replyText, setReplyText] = useState('');
  const [askingAiId, setAskingAiId] = useState<string | null>(null);

  if (!comments || comments.length === 0) return null;

  const visibleComments = comments.filter((c) => !c.resolved || c.id === activeCommentId);
  if (visibleComments.length === 0) return null;

  const activeComment = visibleComments.find((c) => c.id === activeCommentId) ?? null;

  const handleAskAi = async (commentId: string) => {
    setAskingAiId(commentId);
    try {
      await onAskAiOpinion(commentId);
    } finally {
      setAskingAiId(null);
    }
  };

  return (
    <div className="pointer-events-none absolute top-0 left-full ml-2 h-full w-10 z-30">
      {visibleComments.map((c, idx) => {
        const yPct = Math.max(
          4,
          Math.min(88, typeof c.anchorYR === 'number' ? c.anchorYR * 100 : 8 + idx * 11)
        );
        const isActive = c.id === activeCommentId;
        const badge = KIND_BADGE[c.kind] ?? KIND_BADGE.note;

        return (
          <button
            key={c.id}
            type="button"
            title={c.actionLabel || badge.label}
            onClick={(e) => {
              e.stopPropagation();
              onSelectComment(isActive ? null : c.id);
            }}
            style={{
              top: `${yPct}%`,
              backgroundColor: isActive ? accentColor : badge.bg,
              color: isActive ? '#FFFFFF' : badge.text,
              borderColor: isActive ? accentColor : `${badge.text}44`,
            }}
            className={`pointer-events-auto absolute left-0 -translate-y-1/2 w-8 h-8 rounded-full border shadow-md flex items-center justify-center transition-transform cursor-pointer hover:scale-110 ${
              isActive ? 'scale-110 ring-2 ring-white/80' : ''
            }`}
          >
            {c.author === 'ai' ? (
              <Sparkles className="w-3.5 h-3.5" />
            ) : (
              <MessageSquare className="w-3.5 h-3.5" />
            )}
            {c.messages.length > 1 && (
              <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-slate-900 text-white text-[9px] font-bold flex items-center justify-center">
                {c.messages.length}
              </span>
            )}
          </button>
        );
      })}

      {/* Open Floating Thread Popover */}
      {activeComment && (
        <div
          onClick={(e) => e.stopPropagation()}
          onMouseDown={(e) => e.stopPropagation()}
          style={{
            top: `${Math.max(
              4,
              Math.min(
                62,
                typeof activeComment.anchorYR === 'number'
                  ? activeComment.anchorYR * 100
                  : 12
              )
            )}%`,
          }}
          className="pointer-events-auto absolute left-10 w-[280px] rounded-2xl border border-[var(--layco-border)] layco-panel shadow-2xl overflow-hidden flex flex-col max-h-[340px]"
        >
          <div className="px-3 py-2 border-b border-[var(--layco-border)] layco-header-grad flex items-center justify-between gap-2">
            <span
              className="text-[10px] font-bold px-2 py-0.5 rounded-full truncate"
              style={{
                backgroundColor: (KIND_BADGE[activeComment.kind] ?? KIND_BADGE.note).bg,
                color: (KIND_BADGE[activeComment.kind] ?? KIND_BADGE.note).text,
              }}
            >
              {activeComment.actionLabel || (KIND_BADGE[activeComment.kind] ?? KIND_BADGE.note).label}
            </span>
            <div className="flex items-center gap-0.5 shrink-0">
              <button
                type="button"
                title={activeComment.resolved ? 'Reabrir' : 'Marcar resuelto'}
                onClick={() => onToggleResolved(activeComment.id)}
                className="p-1 rounded hover:bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 cursor-pointer"
              >
                <CheckCircle2 className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                title="Eliminar comentario"
                onClick={() => onDeleteComment(activeComment.id)}
                className="p-1 rounded hover:bg-red-500/15 text-red-500 cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => onSelectComment(null)}
                className="p-1 rounded text-slate-400 hover:text-slate-700 dark:hover:text-white cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {activeComment.quote && (
            <div className="px-3 py-1.5 bg-amber-50/70 dark:bg-amber-950/20 border-b border-[var(--layco-border)] text-[10px] italic text-amber-900 dark:text-amber-200 line-clamp-2">
              «{activeComment.quote}»
            </div>
          )}

          <div className="flex-1 overflow-y-auto p-2.5 space-y-2 select-text">
            {activeComment.messages.map((m) => (
              <div
                key={m.id}
                className={`rounded-xl px-2.5 py-1.5 text-[11px] leading-relaxed ${
                  m.author === 'ai'
                    ? 'bg-violet-50 dark:bg-violet-950/30 border border-violet-200/70 dark:border-violet-800/40 text-slate-800 dark:text-zinc-100'
                    : 'bg-slate-100 dark:bg-[#171722] text-slate-800 dark:text-zinc-100'
                }`}
              >
                <div className="flex items-center gap-1 text-[9px] font-bold mb-0.5 text-slate-500 dark:text-zinc-400">
                  {m.author === 'ai' && <Bot className="w-2.5 h-2.5 layco-accent-text" />}
                  <span>{m.authorName}</span>
                  {m.actionTag && (
                    <span className="ml-auto text-[8px] layco-accent-text">{m.actionTag}</span>
                  )}
                </div>
                <p>{m.text}</p>
              </div>
            ))}
          </div>

          <div className="p-2 border-t border-[var(--layco-border)] space-y-1.5">
            <button
              type="button"
              disabled={askingAiId === activeComment.id}
              onClick={() => void handleAskAi(activeComment.id)}
              className="w-full h-6 rounded-lg border border-[var(--layco-accent-border)] bg-[var(--layco-accent-soft)] text-[10px] font-semibold layco-accent-text inline-flex items-center justify-center gap-1 cursor-pointer disabled:opacity-50"
            >
              {askingAiId === activeComment.id ? (
                <Loader2 className="w-3 h-3 animate-spin" />
              ) : (
                <Sparkles className="w-3 h-3" />
              )}
              <span>Pedir opinión a la IA</span>
            </button>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!replyText.trim()) return;
                onReplyComment(activeComment.id, replyText.trim());
                setReplyText('');
              }}
              className="flex items-center gap-1"
            >
              <input
                type="text"
                value={replyText}
                onChange={(e) => setReplyText(e.target.value)}
                placeholder="Responder en este hilo..."
                className="flex-1 h-7 rounded-lg border border-[var(--layco-border)] bg-white dark:bg-[#12121A] px-2 text-[11px] text-slate-900 dark:text-white focus:outline-none focus:border-[var(--layco-accent)]"
              />
              <button
                type="submit"
                disabled={!replyText.trim()}
                className="h-7 w-7 rounded-lg text-white flex items-center justify-center shrink-0 cursor-pointer disabled:opacity-40"
                style={{ backgroundColor: accentColor }}
              >
                <Send className="w-3 h-3" />
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
