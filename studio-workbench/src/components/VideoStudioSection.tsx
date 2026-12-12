import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { ArrowUpRight, Play, Scissors, Smartphone, Monitor, X } from 'lucide-react';
import type { SiteCopy, VideoBlockSpan, VideoItem } from '../types/portfolio';
import { sanitizeUrl } from '../lib/security';
import { DEFAULT_SITE_COPY } from '../data/defaultCopy';
import { DecryptedText } from './reactbits/DecryptedText';
import { SplitText } from './reactbits/SplitText';
import { SpotlightCard } from './reactbits/SpotlightCard';

export function parseYTId(url?: string): string {
  if (!url) return '';
  const m = String(url).match(
    /(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/embed\/|youtube\.com\/shorts\/)([A-Za-z0-9_-]{6,})/
  );
  return m ? m[1] : '';
}

export interface InstagramEmbedInfo {
  kind: 'reel' | 'p' | 'tv';
  code: string;
  embedUrl: string;
  canonicalUrl: string;
}

export function parseInstagramEmbed(url?: string): InstagramEmbedInfo | null {
  if (!url) return null;
  const match = String(url).match(
    /instagram\.com\/(?:reel|reels|p|tv)\/([A-Za-z0-9_-]+)/i
  );
  if (!match) return null;
  const lower = String(url).toLowerCase();
  const kind: 'reel' | 'p' | 'tv' = lower.includes('/tv/')
    ? 'tv'
    : lower.includes('/p/')
    ? 'p'
    : 'reel';
  const code = match[1];
  return {
    kind,
    code,
    embedUrl: `https://www.instagram.com/${kind}/${code}/embed/?cr=1&v=14`,
    canonicalUrl: `https://www.instagram.com/${kind}/${code}/`,
  };
}

export function getYouTubeThumbUrl(ytId: string, highRes = true): string {
  return `https://img.youtube.com/vi/${ytId}/${highRes ? 'maxresdefault' : 'hqdefault'}.jpg`;
}

export function isVerticalVideo(v: VideoItem): boolean {
  if (v.aspectRatio === 'vertical') return true;
  if (v.aspectRatio === 'horizontal') return false;
  const u = String(urlLower(v)).toLowerCase();
  if (
    u.includes('/shorts/') ||
    u.includes('/reel/') ||
    u.includes('/reels/') ||
    u.includes('instagram.com/') ||
    u.includes('tiktok.com')
  ) {
    return true;
  }
  const t = String(v.type || '').toLowerCase();
  return t.includes('short') || t.includes('reel') || t.includes('vertical');
}

function urlLower(v: VideoItem): string {
  return v.url || '';
}

export type CutBlockRole = VideoBlockSpan;
export const BOOKING_TILE_ID = '__booking_cta__';

export type VideoBoardItem =
  | { kind: 'video'; video: VideoItem; role: VideoBlockSpan; cutNumber: number }
  | { kind: 'booking'; id: typeof BOOKING_TILE_ID; role: VideoBlockSpan };

