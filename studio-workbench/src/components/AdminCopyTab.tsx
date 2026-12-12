import { useMemo, useState } from 'react';
import { Plus, RotateCcw, Search, Trash2, X } from 'lucide-react';
import { DEFAULT_SITE_COPY, mergeSiteCopy } from '../data/defaultCopy';
import type { PortfolioContent, ServiceCardItem, SiteCopy } from '../types/portfolio';
import { CommaListInput } from './CommaListInput';

interface AdminCopyTabProps {
  content: PortfolioContent;
  onUpdateContent: (next: PortfolioContent) => void;
}

type CopySectionKey =
  | 'hero'
  | 'studio'
  | 'services'
  | 'lab'
  | 'work'
  | 'skills'
  | 'about'
  | 'footer'
  | 'header'
  | 'all';

const SECTION_TABS: { key: CopySectionKey; label: string }[] = [
  { key: 'hero', label: 'Hero' },
  { key: 'studio', label: '01 Cuts' },
  { key: 'services', label: '02 Services' },
  { key: 'lab', label: '03 CAD' },
  { key: 'work', label: '04 Projects' },
  { key: 'skills', label: '05 Tools' },
  { key: 'about', label: '06 About' },
  { key: 'footer', label: '07 Contact' },
  { key: 'header', label: 'Nav' },
  { key: 'all', label: 'All' },
];

const flatInputClass =
  'w-full border-b bg-transparent py-2 text-sm outline-none transition-colors focus:border-[var(--accent)] placeholder:opacity-35';

function EditorialField({
  label,
  value,
  onChange,
  multiline = false,
  rows = 2,
  placeholder,
}: {
  label: string;
  value: string;
  onChange: (val: string) => void;
  multiline?: boolean;
  rows?: number;
  placeholder?: string;
}) {
  return (
    <div className="space-y-1">
      <label className="block font-mono text-[10px] uppercase tracking-widest opacity-55">
        {label}
      </label>
      {multiline ? (
        <textarea
          rows={rows}
          value={value}
          placeholder={placeholder}
          onChange={(e) => onChange(e.target.value)}
          className={`${flatInputClass} resize-y rounded-none`}
          style={{ borderColor: 'var(--border)', color: 'var(--ink)' }}
        />
      ) : (
        <input
          value={value}
          placeholder={placeholder}
          onChange={(e) => onChange(e.target.value)}
          className={flatInputClass}
          style={{ borderColor: 'var(--border)', color: 'var(--ink)' }}
        />
      )}
    </div>
  );
}

