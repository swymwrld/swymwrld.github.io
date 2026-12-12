import { useEffect, useState } from 'react';
import {
  Check,
  Copy,
  ExternalLink,
  Laptop,
  Monitor,
  RefreshCw,
  ShieldCheck,
  Smartphone,
  Tablet,
  Tv,
} from 'lucide-react';
import { supabase } from '../lib/supabase';
import {
  LIVE_VISITOR_CHANNEL,
  OWNER_EXCLUDE_EVENT,
  VISITOR_LOGS_SQL,
  isOwnerDeviceExcluded,
  setOwnerDeviceExcluded,
  type VisitorSnapshot,
} from '../lib/visitorTracker';

interface StoredVisitRow {
  id?: number;
  session_id: string;
  device_type: string;
  os: string;
  browser: string;
  screen_w: number;
  screen_h: number;
  orientation: string;
  aspect_ratio: string;
  referrer: string;
  path: string;
  created_at: string;
}

const SUPABASE_SQL_EDITOR_URL =
  'https://supabase.com/dashboard/project/zctfnbiexqzbnjrhgkjq/sql/new';

function DeviceIcon({ label }: { label: string }) {
  const l = label.toLowerCase();
  if (l.includes('mobile') || l.includes('phone')) return <Smartphone className="h-4 w-4" />;
  if (l.includes('tablet')) return <Tablet className="h-4 w-4" />;
  if (l.includes('tv')) return <Tv className="h-4 w-4" />;
  if (l.includes('laptop') || l.includes('desktop')) return <Laptop className="h-4 w-4" />;
  return <Monitor className="h-4 w-4" />;
}

function formatTime(iso: string): string {
  try {
    return new Date(iso).toLocaleTimeString([], {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    });
  } catch {
    return iso;
  }
}

