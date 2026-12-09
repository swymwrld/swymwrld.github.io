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

  const lastWidthRef = useRef<number>(0);

  // Rebuild Matter.js container walls automatically when device rotates or tab resizes
  useEffect(() => {
    const el = arenaRef.current;
    if (!el) return;
    lastWidthRef.current = el.clientWidth;
    let t = 0;
    const ro = new ResizeObserver((entries) => {
      const nextW = Math.round(entries[0]?.contentRect.width || 0);
      if (nextW > 0 && Math.abs(nextW - lastWidthRef.current) > 36) {
        lastWidthRef.current = nextW;
        window.clearTimeout(t);
        t = window.setTimeout(() => setResetTick((tick) => tick + 1), 160);
      }
    });
    ro.observe(el);
    return () => {
      window.clearTimeout(t);
      ro.disconnect();
    };
  }, []);

  useEffect(() => {
    const container = arenaRef.current;
    if (!container || !skills.length) return;

    const width = container.clientWidth || 800;
    const height = container.clientHeight || 400;

    const engine = Matter.Engine.create();
    engine.gravity.y = zeroG ? 0 : 0.85;
    engineRef.current = engine;

    const wallThick = 60;
    const walls = [
      Matter.Bodies.rectangle(width / 2, height + wallThick / 2, width + 100, wallThick, { isStatic: true }),
      Matter.Bodies.rectangle(width / 2, -wallThick / 2, width + 100, wallThick, { isStatic: true }),
      Matter.Bodies.rectangle(-wallThick / 2, height / 2, wallThick, height + 100, { isStatic: true }),
      Matter.Bodies.rectangle(width + wallThick / 2, height / 2, wallThick, height + 100, { isStatic: true }),
    ];

    const skillBodies = skills.map((label, idx) => {
      const pillW = Math.max(92, Math.min(210, label.length * 9.8 + 38));
      const pillH = 38;
      const cols = Math.max(2, Math.floor(width / 170));
      const col = idx % cols;
      const row = Math.floor(idx / cols);
      const x = 90 + col * ((width - 180) / Math.max(1, cols - 1)) + (Math.random() - 0.5) * 20;
      const y = 36 + row * 46 + Math.random() * 12;

      const body = Matter.Bodies.rectangle(
        Math.max(pillW / 2 + 12, Math.min(width - pillW / 2 - 12, x)),
        Math.min(height - 46, y),
        pillW,
        pillH,
        {
          restitution: 0.62,
          friction: 0.16,
          frictionAir: 0.015,
          chamfer: { radius: 19 },
          angle: (Math.random() - 0.5) * 0.25,
        }
      );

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
  }, [skills, resetTick]);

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
        x: (Math.random() - 0.5) * 0.08,
        y: -0.06 - Math.random() * 0.05,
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
        className="relative h-[320px] sm:h-[400px] lg:h-[440px] w-full overflow-hidden rounded-2xl border select-none touch-none"
        style={{ backgroundColor: 'var(--surface)', borderColor: 'var(--border)' }}
      >
        {skills.map((skill, idx) => {
          const w = Math.max(92, Math.min(210, skill.length * 9.8 + 38));
          const isEditTool = /premiere|capcut|alight|photoshop|video|visual/i.test(skill);
          return (
            <div
              key={`${skill}-${idx}`}
              ref={(el) => {
                domRefs.current[idx] = el;
              }}
              style={{
                width: w,
                height: 38,
                backgroundColor: isEditTool ? 'var(--accent)' : 'var(--surface-alt)',
                color: isEditTool ? 'var(--accent-text)' : 'var(--ink)',
                borderColor: isEditTool ? 'var(--accent)' : 'var(--border)',
              }}
              className="pointer-events-none absolute left-0 top-0 flex items-center justify-center rounded-full border px-3 font-mono text-xs font-semibold shadow-sm will-change-transform"
            >
              {skill}
            </div>
          );
        })}
      </div>
    </section>
  );
}
