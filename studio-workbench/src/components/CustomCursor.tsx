import { useEffect, useRef, useState } from 'react';

export function CustomCursor() {
  const dotRef = useRef<HTMLDivElement>(null);
  const ringRef = useRef<HTMLDivElement>(null);
  const [label, setLabel] = useState('');
  const [hovering, setHovering] = useState(false);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    let mx = -100;
    let my = -100;
    let rx = -100;
    let ry = -100;
    let raf = 0;

    const onMove = (e: MouseEvent) => {
      mx = e.clientX;
      my = e.clientY;
      setVisible(true);
      if (dotRef.current) {
        dotRef.current.style.transform = `translate3d(${mx}px, ${my}px, 0) translate(-50%, -50%)`;
      }
      const target = (e.target as HTMLElement | null)?.closest?.(
        '[data-cursor], a, button, [role="button"], input, textarea, select'
      );
      if (target) {
        setHovering(true);
        setLabel((target as HTMLElement).getAttribute('data-cursor') || '');
      } else {
        setHovering(false);
        setLabel('');
      }
    };

    const onLeave = () => setVisible(false);
    const onEnter = () => setVisible(true);

    const tick = () => {
      rx += (mx - rx) * 0.18;
      ry += (my - ry) * 0.18;
      if (ringRef.current) {
        ringRef.current.style.transform = `translate3d(${rx}px, ${ry}px, 0) translate(-50%, -50%)`;
      }
      raf = requestAnimationFrame(tick);
    };

    window.addEventListener('mousemove', onMove, { passive: true });
    document.addEventListener('mouseleave', onLeave);
    document.addEventListener('mouseenter', onEnter);
    raf = requestAnimationFrame(tick);
    return () => {
      window.removeEventListener('mousemove', onMove);
      document.removeEventListener('mouseleave', onLeave);
      document.removeEventListener('mouseenter', onEnter);
      cancelAnimationFrame(raf);
    };
  }, []);

  return (
    <div
      className="custom-cursor-layer pointer-events-none fixed inset-0 z-[9999] transition-opacity duration-150"
      style={{ opacity: visible ? 1 : 0 }}
    >
      <div
        ref={dotRef}
        className="fixed left-0 top-0 h-1.5 w-1.5 rounded-full transition-opacity duration-150"
        style={{ backgroundColor: 'var(--accent)', opacity: label ? 0 : 1 }}
      />
      <div
        ref={ringRef}
        className="fixed left-0 top-0 flex items-center justify-center rounded-full border transition-[width,height,background-color,border-color] duration-200"
        style={{
          width: label ? 58 : hovering ? 38 : 24,
          height: label ? 58 : hovering ? 38 : 24,
          borderColor: hovering || label ? 'var(--accent)' : 'var(--ink-muted)',
          backgroundColor: label ? 'var(--accent)' : 'transparent',
          color: label ? 'var(--accent-text)' : 'var(--ink)',
          opacity: 0.92,
        }}
      >
        {label && (
          <span className="font-mono text-[10px] font-bold tracking-wider uppercase">
            {label}
          </span>
        )}
      </div>
    </div>
  );
}
