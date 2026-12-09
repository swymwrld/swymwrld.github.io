import { useState } from 'react';
import { ChevronDown } from 'lucide-react';
import type { ProfileData, SiteCopy, StatItem, TimelineItem, LyricItem } from '../types/portfolio';
import { DEFAULT_SITE_COPY } from '../data/defaultCopy';
import { DecryptedText } from './reactbits/DecryptedText';
import { SplitText } from './reactbits/SplitText';
import { CountUp } from './reactbits/CountUp';
import { SpotlightCard } from './reactbits/SpotlightCard';

interface TimelineAccordionProps {
  timeline: TimelineItem[];
  stats: StatItem[];
  profile: ProfileData;
  lyrics?: LyricItem[];
  showLyrics?: boolean;
  copy?: SiteCopy['about'];
}

export function TimelineAccordion({
  timeline,
  stats,
  profile,
  lyrics = [],
  showLyrics = false,
  copy = DEFAULT_SITE_COPY.about,
}: TimelineAccordionProps) {
  // Default open to the Freelance Creative Technologist item if present
  const defaultIdx = Math.max(
    0,
    timeline.findIndex((t) => t.title.toLowerCase().includes('freelance'))
  );
  const [openIdx, setOpenIdx] = useState<number | null>(defaultIdx);

  // Order freelance first on display while preserving raw entries in Admin
  const sortedTimeline = [...timeline].sort((a, b) => {
    const af = a.title.toLowerCase().includes('freelance') ? -1 : 0;
    const bf = b.title.toLowerCase().includes('freelance') ? -1 : 0;
    return af - bf;
  });

  return (
    <section
      id="timeline"
      className="adaptive-section relative"
    >
      {/* Clean Non-Overlapping Stats Strip */}
      <div
        className="mb-14 sm:mb-20 grid grid-cols-2 gap-4 sm:gap-6 rounded-2xl border p-5 sm:p-8 lg:grid-cols-4"
        style={{ backgroundColor: 'var(--surface)', borderColor: 'var(--border)' }}
      >
        {stats.map((st, idx) => (
          <div
            key={idx}
            className="min-w-0 flex flex-col justify-between lg:border-l lg:pl-6 lg:pr-3 lg:first:border-l-0 lg:first:pl-0"
            style={{ borderColor: 'var(--border)' }}
          >
            <span className="font-mono text-[10px] sm:text-[11px] uppercase tracking-widest opacity-60 truncate">
              {st.label}
            </span>
            <div
              className="mt-1.5 sm:mt-2 font-display text-base sm:text-lg xl:text-[22px] font-extrabold leading-tight break-words"
              style={{ color: idx === 0 ? 'var(--accent)' : 'var(--ink)' }}
            >
              <CountUp value={st.value} />
            </div>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-14 lg:grid-cols-12">
        <div className="lg:col-span-5">
          <span className="font-mono text-xs uppercase tracking-widest" style={{ color: 'var(--accent)' }}>
            <DecryptedText text={copy.eyebrow} />
          </span>
          <SplitText
            as="h2"
            text={copy.heading}
            className="mt-2 font-display text-3xl sm:text-4xl font-bold"
          />
          <p
            className="mt-6 whitespace-pre-line text-sm sm:text-base leading-relaxed"
            style={{ color: 'var(--ink-muted)' }}
          >
            {profile.about}
          </p>
        </div>

        <div className="lg:col-span-7 flex flex-col gap-3">
          {sortedTimeline.map((item, idx) => {
            const isOpen = openIdx === idx;
            return (
              <div
                key={item.id || idx}
                className="overflow-hidden rounded-xl border transition-colors"
                style={{
                  backgroundColor: isOpen ? 'var(--surface-alt)' : 'var(--surface)',
                  borderColor: isOpen ? 'var(--accent)' : 'var(--border)',
                }}
              >
                <button
                  onClick={() => setOpenIdx(isOpen ? null : idx)}
                  className="flex w-full items-center justify-between gap-4 p-5 sm:p-6 text-left"
                >
                  <div>
                    <span
                      className="font-mono text-[11px] uppercase tracking-wider"
                      style={{ color: 'var(--accent)' }}
                    >
                      {item.meta}
                    </span>
                    <h3 className="mt-1 font-display text-lg sm:text-xl font-bold">
                      {item.title}
                    </h3>
                  </div>
                  <ChevronDown
                    className={`h-5 w-5 shrink-0 transition-transform duration-300 ${
                      isOpen ? 'rotate-180' : ''
                    }`}
                  />
                </button>

                <div
                  className="grid transition-all duration-300 ease-out"
                  style={{
                    gridTemplateRows: isOpen ? '1fr' : '0fr',
                    opacity: isOpen ? 1 : 0,
                  }}
                >
                  <div className="overflow-hidden">
                    <p
                      className="px-5 pb-6 sm:px-6 text-sm leading-relaxed border-t pt-4"
                      style={{ color: 'var(--ink-muted)', borderColor: 'var(--border)' }}
                    >
                      {item.text}
                    </p>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {showLyrics && lyrics.length > 0 && (
        <div className="mt-20">
          <span className="font-mono text-xs uppercase tracking-widest" style={{ color: 'var(--accent)' }}>
            {copy.lyricsEyebrow}
          </span>
          <h3 className="mt-2 font-display text-2xl sm:text-3xl font-bold mb-6">
            {copy.lyricsHeading}
          </h3>
          <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
            {lyrics.map((l) => (
              <SpotlightCard key={l.id} className="p-6">
                <span className="font-mono text-[11px] uppercase" style={{ color: 'var(--accent)' }}>
                  {l.mood}
                </span>
                <h4 className="mt-1 font-display text-xl font-bold">{l.title}</h4>
                <p className="mt-3 whitespace-pre-line text-sm opacity-80 leading-relaxed font-mono">
                  {l.text}
                </p>
              </SpotlightCard>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
