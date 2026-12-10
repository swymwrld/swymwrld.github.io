import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { CheckCircle2, Mail, Send, X } from 'lucide-react';

interface BookEditModalProps {
  open: boolean;
  onClose: () => void;
  recipientEmail: string;
}

const EDIT_STYLES = [
  'Velocity Reel',
  'Fast-Paced Reel',
  'Motion Graphic Edit',
  'Other',
];

const DURATIONS = [
  'Under 15s',
  '15–30s',
  '30–60s',
  '1–3 min',
  'Custom',
];

export function BookEditModal({ open, onClose, recipientEmail }: BookEditModalProps) {
  const [name, setName] = useState('');
  const [clientEmail, setClientEmail] = useState('');
  const [editStyle, setEditStyle] = useState(EDIT_STYLES[0]);
  const [duration, setDuration] = useState(DURATIONS[1]);
  const [message, setMessage] = useState('');
  const [status, setStatus] = useState<'idle' | 'sending' | 'sent' | 'error'>('idle');
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  const targetMail = recipientEmail || 'swayamk2105@gmail.com';
  const formSubmitKey =
    targetMail.trim().toLowerCase() === 'swayamk2105@gmail.com'
      ? 'c5abe8ea16929eb939e5eebeb7e3742b'
      : encodeURIComponent(targetMail.trim());

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !clientEmail.trim() || !message.trim()) return;

    setStatus('sending');
    setErrorMsg('');

    try {
      const res = await fetch(`https://formsubmit.co/ajax/${formSubmitKey}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
        },
        body: JSON.stringify({
          'Client Name': name.trim(),
          'Client Email': clientEmail.trim(),
          'Editing Style': editStyle,
          'Video Duration': duration,
          'Project Brief': message.trim(),
          _replyto: clientEmail.trim(),
          _subject: `New Edit Inquiry: ${editStyle} (${duration}) — from ${name.trim()}`,
          _template: 'box',
          _captcha: 'false',
        }),
      });

      const json = await res.json().catch(() => ({}));
      if (res.ok && (json.success === 'true' || json.success === true || res.status === 200)) {
        setStatus('sent');
      } else {
        throw new Error(json.message || 'Unable to send right now.');
      }
    } catch (err: any) {
      setStatus('error');
      setErrorMsg(
        err?.message === 'Failed to fetch'
          ? 'Could not reach FormSubmit from this browser/origin (ad-blocker or localhost restriction). Use Open in Email App below or test on swymwrld.github.io.'
          : err?.message || 'Direct send unavailable here — you can open it in your email app below.'
      );
    }
  };

  const resetAndClose = () => {
    setStatus('idle');
    setErrorMsg('');
    setName('');
    setClientEmail('');
    setMessage('');
    onClose();
  };

  const mailtoHref = `mailto:${targetMail}?subject=${encodeURIComponent(
    `${editStyle} (${duration}) Inquiry from ${name || 'Client'}`
  )}&body=${encodeURIComponent(
    `Name: ${name}\nReply Email: ${clientEmail}\nStyle: ${editStyle}\nDuration: ${duration}\n\n${message}`
  )}`;

  const glassInputStyle: React.CSSProperties = {
    backgroundColor: 'color-mix(in srgb, var(--surface-alt) 52%, transparent)',
    borderColor: 'rgba(255, 255, 255, 0.14)',
    color: 'var(--ink)',
    boxShadow: 'inset 0 1px 0 rgba(255, 255, 255, 0.08)',
  };

  return createPortal(
    <div
      className="fixed inset-0 z-[205] flex items-center justify-center bg-black/55 p-4 backdrop-blur-md"
      onClick={resetAndClose}
    >
      {/* Liquid Glass Panel */}
      <div
        onClick={(e) => e.stopPropagation()}
        className="relative w-full max-w-lg rounded-3xl border p-6 sm:p-8 transition-all"
        style={{
          backgroundColor: 'color-mix(in srgb, var(--surface) 68%, transparent)',
          borderColor: 'rgba(255, 255, 255, 0.18)',
          backdropFilter: 'blur(28px) saturate(1.65)',
          WebkitBackdropFilter: 'blur(28px) saturate(1.65)',
          boxShadow:
            'inset 0 1px 1px rgba(255, 255, 255, 0.25), inset 0 -1px 1px rgba(0, 0, 0, 0.15), 0 28px 64px rgba(0, 0, 0, 0.45)',
        }}
      >
        <button
          onClick={resetAndClose}
          aria-label="Close booking modal"
          className="absolute right-5 top-5 rounded-full border p-1.5 opacity-80 hover:opacity-100 transition-opacity"
          style={{
            borderColor: 'rgba(255, 255, 255, 0.16)',
            backgroundColor: 'color-mix(in srgb, var(--surface-alt) 55%, transparent)',
          }}
        >
          <X className="h-4 w-4" />
        </button>

        {status === 'sent' ? (
          <div className="py-6 text-center space-y-4">
            <CheckCircle2 className="mx-auto h-12 w-12" style={{ color: 'var(--accent)' }} />
            <h3 className="font-display text-2xl sm:text-3xl font-bold">Inquiry Sent</h3>
            <p className="text-sm leading-relaxed" style={{ color: 'var(--ink-muted)' }}>
              Thanks {name}. Your brief for a{' '}
              <span style={{ color: 'var(--ink)' }}>
                {editStyle} ({duration})
              </span>{' '}
              has been sent to <span style={{ color: 'var(--ink)' }}>{targetMail}</span>.
            </p>
            <button
              onClick={resetAndClose}
              className="mt-2 rounded-full px-6 py-2.5 font-mono text-xs font-bold uppercase tracking-wider"
              style={{ backgroundColor: 'var(--accent)', color: 'var(--accent-text)' }}
            >
              Done
            </button>
          </div>
        ) : (
          <>
            <span
              className="font-mono text-[11px] uppercase tracking-widest"
              style={{ color: 'var(--accent)' }}
            >
              Book an Edit
            </span>
            <h3 className="mt-1 font-display text-2xl sm:text-3xl font-bold">
              Send Your Brief
            </h3>
            <p className="mt-1 text-sm" style={{ color: 'var(--ink-muted)' }}>
              Pick a style, approximate duration, and share what you have in mind.
            </p>

            <form onSubmit={handleSubmit} className="mt-5 space-y-4">
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="block font-mono text-[10px] uppercase tracking-wider opacity-70 mb-1.5">
                    Your Name
                  </label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Alex Morgan"
                    className="w-full rounded-2xl border px-3.5 py-2.5 text-sm outline-none transition-colors"
                    style={glassInputStyle}
                  />
                </div>
                <div>
                  <label className="block font-mono text-[10px] uppercase tracking-wider opacity-70 mb-1.5">
                    Your Email
                  </label>
                  <input
                    type="email"
                    required
                    value={clientEmail}
                    onChange={(e) => setClientEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="w-full rounded-2xl border px-3.5 py-2.5 text-sm outline-none transition-colors"
                    style={glassInputStyle}
                  />
                </div>
              </div>

              {/* Liquid Glass Style Pills */}
              <div>
                <label className="block font-mono text-[10px] uppercase tracking-wider opacity-70 mb-1.5">
                  Edit Style
                </label>
                <div className="flex flex-wrap gap-2">
                  {EDIT_STYLES.map((styleName) => {
                    const active = editStyle === styleName;
                    return (
                      <button
                        type="button"
                        key={styleName}
                        onClick={() => setEditStyle(styleName)}
                        className="rounded-2xl border px-3.5 py-2 font-mono text-[11px] font-semibold transition-all text-center"
                        style={{
                          backgroundColor: active
                            ? 'var(--accent)'
                            : 'color-mix(in srgb, var(--surface-alt) 50%, transparent)',
                          color: active ? 'var(--accent-text)' : 'var(--ink)',
                          borderColor: active
                            ? 'var(--accent)'
                            : 'rgba(255, 255, 255, 0.14)',
                          boxShadow: active
                            ? '0 6px 20px rgba(0, 0, 0, 0.25)'
                            : 'inset 0 1px 0 rgba(255, 255, 255, 0.1)',
                        }}
                      >
                        {styleName}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Liquid Glass Video Duration Pills */}
              <div>
                <label className="block font-mono text-[10px] uppercase tracking-wider opacity-70 mb-1.5">
                  Video Duration
                </label>
                <div className="flex flex-wrap gap-2">
                  {DURATIONS.map((dur) => {
                    const active = duration === dur;
                    return (
                      <button
                        type="button"
                        key={dur}
                        onClick={() => setDuration(dur)}
                        className="rounded-full border px-3.5 py-1.5 font-mono text-[11px] font-medium transition-all"
                        style={{
                          backgroundColor: active
                            ? 'var(--accent)'
                            : 'color-mix(in srgb, var(--surface-alt) 50%, transparent)',
                          color: active ? 'var(--accent-text)' : 'var(--ink)',
                          borderColor: active
                            ? 'var(--accent)'
                            : 'rgba(255, 255, 255, 0.14)',
                          boxShadow: 'inset 0 1px 0 rgba(255, 255, 255, 0.08)',
                        }}
                      >
                        {dur}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <label className="block font-mono text-[10px] uppercase tracking-wider opacity-70 mb-1.5">
                  Brief
                </label>
                <textarea
                  rows={3}
                  required
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="Tell me what you're looking to create..."
                  className="w-full rounded-2xl border px-3.5 py-2.5 text-sm outline-none resize-none"
                  style={glassInputStyle}
                />
              </div>

              {status === 'error' && (
                <div className="rounded-2xl border border-amber-500/40 bg-amber-500/10 p-3 text-xs space-y-2">
                  <p className="text-amber-300">{errorMsg}</p>
                  <a
                    href={mailtoHref}
                    className="inline-flex items-center gap-1.5 font-mono underline"
                    style={{ color: 'var(--accent)' }}
                  >
                    <Mail className="h-3.5 w-3.5" /> Open in default Mail App instead
                  </a>
                </div>
              )}

              <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                <span className="font-mono text-[11px] opacity-65">To: {targetMail}</span>
                <button
                  type="submit"
                  disabled={status === 'sending'}
                  className="inline-flex items-center gap-2 rounded-full px-6 py-3 font-mono text-xs font-bold uppercase tracking-wider shadow-lg transition-transform hover:scale-[1.02]"
                  style={{ backgroundColor: 'var(--accent)', color: 'var(--accent-text)' }}
                >
                  <Send className="h-3.5 w-3.5" />
                  <span>{status === 'sending' ? 'Sending...' : 'Send Inquiry'}</span>
                </button>
              </div>
            </form>
          </>
        )}
      </div>
    </div>,
    document.body
  );
}
