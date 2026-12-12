import { supabase } from './supabase';
import { readViewportMetrics, type DeviceCategory } from './viewport';

export interface VisitorSnapshot {
  sessionId: string;
  deviceType: DeviceCategory;
  deviceLabel: string;
  os: string;
  browser: string;
  screenW: number;
  screenH: number;
  orientation: 'portrait' | 'landscape';
  aspectLabel: string;
  referrer: string;
  path: string;
  joinedAt: string;
  lastSeen: string;
}

export const LIVE_VISITOR_CHANNEL = 'portfolio-live-visitors';
const OWNER_EXCLUDE_KEY = 'swayam-owner-device-excluded';
export const OWNER_EXCLUDE_EVENT = 'swayam-owner-exclude-change';

export function isOwnerDeviceExcluded(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return localStorage.getItem(OWNER_EXCLUDE_KEY) === '1';
  } catch {
    return false;
  }
}

export function setOwnerDeviceExcluded(excluded: boolean): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(OWNER_EXCLUDE_KEY, excluded ? '1' : '0');
    if (excluded) {
      localStorage.removeItem('swayam-local-visits');
      sessionStorage.removeItem('swayam-visitor-logged');
    }
    window.dispatchEvent(new CustomEvent(OWNER_EXCLUDE_EVENT, { detail: excluded }));
  } catch {
    // ignore storage errors
  }
}

/** Automatically excludes a browser/device once Admin logs in there, unless manually toggled to '0' for testing */
export function ensureOwnerDeviceExcludedOnAuth(force = false): void {
  if (typeof window === 'undefined') return;
  try {
    const current = localStorage.getItem(OWNER_EXCLUDE_KEY);
    if (force || current === null) {
      setOwnerDeviceExcluded(true);
    }
  } catch {
    // ignore storage errors
  }
}

export function detectOS(ua: string): string {
  if (/iPhone|iPad|iPod/i.test(ua)) return 'iOS';
  if (/Android/i.test(ua)) return 'Android';
  if (/Windows/i.test(ua)) return 'Windows';
  if (/Mac OS X|Macintosh/i.test(ua)) return 'macOS';
  if (/CrOS/i.test(ua)) return 'ChromeOS';
  if (/Linux/i.test(ua)) return 'Linux';
  if (/Tizen|Web0S|SMART-TV|SmartTV|AppleTV|BRAVIA/i.test(ua)) return 'Smart TV';
  return 'Other OS';
}

export function detectBrowser(ua: string): string {
  if (/Edg\//i.test(ua)) return 'Edge';
  if (/OPR\//i.test(ua) || /Opera/i.test(ua)) return 'Opera';
  if (/Chrome|CriOS/i.test(ua)) return 'Chrome';
  if (/Firefox|FxiOS/i.test(ua)) return 'Firefox';
  if (/Safari/i.test(ua)) return 'Safari';
  return 'Browser';
}

export function deviceLabelFor(device: DeviceCategory, ua: string): string {
  if (/Tizen|Web0S|SMART-TV|SmartTV|AppleTV|BRAVIA/i.test(ua) || device === 'tv') {
    return 'TV / Large Display';
  }
  if (device === 'mobile') return 'Mobile Phone';
  if (device === 'tablet') return 'Tablet';
  return 'Laptop / Desktop';
}

export function getOrCreateVisitorSessionId(): string {
  const key = 'swayam-visitor-sid';
  let existing = sessionStorage.getItem(key);
  if (!existing) {
    existing = `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
    sessionStorage.setItem(key, existing);
  }
  return existing;
}

export function buildVisitorSnapshot(): VisitorSnapshot {
  const ua = typeof navigator !== 'undefined' ? navigator.userAgent : '';
  const vp = readViewportMetrics();
  let refHost = 'Direct';
  try {
    if (document.referrer) {
      const u = new URL(document.referrer);
      if (u.hostname !== window.location.hostname) refHost = u.hostname;
    }
  } catch {
    refHost = 'Direct';
  }

  const now = new Date().toISOString();
  return {
    sessionId: getOrCreateVisitorSessionId(),
    deviceType: vp.device,
    deviceLabel: deviceLabelFor(vp.device, ua),
    os: detectOS(ua),
    browser: detectBrowser(ua),
    screenW: vp.width,
    screenH: vp.height,
    orientation: vp.orientation,
    aspectLabel: vp.aspectLabel,
    referrer: refHost,
    path: window.location.pathname || '/',
    joinedAt: now,
    lastSeen: now,
  };
}

export async function recordVisitToHistory(snap: VisitorSnapshot): Promise<void> {
  if (isOwnerDeviceExcluded()) return;

  const sessionLoggedKey = 'swayam-visitor-logged';
  if (sessionStorage.getItem(sessionLoggedKey)) return;
  sessionStorage.setItem(sessionLoggedKey, '1');

  // Persist to Supabase visitor_logs table across all visitors & devices
  try {
    await supabase.from('visitor_logs').insert({
      session_id: snap.sessionId,
      device_type: snap.deviceLabel,
      os: snap.os,
      browser: snap.browser,
      screen_w: snap.screenW,
      screen_h: snap.screenH,
      orientation: snap.orientation,
      aspect_ratio: snap.aspectLabel,
      referrer: snap.referrer,
      path: snap.path,
    });
  } catch {
    // Table optional — Realtime Presence still tracks active visitors immediately
  }
}

export const VISITOR_LOGS_SQL = `-- Run once in Supabase SQL Editor for permanent visitor history
create table if not exists public.visitor_logs (
  id bigint generated always as identity primary key,
  session_id text not null,
  device_type text not null,
  os text not null,
  browser text not null,
  screen_w integer not null,
  screen_h integer not null,
  orientation text not null,
  aspect_ratio text not null,
  referrer text default 'Direct',
  path text default '/',
  created_at timestamptz default now()
);

alter table public.visitor_logs enable row level security;

create policy "Allow public visit logging"
  on public.visitor_logs for insert
  to anon, authenticated
  with check (true);

create policy "Allow authenticated admin read"
  on public.visitor_logs for select
  to authenticated
  using (true);`;
