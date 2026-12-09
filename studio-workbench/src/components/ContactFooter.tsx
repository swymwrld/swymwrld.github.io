import { ArrowUpRight, Mail } from 'lucide-react';
import { sanitizeUrl } from '../lib/security';
import type { ProfileData, SiteCopy } from '../types/portfolio';
import { DEFAULT_SITE_COPY } from '../data/defaultCopy';
import { ScrollVelocity } from './reactbits/ScrollVelocity';
import { Magnet } from './reactbits/Magnet';

interface ContactFooterProps {
  profile: ProfileData;
  onOpenBooking: () => void;
  copy?: SiteCopy['footer'];
}

export function ContactFooter({
  profile,
  onOpenBooking,
  copy = DEFAULT_SITE_COPY.footer,
}: ContactFooterProps) {
  const ribbonWords =
    copy.marqueeWords && copy.marqueeWords.length > 0
      ? copy.marqueeWords
      : DEFAULT_SITE_COPY.footer.marqueeWords;

  return (
    <footer className="relative pt-14 pb-20 overflow-hidden">
      {/* Full-Width Sideways Ticker with Smooth Edge Fade */}
      <div
        className="w-full border-y py-4 mb-16"
        style={{
          borderColor: 'var(--border)',
          backgroundColor: 'var(--surface)',
          maskImage:
            'linear-gradient(to right, transparent 0%, black 14%, black 86%, transparent 100%)',
          WebkitMaskImage:
            'linear-gradient(to right, transparent 0%, black 14%, black 86%, transparent 100%)',
        }}
      >
        <ScrollVelocity
          items={ribbonWords}
          baseVelocity={0.6}
          direction={-1}
          className="font-display text-xl sm:text-3xl font-extrabold uppercase tracking-tight"
        />
      </div>

      <div className="adaptive-section !py-0">
        {/* Top Block: Spacious Editorial CTA Card */}
        <div
          className="rounded-2xl border p-7 sm:p-10 mb-10 flex flex-col lg:flex-row lg:items-end justify-between gap-8"
          style={{ backgroundColor: 'var(--surface)', borderColor: 'var(--border)' }}
        >
          <div className="max-w-2xl">
            <span className="font-mono text-xs uppercase tracking-widest" style={{ color: 'var(--accent)' }}>
              {copy.eyebrow}
            </span>
            <h2 className="mt-3 font-display text-3xl sm:text-5xl font-extrabold leading-[1.05]">
              {copy.heading.split('\n').map((line, idx) => (
                <span key={idx}>
                  {idx > 0 && <br />}
                  {line}
                </span>
              ))}
            </h2>
            <p className="mt-4 text-sm sm:text-base leading-relaxed" style={{ color: 'var(--ink-muted)' }}>
              {copy.subtitle}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <Magnet>
              <button
                onClick={onOpenBooking}
                className="inline-flex items-center gap-2.5 whitespace-nowrap rounded-full px-6 py-3.5 font-mono text-xs font-bold uppercase tracking-wider"
                style={{ backgroundColor: 'var(--accent)', color: 'var(--accent-text)' }}
                data-cursor="BOOK"
              >
                <Mail className="h-4 w-4" />
                <span>{copy.primaryCta}</span>
              </button>
            </Magnet>

            {profile.email && (
              <button
                onClick={onOpenBooking}
                className="inline-flex items-center gap-2 whitespace-nowrap rounded-full border px-5 py-3.5 font-mono text-xs transition-colors hover:opacity-100 opacity-85"
                style={{
                  borderColor: 'var(--border)',
                  backgroundColor: 'var(--surface-alt)',
                  color: 'var(--ink)',
                }}
              >
                <span>{profile.email}</span>
                <ArrowUpRight className="h-3.5 w-3.5" style={{ color: 'var(--accent)' }} />
              </button>
            )}
          </div>
        </div>

        {/* Full-Width Symmetrical 4-Button Links Row */}
        <div
          className="grid grid-cols-2 md:grid-cols-4 gap-3 border-t pt-6 font-mono text-xs sm:text-[13px]"
          style={{ borderColor: 'var(--border)' }}
        >
          {sanitizeUrl(profile.github) && (
            <a
              href={sanitizeUrl(profile.github)}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center justify-between whitespace-nowrap rounded-full border px-5 py-3 font-medium transition-all hover:-translate-y-0.5"
              style={{
                borderColor: 'var(--border)',
                backgroundColor: 'var(--surface)',
                color: 'var(--ink)',
              }}
            >
              <span>GitHub</span>
              <ArrowUpRight className="h-4 w-4 shrink-0" style={{ color: 'var(--accent)' }} />
            </a>
          )}
          {sanitizeUrl(profile.linkedin) && (
            <a
              href={sanitizeUrl(profile.linkedin)}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center justify-between whitespace-nowrap rounded-full border px-5 py-3 font-medium transition-all hover:-translate-y-0.5"
              style={{
                borderColor: 'var(--border)',
                backgroundColor: 'var(--surface)',
                color: 'var(--ink)',
              }}
            >
              <span>LinkedIn</span>
              <ArrowUpRight className="h-4 w-4 shrink-0" style={{ color: 'var(--accent)' }} />
            </a>
          )}
          {sanitizeUrl(profile.resumeUrl) && (
            <a
              href={sanitizeUrl(profile.resumeUrl)}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center justify-between whitespace-nowrap rounded-full border px-5 py-3 font-semibold transition-all hover:-translate-y-0.5"
              style={{
                borderColor: 'var(--accent)',
                backgroundColor: 'var(--surface-alt)',
                color: 'var(--ink)',
              }}
            >
              <span>Resume</span>
              <ArrowUpRight className="h-4 w-4 shrink-0" style={{ color: 'var(--accent)' }} />
            </a>
          )}
          <button
            onClick={onOpenBooking}
            className="flex items-center justify-between whitespace-nowrap rounded-full border px-5 py-3 font-semibold transition-all hover:-translate-y-0.5"
            style={{
              borderColor: 'var(--border)',
              backgroundColor: 'var(--surface)',
              color: 'var(--accent)',
            }}
          >
            <span>{copy.fourthLinkLabel}</span>
            <ArrowUpRight className="h-4 w-4 shrink-0" />
          </button>
        </div>
      </div>
    </footer>
  );
}
