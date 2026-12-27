import { useEffect, useState } from 'react';
import {
  ArrowLeft,
  ChevronRight,
  CloudUpload,
  GripVertical,
  Lock,
  LogOut,
  Plus,
  ShieldCheck,
  Star,
  Trash2,
} from 'lucide-react';
import {
  supabase,
  saveLivePortfolio,
  uploadPortfolioMedia,
} from '../lib/supabase';
import {
  clearAuthGuard,
  clearLegacyLocalAuthTokens,
  readAuthGuard,
  recordAuthFailure,
  validateStrongPassword,
} from '../lib/security';
import {
  HEADING_FONTS,
  THEMES,
  type HeadingFontOption,
  type ThemeDefinition,
} from '../data/themes';
import type { PortfolioContent, VideoBlockSpan } from '../types/portfolio';
import type { MatMode } from './CuttingMatBackground';
import { AdminCopyTab } from './AdminCopyTab';
import { AdminVisitorsTab } from './AdminVisitorsTab';
import { AdminBoardPreview } from './AdminBoardPreview';
import { CommaListInput } from './CommaListInput';
import { ensureOwnerDeviceExcludedOnAuth } from '../lib/visitorTracker';
import { VIDEO_BLOCK_SIZES, getVideoSpanMeta } from '../data/videoLayoutSizes';
import { useDragReorder } from '../lib/useDragReorder';

interface AdminPanelProps {
  content: PortfolioContent;
  onUpdateContent: (next: PortfolioContent) => void;
  activeTheme: ThemeDefinition;
  onSelectTheme: (t: ThemeDefinition) => void;
  activeFont: HeadingFontOption;
  onSelectFont: (f: HeadingFontOption) => void;
  matMode: MatMode;
  onSetMatMode: (m: MatMode) => void;
  onClose: () => void;
}

type AdminTab =
  | 'videos'
  | 'copy'
  | 'profile'
  | 'appearance'
  | 'models'
  | 'projects'
  | 'skills'
  | 'timeline'
  | 'visitors'
  | 'security'
  | 'visibility';

const lineInputClass =
  'w-full border-b bg-transparent py-2 text-sm outline-none transition-colors focus:border-[var(--accent)] placeholder:opacity-35';

function SwitchToggle({ enabled }: { enabled: boolean }) {
  return (
    <span
      className="relative inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors"
      style={{
        backgroundColor: enabled ? 'var(--accent)' : 'rgba(255,255,255,0.14)',
      }}
    >
      <span
        className={`inline-block h-3.5 w-3.5 transform rounded-full transition-transform ${
          enabled ? 'translate-x-4.5' : 'translate-x-1'
        }`}
        style={{ backgroundColor: enabled ? 'var(--accent-text)' : '#fff' }}
      />
    </span>
  );
}

