import DOMPurify from 'dompurify';

const BASE62 = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789';

/**
 * Generates a cryptographically secure, non-sequential, URL-safe token.
 * Avoids ambiguous characters (0, O, I, l, 1) and never embeds PII.
 */
export function generateSecureSlug(length = 16): string {
  const bytes = new Uint8Array(length);
  if (typeof crypto !== 'undefined' && crypto.getRandomValues) {
    crypto.getRandomValues(bytes);
  } else {
    throw new Error('Cryptographic RNG unavailable');
  }
  let out = '';
  for (let i = 0; i < length; i++) {
    out += BASE62[bytes[i] % BASE62.length];
  }
  return out;
}

export function sanitizeText(input: string | undefined | null): string {
  if (!input) return '';
  const cleaned = DOMPurify.sanitize(input, { ALLOWED_TAGS: [], ALLOWED_ATTR: [] });
  return cleaned.trim();
}

export function generateWhatsAppShareUrl(shareUrl: string, customMessage?: string): string {
  const baseMessage =
    customMessage?.trim() ||
    "You're invited! Join us for a special celebration. View your invitation here:";
  const fullText = `${baseMessage} ${shareUrl}`;
  return `https://wa.me/?text=${encodeURIComponent(fullText)}`;
}

export function generateTelegramShareUrl(shareUrl: string, title: string): string {
  return `https://t.me/share/url?url=${encodeURIComponent(shareUrl)}&text=${encodeURIComponent(title)}`;
}

export function generateEmailShareUrl(shareUrl: string, title: string, customMessage?: string): string {
  const subject = `Invitation: ${title}`;
  const body = `${customMessage || "You're warmly invited!"}\n\nView your interactive invitation here:\n${shareUrl}`;
  return `mailto:?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
}

export function formatLocaleDate(dateStr: string, locale = 'en-IN'): string {
  if (!dateStr) return '';
  try {
    const [y, m, d] = dateStr.split('-').map(Number);
    const dt = new Date(Date.UTC(y, m - 1, d, 12, 0, 0));
    return new Intl.DateTimeFormat(locale, {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      timeZone: 'UTC',
    }).format(dt);
  } catch {
    return dateStr;
  }
}

export function formatCurrency(amountInr: number, locale = 'en-IN', currency = 'INR'): string {
  try {
    return new Intl.NumberFormat(locale, {
      style: 'currency',
      currency,
      maximumFractionDigits: 0,
    }).format(amountInr);
  } catch {
    return `₹${amountInr}`;
  }
}

export function isValidSafeExternalUrl(url: string | undefined): boolean {
  if (!url) return false;
  try {
    const u = new URL(url);
    return u.protocol === 'https:' || u.protocol === 'http:';
  } catch {
    return false;
  }
}
