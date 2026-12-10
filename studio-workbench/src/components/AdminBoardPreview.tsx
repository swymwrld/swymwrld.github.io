import { useState } from 'react';
import {
  Box,
  Cpu,
  Eye,
  EyeOff,
  GripVertical,
  Layers,
  Scissors,
  Sparkles,
  SlidersHorizontal,
} from 'lucide-react';
import type {
  CadBlockSpan,
  PortfolioContent,
  VideoBlockSpan,
} from '../types/portfolio';
import {
  BOOKING_TILE_ID,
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

const SPAN_ORDER: VideoBlockSpan[] = ['hero', 'tall', 'compact', 'wide'];
const SPAN_LABEL: Record<VideoBlockSpan, string> = {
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

  const bookingVisible = content.sectionVisibility?.bookingTile !== false;

  const setMode = (nextMode: 'auto' | 'manual') => {
    if (kind === 'videos') {
      onUpdateContent({ ...content, videoLayoutMode: nextMode });
    } else {
      onUpdateContent({ ...content, cadLayoutMode: nextMode });
    }
  };

  const toggleBookingVisible = () => {
    onUpdateContent({
      ...content,
      sectionVisibility: {
        ...(content.sectionVisibility || {}),
        bookingTile: !bookingVisible,
      },
    });
  };

  const dragScope = kind === 'videos' ? 'preview-videos' : 'preview-cad';
  const drag = useDragReorder(dragScope, (fromId, toId) => {
    if (kind === 'videos') {
      // Build full ordered list of IDs including BOOKING_TILE_ID
      const curOrder =
        content.videoBoardOrder && content.videoBoardOrder.length > 0
          ? [...content.videoBoardOrder]
          : [...content.videos.map((v) => v.id), BOOKING_TILE_ID];
      content.videos.forEach((v) => {
        if (!curOrder.includes(v.id)) curOrder.push(v.id);
      });
      if (!curOrder.includes(BOOKING_TILE_ID)) curOrder.push(BOOKING_TILE_ID);

      const fromIdx = curOrder.indexOf(fromId);
      const toIdx = curOrder.indexOf(toId);
      if (fromIdx >= 0 && toIdx >= 0) {
        const nextOrder = moveItem(curOrder, fromIdx, toIdx);
        // Sync content.videos array order to match the relative order in nextOrder
        const videoMap = new Map(content.videos.map((v) => [v.id, v]));
        const nextVideos = nextOrder
          .map((id) => videoMap.get(id))
          .filter((v): v is NonNullable<typeof v> => Boolean(v));

        onUpdateContent({
          ...content,
          videoLayoutMode: 'manual',
          videoBoardOrder: nextOrder,
          videos: nextVideos,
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
    const nextSpan = SPAN_ORDER[(SPAN_ORDER.indexOf(current) + 1) % SPAN_ORDER.length];
    onUpdateContent({
      ...content,
      videoLayoutMode: 'manual',
      videoLayoutSpans: { ...(content.videoLayoutSpans || {}), [id]: nextSpan },
    });
  };

  const cycleCadSpan = (e: React.MouseEvent, id: string, current: CadBlockSpan) => {
    e.stopPropagation();
    const nextSpan = SPAN_ORDER[(SPAN_ORDER.indexOf(current) + 1) % SPAN_ORDER.length] as CadBlockSpan;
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
          content.videoLayoutSpans || {},
          bookingVisible,
          content.videoBoardOrder
        )
      : null;

  const cadLayout =
    kind === 'cad'
      ? computeCadBoardLayout(content.models, mode, content.cadLayoutSpans || {})
      : null;

  return (
    <div className="space-y-4 border-b pb-6" style={{ borderColor: 'var(--border)' }}>
      {/* Auto vs Manual Switch & Preview Controls */}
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

        <div className="flex items-center gap-4">
          {kind === 'videos' && (
            <button
              type="button"
              onClick={toggleBookingVisible}
              className="inline-flex items-center gap-1.5 font-mono text-xs transition-opacity"
              style={{
                color: bookingVisible ? 'var(--accent)' : 'var(--ink-muted)',
                opacity: bookingVisible ? 1 : 0.65,
              }}
            >
              <Scissors className="h-3.5 w-3.5" />
              <span>Book CTA Tile: {bookingVisible ? 'ON' : 'OFF'}</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => setShowPreview((p) => !p)}
            className="inline-flex items-center gap-1.5 font-mono text-xs opacity-70 hover:opacity-100"
          >
            {showPreview ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
            <span>{showPreview ? 'Hide Live Preview' : 'Show Live Preview'}</span>
          </button>
        </div>
      </div>

      {/* Contextual Help */}
      <div className="text-xs font-mono opacity-75">
        {mode === 'auto' ? (
          <span>
            Auto arranges items cleanly by format &amp; aspect ratio. Hold Left or Right click and drag any block below (including Book an Edit or any row) to switch to Manual placement immediately.
          </span>
        ) : (
          <span>
            Manual mode active: hold Left or Right mouse button and drag any block (including Book an Edit) directly onto another block to place it there. Click a block&apos;s size tag to resize it, then click Push to Live.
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
              {videoLayout.items.map((entry, idx) => {
                if (entry.kind === 'booking') {
                  const role = entry.role;
                  const isDragging = drag.draggingId === BOOKING_TILE_ID;
                  const isDropTarget =
                    drag.overId === BOOKING_TILE_ID && drag.draggingId !== BOOKING_TILE_ID;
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
                      key={BOOKING_TILE_ID}
                      data-drag-scope={dragScope}
                      data-drag-id={BOOKING_TILE_ID}
                      onMouseDown={(e) =>
                        drag.startDrag(e, BOOKING_TILE_ID, 'Book an Edit Block')
                      }
                      onContextMenu={(e) => e.preventDefault()}
                      className={`group relative overflow-hidden rounded-lg border border-dashed p-2 flex flex-col justify-between transition-all cursor-grab active:cursor-grabbing ${spanCls}`}
                      style={{
                        borderColor: isDropTarget ? 'var(--accent)' : 'var(--accent)',
                        backgroundColor: 'rgba(0,0,0,0.35)',
                        opacity: isDragging ? 0.42 : 1,
                        boxShadow: isDropTarget ? '0 0 0 2px var(--accent)' : undefined,
                      }}
                    >
                      <div className="relative z-10 flex items-center justify-between gap-1 font-mono text-[9px]">
                        <span
                          className="inline-flex items-center gap-1 rounded px-1.5 py-0.5 font-bold"
                          style={{ backgroundColor: 'rgba(0,0,0,0.75)', color: 'var(--accent)' }}
                        >
                          <GripVertical className="h-2.5 w-2.5 opacity-75" />
                          #{idx + 1} · BOOK CTA
                        </span>

                        <button
                          type="button"
                          onMouseDown={(e) => e.stopPropagation()}
                          onClick={(e) => cycleVideoSpan(e, BOOKING_TILE_ID, role)}
                          title="Click to resize Book an Edit block"
                          className="rounded bg-black/80 px-1.5 py-0.5 text-[8px] uppercase text-white hover:text-[var(--accent)]"
                        >
                          {SPAN_LABEL[role]}
                        </button>
                      </div>

                      <div className="relative z-10 flex items-center justify-between gap-2 min-w-0">
                        <span className="truncate font-display text-[11px] font-bold text-white">
                          Need a bespoke reel or motion edit?
                        </span>
                        <span
                          className="shrink-0 rounded-full px-2 py-0.5 font-mono text-[8px] font-bold uppercase"
                          style={{ backgroundColor: 'var(--accent)', color: 'var(--accent-text)' }}
                        >
                          Book an Edit
                        </span>
                      </div>
                    </div>
                  );
                }

                const v = entry.video;
                const role = entry.role;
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
                        {SPAN_LABEL[role]}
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
              {cadLayout.orderedModels.map((m, idx) => {
                const span = cadLayout.spanMap.get(m.id) || 'compact';
                const fmt = normalizeFormat(m);
                const isDragging = drag.draggingId === m.id;
                const isDropTarget = drag.overId === m.id && drag.draggingId !== m.id;
                const spanCls =
                  span === 'hero'
                    ? 'col-span-6 row-span-2'
                    : span === 'tall'
                    ? 'col-span-3 row-span-2'
                    : span === 'wide'
                    ? 'col-span-6 row-span-1'
                    : 'col-span-3 row-span-1';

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
                        onClick={(e) => cycleCadSpan(e, m.id, span)}
                        title="Click to resize block"
                        className="rounded bg-black/60 px-1.5 py-0.5 text-[8px] uppercase hover:text-[var(--accent)]"
                      >
                        {SPAN_LABEL[span]}
                      </button>
                    </div>

                    <div className="flex items-center justify-center opacity-45">
                      {fmt === 'OBJ' ? (
                        <Cpu className="h-4 w-4" />
                      ) : fmt === 'GLTF' ? (
                        <Layers className="h-4 w-4" />
                      ) : (
                        <Box className="h-4 w-4" />
                      )}
                    </div>

                    <div className="truncate font-display text-[11px] font-bold">{m.title}</div>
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
