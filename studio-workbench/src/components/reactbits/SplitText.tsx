import { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

interface SplitTextProps {
  text: string;
  className?: string;
  delay?: number;
  stagger?: number;
  as?: 'h1' | 'h2' | 'h3' | 'p' | 'div';
}

export function SplitText({
  text,
  className = '',
  delay = 0,
  stagger = 0.04,
  as: Tag = 'div',
}: SplitTextProps) {
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = rootRef.current;
    if (!el) return;
    const words = el.querySelectorAll('.split-word-inner');
    const ctx = gsap.context(() => {
      gsap.fromTo(
        words,
        { y: '110%', opacity: 0 },
        {
          y: '0%',
          opacity: 1,
          duration: 0.8,
          delay,
          stagger,
          ease: 'power4.out',
          scrollTrigger: {
            trigger: el,
            start: 'top 90%',
            once: true,
          },
        }
      );
    }, el);
    return () => ctx.revert();
  }, [text, delay, stagger]);

  return (
    <Tag ref={rootRef as any} className={className}>
      {text.split(' ').map((word, idx) => (
        <span key={idx} className="inline-block overflow-hidden align-bottom mr-[0.25em]">
          <span className="split-word-inner inline-block will-change-transform">
            {word}
          </span>
        </span>
      ))}
    </Tag>
  );
}
