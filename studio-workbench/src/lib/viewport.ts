import { useEffect, useState } from 'react';

export type DeviceCategory = 'mobile' | 'tablet' | 'laptop' | 'tv';
export type OrientationKind = 'portrait' | 'landscape';

export interface ViewportMetrics {
  width: number;
  height: number;
  aspectRatio: number;
  aspectLabel: string;
  orientation: OrientationKind;
  device: DeviceCategory;
  isCompactHeight: boolean;
}

function gcd(a: number, b: number): number {
  let x = Math.round(a);
  let y = Math.round(b);
  while (y !== 0) {
    const t = y;
    y = x % y;
    x = t;
  }
  return Math.max(1, x);
}

export function formatAspectLabel(w: number, h: number): string {
  if (!w || !h) return '16:9';
  const ratio = w / h;
  if (Math.abs(ratio - 16 / 9) < 0.08) return '16:9';
  if (Math.abs(ratio - 9 / 16) < 0.06) return '9:16';
  if (Math.abs(ratio - 16 / 10) < 0.07) return '16:10';
  if (Math.abs(ratio - 4 / 3) < 0.06) return '4:3';
  if (Math.abs(ratio - 3 / 4) < 0.06) return '3:4';
  if (Math.abs(ratio - 21 / 9) < 0.12) return '21:9';
  const d = gcd(w, h);
  const rw = Math.round(w / d);
  const rh = Math.round(h / d);
  if (rw <= 24 && rh <= 24) return `${rw}:${rh}`;
  return ratio >= 1 ? `${ratio.toFixed(2)}:1` : `1:${(1 / ratio).toFixed(2)}`;
}

export function classifyDevice(w: number, h: number): DeviceCategory {
  const minDim = Math.min(w, h);
  const maxDim = Math.max(w, h);
  const coarse =
    typeof window !== 'undefined' &&
    window.matchMedia?.('(pointer: coarse)')?.matches;

  if (w >= 1920 || (maxDim >= 1920 && !coarse)) return 'tv';
  if (minDim < 540 || (w < 640 && !coarse)) return 'mobile';
  if (w < 1024 || (coarse && maxDim <= 1366)) return 'tablet';
  return 'laptop';
}

export function readViewportMetrics(): ViewportMetrics {
  if (typeof window === 'undefined') {
    return {
      width: 1440,
      height: 900,
      aspectRatio: 1.6,
      aspectLabel: '16:10',
      orientation: 'landscape',
      device: 'laptop',
      isCompactHeight: false,
    };
  }
  const vv = window.visualViewport;
  const innerW = Math.round(window.innerWidth);
  const innerH = Math.round(window.innerHeight);
  const width = Math.round(vv?.width || innerW);
  const height = Math.round(vv?.height || innerH);
  const orientation: OrientationKind = innerW >= innerH ? 'landscape' : 'portrait';
  const device = classifyDevice(Math.max(width, innerW), Math.max(height, innerH));
  return {
    width,
    height,
    aspectRatio: Number((width / Math.max(1, height)).toFixed(3)),
    aspectLabel: formatAspectLabel(width, height),
    orientation,
    device,
    isCompactHeight: height < 520,
  };
}

export function useViewportMetrics(onReflow?: (m: ViewportMetrics) => void): ViewportMetrics {
  const [metrics, setMetrics] = useState<ViewportMetrics>(readViewportMetrics);

  useEffect(() => {
    let timer = 0;

    const sync = () => {
      const next = readViewportMetrics();
      const root = document.documentElement;
      root.style.setProperty('--vw', `${next.width}px`);
      root.style.setProperty('--vh', `${next.height}px`);
      root.style.setProperty('--v-ratio', String(next.aspectRatio));
      root.setAttribute('data-device', next.device);
      root.setAttribute('data-orientation', next.orientation);
      root.setAttribute('data-compact-height', next.isCompactHeight ? '1' : '0');
      setMetrics(next);
      onReflow?.(next);
    };

    const scheduleSync = (delayMs = 60) => {
      window.clearTimeout(timer);
      timer = window.setTimeout(sync, delayMs);
    };

    sync();

    const onResize = () => scheduleSync(40);
    const onOrient = () => scheduleSync(140);

    window.addEventListener('resize', onResize, { passive: true });
    window.addEventListener('orientationchange', onOrient);
    window.visualViewport?.addEventListener('resize', onResize);

    return () => {
      window.clearTimeout(timer);
      window.removeEventListener('resize', onResize);
      window.removeEventListener('orientationchange', onOrient);
      window.visualViewport?.removeEventListener('resize', onResize);
    };
  }, [onReflow]);

  return metrics;
}
