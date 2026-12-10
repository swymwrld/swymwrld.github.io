import { useState } from 'react';
import {
  ArrowLeftRight,
  Box,
  ChevronLeft,
  ChevronRight,
  Cpu,
  Eye,
  EyeOff,
  Layers,
  Sparkles,
  SlidersHorizontal,
} from 'lucide-react';
import type {
  CadBlockSpan,
  PortfolioContent,
  VideoBlockSpan,
} from '../types/portfolio';
import {
  computeVideoBoardLayout,
  isVerticalVideo,
  parseYTId,
} from './VideoStudioSection';
import { computeCadBoardLayout, normalizeFormat } from './CadLabSection';
import { sanitizeUrl } from '../lib/security';

interface AdminBoardPreviewProps {
  kind: 'videos' | 'cad';
  content: PortfolioContent;
  onUpdateContent: (next: PortfolioContent) => void;
}

const VIDEO_SPAN_ORDER: VideoBlockSpan[] = ['hero', 'tall', 'compact', 'wide'];
const VIDEO_SPAN_LABEL: Record<VideoBlockSpan, string> = {
  hero: '6×2 Hero',
  tall: '3×2 Tall',
  compact: '3×1 Small',
  wide: '6×1 Wide',
};

function moveItem<T>(arr: T[], fromIdx: number, toIdx: number): T[] {
  if (fromIdx === toIdx || fromIdx < 0 || toIdx < 0 || toIdx >= arr.length) return arr;
  const copy = [...arr];
  const [item] = copy.splice(fromIdx, 1);
  copy.splice(toIdx, 0, item);
  return copy;
}

