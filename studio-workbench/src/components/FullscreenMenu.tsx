import { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { X, ArrowUpRight } from 'lucide-react';
import { sanitizeUrl } from '../lib/security';
import type { ProfileData, SiteCopy } from '../types/portfolio';
import { DEFAULT_SITE_COPY } from '../data/defaultCopy';

interface FullscreenMenuProps {
  open: boolean;
  onClose: () => void;
  onNavigate: (id: string, label: string) => void;
  onOpenBooking: () => void;
  profile: ProfileData;
  siteCopy?: SiteCopy;
}

export function FullscreenMenu({
  open,
  onClose,
  onNavigate,
  onOpenBooking,
  profile,
  siteCopy = DEFAULT_SITE_COPY,
}: FullscreenMenuProps) {
  const routes = [
    { num: '01', id: 'studio', label: siteCopy.header.navStudio, sub: siteCopy.studio.eyebrow },
    { num: '02', id: 'services', label: siteCopy.header.navServices, sub: siteCopy.services.eyebrow },
    { num: '03', id: 'lab', label: siteCopy.header.navLab, sub: siteCopy.lab.eyebrow },
    { num: '04', id: 'work', label: siteCopy.header.navWork, sub: siteCopy.work.eyebrow },
    { num: '05', id: 'timeline', label: siteCopy.header.navAbout, sub: siteCopy.about.eyebrow },
    { num: '06', id: 'hero', label: siteCopy.hero.featuredBadge, sub: siteCopy.hero.eyebrow },
  ];
  const overlayRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!overlayRef.current || !open) return;
    gsap.fromTo(
      overlayRef.current,
      { opacity: 0, clipPath: 'inset(0% 0% 100% 0%)' },
      { opacity: 1, clipPath: 'inset(0% 0% 0% 0%)', duration: 0.6, ease: 'power4.inOut' }
    );
    gsap.fromTo(
      overlayRef.current.querySelectorAll('.menu-stagger-item'),
      { y: 36, opacity: 0 },
      { y: 0, opacity: 1, duration: 0.55, stagger: 0.055, delay: 0.16, ease: 'power3.out' }
    );
  }, [open]);

  if (!open) return null;

  return (
    <div
      ref={overlayRef}
      className="fixed inset-0 z-[90] flex flex-col justify-between overflow-y-auto px-6 py-8 sm:px-12 md:px-20"
      style={{ backgroundColor: 'var(--bg)' }}
    >
      <div className="flex items-center justify-between">
        <span className="font-mono text-xs uppercase tracking-widest opacity-60">
          Menu · {profile.location}
        </span>
        <button
          onClick={onClose}
          className="inline-flex items-center gap-2 rounded-full border px-4 py-2 font-mono text-xs uppercase tracking-wider"
          style={{ borderColor: 'var(--border)', backgroundColor: 'var(--surface)' }}
        >
          <span>Close</span>
          <X className="h-4 w-4" />
        </button>
      </div>

      <div className="my-10 grid gap-4 md:grid-cols-2">
        {routes.map((r) => (
          <button
            key={r.id}
            onClick={() => {
              onClose();
              onNavigate(r.id, r.label);
            }}
            className="menu-stagger-item group flex items-baseline justify-between border-b py-4 text-left transition-all"
            style={{ borderColor: 'var(--border)' }}
            data-cursor="GO"
          >
            <div className="flex items-baseline gap-4">
              <span className="font-mono text-xs font-semibold" style={{ color: 'var(--accent)' }}>
                {r.num}
              </span>
              <div>
                <div className="font-display text-2xl sm:text-4xl font-bold transition-transform duration-300 group-hover:translate-x-2">
                  {r.label}
                </div>
                <div className="mt-1 font-mono text-xs opacity-60">{r.sub}</div>
              </div>
            </div>
            <ArrowUpRight className="h-5 w-5 opacity-40 transition-transform group-hover:translate-x-1 group-hover:-translate-y-1 group-hover:opacity-100" />
          </button>
        ))}
      </div>

      <div
        className="menu-stagger-item flex flex-wrap items-center justify-between gap-4 border-t pt-6"
        style={{ borderColor: 'var(--border)' }}
      >
        <div className="flex flex-wrap items-center gap-5 font-mono text-xs">
          {profile.email && (
            <button
              onClick={() => {
                onClose();
                onOpenBooking();
              }}
              className="hover:underline"
            >
              {profile.email}
            </button>
          )}
          {sanitizeUrl(profile.github) && (
            <a href={sanitizeUrl(profile.github)} target="_blank" rel="noopener noreferrer" className="hover:underline">
              GITHUB ↗
            </a>
          )}
          {sanitizeUrl(profile.linkedin) && (
            <a href={sanitizeUrl(profile.linkedin)} target="_blank" rel="noopener noreferrer" className="hover:underline">
              LINKEDIN ↗
            </a>
          )}
        </div>
        <button
          onClick={() => {
            onClose();
            onOpenBooking();
          }}
          className="rounded-full px-5 py-2.5 font-mono text-xs font-bold uppercase tracking-wider"
          style={{ backgroundColor: 'var(--accent)', color: 'var(--accent-text)' }}
        >
          {siteCopy.hero.secondaryCta} →
        </button>
      </div>
    </div>
  );
}