export function AdminCopyTab({ content, onUpdateContent }: AdminCopyTabProps) {
  const [activeSection, setActiveSection] = useState<CopySectionKey>('hero');
  const [query, setQuery] = useState('');
  const copy = mergeSiteCopy(content.siteCopy);

  const patchCopy = <K extends keyof SiteCopy>(section: K, patch: Partial<SiteCopy[K]>) => {
    onUpdateContent({
      ...content,
      siteCopy: {
        ...copy,
        [section]: {
          ...copy[section],
          ...patch,
        },
      },
    });
  };

  const q = query.trim().toLowerCase();
  const sectionTextBlob = useMemo(
    () => ({
      header: JSON.stringify(copy.header).toLowerCase() + ' header nav links brand menu',
      hero: JSON.stringify(copy.hero).toLowerCase() + ' hero headline top fold cta button',
      studio: JSON.stringify(copy.studio).toLowerCase() + ' selected cuts grid video timeline',
      services: JSON.stringify(copy.services).toLowerCase() + ' editing services cards',
      lab: JSON.stringify(copy.lab).toLowerCase() + ' 3d cad bench divider orbit',
      work: JSON.stringify(copy.work).toLowerCase() + ' engineering projects',
      skills: JSON.stringify(copy.skills).toLowerCase() + ' tools skills tray',
      about:
        JSON.stringify(copy.about).toLowerCase() +
        JSON.stringify(content.stats).toLowerCase() +
        ' background stats cgpa lyrics',
      footer: JSON.stringify(copy.footer).toLowerCase() + ' contact footer marquee ticker',
    }),
    [copy, content.stats]
  );

  const showSection = (key: Exclude<CopySectionKey, 'all'>) => {
    if (q) return sectionTextBlob[key].includes(q);
    return activeSection === 'all' || activeSection === key;
  };

  const noMatches =
    Boolean(q) &&
    (['hero', 'studio', 'services', 'lab', 'work', 'skills', 'about', 'footer', 'header'] as const).every(
      (k) => !showSection(k)
    );

  return (
    <div className="space-y-8">
      {/* Header Row */}
      <div className="flex flex-wrap items-end justify-between gap-4 pb-2">
        <div>
          <span className="font-mono text-[10px] uppercase tracking-widest opacity-55">
            Editorial Copy Manager
          </span>
          <h3 className="mt-1 font-display text-3xl font-bold tracking-tight">
            Website Copy &amp; Headings
          </h3>
        </div>
        <button
          onClick={() =>
            onUpdateContent({
              ...content,
              siteCopy: JSON.parse(JSON.stringify(DEFAULT_SITE_COPY)),
            })
          }
          className="inline-flex items-center gap-1.5 font-mono text-xs opacity-60 hover:opacity-100 transition-opacity"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          <span>Reset defaults</span>
        </button>
      </div>

      {/* Minimal Underline Tabs + Inline Search (Scrolls cleanly with content) */}
      <div
        className="flex flex-col gap-3 border-b pb-3"
        style={{ borderColor: 'var(--border)' }}
      >
        <div className="relative flex items-center max-w-sm">
          <Search className="pointer-events-none h-3.5 w-3.5 opacity-45 mr-2.5 shrink-0" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Find text, heading, or button..."
            className="w-full bg-transparent py-1 text-xs font-mono outline-none placeholder:opacity-40"
            style={{ color: 'var(--ink)' }}
          />
          {query && (
            <button
              onClick={() => setQuery('')}
              aria-label="Clear search"
              className="opacity-50 hover:opacity-100 ml-2"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>

        {!q && (
          <div className="flex flex-wrap gap-x-5 gap-y-2">
            {SECTION_TABS.map((tabItem) => {
              const active = activeSection === tabItem.key;
              return (
                <button
                  key={tabItem.key}
                  onClick={() => setActiveSection(tabItem.key)}
                  className="relative pb-1.5 font-mono text-xs transition-opacity"
                  style={{
                    color: active ? 'var(--accent)' : 'var(--ink-muted)',
                    opacity: active ? 1 : 0.7,
                    fontWeight: active ? 600 : 400,
                  }}
                >
                  {tabItem.label}
                  {active && (
                    <span
                      className="absolute bottom-0 left-0 right-0 h-[2px]"
                      style={{ backgroundColor: 'var(--accent)' }}
                    />
                  )}
                </button>
              );
            })}
          </div>
        )}
      </div>

      {noMatches && (
        <div className="py-12 text-center font-mono text-xs opacity-55">
          No fields matched &ldquo;{query}&rdquo;.
        </div>
      )}

      <div className="divide-y" style={{ borderColor: 'var(--border)' }}>
        {/* Header & Navigation */}
        {showSection('header') && (
          <section className="py-6 first:pt-0 space-y-5">
            <h4 className="font-mono text-xs uppercase tracking-widest" style={{ color: 'var(--accent)' }}>
              Header &amp; Navigation
            </h4>
            <div className="grid gap-x-8 gap-y-5 sm:grid-cols-3">
              <EditorialField
                label="Brand Wordmark"
                value={copy.header.brandName}
                onChange={(v) => patchCopy('header', { brandName: v })}
              />
              <EditorialField
                label="Nav · Selected Cuts"
                value={copy.header.navStudio}
                onChange={(v) => patchCopy('header', { navStudio: v })}
              />
              <EditorialField
                label="Nav · Editing"
                value={copy.header.navServices}
                onChange={(v) => patchCopy('header', { navServices: v })}
              />
              <EditorialField
                label="Nav · 3D CAD"
                value={copy.header.navLab}
                onChange={(v) => patchCopy('header', { navLab: v })}
              />
              <EditorialField
                label="Nav · Projects"
                value={copy.header.navWork}
                onChange={(v) => patchCopy('header', { navWork: v })}
              />
              <EditorialField
                label="Nav · Background"
                value={copy.header.navAbout}
                onChange={(v) => patchCopy('header', { navAbout: v })}
              />
            </div>
          </section>
        )}

        {/* Hero Section */}
        {showSection('hero') && (
          <section className="py-6 first:pt-0 space-y-6">
            <h4 className="font-mono text-xs uppercase tracking-widest" style={{ color: 'var(--accent)' }}>
              Hero Section · Top Fold
            </h4>
            <div className="grid gap-x-8 gap-y-5 sm:grid-cols-2">
              <EditorialField
                label="Role Badge (beside name)"
                value={copy.hero.topRoleBadge}
                onChange={(v) => patchCopy('hero', { topRoleBadge: v })}
              />
              <EditorialField
                label="Availability (beside location)"
                value={copy.hero.availabilityBadge}
                onChange={(v) => patchCopy('hero', { availabilityBadge: v })}
              />
            </div>
            <EditorialField
              label="Hero Eyebrow"
              value={copy.hero.eyebrow}
              onChange={(v) => patchCopy('hero', { eyebrow: v })}
            />
            <EditorialField
              label="Main Headline (H1)"
              value={copy.hero.headline}
              onChange={(v) => patchCopy('hero', { headline: v })}
            />
            <EditorialField
              label="Hero Pitch Paragraph"
              value={copy.hero.subheadline}
              onChange={(v) => patchCopy('hero', { subheadline: v })}
              multiline
              rows={3}
            />
            <div className="grid gap-x-8 gap-y-5 sm:grid-cols-2">
              <EditorialField
                label="Primary Button"
                value={copy.hero.primaryCta}
                onChange={(v) => patchCopy('hero', { primaryCta: v })}
              />
              <EditorialField
                label="Secondary Button"
                value={copy.hero.secondaryCta}
                onChange={(v) => patchCopy('hero', { secondaryCta: v })}
              />
              <EditorialField
                label="Featured Card Badge"
                value={copy.hero.featuredBadge}
                onChange={(v) => patchCopy('hero', { featuredBadge: v })}
              />
              <EditorialField
                label="Featured Card Sub-link"
                value={copy.hero.featuredSublink}
                onChange={(v) => patchCopy('hero', { featuredSublink: v })}
              />
              <EditorialField
                label="Scroll Cue Prefix"
                value={copy.hero.scrollPromptPrefix}
                onChange={(v) => patchCopy('hero', { scrollPromptPrefix: v })}
              />
              <EditorialField
                label="Scroll Cue Suffix"
                value={copy.hero.scrollPromptSuffix}
                onChange={(v) => patchCopy('hero', { scrollPromptSuffix: v })}
              />
            </div>
            <div className="space-y-1">
              <label className="block font-mono text-[10px] uppercase tracking-widest opacity-55">
                Bottom Tool Strip (comma-separated)
              </label>
              <CommaListInput
                value={copy.hero.toolStrip}
                onChange={(toolStrip) => patchCopy('hero', { toolStrip })}
                placeholder="CapCut, Premiere Pro, After Effects"
                className={`${flatInputClass} rounded-none`}
                style={{ borderColor: 'var(--border)', color: 'var(--ink)' }}
              />
            </div>
          </section>
        )}

        {/* 01 · Selected Cuts */}
        {showSection('studio') && (
          <section className="py-6 first:pt-0 space-y-5">
            <h4 className="font-mono text-xs uppercase tracking-widest" style={{ color: 'var(--accent)' }}>
              01 · Selected Cuts (Showcase Grid)
            </h4>
            <div className="grid gap-x-8 gap-y-5 sm:grid-cols-2">
              <EditorialField
                label="Section Eyebrow"
                value={copy.studio.eyebrow}
                onChange={(v) => patchCopy('studio', { eyebrow: v })}
              />
              <EditorialField
                label="Showcase Header Label"
                value={copy.studio.boardLabel}
                onChange={(v) => patchCopy('studio', { boardLabel: v })}
              />
            </div>
            <EditorialField
              label="Section Heading"
              value={copy.studio.heading}
              onChange={(v) => patchCopy('studio', { heading: v })}
            />
            <EditorialField
              label="Section Subtitle"
              value={copy.studio.subtitle}
              onChange={(v) => patchCopy('studio', { subtitle: v })}
              multiline
              rows={2}
            />
            <div className="grid gap-x-8 gap-y-5 sm:grid-cols-2 pt-3">
              <EditorialField
                label="Booking Tile Eyebrow"
                value={copy.studio.bookingTileEyebrow}
                onChange={(v) => patchCopy('studio', { bookingTileEyebrow: v })}
              />
              <EditorialField
                label="Booking Tile CTA"
                value={copy.studio.bookingTileCta}
                onChange={(v) => patchCopy('studio', { bookingTileCta: v })}
              />
              <EditorialField
                label="Booking Tile Heading"
                value={copy.studio.bookingTileHeading}
                onChange={(v) => patchCopy('studio', { bookingTileHeading: v })}
              />
              <EditorialField
                label="Booking Tile Copy"
                value={copy.studio.bookingTileDesc}
                onChange={(v) => patchCopy('studio', { bookingTileDesc: v })}
              />
            </div>
          </section>
        )}

        {/* 02 · What I Edit + Service Cards */}
        {showSection('services') && (
          <section className="py-6 first:pt-0 space-y-6">
            <div className="flex items-center justify-between gap-2">
              <h4 className="font-mono text-xs uppercase tracking-widest" style={{ color: 'var(--accent)' }}>
                02 · Editing Services &amp; Cards
              </h4>
              <button
                onClick={() => {
                  const nextCards: ServiceCardItem[] = [
                    ...copy.services.cards,
                    {
                      id: `srv-${Date.now()}`,
                      num: String(copy.services.cards.length + 1).padStart(2, '0'),
                      icon: 'sparkles',
                      tag: 'SERVICE',
                      title: 'New Editing Package',
                      desc: 'Describe what is included in this edit style.',
                      tools: ['Premiere Pro'],
                    },
                  ];
                  patchCopy('services', { cards: nextCards });
                }}
                className="inline-flex items-center gap-1 font-mono text-xs transition-opacity opacity-80 hover:opacity-100"
                style={{ color: 'var(--accent)' }}
              >
                <Plus className="h-3.5 w-3.5" /> Add Service
              </button>
            </div>

            <div className="grid gap-x-8 gap-y-5 sm:grid-cols-2">
              <EditorialField
                label="Section Eyebrow"
                value={copy.services.eyebrow}
                onChange={(v) => patchCopy('services', { eyebrow: v })}
              />
              <EditorialField
                label="Section Heading"
                value={copy.services.heading}
                onChange={(v) => patchCopy('services', { heading: v })}
              />
            </div>
            <EditorialField
              label="Section Subtitle"
              value={copy.services.subtitle}
              onChange={(v) => patchCopy('services', { subtitle: v })}
              multiline
              rows={2}
            />

            <div className="divide-y pt-2" style={{ borderColor: 'var(--border)' }}>
              {copy.services.cards.map((card, i) => (
                <div
                  key={card.id || i}
                  className="py-5 first:pt-2 space-y-4 border-l-2 pl-5"
                  style={{ borderLeftColor: 'var(--accent)' }}
                >
                  <div className="grid gap-4 sm:grid-cols-4 items-end">
                    <EditorialField
                      label="Num"
                      value={card.num}
                      onChange={(v) => {
                        const next = [...copy.services.cards];
                        next[i] = { ...card, num: v };
                        patchCopy('services', { cards: next });
                      }}
                    />
                    <EditorialField
                      label="Tag"
                      value={card.tag}
                      onChange={(v) => {
                        const next = [...copy.services.cards];
                        next[i] = { ...card, tag: v };
                        patchCopy('services', { cards: next });
                      }}
                    />
                    <div>
                      <label className="block font-mono text-[10px] uppercase tracking-widest opacity-55 mb-1">
                        Icon
                      </label>
                      <select
                        value={card.icon}
                        onChange={(e) => {
                          const next = [...copy.services.cards];
                          next[i] = { ...card, icon: e.target.value as ServiceCardItem['icon'] };
                          patchCopy('services', { cards: next });
                        }}
                        className={flatInputClass}
                        style={{ borderColor: 'var(--border)', color: 'var(--ink)', backgroundColor: 'var(--bg)' }}
                      >
                        <option value="gauge">Gauge / Speed</option>
                        <option value="film">Film / Reel</option>
                        <option value="sparkles">Sparkles / Motion</option>
                        <option value="layers">Layers / Design</option>
                      </select>
                    </div>
                    <div className="text-right pb-1">
                      <button
                        onClick={() =>
                          patchCopy('services', {
                            cards: copy.services.cards.filter((_, idx) => idx !== i),
                          })
                        }
                        className="text-red-400 text-xs font-mono inline-flex items-center gap-1 opacity-75 hover:opacity-100"
                      >
                        <Trash2 className="h-3.5 w-3.5" /> Remove
                      </button>
                    </div>
                  </div>
                  <EditorialField
                    label="Card Title"
                    value={card.title}
                    onChange={(v) => {
                      const next = [...copy.services.cards];
                      next[i] = { ...card, title: v };
                      patchCopy('services', { cards: next });
                    }}
                  />
                  <EditorialField
                    label="Card Description"
                    value={card.desc}
                    onChange={(v) => {
                      const next = [...copy.services.cards];
                      next[i] = { ...card, desc: v };
                      patchCopy('services', { cards: next });
                    }}
                    multiline
                    rows={2}
                  />
                  <div className="space-y-1">
                    <label className="block font-mono text-[10px] uppercase tracking-widest opacity-55">
                      Tools (comma-separated)
                    </label>
                    <CommaListInput
                      value={card.tools}
                      onChange={(tools) => {
                        const next = [...copy.services.cards];
                        next[i] = { ...card, tools };
                        patchCopy('services', { cards: next });
                      }}
                      placeholder="CapCut, Premiere Pro, Alight Motion"
                      className={`${flatInputClass} rounded-none`}
                      style={{ borderColor: 'var(--border)', color: 'var(--ink)' }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* 03 · 3D CAD Bench */}
        {showSection('lab') && (
          <section className="py-6 first:pt-0 space-y-5">
            <h4 className="font-mono text-xs uppercase tracking-widest" style={{ color: 'var(--accent)' }}>
              03 · 3D CAD Bench
            </h4>
            <div className="grid gap-x-8 gap-y-5 sm:grid-cols-2">
              <EditorialField
                label="Top Divider Left"
                value={copy.lab.dividerLeft}
                onChange={(v) => patchCopy('lab', { dividerLeft: v })}
              />
              <EditorialField
                label="Top Divider Right"
                value={copy.lab.dividerRight}
                onChange={(v) => patchCopy('lab', { dividerRight: v })}
              />
              <EditorialField
                label="Section Eyebrow"
                value={copy.lab.eyebrow}
                onChange={(v) => patchCopy('lab', { eyebrow: v })}
              />
              <EditorialField
                label="Orbit Hint"
                value={copy.lab.hint}
                onChange={(v) => patchCopy('lab', { hint: v })}
              />
            </div>
            <EditorialField
              label="Section Heading"
              value={copy.lab.heading}
              onChange={(v) => patchCopy('lab', { heading: v })}
            />
          </section>
        )}

        {/* 04 · Projects */}
        {showSection('work') && (
          <section className="py-6 first:pt-0 space-y-5">
            <h4 className="font-mono text-xs uppercase tracking-widest" style={{ color: 'var(--accent)' }}>
              04 · Engineering Projects
            </h4>
            <div className="grid gap-x-8 gap-y-5 sm:grid-cols-2">
              <EditorialField
                label="Eyebrow"
                value={copy.work.eyebrow}
                onChange={(v) => patchCopy('work', { eyebrow: v })}
              />
              <EditorialField
                label="Heading"
                value={copy.work.heading}
                onChange={(v) => patchCopy('work', { heading: v })}
              />
            </div>
            <EditorialField
              label="Subtitle"
              value={copy.work.subtitle}
              onChange={(v) => patchCopy('work', { subtitle: v })}
            />
          </section>
        )}

        {/* 05 · Skills */}
        {showSection('skills') && (
          <section className="py-6 first:pt-0 space-y-5">
            <h4 className="font-mono text-xs uppercase tracking-widest" style={{ color: 'var(--accent)' }}>
              05 · Tools &amp; Skills
            </h4>
            <div className="grid gap-x-8 gap-y-5 sm:grid-cols-2">
              <EditorialField
                label="Eyebrow"
                value={copy.skills.eyebrow}
                onChange={(v) => patchCopy('skills', { eyebrow: v })}
              />
              <EditorialField
                label="Heading"
                value={copy.skills.heading}
                onChange={(v) => patchCopy('skills', { heading: v })}
              />
            </div>
            <EditorialField
              label="Subtitle"
              value={copy.skills.subtitle}
              onChange={(v) => patchCopy('skills', { subtitle: v })}
            />
          </section>
        )}

        {/* 06 · Background & Key Stats */}
        {showSection('about') && (
          <section className="py-6 first:pt-0 space-y-6">
            <div className="flex items-center justify-between gap-2">
              <h4 className="font-mono text-xs uppercase tracking-widest" style={{ color: 'var(--accent)' }}>
                06 · Background &amp; Stats Strip
              </h4>
              <button
                onClick={() =>
                  onUpdateContent({
                    ...content,
                    stats: [...content.stats, { label: 'Stat', value: 'Value' }],
                  })
                }
                className="inline-flex items-center gap-1 font-mono text-xs opacity-80 hover:opacity-100"
                style={{ color: 'var(--accent)' }}
              >
                <Plus className="h-3.5 w-3.5" /> Add Stat
              </button>
            </div>
            <div className="grid gap-x-8 gap-y-5 sm:grid-cols-2">
              <EditorialField
                label="Eyebrow"
                value={copy.about.eyebrow}
                onChange={(v) => patchCopy('about', { eyebrow: v })}
              />
              <EditorialField
                label="Heading"
                value={copy.about.heading}
                onChange={(v) => patchCopy('about', { heading: v })}
              />
              <EditorialField
                label="Lyrics Eyebrow"
                value={copy.about.lyricsEyebrow}
                onChange={(v) => patchCopy('about', { lyricsEyebrow: v })}
              />
              <EditorialField
                label="Lyrics Heading"
                value={copy.about.lyricsHeading}
                onChange={(v) => patchCopy('about', { lyricsHeading: v })}
              />
            </div>

            <div className="space-y-3 pt-2">
              <div className="font-mono text-[10px] uppercase tracking-widest opacity-55">
                Stats Strip Items
              </div>
              <div className="divide-y" style={{ borderColor: 'var(--border)' }}>
                {content.stats.map((st, idx) => (
                  <div key={idx} className="grid grid-cols-12 gap-4 py-2.5 items-center">
                    <div className="col-span-5">
                      <input
                        value={st.label}
                        placeholder="Label"
                        onChange={(e) => {
                          const next = [...content.stats];
                          next[idx] = { ...st, label: e.target.value };
                          onUpdateContent({ ...content, stats: next });
                        }}
                        className={flatInputClass}
                        style={{ borderColor: 'var(--border)', color: 'var(--ink)' }}
                      />
                    </div>
                    <div className="col-span-5">
                      <input
                        value={st.value}
                        placeholder="Value"
                        onChange={(e) => {
                          const next = [...content.stats];
                          next[idx] = { ...st, value: e.target.value };
                          onUpdateContent({ ...content, stats: next });
                        }}
                        className={`${flatInputClass} font-semibold`}
                        style={{ borderColor: 'var(--border)', color: 'var(--ink)' }}
                      />
                    </div>
                    <div className="col-span-2 text-right">
                      <button
                        onClick={() =>
                          onUpdateContent({
                            ...content,
                            stats: content.stats.filter((_, j) => j !== idx),
                          })
                        }
                        className="text-red-400 text-xs font-mono opacity-75 hover:opacity-100"
                      >
                        Remove
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </section>
        )}

        {/* 07 · Contact & Marquee */}
        {showSection('footer') && (
          <section className="py-6 first:pt-0 space-y-5">
            <h4 className="font-mono text-xs uppercase tracking-widest" style={{ color: 'var(--accent)' }}>
              07 · Contact Footer &amp; Scrolling Ticker
            </h4>
            <div className="space-y-1">
              <label className="block font-mono text-[10px] uppercase tracking-widest opacity-55">
                Ticker Ribbon Words (comma-separated)
              </label>
              <CommaListInput
                value={copy.footer.marqueeWords}
                onChange={(marqueeWords) => patchCopy('footer', { marqueeWords })}
                placeholder="Video Editing, Motion Graphics, Robotics"
                className={`${flatInputClass} rounded-none`}
                style={{ borderColor: 'var(--border)', color: 'var(--ink)' }}
              />
            </div>
            <div className="grid gap-x-8 gap-y-5 sm:grid-cols-2">
              <EditorialField
                label="Footer Eyebrow"
                value={copy.footer.eyebrow}
                onChange={(v) => patchCopy('footer', { eyebrow: v })}
              />
              <EditorialField
                label="Primary CTA Button"
                value={copy.footer.primaryCta}
                onChange={(v) => patchCopy('footer', { primaryCta: v })}
              />
            </div>
            <EditorialField
              label="Footer Headline (Enter for line break)"
              value={copy.footer.heading}
              onChange={(v) => patchCopy('footer', { heading: v })}
              multiline
              rows={2}
            />
            <EditorialField
              label="Footer Subtitle"
              value={copy.footer.subtitle}
              onChange={(v) => patchCopy('footer', { subtitle: v })}
              multiline
              rows={2}
            />
            <EditorialField
              label="4th Action Pill Label"
              value={copy.footer.fourthLinkLabel}
              onChange={(v) => patchCopy('footer', { fourthLinkLabel: v })}
            />
          </section>
        )}
      </div>
    </div>
  );
}
