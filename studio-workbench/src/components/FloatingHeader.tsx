import { useEffect, useRef, useState } from 'react';
import { Grid, Palette, Plus, Type } from 'lucide-react';
import {
  HEADING_FONTS,
  THEMES,
  type HeadingFontOption,
  type ThemeDefinition,
} from '../data/themes';
import { Magnet } from './reactbits/Magnet';
import type { MatMode } from './CuttingMatBackground';
import type { SiteCopy } from '../types/portfolio';
import { sanitizeUrl } from '../lib/security';
import { DEFAULT_SITE_COPY } from '../data/defaultCopy';

interface FloatingHeaderProps {
  brandLogoUrl?: string;
  brandInitials: string;
  activeTheme: ThemeDefinition;
  onSelectTheme: (theme: ThemeDefinition) => void;
  activeFont: HeadingFontOption;
  onSelectFont: (font: HeadingFontOption) => void;
  matMode: MatMode;
  onToggleMatMode: () => void;
  onOpenMenu: () => void;
  navVisibility?: Record<string, boolean>;
  sectionVisibility?: Record<string, boolean>;
  duckAudio?: boolean;
  onNavigateSection: (id: string, label: string) => void;
  headerCopy?: SiteCopy['header'];
}

const TARGET_AMBIENT_VOLUME = 0.35;