export function computeVideoBoardLayout(
  filtered: VideoItem[],
  filter: string,
  layoutMode: 'auto' | 'manual' = 'auto',
  manualSpans: Record<string, VideoBlockSpan> = {},
  includeBooking = false,
  boardOrder?: string[]
): { orderedFiltered: VideoItem[]; roleMap: Map<string, VideoBlockSpan>; items: VideoBoardItem[] } {
  const roleMap = new Map<string, VideoBlockSpan>();

  if (layoutMode === 'manual') {
    const videoById = new Map(filtered.map((v) => [v.id, v]));
    const baseIds =
      boardOrder && boardOrder.length > 0
        ? [...boardOrder]
        : [...filtered.map((v) => v.id), BOOKING_TILE_ID];

    // Ensure every visible video & booking tile is present without duplicates
    filtered.forEach((v) => {
      if (!baseIds.includes(v.id)) baseIds.push(v.id);
    });
    if (!baseIds.includes(BOOKING_TILE_ID)) {
      baseIds.push(BOOKING_TILE_ID);
    }

    const items: VideoBoardItem[] = [];
    const orderedFiltered: VideoItem[] = [];
    let cutIdx = 0;

    baseIds.forEach((id) => {
      if (id === BOOKING_TILE_ID) {
        if (!includeBooking) return;
        const role = manualSpans[BOOKING_TILE_ID] || 'wide';
        roleMap.set(BOOKING_TILE_ID, role);
        items.push({ kind: 'booking', id: BOOKING_TILE_ID, role });
        return;
      }
      const v = videoById.get(id);
      if (!v) return;
      cutIdx += 1;
      const custom = manualSpans[v.id];
      const role = custom || (isVerticalVideo(v) ? 'tall' : cutIdx === 1 ? 'hero' : 'compact');
      roleMap.set(v.id, role);
      orderedFiltered.push(v);
      items.push({ kind: 'video', video: v, role, cutNumber: cutIdx });
    });

    return { orderedFiltered, roleMap, items };
  }

  // Auto mode: pack horizontal (16:9) & vertical (9:16) cuts cleanly
  const rawHoriz = filtered.filter((v) => !isVerticalVideo(v));
  const rawVert = filtered.filter((v) => isVerticalVideo(v));
  if (filter === 'all' && rawHoriz.length > 1) {
    const carIdx = rawHoriz.findIndex((v) => (v.title || '').toLowerCase().includes('car'));
    if (carIdx > 0) {
      const [carLead] = rawHoriz.splice(carIdx, 1);
      rawHoriz.unshift(carLead);
    }
  }

  const orderedFiltered: VideoItem[] = [];
  if (rawHoriz.length > 0) {
    orderedFiltered.push(rawHoriz[0]);
    roleMap.set(rawHoriz[0].id, 'hero');
  }
  if (rawVert.length > 0) {
    orderedFiltered.push(rawVert[0]);
    roleMap.set(rawVert[0].id, 'tall');
  }
  if (rawHoriz.length >= 3) {
    orderedFiltered.push(rawHoriz[1], rawHoriz[2]);
    roleMap.set(rawHoriz[1].id, 'compact');
    roleMap.set(rawHoriz[2].id, 'compact');
  } else if (rawHoriz.length === 2) {
    orderedFiltered.push(rawHoriz[1]);
    roleMap.set(rawHoriz[1].id, rawVert.length >= 1 ? 'wide' : 'compact');
  }

  rawVert.slice(1).forEach((v) => {
    orderedFiltered.push(v);
    roleMap.set(v.id, 'tall');
  });

  rawHoriz.slice(3).forEach((v) => {
    orderedFiltered.push(v);
    roleMap.set(v.id, 'wide');
  });

  const items: VideoBoardItem[] = orderedFiltered.map((v, idx) => ({
    kind: 'video',
    video: v,
    role: roleMap.get(v.id) || 'compact',
    cutNumber: idx + 1,
  }));

  if (includeBooking) {
    const bRole = manualSpans[BOOKING_TILE_ID] || 'wide';
    roleMap.set(BOOKING_TILE_ID, bRole);
    items.push({ kind: 'booking', id: BOOKING_TILE_ID, role: bRole });
  }

  return { orderedFiltered, roleMap, items };
}

interface VideoStudioSectionProps {
  videos: VideoItem[];
  activeVideo: VideoItem | null;
  onSelectVideo: (video: VideoItem | null) => void;
  onOpenBooking?: () => void;
  copy?: SiteCopy['studio'];
  layoutMode?: 'auto' | 'manual';
  manualSpans?: Record<string, VideoBlockSpan>;
  boardOrder?: string[];
  showBookingTile?: boolean;
}

