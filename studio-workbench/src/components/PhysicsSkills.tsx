import { useEffect, useRef, useState } from 'react';
import Matter from 'matter-js';
import { RotateCcw, Sparkles } from 'lucide-react';
import type { SiteCopy } from '../types/portfolio';
import { DEFAULT_SITE_COPY } from '../data/defaultCopy';
import { DecryptedText } from './reactbits/DecryptedText';

interface PhysicsSkillsProps {
  skills: string[];
  copy?: SiteCopy['skills'];
}

function computeTrayHeight(arenaW: number, skillCount: number): number {
  if (typeof window === 'undefined') return 440;
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  const isPortrait = vh > vw;

  // Compact rotated landscape (e.g. 844x390 phone)
  if (!isPortrait && vh < 520) {
    return 330;
  }
  // Vertical / mobile portrait: enlarge box vertically so pills have generous breathing room
  if (arenaW < 520 || isPortrait) {
    const extraRows = Math.max(0, Math.ceil((skillCount - 14) / 2));
    return Math.max(480, Math.min(640, 480 + extraRows * 26));
  }
  if (arenaW < 820) return 460;
  return 440;
}

function getPillSize(label: string, arenaW: number): { w: number; h: number; compact: boolean } {
  const compact = arenaW < 520;
  if (compact) {
    return {
      w: Math.max(66, Math.min(Math.max(120, arenaW - 28), Math.round(label.length * 6.8 + 24))),
      h: 30,
      compact: true,
    };
  }
  return {
    w: Math.max(92, Math.min(210, Math.round(label.length * 9.6 + 38))),
    h: 38,
    compact: false,
  };
}

