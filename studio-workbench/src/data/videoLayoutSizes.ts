import type { VideoBlockSpan } from '../types/portfolio';

export interface VideoSpanMeta {
  id: VideoBlockSpan;
  label: string;
  shortLabel: string;
  cols: number;
  rows: number;
  group: '1-row' | '2-row';
  userClass: string;
  previewClass: string;
  isStrip: boolean;
}

export const VIDEO_BLOCK_SIZES: VideoSpanMeta[] = [
  {
    id: 'compact',
    label: '3×1 · Quarter Row',
    shortLabel: '3×1',
    cols: 3,
    rows: 1,
    group: '1-row',
    userClass: 'col-span-2 row-span-1 sm:col-span-2 sm:row-span-1 lg:col-span-3 lg:row-span-1',
    previewClass: 'col-span-3 row-span-1',
    isStrip: false,
  },
  {
    id: 'wide4',
    label: '4×1 · One-Third Row',
    shortLabel: '4×1',
    cols: 4,
    rows: 1,
    group: '1-row',
    userClass: 'col-span-2 row-span-1 sm:col-span-2 sm:row-span-1 lg:col-span-4 lg:row-span-1',
    previewClass: 'col-span-4 row-span-1',
    isStrip: false,
  },
  {
    id: 'wide',
    label: '6×1 · Half Width Strip',
    shortLabel: '6×1',
    cols: 6,
    rows: 1,
    group: '1-row',
    userClass: 'col-span-2 row-span-1 sm:col-span-4 sm:row-span-1 lg:col-span-6 lg:row-span-1',
    previewClass: 'col-span-6 row-span-1',
    isStrip: true,
  },
  {
    id: 'wide9',
    label: '9×1 · Wide 3/4 Strip',
    shortLabel: '9×1',
    cols: 9,
    rows: 1,
    group: '1-row',
    userClass: 'col-span-2 row-span-1 sm:col-span-4 sm:row-span-1 lg:col-span-9 lg:row-span-1',
    previewClass: 'col-span-9 row-span-1',
    isStrip: true,
  },
  {
    id: 'banner',
    label: '12×1 · Full Row Strip',
    shortLabel: '12×1',
    cols: 12,
    rows: 1,
    group: '1-row',
    userClass: 'col-span-2 row-span-1 sm:col-span-4 sm:row-span-1 lg:col-span-12 lg:row-span-1',
    previewClass: 'col-span-12 row-span-1',
    isStrip: true,
  },
  {
    id: 'tall',
    label: '3×2 · Vertical 9:16',
    shortLabel: '3×2',
    cols: 3,
    rows: 2,
    group: '2-row',
    userClass: 'col-span-1 row-span-2 sm:col-span-2 sm:row-span-2 lg:col-span-3 lg:row-span-2',
    previewClass: 'col-span-3 row-span-2',
    isStrip: false,
  },
  {
    id: 'square',
    label: '4×2 · Tall Box (1/3)',
    shortLabel: '4×2',
    cols: 4,
    rows: 2,
    group: '2-row',
    userClass: 'col-span-2 row-span-2 sm:col-span-2 sm:row-span-2 lg:col-span-4 lg:row-span-2',
    previewClass: 'col-span-4 row-span-2',
    isStrip: false,
  },
  {
    id: 'hero',
    label: '6×2 · Half Hero',
    shortLabel: '6×2',
    cols: 6,
    rows: 2,
    group: '2-row',
    userClass: 'col-span-2 row-span-1 sm:col-span-4 sm:row-span-2 lg:col-span-6 lg:row-span-2',
    previewClass: 'col-span-6 row-span-2',
    isStrip: false,
  },
  {
    id: 'feature9',
    label: '9×2 · Large Feature (3/4)',
    shortLabel: '9×2',
    cols: 9,
    rows: 2,
    group: '2-row',
    userClass: 'col-span-2 row-span-2 sm:col-span-4 sm:row-span-2 lg:col-span-9 lg:row-span-2',
    previewClass: 'col-span-9 row-span-2',
    isStrip: false,
  },
  {
    id: 'full',
    label: '12×2 · Full Showcase',
    shortLabel: '12×2',
    cols: 12,
    rows: 2,
    group: '2-row',
    userClass: 'col-span-2 row-span-2 sm:col-span-4 sm:row-span-2 lg:col-span-12 lg:row-span-2',
    previewClass: 'col-span-12 row-span-2',
    isStrip: false,
  },
];

const SIZE_MAP = new Map<VideoBlockSpan, VideoSpanMeta>(
  VIDEO_BLOCK_SIZES.map((item) => [item.id, item])
);

export function getVideoSpanMeta(span?: VideoBlockSpan): VideoSpanMeta {
  return (span && SIZE_MAP.get(span)) || SIZE_MAP.get('compact')!;
}
