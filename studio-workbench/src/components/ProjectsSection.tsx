import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { ArrowUpRight, X } from 'lucide-react';
import { sanitizeUrl } from '../lib/security';
import type { ProjectItem, SiteCopy } from '../types/portfolio';
import { DEFAULT_SITE_COPY } from '../data/defaultCopy';
import { SpotlightCard } from './reactbits/SpotlightCard';
import { DecryptedText } from './reactbits/DecryptedText';
import { SplitText } from './reactbits/SplitText';

interface ProjectsSectionProps {
  projects: ProjectItem[];
  onNavigate: (id: string, label: string) => void;
  copy?: SiteCopy['work'];
}

export function ProjectsSection({
  projects,
  onNavigate,
  copy = DEFAULT_SITE_COPY.work,
}: ProjectsSectionProps) {
  const [filter, setFilter] = useState('All');
  const [selected, setSelected] = useState<ProjectItem | null>(null);

  useEffect(() => {
    if (!selected) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setSelected(null);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [selected]);

  const categories = ['All', ...Array.from(new Set(projects.map((p) => p.category).filter(Boolean)))];
  const filtered =
    filter === 'All' ? projects : projects.filter((p) => p.category === filter);

  const isStudioCard = (p: ProjectItem) =>
    p.id === 'freelance-creative-studio' ||
    p.title.toLowerCase().includes('creative studio');

  return (
    <section
      id="work"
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
          <p className="mt-2 text-sm opacity-75 max-w-xl">
            {copy.subtitle}
          </p>
        </div>

        <div
          className="inline-flex flex-wrap gap-1 rounded-full border p-1.5"
          style={{ backgroundColor: 'var(--surface)', borderColor: 'var(--border)' }}
        >
          {categories.map((cat) => {
            const active = filter === cat;
            return (
              <button
                key={cat}
                onClick={() => setFilter(cat)}
                className="rounded-full px-4 py-1.5 font-mono text-xs uppercase tracking-wider transition-all"
                style={{
                  backgroundColor: active ? 'var(--accent)' : 'transparent',
                  color: active ? 'var(--accent-text)' : 'var(--ink-muted)',
                  fontWeight: active ? 700 : 500,
                }}
              >
                {cat}
              </button>
            );
          })}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
        {filtered.map((project, index) => {
          const studioLink = isStudioCard(project);
          return (
          <SpotlightCard
            key={project.id}
            onClick={() => {
              if (studioLink) {
                onNavigate('studio', 'Selected Cuts');
              } else {
                setSelected(project);
              }
            }}
            cursorLabel={studioLink ? 'REELS ↑' : 'VIEW'}
            className="group cursor-pointer p-7 sm:p-8 transition-transform duration-300 hover:-translate-y-1"
          >
            <div className="flex items-center justify-between font-mono text-xs">
              <div className="flex items-center gap-2.5">
                <span style={{ color: 'var(--accent)' }}>
                  {String(index + 1).padStart(2, '0')}
                </span>
                <span className="opacity-60">/ {project.category}</span>
              </div>
              <span
                className="rounded-full border px-2.5 py-0.5 text-[10px] uppercase tracking-wider"
                style={{ borderColor: 'var(--border)', color: 'var(--ink-muted)' }}
              >
                {project.status || 'Built'}
              </span>
            </div>

            {sanitizeUrl(project.thumbnail) && (
              <div className="mt-5 overflow-hidden rounded-lg border" style={{ borderColor: 'var(--border)' }}>
                <img
                  src={sanitizeUrl(project.thumbnail)}
                  alt={project.title}
                  className="h-52 w-full object-cover transition-transform duration-500 group-hover:scale-105"
                />
              </div>
            )}

            <div className="mt-5">
              <h3 className="font-display text-2xl font-bold flex items-center justify-between gap-2">
                <span>{project.title}</span>
                <ArrowUpRight className="h-5 w-5 opacity-40 transition-transform group-hover:translate-x-1 group-hover:-translate-y-1 group-hover:opacity-100" />
              </h3>
              {project.highlight && (
                <p className="mt-2 font-mono text-xs" style={{ color: 'var(--accent)' }}>
                  {project.highlight}
                </p>
              )}
              <p className="mt-3 text-sm leading-relaxed" style={{ color: 'var(--ink-muted)' }}>
                {project.description}
              </p>
            </div>

            <div className="mt-6 flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap gap-2">
                {(project.tools || []).map((tool) => (
                  <span
                    key={tool}
                    className="rounded-full border px-3 py-1 font-mono text-[11px]"
                    style={{ borderColor: 'var(--border)', backgroundColor: 'var(--surface-alt)' }}
                  >
                    {tool}
                  </span>
                ))}
              </div>
              {studioLink && (
                <span className="font-mono text-[11px] uppercase tracking-wider" style={{ color: 'var(--accent)' }}>
                  Watch Above ↑
                </span>
              )}
            </div>
          </SpotlightCard>
          );
        })}
      </div>

      {selected &&
        createPortal(
          <div
            className="fixed inset-0 z-[200] flex items-center justify-center bg-black/90 p-4"
            onClick={() => setSelected(null)}
          >
            <div
              className="relative w-full max-w-2xl rounded-2xl border p-7 sm:p-9 shadow-2xl"
              style={{ backgroundColor: 'var(--surface)', borderColor: 'var(--border)' }}
              onClick={(e) => e.stopPropagation()}
            >
              <button
                onClick={() => setSelected(null)}
                aria-label="Close project modal"
                className="absolute right-5 top-5 rounded-full border p-2 opacity-75 hover:opacity-100"
                style={{ borderColor: 'var(--border)' }}
              >
                <X className="h-4 w-4" />
              </button>

              <span className="font-mono text-xs uppercase tracking-widest" style={{ color: 'var(--accent)' }}>
                {selected.category} · {selected.status}
              </span>
              <h3 className="mt-2 font-display text-3xl font-bold">{selected.title}</h3>
              {selected.highlight && (
                <p className="mt-2 font-mono text-xs opacity-75">{selected.highlight}</p>
              )}
              <p className="mt-4 text-sm sm:text-base leading-relaxed" style={{ color: 'var(--ink-muted)' }}>
                {selected.description}
              </p>

              <div className="mt-6 flex flex-wrap gap-2">
                {(selected.tools || []).map((t) => (
                  <span
                    key={t}
                    className="rounded-full border px-3 py-1 font-mono text-xs"
                    style={{ borderColor: 'var(--border)', backgroundColor: 'var(--surface-alt)' }}
                  >
                    {t}
                  </span>
                ))}
              </div>

              {sanitizeUrl(selected.url) && (
                <div className="mt-8">
                  <a
                    href={sanitizeUrl(selected.url)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 rounded-full px-6 py-3 font-mono text-xs font-semibold uppercase tracking-wider"
                    style={{ backgroundColor: 'var(--accent)', color: 'var(--accent-text)' }}
                  >
                    <span>View Source on GitHub</span>
                    <ArrowUpRight className="h-4 w-4" />
                  </a>
                </div>
              )}
            </div>
          </div>,
          document.body
        )}
    </section>
  );
}
