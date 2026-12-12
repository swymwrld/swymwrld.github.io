import { ArrowDownRight, Mail, Play, Star } from 'lucide-react';
import { sanitizeUrl } from '../lib/security';
import type { ProfileData, SiteCopy, VideoItem } from '../types/portfolio';
import { DEFAULT_SITE_COPY } from '../data/defaultCopy';
import { SplitText } from './reactbits/SplitText';
import { Magnet } from './reactbits/Magnet';
import { getYouTubeThumbUrl, parseYTId } from './VideoStudioSection';

interface HeroSectionProps {
  profile: ProfileData;
  videos: VideoItem[];
  featuredVideoId?: string;
  onNavigate: (id: string, label: string) => void;
  onPlayVideo: (video: VideoItem) => void;
  onOpenBooking: () => void;
  copy?: SiteCopy['hero'];
}

export function HeroSection({
  profile,
  videos,
  featuredVideoId,
  onNavigate,
  onPlayVideo,
  onOpenBooking,
  copy = DEFAULT_SITE_COPY.hero,
}: HeroSectionProps) {
  const featuredCut =
    (featuredVideoId && videos.find((v) => v.id === featuredVideoId)) ||
    videos.find((v) => v.title.toLowerCase().includes('car')) ||
    videos[0];
  const ytId = featuredCut ? parseYTId(featuredCut.url) : '';
  const thumb =
    sanitizeUrl(featuredCut?.thumbnail) ||
    (ytId ? getYouTubeThumbUrl(ytId, true) : '');

  return (
    <section
      id="hero"
      className="adaptive-section hero-adaptive relative flex min-h-[100dvh] flex-col justify-between pt-24 pb-10 sm:pt-32 sm:pb-14 lg:pt-36"
    >
      {/* Top Intro Strip */}
      <div
        className="flex flex-wrap items-center justify-between gap-2 sm:gap-4 border-b pb-3.5 font-mono text-[10px] sm:text-[11px] uppercase tracking-widest"
        style={{ borderColor: 'var(--border)' }}
      >
        <div className="flex items-center gap-2.5">
          <span
            className="inline-block h-2 w-2 rounded-full"
            style={{ backgroundColor: 'var(--accent)' }}
          />
          <span>
            {profile.name}
            {copy.topRoleBadge ? ` · ${copy.topRoleBadge}` : ''}
          </span>
        </div>
        <span className="opacity-65">
          {profile.location}
          {copy.availabilityBadge ? ` · ${copy.availabilityBadge}` : ''}
        </span>
      </div>

      {/* Main Workbench Split */}
      <div className="my-auto grid grid-cols-1 items-center gap-8 sm:gap-10 lg:gap-12 py-6 sm:py-10 lg:grid-cols-12">
        {/* Left: Client Pitch */}
        <div className="lg:col-span-7">
          <p className="mb-3 font-mono text-[11px] sm:text-xs uppercase tracking-widest opacity-70">
            {copy.eyebrow}
          </p>

          <SplitText
            as="h1"
            text={copy.headline}
            className="font-display text-[clamp(2.15rem,5.6vw,5.25rem)] font-extrabold leading-[0.98] tracking-tight"
          />

          <p
            className="mt-6 max-w-2xl text-base sm:text-xl leading-relaxed font-normal whitespace-pre-line"
            style={{ color: 'var(--ink-muted)' }}
          >
            {copy.subheadline}
          </p>

          <div className="mt-9 flex flex-wrap items-center gap-3.5">
            <Magnet>
              <button
                onClick={() => onNavigate('studio', 'Selected Cuts')}
                className="inline-flex items-center gap-2.5 rounded-full px-7 py-3.5 font-mono text-xs font-bold uppercase tracking-wider transition-transform"
                style={{ backgroundColor: 'var(--accent)', color: 'var(--accent-text)' }}
                data-cursor="WATCH"
              >
                <span>{copy.primaryCta}</span>
                <ArrowDownRight className="h-4 w-4" />
              </button>
            </Magnet>

            <Magnet>
              <button
                onClick={onOpenBooking}
                className="inline-flex items-center gap-2.5 rounded-full border px-6 py-3.5 font-mono text-xs font-semibold uppercase tracking-wider transition-colors"
                style={{
                  borderColor: 'var(--border)',
                  backgroundColor: 'var(--surface)',
                  color: 'var(--ink)',
                }}
                data-cursor="BOOK"
              >
                <Mail className="h-3.5 w-3.5" style={{ color: 'var(--accent)' }} />
                <span>{copy.secondaryCta}</span>
              </button>
            </Magnet>
          </div>
        </div>

        {/* Right: Clean Featured Cut Highlight Card (no decorative V1/A1 bar) */}
        {featuredCut && (
          <div className="lg:col-span-5">
            <div
              className="overflow-hidden rounded-2xl border p-4 shadow-2xl"
              style={{
                backgroundColor: 'var(--surface)',
                borderColor: 'var(--accent)',
              }}
            >
              <div className="mb-3 flex items-center justify-between font-mono text-[10px] uppercase tracking-wider">
                <span
                  className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 font-bold"
                  style={{ backgroundColor: 'var(--accent)', color: 'var(--accent-text)' }}
                >
                  <Star className="h-3 w-3 fill-current" />
                  <span>{copy.featuredBadge}</span>
                </span>
                <span className="opacity-70">{featuredCut.type || 'Showreel'}</span>
              </div>

              <div
                onClick={() => onPlayVideo(featuredCut)}
                data-cursor="PLAY"
                className="group relative aspect-video w-full cursor-pointer overflow-hidden rounded-xl border bg-black"
                style={{ borderColor: 'var(--border)' }}
              >
                {thumb && (
                  <img
                    src={thumb}
                    alt={featuredCut.title}
                    onError={(e) => {
                      if (ytId && !e.currentTarget.dataset.fb) {
                        e.currentTarget.dataset.fb = '1';
                        e.currentTarget.src = getYouTubeThumbUrl(ytId, false);
                      }
                    }}
                    className="h-full w-full object-cover opacity-90 transition-transform duration-500 group-hover:scale-105"
                  />
                )}
                <div className="absolute inset-0 flex items-center justify-center bg-black/30 transition-colors group-hover:bg-black/15">
                  <div
                    className="flex h-14 w-14 items-center justify-center rounded-full shadow-xl transition-transform duration-300 group-hover:scale-110"
                    style={{ backgroundColor: 'var(--accent)', color: 'var(--accent-text)' }}
                  >
                    <Play className="h-5 w-5 fill-current ml-0.5" />
                  </div>
                </div>
              </div>

              <div className="mt-3.5 flex items-center justify-between gap-3 px-1">
                <div className="min-w-0">
                  <h3 className="font-display text-base font-bold truncate">
                    {featuredCut.title}
                  </h3>
                  <button
                    onClick={() => onNavigate('studio', 'Selected Cuts')}
                    className="mt-0.5 font-mono text-[11px] opacity-75 hover:opacity-100 hover:underline text-left"
                    style={{ color: 'var(--accent)' }}
                  >
                    {copy.featuredSublink}
                  </button>
                </div>
                <button
                  onClick={() => onPlayVideo(featuredCut)}
                  className="shrink-0 rounded-full border px-3.5 py-1.5 font-mono text-[11px] uppercase"
                  style={{ borderColor: 'var(--border)', backgroundColor: 'var(--surface-alt)' }}
                >
                  Play
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Bottom Scroll Cue */}
      <div
        className="flex flex-wrap items-center justify-between gap-4 border-t pt-4 font-mono text-[11px]"
        style={{ borderColor: 'var(--border)' }}
      >
        <button
          onClick={() => onNavigate('studio', 'Selected Cuts')}
          className="inline-flex items-center gap-2 uppercase tracking-widest opacity-75 hover:opacity-100"
        >
          <span className="animate-bounce">↓</span>
          <span>
            {copy.scrollPromptPrefix} {videos.length} {copy.scrollPromptSuffix}
          </span>
        </button>

        <div className="flex flex-wrap gap-3 opacity-65">
          {copy.toolStrip.map((tool, i) => (
            <span key={`${tool}-${i}`} className="inline-flex items-center gap-3">
              {i > 0 && <span>·</span>}
              <span>{tool}</span>
            </span>
          ))}
        </div>
      </div>
    </section>
  );
}
