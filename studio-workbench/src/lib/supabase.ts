import { createClient } from '@supabase/supabase-js';
import type { PortfolioContent } from '../types/portfolio';
import { LIVE_PORTFOLIO_SNAPSHOT } from '../data/snapshot';
import { clearLegacyLocalAuthTokens, randomSafeId } from './security';

export const SUPABASE_URL = 'https://zctfnbiexqzbnjrhgkjq.supabase.co';
export const SUPABASE_ANON_KEY =
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InpjdGZuYmlleHF6Ym5qcmhna2pxIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODE1NDA0MTUsImV4cCI6MjA5NzExNjQxNX0.N0CLFdvGQ7n0_rqavqZDEmxdC2n7OfJ2EfxQRGhWbMY';
export const PORTFOLIO_BUCKET = 'portfolio-media';

// Ensure stale admin tokens are never persisted long-term in localStorage
clearLegacyLocalAuthTokens();

export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
  auth: {
    // Session lives only for the active browser tab so closing/new visits always require re-authentication
    storage: typeof window !== 'undefined' ? window.sessionStorage : undefined,
    persistSession: true,
    autoRefreshToken: true,
    detectSessionInUrl: false,
  },
});

export function getDefaultContent(): PortfolioContent {
  return JSON.parse(JSON.stringify(LIVE_PORTFOLIO_SNAPSHOT)) as PortfolioContent;
}

const MAKERS_ASYLUM_MIGRATION = 'makers-asylum-goa-v2';
const ROOTNOTE_PROJECT_MIGRATION = 'rootnote-project-2026';

export async function fetchLivePortfolio(): Promise<PortfolioContent> {
  const fallback = getDefaultContent();
  try {
    const { data, error } = await supabase
      .from('portfolio_data')
      .select('content')
      .eq('id', 1)
      .single();

    if (error || !data?.content) return fallback;
    const merged: PortfolioContent = {
      ...fallback,
      ...(data.content as Partial<PortfolioContent>),
    };

    // One-time seed/fill of Maker's Asylum, Goa creative write-up for existing DB snapshots until saved in Admin
    const migrations = merged.mergedMigrations || [];
    const seedEntry = fallback.timeline.find((item) => item.id === 't4');
    if (!migrations.includes(MAKERS_ASYLUM_MIGRATION) && seedEntry) {
      const list = [...(merged.timeline || [])];
      const existingIdx = list.findIndex(
        (item) => item.id === 't4' || /maker/i.test(`${item.meta} ${item.title}`)
      );
      if (existingIdx >= 0) {
        const existing = list[existingIdx];
        list[existingIdx] = {
          ...existing,
          meta: existing.meta?.toLowerCase().includes('goa')
            ? existing.meta.trim()
            : seedEntry.meta,
          text: existing.text?.trim() ? existing.text : seedEntry.text,
        };
      } else {
        const chiacIdx = list.findIndex((item) => item.id === 't2');
        if (chiacIdx >= 0) {
          list.splice(chiacIdx, 0, seedEntry);
        } else {
          list.push(seedEntry);
        }
      }
      merged.timeline = list;
    }

    // One-time seed of Rootnote hardware project for existing DB snapshots until saved in Admin
    const rootnoteSeed = fallback.projects.find((p) => p.id === 'rootnote-plant-synth');
    if (!migrations.includes(ROOTNOTE_PROJECT_MIGRATION) && rootnoteSeed) {
      const projList = [...(merged.projects || [])];
      const hasRootnote = projList.some(
        (p) => p.id === 'rootnote-plant-synth' || /rootnote/i.test(p.title)
      );
      if (!hasRootnote) {
        merged.projects = [rootnoteSeed, ...projList];
      }
    }

    return merged;
  } catch {
    return fallback;
  }
}

export async function saveLivePortfolio(content: PortfolioContent) {
  const { data: sessionRes } = await supabase.auth.getSession();
  if (!sessionRes.session) {
    throw new Error('Authentication required. Please sign in again.');
  }
  const migrations = Array.from(
    new Set([
      ...(content.mergedMigrations || []),
      MAKERS_ASYLUM_MIGRATION,
      ROOTNOTE_PROJECT_MIGRATION,
    ])
  );
  const { error } = await supabase
    .from('portfolio_data')
    .upsert({ id: 1, content: { ...content, mergedMigrations: migrations } });
  if (error) throw error;
}

const ALLOWED_FOLDERS = new Set(['models', 'images', 'thumbnails']);
const ALLOWED_EXTS = new Set(['glb', 'gltf', 'obj', 'png', 'jpg', 'jpeg', 'webp']);

export async function uploadPortfolioMedia(file: File, folder: string): Promise<string> {
  if (!ALLOWED_FOLDERS.has(folder)) {
    throw new Error('Invalid target folder.');
  }

  const ext = file.name.split('.').pop()?.toLowerCase() || '';
  if (!ALLOWED_EXTS.has(ext)) {
    throw new Error(`Unsupported file type ".${ext}". Allowed: GLB, GLTF, OBJ, PNG, JPG, WEBP.`);
  }

  const isModel = ext === 'glb' || ext === 'gltf' || ext === 'obj';
  const maxBytes = isModel ? 50 * 1024 * 1024 : 10 * 1024 * 1024;
  if (file.size > maxBytes) {
    throw new Error(`File too large (max ${isModel ? '50MB' : '10MB'}).`);
  }

  const path = `${folder}/${Date.now()}-${randomSafeId(6)}.${ext}`;

  const { error } = await supabase.storage
    .from(PORTFOLIO_BUCKET)
    .upload(path, file, { cacheControl: '31536000', upsert: false });

  if (error) throw error;

  const { data } = supabase.storage.from(PORTFOLIO_BUCKET).getPublicUrl(path);
  return data.publicUrl;
}