export function VideoStudioSection({
  videos,
  activeVideo,
  onSelectVideo,
  onOpenBooking,
  copy = DEFAULT_SITE_COPY.studio,
  layoutMode = 'auto',
  manualSpans = {},
  boardOrder,
  showBookingTile = true,
}: VideoStudioSectionProps) {
  const [filter, setFilter] = useState<'all' | 'car' | 'commercial' | 'amv' | 'vertical'>('all');

  useEffect(() => {
    if (!activeVideo) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onSelectVideo(null);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [activeVideo, onSelectVideo]);

  if (!videos || !videos.length) return null;

  const filtered = videos.filter((v) => {
    const title = (v.title || '').toLowerCase();
    if (filter === 'vertical') return isVerticalVideo(v);
    if (filter === 'car') return title.includes('car') || title.includes('velocity');
    if (filter === 'commercial') return title.includes('ugc') || title.includes('property');
    if (filter === 'amv') return title.includes('amv') || title.includes('slayer') || title.includes('chainsaw');
    return true;
  });

  const includeBooking = Boolean(onOpenBooking && filter === 'all' && showBookingTile);
  const { items: boardItems } = computeVideoBoardLayout(
    filtered,
    filter,
    layoutMode,
    manualSpans,
    includeBooking,
    boardOrder
  );

  return (
    <section
      id="studio"
      className="adaptive-section relative"
    >
      <div className="mb-10 flex flex-wrap items-end justify-between gap-6">
        <div>
          <span className="font-mono text-xs uppercase tracking-widest" style={{ color: 'var(--accent)' }}>
            <DecryptedText text={copy.eyebrow} />
          </span>
          <SplitText
            as="h2"
            text={copy.heading}
            className="mt-2 font-display text-3xl sm:text-5xl font-bold"
          />
          <p className="mt-2 text-sm opacity-75 max-w-xl">
            {copy.subtitle}
          </p>
        </div>

        {/* Client-Friendly Filter Pills */}
        <div
          className="inline-flex flex-wrap items-center gap-1 rounded-full border p-1.5"
          style={{ backgroundColor: 'var(--surface)', borderColor: 'var(--border)' }}
        >
          {[
            { id: 'all', label: `All (${videos.length})` },
            { id: 'car', label: 'Car & Velocity' },
            { id: 'commercial', label: 'UGC & Property' },
            { id: 'amv', label: 'AMV' },
            { id: 'vertical', label: '9:16 Reels' },
          ].map((tab) => {
            const active = filter === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setFilter(tab.id as any)}
                className="rounded-full px-3.5 py-1.5 font-mono text-[11px] uppercase tracking-wider transition-all"
                style={{
                  backgroundColor: active ? 'var(--accent)' : 'transparent',
                  color: active ? 'var(--accent-text)' : 'var(--ink-muted)',
                  fontWeight: active ? 700 : 500,
                }}
              >
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Cutting-Mat Bento Specimen Tray */}
      <div
        className="relative rounded-2xl border p-3 sm:p-4"
        style={{
          borderColor: 'var(--mat-ruler)',
          backgroundColor: 'rgba(0, 0, 0, 0.16)',
          backgroundImage: `
            linear-gradient(to right, var(--mat-minor) 1px, transparent 1px),
            linear-gradient(to bottom, var(--mat-minor) 1px, transparent 1px)
          `,
          backgroundSize: '24px 24px',
        }}
      >
        {/* Corner Cutting-Mat Registration Crosshairs */}
        <span
          className="pointer-events-none absolute -top-2 -left-2 font-mono text-xs leading-none"
          style={{ color: 'var(--mat-ruler)' }}
        >
          +
        </span>
        <span
          className="pointer-events-none absolute -top-2 -right-2 font-mono text-xs leading-none"
          style={{ color: 'var(--mat-ruler)' }}
        >
          +
        </span>
        <span
          className="pointer-events-none absolute -bottom-2 -left-2 font-mono text-xs leading-none"
          style={{ color: 'var(--mat-ruler)' }}
        >
          +
        </span>
        <span
          className="pointer-events-none absolute -bottom-2 -right-2 font-mono text-xs leading-none"
          style={{ color: 'var(--mat-ruler)' }}
        >
          +
        </span>

        {/* Tray Ruler Header Strip */}
        <div
          className="mb-3 flex flex-wrap items-center justify-between gap-2 border-b px-1 pb-2.5 font-mono text-[10px] uppercase tracking-widest"
          style={{ borderColor: 'var(--border)', color: 'var(--ink-muted)' }}
        >
          <span className="inline-flex items-center gap-2">
            <span
              className="inline-block h-1.5 w-1.5 rounded-full"
              style={{ backgroundColor: 'var(--accent)' }}
            />
            {copy.boardLabel}
          </span>
          <span>
            DISPLAYING {filtered.length} {filtered.length === 1 ? 'CUT' : 'CUTS'} · 16:9 &amp; 9:16 NATIVE
          </span>
        </div>

        {/* Dense Multi-Ratio Bento Grid (Mobile 2-col -> Tablet 4-col -> Desktop/TV 12-col) */}
        <div className="grid grid-cols-2 auto-rows-[160px] gap-2.5 grid-flow-dense sm:grid-cols-4 sm:auto-rows-[185px] sm:gap-3 lg:grid-cols-12 lg:auto-rows-[215px] 2xl:auto-rows-[235px]">
          {boardItems.map((entry) => {
            if (entry.kind === 'booking') {
              const bRole = entry.role;
              const bSpanClass =
                bRole === 'tall'
                  ? 'col-span-1 row-span-2 sm:col-span-2 sm:row-span-2 lg:col-span-3 lg:row-span-2'
                  : bRole === 'hero'
                  ? 'col-span-2 row-span-1 sm:col-span-4 sm:row-span-2 lg:col-span-6 lg:row-span-2'
                  : bRole === 'compact'
                  ? 'col-span-2 row-span-1 sm:col-span-2 sm:row-span-1 lg:col-span-3 lg:row-span-1'
                  : 'col-span-2 row-span-1 sm:col-span-4 sm:row-span-1 lg:col-span-6 lg:row-span-1';

              const isWideRow = bRole === 'wide';
              return (
                <SpotlightCard
                  key={BOOKING_TILE_ID}
                  onClick={onOpenBooking}
                  cursorLabel="BOOK"
                  className={`group cursor-pointer p-4 transition-all duration-300 hover:-translate-y-0.5 hover:border-[var(--accent)] ${bSpanClass}`}
                >
                  <div
                    className={`flex h-full ${
                      isWideRow
                        ? 'items-center justify-between gap-3 sm:gap-4'
                        : 'flex-col justify-between gap-3'
                    }`}
                  >
                    <div className="space-y-1 min-w-0">
                      <span
                        className="inline-flex items-center gap-1.5 font-mono text-[9px] sm:text-[10px] uppercase tracking-widest"
                        style={{ color: 'var(--accent)' }}
                      >
                        <Scissors className="h-3 w-3 sm:h-3.5 sm:w-3.5" /> {copy.bookingTileEyebrow}
                      </span>
                      <h3
                        className={`font-display font-bold leading-snug ${
                          bRole === 'hero'
                            ? 'text-xl sm:text-3xl'
                            : bRole === 'compact'
                            ? 'text-base sm:text-lg line-clamp-2'
                            : 'text-base sm:text-xl lg:text-2xl'
                        }`}
                      >
                        {copy.bookingTileHeading}
                      </h3>
                      <p
                        className={`${
                          bRole === 'compact' ? 'hidden' : 'hidden sm:block'
                        } text-xs max-w-md line-clamp-2`}
                        style={{ color: 'var(--ink-muted)' }}
                      >
                        {copy.bookingTileDesc}
                      </p>
                    </div>

                    <div
                      className="inline-flex shrink-0 items-center justify-center gap-1.5 sm:gap-2 self-start rounded-full px-3.5 py-2 sm:px-5 sm:py-2.5 font-mono text-[11px] sm:text-xs font-bold uppercase tracking-wider transition-transform duration-300 group-hover:scale-105"
                      style={{ backgroundColor: 'var(--accent)', color: 'var(--accent-text)' }}
                    >
                      <span>{copy.bookingTileCta}</span>
                      <ArrowUpRight className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                    </div>
                  </div>
                </SpotlightCard>
              );
            }

            const video = entry.video;
            const role = entry.role;
            const ytId = parseYTId(video.url);
            const igInfo = parseInstagramEmbed(video.url);
            const vert = isVerticalVideo(video);
            const thumb =
              sanitizeUrl(video.thumbnail) ||
              (ytId ? getYouTubeThumbUrl(ytId, true) : '');
            const cutCode = `CUT-${String(entry.cutNumber).padStart(2, '0')}`;

            const spanClass =
              role === 'tall'
                ? 'col-span-1 row-span-2 sm:col-span-2 sm:row-span-2 lg:col-span-3 lg:row-span-2'
                : role === 'hero'
                ? 'col-span-2 row-span-1 sm:col-span-4 sm:row-span-2 lg:col-span-6 lg:row-span-2'
                : role === 'compact'
                ? 'col-span-2 row-span-1 sm:col-span-2 sm:row-span-1 lg:col-span-3 lg:row-span-1'
                : 'col-span-2 row-span-1 sm:col-span-4 sm:row-span-1 lg:col-span-6 lg:row-span-1';

            // Wide Strip Block (side-by-side 16:9 media + cutting-mat spec card)
            if (role === 'wide') {
              return (
                <SpotlightCard
                  key={video.id}
                  onClick={() => onSelectVideo(video)}
                  cursorLabel="PLAY"
                  className={`group cursor-pointer p-2.5 transition-all duration-300 hover:-translate-y-0.5 hover:border-[var(--accent)] ${spanClass}`}
                >
                  <div className="grid h-full grid-cols-[130px_1fr] gap-3 sm:grid-cols-[220px_1fr] md:grid-cols-[240px_1fr] items-stretch">
                    <div
                      className="relative h-full min-h-[110px] overflow-hidden rounded-lg border bg-black"
                      style={{ borderColor: 'var(--border)' }}
                    >
                      {thumb ? (
                        <img
                          src={thumb}
                          alt={video.title}
                          loading="lazy"
                          onError={(e) => {
                            if (ytId && !e.currentTarget.dataset.fb) {
                              e.currentTarget.dataset.fb = '1';
                              e.currentTarget.src = getYouTubeThumbUrl(ytId, false);
                            }
                          }}
                          className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                        />
                      ) : (
                        <div className="flex h-full items-center justify-center bg-gradient-to-br from-neutral-900 to-black font-mono text-[10px] uppercase tracking-wider opacity-70">
                          {igInfo ? 'Instagram Reel' : 'Preview Unavailable'}
                        </div>
                      )}
                      <div className="absolute inset-0 flex items-center justify-center bg-black/25 transition-colors group-hover:bg-black/10">
                        <div
                          className="flex h-10 w-10 items-center justify-center rounded-full shadow-lg transition-transform duration-300 group-hover:scale-110"
                          style={{ backgroundColor: 'var(--accent)', color: 'var(--accent-text)' }}
                        >
                          <Play className="h-4 w-4 fill-current ml-0.5" />
                        </div>
                      </div>
                    </div>

                    <div className="flex flex-col justify-between py-1 pr-2">
                      <div>
                        <div className="flex items-center justify-between gap-2 font-mono text-[10px] uppercase tracking-widest">
                          <span style={{ color: 'var(--accent)' }}>{cutCode}</span>
                          <span className="opacity-60">{video.type || '16:9 Cut'}</span>
                        </div>
                        <h3 className="mt-2 font-display text-lg font-bold leading-snug line-clamp-2">
                          {video.title}
                        </h3>
                        {video.description && (
                          <p
                            className="mt-1.5 line-clamp-2 text-xs leading-relaxed"
                            style={{ color: 'var(--ink-muted)' }}
                          >
                            {video.description}
                          </p>
                        )}
                      </div>

                      <div
                        className="mt-1 sm:mt-2 flex items-center justify-between border-t pt-1.5 sm:pt-2 font-mono text-[9px] sm:text-[10px] uppercase tracking-wider opacity-75"
                        style={{ borderColor: 'var(--border)' }}
                      >
                        <span className="inline-flex items-center gap-1.5">
                          <Monitor className="h-3 w-3" /> <span className="hidden sm:inline">16:9 Widescreen</span><span className="sm:hidden">16:9</span>
                        </span>
                        <span style={{ color: 'var(--accent)' }}>Watch ↗</span>
                      </div>
                    </div>
                  </div>
                </SpotlightCard>
              );
            }

            // Full-Bleed Bento Block (Hero 6×2, Tall 9:16 3×2, Compact 16:9 3×1)
            return (
              <SpotlightCard
                key={video.id}
                onClick={() => onSelectVideo(video)}
                cursorLabel="PLAY"
                className={`group relative cursor-pointer p-1.5 transition-all duration-300 hover:-translate-y-0.5 hover:border-[var(--accent)] ${spanClass}`}
              >
                <div
                  className="relative h-full w-full overflow-hidden rounded-lg border bg-black"
                  style={{ borderColor: 'var(--border)' }}
                >
                  {thumb ? (
                    <img
                      src={thumb}
                      alt={video.title}
                      loading="lazy"
                      onError={(e) => {
                        if (ytId && !e.currentTarget.dataset.fb) {
                          e.currentTarget.dataset.fb = '1';
                          e.currentTarget.src = getYouTubeThumbUrl(ytId, false);
                        }
                      }}
                      className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                    />
                  ) : (
                    <div className="flex h-full flex-col items-center justify-center gap-1 bg-gradient-to-br from-neutral-900 to-black px-3 text-center font-mono text-[10px] uppercase tracking-widest opacity-70">
                      <span>{igInfo ? 'Instagram Reel' : 'Preview Unavailable'}</span>
                    </div>
                  )}

                  {/* Readability Scrim */}
                  <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/90 via-black/25 to-black/40 transition-opacity duration-300 group-hover:via-black/15" />

                  {/* Cutting-Mat Corner Registration Tick */}
                  <div className="pointer-events-none absolute inset-2">
                    <span
                      className="absolute left-0 top-0 h-2.5 w-2.5 border-l border-t opacity-45"
                      style={{ borderColor: 'var(--accent)' }}
                    />
                    <span
                      className="absolute right-0 top-0 h-2.5 w-2.5 border-r border-t opacity-45"
                      style={{ borderColor: 'var(--accent)' }}
                    />
                  </div>

                  {/* Top Strip: Cut Spec + Format Badge */}
                  <div className="absolute left-3 right-3 top-3 flex items-center justify-between gap-2">
                    <span
                      className="rounded-md bg-black/75 px-2 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wider backdrop-blur-md"
                      style={{ color: 'var(--accent)' }}
                    >
                      {cutCode}
                    </span>
                    <span className="inline-flex items-center gap-1 rounded-full bg-black/75 px-2.5 py-0.5 font-mono text-[10px] uppercase tracking-wider text-white/90 backdrop-blur-md">
                      {vert ? <Smartphone className="h-3 w-3" /> : <Monitor className="h-3 w-3" />}
                      {vert ? '9:16' : '16:9'}
                    </span>
                  </div>

                  {/* Centered Play Disc */}
                  <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
                    <div
                      className={`flex items-center justify-center rounded-full shadow-xl transition-transform duration-300 group-hover:scale-110 ${
                        role === 'hero' ? 'h-14 w-14' : role === 'compact' ? 'h-10 w-10' : 'h-12 w-12'
                      }`}
                      style={{ backgroundColor: 'var(--accent)', color: 'var(--accent-text)' }}
                    >
                      <Play className="h-4 w-4 fill-current ml-0.5" />
                    </div>
                  </div>

                  {/* Bottom Metadata Overlay */}
                  <div className="absolute bottom-0 left-0 right-0 p-3.5 sm:p-4">
                    <div className="font-mono text-[10px] uppercase tracking-widest text-white/70">
                      {video.type || (vert ? 'Vertical Reel' : 'Widescreen Edit')}
                    </div>
                    <h3
                      className={`mt-0.5 font-display font-bold leading-tight text-white ${
                        role === 'hero'
                          ? 'text-xl sm:text-2xl'
                          : role === 'compact'
                          ? 'text-sm line-clamp-1'
                          : 'text-base sm:text-lg line-clamp-2'
                      }`}
                    >
                      {video.title}
                    </h3>
                    {role === 'hero' && video.description && (
                      <p className="mt-1 line-clamp-2 max-w-lg text-xs text-white/75">
                        {video.description}
                      </p>
                    )}
                  </div>
                </div>
              </SpotlightCard>
            );
          })}
        </div>
      </div>

      {/* Video Player Modal via Portal */}
      {activeVideo &&
        createPortal(
          <VideoPlayerModal
            key={activeVideo.id}
            video={activeVideo}
            onClose={() => onSelectVideo(null)}
          />,
          document.body
        )}
    </section>
  );
}

function VideoPlayerModal({ video, onClose }: { video: VideoItem; onClose: () => void }) {
  const iframeRef = useRef<HTMLIFrameElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const fadeRafRef = useRef<number | null>(null);
  const fallbackTimerRef = useRef<number | null>(null);
  const hasFadedInRef = useRef(false);

  const vert = isVerticalVideo(video);
  const ytId = parseYTId(video.url);
  const igEmbed = !ytId ? parseInstagramEmbed(video.url) : null;
  const directUrl = !ytId && !igEmbed ? sanitizeUrl(video.fileUrl || video.url) : '';

  const cancelFade = () => {
    if (fadeRafRef.current !== null) {
      cancelAnimationFrame(fadeRafRef.current);
      fadeRafRef.current = null;
    }
  };

  const sendYtCommand = (func: string, args: unknown[] = []) => {
    try {
      iframeRef.current?.contentWindow?.postMessage(
        JSON.stringify({ event: 'command', func, args }),
        '*'
      );
    } catch {
      // ignore cross-origin postMessage readiness errors
    }
  };

  const forceYouTubeHdQuality = () => {
    sendYtCommand('setPlaybackQualityRange', ['hd1080', 'highres']);
    sendYtCommand('setPlaybackQuality', ['hd1080']);
  };

  const fadeInYouTubeAudio = () => {
    if (hasFadedInRef.current) return;
    hasFadedInRef.current = true;
    cancelFade();
    const duration = 750;
    const start = performance.now();
    sendYtCommand('setVolume', [0]);
    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - t, 2);
      sendYtCommand('setVolume', [Math.round(eased * 100)]);
      if (t < 1) {
        fadeRafRef.current = requestAnimationFrame(tick);
      } else {
        fadeRafRef.current = null;
      }
    };
    fadeRafRef.current = requestAnimationFrame(tick);
  };

  const fadeInHtmlVideoAudio = (el: HTMLVideoElement) => {
    if (hasFadedInRef.current) return;
    hasFadedInRef.current = true;
    cancelFade();
    el.volume = 0;
    const duration = 750;
    const start = performance.now();
    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - t, 2);
      el.volume = Math.max(0, Math.min(1, eased));
      if (t < 1) {
        fadeRafRef.current = requestAnimationFrame(tick);
      } else {
        fadeRafRef.current = null;
      }
    };
    fadeRafRef.current = requestAnimationFrame(tick);
  };

  useEffect(() => {
    if (!ytId) return;
    const onMessage = (event: MessageEvent) => {
      if (
        event.origin !== 'https://www.youtube-nocookie.com' &&
        event.origin !== 'https://www.youtube.com'
      ) {
        return;
      }
      try {
        const data = typeof event.data === 'string' ? JSON.parse(event.data) : event.data;
        if (!data || typeof data !== 'object') return;
        if (data.event === 'onReady') {
          forceYouTubeHdQuality();
          fadeInYouTubeAudio();
        } else if (data.event === 'infoDelivery' && data.info) {
          const st = data.info.playerState;
          if (st === 1 || st === 3) {
            forceYouTubeHdQuality();
            fadeInYouTubeAudio();
          }
        }
      } catch {
        // ignore non-JSON messages
      }
    };
    window.addEventListener('message', onMessage);
    return () => {
      window.removeEventListener('message', onMessage);
      cancelFade();
    };
  }, [ytId]);

  useEffect(() => {
    return () => {
      cancelFade();
      if (fallbackTimerRef.current !== null) {
        window.clearTimeout(fallbackTimerRef.current);
        fallbackTimerRef.current = null;
      }
    };
  }, []);

  const handleYouTubeLoad = () => {
    try {
      iframeRef.current?.contentWindow?.postMessage(
        JSON.stringify({ event: 'listening', id: 1, channel: 'widget' }),
        '*'
      );
    } catch {
      // ignore
    }
    sendYtCommand('setVolume', [0]);
    forceYouTubeHdQuality();

    // Safety fallback so video sound is never left muted if player postMessage lags
    if (fallbackTimerRef.current !== null) {
      window.clearTimeout(fallbackTimerRef.current);
    }
    fallbackTimerRef.current = window.setTimeout(() => {
      fallbackTimerRef.current = null;
      if (!hasFadedInRef.current) {
        forceYouTubeHdQuality();
        fadeInYouTubeAudio();
      }
    }, 650);
  };

  const ytOrigin =
    typeof window !== 'undefined' && window.location?.origin
      ? `&origin=${encodeURIComponent(window.location.origin)}`
      : '';

  return (
    <div
      className="fixed inset-0 z-[200] flex items-center justify-center bg-black/90 p-4"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className={`relative rounded-2xl border overflow-hidden shadow-2xl ${
          vert ? 'w-[min(420px,92vw,calc(78vh*9/16))]' : 'w-[min(1120px,94vw,calc(80vh*16/9))]'
        }`}
        style={{ backgroundColor: 'var(--surface)', borderColor: 'var(--accent)' }}
      >
        <div
          className="flex items-center justify-between px-5 py-3.5 border-b"
          style={{ borderColor: 'var(--border)' }}
        >
          <div className="truncate pr-4">
            <span
              className="font-mono text-[10px] uppercase tracking-widest"
              style={{ color: 'var(--accent)' }}
            >
              {igEmbed
                ? 'INSTAGRAM REEL · VIDEO ONLY'
                : vert
                ? '9:16 VERTICAL REEL · 1080P+'
                : '16:9 WIDESCREEN CUT · 1080P+'}
            </span>
            <h3 className="font-display text-base font-bold truncate">{video.title}</h3>
          </div>
          <div className="flex items-center gap-2">
            {igEmbed && (
              <a
                href={igEmbed.canonicalUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="rounded-full border px-3 py-1 font-mono text-[10px] uppercase tracking-wider opacity-75 hover:opacity-100"
                style={{ borderColor: 'var(--border)' }}
              >
                Open ↗
              </a>
            )}
            <button
              onClick={onClose}
              aria-label="Close video player"
              className="rounded-full border p-1.5 opacity-80 hover:opacity-100"
              style={{ borderColor: 'var(--border)' }}
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div
          className={`w-full bg-black mx-auto overflow-hidden relative ${
            vert ? 'aspect-[9/16]' : 'aspect-video'
          }`}
        >
          {ytId ? (
            <iframe
              ref={iframeRef}
              onLoad={handleYouTubeLoad}
              src={`https://www.youtube-nocookie.com/embed/${ytId}?autoplay=1&rel=0&modestbranding=1&playsinline=1&enablejsapi=1&vq=hd1080&hd=1${ytOrigin}`}
              title={video.title}
              allow="autoplay; encrypted-media; fullscreen"
              referrerPolicy="strict-origin-when-cross-origin"
              allowFullScreen
              className="h-full w-full border-0"
            />
          ) : igEmbed ? (
            /* Crop out Instagram's 54px top header bar + bottom/side engagement details */
            <div className="relative h-full w-full overflow-hidden bg-black">
              <iframe
                src={igEmbed.embedUrl}
                title={video.title}
                scrolling="no"
                allow="autoplay; encrypted-media; fullscreen"
                referrerPolicy="strict-origin-when-cross-origin"
                className="absolute border-0 bg-black"
                style={{
                  top: '-55px',
                  left: '-2px',
                  width: 'calc(100% + 4px)',
                  height: 'calc(100% + 260px)',
                }}
              />
            </div>
          ) : directUrl ? (
            <video
              ref={videoRef}
              src={directUrl}
              controls
              autoPlay
              playsInline
              onLoadedMetadata={(e) => {
                if (!hasFadedInRef.current) e.currentTarget.volume = 0;
              }}
              onPlay={(e) => fadeInHtmlVideoAudio(e.currentTarget)}
              className="h-full w-full"
            />
          ) : (
            <div className="flex h-full items-center justify-center font-mono text-xs opacity-60">
              No video source configured
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