export function FloatingHeader({
  brandLogoUrl,
  brandInitials,
  activeTheme,
  onSelectTheme,
  activeFont,
  onSelectFont,
  matMode,
  onToggleMatMode,
  onOpenMenu,
  navVisibility = {},
  sectionVisibility = {},
  duckAudio = false,
  onNavigateSection,
  headerCopy = DEFAULT_SITE_COPY.header,
}: FloatingHeaderProps) {
  const [styleOpen, setStyleOpen] = useState(false);
  const [audioOn, setAudioOn] = useState(false);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const fadeRafRef = useRef<number | null>(null);
  const popoverRef = useRef<HTMLDivElement>(null);

  const stopFade = () => {
    if (fadeRafRef.current !== null) {
      cancelAnimationFrame(fadeRafRef.current);
      fadeRafRef.current = null;
    }
  };

  const fadeAudioTo = (
    audio: HTMLAudioElement,
    targetVol: number,
    durationMs: number,
    onDone?: () => void
  ) => {
    stopFade();
    const startVol = audio.volume;
    const delta = targetVol - startVol;
    if (Math.abs(delta) < 0.005 || durationMs <= 0) {
      audio.volume = Math.max(0, Math.min(1, targetVol));
      onDone?.();
      return;
    }
    const startTime = performance.now();
    const step = (now: number) => {
      const t = Math.min(1, (now - startTime) / durationMs);
      const eased = 1 - Math.pow(1 - t, 2);
      audio.volume = Math.max(0, Math.min(1, startVol + delta * eased));
      if (t < 1) {
        fadeRafRef.current = requestAnimationFrame(step);
      } else {
        fadeRafRef.current = null;
        onDone?.();
      }
    };
    fadeRafRef.current = requestAnimationFrame(step);
  };

  useEffect(() => {
    return () => {
      stopFade();
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current = null;
      }
    };
  }, []);

  // Coordinate ambient music fade-out when a video opens and fade-in when closed
  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;

    if (!audioOn) {
      if (!audio.paused) {
        fadeAudioTo(audio, 0, 220, () => {
          audio.pause();
        });
      } else {
        stopFade();
      }
      return;
    }

    if (duckAudio) {
      if (!audio.paused) {
        fadeAudioTo(audio, 0, 550, () => {
          audio.pause();
        });
      }
      return;
    }

    // Video closed while user still has background music enabled -> smooth fade back in
    if (audio.paused) {
      audio.volume = 0;
      const p = audio.play();
      if (p && typeof p.then === 'function') {
        p.then(() => {
          fadeAudioTo(audio, TARGET_AMBIENT_VOLUME, 750);
        }).catch(() => {});
      } else {
        fadeAudioTo(audio, TARGET_AMBIENT_VOLUME, 750);
      }
    } else {
      fadeAudioTo(audio, TARGET_AMBIENT_VOLUME, 750);
    }
  }, [audioOn, duckAudio]);

  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      if (popoverRef.current && !popoverRef.current.contains(e.target as Node)) {
        setStyleOpen(false);
      }
    };
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, []);

  const toggleSound = () => {
    if (!audioOn) {
      try {
        if (!audioRef.current) {
          const audio = new Audio('/audio/ambient.mp3?v=2');
          audio.loop = true;
          audio.volume = 0;
          audio.preload = 'auto';
          audio.addEventListener('ended', () => {
            audio.currentTime = 0;
            audio.play().catch(() => {});
          });
          audioRef.current = audio;
        }
        const audio = audioRef.current;
        audio.loop = true;
        if (!duckAudio) {
          audio.volume = 0;
          const playPromise = audio.play();
          if (playPromise && typeof playPromise.catch === 'function') {
            playPromise.catch(() => {
              setAudioOn(false);
            });
          }
        }
        setAudioOn(true);
      } catch {
        setAudioOn(false);
      }
    } else {
      setAudioOn(false);
    }
  };

  const navItems = [
    { key: 'studio', id: 'studio', label: headerCopy.navStudio },
    { key: 'services', id: 'services', label: headerCopy.navServices },
    { key: 'lab', id: 'lab', label: headerCopy.navLab },
    { key: 'work', id: 'work', label: headerCopy.navWork },
    { key: 'about', id: 'timeline', label: headerCopy.navAbout },
  ].filter(
    (item) =>
      navVisibility[item.key] !== false && sectionVisibility[item.key] !== false
  );

  return (
    <header className="floating-header-bar fixed top-3.5 sm:top-8 lg:top-11 left-1/2 z-50 w-[min(94vw,1120px)] -translate-x-1/2">
      <div
        className="flex items-center justify-between gap-2 rounded-full border px-3 py-2 backdrop-blur-xl shadow-xl transition-colors duration-300"
        style={{
          backgroundColor:
            activeTheme.mode === 'dark'
              ? 'rgba(14, 18, 17, 0.78)'
              : 'rgba(255, 255, 255, 0.85)',
          borderColor: 'var(--border)',
        }}
      >
        {navVisibility.brand !== false && (
          <Magnet magnetStrength={4}>
            <button
              onClick={() => onNavigateSection('hero', 'Back to Top')}
              className="flex items-center gap-2.5 rounded-full px-1.5 py-1 text-left"
              data-cursor="TOP"
            >
              {sanitizeUrl(brandLogoUrl) ? (
                <img
                  src={sanitizeUrl(brandLogoUrl)}
                  alt="Logo"
                  className="h-8 w-8 rounded-full border object-contain p-0.5"
                  style={{ borderColor: 'var(--border)' }}
                />
              ) : (
                <span
                  className="flex h-8 w-8 items-center justify-center rounded-full text-xs font-bold"
                  style={{ backgroundColor: 'var(--surface-alt)', color: 'var(--accent)' }}
                >
                  {brandInitials || 'SK'}
                </span>
              )}
              <span className="hidden sm:inline font-display text-sm font-bold tracking-tight whitespace-nowrap">
                {headerCopy.brandName || 'SWAYAM'}
              </span>
            </button>
          </Magnet>
        )}

        <nav className="hidden lg:flex items-center gap-1">
          {navItems.map((item) => (
            <button
              key={item.id}
              onClick={() => onNavigateSection(item.id, item.label)}
              className="whitespace-nowrap rounded-full px-3 py-1.5 font-mono text-[11px] uppercase tracking-wider transition-colors hover:opacity-100 opacity-75"
              style={{ color: 'var(--ink)' }}
            >
              {item.label}
            </button>
          ))}
        </nav>

        <div className="flex items-center gap-1.5 sm:gap-2">
          <button
            onClick={onToggleMatMode}
            title="Toggle 45° Guides on Cutting Mat"
            className="hidden sm:inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border px-3 py-1.5 font-mono text-[11px] uppercase tracking-wider opacity-85 hover:opacity-100"
            style={{ borderColor: 'var(--border)', backgroundColor: 'var(--surface-alt)' }}
          >
            <Grid className="h-3 w-3" style={{ color: 'var(--accent)' }} />
            <span>{matMode === 'PROTRACTOR' ? '45° Mat' : 'Clean Mat'}</span>
          </button>

          {/* Themes + Heading Fonts Studio Popover */}
          <div className="relative" ref={popoverRef}>
            <Magnet magnetStrength={4}>
              <button
                onClick={() => setStyleOpen((o) => !o)}
                className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border px-3 py-1.5 font-mono text-[11px] uppercase tracking-wider transition-all"
                style={{
                  borderColor: styleOpen ? 'var(--accent)' : 'var(--border)',
                  backgroundColor: 'var(--surface-alt)',
                }}
                data-cursor="STYLE"
              >
                <Palette className="h-3.5 w-3.5" style={{ color: 'var(--accent)' }} />
                <span className="hidden sm:inline">{activeTheme.name}</span>
              </button>
            </Magnet>

            {styleOpen && (
              <div
                className="absolute right-0 top-12 z-50 w-[340px] max-h-[80vh] overflow-y-auto rounded-2xl border p-4 shadow-2xl backdrop-blur-2xl space-y-4"
                style={{ backgroundColor: 'var(--surface)', borderColor: 'var(--border)' }}
              >
                <div>
                  <div className="mb-2 flex items-center justify-between px-1">
                    <span className="font-mono text-[10px] uppercase tracking-widest opacity-60">
                      10 Mat Colorways
                    </span>
                    <span className="font-mono text-[10px]" style={{ color: 'var(--accent)' }}>
                      {activeTheme.mode.toUpperCase()}
                    </span>
                  </div>
                  <div className="grid grid-cols-2 gap-1.5">
                    {THEMES.map((t) => {
                      const isSelected = t.id === activeTheme.id;
                      return (
                        <button
                          key={t.id}
                          onClick={() => onSelectTheme(t)}
                          className="flex items-center justify-between rounded-xl border px-2.5 py-2 text-left text-xs font-medium transition-all"
                          style={{
                            borderColor: isSelected ? 'var(--accent)' : 'var(--border)',
                            backgroundColor: isSelected ? 'var(--surface-alt)' : 'transparent',
                          }}
                        >
                          <span className="truncate pr-1">{t.name}</span>
                          <span className="flex -space-x-1 shrink-0">
                            {t.swatches.map((hex, i) => (
                              <span
                                key={i}
                                className="h-3 w-3 rounded-full border border-black/25"
                                style={{ backgroundColor: hex }}
                              />
                            ))}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Live Heading Font Tester */}
                <div className="border-t pt-3" style={{ borderColor: 'var(--border)' }}>
                  <div className="mb-2 flex items-center gap-1.5 px-1">
                    <Type className="h-3 w-3" style={{ color: 'var(--accent)' }} />
                    <span className="font-mono text-[10px] uppercase tracking-widest opacity-60">
                      Heading Font Style ({activeFont.name})
                    </span>
                  </div>
                  <div className="grid grid-cols-2 gap-1.5">
                    {HEADING_FONTS.map((f) => {
                      const isSel = f.id === activeFont.id;
                      return (
                        <button
                          key={f.id}
                          onClick={() => onSelectFont(f)}
                          className="rounded-xl border px-2.5 py-2 text-left transition-all"
                          style={{
                            borderColor: isSel ? 'var(--accent)' : 'var(--border)',
                            backgroundColor: isSel ? 'var(--surface-alt)' : 'transparent',
                          }}
                        >
                          <div className="text-xs font-bold" style={{ fontFamily: f.family }}>
                            {f.name}
                          </div>
                          <div className="font-mono text-[9px] opacity-60">{f.vibe}</div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}
          </div>

          <button
            onClick={toggleSound}
            title={
              audioOn
                ? duckAudio
                  ? 'Paused while video plays (resumes on close)'
                  : 'Mute Studio Sound'
                : 'Play Studio Sound'
            }
            aria-label="Toggle sound"
            data-audio-state={audioOn ? (duckAudio ? 'ducked' : 'playing') : 'muted'}
            className={`inline-flex h-8 items-center gap-[3px] rounded-full border px-3 transition-colors ${
              audioOn && !duckAudio ? 'eq-playing' : ''
            }`}
            style={{
              borderColor: audioOn ? 'var(--accent)' : 'var(--border)',
              backgroundColor: 'var(--surface-alt)',
            }}
          >
            {[1, 2, 3, 4, 5].map((n) => (
              <span
                key={n}
                className={`eq-bar-${n} block w-[2px] rounded-full transition-all`}
                style={{
                  height: audioOn ? '14px' : n % 2 === 0 ? '8px' : '5px',
                  backgroundColor: audioOn ? 'var(--accent)' : 'var(--ink-muted)',
                  transformOrigin: 'bottom',
                }}
              />
            ))}
          </button>

          <Magnet magnetStrength={4}>
            <button
              onClick={onOpenMenu}
              className="inline-flex items-center gap-1 whitespace-nowrap rounded-full px-3.5 py-1.5 font-mono text-xs font-semibold uppercase tracking-wider"
              style={{ backgroundColor: 'var(--ink)', color: 'var(--bg)' }}
              data-cursor="MENU"
            >
              <span>Menu</span>
              <Plus className="h-3.5 w-3.5" />
            </button>
          </Magnet>
        </div>
      </div>
    </header>
  );
}