export function AdminBoardPreview({
  kind,
  content,
  onUpdateContent,
}: AdminBoardPreviewProps) {
  const [showPreview, setShowPreview] = useState(true);
  const [pickedId, setPickedId] = useState<string | null>(null);

  const mode =
    kind === 'videos'
      ? content.videoLayoutMode || 'auto'
      : content.cadLayoutMode || 'auto';

  const setMode = (nextMode: 'auto' | 'manual') => {
    setPickedId(null);
    if (kind === 'videos') {
      onUpdateContent({ ...content, videoLayoutMode: nextMode });
    } else {
      onUpdateContent({ ...content, cadLayoutMode: nextMode });
    }
  };

  const handleTileClick = (clickedId: string) => {
    if (mode !== 'manual') return;
    if (!pickedId) {
      setPickedId(clickedId);
      return;
    }
    if (pickedId === clickedId) {
      setPickedId(null);
      return;
    }

    if (kind === 'videos') {
      const fromIdx = content.videos.findIndex((v) => v.id === pickedId);
      const toIdx = content.videos.findIndex((v) => v.id === clickedId);
      if (fromIdx >= 0 && toIdx >= 0) {
        onUpdateContent({
          ...content,
          videos: moveItem(content.videos, fromIdx, toIdx),
        });
      }
    } else {
      const fromIdx = content.models.findIndex((m) => m.id === pickedId);
      const toIdx = content.models.findIndex((m) => m.id === clickedId);
      if (fromIdx >= 0 && toIdx >= 0) {
        onUpdateContent({
          ...content,
          models: moveItem(content.models, fromIdx, toIdx),
        });
      }
    }
    setPickedId(null);
  };

  const cycleVideoSpan = (e: React.MouseEvent, id: string, current: VideoBlockSpan) => {
    e.stopPropagation();
    const nextSpan =
      VIDEO_SPAN_ORDER[(VIDEO_SPAN_ORDER.indexOf(current) + 1) % VIDEO_SPAN_ORDER.length];
    onUpdateContent({
      ...content,
      videoLayoutMode: 'manual',
      videoLayoutSpans: { ...(content.videoLayoutSpans || {}), [id]: nextSpan },
    });
  };

  const toggleCadSpan = (e: React.MouseEvent, id: string, current: CadBlockSpan) => {
    e.stopPropagation();
    const nextSpan: CadBlockSpan = current === 'wide' ? 'compact' : 'wide';
    onUpdateContent({
      ...content,
      cadLayoutMode: 'manual',
      cadLayoutSpans: { ...(content.cadLayoutSpans || {}), [id]: nextSpan },
    });
  };

  const nudgeRank = (e: React.MouseEvent, id: string, delta: -1 | 1) => {
    e.stopPropagation();
    if (kind === 'videos') {
      const idx = content.videos.findIndex((v) => v.id === id);
      if (idx < 0) return;
      const target = Math.max(0, Math.min(content.videos.length - 1, idx + delta));
      onUpdateContent({
        ...content,
        videoLayoutMode: 'manual',
        videos: moveItem(content.videos, idx, target),
      });
    } else {
      const idx = content.models.findIndex((m) => m.id === id);
      if (idx < 0) return;
      const target = Math.max(0, Math.min(content.models.length - 1, idx + delta));
      onUpdateContent({
        ...content,
        cadLayoutMode: 'manual',
        models: moveItem(content.models, idx, target),
      });
    }
  };

  const videoLayout =
    kind === 'videos'
      ? computeVideoBoardLayout(
          content.videos,
          'all',
          mode,
          content.videoLayoutSpans || {}
        )
      : null;

  const cadLayout =
    kind === 'cad'
      ? computeCadBoardLayout(content.models, mode, content.cadLayoutSpans || {})
      : null;

  const pickedLabel = pickedId
    ? (kind === 'videos'
        ? content.videos.find((v) => v.id === pickedId)?.title
        : content.models.find((m) => m.id === pickedId)?.title) || 'Selected item'
    : '';

  return (
    <div className="space-y-4 border-b pb-6" style={{ borderColor: 'var(--border)' }}>
      {/* Auto vs Manual Switch & Preview Toggle */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-6">
          <button
            type="button"
            onClick={() => setMode('auto')}
            className="inline-flex items-center gap-1.5 pb-1.5 font-mono text-xs border-b-2 transition-opacity"
            style={{
              borderColor: mode === 'auto' ? 'var(--accent)' : 'transparent',
              color: mode === 'auto' ? 'var(--accent)' : 'var(--ink-muted)',
              fontWeight: mode === 'auto' ? 700 : 400,
            }}
          >
            <Sparkles className="h-3.5 w-3.5" />
            <span>Auto Layout</span>
          </button>
          <button
            type="button"
            onClick={() => setMode('manual')}
            className="inline-flex items-center gap-1.5 pb-1.5 font-mono text-xs border-b-2 transition-opacity"
            style={{
              borderColor: mode === 'manual' ? 'var(--accent)' : 'transparent',
              color: mode === 'manual' ? 'var(--accent)' : 'var(--ink-muted)',
              fontWeight: mode === 'manual' ? 700 : 400,
            }}
          >
            <SlidersHorizontal className="h-3.5 w-3.5" />
            <span>Manual Ranking &amp; Layout</span>
          </button>
        </div>

        <button
          type="button"
          onClick={() => setShowPreview((p) => !p)}
          className="inline-flex items-center gap-1.5 font-mono text-xs opacity-70 hover:opacity-100"
        >
          {showPreview ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
          <span>{showPreview ? 'Hide Live Preview' : 'Show Live Preview'}</span>
        </button>
      </div>

      {/* Contextual Mode Banner */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-mono opacity-75">
        {mode === 'auto' ? (
          <span>
            Auto mode packs items by aspect ratio cleanly. Switch to{' '}
            <button
              type="button"
              onClick={() => setMode('manual')}
              className="underline underline-offset-4"
              style={{ color: 'var(--accent)' }}
            >
              Manual
            </button>{' '}
            to set exact #1, #2, #3 placement and block sizes directly below.
          </span>
        ) : pickedId ? (
          <span style={{ color: 'var(--accent)' }}>
            <ArrowLeftRight className="inline h-3.5 w-3.5 mr-1.5" />
            Moving &ldquo;{pickedLabel}&rdquo; — click any target block below to place it there (or click again to cancel).
          </span>
        ) : (
          <span>
            Manual mode active: click any preview tile to pick &amp; move it, use ←/→ arrows, or click a tile&apos;s size badge, then click Push to Live.
          </span>
        )}
      </div>

      {/* Live Scaled User-Panel Preview Grid */}
      {showPreview && (
        <div
          className="relative rounded-xl border p-3"
          style={{
            borderColor: 'var(--mat-ruler)',
            backgroundColor: 'rgba(0, 0, 0, 0.22)',
            backgroundImage: `
              linear-gradient(to right, var(--mat-minor) 1px, transparent 1px),
              linear-gradient(to bottom, var(--mat-minor) 1px, transparent 1px)
            `,
            backgroundSize: '18px 18px',
          }}
        >
          <div className="mb-2.5 flex items-center justify-between font-mono text-[9px] uppercase tracking-widest opacity-65">
            <span>
              USER PANEL PREVIEW · {kind === 'videos' ? '01 SELECTED CUTS' : '03 3D CAD BENCH'}
            </span>
            <span>{mode.toUpperCase()} MODE</span>
          </div>

          {kind === 'videos' && videoLayout && (
            <div className="grid grid-cols-12 auto-rows-[56px] gap-2 grid-flow-dense">
              {videoLayout.orderedFiltered.map((v, idx) => {
                const role = videoLayout.roleMap.get(v.id) || 'compact';
                const ytId = parseYTId(v.url);
                const thumb =
                  sanitizeUrl(v.thumbnail) ||
                  (ytId ? `https://img.youtube.com/vi/${ytId}/hqdefault.jpg` : '');
                const vert = isVerticalVideo(v);
                const isPicked = pickedId === v.id;
                const spanCls =
                  role === 'hero'
                    ? 'col-span-6 row-span-2'
                    : role === 'tall'
                    ? 'col-span-3 row-span-2'
                    : role === 'wide'
                    ? 'col-span-6 row-span-1'
                    : 'col-span-3 row-span-1';

                return (
                  <div
                    key={v.id}
                    onClick={() => handleTileClick(v.id)}
                    className={`group relative overflow-hidden rounded-lg border p-2 flex flex-col justify-between transition-all ${spanCls} ${
                      mode === 'manual' ? 'cursor-pointer hover:border-[var(--accent)]' : ''
                    }`}
                    style={{
                      borderColor: isPicked ? 'var(--accent)' : 'var(--border)',
                      backgroundColor: 'var(--surface)',
                      boxShadow: isPicked ? '0 0 0 2px var(--accent)' : undefined,
                    }}
                  >
                    {thumb && (
                      <img
                        src={thumb}
                        alt=""
                        className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-35"
                      />
                    )}
                    <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/85 via-black/45 to-black/35" />

                    {/* Top Bar */}
                    <div className="relative z-10 flex items-center justify-between gap-1 font-mono text-[9px]">
                      <span
                        className="rounded px-1.5 py-0.5 font-bold"
                        style={{ backgroundColor: 'rgba(0,0,0,0.7)', color: 'var(--accent)' }}
                      >
                        #{idx + 1} · {vert ? '9:16' : '16:9'}
                      </span>

                      {mode === 'manual' && (
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={(e) => nudgeRank(e, v.id, -1)}
                            title="Move earlier"
                            className="rounded bg-black/75 px-1 py-0.5 hover:text-[var(--accent)]"
                          >
                            <ChevronLeft className="h-2.5 w-2.5" />
                          </button>
                          <button
                            type="button"
                            onClick={(e) => nudgeRank(e, v.id, 1)}
                            title="Move later"
                            className="rounded bg-black/75 px-1 py-0.5 hover:text-[var(--accent)]"
                          >
                            <ChevronRight className="h-2.5 w-2.5" />
                          </button>
                          <button
                            type="button"
                            onClick={(e) => cycleVideoSpan(e, v.id, role)}
                            title="Cycle block size"
                            className="rounded bg-black/80 px-1.5 py-0.5 text-[8px] uppercase text-white hover:text-[var(--accent)]"
                          >
                            {VIDEO_SPAN_LABEL[role]}
                          </button>
                        </div>
                      )}
                    </div>

                    {/* Title */}
                    <div className="relative z-10 truncate font-display text-[11px] font-bold text-white">
                      {v.title || 'Untitled'}
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {kind === 'cad' && cadLayout && (
            <div className="grid grid-cols-12 auto-rows-[56px] gap-2 grid-flow-dense">
              {/* Lead Stage Slot */}
              <div
                className="col-span-6 row-span-2 rounded-lg border p-3 flex flex-col justify-between"
                style={{
                  borderColor: 'var(--accent)',
                  backgroundColor: 'rgba(0, 0, 0, 0.35)',
                }}
              >
                <div className="flex items-center justify-between font-mono text-[9px]">
                  <span style={{ color: 'var(--accent)' }}>LIVE 3D STAGE (DEFAULTS TO #1)</span>
                  <span className="opacity-65">6×2</span>
                </div>
                <div className="flex items-center justify-center opacity-50">
                  <Box className="h-7 w-7" style={{ color: 'var(--accent)' }} />
                </div>
                <div className="truncate font-display text-xs font-bold">
                  #1 · {cadLayout.orderedModels[0]?.title || 'No Model'}
                </div>
              </div>

              {cadLayout.orderedModels.map((m, idx) => {
                const span = cadLayout.spanMap.get(m.id) || 'compact';
                const fmt = normalizeFormat(m);
                const isPicked = pickedId === m.id;
                const spanCls = span === 'wide' ? 'col-span-6 row-span-1' : 'col-span-3 row-span-1';

                return (
                  <div
                    key={m.id}
                    onClick={() => handleTileClick(m.id)}
                    className={`relative overflow-hidden rounded-lg border p-2 flex flex-col justify-between transition-all ${spanCls} ${
                      mode === 'manual' ? 'cursor-pointer hover:border-[var(--accent)]' : ''
                    }`}
                    style={{
                      borderColor: isPicked ? 'var(--accent)' : 'var(--border)',
                      backgroundColor: 'var(--surface)',
                      boxShadow: isPicked ? '0 0 0 2px var(--accent)' : undefined,
                    }}
                  >
                    <div className="flex items-center justify-between gap-1 font-mono text-[9px]">
                      <span style={{ color: 'var(--accent)' }}>
                        #{idx + 1} · {fmt}
                      </span>

                      {mode === 'manual' && (
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={(e) => nudgeRank(e, m.id, -1)}
                            title="Move earlier"
                            className="rounded bg-black/50 px-1 py-0.5 hover:text-[var(--accent)]"
                          >
                            <ChevronLeft className="h-2.5 w-2.5" />
                          </button>
                          <button
                            type="button"
                            onClick={(e) => nudgeRank(e, m.id, 1)}
                            title="Move later"
                            className="rounded bg-black/50 px-1 py-0.5 hover:text-[var(--accent)]"
                          >
                            <ChevronRight className="h-2.5 w-2.5" />
                          </button>
                          <button
                            type="button"
                            onClick={(e) => toggleCadSpan(e, m.id, span)}
                            title="Toggle Compact / Wide"
                            className="rounded bg-black/60 px-1.5 py-0.5 text-[8px] uppercase hover:text-[var(--accent)]"
                          >
                            {span === 'wide' ? '6×1 Wide' : '3×1 Small'}
                          </button>
                        </div>
                      )}
                    </div>

                    <div className="flex items-center gap-1.5 min-w-0">
                      {fmt === 'OBJ' ? (
                        <Cpu className="h-3 w-3 shrink-0 opacity-60" />
                      ) : fmt === 'GLTF' ? (
                        <Layers className="h-3 w-3 shrink-0 opacity-60" />
                      ) : (
                        <Box className="h-3 w-3 shrink-0 opacity-60" />
                      )}
                      <span className="truncate font-display text-[11px] font-bold">{m.title}</span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
