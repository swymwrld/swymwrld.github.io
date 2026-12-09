import { createClient } from '@supabase/supabase-js';
import type { PortfolioContent } from '../types/portfolio';
import { LIVE_PORTFOLIO_SNAPSHOT } from '../data/snapshot';

export const SUPABASE_URL = 'https://zctfnbiexqzbnjrhgkjq.supabase.co';
export const SUPABASE_ANON_KEY =
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InpjdGZuYmlleHF6Ym5qcmhna2pxIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODE1NDA0MTUsImV4cCI6MjA5NzExNjQxNX0.N0CLFdvGQ7n0_rqavqZDEmxdC2n7OfJ2EfxQRGhWbMY';
export const PORTFOLIO_BUCKET = 'portfolio-media';

export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

export function getDefaultContent(): PortfolioContent {
  return JSON.parse(JSON.stringify(LIVE_PORTFOLIO_SNAPSHOT)) as PortfolioContent;
}

export async function fetchLivePortfolio(): Promise<PortfolioContent> {
  const fallback = getDefaultContent();
  try {
    const { data, error } = await supabase
      .from('portfolio_data')
      .select('content')
      .eq('id', 1)
      .single();

    if (error || !data?.content) return fallback;
    return {
      ...fallback,
      ...(data.content as Partial<PortfolioContent>),
    };
  } catch {
    return fallback;
  }
}

export async function saveLivePortfolio(content: PortfolioContent) {
  const { error } = await supabase
    .from('portfolio_data')
    .upsert({ id: 1, content });
  if (error) throw error;
}

export async function uploadPortfolioMedia(file: File, folder: string): Promise<string> {
  const ext = file.name.split('.').pop()?.toLowerCase() || 'bin';
  const uid = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
  const path = `${folder}/${uid}.${ext}`;

  const { error } = await supabase.storage
    .from(PORTFOLIO_BUCKET)
    .upload(path, file, { cacheControl: '31536000', upsert: false });

  if (error) throw error;

  const { data } = supabase.storage.from(PORTFOLIO_BUCKET).getPublicUrl(path);
  return data.publicUrl;
}
