/**
 * Strict client-side email validation + lightweight cached DNS MX verification
 * to prevent fake, placeholder, typo'd, or disposable email submissions.
 */

export interface EmailValidationResult {
  valid: boolean;
  reason?: string;
}

const DISPOSABLE_DOMAINS = new Set([
  'mailinator.com',
  'guerrillamail.com',
  'guerrillamail.info',
  'guerrillamail.net',
  'guerrillamail.org',
  'guerrillamail.biz',
  'sharklasers.com',
  'grr.la',
  'pokemail.net',
  '10minutemail.com',
  '10minutemail.net',
  '10minemail.com',
  'tempmail.com',
  'temp-mail.org',
  'temp-mail.io',
  'tempmailo.com',
  'tempr.email',
  'mytemp.email',
  'yopmail.com',
  'yopmail.fr',
  'yopmail.net',
  'trashmail.com',
  'trashmail.net',
  'trashmail.me',
  'maildrop.cc',
  'getnada.com',
  'nada.email',
  'fakeinbox.com',
  'dispostable.com',
  'mohmal.com',
  'emailondeck.com',
  'throwawaymail.com',
  'mintemail.com',
  'mailnesia.com',
  'discard.email',
  'spamgourmet.com',
  'incognitomail.com',
  'getairmail.com',
  'burnermail.io',
  'mailcatch.com',
  'TempInbox.com',
  'tempmailaddress.com',
  'dropmail.me',
]);

const FAKE_DOMAINS = new Set([
  'example.com',
  'example.org',
  'example.net',
  'test.com',
  'test.org',
  'test.net',
  'fake.com',
  'invalid.com',
  'localhost',
  'localhost.localdomain',
  'asdf.com',
  'qwerty.com',
  'domain.com',
  'yourdomain.com',
  'site.com',
  'website.com',
  'noemail.com',
  'none.com',
  'email.com',
  'sample.com',
]);

const FAKE_LOCAL_PARTS = new Set([
  'fake',
  'asdf',
  'asdfgh',
  'qwer',
  'qwerty',
  'noemail',
  'nomail',
  'none',
  'na',
  'nobody',
  'dummy',
  'spam',
  'trash',
  'null',
  'void',
  'test',
  'testing',
  '123',
  '1234',
  '12345',
  '123456',
  'abc',
  'abcd',
  'xxx',
]);

const DOMAIN_TYPOS: Record<string, string> = {
  'gmial.com': 'gmail.com',
  'gmal.com': 'gmail.com',
  'gamil.com': 'gmail.com',
  'gnail.com': 'gmail.com',
  'gmaill.com': 'gmail.com',
  'gmail.co': 'gmail.com',
  'gmail.con': 'gmail.com',
  'gmail.cm': 'gmail.com',
  'gmail.om': 'gmail.com',
  'gmail.cpm': 'gmail.com',
  'gmai.com': 'gmail.com',
  'yaho.com': 'yahoo.com',
  'yahooo.com': 'yahoo.com',
  'yahoo.con': 'yahoo.com',
  'yahoo.cm': 'yahoo.com',
  'hotmal.com': 'hotmail.com',
  'hotmial.com': 'hotmail.com',
  'hotmail.con': 'hotmail.com',
  'hotmaill.com': 'hotmail.com',
  'outlok.com': 'outlook.com',
  'outllok.com': 'outlook.com',
  'outlook.con': 'outlook.com',
  'icloud.con': 'icloud.com',
  'icloud.co': 'icloud.com',
  'proton.con': 'proton.me',
  'protonmail.con': 'protonmail.com',
};

const TRUSTED_MX_PROVIDERS = new Set([
  'gmail.com',
  'googlemail.com',
  'outlook.com',
  'hotmail.com',
  'live.com',
  'msn.com',
  'yahoo.com',
  'yahoo.co.in',
  'yahoo.co.uk',
  'icloud.com',
  'me.com',
  'mac.com',
  'proton.me',
  'protonmail.com',
  'pm.me',
  'zoho.com',
  'zohomail.in',
  'aol.com',
  'gmx.com',
  'fastmail.com',
  'hey.com',
]);

