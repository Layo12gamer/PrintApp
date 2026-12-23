import React, { useEffect, useMemo, useState } from 'react';
import type { User as FirebaseUser } from 'firebase/auth';
import {
  ArrowBigDown,
  ArrowBigUp,
  BookOpen,
  CheckCircle2,
  Code2,
  ExternalLink,
  Layers,
  LogIn,
  LogOut,
  Printer,
  Quote,
  Search,
  Sparkles,
  Table2,
  User,
  X,
} from 'lucide-react';
import {
  CREATOR_PROFILE,
  LAYO_SOCIAL_POSTS,
  PHILOSOPHY_PILLARS,
  PRINT_APP_LINKS,
  UX_PILLARS,
  WIKI_MODULE_MATRIX,
  WIKI_RELEASES,
  type WikiChangeCategory,
} from '../lib/changelogWikiData';
import {
  castChangelogVote,
  loadUserVotes,
  signInWithGoogle,
  signOutGoogle,
  subscribeChangelogVoteCounts,
  subscribeToAuth,
  type ChangelogVoteCounts,
  type VoteChoice,
} from '../lib/firebase';

interface ChangelogModalProps {
  onClose: () => void;
}

type CategoryFilter = 'all' | WikiChangeCategory;
type MainTab = 'app' | 'layo' | 'actualizaciones';

const LAYCO_LOGO_URL = '/assets/aistudio/laycologo_aec6c855.png';
const CREATOR_AVATAR_URL = '/assets/aistudio/image_852297c1.png';
const CREATOR_SERVICE_ART_URL = '/assets/aistudio/image_32c65b58.png';
const HERO_BANNER_URL = '/assets/aistudio/image_7d02018a.png';

const CATEGORY_LABELS: Record<WikiChangeCategory, string> = {
  added: 'Novedad',
  improved: 'Mejora',
  fixed: 'Corrección',
};

const CATEGORY_STYLES: Record<WikiChangeCategory, string> = {
  added: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
  improved: 'bg-sky-500/15 text-sky-300 border-sky-500/30',
  fixed: 'bg-amber-500/15 text-amber-300 border-amber-500/30',
};

function VoteRail({
  itemId,
  seedUpVotes,
  counts,
  userVote,
  busy,
  onVote,
  orientation = 'vertical',
}: {
  itemId: string;
  seedUpVotes: number;
  counts?: ChangelogVoteCounts;
  userVote: VoteChoice;
  busy: boolean;
  onVote: (itemId: string, vote: 1 | -1) => void;
  orientation?: 'vertical' | 'horizontal';
}) {
  const up = seedUpVotes + (counts?.upVotes ?? 0);
  const down = counts?.downVotes ?? 0;
  const score = up - down;

  return (
    <div
      className={
        orientation === 'vertical'
          ? 'flex flex-col items-center gap-0.5 pt-0.5 shrink-0 w-10 select-none'
          : 'inline-flex items-center gap-1 rounded-lg border border-[#252531] bg-[#0B0B0F] px-1.5 py-0.5 select-none'
      }
    >
      <button
        type="button"
        disabled={busy}
        onClick={() => onVote(itemId, 1)}
        title="Me gusta / Voto positivo"
        className={`p-1 rounded-lg transition cursor-pointer disabled:opacity-50 ${
          userVote === 1
            ? 'text-white shadow-sm'
            : 'text-slate-400 hover:text-white hover:bg-white/10'
        }`}
        style={
          userVote === 1
            ? { background: 'var(--layco-accent-bg, #6D28D9)' }
            : undefined
        }
      >
        <ArrowBigUp className={`w-4 h-4 ${userVote === 1 ? 'fill-current' : ''}`} />
      </button>
      <span
        className={`text-[11px] font-mono font-bold tabular-nums leading-none ${
          userVote === 1
            ? 'layco-accent-text'
            : userVote === -1
              ? 'text-rose-400'
              : 'text-slate-200'
        }`}
      >
        {score}
      </span>
      <button
        type="button"
        disabled={busy}
        onClick={() => onVote(itemId, -1)}
        title="Voto negativo"
        className={`p-1 rounded-lg transition cursor-pointer disabled:opacity-50 ${
          userVote === -1
            ? 'bg-rose-500/20 text-rose-400'
            : 'text-slate-400 hover:text-rose-300 hover:bg-white/10'
        }`}
      >
        <ArrowBigDown className={`w-4 h-4 ${userVote === -1 ? 'fill-current' : ''}`} />
      </button>
    </div>
  );
}