export function PhysicsSkills({
  skills,
  copy = DEFAULT_SITE_COPY.skills,
}: PhysicsSkillsProps) {
  const arenaRef = useRef<HTMLDivElement>(null);
  const engineRef = useRef<Matter.Engine | null>(null);
  const bodiesRef = useRef<{ body: Matter.Body; w: number; h: number; label: string }[]>([]);
  const domRefs = useRef<(HTMLDivElement | null)[]>([]);
  const [zeroG, setZeroG] = useState(false);
  const [resetTick, setResetTick] = useState(0);
  const [arenaBox, setArenaBox] = useState<{ w: number; h: number }>({ w: 800, h: 440 });

  const lastSizeRef = useRef<{ w: number; h: number }>({ w: 0, h: 0 });

  // Adapt box height & rebuild Matter.js walls automatically on mobile vertical, rotation, or resize
  useEffect(() => {
    const el = arenaRef.current;
    if (!el) return;

    const syncSize = () => {
      const nextW = Math.round(el.clientWidth || 320);
      const nextH = computeTrayHeight(nextW, skills.length);
      if (
        Math.abs(nextW - lastSizeRef.current.w) > 24 ||
        Math.abs(nextH - lastSizeRef.current.h) > 24
      ) {
        lastSizeRef.current = { w: nextW, h: nextH };
        setArenaBox({ w: nextW, h: nextH });
        setResetTick((tick) => tick + 1);
      }
    };

    syncSize();
    let timer = 0;
    const ro = new ResizeObserver(() => {
      window.clearTimeout(timer);
      timer = window.setTimeout(syncSize, 120);
    });
    ro.observe(el);

    const onOrient = () => {
      window.clearTimeout(timer);
      timer = window.setTimeout(syncSize, 140);
    };
    window.addEventListener('orientationchange', onOrient);
    window.addEventListener('resize', onOrient, { passive: true });

    return () => {
      window.clearTimeout(timer);
      ro.disconnect();
      window.removeEventListener('orientationchange', onOrient);
      window.removeEventListener('resize', onOrient);
    };
  }, [skills.length]);

  useEffect(() => {
    const container = arenaRef.current;
    if (!container || !skills.length) return;

    const width = container.clientWidth || arenaBox.w || 320;
    const height = arenaBox.h || container.clientHeight || 440;

    const engine = Matter.Engine.create();
    engine.gravity.y = zeroG ? 0 : 0.85;
    engineRef.current = engine;

    const wallThick = 60;
    const walls = [
      Matter.Bodies.rectangle(width / 2, height + wallThick / 2, width + 120, wallThick, { isStatic: true }),
      Matter.Bodies.rectangle(width / 2, -wallThick / 2, width + 120, wallThick, { isStatic: true }),
      Matter.Bodies.rectangle(-wallThick / 2, height / 2, wallThick, height + 120, { isStatic: true }),
      Matter.Bodies.rectangle(width + wallThick / 2, height / 2, wallThick, height + 120, { isStatic: true }),
    ];

    // Row-wrap initial placement cleanly inside current tray dimensions so pills never spawn overlapping
    const padX = 14;
    const gapX = width < 520 ? 8 : 12;
    const gapY = width < 520 ? 10 : 12;
    let curX = padX;
    let curY = 26;

    const skillBodies = skills.map((label) => {
      const { w: pillW, h: pillH } = getPillSize(label, width);
      if (curX + pillW > width - padX && curX > padX) {
        curX = padX;
        curY += pillH + gapY;
      }

      const cx = Math.max(
        pillW / 2 + 8,
        Math.min(width - pillW / 2 - 8, curX + pillW / 2 + (Math.random() - 0.5) * 4)
      );
      const cy = Math.max(
        pillH / 2 + 8,
        Math.min(height - pillH / 2 - 12, curY + pillH / 2 + (Math.random() - 0.5) * 4)
      );

      curX += pillW + gapX;

      const body = Matter.Bodies.rectangle(cx, cy, pillW, pillH, {
        restitution: 0.6,
        friction: 0.16,
        frictionAir: 0.016,
        chamfer: { radius: pillH / 2 },
        angle: (Math.random() - 0.5) * 0.18,
      });

      return { body, w: pillW, h: pillH, label };
    });

    bodiesRef.current = skillBodies;
    Matter.Composite.add(engine.world, [...walls, ...skillBodies.map((s) => s.body)]);

    const mouse = Matter.Mouse.create(container);
    mouse.element.removeEventListener('mousewheel', (mouse as any).mousewheel);
    mouse.element.removeEventListener('DOMMouseScroll', (mouse as any).mousewheel);

    const mouseConstraint = Matter.MouseConstraint.create(engine, {
      mouse,
      constraint: { stiffness: 0.25, render: { visible: false } },
    });
    Matter.Composite.add(engine.world, mouseConstraint);

    let rafId = 0;
    const update = () => {
      Matter.Engine.update(engine, 1000 / 60);
      bodiesRef.current.forEach((item, i) => {
        const el = domRefs.current[i];
        if (!el) return;
        const { x, y } = item.body.position;
        el.style.transform = `translate3d(${x - item.w / 2}px, ${y - item.h / 2}px, 0) rotate(${item.body.angle}rad)`;
      });
      rafId = requestAnimationFrame(update);
    };
    rafId = requestAnimationFrame(update);

    return () => {
      cancelAnimationFrame(rafId);
      Matter.World.clear(engine.world, false);
      Matter.Engine.clear(engine);
    };
  }, [skills, resetTick, arenaBox.w, arenaBox.h]);

  useEffect(() => {
    if (engineRef.current) {
      engineRef.current.gravity.y = zeroG ? 0 : 0.85;
      if (zeroG) {
        bodiesRef.current.forEach(({ body }) => {
          Matter.Body.applyForce(body, body.position, {
            x: (Math.random() - 0.5) * 0.025,
            y: -0.02 - Math.random() * 0.02,
          });
        });
      }
    }
  }, [zeroG]);

  const pulseBurst = () => {
    bodiesRef.current.forEach(({ body }) => {
      Matter.Body.applyForce(body, body.position, {
        x: (Math.random() - 0.5) * 0.06,
        y: -0.055 - Math.random() * 0.045,
      });
    });
  };

  return (
    <section className="adaptive-section relative">
      <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
        <div>
          <span className="font-mono text-xs uppercase tracking-widest" style={{ color: 'var(--accent)' }}>
            <DecryptedText text={copy.eyebrow} />
          </span>
          <h2 className="mt-2 font-display text-3xl sm:text-5xl font-bold">
            {copy.heading}
          </h2>
          <p className="mt-2 font-mono text-xs opacity-65">
            {copy.subtitle}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => setZeroG((z) => !z)}
            className="inline-flex items-center gap-1.5 rounded-full border px-4 py-2 font-mono text-xs uppercase tracking-wider"
            style={{
              borderColor: zeroG ? 'var(--accent)' : 'var(--border)',
              backgroundColor: zeroG ? 'var(--surface-alt)' : 'var(--surface)',
              color: zeroG ? 'var(--accent)' : 'var(--ink)',
            }}
          >
            <Sparkles className="h-3.5 w-3.5" />
            <span>{zeroG ? 'Zero-G ON' : 'Zero-G'}</span>
          </button>

          <button
            onClick={pulseBurst}
            className="inline-flex items-center gap-1.5 rounded-full border px-4 py-2 font-mono text-xs uppercase tracking-wider"
            style={{ borderColor: 'var(--border)', backgroundColor: 'var(--surface)' }}
          >
            Shuffle ↑
          </button>

          <button
            onClick={() => setResetTick((t) => t + 1)}
            title="Reset Board"
            className="inline-flex h-9 w-9 items-center justify-center rounded-full border"
            style={{ borderColor: 'var(--border)', backgroundColor: 'var(--surface)' }}
          >
            <RotateCcw className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      <div
        ref={arenaRef}
        data-cursor="DRAG"
        className="relative w-full overflow-hidden rounded-2xl border select-none touch-none transition-[height] duration-300"
        style={{
          height: arenaBox.h,
          backgroundColor: 'var(--surface)',
          borderColor: 'var(--border)',
        }}
      >
        {skills.map((skill, idx) => {
          const { w, h, compact } = getPillSize(skill, arenaBox.w);
          const isEditTool = /premiere|capcut|alight|photoshop|video|visual/i.test(skill);
          return (
            <div
              key={`${skill}-${idx}`}
              ref={(el) => {
                domRefs.current[idx] = el;
              }}
              style={{
                width: w,
                height: h,
                backgroundColor: isEditTool ? 'var(--accent)' : 'var(--surface-alt)',
                color: isEditTool ? 'var(--accent-text)' : 'var(--ink)',
                borderColor: isEditTool ? 'var(--accent)' : 'var(--border)',
              }}
              className={`pointer-events-none absolute left-0 top-0 flex items-center justify-center rounded-full border font-mono font-semibold shadow-sm will-change-transform whitespace-nowrap ${
                compact ? 'px-2 text-[10px]' : 'px-3 text-xs'
              }`}
            >
              {skill}
            </div>
          );
        })}
      </div>
    </section>
  );
}