export function AdminVisitorsTab() {
  const [liveVisitors, setLiveVisitors] = useState<VisitorSnapshot[]>([]);
  const [historyRows, setHistoryRows] = useState<StoredVisitRow[]>([]);
  const [totalVisits, setTotalVisits] = useState<number>(0);
  const [historyStatus, setHistoryStatus] = useState<'loading' | 'ready' | 'missing_table'>('loading');
  const [ownerExcluded, setOwnerExcluded] = useState(() => isOwnerDeviceExcluded());
  const [copiedSql, setCopiedSql] = useState(false);

  useEffect(() => {
    const sync = () => setOwnerExcluded(isOwnerDeviceExcluded());
    window.addEventListener(OWNER_EXCLUDE_EVENT, sync);
    return () => window.removeEventListener(OWNER_EXCLUDE_EVENT, sync);
  }, []);

  // Subscribe to Supabase Realtime Presence for live cross-device count (owner devices excluded)
  useEffect(() => {
    const channel = supabase.channel(LIVE_VISITOR_CHANNEL);

    const extractPresence = () => {
      const state = channel.presenceState<VisitorSnapshot>();
      const list: VisitorSnapshot[] = [];
      Object.values(state).forEach((arr) => {
        arr.forEach((entry) => {
          if (entry && entry.sessionId) list.push(entry);
        });
      });
      const map = new Map<string, VisitorSnapshot>();
      list.forEach((v) => map.set(v.sessionId, v));
      setLiveVisitors(
        Array.from(map.values()).sort((a, b) => b.lastSeen.localeCompare(a.lastSeen))
      );
    };

    channel
      .on('presence', { event: 'sync' }, extractPresence)
      .on('presence', { event: 'join' }, extractPresence)
      .on('presence', { event: 'leave' }, extractPresence)
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

  const loadHistory = async () => {
    setHistoryStatus('loading');
    try {
      const { data, count, error } = await supabase
        .from('visitor_logs')
        .select('*', { count: 'exact' })
        .order('created_at', { ascending: false })
        .limit(100);

      if (error) {
        setHistoryRows([]);
        setTotalVisits(0);
        setHistoryStatus('missing_table');
        return;
      }

      const rows = (data as StoredVisitRow[]) || [];
      setHistoryRows(rows);
      setTotalVisits(typeof count === 'number' ? count : rows.length);
      setHistoryStatus('ready');
    } catch {
      setHistoryRows([]);
      setTotalVisits(0);
      setHistoryStatus('missing_table');
    }
  };

  useEffect(() => {
    loadHistory();
  }, []);

  // Device breakdown counts across live visitors and recent history
  const liveDeviceCounts = liveVisitors.reduce<Record<string, number>>((acc, v) => {
    acc[v.deviceLabel] = (acc[v.deviceLabel] || 0) + 1;
    return acc;
  }, {});

  const historyDeviceCounts = historyRows.reduce<Record<string, number>>((acc, row) => {
    const key = row.device_type || 'Unknown';
    acc[key] = (acc[key] || 0) + 1;
    return acc;
  }, {});

  const copySql = () => {
    navigator.clipboard?.writeText(VISITOR_LOGS_SQL).then(() => {
      setCopiedSql(true);
      window.setTimeout(() => setCopiedSql(false), 2200);
    });
  };

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <span className="font-mono text-[10px] uppercase tracking-widest opacity-55">
            External Audience Analytics
          </span>
          <h3 className="mt-1 font-display text-3xl font-bold">Visitors &amp; Devices</h3>
        </div>
        <button
          onClick={loadHistory}
          className="inline-flex items-center gap-1.5 font-mono text-xs opacity-65 hover:opacity-100 transition-opacity"
        >
          <RefreshCw className="h-3.5 w-3.5" />
          <span>Refresh Stats</span>
        </button>
      </div>

      {/* Admin Device Self-Exclusion Banner */}
      <div
        className="flex flex-wrap items-center justify-between gap-4 rounded-xl border px-4 py-3"
        style={{
          borderColor: ownerExcluded ? 'var(--accent)' : 'var(--border)',
          backgroundColor: 'var(--surface)',
        }}
      >
        <div className="flex items-start gap-3">
          <ShieldCheck
            className="h-4 w-4 shrink-0 mt-0.5"
            style={{ color: ownerExcluded ? 'var(--accent)' : 'var(--ink-muted)' }}
          />
          <div>
            <p className="text-xs font-semibold">
              {ownerExcluded
                ? 'This Admin Device is Excluded from Visitor Counts'
                : 'Exclusion Paused (Counting This Device for Testing)'}
            </p>
            <p className="font-mono text-[11px] opacity-60 mt-0.5">
              {ownerExcluded
                ? 'Opening your site from this signed-in device will NOT count as a visitor. Only other devices count.'
                : 'Turn exclusion back on after testing so your own visits do not inflate analytics.'}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setOwnerDeviceExcluded(!ownerExcluded)}
          className="rounded-full border px-3.5 py-1.5 font-mono text-[11px] uppercase tracking-wider transition-colors hover:border-[var(--accent)]"
          style={{ borderColor: 'var(--border)' }}
        >
          {ownerExcluded ? 'Test From This Device' : 'Exclude This Device'}
        </button>
      </div>

      {/* Summary KPI Strip */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div
          className="rounded-xl border p-4 space-y-1"
          style={{ borderColor: 'var(--border)', backgroundColor: 'var(--surface)' }}
        >
          <span className="font-mono text-[10px] uppercase tracking-widest opacity-55">
            Live Right Now
          </span>
          <div className="flex items-center gap-2 font-display text-3xl font-extrabold">
            <span>{liveVisitors.length}</span>
            <span className="h-2 w-2 rounded-full bg-emerald-500" />
          </div>
          <p className="font-mono text-[11px] opacity-60">
            {liveVisitors.length === 1 ? 'External visitor browsing' : 'External visitors browsing'}
          </p>
        </div>

        <div
          className="rounded-xl border p-4 space-y-1"
          style={{ borderColor: 'var(--border)', backgroundColor: 'var(--surface)' }}
        >
          <span className="font-mono text-[10px] uppercase tracking-widest opacity-55">
            Total Visit History
          </span>
          <div
            className="font-display text-3xl font-extrabold"
            style={{ color: historyStatus === 'ready' ? 'var(--accent)' : 'var(--ink)' }}
          >
            {historyStatus === 'ready' ? totalVisits : historyStatus === 'loading' ? '...' : 'Setup DB'}
          </div>
          <p className="font-mono text-[11px] opacity-60">
            {historyStatus === 'ready'
              ? 'All-time external visits logged'
              : 'Run 1-click SQL below to save history'}
          </p>
        </div>

        <div
          className="rounded-xl border p-4 space-y-1"
          style={{ borderColor: 'var(--border)', backgroundColor: 'var(--surface)' }}
        >
          <span className="font-mono text-[10px] uppercase tracking-widest opacity-55">
            Device Breakdown
          </span>
          <div className="flex flex-wrap gap-x-3 gap-y-1 pt-1 font-mono text-xs">
            {Object.keys(historyDeviceCounts).length > 0 ? (
              Object.entries(historyDeviceCounts).map(([label, count]) => (
                <span key={label}>
                  {label}: <strong style={{ color: 'var(--accent)' }}>{count}</strong>
                </span>
              ))
            ) : Object.keys(liveDeviceCounts).length > 0 ? (
              Object.entries(liveDeviceCounts).map(([label, count]) => (
                <span key={label}>
                  {label}: <strong style={{ color: 'var(--accent)' }}>{count}</strong>
                </span>
              ))
            ) : (
              <span className="opacity-55 text-[11px]">Waiting for external visits</span>
            )}
          </div>
        </div>
      </div>

      {/* Live Visitors Right Now */}
      <section className="space-y-4">
        <div
          className="flex flex-wrap items-center justify-between gap-3 border-b pb-3"
          style={{ borderColor: 'var(--border)' }}
        >
          <div className="flex items-center gap-2.5">
            <span className="relative flex h-2.5 w-2.5">
              <span
                className="animate-ping absolute inline-flex h-full w-full rounded-full opacity-75"
                style={{ backgroundColor: '#22c55e' }}
              />
              <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-emerald-500" />
            </span>
            <span className="font-display text-xl font-bold">
              {liveVisitors.length} External {liveVisitors.length === 1 ? 'Visitor' : 'Visitors'} Active Now
            </span>
          </div>

          <div className="flex flex-wrap gap-4 font-mono text-[11px] opacity-70">
            {Object.entries(liveDeviceCounts).map(([label, count]) => (
              <span key={label}>
                {label}: <strong style={{ color: 'var(--accent)' }}>{count}</strong>
              </span>
            ))}
          </div>
        </div>

        {liveVisitors.length === 0 ? (
          <p className="py-4 font-mono text-xs opacity-55">
            No other devices are viewing right now. Open your website on another phone or laptop (not signed into Admin) to see live device &amp; screen details here immediately.
          </p>
        ) : (
          <div className="divide-y" style={{ borderColor: 'var(--border)' }}>
            {liveVisitors.map((v) => (
              <div
                key={v.sessionId}
                className="flex flex-wrap items-center justify-between gap-4 py-3.5"
              >
                <div className="flex items-center gap-3.5 min-w-0">
                  <span style={{ color: 'var(--accent)' }}>
                    <DeviceIcon label={v.deviceLabel} />
                  </span>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 text-sm font-semibold">
                      <span>{v.deviceLabel}</span>
                      <span className="font-mono text-[11px] font-normal opacity-60">
                        · {v.os} · {v.browser}
                      </span>
                    </div>
                    <div className="font-mono text-[11px] opacity-55">
                      Viewport {v.screenW}×{v.screenH} ({v.aspectLabel} · {v.orientation}) · Ref: {v.referrer}
                    </div>
                  </div>
                </div>

                <div className="text-right font-mono text-[11px] opacity-60">
                  <span style={{ color: '#22c55e' }}>● LIVE</span>
                  <span className="ml-3">Seen {formatTime(v.lastSeen)}</span>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Visit History Log */}
      <section className="space-y-4">
        <div
          className="border-b pb-2.5 flex flex-wrap items-center justify-between gap-2"
          style={{ borderColor: 'var(--border)' }}
        >
          <h4 className="font-mono text-xs uppercase tracking-widest opacity-70">
            Total Visit History ({totalVisits})
          </h4>
          <span className="font-mono text-[10px] uppercase opacity-55">
            {historyStatus === 'ready'
              ? 'Cross-Device DB Synced'
              : historyStatus === 'loading'
              ? 'Loading...'
              : 'Database Table Not Created Yet'}
          </span>
        </div>

        {historyStatus === 'missing_table' && (
          <div
            className="rounded-xl border p-4 space-y-3"
            style={{ borderColor: 'var(--accent)', backgroundColor: 'var(--surface)' }}
          >
            <p className="text-xs leading-relaxed opacity-85">
              Live visitors work above right now. To permanently record <strong>Total Visit Counts &amp; Device History</strong> from every phone/laptop visiting your site, create the <code className="font-mono">visitor_logs</code> table once in Supabase:
            </p>
            <div className="flex flex-wrap items-center gap-3">
              <button
                onClick={copySql}
                className="inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 font-mono text-xs font-semibold"
                style={{ backgroundColor: 'var(--accent)', color: 'var(--accent-text)' }}
              >
                {copiedSql ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                <span>{copiedSql ? 'SQL Copied — Paste & Run in Supabase' : '1. Copy Setup SQL'}</span>
              </button>
              <a
                href={SUPABASE_SQL_EDITOR_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-full border px-4 py-1.5 font-mono text-xs opacity-85 hover:opacity-100"
                style={{ borderColor: 'var(--border)' }}
              >
                <span>2. Open Supabase SQL Editor</span>
                <ExternalLink className="h-3.5 w-3.5" />
              </a>
            </div>
          </div>
        )}

        {historyStatus === 'ready' && historyRows.length === 0 ? (
          <p className="py-4 font-mono text-xs opacity-50">
            Database is ready! No external visitors have been logged yet (your own excluded Admin device does not count).
          </p>
        ) : historyRows.length > 0 ? (
          <div className="divide-y" style={{ borderColor: 'var(--border)' }}>
            {historyRows.map((row, idx) => (
              <div
                key={`${row.session_id}-${row.created_at}-${idx}`}
                className="flex flex-wrap items-center justify-between gap-3 py-3 text-xs"
              >
                <div className="flex items-center gap-3">
                  <span className="opacity-65">
                    <DeviceIcon label={row.device_type} />
                  </span>
                  <span className="font-semibold">{row.device_type}</span>
                  <span className="font-mono opacity-60">
                    {row.os} / {row.browser}
                  </span>
                  <span className="font-mono opacity-50">
                    {row.screen_w}×{row.screen_h} ({row.aspect_ratio} · {row.orientation})
                  </span>
                </div>
                <div className="font-mono text-[11px] opacity-55">
                  {row.referrer !== 'Direct' ? `${row.referrer} · ` : ''}
                  {new Date(row.created_at).toLocaleString([], {
                    month: 'short',
                    day: 'numeric',
                    hour: '2-digit',
                    minute: '2-digit',
                  })}
                </div>
              </div>
            ))}
          </div>
        ) : null}
      </section>
    </div>
  );
}