function FeatureDemoStrip({
  type,
}: {
  type: 'print' | 'colors' | 'grid' | 'studio';
}) {
  if (type === 'print') {
    return (
      <div className="rounded-xl bg-gradient-to-r from-[#121218] via-[#191922] to-[#0B0B0F] border border-[#252531] p-3.5 flex items-center justify-between gap-4">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-10 h-12 rounded-lg bg-white p-1.5 shadow-md shrink-0 flex flex-col justify-between">
            <div
              className="h-1.5 w-6 rounded-xs"
              style={{ background: 'var(--layco-accent-bg, #6D28D9)' }}
            />
            <div className="h-5 w-full rounded-xs bg-slate-200" />
            <div className="h-1 w-4 rounded-xs bg-slate-300" />
          </div>
          <div className="min-w-0">
            <p className="text-xs font-semibold text-white truncate">
              Lienzo directo &amp; Impresión 1:1
            </p>
            <p className="text-[11px] text-slate-400 truncate">
              Recorte directo en hoja · Texto fijo en su página · Formas sin estirarse
            </p>
          </div>
        </div>
        <div className="flex items-center gap-1.5 text-[11px] font-mono text-emerald-400 shrink-0">
          <Printer className="w-3.5 h-3.5" />
          <span>1:1</span>
        </div>
      </div>
    );
  }

  if (type === 'colors') {
    const swatches = [
      'linear-gradient(135deg,#6D28D9,#EC4899)',
      'linear-gradient(135deg,#0EA5E9,#6366F1)',
      'linear-gradient(135deg,#10B981,#06B6D4)',
      'linear-gradient(135deg,#F59E0B,#EF4444)',
      'linear-gradient(135deg,#18181B,#4C1D95)',
    ];
    return (
      <div className="rounded-xl bg-gradient-to-r from-[#121218] via-[#191922] to-[#0B0B0F] border border-[#252531] p-3.5 flex items-center justify-between gap-4 flex-wrap">
        <div className="flex items-center gap-2">
          {swatches.map((bg) => (
            <span
              key={bg}
              className="w-7 h-7 rounded-lg border border-white/15 shadow-sm"
              style={{ background: bg }}
            />
          ))}
        </div>
        <div className="text-right">
          <p className="text-xs font-semibold text-white">
            Obsidian + Degradados + Gotero
          </p>
          <p className="text-[11px] text-slate-400">
            El color de acento transforma todo el estudio
          </p>
        </div>
      </div>
    );
  }

  if (type === 'grid') {
    return (
      <div className="rounded-xl bg-gradient-to-r from-[#121218] via-[#191922] to-[#0B0B0F] border border-[#252531] p-3.5 flex items-center justify-between gap-4">
        <div className="grid grid-cols-3 gap-1 w-20 shrink-0">
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <div
              key={i}
              className="h-4 rounded-[3px] border border-[#2F2F3E]"
              style={{
                background:
                  i === 0
                    ? 'var(--layco-accent-bg, #6D28D9)'
                    : 'rgba(255,255,255,0.06)',
              }}
            />
          ))}
        </div>
        <div className="text-right min-w-0">
          <p className="text-xs font-semibold text-white">
            Tarjetas CR80 &amp; Plantillas rápidas
          </p>
          <p className="text-[11px] text-slate-400">
            Campos y fondo · Imagen sólida · Edición única o grupal
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="rounded-xl bg-gradient-to-r from-[#121218] via-[#191922] to-[#0B0B0F] border border-[#252531] p-3.5 flex items-center justify-between gap-4 flex-wrap">
      <div className="flex items-center gap-2 text-xs text-slate-200 font-medium">
        <Sparkles className="w-4 h-4 layco-accent-text shrink-0" />
        <span>Control · Automatización · Precisión · Libertad creativa</span>
      </div>
      <span className="text-[11px] font-mono text-slate-400">layCO</span>
    </div>
  );
}

