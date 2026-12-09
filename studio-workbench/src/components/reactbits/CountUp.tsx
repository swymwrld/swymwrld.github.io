import { useEffect, useRef, useState } from 'react';

interface CountUpProps {
  value: string;
  duration?: number;
  className?: string;
}

export function CountUp({ value, duration = 1200, className = '' }: CountUpProps) {
  const ref = useRef<HTMLSpanElement>(null);
  const [rendered, setRendered] = useState(value);
  const hasRun = useRef(false);

  const match = value.match(/^([^0-9.-]*)([0-9]+(?:\.[0-9]+)?)(.*)$/);

  useEffect(() => {
    if (!match) {
      setRendered(value);
      return;
    }

    const prefix = match[1];
    const targetNum = parseFloat(match[2]);
    const decimals = match[2].includes('.') ? match[2].split('.')[1].length : 0;
    const suffix = match[3];

    const el = ref.current;
    if (!el) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting && !hasRun.current) {
          hasRun.current = true;
          const start = performance.now();
          const frame = (now: number) => {
            const t = Math.min(1, (now - start) / duration);
            const eased = t === 1 ? 1 : 1 - Math.pow(2, -10 * t);
            setRendered(`${prefix}${(targetNum * eased).toFixed(decimals)}${suffix}`);
            if (t < 1) requestAnimationFrame(frame);
            else setRendered(value);
          };
          requestAnimationFrame(frame);
        }
      },
      { threshold: 0.3 }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, [value, duration]);

  return (
    <span ref={ref} className={className}>
      {rendered}
    </span>
  );
}