export function AdminPanel({
  content,
  onUpdateContent,
  activeTheme,
  onSelectTheme,
  activeFont,
  onSelectFont,
  matMode,
  onSetMatMode,
  onClose,
}: AdminPanelProps) {
  const [userEmail, setUserEmail] = useState<string | null>(null);
  const [authChecking, setAuthChecking] = useState(true);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [authError, setAuthError] = useState('');
  const [tab, setTab] = useState<AdminTab>('videos');
  const [expandedRow, setExpandedRow] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState('');
  const [uploading, setUploading] = useState(false);
  const [lockSeconds, setLockSeconds] = useState(() => {
    const { lockedUntil } = readAuthGuard();
    return lockedUntil > Date.now() ? Math.ceil((lockedUntil - Date.now()) / 1000) : 0;
  });
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [pwStatus, setPwStatus] = useState<{ type: 'ok' | 'err'; msg: string } | null>(null);
  const [updatingPw, setUpdatingPw] = useState(false);

  useEffect(() => {
    clearLegacyLocalAuthTokens();
    supabase.auth.getSession().then(({ data }) => {
      const em = data.session?.user?.email || null;
      if (em) ensureOwnerDeviceExcludedOnAuth();
      setUserEmail(em);
      setAuthChecking(false);
    });

    const { data: sub } = supabase.auth.onAuthStateChange((event, session) => {
      const em = session?.user?.email || null;
      if (em) ensureOwnerDeviceExcludedOnAuth(event === 'SIGNED_IN');
      setUserEmail(em);
    });
    return () => {
      sub.subscription.unsubscribe();
    };
  }, []);

  // Live countdown ticker during brute-force cooldown
  useEffect(() => {
    if (lockSeconds <= 0) return;
    const t = window.setInterval(() => {
      const { lockedUntil } = readAuthGuard();
      const left = lockedUntil > Date.now() ? Math.ceil((lockedUntil - Date.now()) / 1000) : 0;
      setLockSeconds(left);
    }, 1000);
    return () => window.clearInterval(t);
  }, [lockSeconds]);

  // Auto-lock Admin session after 20 minutes of inactivity
  useEffect(() => {
    if (!userEmail) return;
    let idleTimer = 0;
    const resetIdle = () => {
      window.clearTimeout(idleTimer);
      idleTimer = window.setTimeout(() => {
        supabase.auth.signOut().catch(() => {});
        setUserEmail(null);
      }, 20 * 60 * 1000);
    };
    resetIdle();
    const events = ['mousemove', 'keydown', 'click', 'scroll', 'touchstart'];
    events.forEach((ev) => window.addEventListener(ev, resetIdle, { passive: true }));
    return () => {
      window.clearTimeout(idleTimer);
      events.forEach((ev) => window.removeEventListener(ev, resetIdle));
    };
  }, [userEmail]);

  const showToast = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast(''), 3000);
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');
    const guard = readAuthGuard();
    if (guard.lockedUntil > Date.now()) {
      const secs = Math.ceil((guard.lockedUntil - Date.now()) / 1000);
      setLockSeconds(secs);
      setAuthError(`Too many failed attempts. Try again in ${secs}s.`);
      return;
    }

    const { data, error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
    if (error) {
      const nextGuard = recordAuthFailure();
      const secs =
        nextGuard.lockedUntil > Date.now()
          ? Math.ceil((nextGuard.lockedUntil - Date.now()) / 1000)
          : 0;
      setLockSeconds(secs);
      setPassword('');
      setAuthError(
        secs > 0
          ? `Invalid credentials. Login temporarily locked for ${secs}s.`
          : 'Invalid email or password.'
      );
    } else {
      clearAuthGuard();
      ensureOwnerDeviceExcludedOnAuth(true);
      setLockSeconds(0);
      setPassword('');
      setUserEmail(data.user?.email || 'Admin');
    }
  };

  const handleLogout = async () => {
    await supabase.auth.signOut();
    setUserEmail(null);
  };

  const handleGlobalLogout = async () => {
    await supabase.auth.signOut({ scope: 'global' });
    setUserEmail(null);
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setPwStatus(null);
    const errMsg = validateStrongPassword(newPassword);
    if (errMsg) {
      setPwStatus({ type: 'err', msg: errMsg });
      return;
    }
    if (newPassword !== confirmPassword) {
      setPwStatus({ type: 'err', msg: 'Passwords do not match.' });
      return;
    }
    setUpdatingPw(true);
    try {
      const { error } = await supabase.auth.updateUser({ password: newPassword });
      if (error) throw error;
      setNewPassword('');
      setConfirmPassword('');
      setPwStatus({ type: 'ok', msg: 'Admin password updated securely ✓' });
    } catch (err: any) {
      setPwStatus({ type: 'err', msg: err?.message || 'Unable to update password.' });
    } finally {
      setUpdatingPw(false);
    }
  };

  const handleSaveLive = async () => {
    setSaving(true);
    try {
      const payload: PortfolioContent = {
        ...content,
        awwwardsTheme: activeTheme.id,
        awwwardsFont: activeFont.id,
      };
      await saveLivePortfolio(payload);
      onUpdateContent(payload);
      showToast('Synced to Live ✓');
    } catch (err: any) {
      showToast(`Save failed: ${err?.message || 'Error'}`);
    } finally {
      setSaving(false);
    }
  };

  const uid = () => `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;

  const reorderArray = <T,>(arr: T[], from: number, to: number): T[] => {
    if (from === to || from < 0 || to < 0 || to >= arr.length) return arr;
    const copy = [...arr];
    const [picked] = copy.splice(from, 1);
    copy.splice(to, 0, picked);
    return copy;
  };

  const videoRowDrag = useDragReorder('admin-video-rows', (fromId, toId) => {
    const fromIdx = content.videos.findIndex((v) => v.id === fromId);
    const toIdx = content.videos.findIndex((v) => v.id === toId);
    if (fromIdx >= 0 && toIdx >= 0) {
      const nextVideos = reorderArray(content.videos, fromIdx, toIdx);
      const nextOrder =
        content.videoBoardOrder && content.videoBoardOrder.length > 0
          ? reorderArray(
              content.videoBoardOrder,
              content.videoBoardOrder.indexOf(fromId),
              content.videoBoardOrder.indexOf(toId)
            )
          : undefined;
      onUpdateContent({
        ...content,
        videoLayoutMode: 'manual',
        videos: nextVideos,
        ...(nextOrder ? { videoBoardOrder: nextOrder } : {}),
      });
    }
  });

  const cadRowDrag = useDragReorder('admin-cad-rows', (fromId, toId) => {
    const fromIdx = content.models.findIndex((m) => m.id === fromId);
    const toIdx = content.models.findIndex((m) => m.id === toId);
    if (fromIdx >= 0 && toIdx >= 0) {
      onUpdateContent({
        ...content,
        cadLayoutMode: 'manual',
        models: reorderArray(content.models, fromIdx, toIdx),
      });
    }
  });

  if (authChecking) {
    return (
      <div className="fixed inset-0 z-[210] flex items-center justify-center" style={{ backgroundColor: 'var(--bg)' }}>
        <span className="font-mono text-xs uppercase tracking-widest opacity-60">
          Checking session...
        </span>
      </div>
    );
  }

  if (!userEmail) {
    return (
      <div
        className="fixed inset-0 z-[210] flex items-center justify-center px-6"
        style={{ backgroundColor: 'var(--bg)' }}
      >
        <div className="w-full max-w-sm space-y-8">
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-2 font-mono text-xs uppercase tracking-widest" style={{ color: 'var(--accent)' }}>
              <Lock className="h-3.5 w-3.5" />
              Admin Sign In
            </span>
            <button onClick={onClose} className="font-mono text-xs opacity-60 hover:opacity-100">
              ← Back
            </button>
          </div>

          <div>
            <h2 className="font-display text-4xl font-bold tracking-tight">Studio CMS</h2>
            <p className="mt-2 text-sm opacity-65">
              Sign in with Supabase credentials to manage cuts, 3D models, copy, and themes.
            </p>
          </div>

          <form onSubmit={handleLogin} className="space-y-6">
            <div>
              <label className="block font-mono text-[10px] uppercase tracking-widest opacity-55 mb-1">
                Email
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="admin@domain.com"
                className={lineInputClass}
                style={{ borderColor: 'var(--border)', color: 'var(--ink)' }}
              />
            </div>

            <div>
              <label className="block font-mono text-[10px] uppercase tracking-widest opacity-55 mb-1">
                Password
              </label>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••••••"
                className={lineInputClass}
                style={{ borderColor: 'var(--border)', color: 'var(--ink)' }}
              />
            </div>

            {authError && (
              <div className="text-xs text-red-400 font-mono">
                {authError}
              </div>
            )}

            <button
              type="submit"
              disabled={lockSeconds > 0}
              className="w-full rounded-full py-3 font-mono text-xs font-bold uppercase tracking-wider disabled:opacity-50"
              style={{ backgroundColor: 'var(--accent)', color: 'var(--accent-text)' }}
            >
              {lockSeconds > 0 ? `Locked (${lockSeconds}s)` : 'Sign In →'}
            </button>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div
      className="fixed inset-0 z-[210] flex flex-col overflow-hidden"
      style={{ backgroundColor: 'var(--bg)' }}
    >
      {/* Sleek Top Studio Bar */}
      <header
        className="flex items-center justify-between gap-4 border-b px-6 sm:px-8 h-16 shrink-0"
        style={{ borderColor: 'var(--border)' }}
      >
        <div className="flex items-center gap-5">
          <button
            onClick={onClose}
            className="inline-flex items-center gap-1.5 font-mono text-xs opacity-70 hover:opacity-100 transition-opacity"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Back to Site</span>
          </button>
          <span className="hidden sm:inline opacity-20">/</span>
          <div className="hidden sm:flex items-baseline gap-2.5">
            <span className="font-display text-base font-bold">Studio CMS</span>
            <span className="font-mono text-[11px] opacity-50">{userEmail}</span>
          </div>
        </div>

        <div className="flex items-center gap-4">
          {toast && (
            <span
              className="font-mono text-xs"
              style={{ color: 'var(--accent)' }}
            >
              {toast}
            </span>
          )}
          <button
            onClick={handleSaveLive}
            disabled={saving}
            className="inline-flex items-center gap-2 rounded-full px-5 py-2 font-mono text-xs font-bold uppercase tracking-wider transition-transform hover:scale-[1.02]"
            style={{ backgroundColor: 'var(--accent)', color: 'var(--accent-text)' }}
          >
            <CloudUpload className="h-3.5 w-3.5" />
            <span>{saving ? 'Syncing...' : 'Push to Live'}</span>
          </button>
          <button
            onClick={handleLogout}
            title="Sign Out"
            className="p-1.5 opacity-55 hover:opacity-100 transition-opacity"
          >
            <LogOut className="h-4 w-4" />
          </button>
        </div>
      </header>

      <div className="flex flex-1 overflow-hidden flex-col md:flex-row">
        {/* Flat Left Sidebar Navigation (Zero boxes/pills) */}
        <aside
          className="flex md:w-64 shrink-0 gap-4 overflow-x-auto md:flex-col border-b md:border-b-0 md:border-r px-4 py-4 md:px-6 md:py-7"
          style={{ borderColor: 'var(--border)' }}
        >
          {(
            [
              {
                group: 'Media & Work',
                items: [
                  ['videos', `Selected Cuts (${content.videos.length})`],
                  ['models', `3D CAD Models (${content.models.length})`],
                  ['projects', `Engineering (${content.projects.length})`],
                  ['skills', `Tools (${content.skills.length})`],
                  ['timeline', 'Timeline Milestones'],
                ],
              },
              {
                group: 'Copy & Aesthetic',
                items: [
                  ['copy', 'Website Copy & Headings'],
                  ['appearance', 'Cutting Mat & Colors'],
                  ['profile', 'Profile & Bio'],
                ],
              },
              {
                group: 'System',
                items: [
                  ['visitors', 'Live Visitors & Devices'],
                  ['security', 'Security & Password'],
                  ['visibility', 'Visibility'],
                ],
              },
            ] as { group: string; items: [AdminTab, string][] }[]
          ).map(({ group, items }) => (
            <div key={group} className="flex md:flex-col gap-1 md:mb-4 shrink-0">
              <div className="hidden md:block pb-1.5 font-mono text-[10px] uppercase tracking-widest opacity-40">
                {group}
              </div>
              {items.map(([key, label]) => {
                const active = tab === key;
                return (
                  <button
                    key={key}
                    onClick={() => {
                      setTab(key);
                      setExpandedRow(null);
                    }}
                    className={`whitespace-nowrap py-1.5 text-left text-xs font-mono transition-all md:border-l-2 md:pl-3 ${
                      active ? 'opacity-100 font-semibold' : 'opacity-55 hover:opacity-90'
                    }`}
                    style={{
                      color: active ? 'var(--accent)' : 'var(--ink)',
                      borderLeftColor: active ? 'var(--accent)' : 'transparent',
                    }}
                  >
                    {label}
                  </button>
                );
              })}
            </div>
          ))}
        </aside>

        {/* Clean Open Editorial Workspace */}
        <main data-lenis-prevent className="flex-1 overflow-y-auto px-6 py-8 sm:px-12 sm:py-10 max-w-4xl">
          {/* SELECTED CUTS (Clean expandable list rows) */}
          {tab === 'videos' && (
            <div className="space-y-6">
              <div className="flex items-end justify-between gap-4">
                <div>
                  <span className="font-mono text-[10px] uppercase tracking-widest opacity-55">
                    Reel Library
                  </span>
                  <h3 className="mt-1 font-display text-3xl font-bold">Video Studio Cuts</h3>
                </div>
                <button
                  onClick={() => {
                    const newId = uid();
                    onUpdateContent({
                      ...content,
                      videos: [
                        {
                          id: newId,
                          title: 'New Cut',
                          type: 'FOR IG',
                          url: '',
                          aspectRatio: 'auto',
                          fileUrl: '',
                          thumbnail: '',
                          description: '',
                        },
                        ...content.videos,
                      ],
                    });
                    setExpandedRow(newId);
                  }}
                  className="inline-flex items-center gap-1.5 font-mono text-xs transition-opacity opacity-85 hover:opacity-100"
                  style={{ color: 'var(--accent)' }}
                >
                  <Plus className="h-4 w-4" /> Add Cut
                </button>
              </div>

              <AdminBoardPreview
                kind="videos"
                content={content}
                onUpdateContent={onUpdateContent}
              />

              <div className="divide-y select-none" style={{ borderColor: 'var(--border)' }}>
                {content.videos.map((v, i) => {
                  const isFeatured =
                    content.featuredVideoId === v.id ||
                    (!content.featuredVideoId && v.title.toLowerCase().includes('car'));
                  const isOpen = expandedRow === v.id;
                  const isDragging = videoRowDrag.draggingId === v.id;
                  const isDropTarget =
                    videoRowDrag.overId === v.id && videoRowDrag.draggingId !== v.id;

                  return (
                    <div
                      key={v.id}
                      data-drag-scope="admin-video-rows"
                      data-drag-id={v.id}
                      className="py-3.5 transition-all"
                      style={{
                        opacity: isDragging ? 0.4 : 1,
                        borderTop: isDropTarget ? '2px solid var(--accent)' : undefined,
                      }}
                    >
                      <div
                        onMouseDown={(e) => videoRowDrag.startDrag(e, v.id, v.title)}
                        onContextMenu={(e) => e.preventDefault()}
                        className="flex items-center justify-between gap-4 cursor-grab active:cursor-grabbing"
                      >
                        <button
                          onClick={() => {
                            if (videoRowDrag.consumeDragClick()) return;
                            setExpandedRow(isOpen ? null : v.id);
                          }}
                          className="flex flex-1 min-w-0 items-center gap-3 text-left group"
                        >
                          <GripVertical className="h-4 w-4 shrink-0 opacity-35 group-hover:opacity-80" />
                          <ChevronRight
                            className={`h-4 w-4 shrink-0 opacity-50 transition-transform ${
                              isOpen ? 'rotate-90 opacity-100' : ''
                            }`}
                          />
                          <span className="font-mono text-xs opacity-45 w-6">
                            {String(i + 1).padStart(2, '0')}
                          </span>
                          <span className="font-display text-base font-semibold truncate group-hover:underline">
                            {v.title || 'Untitled Cut'}
                          </span>
                          <span className="hidden sm:inline font-mono text-[10px] uppercase opacity-50">
                            {v.type} · {v.aspectRatio || 'auto'} ·{' '}
                            {content.videoLayoutSpans?.[v.id]
                              ? getVideoSpanMeta(content.videoLayoutSpans[v.id]).shortLabel
                              : 'auto size'}
                          </span>
                        </button>

                        <div
                          className="flex items-center gap-4 shrink-0"
                          onMouseDown={(e) => e.stopPropagation()}
                        >
                          <button
                            onClick={() =>
                              onUpdateContent({
                                ...content,
                                featuredVideoId: v.id,
                              })
                            }
                            title={isFeatured ? 'Featured on Hero' : 'Set as Featured Cut'}
                            className="inline-flex items-center gap-1 font-mono text-[11px] transition-opacity"
                            style={{
                              color: isFeatured ? 'var(--accent)' : 'var(--ink-muted)',
                              opacity: isFeatured ? 1 : 0.55,
                            }}
                          >
                            <Star className={`h-3.5 w-3.5 ${isFeatured ? 'fill-current' : ''}`} />
                            <span className="hidden sm:inline">
                              {isFeatured ? 'Featured' : 'Feature'}
                            </span>
                          </button>
                          <button
                            onClick={() =>
                              onUpdateContent({
                                ...content,
                                videos: content.videos.filter((_, idx) => idx !== i),
                              })
                            }
                            className="text-red-400 text-xs font-mono opacity-65 hover:opacity-100"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>

                      {isOpen && (
                        <div
                          className="mt-4 ml-7 border-l-2 pl-5 space-y-4 pb-2"
                          style={{ borderLeftColor: 'var(--accent)' }}
                        >
                          <div className="grid gap-4 sm:grid-cols-3">
                            <div className="sm:col-span-2">
                              <label className="block font-mono text-[10px] uppercase tracking-widest opacity-50 mb-1">
                                Cut Title
                              </label>
                              <input
                                value={v.title}
                                onChange={(e) => {
                                  const next = [...content.videos];
                                  next[i] = { ...v, title: e.target.value };
                                  onUpdateContent({ ...content, videos: next });
                                }}
                                className={lineInputClass}
                                style={{ borderColor: 'var(--border)', color: 'var(--ink)' }}
                              />
                            </div>
                            <div>
                              <label className="block font-mono text-[10px] uppercase tracking-widest opacity-50 mb-1">
                                Tag
                              </label>
                              <input
                                value={v.type}
                                placeholder="FOR IG / YouTube"
                                onChange={(e) => {
                                  const next = [...content.videos];
                                  next[i] = { ...v, type: e.target.value };
                                  onUpdateContent({ ...content, videos: next });
                                }}
                                className={lineInputClass}
                                style={{ borderColor: 'var(--border)', color: 'var(--ink)' }}
                              />
                            </div>
                          </div>

                          <div className="grid gap-4 sm:grid-cols-4">
                            <div className="sm:col-span-2">
                              <label className="block font-mono text-[10px] uppercase tracking-widest opacity-50 mb-1">
                                YouTube / Shorts / Instagram Reel URL
                              </label>
                              <input
                                value={v.url}
                                onChange={(e) => {
                                  const next = [...content.videos];
                                  next[i] = { ...v, url: e.target.value };
                                  onUpdateContent({ ...content, videos: next });
                                }}
                                className={`${lineInputClass} font-mono text-xs`}
                                style={{ borderColor: 'var(--border)', color: 'var(--ink)' }}
                              />
                            </div>
                            <div>
                              <label className="block font-mono text-[10px] uppercase tracking-widest opacity-50 mb-1">
                                Aspect Ratio
                              </label>
                              <select
                                value={v.aspectRatio || 'auto'}
                                onChange={(e) => {
                                  const nextAspect = e.target.value as 'auto' | 'vertical' | 'horizontal';
                                  const next = [...content.videos];
                                  next[i] = { ...v, aspectRatio: nextAspect };
                                  onUpdateContent({ ...content, videos: next });
                                }}
                                className={lineInputClass}
                                style={{ borderColor: 'var(--border)', color: 'var(--ink)', backgroundColor: 'var(--bg)' }}
                              >
                                <option value="auto">Auto Aspect</option>
                                <option value="vertical">Vertical (9:16)</option>
                                <option value="horizontal">Horizontal (16:9)</option>
                              </select>
                            </div>
                            <div>
                              <label className="block font-mono text-[10px] uppercase tracking-widest opacity-50 mb-1">
                                Grid Width / Size
                              </label>
                              <select
                                value={content.videoLayoutSpans?.[v.id] || ''}
                                onChange={(e) => {
                                  const val = e.target.value as VideoBlockSpan | '';
                                  const nextSpans = { ...(content.videoLayoutSpans || {}) };
                                  if (val) nextSpans[v.id] = val;
                                  else delete nextSpans[v.id];
                                  onUpdateContent({
                                    ...content,
                                    videoLayoutMode: 'manual',
                                    videoLayoutSpans: nextSpans,
                                  });
                                }}
                                className={lineInputClass}
                                style={{ borderColor: 'var(--border)', color: 'var(--ink)', backgroundColor: 'var(--bg)' }}
                              >
                                <option value="">Default (3×1 / 3×2 by ratio)</option>
                                {VIDEO_BLOCK_SIZES.map((s) => (
                                  <option key={s.id} value={s.id}>
                                    {s.label}
                                  </option>
                                ))}
                              </select>
                            </div>
                          </div>

                          <div>
                            <label className="block font-mono text-[10px] uppercase tracking-widest opacity-50 mb-1">
                              Description (optional)
                            </label>
                            <textarea
                              rows={2}
                              value={v.description || ''}
                              onChange={(e) => {
                                const next = [...content.videos];
                                next[i] = { ...v, description: e.target.value };
                                onUpdateContent({ ...content, videos: next });
                              }}
                              className={lineInputClass}
                              style={{ borderColor: 'var(--border)', color: 'var(--ink)' }}
                            />
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* WEBSITE COPY & HEADINGS */}
          {tab === 'copy' && (
            <AdminCopyTab content={content} onUpdateContent={onUpdateContent} />
          )}

          {/* APPEARANCE (Clean Swatches + Font Specimens) */}
          {tab === 'appearance' && (
            <div className="space-y-10 divide-y" style={{ borderColor: 'var(--border)' }}>
              <div className="pb-8">
                <span className="font-mono text-[10px] uppercase tracking-widest opacity-55">
                  Theme Palette
                </span>
                <h3 className="mt-1 font-display text-2xl font-bold mb-5">
                  Default Cutting Mat Colorway
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-8 divide-y sm:divide-y-0">
                  {THEMES.map((t) => {
                    const sel = t.id === activeTheme.id;
                    return (
                      <button
                        key={t.id}
                        onClick={() => onSelectTheme(t)}
                        className="flex items-center justify-between py-3 border-b text-left transition-opacity"
                        style={{
                          borderColor: sel ? 'var(--accent)' : 'var(--border)',
                          opacity: sel ? 1 : 0.72,
                        }}
                      >
                        <div className="flex items-center gap-3">
                          <span
                            className="h-2.5 w-2.5 rounded-full"
                            style={{ backgroundColor: sel ? 'var(--accent)' : 'transparent', border: '1px solid var(--border)' }}
                          />
                          <div>
                            <span className="font-display text-sm font-bold">{t.name}</span>
                            <span className="ml-2 font-mono text-[10px] uppercase opacity-55">
                              {t.mode}
                            </span>
                          </div>
                        </div>
                        <div className="flex items-center gap-1">
                          {t.swatches.map((hex, i) => (
                            <span
                              key={i}
                              className="h-3.5 w-3.5 rounded-full border border-black/25"
                              style={{ backgroundColor: hex }}
                            />
                          ))}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="py-8">
                <span className="font-mono text-[10px] uppercase tracking-widest opacity-55">
                  Typography
                </span>
                <h3 className="mt-1 font-display text-2xl font-bold mb-5">
                  Default Heading Font
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-8">
                  {HEADING_FONTS.map((f) => {
                    const sel = f.id === activeFont.id;
                    return (
                      <button
                        key={f.id}
                        onClick={() => onSelectFont(f)}
                        className="flex items-baseline justify-between py-3 border-b text-left transition-opacity"
                        style={{
                          borderColor: sel ? 'var(--accent)' : 'var(--border)',
                          opacity: sel ? 1 : 0.7,
                        }}
                      >
                        <span className="text-base font-bold" style={{ fontFamily: f.family }}>
                          {f.name}
                        </span>
                        <span className="font-mono text-[10px] opacity-60">{f.vibe}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="pt-8">
                <span className="font-mono text-[10px] uppercase tracking-widest opacity-55">
                  Background Overlay
                </span>
                <h3 className="mt-1 font-display text-2xl font-bold mb-4">
                  Cutting Mat Guide Mode
                </h3>
                <div className="flex gap-6">
                  {(['PROTRACTOR', 'CLEAN GRID'] as MatMode[]).map((m) => {
                    const active = matMode === m;
                    return (
                      <button
                        key={m}
                        onClick={() => onSetMatMode(m)}
                        className="pb-1.5 font-mono text-xs uppercase border-b-2 transition-opacity"
                        style={{
                          borderColor: active ? 'var(--accent)' : 'transparent',
                          color: active ? 'var(--accent)' : 'var(--ink-muted)',
                          fontWeight: active ? 700 : 400,
                        }}
                      >
                        {m === 'PROTRACTOR' ? '45° Protractor Mat' : 'Clean Square Grid'}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* PROFILE & BIO */}
          {tab === 'profile' && (
            <div className="space-y-6">
              <div>
                <span className="font-mono text-[10px] uppercase tracking-widest opacity-55">
                  Identity &amp; Links
                </span>
                <h3 className="mt-1 font-display text-3xl font-bold">Profile Details</h3>
              </div>
              <div className="grid gap-x-8 gap-y-6 sm:grid-cols-2 pt-2">
                {(
                  [
                    ['name', 'Full Name'],
                    ['title', 'Headline Title'],
                    ['location', 'Location'],
                    ['email', 'Email'],
                    ['github', 'GitHub URL'],
                    ['linkedin', 'LinkedIn URL'],
                    ['resumeUrl', 'Resume URL'],
                    ['logoUrl', 'Logo PNG URL'],
                  ] as [keyof PortfolioContent['profile'], string][]
                ).map(([field, label]) => (
                  <div key={field}>
                    <label className="block font-mono text-[10px] uppercase tracking-widest opacity-55 mb-1">
                      {label}
                    </label>
                    <input
                      value={content.profile[field] || ''}
                      onChange={(e) =>
                        onUpdateContent({
                          ...content,
                          profile: { ...content.profile, [field]: e.target.value },
                        })
                      }
                      className={lineInputClass}
                      style={{ borderColor: 'var(--border)', color: 'var(--ink)' }}
                    />
                  </div>
                ))}
              </div>
              <div className="pt-2">
                <label className="block font-mono text-[10px] uppercase tracking-widest opacity-55 mb-1">
                  About Story
                </label>
                <textarea
                  rows={5}
                  value={content.profile.about}
                  onChange={(e) =>
                    onUpdateContent({
                      ...content,
                      profile: { ...content.profile, about: e.target.value },
                    })
                  }
                  className={lineInputClass}
                  style={{ borderColor: 'var(--border)', color: 'var(--ink)' }}
                />
              </div>
            </div>
          )}

          {/* 3D CAD MODELS (Clean expandable rows) */}
          {tab === 'models' && (
            <div className="space-y-6">
              <div className="flex items-end justify-between gap-4">
                <div>
                  <span className="font-mono text-[10px] uppercase tracking-widest opacity-55">
                    3D Workbench
                  </span>
                  <h3 className="mt-1 font-display text-3xl font-bold">3D CAD Models</h3>
                </div>
                <button
                  onClick={() => {
                    const newId = uid();
                    onUpdateContent({
                      ...content,
                      models: [
                        ...content.models,
                        { id: newId, title: 'New CAD Model', format: 'GLB', url: '', fileUrl: '', thumbnail: '', description: '' },
                      ],
                    });
                    setExpandedRow(newId);
                  }}
                  className="inline-flex items-center gap-1.5 font-mono text-xs opacity-85 hover:opacity-100"
                  style={{ color: 'var(--accent)' }}
                >
                  <Plus className="h-4 w-4" /> Add Model
                </button>
              </div>

              <AdminBoardPreview
                kind="cad"
                content={content}
                onUpdateContent={onUpdateContent}
              />

              <div className="divide-y select-none" style={{ borderColor: 'var(--border)' }}>
                {content.models.map((m, i) => {
                  const isOpen = expandedRow === m.id;
                  const isDragging = cadRowDrag.draggingId === m.id;
                  const isDropTarget =
                    cadRowDrag.overId === m.id && cadRowDrag.draggingId !== m.id;

                  return (
                    <div
                      key={m.id}
                      data-drag-scope="admin-cad-rows"
                      data-drag-id={m.id}
                      className="py-3.5 transition-all"
                      style={{
                        opacity: isDragging ? 0.4 : 1,
                        borderTop: isDropTarget ? '2px solid var(--accent)' : undefined,
                      }}
                    >
                      <div
                        onMouseDown={(e) => cadRowDrag.startDrag(e, m.id, m.title)}
                        onContextMenu={(e) => e.preventDefault()}
                        className="flex items-center justify-between gap-4 cursor-grab active:cursor-grabbing"
                      >
                        <button
                          onClick={() => {
                            if (cadRowDrag.consumeDragClick()) return;
                            setExpandedRow(isOpen ? null : m.id);
                          }}
                          className="flex flex-1 min-w-0 items-center gap-3 text-left group"
                        >
                          <GripVertical className="h-4 w-4 shrink-0 opacity-35 group-hover:opacity-80" />
                          <ChevronRight
                            className={`h-4 w-4 shrink-0 opacity-50 transition-transform ${
                              isOpen ? 'rotate-90 opacity-100' : ''
                            }`}
                          />
                          <span className="font-mono text-xs opacity-45 w-6">
                            {String(i + 1).padStart(2, '0')}
                          </span>
                          <span className="font-display text-base font-semibold truncate group-hover:underline">
                            {m.title || 'Untitled Model'}
                          </span>
                          <span className="font-mono text-[10px] uppercase opacity-50">
                            {m.format}
                          </span>
                        </button>
                        <button
                          onMouseDown={(e) => e.stopPropagation()}
                          onClick={() =>
                            onUpdateContent({
                              ...content,
                              models: content.models.filter((_, idx) => idx !== i),
                            })
                          }
                          className="text-red-400 text-xs font-mono opacity-65 hover:opacity-100"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>

                      {isOpen && (
                        <div
                          className="mt-4 ml-7 border-l-2 pl-5 space-y-4 pb-2"
                          style={{ borderLeftColor: 'var(--accent)' }}
                        >
                          <div className="grid gap-4 sm:grid-cols-3">
                            <div className="sm:col-span-2">
                              <label className="block font-mono text-[10px] uppercase tracking-widest opacity-50 mb-1">
                                Title
                              </label>
                              <input
                                value={m.title}
                                onChange={(e) => {
                                  const next = [...content.models];
                                  next[i] = { ...m, title: e.target.value };
                                  onUpdateContent({ ...content, models: next });
                                }}
                                className={lineInputClass}
                                style={{ borderColor: 'var(--border)', color: 'var(--ink)' }}
                              />
                            </div>
                            <div>
                              <label className="block font-mono text-[10px] uppercase tracking-widest opacity-50 mb-1">
                                Format
                              </label>
                              <input
                                value={m.format}
                                onChange={(e) => {
                                  const next = [...content.models];
                                  next[i] = { ...m, format: e.target.value };
                                  onUpdateContent({ ...content, models: next });
                                }}
                                className={`${lineInputClass} font-mono`}
                                style={{ borderColor: 'var(--border)', color: 'var(--ink)' }}
                              />
                            </div>
                          </div>

                          <div className="flex flex-wrap items-end gap-4">
                            <div className="flex-1 min-w-[200px]">
                              <label className="block font-mono text-[10px] uppercase tracking-widest opacity-50 mb-1">
                                Model URL (.glb / .gltf / .obj)
                              </label>
                              <input
                                value={m.fileUrl || m.url || ''}
                                onChange={(e) => {
                                  const next = [...content.models];
                                  next[i] = { ...m, fileUrl: e.target.value };
                                  onUpdateContent({ ...content, models: next });
                                }}
                                className={`${lineInputClass} font-mono text-xs`}
                                style={{ borderColor: 'var(--border)', color: 'var(--ink)' }}
                              />
                            </div>
                            <label
                              className="cursor-pointer font-mono text-xs pb-2 underline underline-offset-4"
                              style={{ color: 'var(--accent)' }}
                            >
                              {uploading ? 'Uploading...' : 'Upload file'}
                              <input
                                type="file"
                                accept=".glb,.gltf,.obj"
                                className="hidden"
                                onChange={async (e) => {
                                  const file = e.target.files?.[0];
                                  if (!file) return;
                                  setUploading(true);
                                  try {
                                    const url = await uploadPortfolioMedia(file, 'models');
                                    const next = [...content.models];
                                    const ext = file.name.split('.').pop()?.toUpperCase() || 'GLB';
                                    next[i] = { ...m, fileUrl: url, format: ext };
                                    onUpdateContent({ ...content, models: next });
                                    showToast('Uploaded ✓');
                                  } catch (err: any) {
                                    showToast(`Failed: ${err?.message}`);
                                  } finally {
                                    setUploading(false);
                                  }
                                }}
                              />
                            </label>
                          </div>

                          <div>
                            <label className="block font-mono text-[10px] uppercase tracking-widest opacity-50 mb-1">
                              Description
                            </label>
                            <textarea
                              rows={2}
                              value={m.description || ''}
                              onChange={(e) => {
                                const next = [...content.models];
                                next[i] = { ...m, description: e.target.value };
                                onUpdateContent({ ...content, models: next });
                              }}
                              className={lineInputClass}
                              style={{ borderColor: 'var(--border)', color: 'var(--ink)' }}
                            />
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* ENGINEERING PROJECTS */}
          {tab === 'projects' && (
            <div className="space-y-6">
              <div className="flex items-end justify-between gap-4">
                <div>
                  <span className="font-mono text-[10px] uppercase tracking-widest opacity-55">
                    Robotics &amp; Software
                  </span>
                  <h3 className="mt-1 font-display text-3xl font-bold">Engineering Projects</h3>
                </div>
                <button
                  onClick={() => {
                    const newId = uid();
                    onUpdateContent({
                      ...content,
                      projects: [
                        ...content.projects,
                        {
                          id: newId,
                          title: 'New Engineering Project',
                          category: 'ROS',
                          highlight: '',
                          description: '',
                          tools: ['Python'],
                          status: 'Prototype',
                          featured: false,
                          url: '',
                          thumbnail: '',
                        },
                      ],
                    });
                    setExpandedRow(newId);
                  }}
                  className="inline-flex items-center gap-1.5 font-mono text-xs opacity-85 hover:opacity-100"
                  style={{ color: 'var(--accent)' }}
                >
                  <Plus className="h-4 w-4" /> Add Project
                </button>
              </div>

              <div className="divide-y" style={{ borderColor: 'var(--border)' }}>
                {content.projects.map((p, i) => {
                  const isOpen = expandedRow === p.id;
                  return (
                    <div key={p.id} className="py-3.5">
                      <div className="flex items-center justify-between gap-4">
                        <button
                          onClick={() => setExpandedRow(isOpen ? null : p.id)}
                          className="flex flex-1 min-w-0 items-center gap-3 text-left group"
                        >
                          <ChevronRight
                            className={`h-4 w-4 shrink-0 opacity-50 transition-transform ${
                              isOpen ? 'rotate-90 opacity-100' : ''
                            }`}
                          />
                          <span className="font-mono text-xs opacity-45 w-6">
                            {String(i + 1).padStart(2, '0')}
                          </span>
                          <span className="font-display text-base font-semibold truncate group-hover:underline">
                            {p.title || 'Untitled Project'}
                          </span>
                          <span className="font-mono text-[10px] uppercase opacity-50">
                            {p.category} · {p.status}
                          </span>
                        </button>
                        <button
                          onClick={() =>
                            onUpdateContent({
                              ...content,
                              projects: content.projects.filter((_, idx) => idx !== i),
                            })
                          }
                          className="text-red-400 text-xs font-mono opacity-65 hover:opacity-100"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>

                      {isOpen && (
                        <div
                          className="mt-4 ml-7 border-l-2 pl-5 space-y-4 pb-2"
                          style={{ borderLeftColor: 'var(--accent)' }}
                        >
                          <div className="grid gap-4 sm:grid-cols-3">
                            <div className="sm:col-span-2">
                              <label className="block font-mono text-[10px] uppercase tracking-widest opacity-50 mb-1">
                                Title
                              </label>
                              <input
                                value={p.title}
                                onChange={(e) => {
                                  const next = [...content.projects];
                                  next[i] = { ...p, title: e.target.value };
                                  onUpdateContent({ ...content, projects: next });
                                }}
                                className={lineInputClass}
                                style={{ borderColor: 'var(--border)', color: 'var(--ink)' }}
                              />
                            </div>
                            <div>
                              <label className="block font-mono text-[10px] uppercase tracking-widest opacity-50 mb-1">
                                Category
                              </label>
                              <input
                                value={p.category}
                                onChange={(e) => {
                                  const next = [...content.projects];
                                  next[i] = { ...p, category: e.target.value };
                                  onUpdateContent({ ...content, projects: next });
                                }}
                                className={`${lineInputClass} font-mono text-xs`}
                                style={{ borderColor: 'var(--border)', color: 'var(--ink)' }}
                              />
                            </div>
                          </div>
                          <div className="grid gap-4 sm:grid-cols-2">
                            <div>
                              <label className="block font-mono text-[10px] uppercase tracking-widest opacity-50 mb-1">
                                Highlight Line
                              </label>
                              <input
                                value={p.highlight || ''}
                                onChange={(e) => {
                                  const next = [...content.projects];
                                  next[i] = { ...p, highlight: e.target.value };
                                  onUpdateContent({ ...content, projects: next });
                                }}
                                className={`${lineInputClass} font-mono text-xs`}
                                style={{ borderColor: 'var(--border)', color: 'var(--ink)' }}
                              />
                            </div>
                            <div>
                              <label className="block font-mono text-[10px] uppercase tracking-widest opacity-50 mb-1">
                                Status
                              </label>
                              <input
                                value={p.status || ''}
                                onChange={(e) => {
                                  const next = [...content.projects];
                                  next[i] = { ...p, status: e.target.value };
                                  onUpdateContent({ ...content, projects: next });
                                }}
                                className={`${lineInputClass} font-mono text-xs`}
                                style={{ borderColor: 'var(--border)', color: 'var(--ink)' }}
                              />
                            </div>
                          </div>
                          <div>
                            <label className="block font-mono text-[10px] uppercase tracking-widest opacity-50 mb-1">
                              Description
                            </label>
                            <textarea
                              rows={2}
                              value={p.description}
                              onChange={(e) => {
                                const next = [...content.projects];
                                next[i] = { ...p, description: e.target.value };
                                onUpdateContent({ ...content, projects: next });
                              }}
                              className={lineInputClass}
                              style={{ borderColor: 'var(--border)', color: 'var(--ink)' }}
                            />
                          </div>
                          <div className="grid gap-4 sm:grid-cols-2">
                            <div>
                              <label className="block font-mono text-[10px] uppercase tracking-widest opacity-50 mb-1">
                                Tools (comma-separated)
                              </label>
                              <CommaListInput
                                value={p.tools || []}
                                onChange={(tools) => {
                                  const next = [...content.projects];
                                  next[i] = { ...p, tools };
                                  onUpdateContent({ ...content, projects: next });
                                }}
                                placeholder="ROS2, Python, Fusion 360"
                                className={`${lineInputClass} font-mono text-xs`}
                                style={{ borderColor: 'var(--border)', color: 'var(--ink)' }}
                              />
                            </div>
                            <div>
                              <label className="block font-mono text-[10px] uppercase tracking-widest opacity-50 mb-1">
                                Project / GitHub URL
                              </label>
                              <input
                                value={p.url || ''}
                                onChange={(e) => {
                                  const next = [...content.projects];
                                  next[i] = { ...p, url: e.target.value };
                                  onUpdateContent({ ...content, projects: next });
                                }}
                                className={`${lineInputClass} font-mono text-xs`}
                                style={{ borderColor: 'var(--border)', color: 'var(--ink)' }}
                              />
                            </div>
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* TOOLS */}
          {tab === 'skills' && (
            <div className="space-y-5">
              <div>
                <span className="font-mono text-[10px] uppercase tracking-widest opacity-55">
                  Interactive Physics Tray
                </span>
                <h3 className="mt-1 font-display text-3xl font-bold">Tools List</h3>
                <p className="mt-1 text-xs opacity-60">
                  Separate each skill/tool with a comma. Video tools auto-highlight in your accent color.
                </p>
              </div>
              <CommaListInput
                multiline
                rows={6}
                value={content.skills}
                onChange={(skills) =>
                  onUpdateContent({
                    ...content,
                    skills,
                  })
                }
                placeholder="CapCut, Premiere Pro, After Effects, Alight Motion, Fusion 360"
                className={`${lineInputClass} font-mono text-sm leading-relaxed`}
                style={{ borderColor: 'var(--border)', color: 'var(--ink)' }}
              />
            </div>
          )}

          {/* TIMELINE */}
          {tab === 'timeline' && (
            <div className="space-y-6">
              <div className="flex items-end justify-between gap-4">
                <div>
                  <span className="font-mono text-[10px] uppercase tracking-widest opacity-55">
                    Experience &amp; Education
                  </span>
                  <h3 className="mt-1 font-display text-3xl font-bold">Timeline Milestones</h3>
                </div>
                <button
                  onClick={() => {
                    const newId = uid();
                    onUpdateContent({
                      ...content,
                      timeline: [
                        ...content.timeline,
                        { id: newId, title: 'New Milestone', meta: '2025 – Present', text: '' },
                      ],
                    });
                    setExpandedRow(newId);
                  }}
                  className="inline-flex items-center gap-1.5 font-mono text-xs opacity-85 hover:opacity-100"
                  style={{ color: 'var(--accent)' }}
                >
                  <Plus className="h-4 w-4" /> Add Milestone
                </button>
              </div>

              <div className="divide-y" style={{ borderColor: 'var(--border)' }}>
                {content.timeline.map((t, i) => {
                  const isOpen = expandedRow === t.id;
                  return (
                    <div key={t.id} className="py-3.5">
                      <div className="flex items-center justify-between gap-4">
                        <button
                          onClick={() => setExpandedRow(isOpen ? null : t.id)}
                          className="flex flex-1 min-w-0 items-center gap-3 text-left group"
                        >
                          <ChevronRight
                            className={`h-4 w-4 shrink-0 opacity-50 transition-transform ${
                              isOpen ? 'rotate-90 opacity-100' : ''
                            }`}
                          />
                          <span className="font-display text-base font-semibold truncate group-hover:underline">
                            {t.title}
                          </span>
                          <span className="font-mono text-[10px] opacity-50 shrink-0">
                            {t.meta}
                          </span>
                        </button>
                        <button
                          onClick={() =>
                            onUpdateContent({
                              ...content,
                              timeline: content.timeline.filter((_, idx) => idx !== i),
                            })
                          }
                          className="text-red-400 text-xs font-mono opacity-65 hover:opacity-100"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>

                      {isOpen && (
                        <div
                          className="mt-4 ml-7 border-l-2 pl-5 space-y-4 pb-2"
                          style={{ borderLeftColor: 'var(--accent)' }}
                        >
                          <div className="grid gap-4 sm:grid-cols-3">
                            <div className="sm:col-span-2">
                              <label className="block font-mono text-[10px] uppercase tracking-widest opacity-50 mb-1">
                                Title
                              </label>
                              <input
                                value={t.title}
                                onChange={(e) => {
                                  const next = [...content.timeline];
                                  next[i] = { ...t, title: e.target.value };
                                  onUpdateContent({ ...content, timeline: next });
                                }}
                                className={lineInputClass}
                                style={{ borderColor: 'var(--border)', color: 'var(--ink)' }}
                              />
                            </div>
                            <div>
                              <label className="block font-mono text-[10px] uppercase tracking-widest opacity-50 mb-1">
                                Dates / Label
                              </label>
                              <input
                                value={t.meta}
                                onChange={(e) => {
                                  const next = [...content.timeline];
                                  next[i] = { ...t, meta: e.target.value };
                                  onUpdateContent({ ...content, timeline: next });
                                }}
                                className={`${lineInputClass} font-mono text-xs`}
                                style={{ borderColor: 'var(--border)', color: 'var(--ink)' }}
                              />
                            </div>
                          </div>
                          <div>
                            <label className="block font-mono text-[10px] uppercase tracking-widest opacity-50 mb-1">
                              Details
                            </label>
                            <textarea
                              rows={2}
                              value={t.text}
                              onChange={(e) => {
                                const next = [...content.timeline];
                                next[i] = { ...t, text: e.target.value };
                                onUpdateContent({ ...content, timeline: next });
                              }}
                              className={lineInputClass}
                              style={{ borderColor: 'var(--border)', color: 'var(--ink)' }}
                            />
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* LIVE VISITORS & DEVICES */}
          {tab === 'visitors' && <AdminVisitorsTab />}

          {/* SECURITY & PASSWORD */}
          {tab === 'security' && (
            <div className="space-y-10">
              <div>
                <span className="font-mono text-[10px] uppercase tracking-widest opacity-55">
                  Access Control
                </span>
                <h3 className="mt-1 font-display text-3xl font-bold">Security &amp; Password</h3>
                <p className="mt-1 text-xs opacity-65">
                  Authentication is enforced by Supabase Auth &amp; Row-Level Security (RLS). Tokens stay strictly in tab session storage and expire automatically when the tab closes or after 20 minutes of inactivity.
                </p>
              </div>

              <form onSubmit={handleChangePassword} className="space-y-5 max-w-md">
                <h4 className="font-mono text-xs uppercase tracking-widest" style={{ color: 'var(--accent)' }}>
                  Rotate Admin Password
                </h4>
                <div>
                  <label className="block font-mono text-[10px] uppercase tracking-widest opacity-55 mb-1">
                    New Password (min 12 chars, A-Z, a-z, 0-9, symbol)
                  </label>
                  <input
                    type="password"
                    required
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="••••••••••••"
                    className={lineInputClass}
                    style={{ borderColor: 'var(--border)', color: 'var(--ink)' }}
                  />
                </div>
                <div>
                  <label className="block font-mono text-[10px] uppercase tracking-widest opacity-55 mb-1">
                    Confirm New Password
                  </label>
                  <input
                    type="password"
                    required
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="••••••••••••"
                    className={lineInputClass}
                    style={{ borderColor: 'var(--border)', color: 'var(--ink)' }}
                  />
                </div>
                {pwStatus && (
                  <div
                    className="font-mono text-xs"
                    style={{ color: pwStatus.type === 'ok' ? '#22c55e' : '#f87171' }}
                  >
                    {pwStatus.msg}
                  </div>
                )}
                <button
                  type="submit"
                  disabled={updatingPw}
                  className="inline-flex items-center gap-2 rounded-full px-6 py-2.5 font-mono text-xs font-bold uppercase tracking-wider disabled:opacity-50"
                  style={{ backgroundColor: 'var(--accent)', color: 'var(--accent-text)' }}
                >
                  <ShieldCheck className="h-3.5 w-3.5" />
                  <span>{updatingPw ? 'Updating...' : 'Update Password'}</span>
                </button>
              </form>

              <div className="border-t pt-8 space-y-4" style={{ borderColor: 'var(--border)' }}>
                <h4 className="font-mono text-xs uppercase tracking-widest opacity-70">
                  Active Protections
                </h4>
                <ul className="space-y-2 text-xs font-mono opacity-75">
                  <li>✓ Zero hardcoded credentials in source code</li>
                  <li>✓ Tab-scoped sessionStorage auth (requires password on every new browser tab)</li>
                  <li>✓ 20-minute idle auto-lock + progressive brute-force cooldown (8s / 30s / 120s)</li>
                  <li>✓ Content-Security-Policy (CSP), strict referrer policy, and URL protocol sanitization</li>
                  <li>✓ Strict extension allowlist &amp; size caps on file uploads (GLB/GLTF/OBJ/WebP/PNG/JPG)</li>
                </ul>

                <div className="pt-2">
                  <button
                    type="button"
                    onClick={handleGlobalLogout}
                    className="font-mono text-xs text-red-400 underline underline-offset-4 hover:opacity-80"
                  >
                    Revoke all sessions &amp; sign out everywhere →
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* VISIBILITY (Clean horizontal toggle switch rows) */}
          {tab === 'visibility' && (
            <div className="space-y-10">
              <div>
                <span className="font-mono text-[10px] uppercase tracking-widest opacity-55">
                  Page Architecture
                </span>
                <h3 className="mt-1 font-display text-2xl font-bold mb-4">Section Visibility</h3>
                <div className="divide-y" style={{ borderColor: 'var(--border)' }}>
                  {(['studio', 'services', 'lab', 'work', 'about', 'lyrics'] as const).map((key) => {
                    const visible = content.sectionVisibility?.[key] !== false;
                    return (
                      <button
                        key={key}
                        onClick={() =>
                          onUpdateContent({
                            ...content,
                            sectionVisibility: { ...(content.sectionVisibility || {}), [key]: !visible },
                          })
                        }
                        className="flex w-full items-center justify-between py-3.5 text-left"
                      >
                        <span className="font-mono text-xs uppercase tracking-wider">
                          {key} section
                        </span>
                        <SwitchToggle enabled={visible} />
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <span className="font-mono text-[10px] uppercase tracking-widest opacity-55">
                  Navigation Bar
                </span>
                <h3 className="mt-1 font-display text-2xl font-bold mb-4">
                  Top Header Pill Links
                </h3>
                <div className="divide-y" style={{ borderColor: 'var(--border)' }}>
                  {(['brand', 'studio', 'services', 'lab', 'work', 'about'] as const).map((key) => {
                    const visible = content.navVisibility?.[key] !== false;
                    return (
                      <button
                        key={key}
                        onClick={() =>
                          onUpdateContent({
                            ...content,
                            navVisibility: { ...(content.navVisibility || {}), [key]: !visible },
                          })
                        }
                        className="flex w-full items-center justify-between py-3.5 text-left"
                      >
                        <span className="font-mono text-xs uppercase tracking-wider">
                          {key} header item
                        </span>
                        <SwitchToggle enabled={visible} />
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}
        </main>
      </div>

      {(videoRowDrag.ghost || cadRowDrag.ghost) && (
        <div
          className="pointer-events-none fixed z-[9998] -translate-x-1/2 -translate-y-1/2 rounded-full border px-3.5 py-1.5 font-mono text-xs font-bold shadow-2xl"
          style={{
            left: (videoRowDrag.ghost || cadRowDrag.ghost)!.x,
            top: (videoRowDrag.ghost || cadRowDrag.ghost)!.y,
            backgroundColor: 'var(--accent)',
            color: 'var(--accent-text)',
            borderColor: 'var(--ink)',
          }}
        >
          Moving: {(videoRowDrag.ghost || cadRowDrag.ghost)!.label}
        </div>
      )}
    </div>
  );
}