export const ChangelogModal: React.FC<ChangelogModalProps> = ({ onClose }) => {
  const [activeTab, setActiveTab] = useState<MainTab>('actualizaciones');
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<CategoryFilter>('all');
  const [selectedVersion, setSelectedVersion] = useState<string>('all');
  const [showMatrix, setShowMatrix] = useState(false);

  const [user, setUser] = useState<FirebaseUser | null>(null);
  const [authLoading, setAuthLoading] = useState(false);
  const [voteCounts, setVoteCounts] = useState<Record<string, ChangelogVoteCounts>>({});
  const [userVotes, setUserVotes] = useState<Record<string, VoteChoice>>({});
  const [votingItemId, setVotingItemId] = useState<string | null>(null);
  const [statusNotice, setStatusNotice] = useState<{
    tone: 'error' | 'info';
    text: string;
  } | null>(null);

  useEffect(() => {
    const unsubAuth = subscribeToAuth((nextUser) => {
      setUser(nextUser);
      if (nextUser) {
        loadUserVotes(nextUser.uid)
          .then((loaded) => setUserVotes(loaded))
          .catch(() => {});
      } else {
        setUserVotes({});
      }
    });

    const unsubCounts = subscribeChangelogVoteCounts(
      (counts) => setVoteCounts(counts),
      () => {}
    );

    const onEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onEsc);

    return () => {
      unsubAuth();
      unsubCounts();
      window.removeEventListener('keydown', onEsc);
    };
  }, [onClose]);

  const showNotice = (text: string, tone: 'error' | 'info' = 'info') => {
    setStatusNotice({ text, tone });
    window.setTimeout(() => {
      setStatusNotice((prev) => (prev?.text === text ? null : prev));
    }, 3500);
  };

  const handleSignIn = async () => {
    setAuthLoading(true);
    try {
      await signInWithGoogle();
      showNotice('Sesión iniciada con Google. Ya puedes votar.', 'info');
    } catch {
      showNotice('No se pudo iniciar sesión con Google.', 'error');
    } finally {
      setAuthLoading(false);
    }
  };

  const handleSignOut = async () => {
    setAuthLoading(true);
    try {
      await signOutGoogle();
      showNotice('Sesión cerrada.', 'info');
    } finally {
      setAuthLoading(false);
    }
  };

  const handleVote = async (itemId: string, desiredVote: 1 | -1) => {
    if (!user) {
      showNotice('Inicia sesión con Google para guardar tu voto.', 'info');
      return;
    }
    setVotingItemId(itemId);
    try {
      const res = await castChangelogVote(itemId, desiredVote);
      setUserVotes((prev) => ({ ...prev, [itemId]: res.nextVote }));
      setVoteCounts((prev) => ({ ...prev, [itemId]: res.counts }));
    } catch {
      showNotice('No se pudo registrar tu voto en este momento.', 'error');
    } finally {
      setVotingItemId(null);
    }
  };

  const filteredReleases = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return WIKI_RELEASES.filter((rel) =>
      selectedVersion === 'all' ? true : rel.version === selectedVersion
    )
      .map((rel) => {
        const changes = rel.changes.filter((ch) => {
          if (categoryFilter !== 'all' && ch.category !== categoryFilter) {
            return false;
          }
          if (!q) return true;
          return (
            ch.title.toLowerCase().includes(q) ||
            ch.module.toLowerCase().includes(q) ||
            ch.impact.toLowerCase().includes(q) ||
            ch.mechanism.toLowerCase().includes(q)
          );
        });
        const matchesRelease =
          !q ||
          rel.version.toLowerCase().includes(q) ||
          rel.codename.toLowerCase().includes(q) ||
          rel.summary.toLowerCase().includes(q);
        return { ...rel, changes, keep: matchesRelease || changes.length > 0 };
      })
      .filter((r) => r.keep);
  }, [searchQuery, categoryFilter, selectedVersion]);

  const totalKarma = useMemo(() => {
    return LAYO_SOCIAL_POSTS.reduce((acc, p) => {
      const c = voteCounts[p.id];
      return acc + p.seedUpVotes + (c?.upVotes ?? 0) - (c?.downVotes ?? 0);
    }, 0);
  }, [voteCounts]);

  return (
    <div
      data-no-context-menu="true"
      className="fixed inset-0 z-[120] bg-black/80 backdrop-blur-md flex items-center justify-center p-2 sm:p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-6xl h-[92vh] rounded-2xl bg-[#050507] border border-[#252531] shadow-[0_32px_90px_rgba(0,0,0,0.85)] flex flex-col overflow-hidden text-slate-100">
        {/* Top Chrome Bar */}
        <div className="shrink-0 bg-[#0B0B0F] border-b border-[#252531] px-4 py-2.5 flex items-center justify-between gap-3 flex-wrap">
          <div className="flex items-center gap-3 min-w-0">
            <img
              src={LAYCO_LOGO_URL}
              alt="layCO"
              className="w-7 h-7 rounded-lg object-contain bg-white/95 p-0.5 shrink-0"
            />
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h2 className="text-sm font-bold tracking-tight text-white truncate">
                  Print App · Información y Actualizaciones
                </h2>
                <span className="hidden sm:inline-flex items-center px-2 py-0.5 rounded-md text-[10px] font-mono border layco-pill-active">
                  v7.5.1
                </span>
              </div>
              <p className="text-[11px] text-slate-400 truncate">
                La aplicación, su creador y el registro oficial de cambios
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            {/* Primary 3-Section Switcher */}
            <div className="flex items-center p-1 rounded-xl bg-[#050507] border border-[#252531]">
              <button
                type="button"
                onClick={() => setActiveTab('app')}
                className={`inline-flex items-center gap-1.5 h-7 px-3 rounded-lg text-xs font-semibold transition cursor-pointer whitespace-nowrap ${
                  activeTab === 'app'
                    ? 'layco-accent-btn shadow-xs'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>La App</span>
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('layo')}
                className={`inline-flex items-center gap-1.5 h-7 px-3 rounded-lg text-xs font-semibold transition cursor-pointer whitespace-nowrap ${
                  activeTab === 'layo'
                    ? 'layco-accent-btn shadow-xs'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                <User className="w-3.5 h-3.5" />
                <span>Sobre Layo</span>
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('actualizaciones')}
                className={`inline-flex items-center gap-1.5 h-7 px-3 rounded-lg text-xs font-semibold transition cursor-pointer whitespace-nowrap ${
                  activeTab === 'actualizaciones'
                    ? 'layco-accent-btn shadow-xs'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                <BookOpen className="w-3.5 h-3.5" />
                <span>Actualizaciones</span>
              </button>
            </div>

            {/* Google Account Auth */}
            {user ? (
              <div className="flex items-center gap-2 pl-2 pr-1.5 py-1 rounded-xl bg-[#121218] border border-[#252531]">
                {user.photoURL ? (
                  <img
                    src={user.photoURL}
                    alt={user.displayName || 'Cuenta Google'}
                    className="w-6 h-6 rounded-full object-cover border border-white/15"
                    referrerPolicy="no-referrer"
                  />
                ) : (
                  <div
                    className="w-6 h-6 rounded-full flex items-center justify-center text-[11px] font-bold text-white"
                    style={{ background: 'var(--layco-accent-bg, #6D28D9)' }}
                  >
                    {(user.displayName || user.email || 'U')[0].toUpperCase()}
                  </div>
                )}
                <span className="hidden md:inline text-[11px] font-medium text-slate-200 max-w-[110px] truncate">
                  {user.displayName || user.email}
                </span>
                <button
                  type="button"
                  disabled={authLoading}
                  onClick={() => void handleSignOut()}
                  title="Cerrar sesión"
                  className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 cursor-pointer disabled:opacity-50"
                >
                  <LogOut className="w-3.5 h-3.5" />
                </button>
              </div>
            ) : (
              <button
                type="button"
                disabled={authLoading}
                onClick={() => void handleSignIn()}
                className="inline-flex items-center gap-1.5 h-9 px-3 rounded-xl bg-[#121218] hover:bg-[#191922] border border-[#252531] text-xs font-semibold text-white transition cursor-pointer disabled:opacity-50"
              >
                <LogIn className="w-3.5 h-3.5 layco-accent-text" />
                <span className="hidden sm:inline">Entrar con Google</span>
              </button>
            )}

            <button
              type="button"
              onClick={onClose}
              className="h-9 w-9 rounded-xl bg-[#121218] hover:bg-[#191922] border border-[#252531] flex items-center justify-center text-slate-400 hover:text-white transition cursor-pointer"
              title="Cerrar (Esc)"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Transient status notice */}
        {statusNotice && (
          <div
            className={`shrink-0 px-4 py-1.5 text-xs font-medium text-center border-b ${
              statusNotice.tone === 'error'
                ? 'bg-rose-500/15 border-rose-500/30 text-rose-200'
                : 'bg-[#121218] border-[#252531] text-slate-200'
            }`}
          >
            {statusNotice.text}
          </div>
        )}

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto bg-[#050507]">
          {/* Shared Seamless Hero Banner */}
          <div className="relative h-52 sm:h-60 md:h-64 w-full overflow-hidden bg-[#050507]">
            <img
              src={HERO_BANNER_URL}
              alt="Print App Banner"
              className="absolute inset-0 w-full h-full object-cover object-center opacity-90"
              style={{
                maskImage:
                  'linear-gradient(to bottom, rgba(0,0,0,0.98) 0%, rgba(0,0,0,0.92) 60%, rgba(0,0,0,0) 100%)',
                WebkitMaskImage:
                  'linear-gradient(to bottom, rgba(0,0,0,0.98) 0%, rgba(0,0,0,0.92) 60%, rgba(0,0,0,0) 100%)',
              }}
            />
            {/* Multi-stop soft radial/linear gradient blends (no sharp cutoffs) */}
            <div
              className="absolute inset-0 pointer-events-none"
              style={{
                background:
                  'linear-gradient(to top, #050507 0%, rgba(5,5,7,0.75) 38%, rgba(5,5,7,0.18) 72%, rgba(5,5,7,0.12) 100%)',
              }}
            />
            <div
              className="absolute inset-0 pointer-events-none"
              style={{
                background:
                  'radial-gradient(ellipse at 20% 100%, var(--layco-accent-soft, rgba(109,40,217,0.28)) 0%, transparent 62%)',
              }}
            />

            <div className="relative z-10 h-full max-w-5xl mx-auto px-5 pb-6 flex flex-col justify-end">
              <div className="flex items-end justify-between gap-4 flex-wrap">
                <div className="space-y-1.5">
                  <div className="inline-flex items-center gap-2 text-[11px] font-semibold uppercase tracking-wider text-slate-200/90">
                    <Sparkles className="w-3.5 h-3.5 layco-accent-text" />
                    <span>
                      {activeTab === 'app'
                        ? 'Sobre Print App · Filosofía y arquitectura'
                        : activeTab === 'actualizaciones'
                          ? 'Registro oficial de versiones y mejoras'
                          : 'Perfil del creador · Feed layCO'}
                    </span>
                  </div>
                  <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-white drop-shadow-sm">
                    {activeTab === 'layo'
                      ? `${CREATOR_PROFILE.name} · ${CREATOR_PROFILE.brand}`
                      : activeTab === 'app'
                        ? 'Print App · Estudio layCO'
                        : 'Actualizaciones · v7.5.1'}
                  </h1>
                  <p className="text-xs sm:text-sm text-slate-300 max-w-2xl">
                    {activeTab === 'layo'
                      ? CREATOR_PROFILE.role
                      : activeTab === 'app'
                        ? 'Todo lo necesario para diseñar, redactar, ajustar al milímetro e imprimir desde una sola aplicación.'
                        : 'Consulta cada mejora, corrección y función incorporada en Print App, y vota por tus favoritas.'}
                  </p>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <a
                    href={PRINT_APP_LINKS.repo}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-xl bg-[#0B0B0F]/85 hover:bg-[#191922] border border-[#252531] text-xs font-semibold text-white backdrop-blur-md transition"
                  >
                    <Code2 className="w-3.5 h-3.5" />
                    <span>GitHub</span>
                    <ExternalLink className="w-3 h-3 text-slate-400" />
                  </a>
                  <a
                    href={PRINT_APP_LINKS.releases}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-xl layco-accent-btn text-xs font-semibold shadow-md transition hover:brightness-110"
                  >
                    <span>Releases escritorio</span>
                    <ExternalLink className="w-3 h-3" />
                  </a>
                </div>
              </div>
            </div>
          </div>

          {/* TAB 1: LA APP */}
          {activeTab === 'app' && (
            <div className="max-w-5xl mx-auto px-5 pb-12 space-y-8 -mt-1">
              {/* Origin Quote & Philosophy Strip */}
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
                <div className="lg:col-span-2 rounded-2xl bg-gradient-to-br from-[#0B0B0F] via-[#121218] to-[#0B0B0F] border border-[#252531] p-5 space-y-3">
                  <div className="flex items-center gap-2 text-xs font-semibold layco-accent-text uppercase tracking-wider">
                    <Quote className="w-3.5 h-3.5" />
                    <span>Origen del proyecto</span>
                  </div>
                  <p className="text-base sm:text-lg font-medium text-white leading-relaxed">
                    «{CREATOR_PROFILE.quoteMain}»
                  </p>
                  <p className="text-xs text-slate-400 leading-relaxed">
                    Print App (layCO) evoluciona como aplicación web y de escritorio para
                    ofrecer edición de documentos, acomodo milimétrico de imágenes, plantillas
                    listas e impresión fiel en un único espacio. Para consultar el estado de
                    la versión de escritorio para Windows, visita{' '}
                    <a
                      href={PRINT_APP_LINKS.releases}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="underline layco-accent-text hover:brightness-125"
                    >
                      GitHub Releases
                    </a>
                    .
                  </p>
                </div>

                {/* Blended layCO brand card */}
                <div className="rounded-2xl bg-gradient-to-br from-[#0B0B0F] to-[#121218] border border-[#252531] p-5 flex flex-col items-center justify-center text-center relative overflow-hidden">
                  <div
                    className="absolute inset-0 pointer-events-none opacity-60"
                    style={{
                      background:
                        'radial-gradient(circle at 50% 35%, var(--layco-accent-soft, rgba(109,40,217,0.3)), transparent 70%)',
                    }}
                  />
                  <div className="relative z-10 flex flex-col items-center gap-3">
                    <div
                      className="w-24 h-24 rounded-2xl bg-white/95 p-2 shadow-xl flex items-center justify-center"
                      style={{
                        maskImage:
                          'radial-gradient(circle, rgba(0,0,0,1) 62%, rgba(0,0,0,0.88) 100%)',
                      }}
                    >
                      <img
                        src={LAYCO_LOGO_URL}
                        alt="layCO Logo"
                        className="w-full h-full object-contain"
                      />
                    </div>
                    <div>
                      <p className="text-sm font-bold text-white">Ecosistema layCO</p>
                      <p className="text-[11px] text-slate-400 mt-0.5">
                        «{CREATOR_PROFILE.quoteIdeas}»
                      </p>
                    </div>
                  </div>
                </div>
              </div>

              {/* 4 Philosophy Pillars & 3 UX Pillars */}
              <div className="space-y-4">
                <div className="flex items-center gap-2">
                  <Layers className="w-4 h-4 layco-accent-text" />
                  <h3 className="text-sm font-bold text-white">
                    Pilares de filosofía y experiencia de uso
                  </h3>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                  {PHILOSOPHY_PILLARS.map((pillar) => (
                    <div
                      key={pillar.title}
                      className="rounded-xl bg-[#0B0B0F] border border-[#252531] hover:border-[var(--layco-accent-border,#6D28D9)] transition p-4 space-y-1.5"
                    >
                      <p className="text-xs font-bold text-white">{pillar.title}</p>
                      <p className="text-[11px] text-slate-400 leading-relaxed">
                        {pillar.description}
                      </p>
                    </div>
                  ))}
                </div>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  {UX_PILLARS.map((pillar) => (
                    <div
                      key={pillar.title}
                      className="rounded-xl bg-gradient-to-br from-[#121218] to-[#0B0B0F] border border-[#252531] p-4 space-y-1"
                    >
                      <div className="flex items-center gap-2">
                        <CheckCircle2 className="w-3.5 h-3.5 layco-accent-text shrink-0" />
                        <p className="text-xs font-bold text-white">{pillar.title}</p>
                      </div>
                      <p className="text-[11px] text-slate-400 leading-relaxed">
                        {pillar.description}
                      </p>
                    </div>
                  ))}
                </div>
              </div>

              <div className="rounded-2xl bg-[#0B0B0F] border border-[#252531] p-5 flex items-center justify-between gap-4 flex-wrap">
                <div className="space-y-1">
                  <p className="text-sm font-bold text-white">
                    Explora el historial completo de mejoras
                  </p>
                  <p className="text-xs text-slate-400">
                    Versión actual: <strong className="text-white font-mono">v7.5.1</strong> · Todos tus proyectos se guardan localmente en tu equipo.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveTab('actualizaciones')}
                  className="h-9 px-4 rounded-xl layco-accent-btn text-xs font-semibold cursor-pointer"
                >
                  Ver Actualizaciones
                </button>
              </div>
            </div>
          )}

          {/* TAB 3: ACTUALIZACIONES */}
          {activeTab === 'actualizaciones' && (
            <div className="max-w-5xl mx-auto px-5 pb-12 space-y-6 -mt-1">
              {/* Filter & Search Bar for Wiki Releases */}
              <div className="rounded-2xl bg-[#0B0B0F] border border-[#252531] p-3 flex flex-wrap items-center justify-between gap-2.5">
                <div className="relative flex-1 min-w-[200px]">
                  <Search className="w-3.5 h-3.5 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Buscar en la wiki (ej. recorte, color, impresión, tarjetas)..."
                    className="w-full h-9 pl-9 pr-3 rounded-xl bg-[#050507] border border-[#252531] text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-[var(--layco-accent,#6D28D9)]"
                  />
                </div>

                <div className="flex items-center gap-1.5 flex-wrap">
                  {(['all', 'added', 'improved', 'fixed'] as CategoryFilter[]).map(
                    (cat) => (
                      <button
                        key={cat}
                        type="button"
                        onClick={() => setCategoryFilter(cat)}
                        className={`h-8 px-2.5 rounded-lg text-[11px] font-semibold border transition cursor-pointer ${
                          categoryFilter === cat
                            ? 'layco-pill-active'
                            : 'bg-[#121218] border-[#252531] text-slate-400 hover:text-white'
                        }`}
                      >
                        {cat === 'all' ? 'Todo' : CATEGORY_LABELS[cat]}
                      </button>
                    )
                  )}

                  <select
                    value={selectedVersion}
                    onChange={(e) => setSelectedVersion(e.target.value)}
                    className="h-8 px-2.5 rounded-lg bg-[#121218] border border-[#252531] text-[11px] text-slate-200 focus:outline-none cursor-pointer"
                  >
                    <option value="all">Todas las versiones</option>
                    {WIKI_RELEASES.map((r) => (
                      <option key={r.version} value={r.version}>
                        v{r.version}
                      </option>
                    ))}
                  </select>

                  <button
                    type="button"
                    onClick={() => setShowMatrix((v) => !v)}
                    className={`inline-flex items-center gap-1.5 h-8 px-2.5 rounded-lg text-[11px] font-semibold border transition cursor-pointer ${
                      showMatrix
                        ? 'layco-pill-active'
                        : 'bg-[#121218] border-[#252531] text-slate-300 hover:text-white'
                    }`}
                  >
                    <Table2 className="w-3.5 h-3.5" />
                    <span>Comparativa</span>
                  </button>
                </div>
              </div>

              {/* Optional Module Comparison Matrix */}
              {showMatrix && (
                <div className="rounded-2xl bg-[#0B0B0F] border border-[#252531] overflow-hidden">
                  <div className="px-4 py-3 border-b border-[#252531] flex items-center justify-between">
                    <h4 className="text-xs font-bold text-white">
                      Matriz histórica de evolución por módulo
                    </h4>
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead className="bg-[#121218] text-slate-400">
                        <tr>
                          <th className="px-4 py-2.5 font-semibold">Módulo</th>
                          <th className="px-4 py-2.5 font-semibold">v3.0</th>
                          <th className="px-4 py-2.5 font-semibold">v4.0</th>
                          <th className="px-4 py-2.5 font-semibold">v4.5</th>
                          <th className="px-4 py-2.5 font-semibold">v5.5+</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#252531]/70">
                        {WIKI_MODULE_MATRIX.map((row) => (
                          <tr key={row.module} className="hover:bg-white/[0.02]">
                            <td className="px-4 py-2.5 font-semibold text-white whitespace-nowrap">
                              {row.module}
                            </td>
                            <td className="px-4 py-2.5 text-slate-400">{row.v30}</td>
                            <td className="px-4 py-2.5 text-slate-400">{row.v40}</td>
                            <td className="px-4 py-2.5 text-slate-300">{row.v45}</td>
                            <td className="px-4 py-2.5 text-slate-200">{row.v55}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {/* Wiki Release Post Cards */}
              <div className="space-y-4">
                {filteredReleases.map((rel) => {
                  const releaseVoteId = `release-${rel.version.replace(/[^a-zA-Z0-9.-]/g, '-')}`;
                  const baseVotes =
                    rel.version === '7.5.1'
                      ? 214
                      : rel.version === '7.0.0'
                        ? 192
                        : rel.version === '6.5.0'
                          ? 168
                          : 64;
                  return (
                    <article
                      key={rel.version}
                      className="rounded-2xl bg-[#0B0B0F] border border-[#252531] p-5 space-y-4"
                    >
                      <div className="flex items-start justify-between gap-4 flex-wrap">
                        <div className="space-y-1">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="text-sm font-mono font-bold text-white">
                              v{rel.version}
                            </span>
                            <span className="text-xs font-semibold layco-accent-text">
                              {rel.codename}
                            </span>
                            <span className="text-[11px] text-slate-500 font-mono">
                              · {rel.date}
                            </span>
                            <span
                              className={`px-2 py-0.5 rounded-md text-[10px] font-semibold border ${
                                rel.status === 'Actual'
                                  ? 'layco-pill-active'
                                  : 'bg-[#121218] border-[#252531] text-slate-400'
                              }`}
                            >
                              {rel.status}
                            </span>
                          </div>
                          <p className="text-xs sm:text-sm text-slate-300 leading-relaxed max-w-3xl">
                            {rel.summary}
                          </p>
                        </div>

                        <VoteRail
                          itemId={releaseVoteId}
                          seedUpVotes={baseVotes}
                          counts={voteCounts[releaseVoteId]}
                          userVote={userVotes[releaseVoteId] ?? 0}
                          busy={votingItemId === releaseVoteId}
                          onVote={(id, v) => void handleVote(id, v)}
                          orientation="horizontal"
                        />
                      </div>

                      {rel.changes.length > 0 && (
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-1">
                          {rel.changes.map((ch, idx) => (
                            <div
                              key={`${rel.version}-${idx}`}
                              className="rounded-xl bg-[#121218] border border-[#252531]/90 p-3.5 space-y-1.5"
                            >
                              <div className="flex items-center gap-2 flex-wrap">
                                <span
                                  className={`px-2 py-0.5 rounded-md text-[10px] font-semibold border ${CATEGORY_STYLES[ch.category]}`}
                                >
                                  {CATEGORY_LABELS[ch.category]}
                                </span>
                                <span className="text-[10px] font-mono text-slate-400">
                                  {ch.module}
                                </span>
                              </div>
                              <p className="text-xs font-semibold text-white">{ch.title}</p>
                              <p className="text-[11px] text-slate-400 leading-relaxed">
                                {ch.impact}
                              </p>
                            </div>
                          ))}
                        </div>
                      )}
                    </article>
                  );
                })}
                {filteredReleases.length === 0 && (
                  <div className="rounded-2xl bg-[#0B0B0F] border border-[#252531] p-8 text-center text-xs text-slate-400">
                    No se encontraron resultados para «{searchQuery}».
                  </div>
                )}
              </div>
            </div>
          )}

          {/* TAB 2: SOBRE LAYO (X + Reddit Social Profile Feed, Votes Only — ZERO Comments) */}
          {activeTab === 'layo' && (
            <div className="max-w-5xl mx-auto px-5 pb-12 -mt-1">
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
                {/* Left Sidebar: X/Reddit Creator Profile Card */}
                <aside className="lg:col-span-4 space-y-4 lg:sticky lg:top-4">
                  <div className="rounded-2xl bg-[#0B0B0F] border border-[#252531] overflow-hidden">
                    {/* Blended Top Backdrop with Service Art */}
                    <div className="relative h-28 bg-[#121218] overflow-hidden">
                      <img
                        src={CREATOR_SERVICE_ART_URL}
                        alt="LAYO a tu servicio cuando quieras"
                        className="absolute inset-0 w-full h-full object-cover object-center opacity-85"
                        style={{
                          maskImage:
                            'linear-gradient(to bottom, rgba(0,0,0,0.95) 20%, rgba(0,0,0,0) 100%)',
                          WebkitMaskImage:
                            'linear-gradient(to bottom, rgba(0,0,0,0.95) 20%, rgba(0,0,0,0) 100%)',
                        }}
                      />
                      <div
                        className="absolute inset-0 pointer-events-none"
                        style={{
                          background:
                            'linear-gradient(to top, #0B0B0F 0%, rgba(11,11,15,0.2) 70%, transparent 100%)',
                        }}
                      />
                    </div>

                    <div className="px-4 pb-4 -mt-10 relative z-10 space-y-3">
                      <div className="flex items-end justify-between gap-2">
                        <div className="w-20 h-20 rounded-2xl bg-white p-0.5 shadow-xl border-2 border-[#0B0B0F] overflow-hidden shrink-0">
                          <img
                            src={CREATOR_AVATAR_URL}
                            alt="layo avatar"
                            className="w-full h-full object-cover rounded-[14px]"
                          />
                        </div>
                        <span className="px-2.5 py-1 rounded-lg text-[10px] font-semibold border layco-pill-active">
                          Fundador · {CREATOR_PROFILE.age} años
                        </span>
                      </div>

                      <div>
                        <div className="flex items-center gap-1.5">
                          <h3 className="text-base font-extrabold text-white">
                            {CREATOR_PROFILE.name}
                          </h3>
                          <span className="text-[11px] font-mono layco-accent-text">
                            {CREATOR_PROFILE.brand}
                          </span>
                        </div>
                        <p className="text-[11px] font-mono text-slate-400">
                          {CREATOR_PROFILE.handle} · {CREATOR_PROFILE.redditHandle}
                        </p>
                      </div>

                      <p className="text-xs text-slate-300 leading-relaxed">
                        {CREATOR_PROFILE.bio}
                      </p>

                      {/* Karma & Posts stats (Votes only, zero comments) */}
                      <div className="grid grid-cols-2 gap-2 pt-1">
                        <div className="rounded-xl bg-[#121218] border border-[#252531] px-3 py-2">
                          <p className="text-sm font-mono font-bold text-white tabular-nums">
                            {totalKarma}
                          </p>
                          <p className="text-[10px] text-slate-400">Votos acumulados</p>
                        </div>
                        <div className="rounded-xl bg-[#121218] border border-[#252531] px-3 py-2">
                          <p className="text-sm font-mono font-bold text-white tabular-nums">
                            {LAYO_SOCIAL_POSTS.length}
                          </p>
                          <p className="text-[10px] text-slate-400">Publicaciones</p>
                        </div>
                      </div>

                      {/* Quotes */}
                      <div className="space-y-2 pt-1 border-t border-[#252531]">
                        <p className="text-[11px] italic text-slate-300 leading-relaxed">
                          «{CREATOR_PROFILE.quoteLearning}»
                        </p>
                        <p className="text-[11px] italic text-slate-400 leading-relaxed">
                          «{CREATOR_PROFILE.quoteIdeas}»
                        </p>
                      </div>

                      {/* Direct GitHub CTA */}
                      <div className="pt-2 flex flex-col gap-2">
                        <a
                          href={PRINT_APP_LINKS.repo}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="w-full h-9 rounded-xl bg-[#121218] hover:bg-[#191922] border border-[#252531] text-xs font-semibold text-white flex items-center justify-center gap-2 transition"
                        >
                          <Code2 className="w-3.5 h-3.5" />
                          <span>Repositorio GitHub</span>
                          <ExternalLink className="w-3 h-3 text-slate-400" />
                        </a>
                        <a
                          href={PRINT_APP_LINKS.releases}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="w-full h-9 rounded-xl layco-accent-btn text-xs font-semibold flex items-center justify-center gap-2 transition hover:brightness-110"
                        >
                          <span>Versiones de escritorio</span>
                          <ExternalLink className="w-3 h-3" />
                        </a>
                      </div>
                    </div>
                  </div>
                </aside>

                {/* Right Feed: Reddit/X Upvotable Posts (Strictly Likes/Votes Only) */}
                <section className="lg:col-span-8 space-y-3">
                  {!user && (
                    <div className="rounded-xl bg-[#121218] border border-[#252531] px-4 py-2.5 flex items-center justify-between gap-3 flex-wrap">
                      <p className="text-xs text-slate-300">
                        Inicia sesión con tu cuenta de Google para votar en cada publicación y guardar tu voto.
                      </p>
                      <button
                        type="button"
                        disabled={authLoading}
                        onClick={() => void handleSignIn()}
                        className="inline-flex items-center gap-1.5 h-8 px-3 rounded-lg layco-accent-btn text-xs font-semibold cursor-pointer disabled:opacity-50"
                      >
                        <LogIn className="w-3.5 h-3.5" />
                        <span>Entrar con Google</span>
                      </button>
                    </div>
                  )}

                  {LAYO_SOCIAL_POSTS.map((post) => (
                    <article
                      key={post.id}
                      className="rounded-2xl bg-[#0B0B0F] border border-[#252531] hover:border-[#343446] transition p-4 flex gap-3.5"
                    >
                      <VoteRail
                        itemId={post.id}
                        seedUpVotes={post.seedUpVotes}
                        counts={voteCounts[post.id]}
                        userVote={userVotes[post.id] ?? 0}
                        busy={votingItemId === post.id}
                        onVote={(id, v) => void handleVote(id, v)}
                        orientation="vertical"
                      />

                      <div className="flex-1 min-w-0 space-y-2.5">
                        {/* Author Header */}
                        <div className="flex items-center justify-between gap-2 flex-wrap">
                          <div className="flex items-center gap-2 min-w-0">
                            <img
                              src={CREATOR_AVATAR_URL}
                              alt="layo"
                              className="w-6 h-6 rounded-full object-cover bg-white border border-white/15 shrink-0"
                            />
                            <span className="text-xs font-bold text-white">
                              {CREATOR_PROFILE.name}
                            </span>
                            <span className="text-[11px] font-mono text-slate-400">
                              {CREATOR_PROFILE.handle} · {post.date}
                            </span>
                          </div>
                          <span className="px-2 py-0.5 rounded-md text-[10px] font-semibold border bg-[#121218] border-[#252531] text-slate-300">
                            {post.tag}
                          </span>
                        </div>

                        <h4 className="text-sm sm:text-base font-bold text-white leading-snug">
                          {post.title}
                        </h4>
                        <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
                          {post.body}
                        </p>

                        {post.quote && (
                          <blockquote className="rounded-xl bg-[#121218] border-l-2 border-[var(--layco-accent,#6D28D9)] px-3.5 py-2.5 text-xs italic text-slate-200">
                            «{post.quote}»
                          </blockquote>
                        )}

                        {post.hasServiceArt && (
                          <div className="relative rounded-2xl overflow-hidden bg-white/95 p-2 border border-[#252531]">
                            <img
                              src={CREATOR_SERVICE_ART_URL}
                              alt="LAYO a tu servicio cuando quieras"
                              className="w-full max-h-64 object-contain mx-auto"
                              style={{
                                maskImage:
                                  'radial-gradient(ellipse at center, rgba(0,0,0,1) 66%, rgba(0,0,0,0.88) 100%)',
                                WebkitMaskImage:
                                  'radial-gradient(ellipse at center, rgba(0,0,0,1) 66%, rgba(0,0,0,0.88) 100%)',
                              }}
                            />
                            <div
                              className="absolute inset-0 pointer-events-none"
                              style={{
                                background:
                                  'linear-gradient(to top, rgba(11,11,15,0.28) 0%, transparent 32%)',
                              }}
                            />
                          </div>
                        )}

                        {post.hasLogo && (
                          <div className="rounded-2xl bg-gradient-to-r from-[#121218] via-[#191922] to-[#121218] border border-[#252531] p-4 flex items-center justify-between gap-4 flex-wrap">
                            <div className="flex items-center gap-3.5">
                              <div className="w-16 h-16 rounded-2xl bg-white p-1.5 shadow-lg shrink-0">
                                <img
                                  src={LAYCO_LOGO_URL}
                                  alt="layCO"
                                  className="w-full h-full object-contain"
                                />
                              </div>
                              <div>
                                <p className="text-sm font-bold text-white">
                                  Print App · GitHub Oficial
                                </p>
                                <p className="text-xs text-slate-400">
                                  Web y evolución de escritorio para Windows
                                </p>
                              </div>
                            </div>
                            {post.hasGitHubCta && (
                              <a
                                href={PRINT_APP_LINKS.releases}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-xl layco-accent-btn text-xs font-semibold transition hover:brightness-110"
                              >
                                <span>Ir a Releases</span>
                                <ExternalLink className="w-3.5 h-3.5" />
                              </a>
                            )}
                          </div>
                        )}

                        {post.demoType && <FeatureDemoStrip type={post.demoType} />}
                      </div>
                    </article>
                  ))}
                </section>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
