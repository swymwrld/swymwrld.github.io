import { useEffect, useState } from 'react';
import gsap from 'gsap';

interface IntroLoaderProps {
  onComplete: () => void;
}

export function IntroLoader({ onComplete }: IntroLoaderProps) {
  const [pct, setPct] = useState(0);

  useEffect(() => {
    const start = performance.now();
    const duration = 750;
    let rafId = 0;

    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / duration);
      const val = Math.round(t * 100);
      setPct(val);
      if (t < 1) {
        rafId = requestAnimationFrame(tick);
      } else {
        window.setTimeout(() => {
          gsap.to('.intro-curtain', {
            yPercent: -100,
            duration: 0.72,
            ease: 'power4.inOut',
            onComplete,
          });
        }, 160);
      }
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [onComplete]);

  const frameStr = `00:00:0${Math.min(9, Math.floor(pct / 11))}:${String(pct % 60).padStart(2, '0')}`;

  return (
    <div
      className="intro-curtain fixed inset-0 z-[120] flex flex-col items-center justify-center px-6"
      style={{ backgroundColor: 'var(--bg)' }}
    >
      <div className="w-full max-w-md space-y-3">
        <div className="flex items-center justify-between font-mono text-[11px] uppercase tracking-widest">
          <span className="opacity-70">REEL SEQUENCE // 60FPS</span>
          <span style={{ color: 'var(--accent)' }}>{frameStr}</span>
        </div>

        <div
          className="h-1.5 w-full overflow-hidden rounded-full"
          style={{ backgroundColor: 'var(--surface-alt)' }}
        >
          <div
            className="h-full transition-[width] duration-75"
            style={{ width: `${pct}%`, backgroundColor: 'var(--accent)' }}
          />
        </div>

        <div className="flex items-center justify-between font-mono text-[10px] opacity-55">
          <span>LOADING TIMELINE &amp; CAD WORKBENCH</span>
          <span>{pct}%</span>
        </div>
      </div>
    </div>
  );
}
