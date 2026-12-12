import { useEffect, useRef, useState } from 'react';

interface CommaListInputProps {
  value: string[];
  onChange: (next: string[]) => void;
  multiline?: boolean;
  rows?: number;
  placeholder?: string;
  className?: string;
  style?: React.CSSProperties;
}

function parseCommaItems(raw: string): string[] {
  return raw
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
}

function arraysEqual(a: string[], b: string[]): boolean {
  if (a.length !== b.length) return false;
  for (let i = 0; i < a.length; i++) {
    if (a[i] !== b[i]) return false;
  }
  return true;
}

/**
 * Controlled wrapper for comma-separated arrays (skills, tools, marquee tags).
 * Keeps raw draft text while focused so typing trailing commas and spaces
 * (e.g. "CapCut, Premiere Pro") never gets stripped mid-keystroke.
 */
export function CommaListInput({
  value,
  onChange,
  multiline = false,
  rows = 5,
  placeholder,
  className = '',
  style,
}: CommaListInputProps) {
  const [draft, setDraft] = useState(() => (value || []).join(', '));
  const focusedRef = useRef(false);

  useEffect(() => {
    if (focusedRef.current) return;
    const currentParsed = parseCommaItems(draft);
    if (!arraysEqual(currentParsed, value || [])) {
      setDraft((value || []).join(', '));
    }
  }, [value, draft]);

  const handleChange = (nextRaw: string) => {
    setDraft(nextRaw);
    onChange(parseCommaItems(nextRaw));
  };

  const handleFocus = () => {
    focusedRef.current = true;
  };

  const handleBlur = () => {
    focusedRef.current = false;
    const cleaned = parseCommaItems(draft);
    setDraft(cleaned.join(', '));
    onChange(cleaned);
  };

  if (multiline) {
    return (
      <textarea
        rows={rows}
        value={draft}
        onFocus={handleFocus}
        onBlur={handleBlur}
        onChange={(e) => handleChange(e.target.value)}
        placeholder={placeholder}
        className={className}
        style={style}
      />
    );
  }

  return (
    <input
      type="text"
      value={draft}
      onFocus={handleFocus}
      onBlur={handleBlur}
      onChange={(e) => handleChange(e.target.value)}
      placeholder={placeholder}
      className={className}
      style={style}
    />
  );
}
