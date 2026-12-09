import { useEffect, useRef } from 'react';
import gsap from 'gsap';

interface ScrollVelocityProps {
  items: string[];
  baseVelocity?: number;
  direction?: 1 | -1;
  className?: string;
}

export function ScrollVelocity({
  items,
  baseVelocity = 0.45,
  direction = -1,
  className = '',
}: ScrollVelocityProps) {
  const trackRef = useRef<HTMLDivElement>(null);
  const xRef = useRef(0);
  const boostRef = useRef(0);
  const lastScroll = useRef(0);

  useEffect(() => {
    const onScroll = () => {
      const curr = window.scrollY;
      boostRef.current = Math.min(3.0, Math.abs(curr - lastScroll.current) * 0.04);
      lastScroll.current = curr;
    };
    window.addEventListener('scroll', onScroll, { passive: true });

    const tick = () => {
      boostRef.current *= 0.92;
      xRef.current += (baseVelocity + boostRef.current) * 0.04 * direction;
      if (xRef.current <= -50) xRef.current += 50;
      if (xRef.current >= 0) xRef.current -= 50;
      if (trackRef.current) {
        trackRef.current.style.transform = `translate3d(${xRef.current}%, 0, 0)`;
      }
    };

    gsap.ticker.add(tick);
    return () => {
      window.removeEventListener('scroll', onScroll);
      gsap.ticker.remove(tick);
    };
  }, [baseVelocity, direction]);

  const repeated = [...items, ...items, ...items, ...items];

  return (
    <div className={`w-full overflow-hidden whitespace-nowrap select-none ${className}`}>
      <div ref={trackRef} className="inline-flex items-center will-change-transform">
        {repeated.map((item, i) => (
          <span key={i} className="inline-flex items-center gap-6 px-5">
            <span>{item}</span>
            <span style={{ color: 'var(--accent)' }} className="text-sm font-mono">
              /
            </span>
          </span>
        ))}
      </div>
    </div>
  );
}
