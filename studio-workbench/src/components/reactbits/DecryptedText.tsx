import { useEffect, useState, useRef } from 'react';

interface DecryptedTextProps {
  text: string;
  speed?: number;
  maxIterations?: number;
  className?: string;
}

const CHARS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789/:-';

export function DecryptedText({
  text,
  speed = 32,
  maxIterations = 10,
  className = '',
}: DecryptedTextProps) {
  const [displayText, setDisplayText] = useState(text);
  const [hasAnimated, setHasAnimated] = useState(false);
  const ref = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    setDisplayText(text);
  }, [text]);

  useEffect(() => {
    const node = ref.current;
    if (!node) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting && !hasAnimated) {
          setHasAnimated(true);
          let iter = 0;
          const timer = window.setInterval(() => {
            setDisplayText(
              text
                .split('')
                .map((ch, idx) => {
                  if (ch === ' ') return ' ';
                  if (idx < (iter / maxIterations) * text.length) return text[idx];
                  return CHARS[Math.floor(Math.random() * CHARS.length)];
                })
                .join('')
            );
            iter++;
            if (iter > maxIterations) {
              window.clearInterval(timer);
              setDisplayText(text);
            }
          }, speed);
        }
      },
      { threshold: 0.25 }
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [hasAnimated, text, speed, maxIterations]);

  return (
    <span ref={ref} className={className}>
      {displayText}
    </span>
  );
}
