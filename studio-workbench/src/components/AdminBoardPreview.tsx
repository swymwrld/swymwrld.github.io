import { useState } from 'react';
import {
  Box,
  Cpu,
  Eye,
  EyeOff,
  GripVertical,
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
import { useDragReorder } from '../lib/useDragReorder';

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

  const mode =
    kind === 'videos'
      ? content.videoLayoutMode || 'auto'
      : content.cadLayoutMode || 'auto';

  const setMode = (nextMode: 'auto' | 'manual') => {
    if (kind === 'videos') {
      onUpdateContent({ ...content, videoLayoutMode: nextMode });
    } else {
      onUpdateContent({ ...content, cadLayoutMode: nextMode });
    }
  };

  const dragScope = kind === 'videos' ? 'preview-videos' : 'preview-cad';
  const drag = useDragReorder(dragScope, (fromId, toId) => {
    if (kind === 'videos') {
      const fromIdx = content.videos.findIndex((v) => v.id === fromId);
      const toIdx = content.videos.findIndex((v) => v.id === toId);
      if (fromIdx >= 0 && toIdx >= 0) {
        onUpdateContent({
          ...content,
          videoLayoutMode: 'manual',
          videos: moveItem(content.videos, fromIdx, toIdx),
        });
      }
    } else {
      const fromIdx = content.models.findIndex((m) => m.id === fromId);
      const toIdx = content.models.findIndex((m) => m.id === toId);
      if (fromIdx >= 0 && toIdx >= 0) {
        onUpdateContent({
          ...content,
          cadLayoutMode: 'manual',
          models: moveItem(content.models, fromIdx, toIdx),
        });
      }
    }
  });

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
            <span>Manual Drag &amp; Layout</span>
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

      {/* Contextual Help */}
      <div className="text-xs font-mono opacity-75">
        {mode === 'auto' ? (
          <span>
            Auto arranges items cleanly by aspect ratio. Hold Left or Right click and drag any block below (or any row) to switch to Manual placement immediately.
          </span>
        ) : (
          <span>
            Manual mode active: hold Left or Right mouse button and drag any block directly onto another block to place it there. Click a block&apos;s size tag to resize it, then click Push to Live.
          </span>
        )}
      </div>

      {/* Live Scaled User-Panel Preview Grid */}
      {showPreview && (
        <div
          className="relative rounded-xl border p-3 select-none"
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
            <span>{mode.toUpperCase()} · HOLD &amp; DRAG TO REORDER</span>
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
                const isDragging = drag.draggingId === v.id;
                const isDropTarget = drag.overId === v.id && drag.draggingId !== v.id;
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
                    data-drag-scope={dragScope}
                    data-drag-id={v.id}
                    onMouseDown={(e) => drag.startDrag(e, v.id, v.title)}
                    onContextMenu={(e) => e.preventDefault()}
                    className={`group relative overflow-hidden rounded-lg border p-2 flex flex-col justify-between transition-all cursor-grab active:cursor-grabbing ${spanCls}`}
                    style={{
                      borderColor: isDropTarget ? 'var(--accent)' : 'var(--border)',
                      backgroundColor: 'var(--surface)',
                      opacity: isDragging ? 0.42 : 1,
                      boxShadow: isDropTarget ? '0 0 0 2px var(--accent)' : undefined,
                    }}
                  >
                    {thumb && (
                      <img
                        src={thumb}
                        alt=""
                        draggable={false}
                        className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-35"
                      />
                    )}
                    <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/85 via-black/45 to-black/35" />

                    {/* Top Bar */}
                    <div className="relative z-10 flex items-center justify-between gap-1 font-mono text-[9px]">
                      <span
                        className="inline-flex items-center gap-1 rounded px-1.5 py-0.5 font-bold"
                        style={{ backgroundColor: 'rgba(0,0,0,0.7)', color: 'var(--accent)' }}
                      >
                        <GripVertical className="h-2.5 w-2.5 opacity-75" />
                        #{idx + 1} · {vert ? '9:16' : '16:9'}
                      </span>

                      <button
                        type="button"
                        onMouseDown={(e) => e.stopPropagation()}
                        onClick={(e) => cycleVideoSpan(e, v.id, role)}
                        title="Click to resize block"
                        className="rounded bg-black/80 px-1.5 py-0.5 text-[8px] uppercase text-white hover:text-[var(--accent)]"
                      >
                        {VIDEO_SPAN_LABEL[role]}
                      </button>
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
                  <span style={{ color: 'var(--accent)' }}>LIVE 3D STAGE (#1 LEADS)</span>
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
                const isDragging = drag.draggingId === m.id;
                const isDropTarget = drag.overId === m.id && drag.draggingId !== m.id;
                const spanCls = span === 'wide' ? 'col-span-6 row-span-1' : 'col-span-3 row-span-1';

                return (
                  <div
                    key={m.id}
                    data-drag-scope={dragScope}
                    data-drag-id={m.id}
                    onMouseDown={(e) => drag.startDrag(e, m.id, m.title)}
                    onContextMenu={(e) => e.preventDefault()}
                    className={`relative overflow-hidden rounded-lg border p-2 flex flex-col justify-between transition-all cursor-grab active:cursor-grabbing ${spanCls}`}
                    style={{
                      borderColor: isDropTarget ? 'var(--accent)' : 'var(--border)',
                      backgroundColor: 'var(--surface)',
                      opacity: isDragging ? 0.42 : 1,
                      boxShadow: isDropTarget ? '0 0 0 2px var(--accent)' : undefined,
                    }}
                  >
                    <div className="flex items-center justify-between gap-1 font-mono text-[9px]">
                      <span className="inline-flex items-center gap-1" style={{ color: 'var(--accent)' }}>
                        <GripVertical className="h-2.5 w-2.5 opacity-75" />
                        #{idx + 1} · {fmt}
                      </span>

                      <button
                        type="button"
                        onMouseDown={(e) => e.stopPropagation()}
                        onClick={(e) => toggleCadSpan(e, m.id, span)}
                        title="Click to toggle Compact / Wide"
                        className="rounded bg-black/60 px-1.5 py-0.5 text-[8px] uppercase hover:text-[var(--accent)]"
                      >
                        {span === 'wide' ? '6×1 Wide' : '3×1 Small'}
                      </button>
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

      {/* Floating Drag Ghost Badge */}
      {drag.ghost && (
        <div
          className="pointer-events-none fixed z-[9998] -translate-x-1/2 -translate-y-1/2 rounded-full border px-3.5 py-1.5 font-mono text-xs font-bold shadow-2xl"
          style={{
            left: drag.ghost.x,
            top: drag.ghost.y,
            backgroundColor: 'var(--accent)',
            color: 'var(--accent-text)',
            borderColor: 'var(--ink)',
          }}
        >
          Moving: {drag.ghost.label}
        </div>
      )}
    </div>
  );
}