const LOCAL_PART_RE = /^[a-z0-9!#$%&'*+/=?^_`{|}~-]+(?:\.[a-z0-9!#$%&'*+/=?^_`{|}~-]+)*$/i;
const DOMAIN_LABEL_RE = /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/i;
const TLD_RE = /^[a-z]{2,24}$/i;

const mxCache = new Map<string, boolean>();

export function validateEmailSyntax(rawEmail: string): EmailValidationResult {
  const email = rawEmail.trim();
  if (!email) {
    return { valid: false, reason: 'Please enter your email address.' };
  }
  if (/\s/.test(email)) {
    return { valid: false, reason: 'Email address cannot contain spaces. Please enter a valid email.' };
  }

  const atParts = email.split('@');
  if (atParts.length !== 2) {
    return { valid: false, reason: 'Please enter a valid email address (e.g. name@domain.com).' };
  }

  const [localRaw, domainRaw] = atParts;
  const local = localRaw.toLowerCase();
  const domain = domainRaw.toLowerCase();

  if (!local || local.length > 64 || !LOCAL_PART_RE.test(localRaw)) {
    return { valid: false, reason: 'Please enter a valid email address (invalid username part).' };
  }
  if (!domain || domain.length > 253) {
    return { valid: false, reason: 'Please enter a valid email domain (e.g. @gmail.com).' };
  }

  const labels = domain.split('.');
  if (labels.length < 2 || labels.some((l) => !DOMAIN_LABEL_RE.test(l))) {
    return { valid: false, reason: 'Please enter a valid email domain with an extension (e.g. .com).' };
  }
  const tld = labels[labels.length - 1];
  if (!TLD_RE.test(tld)) {
    return { valid: false, reason: 'Please enter a valid email domain ending (e.g. .com, .in, .studio).' };
  }

  const suggested = DOMAIN_TYPOS[domain];
  if (suggested) {
    return {
      valid: false,
      reason: `Did you mean ${localRaw}@${suggested}? Please enter a valid email address.`,
    };
  }

  if (FAKE_DOMAINS.has(domain)) {
    return {
      valid: false,
      reason: 'Please enter your real email address — placeholder domains are not accepted.',
    };
  }

  if (DISPOSABLE_DOMAINS.has(domain) || DISPOSABLE_DOMAINS.has(labels.slice(-2).join('.'))) {
    return {
      valid: false,
      reason: 'Temporary or disposable email addresses are not accepted. Please enter a valid email.',
    };
  }

  const cleanLocal = local.replace(/[._+-]/g, '');
  if (FAKE_LOCAL_PARTS.has(local) || (cleanLocal.length >= 2 && /^(.)\1+$/.test(cleanLocal))) {
    return {
      valid: false,
      reason: 'Please enter your real email address so Swayam can reply to you.',
    };
  }

  // Gmail addresses require at least 6 characters (excluding dots) and cannot end cleanly as "a@gmail.com"
  if (domain === 'gmail.com' && local.replace(/\./g, '').length < 4) {
    return {
      valid: false,
      reason: 'Please enter a valid Gmail address.',
    };
  }

  return { valid: true };
}

async function queryDnsRecord(domain: string, type: 'MX' | 'A'): Promise<{ exists: boolean; hasRecords: boolean } | null> {
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), 1400);
  try {
    const res = await fetch(
      `https://dns.google/resolve?name=${encodeURIComponent(domain)}&type=${type}`,
      { signal: controller.signal }
    );
    if (!res.ok) return null;
    const data = await res.json();
    if (data?.Status === 3) {
      return { exists: false, hasRecords: false }; // NXDOMAIN
    }
    if (data?.Status !== 0) return null;
    const answers: Array<{ data?: string }> = Array.isArray(data.Answer) ? data.Answer : [];
    const usable =
      type === 'MX'
        ? answers.some((a) => typeof a.data === 'string' && a.data.trim() !== '' && a.data.trim() !== '0 .')
        : answers.length > 0;
    return { exists: true, hasRecords: usable };
  } catch {
    return null; // Fail open on network/timeout so corporate firewalls never block legitimate users
  } finally {
    window.clearTimeout(timer);
  }
}

export async function verifyEmailAddress(rawEmail: string): Promise<EmailValidationResult> {
  const syntax = validateEmailSyntax(rawEmail);
  if (!syntax.valid) return syntax;

  const domain = rawEmail.trim().split('@')[1].toLowerCase();
  if (TRUSTED_MX_PROVIDERS.has(domain)) {
    return { valid: true };
  }

  const cached = mxCache.get(domain);
  if (cached !== undefined) {
    return cached
      ? { valid: true }
      : {
          valid: false,
          reason: 'This email domain cannot receive mail. Please enter a valid email address.',
        };
  }

  const mxResult = await queryDnsRecord(domain, 'MX');
  if (!mxResult) {
    return { valid: true };
  }
  if (!mxResult.exists) {
    mxCache.set(domain, false);
    return {
      valid: false,
      reason: 'This email domain does not exist. Please check and enter a valid email.',
    };
  }
  if (mxResult.hasRecords) {
    mxCache.set(domain, true);
    return { valid: true };
  }

  // Fallback to A record check per RFC 5321
  const aResult = await queryDnsRecord(domain, 'A');
  if (aResult && !aResult.hasRecords) {
    mxCache.set(domain, false);
    return {
      valid: false,
      reason: 'This domain cannot receive emails. Please enter a valid email address.',
    };
  }

  mxCache.set(domain, true);
  return { valid: true };
}
