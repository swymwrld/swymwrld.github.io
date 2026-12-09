import { useEffect, useState } from 'react';
import {
  Check,
  Copy,
  Laptop,
  Monitor,
  RefreshCw,
  Smartphone,
  Tablet,
  Tv,
} from 'lucide-react';
import { supabase } from '../lib/supabase';
import {
  LIVE_VISITOR_CHANNEL,
  VISITOR_LOGS_SQL,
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
  const [historyStatus, setHistoryStatus] = useState<'loading' | 'ready' | 'missing_table'>('loading');
  const [copiedSql, setCopiedSql] = useState(false);

  // Subscribe to Supabase Realtime Presence for instantaneous live visitor count & devices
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
      // Deduplicate by sessionId keeping latest heartbeat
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
      const { data, error } = await supabase
        .from('visitor_logs')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(35);

      if (error) {
        // Table not yet created or unavailable: load local session fallback cleanly
        const raw = localStorage.getItem('swayam-local-visits');
        const local: VisitorSnapshot[] = raw ? JSON.parse(raw) : [];
        setHistoryRows(
          local.map((v) => ({
            session_id: v.sessionId,
            device_type: v.deviceLabel,
            os: v.os,
            browser: v.browser,
            screen_w: v.screenW,
            screen_h: v.screenH,
            orientation: v.orientation,
            aspect_ratio: v.aspectLabel,
            referrer: v.referrer,
            path: v.path,
            created_at: v.joinedAt,
          }))
        );
        setHistoryStatus('missing_table');
        return;
      }

      setHistoryRows((data as StoredVisitRow[]) || []);
      setHistoryStatus('ready');
    } catch {
      setHistoryStatus('missing_table');
    }
  };

  useEffect(() => {
    loadHistory();
  }, []);

  // Device breakdown counts across live + recent visits
  const deviceCounts = liveVisitors.reduce<Record<string, number>>((acc, v) => {
    acc[v.deviceLabel] = (acc[v.deviceLabel] || 0) + 1;
    return acc;
  }, {});

  const copySql = () => {
    navigator.clipboard?.writeText(VISITOR_LOGS_SQL).then(() => {
      setCopiedSql(true);
      window.setTimeout(() => setCopiedSql(false), 2200);
    });
  };

  return (
    <div className="space-y-10">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <span className="font-mono text-[10px] uppercase tracking-widest opacity-55">
            Realtime Telemetry
          </span>
          <h3 className="mt-1 font-display text-3xl font-bold">Visitors &amp; Devices</h3>
        </div>
        <button
          onClick={loadHistory}
          className="inline-flex items-center gap-1.5 font-mono text-xs opacity-65 hover:opacity-100 transition-opacity"
        >
          <RefreshCw className="h-3.5 w-3.5" />
          <span>Refresh Log</span>
        </button>
      </div>

      {/* Live Visitors Right Now */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b pb-3" style={{ borderColor: 'var(--border)' }}>
          <div className="flex items-center gap-2.5">
            <span className="relative flex h-2.5 w-2.5">
              <span
                className="animate-ping absolute inline-flex h-full w-full rounded-full opacity-75"
                style={{ backgroundColor: '#22c55e' }}
              />
              <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-emerald-500" />
            </span>
            <span className="font-display text-xl font-bold">
              {liveVisitors.length} {liveVisitors.length === 1 ? 'Visitor' : 'Visitors'} Active Now
            </span>
          </div>

          <div className="flex flex-wrap gap-4 font-mono text-[11px] opacity-70">
            {Object.entries(deviceCounts).map(([label, count]) => (
              <span key={label}>
                {label}: <strong style={{ color: 'var(--accent)' }}>{count}</strong>
              </span>
            ))}
          </div>
        </div>

        {liveVisitors.length === 0 ? (
          <p className="py-4 font-mono text-xs opacity-55">
            No public portfolio tabs active right now. Open your main site in another tab or phone to see live device &amp; orientation tracking appear here instantly.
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
        <div className="border-b pb-2.5 flex items-center justify-between" style={{ borderColor: 'var(--border)' }}>
          <h4 className="font-mono text-xs uppercase tracking-widest opacity-70">
            Recent Visit History
          </h4>
          <span className="font-mono text-[10px] uppercase opacity-50">
            {historyStatus === 'ready'
              ? 'Supabase DB Synced'
              : historyStatus === 'loading'
              ? 'Loading...'
              : 'Local Session Preview'}
          </span>
        </div>

        {historyStatus === 'missing_table' && (
          <div className="border-l-2 pl-4 py-1 space-y-2" style={{ borderLeftColor: 'var(--accent)' }}>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs opacity-75">
                Live visitors work automatically above. To save permanent cross-device history in Supabase, run this table SQL once in your Supabase SQL Editor:
              </p>
              <button
                onClick={copySql}
                className="inline-flex items-center gap-1.5 font-mono text-xs underline underline-offset-4"
                style={{ color: 'var(--accent)' }}
              >
                {copiedSql ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                <span>{copiedSql ? 'Copied SQL' : 'Copy Supabase SQL'}</span>
              </button>
            </div>
          </div>
        )}

        {historyRows.length === 0 ? (
          <p className="py-4 font-mono text-xs opacity-50">No visits logged yet.</p>
        ) : (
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
        )}
      </section>
    </div>
  );
}
