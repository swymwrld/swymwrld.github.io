import { useRef, useState, type ReactNode } from 'react';

interface MagnetProps {
  children: ReactNode;
  padding?: number;
  magnetStrength?: number;
  className?: string;
}

export function Magnet({
  children,
  padding = 40,
  magnetStrength = 3.5,
  className = '',
}: MagnetProps) {
  const ref = useRef<HTMLDivElement>(null);
  const [pos, setPos] = useState({ x: 0, y: 0 });
  const [active, setActive] = useState(false);

  const onMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const el = ref.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    if (Math.abs(cx - e.clientX) < rect.width / 2 + padding && Math.abs(cy - e.clientY) < rect.height / 2 + padding) {
      setActive(true);
      setPos({ x: (e.clientX - cx) / magnetStrength, y: (e.clientY - cy) / magnetStrength });
    } else {
      setActive(false);
      setPos({ x: 0, y: 0 });
    }
  };

  return (
    <div
      ref={ref}
      onMouseMove={onMove}
      onMouseLeave={() => {
        setActive(false);
        setPos({ x: 0, y: 0 });
      }}
      className={`inline-block ${className}`}
    >
      <div
        style={{
          transform: `translate3d(${pos.x}px, ${pos.y}px, 0)`,
          transition: active
            ? 'transform 0.25s cubic-bezier(0.22, 1, 0.36, 1)'
            : 'transform 0.55s cubic-bezier(0.22, 1, 0.36, 1)',
        }}
      >
        {children}
      </div>
    </div>
  );
}
