import { Film, Gauge, Layers, Sparkles } from 'lucide-react';
import type { SiteCopy } from '../types/portfolio';
import { DEFAULT_SITE_COPY } from '../data/defaultCopy';
import { DecryptedText } from './reactbits/DecryptedText';
import { SplitText } from './reactbits/SplitText';
import { SpotlightCard } from './reactbits/SpotlightCard';

const ICON_MAP = {
  gauge: Gauge,
  film: Film,
  sparkles: Sparkles,
  layers: Layers,
};

interface EditingServicesSectionProps {
  copy?: SiteCopy['services'];
}

export function EditingServicesSection({
  copy = DEFAULT_SITE_COPY.services,
}: EditingServicesSectionProps) {
  return (
    <section
      id="services"
      className="adaptive-section relative"
    >
      <div className="mb-12 flex flex-wrap items-end justify-between gap-6">
        <div>
          <span className="font-mono text-xs uppercase tracking-widest" style={{ color: 'var(--accent)' }}>
            <DecryptedText text={copy.eyebrow} />
          </span>
          <SplitText
            as="h2"
            text={copy.heading}
            className="mt-2 font-display text-3xl sm:text-5xl font-bold"
          />
        </div>
        <p className="max-w-md text-sm opacity-75">
          {copy.subtitle}
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {copy.cards.map((s, idx) => {
          const Icon = ICON_MAP[s.icon] || Gauge;
          const displayNum = s.num || String(idx + 1).padStart(2, '0');
          return (
            <SpotlightCard key={s.id || idx} className="p-7 flex flex-col justify-between gap-6">
              <div className="flex items-center justify-between font-mono text-xs">
                <div className="flex items-center gap-2.5">
                  <Icon className="h-4 w-4" style={{ color: 'var(--accent)' }} />
                  <span style={{ color: 'var(--accent)' }}>{displayNum}</span>
                </div>
                <span
                  className="rounded-full border px-2.5 py-0.5 text-[10px] tracking-widest"
                  style={{ borderColor: 'var(--border)', color: 'var(--ink-muted)' }}
                >
                  {s.tag}
                </span>
              </div>

              <div>
                <h3 className="font-display text-2xl font-bold">{s.title}</h3>
                <p className="mt-2.5 text-sm leading-relaxed" style={{ color: 'var(--ink-muted)' }}>
                  {s.desc}
                </p>
              </div>

              <div className="flex flex-wrap gap-2">
                {s.tools.map((t) => (
                  <span
                    key={t}
                    className="rounded-full border px-3 py-1 font-mono text-[11px]"
                    style={{ borderColor: 'var(--border)', backgroundColor: 'var(--surface-alt)' }}
                  >
                    {t}
                  </span>
                ))}
              </div>
            </SpotlightCard>
          );
        })}
      </div>
    </section>
  );
}
