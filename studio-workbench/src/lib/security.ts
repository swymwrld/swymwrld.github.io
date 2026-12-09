const LOCK_STORAGE_KEY = 'swayam-cms-auth-guard';

interface AuthGuardState {
  failures: number;
  lockedUntil: number;
}

export function clearLegacyLocalAuthTokens(): void {
  if (typeof window === 'undefined') return;
  try {
    for (let i = localStorage.length - 1; i >= 0; i--) {
      const k = localStorage.key(i);
      if (k && /^sb-.*-auth-token/i.test(k)) {
        localStorage.removeItem(k);
      }
    }
  } catch {
    // ignore storage errors
  }
}

export function sanitizeUrl(
  raw?: string,
  options: { allowMailto?: boolean; allowRelative?: boolean } = {}
): string {
  const { allowMailto = false, allowRelative = true } = options;
  if (!raw || typeof raw !== 'string') return '';
  const trimmed = raw.trim();
  if (!trimmed) return '';

  // Reject control characters and whitespace obfuscation before protocol check
  const cleaned = trimmed.replace(/[\u0000-\u001F\u007F]/g, '');

  // Safe relative paths (never protocol-relative //)
  if (allowRelative && cleaned.startsWith('/') && !cleaned.startsWith('//')) {
    return cleaned;
  }

  try {
    const parsed = new URL(cleaned);
    const proto = parsed.protocol.toLowerCase();
    if (proto === 'https:' || proto === 'http:') {
      return parsed.href;
    }
    if (allowMailto && proto === 'mailto:') {
      return parsed.href;
    }
  } catch {
    return '';
  }

  return '';
}

export function readAuthGuard(): AuthGuardState {
  if (typeof window === 'undefined') return { failures: 0, lockedUntil: 0 };
  try {
    const raw = localStorage.getItem(LOCK_STORAGE_KEY);
    if (!raw) return { failures: 0, lockedUntil: 0 };
    const parsed = JSON.parse(raw) as Partial<AuthGuardState>;
    return {
      failures: Number(parsed.failures) || 0,
      lockedUntil: Number(parsed.lockedUntil) || 0,
    };
  } catch {
    return { failures: 0, lockedUntil: 0 };
  }
}

export function recordAuthFailure(): AuthGuardState {
  const cur = readAuthGuard();
  const failures = cur.failures + 1;
  let cooldownMs = 0;
  if (failures >= 8) cooldownMs = 120_000;
  else if (failures >= 5) cooldownMs = 30_000;
  else if (failures >= 3) cooldownMs = 8_000;

  const next: AuthGuardState = {
    failures,
    lockedUntil: cooldownMs > 0 ? Date.now() + cooldownMs : 0,
  };
  try {
    localStorage.setItem(LOCK_STORAGE_KEY, JSON.stringify(next));
  } catch {
    // ignore
  }
  return next;
}

export function clearAuthGuard(): void {
  try {
    localStorage.removeItem(LOCK_STORAGE_KEY);
  } catch {
    // ignore
  }
}

export function validateStrongPassword(pw: string): string | null {
  if (pw.length < 12) return 'Password must be at least 12 characters long.';
  if (!/[A-Z]/.test(pw)) return 'Include at least one uppercase letter.';
  if (!/[a-z]/.test(pw)) return 'Include at least one lowercase letter.';
  if (!/[0-9]/.test(pw)) return 'Include at least one number.';
  if (!/[^A-Za-z0-9]/.test(pw)) return 'Include at least one special character (e.g. !@#$%).';
  return null;
}

export function randomSafeId(bytes = 8): string {
  const arr = new Uint8Array(bytes);
  if (typeof crypto !== 'undefined' && crypto.getRandomValues) {
    crypto.getRandomValues(arr);
  } else {
    for (let i = 0; i < bytes; i++) arr[i] = Math.floor(Math.random() * 256);
  }
  return Array.from(arr, (b) => b.toString(16).padStart(2, '0')).join('');
}
